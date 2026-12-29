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
  { id: "yz", name: "英專路", short: "英專路", x: 122, y: 216, lat: 25.1704, lng: 121.4449 },
  { id: "bx", name: "北新路", short: "北新路", x: 348, y: 224, lat: 25.1778, lng: 121.4482 },
];

export const TYPE_LIST = [
  "便當/自助餐",
  "燒臘",
  "麵食/水餃",
  "小吃",
  "火鍋",
  "炭烤/宵夜",
  "早餐/速食",
  "甜品/冰品",
  "素食",
  "飲料",
  "其他",
];

export const TAGS = ["素食可", "無奶製品", "大份量", "宵夜", "可聚餐"];
export const PRICES = ["", "平價", "中等", "偏高"];
export const SORTS = ["area", "rating", "new"];

const AREA_IDS = new Set(AREAS.map((a) => a.id));
const TYPE_SET = new Set(TYPE_LIST);
const TAG_SET = new Set(TAGS);
const PRICE_SET = new Set(PRICES);
const SORT_SET = new Set(SORTS);
const ALLOWED_RETURN_PAGES = new Set(["./index.html", "./map.html", "./draw.html", "./add.html"]);

export const SEED = [
  { name: "美食廣場", area: "campus", type: "便當/自助餐", price: "平價", tags: ["素食可", "大份量"], note: "松濤館地下室，大腸麵線、肉粽、自助餐，兼賣素食", src: "淡江時報" },
  { name: "小麥速食部", area: "campus", type: "早餐/速食", price: "平價", tags: [], note: "文館側門附近，吐司夾蛋、漢堡、三明治，下課常排隊", src: "淡江時報" },
  { name: "大吉祥香豆腐", area: "dxc", type: "小吃", price: "平價", tags: ["大份量"], note: "麻辣臭豆腐，加湯加麵不加價", src: "淡江時報" },
  { name: "阿公岩燒臘", area: "dxc", type: "燒臘", price: "", tags: [], note: "港式燒臘", src: "淡江時報" },
  { name: "三多自助餐", area: "dxc", type: "便當/自助餐", price: "平價", tags: [], note: "低價位、吃得飽", src: "淡江時報" },
  { name: "陳媽媽", area: "dxc", type: "便當/自助餐", price: "", tags: [], note: "大學城老店", src: "淡江時報" },
  { name: "唐老鴨", area: "dxc", type: "麵食/水餃", price: "", tags: [], note: "水餃", src: "淡江時報" },
  { name: "素潤餅", area: "dxc", type: "素食", price: "平價", tags: ["素食可"], note: "可加料", src: "淡江時報" },
  { name: "大田寮碳烤", area: "dtl", type: "炭烤/宵夜", price: "", tags: ["宵夜"], note: "碳烤", src: "淡江時報" },
  { name: "大園燒臘", area: "dtl", type: "燒臘", price: "", tags: [], note: "招牌油雞飯", src: "淡江時報" },
  { name: "池王冠", area: "dtl", type: "便當/自助餐", price: "", tags: [], note: "以蒜燒雞著稱", src: "淡江時報" },
  { name: "游家快餐", area: "dtl", type: "麵食/水餃", price: "平價", tags: ["大份量"], note: "白酒蛤蠣麵，蛤蠣給很多", src: "淡江時報" },
  { name: "黑糖剉冰", area: "dtl", type: "甜品/冰品", price: "平價", tags: [], note: "飯後甜品", src: "淡江時報" },
  { name: "水源街小火鍋", area: "sy", type: "火鍋", price: "", tags: ["宵夜"], note: "食材新鮮，同學口碑好（報導未寫店名）", src: "淡江時報" },
  { name: "水源街豆漿店", area: "sy", type: "早餐/速食", price: "平價", tags: ["宵夜"], note: "豆漿燒餅油條，宵夜也開（報導未寫店名）", src: "淡江時報" },
  { name: "學府路餐廳", area: "xf", type: "其他", price: "中等", tags: ["可聚餐"], note: "餐廳較多，適合聚餐聯誼（報導未寫店名）", src: "淡江時報" },
  { name: "十方健康素食館", area: "yz", type: "素食", price: "", tags: ["素食可"], note: "英專路上的素食館", src: "淡江時報" },
  { name: "英專夜市", area: "yz", type: "小吃", price: "平價", tags: ["宵夜"], note: "克難坡下，小吃選擇多", src: "淡江時報" },
  { name: "德記美食", area: "bx", type: "麵食/水餃", price: "", tags: [], note: "水餃", src: "淡江時報" },
  { name: "素食小攤", area: "bx", type: "素食", price: "平價", tags: ["素食可"], note: "以素手捲出名", src: "淡江時報" },
  { name: "椒麻雞大王", area: "dxc", type: "便當/自助餐", price: "平價", tags: ["大份量"], note: "北新路182巷5弄，無骨椒麻雞，內用免費加飯加湯加飲料", src: "淡江周邊精選" },
  { name: "佳佳早點", area: "dxc", type: "早餐/速食", price: "平價", tags: [], note: "大學城平價銅板早餐，選擇多", src: "淡江周邊精選" },
  { name: "源味滷肉飯", area: "bx", type: "小吃", price: "平價", tags: [], note: "北新路147號，膠質濃郁的人氣滷肉飯老店", src: "淡江周邊精選" },
  { name: "嗜甜 Sweet Guilty", area: "bx", type: "甜品/冰品", price: "中等", tags: ["可聚餐"], note: "金雞母社區人氣手作戚風蛋糕與塔類甜點", src: "淡江周邊精選" },
  { name: "淡大手工蒸餃", area: "xf", type: "麵食/水餃", price: "平價", tags: ["大份量"], note: "學府路211-9號附近，現包蒸餃與酥脆煎餃、酸辣湯", src: "淡江周邊精選" },
  { name: "川味串香麵食館", area: "xf", type: "麵食/水餃", price: "平價", tags: ["宵夜"], note: "學府路一帶，主打麻辣川味麵食與串香", src: "淡江周邊精選" },
  { name: "小李川菜", area: "sy", type: "其他", price: "中等", tags: ["可聚餐", "大份量"], note: "水源街二段40號，迎新與社團聚餐熱炒合菜", src: "淡江周邊精選" },
  { name: "禎饌廚房", area: "sy", type: "便當/自助餐", price: "平價", tags: ["大份量"], note: "水源街二段，蛋包飯與雙醬簡餐份量扎實", src: "淡江周邊精選" },
  { name: "餅小舖", area: "sy", type: "早餐/速食", price: "平價", tags: [], note: "水源街二段56-1號，現點現做起司與高麗菜捲餅", src: "淡江周邊精選" },
  { name: "老三水煎包", area: "yz", type: "小吃", price: "平價", tags: [], note: "英專路97號，皮薄底酥的人氣銅板水煎包", src: "淡江周邊精選" },
  { name: "福哥石頭餅", area: "yz", type: "甜品/冰品", price: "平價", tags: [], note: "英專路商圈古早味點心", src: "淡江周邊精選" },
  { name: "好雞匯鹹水雞", area: "yz", type: "炭烤/宵夜", price: "平價", tags: ["宵夜"], note: "英專路商圈人氣宵夜鹹水雞", src: "淡江周邊精選" },
].map((s, i) => ({ ...s, id: `seed${i}`, seed: true, rating: 0, t: 0 }));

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

