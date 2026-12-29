# 部署步驟（從零開始）

整個流程約 20 分鐘，不需要寫程式。需要：

- 一個 **個人 Google 帳號**（gmail.com）。公司或學校的 Google Workspace 帳號常會擋掉「所有人都能存取」的選項。
- 一個 GitHub 帳號。

---

## 一、建立 Google Sheet

1. 開啟 <https://sheets.new> 建立新的試算表。
2. 把左上角的名稱改成好認的，例如「Chris & Jamie 婚禮回覆」。
3. 不用自己建立工作表或標題列，第一筆資料進來時會自動建立「RSVP」工作表。

## 二、貼上 Apps Script

1. 在試算表選單點 **擴充功能 → Apps Script**，會開啟新的分頁。
2. 把編輯器裡預設的 `function myFunction() {...}` 全部刪掉。
3. 打開本專案的 [`apps-script/Code.gs`](../apps-script/Code.gs)，把內容**整個複製貼上**。
4. 按 💾（或 `Ctrl/⌘ + S`）儲存。左上角的專案名稱可以改成「婚禮回覆」。

## 三、執行 testWrite 確認寫入正常

1. 在編輯器上方的函式下拉選單選 **`testWrite`**，按 **▶ 執行**。
2. 第一次執行會要求授權：
   1. 按 **審查權限**，選擇你的 Google 帳號。
   2. 看到「Google 尚未驗證這個應用程式」時，按左下角 **進階** → **前往「婚禮回覆」（不安全）**。這是你自己寫的程式，所以可以放心。
   3. 按 **允許**。
3. 下方「執行記錄」出現 `{"ok":true}` 就代表成功。
4. 回到試算表，會多一個「RSVP」工作表，裡面有標題列和一列姓名為 **[測試]** 的資料。✅
5. 確認之後可以把這列測試資料刪掉（標題列請保留）。

## 四、部署成網頁應用程式

1. 在 Apps Script 編輯器右上角點 **部署 → 新增部署作業**。
2. 點「選取類型」旁的 ⚙️ 齒輪 → 選 **網頁應用程式**。
3. 設定：
   - 說明：`v1`（隨意）
   - **執行身分：我**
   - **誰可以存取：所有人**
4. 按 **部署**，然後複製 **網頁應用程式網址**（格式是 `https://script.google.com/macros/s/……/exec`）。
5. 用瀏覽器打開這個網址，看到 `{"ok":true,"service":"wedding-rsvp"}` 代表部署成功。

> ⚠️ 之後如果改了 `Code.gs`，**不要**再按「新增部署作業」，因為那樣會產生新的網址。請改用：
> **部署 → 管理部署作業 → ✏️ 編輯 → 版本選「新版本」→ 部署**，網址就會維持不變。

## 五、把網址填進網站設定

編輯 [`js/config.js`](../js/config.js)：

```js
window.CONFIG = {
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/……/exec',  // 剛剛複製的網址
  VENUE_HALL: '',        // 宴會廳名稱，例如「2 樓福廳」；留空則不顯示
  RSVP_DEADLINE: ''      // 回覆截止日，例如「2027/1/31」；留空則不顯示
};
```

## 六、放上 GitHub Pages

1. 在 GitHub 建立新的 repository，例如 `wedding`。免費方案的 Pages 需要 **Public** repository。
2. 把本專案推上去：

   ```bash
   git remote add origin https://github.com/<你的帳號>/wedding.git
   git push -u origin main
   ```

3. 進入 repository 的 **Settings → Pages**：
   - Source：**Deploy from a branch**
   - Branch：**main**，資料夾 **/ (root)** → Save
4. 等 1–2 分鐘，頁面上方會顯示網址：`https://<你的帳號>.github.io/wedding/`。

## 更換婚紗照、修改交通說明

內容都集中在 `js/content.js`，改完存檔、推上 GitHub 即可，不用動其他程式。

