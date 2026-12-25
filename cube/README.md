# 方塊教室

繁體中文的 3D 魔術方塊教學網站，純靜態、不需要建置。部署後網址是 `/cube/`。

## 內容

- 3×3：層先法、CFOP（F2L 41、OLL 57、PLL 21、二步法 16）、Roux、ZZ、Petrus
- 2×2：層先法、Ortega、CLL 40
- 盲解：Speffz 編碼、Old Pochmann、M2、三循環觀念、記憶練習
- 解題器：輸入打亂公式或塗色，比較各種解法的步數並逐步播放
- 計時器：隨機狀態打亂、五次與十二次平均

## 本機預覽

使用 ES modules，需要透過伺服器開啟：

```
python3 -m http.server 8000   # 在儲存庫根目錄執行，再開 http://localhost:8000/cube/
```

## 測試

```
node cube/tests/verify.mjs [次數]
```

逐條驗證所有公式，並讓每種解題器解開隨機打亂。修改 `js/data/` 或 `js/solve/` 之後請執行一次。

## 介面規則

- 課文標題加上 `data-s="名稱"` 就會列入頁內目錄，並有自己的連結（例如 `#beginner-4`）。
- 捲到某一節時，方塊會換成該節的第一個示範；播放中、逐步到一半，或 `load()` 帶 `hold: true` 時不換。
- 版面有三種：左右並排、上下排列（直式手機）、橫拿手機。斷點條件在 `css/style.css`，要和 `js/ui.js` 的 `stacked()` 一致。
- 學習進度、塗色、成績都存在瀏覽器的 localStorage，鍵名開頭是 `cube.`。

## 計時規則

比賽模式依 WCA 規則（2026-04-01 與 2027-01-02 兩版）。改規則時看這兩處：

- `js/core/times.js`：觀察判罰、+2、捨去與平均的算法，由 `tests/verify.mjs` 檢查。
- `js/pages/mat.js`：全螢幕計時器的流程（觀察 → 雙手按住 → 放開開始 → 雙手停止 → 判定）。

訣竅頁的公式與步數寫在 `js/data/tips.js`，文字裡的說法也由 `tests/verify.mjs` 檢查。

## 手機版面

- 直式手機是上下排列：上方固定的方塊區，左邊文字、右邊方塊。`.st-view` 的內距就是 3D 方塊要避開的範圍，`js/view/cube3d.js` 會依它縮放和置中。
- 往下讀會收起頂列（`html.deep`），打字時會收起方塊（`body.typing`），都在 `js/main.js`。
- 上下排列的條件寫在 `css/style.css` 和 `js/ui.js` 的 `stacked()`，兩邊要一致。

## 結構

| 位置 | 用途 |
| --- | --- |
| `js/core/` | 方塊狀態、轉動、公式解析 |
| `js/data/` | 公式資料 |
| `js/solve/` | 各種解法的解題器（在 Web Worker 執行） |
| `js/view/` | 3D 方塊、播放器、SVG 圖解 |
| `js/pages/` | 各頁內容 |
| `vendor/` | three.js 0.180.0（MIT） |
