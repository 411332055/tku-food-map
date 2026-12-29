const baseSvg = (body, cls = "ico") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const TYPE_ICONS = {
  "便當/簡餐": baseSvg(
    `<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M12 5v14M3.5 12H12M12 10h8.5"/>`
  ),
  "燒臘": baseSvg(
    `<ellipse cx="12" cy="14" rx="7.5" ry="5"/><path d="M8 14c1.2-2 6.8-2 8 0M9 6.5l1.5 2.5M14.5 6l-1 3"/>`
  ),
  "麵食/水餃": baseSvg(
    `<path d="M4 12h16a8 8 0 0 1-16 0Z"/><path d="M8 19.5h8M7 5l11 3.5M7 8.5l11 1.5"/>`
  ),
  "小吃": baseSvg(
    `<path d="M12 3v18"/><circle cx="12" cy="7.5" r="2.2"/><circle cx="12" cy="13" r="2.2"/><path d="M9.5 18.5h5"/>`
  ),
  "火鍋": baseSvg(
    `<path d="M4.5 12.5h15a7.5 7.5 0 0 1-15 0Z"/><path d="M2.5 12.5h2M19.5 12.5h2M9 5.5c0 1.4-1 2-1 3.2M12 4.5c0 1.4-1 2-1 3.2M15 5.5c0 1.4-1 2-1 3.2"/>`
  ),
  "炭烤/宵夜": baseSvg(
    `<path d="M12 3.5c2.2 2.4 4.5 4.6 4.5 7.5a4.5 4.5 0 1 1-9 0c0-1.6.7-3 1.7-4.2.3 1.4 1.3 2.2 2.3 2.2-.3-2 .1-3.8.5-5.5Z"/><path d="M5 19.5h14"/>`
  ),
  "早午餐/速食": baseSvg(
    `<path d="M4.5 11.5L12 5l7.5 6.5"/><rect x="5" y="11.5" width="14" height="7" rx="2"/><path d="M8 15h8"/>`
  ),
  "甜品/冰品": baseSvg(
    `<path d="M6.5 13h11l-1.5 6h-8L6.5 13Z"/><path d="M6 13a6 6 0 0 1 12 0"/><circle cx="12" cy="5.5" r="1.5"/>`
  ),
  "素食": baseSvg(
    `<path d="M19 5c-6.5 0-11 3.5-11 10 0 2 1 3.5 3 3.5 5.5 0 8-4.5 8-13.5Z"/><path d="M8 18.5C9.5 14 12.5 11 17 8.5"/>`
  ),
  "飲料/咖啡": baseSvg(
    `<path d="M7.5 8h9l-1.2 12h-6.6L7.5 8Z"/><path d="M6 8h12M13.5 3.5 12 8"/><circle cx="10.5" cy="16.5" r="1"/><circle cx="13.5" cy="15.5" r="1"/>`
  ),
  "熱炒/台菜": baseSvg(
    `<path d="M4 13.5h16a8 8 0 0 1-16 0Z"/><path d="M2 13.5h2M20 13.5h2M9 9.5l3-3 3 3"/>`
  ),
  "牛排/鐵板燒": baseSvg(
    `<rect x="3.5" y="7" width="17" height="10" rx="3"/><path d="M7 12h10M8.5 4.5v2M15.5 4.5v2"/>`
  ),
  "異國/日式": baseSvg(
    `<circle cx="12" cy="12" r="7.5"/><path d="M4.5 12h15M12 4.5a11 11 0 0 1 0 15M12 4.5a11 11 0 0 0 0 15"/>`
  ),
  "其他": baseSvg(
    `<path d="M7 4v6a2 2 0 0 0 4 0V4M9 12v8M16 4v16M16 4c2 0 3 2 3 4.5S18 12 16 12"/>`
  ),
};

export const UI_ICONS = {
  list: baseSvg(`<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>`),
  map: baseSvg(
    `<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20V6.5Z"/><path d="M9 4v13.5M15 6.5V20"/>`
  ),
  dice: baseSvg(
    `<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="15" r="1" fill="currentColor"/><circle cx="15" cy="15" r="1" fill="currentColor"/>`
  ),
  plus: baseSvg(`<path d="M12 5v14M5 12h14"/>`),
  search: baseSvg(`<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.2 4.2"/>`),
  sliders: baseSvg(`<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>`),
  close: baseSvg(`<path d="M6 6l12 12M18 6 6 18"/>`),
  back: baseSvg(`<path d="m15 18-6-6 6-6"/>`),
  reset: baseSvg(`<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>`),
  external: baseSvg(`<path d="M14 4.5h5.5V10M10.5 13.5 19.5 4.5M19 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5H10"/>`),
  share: baseSvg(`<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>`),
  sun: baseSvg(`<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>`),
  moon: baseSvg(`<path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5Z"/>`),
  download: baseSvg(`<path d="M12 4v11M7.5 11.5 12 16l4.5-4.5M4.5 19.5h15"/>`),
  upload: baseSvg(`<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M4.5 19.5h15"/>`),
  starFilled: `<svg class="ico-star on" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3.2Z"/></svg>`,
  starOutline: `<svg class="ico-star" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m12 3.2 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3.2Z"/></svg>`,
  empty: baseSvg(`<circle cx="12" cy="12" r="8.5"/><path d="M8.5 15.5c1-1.2 2.2-1.8 3.5-1.8s2.5.6 3.5 1.8M9 9.5h.01M15 9.5h.01"/>`),
};

export function getTypeIcon(type) {
  return TYPE_ICONS[type] || TYPE_ICONS["其他"];
}

export function getUiIcon(name) {
  return UI_ICONS[name] || TYPE_ICONS["其他"];
}
