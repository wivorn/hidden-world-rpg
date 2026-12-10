import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// npm run build: the game bundled into one hashed, minified script, the dev tools in their own, a hashed stylesheet,
// and the server keeping them a year.
const root = fileURLToPath(new URL('..', import.meta.url));
const out = '.dist-build-test';

test('the build bundles the game into one hashed script that browsers may keep', async (t) => {
  const built = spawnSync(process.execPath, ['scripts/build.mjs', out], { cwd: root, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  t.after(() => rm(`${root}${out}`, { recursive: true, force: true }));

  const html = await readFile(`${root}${out}/index.html`, 'utf8');
  const modules = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(modules.length, 2, 'the game and analytics');
  const [script] = modules.filter((m) => m !== 'js/analytics.js');
  assert.match(script, /^js\/game-[0-9a-f]{12}\.js$/);
  assert.match(html, /<script src="js\/core\/crash\.js"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="style-[0-9a-f]{12}\.css" \/>/);

  const server = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: '0', SERVE_DIST: out, GEMINI_API_KEY: '', LLM_BASE_URL: '', DIALOGUE_KEY: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const [ready] = await once(server.stdout, 'data');
  const base = /http:\/\/\S+/.exec(ready.toString())[0];
  const game = await fetch(`${base}/${script}`);
  assert.equal(game.status, 200);
  assert.equal(game.headers.get('cache-control'), 'public, max-age=31536000, immutable');
  assert.ok((await game.text()).includes('is defined twice'), 'the game is in it');
  const page = await fetch(`${base}/`);
  assert.equal(page.headers.get('cache-control'), 'no-cache');
  // the service worker keeps this build's files for offline play
  const sw = await readFile(`${root}${out}/sw.js`, 'utf8');
  assert.ok(sw.includes(JSON.stringify(script)), 'the worker lists the game script');
  assert.ok(sw.includes('"editor.css"'), 'the worker lists editor.css');
  assert.ok(sw.includes('"icons/icon-maskable-512.png"'), 'the worker lists maskable icon');
  assert.ok(!sw.includes('__BUILD__') && !sw.includes('__FILES__'), 'all sw placeholders expanded');
  assert.match(html, /navigator\.serviceWorker\.register\('sw\.js'\)/);
  // the separate source files aren't part of the build
  assert.equal((await fetch(`${base}/js/core/view.js`)).status, 404);
});
