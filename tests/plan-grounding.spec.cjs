/* (stage 36, items 135 and 136) Automatic grounding and the closure spacing, in the browser. Run: node --test tests/plan-grounding.spec.cjs
   (or python3 tests/run_all.py --only plan-grounding). Screenshots for a person to look at: SHOTS_DIR=folder.
   Item 135, the owner: "can you add automatic grounding be set on or off? and user may change it under plan style? default should be "ON". Light cables grounding is
   Off by default and the rest is every 250-300 meters for AE fibers". A made-up As-Plan project: a made-up site, a 72C figure 8 (RUN 1) on 50 made-up poles 26 m
   apart, a light cable (RUN 2) on 12 more, a UG cable (RUN 3) to two made-up handholes; a pole marked Grounding by hand, one marked No grounding, one with the
   surveyor's loop.
   - Plan style › Pole details and span lengths: Automatic grounding On and Light cables: grounding Off when nothing was chosen (a project of before); its summary;
     the card's summary; the Light cables row greyed while it is off;
   - On: the figure 8 grounded every 250–300 m from its start (the loop pole first, the pole marked No skipped, the one placed by hand counted), never more than 300 m;
     the light cable and the UG cable none; Light cables On: the light cable too; Off: the pole marked by hand only;
   - the same everywhere: the plan (the job's poles, the DXF's grounding count with the app's), the BOQ (Grounding), the Excel BOQ's survey quantities (GROUNDING,
     GROUNDING_AUTO), the KMZ / CSV's fill, the README, the Drawing (GR*, its legend);
   - the same line as an As-Built: grounding as before stage 36 (at the pole marked for it and at every pole with a loop), the switch or not; its BOQ, Excel BOQ,
     KMZ fill and README as they were.
   Item 136, the owner: "double check also on the automatic closure creation is set to not exceed 2km for light cables and 4km for the non light cables. closure type
   for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures". A second made-up project: light cables and 72C figure 8s of 1.9,
   2.1, 4.2 and 8.5 km on made-up poles 100 m apart, each from its own made-up site; a closure of the user's on one, a dummy NAP of the user's on another. The Route
   check: a dummy NAP recommended on a light cable, a closure on the others; every stretch within 2 km / 4 km as the PMI counts it (its spans with their 10 %
   allowance, its loops); with no allowance the 1.9 km light cable needs none; the user's closures kept and counted.
   Stage 37, decision 3: the PMI counts the groundings (PROPOSED GROUNDING in an As-Plan, GROUNDING in an As-Built: a row of its own, each pole once, in each
   sheet's BOQ table where its pole is, the README says it); a third made-up project: a 24C branch from a pole of a 72C figure 8, a 48C on from the 72C's
   closure pole where it ends, a loose 24C stretch (on no RUN) from another pole: each measured from the last grounding before its pole, the closure pole
   grounded where the spacing falls on it, the loop poles in the window taken.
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
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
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
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad)); // (metres north / east, as the app's haversine measures them)
const pole = (NAME, id, poleId, lat, lon, x) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name, ...(x || {}), boq: { owner: 'Electric', clamp: '8-10', ...((x && x.boq) || {}) } });
const site = (NAME, id, poleId, lat, lon) => ({ id, project: NAME, element: 'Site', siteKind: 'Tower', poleId, status: 'Existing', lat, lon, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: {} });
const fiber = (n, cab, p) => ({ n, fid: `gf${n}`, cab, side: 'auto', ex: false, path: p, fromSt: '', toSt: '', o: USER.name, t: T0 });
const linksOf = (F) => F.flatMap((f) => f.path.slice(1).map((id, i) => [f.path[i], id, f.cab]));

/* ---------- the grounding project: RUN 1 72C figure 8 t1, p1…p50 (26 m apart, east); RUN 2 light cable p50, q1…q12 (north); RUN 3 UG to two handholes ---------- */
const GN = 'DEMO GROUNDING TEST', STEP = 26;
const PID = (i) => `CC-${9600 + i}`;
const G_RECS = [site(GN, 't1', 'DEMO SITE MIN9601', LA0, LO0)];
for (let i = 1; i <= 50; i++) G_RECS.push(pole(GN, `p${i}`, PID(i), LA0, LO0 + dLon(i * STEP), i === 3 ? { boq: { ground: 'Yes' } } : i === 24 ? { boq: { ground: 'No' } } : i === 13 ? { mloop: true } : null));
for (let j = 1; j <= 12; j++) G_RECS.push(pole(GN, `q${j}`, PID(100 + j), LA0 + dLat(j * STEP), LO0 + dLon(50 * STEP)));
G_RECS.push({ id: 'h1', project: GN, element: 'Handhole', poleId: 'HH-9601', status: 'Proposed', lat: LA0 + dLat(12 * STEP + 120), lon: LO0 + dLon(50 * STEP), accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: {} });
G_RECS.push({ ...G_RECS[G_RECS.length - 1], id: 'h2', poleId: 'HH-9602', lat: LA0 + dLat(12 * STEP + 240) });
const F1 = ['t1', ...Array.from({ length: 50 }, (_, i) => `p${i + 1}`)], F2 = ['p50', ...Array.from({ length: 12 }, (_, j) => `q${j + 1}`)];
const G_FIB = [fiber(1, 'F72', F1), fiber(2, 'L12', F2), fiber(3, 'U144', ['q12', 'h1', 'h2'])];
const NAMEOF = Object.fromEntries(G_RECS.map((r) => [r.id, r.poleId]));
/* What the rule gives here (26 m apart: 260 and 286 m are in 250–300 m): from the one placed by hand at p3 (78 m), p13 (260 m on: the surveyor's loop, taken
   first over p14), then p24 is marked No grounding (and has the app's loop): p23 (260 m on); then p34 (286 m), p45 (286 m); p50 is 130 m on. Light cables
   On: (stage 37, decision 3) the light cable starts at p50, where the figure 8 ends: measured from p45 (130 m back), q6 (130 + 156 = 286 m); before, from p50
   as if grounded, q11. */
