import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyOverrides, loadVerifiedOverrides } from "./apply-verified-overrides.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TKU_LAT = 25.1745;
const TKU_LNG = 121.4488;
const RADIUS_M = 2000;

const ZONE_CENTERS = [
  { id: "campus", lat: 25.1745, lng: 121.4488 },
  { id: "dxc", lat: 25.1766, lng: 121.4508 },
  { id: "dtl", lat: 25.1738, lng: 121.4526 },
  { id: "sy", lat: 25.1758, lng: 121.4452 },
  { id: "xf", lat: 25.1714, lng: 121.4492 },
  { id: "yz", lat: 25.1704, lng: 121.4449 },
  { id: "bx", lat: 25.1778, lng: 121.4482 },
  { id: "old", lat: 25.1686, lng: 121.4446 },
];

function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function assignArea(street, lat, lng) {
  const s = String(street || "");
  if (s.includes("大忠街") || s.includes("大學城")) return "dxc";
  if (s.includes("大田寮") || s.includes("中正東路二段")) return "dtl";
  if (s.includes("水源街")) return "sy";
  if (s.includes("學府路")) return "xf";
  if (s.includes("英專路")) return "yz";
  if (s.includes("北新路")) {
    return lat < 25.1768 && lng > 121.4496 ? "dxc" : "bx";
  }
  if (
    s.includes("中正路") ||
    s.includes("公明街") ||
    s.includes("清水街") ||
    s.includes("博愛街") ||
    s.includes("中山路") ||
    s.includes("中正東路") ||
    s.includes("仁愛街")
  ) {
    return "old";
  }

  let best = "campus";
  let bestDist = Infinity;
  for (const z of ZONE_CENTERS) {
    const d = haversineM(lat, lng, z.lat, z.lng);
    if (d < bestDist) {
      bestDist = d;
      best = z.id;
    }
  }
  return best;
}

