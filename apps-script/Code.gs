/**
 * 駿傑 & 芸巧婚禮出席回覆 — Google Apps Script 後端
 *
 * 使用方式（詳見 docs/SETUP.md）：
 *   1. 在 Google Sheet 中開啟「擴充功能 → Apps Script」，把本檔內容整個貼上。
 *   2. 執行 testWrite() 確認「RSVP」工作表多了一列「[測試]」資料。
 *   3. 部署為網頁應用程式：執行身分「我」、存取權「任何人」。
 *
 * 有填 Email 的回覆，寫入後會從本帳號的 Gmail 寄一封確認信給對方
 *（同一個 Email 10 分鐘內最多一封；寄信失敗不影響寫入）。
 */

var SHEET_NAME = 'RSVP';
var TIMEZONE = 'Asia/Taipei';
var HEADERS = ['送出時間', '姓名', '親友別', '是否出席', '出席人數', '素食份數', '兒童椅張數', '喜帖形式', 'Email', '郵寄地址', '給新人的話'];

var SIDES = ['男方親友', '女方親友'];
var ATTENDING = ['會出席', '無法出席'];
var INVITATIONS = ['電子喜帖', '紙本喜帖', '都要', '都不要'];
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var ADDRESS_RE = /^\d{3,6}\s+\S/;

// 確認信設定
var SENDER_NAME = '駿傑 & 芸巧';
var MAIL_SUBJECT = '已收到你的出席回覆 ♡ 駿傑 & 芸巧 2027.03.13';
var SITE_URL = 'https://wei811006.github.io/chris_jamie_wedding/';
var MAP_URL = 'https://www.google.com/maps/search/?api=1&query=%E5%8F%B0%E5%8C%97%E5%96%9C%E4%BE%86%E7%99%BB%E5%A4%A7%E9%A3%AF%E5%BA%97';
var MAIL_THROTTLE_SECONDS = 600; // 同一個 Email 10 分鐘內只寄一封

/** 瀏覽器 POST 進來的回覆 */
function doPost(e) {
  var data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: '資料格式錯誤' });
  }
  return json_(handle_(data));
}

/** 用瀏覽器打開 Web App 網址時，確認部署成功 */
function doGet() {
  return json_({ ok: true, service: 'wedding-rsvp' });
}

/**
 * 在 Apps Script 編輯器手動執行：寫入一筆測試資料，並把確認信寄到你自己的信箱。
 * 第一次執行時會要求授權（試算表、寄送電子郵件、查看你的 Email 地址）。
 */
function testWrite() {
  var me = '';
  try { me = Session.getEffectiveUser().getEmail(); } catch (err) {}
  var result = handle_({
    name: '[測試]',
    side: '男方親友',
    attending: '會出席',
    guests: 2,
    vegetarian: 1,
    childSeats: 0,
    invitation: '都要',
    email: me || 'test@example.com',
    address: '100 台北市中正區忠孝東路一段 12 號',
    message: '這是一筆測試資料，確認後可以刪除這一列',
    website: ''
  });
  Logger.log(JSON.stringify(result));
  if (!result.ok) throw new Error(result.error);
  return result;
}

function handle_(data) {
  data = data || {};

  // 誘餌欄位有值 → 視為機器人：不寫入，但回應成功
  if (str_(data.website)) return { ok: true, mailed: false };

  var v = validate_(data);
  if (v.error) return { ok: false, error: v.error };

  var row = v.row;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
  } catch (err) {
    return { ok: false, error: '系統忙碌中，請稍後再試' };
  }
  try {
    var sheet = getSheet_();
    sheet.appendRow([Utilities.formatDate(new Date(), TIMEZONE, 'yyyy/MM/dd HH:mm:ss')].concat(row));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  // 寄信放在 lock 外面：寄信變慢時不會卡住其他人寫入
  return { ok: true, mailed: v.mail ? sendConfirm_(v.mail) : false };
}

