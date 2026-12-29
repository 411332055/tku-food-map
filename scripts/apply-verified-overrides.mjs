import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OVERRIDES_PATH = path.join(ROOT, "data", "verified-overrides.json");
const DATA_PATH = path.join(ROOT, "js", "shops-data.js");

export function loadVerifiedOverrides() {
  return JSON.parse(fs.readFileSync(OVERRIDES_PATH, "utf8"));
}

export function applyOverrides(shops, overrides) {
  const excludedIds = new Set((overrides.exclude || []).map((e) => e.id));
  const typeMap = overrides.types || {};
  const extraTags = overrides.extraTags || {};
  const noteAppends = overrides.noteAppends || {};
  const priceMap = overrides.prices || {};
  const chainPrices = (overrides.chainPrices || []).map((c) => ({
    re: new RegExp(c.pattern),
    price: c.price,
    priceNote: c.priceNote,
  }));

  const out = [];
  for (const raw of shops) {
    if (excludedIds.has(raw.id)) continue;
    const rec = { ...raw };

    if (Object.prototype.hasOwnProperty.call(typeMap, rec.id)) {
      rec.type = typeMap[rec.id];
    }

    if (Array.isArray(extraTags[rec.id])) {
      rec.tags = Array.from(new Set([...(rec.tags || []), ...extraTags[rec.id]]));
    }

    if (noteAppends[rec.id]) {
      const add = noteAppends[rec.id];
      const baseNote = String(rec.note || "");
      if (!baseNote.includes(add)) {
        rec.note = (baseNote ? `${baseNote} · ${add}` : add).slice(0, 110);
      }
    }

    // Clear stale price metadata before re-applying verified source
    rec.price = "";
    delete rec.priceNote;
    delete rec.priceSource;

    const exactPrice = priceMap[rec.id];
    if (exactPrice && exactPrice.price) {
      rec.price = exactPrice.price;
      if (exactPrice.priceNote) rec.priceNote = exactPrice.priceNote;
      rec.priceSource = "公開食記／官方菜單";
    } else {
      const matched = chainPrices.find((c) => c.re.test(rec.name));
      if (matched) {
        rec.price = matched.price;
        if (matched.priceNote) rec.priceNote = matched.priceNote;
        rec.priceSource = "官方／連鎖參考價";
      }
    }

    out.push(rec);
  }
  return out;
}

function main() {
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  const metaMatch = raw.match(/export const DATA_META = (\{[\s\S]*?\});/);
  const seedMarker = "export const SEED = ";
  const seedIdx = raw.indexOf(seedMarker);
  if (!metaMatch || seedIdx < 0) {
    throw new Error("Could not parse js/shops-data.js");
  }
  const meta = JSON.parse(metaMatch[1]);
  const seed = JSON.parse(raw.slice(seedIdx + seedMarker.length).trim().replace(/;$/, ""));
  const overrides = loadVerifiedOverrides();
  const next = applyOverrides(seed, overrides);

  const byType = {};
  const byPrice = { "平價": 0, "中等": 0, "偏高": 0, "(待補)": 0 };
  for (const s of next) {
    byType[s.type] = (byType[s.type] || 0) + 1;
    const pk = s.price || "(待補)";
    byPrice[pk] = (byPrice[pk] || 0) + 1;
  }

  const nextMeta = {
    ...meta,
    count: next.length,
    verifiedAt: overrides.verifiedAt,
    pricedCount: next.filter((x) => Boolean(x.price)).length,
  };

  const outJs = `// Generated from OpenStreetMap Overpass API ((c) OpenStreetMap contributors, ODbL)\n// Verified overrides applied from data/verified-overrides.json\nexport const DATA_META = ${JSON.stringify(
    nextMeta,
    null,
    2
  )};\n\nexport const SEED = ${JSON.stringify(next, null, 2)};\n`;

  fs.writeFileSync(DATA_PATH, outJs, "utf8");
  console.log("BEFORE:", seed.length, "AFTER:", next.length);
  console.log("BY_TYPE:", byType);
  console.log("BY_PRICE:", byPrice);
}

const isCli =
  process.argv[1] &&
  fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url));
if (isCli) main();
