import {
  AREAS,
  MAX_IMPORT_BYTES,
  SEED,
  TAGS,
  TYPE_LIST,
  allShops,
  areaName,
  esc,
  newShopId,
  validateImportPayload,
} from "../core.js?v=7";
import { getUiIcon } from "../icons.js?v=7";
import { initLayout } from "../layout.js?v=7";
import { loadStore, mutateStore, subscribeStore } from "../store.js?v=7";

const $ = (id) => document.getElementById(id);
const selectedTags = new Set();

function renderHiddenList() {
  const store = loadStore();
  const wrap = $("hiddenList");
  const validHidden = store.hidden
    .map((id) => SEED.find((s) => s.id === id))
    .filter(Boolean);

  const restoreAll = $("restoreAllBtn");
  if (!validHidden.length) {
    restoreAll.classList.add("hidden");
    wrap.innerHTML = `<div class="muted">目前沒有已隱藏的內建店家。</div>`;
    return;
  }

  restoreAll.classList.remove("hidden");
  wrap.innerHTML = validHidden
    .map(
      (s) => `
      <div class="hidden-row">
        <div>
          <strong>${esc(s.name)}</strong>
          <div class="meta">${esc(areaName(s.area))} · ${esc(s.type)}</div>
        </div>
        <button class="btn btn-soft" type="button" data-restore="${esc(s.id)}">恢復顯示</button>
      </div>`
    )
    .join("");
}

function init() {
  initLayout("add");
  $("exportBtn").innerHTML = `${getUiIcon("download")}<span>匯出備份 (JSON)</span>`;
  $("importBtn").innerHTML = `${getUiIcon("upload")}<span>匯入還原</span>`;

  $("aArea").innerHTML = AREAS.map((a) => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join("");
  $("aType").innerHTML = TYPE_LIST.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  $("aTags").innerHTML = TAGS.map(
    (t) => `<button type="button" class="chip" data-t="${esc(t)}" aria-pressed="false">${esc(t)}</button>`
  ).join("");

  $("aTags").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const t = chip.dataset.t;
    if (selectedTags.has(t)) selectedTags.delete(t);
    else selectedTags.add(t);
    chip.classList.toggle("on", selectedTags.has(t));
    chip.setAttribute("aria-pressed", String(selectedTags.has(t)));
  });

  $("addForm").addEventListener("submit", (e) => {
    e.preventDefault();
    $("aErr").textContent = "";
    $("aOk").textContent = "";
    const name = $("aName").value.trim();
    const area = $("aArea").value;
    if (!name) {
      $("aErr").textContent = "請輸入店名";
      return;
    }
    const existing = allShops(loadStore());
    if (existing.some((x) => x.name === name && x.area === area)) {
      $("aErr").textContent = "這個區域已經有同名店家了";
      return;
    }

    const rec = {
      id: newShopId(),
      name,
      area,
      type: $("aType").value,
      price: $("aPrice").value,
      tags: Array.from(selectedTags),
      note: $("aNote").value.trim(),
      rating: Number($("aRate").value) || 0,
      seed: false,
      t: Date.now(),
      src: "我新增的",
    };

    const { ok } = mutateStore((s) => {
      s.mine.push(rec);
    });
    $("aOk").textContent = ok
      ? `已加入「${name}」（${areaName(area)}）`
      : "已加入，但瀏覽器限制無法長期儲存。";
    e.target.reset();
    selectedTags.clear();
    $("aTags").querySelectorAll(".chip").forEach((c) => {
      c.classList.remove("on");
      c.setAttribute("aria-pressed", "false");
    });
  });

  $("hiddenList").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-restore]");
    if (!btn) return;
    const id = btn.dataset.restore;
    mutateStore((s) => {
      s.hidden = s.hidden.filter((h) => h !== id);
    });
  });

  $("restoreAllBtn").addEventListener("click", () => {
    mutateStore((s) => {
      s.hidden = [];
    });
  });

  $("exportBtn").addEventListener("click", () => {
    $("backupErr").textContent = "";
    $("backupOk").textContent = "";
    const payload = JSON.stringify(loadStore(), null, 2);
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
    if (file.size > MAX_IMPORT_BYTES) {
      $("backupErr").textContent = "備份檔案超過 500 KB 上限";
      return;
    }
    const text = await file.text();
    const res = validateImportPayload(text);
    if (!res.ok) {
      $("backupErr").textContent = res.error;
      return;
    }
    const { ok } = mutateStore((s) => {
      s.mine = res.data.mine;
      s.ratings = res.data.ratings;
      s.prices = res.data.prices || {};
      s.hidden = res.data.hidden;
    });
    $("backupOk").textContent = ok
      ? `已還原 ${res.data.mine.length} 筆自訂店家與評分紀錄。`
      : "已套用，但無法寫入 localStorage。";
  });

  renderHiddenList();
  subscribeStore(renderHiddenList);
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) renderHiddenList();
  });
}

init();
