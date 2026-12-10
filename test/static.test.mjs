import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';

// The game's own files, as the server sends them: compressed, with an ETag, and a 304 when the browser has them.
async function start(t, env = {}) {
  const server = spawn(process.execPath, [new URL('../server.mjs', import.meta.url).pathname], {
    env: { ...process.env, PORT: '0', GEMINI_API_KEY: '', LLM_BASE_URL: '', DIALOGUE_KEY: '', ...env },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  t.after(() => server.kill());
  const [ready] = await once(server.stdout, 'data');
  // the address from "Numina is running at http://…", which may arrive together with the lines after it
  return new URL(/http:\/\/\S+/.exec(ready.toString())[0]);
}

// A raw request, so the body arrives as sent (fetch would decompress it).
function get(base, path, headers = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request(new URL(path, base), { method, headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

const file = (path) => readFile(new URL(`..${path}`, import.meta.url));

test('scripts go compressed, brotli first, and the same bytes come out', async (t) => {
  const base = await start(t);
  const original = await file('/js/dragons/breath.js');

  const br = await get(base, '/js/dragons/breath.js', { 'Accept-Encoding': 'gzip, deflate, br' });
  assert.equal(br.status, 200);
  assert.equal(br.headers['content-encoding'], 'br');
  assert.ok(br.body.length < original.length / 3, `compressed to ${br.body.length} of ${original.length} bytes`);
  assert.deepEqual(brotliDecompressSync(br.body), original);

  const gz = await get(base, '/js/dragons/breath.js', { 'Accept-Encoding': 'gzip' });
  assert.equal(gz.headers['content-encoding'], 'gzip');
  assert.deepEqual(gunzipSync(gz.body), original);

  const plain = await get(base, '/js/dragons/breath.js');
  assert.equal(plain.headers['content-encoding'], undefined);
  assert.deepEqual(plain.body, original);

  // a browser that turns brotli down gets gzip
  const noBr = await get(base, '/js/dragons/breath.js', { 'Accept-Encoding': 'br;q=0, gzip' });
  assert.equal(noBr.headers['content-encoding'], 'gzip');

  for (const r of [br, gz, plain]) {
    assert.equal(r.headers['cache-control'], 'no-cache');
    assert.equal(r.headers.vary, 'Accept-Encoding');
    assert.match(r.headers.etag, /^"[\w-]+"$/);
  }
});

test('a browser that has the file already gets a 304, whichever encoding it had', async (t) => {
  const base = await start(t);
  const first = await get(base, '/style.css', { 'Accept-Encoding': 'br' });
  const again = await get(base, '/style.css', { 'Accept-Encoding': 'br', 'If-None-Match': first.headers.etag });
  assert.equal(again.status, 304);
  assert.equal(again.body.length, 0);
  // weakened by a CDN, or the tag of the uncompressed copy
  const weak = await get(base, '/style.css', { 'If-None-Match': `W/${first.headers.etag}` });
  assert.equal(weak.status, 304);
  const plain = await get(base, '/style.css');
  const crossed = await get(base, '/style.css', { 'Accept-Encoding': 'gzip', 'If-None-Match': plain.headers.etag });
  assert.equal(crossed.status, 304);
  const stale = await get(base, '/style.css', { 'If-None-Match': '"something-else"' });
  assert.equal(stale.status, 200);
});

test('the page carries its build, pictures go as they are, and HEAD sends no body', async (t) => {
  const base = await start(t, { BUILD_SHA: 'abc1234' });
  const page = await get(base, '/', { 'Accept-Encoding': 'gzip' });
  assert.match(gunzipSync(page.body).toString(), /<meta name="build" content="abc1234"/);
  assert.equal(page.headers['x-content-type-options'], 'nosniff');
  assert.equal(page.headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(page.headers['referrer-policy'], 'strict-origin-when-cross-origin');
  assert.match(page.headers['content-security-policy'], /default-src 'self'/);

  const icon = await get(base, '/icons/icon-192.png', { 'Accept-Encoding': 'br, gzip' });
  assert.equal(icon.headers['content-encoding'], undefined);
  assert.equal(icon.headers['x-content-type-options'], 'nosniff');
  assert.deepEqual(icon.body, await file('/icons/icon-192.png'));

  const head = await get(base, '/js/main.js', { 'Accept-Encoding': 'br' }, 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(head.body.length, 0);
  assert.ok(Number(head.headers['content-length']) > 0);

  assert.equal((await get(base, '/.env')).status, 404);
});
