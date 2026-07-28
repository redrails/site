// Theme toggle (dark is default) --------------------------------------------

document.getElementById("theme-toggle").addEventListener("click", () => {
  const root = document.documentElement;
  if (root.dataset.theme === "light") {
    delete root.dataset.theme;
    localStorage.setItem("theme", "dark");
  } else {
    root.dataset.theme = "light";
    localStorage.setItem("theme", "light");
  }
});

// Tag filter on the writing index -------------------------------------------

const filter = document.querySelector(".tag-filter");
if (filter) {
  const buttons = [...filter.querySelectorAll("button")];
  const groups = [...document.querySelectorAll(".year-group")];

  function applyFilter(tag) {
    for (const btn of buttons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.tag === tag));
    }
    for (const group of groups) {
      let visible = 0;
      for (const li of group.querySelectorAll("li")) {
        const show = !tag || (li.dataset.tags || "").split(" ").includes(tag);
        li.hidden = !show;
        if (show) visible++;
      }
      group.hidden = visible === 0;
    }
    history.replaceState(null, "", tag ? "#" + encodeURIComponent(tag) : location.pathname);
  }

  filter.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (btn) applyFilter(btn.dataset.tag);
  });

  const initial = decodeURIComponent(location.hash.slice(1));
  if (initial && buttons.some((b) => b.dataset.tag === initial)) {
    applyFilter(initial);
  }
}

// Footer METAR: nearest large airport to the visitor's IP ---------------------

const FALLBACK = [
  ["EGLL", "London Heathrow"],
  ["EGCC", "Manchester"],
  ["EGPH", "Edinburgh"],
  ["EGGD", "Bristol"],
  ["EGBB", "Birmingham"],
];

const CLOUD = { FEW: "few clouds", SCT: "scattered cloud", BKN: "broken cloud", OVC: "overcast" };
const WEATHER = {
  RA: "rain", DZ: "drizzle", SN: "snow", GR: "hail", SG: "snow grains",
  FG: "fog", BR: "mist", HZ: "haze", FU: "smoke", DU: "dust",
  TS: "thunderstorms", SH: "showers", FZ: "freezing", VC: "nearby",
};

function decodeMetar(raw, name) {
  const out = [];
  for (const token of raw.split(" ").slice(2)) {
    let m;
    if (token === "RMK") {
      break;
    } else if (token === "00000KT") {
      out.push("wind calm");
    } else if ((m = /^(\d{3}|VRB)(\d{2})(?:G(\d{2}))?KT$/.exec(token))) {
      const dir = m[1] === "VRB" ? "variable" : `from ${m[1]}°`;
      out.push(`wind ${dir} at ${+m[2]} kt` + (m[3] ? `, gusting ${+m[3]}` : ""));
    } else if (token === "CAVOK") {
      out.push("ceiling and visibility OK");
    } else if ((m = /^(\d{4})(NDV)?$/.exec(token))) {
      const metres = +m[1];
      out.push(
        metres === 9999
          ? "visibility 10 km or more"
          : `visibility ${metres >= 1000 ? metres / 1000 + " km" : metres + " m"}`
      );
    } else if ((m = /^M?(\d+)(?:\/(\d+))?SM$/.exec(token))) {
      const miles = m[2] ? `${m[1]}/${m[2]}` : m[1];
      const value = m[2] ? +m[1] / +m[2] : +m[1];
      out.push(`visibility ${token.startsWith("M") ? "under " : ""}${miles} mile${value > 1 ? "s" : ""}`);
    } else if ((m = /^A(\d{4})$/.exec(token))) {
      out.push(`altimeter ${(+m[1] / 100).toFixed(2)} inHg`);
    } else if ((m = /^([+-])?([A-Z]{2,6})$/.exec(token)) && (m[2].match(/.{2}/g) || []).every((c) => WEATHER[c])) {
      const intensity = m[1] === "+" ? "heavy " : m[1] === "-" ? "light " : "";
      const words = m[2].match(/.{2}/g).map((c) => WEATHER[c]);
      // "SHRA" reads better as "rain showers"; "TSRA" as "thunderstorms with rain"
      if (words[0] === "showers" && words.length > 1) words.push(words.shift());
      if (words[0] === "thunderstorms" && words.length > 1) words.splice(1, 0, "with");
      out.push(intensity + words.join(" "));
    } else if ((m = /^(FEW|SCT|BKN|OVC)(\d{3})/.exec(token))) {
      out.push(`${CLOUD[m[1]]} at ${(+m[2] * 100).toLocaleString()} ft`);
    } else if (token === "NCD" || token === "NSC") {
      out.push("no significant cloud");
    } else if ((m = /^(M?)(\d{2})\/(M?)(\d{2})$/.exec(token))) {
      out.push(`${m[1] ? "-" : ""}${+m[2]}°C, dew point ${m[3] ? "-" : ""}${+m[4]}°C`);
    } else if ((m = /^Q(\d{4})$/.exec(token))) {
      out.push(`QNH ${+m[1]} hPa`);
    }
  }
  return `${name}: ${out.join(", ")}`;
}

// Squared equirectangular distance, fine for nearest-neighbour ranking.
function distSq(lat1, lon1, lat2, lon2) {
  let dLon = lon2 - lon1;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  const x = dLon * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  const y = lat2 - lat1;
  return x * x + y * y;
}