export function buildMapsUrl(name, area) {
  const url = new URL("https://www.google.com/maps/search/");
  url.searchParams.set("api", "1");
  url.searchParams.set("query", `淡江 ${areaName(area)} ${name}`.trim());
  return url.toString();
}

export function parseFiltersFromSearch(search = "") {
  const params = new URLSearchParams(search);
  const area = AREA_IDS.has(params.get("area") || "") ? params.get("area") : "";
  const type = TYPE_SET.has(params.get("type") || "") ? params.get("type") : "";
  const price = PRICE_SET.has(params.get("price") || "") ? params.get("price") : "";
  const sort = SORT_SET.has(params.get("sort") || "") ? params.get("sort") : "area";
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
  if (filters.sort && filters.sort !== "area" && SORT_SET.has(filters.sort)) params.set("sort", filters.sort);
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

export function allShops(store) {
  const hiddenSet = new Set(Array.isArray(store?.hidden) ? store.hidden : []);
  const ratings = store?.ratings && typeof store.ratings === "object" ? store.ratings : {};
  const mine = Array.isArray(store?.mine) ? store.mine : [];
  return SEED.filter((s) => !hiddenSet.has(s.id))
    .map((s) => ({ ...s, rating: Number(ratings[s.id]) || 0 }))
    .concat(mine);
}

export function findShopById(store, id) {
  if (!id || typeof id !== "string") return { status: "missing", shop: null };
  const hiddenSet = new Set(Array.isArray(store?.hidden) ? store.hidden : []);
  const ratings = store?.ratings && typeof store.ratings === "object" ? store.ratings : {};
  const seed = SEED.find((s) => s.id === id);
  if (seed) {
    return {
      status: hiddenSet.has(seed.id) ? "hidden" : "found",
      shop: { ...seed, rating: Number(ratings[seed.id]) || 0 },
    };
  }
  const mine = (Array.isArray(store?.mine) ? store.mine : []).find((m) => m.id === id);
  if (mine) {
    return { status: "found", shop: mine };
  }
  return { status: "missing", shop: null };
}

export function filterShops(shops, { area = "", type = "", price = "", tags = [], query = "", sort = "area" } = {}) {
  const q = String(query || "").trim().toLowerCase();
  const tagList = Array.from(tags);
  const result = shops.filter((x) => {
    if (area && x.area !== area) return false;
    if (type && x.type !== type) return false;
    if (price && x.price !== price) return false;
    if (tagList.some((g) => !Array.isArray(x.tags) || !x.tags.includes(g))) return false;
    if (q) {
      const hay = `${x.name} ${x.note || ""} ${x.type} ${areaName(x.area)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const order = AREAS.map((a) => a.id);
  if (sort === "rating") result.sort((x, y) => y.rating - x.rating);
  else if (sort === "new") result.sort((x, y) => y.t - x.t);
  else result.sort((x, y) => order.indexOf(x.area) - order.indexOf(y.area));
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
  const hiddenRaw = parsed.hidden === undefined ? [] : parsed.hidden;

  if (!Array.isArray(mineRaw) || mineRaw.length > 500) {
    return { ok: false, error: "自訂店家格式錯誤或筆數過多" };
  }
  if (!isPlainObj(ratingsRaw) || !Array.isArray(hiddenRaw) || hiddenRaw.length > 500) {
    return { ok: false, error: "評分或隱藏清單格式錯誤" };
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
    if (/^seed[0-9]{1,4}$/.test(k) && Number.isInteger(v) && v >= 0 && v <= 5) {
      cleanRatings[k] = v;
    }
  }

  const cleanHidden = Array.from(
    new Set(hiddenRaw.filter((id) => typeof id === "string" && /^seed[0-9]{1,4}$/.test(id)))
  );

  return {
    ok: true,
    data: { version: SCHEMA_VERSION, mine: cleanMine, ratings: { ...cleanRatings }, hidden: cleanHidden },
  };
}
