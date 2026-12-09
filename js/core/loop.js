// The frame loop: every frame, update the game by the time since the last one (at most a twentieth of a second, so a
// stall doesn't throw everything forward), then draw it. An error stops the loop on the crash screen. js/boot.js
// starts it, once every script has loaded.

let last = performance.now();

function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  try {
    update(dt);
    render();
    if (!started) drawHeroPreviews();
    if (naming) drawNamingPreview();
    if (mapOpen) drawMap();
  } catch (e) {
    // the world may be half updated, so stop here rather than carry on from it
    crashGame(e);
    return;
  }
  gameRunning = true;
  requestAnimationFrame(frame);
}
