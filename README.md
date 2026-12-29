# 淡江美食地圖（`tku-food-map`）

淡江大學淡水校園周邊 **2 km 多頁式美食探索與抽籤網站**（免建置純靜態 MPA，發布於 GitHub Pages）。

- **線上使用**：https://411332055.github.io/tku-food-map/

## 頁面架構（5 頁多頁式 MPA）

| 頁面 | 檔案 | 說明 |
|---|---|---|
| **探索（首頁）** | `index.html` | 搜尋、區域膠囊、原生 `<dialog>` 篩選抽屜、店家卡片清單 |
| **分區地圖** | `map.html` | 全螢幕互動分區示意圖，點區域徽章展開底部店家清單 Sheet（零 API Key / 離線可用） |
| **抽籤** | `draw.html` | 專注的「今天吃什麼」隨機抽籤舞台（支援沿用篩選條件） |
| **新增與管理** | `add.html` | 新增口袋名單、逐筆／全部恢復已隱藏店家、JSON 匯出／還原 |
| **店家詳情** | `shop.html?id=...` | 完整筆記、評分、Google 地圖導航、分享與隱藏／刪除（區分隱藏與僅本機自訂店） |

## 設計與技術亮點

- **手機原生 App 體驗**：固定底部導覽列（支援 iOS `viewport-fit=cover` 與 `env(safe-area-inset-bottom)`），桌面自動切換頂部水平導覽與雙欄篩選側欄。
- **零 Emoji 自製 SVG 圖標系統**：11 類美食線條圖標＋導覽／操作圖標＋自帶暖底品牌 `icon.svg`。
- **乾淨雙主題**：暖奶油淺色 / 現代炭黑深色（同步 inline 防閃爍 script＋跨分頁 `storage` 與 `pageshow` bfcache 同步）。
- **URL Query 跨頁狀態**：`探索`、`地圖`、`抽籤` 透傳篩選參數，全站統一 `?v=4` 快取版本。

## 驗證

```powershell
node --test tests/smoke.test.mjs
```
