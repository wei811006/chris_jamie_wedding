# Spec Delta

## Purpose

定義賓客回覆資料從喜帖網站送往 Google Sheets 的介面契約，確保每筆有效回覆都被完整記錄，且新人能確認資料是否正確寫入。

## ADDED Requirements

### Requirement: 接收回覆
回覆端點 SHALL 接受 HTTP POST，內容為 JSON 物件，欄位包含 name、side、attending、guests、vegetarian、childSeats、invitation、email、address、message；端點 MUST 能被 GitHub Pages 網域的瀏覽器跨網域呼叫並讀取回應。

#### Scenario: 從網站送出
- **WHEN** 瀏覽器自 GitHub Pages 網站 POST 一筆合法 JSON
- **THEN** 端點回應 `{"ok": true}`，瀏覽器可讀取該回應

### Requirement: 寫入試算表
每筆通過驗證的回覆 SHALL 以一列新增至試算表的「RSVP」工作表，欄位依序為：送出時間（Asia/Taipei）、姓名、親友別、是否出席、出席人數、素食份數、兒童椅張數、喜帖形式、Email、郵寄地址、給新人的話。工作表不存在時 MUST 自動建立並寫入標題列。

#### Scenario: 新增一筆回覆
- **WHEN** 端點收到一筆合法回覆
- **THEN** 「RSVP」工作表最後新增一列，送出時間為台北時間，其餘欄位與送出內容一致

#### Scenario: 首次寫入
- **GIVEN** 試算表中尚無「RSVP」工作表
- **WHEN** 端點收到第一筆回覆
- **THEN** 自動建立「RSVP」工作表、寫入標題列，再寫入該筆資料

### Requirement: 伺服器端驗證
端點 SHALL 重新驗證必填欄位與條件規則（同 rsvp-form），驗證失敗時 MUST NOT 寫入試算表，並回應 `{"ok": false, "error": "<原因>"}`。

#### Scenario: 缺少姓名
- **WHEN** 端點收到 name 為空字串的請求
- **THEN** 不寫入試算表，回應 ok 為 false 與錯誤原因

### Requirement: 防止公式注入
寫入試算表的文字欄位若以 `=`、`+`、`-`、`@` 開頭，端點 SHALL 在前方加上單引號，使其以純文字儲存。

#### Scenario: 姓名以等號開頭
- **WHEN** 賓客姓名填入「=HYPERLINK("x")」
- **THEN** 試算表儲存為純文字，不被當成公式執行

### Requirement: 防機器人濫用
表單 SHALL 含一個對人類隱藏的誘餌欄位；端點收到誘餌欄位有值的請求時 MUST NOT 寫入試算表，但仍回應 `{"ok": true}`。

#### Scenario: 機器人填寫誘餌欄位
- **WHEN** 請求中誘餌欄位有值
- **THEN** 試算表不新增任何資料，回應 ok 為 true

### Requirement: 並行寫入安全
多位賓客同時送出時，端點 SHALL 確保每筆回覆各自寫入獨立一列，MUST NOT 互相覆蓋。

#### Scenario: 同時送出
- **WHEN** 兩位賓客在同一秒送出回覆
- **THEN** 試算表新增兩列，內容各自完整

### Requirement: 寫入驗證工具
專案 SHALL 提供一個可在 Apps Script 編輯器中手動執行的測試函式，寫入一筆標示為測試的資料，讓新人確認試算表連線與欄位正確。

#### Scenario: 執行測試函式
- **WHEN** 新人在 Apps Script 編輯器執行測試函式
- **THEN** 「RSVP」工作表新增一列姓名為「[測試]」的資料