async function initMetar(el) {
  let candidates = [FALLBACK[Math.floor(Math.random() * FALLBACK.length)]];
  let geoDerived = false;
  try {
    const geo = await (await fetch("https://get.geojs.io/v1/ip/geo.json")).json();
    const lat = +geo.latitude;
    const lon = +geo.longitude;
    if (Number.isFinite(lat) && Number.isFinite(lon)) {
      const airports = await (await fetch("/airports.json")).json();
      candidates = airports
        .sort((a, b) => distSq(lat, lon, a[2], a[3]) - distSq(lat, lon, b[2], b[3]))
        .slice(0, 3);
      geoDerived = true;
    }
  } catch {
    // geolocation unavailable: keep the random UK fallback
  }
  for (const [icao, name] of candidates) {
    try {
      const res = await fetch("https://metar.vatsim.net/" + icao);
      const raw = (await res.text()).trim();
      if (!res.ok || !raw.startsWith(icao)) continue;
      const label = document.createElement("span");
      label.className = "metar-label";
      label.textContent = geoDerived
        ? `Your closest airport is ${name}, the weather there is: `
        : `The weather at ${name} is: `;
      const report = document.createElement("code");
      report.className = "metar-raw";
      report.textContent = raw;
      el.replaceChildren(label, report);
      el.title = decodeMetar(raw, name);
      el.hidden = false;
      return;
    } catch {
      // station without a report: try the next-nearest
    }
  }
}

const metarEl = document.getElementById("metar");
if (metarEl) initMetar(metarEl);

// VATSIM now-flying status (flying page only) ---------------------------------

async function initVatsim(el) {
  try {
    const data = await (await fetch("https://data.vatsim.net/v3/vatsim-data.json")).json();
    const pilot = data.pilots.find((p) => String(p.cid) === el.dataset.cid);
    if (!pilot) return;
    const fp = pilot.flight_plan;
    const alt =
      pilot.altitude >= 10000
        ? "FL" + Math.round(pilot.altitude / 100)
        : pilot.altitude.toLocaleString() + " ft";
    const parts = [pilot.callsign];
    if (fp && fp.departure && fp.arrival) parts.push(`${fp.departure} → ${fp.arrival}`);
    if (fp && fp.aircraft_short) parts.push(fp.aircraft_short);
    parts.push(alt, pilot.groundspeed + " kt");
    el.textContent = "Now flying on VATSIM: " + parts.join(" · ");
    el.hidden = false;
  } catch {
    // network unavailable: stay hidden
  }
}

const vatsimEl = document.getElementById("vatsim");
if (vatsimEl && vatsimEl.dataset.cid) initVatsim(vatsimEl);

// Leaflet map of airfields + flight-plan routes (flying page only) ------------

// Great-circle arc between two [lat, lon] points, with longitudes unwrapped
// so date-line crossings render as one continuous line.
function greatCircle(from, to, segments = 64) {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;
  const toVec = ([lat, lon]) => [
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
  ];
  const v1 = toVec(from);
  const v2 = toVec(to);
  const dot = Math.min(1, Math.max(-1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
  const d = Math.acos(dot);
  if (d < 1e-6) return [from, to];
  const pts = [];
  let prevLon = null;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const A = Math.sin((1 - t) * d) / Math.sin(d);
    const B = Math.sin(t * d) / Math.sin(d);
    const x = A * v1[0] + B * v2[0];
    const y = A * v1[1] + B * v2[1];
    const z = A * v1[2] + B * v2[2];
    const lat = Math.atan2(z, Math.hypot(x, y)) * deg;
    let lon = Math.atan2(y, x) * deg;
    if (prevLon !== null) {
      while (lon - prevLon > 180) lon -= 360;
      while (lon - prevLon < -180) lon += 360;
    }
    prevLon = lon;
    pts.push([lat, lon]);
  }
  return pts;
}

function initMap(el) {
  const data = JSON.parse(document.getElementById("map-data").textContent);
  const map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true });

  const tileUrl = (style) =>
    `https://{s}.basemaps.cartocdn.com/${style}_all/{z}/{x}/{y}{r}.png`;
  const tileOpts = {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  };
  const tiles = {
    dark: L.tileLayer(tileUrl("dark"), tileOpts),
    light: L.tileLayer(tileUrl("light"), tileOpts),
  };
  const theme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  let current = theme();
  tiles[current].addTo(map);
  new MutationObserver(() => {
    if (theme() !== current) {
      map.removeLayer(tiles[current]);
      current = theme();
      tiles[current].addTo(map);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const bounds = L.latLngBounds([]);
  for (const route of data.routes) {
    const line = L.polyline(greatCircle(route.from, route.to), {
      className: "map-route",
      weight: 1.5,
    })
      .bindPopup(`${route.a} ↔ ${route.b}${route.count > 1 ? ` · ${route.count} flights` : ""}`)
      .addTo(map);
    // fit to the whole arc: a great circle peaks well poleward of its endpoints
    bounds.extend(line.getBounds());
  }
  for (const field of data.airfields) {
    L.circleMarker([field.lat, field.lon], { className: "map-dot", radius: 5, weight: 1.5 })
      .bindPopup(`${field.icao} · ${field.name}`)
      .addTo(map);
    bounds.extend([field.lat, field.lon]);
  }
  if (bounds.isValid()) map.fitBounds(bounds.pad(0.1));
  else map.setView([51.5, 0], 5);
}

const mapEl = document.getElementById("map");
if (mapEl && typeof L !== "undefined") initMap(mapEl);