const WANT_ON = ['p13', 'p23', 'p34', 'p45'], WANT_LIGHT = ['q6'];

/* ---------- (stage 37, decision 3) the branch project: RUN 1 72C figure 8 t2, r1…r35 (40 m apart, east), the user's closure at r35; RUN 2 24C from r9 (a
   branch, north) b1…b12; RUN 3 48C from r35 (on from the closure) c1…c10; a loose 24C stretch (on no RUN) from r20 (south) s1…s9 ---------- */
const BN = 'DEMO GROUNDING BRANCH', BS = 40, B_RECS = [site(BN, 't2', 'DEMO SITE MIN9702', LA0, LO0)];
for (let i = 1; i <= 35; i++) B_RECS.push(pole(BN, `r${i}`, `CC-${9700 + i}`, LA0, LO0 + dLon(i * BS), i === 35 ? { closure: true, closureId: 'CL-9701', boq: { clo: '72C', cloSt: 'New' } } : null));
for (let j = 1; j <= 12; j++) B_RECS.push(pole(BN, `b${j}`, `CC-${9740 + j}`, LA0 + dLat(j * BS), LO0 + dLon(9 * BS)));
for (let j = 1; j <= 10; j++) B_RECS.push(pole(BN, `c${j}`, `CC-${9760 + j}`, LA0, LO0 + dLon((35 + j) * BS)));
for (let j = 1; j <= 9; j++) B_RECS.push(pole(BN, `s${j}`, `CC-${9780 + j}`, LA0 - dLat(j * BS), LO0 + dLon(20 * BS)));
const B1 = ['t2', ...Array.from({ length: 35 }, (_, i) => `r${i + 1}`)], B2 = ['r9', ...Array.from({ length: 12 }, (_, j) => `b${j + 1}`)], B3 = ['r35', ...Array.from({ length: 10 }, (_, j) => `c${j + 1}`)];
const B_FIB = [fiber(1, 'F72', B1), fiber(2, 'F24', B2), fiber(3, 'F48', B3)], B_LOOSE = [['r20', 's1', 'F24'], ...Array.from({ length: 8 }, (_, j) => [`s${j + 1}`, `s${j + 2}`, 'F24'])];

