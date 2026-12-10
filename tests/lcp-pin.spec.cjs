/* (stage 39, items 148 and 150) The owner, on beta 7.46: "added a LCP 1:4 (i cannot see 1:8 or 1:16 on the pin selection), it does insert on the cable … also,
   if i delete it, the loop and cable is broken". Run: node --test tests/lcp-pin.spec.cjs (or python3 tests/run_all.py --only lcp-pin).
   The app (a computer, 1366 x 768; a phone, 390 x 844), a made-up As-Plan project: poles s1 – s6 on one 144C conventional aerial cable (RUN 1), a maintenance
   loop at s3; the made-up template with an LCP's model (its NAP block copied as the LCP's, its NAP written L4).
   - 148: Add Pin › LCP asks which splitter (1:4, 1:8, 1:16, each its symbol); an LCP 1:8 pin placed by s4 is drawn on its pole with L8, an LCP 1:16 (a pole's
     own, its NAP TYPE) with L16; the BOQ has them (NAP, LCP 1x8 / LCP 1x16), the Drawing's legend says LCP 1:8 and 1:16; the export's DXF and PDF draw L8, L16;
   - 150: an LCP 1:4 pin by s3 (Add Pin), drawn on the cable at s3 (the cable meets its two sides) with its loop beside it; Delete on the Drawing (its box
     selected) asks to delete the LCP's record and deletes it (before, only its pole's NAP went off and a second Delete hid the box, leaving its ID and the
     cable's gap): the cable whole through s3 and the loop there, on the Drawing and in the export's DXF and PDF; Undo brings the LCP back; a project saved in
     the broken state (its box hidden, the pin kept) opens with the cable whole, no ID left.
   Screenshots for a person to look at with SHOTS_DIR=folder. Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { withBlocks, withText } = require('./seed-blocks.cjs');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..');
const SEED = withText(withBlocks(fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'), 'proposed NAP', ['proposed LCP']), 'proposed LCP', 'NAP', 'L4');
const SHOTS = process.env.SHOTS_DIR || null;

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

const NAME = 'DEMO LCP PIN', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 6; i++) POLES.push([`s${i + 1}`, `CC-${9201 + i}`, LA0, LO0 + i * DD]);
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name,
  boq: { owner: 'Electric', clamp: '8-10', ...(id === 's3' ? { mloop: 'Yes', mloopM: '20' } : {}) }, ...(id === 's3' ? { mloop: true } : {}) }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'CA144']);
const FIBERS = [{ n: 1, cab: 'CA144', side: 'auto', ex: false, path: POLES.map((p) => p[0]), fromSt: '', toSt: '' }];
const PIN3 = { id: 'l3', project: NAME, element: 'NAP', poleId: 'LCP-9203', status: 'Proposed', lat: LA0 + 0.00002, lon: LO0 + 2 * DD + 0.00001, accuracy: 4.2, created: '2026-11-01T08:10:00.000Z', updated: T0, takenAt: T0, by: USER.name, source: 'map', boq: { napType: 'LCP 1x4' } };

/** The app with the made-up project and template (o.desk: a computer; o.recs, o.meta: more records, project settings); each export's plan kept (window.__exp). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIBERS, meta, legend }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: false, drawMapKind: 'off', drawLegendOpen: legend,
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIBERS, linksAt: '2026-11-01T08:30:00.000Z', cables24: true, ...(meta || {}) } } }));
  }, { RECS: RECS.concat(o.recs || []).map((r) => (o.fix && o.fix[r.id] ? { ...r, ...o.fix[r.id] } : r)), NAME, USER, LINKS, FIBERS, meta: o.meta, legend: !!o.desk }); // (the legend open on a computer, folded on a phone)
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-lcp.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED);
  await page.evaluate(async () => {
    const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    if (!window.GeDxfTpl) await load('dxftpl.js'); if (!window.GeDxfPdf) await load('dxfpdf.js');
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = []; // (an export built on the page, not in a worker: each plan kept)
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ movable: JSON.parse(JSON.stringify(out.report.movable)), text: out.text, texts: window.GeDxfPdf.planList(out.text, out.report).texts.map((t) => t.s) }); return out; };
  });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
async function noAsk(page) { for (let i = 0; i < 3 && await page.isVisible('#askBox'); i++) { await page.evaluate(() => { const x = document.querySelector('#askBox .askx'); if (x) { x.click(); return; } const B = [...document.querySelectorAll('#askBox button')]; B[B.length - 1].click(); }); await page.waitForTimeout(400); } }
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await noAsk(page);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
}
async function shown(page, n0) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && s.n > (n0 || 0)) { await page.waitForTimeout(400); return s; } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
const look = (page) => page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.2, r.width * 0.5, r.height * 0.5); }, [LA0, LO0 + 2.5 * DD]);
const shot = async (page, name) => { if (SHOTS) { await look(page); await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOTS, name) }); } };
/** Export › Plan drawing: the plan made (its items, DXF, the PDF's texts). */
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden, n: window.__exp.length }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res && st.n) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.ok(e.length >= 1, 'a plan made'); await closeAll(page); return e[e.length - 1];
}
/** The DXF's entities: [{ type, layer, g: [[code, value]] }] */
function ents(text) {
  const R = text.split(/\r?\n/), out = []; let cur = null, inE = false;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1].trim(); if (c === 0 && v === 'SECTION') inE = (R[i + 3] || '').trim() === 'ENTITIES'; if (!inE) continue;
    if (c === 0) { if (cur) out.push(cur); cur = v === 'ENDSEC' ? null : { type: v, g: [] }; continue; } if (cur) { cur.g.push([c, v]); if (c === 8 && cur.layer == null) cur.layer = v; } }
  return out;
}
/** The parts of the cable from s2 through s3 to s4 no line of the cable covers (metres along it), as the export's DXF draws it. */
function gaps(e) {
  const M = e.movable, f = (x, y) => M.find((m) => m.id === `cableline:${x}|${y}`), a = f('s2', 's3').path[0], b = f('s3', 's4').path.slice(-1)[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], iv = [];
  for (const x of ents(e.text)) { if (!/foc aerial/i.test(x.layer || '') || x.type !== 'LWPOLYLINE') continue; const X = x.g.filter((q) => q[0] === 10).map((q) => +q[1]), Y = x.g.filter((q) => q[0] === 20).map((q) => +q[1]);
    for (let i = 1; i < X.length; i++) { const pr = (px, py) => [(px - a[0]) * u[0] + (py - a[1]) * u[1], Math.abs(-(px - a[0]) * u[1] + (py - a[1]) * u[0])], P0 = pr(X[i - 1], Y[i - 1]), P1 = pr(X[i], Y[i]); if (P0[1] < 1 && P1[1] < 1) iv.push([Math.min(P0[0], P1[0]), Math.max(P0[0], P1[0])]); } }
  iv.sort((x, y) => x[0] - y[0]); const G = []; let at = 0; for (const [s0, e0] of iv) { if (s0 > at + 0.05) G.push([at, s0]); at = Math.max(at, e0); } if (at < L - 0.05) G.push([at, L]); return G;
}
const inserts = (e) => ents(e.text).filter((x) => x.type === 'INSERT').map((x) => (x.g.find((q) => q[0] === 2) || [])[1]);

