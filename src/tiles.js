// Confetti made of calendar tiles in the theme's colors, as in the launch film: they are
// thrown, tumble, and either fall away or pile up along the bottom of the window.
// One canvas over the page draws them all, and it only runs while something is in the air.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const random = (min, max) => Math.random() * (max - min) + min;

let canvas = null;
let context = null;
let running = false;
let last = 0;
let tiles = [];
// How high the pile is in every column of the window, and whether it is on its way out.
const COLUMN = 10;
let pile = [];
let sweeping = false;

const palette = () => {
  const style = getComputedStyle(document.documentElement);
  return ["--l1", "--l2", "--l3", "--l4", "--l4"].map((name) =>
    style.getPropertyValue(name).trim(),
  );
};

const resize = () => {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * scale;
  canvas.height = window.innerHeight * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  // Resizing wipes the canvas, so a resting pile is drawn once more.
  run();
};

const run = () => {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(step);
};

const drawTile = (tile) => {
  // A square turned in space: the tip squeezes one side and catches or loses the light.
  const tip = Math.cos(tile.tip);
  const half = tile.size / 2;
  context.save();
  context.translate(tile.x, tile.y);
  context.rotate(tile.turn);
  context.scale(1, Math.max(Math.abs(tip), 0.08));
  context.beginPath();
  context.roundRect(-half, -half, tile.size, tile.size, tile.size * 0.28);
  context.fillStyle = tile.color;
  context.fill();
  const light = tip * 0.5;
  context.fillStyle =
    light > 0
      ? `rgb(255 255 255 / ${light * 0.5})`
      : `rgb(0 0 0 / ${-light * 0.7})`;
  context.fill();
  context.restore();
};

const step = (now) => {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const [width, height] = [window.innerWidth, window.innerHeight];
  context.clearRect(0, 0, width, height);
  for (const tile of tiles) {
    if (tile.landed && !sweeping) {
      drawTile(tile);
      continue;
    }
    const air = Math.exp(-tile.drag * dt);
    tile.vx *= air;
    tile.vy = tile.vy * air + 1500 * dt;
    tile.x += tile.vx * dt + Math.sin(now / 300 + tile.phase) * 0.5;
    tile.y += tile.vy * dt;
    tile.turn += tile.spin * dt;
    tile.tip += tile.roll * dt;
    if (tile.piles && !sweeping && tile.vy > 0) {
      const column = Math.floor(tile.x / COLUMN);
      const floor = height - (pile[column] ?? 0) - tile.size * 0.35;
      if (tile.y >= floor && tile.x > 0 && tile.x < width) {
        tile.y = floor;
        tile.landed = true;
        tile.tip = random(-0.5, 0.5);
        // It spreads over its neighbors, so the pile slopes instead of growing towers.
        for (let i = -3; i <= 3; i += 1)
          pile[column + i] =
            (pile[column + i] ?? 0) + tile.size * 0.13 * (1 - Math.abs(i) / 4);
      }
    }
    drawTile(tile);
  }
  tiles = tiles.filter((tile) => tile.y < height + 60);
  const moving = tiles.some((tile) => !tile.landed || sweeping);
  if (tiles.length === 0) {
    sweeping = false;
    pile = [];
  }
  running = moving;
  if (moving) requestAnimationFrame(step);
};

/**
 * Throws `count` tiles from (x, y), aimed at `aim` (radians, up is -π/2) within `spread`.
 * With `piles` they land on the bottom of the window and stay until `sweep()`.
 */
export const toss = ({
  x,
  y,
  aim = -Math.PI / 2,
  spread = Math.PI * 2,
  speed = 700,
  count = 20,
  size = 15,
  piles = false,
}) => {
  if (calm.matches || tiles.length > 900) return;
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.className = "tiles";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    context = canvas.getContext("2d");
    window.addEventListener("resize", resize);
    resize();
  }
  const colors = palette();
  for (let i = 0; i < count; i += 1) {
    const angle = aim + random(-0.5, 0.5) * spread;
    const pace = speed * Math.sqrt(random(0.08, 1));
    tiles.push({
      x,
      y,
      vx: Math.cos(angle) * pace,
      vy: Math.sin(angle) * pace,
      size: size * random(0.65, 1.35),
      color: colors[Math.floor(Math.random() * colors.length)],
      drag: random(0.9, 1.9),
      turn: random(0, 6.3),
      spin: random(-5, 5),
      tip: random(0, 6.3),
      roll: random(4, 12),
      phase: random(0, 6.3),
      piles: piles && !sweeping,
      landed: false,
    });
  }
  run();
};

/** Lets the pile fall off the bottom of the window. */
export const sweep = () => {
  if (!tiles.some((tile) => tile.landed)) return;
  sweeping = true;
  for (const tile of tiles) {
    tile.vy = random(-260, 0);
    tile.vx = random(-60, 60);
  }
  run();
};
