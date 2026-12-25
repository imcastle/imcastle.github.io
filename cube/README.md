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

## 結構

| 位置 | 用途 |
| --- | --- |
| `js/core/` | 方塊狀態、轉動、公式解析 |
| `js/data/` | 公式資料 |
| `js/solve/` | 各種解法的解題器（在 Web Worker 執行） |
| `js/view/` | 3D 方塊、播放器、SVG 圖解 |
| `js/pages/` | 各頁內容 |
| `vendor/` | three.js 0.180.0（MIT） |
