// One clock for everything that moves by itself. The sloshing title and the marquee are CSS
// animations, but on their own they would make the browser put the whole window together again
// sixty times a second, in between the wallpaper's frames. So the wallpaper stops them and winds
// those in sight forward whenever it draws, and they all share its frames. Without the wallpaper
// they run by themselves.

// The parts of the page on the clock, with their endless animations. (What ends, or follows the
// scroll, stays the browser's.)
const parts = new Map();
const inSight = new Set();
// Parts that shake too fast for the pace of a page at rest.
const fast = new Set();
// Movements that end, each with how far it has come.
let leaning = [];
let running = false;
let clock = 0;

const look = (part) => {
  const endless = part
    .getAnimations({ subtree: true })
    .filter(
      ({ timeline, effect }) =>
        timeline === document.timeline &&
        effect.getComputedTiming().iterations === Infinity,
    );
  parts.set(part, endless);
  if (running) for (const animation of endless) animation.pause();
};
const watcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    look(target);
    if (isIntersecting) inSight.add(target);
    else inSight.delete(target);
  }
});

/** Puts the endless animations of `part` on the clock. */
export const joinAmbient = (part, isFast = false) => {
  if (isFast) fast.add(part);
  watcher.observe(part);
};

/** For when they are over. */
export const leaveAmbient = (part) => {
  watcher.unobserve(part);
  for (const known of [parts, inSight, fast]) known.delete(part);
};

for (const part of document.querySelectorAll("[data-ambient]"))
  joinAmbient(part);
// Turning reduced motion on or off removes the animations or makes new ones.
window
  .matchMedia("(prefers-reduced-motion: reduce)")
  .addEventListener("change", () => [...parts.keys()].forEach(look));

/** `part` is on the clock and in sight. */
export const isAmbient = (part) => inSight.has(part);

/** Something other than the wallpaper is moving where people can see it. */
export const ambientShown = () => inSight.size > 0 || leaning.length > 0;

/** Something moves too fast for thirty frames a second. */
export const ambientHurries = () => [...fast].some(isAmbient);

/**
 * Puts the movement `element` has just started on the clock too. Otherwise a fast screen would
 * draw all the glass anew 120 times a second for a button or a letter that moves by a few pixels.
 */
export const lean = (element) => {
  if (!running) return;
  for (const animation of element.getAnimations({ subtree: true })) {
    const { effect } = animation;
    const property = animation.transitionProperty ?? animation.animationName;
    if (!["translate", "scale", "transform", "boing"].includes(property))
      continue;
    if (leaning.some((move) => move.animation === animation)) continue;
    // It takes over from the one before, wherever that had come.
    leaning = leaning.filter(
      (move) =>
        move.target !== effect.target ||
        move.pseudo !== effect.pseudoElement ||
        move.property !== property,
    );
    animation.pause();
    const move = {
      animation,
      property,
      target: effect.target,
      pseudo: effect.pseudoElement,
      at: 0,
      end: effect.getComputedTiming().endTime,
    };
    animation.addEventListener("cancel", () => {
      leaning = leaning.filter((other) => other !== move);
    });
    leaning.push(move);
  }
};

/** Winds the clock forward by `seconds`. */
export const windAmbient = (seconds) => {
  if (!running) {
    running = true;
    [...parts.keys()].forEach(look);
  }
  clock += seconds * 1000;
  for (const part of inSight)
    for (const animation of parts.get(part)) animation.currentTime = clock;
  leaning = leaning.filter((move) => {
    move.at += seconds * 1000;
    if (move.at < move.end) move.animation.currentTime = move.at;
    else move.animation.finish();
    return move.at < move.end;
  });
};

/** Lets the animations run by themselves again. */
export const releaseAmbient = () => {
  running = false;
  for (const animations of parts.values())
    for (const animation of animations) animation.play();
  for (const { animation } of leaning) animation.play();
  leaning = [];
};
