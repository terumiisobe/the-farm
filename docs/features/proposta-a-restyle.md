# Proposta A restyle

**Status:** in progress
**Branch:** `feat/proposta-a-restyle`

## Goal
Restyle the dashboard to the approved "Proposta A" design: no ink outlines, honey fills and soft
shadows, a honey-block header, a legend card, a richer hive card (bottom sheet on phones) and
calm empty/error states, so the farm owner reads the yard at a glance on desktop and phone.

## Behavior
Desktop (≥ 640px):
- Header 20px from the top, 24px side margins, transparent over the page. Left to right: honey
  block (72px `primary` rounded square, two light upright pots), farm name (40/44 bold, `<h1>`),
  address under it (17px, `ink-muted`; not rendered when `address` is empty or blank), then the
  WhatsApp `BotLink`. Its right edge lines up with the map's right edge. While loading, failed or
  without access the `<h1>` is "Bombus" and there is no address line.
- Page ground `surface` with 4–6 soft honey ovals at the edges/corners (`aria-hidden`). None sit
  behind cards or on the map.
- Map 20px below the header, 24px margins, rounded corners, soft shadow, no border.
- Legend card at the map's top-left: "21 colmeias ao todo" ("1 colmeia ao todo" for one hive,
  "0 colmeias ao todo" for an empty yard), then one row per status present (`Estável`,
  `Desenvolvendo`, `Recuperando`, `Perdida`, `Vendida`, in Bombus order) with its count in a
  right-aligned column. It never says "setores". The rows are plain text, not toggles (see
  Decisions).
