// Blog-post chrome: reading progress plane, TOC scroll highlight, post menu.

// Reading progress: a plane flies across the top, drawing its contrail ------

const progress = document.getElementById("progress");
const article = document.querySelector("article.prose");
if (progress && article) {
  const trail = progress.querySelector(".progress-trail");
  const plane = progress.querySelector(".progress-plane");
  const update = () => {
    const rect = article.getBoundingClientRect();
    const total = rect.height - window.innerHeight;
    const done = Math.min(Math.max(-rect.top, 0), Math.max(total, 0));
    const pct = total > 0 ? (done / total) * 100 : 100;
    trail.style.width = pct + "%";
    plane.style.left = pct + "%";
    // translateX by -pct% of the plane's own width keeps it fully on screen
    // at both ends of the run
    plane.style.transform = `translate(-${pct}%, -50%) rotate(90deg)`;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update, { passive: true });
  update();
}

// "On this page" scroll highlight ------------------------------------------

const tocLinks = [...document.querySelectorAll(".toc a[href^='#']")];
if (tocLinks.length) {
  const targets = tocLinks
    .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
    .filter(Boolean);
  const highlight = () => {
    let current = targets[0];
    for (const heading of targets) {
      if (heading.getBoundingClientRect().top <= 130) current = heading;
    }
    for (const link of tocLinks) {
      link.classList.toggle("active", current && link.hash === `#${current.id}`);
    }
  };
  addEventListener("scroll", highlight, { passive: true });
  highlight();
}

// Post menu -----------------------------------------------------------------

const menu = document.getElementById("post-menu");
if (menu) {
  const btn = document.getElementById("post-menu-btn");
  const list = menu.querySelector(".post-menu-list");

  const close = () => {
    list.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  };
  btn.addEventListener("click", () => {
    list.hidden = !list.hidden;
    btn.setAttribute("aria-expanded", String(!list.hidden));
  });
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close();
  });

  const flash = (button, message) => {
    const subtitle = button.querySelector("[data-subtitle]");
    if (!subtitle) return;
    const original = subtitle.textContent;
    subtitle.textContent = message;
    setTimeout(() => {
      subtitle.textContent = original;
    }, 1600);
  };

  menu.querySelector("[data-action='copy-md']").addEventListener("click", async (e) => {
    const button = e.currentTarget;
    try {
      const res = await fetch(menu.dataset.md);
      await navigator.clipboard.writeText(await res.text());
      flash(button, "Copied ✓");
    } catch {
      flash(button, "Copy failed");
    }
  });

  menu.querySelector("[data-action='cite']").addEventListener("click", async (e) => {
    const button = e.currentTarget;
    const date = new Date(menu.dataset.date + "T00:00:00Z");
    const formatted = date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
    const [month, rest] = [formatted.split(" ")[0], formatted.split(" ").slice(1).join(" ")];
    const citation = `${menu.dataset.author}. (${date.getUTCFullYear()}, ${month} ${date.getUTCDate()}). ${menu.dataset.title}. ${new URL(menu.dataset.url).host}. ${menu.dataset.url}`;
    try {
      await navigator.clipboard.writeText(citation);
      flash(button, "Copied ✓");
    } catch {
      flash(button, "Copy failed");
    }
  });
}
