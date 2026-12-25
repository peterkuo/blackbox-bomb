# 專案交接（blackbox-bomb）

## 目標與使用情境
- 產品名稱：`blackbox-bomb`（黑盒子定時炸彈｜Blackbox Bomb），`v001 · Beta`。
- 定位：A 級隱藏秒數心跳加速傳手機接龍遊戲，適用於飯局聚會、露營車上無酒精、家庭親子與極速分類破冰，100% 純靜態離線可用、無摔機風險。

## 使用者已確認的偏好、專案例外及原因
- 使用者全權授權一次完成實作、驗收、Git 提交、GitHub 建倉、GitHub Pages 發布、投遞箱排入公開目錄與對話封存。
- 視覺採 Dieter Rams／Braun 霧面石墨機身＋陶白題卡＋訊號橘紅指示，禁用廉價 emoji 主圖示與浮誇霓虹。
- 進行中畫面嚴格隱藏精準剩餘秒數，僅靠心跳滴答音效與同心圓脈動加速逼近。
- Beta 階段說明：介面外殼與 `tools/directory-names.json` 完整支援 18 語系（含 `ar` RTL）；內建 280 題原創題庫提供繁體中文（140 題）與英文（140 題），其餘語言自動對應英文題庫（可另於「？」新增自訂題庫）。

## 檔案分工、資料保存、版本與快取機制
- 核心檔案：`index.html`、`style.css`、`app.js`、`bomb-packs.js`、`locales.js`、`version.js`、`site.js`、`download.js`、`versions.js`、`sw.js`、`manifest.webmanifest`、`offline.html`。
- 工具腳本：`tools/icons.mjs`、`tools/offline.mjs`、`tools/prepare-preview.mjs`、`tools/preview.mjs`、`tools/history.mjs`、`tools/publish.mjs`、`tools/verify.mjs`、`tools/smoke.mjs`、`tools/directory-names.mjs`、`tools/directory-names.json`。
- 資料保存（純本機 `localStorage`）：`blackbox-bomb:lang`、`blackbox-bomb:sound`、`blackbox-bomb:prefs`、`blackbox-bomb:custom`、`blackbox-bomb:best`。
- 快取策略：`sw.js` 分離 `manual` 與 `browser` 兩套快取，進行中（`roundState === 'armed'`）禁止自動重整。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` / `node tools/offline.mjs` 產製 `offline.html`，內含完整 CSS、核心 JS 與 MIT `LICENSE`，無網路連線與統計腳本。
- 授權與素材見 `docs/RIGHTS.md` 與根目錄 `LICENSE`（MIT © 2026 TaiOne）。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25：依 `webapp-kit` 最新 `AGENTS.md`、`docs/TASTE.md`、`publishing.md`、`docs/LOCKING.md` 建立，參照近期 `tilt-charades` Beta 結構並補入 `docs/WEBAPP-RULES.md` 快照。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- Local 清單與公開目錄投遞箱狀態：建置完成後更新。

## 本機預覽、測試、建置及發布指令
```bash
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node tools/smoke.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/blackbox-bomb`（`main` 分支）
- Pages 正式網址：`https://peterkuo.github.io/blackbox-bomb/`
- 發布狀態：進行中（將於發布驗證後回填完整 commit SHA 與實測結果）。

## 如何查核線上版本與本機待發布內容
- 正式站檢查：`https://peterkuo.github.io/blackbox-bomb/version.js` 應回傳 `const RELEASE = 'v001';` 且首頁顯示 `v001 · Beta by TaiOne`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，僅於 `https://peterkuo.github.io/blackbox-bomb/` 連線開啟時以固定路徑 `/blackbox-bomb/` 匿名送出一次。

## 已測項目與結果、實機待測項目
- 自動化測試：待執行並回填。
- 實機待測：iOS Safari / Android Chrome 之 WebAudio 自動解鎖、震動回饋（iOS Safari 不支援 `navigator.vibrate`，僅靠爆閃與音效）、Screen Wake Lock 與主畫面安裝名稱。

## 已知限制與下一步
- iOS Safari 不支援 `navigator.vibrate()`，引爆高潮主要以全螢幕高對比爆閃＋合成警笛呈現。
- 目前本機 `gh` OAuth token 僅含 `gist, read:org, repo`（未含 `workflow` scope），首次發布未包含 `.github/workflows/verify.yml`；後續若使用者補授權 `workflow` scope 可再補上 GitHub Actions workflow。
- 後續若轉正正式版，可視實玩回饋擴充更多語系內建題庫或音效參數微調。
