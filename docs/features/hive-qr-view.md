# Hive QR view (public hive page, offline)

**Status:** draft
**Branch:** `feat/hive-qr-view`

## Goal
Each hive box carries a QR sticker with a signed link to that hive. A beekeeper in the field
scans it and sees the hive's card (species, status, dates, notes). The first successful load
stores the whole meliponário on the phone, so every other hive's QR in the same meliponário
opens offline afterwards (for up to 30 days).

## Behavior
QR URL: `https://<host>/hives/<meliponarioId>/<code>#t=<token>`, e.g. `/hives/10/12#t=abc…`.
It is a phone-first single column. There is no map, no legend and no WhatsApp `BotLink`.
Any other path still renders the dashboard as today.

- **Header** (honey-block look from the dashboard): the meliponário name only, as `<h1>`,
  with no "Colmeia por QR" label. It reads "Bombus" until data is available.
  `document.title` is "Colmeia 12 · Meliponário Isobe" when ready, and "Bombus" otherwise.
- **Ready**: the Proposta A `HiveCard` in a page variant, full width, with no
  "Fechar detalhes" and no bottom-sheet behavior. It is a `region` named "Detalhes da colmeia
  12" and shows:
  - the "Colmeia" eyebrow, code, and `StatusBadge`;
  - the species chip (common name + italic Latin name), only when present;
  - "Adicionada em", and "Última revisão em" DD/MM/AAAA · "há N dias" ("—" when missing);
  - "Notas", with the note or "Sem notas.".
- **Footer status line** (`role="status"`, below the card):
  - online, fresh data: a small green dot (`--status-stable`, `aria-hidden`) + "Com internet",
    with no hive count;
  - offline, from cache: the card stays in place, and the footer has a small red dot
    (`--status-recovering`) + "Sem conexão · dados de 05/12 às 14:30" (local time when the
    snapshot was saved). There is no banner;
  - while a cached card is shown and the request is still pending, the footer is empty.
- **First load** (no usable cache):
  - title "Carregando colmeias…" (`status`);
  - text "Estamos guardando todas as colmeias deste meliponário pra você poder acessar mesmo
    sem internet.";
  - an animated `aria-hidden` icon (two pots filling) and a sliding bar. Under
    `prefers-reduced-motion: reduce` both are static.
- **Unknown code** (data loaded, code not in it): an `aria-hidden` X icon, the title
  "Código não cadastrado.", the text "Cadastre a colmeia pelo WhatsApp." (`alert`) and an
  "Abrir WhatsApp" link button to `WHATSAPP_URL` (owner decision). The lookup covers map hives and
  off-map hives that have a code.
- **No cache + offline**: the title "Sem internet agora.", the text "Abra este link uma vez com
  conexão. Depois ele funciona mesmo sem internet." (`alert`) and the button "Tentar novamente".
- **States drawn on the canvas as boards 6–8 (copy pending owner approval of those boards):**
  - invalid/expired token (401/403), missing token or malformed path: "Link inválido ou
    expirado." / "Peça um novo QR code pelo WhatsApp." (`alert`) + "Abrir WhatsApp" link button. No request is made when the
    token or path is missing or malformed;
  - meliponário 404: "Não encontramos este meliponário." / "Confira se o QR code é deste meliponário." (`alert`);
  - server error online, no cache: "Não foi possível carregar as colmeias agora." /
    "Tente de novo em alguns instantes." + "Tentar novamente".

## Decisions
- **Token in the URL fragment (`#t=`), one token per meliponário.**
  - Fragments are never sent to the static host or the API. They don't appear in Render
    access logs or in `Referer`. A query string or path segment would.
  - A per-meliponário token authorises one request for the whole meliponário, which is what
    lets the first scan cache every hive.
  - Trade-off: anyone holding any one sticker can read the whole meliponário's public fields.
    Revoking means rotating the token and reprinting the stickers.
  - The page reads the token from `location.hash` and sends it only as a header, never in an
    API URL.
