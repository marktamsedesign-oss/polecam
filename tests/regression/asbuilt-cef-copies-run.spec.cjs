/* Regression test. What the user saw: an As-Built started with START FROM THIS AS-PLAN (beta 7.61, H) had the As-Plan's CEF plans and the CEF
   button, but the CEF copies did not run on it: a change of the CEF plan's ODF did not reach the As-Built's ODF record, the record's form was
   not read only and Export did not warn when they differed, and the riser closure was not put on its pole record nor counted by the BOQ in
   place of the aerial spans. They ran only when the project's purpose was As-plan. (The owner's leftover list of 18 Dec 2026, L2.)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's leftover list, L2). Fixed in: Beta 7.62 / 2.45.63.
   The rule: the ODF copy, the read-only form, the export check, the riser closure and the BOQ's take-over run on an As-Plan and on an As-Built
   that has CEF plans (cefCopyOn), never on an acceptance project or a CEF-Plan task; the As-Plan is never written by the As-Built's. The
   owner's answer (18 Dec): an As-Built's ODF record that came from the As-Plan and was changed on site since (its size, FDU ID or New /
   Existing, by the field team's phone) is left as found: its form says so and is not read only, and Export says it differs; once it agrees
   with its CEF plan again, the copy runs again.
   The list's case 1 reads 96F; the made-up As-Plan's CEF plan (tests/splice-cef-fixture.cjs, CEDAR POINT's set to a 72F ODF, FDU ID
   CDR02_FDU-001, proposed, its ODF record still 48F, no ID, existing) is changed to 96F on the As-Built here. The field team's change on site
   is made on the record as their phone would send it back (the form there not locked: beta 7.61 or older). Every name, number and place is made up.
   (beta 7.66, the New project form: changed on purpose) The name is given before the Task tile is tapped: the form shows Task once the
   project has details or a name given outright (#npName, out of sight, as the team code sets it). Nothing else in this test changed.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const CF = require('../splice-cef-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const NAME = CF.NAME, AB = 'DEMO AS-BUILT CEDAR POINT', PLAIN = 'DEMO AS-BUILT PLAIN';
const clone = (x) => JSON.parse(JSON.stringify(x));
function setCefOdf(b, planId, o) {
  const p = b.meta.cef.plans.find((x) => x.id === planId), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
  for (const k of ['size', 'fdu', 'st']) if (Object.prototype.hasOwnProperty.call(o, k)) { if (o[k] == null) delete e[k]; else e[k] = o[k]; }
}
function odfRec(b, id, siteId, de, kw) {
  const s = b.recs.find((r) => r.id === siteId), r = clone(s); delete r.siteKind;
  return Object.assign(r, { id, element: 'ODF', poleId: '', status: 'Existing', boq: { odf: '48F', conn: 'UPC' }, lon: +(s.lon + de / 108600).toFixed(7), remarks: 'ODF (made up).' }, kw || {});
}
/** An As-Built made with no As-Plan chosen and with no CEF plans (case 4): the made-up route under other ids, its ODF record beside CEDAR POINT. */
function plain() {
  const b = project(); delete b.meta.cef; b.meta.purpose = 'As-built';
  const ids = new Set(b.recs.map((r) => r.id)); let s = JSON.stringify({ recs: b.recs, meta: b.meta });
  s = s.replace(/"([a-z0-9]+)"/g, (m, x) => (ids.has(x) ? `"pl${x}"` : m)).split(JSON.stringify(NAME)).join(JSON.stringify(PLAIN));
  const o = JSON.parse(s); o.recs.forEach((r) => { r.photos = []; }); return { name: PLAIN, ...o };
}
let server, browser, base, P = null;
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
after(async () => { if (P) await P.ctx.close(); if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
/** The made-up As-Plan: cable ID C-12, 6 fibers per buffer, TP-1003 a proposed pole, a photo on TP-1001, one on MAPLE HILL's CEF plan. */
function project() {
  const b = CF.build();
  setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' });
  b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6));
  Object.assign(b.meta.fibers[0], { cableId: 'C-12', fpt: 6 });
  Object.assign(b.recs.find((r) => r.id === 'cftp03'), { status: 'Proposed', poleId: 'PP-0001', boq: { height: '9', cls: 'Concrete' } });
  b.recs.find((r) => r.id === 'cftp01').photos = [{ pid: 'cftp01', label: 'Photo' }];
  b.meta.cef.plans[0].sk.photos = [{ id: 'cefpdemo0001', label: 'ODC 2 inside' }];
  return b;
}

