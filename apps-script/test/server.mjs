// 本機模擬 Apps Script Web App，用 Code.gs 處理前端送出的資料（僅供開發測試）。
//   node apps-script/test/server.mjs        → http://127.0.0.1:8787/exec
//   GET /rows  看目前「RSVP」工作表內容
//   GET /mails 看模擬寄出的確認信（GET /mails/last.html 直接看最後一封的 HTML）
// 測試時在瀏覽器 console 執行：CONFIG.APPS_SCRIPT_URL = 'http://127.0.0.1:8787/exec'
import http from 'node:http';
import { loadGas } from './gas-mock.mjs';

const PORT = Number(process.env.PORT || 8787);
const gas = loadGas();

http.createServer((req, res) => {
  const send = (code, obj) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(obj));
  };
  if (req.method === 'OPTIONS') return send(405, { error: 'Apps Script 不支援 preflight，前端必須用 text/plain' });
  if (req.method === 'GET' && req.url === '/rows') return send(200, gas.rows());
  if (req.method === 'GET' && req.url === '/mails') return send(200, gas.mails);
  if (req.method === 'GET' && req.url === '/mails/last.html') {
    const last = gas.mails[gas.mails.length - 1];
    res.writeHead(last ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(last ? last.htmlBody : 'no mail yet');
  }
  if (req.method === 'GET') return send(200, JSON.parse(gas.ctx.doGet().text));
  if (req.method === 'POST') {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      console.log('[POST]', req.headers['content-type'], body);
      send(200, gas.post(body));
    });
    return;
  }
  send(404, { error: 'not found' });
}).listen(PORT, '127.0.0.1', () => console.log(`mock Apps Script on http://127.0.0.1:${PORT}/exec`));
