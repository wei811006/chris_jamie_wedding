# Proposal

## Why

目前的開場是「新人站在信封兩旁 → 封蠟脫落、卡片滑出」，畫面安靜但記憶點不夠。新人希望開場更有故事感：信封很大、人物很小，賓客按下「拆開喜帖」後，Chris 和 Jamie 一起很努力地把信封拉開，信封裡飛出一架紙飛機，兩人坐上紙飛機一起飛走，接著才看到喜帖內容。

## What Changes

- 開場畫面改為「大信封＋小人物」構圖：信封佔據畫面主體，Chris 與 Jamie 縮小站在信封下緣兩側。
- 拆信動畫改為四段故事：
  1. 兩人跑到封蠟前，抓住封蠟往兩側用力拉（身體後仰、來回使勁、冒汗珠）。
  2. 封蠟彈開、信封蓋掀起，兩人往後跌坐一下。
  3. 一架手繪紙飛機從信封裡飛出，停在信封上方。
  4. 兩人跳上紙飛機（畫面上只露出上半身，看起來像坐在機身裡），紙飛機帶著小愛心軌跡往右上方飛走，接著顯示喜帖內容。
- 拆信動畫總長由「3 秒內」放寬為「4.5 秒內」；「略過動畫」與減少動態偏好的行為不變。
- 原本信封裡寫著名字與日期的卡片拿掉（名字已在標題與喜帖頁出現）。

## Capabilities

### New Capabilities
（無）

### Modified Capabilities
- `invitation-site`：修改「開場畫面」與「拆信動畫」兩項需求的構圖與動畫內容、時間上限。

## Impact

- 修改：`index.html`（開場 SVG 場景）、`css/style.css`（開場動畫 keyframes）、`js/app.js`（動畫結束時間）、`mockup/index.html`。
- 沿用：`images/groom.webp`、`images/bride.webp`（已去背的人物插圖），不需要新素材。
- 依賴：`invitation-site` 目前仍在 `add-wedding-rsvp-site` change 中，archive 時須先 archive 該 change，再 archive 本 change。
