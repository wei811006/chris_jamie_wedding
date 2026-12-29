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
  assert.deepEqual(row.slice(8, 10), ['ming@example.com', ''], '都不要時不存地址，Email 為選填照存');
});

test('喜帖形式只保留對應的地址；Email 有填就存', () => {
  const g = loadGas();
  g.post({ ...base(), invitation: '電子喜帖' });
  g.post({ ...base(), invitation: '紙本喜帖' });
  g.post({ ...base(), invitation: '紙本喜帖', email: '' });
  const [, mail, post, postNoMail] = g.rows();
  assert.deepEqual(mail.slice(8, 10), ['ming@example.com', '']);
  assert.deepEqual(post.slice(8, 10), ['ming@example.com', '100 台北市中正區忠孝東路一段 12 號']);
  assert.deepEqual(postNoMail.slice(8, 10), ['', '100 台北市中正區忠孝東路一段 12 號']);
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
  ['電子喜帖未填 Email', { invitation: '電子喜帖', email: '' }],
  ['選填 Email 格式錯誤', { invitation: '都不要', email: 'abc@' }],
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

test('testWrite() 寫入一筆 [測試] 資料，確認信寄到自己的信箱', () => {
  const g = loadGas({ me: 'owner@example.com' });
  g.ctx.testWrite();
  assert.equal(g.rows()[1][1], '[測試]');
  assert.equal(g.mails.length, 1);
  assert.equal(g.mails[0].to, 'owner@example.com');
});

/* ===== 確認信 ===== */

test('有 Email：寫入後寄確認信，回應 mailed:true', () => {
  const g = loadGas();
  const res = g.post(base());
  assert.deepEqual([res.ok, res.mailed], [true, true]);
  assert.equal(g.rows().length, 2);
  const m = g.mails[0];
  assert.equal(m.to, 'ming@example.com');
  assert.equal(m.name, '駿傑 & 芸巧');
  assert.equal(m.subject, '已收到你的出席回覆 ♡ 駿傑 & 芸巧 2027.03.13');
  for (const s of ['王小明', '男方親友', '3 位', '1 份', '1 張', '都要', '100 台北市中正區忠孝東路一段 12 號', '新婚快樂！', '12:30 準時開席', 'wei811006.github.io/chris_jamie_wedding']) {
    assert.ok(m.htmlBody.includes(s), `HTML 應包含 ${s}`);
    assert.ok(m.body.includes(s), `純文字應包含 ${s}`);
  }
  assert.ok(!('cc' in m) && !('bcc' in m) && !('attachments' in m), '不帶副本或附件');
});

test('無法出席：信中不列人數與婚宴資訊', () => {
  const g = loadGas();
  g.post({ ...base(), attending: '無法出席', invitation: '都不要' });
  const m = g.mails[0];
  assert.ok(m.body.includes('雖然這次不能見面'));
  assert.ok(!m.body.includes('出席人數') && !m.body.includes('婚宴資訊'));
});

test('沒填 Email：只寫入不寄信，回應 mailed:false', () => {
  const g = loadGas();
  const res = g.post({ ...base(), invitation: '紙本喜帖', email: '' });
  assert.deepEqual([res.ok, res.mailed], [true, false]);
  assert.equal(g.rows().length, 2);
  assert.equal(g.mails.length, 0);
});

test('留言含 HTML：信中跳脫成文字', () => {
  const g = loadGas();
  g.post({ ...base(), name: '<img src=x>', message: '<b>恭喜</b> & "乾杯"' });
  const html = g.mails[0].htmlBody;
  assert.ok(html.includes('&lt;b&gt;恭喜&lt;/b&gt; &amp; &quot;乾杯&quot;'));
  assert.ok(html.includes('&lt;img src=x&gt;'));
  assert.ok(!html.includes('<img src=x>') && !html.includes('<b>恭喜</b>'));
});

test('每日額度用完：照常寫入，mailed:false', () => {
  const g = loadGas({ quota: 0 });
  const res = g.post(base());
  assert.deepEqual([res.ok, res.mailed], [true, false]);
  assert.equal(g.rows().length, 2);
  assert.equal(g.mails.length, 0);
});

test('寄信丟出錯誤：照常寫入，mailed:false', () => {
  const g = loadGas({ mailThrows: true });
  const res = g.post(base());
  assert.deepEqual([res.ok, res.mailed], [true, false]);
  assert.equal(g.rows().length, 2);
});

test('同一個 Email（不分大小寫）10 分鐘內只寄一封', () => {
  const g = loadGas();
  assert.equal(g.post(base()).mailed, true);
  const res = g.post({ ...base(), email: 'MING@Example.com' });
  assert.deepEqual([res.ok, res.mailed], [true, false]);
  assert.equal(g.rows().length, 3, '兩筆都寫入');
  assert.equal(g.mails.length, 1);
  assert.equal(g.cache.get('mail:ming@example.com').ttl, 600);
  assert.equal(g.post({ ...base(), email: 'other@example.com' }).mailed, true, '不同 Email 不受影響');
});

test('誘餌欄位有值：不寄信', () => {
  const g = loadGas();
  const res = g.post({ ...base(), website: 'http://spam' });
  assert.deepEqual([res.ok, res.mailed], [true, false]);
  assert.equal(g.mails.length, 0);
});

test('驗證失敗：不寄信', () => {
  const g = loadGas();
  g.post({ ...base(), guests: 0 });
  assert.equal(g.mails.length, 0);
});

test('doGet 回應服務狀態', () => {
  const g = loadGas();
  assert.equal(JSON.parse(g.ctx.doGet().text).ok, true);
});
