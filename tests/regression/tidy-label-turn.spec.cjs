/* Regression test. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README ("What changed").
   What the user saw: on the Drawing a pole's label block turned (TP-1002 to -90, TP-1003 to 9) showed turned on the screen, but the exported plan
     printed it along its street (Tidy labels): the Drawing drew the user's turn over the plan by itself, whatever the plan printed. With Standard
     labels a label turned to -90 printed at 90 (reading upright) while the screen showed it at -90.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part B, points 3 and 4).
   Checked here, in the app on a computer (1280 x 900) with a made-up project: with Tidy and Standard labels, the turns saved in the project and a
   turn made on the Drawing are what the plan shown draws (not drawn turned over it), the plan shown is the export's (planListHash the same),
   and the export prints them; a turn the plan cannot print (an item whose report says it cannot turn) is refused with a note.
   Run: node --test tests/regression/tidy-label-turn.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('../drawing-edit.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const SEED_BL = fs.readFileSync(path.join(root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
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

const NAME = 'DEMO TURN TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 14; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 7 ? (i - 7) * DD : 0), LO0 + Math.min(i, 7) * DD]);
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' } }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 7 * DD + 0.00008], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD + 0.00008]])] };
/** The turns as the owner's project keeps them (pmeta lblPin: [dE, dN, angle] from the pole; mvTurn: turned by hand): CC-9003 to -90, CC-9010 to 9. */
const SAVED = { lblPin: { s3: [6, 14, -90], s10: [-16, 4, 9] }, mvTurn: { 'lbl:s3': 1, 'lbl:s10': 1 } };
const WANT = { 'lbl:s3': 90, 'lbl:s10': 9 }; // (-90 printed reading upright: 90)
const apart = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);

/** The app with the made-up project (labels: 'tidy' or 'std'; its saved turns) and the made-up template, on a computer; each export's job and display list's hash kept. */
async function open(labels, saved) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, labels, saved }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: labels },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true, ...(saved || {}) } } }));
  }, { RECS, NAME, USER, LINKS, labels, saved });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  await page.evaluate(async () => { // (each export's job and display list's hash: the builder and the PDF's drawing code on the page, as the export runs them)
    for (const f of ['dxftpl.js', 'dxfpdf.js']) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = f; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ prevEd: !!job.prevEd, lblPin: JSON.parse(JSON.stringify(job.lblPin || {})), labels: job.labels || 'std',
      movable: JSON.parse(JSON.stringify(out.report.movable.map((m) => ({ id: m.id, kind: m.kind, box: m.box })))), hash: window.__polecam.planListHash(out.text, out.report) }); return out; };
  });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const hashOf = (page) => page.evaluate(() => window.__polecam.drwPlanHash());
const itemOf = (page, id) => page.evaluate((x) => window.__polecam.drwMvItem(x), id);
const kept = (page) => page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n], NAME);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.45, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0007, LO0 + 0.0013]);
}
/** Until a plan is shown, not being made, and (when) as wanted; Edit on. */
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(400); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
/** Each item turned (want: id → angle the plan prints): drawn by the plan at that angle, not turned over it on the screen. */
async function drawnAsPrinted(page, want, say) {
  for (const [id, a] of Object.entries(want)) {
    const m = await itemOf(page, id); assert.ok(m, `${say}: ${id} on the Drawing`);
    assert.ok(apart(m.box[4], a) < 0.01, `${say}: ${id} drawn by the plan at ${a} (got ${m.box[4]})`);
    assert.ok(!(m.lifted && m.lifted.xf && m.lifted.xf.rot), `${say}: ${id} not turned over the plan on the screen only (${JSON.stringify(m.lifted)})`);
    assert.ok(apart(m.boxNow[4], a) < 0.01, `${say}: ${id} shown at ${a} (got ${m.boxNow[4]})`);
  }
}

