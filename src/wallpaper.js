// The page's wallpaper: the launch film's cloth, drawn live. Eight sheets lie one behind the
// other in the chosen theme's colors, drifting slowly. Scrolling moves the camera down the
// cloth, picking a theme recolors it sheet by sheet, and the pointer drags it along.
// Under prefers-reduced-motion it is a still picture; without WebGL 2 the CSS gradient behind
// it stays.
import {
  ambientShown,
  ambientHurries,
  releaseAmbient,
  windAmbient,
} from "./ambient.js";
import { hexToRgb, linear, themeGradient } from "./theme.js";

// The cloth's shape is smooth, so it is worked out at the corners of a coarse mesh (one every CELL
// points) rather than at every pixel, about a hundred times less often. Between the corners it is
// put back together from heights and slopes, which hides the mesh completely.
const VERTEX = `#version 300 es
precision highp float; precision highp int;
uniform vec2 size, cam, pointer, pull; // cam: the point of the cloth in the middle; pull: how far the pointer drags it
uniform float px, time, drift; // px: pixels per point of the cloth
uniform ivec2 mesh;
out vec4 shape; out vec4 blot; // shape: height, slope and closeness of the pointer; blot: noise for four sheets
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y) * 2. - 1.; }
float soft(vec2 p) { return n2(p) * .65 + n2(p * 1.9 + 7.3) * .25; }
float near(vec2 s) { vec2 d = s - pointer / px; return exp(-dot(d, d) / 26000.); }
vec2 place(vec2 s) { return cam + s - pull * near(s); }
// How far along the folds a place is: the whole part counts sheets, the rest runs from crease to crease.
float fold(vec2 s) {
  vec2 q = place(s) / 620.; q = mat2(.8, .6, -.6, .8) * q; q.y *= 1.9;
  vec2 w = vec2(soft(q * .8 + vec2(time * .05, 1.7)), soft(q * .8 + vec2(9.1, -time * .04)));
  return q.y * .75 + .95 * soft(q * vec2(.55, .8) + w * .9 + vec2(0, time * .03)) + w.x * .35 + drift;
}
void main() {
  vec2 at = vec2(gl_VertexID % (mesh.x + 1), gl_VertexID / (mesh.x + 1)) / vec2(mesh);
  vec2 s = (at - .5) * size / px;
  float f = fold(s); vec2 slope = vec2(fold(s + vec2(1, 0)), fold(s + vec2(0, 1))) - f;
  shape = vec4(f - .5 * dot(slope, s), slope, near(s));
  // Every sheet has its own noise. A place needs those of the sheets around it, kept by sheet
  // number modulo four so that neighboring corners agree on which is which.
  vec2 p = place(s) / 420.; float first = floor(f) - 1.;
  for (int i = 0; i < 4; i++) { float id = first + float(i); blot[int(mod(id, 4.))] = n2(p + id); }
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0, 1);
}`;

const FRAGMENT = `#version 300 es
precision highp float; precision highp int; out vec4 o;
in vec4 shape; in vec4 blot;
uniform vec2 size; uniform float px, glow, grain;
uniform vec3 sheet[56];
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// A place on a sheet: x runs from its crease (0) to the next one (1).
float dye(float id, float x, int k) { int s = int(mod(id + 4., 8.)) * 7; x = clamp((x + .25) / 1.5, 0., 1.) * 6.; int i = int(min(floor(x), 5.)); return mix(sheet[s + i][k], sheet[s + i + 1][k], x - float(i)); }
void main() {
  vec2 s = (vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) - size * .5) / px;
  float f = shape.x + .5 * dot(shape.yz, s), slope = length(shape.yz) + 1e-5;
  vec3 x = f + vec3(-1, 0, 1) * .35 * (.004 + slope * 2.2); // red, green and blue part a little at the crease
  vec3 t = fract(x), id = floor(x), hump = (t - .72) / .13, tone;
  vec3 body = pow(1. - t, vec3(1.7)) * .95 + .10 + .22 * exp(-hump * hump) + exp(-t / .012) * .55;
  vec3 light = mix(vec3(.10), body, smoothstep(0., clamp(slope * 1.4 / px, .0006, .2), t));
  for (int k = 0; k < 3; k++) tone[k] = dye(id[k], t[k] + .235 * blot[int(mod(id[k], 4.))], k);
  vec3 c = tone * (.05 + 1.12 * light) * (1. + glow * shape.w);
  // White words lie on this, so the cloth itself never gets brighter than a cap. The rims may.
  float y = dot(c, vec3(.2126, .7152, .0722)); c /= sqrt(1. + y * y / (CAP * CAP));
  c += pow(max(light - .86, 0.), vec3(1.4)) * .75;
  c = mix(c, .9 + .1 * (1. - exp(-(c - .9) / .1)), step(.9, c));
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
  o = vec4(c + (h1(gl_FragCoord.xy + grain) + h1(gl_FragCoord.yx + grain + 71.) - 1.) * .022, 1);
}`.replaceAll("CAP", ".33");

