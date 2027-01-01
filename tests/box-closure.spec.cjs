/* (stage 37, item 142) A closure in a handhole, manhole or service box, in the browser. The owner: "a closure on a HH or MH or SB is not reflecting on the
   plan". A made-up As-Plan project: a made-up site, a 48C figure 8 on 6 made-up poles, a UG cable on to two made-up manholes, the first with its closure (its
   record's Closure, as the survey form, the route's closure question and the splicing page set it); the made-up template with a made-up manhole block (its
   handhole block renamed). Run: node --test tests/box-closure.spec.cjs (or python3 tests/run_all.py --only box-closure). Screenshots: SHOTS_DIR=folder.
   - the plan: the manhole's closure drawn beside it (job boxClo, report.counts.boxClosures), not over the manhole's symbol or its ID; the PMI's hybrid closure
     counts it once (each sheet's BOQ table where the manhole is), the Excel BOQ and the BOQ too, the README says it;
   - the Drawing: CL under the manhole (its own view), its info line "on the plan: CL", the legend's Hybrid closure row;
   - the closure taken off (its Closure off): none drawn, none counted.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8').replace(/(\r?\n)proposed Handhole(\r?\n)/g, '$1PROPOSED MAN HOLE$2'); // (the made-up template; its handhole block a manhole's)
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
  await new Promise((resolve) => server.listen(+process.env.PORT || 0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad));
const rec = (id, element, poleId, lat, lon, x) => ({ id, project: NAME, element, poleId, status: 'Proposed', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name, ...(x || {}), boq: { ...((x && x.boq) || {}) } });
const NAME = 'DEMO BOX CLOSURE';
const RECS = [rec('t1', 'Site', 'DEMO SITE MIN9801', LA0, LO0, { siteKind: 'Tower', status: 'Existing' })];
for (let i = 1; i <= 6; i++) RECS.push(rec(`p${i}`, 'Pole', `CC-${9800 + i}`, LA0, LO0 + dLon(i * 35), { poleType: 'Concrete', boq: { owner: 'Electric', clamp: '8-10' } }));
RECS.push(rec('m1', 'Manhole', 'MH-9801', LA0 - dLat(40), LO0 + dLon(6 * 35), { closure: true, boq: { clo: '48C', cloSt: 'New' } }));
RECS.push(rec('m2', 'Manhole', 'MH-9802', LA0 - dLat(110), LO0 + dLon(6 * 35)));
const fiber = (n, cab, p) => ({ n, fid: `gf${n}`, cab, side: 'auto', ex: false, path: p, fromSt: '', toSt: '', o: USER.name, t: T0 });
const FIB = [fiber(1, 'F48', ['t1', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']), fiber(2, 'U144', ['p6', 'm1', 'm2'])];
const LINKS = FIB.flatMap((f) => f.path.slice(1).map((id, i) => [f.path[i], id, f.cab]));

async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIB, leg }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: leg,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfPhotos: false, focPct: 10 },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIB, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS, FIB, leg: false }); // (the legend closed: its rows are there all the same)
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job), R = out.report || {}, M = R.movable || [];
      window.__exp.push({ box: job.pts.filter((p) => p.boxClo).map((p) => [p.id, p.boxClo]), counts: JSON.parse(JSON.stringify(R.counts || {})), hyb: (job.values || {}).PMI_HYBRID_CLOSURE,
        hybAt: ((job.pmiItems || {}).points || []).filter((x) => x.v && x.v.PMI_HYBRID_CLOSURE).map((x) => [x.id, x.v.PMI_HYBRID_CLOSURE]), grid: JSON.parse(JSON.stringify(((R.boqGrid || {}).check || []).filter((c) => /CLOSURE/.test(c.row)))),
        mv: JSON.parse(JSON.stringify(M.filter((m) => m.point === 'm1').map((m) => ({ id: m.id, kind: m.kind, box: m.box })))) }); return out; };
    const C = window.PoleCore, mz = C.makeZipParts; window.__zip = null; C.makeZipParts = function (parts) { window.__zip = parts.filter((x) => /README/.test(x.name)).map((x) => ({ name: x.name, data: typeof x.data === 'string' ? x.data : '' })); return mz.apply(this, arguments); };
  }, SEED);
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
async function noAsk(page) { for (let i = 0; i < 3 && await page.isVisible('#askBox'); i++) { await page.evaluate(() => { const x = document.querySelector('#askBox .askx'); if (x) { x.click(); return; } const B = [...document.querySelectorAll('#askBox button')]; B[B.length - 1].click(); }); await page.waitForTimeout(400); } }
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; window.__zip = null; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden || !!(window.__exp.length && window.__zip) }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made');
  return { ...e[0], readme: await page.evaluate(() => ((window.__zip || []).find((x) => /README\.txt$/.test(x.name)) || {}).data || '') };
}
const aabb = (b) => { const a = (b[4] || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = b[2] * c + b[3] * s, h = b[2] * s + b[3] * c; return [b[0] - w / 2, b[1] - h / 2, b[0] + w / 2, b[1] + h / 2]; };
const over = (A, B) => Math.min(A[2], B[2]) - Math.max(A[0], B[0]) > 0.05 && Math.min(A[3], B[3]) - Math.max(A[1], B[1]) > 0.05;
async function openDrawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await noAsk(page); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); const s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.on && !s.busy) break; }
}

test('the manhole\'s closure on the plan beside it, not over its symbol or ID; counted once in the PMI, each sheet\'s BOQ, the Excel BOQ and the BOQ; the Drawing\'s CL', async () => {
  const { ctx, page, errors } = await open();
  try {
    const e = await exportPlan(page);
    assert.deepEqual(e.box, [['m1', 'New']], 'the plan\'s job: the manhole\'s closure (boxClo)'); assert.equal(e.counts.boxClosures, 1, `the DXF: ${JSON.stringify(e.counts)}`);
    const mv = (k) => e.mv.find((m) => m.kind === k), c = mv('closure');
    assert.ok(c && mv('pole') && mv('idtext'), `the manhole's symbol, its ID and its closure drawn: ${e.mv.map((m) => m.id)}`);
    for (const k of ['pole', 'idtext']) assert.ok(!over(aabb(c.box), aabb(mv(k).box)), `the closure not over the manhole's ${k}`);
    assert.equal(e.hyb, '1', 'the PMI: one hybrid closure'); assert.deepEqual(e.hybAt, [['m1', 1]], 'each sheet\'s BOQ: at the manhole, once');
    assert.ok(e.grid.every((g) => g.ok) && e.grid.some((g) => g.row === 'PROPOSED HYBRID CLOSURE' && g.sum === '1'), `the sheets add up: ${JSON.stringify(e.grid)}`);
    assert.match(e.readme, /hybrid closure = new closures \(on a pole, or in a handhole, manhole or service box\)/, 'the README says it');
    const Q = Object.fromEntries((await page.evaluate(() => window.__polecam.surveyQty(window.__polecam.points.filter((p) => p.project === window.__polecam.S.project)).rows)).map(([k, q]) => [k, q]));
    assert.equal(Object.entries(Q).filter(([k]) => /^CLOSURE_NEW_/.test(k)).reduce((t, [, v]) => t + v, 0), 1, `the Excel BOQ: ${JSON.stringify(Q)}`);
    // the Drawing's own view: CL under the manhole, its info line, the legend's row
    await openDrawing(page); await page.evaluate(() => window.__polecam.drwPlanHold(true)); await page.waitForTimeout(700);
    await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.12, r.width * 0.5, r.height * 0.5); }, [LA0 - dLat(40), LO0 + dLon(6 * 35)]); await page.waitForTimeout(700);
    assert.match(await page.evaluate(() => document.getElementById('drawLegendBody').textContent), /Hybrid closure \(on a pole, or in a handhole, manhole or service box\)/, 'the legend');
    const xy = await page.evaluate(() => window.__polecam.drwPt('m1')); await page.mouse.click(xy[0], xy[1]); await page.waitForTimeout(500);
    assert.match(await page.evaluate(() => document.getElementById('drawInfo').textContent), /MH-9801 .* on the plan: CL/, 'its info line');
    // its Closure off: none drawn, none counted
    await page.evaluate(() => window.__polecam.drwPlanHold(false)); await closeAll(page);
    await page.evaluate(() => { const p = window.__polecam.points.find((x) => x.id === 'm1'); p.closure = false; });
    const e2 = await exportPlan(page); assert.deepEqual(e2.box, []); assert.equal(e2.counts.boxClosures, undefined); assert.equal(e2.hyb, '0');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('screenshots: the plan with the manhole\'s closure and the Drawing\'s CL, on a phone (390 x 844) and a computer (1366 x 768)', { skip: !SHOTS && 'SHOTS_DIR not set' }, async () => {
  for (const desk of [false, true]) {
    const { ctx, page, errors } = await open({ desk, shots: true });
    try {
      const tag = desk ? 'computer-1366x768' : 'phone-390x844';
      await openDrawing(page);
      await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.12, r.width * 0.5, r.height * 0.5); }, [LA0 - dLat(55), LO0 + dLon(6 * 35)]); await page.waitForTimeout(1500);
      await noAsk(page); await page.screenshot({ path: path.join(SHOTS, `box-closure-plan-${tag}.png`) });
      await page.evaluate(() => window.__polecam.drwPlanHold(true)); await page.waitForTimeout(900);
      const xy = await page.evaluate(() => window.__polecam.drwPt('m1')); await page.mouse.click(xy[0], xy[1]); await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SHOTS, `box-closure-drawing-${tag}.png`) });
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});
