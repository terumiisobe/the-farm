HiveMarker is a hive on the map: the brand's yellow hive box, a small status circle at its corner, and the hive number underneath.

**Provide:** `code` (the number only, e.g. "8"), `status`, optional `species` (for the accessible name), `selected`, `onClick`, and `style.left/top` in px — it is `position:absolute` and centred on that point. `HiveMap` places markers for you; use this directly only on custom canvases (a sketch of a section, a print layout).

- The box is the same for every hive: `hive-lid` lid, `hive-body` body (saturated yellows), brand-ink outline. The status is only the 18px circle at its bottom-right — `status-*` fill, `on-status-*` glyph, a fine ink ring.
- The code pill is `cocoa` with `honey-cornsilk` mono text; selected turns it `primary` (pastel yellow) with ink text and scales the box 1.22×.
- It is a real `<button>` with `aria-pressed`; its label reads "Colmeia 8, Perdida, Guaraipo".
- Don't colour the box by status, don't drop the circle or its glyph, don't replace the box with a pin.
