import "./style.css";
import "./theme.js";
import { isAmbient, joinAmbient, lean, leaveAmbient } from "./ambient.js";
import { cloth } from "./wallpaper.js";
import { sharePane } from "./panes.js";
import { sweep, toss } from "./tiles.js";

// Pointer effects only run with a fine pointer and without a reduced-motion preference.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;
const fancy = !calm && finePointer;
const random = (min, max) => Math.random() * (max - min) + min;

/**
 * Calls `follow(box, x, y)` once a frame while the pointer moves and `element` can be seen, and
 * when it comes into view.
 */
const followPointer = (element, follow) => {
  let frame = 0;
  let seen = false;
  let at = null;
  const update = () => {
    frame = 0;
    if (!seen || !at) return;
    follow(element.getBoundingClientRect(), ...at);
    lean(element);
  };
  const ask = () => {
    if (seen) frame ||= requestAnimationFrame(update);
  };
  new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    ask();
  }).observe(element);
  window.addEventListener("pointermove", ({ clientX, clientY }) => {
    at = [clientX, clientY];
    ask();
  });
};

// Magnetic download button: it leans toward the pointer from anywhere on the page,
// pulling harder the closer the pointer gets. A click throws calendar tiles.
const download = document.querySelector(".download");
if (download && fancy) {
  followPointer(download, (box, x, y) => {
    const dx = x - (box.left + box.width / 2);
    const dy = y - (box.top + box.height / 2);
    const pull = 0.16 / (1 + Math.hypot(dx, dy) / 260);
    const clamp = (value, limit) => Math.min(Math.max(value, -limit), limit);
    download.style.setProperty("--mx", `${clamp(dx * pull, 16)}px`);
    download.style.setProperty("--my", `${clamp(dy * pull, 10)}px`);
  });
}
download?.addEventListener("click", ({ clientX, clientY }) => {
  const box = download.getBoundingClientRect();
  // A click from the keyboard has no place of its own.
  toss({
    x: clientX || box.left + box.width / 2,
    y: clientY || box.top + box.height / 2,
    count: 34,
    speed: 820,
  });
});

