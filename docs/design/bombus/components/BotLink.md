BotLink is the single place the web app mentions WhatsApp: one pastel-yellow pill that links to the Bombus bot, which runs on the backend server.

**Provide:** `href` (the bot's `https://wa.me/…` link); optional `title`.

- Anatomy, left to right: a chat icon — the speech bubble with three dots from the bot's avatar, drawn as a 1.5px line icon — in a 40px `cocoa` square (radius 14px) with the icon in `primary`, the line "Gerencie suas colmeias pelo WhatsApp", and a small ↗ in a `honey-cornsilk` square that says "this leaves the app".
- The whole pill is one link (one tab stop, one tap target ≥44px) opening in a new tab; its accessible name adds "(abre o WhatsApp em uma nova aba)".
- `primary` fill with `on-primary` text, no outline, a soft warm shadow; hover deepens to `honey-naples`. `radius-pill`.
- One per screen: at the right end of the desktop header, or at the bottom of the phone screen — never over the map. It can stretch full width or sit at its natural width.
- No second line, no separate button, no chat bubbles, message previews, WhatsApp's green or its logo.
