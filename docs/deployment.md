# Deployment

## Current state

Live on `https://slopometer.infinitex.vn` (Cloudflare Pages project `slopometer-site`,
Direct Upload). CI only validates.

| Date       | Deployment                                                                            | Site commit | App release |
| ---------- | ------------------------------------------------------------------------------------- | ----------- | ----------- |
| 2026-10-20 | `1571f76e-7fdf-4dc6-8710-0b85fb76ba0c` (`https://1571f76e.slopometer-site.pages.dev`) | `670ed85`   | 1.0.1       |
| 2026-10-21 | `fcec3fb9-7782-4f5b-b2c5-6be1fae5351e` (`https://fcec3fb9.slopometer-site.pages.dev`) | `159b447`   | 1.0.3       |
| 2026-10-21 | `a3db489b-e5c8-418c-a328-bad46198e868` (`https://a3db489b.slopometer-site.pages.dev`) | `25f2718`   | 1.0.4       |
| 2026-10-21 | `a96765e0-ab7b-4ca4-a5a4-6a304b8895cd` (`https://a96765e0.slopometer-site.pages.dev`) | `de34457`   | 1.0.5       |
| 2026-10-24 | `1899d7d4-7d68-41ef-a156-ab380e05cd88` (`https://1899d7d4.slopometer-site.pages.dev`) | `e5e94fb`   | 1.0.6       |
| 2026-10-27 | `bf3a9d07-64ef-4833-889c-2260bf07db11` (`https://bf3a9d07.slopometer-site.pages.dev`) | `6b4bab0`   | 1.0.6       |
| 2026-12-23 | `bac7e232-5af6-4cd8-bdba-3261cccca3c7` (`https://bac7e232.slopometer-site.pages.dev`) | `4b52eb5`   | 1.0.6       |
| 2026-12-29 | `8eed578b-c19c-4806-a2b0-899c6ac16117` (`https://8eed578b.slopometer-site.pages.dev`) | `99bc926`   | 1.1.0       |
| 2026-12-29 | `585b72a5-fd18-4181-bd44-03d0022b98bb` (`https://585b72a5.slopometer-site.pages.dev`) | `f63dfdc`   | 1.1.1       |
| 2026-12-29 | `7021dbbc-95b9-4b63-b695-db5d78cc0235` (`https://7021dbbc.slopometer-site.pages.dev`) | `b3f8a11`   | 1.1.2       |
| 2026-12-29 | `d7b752c1-e227-45e2-a62c-8489cefa99d3` (`https://d7b752c1.slopometer-site.pages.dev`) | `c071623`   | 1.1.2       |
| 2026-12-29 | `28a8c20e-99bd-466b-81b7-89e7bfd28234` (`https://28a8c20e.slopometer-site.pages.dev`) | `752f857`   | 1.1.2       |
| 2026-12-30 | `94a3af0a-b0f3-4567-9dca-6c79b62118c1` (`https://94a3af0a.slopometer-site.pages.dev`) | `b63e61c`   | 1.1.2       |
| 2027-01-01 | `7ba157cb-85df-4fe2-9e30-7a38a10552ec` (`https://7ba157cb.slopometer-site.pages.dev`) | `ac8fd5d`   | 1.1.3       |

Verified after the first deployment: HTTPS on both URLs, page and assets load, unknown
paths return 404, the `public/_headers` CSP and security headers are served, and the
download button points at the live, notarized `Slopometer.dmg`.

