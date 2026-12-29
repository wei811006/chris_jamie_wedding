# 駿傑 & 芸巧婚禮喜帖網站

手繪風格的婚禮喜帖與出席回覆網站。賓客「拆開喜帖」後可看婚紗照、婚宴資訊、交通指引小地圖並填寫回覆，資料透過 Google Apps Script 寫入新人的 Google Sheet。

- 婚宴：2027/3/13（六）12:00 入場、12:30 準時開席 · 台北喜來登大飯店
- 託管：GitHub Pages（純靜態，無建置流程）
- 資料：Google Sheets「RSVP」工作表

## 目錄結構

```
index.html             正式網站
css/style.css          樣式（手繪風、動畫）
js/app.js              開場動畫、表單驗證、送出、婚紗照燈箱、交通地圖動畫
js/config.js           ← 新人要改的設定（Apps Script 網址、廳別、截止日）
js/content.js          ← 新人要改的內容（婚紗照清單、交通步驟文字）
images/                婚紗照與首頁新郎新娘插圖（網頁用壓縮版 webp，插圖已去背）
apps-script/Code.gs    貼到 Google Apps Script 編輯器的後端程式
apps-script/test/      Code.gs 的本機測試（node apps-script/test/run.mjs）
docs/SETUP.md          從零開始的部署步驟
mockup/index.html      確認用的 mockup（送出為模擬）
openspec/              OpenSpec 規格與變更紀錄
```

## 上線步驟

照 [docs/SETUP.md](docs/SETUP.md) 操作：建立 Google Sheet → 貼上 `Code.gs` → 部署 Web App → 把網址填進 `js/config.js` → 推上 GitHub 並開啟 Pages。

## 本機預覽

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

開啟 <http://127.0.0.1:8765/>。

## 本機測試 Apps Script 邏輯

```bash
node apps-script/test/run.mjs
```
