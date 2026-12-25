# blackbox-bomb 素材與授權

起始架構、雙快取 Service Worker、歷史封存與工具來自本機 `webapp-kit`（MIT 授權），保留原聲明。所有應用程式圖示（`icons/app-180.png`、`app-192.png`、`app-512.png`）由本專案 `tools/icons.mjs` 以程式幾何繪製；介面圖示皆為自行撰寫之線條 SVG；心跳滴答、機械按鈕、PASS 警鳴與引爆警報音效皆由瀏覽器 WebAudio API 即時合成，無任何外部音檔、圖片、字型或 CDN。內建題庫（繁中 140 題／英文 140 題，共 280 題）為原創編撰之日常聚會通用詞句。TaiOne 僅作個人筆名，商標沿用既有查核紀錄，不重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| `webapp-kit` 範本與共用腳本 | TaiOne / MIT | 保留 MIT 聲明 | `LICENSE`（2026-12-25） |
| `tools/icons.mjs` 產製 PNG 與內嵌 SVG | 自製 / MIT | 保留 MIT 聲明 | `LICENSE`（2026-12-25） |
| `bomb-packs.js` 內建 280 題原創題庫（中 140／英 140） | 自編 / MIT | 保留 MIT 聲明 | `LICENSE`（2026-12-25） |
| WebAudio 合成音效（`app.js`） | 自製 / MIT | 保留 MIT 聲明 | `LICENSE`（2026-12-25） |

## 歷史版本

每次封存核對原版 `LICENSE`、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨單檔，隔離 `localStorage`、限制連線與下載，不含統計。

## 瀏覽統計（2026-12-25）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑 `/blackbox-bomb/` 與標題，排除網址參數、自訂題庫、操作與輸入。見[隱私說明](https://www.goatcounter.com/help/privacy)與[使用條款](https://www.goatcounter.com/help/terms)。本機預覽、離線與下載版皆不啟用。
