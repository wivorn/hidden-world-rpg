// The build for deploying: the game's modules bundled (from js/boot.js) into one minified file named by a hash of its
// contents (js/game-<hash>.js), the dev tools into files of their own that load only when asked for, and style.css
// hashed the same way, written with everything else the server serves into dist/. A hashed name never changes for
// different contents, so the server lets browsers keep it for a year.
// `npm run build [folder]` (dist by default); the server serves the build when SERVE_DIST names its folder.
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { rolldown } from 'rolldown';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, process.argv[2] || 'dist');
const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 12);

const bundle = await rolldown({
  input: join(root, 'js/boot.js'),
  onLog(level, log) {
    if (level === 'warn') throw new Error(`Bundling: ${log.message}`);
  },
});
const { output } = await bundle.generate({
  format: 'esm',
  minify: !process.env.NO_MINIFY,
  hashCharacters: 'hex',
  entryFileNames: 'js/game-[hash:12].js',
  chunkFileNames: 'js/[name]-[hash:12].js',
});
const [main, ...devTools] = output.filter((o) => o.type === 'chunk');
const code = main.code;
const game = main.fileName;
// The files have to run in game.js's order, as they do from the source: check the bundle keeps it.
const barrel = join(root, 'js/game.js');
const listed = [...(await readFile(barrel, 'utf8')).matchAll(/^export \* from '\.\/([\w/-]+\.js)';$/gm)].map((m) =>
  join(root, 'js', m[1]),
);
const bundled = main.moduleIds.filter((id) => id.startsWith(root)).slice(0, listed.length);
if (bundled.join() !== listed.join()) throw new Error("The bundle doesn't run the game's files in js/game.js's order");
const css = await readFile(join(root, 'style.css'), 'utf8');
const style = `style-${hash(css)}.css`;

let html = await readFile(join(root, 'index.html'), 'utf8');
const replaceOnce = (text, from, to, what) => {
  if (!text.includes(from)) throw new Error(`${what} has no ${from}`);
  return text.replace(from, to);
};
html = replaceOnce(
  html,
  '<script type="module" src="js/boot.js"></script>',
  `<script type="module" src="${game}"></script>`,
  'index.html',
);
html = replaceOnce(
  html,
  '<link rel="stylesheet" href="style.css" />',
  `<link rel="stylesheet" href="${style}" />`,
  'index.html',
);

// Offline play: a service worker that keeps this build's files, so the game loads with no network (once it has loaded
// with one). Each build's list is different, so a new deploy installs a new worker, which picks up the new build on
// the next load and clears out the old one. Registered only in the build, so the source is never cached.
const crashJs = await readFile(join(root, 'js/core/crash.js'), 'utf8');
const offline = [
  './',
  game,
  style,
  'editor.css',
  'js/core/crash.js',
  ...devTools.map((c) => c.fileName),
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];
const buildHash = hash(code + css + html + crashJs + devTools.map((c) => c.fileName).join(','));
let sw = await readFile(join(root, 'scripts/sw.js'), 'utf8');
sw = replaceOnce(sw, "'__BUILD__'", JSON.stringify(buildHash), 'scripts/sw.js');
sw = replaceOnce(sw, "['__FILES__']", JSON.stringify(offline), 'scripts/sw.js');
html = replaceOnce(
  html,
  '</body>',
  "    <script>\n      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});\n    </script>\n  </body>",
  'index.html',
);

await rm(dist, { recursive: true, force: true });
await mkdir(join(dist, 'js'), { recursive: true });
for (const c of [main, ...devTools]) await writeFile(join(dist, c.fileName), c.code);
await writeFile(join(dist, style), css);
await writeFile(join(dist, 'index.html'), html);
await writeFile(join(dist, 'sw.js'), sw);
// served as they are: the crash screen (it runs before everything) and analytics; tools/ only needs the level
// editor's redirect
for (const p of [
  'js/core/crash.js',
  'js/analytics.js',
  'icons',
  'tools/level-editor.html',
  'editor.css',
  'manifest.webmanifest',
]) {
  await cp(join(root, p), join(dist, p), { recursive: true });
}
console.log(
  `${bundled.length} files -> ${game} ${(code.length / 1024).toFixed(0)} KB, ${devTools.length} dev tools; ${style}`,
);
