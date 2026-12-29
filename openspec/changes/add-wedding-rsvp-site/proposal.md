# Proposal

## Why

Chris & Jamie 將於 2027/3/13（六）中午 12:00 在台北喜來登舉辦婚宴，需要向親友收集出席與寄送喜帖的資訊。Google 表單樣式制式、缺乏個性，新人希望改用一個手繪風格、帶有輕柔動畫的專屬網站，讓賓客「拆喜帖」後填寫回覆，同時資料仍要穩定地匯入 Google Sheets 方便統計。

## What Changes

- 新增一個可部署到 GitHub Pages 的靜態網站（無後端伺服器、無建置流程）。
- 開場畫面：手繪新郎新娘與紅色信封，標題「Chris & Jamie 有一封信要給你」，點擊「拆開喜帖」播放開信動畫後進入喜帖內容；提供「略過動畫」。
- 喜帖資訊區：新人名字、日期時間（2027/3/13 中午 12:00）、地點（台北喜來登）與地圖連結。
- 出席回覆表單：姓名、男／女方親友、是否出席、出席人數、素食、兒童椅、喜帖形式（電子／紙本／都要／都不要）、依喜帖形式條件顯示的 Email／地址、給新人的話。
- 送出後透過 Google Apps Script Web App 寫入指定 Google Sheet，並向賓客顯示成功或失敗狀態。
- 一份 Apps Script 原始碼與部署說明，讓新人能在自己的 Google 帳號下建立試算表與 Web App。

## Capabilities

### New Capabilities
- `invitation-site`: 喜帖網站的呈現行為——開場動畫、拆信互動、略過動畫、喜帖資訊、手機與桌機版面、減少動態偏好。
- `rsvp-form`: 出席回覆表單的欄位、條件顯示規則、前端驗證與送出流程中對賓客可見的狀態。
- `rsvp-storage`: 回覆資料寫入 Google Sheets 的介面契約——接收格式、伺服器端驗證、寫入欄位、回應格式與防濫用。

### Modified Capabilities
（無，這是全新專案）

## Impact

- 新增檔案：網站前端（HTML／CSS／JS、手繪 SVG 素材）、`apps-script/Code.gs`、部署說明文件。
- 外部依賴：Google Sheets、Google Apps Script Web App（新人的 Google 帳號）、GitHub Pages、Google Fonts（手寫風中文字型）。
- 不在本次範圍：交通資訊（新人另有規劃，之後以獨立 change 加入）。
- 個資：會收集姓名、Email、郵寄地址，資料只存放於新人的 Google Sheet，網站本身不保存。
