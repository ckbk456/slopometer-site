# Manual checks

Human-owned checks. Tick them against a named build or deployment; a passing `npm run check`
does not cover any of these.

## Before the first public deployment

- [ ] A signed, notarized `Slopometer-<version>.dmg` for the release in
      `tools/generate/build.mjs` is live at `https://updates.infinitex.vn/slopometer/`, and the
      download button fetches it.
- [ ] Owner approves the copy, the "by Infinitex" credit and the overall look.

## Page

- [ ] Wallpaper in Safari, Chrome and Firefox: the cloth drifts, slides with scroll, stays
      put when the pointer moves and changes colors with the theme; scrolling stays smooth and
      the fan quiet on a laptop; no seams or banding.
- [ ] Glass in Safari, Chrome and Firefox: widgets, chart panels, steps and menu are dark,
      see-through and rounded, with no square corners or flicker while tilting or dragging.
- [ ] Other effects in the same browsers: liquid title (surface follows the gauge), jelly
      letters, download button lean and tiles, marquee waves, widget tilt, theme picker (ring
      and check), chart track drag (smooth glide, starts centered, resumes where it stopped;
      mouse, touch, trackpad, arrow keys when focused), install reveal.
- [ ] Panes that share their glass, in Safari, Chrome and Firefox: every widget, theme, chart,
      label and install step is dark up to its rounded edge while tilting, hovering, dragging
      and pouring in, with nothing dark between them. Motion at rest (title, marquee, cloth)
      still looks smooth, also on a 120 Hz screen.
- [ ] Gauge: 42 at load; taps add 1–3 and stop on 67 and 69; 69 fires two poppers and fills
      the title; past 69 it shakes, bulges, warps, spits tiles and the wallpaper rushes; it
      bursts at 420; the runaway number keeps going without freezing the page. Check the warp
      filter on glass in Safari.
- [ ] Slop-o-meter tube fills with scroll, sprays tiles that pile up at the bottom, and
      scrolling up sweeps them away (1100 px and wider).
- [ ] Layout at 2000, 1440, 1050, 768 and 390 px: centered within about 1240 px, no
      horizontal scroll at 390 px (the burst number is allowed to overflow on purpose).
- [ ] Slop Electric is the default on a first visit (no Slop Green preset), every color
      preset recolors the page with readable text over every part of the cloth, and the choice
      survives a reload.
- [ ] App pictures match the released app side by side (widgets, charts, quota card, menu
      bar), look sharp on a Retina display, and change with every theme preset.
- [ ] Reduced motion turns every animation off and leaves a still wallpaper; reduced
      transparency gives plain dark panes; touch devices get no cursor effects; the page stays
      readable with JavaScript disabled.
- [ ] Keyboard: skip link, focus rings, theme picker arrow keys, chart track keys.

## Every deployment

- [ ] Custom domain over HTTPS, security headers present, console free of CSP errors,
      unknown paths return the 404 page.