for (const [nm, labels] of [['Tidy', 'tidy'], ['Standard', 'std']]) {
  test(`${nm}: the turns saved in the project (-90 and 9) are drawn on the Drawing as the export prints them; the plan shown is the export's`, async () => {
    const { ctx, page, errors } = await open(labels, SAVED);
    await drawing(page); await shown(page);
    await drawnAsPrinted(page, WANT, `${nm}, saved`);
    const h = await hashOf(page); assert.ok(h, 'the Drawing\'s plan');
    const e = await exportPlan(page); assert.equal(e.labels, labels); assert.deepEqual(e.lblPin, SAVED.lblPin, 'the turns sent to the plan');
    for (const [id, a] of Object.entries(WANT)) { const m = e.movable.find((x) => x.id === id); assert.ok(apart(m.box[4], a) < 0.01, `${nm}: the export prints ${id} at ${a} (got ${m.box[4]})`); }
    assert.equal(e.hash, h, `${nm}: planListHash of the Drawing's plan = the export's`);
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('Tidy: a label turned on the Drawing (-90 by the toolbar\'s turn) is drawn as the plan prints it; a turn the plan cannot print is refused with a note', async () => {
  const { ctx, page, errors } = await open('tidy', null);
  await drawing(page); const s0 = await shown(page);
  const m0 = await itemOf(page, 'lbl:s5'); assert.ok(m0 && m0.canNow.rotate, 'lbl:s5 can be turned');
  const a1 = ((((m0.box[4] - 90) % 360) + 360) % 360), A = a1 > 90 && a1 <= 270 ? a1 - 180 : a1; // (turned a quarter clockwise from where the plan put it, read upright)
  await page.evaluate(() => window.__polecam.drwTest.sel(['lbl:s5']));
  for (let k = 0; k < 6; k++) { await page.evaluate(() => window.__polecam.drwTest.act('rot-')); await page.waitForTimeout(120); } // (-15° six times: -90)
  const K = await kept(page); assert.ok(Array.isArray(K.lblPin.s5) && apart(K.lblPin.s5[2], m0.box[4] - 90) < 0.01, `kept as 7.10 keeps it: ${JSON.stringify(K.lblPin)}`);
  const m1 = await itemOf(page, 'lbl:s5'); assert.ok(apart(m1.boxNow[4], A) < 0.05, `at once: shown at ${A}, as the plan will print it (got ${m1.boxNow[4]}; turned from ${m0.box[4]})`);
  await shown(page, (x) => x.n > s0.n);
  await drawnAsPrinted(page, { 'lbl:s5': A }, 'the plan made with it');
  const h = await hashOf(page), e = await exportPlan(page);
  assert.ok(apart(e.movable.find((x) => x.id === 'lbl:s5').box[4], A) < 0.01, `the export prints it at ${A}`); assert.equal(e.hash, h, 'planListHash of the Drawing\'s plan = the export\'s');
  // a span's cable cannot be turned (its report says so): refused, with a note, never shown turned
  await drawing(page); await shown(page);
  const cl = await page.evaluate(() => { const M = window.__polecam.drwMv().items; const c = M.find((x) => x.kind === 'cableline'); return c ? c.id : null; }); assert.ok(cl, 'a span\'s cable on the plan');
  assert.equal((await itemOf(page, cl)).canNow.rotate, false, 'the plan cannot turn it');
  await page.evaluate((id) => { window.__polecam.drwTest.sel(['lbl:s7', id]); document.getElementById('toast').textContent = ''; window.__polecam.drwTest.act('rot+'); }, cl); await page.waitForTimeout(200);
  assert.match(await page.evaluate(() => document.getElementById('toast').textContent), /^1 of them cannot be turned: the plan prints it as it is$/, 'said');
  const K2 = await kept(page); assert.ok(!((K2.mvPin || {})[cl] || {}).rot, 'nothing kept for it'); assert.ok(Array.isArray(K2.lblPin.s7) && K2.lblPin.s7.length === 3, 'the other one turned');
  const c = await itemOf(page, cl); assert.ok(!(c.lifted && c.lifted.xf && c.lifted.xf.rot), 'not shown turned');
  assert.deepEqual(errors, []); await ctx.close();
});
