import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The game's scripts are plain <script> tags with no modules or build step, so every top-level name in every one of
// them lands in the same global scope. A second `function fell` in a later file silently replaces the first (trees
// stopped falling that way); a second `const` stops the page loading altogether. This finds any name declared at the
// top level of more than one of them, or twice in one.
const root = fileURLToPath(new URL('..', import.meta.url));

// Top-level declarations only: lines that start in the first column, as every top-level statement in these files does.
const DECLARATION = /^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^(?:const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;

// An inline script's lines, less the indentation they all share, so its top-level lines start in the first column.
function dedent(source) {
  const indents = source
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => /^ */.exec(l)[0].length);
  const cut = Math.min(...indents);
  return source.replace(new RegExp(`^ {${cut}}`, 'gm'), '');
}

function namesIn(source) {
  return [...source.matchAll(DECLARATION)].map((m) => m[1] || m[2]);
}

async function sharedScripts() {
  const html = await readFile(join(root, 'index.html'), 'utf8');
  const modules = new Set([...html.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]));
  // every script under js/ except the modules: the ones index.html loads, plus the editor's, which it adds with ?editor
  const files = (await readdir(join(root, 'js'), { recursive: true }))
    .filter((f) => f.endsWith('.js'))
    .map((f) => `js/${f.split('\\').join('/')}`)
    .filter((f) => !modules.has(f));
  const scripts = await Promise.all(
    files.map(async (f) => ({ where: f, source: await readFile(join(root, f), 'utf8') })),
  );
  // and the inline scripts in index.html
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) =>
    scripts.push({ where: `index.html inline script ${i + 1}`, source: dedent(m[1]) }),
  );
  return scripts;
}

test('no top-level name is declared twice across the game scripts', async () => {
  const seen = new Map();
  for (const { where, source } of await sharedScripts()) {
    for (const name of namesIn(source)) seen.set(name, [...(seen.get(name) || []), where]);
  }
  const clashes = [...seen]
    .filter(([, where]) => where.length > 1)
    .map(([name, where]) => `${name}: ${where.join(', ')}`);
  assert.deepEqual(
    clashes,
    [],
    `These names are declared more than once in the shared global scope:\n${clashes.join('\n')}`,
  );
});

test('the check reads the inline scripts in index.html', async () => {
  const inline = (await sharedScripts()).filter((s) => s.where.startsWith('index.html'));
  assert.ok(inline.flatMap((s) => namesIn(s.source)).includes('menuTap'));
});

test('the check finds a clash', () => {
  assert.deepEqual(
    namesIn('function fell(o) {}\nconst a = 1;\n  function inner() {}\nasync function go() {}\nclass Ship {}'),
    ['fell', 'a', 'go', 'Ship'],
  );
});
