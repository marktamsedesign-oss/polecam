/* (Beta 7.34's feedback, stage 28) The splicing details' page edited by hand, in the app's frame with the app's own host, on a made-up project
   (tests/splice-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-edit.spec.cjs
   - One ODF (item 61): Add's palette has one ODF tile (no Homing ODF); placed, its dialog asks the site's name, the FDU ID, New or Existing and
     the size from a drop-down (12 · 24 · 48 · 72 · 144 · 288); the drawing's FDU ID, status and capacity follow; Undo; an old Homing ODF placed
     before (kind 'home') places an ODF and loads as one.
   No page errors. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..');
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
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
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** The app with the made-up project (o.phone: 390 x 844, touch; o.meta: more of the project's meta), the splicing page open on it. */
async function openPage(o) {
  o = o || {};
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = F.build(); Object.assign(b.meta, o.meta || {});
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /vendor\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the page\'s frame');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return { ctx, page, fr, errors };
}
const wait = (page, ms) => page.waitForTimeout(ms);
/** A click (a mouse) at a point of the drawing: sheet mm, y up. */
async function clickAt(page, fr, xy, opt) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  await page.mouse.click(fb.x + p.x, fb.y + p.y, opt || {}); await wait(page, 350);
}
/** The middle of a part of the drawing (sheet mm, y up). */
const midOf = (fr, key) => fr.evaluate((k) => { const b = window.UIstage.boxOf(k); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null; }, key);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);

test('one ODF (item 61): one tile; its dialog: site name, FDU ID, New or Existing, the size drop-down; the drawing follows; Undo; an old Homing ODF is an ODF', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); });
  await fr.click('#addBtn'); await wait(page, 250);
  const tiles = await S(fr, () => [...document.querySelectorAll('.poptx.popover.addpal .tile[data-place]')].map((b) => b.getAttribute('data-place') + ' ' + b.innerText.trim()));
  assert.deepEqual(tiles, ['clo Closure', 'dnap Dummy NAP', 'site ODF', 'cab Cable', 'byp Bypass', 'text Text'], 'one ODF tile, no Homing ODF');
  await fr.click('.poptx.popover [data-place="site"]'); await wait(page, 250);
  assert.match(await S(fr, () => document.getElementById('viewChip').innerText.replace(/\s+/g, ' ')), /Add ODF · tap where it goes/);
  await clickAt(page, fr, [330, 240]);
  const dlg = await S(fr, () => { const o = document.getElementById('ovl'); return { title: o.querySelector('h2').textContent, labels: [...o.querySelectorAll('label')].map((l) => l.childNodes[0].textContent.trim()), sizes: [...o.querySelectorAll('#pfSize option')].map((x) => +x.value), size: +document.getElementById('pfSize').value, st: document.getElementById('pfSt').value, fduPh: document.getElementById('pfFdu').placeholder, free: o.querySelectorAll('input[type="number"]').length }; });
  assert.deepEqual(dlg, { title: 'The ODF', labels: ['Site name', 'FDU ID', 'Size', 'Record status'], sizes: [0, 12, 24, 48, 72, 144, 288], size: 48, st: 'New', fduPh: 'SITE1_FDU_001', free: 0 }, 'its dialog: the size a drop-down, not free text');
  await fr.fill('#pfName', 'demo homing a'); await fr.fill('#pfFdu', 'DMA_FDU_009'); await fr.selectOption('#pfSize', '144'); await fr.selectOption('#pfSt', 'Existing');
  await fr.click('[data-pf="save"]'); await wait(page, 400);
  const id = await S(fr, () => window.AskPage.state.A.canvas.recs.find((r) => r.element === 'Site').id);
  const after = await S(fr, (i) => { const st = window.AskPage.state, p = st.ctx.B.ptBy[i], recs = st.A.canvas.recs; return { name: p.name, fdu: p.fdu, ports: p.ports, status: p.status, odf: recs.find((r) => r.id === i + 'o').boq.odf }; }, id);
  assert.deepEqual(after, { name: 'DEMO HOMING A', fdu: 'DMA_FDU_009', ports: 144, status: 'existing', odf: '144F' }, 'the FDU ID as typed, existing, 144 ports');
  // the FDU ID renamed later from its page (kept with the splicing: a point placed here)
  await S(fr, (i) => window.UI.openPanel('fdu:' + i), id); await wait(page, 300);
  assert.match(await S(fr, () => document.getElementById('pbody').innerText), /FDU ID\s*DMA_FDU_009/);
  await S(fr, () => window.UIenc.renAct('ask')); await fr.fill('#renIn', 'DMA_FDU_010'); await S(fr, () => window.UIenc.renAct('ok')); await wait(page, 300);
  assert.equal(await S(fr, (i) => window.AskPage.state.ctx.B.ptBy[i].fdu, id), 'DMA_FDU_010');
  await S(fr, () => window.UIcore.undo()); await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(await S(fr, (i) => { const p = window.AskPage.state.ctx.B.ptBy[i]; return [p.fdu, p.ports, p.status]; }, id), ['SITE1_FDU_001', 48, 'new'], 'Undo: as placed');
  // an old Homing ODF: placing it places an ODF
  await S(fr, () => window.UIenc.placeStart('home')); assert.equal(await S(fr, () => window.AskPage.state.place.kind), 'site');
  await S(fr, () => window.UIenc.placeEnd());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an old Homing ODF saved on the canvas (Beta 7.33) loads as an ODF', async () => {
  const old = { v: 2, A: { canvas: { recs: [{ id: 'cs1', element: 'Site', poleId: 'HOMING 1', status: 'Existing', siteKind: 'Tower', boq: {}, lat: 12.41, lon: 122.33, _odf: 'cs1o' }, { id: 'cs1o', element: 'ODF', poleId: 'FDU_001', status: 'Existing', boq: { odf: '72F' }, lat: 12.41, lon: 122.3301 }], runs: [] } }, D: {}, E: { sld: {}, det: {} }, title: {}, set: { stage: 'plan', tube: 'lowest' } };
  const { ctx, fr, errors } = await openPage({ meta: { splice2: Object.assign({ at: '2026-12-01T02:00:00.000Z', by: 'DEMO SURVEYOR', o: 'DEMO SURVEYOR', made: '2026-12-01T02:00:00.000Z' }, old) } });
  const p = await S(fr, () => { const st = window.AskPage.state, q = st.ctx.B.ptBy.cs1, m = (st.model.points || []).find((x) => x.id === 'cs1'); return { type: q && q.type, fdu: q && q.fdu, ports: q && q.ports, status: q && q.status, drawn: !!m }; });
  assert.deepEqual(p, { type: 'site', fdu: 'HOMING1_FDU_001', ports: 72, status: 'existing', drawn: true }, 'an ODF (a site and its FDU), 72 ports, existing');
  assert.deepEqual(errors, []);
  await ctx.close();
});