/* ---------- the closure project: light cables and 72C figure 8s of 1.9, 2.1, 4.2 and 8.5 km, poles 100 m apart, each from its own site ---------- */
const CN = 'DEMO CLOSURE SPACING', KMS = [1.9, 2.1, 4.2, 8.5], C_RECS = [], C_FIB = [];
[['L12', 'l'], ['F72', 'f']].forEach(([cab, k], ci) => KMS.forEach((km, i) => {
  const row = ci * KMS.length + i, lat = LA0 + dLat(row * 300), n = Math.round(km * 10), sid = `${k}${i}s`, ids = [sid];
  C_RECS.push(site(CN, sid, `DEMO SITE ${k.toUpperCase()}${i}`, lat, LO0));
  for (let j = 1; j <= n; j++) {
    const id = `${k}${i}_${j}`; ids.push(id);
    // (the user's: a closure on the 4.2 km figure 8 at 2 km; a dummy NAP on the 4.2 km light cable at 1.5 km)
    const x = k === 'f' && km === 4.2 && j === 20 ? { closure: true, closureId: 'CL-9690', boq: { clo: '72C', cloSt: 'New' } } : k === 'l' && km === 4.2 && j === 15 ? { nap: true, napId: 'DN-9690', boq: { napType: 'Dummy NAP', napSt: 'New' } } : null;
    C_RECS.push(pole(CN, id, `${k.toUpperCase()}${i}-${String(j).padStart(3, '0')}`, lat, LO0 + dLon(j * 100), x));
  }
  C_FIB.push(fiber(row + 1, cab, ids));
}));

/** The app on a phone (390 x 844) or a computer (1366 x 768) with a made-up project, the made-up template; each plan built kept, the ZIP's README kept. */
async function open(NAME, RECS, FIB, o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIB, exp, pl, leg, purpose }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: leg,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfPhotos: false, focPct: 10, ...exp }, ...(pl ? { plStyle: pl } : {}),
      meta: { [NAME]: { mode: 'survey', purpose, contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIB, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS: linksOf(FIB).concat(o.links || []), FIB, exp: o.exp || {}, pl: o.pl || null, leg: !o.shots, purpose: o.purpose || 'As-plan' });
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
    T.build = function (seed, job) { const out = real.call(this, seed, job), R = out.report || {}; window.__exp.push({ pts: JSON.parse(JSON.stringify(job.pts.map((p) => ({ id: p.id, el: p.el, ground: !!p.ground, gndAuto: !!p.gndAuto, mloop: !!p.mloop })))), gndSet: job.gndSet, counts: JSON.parse(JSON.stringify(R.counts || {})),
      xrows: JSON.parse(JSON.stringify(job.pmiExtraRows || [])), pmiGnd: (job.values || {}).PMI_GROUNDING, gndItems: ((job.pmiItems || {}).points || []).filter((x) => x.v && x.v.PMI_GROUNDING).map((x) => x.id),
      grid: JSON.parse(JSON.stringify(((R.boqGrid || {}).check || []).filter((c) => /GROUNDING/.test(c.row)))) }); return out; };
    const C = window.PoleCore, mz = C.makeZipParts; window.__zip = null; C.makeZipParts = function (parts) { window.__zip = parts.filter((x) => /README/.test(x.name)).map((x) => ({ name: x.name, data: typeof x.data === 'string' ? x.data : '' })); return mz.apply(this, arguments); };
  }, SEED);
  return { ctx, page, errors };
}
/** The splicing reminder (the Drawing of a project with no splicing details yet) closed. */
async function noAsk(page) { for (let i = 0; i < 3 && await page.isVisible('#askBox'); i++) { await page.evaluate(() => { const x = document.querySelector('#askBox .askx'); if (x) { x.click(); return; } const B = [...document.querySelectorAll('#askBox button')]; B[B.length - 1].click(); }); await page.waitForTimeout(400); } }
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
/** The poles grounded, as the KMZ / CSV / BOQ fill them: { ground (every one), auto (the app's) }. */
const filled = (page) => page.evaluate(() => { const F = window.__polecam.filled(); return { ground: Object.keys(F).filter((id) => F[id].ground === 'Yes').sort(), auto: Object.keys(F).filter((id) => F[id].groundAuto).sort() }; });
const sortIds = (a) => a.slice().sort();
const setG = (page, k, v) => page.evaluate(([k, v]) => { if (k === 'auto') { const c = document.getElementById('psGnd'); if (c.checked !== v) c.click(); } else document.querySelector(`#stGndLight .chip[data-v="${v ? 1 : 0}"]`).click(); }, [k, v]);
/** Export › Plan drawing: the job's poles, the DXF's counts, the README. */
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; window.__zip = null; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden || !!(window.__exp.length && window.__zip) })); // (the plan made and its ZIP's README kept: after Export as they are (poles on no cable) the Export sheet opens again)
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made');
  return { ...e[0], readme: await page.evaluate(() => ((window.__zip || []).find((x) => /README\.txt$/.test(x.name)) || {}).data || '') };
}
/** The cable from the start to each grounding, and between them, to the end (metres, as the app measures them): RUN 1 (and RUN 2). */
const along = (ids, grounded, recs) => { const by = new Map((recs || G_RECS).map((r) => [r.id, r])), d = [0]; for (let i = 1; i < ids.length; i++) { const a = by.get(ids[i - 1]), b = by.get(ids[i]); const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2; d.push(d[i - 1] + 2 * RR * Math.asin(Math.sqrt(h))); }
  const at = [0]; ids.forEach((id, i) => { if (i && i < ids.length - 1 && grounded.includes(id)) at.push(d[i]); }); at.push(d[d.length - 1]); return at.slice(1).map((x, i) => Math.round(x - at[i])); };
