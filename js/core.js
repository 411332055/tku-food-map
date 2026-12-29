import { DATA_META, SEED } from "./shops-data.js?v=9";

export { DATA_META, SEED };

export const STORAGE_KEY = "tku-foodmap-v1";
export const THEME_KEY = "tku-food-map-theme";
export const MAX_IMPORT_BYTES = 512_000;
export const SCHEMA_VERSION = 1;

export const AREAS = [
  { id: "campus", name: "校內・松濤館", short: "松濤館", x: 198, y: 146, lat: 25.1745, lng: 121.4488 },
  { id: "dxc", name: "大學城", short: "大學城", x: 282, y: 82, lat: 25.1766, lng: 121.4508 },
  { id: "dtl", name: "大田寮", short: "大田寮", x: 344, y: 152, lat: 25.1738, lng: 121.4526 },
  { id: "sy", name: "水源街", short: "水源街", x: 96, y: 100, lat: 25.1758, lng: 121.4452 },
  { id: "xf", name: "學府路", short: "學府路", x: 244, y: 214, lat: 25.1714, lng: 121.4492 },
  { id: "yz", name: "英專路", short: "英專路", x: 134, y: 208, lat: 25.1704, lng: 121.4449 },
  { id: "bx", name: "北新路", short: "北新路", x: 348, y: 224, lat: 25.1778, lng: 121.4482 },
  { id: "old", name: "淡水站・老街", short: "淡水站", x: 58, y: 252, lat: 25.1686, lng: 121.4446 },
];

export const TYPE_LIST = [
  "便當/簡餐",
  "燒臘",
  "麵食/水餃",
  "小吃",
  "火鍋",
  "炭烤/宵夜",
  "早午餐/速食",
  "甜品/冰品",
  "素食",
  "飲料/咖啡",
  "熱炒/台菜",
  "牛排/鐵板燒",
  "異國/日式",
  "其他",
];

export const TAGS = ["素食可", "無奶製品", "大份量", "宵夜", "可聚餐"];
export const PRICES = ["", "平價", "中等", "偏高"];
export const SORTS = ["dist", "area", "rating", "new"];

const AREA_IDS = new Set(AREAS.map((a) => a.id));
const TYPE_SET = new Set(TYPE_LIST);
const TAG_SET = new Set(TAGS);
const PRICE_SET = new Set(PRICES);
const SORT_SET = new Set(SORTS);
const ALLOWED_RETURN_PAGES = new Set(["./index.html", "./map.html", "./draw.html", "./add.html"]);
const BUILTIN_ID_RE = /^(?:seed|osm)[0-9A-Za-z_-]{1,20}$/;

