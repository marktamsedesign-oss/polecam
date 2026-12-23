// (beta 7.59) The real online sheet script v2.43.10 (regression/v243/sheet) on the in-memory spreadsheet of regression/v243/e2e/sheet_env.js,
// behind a local HTTP server, for t226b.py: company keys (made up) for GLOBE, the admin company, and FADI; the Read and Admin keys given.
// GET/POST /exec → doGet / doPost (as the web app's address). GET /dump → the Invites and Invite log tabs.
// Run: node sheetsrv24310.cjs <port> <read key> <admin key>
'use strict';
const http = require('http'), path = require('path');
process.env.GS_FILE = path.join(__dirname, '..', 'v243', 'sheet', 'PoleCam-online-sheet_v2.43.10.gs');
const env = require('../v243/e2e/sheet_env.js'), gs = env.load(process.env.GS_FILE);
const [port, READ, AKEY] = [Number(process.argv[2] || 8793), process.argv[3] || 'READ-KEY-TEST', process.argv[4] || 'ADMIN-KEY-TEST'];
gs.setup();
const tab = (n) => env.world.ss.getSheetByName(n);
const setSetting = (k, v) => { const st = tab('Settings'), L = st.getRange(1, 1, st.getLastRow(), 2).getValues(), i = L.findIndex((x) => x[0] === k); if (i >= 0) st.getRange(i + 1, 2).setValue(v); else st.appendRow([k, v, '']); };
setSetting('Read key', READ); setSetting('Admin key', AKEY);
tab('Companies').getRange(1, 1, 3, 2).setValues([['Company', 'Authorization'], ['GLOBE', 'ADMIN'], ['FADI', 'USER']]);
tab('CompanyKeys').getRange(2, 1, 2, 4).setValues([['GLOBE', 'ZYTP-EE6P-3QY2', 'Yes', ''], ['FADI', '7SPB-8BF2-6NTW', 'No', '']]);
const rows = (n) => { const t = tab(n); return t && t.getLastRow() ? t.getRange(1, 1, t.getLastRow(), Math.max(1, t.getLastColumn())).getDisplayValues() : []; };
http.createServer((req, res) => {
  let body = ''; req.on('data', (c) => { body += c; }); req.on('end', () => {
    const u = new URL(req.url, 'http://x'), send = (s) => { res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(typeof s === 'string' ? s : JSON.stringify(s)); };
    try {
      if (u.pathname === '/dump') return send({ invites: rows('Invites'), log: rows('Invite log') });
      if (req.method === 'POST') return send(gs.doPost({ postData: { contents: body } }).getContent());
      return send(gs.doGet({ parameter: Object.fromEntries(u.searchParams) }).getContent());
    } catch (e) { console.error(e); send({ ok: false, error: 'server: ' + (e && e.message) }); }
  });
}).listen(port, '127.0.0.1', () => console.log('sheet v2.43.10 on ' + port));
