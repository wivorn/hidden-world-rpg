// Starts the game, once every other script has loaded and registered itself: sizes the screen and runs the first
// frame. Loaded last.

resize();
last = performance.now();
requestAnimationFrame(frame);