function mapType(tags) {
  const name = String(tags.name || "");
  const amenity = String(tags.amenity || "");
  const cuisine = String(tags.cuisine || "").toLowerCase();

  // Specific rules first so generic OSM amenity=cafe/fast_food/ice_cream never override them
  if (tags["diet:vegetarian"] === "only" || tags["diet:vegan"] === "only" || /素食|蔬食|蒔蔬/.test(name)) return "素食";
  if (/牛排|鐵板燒|鐵板料理/.test(name) || /steak/.test(cuisine)) return "牛排/鐵板燒";
  if (/火鍋|涮涮鍋|臭臭鍋|麻辣鍋|小火鍋|鍋物|鍋董|開鍋|8鍋|薑母鴨|羊肉爐/.test(name) || /hotpot/.test(cuisine)) return "火鍋";
  if (/燒臘|烤鴨|叉燒|(?<!麻)油雞/.test(name)) return "燒臘";
  if (/八方雲集|麵|餃子|水餃|蒸餃|煎餃|小籠包|湯包|餛飩|抄手|雲吞|拉麵|烏龍|米粉|米苔目|五花馬|三商巧福|溫州/.test(name) && !/義料|義麵|義大利麵|Pasta|河粉/i.test(name)) return "麵食/水餃";
  if (/阿給|臭豆腐|香豆富|雞排|藥燉排骨|麻油雞|米粉湯|香腸|胡椒餅|魚丸|孔雀蛤|魷魚羹|羊肉羹|肉圓|水煎包|生煎包|潤餅|蔥抓餅|花枝燒|年糕|湯圓|瘋薯|炸榴槤|豬血糕|章魚燒|涼麵|麵線|關東煮|蚵仔|小吃/.test(name) && !/甜品|豆花|冰|芋頭/.test(name)) return "小吃";
  if (/早點|早餐|早午餐|早晚餐|找餐|遲早|豆漿|油條|漢堡|Burger|三明治|吐司|捲餅|餅小鋪|餅小舖|披薩|Pizza|摩斯|麥當勞|肯德基|Subway|美而美|美佳美|麥味登|My Warm Day/i.test(name) || /breakfast|burger|sandwich|pizza/.test(cuisine)) return "早午餐/速食";
  if (/鬆餅|豆花|甜品|甜點|蛋糕|Donut|挫冰|剉冰|雪花冰|霜淇淋|冰淇淋|芋頭|情人果|拔絲地瓜|紅豆餅|麻糬|古早味/i.test(name) && !/古早味小吃|古早味炭烤|古早油飯/.test(name)) return "甜品/冰品";
  if (/燒烤|炭烤|碳烤|烤肉|燒肉|烤堂|愛烤|串燒|居酒屋|滷味|魯味|滷獲|麻辣燙|鹽酥雞|鹹酥雞|鹹水雞|鹽水雞|炸雞|起家雞|繼光香香雞|炸老大|梅香雞|現烤魷魚|啤酒屋|宵夜/.test(name) || /barbecue|bbq/.test(cuisine)) return "炭烤/宵夜";
  if (/川菜|川川|熱炒|快炒|台菜|海鮮|合菜|鵝肉|沙茶羊肉|台G店|喜宴|婚宴|中餐廳|炒牛肉|海風餐廳|海宴/.test(name)) return "熱炒/台菜";
  if (/日式|日本料理|和風|和食|壽司|爭鮮|勝博殿|福勝亭|韓式|韓國|韓定食|泰式|泰國|越南|河粉|美式|洋食|義式|義大利|義料|義麵|Pasta|托斯卡尼尼|老墨|英國奶奶|阿里郎|Arirang|La Villa|Le villa|水灣餐廳|大阪城/i.test(name) || /japanese|korean|thai|vietnamese|italian|american|mexican|french|indian|sushi|pasta/.test(cuisine)) return "異國/日式";
  if (/便當|自助餐|(?<!藥燉)排骨|雞腿|快餐|飯包|池上|悟饕|滷肉飯|魯肉飯|雞肉飯|油飯|碗粿|丼|咖哩|Curry|炒飯|定食|食堂|飯館|飯店|吉野家|すき家|鬍鬚張|椒麻雞|池王冠|吃飯大學|呷七碗|美食廣場|虎呷飯|呷子園/i.test(name) || /curry|bento/.test(cuisine)) return "便當/簡餐";
  if (amenity === "bubble_tea" || /bubble_tea|tea|coffee/.test(cuisine) || /茶旅|茶館|綠蓋茶|山山來茶|茶食器|白霧時光|飲料|手搖|咖啡|星巴克|CoCo|50嵐|可不可|清心|迷客夏|路易莎|多那之|Coffee|Cafe|Café|紅茶|綠茶|豆乳|丘山雨林/i.test(name)) return "飲料/咖啡";
  if (amenity === "ice_cream" || /ice_cream|dessert|donut|cake|bakery/.test(cuisine)) return "甜品/冰品";
  if (/noodle|ramen|dumpling/.test(cuisine)) return "麵食/水餃";
  if (/fast_food/.test(cuisine) || amenity === "fast_food") return "早午餐/速食";
  if (amenity === "cafe") return "飲料/咖啡";
  if (/餐坊|餐館|美食館|好吃館|美食之家|廚房|小食坊|小廚子|食坊|餐廳|好食|Mydeli/i.test(name)) return "便當/簡餐";
  return "其他";
}

function mapTags(tags) {
  const out = [];
  if (
    tags["diet:vegetarian"] === "yes" ||
    tags["diet:vegetarian"] === "only" ||
    tags["diet:vegan"] === "yes" ||
    tags["diet:vegan"] === "only" ||
    /素食|蔬食/.test(tags.name || "")
  ) {
    out.push("素食可");
  }
  if (tags["diet:lactose_free"] === "yes" || tags["diet:vegan"] === "only") {
    out.push("無奶製品");
  }
  const oh = String(tags.opening_hours || "");
  if (/22:|23:|00:|01:|02:|24\/7/.test(oh) || /宵夜|串燒|居酒屋|鹽酥雞|永和豆漿/.test(tags.name || "")) {
    out.push("宵夜");
  }
  return out;
}