/** A phone with the As-Plan, its user Juan. */
async function phone(b, more) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER, more }) => {
    const jpg = () => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#2a7'; g.fillRect(0, 0, 48, 36); c.toBlob(res, 'image/jpeg', 0.8); });
    const ph = await jpg(), pids = [...recs.flatMap((x) => (x.photos || []).map((q) => q.pid)), ...meta.cef.plans.flatMap((p) => (p.sk.photos || []).map((q) => q.id))];
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); pids.forEach((id) => tx.objectStore('photos').put({ id, clean: ph, thumb: ph }));
        tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: more ? [name, more.name] : [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: more ? { [name]: meta, [more.name]: more.meta } : { [name]: meta } }));
  }, { recs: [...b.recs, ...((more && more.recs) || [])], name: b.name, meta: b.meta, USER: JUAN, more: more ? { name: more.name, meta: more.meta } : null });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n);
const recsOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === x))), n);
const photoKeys = (page) => page.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, q = d.transaction('photos').objectStore('photos').getAllKeys(); q.onsuccess = () => { d.close(); res(q.result.map(String).sort()); }; q.onerror = () => rej(q.error); }; r.onerror = () => rej(r.error); }));
const savedSettings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings') || '{}'));
/** New project › Survey › As-Built Creation, named name, started from the As-Plan from ('': none chosen). What the form offered. */
async function create(page, name, from) {
  await closeAll(page);
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await wait(page, 300);
  const before = await page.evaluate(() => !document.getElementById('npFromBox').hidden);
  await page.fill('#npName', name); // ((beta 7.66) first: Task shows once the project has details or a name given outright
  await page.click('#npCatCards [data-cat="survey"]'); await wait(page, 200);
  await page.click('#npPurposeChips .chip[data-p="As-built"]'); await wait(page, 200);
  const offer = await page.evaluate(() => ({ shown: !document.getElementById('npFromBox').hidden, label: document.querySelector('#npFromBox > span').textContent, opts: [...document.getElementById('npFromPlan').options].map((o) => o.value), value: document.getElementById('npFromPlan').value }));
  if (from) await page.selectOption('#npFromPlan', from);
  await page.evaluate(() => { window.__toasts = []; });
  await page.click('#npCreate');
  for (let i = 0; i < 100; i++) { await wait(page, 150); if (await page.evaluate((n) => window.__polecam.S.projects.includes(n) && document.getElementById('busy').hidden && document.getElementById('newProj').hidden, name)) break; }
  await wait(page, 600);
  return { before, offer, toasts: await page.evaluate(() => window.__toasts.slice()) };
}


const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? { poleId: p.poleId, odf: (p.boq || {}).odf || '', st: p.status } : null; }, id);
async function waitRec(page, id, want, ms) {
  let r = null; for (let i = 0; i < (ms || 8000) / 200; i++) { r = await recOf(page, id); if (JSON.stringify(r) === JSON.stringify(want)) return r; await wait(page, 200); }
  return r;
}
/** The project's CEF plan planId with its ODF set as o (as the CEF editor saves it). */
const cefOdf = (page, n, planId, o) => page.evaluate(({ n, planId, o }) => { const pc = window.__polecam, G = pc.cef.of(n), p = G.plans.find((x) => x.id === planId), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; };
  const sk = JSON.parse(JSON.stringify(p.sk)), e = f(sk.els); Object.assign(e, o); pc.cef.put(n, planId, sk, { pin: p.pin }); }, { n, planId, o });
