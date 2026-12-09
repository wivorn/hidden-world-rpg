import { defineConfig, devices } from '@playwright/test';

// The browser tests in test/e2e/: the real game in Chromium on a desktop and in WebKit on an iPhone, against the game
// server with Mom on her scripted lines (no model key). `npm run test:e2e` runs them; `npx playwright show-report` shows
// the last run, with a trace of every failed test.
const PORT = 3124;

export default defineConfig({
  testDir: 'test/e2e',
  // the art test's saved pictures, the same on every computer (no browser or platform in the name)
  snapshotPathTemplate: '{testDir}/art/{arg}{ext}',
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
  ],
  webServer: {
    command: 'node server.mjs',
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    // empty settings win over a local .env, so Mom never calls the model
    env: { PORT: String(PORT), GEMINI_API_KEY: '', LLM_BASE_URL: '', DIALOGUE_KEY: '' },
  },
});
