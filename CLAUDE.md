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
- `src/data/` — pure logic, each module with a sibling `*.test.js`:
  `farmSnapshot` (env + `GET /v1/meliponarios/{id}`), `resolveBasemap`,
  `resolveFarmView`, `statusMap`, `mapScale`. `example-farm.json` is a test fixture only.
- `src/bombus/` — the Bombus design system, **vendored**. Do not hand-edit
  `bundle.js`, `bundle.css`, `tokens.*`, `bombus.d.ts`. The `*.test.jsx` files there
  are ours and may change. Component props are documented in `bombus.d.ts`.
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
export CONTROL_APP_RUN_ID="feat-$(date +%s)"   # unique per agent
export CONTROL_APP_PORT=5173                   # pick a free port per agent
export CONTROL_APP_MOCK_PORT=8791              # pick a free port per agent
export CONTROL_APP_CHROME_BIN=/opt/pw-browsers/chromium   # in Claude cloud sessions, if no system Chrome
export PATH="$PWD/.cursor/skills/control-app/scripts:$PATH"
control-app launch && control-app doctor
# … drive with `control-app browser …`, save evidence …
control-app cleanup
```

Never kill processes by name (`pkill vite`) — other agents may be running their own instance.

## Multi-agent workflow

One feature = one spec = one branch = one agent = one PR.

1. Spec: `docs/features/<slug>.md`, from `docs/features/_template.md`.
2. Branch: `feat/<slug>`. Parallel agents each work in their own git worktree.
3. Agents in `.claude/agents/`: `planner` (writes the spec, read-only on code),
   `implementer` (builds it with tests), `tester` (runs tests + drives the real app),
   `reviewer` (read-only review of the diff against the spec).
4. A Stop hook runs `npm test` whenever `src/` changed; CI runs test + build on every PR.
5. Don't merge red. Features touching the same files run one after another, not in parallel.