- **Public endpoint (backend prerequisite, not in this repo):**
  `GET {VITE_API_BASE_URL}/v1/public/meliponarios/{id}` with `Authorization: Bearer <token>`.
  - No `X-User-Id` is sent, and `VITE_USER_ID`/`VITE_MELIPONARIO_ID` are not used on this route.
  - CORS must allow the `Authorization` header from the static-site origin.
  - Status codes: 200, 401/403 for a bad or expired token, and 404 for an unknown meliponário.
  - Response, with only these fields:
    ```json
    { "meliponarioId": 10, "farmName": "Meliponário Isobe", "updatedAt": "2026-12-05T14:30:00Z",
      "hives": [ { "code": "12", "status": "stable", "species": "Jataí",
                   "scientificName": "Tetragonisca angustula", "addedAt": "2024-08-14",
                   "lastInspection": "2026-10-05", "notes": "…" } ] }
    ```
  - It returns no coordinates, address, sections or basemap.
  - Token issuing (who mints and rotates them, and prints the QR codes) is backend/admin work
    and out of scope here.
- **Own parser.** `src/data/publicSnapshot.js` has `parsePublicSnapshot(json)`. It validates
  `farmName` and `hives`, and keeps only the listed fields: strings trimmed, dates checked
  against `YYYY-MM-DD`, and status via `toStatusKey`. `farmSnapshot.js` (the dashboard) is
  untouched, so there is no dashboard species pass-through in this spec.
- **Routing without a router dependency.**
  - `parseRoute(pathname, hash)` in `src/data/route.js` returns `{ kind: "dashboard" }`,
    `{ kind: "hive", meliponarioId, code, token }` or `{ kind: "invalid-hive" }`.
  - Valid means: the id is digits, the code is decoded and trimmed and non-empty, and the
    token is non-empty. A trailing slash is allowed.
  - A new `src/Root.jsx` picks `<App/>` or `<HivePage/>`, and `main.jsx` renders `<Root/>`.
- **Hosting: Render static site.** Add a Redirects/Rewrites rule: Source `/*`, Destination
  `/index.html`, Action **Rewrite**.
  - Render serves existing files before applying rules, so `/assets/*`, `/sw.js` and
    `/manifest.webmanifest` are unaffected.
  - Also add a header rule `/sw.js` → `Cache-Control: no-cache`, so service-worker updates
    reach phones.
  - This is configured in the Render dashboard; the doc-writer documents it in README. If the
    owner uses a Blueprint, the same rule goes in `render.yaml` `routes`.
  - After the first visit, the service worker's `navigateFallback` serves deep links offline.
- **Snapshot cache in app code** (`src/data/snapshotCache.js`, pure functions with injected
  storage and clock), in `localStorage`.
  - Key `bombus:v1:public-meliponario:<id>`, value `{ v: 1, savedAt, json }`.
  - **The token is never stored.** Each sticker already carries it. A link without a token
    is invalid and does not show the cache.
  - On read, the entry is re-validated with `parsePublicSnapshot`. An invalid entry, or one
    whose age is over 30 days, is removed and counts as absent.
  - Request order:
    - If `navigator.onLine === false`, skip the request and use the cache or the no-cache
      state.
    - Otherwise, show any valid cache at once, then fetch with the existing 15 s timeout.
    - 200: save and show the fresh data.
    - Network error, timeout or 5xx: cache → offline footer, or the no-cache state.
    - 401/403/404: clear the entry and show the matching error.
- **Service worker: `vite-plugin-pwa` (approved)** with Workbox `generateSW`. Pin a version
  that supports Vite 5.
  - Settings: `registerType: "autoUpdate"`, precache `**/*.{js,css,html,woff2,svg}`,
    `navigateFallback: "index.html"`, no `runtimeCaching` (the API is never cached by the SW),
    `farm-basemap.png` excluded, and `devOptions.enabled: false` (dev and the harness are
    unchanged).
  - The options live in a root `pwa.config.js` imported by `vite.config.js`.
  - The manifest: `name` "Bombus", `lang` "pt-BR", `display` "standalone".
  - The SW registers on every route.

