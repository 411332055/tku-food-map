import {
  AREAS,
  SEED,
  STORAGE_KEY,
  TAGS,
  THEME_KEY,
  TYPE_LIST,
  allShops,
  areaCounts,
  areaName,
  buildMapsUrl,
  esc,
  filterShops,
  validateImportPayload,
} from "./core.js";
import { getTypeIcon, getUiIcon } from "./icons.js";

const $ = (id) => document.getElementById(id);

let store = { mine: [], ratings: {}, hidden: [] };
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      store = {
        mine: Array.isArray(parsed.mine) ? parsed.mine : [],
        ratings: parsed.ratings && typeof parsed.ratings === "object" ? parsed.ratings : {},
        hidden: Array.isArray(parsed.hidden) ? parsed.hidden : [],
      };
    }
  }
} catch {
  // Ignore corrupted storage
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

const fTags = new Set();
const aTags = new Set();
let searchQuery = "";
let isComposing = false;
let searchDebounceId = null;
let spinTimerId = null;
let isSpinning = false;

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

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

function applyThemeButton() {
  const isDark = document.documentElement.dataset.theme === "dark";
  $("themeBtn").innerHTML = `${getUiIcon(isDark ? "sun" : "moon")}<span>${isDark ? "暖和紙" : "暖炭夜讀"}</span>`;
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  if (next === "dark") {
    document.documentElement.dataset.theme = "dark";
  } else {
    delete document.documentElement.dataset.theme;
  }
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage restriction
  }
  applyThemeButton();
}

function fillSelect(el, opts, first) {
  el.innerHTML =
    (first ? `<option value="">${esc(first)}</option>` : "") +
    opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("");
}

function setupChips(el, set, onChange) {
  el.innerHTML = TAGS.map(
    (t) => `<span class="chip" role="button" tabindex="0" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</span>`
  ).join("");
  const toggleChip = (chip) => {
    if (!chip) return;
    const t = chip.dataset.t;
    if (set.has(t)) {
      set.delete(t);
      chip.classList.remove("on");
      chip.setAttribute("aria-pressed", "false");
    } else {
      set.add(t);
      chip.classList.add("on");
      chip.setAttribute("aria-pressed", "true");
    }
    if (onChange) onChange();
  };
  el.addEventListener("click", (e) => toggleChip(e.target.closest(".chip")));
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const chip = e.target.closest(".chip");
      if (chip) {
        e.preventDefault();
        toggleChip(chip);
      }
    }
  });
}

function currentFilters() {
  return {
    area: $("fArea").value,
    type: $("fType").value,
    price: $("fPrice").value,
    tags: fTags,
    query: searchQuery,
    sort: $("fSort").value,
  };
}

function initAreaPills() {
  const wrap = $("areaPills");
  const pills = [{ id: "", name: "全部" }].concat(
    AREAS.map((a) => ({ id: a.id, name: a.name.replace("校內・", "") }))
  );
  wrap.innerHTML = pills
    .map(
      (p) =>
        `<button type="button" class="area-pill" data-area="${esc(p.id)}" aria-pressed="false"><span>${esc(p.name)}</span><span class="pill-n">0</span></button>`
    )
    .join("");
}

function renderAreaPills(cnt, sel) {
  const wrap = $("areaPills");
  if (!wrap.children.length) initAreaPills();
  const total = Object.values(cnt).reduce((acc, n) => acc + n, 0);
  wrap.querySelectorAll(".area-pill").forEach((btn) => {
    const id = btn.dataset.area || "";
    const n = id ? cnt[id] || 0 : total;
    const isOn = sel === id;
    btn.classList.toggle("on", isOn);
    btn.setAttribute("aria-pressed", String(isOn));
    const nEl = btn.querySelector(".pill-n");
    if (nEl) nEl.textContent = String(n);
  });
  const active = wrap.querySelector(".area-pill.on");
  if (active && typeof active.scrollIntoView === "function") {
    active.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", inline: "center", block: "nearest" });
  }
}

