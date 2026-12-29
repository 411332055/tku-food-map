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
} from "../core.js?v=6";
import { getTypeIcon, getUiIcon } from "../icons.js?v=6";
import { initLayout, prefersReducedMotion, syncNavFilterLinks } from "../layout.js?v=6";
import { loadStore, subscribeStore } from "../store.js?v=6";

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

function renderIdle() {
  const pool = getPool();
  $("drawCount").textContent = `目前有 ${pool.length} 間候選店家`;
  $("drawBtn").disabled = pool.length === 0;
  const box = $("resultBox");
  if (!pool.length) {
    box.innerHTML = `<div class="result-badge">${getUiIcon("empty").replace('class="ico"', 'class="ico ico-xl"')}</div><div class="muted">目前沒有符合條件的店家，請放寬區域或價位。</div>`;
    return;
  }
  box.innerHTML = `<div class="result-badge">${getUiIcon("dice").replace('class="ico"', 'class="ico ico-xl"')}</div><div class="muted">按下按鈕隨機幫你決定下一餐</div>`;
}

function renderPick(x) {
  const qs = filtersToSearchParams(filters).toString();
  const fromParam = encodeURIComponent(qs ? `./draw.html?${qs}` : "./draw.html");
  const mapsUrl = buildMapsUrl(x.name, x.area, x.addr || "");
  $("resultBox").innerHTML = `
    <div class="result-badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type).replace('class="ico"', 'class="ico ico-xl"')}</div>
    <h2>${esc(x.name)}</h2>
    <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)}${x.price ? " · " + esc(x.price) : ""}</div>
    ${x.note ? `<div class="muted" style="max-width:420px;margin-top:4px">${esc(x.note)}</div>` : ""}
    <div class="draw-actions">
      <a class="btn btn-soft" href="./shop.html?id=${encodeURIComponent(x.id)}&from=${fromParam}">看詳情</a>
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