// Gauge: a 0-69 speedometer reading 42. Each tap adds slop, and the title fills up with it.
// Reaching 69 is celebrated as in the film. Past it the needle pins and the glass over-revs: it
// shakes harder, heats up and spits tiles with every tap, the wallpaper starts to rush, and
// each tap adds more. At 420 it bursts and the count runs away with random digits until it is
// wider than the screen. CSS reads --v, --angle, --heat and --level.
const glass = document.querySelector(".gauge-glass");
const caption = document.querySelector(".gauge figcaption");
const hero = document.querySelector(".hero");
const countText = document.querySelector("[data-count]");
const countLabel = document.querySelector("[data-count-label]");
const warpMap = document.querySelector("#warp-map");
// The warp noise animates via SMIL; keep it paused unless the gauge is revving.
const warpSvg = warpMap?.ownerSVGElement;
warpSvg?.pauseAnimations();
if (glass && caption && countText && countLabel) {
  const max = 69;
  const blowAt = 420;
  let count = 42;
  const label = (value) => {
    if (value < max) return "contributions today";
    if (value === 67) return "contributions today. Six seven.";
    if (value === max) return "contributions today. Nice.";
    if (value < 160) return "contributions today. Uh oh.";
    if (value < 300) return "Slop pressure critical.";
    return "IT'S GONNA BLOW";
  };
  const show = (value) => {
    const heat = Math.min(Math.max((value - max) / (blowAt - max), 0), 1);
    glass.style.setProperty("--v", Math.min(value, max));
    glass.style.setProperty("--heat", heat);
    glass.style.setProperty(
      "--angle",
      `${value > max ? 90 + heat * 10 : -90 + (180 * value) / max}deg`,
    );
    caption.style.setProperty("--heat", heat);
    hero.style.setProperty("--level", Math.min(value / max, 1));
    cloth.heat = heat;
    // The glass bulges and ripples under pressure; the filter only applies while
    // revving, so the resting gauge stays crisp.
    warpMap?.setAttribute("scale", String(Math.round(heat * 38)));
    if (value > max && !glass.classList.contains("overrev")) {
      glass.classList.add("overrev");
      joinAmbient(glass, true);
      warpSvg?.unpauseAnimations();
    }
    countText.textContent = value;
    countLabel.textContent = label(value);
  };
  // Tiles spat out of the top of the glass.
  const spit = (count, speed) => {
    const box = glass.getBoundingClientRect();
    toss({
      x: box.left + box.width / 2,
      y: box.top + box.height * 0.25,
      spread: 2.4,
      count,
      speed,
    });
  };
  // Two poppers, one from each side of the window, as when the film reaches its target.
  const celebrate = () => {
    const y = window.innerHeight * 0.85;
    const speed = 900 + window.innerWidth * 0.75;
    toss({ x: -10, y, aim: -0.95, spread: 0.9, count: 90, speed });
    toss({
      x: window.innerWidth + 10,
      y,
      aim: -Math.PI + 0.95,
      spread: 0.9,
      count: 90,
      speed,
    });
  };
  const burst = () => {
    glass.disabled = true;
    leaveAmbient(glass);
    glass.classList.remove("overrev");
    glass.classList.add("burst");
    warpMap?.setAttribute("scale", "0");
    warpSvg?.pauseAnimations();
    caption.classList.add("runaway");
    joinAmbient(caption, true);
    caption.removeAttribute("aria-live");
    caption.setAttribute("aria-label", "Way too many contributions");
    const box = glass.getBoundingClientRect();
    toss({
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      count: 240,
      speed: 1900,
      size: 20,
    });
    cloth.shove();
    countLabel.textContent = "contributions today";
    // Not a real count: each digit is its own span, scattered off the number's
    // line and rerolled. The leading digits stay big and tame; craziness ramps up
    // toward the tail. Kept cheap: ~7 fps on a timer, a fixed digit
    // budget instead of measuring layout, one transform write per touched digit,
    // and only some digits touched per frame.
    countText.textContent = "";
    const digits = [];
    const addDigit = () => {
      const digit = document.createElement("span");
      digit.textContent = Math.floor(Math.random() * 10);
      countText.append(digit);
      digits.push(digit);
    };
    for (const _ of String(blowAt)) addDigit();
    // Each digit is about 0.6em wide at 44px scaled 1.6x: aim for ~2 screens, and
    // only animate the digits that can actually be on screen.
    const budget = Math.ceil((window.innerWidth * 2) / 42);
    const onScreen = Math.ceil(window.innerWidth / 42);
    const wildness = (index) =>
      Math.min(1, Math.max(0, (index - 4) / 36)) ** 1.4;
    const jitter = (digit, index) => {
      const wild = wildness(index);
      // The first two digits are a real counter (set in tick); the rest reroll.
      if (index > 1 && Math.random() < 0.08 + wild * 0.5) {
        digit.textContent = Math.floor(Math.random() * 10);
      }
      const x = random(-1, 1) * (1 + wild * 9);
      const y = random(-1, 1) * (1.5 + wild * 30);
      const r = random(-1, 1) * (2 + wild * 50);
      const s = 1.15 - wild * 0.3 + random(-0.35, 0.35) * wild;
      digit.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(2)})`;
    };
    let head = 42;
    const tick = () => {
      setTimeout(requestAnimationFrame, 140, tick);
      if (!isAmbient(caption)) return;
      // The leading pair counts up steadily: 42, 43, ... 99, then 10 again as the
      // number grows another digit.
      head = head >= 99 ? 10 : head + 1;
      digits[0].textContent = Math.floor(head / 10);
      digits[1].textContent = head % 10;
      if (digits.length < budget) {
        const extra = Math.min(
          budget - digits.length,
          Math.ceil(digits.length / 6),
        );
        for (let i = 0; i < extra; i += 1) {
          addDigit();
          // Scatter new digits once, so the frozen tail still looks wrecked.
          jitter(digits.at(-1), digits.length - 1);
        }
      }
      // Always the tame head, plus a random share of the rest.
      for (let i = 0; i < Math.min(6, digits.length); i += 1)
        jitter(digits[i], i);
      // Only the first ~30 digits get rerolled and jiggled; the tail just sits.
      const visible = Math.min(digits.length, onScreen, 30);
      for (let n = 0; n < 24; n += 1) {
        const i = 6 + Math.floor(Math.random() * Math.max(1, visible - 6));
        if (digits[i]) jitter(digits[i], i);
      }
    };
    if (calm) {
      // The same wreck of a number, standing still.
      while (digits.length < budget) {
        addDigit();
        jitter(digits.at(-1), digits.length - 1);
      }
    } else requestAnimationFrame(tick);
  };
  // Swing in from zero on load.
  show(0);
  setTimeout(() => show(count), 300);
  glass.addEventListener("click", () => {
    if (count >= max) {
      const heat = (count - max) / (blowAt - max);
      count += Math.round(random(8, 18) * (1 + heat));
      spit(3 + Math.round(heat * 14), 700 + heat * 700);
    } else {
      // 1-3 per tap, but always stop on 67 and 69.
      const next = count + Math.round(random(1, 3));
      count = count < 67 ? Math.min(next, 67) : Math.min(next, max);
      if (count === max) celebrate();
    }
    glass.classList.remove("tapped");
    void glass.offsetWidth;
    glass.classList.add("tapped");
    if (count >= blowAt) {
      count = blowAt;
      show(count);
      burst();
      return;
    }
    show(count);
  });
  glass.addEventListener("animationend", (event) => {
    if (event.animationName === "glass-bump") glass.classList.remove("tapped");
  });
}

// Slop-o-meter: at the very bottom of the page the tube bursts and sprays tiles sideways like
// a broken pipe. They pile up in the corner until the page scrolls back up.
const tube = document.querySelector(".slop-tube");
const tubeGlass = document.querySelector(".tube-glass");
if (tube && tubeGlass && !calm) {
  const parts = tube.querySelectorAll(".glass");
  const free = sharePane(tube, ".glass");
  const rattle = (on) => {
    tube.classList.toggle("bursting", on);
    for (const part of parts) free(part, on);
    if (on) joinAmbient(tube);
    else leaveAmbient(tube);
  };
  let spewing = null;
  let spewed = 0;
  const gush = () => {
    // The pile is high enough after a while; the tube keeps rattling.
    if (spewed > 420) return;
    spewed += 3;
    const box = tubeGlass.getBoundingClientRect();
    toss({
      x: box.left + box.width / 2,
      y: box.top + 4,
      aim: -2.2,
      spread: 1.1,
      count: 3,
      speed: 900,
      size: 17,
      piles: true,
    });
  };
  const check = () => {
    const atBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 40;
    const visible = getComputedStyle(tube).display !== "none";
    if (atBottom && visible && !spewing) {
      rattle(true);
      spewed = 0;
      spewing = setInterval(gush, 45);
    } else if ((!atBottom || !visible) && spewing) {
      clearInterval(spewing);
      spewing = null;
      rattle(false);
      sweep();
    }
  };
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("resize", check);
}

// 3D tilt on the widgets. It follows the pointer anywhere on the page: the tilt leans toward
// wherever the pointer is relative to them.
const desktop = document.querySelector(".desktop");
if (desktop && fancy) {
  followPointer(desktop, (box, pointerX, pointerY) => {
    const clamp = (value) => Math.min(Math.max(value, -1), 1);
    const x = clamp(
      (pointerX - (box.left + box.width / 2)) / (window.innerWidth / 2),
    );
    const y = clamp(
      (pointerY - (box.top + box.height / 2)) / (window.innerHeight / 2),
    );
    desktop.style.setProperty("--ry", `${x * 9}deg`);
    desktop.style.setProperty("--rx", `${-y * 9}deg`);
  });
}

// Image track (after camillemormal.com, via Hyperplexed): pressing anywhere on the
// section drops an invisible slider under the pointer. Dragging half the window width
// moves the track from one end to the other; the next drag continues from where the
// last one stopped. Each chart pans inside its frame against the motion (parallax), and
// every update is a 1.2s animate() so the track glides to its target instead of snapping.
const track = document.querySelector(".track");
const views = track?.closest(".views");
if (track && views) {
  let downAt = null;
  // Start centered, so charts sit on both sides and either drag direction works.
  let percent = -50;
  let lastPercent = -50;
  const clamp = (value) => Math.min(Math.max(value, -100), 0);
  const render = (duration = calm ? 0 : 1200) => {
    const travel = Math.max(0, track.scrollWidth - views.clientWidth);
    const timing = { duration, fill: "forwards", easing: "ease-out" };
    track.animate(
      { transform: `translateX(${(percent / 100) * travel}px)` },
      timing,
    );
    for (const art of track.querySelectorAll(".panel-art img")) {
      // The pictures drift against the motion, never past half their frame's padding.
      const spare = (art.parentElement.clientWidth - art.clientWidth) / 4;
      const shift = spare * (-1 - (2 * percent) / 100);
      art.animate({ transform: `translateX(${shift}px)` }, timing);
    }
  };
  views.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    downAt = event.clientX;
    views.classList.add("dragging");
  });
  window.addEventListener("pointermove", (event) => {
    if (downAt === null) return;
    const delta = downAt - event.clientX;
    percent = clamp(lastPercent - (delta / (window.innerWidth / 2)) * 100);
    render();
  });
  const release = () => {
    if (downAt === null) return;
    downAt = null;
    lastPercent = percent;
    views.classList.remove("dragging");
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // Trackpad sideways swipes and arrow keys move the same slider.
  views.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      percent = lastPercent = clamp(
        percent - (event.deltaX / window.innerWidth) * 100,
      );
      render();
    },
    { passive: false },
  );
  track.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: 15, ArrowRight: -15, Home: 100, End: -100 }[
      event.key
    ];
    if (step === undefined) return;
    event.preventDefault();
    percent = lastPercent = clamp(percent + step);
    render();
  });
  // Reports once at the start, when the styles are there. (Safari may run scripts before that.)
  const observer = new ResizeObserver(() => render(0));
  observer.observe(views);
  observer.observe(track);
}

// Jelly letters: each letter boings when the pointer passes over it. Words stay
// unbroken; the element keeps its text as an aria-label and the spans are hidden.
// An <em> inside keeps its italics.
const letters = (text) => {
  const word = document.createElement("span");
  word.className = "word";
  for (const letter of text) {
    const span = document.createElement("span");
    span.className = "ch";
    span.textContent = letter;
    span.addEventListener("pointerenter", () => {
      if (calm) return;
      span.classList.add("boing");
      lean(span);
    });
    span.addEventListener("animationend", () => span.classList.remove("boing"));
    word.append(span);
  }
  return word;
};
for (const jelly of document.querySelectorAll("[data-jelly]")) {
  const shell = document.createElement("span");
  shell.setAttribute("aria-hidden", "true");
  for (const node of jelly.childNodes) {
    const home = node.nodeName === "EM" ? document.createElement("em") : shell;
    for (const part of node.textContent.split(/(\s+)/))
      if (part) home.append(part.trim() ? letters(part) : " ");
    if (home !== shell) shell.append(home);
  }
  jelly.setAttribute(
    "aria-label",
    jelly.textContent.trim().replace(/\s+/g, " "),
  );
  jelly.classList.add("jelly");
  jelly.replaceChildren(shell);
}

// Panes that stand still next to each other share their glass (panes.js).
if (desktop) sharePane(desktop, ".widget");
if (track) {
  sharePane(track, ".chart");
  sharePane(track, ".panel-label", "--labels");
}
const swatches = document.querySelector(".theme-picker-group");
if (swatches) {
  // One grows under the pointer.
  const free = sharePane(swatches, ".theme-swatch");
  for (const swatch of swatches.children) {
    let timer = 0;
    swatch.addEventListener("pointerenter", () => {
      clearTimeout(timer);
      free(swatch, true);
      lean(swatch);
    });
    swatch.addEventListener("pointerleave", () => {
      lean(swatch);
      // Once it has shrunk back.
      timer = setTimeout(free, 300, swatch, false);
    });
  }
}
const steps = document.querySelector(".install ol");
const fill = document.querySelector(".tube-fill");
if (steps && fill && !calm) {
  // The steps pour in and the tube fills with the scroll. While such an animation exists, Chrome
  // gets ready for a new frame on every refresh of the screen, even if nobody scrolls. So once
  // the page has come to rest, what they had reached is written down and they are taken off.
  const root = document.documentElement;
  const free = sharePane(steps, "li");
  let seen = false;
  let timer = 0;
  const settle = () => {
    if (!seen) return;
    for (const step of steps.children)
      free(
        step,
        step.getAnimations().some(({ playState }) => playState !== "finished"),
      );
  };
  const rest = () => {
    settle();
    const length = root.scrollHeight - window.innerHeight;
    fill.style.setProperty(
      "--filled",
      length > 0 ? window.scrollY / length : 1,
    );
    root.classList.add("at-rest");
  };
  const move = () => {
    root.classList.remove("at-rest");
    clearTimeout(timer);
    timer = setTimeout(rest, 200);
    settle();
  };
  new IntersectionObserver(([{ isIntersecting }]) => {
    seen = isIntersecting;
    steps.classList.toggle("seen", seen);
    move();
  }).observe(steps);
  window.addEventListener("scroll", move, { passive: true });
  window.addEventListener("resize", move);
}
