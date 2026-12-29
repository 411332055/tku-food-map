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
  $("themeBtn").innerHTML = getUiIcon(isDark ? "sun" : "moon");
  $("themeBtn").setAttribute("aria-label", isDark ? "切換為淺色主題" : "切換為深色主題");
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

  // Hand-tuned clean neighborhood positions (no label collisions)
  const nodes = [
    { id: "campus", label: "松濤館", x: 192, y: 142 },
    { id: "dxc", label: "大學城", x: 278, y: 80 },
    { id: "dtl", label: "大田寮", x: 344, y: 150 },
    { id: "sy", label: "水源街", x: 96, y: 98 },
    { id: "xf", label: "學府路", x: 242, y: 214 },
    { id: "yz", label: "英專路", x: 120, y: 218 },
    { id: "bx", label: "北新路", x: 348, y: 226 },
  ];

  let s = `
    <g aria-hidden="true" pointer-events="none">
      <rect x="0" y="0" width="420" height="296" fill="var(--map-bg)"/>
      <!-- Soft neighborhood blocks -->
      <rect x="20" y="24" width="110" height="58" rx="14" fill="var(--map-block)" opacity="0.7"/>
      <rect x="296" y="20" width="106" height="86" rx="14" fill="var(--map-block)" opacity="0.65"/>
      <rect x="282" y="176" width="120" height="72" rx="14" fill="var(--map-block)" opacity="0.6"/>
      <rect x="18" y="148" width="90" height="90" rx="14" fill="var(--map-block)" opacity="0.55"/>
      <!-- Campus zone -->
      <rect x="142" y="96" width="112" height="84" rx="22" fill="var(--map-campus)"/>
      <text x="198" y="171" font-size="9.5" text-anchor="middle" fill="var(--map-campus-ink)" font-weight="700" opacity="0.9">淡江大學校園</text>
      <!-- Tamsui River -->
      <path d="M0 264 Q80 246 165 268 T320 272 T420 258 V296 H0Z" fill="var(--map-river)"/>
      <path d="M165 280 Q198 274 232 280 M280 284 Q314 278 348 284" fill="none" stroke="var(--map-wave)" stroke-width="1.6" stroke-linecap="round"/>
      <text x="358" y="287" font-size="9" fill="var(--muted)" font-weight="600">淡水河 →</text>
      <!-- Clean modern road network -->
      <path d="M96 98 L192 142 L278 80 M192 142 L344 150 M192 142 L242 214 L348 226 M192 142 Q158 182 120 218 L66 258" stroke="var(--map-road-edge)" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M96 98 L192 142 L278 80 M192 142 L344 150 M192 142 L242 214 L348 226 M192 142 Q158 182 120 218 L66 258" stroke="var(--map-road)" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <!-- MRT Station -->
      <rect x="24" y="246" width="68" height="22" rx="11" fill="var(--accent)"/>
      <text x="58" y="260.5" font-size="9.5" text-anchor="middle" fill="#fff" font-weight="700">捷運淡水站</text>
    </g>`;

  for (const a of nodes) {
    const n = cnt[a.id] || 0;
    const on = sel === a.id;
    const fullName = areaName(a.id);
    const label = `${fullName}，符合篩選 ${n} 間${on ? "（已選取，再按一次取消）" : ""}`;
    const pillW = a.label.length * 11 + 14;
    s += `<g class="pin${on ? " sel" : ""}" data-a="${esc(a.id)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(label)}">
      <circle cx="${a.x}" cy="${a.y}" r="22" fill="transparent"/>
      <circle class="pin-pulse" cx="${a.x}" cy="${a.y}" r="15"/>
      <circle class="ring" cx="${a.x}" cy="${a.y}" r="${on ? 15.5 : 13.5}" fill="var(--card)" stroke="${on ? "var(--accent)" : "var(--accent2)"}" stroke-width="2"/>
      <circle class="dot" cx="${a.x}" cy="${a.y}" r="${on ? 12 : 10}" fill="var(--accent2)"/>
      <text x="${a.x}" y="${a.y + 3.8}" font-size="10.5" text-anchor="middle" fill="#fff" font-weight="700">${n}</text>
      <rect x="${a.x - pillW / 2}" y="${a.y - 34}" width="${pillW}" height="17" rx="8.5" fill="var(--card)" stroke="var(--line)" stroke-width="1"/>
      <text x="${a.x}" y="${a.y - 22}" font-size="10" text-anchor="middle" fill="var(--ink)" font-weight="700">${esc(a.label)}</text>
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

  $("heroSub").textContent = `校園 2 km · ${shops.length} 間食堂精選`;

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
  $("tabMap").innerHTML = `${getUiIcon("map")}<span>地圖</span>`;
  $("tabDraw").innerHTML = `${getUiIcon("dice")}<span>抽籤</span>`;
  $("tabAdd").innerHTML = `${getUiIcon("plus")}<span>新增</span>`;
  $("searchIconSlot").innerHTML = getUiIcon("search");
  $("resetFiltersBtn").innerHTML = `${getUiIcon("reset")}<span>清除</span>`;
  $("drawBtn").innerHTML = `${getUiIcon("dice")}<span>幫我選一間</span>`;
  $("exportBtn").innerHTML = `${getUiIcon("download")}<span>匯出 JSON</span>`;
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