/** Points of the cloth between two corners of the mesh. */
const CELL = 9;

const smooth = (x) => {
  const t = Math.min(Math.max(x, 0), 1);
  return t * t * (3 - 2 * t);
};

/** Eight sheets of seven linear colors, each from another part of the theme's gradient. */
const sheetsOf = (gradient) => {
  const stops = gradient.map((hex) => hexToRgb(hex).map(linear));
  const ramp = (x) => {
    const at = Math.min(Math.max(x, 0), 1) * (stops.length - 1);
    const i = Math.min(Math.floor(at), stops.length - 2);
    const k = smooth(at - i);
    return stops[i].map((v, c) => v + (stops[i + 1][c] - v) * k);
  };
  return Array.from({ length: 8 }, (_, k) => {
    const base = ((((k - 4) * 0.29 + 0.13) % 1) + 1) % 1;
    return Array.from({ length: 7 }, (_, i) =>
      ramp(base + (i * 0.25 - 0.75) * 0.34),
    ).flat();
  });
};

/** What the rest of the page may do to the cloth. */
export const cloth = {
  /** From 0 to 1: how much of a rush the cloth is in. It cools down by itself. */
  heat: 0,
  /** Shoves the whole cloth along, as a burst does. */
  shove() {},
};

const NAMES = "size cam pointer pull mesh px time drift glow grain sheet".split(
  " ",
);

/** Compiles the shader; returns the places of its settings, or null if it can't run. */
const compile = (gl) => {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  return Object.fromEntries(
    NAMES.map((name) => [name, gl.getUniformLocation(program, name)]),
  );
};

/** Two triangles for every cell of a mesh of `columns` by `rows`. */
const triangles = (columns, rows) => {
  const corners = new Uint16Array(columns * rows * 6);
  let at = 0;
  for (let y = 0; y < rows; y += 1)
    for (let x = 0; x < columns; x += 1) {
      const a = y * (columns + 1) + x;
      const b = a + columns + 1;
      corners.set([a, b, a + 1, a + 1, b, b + 1], at);
      at += 6;
    }
  return corners;
};

