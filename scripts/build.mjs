// The build for deploying: the game's deferred scripts joined, in index.html's order, into one minified file named
// by a hash of its contents (js/game-<hash>.js), and style.css the same way, written with everything else the
// server serves into dist/. Joined rather than bundled: the scripts share one global scope, which a single script
// keeps. A hashed name never changes for different contents, so the server lets browsers keep it for a year.
// `npm run build [folder]` (dist by default); the server serves the build when SERVE_DIST names its folder.
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { minifySync } from 'rolldown/utils';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, process.argv[2] || 'dist');
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);

let html = await readFile(join(root, 'index.html'), 'utf8');
const tag = /^( *)<script defer src="(js\/[\w/-]+\.js)"><\/script>\n/gm;
const scripts = [...html.matchAll(tag)].map((m) => m[2]);
if (scripts.length < 50) throw new Error(`Only ${scripts.length} deferred scripts found in index.html`);

// each file ends its own statements, so joining them needs only a line between
const joined = (await Promise.all(scripts.map((f) => readFile(join(root, f), 'utf8')))).join('\n;\n');
const { code, errors } = minifySync('game.js', joined, { compress: true, mangle: { toplevel: false } });
if (errors?.length) throw new Error(`Minifying failed: ${errors.map((e) => e.message).join('; ')}`);
const game = `js/game-${hash(code)}.js`;
const css = await readFile(join(root, 'style.css'), 'utf8');
const style = `style-${hash(css)}.css`;

// one script tag where the first one was, none for the rest
let first = true;
html = html.replace(tag, (m, indent) =>
  first ? ((first = false), `${indent}<script defer src="${game}"></script>\n`) : '',
);
html = html.replace('<link rel="stylesheet" href="style.css" />', `<link rel="stylesheet" href="${style}" />`);

// Offline play: a service worker that keeps this build's files, so the game loads with no network (once it has loaded
// with one). Each build's list is different, so a new deploy installs a new worker, which picks up the new build on
// the next load and clears out the old one. Registered only in the build, so the source is never cached.
const offline = [
  './',
  game,
  style,
  'js/core/crash.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];
const sw = (await readFile(join(root, 'scripts/sw.js'), 'utf8'))
  .replace("'__BUILD__'", JSON.stringify(hash(code + css)))
  .replace("['__FILES__']", JSON.stringify(offline));
html = html.replace(
  '</body>',
  "    <script>\n      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});\n    </script>\n  </body>",
);

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'js'), { recursive: true });
await writeFile(join(dist, game), code);
await writeFile(join(dist, style), css);
await writeFile(join(dist, 'index.html'), html);
await writeFile(join(dist, 'sw.js'), sw);
// served as they are: the crash screen (it runs before everything), analytics, the dev tools loaded on demand
// (the dev tools find everything else in the joined script); tools/ only needs the level editor's redirect
for (const p of [
  'js/core/crash.js',
  'js/analytics.js',
  'js/dev',
  'icons',
  'tools/level-editor.html',
  'editor.css',
  'manifest.webmanifest',
]) {
  await cp(join(root, p), join(dist, p), { recursive: true });
}
console.log(
  `${scripts.length} scripts, ${(joined.length / 1024).toFixed(0)} KB -> ${game} ${(code.length / 1024).toFixed(0)} KB; ${style}`,
);
