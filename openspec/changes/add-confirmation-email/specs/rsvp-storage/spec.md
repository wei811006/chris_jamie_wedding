# Spec Delta

## MODIFIED Requirements

### Requirement: 接收回覆
回覆端點 SHALL 接受 HTTP POST，內容為 JSON 物件，欄位包含 name、side、attending、guests、vegetarian、childSeats、invitation、email、address、message；端點 MUST 能被 GitHub Pages 網域的瀏覽器跨網域呼叫並讀取回應。寫入成功時回應 MUST 包含 `ok: true` 與表示是否已寄出確認信的 `mailed`（布林值）。

#### Scenario: 從網站送出
- **WHEN** 瀏覽器自 GitHub Pages 網站 POST 一筆合法 JSON
- **THEN** 端點回應 `{"ok": true, "mailed": <true|false>}`，瀏覽器可讀取該回應

## ADDED Requirements

### Requirement: 寄送確認信
回覆寫入試算表後，若該筆回覆有 Email，端點 SHALL 以試算表擁有者的 Gmail 寄出一封確認信到該 Email。確認信 MUST 使用寄件人名稱「駿傑 & 芸巧」，內容 MUST 包含這次填寫的所有欄位、依是否出席的感謝文案、「要修改請回網站重新填寫，以最新一筆為準」與網站連結；會出席時 MUST 另列婚宴日期、入場與開席時間、地點與地址。信件 MUST 同時提供 HTML 與純文字內容，賓客填寫的文字 MUST 經 HTML 跳脫後才放進信件。

#### Scenario: 會出席並填了 Email
- **WHEN** 端點收到一筆會出席、有 Email 的合法回覆
- **THEN** 寫入試算表後寄出確認信，信中列出填寫內容與婚宴時間地點，回應 `mailed: true`

#### Scenario: 沒有填 Email
- **WHEN** 端點收到一筆 Email 為空的合法回覆
- **THEN** 只寫入試算表，不寄信，回應 `mailed: false`

#### Scenario: 留言含 HTML
- **WHEN** 給新人的話為 `<b>恭喜</b>`
- **THEN** 確認信中顯示為文字 `<b>恭喜</b>`，不會被當成 HTML 解析

### Requirement: 寄信失敗不影響回覆
寄送確認信失敗（例如超過每日寄信額度或 Email 無法投遞）時，端點 MUST 仍保留已寫入的試算表資料並回應 `ok: true`、`mailed: false`。

#### Scenario: 超過每日額度
- **GIVEN** 當日剩餘寄信額度為 0
- **WHEN** 端點收到一筆有 Email 的合法回覆
- **THEN** 回覆照常寫入試算表，回應 `ok: true`、`mailed: false`

### Requirement: 防止濫用寄信
端點 SHALL 對同一個 Email（不分大小寫）在 10 分鐘內最多寄出一封確認信；信件主旨與內容格式固定，送出者 MUST NOT 能自訂主旨、收件副本或附件。

#### Scenario: 短時間重複送出
- **GIVEN** 端點在 3 分鐘前已寄確認信到 a@example.com
- **WHEN** 端點再收到一筆 Email 為 A@example.com 的合法回覆
- **THEN** 回覆寫入試算表，但不再寄信，回應 `mailed: false`
