# 淡江美食地圖（`tku-food-map`）

淡江大學淡水校園周邊 **2 km 多頁式美食探索與抽籤網站**（免建置純靜態 MPA，發布於 GitHub Pages）。

- **線上使用**：https://411332055.github.io/tku-food-map/

## 實際店家資料來源

內建 **420 間真實店名與座標**之淡江周邊 2 km 店家（`js/shops-data.js`，其中 229 間附真實門牌地址、全部含距校園距離 `distM`），由公開資料庫 **OpenStreetMap Overpass API**（`© OpenStreetMap contributors`，ODbL 授權）擷取並按距離與街道分類至 8 大區域（校內・松濤館、大學城、大田寮、水源街、學府路、英專路、北新路、淡水站・老街）。

### 更新店家資料
```powershell
node scripts/fetch-osm-shops.mjs
# 選填：若你有 Google Maps Places API Key，可批次補齊官方價位
# $env:GOOGLE_MAPS_API_KEY="..."; node scripts/fetch-google-prices.mjs
node --test tests/smoke.test.mjs
```

## 頁面架構（5 頁多頁式 MPA）

| 頁面 | 檔案 | 說明 |
|---|---|---|
| **探索（首頁）** | `index.html` | 搜尋、8 區快速膠囊、原生 `<dialog>` 篩選抽屜（含「距校近→遠」排序）、分批載入 420 間卡片清單 |
| **分區地圖** | `map.html` | 全螢幕互動分區示意圖，點區域圓點展開該區店家清單 Sheet |
| **抽籤** | `draw.html` | 專注的「今天吃什麼」隨機抽籤舞台（沿用篩選條件） |
| **新增與管理** | `add.html` | 新增口袋名單、逐筆／全部恢復已隱藏店家、JSON 匯出／還原 |
| **店家詳情** | `shop.html?id=...` | 完整門牌地址與距離、評分、Google 地圖精準搜尋導航、分享與隱藏／刪除 |

## 驗證

```powershell
node --test tests/smoke.test.mjs
```