function drawMap(shops, filters) {
  const mapEl = $("map");
  const focusedArea = mapEl.contains(document.activeElement)
    ? document.activeElement?.closest?.(".pin[data-a]")?.dataset?.a || null
    : null;
  const sel = filters.area;
  const cnt = areaCounts(shops, filters);

  // Scale slightly to fill 420x300 editorial canvas
  const pinCoords = AREAS.map((a) => ({ ...a, cx: a.x + 10, cy: a.y + 4 }));

  let s = `
    <g aria-hidden="true" pointer-events="none">
      <rect x="0" y="0" width="420" height="300" rx="14" fill="var(--map-bg)"/>
      <!-- Subtle mountain contours -->
      <path d="M-10 72 Q90 36 190 58 T430 42" fill="none" stroke="var(--map-contour)" stroke-width="1.2" stroke-dasharray="3 4"/>
      <path d="M-10 120 Q120 74 250 96 T430 78" fill="none" stroke="var(--map-contour)" stroke-width="1.1" opacity="0.65"/>
      <path d="M-10 185 Q140 155 290 175 T430 148" fill="none" stroke="var(--map-contour)" stroke-width="1" stroke-dasharray="2 5" opacity="0.55"/>
      <!-- Tamsui River & ripples -->
      <path d="M0 268 Q70 248 145 272 T290 278 T420 264 V300 H0Z" fill="var(--map-river)"/>
      <path d="M180 282 Q210 277 240 282 M265 286 Q295 281 325 286 M85 286 Q110 282 135 286" fill="none" stroke="var(--map-wave)" stroke-width="1.4" stroke-linecap="round"/>
      <text x="330" y="291" font-size="9.5" fill="var(--muted)" font-weight="500">淡水河 →</text>
      <!-- Dual-layer street network -->
      <path d="M106 114 L188 154 L272 96 M188 154 L332 162 M188 154 L242 226 L348 246 M188 154 Q158 192 120 236 L68 264" stroke="var(--map-road-case)" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M106 114 L188 154 L272 96 M188 154 L332 162 M188 154 L242 226 L348 246 M188 154 Q158 192 120 236 L68 264" stroke="var(--map-road)" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- Campus area & palace-lantern silhouette -->
      <rect x="136" y="102" width="118" height="86" rx="20" fill="var(--map-campus)" stroke="var(--map-campus-bd)" stroke-dasharray="4 3" stroke-width="1.3"/>
      <path d="M160 129 L174 120 L188 129 M164 129v9h20v-9" fill="none" stroke="var(--map-roof)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
      <circle cx="232" cy="126" r="6" fill="var(--map-tree)" opacity="0.5"/>
      <circle cx="240" cy="132" r="4.5" fill="var(--map-tree)" opacity="0.4"/>
      <circle cx="148" cy="166" r="5" fill="var(--map-tree)" opacity="0.45"/>
      <text x="195" y="181" font-size="9.5" text-anchor="middle" fill="var(--map-campus-ink)" font-weight="700">淡江大學 淡水校園</text>
      <!-- Stepped slope mark for 克難坡 -->
      <path d="M150 198h6v4h6v4h6" fill="none" stroke="var(--muted)" stroke-width="1.2" opacity="0.7"/>
      <text x="134" y="212" font-size="8.5" fill="var(--muted)">克難坡</text>
      <!-- Compass rose -->
      <g transform="translate(388 30)">
        <circle cx="0" cy="0" r="14" fill="var(--card)" opacity="0.85" stroke="var(--line)" stroke-width="1"/>
        <path d="M0 -9 L3 1 L0 -1 L-3 1 Z" fill="var(--accent)"/>
        <path d="M0 9 L2 1 L0 3 L-2 1 Z" fill="var(--muted)" opacity="0.55"/>
        <text x="0" y="-16" font-size="8" text-anchor="middle" fill="var(--muted)" font-weight="700">N</text>
      </g>
      <!-- MRT Tamsui Station badge -->
      <rect x="24" y="252" width="66" height="22" rx="7" fill="var(--accent)"/>
      <text x="57" y="266.5" font-size="9.5" text-anchor="middle" fill="#fff" font-weight="700">捷運淡水站</text>
    </g>`;

  for (const a of pinCoords) {
    const n = cnt[a.id] || 0;
    const on = sel === a.id;
    const label = `${a.name}，符合篩選 ${n} 間${on ? "（已選取，再按一次取消）" : ""}`;
    s += `<g class="pin${on ? " sel" : ""}" data-a="${esc(a.id)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(label)}">
      <circle cx="${a.cx}" cy="${a.cy}" r="22" fill="transparent"/>
      <circle class="pin-pulse" cx="${a.cx}" cy="${a.cy}" r="16"/>
      <circle class="ring" cx="${a.cx}" cy="${a.cy}" r="${on ? 17 : 14}" fill="var(--card)" stroke="${on ? "var(--accent)" : "var(--accent2)"}" stroke-width="2"/>
      <circle class="dot" cx="${a.cx}" cy="${a.cy}" r="${on ? 13 : 10}" fill="var(--accent2)"/>
      <text x="${a.cx}" y="${a.cy + 3.8}" font-size="10.5" text-anchor="middle" fill="#fff" font-weight="700">${n}</text>
      <text x="${a.cx}" y="${a.cy - 22}" font-size="11.5" text-anchor="middle" fill="var(--ink)" font-weight="700" paint-order="stroke" stroke="var(--map-bg)" stroke-width="3.5" stroke-linejoin="round">${esc(a.name)}</text>
    </g>`;
  }

  mapEl.innerHTML = s;
  renderAreaPills(cnt, sel);

  if (focusedArea) {
    const nextPin = mapEl.querySelector(`[data-a="${focusedArea}"]`);
    if (nextPin) nextPin.focus({ preventScroll: true });
  }
}

