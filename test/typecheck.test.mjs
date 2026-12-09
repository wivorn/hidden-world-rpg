import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The TypeScript checker over the game's scripts (jsconfig.json). The code had a few hundred problems when the check
// came in, none of them real bugs (mostly DOM lookups and arrays it can't type), and most of that code is due to be
// restructured, so instead of annotating it all now, the problems it had then are kept in a baseline and only new ones
// fail. Fix one and the count goes down; `npm run typecheck:baseline` then records the smaller baseline.
const root = fileURLToPath(new URL('..', import.meta.url));
const baselineFile = new URL('typecheck-baseline.json', import.meta.url);

// Each problem as "file  TScode  message", without the line number, so moving code about doesn't change it.
function problems() {
  const run = spawnSync(
    process.execPath,
    [`${root}node_modules/typescript/bin/tsc`, '-p', `${root}jsconfig.json`, '--pretty', 'false'],
    { cwd: root, encoding: 'utf8' },
  );
  const lines = run.stdout.split('\n').filter((l) => /^\S.*error TS\d+/.test(l));
  if (run.status !== 0 && !lines.length) throw new Error(`tsc failed to run:\n${run.stdout}${run.stderr}`);
  return lines.map((l) => {
    const [, file, line, code, message] = /^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/.exec(l);
    return { key: `${file}  ${code}  ${message}`, at: `${file}:${line}  ${code}  ${message}` };
  });
}

const count = (list) => list.reduce((m, p) => m.set(p.key, (m.get(p.key) || 0) + 1), new Map());

if (process.argv.includes('--write-baseline')) {
  const counts = Object.fromEntries([...count(problems())].sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(baselineFile, JSON.stringify(counts, null, 1) + '\n');
  console.log(
    `Recorded ${Object.values(counts).reduce((a, b) => a + b, 0)} known problems in test/typecheck-baseline.json`,
  );
} else {
  test('the type check finds no problems beyond the known ones', () => {
    const baseline = JSON.parse(readFileSync(baselineFile, 'utf8'));
    const found = problems();
    const now = count(found);
    const added = [...now].filter(([key, n]) => n > (baseline[key] || 0)).map(([key]) => key);
    const fresh = found.filter((p) => added.includes(p.key)).map((p) => p.at);
    assert.deepEqual(
      fresh,
      [],
      `New type-check problems (fix them, or for a false alarm add a JSDoc type):\n${fresh.join('\n')}`,
    );
    const known = Object.values(baseline).reduce((a, b) => a + b, 0);
    if (found.length < known)
      console.log(`# ${known - found.length} known type-check problems are gone: run npm run typecheck:baseline`);
  });
}