const start = (canvas) => {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  let uniform = gl && compile(gl);
  if (!uniform) return;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let sheets = sheetsOf(themeGradient());
  let from = sheets;
  let changedAt = -10;
  let clock = 8; // the film's closing shot
  let drift = 0;
  let driftSpeed = 0;
  let driftGoal = 0;
  // The pointer, where the cloth feels it, and how far that place is dragged.
  const hand = {
    x: 0,
    y: 0,
    on: 0,
    glow: 0,
    atX: 0,
    atY: 0,
    dx: 0,
    dy: 0,
    vx: 0,
    vy: 0,
  };
  let rush = 0;
  let quality = 1;
  let slow = 0;
  let last = 0;
  let drawn = 0;
  let scrolledAt = -10;
  let lost = false;
  // The window, measured only when it changes, and the mesh over it.
  let [w, h, zoom, corners] = [1, 1, 1, 0];
  // The colors on the graphics card are still right.
  let painted = false;

  const resize = () => {
    w = Math.max(canvas.clientWidth, 1);
    h = Math.max(canvas.clientHeight, 1);
    zoom = Math.max(w, h) / 1000;
    const wanted = Math.min(window.devicePixelRatio || 1, 1.5);
    // The cloth is soft, so two million pixels are plenty on any screen.
    const scale = quality * Math.min(wanted, Math.sqrt(2e6 / (w * h)));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    const mesh = [w, h].map((side) => Math.ceil(side / zoom / CELL));
    const cells = triangles(...mesh);
    corners = cells.length;
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cells, gl.STATIC_DRAW);
    gl.uniform2i(uniform.mesh, ...mesh);
  };

  const draw = (now) => {
    if (lost) return;
    const css = canvas.width / w;
    if (!painted) {
      const age = calm.matches ? 10 : now - changedAt;
      // One sheet after the other takes its new colors.
      const colors = sheets.flatMap((sheet, k) => {
        const t = smooth((age - k * 0.055) / 0.32);
        return sheet.map((v, i) => from[k][i] + (v - from[k][i]) * t);
      });
      gl.uniform3fv(uniform.sheet, colors);
      painted = age > 1;
    }
    const travel = calm.matches ? 0 : (window.scrollY * 0.3) / zoom;
    gl.uniform2f(uniform.size, canvas.width, canvas.height);
    gl.uniform2f(uniform.cam, 700 + travel * 0.2, 420 + travel);
    gl.uniform1f(uniform.px, css * zoom);
    gl.uniform1f(uniform.time, clock);
    gl.uniform1f(uniform.drift, drift);
    gl.uniform1f(uniform.glow, hand.glow * 0.45);
    gl.uniform1f(uniform.grain, calm.matches ? 0 : (drawn % 64) * 3.7);
    gl.uniform2f(
      uniform.pointer,
      (hand.atX - w / 2) * css,
      (hand.atY - h / 2) * css,
    );
    gl.uniform2f(uniform.pull, hand.dx / zoom, hand.dy / zoom);
    gl.drawElements(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0);
    drawn += 1;
  };

  const isBusy = (now) =>
    now - changedAt < 1.2 ||
    now - scrolledAt < 0.3 ||
    rush > 0.01 ||
    ambientHurries() ||
    cloth.heat > 0.01 ||
    Math.abs(driftGoal - drift) > 0.002 ||
    Math.hypot(hand.dx, hand.dy, hand.vx / 9, hand.vy / 9) > 0.4;

  // At rest the title and the marquee need thirty frames a second and the slow drift of the cloth
  // twenty. In between the page sleeps until the timer, or something the cloth reacts to, asks
  // for the next one.
  let frame = 0;
  let timer = 0;
  const wake = () => {
    clearTimeout(timer);
    timer = 0;
    frame ||= requestAnimationFrame(step);
  };

  const step = (ms) => {
    frame = 0;
    if (calm.matches || lost) return;
    const now = ms / 1000;
    const busy = isBusy(now);
    const gap = now - last;
    // Sixty a second is plenty, also on faster screens.
    if (gap < 0.0125) {
      wake();
      return;
    }
    if (busy) wake();
    else timer = setTimeout(wake, ambientShown() ? 26 : 43);
    const dt = Math.min(gap, 0.05);
    last = now;
    if (busy && gap < 0.25) {
      // A slow graphics card gets fewer pixels instead of a jerky page. (Browsers saving
      // power draw thirty frames a second, which is not slow.)
      slow += gap > 0.042 ? 1 : -1;
      if (slow > 24 && quality > 0.4) {
        quality *= 0.75;
        slow = 0;
        resize();
      }
      slow = Math.max(slow, 0);
    }
    cloth.heat *= Math.exp(-dt / 3);
    rush += (cloth.heat - rush) * Math.min(1, dt * 3);
    clock += dt * (1 + rush * 9);
    driftSpeed += ((driftGoal - drift) * 30 - driftSpeed * 7) * dt;
    drift += driftSpeed * dt;
    // The cloth hangs on the pointer by a loose spring, so it wobbles back like jelly.
    hand.atX += (hand.x - hand.atX) * Math.min(1, dt * 11);
    hand.atY += (hand.y - hand.atY) * Math.min(1, dt * 11);
    hand.glow += (hand.on - hand.glow) * Math.min(1, dt * 4);
    for (const [d, v] of [
      ["dx", "vx"],
      ["dy", "vy"],
    ]) {
      hand[v] += (-hand[d] * 70 - hand[v] * 6) * dt;
      hand[d] += hand[v] * dt;
    }
    windAmbient(Math.min(gap, 0.25));
    draw(now);
  };

  const refresh = () => {
    if (calm.matches) draw(performance.now() / 1000);
  };
  // Reports once at the start, when the styles are there. (Safari may run scripts before that.)
  new ResizeObserver(() => {
    if (lost) return;
    resize();
    draw(performance.now() / 1000);
    canvas.classList.add("ready");
    if (!calm.matches) wake();
  }).observe(canvas);
  window.addEventListener(
    "scroll",
    () => {
      scrolledAt = performance.now() / 1000;
      if (!calm.matches) wake();
    },
    { passive: true },
  );
  calm.addEventListener("change", () => {
    if (calm.matches) refresh();
    else wake();
  });
  document.addEventListener("slopometer:themechange", () => {
    from = sheets;
    sheets = sheetsOf(themeGradient());
    changedAt = performance.now() / 1000;
    painted = false;
    driftGoal += 0.07;
    refresh();
    wake();
  });
  if (window.matchMedia("(pointer: fine)").matches) {
    window.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (calm.matches) return;
      if (hand.on) {
        const push = (v, by) => Math.min(Math.max(v + by * 7, -900), 900);
        hand.vx = push(hand.vx, clientX - hand.x);
        hand.vy = push(hand.vy, clientY - hand.y);
      } else {
        hand.atX = clientX;
        hand.atY = clientY;
      }
      hand.x = clientX;
      hand.y = clientY;
      hand.on = 1;
      wake();
    });
    document.documentElement.addEventListener("pointerleave", () => {
      hand.on = 0;
    });
  }
  // While the graphics card is away, the CSS gradient behind the canvas shows.
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    releaseAmbient();
    canvas.classList.remove("ready");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    uniform = compile(gl);
    lost = !uniform;
    painted = false;
    if (lost) return;
    resize();
    refresh();
    wake();
    canvas.classList.add("ready");
  });
  cloth.shove = () => {
    if (calm.matches) return;
    driftGoal += 0.6;
    wake();
  };
};

const canvas = document.querySelector(".wallpaper");
if (canvas) start(canvas);
