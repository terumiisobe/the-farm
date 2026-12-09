# Bombus — starter

A ready-to-run React 18 + Vite app with the Bombus design system wired in: the
dashboard (farm name from the API, view-only hive map, hive card, WhatsApp link).

## Run it

```bash
npm install
cp .env.example .env.local   # set the real API origin, meliponário id, and user id
npm run dev                  # http://localhost:5173 — requires the three Vite env vars
npm run build                # production files in dist/
```

## What's where

```
src/
  bombus/              ← the design system (copied from the Bombus artifact — don't edit by hand)
    index.js           one import for everything: tokens, fonts, styles, components
    tokens.css         colours, spacing, radii, fonts as CSS variables (--primary, --surface…)
    tokens.json        the source of tokens.css
    bundle.js / .css   the components
    bombus.d.ts        props of every component (documentation)
    fonts/             Outfit, Atkinson Hyperlegible, JetBrains Mono
  data/
    example-farm.json  test fixture: operator still + bounds, EOX fallback, sections, hives
    farmSnapshot.js    reads the Vite env and GET /v1/meliponarios/{id}
    resolveBasemap.js  picks the farm still, EOX tiles, or the sample image
    resolveFarmView.js chooses where the camera looks from hive GPS, farm centre, or a still box
    hiveSummary.js     legend counts, total line, DD/MM/AAAA dates, "há N dias", phone sheet summary
    statusMap.js       turns your backend's hives into what the map expects
  Dashboard.jsx        the app's single screen (loading / ready / failed): honey-block header, map stage, notice card
  HiveCard.jsx         hive details: desktop card and phone bottom sheet (replaces the vendored HiveDetails panel, hidden in app.css)
  MapLegend.jsx        "N colmeias ao todo" plus one row per status present (replaces the vendored legend, hidden in app.css; no per-status filter)
  Decor.jsx            inline aria-hidden SVGs: honey block, page ovals, notice art
  useNarrow.js         matchMedia hook for the phone layout (< 640px)
  App.jsx              loads the farm snapshot and selects the basemap
  app.css              page layout, app token aliases, overrides of vendored classes (tokens only)
public/assets/         logo (transparent), hive-box icon, farm satellite image
```

## Use the components anywhere

```jsx
import { HiveMap, HiveDetails, StatusBadge, BotLink, Button } from "./bombus";
```

Load `./bombus` once, before anything else (main.jsx already does). Colours and
spacing are CSS variables: `color: var(--ink); background: var(--surface); padding: var(--space-4);`.

## Connect your data

The map reads one farm snapshot from `GET /v1/meliponarios/{id}`. Copy `.env.example` to `.env.local` and set all three vars before `npm run dev`. There is no bundled mock farm for `/`. Missing or blank `VITE_API_BASE_URL` shows a load error.

```bash
VITE_API_BASE_URL=https://api.example
VITE_MELIPONARIO_ID=10
VITE_USER_ID=1
```

`VITE_API_BASE_URL` is the origin, with no trailing slash. `VITE_MELIPONARIO_ID` is the id in `GET /v1/meliponarios/{id}`. `VITE_USER_ID` is sent as the `X-User-Id` header. If either id is missing or not digits, the page shows a load error.

The response supplies the farm name, the address, a freshness time, and the hives. Optional `center`, `bounds`, and `basemap.image` + `basemap.bounds` (plus attribution) carry place and the farm still. When the API omits a still, the app paints the local operator still (`/assets/farm-basemap.png` with SW/NE `[[-25.762741, -49.189967], [-25.761562, -49.188100]]`) and keeps local EOX `satellite` / sample `fallback`. An API farm draws no section polygons. WhatsApp stays the local constant.

Each hive uses these fields:

| field | example | shown as |
| --- | --- | --- |
| `code` | `"12"` | the number on the map — numbers only, no section prefix |
| `lat`, `lng` | `-25.76215, -49.18905` | position (WGS84 decimal degrees) |
| `status` | `stable` · `developing` · `recovering` · `lost` · `sold` | Estável · Desenvolvendo · Recuperando · Perdida · Vendida |
| `section` | `"B"` | which "Setor" outline it belongs to (optional) |
| `addedAt` | `"2025-06-30"` | Adicionada em |
| `lastInspection` | `"2026-10-09"` | Última revisão em (+ "há N dias") |
| `notes` | `"Trocar o fundo."` | Notas |