function renderStars(n, id) {
  let h = "";
  for (let i = 1; i <= 5; i++) {
    h += `<button type="button" data-n="${i}" aria-label="評為 ${i} 顆星">${getUiIcon(i <= n ? "starFilled" : "starOutline")}</button>`;
  }
  return `<div class="stars" data-id="${esc(id)}" title="點星星評分">${h}</div>`;
}

function badgeToneClass(type) {
  const idx = TYPE_LIST.indexOf(type);
  if (idx < 0) return "tone-2";
  return `tone-${idx % 3}`;
}

function hasActiveFilters(filters) {
  return Boolean(filters.area || filters.type || filters.price || filters.tags.size > 0 || filters.query.trim());
}

function render() {
  stopSpin();
  const shops = allShops(store);
  const filters = currentFilters();
  drawMap(shops, filters);

  $("heroCountPill").textContent = `${shops.length} 間收錄`;

  const list = filterShops(shops, filters);
  $("resetFiltersBtn").classList.toggle("hidden", !hasActiveFilters(filters));

  const validSeedIds = new Set(SEED.map((s) => s.id));
  const hiddenCount = store.hidden.filter((id) => validSeedIds.has(id)).length;
  const restoreBtn = $("restoreHiddenBtn");
  if (hiddenCount > 0) {
    restoreBtn.classList.remove("hidden");
    restoreBtn.innerHTML = `${getUiIcon("reset")}<span>恢復已隱藏店家 (${hiddenCount})</span>`;
  } else {
    restoreBtn.classList.add("hidden");
  }

  $("count").textContent = `共 ${list.length} 間符合條件`;
  $("drawInfo").textContent = `目前篩選結果有 ${list.length} 間可以抽`;
  $("drawBtn").disabled = list.length === 0;

  if (!list.length) {
    $("list").innerHTML = `<div class="empty">${getUiIcon("empty")}<div>沒有符合條件的店家，試著清除篩選、恢復隱藏店家，或新增一間。</div></div>`;
    renderDrawIdle(list);
    return;
  }

  $("list").innerHTML = list
    .map((x) => {
      const mapsUrl = buildMapsUrl(x.name, x.area);
      const srcLabel = x.seed ? x.src || "淡江時報" : "我新增的";
      return `
      <article class="shop-card">
        <div class="shop-top">
          <div class="badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type)}</div>
          <div class="shop-title-wrap">
            <h3>${esc(x.name)}</h3>
            <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)}</div>
          </div>
          ${x.price ? `<span class="price-pill">${esc(x.price)}</span>` : ""}
        </div>
        ${x.note ? `<div class="note">${esc(x.note)}</div>` : ""}
        <div class="tags">${(x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}<span class="tag src">${esc(srcLabel)}</span></div>
        <div class="shop-body-spacer"></div>
        <div class="item-foot">
          ${renderStars(x.rating, x.id)}
          <div class="foot-actions">
            <a class="map-link" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>Google 地圖</span></a>
            <button class="del" type="button" data-del="${esc(x.id)}">${x.seed ? "隱藏" : "刪除"}</button>
          </div>
        </div>
      </article>`;
    })
    .join("");

  renderDrawIdle(list);
}

