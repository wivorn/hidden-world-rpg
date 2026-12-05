# Numina (hidden-world-rpg)

## The game scripts share one global scope

The game in `js/` has no modules and no build step: `index.html` loads each file as a plain `<script>` (only
`js/analytics.js` is a module), and `?editor` adds `js/level.js` and `js/editor.js` the same way. Every top-level
`function`, `const`, `let` and `class` in all of them, and in the inline scripts in `index.html`, lands in one global
scope.

So a name declared at the top level of two files collides:

- A second `function` with the same name silently replaces the first, for every caller, in whichever file loads later.
  That is how trees stopped falling: `pirates.js` declared its own `fell(c, asleep)`, which replaced `craft.js`'s
  `fell(o)`.
- A second `const` or `let` stops the whole page from loading.

**Before adding or renaming any top-level name in these files, search all of `js/` and `index.html` for it**
(`grep -rnw NAME js/ index.html`). If the name is already taken, choose a more specific one (`knockDown`, `thawIce`,
`letGoOfFin`, `warnTooDeep` are the renames that fixed the last clashes). The same goes for a second declaration of a
name inside one file.

`npm test` checks this (`test/global-names.test.mjs`) and fails on any name declared twice. Run it after changing the
game scripts. The deploy workflow runs it too, so a clash blocks the deploy.

## Commits

Commit as the repo's configured git user, with no `Co-Authored-By` trailer and no "Generated with Claude Code" line.
Pushing to `master` deploys (see `.github/workflows/deploy.yml`).
