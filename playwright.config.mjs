import { defineConfig, devices } from '@playwright/test';

// The browser tests in test/e2e/: the real game in Chromium on a desktop and in WebKit on an iPhone, against the game
// server with Mom on her scripted lines (no model key). `npm run test:e2e` runs them; `npx playwright show-report` shows
// the last run, with a trace of every failed test.
// another copy of the game (a git worktree) can run its tests at the same time on ports of its own (PW_PORT)
const PORT = Number(process.env.PW_PORT) || 3124;
// the built game (npm run build), as Cloud Run serves it
const BUILT_PORT = PORT + 1;

export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } } },
    { name: 'iphone-webkit', use: { ...devices['iPhone 15'] } },
    // the same tests on the built game, but the crash test, which stops source scripts loading
    {
      name: 'built-chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        baseURL: `http://127.0.0.1:${BUILT_PORT}`,
      },
      testIgnore: ['crash.spec.mjs'],
    },
  ],
  // empty settings win over a local .env, so Mom never calls the model
  webServer: [
    {
      command: 'node server.mjs',
      url: `http://127.0.0.1:${PORT}/`,
      reuseExistingServer: !process.env.CI,
      env: { PORT: String(PORT), GEMINI_API_KEY: '', LLM_BASE_URL: '', DIALOGUE_KEY: '' },
    },
    {
      command: 'node scripts/build.mjs .dist-test && node server.mjs',
      url: `http://127.0.0.1:${BUILT_PORT}/`,
      reuseExistingServer: false,
      env: {
        PORT: String(BUILT_PORT),
        SERVE_DIST: '.dist-test',
        GEMINI_API_KEY: '',
        LLM_BASE_URL: '',
        DIALOGUE_KEY: '',
      },
    },
  ],
});