/** The export check (Cancel): what it says, or null when it asks nothing. */
async function exportSays(page, n) {
  await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, n);
  const g = page.evaluate(() => window.__polecam.cef.odfGate('boq'));
  let t = null; for (let i = 0; i < 40 && t == null; i++) { await wait(page, 200); t = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : document.getElementById('askText').textContent)); }
  if (t != null) await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((q) => q.textContent === 'Cancel').click());
  const go = await g; return { says: t, go };
}
/** The ODF record's form: its CEF line, whether its ID can be typed, whether Open the CEF plan is offered. */
async function odfForm(page, n, id) {
  await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, n);
  await page.evaluate((r) => window.__polecam.openEditorFor(r), id); await wait(page, 1500);
  const f = await page.evaluate(() => ({ box: !document.getElementById('cefOdfBox').hidden, t: document.getElementById('cefOdfInfo').textContent, ro: document.getElementById('poleId').readOnly, btn: !document.getElementById('cefOdfBtn').hidden }));
  await closeAll(page); return f;
}
const Qof = async (page, n) => { await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, n); return Object.fromEntries((await page.evaluate(() => window.__polecam.qtySheetRows())).filter((r) => r.length > 1).map((r) => [r[0], r[1]])); };
/** The As-Plan's phone (with the plain As-Built of case 4); the As-Built AB made from the As-Plan. */
let PLAN0 = null, PL0 = null, made = null, SETUP = null;
const setup = () => SETUP || (SETUP = setup1());
async function setup1() {
  P = await phone(project(), plain());
  PLAN0 = { meta: await metaOf(P.page, NAME), recs: await recsOf(P.page, NAME), saved: JSON.stringify((await savedSettings(P.page)).meta[NAME]) };
  PL0 = { meta: await metaOf(P.page, PLAIN), recs: await recsOf(P.page, PLAIN), saved: JSON.stringify((await savedSettings(P.page)).meta[PLAIN]) };
  assert.deepEqual(await recOf(P.page, 'odfc1'), { poleId: '', odf: '48F', st: 'Existing' }, 'the As-Plan\'s ODF record differs from its CEF plan');
  made = await create(P.page, AB, NAME);
  return P;
}
const of = (recs, old) => { const r = recs.find((x) => x.fromPlan === old); assert.ok(r, `a record from ${old}`); return r; };
const asPlanSame = async (page, why) => {
  assert.deepEqual(await recsOf(page, NAME), PLAN0.recs, `${why}: the As-Plan's records as they were`);
  assert.equal(JSON.stringify((await savedSettings(page)).meta[NAME]), PLAN0.saved, `${why}: the As-Plan's settings as saved, byte for byte`);
};

test('1. The As-Built\'s CEF plan changed to a 96F ODF: opening the CEF editor copies it onto the As-Built\'s ODF record, its form says "set in the CEF plan", and the As-Plan is not changed', async () => {
  const { page, errors } = await setup();
  assert.ok(made.toasts.some((t) => t.includes(`started from the As-Plan “${NAME}”`)), made.toasts.join(' | '));
  const recs = await recsOf(page, AB), site = of(recs, 'cfsite02'), odf = of(recs, 'odfc1');
  assert.deepEqual(await recOf(page, odf.id), { poleId: '', odf: '48F', st: 'Existing' }, 'as it came from the As-Plan');
  assert.deepEqual(await page.evaluate(({ pin, n }) => window.__polecam.cef.odfTarget(pin, n), { pin: site.id, n: AB }), { id: odf.id, rule: 'near' }, 'CEDAR POINT\'s CEF plan sets the As-Built\'s own ODF record');
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, AB);
  await cefOdf(page, AB, 'cefcdr02', { size: '96F' });
  assert.equal(await page.evaluate((pin) => window.__polecam.cef.open(null, { pin }), site.id), true, 'the CEF editor opened');
  const want = { poleId: 'FDU-001', odf: '96F', st: 'New' };
  assert.deepEqual(await waitRec(page, odf.id, want), want, 'the As-Built\'s ODF record as its CEF plan has it (New: an As-Built\'s word for a proposed one)');
  await closeAll(page);
  const f = await odfForm(page, AB, odf.id);
  assert.deepEqual([f.box, f.ro, f.btn], [true, true, true], 'its form: the CEF line shown, the ID not typed here, Open the CEF plan offered');
  assert.match(f.t, /^Its size, FDU ID and New \/ Existing are set in the CEF plan of CEDAR POINT( \/ CDR02)?: change them there\.$/);
  assert.deepEqual(await recOf(page, 'odfc1'), { poleId: '', odf: '48F', st: 'Existing' }, 'the As-Plan\'s ODF record as it was');
  await asPlanSame(page, 'after the As-Built\'s copy');
  assert.deepEqual(errors, []);
});

