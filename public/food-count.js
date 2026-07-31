// Counts the places on the food map from its public KML feed, so the line
// under the embed stays accurate without touching the site.
(async () => {
  const mapEl = document.getElementById("food-map");
  const countEl = document.getElementById("food-count");
  if (!mapEl || !countEl) return;
  try {
    const res = await fetch(mapEl.dataset.kml);
    if (!res.ok) return;
    const doc = new DOMParser().parseFromString(await res.text(), "text/xml");
    const places = [...doc.querySelectorAll("Placemark")].filter((pm) =>
      pm.querySelector("Point > coordinates")
    ).length;
    if (places > 0) {
      countEl.textContent = `${places} place${places === 1 ? "" : "s"} · all halal · `;
    }
  } catch {
    // count line just stays empty; the embed and link still work
  }
})();
