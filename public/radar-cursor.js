// Radar-scope cursor for the flying page: a green target blip that follows
// the pointer exactly, with a fading trail of history dots laid down along
// the pointer's path, like track history on an ATC radar screen.
(() => {
  if (!matchMedia("(pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.body.classList.add("radar-page");

  const head = document.createElement("div");
  head.className = "radar-head";
  document.body.appendChild(head);

  const LIFE = 850; // ms a history dot takes to fade out
  const SPACING = 26; // px of pointer travel between history dots
  const MAX_DOTS = 18;

  let mx = -100;
  let my = -100;
  const dots = [];
  let lastDot = null; // where the most recent history dot was dropped

  function dropDot(x, y) {
    let dot;
    if (dots.length >= MAX_DOTS) {
      dot = dots.shift();
    } else {
      dot = { el: document.createElement("div") };
      dot.el.className = "radar-dot";
      document.body.appendChild(dot.el);
    }
    dot.born = performance.now();
    dot.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(45deg)`;
    dots.push(dot);
  }

  addEventListener(
    "pointermove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      head.style.opacity = "1";
      if (!lastDot) {
        lastDot = { x: mx, y: my };
        return;
      }
      // walk the segment from the last dot to the pointer, dropping a dot
      // every SPACING px so fast sweeps leave an evenly spaced trail
      let dx = mx - lastDot.x;
      let dy = my - lastDot.y;
      let dist = Math.hypot(dx, dy);
      while (dist >= SPACING) {
        const t = SPACING / dist;
        lastDot = { x: lastDot.x + dx * t, y: lastDot.y + dy * t };
        dropDot(lastDot.x, lastDot.y);
        dx = mx - lastDot.x;
        dy = my - lastDot.y;
        dist = Math.hypot(dx, dy);
      }
    },
    { passive: true }
  );
  document.addEventListener("mouseleave", () => {
    head.style.opacity = "0";
  });

  const tick = () => {
    head.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
    const now = performance.now();
    for (const dot of dots) {
      const age = now - dot.born;
      dot.el.style.opacity = String(Math.max(0, 0.7 * (1 - age / LIFE)));
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
