# 專案交接（blackbox-bomb）

## 目標與使用情境
- 產品名稱：`blackbox-bomb`（黑盒子定時炸彈｜Blackbox Bomb），`v002 · Beta`。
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
- Local 清單：`catalog.mjs --add blackbox-bomb "黑盒子定時炸彈"` 已登記；`--refresh` 因本機連線 `peterkuo.github.io:443` 逾時而中止（待網路恢復後刷新核對遠端欄）。
- 公開目錄投遞箱：已透過 `directory-queue.mjs enqueue blackbox-bomb --version v001 --url https://peterkuo.github.io/blackbox-bomb/ --sha 335625531b76f9ab59a687bbaa624354159cffe3` 排入待合併佇列（不搶 `webApps` 鎖）。

## 本機預覽、測試、建置及發布指令
```bash
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
node tools/smoke.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/blackbox-bomb`（公開，`main` 分支）
- 發布提交 SHA：`335625531b76f9ab59a687bbaa624354159cffe3`（`v001 · Beta`）
- Pages 來源：`main` 根目錄（`/`），`https_enforced: true`
- Pages 部署狀態：`built`（`2026-12-25T09:17:47Z`，`error: null`）
- Pages 正式網址：`https://peterkuo.github.io/blackbox-bomb/`

## 如何查核線上版本與本機待發布內容
- 正式站檢查：`https://peterkuo.github.io/blackbox-bomb/version.js`（GitHub API 遠端檔案確認為 `const RELEASE = 'v001';`），首頁顯示 `v001 · Beta by TaiOne`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，僅於 `https://peterkuo.github.io/blackbox-bomb/` 連線開啟時以固定路徑 `/blackbox-bomb/` 匿名送出一次。

## 已測項目與結果、實機待測項目
- **2026-12-26 `v002` 修繕（依 `docs/REVIEW.md` Top 3 與關鍵 Bug）**：
  - 進行中頂欄鎖定防誤觸（`roundState === 'armed'` 隱藏 `#language`、`#help` 僅留 `#btnSound`），移除頂欄重複的 `#btnShareTop`，`#btnAbort` 改為兩段式點擊確認並補足 `44px` 熱區（R099/R100）。
  - 統一 PASS 懲罰計數語意：`#passCounterBadge` 改為 `−3s ×N` 並修正 `updatePlayBadges()` 讀取 `state.penalties`；單題自訂牌組禁用 `#btnPass` 避免白扣 3 秒。
  - 小手機首屏瘦身（緊湊內距與按鈕高度、`@media (hover: none), (pointer: coarse)` 隱藏 `.key-hint`）＋點擊空自訂題庫或新增的「編輯」鈕直達 `#customWordsInput`；補齊設定頁與結算頁 `Enter`/`Space` 鍵盤流與 R098 `popover="manual"` Top Layer Toast。
  - 視覺脈動外擴至 `#dialHousing` 與題卡外緣光暈、新增靜音模式標籤 `#muteAlertBadge` 與開局靜音 Toast、以及 `visibilitychange` 切背景凍結剩餘引信時間並於回前景恢復提示；18 語系補齊 6 組新鍵值並重建 `offline.html`。
- `node --test tools/verify.mjs`：21/21 通過。
- `webapp-kit/tools/stability-lint.mjs blackbox-bomb`：0 error(s), 0 warn(s)。
- `webapp-kit/tools/stability-smoke.mjs blackbox-bomb`：5/5 gates 通過。
- 無頭 Edge CDP 完整 E2E：手機 `390×844`（`zh-TW`／`de`／`ar` RTL）、桌機 `1280×800` 鍵盤快捷鍵（`Space`/`P`/`Esc`）、`file://offline.html`、防連點 220ms 去抖、隱藏秒數零洩漏、PASS −3s 引爆、最長連勝紀錄持久化、同題接龍模式、自訂題庫 CRUD 均全數通過且截圖視覺檢視 OK。
- 正式站直連註記：GitHub API 確認 `status: built` 且遠端 `version.js` 為 `v001`；本機執行環境連往 `peterkuo.github.io:443` 逾時（與同機其他 App 狀態一致），待外部網路／手機實機直接開啟正式網址複核。
- 實機待測：iOS Safari / Android Chrome 之 WebAudio 自動解鎖、震動回饋（iOS Safari 不支援 `navigator.vibrate`，僅靠爆閃與音效）、Screen Wake Lock 與主畫面安裝名稱。

## 已知限制與下一步
- iOS Safari 不支援 `navigator.vibrate()`，引爆高潮主要以全螢幕高對比爆閃＋合成警笛呈現。
- 目前本機 `gh` OAuth token 僅含 `gist, read:org, repo`（未含 `workflow` scope），首次發布未包含 `.github/workflows/verify.yml`；後續若使用者補授權 `workflow` scope 可再補上 GitHub Actions workflow。
- 後續若轉正正式版，可視實玩回饋擴充更多語系內建題庫或音效參數微調。
