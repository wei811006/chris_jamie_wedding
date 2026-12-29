/**
 * Chris & Jamie 婚禮出席回覆 — Google Apps Script 後端
 *
 * 使用方式（詳見 docs/SETUP.md）：
 *   1. 在 Google Sheet 中開啟「擴充功能 → Apps Script」，把本檔內容整個貼上。
 *   2. 執行 testWrite() 確認「RSVP」工作表多了一列「[測試]」資料。
 *   3. 部署為網頁應用程式：執行身分「我」、存取權「任何人」。
 */

var SHEET_NAME = 'RSVP';
var TIMEZONE = 'Asia/Taipei';
var HEADERS = ['送出時間', '姓名', '親友別', '是否出席', '出席人數', '素食份數', '兒童椅張數', '喜帖形式', 'Email', '郵寄地址', '給新人的話'];

var SIDES = ['男方親友', '女方親友'];
var ATTENDING = ['會出席', '無法出席'];
var INVITATIONS = ['電子喜帖', '紙本喜帖', '都要', '都不要'];
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var ADDRESS_RE = /^\d{3,6}\s+\S/;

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

/** 在 Apps Script 編輯器手動執行：寫入一筆測試資料 */
function testWrite() {
  var result = handle_({
    name: '[測試]',
    side: '男方親友',
    attending: '會出席',
    guests: 2,
    vegetarian: 1,
    childSeats: 0,
    invitation: '都要',
    email: 'test@example.com',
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
  if (str_(data.website)) return { ok: true };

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
  return { ok: true };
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

  var email = wantMail ? str_(d.email) : '';
  if (wantMail && !EMAIL_RE.test(email)) return { error: 'Email 格式不正確' };

  var address = wantPost ? str_(d.address) : '';
  if (wantPost && (!ADDRESS_RE.test(address) || address.length > 130)) return { error: '請填寫郵遞區號與地址' };

  var message = str_(d.message);
  if (message.length > 500) return { error: '想說的話最多 500 字' };

  return {
    row: [safe_(name), side, attending, guests, vegetarian, childSeats, invitation, safe_(email), safe_(address), safe_(message)]
  };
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