/** 伺服器端驗證（規則同前端表單），回傳 { row } 或 { error } */
function validate_(d) {
  var name = str_(d.name);
  if (!name || name.length > 30) return { error: '姓名需為 1–30 字' };

  var side = str_(d.side);
  if (SIDES.indexOf(side) < 0) return { error: '請選擇男方或女方親友' };

  var attending = str_(d.attending);
  if (ATTENDING.indexOf(attending) < 0) return { error: '請選擇是否出席' };

  var guests = '', vegetarian = '', childSeats = '';
  if (attending === '會出席') {
    guests = int_(d.guests);
    if (guests === null || guests < 1 || guests > 10) return { error: '出席人數需為 1–10 位' };
    vegetarian = int_(d.vegetarian);
    if (vegetarian === null || vegetarian < 0 || vegetarian > guests) return { error: '素食份數不可超過出席人數' };
    childSeats = int_(d.childSeats);
    if (childSeats === null || childSeats < 0 || childSeats > guests) return { error: '兒童椅張數不可超過出席人數' };
  }

  var invitation = str_(d.invitation);
  if (INVITATIONS.indexOf(invitation) < 0) return { error: '請選擇喜帖形式' };
  var wantMail = invitation === '電子喜帖' || invitation === '都要';
  var wantPost = invitation === '紙本喜帖' || invitation === '都要';

  // 電子喜帖／都要：Email 必填；其他：選填（收確認信用），有填就要格式正確
  var email = str_(d.email);
  if ((wantMail || email) && (!EMAIL_RE.test(email) || email.length > 100)) return { error: 'Email 格式不正確' };

  var address = wantPost ? str_(d.address) : '';
  if (wantPost && (!ADDRESS_RE.test(address) || address.length > 130)) return { error: '請填寫郵遞區號與地址' };

  var message = str_(d.message);
  if (message.length > 500) return { error: '想說的話最多 500 字' };

  return {
    row: [safe_(name), side, attending, guests, vegetarian, childSeats, invitation, safe_(email), safe_(address), safe_(message)],
    mail: email ? {
      name: name, side: side, attending: attending, guests: guests, vegetarian: vegetarian,
      childSeats: childSeats, invitation: invitation, email: email, address: address, message: message
    } : null
  };
}

/** 寄確認信；成功回傳 true。額度用完、重複寄送或寄信失敗回傳 false（不丟錯） */
function sendConfirm_(d) {
  try {
    var key = 'mail:' + d.email.toLowerCase();
    var cache = CacheService.getScriptCache();
    if (cache.get(key)) return false;
    if (MailApp.getRemainingDailyQuota() < 1) return false;
    var m = buildConfirmEmail_(d);
    MailApp.sendEmail({ to: d.email, subject: m.subject, htmlBody: m.html, body: m.text, name: SENDER_NAME });
    cache.put(key, '1', MAIL_THROTTLE_SECONDS);
    return true;
  } catch (err) {
    console.error('確認信寄送失敗：' + err);
    return false;
  }
}

function confirmRows_(d) {
  var yes = d.attending === '會出席';
  var rows = [['姓名', d.name], ['親友別', d.side], ['是否出席', d.attending]];
  if (yes) {
    rows.push(['出席人數', d.guests + ' 位']);
    rows.push(['素食', Number(d.vegetarian) > 0 ? d.vegetarian + ' 份' : '不用']);
    rows.push(['兒童椅', Number(d.childSeats) > 0 ? d.childSeats + ' 張' : '不用']);
  }
  rows.push(['喜帖形式', d.invitation]);
  if (d.address) rows.push(['郵寄地址', d.address]);
  rows.push(['給新人的話', d.message || '（沒有留言）']);
  return rows;
}

