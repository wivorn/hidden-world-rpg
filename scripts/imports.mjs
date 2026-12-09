// Writes the game's import and export lines, so they never need writing by hand. The game's files are ES modules
// that take everything they use from other game files from one place, js/game.js, which re-exports every file in the
// order they run. This works out what each file uses from the others (by scope analysis, as ESLint does) and:
//   - gives it one `import { ... } from '../game.js'` line with exactly those names, after its header comment;
//   - exports each top-level declaration that another file or a browser test (test/e2e/) uses, and no others.
// The page's script, js/boot.js, imports game.js and starts the game; the dev tools in js/dev/ load on demand from
// there, so they aren't in game.js either: they import the game from it, and each other's names from each other's
// files.
//
//   npm run imports          after adding a file to game.js, moving code, or using a name from another file
//   npm run imports -- --check   exits with an error if any file would change (npm test runs this)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';
import { analyze } from 'eslint-scope';
import * as prettier from 'prettier';

const root = fileURLToPath(new URL('..', import.meta.url));
const check = process.argv.includes('--check');
const BARREL = 'js/game.js';
const ENTRY = 'js/boot.js'; // the page's script, which imports game.js and starts it
const parse = (text) => espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module', range: true, loc: true });

// ---------- which files, in which order ----------

const barrelText = await readFile(join(root, BARREL), 'utf8');
const order = [...barrelText.matchAll(/^export \* from '\.\/([\w/-]+\.js)';$/gm)].map((m) => `js/${m[1]}`);
const dev = (await readdir(join(root, 'js/dev')))
  .filter((f) => f.endsWith('.js'))
  .map((f) => `js/dev/${f}`)
  .sort();
const files = [...order, ENTRY, ...dev];

// every game file must be in game.js (or js/dev/), or nothing would load it
const onDisk = (await readdir(join(root, 'js'), { recursive: true }))
  .map((f) => `js/${f.split('\\').join('/')}`)
  .filter((f) => f.endsWith('.js'));
const SEPARATE = [BARREL, 'js/core/crash.js', 'js/analytics.js']; // the list itself, and two scripts of the page's
const missing = onDisk.filter((f) => !files.includes(f) && !SEPARATE.includes(f));
if (missing.length) fail(`Not in ${BARREL}, so nothing loads them: ${missing.join(', ')}`);

function fail(message) {
  console.error(message);
  process.exit(1);
}

// ---------- read each file, less the lines this writes ----------

// An import this script manages: named imports from game.js or a dev file. Others (`import * as game`) stay.
const managed = (node, file) => {
  if (node.type !== 'ImportDeclaration' || !node.specifiers.every((s) => s.type === 'ImportSpecifier')) return false;
  const target = join(dirname(file), node.source.value).split('\\').join('/');
  return target === BARREL || dev.includes(target);
};

const sources = new Map();
for (const file of files) {
  const text = await readFile(join(root, file), 'utf8');
  let ast;
  try {
    ast = parse(text);
  } catch (e) {
    fail(`${file}:${e.lineNumber}: ${e.message}`);
  }
  // take out the managed imports, with the line they're on
  let bare = text;
  for (const node of ast.body.filter((n) => managed(n, file)).reverse()) {
    let end = node.range[1];
    while (bare[end] === '\n') end++;
    bare = bare.slice(0, node.range[0]) + bare.slice(end);
  }
  sources.set(file, { text, bare });
}

// ---------- who declares what, and who uses what ----------

