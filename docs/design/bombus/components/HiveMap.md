HiveMap is the view-only geolocated map of the meliponary: every hive at its GPS position as a yellow hive box with a status circle, with section outlines, zoom, pan and a details card on click.

**Provide:**
- `hives` — `Hive[]` with `code`, `lat`, `lng`, `status` (plus the optional details fields).
- `sections` — optional `Section[]`; each `polygon` is a ring of `[lat, lng]`, drawn as dashed `amber` (the secondary pastel orange) outlines with an `amber` "Setor X" tag.
- `basemap` — either `{ image, bounds }` (a north-up satellite/drone image and its `[[south, west], [north, east]]` corners) or `{ tiles }` (an XYZ template). `attribution` is shown bottom-left.
- A container with a width; set `height` (default 520).

**Behaviour (all read-only):**
- Drag to pan; wheel, pinch, double-click (Shift = out) or the + / − buttons to zoom; the frame button fits all hives again. Keyboard: arrows pan, + / − zoom, 0 fits, Esc closes the card.
- Click a hive → `HiveDetails` opens (side card on wide maps, bottom sheet under 640px that opens expanded and is slid down to collapse — no expand button). Click again or × to close. `onSelect` reports the selection; nothing is ever written.
- The legend is a soft card at the top left: the total ("21 colmeias ao todo") above one row per status with its count; clicking a status hides/shows those hives. On narrow maps the legend starts collapsed.
- Code pills hide when hives crowd together on screen (closer than `labelMinGap`, 40px) and come back as you zoom in; the selected hive always shows its code.
- Scale bar uses Web Mercator at the map centre. The view stays on the basemap imagery.

**Data rules:** coordinates are WGS84 decimal degrees, 5–6 decimals (≈1 m). One code per hive: its number only (no section prefix). The hive's `section` is separate and appears only as the map outline and its tag; the details card doesn't show it. The example in `assets/Maps/example-farm.json` uses illustrative coordinates — replace the bounds and every hive's lat/lng with real readings.

**Tiles:** a tile host must be reachable from where the map runs; a published artifact only loads images from its own files, so use `image` + `bounds` there.

Don't add editing, drag-to-move or drawing to this component, don't use the status colours for sections, and don't remove the legend — it's where the colours get their words.
