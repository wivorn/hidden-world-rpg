import { test, expect } from './game.mjs';

// The art, compared with saved pictures (test/e2e/art/): one sheet per group in the art gallery (js/dev/gallery.js), so a
// change to a sprite, a character, the ground or a seeded sprite shows up as a before/after/diff picture in the report
// (npx playwright show-report). A refactor shouldn't change any of them. After changing the art on purpose, look over
// the report, then record the new pictures with `npm run test:art:update`.
test('the art looks as it did', async ({ game, page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chrome', 'the pixels are compared in one browser');
  test.setTimeout(120_000);
  await page.goto('/?gallery');
  await page.waitForSelector('#gallery .group');
  const sheets = await game.run(() =>
    galleryGroups().map((g) => ({
      section: g.section,
      name: g.name,
      png: gallerySheet(g.items).toDataURL('image/png'),
    })),
  );
  expect(sheets.length).toBeGreaterThan(100);
  for (const { section, name, png } of sheets) {
    expect
      .soft(Buffer.from(png.split(',')[1], 'base64'), `${section}/${name}`)
      // exactly: Playwright's default lets each pixel's colour drift a little, which hides a subtle change in the art
      .toMatchSnapshot([section, `${name}.png`], { threshold: 0, maxDiffPixels: 0 });
  }
});
