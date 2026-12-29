# Design

## Context

延續 add-wedding-rsvp-site 的技術選擇：純 HTML／CSS／原生 JS、GitHub Pages、手繪 SVG 加上 `#rough` 濾鏡。行為需求見 `specs/transit-guide` 與 `specs/photo-gallery`。

已查到的交通事實（來源：Marriott 官方頁、部落格，上線前仍需新人確認）：
- 板南線善導寺站 2 號出口在忠孝東路與林森南路口、飯店這一側，步行約 1 分鐘；3 號出口（有電梯）在林森南路東側的忠孝東路南側，往西走過林森南路約 3 分鐘（依臺北捷運官網車站資訊與位置圖）。
- 飯店位於忠孝東路一段與林森南路口。停車場入口：進入林森南路後第一個巷子右轉（鎮江街1巷）；當天參加婚宴的賓客均免費停車（新人確認）。
- 公車：站牌「捷運善導寺站」，向東站牌在飯店旁、向西站牌在對面；路線依大臺北公車（ebus.gov.taipei）2026/12 資料。

## Goals / Non-Goals

**Goals:**
- 先做 mockup 讓新人確認地圖風格、動畫、照片呈現方式，確認後才實作。
- 交通文字與照片清單集中在 `js/content.js`，新人只改資料就能更新內容。

**Non-Goals:**
- 不嵌入真實地圖（Google Maps iframe、Leaflet）：與手繪風格不搭，載入也重；改為提供 Google 地圖連結。
- 不做即時公車到站資訊。
- 不做照片上傳或後台管理。

## Decisions

### D1. 地圖為單一內嵌 SVG，三種路線各自一組 `<g>`
街道、飯店、捷運站共用底圖；捷運、公車、開車各自是一組圖層（交通工具圖示、起點標記、路線虛線）。切換分頁時只切換顯示的圖層。
- 替代方案：三張獨立 SVG，重複畫底圖，檔案大且切換時會閃。

### D2. 移動動畫用 SMIL `<animateMotion>`，步行路線用依序浮現的小圓點
`<animateMotion begin="indefinite">` 搭配 `<mpath>` 讓圖示沿路徑移動，JS 呼叫 `beginElement()` 就能從頭重播；各瀏覽器（含 iOS Safari、LINE 內建瀏覽器）都支援。步行路線在載入時由 JS 用 `getPointAtLength()` 沿路徑每 10px 放一個小圓點，各點以遞增的 `transition-delay` 依序浮現。原本規劃的 mask＋`stroke-dashoffset` 在 mockup 實測時 Chrome 不會重繪 mask 內的變化（路線完全不顯示），因此改用圓點；圓點也比 dash 更有手繪感。
- 替代方案：CSS `offset-path` 較新，舊版 iOS 不支援。
- 替代方案：引入 GSAP，多一個外部依賴，不值得。

### D3. 用 `IntersectionObserver` 觸發第一次播放
區塊進入畫面 40% 時播放一次。`prefers-reduced-motion` 時直接把圖層設成最終狀態。

### D4. 燈箱自己寫，使用原生 `<dialog>`
`<dialog>` 提供焦點管理、Esc 關閉與 `::backdrop`；左右切換與滑動手勢由少量 JS 處理（`pointerdown`／`pointerup` 位移超過 40px 視為滑動）。
- 替代方案：PhotoSwipe 等套件，功能完整，但三張照片不需要。

### D5. 照片規格
放在 `images/wedding-1.webp`～`wedding-3.webp`，長邊 1600px、品質約 80，每張控制在 300KB 內；縮圖直接用同一檔案搭配 `loading="lazy"`，避免維護兩套檔案。載入失敗由 `onerror` 換成內嵌的手繪佔位 SVG。

### D6. 區塊順序
抬頭 → 婚紗照 → 婚宴資訊 → 交通指引 → 出席回覆。婚紗照放在前面先帶出情緒；婚宴資訊與交通指引相鄰，方便賓客查路線。

## Risks / Trade-offs

- [示意地圖與實際街道方位不完全一致] → 地圖標明「示意圖」，並提供 Google 地圖連結；mockup 確認階段請新人核對出口與街道相對位置。
- [交通資訊過時或錯誤] → 文字集中在 `content.js`，標記「待確認」的項目在上線前由新人確認後移除標記。
- [婚紗照公開在網路上] → 只放新人挑選的三張網頁用壓縮版，不放原檔；README 註明照片會公開。
- [照片檔案大，拖慢手機載入] → 延遲載入加上檔案大小上限（D5）。

## Open Questions

- ~~公車下車站名與建議路線~~：已依大臺北公車資料填入，上線前再核對一次即可。
- （已確認）停車場入口為鎮江街1巷，婚宴賓客當天免費停車。
