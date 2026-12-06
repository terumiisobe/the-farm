# Hive map

The hive map is the main interactive surface: a view-only satellite map of colmeias with zoom controls, a legend card, and a hive card when a hive is selected (a bottom sheet on phones).

## Sub-features

- `map-present` shows the map application region titled for hive navigation.
- `map-select-hive` opens the hive card for a chosen hive marker.
- `map-close-details` dismisses the hive card.
- `map-zoom` zooms in, zooms out, and fits all hives.
- `map-legend` shows the total (`21 colmeias ao todo`) and one row per status present with its count; the rows are text, not toggles.

## How to get to it (user POV)

- Open the app root; the map is on the single dashboard screen under the header.
- Choose a hive marker on the map to open details.
- Use the zoom control group (`Aproximar`, `Afastar`, `Enquadrar todas as colmeias`).

## Driving it with control-app

Preconditions:

- Bombus is healthy at `CONTROL_APP_BASE_URL`.
- Sample farm includes hive `1` with status Estável.
- `control-app doctor` reports the map present.

- **See the map.** Load the root page. Run `control-app browser goto --path /` and `control-app browser wait --role application --name "/Mapa das colmeias/"`. The map application is visible and fills the space under the header. The legend card at the top-left reads `21 colmeias ao todo` with one row per status and its count.
- **Select a hive.** Choose hive 1. Run `control-app browser click --role button --name "/Colmeia 1, Estável/"`. A region named `Detalhes da colmeia 1` appears with status `Estável`, the tiles `Adicionada em` and `Última revisão em`, and `Notas`. It has no Setor, Caixa or Divisões text.
- **Close details.** Dismiss the panel. Run `control-app browser click --role button --name "Fechar detalhes"`. The details region is gone.
- **Zoom.** Focus map controls. Run `control-app browser click --role button --name "Aproximar"`, then `control-app browser click --role button --name "Afastar"`, then `control-app browser click --role button --name "Enquadrar todas as colmeias"`. Each control remains reachable; the map application stays visible.
- **Legend.** Run `control-app browser eval --js "document.querySelector('.map-stage').innerText"`. The text includes `21 colmeias ao todo` and no `setores`. There are no legend buttons to click.
- **Proof.** Reselect hive 1 and capture. Run `control-app browser click --role button --name "/Colmeia 1, Estável/"`, `control-app browser wait --role region --name "/Detalhes da colmeia 1/"`, `control-app browser snapshot --aria --path "$CONTROL_APP_ARTIFACTS/hive-map/selected.aria.txt"`, and `control-app browser screenshot --path "$CONTROL_APP_ARTIFACTS/hive-map/selected.png"`. Artifacts show the map, farm chrome, and details for colmeia 1.

## Gotchas

- Marker accessible names include the Portuguese status label (`Estável`, not `stable`).
- The hive card is an app component (`<section aria-label="Detalhes da colmeia …">`), not the vendored panel (hidden) — drive with `--role region`, not a dialog. Its close button is `Fechar detalhes`; after closing, the same marker can be clicked again.
- Phone (< 640px) shows a bottom sheet with grab bar `Recolher ficha` / `Abrir ficha` (`aria-expanded`) and no legend card. The harness viewport is fixed at 1440×900, so this needs a custom Playwright viewport; otherwise report it as not verified.
- Markers can occlude each other at low zoom; if click misses, run `Enquadrar todas as colmeias` or `Aproximar` first.
- Legend rows share status words with the badge inside the hive card; do not match them as buttons.
- The map is view-only: there is no edit/save path to prove.
