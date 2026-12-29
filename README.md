# Slopometer site

The download website for [Slopometer](https://github.com/ckbk456/slopometer): a free macOS
menu-bar app and desktop widget that counts one GitHub account's contributions. _Your daily slop, quantified._ A personal project by Khang Cao (MIT), hosted by
[Infinitex](https://infinitex.vn).

Planned address: **https://slopometer.infinitex.vn** (not live yet; see
[docs/deployment.md](docs/deployment.md)).

## Quick start

Requires Node 24 (`.nvmrc`).

```sh
npm ci
npm run dev        # http://127.0.0.1:5174
npm run check      # the full gate CI runs
```

`index.html` is generated. Change `tools/generate/template.html` or
`tools/generate/art.mjs`, then run `npm run generate`. The app pictures in `public/shots/`
are rendered from the app's source; see [docs/content-and-design.md](docs/content-and-design.md).

## Docs

- [AGENTS.md](AGENTS.md): working agreement for people and coding agents
- [docs/](docs/README.md): content and design rules, commands, deployment
- [testing/MANUAL TO-DO](testing/MANUAL%20TO-DO/README.md): human checks before release

## Stack

Static HTML, CSS and a little browser JavaScript, built with Vite and served from
Cloudflare Pages. No backend, analytics, cookies or third-party requests. Fonts
(Instrument Serif and Inter, SIL OFL) are cut down from Fontsource by `tools/fonts/subset.py`.
