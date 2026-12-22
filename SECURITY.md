# Security

## Reporting

Use GitHub's private vulnerability reporting: **Security → Report a vulnerability**. Do not open a public issue for an unexploited vulnerability.

## Posture

- **No network, no secrets, no server.** `index.html` fetches nothing; there are no keys, tokens, accounts or analytics.
- **One storage key.** `lantern.v1` in `localStorage` holds best run and a ten-run history. Every read and write is wrapped in try/catch; a browser that refuses storage degrades silently.
- **Workflows hold no secrets.** The CI workflow runs the QA suite on a pull request and uses only the default read token.
- **No unsanitized HTML.** The only dynamic HTML is built from the game's own numbers and fixed strings; the message strip escapes before highlighting keywords.

## Known limitations

- A shared browser profile keeps the record; there is no reset button, clear the site data to remove it.
- The record is per-origin, so opening the file from two different paths can produce two records.

Please report anything else as described above. This project is maintained on a best-effort basis and does not promise a response time or a bounty.
