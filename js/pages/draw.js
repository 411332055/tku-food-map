import {
  AREAS,
  allShops,
  areaName,
  badgeToneClass,
  buildMapsUrl,
  esc,
  filterShops,
  filtersToSearchParams,
  parseFiltersFromSearch,
} from "../core.js?v=9";
import { getTypeIcon, getUiIcon } from "../icons.js?v=9";
import { initLayout, prefersReducedMotion, syncNavFilterLinks } from "../layout.js?v=9";
import { loadStore, subscribeStore } from "../store.js?v=9";

const $ = (id) => document.getElementById(id);

let filters = parseFiltersFromSearch(location.search);
let spinTimerId = null;
let isSpinning = false;

function stopSpin() {
  if (spinTimerId !== null) {
    clearInterval(spinTimerId);
    spinTimerId = null;
  }
  isSpinning = false;
  const btn = $("drawBtn");
  if (btn) {
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
  }
}

function getPool() {
  return filterShops(allShops(loadStore()), filters);
}

function updatePriceOptions() {
  const areaPool = filterShops(allShops(loadStore()), { ...filters, price: "" });
  const counts = { "": areaPool.length, "平價": 0, "中等": 0, "偏高": 0 };
  for (const s of areaPool) {
    if (s.price && counts[s.price] !== undefined) counts[s.price] += 1;
  }
  const sel = $("dPrice");
  sel.innerHTML = [
    ["", `不限（${counts[""]} 間）`],
    ["平價", `平價（${counts["平價"]} 間）`],
    ["中等", `中等（${counts["中等"]} 間）`],
    ["偏高", `偏高（${counts["偏高"]} 間）`],
  ]
    .map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`)
    .join("");
  sel.value = filters.price;
}

function renderIdle() {
  updatePriceOptions();
  const pool = getPool();
  $("drawCount").textContent = `目前有 ${pool.length} 間候選店家`;
  $("drawBtn").disabled = pool.length === 0;
  const box = $("resultBox");
  if (!pool.length) {
    const isPriceEmpty = Boolean(filters.price);
    box.innerHTML =
      `<div class="result-badge">${getUiIcon("empty").replace('class="ico"', 'class="ico ico-xl"')}</div>` +
      `<div class="muted" style="max-width:340px">${
        isPriceEmpty
          ? `目前沒有標記為「${esc(filters.price)}」的店家（OpenStreetMap 不含台灣菜單價位，可至店家詳情頁手動補標，或改抽全部店家）。`
          : "目前沒有符合條件的店家，請放寬區域或價位。"
      }</div>` +
      (isPriceEmpty
        ? `<button id="drawResetPriceBtn" type="button" class="btn btn-soft" style="margin-top:8px">改抽不限價位</button>`
        : "");
    const resetBtn = $("drawResetPriceBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        filters.price = "";
        syncUrlAndUI();
        renderIdle();
      });
    }
    return;
  }
  box.innerHTML = `<div class="result-badge">${getUiIcon("dice").replace('class="ico"', 'class="ico ico-xl"')}</div><div class="muted">按下按鈕隨機幫你決定下一餐</div>`;
}

function renderPick(x) {
  const qs = filtersToSearchParams(filters).toString();
  const fromParam = encodeURIComponent(qs ? `./draw.html?${qs}` : "./draw.html");
  const mapsUrl = buildMapsUrl(x.name, x.area, x.addr || "");
  const priceText = x.price ? (x.priceNote ? `${x.price}（${x.priceNote}）` : x.price) : "價位待補";
  $("resultBox").innerHTML = `
    <div class="result-badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type).replace('class="ico"', 'class="ico ico-xl"')}</div>
    <h2>${esc(x.name)}</h2>
    <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)} · ${esc(priceText)}</div>
    ${x.note ? `<div class="muted" style="max-width:420px;margin-top:4px">${esc(x.note)}</div>` : ""}
    <div class="draw-actions">
      <a class="btn btn-soft" href="./shop.html?id=${encodeURIComponent(x.id)}&from=${fromParam}">看詳情／標價位</a>
      <a class="btn btn-pine" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>Google 地圖</span></a>
    </div>`;
}

function syncUrlAndUI() {
  const qs = filtersToSearchParams(filters).toString();
  history.replaceState(null, "", qs ? `${location.pathname}?${qs}` : location.pathname);
  syncNavFilterLinks(filters);
  $("dArea").value = filters.area;
  $("dPrice").value = filters.price;
}

function init() {
  initLayout("draw");
  $("drawBtn").innerHTML = `${getUiIcon("dice")}<span>幫我選一間</span>`;
  $("dArea").innerHTML =
    `<option value="">全部區域</option>` +
    AREAS.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("");

  syncUrlAndUI();
  renderIdle();

  ["dArea", "dPrice"].forEach((id) => {
    $(id).addEventListener("change", () => {
      stopSpin();
      filters.area = $("dArea").value;
      filters.price = $("dPrice").value;
      syncUrlAndUI();
      renderIdle();
    });
  });

  $("drawBtn").addEventListener("click", () => {
    const pool = getPool();
    if (!pool.length) {
      renderIdle();
      return;
    }
    if (pool.length === 1 || prefersReducedMotion()) {
      renderPick(pool[Math.floor(Math.random() * pool.length)]);
      return;
    }
    stopSpin();
    isSpinning = true;
    const btn = $("drawBtn");
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");

    let k = 0;
    spinTimerId = setInterval(() => {
      const pick = pool[Math.floor(Math.random() * pool.length)];
      $("resultBox").innerHTML = `<div class="result-badge">${getTypeIcon(pick.type).replace('class="ico"', 'class="ico ico-xl"')}</div><h2>${esc(pick.name)}</h2>`;
      if (++k >= 10) {
        stopSpin();
        renderPick(pool[Math.floor(Math.random() * pool.length)]);
      }
    }, 65);
  });

  subscribeStore(() => {
    stopSpin();
    renderIdle();
  });

  window.addEventListener("pagehide", stopSpin);
  window.addEventListener("pageshow", (ev) => {
    if (!ev.persisted) return;
    stopSpin();
    filters = parseFiltersFromSearch(location.search);
    syncUrlAndUI();
    renderIdle();
  });
}

init();
