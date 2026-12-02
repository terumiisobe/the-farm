# Fix flaky "falls back to EOX once" test

**Status:** done
**Branch:** `feat/fix-flaky-eox-fallback`

## Goal
`npm test` must be deterministic. `src/App.test.jsx` › "App > falls back to EOX once when the still
fails before it decodes" (and its sibling still tests) intermittently fail with
`TypeError: Cannot read properties of null (reading 'getAttribute')`. Fix the test so CI never goes
red on a coin flip, without weakening what it proves about the README "Basemap" rule.

## Root cause (test-side, not app code)
- The tests read the map image **synchronously** right after `await screen.findByRole("heading")`:
  `src/App.test.jsx:184`, `:195`, `:240` (`container.querySelector(".bb-map__image").getAttribute(...)`).
- The `<h1>` appears in the same commit that mounts `HiveMap`, but `HiveMap` paints no layers until
  `view && size.w` (`src/bombus/bundle.js:373`). `size` is set in a layout effect
  (`bundle.js:229-236`); `view` is set in a **passive** effect (`bundle.js:237-239`), so that
  re-render is a new Scheduler task queued with `setImmediate` (`node_modules/scheduler/.../scheduler.development.js:551-564`).
- `findByRole` resolves via RTL `asyncWrapper`, which yields only one `setTimeout(0)`
  (`node_modules/@testing-library/react/dist/pure.js:91-97`). In Node, a `setTimeout(0)` vs a
  `setImmediate` queued in the same tick run in either order depending on whether ≥1 ms elapsed
  before the event loop reaches the timers phase. When the timer wins (typically the first, cold
  render of the file), the test runs before `view` exists, `.bb-map__surface` is empty, and
  `querySelector(".bb-map__image")` is `null`.
- Evidence: a dump at the failure point showed status `""` (still selected, latch fine), 0 tiles and
  an empty `.bb-map__surface`. The basemap selection and still/EOX latch logic
  (`src/App.jsx:72-85`, `src/data/resolveBasemap.js:65-124`) behave correctly. The empty map frame
  only lasts until the next task and is not visible to users.
- Related weak assertions: `expect(container.querySelector(".bb-map__tile")).toBeNull()` at
  `:185`, `:221`, `:241` passes trivially while the map is still unpainted, so today it proves nothing.
- Measured: `npx vitest run src/App.test.jsx` failed 1/30 (at `App.test.jsx:184`, the first image
  test in the file, same race). The full `npm test` had 0 failures in 20 runs on this machine, so the
  rate depends on machine load: pass/fail counts alone are weak evidence. An in-process stress loop of the same render+findBy+query pattern
  failed on its first (cold) iteration. Adding a `waitFor` for a painted layer passed 5×300/300.

## Behavior
No change to the app. The README "Basemap" rules the tests pin are unchanged: a loaded still has an
empty status line; one early still failure switches to EOX with
`Sem imagem da propriedade. Mostrando satélite com detalhe limitado.`; a second failure leaves that
choice in place; after a still has decoded, a later error does not switch to tiles.

## Acceptance criteria
- [ ] Before reading the DOM, the test waits until the map has painted a basemap layer. Suggested:
  in `renderApiFarm` (and in the inline render at `App.test.jsx:237-240`), after the heading,
  `await waitFor(() => expect(container.querySelector(".bb-map__image, .bb-map__tile")).not.toBeNull())`.
  Fix the race once in the shared helper. Do not add sleeps, timers or retries.
- [ ] `npx vitest run src/App.test.jsx` passes **50/50** consecutive runs, and the full `npm test`
  passes at least 20/20 consecutive runs (paste the loop command and the counts in the PR).
- [ ] "falls back to EOX once when the still fails before it decodes" still asserts all of these:
  the still is painted first (`.bb-map__image` src `/assets/farm-basemap.png`); after two `onerror`
  calls (`forceEox`) there is no `.bb-map__image`; a `.bb-map__tile` src contains
  `tiles.maps.eox.at`; status is exactly `STATUS_LIMITED_TILES`. "Exactly once" stays pinned: the
  second `fail()` in `forceEox` changes nothing (`nextLoadLatch` is idempotent). No assertion is
  removed, loosened (`toBeNull` → optional, `toBe` → `toContain`, …) or wrapped in a retry that
  hides a real failure.
- [ ] The sibling tests that use the same pattern ("paints the operator still…", "stays on the
  still after it has decoded", "paints the API still…", and the three `forceEox` probe tests) get
  the same wait and keep all their assertions. Their `.bb-map__tile` → `toBeNull()` checks now run
  against a painted map.
- [ ] Full suite green: `npm test` reports all 82 tests passing. `npm run build` still works.
- [ ] No changes to `src/App.jsx`, `src/data/*` or the vendored `src/bombus/*` (the root cause is
  in the test, so no app-side race test is needed). If the implementer finds an app-side race
  instead, stop and update this spec with evidence before changing app code.

## Likely files
- `src/App.test.jsx`. Import `waitFor`; add the wait to `renderApiFarm` (`:149-154`) and to the
  inline render in "paints the API still…" (`:237-240`).

## Tests to add
- None new. The existing tests become deterministic. Optional: a small `waitForMapPaint(container)`
  helper in `App.test.jsx` so later tests don't bring the race back.

## Out of scope
- Any change to app behavior, `resolveBasemap`, the latch, the probe, or status-line copy.
- Editing the vendored Bombus bundle (e.g. making `HiveMap` set `view` in a layout effect).
- Other test files (`Dashboard.test.jsx`, `src/bombus/*.test.jsx`) unless they show the same
  failure in the 20-run full-suite loop. If they do, note it in the PR and fix the same way.
- Changing the vitest config (retries, pool, isolation).

## Risks / conflicts
- No other open spec in `docs/features/`. Any feature that edits `src/App.test.jsx` should run
  after this one.
- README.md is not changed.