async function main() {
  const query = `[out:json][timeout:45];(node["amenity"~"^(restaurant|fast_food|cafe|ice_cream|food_court|bubble_tea)$"](around:${RADIUS_M},${TKU_LAT},${TKU_LNG});way["amenity"~"^(restaurant|fast_food|cafe|ice_cream|food_court|bubble_tea)$"](around:${RADIUS_M},${TKU_LAT},${TKU_LNG}););out center tags;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "tku-food-map/1.0 (https://github.com/411332055/tku-food-map)",
    },
    body: "data=" + encodeURIComponent(query),
  });
  if (!res.ok) throw new Error(`Overpass HTTP ${res.status}`);
  const data = await res.json();

  const byKey = new Map();
  for (const el of data.elements || []) {
    const t = el.tags || {};
    const name = String(t.name || "").trim();
    if (!name || name.length > 30) continue;
    if (/搬遷|歇業|停業|倒閉/.test(name)) continue;
    const lat = Number(el.lat ?? el.center?.lat);
    const lng = Number(el.lon ?? el.center?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const distM = haversineM(TKU_LAT, TKU_LNG, lat, lng);
    if (distM > RADIUS_M) continue;

    const street = String(t["addr:street"] || "").trim();
    const rawHouse = String(t["addr:housenumber"] || "").trim();
    const house = rawHouse && /[0-9]$/.test(rawHouse) ? `${rawHouse}號` : rawHouse;
    const addr = street ? `${street}${house}` : "";
    const area = assignArea(street, lat, lng);
    const openingHours = String(t.opening_hours || "").trim();

    const noteParts = [];
    if (addr) noteParts.push(addr);
    noteParts.push(`距校約 ${distM}m`);
    if (openingHours) noteParts.push(`營業 ${openingHours.slice(0, 32)}`);

    const rec = {
      id: `osm${el.type[0]}${el.id}`,
      name,
      area,
      type: mapType(t),
      price: "",
      tags: mapTags(t),
      note: noteParts.join(" · ").slice(0, 80),
      addr,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      distM,
      src: "OpenStreetMap",
      seed: true,
      rating: 0,
      t: 0,
    };

    const key = `${name.toLowerCase()}::${area}`;
    const prev = byKey.get(key);
    if (!prev || (rec.addr && !prev.addr) || (rec.distM < prev.distM && Boolean(rec.addr) === Boolean(prev.addr))) {
      byKey.set(key, rec);
    }
  }

  // Sort by distance from TKU campus; prioritize entries with real addresses
  const rawAll = Array.from(byKey.values()).sort((a, b) => {
    const aNear = a.distM <= 1200 ? 0 : 1;
    const bNear = b.distM <= 1200 ? 0 : 1;
    if (aNear !== bNear) return aNear - bNear;
    const aAddr = a.addr ? 0 : 1;
    const bAddr = b.addr ? 0 : 1;
    if (aAddr !== bAddr) return aAddr - bAddr;
    return a.distM - b.distM;
  });

  const overrides = loadVerifiedOverrides();
  const all = applyOverrides(rawAll, overrides);

  const summary = {};
  for (const r of all) summary[r.area] = (summary[r.area] || 0) + 1;
  console.log("TOTAL_CLEAN:", all.length);
  console.log("BY_AREA:", summary);
  console.log("WITH_ADDR:", all.filter((x) => x.addr).length);
  console.log("PRICED:", all.filter((x) => x.price).length);

  const outJs = `// Generated from OpenStreetMap Overpass API ((c) OpenStreetMap contributors, ODbL)\n// Verified overrides applied from data/verified-overrides.json\nexport const DATA_META = ${JSON.stringify(
    {
      source: "OpenStreetMap",
      license: "ODbL",
      center: [TKU_LAT, TKU_LNG],
      radiusM: RADIUS_M,
      fetchedAt: new Date().toISOString().slice(0, 10),
      verifiedAt: overrides.verifiedAt,
      count: all.length,
      pricedCount: all.filter((x) => Boolean(x.price)).length,
    },
    null,
    2
  )};\n\nexport const SEED = ${JSON.stringify(all, null, 2)};\n`;

  fs.writeFileSync(path.join(ROOT, "js", "shops-data.js"), outJs, "utf8");
  console.log("WROTE js/shops-data.js");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