## Visuals
Design canvas, page "Colmeia por QR" (private draft, 8 phone states: pronta, sem conexão, primeira vez, código não cadastrado, sem internet e sem cache, link inválido, meliponário não encontrado, erro no servidor). Status chip sits in its own larger "Status" row above Notas; online footer reads "Com conexão": https://claude.ai/artifact/YT4157ADEqfwhikjzjGdGF

## Acceptance criteria
- [ ] Unit `parseRoute`:
  - `("/hives/10/12", "#t=abc")` → hive `{ meliponarioId: "10", code: "12", token: "abc" }`;
  - a trailing slash gives the same result;
  - `%20` in the code decodes;
  - a missing or empty `t`, `/hives/abc/12`, `/hives/10` and `/hives/10/12/x` → `invalid-hive`;
  - `/` → `dashboard`.
- [ ] Unit `parsePublicSnapshot`:
  - keeps only the listed fields and trims `species`/`scientificName`;
  - drops unknown keys (e.g. `lat`, `address`) and bad dates;
  - throws on a missing `farmName` or `hives`.
- [ ] Unit `snapshotCache`:
  - save → read round-trips per id, and ids don't collide;
  - the stored value contains no token;
  - corrupt JSON, the wrong `v`, or a snapshot that fails the parser reads as absent and is
    removed;
  - **30-day expiry**: 30 days exactly is kept, 30 days + 1 ms is removed (with an injected
    `now`);
  - the decision table covers offline (skip fetch), 200, network/5xx with and without a
    cache, and 401/403/404 (cleared).
- [ ] Unit `hivePage`:
  - `findHive` finds map and coded off-map hives and returns `null` otherwise;
  - `offlineNote(savedAt)` → "Sem conexão · dados de 05/12 às 14:30" (zero-padded, local time).
- [ ] Unit `pwa.config.js`: `navigateFallback: "index.html"`, globs include js/css/html/woff2,
  `farm-basemap.png` is excluded, and there is no `runtimeCaching`.
- [ ] RTL `HivePage` (mocked fetch, in-memory storage, fixed `today`/`now`):
  - the request goes to `/v1/public/meliponarios/10` with `Authorization: Bearer abc` and
    **without** `X-User-Id`;
  - ready shows `heading` level 1 with the meliponário name, `region`
    "Detalhes da colmeia 3", the dates, the note, and the `status` "Com internet";
  - there is no "Fechar detalhes", no `application` (map), no WhatsApp link and no
    "Colmeia por QR" text.
- [ ] RTL states:
  - fetch rejection with a cache → the card plus "Sem conexão · dados de …";
  - rejection without a cache → "Sem internet agora." + "Tentar novamente", and the button
    refetches;
  - unknown code → "Código não cadastrado." + "Cadastre a colmeia pelo WhatsApp.";
  - 401 and 403 → "Link inválido ou expirado." and the cache is cleared;
  - a missing token makes no fetch;
  - first load shows "Carregando colmeias…" and the guardando text.
- [ ] RTL: after one successful load of `/hives/10/3#t=abc`, rendering `/hives/10/7#t=abc` with
  fetch rejecting shows hive 7 (one request cached all hives). The same with `savedAt` 31 days
  ago shows "Sem internet agora.".
- [ ] Test (CSS scan of `app.css`): the loading animations sit inside or are cancelled by
  `@media (prefers-reduced-motion: reduce)`, the dots use `var(--status-stable)` and
  `var(--status-recovering)`, and there are no hex colours.
- [ ] RTL `Root`: `/` → dashboard, `/hives/10/3` + `#t=abc` → hive page. Existing tests stay
  green.
- [ ] control-app (dev, mock API, 1440×900): `/hives/<id>/3#t=test-token` shows the region and
  "Com internet", and `/hives/<id>/99#t=test-token` shows "Código não cadastrado.". With
  `#t=wrong`, the page shows "Link inválido ou expirado.". Intercept the API with Playwright
  `route(..., abort)`, then `/hives/<id>/7#t=test-token` shows hive 7 + "Sem conexão · dados de".
  Use a custom Playwright script if `control-app browser` can't set routes, and say so.
