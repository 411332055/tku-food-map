import {
  AREAS,
  allShops,
  areaCounts,
  areaName,
  badgeToneClass,
  buildMapsUrl,
  esc,
  filterShops,
  filtersToSearchParams,
  parseFiltersFromSearch,
} from "../core.js?v=9";
import { getTypeIcon, getUiIcon } from "../icons.js?v=9";
import { initLayout } from "../layout.js?v=9";
import { getTheme, loadStore, subscribeStore, subscribeTheme } from "../store.js?v=9";

const $ = (id) => document.getElementById(id);

const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const SOURCE_ID = "tku-shops";
let filters = parseFiltersFromSearch(location.search);
let map = null;
let currentStyleTheme = null;
let resizeObserver = null;

function getGeoJson(shops) {
  const list = filterShops(shops, filters).filter(
    (x) => Number.isFinite(x.lat) && Number.isFinite(x.lng)
  );
  return {
    list,
    geojson: {
      type: "FeatureCollection",
      features: list.map((x) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [x.lng, x.lat] },
        properties: {
          id: x.id,
          name: x.name,
          area: x.area,
          type: x.type,
          price: x.price || "",
          priceNote: x.priceNote || "",
          addr: x.addr || "",
          distM: x.distM ?? "",
          note: x.note || "",
        },
      })),
    },
  };
}

function showShopSheet(props) {
  const sheet = $("shopSheet");
  const qs = filtersToSearchParams(filters).toString();
  const fromParam = encodeURIComponent(qs ? `./map.html?${qs}` : "./map.html");
  const mapsUrl = buildMapsUrl(props.name, props.area, props.addr || "");

  $("sheetTitle").textContent = props.name;
  $("sheetBody").innerHTML = `
    <div style="display:flex;align-items:flex-start;gap:11px;padding:4px 0">
      <div class="badge ${badgeToneClass(props.type)}">${getTypeIcon(props.type)}</div>
      <div style="flex:1;min-width:0">
        <div class="meta">${esc(areaName(props.area))} · ${esc(props.type)}${props.price ? " · " + esc(props.price) : ""}</div>
        ${props.priceNote ? `<div class="muted" style="font-size:12px;margin-top:4px">${esc(props.priceNote)}</div>` : ""}
        ${props.note ? `<div style="font-size:13px;margin-top:6px;line-height:1.45">${esc(props.note)}</div>` : ""}
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">
      <a class="btn btn-soft" style="flex:1" href="./shop.html?id=${encodeURIComponent(props.id)}&from=${fromParam}">看詳情／標價位</a>
      <a class="btn btn-pine" style="flex:1" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>Google 地圖</span></a>
    </div>`;
  sheet.classList.remove("hidden");
}

function renderFallback(shops) {
  $("realMap").classList.add("hidden");
  $("mapCountChip").textContent = "分區列表模式（無法載入向量地圖）";
  const fb = $("mapFallback");
  fb.classList.remove("hidden");
  const cnt = areaCounts(shops, filters);
  fb.innerHTML =
    `<div class="card" style="max-width:460px;width:100%">` +
    `<h2 style="margin:0 0 10px;font-size:16px">選擇淡江周邊區域</h2>` +
    `<div class="chips">` +
    AREAS.map((a) => `<a class="btn btn-soft" href="./index.html?area=${encodeURIComponent(a.id)}">${esc(a.name)} (${cnt[a.id] || 0})</a>`).join("") +
    `</div></div>`;
}

function addShopLayers(geojson, theme) {
  if (!map) return;
  const isDark = theme === "dark";
  const accent = isDark ? "#ff7a52" : "#e05a33";
  const pine = isDark ? "#3fc5aa" : "#1f6b5c";
  const stroke = isDark ? "#0d0f13" : "#ffffff";

  if (map.getSource(SOURCE_ID)) {
    map.getSource(SOURCE_ID).setData(geojson);
    return;
  }

  map.addSource(SOURCE_ID, {
    type: "geojson",
    data: geojson,
    cluster: true,
    clusterMaxZoom: 16,
    clusterRadius: 46,
  });

  map.addLayer({
    id: "clusters",
    type: "circle",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    paint: {
      "circle-color": ["step", ["get", "point_count"], pine, 15, accent, 50, isDark ? "#d96543" : "#b93d1b"],
      "circle-radius": ["step", ["get", "point_count"], 17, 15, 22, 50, 27],
      "circle-stroke-width": 2.5,
      "circle-stroke-color": stroke,
    },
  });

  map.addLayer({
    id: "cluster-count",
    type: "symbol",
    source: SOURCE_ID,
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 12.5,
      "text-allow-overlap": true,
    },
    paint: {
      "text-color": "#ffffff",
    },
  });

  map.addLayer({
    id: "unclustered-point",
    type: "circle",
    source: SOURCE_ID,
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": accent,
      "circle-radius": 9,
      "circle-stroke-width": 2.5,
      "circle-stroke-color": stroke,
    },
  });

  map.addLayer({
    id: "unclustered-label",
    type: "symbol",
    source: SOURCE_ID,
    minzoom: 16,
    filter: ["!", ["has", "point_count"]],
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Regular"],
      "text-size": 11.5,
      "text-offset": [0, 1.35],
      "text-anchor": "top",
      "text-max-width": 10,
    },
    paint: {
      "text-color": isDark ? "#f2f4f8" : "#181a1f",
      "text-halo-color": stroke,
      "text-halo-width": 2,
    },
  });
}

