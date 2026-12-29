// Markup for the pictures of the app. The pictures themselves are renders of the app's own
// SwiftUI views (tools/capture), one set per theme preset under public/shots/<preset>/.
// The page ships with the default preset; src/theme.js swaps in the chosen one.
const DEFAULT_PRESET = "electric";

const shot = (name, width, height, alt, extra = "") =>
  `<img data-shot="${name}" src="/shots/${DEFAULT_PRESET}/${name}.webp" width="${width}" height="${height}" alt="${alt}" draggable="false"${extra}>`;

export const widgets = `
<div class="widget widget-medium">${shot("widget-medium", 364, 170, "Medium widget: 42 contributions today and the last 7 days as numbered tiles")}</div>
<div class="widget widget-small">${shot("widget-small", 170, 170, "Small widget: 42 of 69 contributions today")}</div>
<div class="widget widget-large">${shot("widget-large", 364, 382, "Large widget: 42 contributions today and a five-week calendar")}</div>`;

const CHART = [460, 264];
export const panels = [
  ["Grid", "Darker means sloppier.", "grid", CHART, "Contribution grid"],
  ["Columns", "One bar per day.", "columns", CHART, "Daily columns"],
  [
    "Line + 7-day average",
    "Spiky days, smoothed out.",
    "line",
    CHART,
    "Line chart with moving average",
  ],
  [
    "Daily slop target",
    "Set a daily contribution target.",
    "quota",
    [460, 132],
    "Daily target, 42 of 69 contributions",
  ],
  [
    "Menu bar",
    "Today's count, always up top.",
    "menu",
    [432, 270],
    "Menu bar panel with today's count and the last 7 days",
  ],
]
  .map(
    ([title, text, name, [width, height], alt]) => `<li class="panel">
<div class="panel-art panel-${name}">${shot(name, width, height, alt, ' loading="lazy"')}</div>
<h3 data-jelly>${title}</h3>
<p>${text}</p>
</li>`,
  )
  .join("\n");
