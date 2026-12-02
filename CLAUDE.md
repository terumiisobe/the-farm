# the-farm — Bombus farm dashboard

React 18 + Vite 5 single-screen dashboard for a meliponário (stingless-bee farm):
farm-name header with a WhatsApp link, and a view-only hive map that fills the
viewport. Plain JavaScript (`.jsx`), no TypeScript. UI copy is Portuguese and is
authoritative (`Estável`, `colmeias`, `setores`, …) — never translate it.

`README.md` is the detailed product spec (API contract, basemap rules, zoom caps,
status-line wording). Read the relevant section before changing behavior there.

## Commands

```bash
npm ci            # install (node_modules is not committed)
npm test          # vitest run — one-shot, ~3s, must stay green
npm run build     # production build to dist/
npm run dev       # needs .env.local with the three VITE_* vars (see .env.example)
```

Run a single test file: `npx vitest run src/data/resolveBasemap.test.js`.

## Layout

- `src/App.jsx` — loads the farm snapshot, picks the basemap, holds `WHATSAPP_URL`.
- `src/Dashboard.jsx` — the one screen (loading / ready / failed).
- `src/data/` — pure logic: `farmSnapshot` (env + `GET /v1/meliponarios/{id}`),
  `resolveBasemap`, `resolveFarmView`, `mapScale` (each has a sibling `*.test.js`) and
  `statusMap` (no unit test yet — only covered indirectly; add one when you touch it).
  `shippedDefaults.test.js` guards the shipped defaults. `example-farm.json` is a test fixture only.
- `src/bombus/` — the Bombus design system, **vendored**: every file there except the
  `*.test.jsx` files is copied from upstream (`index.js`, `react-global.js`, `bundle.*`,
  `tokens.*`, `bombus.d.ts`, `fonts/`). Never hand-edit them; the `*.test.jsx` files are ours.
  Component props are documented in `bombus.d.ts`.
- `public/assets/` — logo, hive icon, farm still image.

## Rules

- Styling uses design tokens only: `var(--ink)`, `var(--surface)`, `var(--space-4)` …
  No hard-coded colours or spacing in `app.css`.
- Every behavior change comes with a test. Put pure logic in `src/data/` and test it there;
  test UI with React Testing Library by role and accessible name.
- Never commit a real street address, house number or private geocode. Leave `address` empty.
- Never commit `.env` / `.env.local` or real API ids.
- EOX tile URL year and attribution year must change together (a test enforces it).
- Keep changes scoped to the feature; do not reformat unrelated files.

## Verifying UI changes in the real app

Use the existing harness in `.cursor/skills/control-app/` (read its `SKILL.md` and the
matching `features/*.md` recipe first). It launches Vite against a local mock API built
from `example-farm.json`, so no backend or env file is needed:

```bash
npm ci                                         # first, in a fresh worktree (launch would run npm install)
export CONTROL_APP_RUN_ID="feat-$(date +%s)"   # unique per agent
export CONTROL_APP_PORT=5173                   # pick a free port per agent
export CONTROL_APP_MOCK_PORT=8791              # pick a free port per agent
export CONTROL_APP_ARTIFACTS="/tmp/control-app-evidence/$CONTROL_APP_RUN_ID"  # don't overwrite committed evidence
# export CONTROL_APP_CHROME_BIN=/opt/pw-browsers/chromium  # only if no system Chrome is found
export PATH="$PWD/.cursor/skills/control-app/scripts:$PATH"
control-app launch && control-app doctor
# … drive with `control-app browser …`, save evidence …
control-app cleanup
```

Never kill processes by name (`pkill vite`) — other agents may be running their own instance.
The default artifacts dir `.cursor/skills/control-app/artifacts/` is committed evidence; write
there only when you mean to update it in the PR.

## Multi-agent workflow

One feature = one spec = one branch = one agent = one PR.

1. Spec: `docs/features/<slug>.md`, from `docs/features/_template.md`.
2. Branch: `feat/<slug>`. Parallel agents each work in their own git worktree.
3. Agents in `.claude/agents/`, each with a pinned model: `planner` (opus, writes the spec),
   `implementer` (sonnet, builds it with tests), `tester` (sonnet, runs tests + drives the real
   app), `reviewer` (opus, reviews the diff against the spec), `doc-writer` (sonnet, updates
   specs/README/control-app recipes), `scout` (haiku, quick lookups). Start a lead session with
   `/lead <idea>` or `/lead status` (`.claude/skills/lead/SKILL.md`); specs are indexed in
   `docs/features/README.md`. Planner, tester and reviewer are told not to edit code, but that is enforced by
   their prompts, not by permissions — they still have Bash.
4. Test gate: `.claude/hooks/run-tests.sh` runs on Stop and SubagentStop in the agent's own
   checkout. If `src/` or build config changed (uncommitted, or committed since `main`) it runs
   `npm test` and blocks the stop on failure, up to 3 times in a row, then lets it through with
   a warning. CI (test + build on every PR) is the hard gate.
5. Parallel agents must use separate worktrees: in a shared checkout one agent's half-done
   edits fail another agent's gate, and `npm ci` replaces `node_modules` under the other.
6. Don't merge red. Features touching the same files run one after another, not in parallel.
