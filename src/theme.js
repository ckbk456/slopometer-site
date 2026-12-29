import "./theme.css";

// Color presets mirrored from the Slopometer app (Sources/SlopometerCore/ThemePreset.swift,
// dark appearance only) and the color math from SlopTheme.swift (WCAG contrast, OKLab
// mixing, `readable`). The chosen preset sets the CSS variables listed at `deriveTheme` on
// <html>; the rest of the page reads them. Everything above the DOM section is pure so it can
// be tested in Node.

const STORAGE_KEY = "slopometer-theme";

// --- sRGB, WCAG contrast, OKLab -------------------------------------------------------

export const hexToRgb = (hex) => {
  const value = parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map(
    (c) => c / 255,
  );
};

const clamp01 = (c) => Math.min(Math.max(c, 0), 1);

export const rgbToHex = (rgb) =>
  "#" +
  rgb
    .map((c) =>
      Math.round(clamp01(c) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export const linear = (c) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gamma = (c) => {
  const v = clamp01(c);
  return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
};

const luminance = (rgb) => {
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRgb = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** WCAG 2 contrast ratio of two hex colors, 1 to 21. */
export const contrast = (a, b) => contrastRgb(hexToRgb(a), hexToRgb(b));

const toOklab = (rgb) => {
  const [r, g, b] = rgb.map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};

const oklabToLinear = ([L, A, B]) => {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186168 * m + 1.707614701 * s,
  ];
};

const fromOklab = (lab) => oklabToLinear(lab).map(gamma);

/** `ThemeColor.mixed(with:by:)`: `t` of the way from `a` to `b` in OKLab. */
const mix = (a, b, t) => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const [x, y] = [toOklab(a), toOklab(b)];
  return fromOklab(x.map((v, i) => v + (y[i] - v) * t));
};

const prefersLightText = (rgb) =>
  contrastRgb(rgb, [1, 1, 1]) >= contrastRgb(rgb, [0, 0, 0]);

/** `ThemeColor.readable(on:ratio:)`: move only toward black or white until `ratio` holds. */
const readable = (color, background, ratio) => {
  if (contrastRgb(color, background) >= ratio) return color;
  const target = prefersLightText(background) ? [1, 1, 1] : [0, 0, 0];
  let [low, high] = [0, 1];
  for (let i = 0; i < 24; i += 1) {
    const middle = (low + high) / 2;
    if (contrastRgb(mix(color, target, middle), background) >= ratio)
      high = middle;
    else low = middle;
  }
  return mix(color, target, high);
};

// --- Presets: names, order, and dark gradients exactly as in the app ------------------

export const PRESETS = [
  {
    id: "electric",
    name: "Slop Electric",
    gradient: ["#312e81", "#4338ca", "#3b82f6", "#7dd3fc"],
  },
  {
    id: "github",
    name: "GitHub",
    gradient: ["#0e4429", "#006d32", "#26a641", "#39d353"],
  },
  {
    id: "vibe-coded",
    name: "Vibe Coded",
    gradient: ["#4c1d95", "#7c3aed", "#c026d3", "#f472b6"],
  },
  {
    id: "rainbow",
    name: "Rainbow",
    gradient: [
      "#e5484d",
      "#f76b15",
      "#ffc53d",
      "#46a758",
      "#0090ff",
      "#3e63dd",
      "#8e4ec6",
    ],
    smooth: true,
  },
  {
    id: "sunset",
    name: "Sunset",
    gradient: ["#6b2149", "#c23a6b", "#f4845f", "#ffd166"],
  },
  {
    id: "ocean",
    name: "Ocean",
    gradient: ["#0f3b5f", "#1f6fb5", "#2ea8c9", "#7fdbda"],
  },
  {
    id: "halloween",
    name: "Halloween",
    gradient: ["#631c03", "#bd561d", "#fa7a18", "#fddf68"],
  },
  {
    id: "mono",
    name: "Mono",
    colorblindSafe: true,
    gradient: ["#3a3a3a", "#6b6b6b", "#a0a0a0", "#e0e0e0"],
  },
  {
    id: "viridis",
    name: "Viridis",
    colorblindSafe: true,
    gradient: ["#440154", "#31688e", "#35b779", "#fde725"],
  },
  {
    id: "cividis",
    name: "Cividis",
    colorblindSafe: true,
    gradient: ["#00204d", "#575c6d", "#a69d75", "#ffea46"],
  },
];

export const DEFAULT_PRESET = "electric";

/** `SlopTheme.Appearance.color(at:)`: position `t` along the gradient, OKLab between stops. */
const colorAt = (gradient, t) => {
  const scaled = clamp01(t) * (gradient.length - 1);
  const index = Math.min(Math.floor(scaled), gradient.length - 2);
  return mix(gradient[index], gradient[index + 1], scaled - index);
};

/** `fill(level:)`: levels 1-4 sampled evenly from the gradient. */
export const levelColors = (preset) => {
  const gradient = preset.gradient.map(hexToRgb);
  return [0, 1, 2, 3].map((i) => rgbToHex(colorAt(gradient, i / 3)));
};

/** Near black, with a whisper of violet: what the cloth sinks into. */
const NIGHT = hexToRgb("#0b0914");

/**
 * The page variables for a preset:
 * --l1..--l4 the app's level fills, and --on1..--on4 the color of a number on each, black or
 * white as in the app; --goo the brightest level, made readable as small text on dark glass;
 * --night a near black in the theme's darkest color, for solid surfaces.
 */
export const deriveTheme = (preset) => {
  const levels = levelColors(preset);
  // Not simply the first and the last: Rainbow is brightest at its yellow.
  const stops = preset.gradient
    .map(hexToRgb)
    .sort((a, b) => luminance(a) - luminance(b));
  const night = mix(NIGHT, stops[0], 0.28);
  return {
    ...Object.fromEntries(
      levels.flatMap((color, i) => [
        [`--l${i + 1}`, color],
        [
          `--on${i + 1}`,
          prefersLightText(hexToRgb(color)) ? "#ffffff" : "#000000",
        ],
      ]),
    ),
    "--goo": rgbToHex(readable(stops.at(-1), night, 7)),
    "--night": rgbToHex(night),
  };
};

// --- DOM ------------------------------------------------------------------------------

const presetById = (id) => PRESETS.find((p) => p.id === id);
let current = presetById(DEFAULT_PRESET);

/** The chosen preset's gradient, dark to bright. */
export const themeGradient = () => current.gradient;

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const store = (id) => {
  try {
    if (id === DEFAULT_PRESET) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Private mode or storage disabled: the choice lasts for this visit only.
  }
};

const applyTheme = (root, preset) => {
  for (const [name, value] of Object.entries(deriveTheme(preset))) {
    root.style.setProperty(name, value);
  }
  root.dataset.slopTheme = preset.id;
};

/**
 * Shows the app's pictures in a preset's colors. At first they are simply pointed at the right
 * files, so the browser still loads them only when they come near. After a pick each picture is
 * decoded before it is swapped in, so none blinks, and a slow one never overrides a later pick.
 */
const showShots = (root, id) => {
  const url = (name) => `/shots/${id}/${name}.webp`;
  for (const picture of document.querySelectorAll("[data-shot]")) {
    const src = url(picture.dataset.shot);
    const swap = () => {
      if (root.dataset.shots === id) picture.src = src;
    };
    if (picture.getAttribute("src") === src) continue;
    if (!root.dataset.shots) {
      picture.src = src;
      continue;
    }
    const next = new Image();
    next.src = src;
    next.decode().then(swap, swap);
  }
  root.dataset.shots = id;
};

const buildPicker = (container, current, onPick) => {
  const label = document.createElement("p");
  label.className = "theme-picker-label";
  label.id = "theme-picker-label";
  label.textContent = "Pick a flavor";

  const group = document.createElement("div");
  group.className = "theme-picker-group";
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-labelledby", label.id);

  const buttons = PRESETS.map((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "theme-swatch glass";
    button.dataset.preset = preset.id;
    button.setAttribute("role", "radio");
    const safe = preset.colorblindSafe ? ", colorblind-safe" : "";
    button.setAttribute("aria-label", `${preset.name}${safe}`);
    button.title = preset.colorblindSafe
      ? `${preset.name}: colorblind-safe`
      : preset.smooth
        ? `${preset.name}: smooth gradient in the app`
        : preset.name;

    const strip = document.createElement("span");
    strip.className = "theme-swatch-strip";
    strip.setAttribute("aria-hidden", "true");
    levelColors(preset).forEach((color, i) => {
      const tile = document.createElement("span");
      tile.style.setProperty("--swatch", color);
      tile.style.setProperty("--i", String(i));
      strip.append(tile);
    });

    const name = document.createElement("span");
    name.className = "theme-swatch-name";
    name.setAttribute("aria-hidden", "true");
    name.textContent = preset.name;

    button.append(strip, name);
    // The chosen one gets the ring and check of a day that reached its target.
    const check = document.createElement("span");
    check.className = "theme-swatch-check";
    check.setAttribute("aria-hidden", "true");
    button.append(check);
    if (preset.colorblindSafe) {
      const badge = document.createElement("span");
      badge.className = "theme-swatch-badge";
      badge.setAttribute("aria-hidden", "true");
      badge.textContent = "CB";
      button.append(badge);
    }
    return button;
  });

  const select = (id, focus) => {
    buttons.forEach((button) => {
      const on = button.dataset.preset === id;
      button.setAttribute("aria-checked", String(on));
      button.tabIndex = on ? 0 : -1;
      if (on && focus) button.focus();
    });
  };

  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      select(button.dataset.preset, false);
      onPick(button.dataset.preset);
    });
    button.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[
        event.key
      ];
      let next = null;
      if (step) next = (index + step + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      if (next === null) return;
      event.preventDefault();
      const id = buttons[next].dataset.preset;
      select(id, true);
      onPick(id);
    });
  });

  group.append(...buttons);

  const caption = document.createElement("p");
  caption.className = "theme-picker-caption";
  caption.textContent = "Same themes as the app.";

  container.replaceChildren(label, group, caption);
  select(current, false);
};

if (typeof document !== "undefined") {
  const root = document.documentElement;
  current = presetById(readStored()) ?? current;
  // Apply before enabling the transition so a saved preset does not animate in on load.
  if (current.id !== DEFAULT_PRESET) applyTheme(root, current);
  showShots(root, current.id);

  const pick = (id) => {
    const preset = presetById(id);
    if (!preset || preset.id === current.id) return;
    current = preset;
    root.classList.add("theme-animating");
    applyTheme(root, preset);
    showShots(root, preset.id);
    store(preset.id);
    document.dispatchEvent(
      new CustomEvent("slopometer:themechange", { detail: { id } }),
    );
  };

  const container = document.querySelector("[data-theme-picker]");
  if (container) buildPicker(container, current.id, pick);
}
