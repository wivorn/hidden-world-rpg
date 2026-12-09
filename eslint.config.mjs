import js from '@eslint/js';
import globals from 'globals';

// ESLint for what the type check doesn't cover. The game's scripts share one global scope (see CLAUDE.md), so names
// from other scripts look undefined and top-level ones look unused to ESLint; the type check and
// test/global-names.test.mjs cover those instead.
export default [
  {
    ignores: [
      'node_modules/',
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
    languageOptions: { sourceType: 'script', globals: { ...globals.browser } },
    rules: {
      'no-undef': 'off',
      // leaving fields out with `const { id, ...rest } = o` is fine
      'no-unused-vars': ['error', { vars: 'local', args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      'no-redeclare': 'off',
    },
  },
  { files: ['js/analytics.js'], languageOptions: { sourceType: 'module' } },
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
