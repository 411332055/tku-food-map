import {
  AREAS,
  TAGS,
  TYPE_LIST,
  allShops,
  areaCounts,
  areaName,
  badgeToneClass,
  buildMapsUrl,
  countActiveFilters,
  esc,
  filterShops,
  filtersToSearchParams,
  parseFiltersFromSearch,
} from "../core.js?v=9";
import { getTypeIcon, getUiIcon } from "../icons.js?v=9";
import { initLayout, prefersReducedMotion, syncNavFilterLinks } from "../layout.js?v=9";
import { loadStore, mutateStore, subscribeStore } from "../store.js?v=9";

const $ = (id) => document.getElementById(id);

let filters = parseFiltersFromSearch(location.search);
let isComposing = false;
let searchDebounceId = null;
let renderLimit = 60;

function syncUrl() {
  const qs = filtersToSearchParams(filters).toString();
  const next = qs ? `${location.pathname}?${qs}` : location.pathname;
  history.replaceState(null, "", next);
  syncNavFilterLinks(filters);
}

function renderStars(n, id) {
  let h = "";
  for (let i = 1; i <= 5; i++) {
    h += `<button type="button" data-n="${i}" aria-label="評為 ${i} 顆星">${getUiIcon(i <= n ? "starFilled" : "starOutline")}</button>`;
  }
  return `<div class="stars" data-id="${esc(id)}" title="點星星評分">${h}</div>`;
}

