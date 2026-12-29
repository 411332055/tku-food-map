import {
  areaName,
  badgeToneClass,
  buildMapsUrl,
  esc,
  findShopById,
  safeReturnUrl,
} from "../core.js?v=9";
import { getTypeIcon, getUiIcon } from "../icons.js?v=9";
import { initLayout } from "../layout.js?v=9";
import { loadStore, mutateStore, subscribeStore } from "../store.js?v=9";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shopId = params.get("id") || "";
const backHref = safeReturnUrl(params.get("from"));

function renderStars(n) {
  let h = "";
  for (let i = 1; i <= 5; i++) {
    h += `<button type="button" data-n="${i}" aria-label="評為 ${i} 顆星">${getUiIcon(i <= n ? "starFilled" : "starOutline")}</button>`;
  }
  return `<div class="stars" id="detailStars">${h}</div>`;
}

function render() {
  const { status, shop } = findShopById(loadStore(), shopId);
  const content = $("detailContent");

  if (status === "missing" || !shop) {
    content.innerHTML = `
      <div class="card empty">
        ${getUiIcon("empty")}
        <div>找不到這間店家（可能是連結失效，或該自訂店家只存在原本的裝置）。</div>
        <a class="btn btn-primary" href="${esc(backHref)}">返回探索</a>
      </div>`;
    return;
  }

  document.title = `${shop.name} — 淡江美食地圖`;
  const mapsUrl = buildMapsUrl(shop.name, shop.area, shop.addr || "");
  const isLocalOnly = !shop.seed;
  const srcLabel = shop.seed ? shop.src || "OpenStreetMap" : "僅儲存在此裝置";

  const hiddenBanner =
    status === "hidden"
      ? `<div class="warn-banner"><span>你目前已隱藏這間內建店家。</span><button id="restoreOneBtn" type="button" class="btn btn-soft">恢復顯示</button></div>`
      : "";

  content.innerHTML = `
    ${hiddenBanner}
    <div class="card">
      <div class="detail-hero">
        <div class="badge ${badgeToneClass(shop.type)}">${getTypeIcon(shop.type)}</div>
        <div style="flex:1;min-width:0">
          <h1>${esc(shop.name)}</h1>
          <div class="meta">${esc(areaName(shop.area))} · ${esc(shop.type)}${shop.price ? " · " + esc(shop.price) : ""}</div>
        </div>
      </div>

      <div class="tags">
        ${(shop.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
        <span class="tag src">${esc(srcLabel)}</span>
      </div>

      ${shop.note ? `<div class="detail-note">${esc(shop.note)}</div>` : `<div class="muted" style="margin:12px 0">尚未填寫備註。</div>`}

      <div style="display:grid;gap:10px;padding-top:10px;border-top:1px solid var(--line)">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <span class="muted">我的評分</span>
          ${renderStars(shop.rating)}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="muted">參考價位</span>
          <div id="detailPriceChips" class="chips" role="group" aria-label="設定參考價位">
            ${["", "平價", "中等", "偏高"]
              .map((v) => {
                const label = v || "未標記";
                const on = (shop.price || "") === v;
                return `<button type="button" class="chip${on ? " on" : ""}" data-price="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
              })
              .join("")}
          </div>
        </div>
        <div class="muted" style="font-size:11.5px">${
          shop.price
            ? `${esc(shop.priceNote ? `參考價：${shop.priceNote}` : `已標記為「${shop.price}」`)}${shop.priceSource ? ` · 來源：${esc(shop.priceSource)}` : ""}（仍以現場菜單為準）。`
            : "尚未取得公開價位資料（不預估未查證價格），點下方「Google 地圖」查看後可一鍵記錄。"
        }</div>
      </div>

      <div class="detail-actions">
        <a class="btn btn-pine" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>Google 地圖導航</span></a>
        <button id="shareBtn" type="button" class="btn">${getUiIcon("share")}<span>${isLocalOnly ? "複製店家資訊" : "複製連結"}</span></button>
        <button id="toggleHideBtn" type="button" class="btn btn-danger">${shop.seed ? (status === "hidden" ? "已隱藏" : "隱藏店家") : "刪除店家"}</button>
      </div>
      <div id="detailMsg" class="ok" style="margin-top:8px"></div>
    </div>`;

  const restoreBtn = $("restoreOneBtn");
  if (restoreBtn) {
    restoreBtn.addEventListener("click", () => {
      mutateStore((s) => {
        s.hidden = s.hidden.filter((h) => h !== shop.id);
      });
    });
  }

  $("detailPriceChips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-price]");
    if (!chip) return;
    const val = chip.dataset.price || "";
    mutateStore((s) => {
      const mine = s.mine.find((m) => m.id === shop.id);
      if (mine) mine.price = val;
      else {
        if (!s.prices) s.prices = {};
        if (val) s.prices[shop.id] = val;
        else delete s.prices[shop.id];
      }
    });
  });

  $("detailStars").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-n]");
    if (!btn) return;
    const n = Number(btn.dataset.n);
    mutateStore((s) => {
      const mine = s.mine.find((m) => m.id === shop.id);
      if (mine) {
        mine.rating = mine.rating === n ? 0 : n;
      } else {
        const cur = Number(s.ratings[shop.id]) || 0;
        s.ratings[shop.id] = cur === n ? 0 : n;
      }
    });
  });

  $("shareBtn").addEventListener("click", async () => {
    const text = isLocalOnly
      ? `${shop.name}（${areaName(shop.area)} · ${shop.type}）${shop.note ? " — " + shop.note : ""}`
      : `${location.origin}${location.pathname}?id=${encodeURIComponent(shop.id)}`;
    try {
      await navigator.clipboard?.writeText(text);
      $("detailMsg").textContent = isLocalOnly ? "已複製店家純文字資訊（此店僅存於本機）。" : "已複製店家頁面連結！";
    } catch {
      $("detailMsg").textContent = text;
    }
  });

  $("toggleHideBtn").addEventListener("click", () => {
    if (shop.seed) {
      if (status === "hidden") return;
      mutateStore((s) => {
        if (!s.hidden.includes(shop.id)) s.hidden.push(shop.id);
      });
    } else {
      mutateStore((s) => {
        s.mine = s.mine.filter((m) => m.id !== shop.id);
      });
      location.href = backHref;
    }
  });
}

function init() {
  initLayout("index");
  $("backBtn").innerHTML = `${getUiIcon("back")}<span>返回</span>`;
  $("backBtn").setAttribute("href", backHref);
  $("backBtn").addEventListener("click", (e) => {
    try {
      if (document.referrer && new URL(document.referrer).origin === location.origin) {
        e.preventDefault();
        history.back();
      }
    } catch {
      // Fallback to href
    }
  });

  render();
  subscribeStore(render);
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) render();
  });
}

init();
