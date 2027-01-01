/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E20; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a CEF plan's PDF left out a photo whose picture was not on the phone or could not be read (and, on the template, a logo the
   app could not convert) without a word: the export said "The PDF is ready" as if every picture were in it.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E20).
   The editor's export note names each picture that is not in the PDF, on the app's own frame and on the CEF template (the printer's report),
   and the ZIP's README lists them. A stand-in for the app hosts the editor (modules/cef/cef.html) with the editor's own made-up plan and three
   photos: one with no picture (no size either: on the template, its frame and name only), one that cannot be read (the printer's report), one printed.
   Run: node --test tests/regression/cef-export-says-missing-pictures.spec.cjs. Uses an isolated browser profile and a local HTTP server on a free
   port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', 'app');
const CE = vm.createContext({ console, Math: Object.create(Math), JSON }); CE.self = CE; CE.window = CE;
{ let seed = 13; CE.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
for (const f of ['20_isokit.js', '30_core.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), CE, { filename: f });
const PLAN = JSON.parse(vm.runInContext('JSON.stringify((() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0020\', link: \'DEMO PROJECT\' }); return S; })())', CE));
PLAN.photos = [{ id: 'cefpdemo1', title: 'GATE', cap: 'DEMO GATE' }, { id: 'cefpdemo2', title: 'RACK', cap: 'DEMO RACK' }, { id: 'cefpdemo3', title: 'FDT', cap: 'DEMO FDT' }];

/* the stand-in app: ?tpl=1 gives the editor a CEF template (none of the project's: the app's generic one), printed by the app's printer (dxfpdf.js) */
const HOST = `<!doctype html><html><head><meta charset="utf-8"><title>CEF test host</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style>
<script src="/core.js"></script><script src="/reports.js"></script><script src="/dxftpl.js"></script><script src="/dxfpdf.js"></script>
<script>
  const TPL = /tpl=1/.test(location.search), cv = document.createElement('canvas'); cv.width = 32; cv.height = 24; { const g = cv.getContext('2d'); g.fillStyle = '#4a7'; g.fillRect(0, 0, 32, 24); }
  const JPG = cv.toDataURL('image/jpeg', 0.8);
  window.ZIPS = [];
  window.__cefHost = { init: async () => ({ app: { by: 'Juan Dela Cruz', checkedBy: 'Maria Santos', org: 'DEMO CONTRACTOR', link: 'DEMO PROJECT', guide: false, focPct: 10 }, sketch: JSON.stringify(window.SKETCH),
      photos: { cefpdemo2: 'data:image/jpeg;base64,AAAAAAAAAAAA', cefpdemo3: JPG }, logos: {} }),
    save: () => {}, pref: () => {}, setSign: () => {}, jobDone: () => {}, photoDims: async () => ({ cefpdemo2: [32, 24], cefpdemo3: [32, 24] }),
    zip: async (files) => { window.ZIPS.push(files.map((f) => ({ name: f.name, text: typeof f.data === 'string' ? f.data : '' }))); return new Blob(['zip']); } };
  if (TPL) Object.assign(window.__cefHost, { cefTpl: async () => ({}), dxfLib: async () => window.GeDxfTpl, cefPdf: (text, o) => window.GeDxfPdf.toPdf(String(text), { images: o.images, title: o.title }) });
</script></head>
<body><iframe id="f"></iframe><script>fetch('/__cefsk.json').then((r) => r.json()).then((o) => { window.SKETCH = o; document.getElementById('f').src = '/modules/cef/cef.html'; });</script></body></html>`;

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (rel === '/__cefhost.html') { res.setHeader('Content-Type', 'text/html'); res.end(HOST); return; }
      if (rel === '/__cefsk.json') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(PLAN)); return; }
      const file = path.resolve(root, '.' + rel);
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.dxf': 'text/plain' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** The editor in the stand-in app; exp(kind): the export as the editor's button makes it: { n (files saved), name, msg, cls, readme } */
async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '__cefhost.html' + (q || ''));
  let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(100); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready(), null, { timeout: 30000 });
  const exp = async (kind) => {
    const r = await fr.evaluate(async (kind) => { const got = []; dl.save = async (o) => { got.push(o); }; await doExport(kind); return { n: got.length, name: got[0] && got[0].filename, msg: (msg && msg.t) || '', cls: (msg && msg.c) || '' }; }, kind);
    const z = await page.evaluate(() => window.ZIPS.pop() || null);
    r.readme = z ? (z.find((f) => f.name === 'README.txt') || {}).text || '' : '';
    return r;
  };
  return { ctx, page, fr, errors, exp };
}
const SAID = /2 pictures are not in the PDF \(not on this phone, or it could not be read\): photo_01\.jpg, photo_02\.jpg\./;

test('E20: on the app\'s own frame, the PDF\'s note and the ZIP\'s README name the photos not in the PDF; the DXF\'s note does not', async () => {
  const { ctx, exp, errors } = await open();
  try {
    let r = await exp('pdf');
    assert.equal(r.n, 1); assert.match(r.name, /_CEF\.pdf$/);
    assert.match(r.msg, /^The PDF is ready: .*_CEF\.pdf\./);
    assert.match(r.msg, SAID, r.msg);
    assert.equal(r.cls, 'warn', 'said as a warning');
    r = await exp('zip');
    assert.match(r.msg, SAID, r.msg);
    assert.match(r.readme, /PICTURES NOT IN THE PDF\r\n {2}Not on this phone, or they could not be read: photo_01\.jpg, photo_02\.jpg\./);
    r = await exp('dxf');
    assert.doesNotMatch(r.msg, /not in the PDF/, 'the DXF links its pictures: nothing to say of a PDF');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('E20: on the CEF template, the printer\'s report is said: the photos it had no picture for are named', async () => {
  const { ctx, exp, errors } = await open('?tpl=1');
  try {
    const r = await exp('pdf');
    assert.equal(r.n, 1);
    assert.doesNotMatch(r.msg, /could not be made|app's own frame/, `on the template: ${r.msg}`);
    assert.match(r.msg, SAID, r.msg);
    assert.equal(r.cls, 'warn');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
