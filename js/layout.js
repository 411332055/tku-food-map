import { filtersToSearchParams, parseFiltersFromSearch } from "./core.js?v=6";
import { getUiIcon } from "./icons.js?v=6";
import { applyTheme, getTheme, isStorageAvailable, setTheme, subscribeTheme } from "./store.js?v=6";

const NAV_ITEMS = [
  { id: "index", href: "./index.html", label: "探索", icon: "list", carryFilters: true },
  { id: "map", href: "./map.html", label: "地圖", icon: "map", carryFilters: true },
  { id: "draw", href: "./draw.html", label: "抽籤", icon: "dice", carryFilters: true },
  { id: "add", href: "./add.html", label: "新增", icon: "plus", carryFilters: false },
];

export function navHref(pageHref, filters, carryFilters) {
  if (!carryFilters) return pageHref;
  const qs = filtersToSearchParams(filters).toString();
  return qs ? `${pageHref}?${qs}` : pageHref;
}

export function initLayout(activePage) {
  const header = document.getElementById("appHeader");
  const bottomNav = document.getElementById("bottomNav");

  const renderLinks = () => {
    const filters = parseFiltersFromSearch(location.search);
    return NAV_ITEMS.map((item) => {
      const current = activePage === item.id ? ' aria-current="page"' : "";
      const href = navHref(item.href, filters, item.carryFilters);
      return `<a href="${href}"${current}>${getUiIcon(item.icon)}<span>${item.label}</span></a>`;
    }).join("");
  };

  if (header) {
    header.innerHTML = `
      <div class="header-inner">
        <a class="brand-link" href="./index.html">
          <img class="brand-logo" src="./icon.svg" alt="淡江美食地圖">
          <span class="brand-title">淡江<span>美食地圖</span></span>
        </a>
        <nav class="desk-nav" aria-label="主導覽">${renderLinks()}</nav>
        <button id="themeBtn" class="icon-btn" type="button" aria-label="切換深淺色主題"></button>
      </div>`;
  }

  if (bottomNav) {
    bottomNav.innerHTML = renderLinks();
  }

  const syncThemeBtn = (theme) => {
    const btn = document.getElementById("themeBtn");
    if (!btn) return;
    const isDark = theme === "dark";
    btn.innerHTML = getUiIcon(isDark ? "sun" : "moon");
    btn.setAttribute("aria-label", isDark ? "切換為淺色主題" : "切換為深色主題");
  };

  const currentTheme = getTheme();
  applyTheme(currentTheme);
  syncThemeBtn(currentTheme);
  subscribeTheme(syncThemeBtn);

  const btn = document.getElementById("themeBtn");
  if (btn) {
    btn.addEventListener("click", () => {
      setTheme(getTheme() === "dark" ? "light" : "dark");
    });
  }

  if (!isStorageAvailable()) {
    const warn = document.getElementById("storageWarn");
    if (warn) {
      warn.classList.remove("hidden");
      warn.textContent = "目前瀏覽器限制 localStorage，自訂店家與評分僅暫存於本次分頁。";
    }
  }
}

export function syncNavFilterLinks(filters) {
  document.querySelectorAll(".desk-nav a, .bottom-nav a").forEach((a) => {
    const hrefAttr = a.getAttribute("href") || "";
    const base = hrefAttr.split("?")[0];
    const item = NAV_ITEMS.find((n) => n.href === base);
    if (item && item.carryFilters) {
      a.setAttribute("href", navHref(item.href, filters, true));
    }
  });
}

export function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
