/* (beta 7.23, fixes) The owner's issues on beta 7.22, in the browser. Run: node --test tests/pole-fixes.spec.cjs (or python3 tests/run_all.py --only
   pole-fixes). A made-up As-Plan project: a tower, then poles on a 72C figure 8 cable (proposed Globe poles, existing Globe poles, electric poles of a made-up
   coop, a PLDT pole), a 12C light cable off the last one; electric poles with a telco arm (one with two), an existing Globe pole with one; the made-up
   template with the plan's blocks on the phone.
   - Pole numbers (the owner: "for the GT only: the Existing GT pole count on pole attchment is not the same with the New proposed ... For electrical and other
     telco like PLDT and Converge or dito, keep it as is"; "Proposed Globe pole and existing Globe pole must have a different attachment numbering"): Each owner
     from 1: the proposed Globe poles 1, 2, 3 and the existing Globe poles 1, 2, 3 along the cable, each count apart; the coop's and PLDT's as before; Whole
     project: one count along the cable, as before; numbers kept by 7.22 with both in one Globe count: the Globe poles counted again, each from 1, the other
     owners' numbers kept as they were; kept numbers of a project with no proposed Globe pole: as they were. The plan's numbers (job.seqOf) and the Pole list
     for the RTA (the CSV's no) the same.
   - J-hooks (the owner: "add a 2pcs of J-Hook on each telco arm on top of the existing attachments suspension clamp"; "telco arm j-Hook is not reflecting
     correctly"): each telco arm 2 J-hooks with its suspension clamp (72C), with its span clamps (12C), 2 a arm on a pole with two; the plan's hardware text
     (JH×2 SUSP×1), the BOQ, the Excel BOQ (its BOQ and survey quantities sheets); the same with the cable's fibers (named runs).
   - Lat / long (the owner: "for the pole latlong, can you allow user to select. Lat over long or Lat, Long ? also editable on the drawing but i want the user to
     select a default format"): Plan style › Pole details › Lat / long: Lat over long (as before) or Lat, Long; the export's plan on one line (job.llForm); on
     the Drawing a pole's details and a point's lat / long: Label › Lat over long / Lat, Long (its own, This one), Undo; the default chosen again: none of its own.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. SHOTS_DIR=folder keeps screenshots for a person. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs'); // ((beta 7.14, View / Edit) the Drawing opens in View: Edit on to change the plan)

const root = path.resolve(__dirname, '..', 'app');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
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

const NAME = 'DEMO POLE FIXES', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const DLPC = { owner: 'Electric', ownerName: 'DEMOCOOP', clamp: '8-10' }, ARM = (n) => [{ item: 'Telco arm', qty: n }];
/** [id, pole ID, type, status, its BOQ, what is on it] along the 72C cable from the tower (s1 … s9), then s10 on the 12C off s9 */
const POLES = [['s1', 'CC-9101', 'Concrete', 'Proposed', { clamp: '8-10' }], ['s2', 'GT-9102', 'Globe', 'Existing', { clamp: '8-10' }], ['s3', 'CC-9103', 'Concrete', 'Existing', DLPC, ARM(1)],
  ['s4', 'CC-9104', 'Concrete', 'Proposed', { clamp: '8-10' }], ['s5', 'GT-9105', 'Globe', 'Existing', { clamp: '8-10' }], ['s6', 'CC-9106', 'Concrete', 'Existing', { owner: 'PLDT', clamp: '8-10' }],
  ['s7', 'CC-9107', 'Concrete', 'Existing', DLPC, ARM(2)], ['s8', 'CC-9108', 'Concrete', 'Proposed', { clamp: '8-10' }], ['s9', 'GT-9109', 'Globe', 'Existing', { clamp: '8-10' }, ARM(1)],
  ['s10', 'CC-9110', 'Concrete', 'Existing', DLPC]];
