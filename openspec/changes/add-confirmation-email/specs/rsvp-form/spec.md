# Spec Delta

## MODIFIED Requirements

### Requirement: 依喜帖形式條件顯示聯絡資訊
表單 SHALL 在喜帖形式下方一律顯示 Email 欄位。選擇「電子喜帖」或「都要」時 Email MUST 為必填（寄電子喜帖與確認信用）；選擇「紙本喜帖」、「都不要」或尚未選擇時 Email 為選填，並說明填寫後會收到確認信。Email 有填寫時 MUST 驗證格式。選擇「紙本喜帖」或「都要」時 SHALL 顯示必填郵寄地址欄位（含郵遞區號）；未顯示的地址欄位值 MUST NOT 被送出。

#### Scenario: 選擇都要
- **WHEN** 賓客選擇「都要」
- **THEN** Email 與郵寄地址欄位都顯示且為必填

#### Scenario: Email 格式錯誤
- **GIVEN** 賓客選擇「電子喜帖」
- **WHEN** 賓客輸入「abc@」並送出
- **THEN** 表單不送出，並提示 Email 格式不正確

#### Scenario: 選擇都不要且不填 Email
- **WHEN** 賓客選擇「都不要」且 Email 留白後送出
- **THEN** 表單可以送出，地址欄位不顯示也不送出，Email 送出為空值

#### Scenario: 選擇紙本喜帖並選填 Email
- **WHEN** 賓客選擇「紙本喜帖」並填寫有效 Email 後送出
- **THEN** 表單送出該 Email 與郵寄地址

#### Scenario: 選填 Email 格式錯誤
- **GIVEN** 賓客選擇「都不要」
- **WHEN** 賓客在 Email 輸入「abc@」並送出
- **THEN** 表單不送出，並提示 Email 格式不正確

### Requirement: 送出狀態回饋
按下送出後，系統 SHALL 停用送出按鈕並顯示「傳送中」狀態；成功時 MUST 顯示手繪風格的感謝畫面（依是否出席顯示不同文案），若伺服器回報已寄出確認信，感謝畫面 MUST 顯示確認信已寄到的 Email；失敗時 MUST 保留已填內容並顯示錯誤訊息與重試按鈕。

#### Scenario: 送出成功且會出席
- **WHEN** 賓客選擇會出席並成功送出
- **THEN** 顯示感謝畫面，文案包含「3/13 見！」

#### Scenario: 送出成功但無法出席
- **WHEN** 賓客選擇無法出席並成功送出
- **THEN** 顯示感謝畫面，文案為感謝祝福的內容

#### Scenario: 已寄出確認信
- **WHEN** 賓客填了 Email 並成功送出，伺服器回應 mailed 為 true
- **THEN** 感謝畫面多顯示「確認信已寄到」與該 Email

#### Scenario: 未寄出確認信
- **WHEN** 賓客沒填 Email，或伺服器回應 mailed 為 false
- **THEN** 感謝畫面不顯示確認信訊息，其餘內容照常

#### Scenario: 網路失敗
- **WHEN** 送出時網路中斷或伺服器回應錯誤
- **THEN** 表單內容保留，顯示「送出失敗，請再試一次」與重試按鈕

#### Scenario: 防止重複送出
- **WHEN** 賓客在「傳送中」狀態連續點擊送出
- **THEN** 系統只送出一次
