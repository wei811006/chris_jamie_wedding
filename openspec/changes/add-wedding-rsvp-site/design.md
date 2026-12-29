# Design

## Context

全新專案，目錄中只有 OpenSpec 結構。動機見 proposal.md - Why；行為需求見 `specs/`。限制條件：

- 託管於 GitHub Pages：只能放靜態檔案，沒有伺服器端程式。
- 資料目的地是新人自己的 Google Sheet，由新人在自己的帳號部署 Apps Script Web App。
- 賓客多半以手機從 LINE 點開連結，需在 LINE 內建瀏覽器正常運作。
- 視覺參考：使用者提供的手繪插畫（深藍線條、淡藍西裝、粉色婚紗、紅色信封、金色愛心封蠟、米白底）。

## Goals / Non-Goals

**Goals:**
- 零建置流程：`index.html` + CSS + JS 直接推上 GitHub Pages 即可上線。
- 實作前先有可互動的 mockup 讓新人確認視覺與流程（`mockup/index.html`）。
- 新人不需寫程式即可完成 Apps Script 部署（照文件複製貼上）。

**Non-Goals:**
- 不做賓客登入、個人化邀請連結或修改既有回覆（重複送出以最新一筆為準，由新人在 Sheet 中判斷）。
- 不做後台統計頁面，統計直接在 Google Sheets 進行。
- 不寄送確認信給賓客。
- 不含交通資訊區塊：新人另有規劃，之後以獨立 change 加入。

## Decisions

### D1. 純 HTML／CSS／原生 JavaScript，不使用框架
頁面只有一個流程（開場 → 喜帖 → 表單 → 感謝），狀態少。原生 JS 不需要 npm 與建置，GitHub Pages 直接服務。
- 替代方案：Vite + React — 需要 GitHub Actions 建置，對單頁表單過重。

### D2. 插圖以內嵌 SVG 手繪，搭配 SVG 濾鏡製造筆觸抖動
人物、信封、小鳥、植物都畫成內嵌 SVG，線條使用 `stroke-linecap: round` 與略帶不規則的路徑；套用 `feTurbulence` + `feDisplacementMap` 濾鏡讓線條與色塊邊緣呈現手繪抖動，色塊加上輕微的水彩暈染（偏移的半透明底色）。按鈕與輸入框外框使用同一濾鏡或不規則 `border-radius`。
- 好處：可個別對封蠟、信封蓋、小鳥做動畫；檔案小；任何解析度都清晰。
- 替代方案：請插畫家繪製 PNG — 品質最好但需要外部資源與時間；若新人之後有真正的插畫，可直接替換 SVG 區塊（mockup 中各元素皆以 `id` 分組）。

### D3. 字型使用 Google Fonts「LXGW WenKai TC（霞鶩文楷）」
具手寫感、支援繁體中文、免費開源。以 `display=swap` 載入，fallback 為 `"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif`。

### D4. 動畫以 CSS keyframes 為主，JS 只負責切換狀態 class
- 待機：小鳥上下飄動＋翅膀擺動（4–6 秒循環）、植物輕微搖擺、按鈕微微浮動。
- 拆信：封蠟縮小淡出（0.4s）→ 信封蓋以 `rotateX` 翻開（0.6s）→ 卡片向上滑出（0.8s）→ 場景淡出、喜帖內容淡入（0.6s），總計約 2.4 秒。
- 表單條件欄位以 `grid-template-rows: 0fr → 1fr` 平滑展開。
- `prefers-reduced-motion` 時以媒體查詢關閉 keyframes，改成淡入。

### D5. 送出以 `fetch` POST、`Content-Type: text/plain` 傳 JSON 到 Apps Script
Apps Script Web App 的 `doPost` 不處理 CORS preflight，使用 `text/plain` 屬於 simple request，不會觸發 preflight；`ContentService` 回傳 JSON，瀏覽器可讀取結果，讓前端能正確顯示成功／失敗。Web App 部署設定：執行身分「我」、存取權「任何人」。
- 替代方案：`mode: 'no-cors'` — 無法讀取回應，不能確認是否寫入成功，不採用。
- 替代方案：隱藏 `<form>` + iframe — 同樣讀不到結果。

### D6. Apps Script 使用 `LockService` 序列化寫入，並以 `appendRow` 寫入
`LockService.getScriptLock().waitLock(10000)` 確保並行送出不互相覆蓋；Script 綁定在試算表（container-bound），以 `SpreadsheetApp.getActive()` 取得目標，不需設定試算表 ID。

### D7. Web App URL 放在 `config.js`
前端唯一需要新人填的設定是 Web App URL，獨立成 `config.js`，避免動到主程式。

### D8. 專案結構
```
/
├─ index.html          # 正式網站
├─ css/style.css
├─ js/app.js           # 狀態切換、表單驗證、送出
├─ js/config.js        # APPS_SCRIPT_URL
├─ apps-script/Code.gs # 貼到 Apps Script 編輯器
├─ docs/SETUP.md       # Sheet / Apps Script / GitHub Pages 部署步驟
└─ mockup/index.html   # 確認用 mockup（送出為模擬，不連線）
```

## Risks / Trade-offs

- [Apps Script 冷啟動 1–3 秒] → 前端顯示「傳送中」動畫，逾時設為 15 秒後顯示重試。
- [Web App URL 公開在前端，可能被灌資料] → 誘餌欄位＋伺服器端驗證；數量不大時新人可在 Sheet 中手動清除。
- [LINE 內建瀏覽器對 Google Fonts 或動畫支援差異] → 字型有 fallback；動畫只用 transform／opacity，實作階段以 iOS Safari 與 Android Chrome 實測。
- [SVG 手繪感不如真正插畫] → mockup 先讓新人確認；元素以 `id` 分組，日後可替換成插畫家作品。
- [重新部署 Apps Script 會改變 URL] → SETUP.md 說明使用「管理部署作業 → 編輯 → 新版本」以保留同一個 URL。

## Migration Plan

1. 新人確認 mockup。
2. 實作正式網站與 Apps Script。
3. 新人建立 Google Sheet → 貼上 `Code.gs` → 執行測試函式確認寫入 → 部署 Web App → 把 URL 填入 `config.js`。
4. 推上 GitHub 並啟用 Pages，以手機實際送出一筆確認 Sheet 收到。
回滾：GitHub Pages 退回上一個 commit；Apps Script 可在部署管理中切回舊版本。

## Open Questions

- 是否要加上「回覆截止日」顯示；不影響架構，新人決定後補一行文字即可。
