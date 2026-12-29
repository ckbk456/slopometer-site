# Content and design

## Brand position

Slopometer is a free, MIT-licensed Mac app with its own playful identity: Khang Cao's
personal project (© Khang Cao), hosted on Infinitex's domain. Infinitex is credited with a
small "hosted by Infinitex" link in the navigation and in the footer (owner's decision,
19 October 2026).
It deliberately does **not** use the Infinitex brand system (Montserrat, brand blue) and is
not presented as an Infinitex commercial product or service. Decided by the owner on
18 October 2026; the Infinitex homepage links here only from its footer.

## Identity

- Display face: Fredoka Variable (weights 600–700, `--display`) for the wordmark, title,
  headings, marquee and card titles. Body: Bricolage Grotesque Variable. Both bundled from
  Fontsource at exact pinned versions (SIL OFL).
- Default palette: the app's default preset, Slop Electric (levels `#93C5FD`, `#3B82F6`,
  `#4F46E5`, `#3730A3`, accent `#3730A3`, goo `#488DFF`, empty `#D4E6FB`), on a tinted page
  with eggplant ink `#2A1636`, paper `#FBFDF5`, and bubblegum `#FF8FB1`. Slop Green was
  removed from the app and the site.
- Every themable color comes from `--l0`..`--l4`, `--slop`, `--goo` and the derived
  `--pistachio`. `--gum`, `--ink`, `--paper` and `--muted` stay fixed. `src/theme.js`
  overrides the themable ones from the app's 10 presets (`Sources/SlopometerCore/ThemePreset.swift`
  in the app repo), so the picker recolors the whole page. The choice is kept in
  `localStorage` under `slopometer-theme`.

## Structure

Hero (liquid title, tagline, download button, gauge) → gooey drips into a two-row marquee →
"The slop tray" (the three widget sizes on a desktop, and the theme picker) → "Slop, plated five ways" chart
track → install steps beside "Today's menu" (username-only vs read-only token) → "Not a
slop detector." fine print → footer. Content is centered at `--wrap` (1240 px) with
full-bleed section backgrounds.

## Effects

All effects are local CSS/JS, fit the CSP, stop under `prefers-reduced-motion`, and pointer
effects need a fine pointer.

- Cursor-trailing blob, blurred on its own GPU layer and moved with `transform`.
- Liquid title: a `::before` copy of the text in `--slop`, cut by a two-layer mask (a sloshing
  wave strip over a solid block) so the surface sits mid-way through the lowercase letters and
  descenders such as the p's tail fill too. Avoid `container-type` on the hero column: it
  clips the fill's descenders.
- Sparkle gradient tagline with popping stars.
- Download button that leans toward the pointer anywhere on the page (at most 16 × 10 px),
  with a splat on click.
- Gauge (0–69, starts at 42): each tap adds 1–3 and always stops on 67 ("Six seven.") and
  69 ("Nice."). Past 69 it over-revs: it shakes, bulges, glows hot, puffs steam and warps
  through the `#warp` SVG displacement filter, with bigger jumps per tap. At 420 it bursts
  into shards and the count becomes an endless number about two screens wide: the first two
  digits count up, the first ~30 digits keep rerolling and jittering (tame at the head,
  wilder toward the tail), and later digits keep a one-time random scatter. Updates run on
  `requestAnimationFrame` at about 7 fps to stay cheap. Not a real count.
- Two flat marquee rows (no tilt, seamless loop).
- Desktop of widgets that tilts toward the pointer anywhere on the page. The widgets
  themselves have no hover or click effects, like the real ones (owner's decision,
  23 December 2026).
- Picking a theme swaps every app picture for that preset's render once it has decoded.
- Chart track after camillemormal.com (via Hyperplexed): starts centered; pressing anywhere
  in the section and dragging half the window width moves it end to end; drags resume where
  the last stopped; pictures drift slightly inside their frames; each update is a 1.2 s `animate()`.
  Trackpad sideways swipes and arrow/Home/End keys on the focused track also move it.
- "slop-o-meter" scroll tube (1100 px and wider) that fills with scroll and, at the bottom
  of the page, blows its cap and sprays slop into a growing puddle.
- Install steps that pour in with scroll; jelly letters on the wordmark and headings
  (letters split into hidden spans, text kept as `aria-label`).

## Copy rules

- "Slop" is the joke. The page never claims AI-authorship or code-quality detection; the
  fine print commits to the bit and says only that it won't judge your code (owner's
  decision, 27 October 2026).
- Visible copy is for end users only: no "Sample data" or "drag to scroll" captions, and
  no sample-data wording in accessible names either (owner's decision, 19 October 2026).
  Illustrations are named for what they show.
- Contributions come first; PRs are named only as part of what GitHub counts or as the
  optional token extra. Never call the count "commits": it also covers PRs, issues, reviews
  and more. Say "target", never "quota" (owner's decisions, 29 December 2026).
- Sample numbers are deliberately silly (42 contributions today, of a goal of 69).
- Facts come from the app's SPEC: macOS 14 or later; free and MIT-licensed; username-only
  reads the public profile calendar, which is not an official API and can break, and has a
  daily contribution goal; private contributions count only if the profile shows them; a
  fine-grained read-only token adds PR counts, PR goals and repository filters, private
  repositories included, one token per organization, kept in Keychain. The page makes no network claim:
  the app also checks `updates.infinitex.vn` for updates, so "talks only to GitHub" would
  be false.
- Display text, numbers and illustrations are `user-select: none`.

## Pictures of the app

The tray's widgets and the five chart panels are renders of the app's own SwiftUI views, never
redrawings (owner's decision, 23 December 2026). `tools/capture/capture.sh` exports the app's
source at a release tag, compiles its view files with a small harness on a Mac, and writes one
set of 2x PNGs per theme preset; `tools/capture/webp.py` turns them into
`public/shots/<preset>/*.webp`. Current set: app 1.1.0, light appearance.

| Picture                             | App view                                                                |
| ----------------------------------- | ----------------------------------------------------------------------- |
| `widget-small`, `-medium`, `-large` | `WidgetContent`, at the widget's own size, margins and light background |
| `grid`, `columns`, `line`           | `SlopChart`, as in the app window, with its axes and legend             |
| `quota`                             | `QuotaCard` in `App/MainView.swift`                                     |
| `menu`                              | `MenuPanel` and `MenuBarLabel`; the bar and wallpaper are set dressing  |

- All pictures share one sample history (`tools/capture/Sources/Capture/Sample.swift`) ending on
  a Thursday with 42. Sample data goes in through stubs, so capturing never reads the installed
  app's settings, Keychain or cache.
- Liquid Glass can't be drawn offscreen, so the widgets, quota card and menu panel show the
  app's macOS 14 and 15 look.
- The page adds only what macOS adds around a widget: rounded corners, a soft shadow and a
  wallpaper, here in the theme's colors. The ink frame is the page's.
- Recapture when a release changes these views or the presets (see [commands](commands.md)).
