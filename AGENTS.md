# blackbox-bomb 專案規範

- 本專案為 `C:\projects\webApp\blackbox-bomb` 獨立 Git 儲存庫，對應 GitHub Pages `https://peterkuo.github.io/blackbox-bomb/`。
- 開工前先讀 `C:\projects\webApp\webapp-kit\AGENTS.md`、`docs/TASTE.md`、`publishing.md`、`docs/LOCKING.md`，以及本專案 `docs/HANDOFF.md` 與 `docs/KNOWLEDGE.md`。
- 視覺嚴守 `TASTE.md`：Dieter Rams／Braun 極簡霧面機械儀表質感（高對比陶白題卡＋霧面石墨機身＋訊號橘紅指示），等寬 `tabular-nums` 不抖動數字，統一線條 SVG 圖示，禁用廉價 emoji 當主介面圖示與浮誇霓虹。
- 核心鐵律：進行中畫面（`#screenPlay`）**絕不顯示精準剩餘秒數或線性倒數條**，僅透過 WebAudio 合成心跳滴答音＋同心圓光環脈動隨剩餘時間加速（含 ±4% 抖動）傳達緊迫感。
- 版號格式：`v001` 起算三位數，Beta 期間頁首版號旁顯示 `v001 · Beta by TaiOne`（純文字不可點擊）。
- 100% 純靜態離線可用：零外部 CDN、純 WebAudio 合成音效、含 `offline.html` 與雙快取 `sw.js`、GoatCounter 統計僅限 `https://peterkuo.github.io/blackbox-bomb/`。
- 寫入前先向 `webapp-kit` 取得 `blackbox-bomb` 鎖；跑無頭瀏覽器前以 `concurrency-gate.mjs acquire-slot` 取槽。