Portuguese status words (`estavel`, `perdida`, and the rest) still map through `toStatusKey`. A missing status stays `unknown`.

## Hive QR page

Each hive box carries a QR sticker. It opens a phone-first page for one hive; there is no map. Any other path still renders the dashboard.

```
https://<host>/hives/<meliponarioId>/<code>#t=<token>
```

For example `/hives/10/12#t=<token>`. The token is in the fragment, so it never reaches the static host or the API URL. The page sends it only as `Authorization: Bearer <token>`. It is read raw (not URL-decoded, so `+` is kept) and is never stored. A malformed path, or a link without a token and with no cache, shows `Algo deu errado.`

**Backend prerequisite (not in this repo).** The page reads `GET {VITE_API_BASE_URL}/v1/public/meliponarios/{id}` with `Authorization: Bearer <token>`. No `X-User-Id` is sent, and `VITE_USER_ID` / `VITE_MELIPONARIO_ID` are not used. CORS must allow the `Authorization` header from the site origin. Until the endpoint and tokens exist, the page cannot ship to users.

```json
{ "meliponarioId": 10, "farmName": "Meliponário Isobe", "updatedAt": "2026-12-05T14:30:00Z",
  "hives": [ { "code": "12", "status": "stable", "species": "Jataí",
               "scientificName": "Tetragonisca angustula", "addedAt": "2024-08-14",
               "lastInspection": "2026-10-05", "notes": "…" } ] }
```

Only these fields are read: `farmName`, `updatedAt` and, per hive, `code`, `status`, `species`, `scientificName`, `addedAt`, `lastInspection`, `notes`. Dates are `YYYY-MM-DD`. No coordinates, address, sections or basemap. Status codes: 200 is saved and shown. 401, 403 and 404 clear the cached entry and show `Algo deu errado.`. A network error, a timeout (15 s, including the body read) or a 5xx shows the cache with the offline footer, or the error screen when there is no cache (`Sem internet agora.` for network errors and timeouts). The UI never says which cause.

**Offline.** The first successful load stores the whole meliponário in `localStorage` (`bombus:v1:public-meliponario:<id>`), so every other hive's QR opens offline. An entry older than 30 days, or one that fails validation, is removed. The token is never stored: a link without a token makes no request and shows the cache with `Sem conexão · dados de DD/MM às HH:MM`, or the error screen.

**PWA.** `vite-plugin-pwa` generates a service worker (`sw.js`, `autoUpdate`) and `manifest.webmanifest`; options live in `pwa.config.js`. It precaches js, css, html, woff2 and svg (not `farm-basemap.png`) and serves `index.html` for deep links offline. It never caches the API. It is off in `npm run dev`.

**Render static site.** In the dashboard:

- Redirects/Rewrites: Source `/*`, Destination `/index.html`, Action **Rewrite**. Existing files (`/assets/*`, `/sw.js`, `/manifest.webmanifest`) are served first.
- Headers: path `/sw.js`, `Cache-Control: no-cache`, so service-worker updates reach phones.

## Basemap

The map paints one basemap. A farm still wins when the payload includes `basemap.image` and `basemap.bounds` and that image loads, or when the local operator still is composed in because the GET omitted a picture. Free EOX Sentinel-2 Cloudless 2025 tiles are the fallback when the still fails before it decodes. The `fallback` image is the offline sample, and it is also the paint after every live tile has failed. No account and no API key.

Local still defaults use `/assets/farm-basemap.png` with operator SW/NE `[[-25.762741, -49.189967], [-25.761562, -49.188100]]`. EOX stays on `basemap.satellite` as fallback. `src/data/example-farm.json` is a **test fixture only** (same still box). The browser does not geocode `address`. Do not commit a street, a house number, or a private geocode.

