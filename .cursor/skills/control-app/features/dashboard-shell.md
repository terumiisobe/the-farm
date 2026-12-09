# Dashboard shell

The dashboard shell is the header above the hive map. On desktop it is a row: honey block, farm name (and the address under it, only when the farm has one), then the WhatsApp control, whose right edge lines up with the map's right edge. Loading, failed and no-access states show `Bombus` as heading and keep the header. The page fills the viewport and does not scroll.

## Sub-features

- `shell-farm-name` shows heading `Meliponário Isobe`.
- `shell-whatsapp` shows the WhatsApp control in the header row, right edge aligned with the map's right edge.
- `shell-address` renders no address line when the farm address is empty (the mock's is).
- `shell-no-brand` has no Bombus bee image or product wordmark in chrome.
- `shell-no-scroll` keeps `documentElement.scrollHeight <= clientHeight`.

## How to get to it (user POV)

- Open the app root URL in a browser (the app has a single screen; there is no separate login or nav).

## Driving it with control-app

Preconditions:

- Bombus is healthy at `CONTROL_APP_BASE_URL`.
- `control-app doctor` reports farm `Meliponário Isobe`, brand absent, WhatsApp in header, and no page scroll.

- **Open dashboard.** Load the root page. Run `control-app browser goto --path /`. The document title is `Bombus` and an `h1` reads `Meliponário Isobe`.
- **Confirm no product mark.** Assert the bee and wordmark are gone. Run `control-app browser eval --js "document.querySelectorAll('.product b, img[src*=\"bombus-bee\"]').length"`. Stdout is `0`.
- **Confirm WhatsApp in header.** Run `control-app browser wait --role link --name "/WhatsApp/"`. The link lives inside `header`.
- **Confirm no page scroll.** Run `control-app browser eval --js "({sh:document.documentElement.scrollHeight,ch:document.documentElement.clientHeight})"`. `sh` is not greater than `ch`.
- **Confirm alignment.** Run `control-app browser eval --js "({wa:document.querySelector('header a.bb-botlink').getBoundingClientRect().right,map:document.querySelector('.map-stage').getBoundingClientRect().right})"`. The two values differ by at most 1.
- **Proof.** Capture shell identity. Run `control-app browser snapshot --aria --path "$CONTROL_APP_ARTIFACTS/dashboard-shell/shell.aria.txt"` and `control-app browser screenshot --path "$CONTROL_APP_ARTIFACTS/dashboard-shell/shell.png"`. Artifacts show `Meliponário Isobe` and the header WhatsApp control, with no Bombus product block.

## Gotchas

- While the farm GET is in flight the heading may briefly read `Bombus`. Wait for farm heading `Meliponário Isobe`, not any `h1`.
- Do not expect setores/atualizado in the header. On desktop the hive total (`21 colmeias ao todo`) is in the map legend; on phone it is in the header card.
- The harness viewport is 1440×900, so only the desktop header is driveable; the phone header card needs a custom Playwright viewport.
- To check alignment, compare `getBoundingClientRect().right` of `header a.bb-botlink` and `.map-stage`: within 1px.
- Document title may still say `Bombus`; that is not on-screen chrome.
- Launch uses the skill mock API. Without launch (or with only Render CORS broken), the unavailable alert appears instead of the farm shell.