/** 確認信內容（HTML＋純文字）。賓客填的文字一律經過 escHtml_ */
function buildConfirmEmail_(d) {
  var yes = d.attending === '會出席';
  var lead = yes
    ? '謝謝你的回覆！我們已經幫你保留 <b style="color:#A9413A">' + escHtml_(d.guests) + '</b> 個位子，3 月 13 日見 ♡'
    : '謝謝你特地回覆。雖然這次不能見面，你的祝福我們都收到了 ♡';
  var rows = confirmRows_(d).map(function (r) {
    return '<tr><td style="padding:8px 0;width:92px;color:#5A6390;font-size:14px;vertical-align:top;border-bottom:1px dashed #E3DCCB">' + r[0] + '</td>' +
      '<td style="padding:8px 0;font-size:15px;color:#2B3560;border-bottom:1px dashed #E3DCCB;white-space:pre-wrap">' + escHtml_(r[1]) + '</td></tr>';
  }).join('');
  var event = yes ? (
    '<tr><td style="padding:22px 28px 0">' +
      '<div style="font-size:16px;font-weight:700;margin-bottom:8px">婚宴資訊</div>' +
      '<div style="font-size:15px;line-height:1.8">' +
        '2027 年 3 月 13 日（星期六）<br>' +
        '<b style="color:#A9413A">12:00 入場・12:30 準時開席</b><br>' +
        '台北喜來登大飯店<br>' +
        '<span style="color:#5A6390;font-size:14px">台北市中正區忠孝東路一段 12 號</span><br>' +
        '<a href="' + MAP_URL + '" style="color:#A9413A;font-size:14px">在 Google 地圖開啟 →</a>' +
      '</div>' +
    '</td></tr>') : '';
  var html =
    '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F4EFE4">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4EFE4;padding:24px 12px;font-family:\'PingFang TC\',\'Noto Sans TC\',\'Microsoft JhengHei\',sans-serif;color:#2B3560">' +
    '<tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFDF8;border:2px solid #2B3560;border-radius:14px">' +
      '<tr><td style="padding:28px 28px 6px;text-align:center">' +
        '<div style="font-size:12px;letter-spacing:4px;color:#5A6390">WE\'RE GETTING MARRIED</div>' +
        '<div style="font-size:28px;font-weight:700;margin-top:6px;letter-spacing:2px">駿傑 <span style="color:#C9574A">♥</span> 芸巧</div>' +
      '</td></tr>' +
      '<tr><td style="padding:18px 28px 0;font-size:16px;line-height:1.8">' + escHtml_(d.name) + ' 你好：<br>' + lead + '</td></tr>' +
      '<tr><td style="padding:22px 28px 0">' +
        '<div style="font-size:16px;font-weight:700;margin-bottom:4px">你這次填寫的內容</div>' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows + '</table>' +
      '</td></tr>' +
      event +
      '<tr><td style="padding:24px 28px 4px;font-size:15px;line-height:1.8">填錯或想修改？回到網站重新填寫一次就好，我們會以<b>最新的一筆</b>為準。</td></tr>' +
      '<tr><td style="padding:12px 28px 28px;text-align:center">' +
        '<a href="' + SITE_URL + '" style="display:inline-block;padding:12px 26px;background:#C9574A;color:#fff;text-decoration:none;border-radius:10px;border:2px solid #2B3560;font-size:16px;font-weight:700">回到喜帖網站</a>' +
      '</td></tr>' +
    '</table>' +
    '<div style="max-width:560px;font-size:12px;color:#8C8FA6;line-height:1.7;padding:14px 8px 0;text-align:center">這封信由喜帖網站自動寄出。有任何問題，直接回覆這封信就能聯絡到我們。</div>' +
    '</td></tr></table></body></html>';

  var text = [d.name + ' 你好：',
    yes ? '謝謝你的回覆！我們已經幫你保留 ' + d.guests + ' 個位子，3 月 13 日見 ♡' : '謝謝你特地回覆。雖然這次不能見面，你的祝福我們都收到了 ♡',
    '', '【你這次填寫的內容】'
  ].concat(confirmRows_(d).map(function (r) { return r[0] + '：' + r[1]; }))
   .concat(yes ? ['', '【婚宴資訊】', '2027 年 3 月 13 日（星期六）12:00 入場・12:30 準時開席', '台北喜來登大飯店（台北市中正區忠孝東路一段 12 號）', MAP_URL] : [])
   .concat(['', '填錯或想修改？回到網站重新填寫一次就好，我們會以最新的一筆為準。', SITE_URL, '', SENDER_NAME])
   .join('\n');

  return { subject: MAIL_SUBJECT, html: html, text: text };
}

function escHtml_(s) {
  return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActive();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

/** 防公式注入：以 = + - @ 開頭的文字加上單引號，讓試算表當成純文字 */
function safe_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function str_(v) {
  return v === undefined || v === null ? '' : String(v).trim();
}

function int_(v) {
  var n = Number(v);
  return v === '' || v === null || v === undefined || !isFinite(n) || Math.floor(n) !== n ? null : n;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
