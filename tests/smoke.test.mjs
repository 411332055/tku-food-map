import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  SEED,
  TYPE_LIST,
  allShops,
  buildMapsUrl,
  esc,
  filterShops,
  validateImportPayload,
} from "../core.js";
import { TYPE_ICONS, UI_ICONS, getTypeIcon, getUiIcon } from "../icons.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("static assets and relative ./ paths for GitHub Pages", () => {
  for (const rel of [
    "index.html",
    "styles.css",
    "icons.js",
    "core.js",
    "app.js",
    "icon.svg",
    "manifest.webmanifest",
    "qr.png",
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing ${rel}`);
  }

  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(/ (href|src)="\/(?!\/)/.test(html), false, "Found root-relative asset path in index.html");
  assert.match(html, /href="\.\/icon\.svg"/);
  assert.match(html, /href="\.\/manifest\.webmanifest"/);

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.icons[0].src, "./icon.svg");

  const iconSvg = fs.readFileSync(path.join(ROOT, "icon.svg"), "utf8");
  assert.match(iconSvg, /<svg[\s\S]*viewBox="/);
});

test("zero emojis across UI and source modules", () => {
  const emojiRe = /\p{Extended_Pictographic}/u;
  for (const rel of ["index.html", "styles.css", "icons.js", "core.js", "app.js"]) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(emojiRe.test(content), false, `Found emoji in ${rel}`);
  }
});

test("all 11 food categories and UI icons have valid SVGs", () => {
  assert.equal(TYPE_LIST.length, 11);
  for (const t of TYPE_LIST) {
    assert.ok(TYPE_ICONS[t], `Missing icon for ${t}`);
    assert.match(getTypeIcon(t), /^<svg[\s\S]*<\/svg>$/);
  }
  assert.match(getTypeIcon("不存在的分類"), /^<svg[\s\S]*<\/svg>$/);

  for (const k of Object.keys(UI_ICONS)) {
    assert.match(getUiIcon(k), /^<svg[\s\S]*<\/svg>$/);
  }
});

test("escaping and Google Maps URL builder", () => {
  assert.equal(esc(`<script>"a"&'b'</script>`), "&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;");
  const url = buildMapsUrl("大吉祥&臭豆腐?", "dxc");
  assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  assert.equal(url.includes("&臭豆腐"), false);
});

test("seed expansion (2km TKU area) and filterShops", () => {
  assert.ok(SEED.length >= 30);
  const shops = allShops({ mine: [], ratings: { seed0: 5 }, hidden: ["seed1"] });
  assert.equal(shops.some((s) => s.id === "seed1"), false);
  assert.equal(shops.find((s) => s.id === "seed0")?.rating, 5);

  const byQuery = filterShops(shops, { query: "  臭豆腐 " });
  assert.ok(byQuery.some((s) => s.name === "大吉祥香豆腐"));
});

test("validateImportPayload enforces strict schema and rejects bad data", () => {
  assert.equal(validateImportPayload("not json").ok, false);
  assert.equal(validateImportPayload("[]").ok, false);
  assert.equal(validateImportPayload('{"mine":[{"name":"A","area":"bad","type":"小吃"}]}').ok, false);

  const valid = validateImportPayload(
    JSON.stringify({
      mine: [{ id: "m1", name: "測試店家", area: "dxc", type: "小吃", price: "平價", tags: ["宵夜"], note: "好吃", rating: 4 }],
      ratings: { seed0: 5, __proto__: 99, invalidKey: 3 },
      hidden: ["seed2", "bad-id"],
    })
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.mine.length, 1);
    assert.deepEqual(valid.data.ratings, { seed0: 5 });
    assert.deepEqual(valid.data.hidden, ["seed2"]);
  }
});

test("editorial layout, reduced-motion, and decorative SVG accessibility", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "styles.css"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");

  assert.match(html, /id="areaPills"/);
  assert.match(html, /class="atlas-grid"/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /transform-box:\s*fill-box/);
  assert.match(css, /100dvh/);
  assert.match(css, /align-items:\s*start/);
  assert.match(css, /grid-column:\s*1\s*\/\s*-1/);
  assert.match(appJs, /<g aria-hidden="true" pointer-events="none">/);
  assert.match(appJs, /mapEl\.contains\(document\.activeElement\)/);
  for (const k of Object.keys(TYPE_ICONS)) {
    assert.match(TYPE_ICONS[k], /aria-hidden="true"/);
  }
  for (const k of Object.keys(UI_ICONS)) {
    assert.match(UI_ICONS[k], /aria-hidden="true"/);
  }
});
