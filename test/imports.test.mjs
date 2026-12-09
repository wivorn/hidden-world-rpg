import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// The game's files take what they use from each other through js/game.js, with import and export lines that
// scripts/imports.mjs writes. This fails if any of them is out of date (a name used from another file but not
// imported, say), or if a name is ambiguous: exported from two files, or assigned in a file that only imports it.
const root = fileURLToPath(new URL('..', import.meta.url));

test("every game file's imports and exports are up to date", () => {
  const run = spawnSync(process.execPath, ['scripts/imports.mjs', '--check'], { cwd: root, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});