export function newShopId() {
  return `m${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function areaName(id) {
  return (AREAS.find((a) => a.id === id) || {}).name || id;
}

export function badgeToneClass(type) {
  const idx = TYPE_LIST.indexOf(type);
  return idx < 0 ? "tone-2" : `tone-${idx % 3}`;
}

export function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

export function buildMapsUrl(name, area, addr = "") {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  const place = addr
    ? `新北市淡水區${addr}`
    : area === "old"
      ? "新北市淡水區 淡水老街"
      : "新北市淡水區 淡江";
  url.searchParams.set("query", `${name} ${place}`.trim());
  return url.toString();
}

export function parseFiltersFromSearch(search = "") {
  const params = new URLSearchParams(search);
  const area = AREA_IDS.has(params.get("area") || "") ? params.get("area") : "";
  const type = TYPE_SET.has(params.get("type") || "") ? params.get("type") : "";
  const price = PRICE_SET.has(params.get("price") || "") ? params.get("price") : "";
  const sort = SORT_SET.has(params.get("sort") || "") ? params.get("sort") : "dist";
  const query = String(params.get("q") || "").trim().slice(0, 40);
  const rawTags = String(params.get("tags") || "").split(",").map((t) => t.trim()).filter((t) => TAG_SET.has(t));
  const tags = Array.from(new Set(rawTags)).sort();
  return { area, type, price, tags, query, sort };
}

export function filtersToSearchParams(filters = {}) {
  const params = new URLSearchParams();
  if (filters.area && AREA_IDS.has(filters.area)) params.set("area", filters.area);
  if (filters.type && TYPE_SET.has(filters.type)) params.set("type", filters.type);
  if (filters.price && PRICE_SET.has(filters.price)) params.set("price", filters.price);
  const tags = Array.from(filters.tags || []).filter((t) => TAG_SET.has(t));
  if (tags.length) params.set("tags", Array.from(new Set(tags)).sort().join(","));
  const q = String(filters.query || "").trim().slice(0, 40);
  if (q) params.set("q", q);
  if (filters.sort && filters.sort !== "dist" && SORT_SET.has(filters.sort)) params.set("sort", filters.sort);
  return params;
}

export function countActiveFilters(filters) {
  let n = 0;
  if (filters.area) n++;
  if (filters.type) n++;
  if (filters.price) n++;
  if (filters.query && filters.query.trim()) n++;
  n += Array.from(filters.tags || []).length;
  return n;
}

export function safeReturnUrl(rawFrom) {
  if (!rawFrom || typeof rawFrom !== "string") return "./index.html";
  const [base, query] = rawFrom.split("?");
  if (!ALLOWED_RETURN_PAGES.has(base)) return "./index.html";
  if (!query) return base;
  const clean = filtersToSearchParams(parseFiltersFromSearch(`?${query}`)).toString();
  return clean ? `${base}?${clean}` : base;
}

function hydrateSeedShop(s, ratings, prices) {
  const userPrice = typeof prices[s.id] === "string" && PRICE_SET.has(prices[s.id]) ? prices[s.id] : undefined;
  const price = userPrice !== undefined ? userPrice : s.price || "";
  const isCustomPrice = userPrice !== undefined && userPrice !== (s.price || "");
  return {
    ...s,
    rating: Number(ratings[s.id]) || 0,
    price,
    priceNote: isCustomPrice ? "" : s.priceNote || "",
    priceSource: isCustomPrice ? "使用者自行標記" : s.priceSource || "",
  };
}

export function allShops(store) {
  const hiddenSet = new Set(Array.isArray(store?.hidden) ? store.hidden : []);
  const ratings = store?.ratings && typeof store.ratings === "object" ? store.ratings : {};
  const prices = store?.prices && typeof store.prices === "object" ? store.prices : {};
  const mine = Array.isArray(store?.mine) ? store.mine : [];
  return SEED.filter((s) => !hiddenSet.has(s.id))
    .map((s) => hydrateSeedShop(s, ratings, prices))
    .concat(mine);
}

export function findShopById(store, id) {
  if (!id || typeof id !== "string") return { status: "missing", shop: null };
  const hiddenSet = new Set(Array.isArray(store?.hidden) ? store.hidden : []);
  const ratings = store?.ratings && typeof store.ratings === "object" ? store.ratings : {};
  const prices = store?.prices && typeof store.prices === "object" ? store.prices : {};
  const seed = SEED.find((s) => s.id === id);
  if (seed) {
    return {
      status: hiddenSet.has(seed.id) ? "hidden" : "found",
      shop: hydrateSeedShop(seed, ratings, prices),
    };
  }
  const mine = (Array.isArray(store?.mine) ? store.mine : []).find((m) => m.id === id);
  if (mine) {
    return { status: "found", shop: mine };
  }
  return { status: "missing", shop: null };
}

export function filterShops(shops, { area = "", type = "", price = "", tags = [], query = "", sort = "dist" } = {}) {
  const q = String(query || "").trim().toLowerCase();
  const tagList = Array.from(tags);
  const result = shops.filter((x) => {
    if (area && x.area !== area) return false;
    if (type && x.type !== type) return false;
    if (price && x.price !== price) return false;
    if (tagList.some((g) => !Array.isArray(x.tags) || !x.tags.includes(g))) return false;
    if (q) {
      const hay = `${x.name} ${x.note || ""} ${x.addr || ""} ${x.type} ${areaName(x.area)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const order = AREAS.map((a) => a.id);
  if (sort === "rating") result.sort((x, y) => y.rating - x.rating || (x.distM ?? 9999) - (y.distM ?? 9999));
  else if (sort === "new") result.sort((x, y) => y.t - x.t);
  else if (sort === "area") result.sort((x, y) => order.indexOf(x.area) - order.indexOf(y.area) || (x.distM ?? 9999) - (y.distM ?? 9999));
  else result.sort((x, y) => (x.distM ?? 9999) - (y.distM ?? 9999));
  return result;
}

export function areaCounts(shops, filters) {
  const matched = filterShops(shops, { ...filters, area: "" });
  const counts = {};
  for (const s of matched) {
    counts[s.area] = (counts[s.area] || 0) + 1;
  }
  return counts;
}

function isPlainObj(v) {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function validateImportPayload(rawText) {
  if (typeof rawText !== "string") {
    return { ok: false, error: "匯入內容必須為文字" };
  }
  if (new TextEncoder().encode(rawText).byteLength > MAX_IMPORT_BYTES) {
    return { ok: false, error: "備份檔案超過 500 KB 上限" };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: "JSON 格式錯誤" };
  }

  if (!isPlainObj(parsed)) {
    return { ok: false, error: "備份格式必須為 JSON 物件" };
  }

  const mineRaw = parsed.mine === undefined ? [] : parsed.mine;
  const ratingsRaw = parsed.ratings === undefined ? {} : parsed.ratings;
  const pricesRaw = parsed.prices === undefined ? {} : parsed.prices;
  const hiddenRaw = parsed.hidden === undefined ? [] : parsed.hidden;

  if (!Array.isArray(mineRaw) || mineRaw.length > 500) {
    return { ok: false, error: "自訂店家格式錯誤或筆數過多" };
  }
  if (!isPlainObj(ratingsRaw) || !isPlainObj(pricesRaw) || !Array.isArray(hiddenRaw) || hiddenRaw.length > 500) {
    return { ok: false, error: "評分、價格或隱藏清單格式錯誤" };
  }

  const cleanMine = [];
  for (const item of mineRaw) {
    if (!isPlainObj(item)) return { ok: false, error: "店家項目格式錯誤" };
    if (typeof item.name !== "string" || !item.name.trim() || item.name.trim().length > 30) {
      return { ok: false, error: "店名須為 1–30 字" };
    }
    if (!AREA_IDS.has(item.area) || !TYPE_SET.has(item.type)) {
      return { ok: false, error: "包含未知的區域或分類" };
    }
    const price = typeof item.price === "string" && PRICE_SET.has(item.price) ? item.price : "";
    const tags = Array.isArray(item.tags) ? item.tags.filter((t) => typeof t === "string" && TAG_SET.has(t)) : [];
    const note = typeof item.note === "string" ? item.note.trim().slice(0, 80) : "";
    const rating = Number.isInteger(item.rating) && item.rating >= 0 && item.rating <= 5 ? item.rating : 0;
    const t = typeof item.t === "number" && Number.isFinite(item.t) ? item.t : Date.now();
    const id = typeof item.id === "string" && /^m[0-9A-Za-z_-]{1,32}$/.test(item.id) ? item.id : newShopId();
    cleanMine.push({
      id,
      name: item.name.trim(),
      area: item.area,
      type: item.type,
      price,
      tags: Array.from(new Set(tags)),
      note,
      rating,
      seed: false,
      t,
      src: "我新增的",
    });
  }

  const cleanRatings = Object.create(null);
  for (const [k, v] of Object.entries(ratingsRaw)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (BUILTIN_ID_RE.test(k) && Number.isInteger(v) && v >= 0 && v <= 5) {
      cleanRatings[k] = v;
    }
  }

  const cleanPrices = Object.create(null);
  for (const [k, v] of Object.entries(pricesRaw)) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    if (BUILTIN_ID_RE.test(k) && typeof v === "string" && PRICE_SET.has(v)) {
      cleanPrices[k] = v;
    }
  }

  const cleanHidden = Array.from(
    new Set(hiddenRaw.filter((id) => typeof id === "string" && BUILTIN_ID_RE.test(id)))
  );

  return {
    ok: true,
    data: { version: SCHEMA_VERSION, mine: cleanMine, ratings: { ...cleanRatings }, prices: { ...cleanPrices }, hidden: cleanHidden },
  };
}
