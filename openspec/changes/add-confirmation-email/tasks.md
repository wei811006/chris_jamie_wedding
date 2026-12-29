# Tasks

## 0. Mockup 確認（實作前置閘門）

- [x] 0.1 在 `mockup/index.html` 調整 Email 欄位（一律顯示、依喜帖形式切換必填／選填）與感謝畫面的確認信訊息，並在桌機與 375px 手機確認
- [x] 0.2 新增 `mockup/email.html` 預覽確認信（會出席／無法出席兩種），在桌機與手機寬度確認版面
- [x] 0.3 新人確認 mockup，回饋已更新到 mockup 與 specs（確認後才進入第 1 組）

## 1. 表單（rsvp-form）

- [x] 1.1 `index.html`：Email 欄位移出條件區塊，放在喜帖形式下方，加上選填說明
- [x] 1.2 `js/app.js`：依喜帖形式切換 Email 標籤與必填；有填就驗證格式；送出資料一律帶 Email
- [x] 1.3 `js/app.js`：感謝畫面依回應的 `mailed` 顯示確認信訊息

## 2. 寄信（rsvp-storage）

- [x] 2.1 `Code.gs`：Email 驗證改為「電子喜帖／都要必填，其他有填才驗證」
- [x] 2.2 `Code.gs`：寫入後寄出確認信（HTML＋純文字、HTML 跳脫、寄件人名稱），檢查每日額度並 catch 錯誤
- [x] 2.3 `Code.gs`：以 CacheService 限制同一 Email 10 分鐘一封，回應加上 `mailed`
- [x] 2.4 `apps-script/test`：加入 MailApp／CacheService 模擬，測試有／無 Email、額度用完、10 分鐘內重送、HTML 跳脫

## 3. 文件與部署

- [x] 3.1 `docs/SETUP.md`：重新貼上 Code.gs、執行 testWrite 重新授權、以「管理部署作業 → 新版本」更新的步驟
- [ ] 3.2 使用者更新 Apps Script 後，從網站實際送出一筆（含 Email），確認收到確認信且試算表正確
