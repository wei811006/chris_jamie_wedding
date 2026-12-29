# Proposal

## Why

賓客送出回覆後只看到一次感謝畫面，之後容易忘記自己有沒有填過、填了幾位或選了哪種喜帖。新人希望送出後寄一封確認信給賓客，信裡列出這次填寫的內容，方便賓客日後查看；需要修改時也能從信裡回到網站重新填寫。

## What Changes

- Email 欄位改為**每個人都會看到**：
  - 選「電子喜帖」或「都要」時仍為必填（寄電子喜帖用）。
  - 選「紙本喜帖」或「都不要」時為選填，說明「填了會寄一封確認信給你」。
  - 有填就要通過 Email 格式驗證。
- 送出成功後，Apps Script 以試算表擁有者的 Gmail 寄出一封確認信到賓客填的 Email：
  - 寄件人名稱「駿傑 & 芸巧」，主旨「已收到你的出席回覆 ♡ 駿傑 & 芸巧 2027.03.13」。
  - 內容：問候、依是否出席的感謝文案、這次填寫的全部內容、婚宴時間地點（會出席才列）、「要修改請回網站重新填寫，以最新一筆為準」與網站連結。
  - HTML 信件附純文字版本。
- 寄信失敗（超過每日額度、Email 無效）不影響寫入試算表與網站顯示成功。
- 防濫用：同一個 Email 在 10 分鐘內只寄一封；信件內容固定，不能由送出者自訂主旨或寄送其他內容。
- 感謝畫面在有寄出確認信時，多一行「確認信已寄到 xxx@xxx」。

## Capabilities

### New Capabilities
（無）

### Modified Capabilities
- `rsvp-form`：修改「依喜帖形式條件顯示聯絡資訊」（Email 改為人人可選填）與「送出狀態回饋」（感謝畫面顯示確認信寄送結果）。
- `rsvp-storage`：修改「接收回覆」（回應多一個 mailed 欄位），新增「寄送確認信」需求。

## Impact

- 修改：`index.html`、`js/app.js`（Email 欄位顯示與驗證、送出資料、感謝畫面）、`apps-script/Code.gs`（Email 驗證、寄信、防濫用）、`apps-script/test/*`（MailApp／CacheService 模擬與測試）、`docs/SETUP.md`（重新授權與更新部署步驟）、`mockup/index.html`。
- 新增：`mockup/email.html`（確認信樣式預覽，僅供確認）。
- 部署：Apps Script 多了「代表你寄送電子郵件」權限，需重新授權一次，並用「管理部署作業 → 新版本」更新，網址不變。
- 限制：一般 Gmail 帳號每天最多寄給 100 位收件人。
- 依賴：`rsvp-form`、`rsvp-storage` 目前仍在 `add-wedding-rsvp-site` change 中，archive 時須先 archive 該 change。
