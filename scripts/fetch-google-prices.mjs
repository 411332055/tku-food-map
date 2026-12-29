// Optional: enrich js/shops-data.js with official Google Maps Places API (New) prices.
// Requires GOOGLE_MAPS_API_KEY env var (NEVER commit API keys to Git).
// Usage: $env:GOOGLE_MAPS_API_KEY="..."; node scripts/fetch-google-prices.mjs

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DATA_META, SEED } from "../js/shops-data.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API_KEY = process.env.GOOGLE_MAPS_API_KEY?.trim();

if (!API_KEY) {
  console.error("Missing GOOGLE_MAPS_API_KEY environment variable.");
  process.exit(1);
}

const LEVEL_MAP = {
  PRICE_LEVEL_FREE: "平價",
  PRICE_LEVEL_INEXPENSIVE: "平價",
  PRICE_LEVEL_MODERATE: "中等",
  PRICE_LEVEL_EXPENSIVE: "偏高",
  PRICE_LEVEL_VERY_EXPENSIVE: "偏高",
};

async function lookupPlace(shop) {
  const query = `${shop.name} ${shop.addr ? "新北市淡水區" + shop.addr : "新北市淡水區"}`;
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": API_KEY,
      "X-Goog-FieldMask": "places.priceLevel,places.priceRange,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: "zh-TW",
      maxResultCount: 1,
      locationBias: {
        circle: {
          center: { latitude: shop.lat, longitude: shop.lng },
          radius: 150.0,
        },
      },
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.places?.[0] ?? null;
}

async function main() {
  let updated = 0;
  const out = [];
  for (const s of SEED) {
    const place = await lookupPlace(s);
    if (place?.priceLevel && LEVEL_MAP[place.priceLevel]) {
      const next = { ...s, price: LEVEL_MAP[place.priceLevel] };
      if (place.rating) next.googleRating = place.rating;
      out.push(next);
      updated++;
    } else {
      out.push(s);
    }
    await new Promise((r) => setTimeout(r, 120));
  }

  const meta = { ...DATA_META, googlePricesUpdatedAt: new Date().toISOString().slice(0, 10), pricedCount: updated };
  const js = `// Generated from OpenStreetMap Overpass API ((c) OpenStreetMap contributors, ODbL)\nexport const DATA_META = ${JSON.stringify(meta, null, 2)};\n\nexport const SEED = ${JSON.stringify(out, null, 2)};\n`;
  fs.writeFileSync(path.join(ROOT, "js", "shops-data.js"), js, "utf8");
  console.log(`Updated prices for ${updated}/${out.length} shops.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
