# blackbox-bomb 知識庫

## 🎯 願景、憲法與真人原話（神聖不可動）
- 2026-12-25 定位原話：黑盒子定時炸彈（`blackbox-bomb`）—「A 級隱藏秒數心跳加速傳手機接龍！極簡實體機械定時器質感、100% 離線、無摔機風險」。
- 核心四原則：
  1. **3 秒開局**：題庫（飯局微醺、露營車上無酒精、家庭親子、極速分類＋自訂題庫）與引爆區間（極速 15–30s／標準 20–45s／折磨 30–60s）。
  2. **隱藏剩餘秒數**：Dieter Rams 極簡機械儀表＋大字題目，絕不顯示精準剩餘秒數，只靠 WebAudio 心跳滴答音＋節奏光環脈動隨剩餘時間加速逼近。
  3. **接力與防冷場**：整面下方超大實體鍵「下一位」（支援每棒換題／同題接龍切換）；卡詞按「PASS（−3s）」瞬間換題、扣 3 秒並發出警鳴。
  4. **引爆高潮**：全螢幕高對比爆閃＋長震動＋警笛合成音，記錄存活接力次數與最長連勝紀錄，一鍵立刻再來一局。
- 2026-12-25 授權：「11個全都做。自己排程，一個對話負責一個 app。直接開工，git，gh 收尾，archive。全程自己判斷。不要問我」。

## 💡 給人看的技術真相與決策依據
- **為什麼心跳間隔加了 ±4% 抖動且不畫倒數進度條**：若用線性進度弧或完全等比例節拍，老手能默數推算引爆時間，失去黑盒子懸念。改採 60 刻度靜態錶圈＋`Math.pow(ratio, 1.45)` 指數加速曲線與 ±4% 微抖動。
- **為什麼「下一位」加了 220ms 防連點去抖**：傳遞手機時兩人拇指容易雙擊誤觸，導致多算一棒或跳過題目。
- **為什麼 PASS 按鈕採右上角輪廓框與「下一位」分離**：避免傳手機慌張時誤觸加速懲罰扣 3 秒。
- **平台限制**：iOS Safari 不支援 `navigator.vibrate()`；在該平台僅透過全螢幕高對比爆閃與警笛聲提供引爆回饋，並尊重 `prefers-reduced-motion`。
- **題庫語系策略**：介面外殼與 `tools/directory-names.json` 完整支援 18 語系（含 `ar` RTL）；內建 280 題原創題庫提供 `zh-TW`（140 題）與 `en`（140 題），其餘語系自動回退英文題庫並支援自訂題庫。

## ⭐ 核心決策與踩坑解法
- `PASS` 若扣減 3 秒後 `fuseRemainingMs <= 0`，立即觸發 `detonate()`，不留假倒數或負值。
- `sw.js` 與 `site.js` 綁定 `roundState === 'armed'` 保護：遊戲進行中即使按手動更新也不會重整頁面。
- `AudioContext` 於頁面隱藏時 `suspend()`、`pagehide` 時 `close()`，符合生命週期資源回收並通過 `stability-lint`。
- 所有 `localStorage` 與 `JSON.parse` 皆以 `try/catch` 保護，避免無痕模式或損毀儲存值造成白屏。

## 📥 近期收件區
- 2026-12-25：`v001 · Beta` 發布提交 `335625531b76f9ab59a687bbaa624354159cffe3`，GitHub Pages `https://peterkuo.github.io/blackbox-bomb/` 已 `built`（`2026-12-25T09:17:47Z`），已投遞 `directory-queue` 與登記 Local 清單；`verify.mjs` 21/21、`stability-lint` 0/0、`stability-smoke` 5/5、無頭 CDP E2E 全過。
- 2026-12-25：因本機 `gh` OAuth token 缺 `workflow` scope，首版未推送 `.github/workflows/verify.yml`（與 `spot-report`、`tilt-charades` 一致）；本機連往 `peterkuo.github.io:443` 逾時，待手機／外網實機開啟複核。
