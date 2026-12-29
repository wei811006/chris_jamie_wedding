/* 婚紗照與交通指引的內容資料：只要改這個檔案就能更新文字和照片，不用動程式。
 *
 * photos：照片會依照順序顯示。src 是圖檔路徑（放在 images/ 資料夾），alt 是給螢幕閱讀器的描述，caption 是相框下方的小字。
 * transit：三種交通方式的步驟說明，每一行是一個步驟。可以用 <b>粗體</b>；
 *          <span class="tbd">待確認</span> 會顯示成黃色標籤，確認後請刪掉；<span class="note">…</span> 是較小的補充說明。
 */
window.CONTENT = {
  photos: [
    { src: 'images/wedding-1.webp', alt: '傑哥與巧芸的婚紗照：新郎手捧白色花束，新娘身穿白紗', caption: '♡ 01' },
    { src: 'images/wedding-2.webp', alt: '傑哥與巧芸在教堂大門前的婚紗照，新郎手捧白色花束挽著新娘', caption: '♡ 02' },
    { src: 'images/wedding-3.webp', alt: '傑哥在教堂階梯前抱起巧芸，巧芸開心地舉手揮舞', caption: '♡ 03' }
  ],
  transit: {
    mrt: [
      '搭乘<b>板南線（藍線）</b>到「<b>善導寺站</b>」',
      '走 <b>2 號出口</b>，出站後直走約 <b>1 分鐘</b>就到喜來登',
      '<span class="note">推嬰兒車或行動不便：<b>3 號出口</b>有電梯，過馬路即可抵達（約 3 分鐘）</span>'
    ],
    bus: [
      '搭乘行經<b>忠孝東路一段</b>的公車 <span class="tbd">路線待確認</span>',
      '在「<b>捷運善導寺站</b>」下車 <span class="tbd">站名待確認</span>',
      '沿忠孝東路步行約 <b>2 分鐘</b>到喜來登'
    ],
    car: [
      '導航設定「<b>台北喜來登大飯店</b>」（忠孝東路一段 12 號）',
      '由<b>林森南路</b>進入飯店停車場 <span class="tbd">入口待確認</span>',
      '<span class="note">婚宴賓客停車優惠 <span class="tbd">時數待確認</span></span>'
    ]
  }
};
