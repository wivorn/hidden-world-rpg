import js from '@eslint/js';
import globals from 'globals';

// ESLint for what the type check doesn't cover. The game's files are ES modules (js/game.js lists them), so a name
// that's neither declared, imported nor the browser's is an error, as is one declared and never used.

// what js/core/crash.js, a plain script loaded before the game so it can catch the game failing to load, gives it
const CRASH = { crashGame: 'readonly', markGameRunning: 'readonly', gameRunning: 'readonly', gameCrashed: 'readonly' };

export default [
  {
    ignores: [
      'node_modules/',
      '.claude/',
      'test-results/',
      'playwright-report/',
      'eval/results/',
      'firebase-public/',
      // builds (npm run build)
      'dist/',
      '.dist-test/',
      '.dist-build-test/',
    ],
  },
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { sourceType: 'module', globals: { ...globals.browser, ...CRASH } },
    rules: {
      // leaving fields out with `const { id, ...rest } = o` is fine
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
    },
  },
  {
    files: ['js/core/crash.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, ...Object.fromEntries(Object.keys(CRASH).map((k) => [k, 'off'])) },
    },
    // its names are the game's to use
    rules: { 'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none' }] },
  },
  // the offline service worker, written into each build (scripts/build.mjs)
  { files: ['scripts/sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker } } },
  {
    files: ['**/*.mjs'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] },
  },
  // code in the browser tests runs inside the game page, with the game's names
  { files: ['test/e2e/**/*.mjs'], languageOptions: { globals: { ...globals.browser } }, rules: { 'no-undef': 'off' } },
];
