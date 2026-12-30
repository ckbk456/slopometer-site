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

The site, the launch film and the app's widgets share one look (owner's request, 29 December
2026): white serif headlines and dark glass on a folded cloth in the theme's colors. The
quirks are the page's own.

- Display face: Instrument Serif (`--display`) for the title, headings and marquee; its italic
  is kept for two punchlines, "quantified." and "detector.". Everything small is Inter
  Variable; numbers ask for the system's rounded face first, as the app does. Both come from
  Fontsource at exact pinned versions (SIL OFL), cut down to basic Latin and weights 400 to 700
  by `tools/fonts/subset.py`. `npm run generate` refuses copy with other characters.
- Default palette: the app's default preset, Slop Electric, in its **dark** appearance (levels
  `#312E81`, `#4338CA`, `#3B82F6`, `#7DD3FC`). The page has no light appearance: the film has
  none either.
- Every themable color comes from `--l1`..`--l4`, `--on1`..`--on4` (text on those), `--goo` and
  `--night`. `--gum` (`#FF8FB1`, the gauge's needle), white and the `--soft` white stay fixed.
  `src/theme.js` sets the themable ones from the app's 10 presets
  (`Sources/SlopometerCore/ThemePreset.swift` in the app repo), so the picker recolors the
  whole page. The choice is kept in `localStorage` under `slopometer-theme`.
- Glass (`.glass`): macOS 27's dark widget glass, measured on a Mac and written as CSS: a slight
  blur, `brightness(0.241) saturate(3.18)`, then 5% white. Panes with more to read are frosted;
  the menu has the lighter glass of a real menu. Browsers without backdrop filters, and people
  who ask for less transparency, get a plain dark pane.

## Structure

Hero (liquid title, tagline, download button, gauge) → a glass band with the two-row marquee →
"The slop tray" (the three widget sizes, and the theme picker) → "Slop, plated five ways" chart
track → install steps beside "Today's menu" (username-only vs read-only token) → "Not a
slop detector." fine print → footer. Content is centered at `--wrap` (1240 px). The wallpaper
lies behind the whole page; sections have no backgrounds of their own.

## Effects

All effects are local CSS/JS, fit the CSP, stop under `prefers-reduced-motion`, and pointer
effects need a fine pointer.

- Wallpaper (`src/wallpaper.js`): the film's cloth, drawn live with WebGL 2. It drifts slowly,
  slides at a third of the scroll and takes a new theme sheet by sheet. It does not follow the
  pointer (owner's decision, 30 December 2026: it cost too much). It draws at most two million
  pixels, and fewer when the graphics card is slow. White text lies on it, so its brightness is
  capped (`CAP`), and soft shade lies under the copy. Reduced motion gets a still picture;
  without WebGL 2 a CSS gradient shows.
- Tiles (`src/tiles.js`): the film's confetti of calendar tiles, on one canvas that only runs
  while something is in the air. The download button, the gauge and the slop-o-meter throw them.
- Liquid title: a copy of the text (`.slop-fill`), cut by a two-layer mask (a wave strip over a
  solid block). The mask slides sideways and the copy inside slides back, so only the wave moves. Its surface follows the gauge: 42 of 69 at first, full at the target.
  Avoid `container-type` on the hero column: it clips the fill's descenders.
- Download button that leans toward the pointer anywhere on the page (at most 16 × 10 px)
  and throws tiles on click.
- Gauge (0–69, starts at 42): each tap adds 1–3 and always stops on 67 ("Six seven.") and
  69 ("Nice.", with two poppers, as in the film). Past 69 it over-revs: it shakes, bulges,
  glows, spits tiles, warps through the `#warp` SVG displacement filter and makes the wallpaper
  rush, with bigger jumps per tap. At 420 it bursts, shoves the wallpaper along, and the count
  becomes an endless number about two screens wide: the first two digits count up, the first
  ~30 digits keep rerolling and jittering (tame at the head, wilder toward the tail), and later
  digits keep a one-time random scatter. Updates run at about 7 fps, only in sight,
  to stay cheap. Not a real count.
- Two marquee rows on a wavy, sloshing band of glass (seamless loop).
- Widgets that tilt toward the pointer anywhere on the page. The widgets themselves have no
  hover or click effects, like the real ones (owner's decision, 23 December 2026).
- Picking a theme swaps every app picture for that preset's render once it has decoded. The
  chosen theme wears the ring and check of a day that reached its target.
- Chart track after camillemormal.com (via Hyperplexed): starts centered; pressing anywhere
  in the section and dragging half the window width moves it end to end; drags resume where
  the last stopped; pictures drift slightly inside their frames; each update is a 1.2 s `animate()`.
  Trackpad sideways swipes and arrow/Home/End keys on the focused track also move it.
- "slop-o-meter" scroll tube (1100 px and wider) that fills with scroll and, at the bottom
  of the page, bursts and sprays tiles that pile up; scrolling up sweeps them away.
- Install steps that pour in with scroll; jelly letters on the wordmark and headings
  (letters split into hidden spans, text kept as `aria-label`).

## Keeping it light

The glass is what costs: for every pane, on every frame, the browser stops drawing the window to
fetch, blur and recolor what is behind it. A small pane costs as much as a large one, and one
moving pixel anywhere can mean a new frame for all of them. So:

- **One clock** (`src/ambient.js`): what moves by itself (title, marquee, rattling tube, shaking
  gauge) is wound forward by the wallpaper when it draws, never in between. When anything
  happens that is sixty frames a second, also on faster screens; at rest thirty while the title
  or the marquee is in sight, else twenty. New endless animations join with `data-ambient` or
  `joinAmbient`.
- **The pointer adds no frames**: what it moves (the button, the widgets, a theme, a letter) is
  handed to `lean`, which moves it on the wallpaper's thirty frames a second. New pointer
  effects do the same.
- **Shared panes** (`src/panes.js`): panes of the same glass that stand still next to each other
  share one `backdrop-filter`, cut to their outlines. One that moves by itself (a theme under the
  pointer, a step pouring in) gets its own back meanwhile.
- **Transforms only**: never animate `mask-position`, sizes or colors in an endless animation;
  they repaint on every frame, even out of sight.
- **Scroll-driven animations come off at rest** (`.at-rest`): Chrome stays awake for as long as
  one exists.
- The cloth's shape is worked out on a mesh of 9-point cells, not at every pixel.
- Measure what the page needs with a `ResizeObserver`, not when a script starts: Safari may run
  scripts before the styles are there.

Measured on 29 December 2026 against the page before, in headless Chrome 149 on an M5 Pro at
1440 × 900 @2x, in milliseconds of work per second (medians of three):

| Page is               | Graphics card | Processor |
| --------------------- | ------------- | --------- |
| at rest, title        | 72 → 28       | 288 → 172 |
| at rest, widgets      | 153 → 21      | 406 → 80  |
| at rest, charts       | 85 → 20       | 320 → 80  |
| at rest, install      | 83 → 20       | 308 → 80  |
| scrolling             | 144 → 72      | 456 → 324 |
| following the pointer | 150 → 58      | 533 → 333 |

On 30 December 2026 the cloth stopped following the pointer and what still does moved onto the
wallpaper's frames. While the pointer moves, at 2560 × 1440 @1x: 71 → 50 on the graphics card
and 287 → 214 on the processor over the title, 106 → 64 and 308 → 196 over the widgets.

Repaints at rest went from 180 a second to none, and the first load from 198 to 146 KB. The app
pictures stay lossless: AVIF would save a tenth to a fifth and soften them.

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
set of PNGs per theme preset (2x, widgets 2.5x); `tools/capture/webp.py` turns them into
lossless `public/shots/<preset>/*.webp`. Current set: app 1.1.2, dark appearance, see-through:
the pictures hold only what the app draws, and the page puts its glass behind them.

| Picture                             | App view                                                    |
| ----------------------------------- | ----------------------------------------------------------- |
| `widget-small`, `-medium`, `-large` | `WidgetContent`, at the widget's own size and margins       |
| `grid`, `columns`, `line`           | `SlopChart`, as in the app window, with its axes and legend |
| `quota`                             | `QuotaCard` in `App/MainView.swift`                         |
| `menu`, `bar`                       | `MenuPanel` and `MenuBarLabel`                              |

- All pictures share one sample history (`tools/capture/Sources/Capture/Sample.swift`), the
  launch film's: it ends on a Thursday with 42, and one day has 420. Sample data goes in through stubs, so capturing never reads the installed
  app's settings, Keychain or cache.
- Liquid Glass can't be drawn offscreen, so the pictures leave it out and the page draws it.
- The page adds only what macOS adds around a widget: glass, rounded corners, a soft shadow and
  a wallpaper, here in the theme's colors. The chart panels' glass and name tags are the page's.
- Recapture when a release changes these views or the presets (see [commands](commands.md)).