function bindMapInteractions() {
  map.on("click", "clusters", async (e) => {
    const feat = map.queryRenderedFeatures(e.point, { layers: ["clusters"] })[0];
    if (!feat) return;
    const clusterId = feat.properties.cluster_id;
    const zoom = await map.getSource(SOURCE_ID).getClusterExpansionZoom(clusterId);
    map.easeTo({ center: feat.geometry.coordinates, zoom });
  });

  map.on("click", "unclustered-point", (e) => {
    const feat = map.queryRenderedFeatures(e.point, { layers: ["unclustered-point"] })[0];
    if (!feat) return;
    map.easeTo({ center: feat.geometry.coordinates });
    showShopSheet(feat.properties);
  });

  map.on("mouseenter", "clusters", () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", "clusters", () => { map.getCanvas().style.cursor = ""; });
  map.on("mouseenter", "unclustered-point", () => { map.getCanvas().style.cursor = "pointer"; });
  map.on("mouseleave", "unclustered-point", () => { map.getCanvas().style.cursor = ""; });
}

function updateData() {
  const shops = allShops(loadStore());
  const { list, geojson } = getGeoJson(shops);
  $("mapCountChip").textContent = `${list.length} 間真實店家 · 點圓點看詳情`;
  if (map && map.isStyleLoaded() && map.getSource(SOURCE_ID)) {
    map.getSource(SOURCE_ID).setData(geojson);
  }
}

function syncThemeStyle(theme) {
  if (!map || theme === currentStyleTheme) return;
  currentStyleTheme = theme;
  map.setStyle(STYLES[theme] || STYLES.light);
  map.once("style.load", () => {
    const { geojson } = getGeoJson(allShops(loadStore()));
    addShopLayers(geojson, theme);
  });
}

function init() {
  initLayout("map");
  $("sheetCloseBtn").innerHTML = getUiIcon("close");
  $("sheetCloseBtn").addEventListener("click", () => $("shopSheet").classList.add("hidden"));

  const shops = allShops(loadStore());
  if (typeof window.maplibregl === "undefined") {
    renderFallback(shops);
    return;
  }

  const theme = getTheme();
  currentStyleTheme = theme;
  const { list, geojson } = getGeoJson(shops);
  $("mapCountChip").textContent = `${list.length} 間真實店家 · 點圓點看詳情`;

  try {
    map = new window.maplibregl.Map({
      container: "realMap",
      style: STYLES[theme] || STYLES.light,
      center: [121.4488, 25.1740],
      zoom: 15,
      minZoom: 13,
      maxZoom: 19,
      attributionControl: { compact: true },
    });
    map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), "top-right");
    bindMapInteractions();

    map.on("load", () => {
      addShopLayers(geojson, theme);
    });
    if (map.isStyleLoaded()) {
      addShopLayers(geojson, theme);
    }
    map.on("error", () => {
      if (!map || !map.getSource(SOURCE_ID)) return;
    });

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        requestAnimationFrame(() => map && map.resize());
      });
      resizeObserver.observe($("realMap"));
    }
  } catch {
    renderFallback(shops);
    return;
  }

  subscribeTheme(syncThemeStyle);
  subscribeStore(updateData);
  window.addEventListener("pageshow", (ev) => {
    if (!ev.persisted) return;
    filters = parseFiltersFromSearch(location.search);
    syncThemeStyle(getTheme());
    updateData();
    if (map) requestAnimationFrame(() => map.resize());
  });
  window.addEventListener("pagehide", () => {
    if (resizeObserver) resizeObserver.disconnect();
  });
}

init();