const AT = (i) => (i < 9 ? [LA0, LO0 + i * DD] : [LA0 + DD, LO0 + 8 * DD]);
const RECS = POLES.map(([id, poleId, poleType, status, boq, details], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType, status, lat: AT(i)[0], lon: AT(i)[1], accuracy: 4.2, created: `2026-11-01T08:${String(10 + i)}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { ...boq }, ...(details ? { details } : {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9101', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F72'], ...POLES.slice(1, 9).map((p, i) => [POLES[i][0], p[0], 'F72']), ['s9', 's10', 'L12']];
const FIBERS = [{ n: 1, cab: 'F72', side: 'auto', ex: false, path: ['t1', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'] }, { n: 2, cab: 'L12', side: 'auto', ex: false, path: ['s9', 's10'] }];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0008], [LA0 - 0.00008, LO0 + 8 * DD + 0.0004]])] };
const KEYS = ['seqOf', 'llForm', 'style', 'styleKind', 'pts'];

/** The app with the made-up project and the made-up template (o.desk: a computer, else a 390 px phone; o.meta: the project's settings; o.pl: Plan style); each
 *  plan built kept (its job's fields, its movable items, its DXF), each Excel's sheets, each CSV's rows. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, meta, pl }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'num', dxfLabels: 'std', dxfRows: [{ pts: ['*'], mode: 'num' }] }, ...(pl ? { plStyle: pl } : {}),
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true, ...(meta || {}) } } }));
  }, { RECS, NAME, USER, LINKS, meta: o.meta || null, pl: o.pl || null });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async ([text, K]) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ job: JSON.parse(JSON.stringify(Object.fromEntries(K.filter((k) => k in job).map((k) => [k, job[k]])))), movable: JSON.parse(JSON.stringify(out.report.movable)), text: out.text }); return out; };
    const PR = window.PoleReports, xl = PR.buildXlsxParts; window.__xl = []; PR.buildXlsxParts = function (sheets) { window.__xl.push(JSON.parse(JSON.stringify(sheets))); return xl.apply(this, arguments); };
    const PC = window.PoleCore, csv = PC.buildCsv; window.__csv = []; PC.buildCsv = function (rows) { window.__csv.push(rows.map((r) => ({ id: r.id, poleId: r.poleId, no: r.no }))); return csv.apply(this, arguments); };
  }, [SEED_BL, KEYS]);
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const nums = (page) => page.evaluate(() => window.__polecam.poleNums());
const setNum = (page, c) => page.evaluate((x) => window.__polecam.setNumCfg(x), c);
const metaOf = (page) => page.evaluate((x) => JSON.parse(localStorage.getItem('polecam.settings')).meta[x], NAME);
/** An export of the Export screen (id: its button), its questions answered as they come; the result waited for. */
async function exportBy(page, id) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; window.__xl = []; window.__csv = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate((b) => { document.getElementById('resultBox').hidden = true; document.getElementById(b).click(); }, id);
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  return page.evaluate(() => ({ exp: window.__exp, xl: window.__xl, csv: window.__csv }));
}
const cellV = (c) => (c && typeof c === 'object' ? c.v : c);
// (the Drawing: as tests/drawing-parts.spec.cjs selects an item, by a tap where it is the first under the finger)
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const itemOf = async (page, id) => (await mvOf(page)).items.find((m) => m.id === id);
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function see(page, id) {
  let m = await itemOf(page, id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = await itemOf(page, id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 60 || m.x > R.l + R.w - 120 || m.y < R.t + 200 || m.y > R.t + R.h - 240) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = await itemOf(page, id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id); let at = [m.x, m.y];
  const first = async (x, y) => { const C = await page.evaluate(([X, Y, ms]) => window.__polecam.drwCands(X, Y, ms), [x, y, !page.__touch]); return C && C.length && C[0].id === id; };
  if (!(await first(at[0], at[1]))) for (const f of [0.92, 0.85, 0.75]) { let ok = null; for (let a = 0; a < 24 && !ok; a++) { const t = a * Math.PI / 12, x = m.x + Math.cos(t) * f * m.w / 2, y = m.y + Math.sin(t) * f * m.h / 2; if (await first(x, y)) ok = [x, y]; } if (ok) { at = ok; break; } }
  for (let k = 1; k <= 6; k++) { await tap(page, at[0], at[1]); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return { ...m, at }; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };

test('pole numbers, Each owner from 1: Globe\'s proposed and existing poles each from 1; the coop\'s and PLDT\'s as before; Whole project as before; the plan and the CSV the same', async () => {
  const { ctx, page, errors } = await open();
  try {
    // Whole project (the default): one count along the cable from the tower, as before
    await setNum(page, { mode: 'project', keep: true }); let N = await nums(page);
    assert.deepEqual(['t1', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'].map((k) => N[k]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 'Whole project: 1 … 11 along the cable');
    // Each owner from 1
    await setNum(page, { mode: 'owner', keep: true }); N = await nums(page);
    assert.deepEqual(['s1', 's4', 's8'].map((k) => N[k]), [1, 2, 3], 'the proposed Globe poles 1, 2, 3');
    assert.deepEqual(['s2', 's5', 's9'].map((k) => N[k]), [1, 2, 3], 'the existing Globe poles 1, 2, 3, apart');
    assert.deepEqual(['s3', 's7', 's10'].map((k) => N[k]), [1, 2, 3], 'the coop\'s poles as before');
    assert.equal(N.s6, 1, 'PLDT\'s as before'); assert.equal(N.t1, 1, 'the tower (another kind of point) as before');
    const st = (await metaOf(page)).nums.owner; assert.deepEqual([st.s1.g, st.s2.g, st.s3.g], ['GT:new', 'GT', 'ELEC:DEMOCOOP'], 'kept: each one\'s count');
    // the plan's numbers and the Pole list for the RTA (CSV no) the same
    const P = await exportBy(page, 'doDxf'); assert.equal(P.exp.length, 1, 'one plan made'); assert.deepEqual(P.exp[0].job.seqOf, Object.fromEntries(Object.entries(N).map(([k, v]) => [k, v])), 'the plan\'s numbers');
    const C = await exportBy(page, 'doCsv'); assert.equal(C.csv.length, 1, 'the CSV made'); assert.equal(C.csv[0].filter((r) => r.no !== '').length, 11, 'every point numbered in the CSV'); for (const r of C.csv[0]) assert.equal(String(r.no), String(N[r.id] || ''), `${r.poleId}: its no in the CSV`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('numbers kept by 7.22 (one Globe count): the Globe poles counted again, each from 1, once; the other owners\' kept numbers as they were; with no proposed Globe pole as they were', async () => {
  // 7.22's kept numbers: the Globe poles 1 … 6 in one count, the coop's given out of order (a pole added later), PLDT's 1, the tower 1
  const kept = { s1: { n: 1, g: 'GT' }, s2: { n: 2, g: 'GT' }, s4: { n: 3, g: 'GT' }, s5: { n: 4, g: 'GT' }, s8: { n: 5, g: 'GT' }, s9: { n: 6, g: 'GT' }, s3: { n: 1, g: 'ELEC:DEMOCOOP' }, s7: { n: 3, g: 'ELEC:DEMOCOOP' }, s10: { n: 2, g: 'ELEC:DEMOCOOP' }, s6: { n: 1, g: 'PLDT' }, t1: { n: 1, g: 'el:Site' } };
  let { ctx, page, errors } = await open({ meta: { nums: { mode: 'owner', keep: true, asked: true, owner: kept } } });
  try {
    const N = await nums(page);
    assert.deepEqual(['s1', 's4', 's8', 's2', 's5', 's9'].map((k) => N[k]), [1, 2, 3, 1, 2, 3], 'Globe\'s proposed 1, 2, 3 and existing 1, 2, 3');
    assert.deepEqual(['s3', 's7', 's10', 's6', 't1'].map((k) => N[k]), [1, 3, 2, 1, 1], 'the others as they were kept');
    const st = (await metaOf(page)).nums.owner; assert.equal(st.s4.g, 'GT:new'); assert.equal(st.s5.n, 2); assert.deepEqual(await nums(page), N, 'kept so');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  // no proposed Globe pole in the kept count (the existing ones given out of order): kept as they were
  const kept2 = { s2: { n: 3, g: 'GT' }, s5: { n: 1, g: 'GT' }, s9: { n: 2, g: 'GT' } };
  ({ ctx, page, errors } = await open({ meta: { nums: { mode: 'owner', keep: true, asked: true, owner: kept2 } } }));
  try {
    const N = await nums(page);
    assert.deepEqual(['s2', 's5', 's9'].map((k) => N[k]), [3, 1, 2], 'the existing Globe poles as kept');
    assert.deepEqual(['s1', 's4', 's8'].map((k) => N[k]), [1, 2, 3], 'the proposed ones from 1');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('J-hooks: 2 on each telco arm with its suspension clamp (72C) or span clamps (12C), 2 an arm; the plan\'s hardware text, the BOQ and the Excel BOQ; the same by fibers', async () => {
  for (const fib of [false, true]) {
    const { ctx, page, errors } = await open(fib ? { meta: { fibers: FIBERS } } : {}), tag = fib ? 'fibers' : 'cables';
    try {
      const H = await page.evaluate(() => window.__polecam.hw()), it = (k) => H[k].items.map(([i, n, s]) => `${i} ${n} ${s}`);
      assert.deepEqual(it('s3'), ['J-hook 2 72C · telco arm', 'Suspension clamp 1 72C · telco arm'], `${tag}: an electric pole's telco arm on the 72C`);
      assert.deepEqual(it('s7'), ['J-hook 4 72C · telco arm', 'Suspension clamp 1 72C · telco arm'], `${tag}: two telco arms: 2 each`);
      assert.deepEqual(it('s9'), ['J-hook 2 12C · telco arm', 'Span clamp 2 12C · telco arm', 'Suspension clamp 1 72C · telco arm'], `${tag}: the 72C and the 12C on the arm: 2 J-hooks`);
      assert.deepEqual(it('s10'), ['Retractor 1 12C', 'Span clamp 1 12C'], `${tag}: no arm: as before`);
      assert.ok(['s3', 's7', 's9'].every((k) => H[k].noClamp) && !H.s2.noClamp && !H.s2.items.length, `${tag}: no pole clamps on the arms; a pole without one as before`);
      // the BOQ (as the Excel's BOQ sheet groups it) and the survey quantities
      const B = await page.evaluate(() => window.__polecam.boqRows()), jh = B.filter((r) => r[0] === 'J-hook').reduce((t, r) => t + r[3], 0), su = B.filter((r) => r[0] === 'Suspension clamp').reduce((t, r) => t + r[3], 0);
      assert.equal(jh, 8, `${tag}: the BOQ's J-hooks (2 + 4 + 2): ${JSON.stringify(B.filter((r) => r[0] === 'J-hook'))}`); assert.equal(su, 3, `${tag}: and suspension clamps`);
      const X = await exportBy(page, 'doBoq'); assert.equal(X.xl.length, 1, `${tag}: the Excel BOQ made`);
      const rows = X.xl[0].flatMap((s) => s.rows.map((r) => (r || []).map(cellV))), jhR = rows.filter((r) => r.some((c) => /^J-hook\b/i.test(String(c || ''))));
      assert.ok(jhR.length >= 1, `${tag}: J-hook rows in the Excel BOQ`);
      const qty = X.xl[0].find((s) => /quantit/i.test(s.name)); assert.ok(qty, `${tag}: its survey quantities sheet: ${X.xl[0].map((s) => s.name)}`);
      const qj = qty.rows.map((r) => (r || []).map(cellV)).filter((r) => r.some((c) => /J-hook/i.test(String(c || ''))));
      assert.equal(qj.reduce((t, r) => t + (r.find((c) => typeof c === 'number') || 0), 0), 8, `${tag}: the survey quantities' J-hooks: ${JSON.stringify(qj)}`);
      // the plan: each arm's hardware where its clamp types go
      const P = await exportBy(page, 'doDxf'), hw = Object.fromEntries(P.exp[0].job.pts.filter((p) => p.hw).map((p) => [p.id, p.hw]));
      assert.deepEqual(hw, { s3: 'JH×2 SUSP×1', s7: 'JH×4 SUSP×1', s9: 'JH×2 SC×2 SUSP×1', s10: 'RET×1 SC×1' }, `${tag}: the plan's hardware text`);
      for (const t of ['JH×2 SUSP×1', 'JH×4 SUSP×1', 'JH×2 SC×2 SUSP×1']) assert.ok(P.exp[0].text.includes(t), `${tag}: ${t} on the plan (DXF)`);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});

