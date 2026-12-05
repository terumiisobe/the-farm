Buttons in Bombus are finger-sized (44px), soft and borderless — honey fills and a gentle lift, easy to tap in the field.

**Provide:** `children` (a verb, pt-BR, sentence case: "Ver no mapa", "Ver colmeia 8"), optional `icon`, any native button prop. Icon-only buttons need `aria-label`.

- `primary` — `primary` (pastel yellow) fill, no outline, soft `shadow-button`. One per view; it's the thing to do next.
- `secondary` — `honey-cornsilk` fill, no border (hover `honey-vanilla`), for alternatives.
- `ghost` — no chrome; dismiss/close, toolbar actions.
- `size="sm"` (36px) only inside dense panels; keep `md` on phones.

Don't put white text on the yellow, don't make the primary button orange (`amber` is secondary), don't add colour to secondary/ghost, and don't use a button to show a status — use `StatusBadge`.