function syncFilterControlsUI() {
  $("fSearch").value = filters.query;
  $("fArea").value = filters.area;
  $("fType").value = filters.type;
  $("fPrice").value = filters.price;
  $("fSort").value = filters.sort;
  $("fTags").querySelectorAll(".chip").forEach((chip) => {
    const on = filters.tags.includes(chip.dataset.t);
    chip.classList.toggle("on", on);
    chip.setAttribute("aria-pressed", String(on));
  });

  const activeCount = countActiveFilters({ ...filters, query: "" });
  const badge = $("filterBadge");
  if (activeCount > 0) {
    badge.textContent = String(activeCount);
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

function initAreaPills() {
  const wrap = $("areaPills");
  const items = [{ id: "", label: "全部" }].concat(AREAS.map((a) => ({ id: a.id, label: a.short })));
  wrap.innerHTML = items
    .map(
      (a) =>
        `<button type="button" class="area-pill" data-area="${esc(a.id)}" aria-pressed="false"><span>${esc(a.label)}</span><span class="n">0</span></button>`
    )
    .join("");
}

function syncAreaPills(cnt) {
  const wrap = $("areaPills");
  const total = Object.values(cnt).reduce((a, b) => a + b, 0);
  wrap.querySelectorAll(".area-pill").forEach((btn) => {
    const id = btn.dataset.area || "";
    const n = id ? cnt[id] || 0 : total;
    const isOn = filters.area === id;
    btn.classList.toggle("on", isOn);
    btn.setAttribute("aria-pressed", String(isOn));
    const nEl = btn.querySelector(".n");
    if (nEl) nEl.textContent = String(n);
  });
  const active = wrap.querySelector(".area-pill.on");
  if (active && typeof active.scrollIntoView === "function") {
    active.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", inline: "center", block: "nearest" });
  }
}

function renderActiveBar() {
  const bar = $("activeBar");
  const chips = [];
  if (filters.area) chips.push(`區域：${areaName(filters.area)}`);
  if (filters.type) chips.push(filters.type);
  if (filters.price) chips.push(filters.price);
  for (const t of filters.tags) chips.push(t);
  if (filters.query) chips.push(`「${filters.query}」`);

  if (!chips.length) {
    bar.classList.add("hidden");
    bar.innerHTML = "";
    return;
  }
  bar.classList.remove("hidden");
  bar.innerHTML =
    chips.map((c) => `<span class="tag">${esc(c)}</span>`).join("") +
    `<button id="clearAllBtn" type="button" class="btn btn-soft" style="padding:3px 10px;font-size:11.5px">${getUiIcon("reset")}<span>清除篩選</span></button>`;
  $("clearAllBtn").addEventListener("click", clearFilters);
}

function clearFilters() {
  if (searchDebounceId) clearTimeout(searchDebounceId);
  filters = { area: "", type: "", price: "", tags: [], query: "", sort: "dist" };
  renderLimit = 60;
  syncUrl();
  syncFilterControlsUI();
  render();
}

function render() {
  const store = loadStore();
  const shops = allShops(store);
  const cnt = areaCounts(shops, filters);
  const list = filterShops(shops, filters);

  syncAreaPills(cnt);
  renderActiveBar();
  $("count").textContent = `共 ${list.length} 間符合條件`;
  const applyBtn = $("drawerApplyBtn");
  if (applyBtn) applyBtn.textContent = `查看 ${list.length} 間店家`;

  const hiddenCount = store.hidden.length;
  const restoreLink = $("restoreLink");
  if (hiddenCount > 0) {
    restoreLink.classList.remove("hidden");
    restoreLink.textContent = `管理已隱藏 (${hiddenCount})`;
  } else {
    restoreLink.classList.add("hidden");
  }

  const fromQs = filtersToSearchParams(filters).toString();
  const fromParam = encodeURIComponent(fromQs ? `./index.html?${fromQs}` : "./index.html");

  if (!list.length) {
    $("list").innerHTML = `<div class="empty">${getUiIcon("empty")}<div>沒有符合條件的店家，試著清除篩選條件。</div></div>`;
    return;
  }

  const visible = list.slice(0, renderLimit);
  const remaining = list.length - visible.length;

  $("list").innerHTML =
    visible
      .map((x) => {
        const detailHref = `./shop.html?id=${encodeURIComponent(x.id)}&from=${fromParam}`;
        const mapsUrl = buildMapsUrl(x.name, x.area, x.addr || "");
        const srcLabel = x.seed ? x.src || "OpenStreetMap" : "我新增的";
        return `
        <article class="shop-card">
          <a class="shop-card-link" href="${esc(detailHref)}">
            <div class="shop-top">
              <div class="badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type)}</div>
              <div class="shop-title-wrap">
                <h3>${esc(x.name)}</h3>
                <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)}</div>
              </div>
              ${x.price ? `<span class="price-pill"${x.priceNote ? ` title="${esc(x.priceNote)}"` : ""}>${esc(x.price)}</span>` : ""}
            </div>
            ${x.note ? `<div class="note">${esc(x.note)}</div>` : ""}
            <div class="tags">${(x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}<span class="tag src">${esc(srcLabel)}</span></div>
          </a>
          <div class="card-foot">
            ${renderStars(x.rating, x.id)}
            <a class="btn btn-soft" style="padding:4px 10px;font-size:11.5px;border-radius:999px" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>地圖</span></a>
          </div>
        </article>`;
      })
      .join("") +
    (remaining > 0
      ? `<div style="grid-column:1 / -1;text-align:center;padding:8px 0"><button id="loadMoreBtn" type="button" class="btn">顯示更多店家（還有 ${remaining} 間）</button></div>`
      : "");

  const loadMore = $("loadMoreBtn");
  if (loadMore) {
    loadMore.addEventListener("click", () => {
      renderLimit += 60;
      render();
    });
  }
}

function mountFilterControlsByViewport() {
  const controls = $("filterControls");
  const drawer = $("filterDrawer");
  const isDesk = window.matchMedia("(min-width: 1040px)").matches;
  if (isDesk) {
    if (drawer.open) drawer.close("breakpoint");
    if (controls.parentElement !== $("filterSidebar")) {
      $("filterSidebar").appendChild(controls);
    }
  } else {
    if (controls.parentElement !== $("drawerBody")) {
      $("drawerBody").appendChild(controls);
    }
  }
}

function init() {
  initLayout("index");
  $("searchIconSlot").innerHTML = getUiIcon("search");
  $("openFilterIcon").innerHTML = getUiIcon("sliders");
  $("drawerCloseBtn").innerHTML = getUiIcon("close");

  $("fArea").innerHTML =
    `<option value="">全部區域</option>` +
    AREAS.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("");
  $("fType").innerHTML =
    `<option value="">全部類型</option>` +
    TYPE_LIST.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  $("fTags").innerHTML = TAGS.map(
    (t) => `<button type="button" class="chip" data-t="${esc(t)}" aria-pressed="false">${esc(t)}</button>`
  ).join("");

  initAreaPills();
  mountFilterControlsByViewport();
  syncFilterControlsUI();
  render();

  const mq = window.matchMedia("(min-width: 1040px)");
  mq.addEventListener("change", mountFilterControlsByViewport);

  // Filter Drawer (<dialog>)
  const drawer = $("filterDrawer");
  const openBtn = $("openFilterBtn");
  openBtn.addEventListener("click", () => {
    drawer.showModal();
    openBtn.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("is-scroll-locked");
  });
  drawer.addEventListener("close", () => {
    openBtn.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("is-scroll-locked");
    openBtn.focus({ preventScroll: true });
  });
  drawer.addEventListener("cancel", (e) => {
    if (isComposing) e.preventDefault();
  });
  drawer.addEventListener("click", (e) => {
    if (e.target === drawer) drawer.close("backdrop");
  });
  $("drawerCloseBtn").addEventListener("click", () => drawer.close("button"));
  $("drawerApplyBtn").addEventListener("click", () => drawer.close("apply"));
  $("drawerResetBtn").addEventListener("click", clearFilters);

  // Search IME + debounce
  const searchInput = $("fSearch");
  searchInput.addEventListener("compositionstart", () => {
    isComposing = true;
  });
  searchInput.addEventListener("compositionend", () => {
    isComposing = false;
    filters.query = searchInput.value.trim().slice(0, 40);
    if (searchDebounceId) clearTimeout(searchDebounceId);
    syncUrl();
    render();
  });
  searchInput.addEventListener("input", (e) => {
    if (e.isComposing || isComposing) return;
    if (searchDebounceId) clearTimeout(searchDebounceId);
    searchDebounceId = setTimeout(() => {
      filters.query = searchInput.value.trim().slice(0, 40);
      syncUrl();
      render();
    }, 150);
  });

  $("areaPills").addEventListener("click", (e) => {
    const btn = e.target.closest(".area-pill");
    if (!btn) return;
    filters.area = btn.dataset.area || "";
    syncUrl();
    syncFilterControlsUI();
    render();
  });

  ["fArea", "fType", "fPrice", "fSort"].forEach((id) => {
    $(id).addEventListener("change", () => {
      filters.area = $("fArea").value;
      filters.type = $("fType").value;
      filters.price = $("fPrice").value;
      filters.sort = $("fSort").value;
      syncUrl();
      syncFilterControlsUI();
      render();
    });
  });

  $("fTags").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const t = chip.dataset.t;
    const set = new Set(filters.tags);
    if (set.has(t)) set.delete(t);
    else set.add(t);
    filters.tags = Array.from(set).sort();
    syncUrl();
    syncFilterControlsUI();
    render();
  });

  $("list").addEventListener("click", (e) => {
    const st = e.target.closest(".stars");
    if (!st) return;
    const btn = e.target.closest("[data-n]");
    if (!btn) return;
    const id = st.dataset.id;
    const nextRating = Number(btn.dataset.n);
    mutateStore((s) => {
      const mine = s.mine.find((m) => m.id === id);
      if (mine) {
        mine.rating = mine.rating === nextRating ? 0 : nextRating;
      } else {
        const cur = Number(s.ratings[id]) || 0;
        s.ratings[id] = cur === nextRating ? 0 : nextRating;
      }
    });
  });

  subscribeStore(render);

  window.addEventListener("pageshow", (ev) => {
    if (!ev.persisted) return;
    filters = parseFiltersFromSearch(location.search);
    if (drawer.open) drawer.close("pageshow");
    syncFilterControlsUI();
    render();
  });
  window.addEventListener("pagehide", () => {
    if (searchDebounceId) clearTimeout(searchDebounceId);
  });
}

init();