- [ ] Phone + real offline (custom Playwright, 390×844, `npm run build && npx vite preview` +
  mock): online scan of hive 3, wait for `navigator.serviceWorker.ready`,
  `context.setOffline(true)`, open hive 7 → it renders. With `reducedMotion: "reduce"` the
  loading bar does not animate. Report it as not verified if this isn't run.
- [ ] `npm test` and `npm run build` are green. `dist/` has `sw.js` and
  `manifest.webmanifest`. Nothing under `src/bombus/` changed (except our `*.test.jsx`).

## Likely files
- `src/main.jsx` (render `<Root/>`, register the SW), `src/Root.jsx` (new), `src/HivePage.jsx`
  (new), `src/HiveCard.jsx` (page variant: no × or sheet when `onClose` is absent).
- `src/Decor.jsx` (pot-filling loading icon, X icon), `src/app.css` (page, footer dots,
  animations + reduced-motion; tokens only).
- `src/data/route.js`, `src/data/publicSnapshot.js`, `src/data/snapshotCache.js`,
  `src/data/hivePage.js` (all new).
- `src/data/example-farm.json`: add `species`/`scientificName` to a few hives (test fixture;
  the dashboard parser ignores them).
- `.cursor/skills/control-app/scripts/lib/mock-api.mjs`: serve
  `GET /v1/public/meliponarios/:id` from the fixture, projected to the public fields, accepting
  only `Bearer test-token` (401 otherwise) and allowing `Authorization` in CORS.
- `vite.config.js`, `pwa.config.js` (new), `package.json`, `package-lock.json`, `index.html`
  (`theme-color`).
- After implementation (doc-writer): `README.md` (route, QR URL format, public endpoint
  contract, offline + 30-day expiry, Render rewrite and `sw.js` header), a new
  `.cursor/skills/control-app/features/hive-qr-view.md` recipe and the index in
  `features/README.md`.

## Tests to add
- `src/data/route.test.js`, `publicSnapshot.test.js`, `snapshotCache.test.js`,
  `hivePage.test.js`, `pwaConfig.test.js` (as above).
- `src/HivePage.test.jsx` (all states, request headers, footer), `src/Root.test.jsx`.
- `src/HiveCard.test.jsx`: the page variant has no "Fechar detalhes" and no grab bar.
- The reduced-motion and dot-token CSS scan (in `HivePage.test.jsx` or alongside the
  existing `app.css` scan).

## Out of scope
- **Backend prerequisites:** the public endpoint, token minting/rotation/expiry, CORS. This
  page can't ship to users until they exist. Until then, the mock covers development and tests.
- Generating, printing or managing QR codes. Editing hives or visits, and any offline write
  queue. Dashboard auth.
- Dashboard species pass-through, `visits`, a map on this route, and offline tiles or the farm
  still. Writing the cache from the dashboard.
- Install prompt UX and 192/512 app icons (offline works without them).

## Owner decisions (2026-12-09)
- Signed link (`#t=` token), `vite-plugin-pwa`, Render static site, 30-day cache expiry.
- "Código não cadastrado." gets an "Abrir WhatsApp" link button.
- Build against the local mock that serves the public-endpoint contract above; goes live when
  the backend ships the endpoint and tokens (backend work, outside this repo).
- Species field names are not in the API yet: the public endpoint defines them, and this spec's
  `species` / `scientificName` are the contract.

## Open questions (owner)
1. Approve the copy on canvas boards 6–8 (link inválido, meliponário não encontrado, erro).

## Risks / conflicts
- No other open spec touches these files (Proposta A restyle is done and merged in PR #15).
- The SW is global. A bad SW or a stale precache affects the dashboard too. Mitigations are
  `autoUpdate`, `no-cache` on `/sw.js`, and a self-unregistering kill-switch SW kept ready for
  rollback.
- A leaked sticker exposes one meliponário's public fields, including notes, until the token
  is rotated. Notes cached on phones persist for up to 30 days, or until a 401/403/404.
- The fragment stays in the browser history and in home-screen shortcuts. That is accepted,
  because the sticker is public anyway.
- README gains a new public-endpoint contract next to `GET /v1/meliponarios/{id}`. The
  dashboard contract is unchanged.
