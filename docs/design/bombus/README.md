Bombus is Meliponário Isobe's tool for keeping track of stingless-bee (meliponíneo) hives across the farm. The web app is a single map dashboard: the whole meliponary and every hive, view-only. It has nothing to do with WhatsApp except one link that sends people to the bot, which runs on the backend server. It should feel like the farm: soft pastel yellows, rounded honey blocks and ovals, soft shadows instead of hard lines, and plain words a beekeeper would use.

## Name and voice

- The product is **Bombus**; the maker is **Meliponário Isobe**. Write "Bombus por Meliponário Isobe" in footers and the about screen; never "Bombus App", never all-caps.
- UI copy is **Brazilian Portuguese**, sentence case, second person ("você") only when asking something; otherwise state facts. Keep the farm's own words: *colmeia*, *caixa*, *setor*, *divisão*, *revisão*, *forídeos*.
- Numbers first, then the detail: "Setor B tem 7 colmeias: 4 estáveis, 1 recuperando, 1 perdida e 1 vendida." The farm total reads "21 colmeias ao todo".
- Don't explain the interface in the copy (no "toque numa caixa", no "clique para ver"); the layout should make it obvious.
- Hive codes are numbers only, exactly as the backend issues them (`12`), set in mono — in text, wrap them in `Bombus.Code` and say "colmeia 12". Never add a section prefix; the section shows only on the map (its outline and tag), never in the details card.
- Status words are fixed, as the backend sends them: **Estável, Desenvolvendo, Recuperando, Perdida, Vendida**. Never "OK", "forte", "morta" or "fraca".
- Species: common name first, Latin name in italics after ("Mandaçaia — *Melipona quadrifasciata*").
- Dates DD/MM/AAAA; relative "há 3 dias" for inspections.
- No emoji in UI text.

## Colour

- Ground is `surface` — the same warm beige as the logo's paper — with `ink` text; cards are `surface-raised`; wells and the notes box are `surface-sunken`, a step darker. Dark theme swaps these for cocoa-blacks — use the tokens, never the hex.
- The honey palette — `honey-cornsilk`, `honey-lemon-chiffon`, `honey-vanilla`, `honey-jasmine`, `honey-naples` — is for grounds, hover/selected fills and highlights, always under `ink` text.
- `primary` — pastel yellow (Jasmine) — is the main brand colour: primary buttons, selected states, the selected hive's number pill, the largest block on the cover. It always carries `on-primary` text and no outline — never use it as text.
- `amber` — pastel orange — is secondary: section outlines and "Setor" tags on the map, small accents. Use it less than `primary` and never for the main action; ink text only.
- `propolis` is the accent for text: links and small emphasis.
- `cocoa` is for dark blocks and the code pills on the map. `wing` is a soft highlight fill.
- Status colours (`status-stable`, `status-developing`, `status-recovering`, `status-lost`, `status-sold`, each with an `on-status-*`) mean hive status and nothing else. Always pair one with its glyph and its word (`StatusBadge`). Estável is green, Desenvolvendo yellow, Recuperando red, Perdida grey and Vendida the lightest green. Green and red share a lightness, so colour-blind viewers rely on the glyphs (✓ ↑ ↻ × ↗) and words — never show a status by colour alone.

## Type

- `Outfit` (`--font-display`) for headings and the product name: `display-xl`, `heading-lg`, `heading-md`, `heading-sm`.
- `Atkinson Hyperlegible` (`--font-sans`) for everything you read: `body`, `body-sm`, `label`, `caption`. It was chosen for legibility outdoors on a phone.
- `JetBrains Mono` (`--font-mono`) only for hive codes (`hive-code`, `hive-code-lg`) and coordinates.
- Katakana (イソベ) falls back to Noto Sans JP when the family name is set in Japanese.

## Shape, line and space

- No outlines. Cards, panels, the map frame, buttons and the bot link have no border: they are separated from the page by soft warm shadows and honey fills. The fine `ink` line is kept for icons (the hive box, interface icons) and the focus ring only. Inside a card, group things with fills (`honey-cornsilk` tiles, `honey-lemon-chiffon` notes) rather than dividers.
- Corners are soft and generous: `radius-lg` (24px) for cards, the map and the phone sheet; `radius-md` for buttons, tiles and control stacks; `radius-pill` for badges, chips and code pills; `radius-sm` for inputs.
- Shadows: `shadow-raised` (soft and warm) for cards and floating panels on the page; `shadow-map` for anything floating over imagery; `shadow-button` only under primary buttons. No hard offset shadows.
- Spacing on a 4px base: `space-4` inside cards on phones, `space-5` on desktop, `space-6` between sections. `space-screen` (24px) is the outer margin on desktop: the header and the map share it, so their left and right edges line up. Tap targets are at least 44px.
- Focus: a `stroke-focus` (2px) solid `focus-ring` outline with 2px offset on every focusable element (propolis on light, Naples yellow on dark).