for (const desk of [true, false]) {
  test(`${desk ? 'computer' : 'phone'}: (148) Add Pin › LCP › 1:8, and a pole's own LCP 1:16: drawn L8, L16 (the Drawing, the export's DXF and PDF), in the BOQ and the legend`, async () => {
    const { ctx, page, errors } = await open({ desk, fix: { s5: { nap: true, napId: 'LCP-9205', boq: { owner: 'Electric', clamp: '8-10', napType: 'LCP 1x16', napSt: 'New' } } } });
    try {
      await drawing(page); let s = await shown(page); await page.evaluate(() => window.__polecam.drwEdit(true)); await page.waitForTimeout(600);
      await page.evaluate(() => document.getElementById('rtDrwSite').click()); await page.waitForTimeout(400);
      await page.click('#askBox .ptile[data-kind="lcp"]'); await page.waitForTimeout(400);
      assert.equal(await page.textContent('#askTitle'), 'LCP: which splitter?');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#askBox .ptile')].map((t) => [t.dataset.kind, t.querySelector('svg text').textContent])), [['lcp', 'L4'], ['lcp8', 'L8'], ['lcp16', 'L16']]);
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `148-${desk ? 'desk' : 'phone'}-splitter.png`) });
      await page.click('#askBox .ptile[data-kind="lcp8"]'); await page.waitForTimeout(400);
      assert.match(await page.textContent('#rtHint'), /^Tap the pole the LCP 1:8 goes on/);
      const at = await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.2, r.width * 0.5, r.height * 0.5); return [r.left + r.width * 0.5, r.top + r.height * 0.5]; }, [LA0 + 0.00002, LO0 + 3 * DD + 0.00001]);
      await page.waitForTimeout(400); if (desk) await page.mouse.click(at[0], at[1]); else await page.touchscreen.tap(at[0], at[1]);
      await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700);
      assert.equal(await page.textContent('#edSymCap'), 'New LCP 1:8 (on its pole)'); assert.equal(await page.evaluate(() => document.querySelector('#edSymImg svg text').textContent), 'L8');
      await page.fill('#poleId', 'LCP-9204'); await page.click('#edSave'); await page.waitForTimeout(1200); await noAsk(page);
      const rec = await page.evaluate(() => { const P = window.__polecam.points; return P.find((p) => p.poleId === 'LCP-9204'); }); assert.deepEqual([rec.element, rec.boq.napType], ['NAP', 'LCP 1x8']);
      await page.evaluate(() => window.__polecam.drwEdit(false)); s = await shown(page, s.n);
      const said = (await page.evaluate(() => window.__polecam.drwPlanList())).texts.map((t) => t[0]); assert.ok(said.includes('L8') && said.includes('L16'), `the Drawing writes L8 and L16: ${said.filter((t) => /^L\d/.test(t))}`);
      const leg = await page.evaluate(() => document.getElementById('drawLegendBody').textContent); assert.match(leg, /LCP \(1:4, 1:8, 1:16\)/, 'the legend');
      await shot(page, `148-${desk ? 'desk' : 'phone'}-drawing.png`);
      // the BOQ: the pole's LCP 1x16 as the BOQ has a pole's LCP 1x4 (NAP, its type); the export's DXF and PDF
      const boq = await page.evaluate(() => window.__polecam.boqRows()); assert.ok(boq.some((r) => r[0] === 'NAP' && r[1] === 'LCP 1x16' && r[3] === 1), JSON.stringify(boq.filter((r) => r[0] === 'NAP')));
      const e = await exportPlan(page), I = inserts(e); assert.ok(I.includes('G-ESAA proposed LCP 1x8') && I.includes('G-ESAA proposed LCP 1x16'), JSON.stringify(I.filter((n) => /LCP/.test(n)))); // ((stage 40, item 157) each box from its block's copy, its lines thick)
      assert.ok(e.texts.includes('L8') && e.texts.includes('L16') && !e.texts.includes('L4'), 'the PDF writes L8, L16');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  test(`${desk ? 'computer' : 'phone'}: (150) an LCP pin by s3 deleted on the Drawing: its record deleted, the cable whole through s3 and its loop there (the Drawing, the DXF, the PDF); Undo brings it back`, async () => {
    const { ctx, page, errors } = await open({ desk, recs: [PIN3] });
    try {
      const e0 = await exportPlan(page); const g0 = gaps(e0); assert.equal(g0.length, 1, 'the LCP on the cable: the cable meets its two sides'); assert.ok(e0.movable.some((m) => m.id === 'loopsym:s3'), 'its loop');
      assert.deepEqual(e0.movable.find((m) => m.id === 'nap:s3').del.pins, ['l3']);
      await drawing(page); let s = await shown(page); await editOn(page);
      await shot(page, `150-${desk ? 'desk' : 'phone'}-before.png`);
      assert.deepEqual(await page.evaluate(() => window.__polecam.drwTest.sel(['nap:s3'])), ['nap:s3']);
      await page.evaluate(() => window.__polecam.drwTest.act('del')); await page.waitForTimeout(500);
      assert.equal(await page.textContent('#askTitle'), 'Delete LCP-9203?', 'its record, asked first');
      await page.locator('#askBox button', { hasText: 'Delete' }).click(); await page.waitForTimeout(900);
      const after = await page.evaluate(() => ({ ids: window.__polecam.points.map((p) => p.id), s3: window.__polecam.points.find((p) => p.id === 's3'), hide: (window.__polecam.S.meta['DEMO LCP PIN'] || {}).mvHide || null }));
      assert.ok(!after.ids.includes('l3'), 'the LCP\'s record deleted'); assert.equal(after.s3.nap, undefined, 'its pole as it was'); assert.equal(after.hide, null, 'nothing left off the plan');
      s = await shown(page, s.n); const on = await page.evaluate(() => window.__polecam.drwMv().items.map((m) => m.id));
      assert.ok(!on.includes('nap:s3') && !on.includes('idt:s3') && on.includes('loopsym:s3'), 'the Drawing: no box, no ID, the loop');
      await shot(page, `150-${desk ? 'desk' : 'phone'}-after.png`);
      const e1 = await exportPlan(page); assert.deepEqual(gaps(e1), [], 'the export: the cable whole through s3'); assert.ok(e1.movable.some((m) => m.id === 'loopsym:s3') && !e1.texts.includes('LCP-9203') && !e1.texts.includes('L4'), 'the loop; no LCP in the PDF');
      // Undo: the LCP back, on its pole
      await drawing(page); s = await shown(page); await page.evaluate(() => document.getElementById('drawUndo').click()); await page.waitForTimeout(1200);
      assert.ok(await page.evaluate(() => window.__polecam.points.some((p) => p.id === 'l3')), 'Undo: its record back');
      const e2 = await exportPlan(page); assert.equal(gaps(e2).length, 1); assert.ok(e2.movable.some((m) => m.id === 'nap:s3') && e2.texts.includes('LCP-9203'), 'Undo: its box and ID back');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
}

test('computer: (150) a project saved in the broken state (the LCP box left off the plan by a second Delete, its pin kept) opens with the cable whole, no ID left, the loop there', async () => {
  const { ctx, page, errors } = await open({ desk: true, recs: [PIN3], fix: { s3: { nap: false, napId: '' } }, meta: { mvHide: { 'nap:s3': true } } });
  try {
    const e = await exportPlan(page), nap = e.movable.find((m) => m.id === 'nap:s3'); assert.deepEqual(gaps(e), [], 'the cable whole');
    assert.ok(nap && nap.hidden && nap.handles.length === 0, `the box left off (still listed hidden, so Show brings it back): ${JSON.stringify(nap && { hidden: nap.hidden, n: nap.handles.length })}`);
    assert.ok(!e.movable.some((m) => m.id === 'idt:s3') && !e.texts.includes('LCP-9203'), 'no ID');
    assert.ok(e.movable.some((m) => m.id === 'loopsym:s3'), 'the loop');
    await drawing(page); await shown(page); const on = await page.evaluate(() => window.__polecam.drwMv().items.map((m) => m.id)); assert.ok(!on.includes('idt:s3') && on.includes('loopsym:s3'));
    await shot(page, '150-desk-old-healed.png');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
