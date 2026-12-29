// Glass is the most expensive thing on the page: for every pane, on every frame, the browser
// interrupts drawing the window to fetch, blur and recolor what lies behind it, and a small pane
// costs as much as a large one. So panes that stand still next to each other share one: their
// group's ::before has the glass, cut to their outlines, and they keep only their edges and
// shadows. A pane that moves by itself gets its own glass back for as long as it does.
// Without this file every pane simply has its own.

/** The outline of a rounded box as path commands. */
const outline = ({ x, y, width, height, radius }) => {
  const r = Math.min(radius, width / 2, height / 2);
  const arc = (dx, dy) => `a${r} ${r} 0 0 1 ${dx} ${dy}`;
  return (
    `M${x + r} ${y}h${width - 2 * r}${arc(r, r)}v${height - 2 * r}${arc(-r, r)}` +
    `h${2 * r - width}${arc(-r, -r)}v${2 * r - height}${arc(r, -r)}z`
  );
};

/**
 * Lets the panes matching `selector` in `group` share one, whose outline goes into the CSS
 * property `name`. Returns `free(pane, moving)`, which
 * takes a pane out while it moves and puts it back.
 */
export const sharePane = (group, selector, name = "--panes") => {
  const panes = [...group.querySelectorAll(selector)];
  const boxes = new Map();

  const cut = () => {
    const still = panes.filter((pane) => !pane.classList.contains("own-glass"));
    const path = still.map((pane) => boxes.get(pane) ?? "").join("");
    group.style.setProperty(name, `path("${path || "M0 0"}")`);
  };
  const measure = () => {
    // Where things are without the group's tilt and the panes' own motion.
    group.classList.add("measuring");
    const { left, top } = group.getBoundingClientRect();
    for (const pane of panes) {
      const box = pane.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(pane).borderTopLeftRadius);
      boxes.set(
        pane,
        box.width === 0
          ? ""
          : outline({
              x: box.left - left,
              y: box.top - top,
              width: box.width,
              height: box.height,
              radius,
            }),
      );
    }
    group.classList.remove("measuring");
    cut();
  };

  for (const pane of panes) pane.classList.add("shares-glass");
  group.classList.add("shared-glass");
  // Reports once at the start, then whenever fonts, pictures or the window change a size.
  const observer = new ResizeObserver(measure);
  for (const box of [group, ...panes]) observer.observe(box);

  return (pane, moving) => {
    if (pane.classList.contains("own-glass") === moving) return;
    pane.classList.toggle("own-glass", moving);
    cut();
  };
};
