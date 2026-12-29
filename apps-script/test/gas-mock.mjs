// 在 Node 中模擬 Google Apps Script 的全域物件，載入 Code.gs 做本機測試。
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = new URL('../Code.gs', import.meta.url);

export function loadGas() {
  const sheets = new Map();
  const lockLog = [];

  const makeSheet = name => {
    const rows = [];
    return {
      name, rows, frozen: 0,
      appendRow(r) { rows.push(Array.from(r)); }, // 轉成本 realm 的陣列，方便 deepEqual
      setFrozenRows(n) { this.frozen = n; },
      getRange() { return { setFontWeight() { return this; } }; }
    };
  };

  const ctx = {
    SpreadsheetApp: {
      getActive: () => ({
        getSheetByName: n => sheets.get(n) || null,
        insertSheet: n => { const s = makeSheet(n); sheets.set(n, s); return s; }
      }),
      flush() {}
    },
    LockService: {
      getScriptLock: () => ({
        waitLock: ms => lockLog.push(['wait', ms]),
        releaseLock: () => lockLog.push(['release'])
      })
    },
    Utilities: {
      formatDate: (d, tz) => d.toLocaleString('sv-SE', { timeZone: tz, hour12: false }).replace(/-/g, '/')
    },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: text => ({ text, mime: null, setMimeType(m) { this.mime = m; return this; } })
    },
    Logger: { log() {} },
    JSON, Math, Number, String, Date, isFinite
  };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(CODE, 'utf8'), ctx, { filename: 'Code.gs' });

  const post = body => {
    const out = ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } });
    return { ...JSON.parse(out.text), _mime: out.mime };
  };
  return { ctx, sheets, lockLog, post, rows: () => (sheets.get('RSVP') || { rows: [] }).rows };
}