function renderDrawIdle(list) {
  if (isSpinning) return;
  const box = $("drawRes");
  if (!list.length) {
    box.innerHTML = `<div class="result-badge">${getUiIcon("empty").replace('class="ico"', 'class="ico ico-xl"')}</div><div class="meta">目前沒有店家可抽，請先放寬篩選條件</div>`;
    return;
  }
  box.innerHTML = `<div class="result-badge">${getUiIcon("dice").replace('class="ico"', 'class="ico ico-xl"')}</div><div class="meta">會從「地圖找店」目前的篩選結果（${list.length} 間）裡隨機抽一間</div>`;
}

function renderDrawPick(x) {
  const mapsUrl = buildMapsUrl(x.name, x.area);
  $("drawRes").innerHTML = `
    <div class="result-badge">${getTypeIcon(x.type).replace('class="ico"', 'class="ico ico-xl"')}</div>
    <h2>${esc(x.name)}</h2>
    <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)}${x.price ? " · " + esc(x.price) : ""}</div>
    ${x.note ? `<div class="note" style="max-width:420px">${esc(x.note)}</div>` : ""}
    <a class="map-link" style="margin-top:8px;padding:7px 14px;font-size:12px" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>在 Google 地圖查看</span></a>
    <div class="meta" style="margin-top:4px">不滿意？再按一次換一間</div>`;
}

function initStaticIcons() {
  $("tabMap").innerHTML = `${getUiIcon("map")}<span>地圖找店</span>`;
  $("tabDraw").innerHTML = `${getUiIcon("dice")}<span>今天吃什麼</span>`;
  $("tabAdd").innerHTML = `${getUiIcon("plus")}<span>新增與備份</span>`;
  $("searchIconSlot").innerHTML = getUiIcon("search");
  $("resetFiltersBtn").innerHTML = `${getUiIcon("reset")}<span>清除</span>`;
  $("drawBtn").innerHTML = `${getUiIcon("dice")}<span>幫我選一間</span>`;
  $("exportBtn").innerHTML = `${getUiIcon("download")}<span>匯出備份 (JSON)</span>`;
  $("importBtn").innerHTML = `${getUiIcon("upload")}<span>匯入還原</span>`;
  applyThemeButton();
}

