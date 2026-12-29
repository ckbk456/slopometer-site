// Markup for the pictures of the app. The pictures themselves are see-through renders of the
// app's own SwiftUI views (tools/capture), one set per theme preset under public/shots/<preset>/;
// the page draws the glass behind them (`.glass` in style.css).
// The page ships with the default preset; src/theme.js swaps in the chosen one.
const DEFAULT_PRESET = "electric";

// Every picture is below the first screen, so none of them holds it up.
const shot = (name, width, height, alt) =>
  `<img data-shot="${name}" src="/shots/${DEFAULT_PRESET}/${name}.webp" width="${width}" height="${height}" alt="${alt}" draggable="false" loading="lazy" decoding="async">`;

export const widgets = `
<div class="widget widget-large glass">${shot("widget-large", 344, 344, "Large widget: 42 of 69 contributions today and a five-week calendar")}</div>
<div class="widget widget-medium glass">${shot("widget-medium", 344, 164, "Medium widget: 42 of 69 contributions today and the last 7 days as numbered tiles")}</div>
<div class="widget widget-small glass">${shot("widget-small", 164, 164, "Small widget: 42 of 69 contributions today")}</div>`;

const CHART = [460, 264];
const panel = (name, art, title, text) => `<li class="panel panel-${name}">
<div class="panel-art">${art}</div>
<div class="panel-label glass"><h3 data-jelly>${title}</h3><p>${text}</p></div>
</li>`;
const chart = (title, text, name, [width, height], alt) =>
  panel(
    name,
    `<div class="chart glass">${shot(name, width, height, alt)}</div>`,
    title,
    text,
  );

export const panels = [
  // prettier-ignore
  chart("Grid", "Brighter means sloppier.", "grid", CHART, "Contribution grid"),
  chart("Columns", "One bar per day.", "columns", CHART, "Daily columns"),
  chart(
    "Line + 7-day average",
    "Spiky days, smoothed out.",
    "line",
    CHART,
    "Line chart with moving average",
  ),
  chart(
    "Daily slop target",
    "Set a daily contribution target.",
    "quota",
    [460, 132],
    "Daily target, 42 of 69 contributions",
  ),
  // The menu hangs from the bar as it does on a Mac, on its own lighter glass.
  panel(
    "menu",
    `${shot("bar", 360, 30, "Menu bar with today's count, 42 of 69")}
<div class="menu glass">${shot("menu", 300, 407, "Menu with today's count, the target and the last 7 days")}</div>`,
    "Menu bar",
    "Today’s count, always up top.",
  ),
].join("\n");