test('lat / long: Plan style Lat over long (as before) or Lat, Long; the plan on one line; on the Drawing one item the other way (Label), Undo; the default again: none of its own', async () => {
  const { ctx, page, errors } = await open({ desk: true, meta: { nums: { mode: 'owner', keep: true, asked: true } } });
  try {
    // Plan style › Pole details and span lengths › Lat / long
    await page.evaluate(() => { document.getElementById('drawBtn').click(); }); await page.waitForTimeout(600);
    await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
    let pl = await page.evaluate(() => window.__polecam.style.pl().pole.llForm); assert.equal(pl, 'over', 'the default: Lat over long, as before');
    let P = await exportBy(page, 'doDxf'); assert.equal(P.exp[0].job.llForm, undefined, 'the default: no llForm in the job (the plan as before)');
    assert.ok(/7\.104650%%D\\P125\.601000%%D/.test(P.exp[0].text), 'the lat over the long (s1)');
    await page.evaluate(() => { document.getElementById('stPoleLlForm').querySelector('[data-v="one"]').click(); }); await page.waitForTimeout(200);
    pl = await page.evaluate(() => window.__polecam.style.pl().pole.llForm); assert.equal(pl, 'one', 'Lat, Long chosen');
    assert.equal(await page.evaluate(() => document.querySelector('#stPoleLlForm [data-v="one"]').getAttribute('aria-pressed')), 'true', 'shown chosen');
    P = await exportBy(page, 'doDxf'); assert.equal(P.exp[0].job.llForm, 'one', 'the export: llForm one');
    assert.ok(/7\.104650%%D, 125\.601000%%D/.test(P.exp[0].text) && !/%%D\\P/.test(P.exp[0].text), 'every lat / long on one line');
    const L3 = P.exp[0].movable.find((m) => m.id === 'lbl:s3'); assert.ok(L3 && L3.text.some((t) => /^7\.104650°, 125\.601720°$/.test(t)), `a pole's details: its lat, long one line: ${JSON.stringify(L3 && L3.text)}`);
    // the Drawing: a pole's details the other way (Label › Lat over long), Undo
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
    await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
    await page.evaluate(([la, lo, k]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, k, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0001, LO0 + 4 * DD, 0.3]);
    let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.on && !s.busy) break; }
    assert.ok(s && s.on, `the plan shown: ${JSON.stringify(s)}`); await page.waitForTimeout(300); await editOn(page);
    if (SHOTS) { // (for a person: the numbers, the arms' hardware and the lat, long on one line, closer)
      await page.evaluate(() => { const g = document.getElementById('mxGo'); if (g && !document.getElementById('drawWhatBox').hidden) g.click(); }); await page.waitForTimeout(400);
      await page.evaluate(([la, lo, k]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, k, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.00006, LO0 + 4.3 * DD, 0.14]); await page.waitForTimeout(600);
      await shot(page, 'pole-fixes-drawing.png');
    }
    await select(page, 'lbl:s3');
    const seg = () => page.evaluate(() => { const g = document.querySelector('#drawTb [data-a="llform"]'); return { hidden: !!g.hidden, on: [...g.querySelectorAll('button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.v) }; });
    assert.deepEqual(await seg(), { hidden: false, on: ['one'] }, 'a pole\'s details: Label › Lat over long / Lat, Long, as Plan style');
    const n0 = (await page.evaluate(() => window.__polecam.drwPlan())).n;
    await page.evaluate(() => document.querySelector('#drawTb [data-a="llform"] [data-v="over"]').click()); await page.waitForTimeout(300);
    assert.deepEqual(((await metaOf(page)).mvStyle || {})['lbl:s3'], { ll: 'over' }, 'its own: the lat over the long');
    for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.n > n0 && !s.busy) break; }
    assert.deepEqual(await seg(), { hidden: false, on: ['over'] }, 'shown so');
    if (SHOTS) { await page.evaluate(() => document.querySelector('#drawTb [data-a="xtra"]').click()); await page.waitForTimeout(300); await shot(page, 'pole-fixes-drawing-label.png'); await page.evaluate(() => document.querySelector('#drawTb [data-a="xtra"]').click()); await page.waitForTimeout(200); }
    await select(page, 'll:t1'); assert.deepEqual(await seg(), { hidden: false, on: ['one'] }, 'a point\'s lat / long (the tower\'s) too');
    await select(page, 'pole:s3');
    assert.equal((await seg()).hidden, true, 'not on a pole\'s symbol');
    await page.click('#drawUndo'); await page.waitForTimeout(300);
    assert.equal(((await metaOf(page)).mvStyle || {})['lbl:s3'], undefined, 'Undo: none of its own');
    await select(page, 'lbl:s3');
    await page.evaluate(() => document.querySelector('#drawTb [data-a="llform"] [data-v="over"]').click()); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('#drawTb [data-a="llform"] [data-v="one"]').click()); await page.waitForTimeout(200);
    assert.equal(((await metaOf(page)).mvStyle || {})['lbl:s3'], undefined, 'Plan style\'s again: none of its own');
    await page.evaluate(() => document.querySelector('#drawTb [data-a="llform"] [data-v="over"]').click()); await page.waitForTimeout(200);
    P = await exportBy(page, 'doDxf'); assert.deepEqual(P.exp[0].job.style, { 'lbl:s3': { ll: 'over' } }, 'the export: its own');
    assert.ok(P.exp[0].text.includes('7.104650%%D\\P125.601720%%D'), 'its lat over its long'); assert.ok(P.exp[0].text.includes('7.104650%%D, 125.602080%%D'), 'the others on one line (s4)');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