/** (stage 37, decision 3) The PMI's grounding row: its label, the count (each pole once), each grounding where its pole is (each sheet's BOQ table) and the
    sheets adding up to it; the README's PMI line says what it counts. (The made-up template has no PMI table of its own: the row at its foot, see
    plan-grounding.test.cjs.) */
function pmiRow(e, label, ids) {
  assert.deepEqual(e.xrows.filter((x) => x[1] === 'PMI_GROUNDING'), [[label, 'PMI_GROUNDING']], `the PMI's added rows: ${JSON.stringify(e.xrows)}`);
  assert.equal(e.pmiGnd, String(ids.length), 'the PMI: one for each pole grounded'); assert.deepEqual(sortIds(e.gndItems), sortIds(ids), 'each where its pole is');
  assert.deepEqual(e.grid.map((c) => [c.row, c.pmi, c.sum, c.ok]), [[label, String(ids.length), String(ids.length), true]], 'the sheets\' BOQ tables add up to it');
  assert.match(e.readme, new RegExp(`grounding = the grounding sets the plan draws, each pole once`), 'the README says what it counts');
}

test('Automatic grounding: On by default (a project of before), every 250–300 m on the figure 8, the light cable Off by default, On or Off; the plan, the BOQ, the Excel BOQ, the KMZ fill, the README and the Drawing agree', async () => {
  const { ctx, page, errors } = await open(GN, G_RECS, G_FIB);
  try {
    // a project of before (no choice kept): On, light cables Off
    assert.equal(await page.evaluate(() => JSON.stringify((window.__polecam.S.plStyle || {}).gnd || null)), 'null', 'nothing chosen yet');
    await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(900);
    let ui = await page.evaluate(() => ({ on: document.getElementById('psGnd').checked, light: [...document.querySelectorAll('#stGndLight .chip')].map((b) => `${b.textContent}:${b.getAttribute('aria-pressed')}`), sum: document.getElementById('psGndSum').textContent,
      card: document.querySelector('#stPole > summary .secsum').textContent, dim: document.getElementById('plGndLightRow').classList.contains('dim') }));
    assert.equal(ui.dim, false, 'the light cables row: not greyed while it is on');
    assert.equal(ui.on, true, 'Automatic grounding: On'); assert.deepEqual(ui.light, ['Off:true', 'On:false'], 'Light cables: grounding Off');
    assert.match(ui.sum, /every 250–300 m/); assert.doesNotMatch(ui.sum, /as before/, 'an As-Plan: the rule itself'); assert.doesNotMatch(ui.card, /grounding/, `the card: as it comes, not said: ${ui.card}`);
    if (SHOTS) { await page.evaluate(() => document.getElementById('plGndRow').scrollIntoView({ block: 'center' })); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOTS, 'grounding-plan-style-phone-390x844.png') }); }

    // On: the figure 8 every 250–300 m; the light cable and the UG cable none
    let F = await filled(page);
    assert.deepEqual(F.auto, sortIds(WANT_ON), 'the app\'s groundings on the figure 8'); assert.deepEqual(F.ground, sortIds(['p3', ...WANT_ON]), 'with the one placed by hand');
    assert.ok(!F.ground.includes('p24'), 'p24 marked No grounding: none'); assert.ok(!F.ground.some((id) => /^[qh]/.test(id)), 'none on the light cable or the UG cable');
    const g1 = along(F1, F.ground); assert.ok(g1.every((m) => m <= 300), `RUN 1: never more than 300 m (${g1})`); assert.ok(g1.slice(1, -1).every((m) => m >= 250), `RUN 1: 250 m at least between the app's (${g1})`);
    const Q = Object.fromEntries((await page.evaluate(() => window.__polecam.surveyQty(window.__polecam.points.filter((p) => p.project === window.__polecam.S.project)).rows)).map(([c, q]) => [c, q]));
    assert.equal(Q.GROUNDING, 5, 'the Excel BOQ: GROUNDING'); assert.equal(Q.GROUNDING_AUTO, 4, 'the Excel BOQ: GROUNDING_AUTO');
    const B = await page.evaluate(() => window.__polecam.boqTable()), gr = B.rows.find((r) => r.cells[0] === 'Grounding');
    assert.ok(gr && gr.cells[3] === 5, `the BOQ: Grounding 5: ${JSON.stringify(gr)}`); assert.ok(B.notes.some((n) => /Grounding: 4 added by the app/.test(n.t)), `the BOQ's note: ${JSON.stringify(B.notes.map((n) => n.t))}`);
    let e = await exportPlan(page);
    assert.equal(e.gndSet, true);
    assert.deepEqual(sortIds(e.pts.filter((p) => p.ground).map((p) => p.id)), sortIds(['p3', ...WANT_ON]), 'the plan\'s poles with a grounding');
    assert.deepEqual(sortIds(e.pts.filter((p) => p.gndAuto).map((p) => p.id)), sortIds(WANT_ON), 'the app\'s');
    assert.equal(e.counts.grounding, 5, `the DXF: 5 groundings drawn (${JSON.stringify(e.counts)})`); assert.equal(e.counts.groundingAuto, 4, 'the DXF: 4 of them the app\'s');
    assert.match(e.readme, /Automatic grounding: aerial cables every 250–300 m \(not the light cable\)[^\n]*: 5, 4 added by the app/, `the README: ${(e.readme.match(/^.*Grounding.*$/m) || [''])[0]}`);
    pmiRow(e, 'PROPOSED GROUNDING', ['p3', ...WANT_ON]); // ((stage 37, decision 3) the PMI: a row of its own)
    // the Drawing: GR* on the app's, its legend
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
    await page.evaluate(() => window.__polecam.drwPlanHold(true)); await page.waitForTimeout(600); // (the Drawing's own view: its tags and legend)
    assert.match(await page.evaluate(() => document.getElementById('drawLegendBody').textContent), /Grounding added by the app \(Plan style › Automatic grounding\)/, 'the Drawing\'s legend');
    await page.evaluate(() => window.__polecam.drwPlanHold(false));

    // Light cables: grounding On: the light cable too (from its start, p50)
    await closeAll(page); await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(700); await setG(page, 'light', true); await page.waitForTimeout(400);
    F = await filled(page); assert.deepEqual(F.auto, sortIds([...WANT_ON, ...WANT_LIGHT]), 'the light cable too');
    const g2 = along(F1.slice(45).concat(F2.slice(1)), F.ground); assert.ok(g2.every((m) => m <= 300) && g2[0] >= 250, `RUN 2, from p45 on RUN 1: never more than 300 m (${g2})`);
    assert.equal(await page.evaluate(() => JSON.stringify(window.__polecam.S.plStyle.gnd)), JSON.stringify({ auto: true, light: true }), 'kept');
    assert.match(await page.evaluate(() => document.querySelector('#stPole > summary .secsum').textContent), / · grounding on the light cables too$/, 'the card says it');
    // Off: the pole marked by hand only (its grounding stays); the light cables row greyed
    await setG(page, 'auto', false); await page.waitForTimeout(400);
    F = await filled(page); assert.deepEqual(F, { ground: ['p3'], auto: [] }, 'Off: the one placed by hand only');
    ui = await page.evaluate(() => { const r = document.getElementById('plGndLightRow'), w = r.querySelector(':scope > .dimwhy'); return { sum: document.getElementById('psGndSum').textContent, dim: r.classList.contains('dim'), why: w && !w.hidden ? w.textContent : '', card: document.querySelector('#stPole > summary .secsum').textContent }; });
    assert.match(ui.sum, /^Off/); assert.equal(ui.dim, true, 'the light cables row greyed'); assert.match(ui.why, /Only with Automatic grounding on/, `why: ${ui.why}`); assert.match(ui.card, / · automatic grounding off$/, `the card says it: ${ui.card}`);
    e = await exportPlan(page);
    assert.deepEqual(e.pts.filter((p) => p.ground).map((p) => p.id), ['p3'], 'Off: the plan grounds the one placed by hand only'); assert.equal(e.counts.grounding, 1); assert.equal(e.counts.groundingAuto, 0);
    pmiRow(e, 'PROPOSED GROUNDING', ['p3']);
    assert.ok(!e.pts.some((p) => p.mloop && p.ground && p.id !== 'p3'), 'a loop pole is no longer grounded for its loop');
    const Q2 = Object.fromEntries((await page.evaluate(() => window.__polecam.surveyQty(window.__polecam.points.filter((p) => p.project === window.__polecam.S.project)).rows)).map(([c, q]) => [c, q]));
    assert.equal(Q2.GROUNDING, 1); assert.equal(Q2.GROUNDING_AUTO || 0, 0);
    await closeAll(page); await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(700); await setG(page, 'auto', true); await setG(page, 'light', false); await page.waitForTimeout(400);
    assert.deepEqual((await filled(page)).auto, sortIds(WANT_ON), 'On again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('As-Built: grounding as before stage 36, at the pole marked for it and at every pole with a loop (Automatic grounding is an As-Plan\'s); its BOQ, Excel BOQ, KMZ fill and README as they were', async () => {
  const { ctx, page, errors } = await open(GN, G_RECS, G_FIB, { purpose: 'As-built', pl: { gnd: { auto: true, light: true } } });
  try {
    // what 4bf8e8b (Beta 7.42) gives this As-Built: p3 (marked), p13 (the surveyor's loop), q12 (the riser's loop, aerial to underground); 3 drawn
    assert.deepEqual(await filled(page), { ground: ['p3'], auto: [] }, 'the KMZ / CSV fill: the pole marked for it only, none the app\'s');
    const Q = Object.fromEntries((await page.evaluate(() => window.__polecam.surveyQty(window.__polecam.points.filter((p) => p.project === window.__polecam.S.project)).rows)).map(([c, q]) => [c, q]));
    assert.ok(!('GROUNDING' in Q) && !('GROUNDING_AUTO' in Q), `the Excel BOQ: no GROUNDING rows, as before: ${Q.GROUNDING}, ${Q.GROUNDING_AUTO}`);
    const B = await page.evaluate(() => window.__polecam.boqTable());
    assert.ok(!B.rows.some((r) => r.cells[0] === 'Grounding'), 'the BOQ: no Grounding row, as before'); assert.ok(!B.notes.some((n) => /Grounding: \d+ added by the app/.test(n.t)), 'nor its note');
    const e = await exportPlan(page);
    assert.ok(!e.gndSet, 'the plan: grounding by the old rule');
    assert.deepEqual(sortIds(e.pts.filter((p) => p.el === 'Pole' && (p.ground || (!e.gndSet && p.mloop))).map((p) => p.id)), sortIds(['p3', 'p13', 'q12']), 'the plan\'s grounded poles: as on 4bf8e8b');
    assert.ok(!e.pts.some((p) => p.gndAuto), 'none the app\'s');
    assert.equal(e.counts.grounding, 3, `the DXF: 3 groundings drawn (${JSON.stringify(e.counts)})`); assert.ok(!('groundingAuto' in e.counts), 'no count of the app\'s');
    assert.match(e.readme, /Grounding at every pole with a loop or marked for it: 3\./, `the README, as before: ${(e.readme.match(/^.*Grounding.*$/m) || [''])[0]}`);
    pmiRow(e, 'GROUNDING', ['p3', 'p13', 'q12']); // ((stage 37, decision 3) the PMI: the poles it grounds, GROUNDING (not proposed))
    await closeAll(page); await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(700);
    assert.match(await page.evaluate(() => document.getElementById('psGndSum').textContent), /This project grounds as before: every pole with a loop or marked Grounding\.$/, 'Plan style says it');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(stage 37, decision 3) a branch is measured from the last grounding before its pole on the cable it branches from; a closure pole grounded where the spacing falls on it; the loop pole in the window taken', async () => {
  const { ctx, page, errors } = await open(BN, B_RECS, B_FIB, { links: B_LOOSE });
  try {
    /* RUN 1 from the site: r7, r14, r21, r28 (each 280 m, each with the app's loop); r35, the closure pole where RUN 1 ends, 280 m after r28: grounded (RUN 3
       goes on from it; before, the cable on from it counted it grounded and it got none). RUN 3: c7 (280 m from r35). RUN 2 from r9, 80 m after r7: b5 (80 +
       200 = 280 m; before, b7 as if r9 were grounded). The loose 24C stretch from r20, 240 m after r14: s1 (280 m), then s8 (before, s7). */
    const F = await filled(page), WANT = ['r7', 'r14', 'r21', 'r28', 'r35', 'b5', 'c7', 's1', 's8'];
    assert.deepEqual(F.auto, sortIds(WANT), 'the app\'s groundings'); assert.deepEqual(F.ground, sortIds(WANT), 'none by hand');
    const loops = await page.evaluate(() => window.__polecam.autoLoops().map((x) => x[0]));
    ['r7', 'r14', 'r21', 'r28', 'c7'].forEach((id) => assert.ok(loops.includes(id) && F.auto.includes(id), `${id}: the app's loop in the window, grounded`));
    for (const [ids, what] of [[B1.concat(B3.slice(1)), 'RUN 1 and RUN 3 on from the closure pole'], [B1.slice(0, 10).concat(B2.slice(1)), 'RUN 2 from the site through r9'], [B1.slice(0, 21).concat(B_LOOSE.map((l) => l[1])), 'the loose stretch from the site through r20']]) {
      const g = along(ids, F.ground, B_RECS); assert.ok(g.every((m) => m <= 300), `${what}: never more than 300 m (${g})`); assert.ok(g.slice(0, -1).every((m) => m >= 250), `${what}: 250 m at least (${g})`);
    }
    const e = await exportPlan(page);
    assert.deepEqual(sortIds(e.pts.filter((p) => p.ground).map((p) => p.id)), sortIds(WANT), 'the plan'); assert.equal(e.counts.grounding, WANT.length, `the DXF: ${JSON.stringify(e.counts)}`);
    pmiRow(e, 'PROPOSED GROUNDING', WANT);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('screenshots: Plan style\'s switch and the plan with its groundings, on a phone (390 x 844) and a computer (1366 x 768)', { skip: !SHOTS && 'SHOTS_DIR not set' }, async () => {
  for (const desk of [false, true]) {
    const { ctx, page, errors } = await open(GN, G_RECS, G_FIB, { desk, shots: true });
    try {
      const tag = desk ? 'computer-1366x768' : 'phone-390x844';
      await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await noAsk(page); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
      for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); const s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.on && !s.busy) break; }
      await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.35, r.width * 0.5, r.height * 0.5); }, [LA0, LO0 + dLon(13 * STEP)]); await page.waitForTimeout(1200);
      await noAsk(page); await page.screenshot({ path: path.join(SHOTS, `grounding-plan-${tag}.png`) });
      await page.evaluate(() => window.__polecam.drwPlanHold(true)); await page.waitForTimeout(900); // (the Drawing's own view: GR* beside the app's, GR beside the one placed by hand; its legend)
      await page.screenshot({ path: path.join(SHOTS, `grounding-drawing-tags-${tag}.png`) }); await page.evaluate(() => window.__polecam.drwPlanHold(false));
      await page.evaluate(() => window.__polecam.openStyle(null, 'stPole')); await page.waitForTimeout(1000);
      await page.evaluate(() => document.getElementById('plGndRow').scrollIntoView({ block: 'center' })); await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(SHOTS, `grounding-plan-style-${tag}.png`) });
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});

