/* Shared by the splicing regression tests that need the app in a browser (Beta 7.57, part E): the app served from this copy, the made-up
   project of tests/splice-fixture.cjs in it (every name, ID, place and number is made up), with saved splicing work when given, and the
   One PDF's splicing sheets read back. A helper, not a test (the specs beside it require it). */
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const H = require('./_splice.cjs');

const root = H.ROOT;
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };

/** The app's files on a free port and a browser: { base, browser, stop() } */
async function start() {
  const server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
  return { base, browser, stop: async () => { await browser.close(); await new Promise((resolve) => server.close(resolve)); } };
}

/** Saved splicing work as the app keeps it in the project (meta.splice2): H.saved(o) with who and when */
const kept = (o) => Object.assign(H.saved(o), { at: '2026-12-10T02:00:00.000Z', by: USER.name, o: 'demo-phone', made: '2026-12-10T01:00:00.000Z' });

/** The app with the made-up project. o.splice2: its saved splicing work (kept()); o.edit(b): the project changed before it loads; o.seed:
    the made-up company template (tests/fixtures/plan-seed-made-up-blocks.dxf) as the Plan's template; o.fail: a list of URL parts whose
    requests fail (a file that does not load); o.phone: on a phone. The splicing page is not opened. → { ctx, page, errors, name } */
async function openApp(env, o) {
  o = o || {};
  const ctx = await env.browser.newContext({ viewport: o.phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }, ...(o.phone ? { isMobile: true, hasTouch: true } : {}), deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(env.base) && !(o.fail || []).some((f) => u.indexOf(f) >= 0) ? r.continue() : r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = H.F.build(); if (o.edit) o.edit(b); if (o.splice2) b.meta = Object.assign({}, b.meta, { splice2: o.splice2 });
  const SEED = o.seed ? fs.readFileSync(path.join(root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8') : '';
  await page.goto(env.base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER, SEED }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'packs'], 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); if (SEED) tx.objectStore('packs').put({ k: '~dxfseed', text: SEED }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, v786st: 1 /* ((beta 7.86) Same stamp on the plan's photos: as this test says, not switched on once) */, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta }, ...(SEED ? { dxfSeed: { name: 'plan-seed-made-up-blocks.dxf', size: SEED.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' },
        exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std', stamp: true, stampOnPlan: false } } : {}) }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER, SEED });
  await page.goto(env.base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors, name: b.name };
}

/** The splicing page opened in the app: its frame once it has drawn */
async function openSplicing(page) {
  if (!(await page.evaluate(() => window.__polecam.splice.open()))) return null;
  for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); const f = page.frames().find((x) => /modules\/splice\/splice\.html/.test(x.url()));
    if (f && await f.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model)).catch(() => false)) return f; }
  return null;
}

/** The splicing sheets as the One PDF draws them (the app's own splicePdf): { bytes: a latin1 string of the PDF, sheets, labels, pipe } */
async function onePdf(page) {
  const r = await page.evaluate(() => window.__polecam.splice.pdf());
  return Object.assign(r, { bytes: Buffer.from(r.b64, 'base64').toString('latin1') });
}
/** A PDF's words (its text strings in order, as written: Windows-1252 bytes as a latin1 string) and how many times a colour fills or strokes */
const pdfWords = (bytes) => { const out = []; bytes.replace(/\(((?:\\.|[^\\()])*)\) Tj/g, (m, s) => { out.push(s.replace(/\\([\\()])/g, '$1')); return m; }); return out; };

/** A made-up one-page PDF (base64), blank: a plan's part of a One PDF made by the hook __polecam.splice.onePdf */
function tinyPdf() {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] >>'];
  let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xr = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
  return Buffer.from(out, 'latin1').toString('base64');
}

module.exports = { H, USER, start, kept, openApp, openSplicing, onePdf, pdfWords, tinyPdf };