The 1.0.3 deployment was made from the unmerged `codex/versioned-dmg-link` commit at the
owner's direction, to stop a cached 1.0.1 installer being served. Verified: both URLs
return 200 with the CSP, unknown paths 404, and the button links to
`Slopometer-1.0.3.dmg`, which returns 200 with the notarized 1.0.3 image. The 1.0.4 deployment, from the same branch, was verified the same way against
`Slopometer-1.0.4.dmg`. The 1.0.5 deployment, from `codex/release-1-0-5`, was verified the same way
against `Slopometer-1.0.5.dmg`.
The 1.0.6 deployment, from `codex/release-1-0-6`, was verified the same way against
`Slopometer-1.0.6.dmg`.
The 2026-10-27 fine-print copy deployment, from merged `main`, was verified the same way
against `Slopometer-1.0.6.dmg`.
The 2026-12-23 real widget renders deployment, from merged `main`, was verified the same way
against `Slopometer-1.0.6.dmg`, and every published file matched the local build. The browser
console was not checked.
The 1.1.0 deployment, from `codex/download-1-1-0`, was verified the same way against
`Slopometer-1.1.0.dmg`, and every published file matched the local build on both URLs. A few
connections to the custom domain timed out during the check and succeeded on retry. The
browser console was not checked.
The 1.1.1 deployment, from `codex/download-1-1-1`, was verified the same way against
`Slopometer-1.1.1.dmg`, and every published file matched the local build on both URLs. The
browser console was not checked.
The 1.1.2 deployment, from `codex/download-1-1-2`, was verified the same way against
`Slopometer-1.1.2.dmg`, and every published file matched the local build on both URLs. The
custom domain served the previous page for under a minute first, and Cloudflare adds its Web
Analytics script to some responses there. The browser console was not checked.
The film look deployment, from `codex/film-look`, was verified the same way against
`Slopometer-1.1.2.dmg`, and every published file matched the local build on both URLs, after
about a minute on the custom domain. The live page was opened in headless Chrome on a Mac at
desktop and phone sizes and with reduced motion: wallpaper, fonts, pictures, gauge and themes
worked. The only console error is Cloudflare's Web Analytics script, which the CSP blocks.
The lighter page deployment, from `codex/lighter-page`, was verified the same way against
`Slopometer-1.1.2.dmg`, and every published file matched the local build on both URLs, leaving
out the Web Analytics script Cloudflare adds on the custom domain. The live page was opened in
headless Chrome on a Mac at desktop and phone sizes and with reduced motion: fonts and pictures
loaded, and that blocked script was again the only console error.
The still wallpaper deployment, from `codex/still-cloth`, was verified the same way against
`Slopometer-1.1.2.dmg`, at desktop and phone sizes, with the same result.
The 1.1.3 deployment, from `codex/release-1-1-3`, was verified the same way against
`Slopometer-1.1.3.dmg`, at desktop and phone sizes, with the same result. Reduced motion was not
rechecked, because only the download link changed.

## Release gate

Do not deploy publicly until the signed, notarized disk image for the release named in
`tools/generate/build.mjs` is live at
`https://updates.infinitex.vn/slopometer/Slopometer-<version>.dmg`. The download button
points there, and it 404s until the app's release publishes it.

The button links to a versioned file, never to a fixed "latest" name: every release gets a
new URL, so a browser or proxy cannot serve an older installer from cache. The app's 1.0.2
release exposed this when a browser kept handing out its cached 1.0.1 `Slopometer.dmg`
after the file had been replaced. Each app release therefore needs a site release: bump
`release` in `tools/generate/build.mjs`, run `npm run generate`, and deploy.

That location belongs to the app: the same R2 bucket behind
`updates.infinitex.vn` holds the Sparkle feed (`/slopometer/appcast.xml`) and update
archives, so the download and the updater always come from one place (see the app's
`docs/logic/updates.md`). This site hosts neither the DMG nor the feed.

## Target

- Host: Cloudflare Pages, Direct Upload (no Git integration, no Functions).
- Account: the Infinitex Cloudflare account (`c9a7358c7ea70834588cfcefa86a0130`).
- Project: `slopometer-site`, production branch label `main`.
- Domain: `slopometer.infinitex.vn` as a Pages custom domain in the existing `infinitex.vn`
  zone. Do not touch the apex `infinitex.vn` records or email routing.

Creating the project, attaching the domain and each deployment need explicit authority.

## Release steps

1. Confirm the release gate above (`curl -I` the versioned DMG URL returns 200), release
   authority, and a clean, merged `main`.
2. `npm ci && npm run check` with the pinned Node version.
3. Deploy `dist/` with pinned Wrangler (authenticate securely; never commit tokens):

   ```sh
   CLOUDFLARE_ACCOUNT_ID=c9a7358c7ea70834588cfcefa86a0130 \
     npx --yes wrangler@4.137.0 pages deploy dist --project-name slopometer-site --branch main
   ```

4. Verify the deployment URL, then the custom domain: HTTPS, page and assets load, a real
   404 for unknown paths, security headers and CSP from `public/_headers`, a clean console,
   and that the download button fetches `Slopometer-<version>.dmg` for the current release
   from `updates.infinitex.vn`.
5. Record the deployment ID, URL and the exact Git commit in this file.

## Rollback

Use the Pages deployment history to roll back to the previous production deployment after
inspecting its state and getting rollback authority.

References: [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/),
[custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/),
[headers](https://developers.cloudflare.com/pages/configuration/headers/).