test('the Route check: no more than 2 km of light cable without a dummy NAP, 4 km of the others without a hybrid closure, as the PMI counts it; the user\'s closures kept', async () => {
  const { ctx, page, errors } = await open(CN, C_RECS, C_FIB);
  try {
    const adv = () => page.evaluate(() => window.__polecam.routeAdvice());
    const per = (A) => { const o = {}; A.forEach((a) => { const k = String(a.poleId || '').split('-')[0]; (o[k] = o[k] || []).push(a); }); return o; };
    let A = await adv(), P = per(A);
    const cnt = (k, kind) => (P[k] || []).filter((a) => a.kind === kind).length;
    // light cables (L0…L3: 1.9, 2.1, 4.2 with the user's dummy NAP at 1.5 km, 8.5 km): dummy NAPs; the figure 8s (F0…F3: the 4.2 km with the user's closure at 2 km): closures
    assert.deepEqual([0, 1, 2, 3].map((i) => cnt(`L${i}`, 'dnap')), [1, 1, 1, 4], `dummy NAPs on the light cables (10 % allowance): ${A.map((a) => a.text).join(' | ')}`);
    assert.deepEqual([0, 1, 2, 3].map((i) => cnt(`F${i}`, 'closure')), [0, 0, 0, 2], `hybrid closures on the figure 8s: ${A.map((a) => a.text).join(' | ')}`);
    assert.ok(!A.some((a) => a.kind === 'closure' && /^L/.test(a.poleId)) && !A.some((a) => a.kind === 'dnap' && /^F/.test(a.poleId)), 'a dummy NAP on a light cable, a closure on the others');
    const over = (X) => X.filter((a) => a.kind === 'flag' && / with no (dummy NAP|closure): more than/.test(a.text));
    assert.deepEqual(over(A).map((a) => a.text), [], 'no stretch over its limit');
    A.filter((a) => a.kind === 'dnap').forEach((a) => assert.ok(a.m <= 2000 && /dummy NAP recommended at L\d-\d{3} \(the light cable passes 2 km after it: \d\.\d\d km of cable to here, with its allowance and loops\)/.test(a.text), `${a.m}: ${a.text}`));
    A.filter((a) => a.kind === 'closure').forEach((a) => assert.ok(a.m <= 4000 && /closure recommended at F\d-\d{3} \(the 72C cable passes 4 km after it/.test(a.text), `${a.m}: ${a.text}`));
    // 1.9 km of light cable is 2.09 km with its 10 % allowance: one dummy NAP; with none (and its loops) it is within 2 km: none. The 2.1 km: one either way
    await page.evaluate(() => { window.__polecam.S.exp.focPct = 0; window.__polecam.persist(); }); A = await adv(); P = per(A);
    assert.deepEqual([cnt('L0', 'dnap'), cnt('L1', 'dnap')], [0, 1], `no allowance: ${(P.L0 || []).concat(P.L1 || []).map((a) => a.text)}`);
    assert.deepEqual([0, 1, 2, 3].map((i) => cnt(`F${i}`, 'closure')), [0, 0, 0, 2], 'the figure 8s: the same');
    // the user's closure on the 4.2 km figure 8 taken away: one is recommended there
    await page.evaluate(async () => { const P = window.__polecam, p = P.points.find((x) => x.id === 'f2_20'); p.closure = false; p.closureId = ''; });
    A = await adv(); assert.equal(per(A).F2.filter((a) => a.kind === 'closure').length, 1, 'without the user\'s closure: one');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