test('2. Export of the As-Built with its ODF record locked by an accepted task and differing: the export check names the site', async () => {
  const { page, errors } = await setup();
  const odf = of(await recsOf(page, AB), 'odfc1');
  await page.evaluate((n) => { const S = window.__polecam.S; S.meta[n] = { ...S.meta[n], team: { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } } }; }, AB);
  try {
    await cefOdf(page, AB, 'cefcdr02', { size: '144F' });
    const x = await exportSays(page, AB);
    assert.equal(x.go, false, 'Cancel: no export');
    assert.match(String(x.says), /The ODF record at CEDAR POINT( \/ CDR02)? is locked by an accepted task, so it still shows 96F\. The CEF plan says 144F\./, `the export check: ${x.says}`);
    assert.deepEqual(await recOf(page, odf.id), { poleId: 'FDU-001', odf: '96F', st: 'New' }, 'the locked record as it was');
  } finally { await page.evaluate((n) => { const S = window.__polecam.S, m = { ...S.meta[n] }; delete m.team; S.meta[n] = m; }, AB); }
  await asPlanSame(page, 'after the export check');
  assert.deepEqual(errors, []);
});

test('3. The CEF riser on an As-Built pole (CEDAR POINT on TP-1005): the pole record gets the closure; the BOQ counts it once and the CEF UG cable once, in place of the aerial spans', async () => {
  const { page, errors } = await setup();
  const p5 = of(await recsOf(page, AB), 'cftp05');
  assert.equal(!!(p5.closure || p5.cefClo), false, 'no closure on it yet');
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, AB);
  await page.evaluate(() => window.__polecam.cefRiser.engine());
  await page.evaluate(() => window.__polecam.cefRiser.sync()); await page.evaluate(() => window.__polecam.cefRiser.sync()); // (twice: still once)
  const r5 = await page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); return { closure: !!p.closure, plan: (p.cefClo || {}).plan || '', clo: (p.boq || {}).clo || '' }; }, p5.id);
  assert.deepEqual(r5, { closure: true, plan: 'cefcdr02', clo: '72C' }, 'TP-1005\'s As-Built record has CEDAR POINT\'s riser closure');
  const clo = (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'Closure');
  assert.deepEqual(clo, [['Closure', '72C', 'New', 2]], `two riser closures, each once (${JSON.stringify(clo)})`);
  const Q = await Qof(page, AB);
  assert.deepEqual([Q.CEF_UG, Q.SPAN_F24, Q.CEF_AE_OFF], [70.5, 231, 39], 'the CEF UG cables once (36.9 + 33.6 m), the aerial 24C less the 39 m they take');
  assert.equal(await page.evaluate((id) => !!window.__polecam.points.find((x) => x.id === id).closure, 'cftp05'), false, 'the As-Plan\'s TP-1005 untouched');
  await asPlanSame(page, 'after the As-Built\'s riser closure');
  assert.deepEqual(errors, []);
});

test('4. (as before) An As-Built made with no As-Plan and with no CEF plans: nothing is written, and the BOQ is as in beta 7.61', async () => {
  const { page, errors } = await setup();
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, PLAIN);
  await page.evaluate(() => window.__polecam.cefRiser.engine());
  await page.evaluate((n) => window.__polecam.cef.odfSync(n), PLAIN); await page.evaluate(() => window.__polecam.cefRiser.sync());
  assert.equal(await page.evaluate(() => window.__polecam.cefRiser.takes()), null, 'nothing taken over in the BOQ');
  const x = await exportSays(page, PLAIN);
  assert.deepEqual(x, { says: null, go: true }, 'no export check');
  assert.deepEqual(await recsOf(page, PLAIN), PL0.recs, 'its records as they were');
  assert.equal(JSON.stringify((await savedSettings(page)).meta[PLAIN]), PL0.saved, 'its settings as saved');
  const Q = await Qof(page, PLAIN);
  assert.deepEqual([Q.CEF_UG, Q.CEF_AE_OFF, Q.SPAN_F24], [undefined, undefined, 270], 'no CEF cable; the whole aerial 24C');
  const f = await odfForm(page, PLAIN, 'plodfc1');
  assert.deepEqual([f.box, f.ro], [false, false], 'its ODF record\'s form as before');
  assert.deepEqual(errors, []);
});

