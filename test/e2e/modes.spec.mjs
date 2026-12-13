import { test, expect } from './game.mjs';

test('sit on a stool at home and get up again', async ({ game, page }) => {
  await game.at('leftHome');
  await game.run(() => {
    dev.tp('room:home');
    const stool = objects.find((o) => o.key === 'stool' && inRoom(ROOMS.home, o));
    Object.assign(player, standSpotNear(player, stool.x, stool.y + 7));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Sit on the stool');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !!player.seat && !state.hop)).toBe(true);
  await expect.poll(() => game.run(() => promptText)).toContain('Get up');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !player.seat && !state.hop)).toBe(true);
});

test('sit on outdoor benches, indoor hall benches, and the throne', async ({ game, page }) => {
  await game.at('leftHome');

  // Outdoor bench in the town square
  await game.run(() => {
    const bench = objects.find((o) => o.key === 'bench' && o.y < MAP_H * TILE);
    Object.assign(player, standSpotNear(player, bench.x - 6, bench.y + 7));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Sit on the bench');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => player.seat?.key === 'bench' && !state.hop)).toBe(true);
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !player.seat && !state.hop)).toBe(true);

  // Indoor bench in the Great Hall (south bench faces up toward the long table)
  await game.run(() => {
    dev.tp('room:hall');
    const benches = objects.filter((o) => o.key === 'bench' && inRoom(ROOMS.hall, o));
    const south = benches.reduce((a, b) => (b.y > a.y ? b : a));
    Object.assign(player, standSpotNear(player, south.x, south.y + 7));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Sit on the bench');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => player.seat?.key === 'bench' && !state.hop)).toBe(true);
  expect(await game.run(() => player.dir)).toBe('up');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !player.seat && !state.hop)).toBe(true);

  // Throne in the Great Hall triggers a playful remark
  await game.run(() => {
    const throne = objects.find((o) => o.key === 'throne' && inRoom(ROOMS.hall, o));
    Object.assign(player, standSpotNear(player, throne.x, throne.y + 7));
  });
  await expect.poll(() => game.run(() => promptText)).toContain('Sit on the throne');
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => player.seat?.key === 'throne' && !state.hop)).toBe(true);
  expect(await game.run(() => player.dir)).toBe('down');
  await expect.poll(() => game.run(() => playerBubble.classList.contains('show') || state.playerSayT > 0)).toBe(true);
  await page.keyboard.press('Space');
  await expect.poll(() => game.run(() => !player.seat && !state.hop)).toBe(true);
});

test('ride the grown dragon: get on, take off, fly, and land', async ({ game, page }) => {
  await game.at('grownDragon');
  // it settles on a perch beside the player once it's grown
  expect(await game.playUntil(() => dragons.at(-1).perched, 60)).toBe(true);
  await game.run(() => {
    const d = dragons.at(-1);
    Object.assign(player, standSpotNear(player, d.x, d.y + 16));
  });
  await expect.poll(() => game.run(() => promptText)).toContain(`Ride`);
  await page.keyboard.press('Space');
  expect(await game.playUntil(() => state.flight?.mode === 'fly')).toBe(true);

  const from = await game.run(() => ({ x: state.flight.x, y: state.flight.y }));
  await page.keyboard.down('ArrowLeft');
  await game.play(1.2);
  await page.keyboard.up('ArrowLeft');
  expect(await game.run(({ x }) => state.flight.x < x - 20, from)).toBe(true);

  // back over open ground, and down
  await game.run(({ x, y }) => Object.assign(state.flight, { x, y }), from);
  await expect.poll(() => game.run(() => promptText)).toContain('SPACE  Land');
  await page.keyboard.press('Space');
  expect(await game.playUntil(() => !state.flight && !state.hop)).toBe(true);
});
