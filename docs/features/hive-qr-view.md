# Hive QR view (public hive page, offline)

**Status:** draft
**Branch:** `feat/hive-qr-view`

## Goal
Each hive box carries a QR sticker with `https://<host>/hives/<meliponarioId>/<code>`. A
beekeeper in the field scans it and sees that hive's card (species, status, dates, notes). The
first successful load stores the whole meliponário on the phone, so every other hive's QR in
the same meliponário opens offline afterwards.

## Behavior
Route `/hives/:meliponarioId/:code` (e.g. `/hives/10/12`) is a phone-first single column. It
has no map, no legend and no WhatsApp link. Any other path still renders the dashboard as today.

- **Header** (same honey-block look as the dashboard header): the meliponário name as `<h1>`
  ("Bombus" until the data is loaded). `document.title` is "Colmeia 12 · Meliponário Isobe"
  when ready, and "Bombus" otherwise.
- **Ready**: the `HiveCard` look from Proposta A, full width, in a page variant with no
  "Fechar detalhes" button and no bottom-sheet behavior. It is a `region` named "Detalhes da
  colmeia 12" and shows:
  - the "Colmeia" eyebrow, the code `12` and the `StatusBadge` (`Estável` … `Vendida`);
  - the species chip: common name and the italic Latin name ("Mandaçaia *Melipona
    quadrifasciata*"), only when present;
  - "Adicionada em" DD/MM/AAAA, and "Última revisão em" DD/MM/AAAA · "há N dias", or "—" when
    either date is missing;
  - "Notas" with the note, or "Sem notas.".
  - "Últimas revisões" shows up only if `visits` ever reach the parser. Passing visits through is
    out of scope.
- **Ready, offline**: the network failed and the meliponário is cached. The page is the same as
  Ready, plus a `status` line above the card: "Sem conexão · dados de 05/12 às 14:30". The
  date and time are when the snapshot was saved, in local time. There is no expiry, so the
  date is always shown.
- **Loading** (nothing cached yet): the notice card, as on the dashboard, with
  "Carregando colmeia…" (`status`). When a cache entry exists, the page shows it at once with
  no loading screen, then swaps to the fresh data when the network answers (network-first in
  effect, without a blank screen).
- **Hive code not in this meliponário**: header with the meliponário name and the notice
  "Não encontramos a colmeia 99 neste meliponário." (`alert`). The lookup covers map hives
  *and* `offMap` hives that have a code, because a box without GPS still has a QR code.
- **Not available offline**: the network failed and there is no cache for this id. The notice
  reads "Sem conexão. Abra este link com internet uma vez para usá-lo offline." (`alert`) with
  "Tentar novamente".
- **Server error online, no cache**: "Não foi possível carregar a colmeia agora." +
  "Tentar novamente". On 401/404 the page reuses the dashboard copy ("Não foi possível
  confirmar seu acesso a este meliponário." / "Não encontramos este meliponário ou você não
  tem acesso a ele."). It does **not** fall back to the cache, and it deletes that id's cache
  entry (access revoked means the data stops showing).
- **Malformed link** (`/hives/abc/12`, `/hives/10/`, or extra segments): "Link de colmeia
  inválido." (`alert`), with no request made.

All copy above is proposed Portuguese UI text. The owner confirms it when the spec moves to `ready`.

## Decisions (made while planning)
- **No router dependency.** A pure `parseRoute(pathname)` in `src/data/route.js` returns
  `{ kind: "dashboard" }`, `{ kind: "hive", meliponarioId, code }` or `{ kind: "invalid-hive" }`.
  Only `/hives/...` is matched; everything else stays the dashboard. A new `src/Root.jsx`
  chooses `<App/>` or `<HivePage/>`, and `main.jsx` renders `<Root/>`. There is no in-app
  navigation between hives, because each QR scan is a full page load. The id must be digits
  (as in `readFarmSource`). The code is `decodeURIComponent`'d and trimmed, then matched
  exactly against `hive.code`.
- **Deep links.** Vite dev and `vite preview` already serve `index.html` for `/hives/...`
  (`appType: "spa"`). Production hosting is **not defined in the repo** (CI only tests and
  builds, and the API is on Render). The host must rewrite `/hives/*` to `/index.html`
  (open question 3). After the first visit, the service worker's `navigateFallback` serves
  deep links even without that rewrite.
- **Data: same endpoint, meliponário id from the URL.** The page calls
  `GET {VITE_API_BASE_URL}/v1/meliponarios/{idFromUrl}` with the build-time `X-User-Id`
  (`VITE_USER_ID`), like the dashboard. `VITE_MELIPONARIO_ID` is not used on this route. One
  request returns all hives, and that response is what gets cached ("load all hives on first
  try"). `farmSnapshot.js` gets a source builder for an explicit id, and `loadFarm` exposes
  the raw JSON on success (e.g. an `onSnapshot(json)` callback) so it can be cached.
- **Parser change.** `hiveDetails()` in `farmSnapshot.js` drops `species` and `scientificName`
  today, and README's hive-field table doesn't list them. It should pass them through as
  trimmed non-empty strings for map and off-map hives. This also lights up the species chip on
  the dashboard card. Whether the real API sends these fields (and under which names) is
  unknown (open question 2). `example-farm.json` has none, so add `species`/`scientificName`
  to a few fixture hives, e.g. "Jataí"/*Tetragonisca angustula* and
  "Mandaçaia"/*Melipona quadrifasciata*.
- **Snapshot cache in app code, not in the service worker.** Save `{ v: 1, savedAt, json }`
  in `localStorage` under `bombus:v1:meliponario:<id>`. The raw JSON is re-validated through
  `parseSnapshot` on read, and a corrupt or invalid entry counts as absent. Doing it in app
  code keeps staleness ("dados de …") visible to the UI, avoids opaque cross-origin caching of
  the Render API, and is unit-testable in jsdom. The pure functions live in
  `src/data/snapshotCache.js`, with the storage and clock injected.
- **Shell offline: `vite-plugin-pwa` (Workbox `generateSW`).** This is a new devDependency
  and needs owner approval; it pulls in `workbox-build`/`workbox-window`. Pin a version that
  supports Vite 5. Settings: `registerType: "autoUpdate"`, precache
  `**/*.{js,css,html,woff2,svg}` plus the hive icon, `navigateFallback: "index.html"`, no
  `runtimeCaching` for the API, `farm-basemap.png` (about 2816×2124) excluded, and
  `devOptions.enabled: false` so dev and the control-app harness are unchanged. Keep the
  options in a root `pwa.config.js` that `vite.config.js` imports, so a unit test can check
  them. It also generates `manifest.webmanifest` (name "Bombus", `lang: "pt-BR"`,
  `display: "standalone"`, `start_url: "/"`, theme from the tokens' primary).
  - The alternative is a hand-written `public/sw.js`, which needs no dependency. But Vite's
    hashed asset names aren't known to a static SW. On the first visit the page's own
    requests happen before the SW controls it, so a runtime-cache SW would miss the shell
    unless we also write a build plugin that emits the asset list. That is more code than the
    plugin it replaces.
- **SW registers on every route**, because the dashboard shares the shell. Opening the
  dashboard therefore also precaches the shell. The dashboard does **not** write the snapshot
  cache in this spec (open question 4).

## Visuals
Design canvas, page "Colmeia por QR" (private draft, 5 phone states: pronta, sem conexão, primeira vez, não encontrada, sem internet e sem cache): https://claude.ai/artifact/YT4157ADEqfwhikjzjGdGF

## Acceptance criteria
- [ ] Unit: `parseRoute` maps `/hives/10/12` → hive `{ meliponarioId: "10", code: "12" }`,
  `/hives/10/12/` (trailing slash) → same, `/hives/10/A%2012` → code `"A 12"`, `/hives/abc/12`,
  `/hives/10`, `/hives/10/12/x` → `invalid-hive`, `/` and `/anything` → `dashboard`.
- [ ] Unit: `parseSnapshot` keeps `species`/`scientificName` (trimmed, non-empty strings
  only) on map and off-map hives, and ignores non-strings.
- [ ] Unit (`snapshotCache`): save → read round-trips `{ savedAt, json }` per id, and ids
  don't collide. Corrupt JSON, wrong `v` or a snapshot that fails `parseSnapshot` reads as
  absent. Decisions are network ok → ready (save); network fail + cache → ready-offline;
  network fail + no cache → not-offline; 401/404 → failed (and the entry is removed).
  `offlineNote(savedAt)` → "Sem conexão · dados de 05/12 às 14:30" (zero-padded, local time).
- [ ] Unit: `findHive(farm, "12")` finds map hives and coded off-map hives and returns `null`
  for unknown codes.
- [ ] Unit: `pwa.config.js` has `navigateFallback: "index.html"`, precache globs include
  `js`, `css`, `html` and `woff2`, the globs exclude `farm-basemap.png`, and there is no
  runtime caching of the API origin.
- [ ] RTL (`HivePage`, mocked fetch and in-memory storage, fixed `today`): ready shows `heading`
  level 1 "Meliponário Isobe", `region` "Detalhes da colmeia 3" with `Recuperando`,
  "Adicionada em" 20/02/2025, "Última revisão em" 28/09/2026, and the fixture note. It has no
  `button` "Fechar detalhes", no map (`application`) and no WhatsApp link.
  The species chip shows for a fixture hive with species. "Sem notas." shows for a hive without notes.
- [ ] RTL: a fetch rejection with a cached entry shows the card plus `status`
  "Sem conexão · dados de …". A rejection with no entry shows the not-offline `alert` and
  "Tentar novamente", which refetches. Unknown code shows "Não encontramos a colmeia 99 neste
  meliponário.". 404 shows the dashboard not-found copy even when an entry exists, and clears
  it. A malformed path makes no fetch.
- [ ] RTL: after one successful load of `/hives/10/3`, rendering `/hives/10/7` with fetch
  rejecting shows hive 7 from the cache (one request cached every hive).
- [ ] RTL (`Root`): `/` renders the dashboard and `/hives/10/3` renders the hive page.
  Existing dashboard tests stay green.
- [ ] control-app (dev, 1440×900, mock API): `control-app browser` opens `/hives/<mock id>/3`
  and the region "Detalhes da colmeia 3" is visible. `/hives/<id>/99` shows the not-found
  notice. Then intercept the API with Playwright `route('**/v1/meliponarios/**', abort)`,
  open `/hives/<id>/7` and check the "Sem conexão · dados de" line plus hive 7. If
  `control-app browser` cannot set routes, drive it with a custom Playwright script and say so.
- [ ] Phone + full offline (custom Playwright, 390×844, against `npm run build && npx vite
  preview` with the mock API, because the SW is off in dev): load `/hives/<id>/3` online, wait
  for `navigator.serviceWorker.ready`, then `context.setOffline(true)` and open
  `/hives/<id>/7`. The page renders from the SW shell and the cached snapshot. If this isn't
  run, report it as not verified.
- [ ] `npm test` and `npm run build` are green. `dist/` contains `sw.js` and
  `manifest.webmanifest`. Nothing under `src/bombus/` changed (except our `*.test.jsx`).

## Likely files
- `src/main.jsx`: render `<Root/>` and register the SW (`virtual:pwa-register`).
- `src/Root.jsx` (new): route switch.
- `src/HivePage.jsx` (new): header, card, notices, offline line.
- `src/HiveCard.jsx`: page variant (e.g. no × when `onClose` is absent and no sheet), with
  the same markup and classes otherwise.
- `src/data/route.js` (new), `src/data/snapshotCache.js` (new), `src/data/hivePage.js` (new:
  `findHive`, `offlineNote`, page title).
- `src/data/farmSnapshot.js`: species pass-through, source for an explicit id, raw-JSON hook.
- `src/data/example-farm.json`: species on a few hives (test fixture).
- `src/app.css`: page layout for the hive route (tokens only).
- `vite.config.js`, `pwa.config.js` (new), `package.json`, `package-lock.json`.
- `index.html`: `theme-color` meta (manifest link is injected by the plugin).
- After implementation (doc-writer): `README.md` (route, offline, hive fields
  `species`/`scientificName`, host rewrite), `.cursor/skills/control-app/features/hive-qr-view.md`
  (new recipe) and the index in `features/README.md`.

## Tests to add
- `src/data/route.test.js`, `src/data/snapshotCache.test.js`, `src/data/hivePage.test.js`,
  `src/data/pwaConfig.test.js` (assertions listed above).
- `src/data/farmSnapshot.test.js`: species/scientificName pass-through.
- `src/HivePage.test.jsx`: every state above, by role and accessible name.
- `src/Root.test.jsx`: route switch.
- `src/HiveCard.test.jsx`: page variant has no "Fechar detalhes" and no grab bar. Existing
  card/sheet tests unchanged.

## Out of scope
- Generating, printing or managing QR codes/stickers.
- Editing hives or recording visits from this page, and any offline write queue.
- Auth/login for the dashboard or this page (beyond the open question on exposure).
- `visits` pass-through, a map on this route, and caching map tiles or the farm still offline.
- PWA install prompt UX and app icons (192/512 PNGs). Offline works without them. Add them
  later if the owner wants "Adicionar à tela inicial".

## Open questions (owner)
1. **Public exposure of hive data (notes may be private).** Today the dashboard ships
   `VITE_USER_ID` in the bundle, so anyone holding a link and the bundle can already read the
   whole snapshot. A printed QR makes this far more visible. Options:
   a. *(recommended)* A **public endpoint with a whitelisted field set**, e.g.
      `GET /v1/public/meliponarios/{id}` returning farm name + per hive `code`, `status`,
      `species`, `scientificName`, `addedAt`, `lastInspection`, and `notes` only if the owner
      marks them public. Keep ids non-guessable (or use b).
   b. A **signed token in the QR** (`/hives/<id>/<code>?t=<hmac>` or an opaque slug) that the
      API verifies. The page stays public, but links can't be enumerated by guessing ids.
   c. Accept the current endpoint and `X-User-Id` as-is (fastest, and exposes all notes to
      anyone who scans or guesses ids).
   d. Require login. That conflicts with offline field use and is not recommended.
   The spec above implements (c) as the transport and stays compatible with (a)/(b), since
   only the URL builder and headers change.
2. **Does the API send `species` / `scientificName`** (and with these names)? If not, the
   backend must add them, otherwise the chip never shows. The parser change ships either way.
3. **Where is the frontend hosted?** We need the `/hives/*` → `/index.html` rewrite (Netlify
   `_redirects`, Vercel `rewrites`, Render static "Rewrite" rule, GitHub Pages `404.html`
   trick…). Recommended: a host with a rewrite rule. Note that GitHub Pages cannot do a true
   rewrite.
4. **Should opening the dashboard also save the snapshot cache** (priming offline QR use for
   the owner's phone)? Recommended: yes, as a small follow-up spec, to keep `App.jsx` out of
   this one.
5. **Approve the new devDependency `vite-plugin-pwa`** (+ Workbox transitive deps).
   Recommended: yes. The alternative is a hand-written SW plus a build plugin (see Decisions).
6. **Cache privacy/expiry:** cached notes stay on the beekeeper's phone indefinitely.
   Recommended: no expiry, show the "dados de …" date, and clear on 401/404. Alternatively,
   drop entries older than N days.

## Risks / conflicts
- **Proposta A restyle** (`docs/features/proposta-a-restyle.md`, listed as `in progress`)
  touches the same `src/HiveCard.jsx`, `src/HiveCard.test.jsx`, `src/app.css`, `README.md` and
  control-app recipes. Do not build these in parallel. Start this one after that spec is marked
  `done`.
- The SW is global. A bad SW or a stale precache affects the dashboard too. `autoUpdate`
  reduces stale-shell windows, and a rollback needs a kill-switch SW (self-unregistering) ready.
- Adding species to `example-farm.json` changes what the control-app mock shows on the
  dashboard card (the species chip appears). Recipes and evidence that assert card text may
  need updating, and the restyle's "chip only when present" tests use their own hives.
- README changes: the "Connect your data" hive-field table (+ `species`, `scientificName`), a
  new route/offline section, and the hosting rewrite requirement.
- Mock API (`scripts/lib/mock-api.mjs`) accepts any numeric id, so `/hives/<any digits>/…`
  resolves to the same fixture in the harness.
