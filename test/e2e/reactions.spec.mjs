import { readFileSync, writeFileSync } from 'node:fs';
import { test, expect } from './game.mjs';

// What every breath does to every thing, patch of ground and animal in the elements sandbox's test yard
// (js/dev/sandbox.js), as a small fireball, a full one and a beam: each breath lands on every spot at once, the game
// plays on 6 seconds, and what's left is written down. The record in reactions.json came from the game as it was
// before breath's effects went into tables (js/world/reactions.js), so a change to how they're worked out that
// changes nothing on screen leaves it exactly the same, down to the next random number. After changing what a breath
// does on purpose, record it again:
//
//   RECORD_REACTIONS=1 npx playwright test reactions --project desktop-chrome
//
// The frame loop is stopped and the game stepped by hand, so nothing happens between one step and the next; and
// only Chromium at the desktop size runs it, since what's on screen (and so which particles are made) depends on
// the window, and another browser's sums can differ in the last digit.
const RECORD = new URL('./reactions.json', import.meta.url);
const ELEMENTS = ['fire', 'plasma', 'lightning', 'frost', 'water', 'sonic', 'steam', 'thunder', 'moonbeam', 'rainbow'];
const SHOTS = { small: [false, false], full: [true, false], beam: [true, true] };

const recording = !!process.env.RECORD_REACTIONS;
const recorded = recording ? {} : JSON.parse(readFileSync(RECORD, 'utf8'));
// one after another, in one worker, so the record is written once with every shot in it
test.describe.configure({ mode: 'serial' });
if (recording) test.afterAll(() => writeFileSync(RECORD, `${JSON.stringify(recorded, null, 1)}\n`));

for (const [shot, [big, beam]] of Object.entries(SHOTS)) {
  test(`every breath, as a ${shot} shot, does what it did`, async ({ game, page }, info) => {
    test.skip(info.project.name !== 'desktop-chrome' && info.project.name !== 'built-chrome', 'Chromium only');
    test.setTimeout(120_000);
    await page.goto('/?editor');
    await page.waitForFunction(() => gameRunning && typeof sandboxLevel === 'function');
    await page.selectOption('select[aria-label="New level"]', 'sandbox');
    await game.run(() => {
      toPlay();
      loop.update = () => {};
      loop.render = () => {};
    });
    const results = await game.run(
      ({ elements, big, beam }) => {
        const yard = [...Object.values(SANDBOX.things), ...Object.values(SANDBOX.ground)];
        const [x0, x1] = [Math.min(...yard.map((s) => s.x)) - 80, Math.max(...yard.map((s) => s.x)) + 80];
        const [y0, y1] = [Math.min(...yard.map((s) => s.y)) - 80, Math.max(...yard.map((s) => s.y)) + 80];
        const inYard = (o) => o.x >= x0 && o.x <= x1 && o.y >= y0 && o.y <= y1;
        const r2 = (v) => Math.round(v * 100) / 100;
        const flag = (v) => (v ? 1 : 0);
        const out = {};
        for (const breath of elements) {
          startPlay(ed.L, { x: SANDBOX.things.ore.x, y: SANDBOX.things.ore.y + 40 });
          seedRandom(1234);
          Object.assign(weather, { kind: 'clear', want: 'clear', level: 1, left: 9999, flash: 0, boltT: 99 });
          Object.assign(state, { clock: 0.4, time: 0 });
          updateCamera(0, true);
          // the fires indoors and the story's eggs, out of sight, smoke and sparkle on timers of their own
          for (const o of [...objects, ...eggs]) delete o.emitT;
          // a rabbit beside each thing, and a deer beside each patch of ground, each with an id of its own (an
          // animal's ways are seeded from its id, which newThing counts up)
          const beasts = [
            ...Object.values(SANDBOX.things).map((s) => ['rabbit', s.x + 14, s.y + 4]),
            ...Object.values(SANDBOX.ground).map((s) => ['deer', s.x + 20, s.y + 10]),
          ].map(([kind, x, y], i) => spawnThing({ ...newThing('animal', { kind }, x, y), id: 1e6 + i }, true));
          for (const s of yard) breathHit(s.x, s.y - 4, breath, state.PLASMA, big, beam);
          for (let t = 0; t < 6; t += MAX_STEP) update(MAX_STEP);
          let tiles = '';
          for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++)
            for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++)
              tiles += tileAt(tx, ty).toString(36);
          out[breath] = {
            things: objects
              .filter(inYard)
              .map((o) =>
                [
                  o.key,
                  r2(o.x),
                  r2(o.y),
                  flag(o.hidden),
                  flag(o.broken),
                  flag(o.burnT !== undefined),
                  flag(o.snowy > 0),
                  flag(o.charred),
                  flag(o.fall),
                  flag(o.meltT !== undefined),
                ].join(' '),
              ),
            animals: beasts.map((a) =>
              [
                a.kind,
                r2(a.x),
                r2(a.y),
                flag(alive(a)),
                a.hp,
                flag(a.roasted),
                flag(a.frozenT > 0),
                flag(a.charmT > 0),
                flag(a.sleepT > 0),
                a.state,
              ].join(' '),
            ),
            tiles,
            iced: iced.size,
            marks: marks.map((m) => `${m.kind} ${r2(m.x)} ${r2(m.y)}`),
            burning: burning.length,
            smoulder: smoulder.length,
            particles: particles.length,
            next: rand(),
          };
        }
        return out;
      },
      { elements: ELEMENTS, big, beam },
    );
    if (recording) recorded[shot] = results;
    else expect(results).toEqual(recorded[shot]);
  });
}
