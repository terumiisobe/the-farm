# Hive QR view (public hive page, offline)

**Status:** in progress
**Branch:** `feat/hive-qr-view`

## Goal
Each hive box carries a QR sticker with a signed link to that hive. A beekeeper in the field
scans it and sees the hive's card (species, status, dates, notes). The first successful load
stores the whole meliponário on the phone, so every other hive's QR in the same meliponário
opens offline afterwards (for up to 30 days).

## Behavior
QR URL: `https://<host>/hives/<meliponarioId>/<code>#t=<token>`, e.g. `/hives/10/12#t=abc…`.
It is a phone-first single column. There is no map and no legend. The WhatsApp `BotLink`
appears only on "Código não cadastrado.". Any other path still renders the dashboard as
today.

- **Header** (36px honey logo + one line, as on the canvas), the same on every hive-route
  screen (ready, offline, loading, no cache, unknown code):
  - an `<h1>` reading "Bem-vindo ao **<meliponário name>**", with no "!" and no
    "Colmeia por QR" label. The prefix is muted (`--ink-muted`, regular); the name is bold,
    `--ink`, at 1.3× the prefix size.
  - It always stays on a single line: the line is measured (`scrollWidth` vs `clientWidth`),
    starting at 34px and shrinking in 0.5px steps (min 9px) until it fits beside the logo. It
    re-measures after `document.fonts.ready` and on resize. No wrapping, no ellipsis.
  - When the name is not known yet (loading with no cache, no cache + offline), the name part
    reads "Bombus".
  - The generic error header reads "**Bombus** - assistente de manejo" (same one-line fit,
    "Bombus" as the bold part).
- `document.title` is "Colmeia 12 · <meliponário name>" when ready, and "Bombus" otherwise.
- **Ready**: the Proposta A `HiveCard` in a page variant, full width, with no
  "Fechar detalhes" and no bottom-sheet behavior. The card always fills the viewport between
  the header and the footer and the page never scrolls (`100dvh` layout): header, species,
  tiles and status keep their size, and Notas takes the remaining height and scrolls inside
  itself when long. The decorative pots in the card header drift slowly like bubbles in water
  (7–10 s each, alternating, rise/sway/scale/fade); static under reduced motion. It is a `region` named "Detalhes da colmeia
  12" and shows:
  - the "Colmeia" eyebrow and the code;
  - the species chip (common name + italic Latin name), only when present;
  - "Adicionada em", and "Última revisão em" DD/MM/AAAA · "há N dias" ("—" when missing);
  - a "Status" row with an enlarged `StatusBadge` (about 1.45×, via app CSS, not by editing
    `src/bombus/`), above Notas (as on the canvas);
  - "Notas", with the note or "Sem notas.".
- **Footer status line** (`role="status"`, below the card):
  - online, fresh data: a small green dot (`--status-stable`, `aria-hidden`) + "Com conexão",
    with no hive count;
  - from cache (offline, failed request or link without a token): the card stays in place, and the footer has a small red dot
    (`--status-recovering`) + "Sem conexão · dados de 05/12 às 14:30" (local time when the
    snapshot was saved). There is no banner;
  - while a cached card is shown and the request is still pending, the footer is empty.
- **First load** (no usable cache):
  - title "Carregando colmeias…" (`status`);
  - text "Estamos guardando todas as colmeias deste meliponário pra você poder acessar mesmo
    sem internet.";
  - an animated `aria-hidden` icon (two pots filling) and a sliding bar. Under
    `prefers-reduced-motion: reduce` both are static.