test('5. The owner\'s answer: an As-Built ODF record changed on site is left as found (its form and Export say so); once it agrees with its CEF plan again, the copy runs again', async () => {
  const { page, errors } = await setup();
  const odf = of(await recsOf(page, AB), 'odfc1');
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, AB);
  await page.evaluate((n) => window.__polecam.cef.odfSync(n), AB); // (the CEF plan's 144F copied first: not locked now)
  assert.deepEqual(await recOf(page, odf.id), { poleId: 'FDU-001', odf: '144F', st: 'New' }, 'the copy made');
  await page.evaluate((id) => { const pc = window.__polecam, i = pc.points.findIndex((x) => x.id === id); // (the field team's phone set 48F on site and sent it back)
    pc.points[i] = { ...pc.points[i], boq: { ...pc.points[i].boq, odf: '48F' }, updated: new Date(Date.now() + 1000).toISOString(), updatedBy: 'Pedro Demo' }; }, odf.id);
  await cefOdf(page, AB, 'cefcdr02', { size: '288F' });
  await page.evaluate((n) => window.__polecam.cef.odfSync(n), AB);
  assert.deepEqual(await recOf(page, odf.id), { poleId: 'FDU-001', odf: '48F', st: 'New' }, 'left as found on site');
  const x = await exportSays(page, AB);
  assert.equal(x.go, false);
  assert.match(String(x.says), /^CEDAR POINT( \/ CDR02)?: the ODF record was changed on site after it came from the As-Plan, so it is left as found: it says 48F, FDU-001, New; the CEF plan says 288F, FDU-001, New/, `the export check: ${x.says}`);
  const f = await odfForm(page, AB, odf.id);
  assert.deepEqual([f.box, f.ro, f.btn], [true, false, false], 'its form: the line shown, its own values (not read only), no Open the CEF plan');
  assert.match(f.t, /^Changed on site after it came from the As-Plan: the CEF plan of CEDAR POINT( \/ CDR02)? is not copied onto it, and Export says so while they differ\.$/);
  await cefOdf(page, AB, 'cefcdr02', { size: '48F' }); await page.evaluate((n) => window.__polecam.cef.odfSync(n), AB); // (the CEF plan made to agree with what was found)
  assert.deepEqual((await exportSays(page, AB)), { says: null, go: true }, 'they agree: nothing to say');
  await cefOdf(page, AB, 'cefcdr02', { size: '72F' }); await page.evaluate((n) => window.__polecam.cef.odfSync(n), AB);
  assert.deepEqual(await recOf(page, odf.id), { poleId: 'FDU-001', odf: '72F', st: 'New' }, 'agreeing again, the record follows its CEF plan');
  assert.deepEqual((await odfForm(page, AB, odf.id)).ro, true, 'its form read only again');
  await asPlanSame(page, 'after it all');
  assert.deepEqual(errors, []);
});

test('6. (as before) The As-Plan\'s own copies work as in beta 7.61: its ODF record follows its CEF plan, edited or not, and TP-1005 gets the riser closure', async () => {
  const { page, errors } = await setup();
  const ab = of(await recsOf(page, AB), 'odfc1'), ab0 = await recOf(page, ab.id);
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, NAME);
  await page.evaluate(() => { const pc = window.__polecam, i = pc.points.findIndex((x) => x.id === 'odfc1'); pc.points[i] = { ...pc.points[i], updated: new Date(Date.now() + 1000).toISOString() }; }); // (saved since: no matter on an As-Plan)
  await page.evaluate((n) => window.__polecam.cef.odfSync(n), NAME);
  const want = { poleId: 'FDU-001', odf: '72F', st: 'Proposed' };
  assert.deepEqual(await waitRec(page, 'odfc1', want), want, 'the As-Plan\'s ODF record as its CEF plan has it');
  await page.evaluate(() => window.__polecam.cefRiser.sync());
  assert.equal(await page.evaluate(() => !!window.__polecam.points.find((x) => x.id === 'cftp05').closure), true, 'TP-1005 has the riser closure');
  assert.deepEqual(await recOf(page, ab.id), ab0, 'the As-Built\'s record as it was');
  assert.deepEqual(errors, []);
});
