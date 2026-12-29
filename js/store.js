import { SCHEMA_VERSION, STORAGE_KEY, THEME_KEY } from "./core.js?v=7";

let memoryStore = { version: SCHEMA_VERSION, mine: [], ratings: {}, prices: {}, hidden: [] };
let storageAvailable = true;
const storeListeners = new Set();
const themeListeners = new Set();

function normalizeStore(raw) {
  if (!raw || typeof raw !== "object") {
    return { version: SCHEMA_VERSION, mine: [], ratings: {}, prices: {}, hidden: [] };
  }
  return {
    version: SCHEMA_VERSION,
    mine: Array.isArray(raw.mine) ? raw.mine : [],
    ratings: raw.ratings && typeof raw.ratings === "object" ? { ...raw.ratings } : {},
    prices: raw.prices && typeof raw.prices === "object" ? { ...raw.prices } : {},
    hidden: Array.isArray(raw.hidden) ? raw.hidden : [],
  };
}

export function isStorageAvailable() {
  return storageAvailable;
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    storageAvailable = true;
    memoryStore = raw ? normalizeStore(JSON.parse(raw)) : normalizeStore(null);
  } catch {
    storageAvailable = false;
  }
  return memoryStore;
}

export function mutateStore(mutator) {
  const latest = loadStore();
  mutator(latest);
  memoryStore = normalizeStore(latest);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryStore));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  for (const cb of storeListeners) cb(memoryStore);
  return { ok: storageAvailable, store: memoryStore };
}

export function subscribeStore(cb) {
  storeListeners.add(cb);
  return () => storeListeners.delete(cb);
}

export function getTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Ignore restricted storage
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme) {
  const isDark = theme === "dark";
  if (isDark) {
    document.documentElement.dataset.theme = "dark";
  } else {
    delete document.documentElement.dataset.theme;
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isDark ? "#0d0f13" : "#e05a33");
  for (const cb of themeListeners) cb(theme);
}

export function setTheme(theme) {
  const next = theme === "dark" ? "dark" : "light";
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore
  }
  applyTheme(next);
}

export function subscribeTheme(cb) {
  themeListeners.add(cb);
  return () => themeListeners.delete(cb);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      const next = loadStore();
      for (const cb of storeListeners) cb(next);
    }
    if (e.key === THEME_KEY || e.key === null) {
      applyTheme(getTheme());
    }
  });

  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      try {
        if (!localStorage.getItem(THEME_KEY)) {
          applyTheme(getTheme());
        }
      } catch {
        applyTheme(getTheme());
      }
    });
  }
}
