// When the game hits an error it can't carry on from, it stops on a screen that says so and offers a reload, instead
// of freezing with no word. Loaded before every other game script, so it also catches a script that fails to load or
// to run. Sentry's loader in index.html reports uncaught errors on its own; this reports the ones it can't see: errors
// the frame loop catches, and scripts that fail to load.

// Set once the first frame has run. Until then any error means the game never got going; after it, an error outside
// the frame (in a key or click handler, say) is reported but the game carries on.
let gameRunning = false;
let gameCrashed = false;
const markGameRunning = () => {
  gameRunning = true;
};

// The build the page came from: the commit the server was deployed from, or "dev".
const buildId = (() => {
  const v = document.querySelector('meta[name="build"]')?.content;
  return v && !v.startsWith('__') ? v : 'dev';
})();

// how: 'caught' by the frame loop, 'uncaught' (Sentry has it already), or 'load' (a script failed to load)
function crashGame(error, how = 'caught') {
  if (gameCrashed) return;
  gameCrashed = true;
  const loadFailed = how === 'load';
  if (how !== 'uncaught') {
    console.error(error);
    window.Sentry?.captureException?.(error);
  }
  window.trackEvent?.('exception', {
    description: String(error?.message || error || 'load failed').slice(0, 100),
    fatal: true,
  });
  // the game hears this and stops its sounds, which would otherwise go on looping over the stopped screen
  window.dispatchEvent(new Event('gamecrash'));
  const screen = document.getElementById('crash');
  if (!screen) return;
  document.getElementById('crash-text').textContent = loadFailed
    ? 'Part of the game didn’t load. Check your connection and reload.'
    : 'The game hit an error and stopped. Reload to carry on from your last save.';
  document.getElementById('crash-detail').textContent = loadFailed ? '' : String(error?.message || error || '');
  screen.hidden = false;
  document.getElementById('crash-reload').focus();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('crash-reload').addEventListener('click', () => location.reload());
});
// Once stopped, focus stays on the crash screen, even when scripts still loading after the error focus the start screen.
document.addEventListener('focusin', (e) => {
  const screen = document.getElementById('crash');
  if (gameCrashed && !screen.contains(e.target)) document.getElementById('crash-reload').focus();
});

// Capturing, so it also hears a <script> that fails to load, which doesn't bubble.
window.addEventListener(
  'error',
  (e) => {
    const el = e.target;
    // something on the page failing to load: only the game's own scripts matter, not analytics, Sentry or the
    // font being blocked (or out of reach offline)
    if (el !== window && el instanceof Element) {
      // the game is one module (js/game.js, or the build's js/game-<hash>.js), and fails to load as one if any file it
      // imports does; the browser names the file in the console
      if (
        el instanceof HTMLScriptElement &&
        /\/js\/(?:[\w-]+\/)*[\w-]+\.js(\?|$)/.test(el.src) &&
        !/\/js\/analytics\.js/.test(el.src)
      )
        crashGame(new Error('Failed to load ' + el.src), 'load');
      return;
    }
    if (!gameRunning) crashGame(e.error || e.message, 'uncaught');
  },
  true,
);
