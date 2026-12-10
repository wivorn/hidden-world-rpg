// What the game's scripts use from outside them, for the type check (jsconfig.json).

interface Window {
  // set by js/analytics.js once Firebase Analytics loads, on the deployed game only
  trackEvent?: (name: string, params?: Record<string, unknown>) => void;
  // Sentry's loader script, in the <head> of index.html
  Sentry?: { captureException?: (error: unknown) => void };
  sentryOnLoad?: () => void;
  // the dev console's debug overlay (js/dev/dev.js, loaded with ?dev), drawn by render()
  devDraw?: (cx: number, cy: number) => void;
  // Safari before 14.1
  webkitAudioContext?: typeof AudioContext;
  // extracted from #dialogue= / ?dialogue= in <head> before Sentry loads
  dialogueKeyEntry?: string | null;
}
