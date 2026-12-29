// Code.gs 本機測試：node apps-script/test/run.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadGas } from './gas-mock.mjs';

const base = () => ({
  name: '王小明', side: '男方親友', attending: '會出席',
  guests: 3, vegetarian: 1, childSeats: 1,
  invitation: '都要', email: 'ming@example.com', address: '100 台北市中正區忠孝東路一段 12 號',
  message: '新婚快樂！', website: ''
});

test('合法回覆：回應 ok，寫入一列且欄位順序正確', () => {
  const g = loadGas();
  const res = g.post(base());
  assert.equal(res.ok, true);
  assert.equal(res._mime, 'application/json');
  const [header, row] = g.rows();
  assert.deepEqual(header, ['送出時間', '姓名', '親友別', '是否出席', '出席人數', '素食份數', '兒童椅張數', '喜帖形式', 'Email', '郵寄地址', '給新人的話']);
  assert.match(row[0], /^\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}$/);
  assert.deepEqual(row.slice(1), ['王小明', '男方親友', '會出席', 3, 1, 1, '都要', 'ming@example.com', '100 台北市中正區忠孝東路一段 12 號', '新婚快樂！']);
});

test('首次寫入自動建立 RSVP 工作表、標題列並凍結', () => {
  const g = loadGas();
  assert.equal(g.sheets.size, 0);
  g.post(base());
  assert.equal(g.sheets.get('RSVP').frozen, 1);
  g.post(base());
  assert.equal(g.rows().length, 3, '標題列只寫一次');
});

test('送出時間為台北時間', () => {
  const g = loadGas();
  g.post(base());
  const expected = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Taipei' }).slice(0, 13).replace(/-/g, '/');
  assert.equal(g.rows()[1][0].slice(0, 13), expected);
});

test('無法出席：人數、素食、兒童椅一律存為空', () => {
  const g = loadGas();
  const res = g.post({ ...base(), attending: '無法出席', guests: 5, vegetarian: 2, childSeats: 1, invitation: '都不要' });
  assert.equal(res.ok, true);
  const row = g.rows()[1];
  assert.deepEqual(row.slice(4, 7), ['', '', '']);
  assert.deepEqual(row.slice(8, 10), ['', ''], '都不要時不存 Email／地址');
});

test('喜帖形式只保留對應的聯絡資訊', () => {
  const g = loadGas();
  g.post({ ...base(), invitation: '電子喜帖' });
  g.post({ ...base(), invitation: '紙本喜帖' });
  const [, mail, post] = g.rows();
  assert.deepEqual(mail.slice(8, 10), ['ming@example.com', '']);
  assert.deepEqual(post.slice(8, 10), ['', '100 台北市中正區忠孝東路一段 12 號']);
});

const invalid = [
  ['姓名空白', { name: '  ' }],
  ['姓名超過 30 字', { name: '名'.repeat(31) }],
  ['親友別不合法', { side: '路人' }],
  ['缺少是否出席', { attending: '' }],
  ['人數 0', { guests: 0 }],
  ['人數 11', { guests: 11 }],
  ['人數非整數', { guests: 1.5 }],
  ['素食超過人數', { guests: 2, vegetarian: 3 }],
  ['兒童椅超過人數', { guests: 2, childSeats: 3 }],
  ['缺少素食欄位', { vegetarian: '' }],
  ['喜帖形式不合法', { invitation: '飛鴿傳書' }],
  ['Email 格式錯誤', { invitation: '電子喜帖', email: 'abc@' }],
  ['地址缺郵遞區號', { invitation: '紙本喜帖', address: '台北市中正區' }],
  ['想說的話超過 500 字', { message: 'a'.repeat(501) }]
];
for (const [label, patch] of invalid) {
  test(`驗證失敗不寫入：${label}`, () => {
    const g = loadGas();
    const res = g.post({ ...base(), ...patch });
    assert.equal(res.ok, false);
    assert.ok(res.error);
    assert.equal(g.rows().length, 0);
  });
}

test('JSON 格式錯誤回應 ok:false', () => {
  const g = loadGas();
  const res = g.post('{not json');
  assert.equal(res.ok, false);
  assert.equal(g.rows().length, 0);
});

test('公式注入：= + - @ 開頭的文字加上單引號', () => {
  const g = loadGas();
  g.post({ ...base(), name: '=HYPERLINK("x")', message: '@everyone', email: 'ming@example.com' });
  g.post({ ...base(), name: '+886', message: '-1' });
  const [, r1, r2] = g.rows();
  assert.equal(r1[1], `'=HYPERLINK("x")`);
  assert.equal(r1[10], `'@everyone`);
  assert.equal(r2[1], `'+886`);
  assert.equal(r2[10], `'-1`);
});

test('誘餌欄位有值：回應 ok 但不寫入', () => {
  const g = loadGas();
  const res = g.post({ ...base(), website: 'http://spam' });
  assert.equal(res.ok, true);
  assert.equal(g.sheets.size, 0);
});

test('每筆寫入都取得並釋放 script lock；多筆送出各自成列', () => {
  const g = loadGas();
  g.post({ ...base(), name: 'A' });
  g.post({ ...base(), name: 'B' });
  assert.deepEqual(g.lockLog, [['wait', 10000], ['release'], ['wait', 10000], ['release']]);
  assert.deepEqual(g.rows().slice(1).map(r => r[1]), ['A', 'B']);
});

test('testWrite() 寫入一筆 [測試] 資料', () => {
  const g = loadGas();
  g.ctx.testWrite();
  assert.equal(g.rows()[1][1], '[測試]');
});

test('doGet 回應服務狀態', () => {
  const g = loadGas();
  assert.equal(JSON.parse(g.ctx.doGet().text).ok, true);
});
