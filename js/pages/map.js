import {
  AREAS,
  allShops,
  areaCounts,
  areaName,
  badgeToneClass,
  esc,
  filterShops,
  filtersToSearchParams,
  parseFiltersFromSearch,
} from "../core.js?v=5";
import { getTypeIcon, getUiIcon } from "../icons.js?v=5";
import { initLayout } from "../layout.js?v=5";
import { loadStore, subscribeStore } from "../store.js?v=5";

const $ = (id) => document.getElementById(id);

let filters = parseFiltersFromSearch(location.search);
let selectedZone = filters.area || "";

function renderMap() {
  const mapEl = $("campusMap");
  const focused = mapEl.contains(document.activeElement)
    ? document.activeElement?.closest?.(".zone-pin[data-zone]")?.dataset?.zone || null
    : null;

  const store = loadStore();
  const shops = allShops(store);
  const cnt = areaCounts(shops, filters);

  let s = `
    <g aria-hidden="true" pointer-events="none">
      <rect x="0" y="0" width="420" height="296" rx="16" fill="var(--map-bg)"/>
      <rect x="20" y="22" width="110" height="60" rx="14" fill="var(--map-block)" opacity="0.7"/>
      <rect x="296" y="18" width="106" height="86" rx="14" fill="var(--map-block)" opacity="0.65"/>
      <rect x="282" y="176" width="120" height="72" rx="14" fill="var(--map-block)" opacity="0.6"/>
      <rect x="18" y="148" width="90" height="90" rx="14" fill="var(--map-block)" opacity="0.55"/>
      <rect x="142" y="96" width="112" height="84" rx="22" fill="var(--map-campus)"/>
      <text x="198" y="171" font-size="9.5" text-anchor="middle" fill="var(--map-campus-ink)" font-weight="700">淡江大學校園</text>
      <path d="M0 264 Q80 246 165 268 T320 272 T420 258 V296 H0Z" fill="var(--map-river)"/>
      <path d="M165 280 Q198 274 232 280 M280 284 Q314 278 348 284" fill="none" stroke="var(--map-wave)" stroke-width="1.6" stroke-linecap="round"/>
      <text x="358" y="287" font-size="9" fill="var(--muted)" font-weight="600">淡水河 →</text>
      <path d="M96 100 L198 146 L282 82 M198 146 L344 152 M198 146 L244 214 L348 224 M198 146 Q158 182 122 216 L66 258" stroke="var(--map-road-edge)" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M96 100 L198 146 L282 82 M198 146 L344 152 M198 146 L244 214 L348 224 M198 146 Q158 182 122 216 L66 258" stroke="var(--map-road)" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="24" y="246" width="68" height="22" rx="11" fill="var(--accent)"/>
      <text x="58" y="260.5" font-size="9.5" text-anchor="middle" fill="#fff" font-weight="700">捷運淡水站</text>
    </g>`;

  for (const a of AREAS) {
    const n = cnt[a.id] || 0;
    const isSel = selectedZone === a.id;
    const pillW = a.short.length * 11 + 14;
    const label = `${a.name}，符合篩選 ${n} 間`;
    const opacity = n === 0 ? ' opacity="0.5"' : "";
    s += `<g class="zone-pin${isSel ? " sel" : ""}" data-zone="${esc(a.id)}" role="button" tabindex="0" aria-pressed="${isSel}" aria-label="${esc(label)}"${opacity}>
      <circle cx="${a.x}" cy="${a.y}" r="22" fill="transparent"/>
      <circle class="ring" cx="${a.x}" cy="${a.y}" r="${isSel ? 16 : 13.5}" fill="var(--card)" stroke="${isSel ? "var(--accent)" : "var(--accent2)"}" stroke-width="2"/>
      <circle class="dot" cx="${a.x}" cy="${a.y}" r="${isSel ? 12 : 10}" fill="var(--accent2)"/>
      <text x="${a.x}" y="${a.y + 3.8}" font-size="10.5" text-anchor="middle" fill="#fff" font-weight="700">${n}</text>
      <rect x="${a.x - pillW / 2}" y="${a.y - 34}" width="${pillW}" height="17" rx="8.5" fill="var(--card)" stroke="var(--line)" stroke-width="1"/>
      <text x="${a.x}" y="${a.y - 22}" font-size="10" text-anchor="middle" fill="var(--ink)" font-weight="700">${esc(a.short)}</text>
    </g>`;
  }

  mapEl.innerHTML = s;
  if (focused) {
    const next = mapEl.querySelector(`[data-zone="${focused}"]`);
    if (next) next.focus({ preventScroll: true });
  }

  renderZoneSheet(shops);
}

function renderZoneSheet(shops) {
  const sheet = $("zoneSheet");
  if (!selectedZone) {
    sheet.classList.add("hidden");
    return;
  }
  const zoneFilters = { ...filters, area: selectedZone };
  const list = filterShops(shops, zoneFilters);
  const exploreQs = filtersToSearchParams(zoneFilters).toString();
  const fromParam = encodeURIComponent(exploreQs ? `./map.html?${exploreQs}` : "./map.html");

  sheet.classList.remove("hidden");
  $("zoneTitle").textContent = `${areaName(selectedZone)}（${list.length} 間）`;
  $("zoneExploreLink").setAttribute("href", exploreQs ? `./index.html?${exploreQs}` : "./index.html");

  const listEl = $("zoneList");
  if (!list.length) {
    listEl.innerHTML = `<div class="muted" style="padding:12px 4px">此區域目前沒有符合篩選條件的店家。</div>`;
    return;
  }
  listEl.innerHTML = list
    .map(
      (x) => `
      <a class="mini-shop" href="./shop.html?id=${encodeURIComponent(x.id)}&from=${fromParam}">
        <div class="badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type)}</div>
        <div style="flex:1;min-width:0">
          <div style="font-weight:700;font-size:14px">${esc(x.name)}</div>
          <div class="meta">${esc(x.type)}${x.price ? " · " + esc(x.price) : ""}</div>
        </div>
      </a>`
    )
    .join("");
}

function init() {
  initLayout("map");
  $("zoneCloseBtn").innerHTML = getUiIcon("close");
  $("zoneCloseBtn").addEventListener("click", () => {
    selectedZone = "";
    renderMap();
  });

  const pickZone = (id) => {
    selectedZone = selectedZone === id ? "" : id;
    renderMap();
  };
  $("campusMap").addEventListener("click", (e) => {
    const pin = e.target.closest(".zone-pin");
    if (pin) pickZone(pin.dataset.zone);
  });
  $("campusMap").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const pin = e.target.closest(".zone-pin");
      if (pin) {
        e.preventDefault();
        pickZone(pin.dataset.zone);
      }
    }
  });

  renderMap();
  subscribeStore(renderMap);
  window.addEventListener("pageshow", (ev) => {
    if (!ev.persisted) return;
    filters = parseFiltersFromSearch(location.search);
    selectedZone = filters.area || selectedZone;
    renderMap();
  });
}

init();