function initEvents() {
  $("themeBtn").addEventListener("click", toggleTheme);

  fillSelect($("fArea"), AREAS.map((a) => [a.id, a.name]), "全部區域");
  fillSelect($("aArea"), AREAS.map((a) => [a.id, a.name]));
  fillSelect($("fType"), TYPE_LIST.map((t) => [t, t]), "全部類型");
  fillSelect($("aType"), TYPE_LIST.map((t) => [t, t]));

  setupChips($("fTags"), fTags, render);
  setupChips($("aTags"), aTags);

  const selectArea = (id) => {
    const f = $("fArea");
    f.value = f.value === id ? "" : id;
    render();
  };

  $("map").addEventListener("click", (e) => {
    const pin = e.target.closest(".pin");
    if (pin) selectArea(pin.dataset.a);
  });
  $("map").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const pin = e.target.closest(".pin");
      if (pin) {
        e.preventDefault();
        selectArea(pin.dataset.a);
      }
    }
  });
  $("areaPills").addEventListener("click", (e) => {
    const btn = e.target.closest(".area-pill");
    if (!btn) return;
    $("fArea").value = btn.dataset.area;
    render();
  });

  const searchInput = $("fSearch");
  searchInput.addEventListener("compositionstart", () => {
    isComposing = true;
  });
  searchInput.addEventListener("compositionend", () => {
    isComposing = false;
    searchQuery = searchInput.value;
    if (searchDebounceId) clearTimeout(searchDebounceId);
    render();
  });
  searchInput.addEventListener("input", (e) => {
    if (e.isComposing || isComposing) return;
    if (searchDebounceId) clearTimeout(searchDebounceId);
    searchDebounceId = setTimeout(() => {
      searchQuery = searchInput.value;
      render();
    }, 150);
  });

  $("resetFiltersBtn").addEventListener("click", () => {
    if (searchDebounceId) clearTimeout(searchDebounceId);
    searchQuery = "";
    searchInput.value = "";
    $("fArea").value = "";
    $("fType").value = "";
    $("fPrice").value = "";
    $("fSort").value = "area";
    fTags.clear();
    $("fTags").querySelectorAll(".chip").forEach((c) => {
      c.classList.remove("on");
      c.setAttribute("aria-pressed", "false");
    });
    render();
  });

  $("restoreHiddenBtn").addEventListener("click", () => {
    store.hidden = [];
    saveStore();
    render();
  });

  ["fArea", "fType", "fPrice", "fSort"].forEach((id) => $(id).addEventListener("change", render));

  $("list").addEventListener("click", (e) => {
    const st = e.target.closest(".stars");
    if (st) {
      const id = st.dataset.id;
      const btn = e.target.closest("[data-n]");
      if (!btn) return;
      let idx = Number(btn.dataset.n);
      const mine = store.mine.find((m) => m.id === id);
      const cur = mine ? mine.rating : Number(store.ratings[id]) || 0;
      if (idx === cur) idx = 0;
      if (mine) mine.rating = idx;
      else store.ratings[id] = idx;
      saveStore();
      render();
      return;
    }

    const d = e.target.closest("[data-del]");
    if (d) {
      const id = d.dataset.del;
      if (id.startsWith("seed")) {
        if (!store.hidden.includes(id)) store.hidden.push(id);
      } else {
        store.mine = store.mine.filter((m) => m.id !== id);
      }
      saveStore();
      render();
    }
  });

  $("drawBtn").addEventListener("click", () => {
    const r = filterShops(allShops(store), currentFilters());
    if (!r.length) {
      renderDrawIdle(r);
      return;
    }
    if (r.length === 1 || prefersReducedMotion()) {
      renderDrawPick(r[Math.floor(Math.random() * r.length)]);
      return;
    }

    stopSpin();
    isSpinning = true;
    const btn = $("drawBtn");
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");

    let k = 0;
    spinTimerId = setInterval(() => {
      const x = r[Math.floor(Math.random() * r.length)];
      $("drawRes").innerHTML = `<div class="result-badge">${getTypeIcon(x.type).replace('class="ico"', 'class="ico ico-xl"')}</div><h2>${esc(x.name)}</h2>`;
      if (++k >= 10) {
        stopSpin();
        const finalPick = r[Math.floor(Math.random() * r.length)];
        renderDrawPick(finalPick);
      }
    }, 65);
  });

  $("addForm").addEventListener("submit", (e) => {
    e.preventDefault();
    $("aErr").textContent = "";
    $("aOk").textContent = "";
    const name = $("aName").value.trim();
    if (!name) {
      $("aErr").textContent = "請輸入店名";
      return;
    }
    if (allShops(store).some((x) => x.name === name && x.area === $("aArea").value)) {
      $("aErr").textContent = "這個區域已經有同名店家了";
      return;
    }
    const rec = {
      id: "m" + Date.now(),
      name,
      area: $("aArea").value,
      type: $("aType").value,
      price: $("aPrice").value,
      tags: [...aTags],
      note: $("aNote").value.trim(),
      rating: Number($("aRate").value) || 0,
      seed: false,
      t: Date.now(),
      src: "我新增的",
    };
    store.mine.push(rec);
    const ok = saveStore();
    $("aOk").textContent = ok
      ? `已加入「${name}」（${areaName(rec.area)}）`
      : "已加入，但這個瀏覽器無法寫入 localStorage，重新整理後會消失";
    e.target.reset();
    aTags.clear();
    $("aTags").querySelectorAll(".chip").forEach((c) => {
      c.classList.remove("on");
      c.setAttribute("aria-pressed", "false");
    });
    render();
  });

  $("exportBtn").addEventListener("click", () => {
    $("backupErr").textContent = "";
    $("backupOk").textContent = "";
    const payload = JSON.stringify({ version: 1, ...store }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tku-food-map-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    $("backupOk").textContent = "已下載備份檔案。";
  });

  $("importBtn").addEventListener("click", () => {
    $("backupErr").textContent = "";
    $("backupOk").textContent = "";
    $("importFile").click();
  });

  $("importFile").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 1_048_576) {
      $("backupErr").textContent = "備份檔案超過 1 MB 上限";
      return;
    }
    const text = await file.text();
    const res = validateImportPayload(text);
    if (!res.ok) {
      $("backupErr").textContent = res.error;
      return;
    }
    store = {
      mine: res.data.mine,
      ratings: res.data.ratings,
      hidden: res.data.hidden,
    };
    const saved = saveStore();
    $("backupOk").textContent = saved
      ? `已成功匯入 ${store.mine.length} 筆自訂店家與評分紀錄。`
      : "已套用匯入資料，但瀏覽器無法持久化保存。";
    render();
  });

  document.querySelector(".tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    stopSpin();
    document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("on", p.id === "p-" + b.dataset.tab));
  });
}

initStaticIcons();
initEvents();
render();
