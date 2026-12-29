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
  $("themeBtn").innerHTML = `${getUiIcon(isDark ? "sun" : "moon")}<span>${isDark ? "暖紙淺色" : "暖炭深色"}</span>`;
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
  el.innerHTML = TAGS.map((t) => `<span class="chip" role="button" tabindex="0" aria-pressed="false" data-t="${esc(t)}">${esc(t)}</span>`).join("");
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

function drawMap(shops, filters) {
  const mapEl = $("map");
  const focusedArea = document.activeElement?.closest?.("[data-a]")?.dataset?.a || null;
  const sel = filters.area;
  const cnt = areaCounts(shops, filters);

  let s = `
    <rect x="0" y="0" width="400" height="290" rx="14" fill="var(--map-bg)"/>
    <path d="M0 270 Q60 250 120 275 T260 280 T400 270 V290 H0Z" fill="var(--map-river)"/>
    <text x="302" y="284" font-size="10" fill="var(--muted)">淡水河 →</text>
    <path d="M96 110 L178 150 L262 92 M178 150 L322 158 M178 150 L232 222 L338 242 M178 150 Q150 190 110 232 L58 262" stroke="var(--map-road)" stroke-width="7" fill="none" stroke-linecap="round"/>
    <rect x="132" y="104" width="110" height="78" rx="18" fill="var(--map-campus)" stroke="var(--map-campus-bd)" stroke-dasharray="4 3"/>
    <text x="187" y="177" font-size="10" text-anchor="middle" fill="var(--map-campus-ink)" font-weight="700">淡江大學 淡水校園</text>
    <text x="140" y="200" font-size="9" fill="var(--muted)">克難坡</text>
    <rect x="30" y="252" width="58" height="20" rx="6" fill="var(--accent)"/>
    <text x="59" y="266" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">捷運淡水站</text>`;

  for (const a of AREAS) {
    const n = cnt[a.id] || 0;
    const on = sel === a.id;
    const label = `${a.name}，符合篩選 ${n} 間${on ? "（已選取，再按一次取消）" : ""}`;
    s += `<g class="pin${on ? " sel" : ""}" data-a="${esc(a.id)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(label)}">
      <circle cx="${a.x}" cy="${a.y}" r="22" fill="transparent"/>
      <circle class="ring" cx="${a.x}" cy="${a.y}" r="${on ? 17 : 14}" fill="var(--card)" stroke="${on ? "var(--accent)" : "var(--accent2)"}" stroke-width="2"/>
      <circle class="dot" cx="${a.x}" cy="${a.y}" r="${on ? 13 : 10}" fill="var(--accent2)"/>
      <text x="${a.x}" y="${a.y + 4}" font-size="11" text-anchor="middle" fill="#fff" font-weight="900">${n}</text>
      <text x="${a.x}" y="${a.y - 21}" font-size="12" text-anchor="middle" fill="var(--ink)" font-weight="700" paint-order="stroke" stroke="var(--map-bg)" stroke-width="3">${esc(a.name)}</text>
    </g>`;
  }

  mapEl.innerHTML = s;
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
      <div class="item">
        <div class="badge ${badgeToneClass(x.type)}">${getTypeIcon(x.type)}</div>
        <div style="flex:1;min-width:0">
          <h3>${esc(x.name)}</h3>
          <div class="meta">${esc(areaName(x.area))} · ${esc(x.type)}${x.price ? " · " + esc(x.price) : ""}</div>
          ${x.note ? `<div class="note">${esc(x.note)}</div>` : ""}
          <div class="tags">${(x.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}<span class="tag src">${esc(srcLabel)}</span></div>
          <div class="item-foot">
            ${renderStars(x.rating, x.id)}
            <a class="map-link" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>Google 地圖</span></a>
          </div>
        </div>
        <button class="del" type="button" data-del="${esc(x.id)}">${x.seed ? "隱藏" : "刪除"}</button>
      </div>`;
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
    ${x.note ? `<div class="note">${esc(x.note)}</div>` : ""}
    <a class="map-link" style="margin-top:6px" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">${getUiIcon("external")}<span>在 Google 地圖查看</span></a>
    <div class="meta" style="margin-top:6px">不滿意？再按一次</div>`;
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

  const togglePin = (pin) => {
    if (!pin) return;
    const f = $("fArea");
    f.value = f.value === pin.dataset.a ? "" : pin.dataset.a;
    render();
  };
  $("map").addEventListener("click", (e) => togglePin(e.target.closest(".pin")));
  $("map").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const pin = e.target.closest(".pin");
      if (pin) {
        e.preventDefault();
        togglePin(pin);
      }
    }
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
    if (r.length === 1) {
      renderDrawPick(r[0]);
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