```json
"basemap": {
  "image": "/assets/farm-basemap.png",
  "bounds": [[-25.762741, -49.189967], [-25.761562, -49.188100]],
  "attribution": "Imagem da propriedade",
  "satellite": {
    "tiles": "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2025_3857/default/g/{z}/{y}/{x}.jpg",
    "maxZoom": 18,
    "attribution": "EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025)"
  },
  "fallback": {
    "image": "/assets/farm-basemap.png",
    "bounds": [[-25.762741, -49.189967], [-25.761562, -49.188100]],
    "attribution": "Imagem de satélite: exemplo · coordenadas ilustrativas",
    "alt": "Imagem de satélite da propriedade"
  }
}
```

Put the farm picture on `image` and `bounds`. A `still` key is rejected. `tiles` belongs on `satellite`. Keep EOX's `{z}/{y}/{x}` order.

A loaded still has an empty status line. Healthy EOX uses `Sem imagem da propriedade. Mostrando satélite com detalhe limitado.` That sentence means the imagery is limited. If the zoom-16 probe fails while tiles are on screen, or while they are still loading, the status line is only `Não foi possível confirmar o satélite. Mantendo o mapa ao vivo.` The live tiles stay. The sample image replaces the tiles only when every tile image has already finished with no pixels. After a still has decoded, a later error does not switch the basemap to tiles. One early still failure can switch to EOX. A second failure leaves that choice in place.

On the EOX path, `maxZoom` stays 18 because this mosaic returns 404 at zoom 19. The map passes that 18 to HiveMap, so the plus button, the mouse wheel, and pinch stop at 18. Fit stops one level lower, at 17. The app does not request empty zoom-19 tiles. A still omits that cap, so HiveMap uses its default maximum of 21.

Tiles fade in over 0.35 seconds. When the reader prefers reduced motion, tiles appear at once. Tile preload runs only on the EOX path. The app requests the centre tile at zoom 16 and the four tiles next to it. Markers stay visible while tiles arrive. There is no full-screen spinner.

When you move to a new mosaic year, change the year in `tiles` and in `attribution` together. Tests fail if the years disagree.

The farm object may also include hive GPS (`lat` / `lng`, or `latitude` / `longitude`), `center` as `[lat, lng]`, `bounds` as `[[south, west], [north, east]]`, and `address`. Hive GPS wins. The map fits those hives. On that path, payload `center` and `zoom` stay unused. A hive with a null coordinate is skipped. `Number(null)` is 0, and that pin would sit at 0,0. With no hive GPS, farm `center` and farm `bounds` open the map between zoom 15 and 16, still capped by satellite `maxZoom` when EOX is the paint. If those fields are absent too, a still or the sample image uses its own bounds. The EOX paint has no `bounds`, so panning on tiles ignores the still rectangle. An empty `address` counts as absent. Send `center`, `bounds`, or hive GPS from the backend when the map should open on a real place.

EOX free mosaics for 2018 to 2025 are CC BY-NC-SA 4.0. Viewing your own farm is the intended free use. If the dashboard is sold, white-labeled, or run as a paid multi-tenant product, get an EOX commercial license or replace the mosaic first.

## Before going live

1. **Map image + coordinates.** Send the sharp still as `basemap.image` and `basemap.bounds`. Keep `basemap.satellite` on the EOX template unless you change the mosaic year in the URL and the attribution together. `basemap.fallback` stays the offline sample. Host the still yourself or put it in `public/assets/`, set the still bounds to the real corners `[[south, west], [north, east]]`, and use real GPS for every hive and section corner. Leave `address` empty in the repo.
2. **WhatsApp number.** Set `WHATSAPP_URL` in `src/App.jsx` (e.g. `https://wa.me/5511999999999`).
3. **Dark mode** (optional): add `data-theme="dark"` to `<html>`.

## Updating the design system

When Bombus changes, copy the new `bundle.js`, `bundle.css`, `tokens.json` (and regenerate
`tokens.css`) from the design system into `src/bombus/`. Rules for colours, type, hive codes and
statuses are in the design system's README — give its link to whoever (or whichever AI) builds
new screens.
