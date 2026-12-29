import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  AREAS,
  SEED,
  TYPE_LIST,
  allShops,
  buildMapsUrl,
  esc,
  filterShops,
  filtersToSearchParams,
  findShopById,
  newShopId,
  parseFiltersFromSearch,
  safeReturnUrl,
  validateImportPayload,
} from "../js/core.js";
import { TYPE_ICONS, UI_ICONS, getTypeIcon, getUiIcon } from "../js/icons.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HTML_PAGES = ["index.html", "map.html", "draw.html", "add.html", "shop.html"];
const JS_FILES = [
  "js/shops-data.js",
  "js/core.js",
  "js/icons.js",
  "js/store.js",
  "js/layout.js",
  "js/pages/explore.js",
  "js/pages/map.js",
  "js/pages/draw.js",
  "js/pages/add.js",
  "js/pages/shop.js",
];

test("MPA file structure exists and obsolete SPA files removed", () => {
  for (const rel of [...HTML_PAGES, "css/app.css", ...JS_FILES, "icon.svg", "manifest.webmanifest", "qr.png"]) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing ${rel}`);
  }
  for (const old of ["styles.css", "app.js", "core.js", "icons.js"]) {
    assert.equal(fs.existsSync(path.join(ROOT, old)), false, `Obsolete file still exists: ${old}`);
  }
});

test("all 5 HTML pages use ./ relative paths, viewport-fit=cover, inline theme script, and unified ?v=8", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.icons[0].src, "./icon.svg");

  for (const page of HTML_PAGES) {
    const html = fs.readFileSync(path.join(ROOT, page), "utf8");
    assert.equal(/(?:href|src)\s*=\s*["']\/(?!\/)/.test(html), false, `Root-relative path in ${page}`);
    assert.match(html, /viewport-fit=cover/, `Missing viewport-fit=cover in ${page}`);
    assert.ok(
      html.indexOf("tku-food-map-theme") < html.indexOf("./css/app.css"),
      `Theme script must precede CSS in ${page}`
    );
    assert.match(html, /content="#e05a33"/, `theme-color mismatch in ${page}`);
    assert.match(html, /css\/app\.css\?v=8/, `Missing ?v=8 on CSS in ${page}`);
    assert.match(html, /type="module" src="\.\/js\/pages\/[a-z]+\.js\?v=8"/, `Missing ?v=8 module script in ${page}`);

    // Verify no duplicate IDs inside each page
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(ids.length, new Set(ids).size, `Duplicate ID in ${page}`);
  }

  for (const rel of JS_FILES) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const m of code.matchAll(/from\s+["'](\.[^"']+)["']/g)) {
      const spec = m[1];
      assert.match(spec, /\?v=8$/, `Import missing ?v=8 in ${rel}: ${spec}`);
      const target = path.resolve(path.dirname(path.join(ROOT, rel)), spec.split("?")[0]);
      assert.equal(fs.existsSync(target), true, `Broken import in ${rel}: ${spec}`);
    }
  }
});

test("zero emojis across HTML, CSS, and JS modules", () => {
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of [...HTML_PAGES, "css/app.css", ...JS_FILES]) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(emojiRe.test(content), false, `Found emoji in ${rel}`);
  }
});

test("all 14 food icons and UI icons have aria-hidden SVGs", () => {
  assert.equal(TYPE_LIST.length, 14);
  for (const t of TYPE_LIST) {
    assert.match(getTypeIcon(t), /^<svg[\s\S]*aria-hidden="true"[\s\S]*<\/svg>$/);
  }
  for (const k of Object.keys(UI_ICONS)) {
    assert.match(getUiIcon(k), /^<svg[\s\S]*aria-hidden="true"[\s\S]*<\/svg>$/);
  }
});

test("core logic: escaping, URL filters, safeReturnUrl, IDs, coordinates, shop lookup", () => {
  assert.equal(esc(`<>"'&`), "&lt;&gt;&quot;&#39;&amp;");
  assert.match(buildMapsUrl("大吉祥&豆腐?", "dxc"), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  assert.match(newShopId(), /^m[0-9A-Za-z_-]{1,32}$/);

  for (const a of AREAS) {
    assert.ok(a.lat >= 25.15 && a.lat <= 25.20, `lat out of bounds: ${a.id}`);
    assert.ok(a.lng >= 121.42 && a.lng <= 121.48, `lng out of bounds: ${a.id}`);
  }

  const parsed = parseFiltersFromSearch("?area=dxc&price=平價&tags=宵夜,素食可,bad&q=%20臭豆腐%20&sort=rating");
  assert.deepEqual(parsed, {
    area: "dxc",
    type: "",
    price: "平價",
    tags: ["宵夜", "素食可"],
    query: "臭豆腐",
    sort: "rating",
  });
  const roundTrip = parseFiltersFromSearch(`?${filtersToSearchParams(parsed).toString()}`);
  assert.deepEqual(roundTrip, parsed);

  assert.equal(safeReturnUrl("javascript:alert(1)"), "./index.html");
  assert.equal(safeReturnUrl("//evil.com/x"), "./index.html");
  assert.equal(safeReturnUrl("./map.html?area=dxc"), "./map.html?area=dxc");

  const st = {
    mine: [{ id: "m1", name: "MyShop", area: "dxc", type: "小吃", rating: 5, seed: false }],
    ratings: { [SEED[0].id]: 4 },
    hidden: [SEED[1].id],
  };
  assert.equal(findShopById(st, SEED[0].id).status, "found");
  assert.equal(findShopById(st, SEED[1].id).status, "hidden");
  assert.equal(findShopById(st, "nope").status, "missing");
  assert.ok(SEED.length >= 200, `Expected real OSM dataset (>=200), got ${SEED.length}`);
  const validAreas = new Set(AREAS.map((a) => a.id));
  const validTypes = new Set(TYPE_LIST);
  let otherCount = 0;
  for (const s of SEED) {
    assert.ok(s.name && s.name.trim().length > 0);
    assert.equal(/搬遷|歇業|停業|倒閉/.test(s.name), false, `Closed/moved shop leaked: ${s.name}`);
    assert.ok(validAreas.has(s.area), `Invalid area: ${s.area}`);
    assert.ok(validTypes.has(s.type), `Invalid type: ${s.type}`);
    assert.ok(s.distM <= 2000, `Out of 2km range: ${s.name} (${s.distM}m)`);
    assert.match(buildMapsUrl(s.name, s.area, s.addr || ""), /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
    if (s.type === "其他") otherCount++;
  }
  assert.ok(otherCount <= 25, `Too many uncategorized shops: ${otherCount}`);
  assert.ok(filterShops(allShops(st), { query: "小李川菜" }).length >= 1);
});

test("validateImportPayload enforces strict schema", () => {
  assert.equal(validateImportPayload("[]").ok, false);
  assert.equal(validateImportPayload('{"mine":[{"name":"A","area":"bad","type":"小吃"}]}').ok, false);
  const res = validateImportPayload(
    JSON.stringify({
      mine: [{ id: "m1", name: "測試", area: "dxc", type: "小吃", tags: ["宵夜"], rating: 4 }],
      ratings: { seed0: 5, osmn123456: 4, __proto__: 99 },
      hidden: ["seed2", "osmn789", "bad id!"],
    })
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.mine.length, 1);
    assert.deepEqual(res.data.ratings, { seed0: 5, osmn123456: 4 });
    assert.deepEqual(res.data.hidden, ["seed2", "osmn789"]);
  }
});

test("CSS safety and JS lifecycle hooks", () => {
  const css = fs.readFileSync(path.join(ROOT, "css/app.css"), "utf8");
  assert.match(css, /env\(safe-area-inset-bottom/);
  assert.match(css, /100dvh/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /overscroll-behavior:\s*contain/);
  assert.match(css, /isolation:\s*isolate/);

  const storeJs = fs.readFileSync(path.join(ROOT, "js/store.js"), "utf8");
  assert.match(storeJs, /addEventListener\("storage"/);

  const exploreJs = fs.readFileSync(path.join(ROOT, "js/pages/explore.js"), "utf8");
  assert.match(exploreJs, /showModal\(\)/);
  assert.match(exploreJs, /isComposing/);
  assert.match(exploreJs, /pageshow/);

  const mapJs = fs.readFileSync(path.join(ROOT, "js/pages/map.js"), "utf8");
  assert.match(mapJs, /"text-font":\s*\["Noto Sans Regular"\]/);
  assert.match(mapJs, /bindMapInteractions\(\)/);

  const mapHtml = fs.readFileSync(path.join(ROOT, "map.html"), "utf8");
  assert.match(mapHtml, /unpkg\.com\/maplibre-gl@5\.1\.0\/dist\/maplibre-gl\.css/);
  assert.match(mapHtml, /unpkg\.com\/maplibre-gl@5\.1\.0\/dist\/maplibre-gl\.js/);
  assert.match(mapHtml, /integrity="sha384-[A-Za-z0-9+/=]+"/);
  assert.match(mapHtml, /crossorigin="anonymous"/);
});