- **Unknown code** (data loaded, code not in it): a bare `aria-hidden` X icon (no tile behind
  it, so it can't be mistaken for a button), the title
  "Código não cadastrado.", the text "Cadastre a colmeia pelo WhatsApp." (`alert`) and the
  Bombus `BotLink` styled like the dashboard's `.wa-header`, with `title="Abrir WhatsApp"` and
  `href` = `WHATSAPP_URL`. The button sits outside the message box, centred near the bottom of
  the screen with generous bottom margin (72px on the 844px board). `WHATSAPP_URL` moves out of `App.jsx` into a shared module (e.g.
  `src/contact.js`) so both screens import it. The lookup covers map hives and off-map hives
  that have a code.
- **No cache + offline**: the title "Sem internet agora.", the text "Abra este link uma vez com
  conexão. Depois ele funciona mesmo sem internet." (`alert`) and the button "Tentar novamente".
- **Generic error** (one screen for every other failure when there is no usable cache): the
  header reads "Bombus - assistente de manejo" (not the meliponário name), the title is "Algo deu errado.", the text
  is "Tente de novo em alguns instantes." (`alert`), and the button is "Tentar novamente". The
  UI never distinguishes causes. Errors are caught on the backend from its logs, so the
  frontend adds no error reporting or logging beyond the existing `console.error`. It covers:
  - a malformed path;
  - a missing or empty token with no cache;
  - 401, 403 and 404 (the cache entry is cleared first, so they always land here);
  - a server error with no cache.

  There is no separate "link inválido", "meliponário não encontrado" or server-error state. "Tentar
  novamente" refetches in place; it does not reload the URL.

## Decisions
- **Token in the URL fragment (`#t=`), one token per meliponário.**
  - Fragments are never sent to the static host or the API. They don't appear in Render
    access logs or in `Referer`. A query string or path segment would.
  - A per-meliponário token authorises one request for the whole meliponário, which is what
    lets the first scan cache every hive.
  - Tokens never expire (owner decision). Trade-off: anyone holding any one sticker can read
    the whole meliponário's public fields.
  - The page reads the token from `location.hash` and sends it only as a header, never in an
    API URL. The token is read raw from the fragment, not URL-decoded, so a `+` is kept.
- **Public endpoint (backend prerequisite, not in this repo):**
  `GET {VITE_API_BASE_URL}/v1/public/meliponarios/{id}` with `Authorization: Bearer <token>`.
  - No `X-User-Id` is sent, and `VITE_USER_ID`/`VITE_MELIPONARIO_ID` are not used on this route.
  - CORS must allow the `Authorization` header from the static-site origin.
  - Status codes: 200, 401/403 for a bad token, and 404 for an unknown meliponário. The page
    treats all three non-200 codes the same way (see the cache rules).
  - Response, with only these fields:
    ```json
    { "meliponarioId": 10, "farmName": "Meliponário Isobe", "updatedAt": "2026-12-05T14:30:00Z",
      "hives": [ { "code": "12", "status": "stable", "species": "Jataí",
                   "scientificName": "Tetragonisca angustula", "addedAt": "2024-08-14",
                   "lastInspection": "2026-10-05", "notes": "…" } ] }
    ```
  - It returns no coordinates, address, sections or basemap.
  - Token issuing (minting the token and printing the QR codes) is backend/admin work and out
    of scope here.
- **Own parser.** `src/data/publicSnapshot.js` has `parsePublicSnapshot(json)`. It validates
  `farmName` and `hives`, and keeps only the listed fields: strings trimmed, dates checked
  against `YYYY-MM-DD`, and status via `toStatusKey`. `farmSnapshot.js` (the dashboard) is
  untouched, so there is no dashboard species pass-through in this spec.
- **Routing without a router dependency.**
  - `parseRoute(pathname, hash)` in `src/data/route.js` returns `{ kind: "dashboard" }`,
    `{ kind: "hive", meliponarioId, code, token }` (`token` is `null` when `#t=` is missing
    or empty) or `{ kind: "invalid-hive" }`.
  - A valid path has a digits-only id and a code that is decoded, trimmed and non-empty. A
    trailing slash is allowed.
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
    makes no request: it shows the cache with the offline footer, or the error screen.
  - On read, the entry is re-validated with `parsePublicSnapshot`. An invalid entry, or one
    whose age is over 30 days, is removed and counts as absent.
  - Request order:
    - If `navigator.onLine === false`, skip the request and use the cache or the no-cache
      state.
    - Otherwise, show any valid cache at once, then fetch with the existing 15 s timeout. The
      timeout covers reading the body, not only the response headers.
    - While a stale cache lacks the requested code and the fetch is pending, the page shows
      the loading screen, not "Código não cadastrado.".
    - 200: save and show the fresh data.
    - Network error or timeout: cache → offline footer, or "Sem internet agora.".
    - 5xx: cache → offline footer, or the error screen.
    - 401/403/404: **clear the entry**, then show the error screen. Data the server refuses
      should not keep showing from cache.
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
Design canvas, page "Colmeia por QR" (approved 2026-12-09, version 79; private draft, 6 phone boards: pronta, sem conexão, primeira vez, código não cadastrado, sem internet e sem cache, 6 · Erro genérico). Status chip sits in its own larger "Status" row above Notas; online footer reads "Com conexão": https://claude.ai/artifact/YT4157ADEqfwhikjzjGdGF

## Acceptance criteria
- [x] Unit `parseRoute`:
  - `("/hives/10/12", "#t=abc")` → hive `{ meliponarioId: "10", code: "12", token: "abc" }`;
  - a trailing slash gives the same result;
  - `%20` in the code decodes;
  - a missing or empty `t` → hive with `token: null`;
  - `/hives/abc/12`, `/hives/10` and `/hives/10/12/x` → `invalid-hive`;
  - `/` → `dashboard`.
- [x] Unit `parsePublicSnapshot`:
  - keeps only the listed fields and trims `species`/`scientificName`;
  - drops unknown keys (e.g. `lat`, `address`) and bad dates;
  - throws on a missing `farmName` or `hives`.
- [x] Unit `snapshotCache`:
  - save → read round-trips per id, and ids don't collide;
  - the stored value contains no token;
  - corrupt JSON, the wrong `v`, or a snapshot that fails the parser reads as absent and is
    removed;
  - **30-day expiry**: 30 days exactly is kept, 30 days + 1 ms is removed (with an injected
    `now`);
  - the decision table covers offline (skip fetch), no token (skip fetch), 200, network and
    5xx with and without a cache, and 401/403/404 (cleared, then error even when a cache
    existed).
- [x] Unit `hivePage`:
  - `findHive` finds map and coded off-map hives and returns `null` otherwise;
  - `offlineNote(savedAt)` → "Sem conexão · dados de 05/12 às 14:30" (zero-padded, local time).
- [x] Unit `pwa.config.js`: `navigateFallback: "index.html"`, globs include js/css/html/woff2,
  `farm-basemap.png` is excluded, and there is no `runtimeCaching`.
- [x] RTL `HivePage` (mocked fetch, in-memory storage, fixed `today`/`now`):
  - the request goes to `/v1/public/meliponarios/10` with `Authorization: Bearer abc` and
    **without** `X-User-Id`;
  - ready shows `heading` level 1 "Bem-vindo ao <name>" (no "!"), `region`
    "Detalhes da colmeia 3", the dates, the "Status" row with the badge above "Notas", the
    note, and the `status` "Com conexão";
  - there is no "Fechar detalhes", no `application` (map), no WhatsApp link and no
    "Colmeia por QR" text.
- [x] RTL states:
  - fetch rejection with a cache → the card plus "Sem conexão · dados de …";
  - rejection without a cache → "Sem internet agora." + "Tentar novamente", and the button
    refetches;
  - unknown code → "Código não cadastrado." + "Cadastre a colmeia pelo WhatsApp." + `link`
    "Abrir WhatsApp" with `href` = `WHATSAPP_URL`;
  - 401, 403 and 404, each with a cache present → `heading` level 1 "Bombus - assistente de
    manejo", "Algo deu
    errado.", "Tente de novo em alguns instantes." and "Tentar novamente". The storage entry
    is gone, and no status code or cause appears in the text;
  - 500 without a cache → the same error screen. 500 with a cache → the card + "Sem conexão ·
    dados de …";
  - a missing token makes no fetch. It shows the card from the cache, or the error screen
    without one. A malformed path shows the error screen;
  - first load shows "Carregando colmeias…" and the guardando text.
- [x] RTL: after one successful load of `/hives/10/3#t=abc`, rendering `/hives/10/7#t=abc` with
  fetch rejecting shows hive 7 (one request cached all hives). The same with `savedAt` 31 days
  ago shows "Sem internet agora.".
- [x] Unit `fitLine` (pure helper in `src/data/`, injected measure function): shrinks in 0.5px
  steps from 34 until it fits, never below 9, and returns the 1.3× name size.
- [x] RTL: the unknown-code `link` "Abrir WhatsApp" is not inside the `alert` box.
- [x] Test (CSS scan of `app.css`): the loading and bubble-drift animations sit inside or are cancelled by
  `@media (prefers-reduced-motion: reduce)`, the dots use `var(--status-stable)` and
  `var(--status-recovering)`, and there are no hex colours.
- [x] RTL `Root`: `/` → dashboard, `/hives/10/3` + `#t=abc` → hive page. Existing tests stay
  green.
- [x] control-app (dev, mock API, 1440×900): `/hives/<id>/3#t=test-token` shows the region and
  "Com conexão", and `/hives/<id>/99#t=test-token` shows "Código não cadastrado." and the
  "Abrir WhatsApp" link. In a fresh context, `#t=wrong` shows "Algo deu errado.". Intercept the API with Playwright
  `route(..., abort)`, then `/hives/<id>/7#t=test-token` shows hive 7 + "Sem conexão · dados de".
  Use a custom Playwright script if `control-app browser` can't set routes, and say so.
- [x] Phone + real offline (custom Playwright, 390×844, `npm run build && npx vite preview` +
  mock): online scan of hive 3, wait for `navigator.serviceWorker.ready`,
  `context.setOffline(true)`, open hive 7 → it renders. With `reducedMotion: "reduce"` the
  loading bar does not animate. Report it as not verified if this isn't run.
- [x] `npm test` and `npm run build` are green. `dist/` has `sw.js` and
  `manifest.webmanifest`. Nothing under `src/bombus/` changed (except our `*.test.jsx`).

Tester evidence: all PASS, including the control-app run and the real offline phone run at
390×844 (service worker served offline, reduced motion gives 0 animations, no page scroll,
`h1` on one line). 197 tests green.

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
- **Backend prerequisites:** the public endpoint, token minting, CORS. This
  page can't ship to users until they exist. Until then, the mock covers development and tests.
- Generating, printing or managing QR codes. Editing hives or visits, and any offline write
  queue. Dashboard auth.
- Dashboard species pass-through, `visits`, a map on this route, and offline tiles or the farm
  still. Writing the cache from the dashboard.
- Install prompt UX and 192/512 app icons (offline works without them).

## Owner decisions (2026-12-09)
- Signed link (`#t=` token), `vite-plugin-pwa`, Render static site, 30-day cache expiry.
- "Código não cadastrado." gets the `BotLink` "Abrir WhatsApp".
- Tokens never expire. There is no invalid-link or meliponário-not-found state; every load
  failure without a usable cache shows the single generic "Algo deu errado." screen, with
  "Bombus" in the header and no frontend error reporting.
- Build against the local mock that serves the public-endpoint contract above; goes live when
  the backend ships the endpoint and tokens (backend work, outside this repo).
- Species field names are not in the API yet: the public endpoint defines them, and this spec's
  `species` / `scientificName` are the contract.

- Approved 2026-12-09 after the canvas review: welcome header, one-line fit, bubble drift,
  full-height card, button outside the box, "Bombus - assistente de manejo" error header.

## Open questions (owner)
None.

## Risks / conflicts
- No other open spec touches these files (Proposta A restyle is done and merged in PR #15).
- The SW is global. A bad SW or a stale precache affects the dashboard too. Mitigations are
  `autoUpdate`, `no-cache` on `/sw.js`, and a self-unregistering kill-switch SW kept ready for
  rollback.
- Tokens never expire, so a leaked sticker exposes one meliponário's public fields, including
  notes, indefinitely. The owner accepted this. Notes cached on phones persist for up to 30
  days, or until a 401/403/404.
- The fragment stays in the browser history and in home-screen shortcuts. That is accepted,
  because the sticker is public anyway.
- README gains a new public-endpoint contract next to `GET /v1/meliponarios/{id}`. The
  dashboard contract is unchanged.
