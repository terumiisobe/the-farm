# Hive QR view

The hive QR page is a phone-first, single-column page at `/hives/<meliponarioId>/<code>#t=<token>`. It shows one hive's card with a footer connection line, and stores the whole meliponário for offline use. It has no map. Other paths still show the dashboard.

## Sub-features

- `qr-ready` shows the `region` "Detalhes da colmeia 3", the `h1` "Bem-vindo ao Meliponário Isobe" and the `status` "Com conexão".
- `qr-unknown` shows "Código não cadastrado." and the link "Abrir WhatsApp" for a code that is not in the data.
- `qr-error` shows "Algo deu errado." and "Tentar novamente" for a bad token.
- `qr-cache` shows a cached hive with "Sem conexão · dados de …" when the API is unreachable.
- `qr-offline` opens another hive of the same meliponário with the network really off (built app + service worker).

## How to get to it (user POV)

- Scan a hive's QR sticker, which opens `/hives/<id>/<code>#t=<token>`.
- Open the same link by hand. The fragment is the token.

## Driving it with control-app

Preconditions:

- `control-app launch` is running; the mock serves `GET /v1/public/meliponarios/{id}` and accepts only `Authorization: Bearer test-token` (401 otherwise). The mock id is `10`.
- `control-app browser` can only open a path with `goto`; it cannot set Playwright routes or contexts. The checks that need them (`qr-cache`, `qr-offline`, a fresh context) use a custom Playwright script, and the report must say so.

- **Ready.** Run `control-app browser goto --path "/hives/10/3#t=test-token"`, then `control-app browser wait --role region --name "Detalhes da colmeia 3"`. Also `control-app browser wait --role status --name "Com conexão"`. Heading level 1 reads "Bem-vindo ao Meliponário Isobe". There is no `application` (map) and no "Fechar detalhes".
- **Unknown code.** Run `control-app browser goto --path "/hives/10/99#t=test-token"` and `control-app browser wait --role alert --name "Cadastre a colmeia pelo WhatsApp."`. "Código não cadastrado." is visible and `control-app browser href --role link --name "Abrir WhatsApp"` starts with `https://wa.me/`.
- **Wrong token.** In a fresh context (no cache), run `control-app browser goto --path "/hives/10/3#t=wrong"`. "Algo deu errado." and the button "Tentar novamente" appear. The header reads "Bombus - assistente de manejo". No status code is shown.
- **API aborted (cache).** Custom Playwright script: open `/hives/10/3#t=test-token` once, then `page.route("**/v1/public/meliponarios/**", r => r.abort())`, then open `/hives/10/7#t=test-token`. Hive 7 shows with "Sem conexão · dados de" in the footer.
- **Real offline (phone).** Custom Playwright script at 390×844: `npm run build`, then `npx vite preview` (pointing `VITE_API_BASE_URL` at the mock). Open hive 3 online, await `navigator.serviceWorker.ready`, call `context.setOffline(true)`, open `/hives/10/7#t=test-token`. The card renders. With `reducedMotion: "reduce"` the loading bar does not animate (0 running animations). The page does not scroll and the `h1` stays on one line.
- **Proof.** Save `control-app browser snapshot --aria --path "$CONTROL_APP_ARTIFACTS/hive-qr-view/ready.aria.txt"` and a screenshot for each state, with the entry point recorded.

## Gotchas

- Quote the path: `#` is a shell comment character only unquoted, so keep the quotes around `/hives/10/3#t=test-token`.
- The cache lives in `localStorage` per origin. Use a fresh context for `#t=wrong` and for the no-cache states, or an earlier success hides them.
- 401, 403 and 404 clear the cache on purpose, so a wrong token after a good one still shows "Algo deu errado.".
- The service worker is off in `control-app launch` (dev). Real offline needs the preview build. If it was not run, report it as not verified.
- The harness viewport is 1440×900. The phone layout checks need the custom 390×844 script.
- The mock accepts only `test-token`; real ids and tokens must never appear in artifacts.