**換照片**
1. 把照片轉成 webp，長邊 1600px 左右、每張 300KB 以內（Mac 可用 `cwebp -resize 0 1600 -q 78 原圖.jpg -o images/wedding-4.webp`，或用 [Squoosh](https://squoosh.app) 網頁工具）。
2. 放進 `images/` 資料夾。
3. 在 `js/content.js` 的 `photos` 裡新增或修改一筆：`src` 是檔案路徑、`alt` 是照片描述（給視障朋友的螢幕閱讀器）、`caption` 是相框下方的小字。照片數量不限，順序就是顯示順序。
4. 路徑打錯或檔案不存在時，網頁會顯示手繪相機佔位圖，不會破版；看到佔位圖就檢查檔名。

**改交通說明**
- 在 `js/content.js` 的 `transit` 裡，`mrt`（捷運）、`bus`（公車）、`car`（開車）各是一串步驟，一行一步。
- `<span class="tbd">待確認</span>` 會顯示成黃色標籤，資訊確認後記得刪掉。
- 地圖上開車的「飯店停車場入口・位置待確認」說明框寫在 `index.html` 的地圖 SVG 裡（搜尋「待確認」就找得到），確認後也要一起改。
- 公車路線是 2026/12 從「大臺北公車」（ebus.gov.taipei）查的，搜尋站牌「捷運善導寺站」可看到向東、向西兩個站牌的最新路線；上線前建議再對一次。

> ⚠️ 照片會公開：GitHub Pages 的網站任何人都看得到，`images/` 裡的照片也會出現在公開的 GitHub repo。只放新人同意公開的照片；若不想讓照片出現在 repo，可以把 repo 設為私人（私人 repo 使用 Pages 需要付費方案）。

## 七、上線前最後確認

1. 用手機打開網址（建議 iPhone Safari、Android Chrome、從 LINE 點開各試一次）。
2. 各送出一筆測試回覆（例如「會出席＋都要」「無法出席＋都不要」）。
3. 回到試算表，確認每一欄都正確、送出時間是台北時間。
4. 刪掉測試資料列，就可以把網址分享給親友了 🎉

---

## 常用統計公式

在試算表另開一個工作表，貼上這些公式：

| 項目 | 公式 |
|------|------|
| 出席總人數 | `=SUM(RSVP!E:E)` |
| 素食份數 | `=SUM(RSVP!F:F)` |
| 兒童椅張數 | `=SUM(RSVP!G:G)` |
| 男方出席人數 | `=SUMIF(RSVP!C:C,"男方親友",RSVP!E:E)` |
| 女方出席人數 | `=SUMIF(RSVP!C:C,"女方親友",RSVP!E:E)` |
| 要寄紙本的份數 | `=COUNTIF(RSVP!H:H,"紙本喜帖")+COUNTIF(RSVP!H:H,"都要")` |
| 要寄電子的份數 | `=COUNTIF(RSVP!H:H,"電子喜帖")+COUNTIF(RSVP!H:H,"都要")` |

> 同一個人重複送出時會新增一列，統計前請先檢查有沒有重複的姓名。

## 疑難排解

| 狀況 | 檢查 |
|------|------|
| 網站按送出後顯示「送出失敗」 | `config.js` 的網址結尾是 `/exec`（不是 `/dev`）；部署時「誰可以存取」選的是 **所有人** |
| 改了 Code.gs 但行為沒變 | 要到「管理部署作業」部署 **新版本** |
| 網址打開出現 Google 登入頁 | 「誰可以存取」沒有設成 **所有人**，或使用的是公司／學校帳號 |
| 想看錯誤細節 | 電腦瀏覽器按 F12 → Console，會出現 `[rsvp] 送出失敗：…` |

## 隱私提醒

- 試算表裡有賓客的 Email 與地址，**不要**把試算表設成「知道連結的人都能檢視」。
- 網頁應用程式只能「新增一列」，無法讀取試算表內容，所以公開網址不會洩漏資料。
- 婚紗照放在網站上就是公開的，詳見上方「更換婚紗照、修改交通說明」。