const declared = (node) => {
  const d = node.type === 'ExportNamedDeclaration' ? node.declaration : node;
  if (!d) return [];
  if (d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') return [d.id.name];
  if (d.type === 'VariableDeclaration') {
    const names = [];
    const collect = (p) => {
      if (!p) return;
      if (p.type === 'Identifier') names.push(p.name);
      else if (p.type === 'ObjectPattern') p.properties.forEach((q) => collect(q.type === 'RestElement' ? q : q.value));
      else if (p.type === 'ArrayPattern') p.elements.forEach(collect);
      else if (p.type === 'RestElement') collect(p.argument);
      else if (p.type === 'AssignmentPattern') collect(p.left);
    };
    d.declarations.forEach((v) => collect(v.id));
    return names;
  }
  return [];
};

const owners = new Map(); // name -> files declaring it at the top level
const info = new Map();
for (const file of files) {
  const { bare } = sources.get(file);
  const ast = parse(bare);
  const scope = analyze(ast, { ecmaVersion: 2024, sourceType: 'module' });
  const top = ast.body.flatMap((n) => declared(n));
  for (const name of top) owners.set(name, [...(owners.get(name) || []), file]);
  const uses = new Set(scope.globalScope.through.map((r) => r.identifier.name));
  const writes = scope.globalScope.through.filter((r) => r.isWrite()).map((r) => r.identifier);
  info.set(file, { ast, top, uses, writes });
}

// names the browser tests use, in code they run in the page: kept exported, so the tests can reach them
const testNames = new Set();
for (const f of (await readdir(join(root, 'test/e2e'))).filter((f) => f.endsWith('.mjs'))) {
  const walk = (n, skip) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'Identifier' && !skip) testNames.add(n.name);
    for (const [k, v] of Object.entries(n)) {
      if (k === 'range' || k === 'loc') continue;
      const notName =
        (n.type === 'MemberExpression' && k === 'property' && !n.computed) ||
        (n.type === 'Property' && k === 'key' && !n.computed);
      if (Array.isArray(v)) v.forEach((c) => walk(c, false));
      else if (v && typeof v === 'object') walk(v, notName);
    }
  };
  walk(parse(await readFile(join(root, 'test/e2e', f), 'utf8')), false);
}

const problems = [];
const imports = new Map(); // file -> Map(from file -> names)
const exported = new Set(); // "file name"
for (const file of files) {
  const { uses, writes } = info.get(file);
  const from = new Map();
  for (const name of [...uses].sort()) {
    const owner = (owners.get(name) || []).filter((f) => f !== file);
    if (!owner.length) continue; // a browser global, or crash.js's
    if (owner.length > 1) {
      problems.push(`${file} uses ${name}, which ${owner.join(' and ')} both declare`);
      continue;
    }
    const [o] = owner;
    if (dev.includes(o) && !dev.includes(file)) {
      problems.push(`${file} uses ${name} from ${o}, which only loads with the dev tools`);
      continue;
    }
    const source = dev.includes(o) ? o : BARREL;
    from.set(source, [...(from.get(source) || []), name]);
    exported.add(`${o} ${name}`);
  }
  for (const id of writes) {
    if (owners.has(id.name) && !owners.get(id.name).includes(file))
      problems.push(
        `${file}:${id.loc.start.line} assigns to ${id.name}, which another file declares (an import can only be read; put it on state)`,
      );
  }
  imports.set(file, from);
}
for (const [name, where] of owners) for (const f of where) if (testNames.has(name)) exported.add(`${f} ${name}`);
// a name in two files that two files' exports would make ambiguous
for (const [name, where] of owners) {
  const both = where.filter((f) => exported.has(`${f} ${name}`) && !dev.includes(f));
  if (both.length > 1) problems.push(`${name} is exported by ${both.join(' and ')}: rename one`);
}
if (problems.length) fail(problems.join('\n'));

// ---------- write each file ----------

const pretty = await prettier.resolveConfig(join(root, BARREL));
let changed = 0;
for (const file of files) {
  const { text, bare } = sources.get(file);
  const { ast } = info.get(file);
  let out = bare;
  // `export` on exactly the declarations used elsewhere
  for (const node of [...ast.body].reverse()) {
    const names = declared(node);
    if (!names.length) continue;
    const want = names.some((n) => exported.has(`${file} ${n}`));
    if (node.type === 'ExportNamedDeclaration' && !want)
      out = out.slice(0, node.range[0]) + out.slice(node.declaration.range[0]);
    else if (node.type !== 'ExportNamedDeclaration' && want)
      out = out.slice(0, node.range[0]) + 'export ' + out.slice(node.range[0]);
  }
  // the import lines, after the header comment (the lines of `//` the file starts with)
  const lines = [...imports.get(file)].map(([source, names]) => {
    let path = relative(dirname(file), source).split('\\').join('/');
    if (!path.startsWith('.')) path = `./${path}`;
    return `import { ${names.join(', ')} } from '${path}';\n`;
  });
  if (lines.length) {
    const header = /^(?:\/\/.*\n)*\n*/.exec(out)[0];
    const atStart = !header.trim();
    out = (atStart ? '' : header.trimEnd() + '\n\n') + lines.join('') + '\n' + out.slice(header.length);
  }
  out = await prettier.format(out, { ...pretty, filepath: join(root, file) });
  if (out !== text) {
    changed++;
    if (check) console.error(`${file} needs its imports or exports updating`);
    else await writeFile(join(root, file), out);
  }
}
if (check && changed) fail('Run `npm run imports` to update them.');
if (!check) console.log(changed ? `Updated ${changed} files` : 'Every file is up to date');
