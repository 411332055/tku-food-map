# 淡江周邊美食地圖（`tku-food-map`）

淡江大學淡水校園周邊 **2 km 美食地圖**與隨機抽籤網頁（免建置純靜態架構，發布於 GitHub Pages）。

- **線上使用**：https://411332055.github.io/tku-food-map/

## ✨ 功能與設計特色

- **100% 自製雙色 SVG 圖標系統**（零 Emoji）：
  - 專屬品牌／PWA 圖標（`icon.svg` + `manifest.webmanifest`），淺色與深色分頁皆清晰。
  - 11 類美食自製線條圖標（`icons.js`：便當、燒臘、麵食、小吃、火鍋、炭烤、早餐、甜品、素食、飲料、其他）與全套 UI 動作圖標。
- **淡江校園 2 km 周邊 32 間內建店家**：涵蓋校內・松濤館、大學城、大田寮、水源街、學府路、英專路、北新路（整合《淡江時報》與淡江周邊精選店家）。
- **互動式無障礙 SVG 地圖**：Pin 數字即時反映當前篩選數量，支援鍵盤操作（`Tab` / `Enter` / `Space`）與重繪焦點保留。
- **即時搜尋與多維度篩選**：支援中文輸入法組字（IME）、關鍵字搜尋、價位／飲食標籤／評分排序、一鍵清除篩選與「在 Google 地圖查看」。
- **暖紙淺色 / 暖炭深色主題切換** + **JSON 備份匯出／匯入**（含嚴格欄位驗證與恢復隱藏店家）。

## 📁 檔案結構

```text
tku-food-map/
├── index.html              # 主頁面（含防閃爍主題初始化）
├── styles.css              # 暖紙淺色 / 暖炭深色 CSS 變數與 RWD 樣式
├── core.js                 # 純邏輯模組（32 間店家資料、篩選、轉義、Google 地圖連結、JSON 驗證）
├── icons.js                # 11 類美食與 UI 自製 SVG 圖標庫
├── app.js                  # 互動控制、無障礙地圖、IME 搜尋、抽籤鎖定與 localStorage 持久化
├── icon.svg                # 品牌與 PWA 圖標
├── manifest.webmanifest    # PWA 設定（./ 相對路徑）
├── qr.png                  # 線上網址 QR Code
├── tests/smoke.test.mjs    # Node 內建 node:test 自動化檢查
└── README.md               # 專案說明
```

## 🧪 自動化檢查

```powershell
node --test tests/smoke.test.mjs
```
