# the-farm — Bombus farm dashboard

React 18 + Vite single-screen dashboard for a meliponário (stingless-bee farm): farm-name header, WhatsApp link, view-only hive map. Data comes from `GET /v1/meliponarios/{id}`. UI copy is **Portuguese** and authoritative (`Estável`, `colmeias`, `setores`).

## Commands
- `npm install` · `npm run dev` (needs `.env.local` from `.env.example`) · `npm run build`
- `npm test` — Vitest + Testing Library (jsdom). Must pass before any PR.
- UI proof: `.cursor/skills/control-app/SKILL.md` (`control-app launch` → `doctor` → drive → `cleanup`). Uses a local mock API; never hits the real backend.

## Layout
- `src/App.jsx`, `src/Dashboard.jsx` — app shell
- `src/data/` — pure logic (snapshot loading, basemap resolution, map scale, status map) with co-located `*.test.js`
- `src/bombus/` — vendored design system. **Do not hand-edit** `bundle.*`, `tokens.*`; tests in that folder are ours.
- `docs/specs/` — feature specs (source of truth for planned/shipped behavior)
- `.claude/` — lead-agent skill and subagent roles

## Conventions
- Conventional commits with scope: `feat(map): …`, `fix(app): …`, `test(a11y): …`, `docs(spec): …`
- One feature/workstream per branch and per PR; squash-merge.
- Every behavior change ships with: tests, updated spec in `docs/specs/`, README updated if setup/config/payload changed, control-app feature file updated if a user-visible surface changed.
- Accessibility: prefer ARIA roles/names; keep the desktop viewport with no page scroll.

## Guardrails
- Never commit secrets, `.env.local`, a street address, or a private geocode (see README).
- Keep EOX mosaic year in `tiles` and `attribution` in sync (tests enforce).