## Imagery and icons

- The mark is the bee alone, used as the original logo image (`assets/Logos/bombus-bee.png`) — never redrawn or traced. It belongs to the brand book, the about screen and the WhatsApp bot, not the dashboard header. Don't use the old Meliponário Isobe wordmark inside Bombus.
- The dashboard's header mark is the honey block: a `primary` rounded square (72px desktop, 60px phone) with two light upright pots inside it, set diagonally. It always comes first in the header, before the farm name.
- The page ground is `surface` with a few soft ovals in the honey tints (`honey-vanilla`, `honey-cornsilk`, `primary`, a faint `amber`): 4–6 per screen, mostly at the edges and corners, partly off-canvas. Never behind body text in a way that lowers contrast, never on the map imagery or inside cards. No gradients or patterns.
- The hive box (`assets/Icons/hive-box.svg`, `Bombus.HiveIcon`) means "colmeia". It is always the same saturated yellow — `hive-lid` lid, `hive-body` body, ink outline — for every hive, richer than the pastel UI so it pops on the map. Status is never painted on the box: it is the small circle at its corner (status colour + glyph) and, in words, the `StatusBadge`.
- The bot avatar (`assets/Bot`) is the WhatsApp profile picture only; the app doesn't show it. `BotLink` uses just its speech-bubble as a line icon.
- Maps use real satellite or drone imagery (`assets/Maps`); everything drawn on it — sections, markers, panels — uses the fine brand line and honey tags so it reads on dark foliage.
- Illustrations use ovals, never perfect circles. Honey pots, background spots and any round shape in a drawing are upright ovals, about 1.3 times as tall as they are wide (a pot 18px wide is 24px tall; a background spot `rx` 70 has `ry` 91), filled flat in the honey palette with no outline. Blocks that hold pots are rounded rectangles that sit fully inside their frame, never cut off at an edge. Functional dots are not illustrations and stay round: the status circle on `HiveMarker` and the status dots in legends.
- Interface icons are simple 1.5px round-cap strokes in `currentColor` (status glyphs stay 2px so they read at 9–12px), matching the glyphs in `StatusBadge`. No filled icon sets, no emoji.

## Layout

- **Desktop header**: starts 20px from the top, `space-screen` (24px) margins, transparent over the page ovals. Left to right: the honey block, then the farm name (`heading-lg`, 40px) with the address below it (`body-sm`, `ink-muted`), then `BotLink`, whose right edge lines up with the map's. While no farm is loaded (loading, error, no access) the title is "Bombus" with no address line.
- **Map**: fills the rest of the page with `space-screen` margins, 20px below the header, `radius-lg` corners. The legend card sits at its top left; its total ("21 colmeias ao todo") starts on the same left edge as the status dots below it, and the counts sit in a fixed right-aligned column.
- **Phone header**: a floating `surface` card 12px from the screen edges over the map: the 60px honey block, the farm name (24px) and one summary line ("21 colmeias ao todo"), with two soft ovals in its right corner.
- **Phone details**: a bottom sheet over the map, opened and closed by sliding it — no "Ver ficha" button. Its grab bar is the control (a real button announced as "Abrir ficha" / "Recolher ficha"). It opens expanded when a hive is selected.
- **Empty and error states** (loading, error, no access) replace the map with a `surface-sunken` area dotted with faint pots and one centred card: a small pot illustration, the message (28px display), and at most one action.

## Components

- `HiveMap` is the heart of Bombus: view-only, hives placed by GPS as yellow boxes with a status circle, zoom/pan, click for `HiveDetails`. Read its README before using it.
- `HiveMarker`, `HiveDetails` and `StatusBadge` are its parts and can be used alone.
- `Button` for actions. `BotLink` is the one pastel pill that links out to the WhatsApp bot; there is no chat, no message history and no WhatsApp UI in the app.
- `Dashboard` shows the app's single screen put together, as described under Layout.
- The shipped `bundle.css` and the `Dashboard` and cover previews still draw the earlier ink outlines and logo header; follow this page where they differ until the bundle is updated.