- Clicking a hive opens the hive card at the map's right side, immediately left of the vendored zoom controls (accepted: flush right would cover them and moving them is out of scope), a `<section>` named
  "Detalhes da colmeia 10". It contains a `primary` header band (hive box on a `honey-cornsilk`
  tile, "Colmeia" label, hive code at about 34px, `StatusBadge`, a round × named
  "Fechar detalhes"), an optional species chip (common name + italic Latin name, shown only
  when the hive has `species`/`scientificName`), the tiles "Adicionada em" and "Última revisão
  em" (DD/MM/AAAA, last one adds " · hoje / ontem / há N dias", "—" when missing), "Notas" (the
  note, or "Sem notas."), and "Últimas revisões" (up to 3 rows) only if the hive has `visits`.
  The card has no Setor, Caixa or Divisões fields and no instructional copy ("toque numa
  caixa" or similar).
- BotLink: `primary` fill, no border, soft shadow, `cocoa` icon square with the icon in
  `primary`, ↗ in a `honey-cornsilk` square. Hover uses `honey-naples`.
- Map controls, the attribution and the basemap status line keep their behavior. They lose
  outlines and use tokens only.

Phone (< 640px):
- The map fills the screen. A floating light header card sits 12px from the edges with the 60px
  honey block, the farm name (24px) and "21 colmeias ao todo", plus two soft ovals in its right
  corner. There is no address, and no legend card (the total moves into the header).
- Selecting a hive opens a bottom sheet over the map, expanded. Its grab bar is a real
  `<button>` named "Recolher ficha" when expanded and "Abrir ficha" when collapsed, with
  `aria-expanded`. Collapsed, the sheet shows only the summary row on `honey-vanilla`: box tile,
  code at 32px, badge, and "<Espécie> · revisada há N dias" (just "revisada há N dias" without
  species, nothing without `lastInspection`). There is no "Ver ficha" button. "Fechar detalhes"
  stays in the summary row so keyboard and screen-reader users can dismiss the sheet.
- `BotLink` sits at the bottom of the screen, full width with a 12px inset, below the map and
  never over it.

Loading / failed / no access (both widths): the map area is replaced by a `surface-sunken`
area with faint pots and one centred soft card. The card holds a small `aria-hidden`
illustration, the message at 28px display (24px on phone), and at most one action. The copy is
unchanged: "Carregando colmeias…" (`status`), "Não foi possível confirmar seu acesso a este
meliponário.", "Não encontramos este meliponário ou você não tem acesso a ele.", and "Não foi
possível carregar as colmeias agora." + "Tentar novamente" (`alert`). The header and WhatsApp
link stay visible.

Type follows `docs/design/bombus/tokens.json`: labels/`body-sm` 15/20, field values 18/24 bold,
`heading-sm` 20/26, hive code in the card 34/36 (32 in the phone sheet).

## Decisions (made while planning)
- **App-level hive card, not vendored `HiveDetails`.** The vendored `HiveDetails` markup
  (`bb-details__*`) has no header band, species chip, tiles, visits or sheet state, and CSS
  cannot add elements. Build `src/HiveCard.jsx` and hide the vendored panel with
  `.map-stage .bb-map__details { display: none; }`. `HiveMap`'s `onSelect` drives the card.
  To keep the map's internal selection in sync: on × the card dispatches an `Escape` keydown
  on the map's `role="application"` element, because the vendored Escape clears the selection
  without calling `onSelect`. A keydown `Escape` inside the map stage also clears the app
  selection.
- **App-level legend.** The vendored legend can't say "ao todo" and has a collapse header.
  Hide `.bb-map__legend` and render `src/MapLegend.jsx`. This drops the vendored per-status
  show/hide filter, which the mockups don't have (see open question 1).
- **Tokens without upstream edits.** The vendored `tokens.css` lacks `space-screen`,
  `space-header-gap` and the 24px `radius-lg`. At the top of `app.css`, define app aliases
  from existing tokens only: `--app-screen: var(--space-5)`,
  `--app-header-gap: calc(var(--space-4) + var(--space-1))`,
  `--app-radius-card: calc(var(--radius-lg) + var(--space-1))`. Add a comment naming the
  design-token each one stands for, so the swap is one line when Bombus ships them. Shadows
  use `var(--shadow-raised)` / `var(--shadow-map)` as vendored. Colours come only from
  `var(--…)`. Replace the existing hard-coded `#121f18`, `#fdf8e1` and `rgba(...)` in
  `app.css`: the letterbox becomes `var(--cocoa)` and any text-shadow colour uses
  `color-mix(… var(--cocoa) …)`.
- **Ovals, honey block, pots as inline SVG components** (`src/Decor.jsx`). Their fills are set
  by `app.css` classes using `--primary`, `--honey-*`, `--amber` and `--surface`. There are no
  hex values in SVG files, and they follow dark mode. No new `public/assets/` files.
- **Narrow layout from JS** via `src/useNarrow.js` (`matchMedia("(max-width: 639px)")`),
  because the sheet/grab-bar markup differs. Tests stub `matchMedia`.
  Without `matchMedia` (jsdom default) the layout is desktop.
- **No parser change.** `farmSnapshot` drops `species`, `scientificName` and `visits` today.
  The card shows them only when present, so with current data they don't appear. Passing them
  through is an API-contract change and stays out of scope.

## Visuals
Approved mockups (reference for sizes and positions only; don't copy their markup or hex
values). Lead's scratchpad, not committed:
`/tmp/claude-0/-home-user-the-farm/bdddfea9-765d-5fc5-afa7-dde425dafe13/scratchpad/hive-canvas/project/`:
`Mapa.dc.html`, `Phone.dc.html`, `PhoneErro.dc.html`, `Carregando.dc.html`, `Erro.dc.html`,
`SemAcesso.dc.html`, `telas.css`. Design rules: `docs/design/bombus/README.md` (Shape, line
and space; Imagery and icons; Layout), `docs/design/bombus/tokens.json`,
`docs/design/bombus/components/*.md`.

## Acceptance criteria
- [ ] RTL: the ready header has `heading` level 1 with the farm name and no address paragraph
  when `address` is `""` or blank. With `address: "Estrada Exemplo"` the text renders under
  the name. Loading, failed and unauthorized show `heading` "Bombus" and no address.
- [ ] RTL: legend text "21 colmeias ao todo" for the 21-hive fixture, "1 colmeia ao todo" for
  one hive, one row per present status with its count, no text matching /setor/i.
- [ ] RTL: clicking `button` "/Colmeia 10, Recuperando/" shows `region` "Detalhes da colmeia 10" with
  "Adicionada em", "Última revisão em", "Notas", the DD/MM/AAAA dates and "há N dias" (fixed
  `today`). The page has no "Setor", "Caixa", "Divisões", "Ver ficha" or /toque/i text.
- [ ] RTL: the species chip and "Últimas revisões" render only when the hive has them.
  "Sem notas." shows when notes are empty.
- [ ] RTL: "Fechar detalhes" removes the region, and clicking the same hive again reopens it
  (the map selection stayed in sync). Pressing `Escape` on the map removes it too.
- [ ] RTL (narrow stubbed): selecting a hive shows `button` "Recolher ficha"
  (`aria-expanded="true"`). Clicking it gives "Abrir ficha" (`aria-expanded="false"`), hides
  the tiles and notes, and keeps the summary row. There is no `button` named "Ver ficha". The
  header shows "21 colmeias ao todo" and there is no legend card.
- [ ] RTL: loading, error and no-access states keep their copy and roles. Only `unavailable`
  has the `button` "Tentar novamente". Decorative SVGs are `aria-hidden`.
- [ ] Test: `app.css` has no hex colour, `rgb(`/`rgba(` or `border: … solid` on the header,
  map frame, legend, card, sheet, notice card or `.wa-header`. Shadows/fills use `var(--…)`.
- [ ] control-app, 1440×900: `control-app doctor` passes. Screenshot shows honey block → name →
  BotLink in one row, BotLink's right edge within 1px of the map's right edge (`browser eval`
  of both `getBoundingClientRect().right`), map `left` = 24, map `top` − header `bottom` = 20,
  no visible borders, and the legend at the top-left with "21 colmeias ao todo".
- [ ] control-app: click "/Colmeia 10, Recuperando/" → region "Detalhes da colmeia 10" visible
  with no Setor/Caixa/Divisões text. Click "Fechar detalhes", then the region is gone.
- [ ] control-app phone (390×844, if the harness can set the viewport; it is fixed at
  1440×900 today, so otherwise report it as not verified): floating header card, sheet opens expanded, grab bar toggles
  "Recolher ficha"/"Abrir ficha", and BotLink is at the bottom, not over the map.
- [ ] control-app: with the API unreachable, the sunken area shows a centred card with "Não
  foi possível carregar as colmeias agora." and "Tentar novamente". The mock has no failure
  switch today, so if the harness can't point Vite at a dead API this is verified by RTL only
  and reported as not driven.
- [ ] `npm test` and `npm run build` are green. No file under `src/bombus/` (except our
  `*.test.jsx`) changed.

## Likely files
- `src/Dashboard.jsx`: new header (honey block, name, address, BotLink), page ovals, map
  stage with `onSelect`, legend, card/sheet, notice card states.
- `src/HiveCard.jsx` (new): desktop card and phone sheet (summary row, grab-bar button).
- `src/MapLegend.jsx` (new): total line and status rows.
- `src/Decor.jsx` (new): `HoneyBlock`, `PageOvals`, `NoticeArt` (inline `aria-hidden` SVGs).
- `src/useNarrow.js` (new): `matchMedia` hook.
- `src/data/hiveSummary.js` (new): `legendCounts(hives)`, `totalLine(n)`, `formatDate(iso)`,
  `relativeDays(iso, today)`, `sheetSummary(hive, today)`.
- `src/app.css`: full restyle, app token aliases, `BotLink` / `Button` / map-control overrides,
  hide `.bb-map__details` and `.bb-map__legend`.
- `src/Dashboard.test.jsx`: replace the 68px-header, 20px-title and dark-green-letterbox
  assertions.
- `src/App.test.jsx`: adjust only if header/notice structure assertions break.
- After implementation (doc-writer): `README.md` ("What's where"),
  `.cursor/skills/control-app/features/{dashboard-shell,hive-map,whatsapp-link}.md`
  (the legend filter sub-feature goes away, plus the new legend copy and the sheet), and
  `.cursor/skills/control-app/SKILL.md` ("slim farm-name header" wording).

## Tests to add
- `src/data/hiveSummary.test.js`: singular/plural/zero total, status order and zero-omission,
  DD/MM/AAAA, "—" for missing, hoje/ontem/há N dias, summary with/without species.
- `src/MapLegend.test.jsx`: total line, rows and counts, no "setor".
- `src/HiveCard.test.jsx`: fields, removed fields, species/visits conditional,
  "Sem notas.", the close callback, the narrow grab-bar toggle and `aria-expanded`, and no
  "Ver ficha".
- `src/Dashboard.test.jsx`: header/address rules per phase, legend present, selection →
  region → close → reselect, Escape, notice states, decor `aria-hidden`, and the `app.css`
  no-hex/no-border scan.

## Out of scope
- Onboarding / sign-in screens (`Onb*.dc.html`, `Main.dc.html`).
- Any API or `farmSnapshot` contract change (species/visits pass-through).
- The bee logo (`public/assets/bombus-bee-transparent.png`), which stays out of the header.
- Editing `src/bombus/` vendored files or regenerating `tokens.css`.
- Moving the map zoom controls or changing basemap, zoom-cap or status-line logic.

## Open questions
All settled by the user:
1. **Decided:** the legend's per-status show/hide filter (the `map-legend-filter` recipe) is dropped,
   matching the mockup. Tests covering that removed feature were removed or adjusted; no other test
   was weakened.
2. **Decided:** on phone the legend's per-status breakdown is dropped. The header card shows only
   the total ("21 colmeias ao todo"), with no per-status counts.
3. **Decided:** on phone the WhatsApp `BotLink` sits in a bar below the map. The "Fechar detalhes"
   button on the phone sheet stays (accessibility).

## Risks / conflicts
- No other open specs (`docs/features/README.md` was empty), so there is no parallel conflict.
  This spec rewrites `src/Dashboard.jsx`, `src/app.css` and `src/Dashboard.test.jsx` almost
  entirely, so no other feature that touches the header, map stage or states should run in
  parallel with it.
- It couples to vendored class names (`.bb-map__details`, `.bb-map__legend`, `.bb-botlink__*`,
  `.bb-map__ctl`) and to `HiveMap`'s Escape handling. A Bombus bundle update must re-check
  them. When Bombus ships the new tokens and outline-free CSS, the app aliases and overrides
  should shrink.
- The control-app doctor and recipes assume the old header and legend filter. Update them in
  the same PR, or doctor/recipe drives fail.
- README.md product rules (address never committed, basemap/zoom/status line) are unchanged.
