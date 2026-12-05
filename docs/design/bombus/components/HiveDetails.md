HiveDetails is the read-only card for one hive: its number, status and species, when it was added, when it was last inspected, its notes and its last few inspections — nothing else.

**Provide:** `hive` with `code`, `status`, `species`, `scientificName`, `addedAt` (or `installed`), `lastInspection`, `notes`, optional `visits` (latest first); optional `onClose` (adds the × button), `today` (fixes "há N dias" for print or tests), `statuses`, `codeLabel`.

- Header: a `primary` band with a few honey pots drawn in the corner, the hive box in a `honey-cornsilk` tile, a small "Colmeia" label, the number in `hive-code-lg`, the `StatusBadge` and a round × to close. No outline; the card lifts off the map with `shadow-raised`.
- Species chip: common name, then the Latin name in italics, on `honey-vanilla`.
- Tiles: **Adicionada em** and **Última revisão em** side by side on `honey-cornsilk`, labels in `body-sm` muted, values in `field-value`; dates as DD/MM/AAAA, the last inspection adds "hoje / ontem / há N dias". A missing date shows "—".
- **Notas**: the note on `honey-lemon-chiffon`, written as the beekeeper would — short, practical, pt-BR. No note shows "Sem notas." in `ink-muted`.
- **Últimas revisões** (`heading-sm`): up to three rows of date, note and a small `StatusBadge`.
- Section, box type, splits and coordinates are not shown, even when the data has them.
- On phones it is the bottom sheet's content: a `honey-vanilla` summary row (box, number, badge, "Espécie · revisada há N dias") always visible, the rest when the sheet is slid up.
- It never edits: no inputs, no save buttons.
