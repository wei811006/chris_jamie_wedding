# Tasks

## 0. Mockup 確認（實作前置閘門）

- [x] 0.1 製作可互動 mockup `mockup/index.html`（開場、拆信動畫、喜帖資訊、表單條件顯示、模擬送出），並以瀏覽器開啟確認可操作
- [x] 0.2 新人確認 mockup 視覺與流程，回饋已更新到 mockup 與 specs（確認後才進入第 1 組）

## 1. 專案骨架

- [x] 1.1 建立 `index.html`、`css/style.css`、`js/app.js`、`js/config.js`，以 mockup 為基礎拆分，瀏覽器開啟 `index.html` 畫面與 mockup 一致
- [x] 1.2 新增 `README.md` 說明專案用途與目錄結構，並確認文件中列出的檔案都存在

## 2. 喜帖網站呈現（invitation-site）

- [x] 2.1 完成開場畫面與待機動畫（小鳥、植物、按鈕浮動），以 375px 與 1280px 寬度截圖確認無水平捲軸
- [x] 2.2 完成拆信動畫與「略過動畫」，量測動畫總長 ≤ 3 秒、略過時立即顯示內容
- [x] 2.3 完成喜帖資訊區，地圖連結在新分頁開啟台北喜來登
- [x] 2.4 加入 `prefers-reduced-motion` 處理，以瀏覽器模擬減少動態確認循環動畫停止、改為淡入
- [x] 2.5 封鎖 Google Fonts 請求後重新整理，確認 fallback 字型下版面不破版

## 3. 回覆表單（rsvp-form）

- [x] 3.1 實作基本欄位與必填驗證，逐一留空送出確認各欄位顯示提示
- [x] 3.2 實作出席／無法出席的條件展開與收合，確認無法出席時人數、素食、兒童椅不出現在送出資料
- [x] 3.3 實作素食份數與兒童椅張數的數量驗證（1 ≤ n ≤ 出席人數）
- [x] 3.4 實作喜帖形式與 Email／地址條件欄位，逐一測試四種選項的顯示、必填與送出資料
- [x] 3.5 實作「想對新人說的話」500 字上限與字數顯示
- [x] 3.6 實作送出狀態（傳送中、成功感謝畫面兩種文案、失敗保留內容＋重試、防重複送出），以 DevTools 離線模式驗證失敗流程

## 4. 資料寫入（rsvp-storage）

- [x] 4.1 撰寫 `apps-script/Code.gs`：`doPost` 解析 JSON、伺服器端驗證、公式注入防護、誘餌欄位、`LockService`、自動建立「RSVP」工作表與標題列、JSON 回應
- [x] 4.2 撰寫測試函式 `testWrite()`，在 Apps Script 編輯器執行後確認 Sheet 新增「[測試]」列
- [x] 4.3 撰寫 `docs/SETUP.md`：建立 Sheet、貼上 Code.gs、執行 testWrite、部署 Web App（執行身分「我」、存取「任何人」）、更新部署保留 URL、填入 `config.js`，依文件從零操作一次確認可行

## 5. 部署與整合驗證

- [ ] 5.1 推上 GitHub 並啟用 GitHub Pages，確認公開網址可開啟
- [ ] 5.2 以 iPhone Safari、Android Chrome、LINE 內建瀏覽器各送出一筆（會出席＋都要、無法出席＋都不要），確認 Sheet 各欄位正確且時間為台北時間
- [ ] 5.3 清除測試資料列，交付新人網址與 Sheet

## Workflow follow-up

- 婚禮結束、網站下線後，將此 change archive 並確認 `openspec/specs/` 產生三份主規格。
