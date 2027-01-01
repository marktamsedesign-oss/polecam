/* Regression test. What the user saw: an As-Built's splicing started empty, so it could pick other fibers than its As-Plan had issued, and
   the CEF button was not on the As-Built. An As-Built read its As-Plan only as a reference KMZ (planFor): nothing of the As-Plan's work
   (route cables, CEF plans, splicing) was copied. (The owner's fix list of 17 Dec 2026, group H.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: New project › START FROM THIS AS-PLAN (an As-Plan on this phone) gives the new As-Built the As-Plan's work as starting answers:
   its records (new ids, fromPlan; the As-Plan's photos by their ids (7.66); Proposed becomes New), its route and cables (size, fibers per buffer, cable ID), its CEF plans
   (the same plan ids, their photos the As-Plan's by their ids (7.66)) and its splicing: the same fibers, filled in and not locked. The splicing page says what was
   changed as found and what no longer matches the route (left empty). The As-Plan is never changed. With nothing chosen, a new As-Built
   is made as before.
   The fix list's case reads "cable C-12, fibers 13-24 to NAP-07". The made-up project of tests/splice-cef-fixture.cjs has no NAP: its cable
   (RUN 1, given the cable ID C-12 and 6 fibers per buffer here) goes from MAPLE HILL to CEDAR POINT, whose CEF plan has the ODF; its 12
   fibers are put on F13-24 here and locked by an export. Every name, number and place is made up.
   Updated on purpose in beta 7.62 / 2.45.63 (the owner's leftover list of 18 Dec 2026, L3): CEDAR POINT's CEF UG cable (its riser on TP-1005
   to the ODF) is put on F13-24 too, and the As-Built's copy of that piece is checked by its fibers (13-24, filled in, not locked), where it
   was checked only by the start, the end and the count while its locked fibers were lost on opening the page again (found in beta 7.61).
   (beta 7.66, the New project form: changed on purpose) The name is given before the Task tile is tapped: the form shows Task once the
   project has details or a name given outright (#npName, out of sight, as the team code sets it). The From row's label is "From As-Plan optional"; the As-Plan
   check types a project detail first.
   (beta 7.66, B6.2 and B8.1: changed on purpose) The As-Built starts with the As-Plan's photos, not copied: each record keeps the As-Plan
   record's photos by their ids (its own photo, kept under its record's id, a link to the As-Plan record's), and its CEF plans keep the As-Plan's
   CEF photos by their ids; no picture is stored twice. Tests 2 and 3 checked "no photos" and the CEF photos copied under new ids.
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
const NAME = CF.NAME, AB = 'DEMO AS-BUILT MAPLE HILL', AB2 = 'DEMO AS-BUILT MAPLE HILL REROUTED', AB0 = 'DEMO AS-BUILT EMPTY';
const C12 = 'cff1~cefclo-cefmpl01~cftp05'; // (the cable C-12's piece from MAPLE HILL's riser closure to TP-1005, in the As-Plan)
const UG = 'cefug-cefcdr02~cfsite02~cftp05'; // (CEDAR POINT's CEF UG cable: its riser closure on TP-1005 to the site's ODF; beta 7.62, L3)
/** The UG piece of a CEF plan's cable (cefug-<plan>) on the page now: its key ('' : none). */
const ugKey = (fr, plan) => fr.evaluate((p) => { const L = window.AskPage.state.ctx.B.pieces.filter((pc) => pc.fid === 'cefug-' + p); return L.length === 1 ? L[0].key : ''; }, plan);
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
const clone = (x) => JSON.parse(JSON.stringify(x));
/** The made-up As-Plan: cable ID C-12, 6 fibers per buffer, TP-1003 a proposed pole, a photo on TP-1001, one on MAPLE HILL's CEF plan. */
function project() {
  const b = CF.build();
  Object.assign(b.meta.fibers[0], { cableId: 'C-12', fpt: 6 });
  Object.assign(b.recs.find((r) => r.id === 'cftp03'), { status: 'Proposed', poleId: 'PP-0001', boq: { height: '9', cls: 'Concrete' } });
  b.recs.find((r) => r.id === 'cftp01').photos = [{ pid: 'cftp01', label: 'Photo' }];
  b.meta.cef.plans[0].sk.photos = [{ id: 'cefpdemo0001', label: 'ODC 2 inside' }];
  return b;
}

/** A phone with the As-Plan, its user Juan. */
async function phone(b) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    const jpg = () => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#2a7'; g.fillRect(0, 0, 48, 36); c.toBlob(res, 'image/jpeg', 0.8); });
    const ph = await jpg(), pids = [...recs.flatMap((x) => (x.photos || []).map((q) => q.pid)), ...meta.cef.plans.flatMap((p) => (p.sk.photos || []).map((q) => q.id))];
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); pids.forEach((id) => tx.objectStore('photos').put({ id, clean: ph, thumb: ph }));
        tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER: JUAN });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
async function frameOf(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  await wait(page, 600);
  return fr;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } }); await wait(page, 800);
}
/** Opens a project's splicing page: its frame. */
async function splicing(page, name) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, name);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  return frameOf(page);
}
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n);
const recsOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === x))), n);
const photoKeys = (page) => page.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, q = d.transaction('photos').objectStore('photos').getAllKeys(); q.onsuccess = () => { d.close(); res(q.result.map(String).sort()); }; q.onerror = () => rej(q.error); }; r.onerror = () => rej(r.error); }));
const savedSettings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings') || '{}'));
/** What the page knows of a cable piece: its fibers as answered (fix) and as drawn (the plan's legs). */
const pieceOf = (fr, key) => fr.evaluate((k) => { const ST = window.AskPage.state, fx = {}; Object.keys(ST.A.legs || {}).forEach((l) => { const f = (ST.A.legs[l] || {}).fix || {}; if (f[k] != null) fx[l] = f[k]; });
  const dr = []; (ST.ctx.plan.legs || []).forEach((l) => (l.fibers || []).forEach((f) => { if (f.key === k) dr.push(f.text); })); return { fix: fx, drawn: dr, locked: !!ST.A.locked, piece: !!ST.ctx.B.pieceBy[k] }; }, key);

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

/** The As-Plan's phone, its splicing made (C-12's fibers on F13-24, locked by an export), then the As-Built made from it. */
let PLAN0 = null, made = null, SETUP = null;
const setup = () => SETUP || (SETUP = setup1());
async function setup1() {
  P = await phone(project());
  const fr = await splicing(P.page, NAME);
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }); await wait(P.page, 800);
  for (const key of [C12, UG]) await fr.evaluate((k) => { const C = window.UIcore, ST = window.AskPage.state, lid = ((ST.ctx.basePlan || ST.ctx.plan).legs || []).find((l) => (l.fibers || []).some((f) => f.key === k)).id; // (the answers' leg ids are the base plan's)
    C.change('C-12 on F13-24', () => { const L = ST.A.legs[lid] = Object.assign({}, ST.A.legs[lid]); L.fix = Object.assign({}, L.fix); L.fix[k] = 13; }, { quiet: true }); }, key); // (as the page's move of its ports does: the first fiber)
  await wait(P.page, 600);
  await fr.evaluate(() => { const C = window.UIcore, ST = window.AskPage.state, lk = C.PIPE.lockOf(ST.ctx, ST.A); C.change('fibers locked by the export', () => { ST.A.locked = true; lk.apply(ST.A); }, { quiet: true }); });
  let ok = false; for (let i = 0; i < 40 && !ok; i++) { await wait(P.page, 250); ok = await P.page.evaluate((n) => { const m = window.__polecam.S.meta[n]; return !!(m && m.splice2 && m.splice2.A && m.splice2.A.locked); }, NAME); }
  assert.ok(ok, 'the As-Plan\'s splicing saved, its fibers locked');
  const pl = await pieceOf(fr, C12);
  assert.deepEqual(pl.drawn, ['F13-24'], 'the As-Plan: C-12 on F13-24');
  assert.equal(pl.locked, true);
  assert.deepEqual((await pieceOf(fr, UG)).drawn, ['F13-24'], 'the As-Plan: CEDAR POINT\'s UG piece on F13-24');
  await closeFrames(P.page); await closeAll(P.page);
  PLAN0 = { meta: await metaOf(P.page, NAME), recs: await recsOf(P.page, NAME), saved: (await savedSettings(P.page)).meta[NAME], photos: await photoKeys(P.page) };
  made = await create(P.page, AB, NAME);
  return P;
}
const newIdOf = (recs, old) => { const r = recs.find((x) => x.fromPlan === old); assert.ok(r, `a record from ${old}`); return r.id; };
const swapKey = (recs, key) => key.split('~').map((x, i) => (i && recs.some((r) => r.fromPlan === x) ? newIdOf(recs, x) : x)).join('~');

test('1. The As-Plan\'s C-12 on F13-24, locked: the As-Built\'s splicing has them filled in and not locked', async () => {
  const { page, errors } = await setup();
  assert.equal(made.before, false, 'not offered before the purpose is As-Built');
  assert.deepEqual(made.offer, { shown: true, label: 'From As-Plan optional', opts: ['', NAME], value: '' }, 'offered, nothing chosen');
  assert.ok(made.toasts.some((t) => t.includes(`As-Built Creation “${AB}” created, started from the As-Plan “${NAME}”`)), made.toasts.join(' | '));
  const recs = await recsOf(page, AB), k = swapKey(recs, C12);
  assert.notEqual(k, C12, 'the piece is on the As-Built\'s own record ids');
  const fr = await splicing(page, AB);
  const st = await fr.evaluate(() => ({ badge: document.getElementById('stageBadge').textContent, banner: document.getElementById('asbPlan').hidden ? null : document.getElementById('asbPlan').textContent, chg: document.getElementById('asbPlan').classList.contains('chg') }));
  assert.equal(st.badge, 'AS-BUILT');
  assert.equal(st.banner, `Started from the As-Plan “${NAME}”: its answers were filled in, not locked. Nothing changed from it yet.`);
  assert.equal(st.chg, false);
  let pc = await pieceOf(fr, k); if (!pc.piece) pc = await pieceOf(fr, k.split('~').map((x, i, a) => (i === 1 ? a[2] : i === 2 ? a[1] : x)).join('~')); // (its ends in the order of the new ids)
  assert.equal(pc.piece, true, 'the piece is on the As-Built\'s route');
  assert.deepEqual(Object.values(pc.fix), [13], 'filled in: from F13');
  assert.deepEqual(pc.drawn, ['F13-24'], 'drawn on F13-24');
  assert.equal(pc.locked, false, 'not locked');
  const ku = await ugKey(fr, 'cefcdr02'), pu = await pieceOf(fr, ku);
  assert.ok(ku && ku !== UG, 'CEDAR POINT\'s UG piece on the As-Built\'s own record ids: ' + ku);
  assert.deepEqual([Object.values(pu.fix), pu.drawn, pu.locked], [[13], ['F13-24'], false], 'its CEF UG piece: filled in from F13, drawn on F13-24, not locked (beta 7.62, L3)');
  const m = await metaOf(page, AB);
  assert.equal(m.splice2.A.locked, false, 'saved not locked');
  assert.ok(Object.values(m.splice2.A.legs).every((L) => !L.test), 'no leg test results from the As-Plan');
  await closeFrames(page);
  assert.deepEqual(errors, []);
});

test('2. The route and its cable: size, fibers per buffer and cable ID copied; the records with new ids, the As-Plan\'s photos by their ids, Proposed now New', async () => {
  const { page, errors } = await setup();
  const m = await metaOf(page, AB), recs = await recsOf(page, AB);
  assert.equal(m.purpose, 'As-built');
  assert.equal(recs.length, PLAN0.recs.length, 'every record of the As-Plan');
  assert.deepEqual(recs.map((r) => r.fromPlan).sort(), PLAN0.recs.map((r) => r.id).sort());
  assert.ok(recs.every((r) => !PLAN0.recs.some((q) => q.id === r.id)), 'new ids');
  assert.ok(recs.every((r) => r.gpsLat == null), 'no GPS of the As-Plan');
  { // (beta 7.66, B6.2) each record: the As-Plan record's photos, by their ids; its own photo (under its id) a link to the As-Plan record's
    const L = await page.evaluate(() => window.__polecam.pfAuto.links()), pids = (r) => (r.photos ? r.photos.map((x) => x.pid) : null);
    for (const r of recs) {
      const p = PLAN0.recs.find((q) => q.id === r.fromPlan);
      assert.deepEqual(pids(r), p.photos ? pids(p).map((x) => (x === p.id ? r.id : x)) : null, `${p.id}: its photos by their ids`);
      assert.equal(L[r.id], PLAN0.photos.includes(p.id) ? p.id : undefined, `${p.id}: its own photo a link to the As-Plan record's`);
    }
  }
  const of = (old) => recs.find((r) => r.fromPlan === old);
  assert.deepEqual([of('cfsite01').poleId, of('cfsite01').status, of('cftp03').poleId, of('cftp03').status, of('cftp03').boq.height, of('cftp05').poleId, of('cftp05').status], ['MAPLE HILL / MPL01', 'New', 'PP-0001', 'New', '9', 'TP-1005', 'Existing']);
  assert.equal(m.fibers.length, 1);
  const f = m.fibers[0], f0 = PLAN0.meta.fibers[0];
  assert.deepEqual([f.fid, f.n, f.cab, f.fpt, f.cableId], [f0.fid, f0.n, 'F24', 6, 'C-12'], 'its size, fibers per buffer and cable ID');
  assert.deepEqual(f.path, f0.path.map((x) => of(x).id), 'its path on the new records');
  assert.deepEqual(m.links.map((q) => [q[0], q[1], q[2]]), PLAN0.meta.links.map((q) => [of(q[0]).id, of(q[1]).id, q[2]]), 'its spans');
  assert.deepEqual({ name: m.fromPlan.name, records: m.fromPlan.records }, { name: NAME, records: PLAN0.recs.length });
  const ph = await photoKeys(page), L = await page.evaluate(() => window.__polecam.pfAuto.links());
  assert.deepEqual(ph.filter((x) => !L[x]), PLAN0.photos, 'no photo copied: the As-Plan\'s, and the As-Built\'s links to them');
  assert.deepEqual(errors, []);
});

test('3. The CEF plans: the same plans on the As-Built\'s sites, their photos the As-Plan\'s by their ids; the CEF button on the As-Built', async () => {
  const { page, errors } = await setup();
  const m = await metaOf(page, AB), recs = await recsOf(page, AB), of = (old) => recs.find((r) => r.fromPlan === old);
  const A = PLAN0.meta.cef.plans, B = m.cef.plans;
  assert.deepEqual(B.map((p) => p.id), A.map((p) => p.id), 'the same plan ids');
  assert.deepEqual(B.map((p) => p.pin), A.map((p) => of(p.pin).id), 'on the As-Built\'s site records');
  const sk = (p) => { const s = clone(p.sk); delete s.photos; return s; };
  assert.deepEqual(B.map(sk), A.map(sk), 'the sketches as drawn');
  const p0 = A[0].sk.photos[0].id, p1 = B[0].sk.photos[0].id;
  assert.equal(p1, p0, 'its photo: the As-Plan\'s, by its id (kept once; a change to it makes a new photo of that plan)'); // (beta 7.66, B6.2: changed on purpose)
  const ph = await photoKeys(page);
  assert.ok(ph.includes(p0), 'the photo kept: deleting either project never takes it while the other shows it');
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, AB);
  await page.evaluate(() => document.getElementById('drawBtn').click()); await wait(page, 2500);
  assert.equal(await page.evaluate(() => !!document.querySelector('#drwTabs [data-tab="cef"]').offsetParent), true, 'the CEF plan tab on the As-Built\'s Drawing (until Beta 7.69 / 2.45.70 a round button, #drawCef)');
  await closeAll(page);
  assert.deepEqual(errors, []);
});

test('4. The As-Built\'s route differs (TP-1005 left out, one span re-routed): what no longer matches is left empty and said; the rest filled in', async () => {
  const { page, errors } = await setup();
  await create(page, AB2, NAME);
  const recs = await recsOf(page, AB2), of = (old) => recs.find((r) => r.fromPlan === old).id;
  await page.evaluate(({ n, t4, t5, s2 }) => { const S = window.__polecam.S, m = S.meta[n];
    S.meta[n] = { ...m, fibers: m.fibers.map((f) => ({ ...f, path: f.path.filter((x) => x !== t5) })), links: m.links.filter((q) => q[0] !== t5 && q[1] !== t5).concat([[t4, s2, 'F24']]), linksAt: new Date().toISOString() }; },
  { n: AB2, t4: of('cftp04'), t5: of('cftp05'), s2: of('cfsite02') });
  const fr = await splicing(page, AB2);
  const d = await fr.evaluate(() => window.AskPage.asbDiff());
  assert.equal(d.gone.length, 1, d.gone.join(' | ')); assert.match(d.gone[0], /^C\d+ – C\d+ \(fibers F13-24\)$/, 'C-12\'s piece to TP-1005\'s closure said not matched (named by its ends as the page names them)');
  assert.deepEqual(d.changed, [], 'nothing else said changed');
  const txt = await fr.evaluate(() => document.getElementById('asbPlan').textContent);
  assert.ok(txt.endsWith(` Not matched (the route differs), left empty: ${d.gone[0]}.`), txt);
  assert.equal(await fr.evaluate(() => document.getElementById('asbPlan').classList.contains('chg')), true, 'highlighted');
  const k5 = swapKey(recs, C12); let pc = await pieceOf(fr, k5);
  assert.equal(pc.piece, false, 'that piece is not on the re-routed As-Built');
  const rest = await fr.evaluate(() => { const A = window.AskPage.state.A; return { start: A.start, to: A.to, count: A.count }; });
  assert.deepEqual(rest, { start: of('cfsite01'), to: [of('cfsite02')], count: 12 }, 'the rest filled in as the As-Plan had it: the start, the end, the fibers');
  /* (beta 7.62, L3) CEDAR POINT's CEF UG cable is still the CEF plan's, from the riser to the ODF: its fibers filled in (the riser now on a pole of
     its own, TP-1005 left out: the piece's fibers follow its riser end) */
  const ku = await ugKey(fr, 'cefcdr02'), pu = await pieceOf(fr, ku);
  assert.deepEqual([Object.values(pu.fix), pu.drawn, pu.locked], [[13], ['F13-24'], false], 'its CEF UG piece (' + ku + '): F13-24, filled in, not locked');
  await closeFrames(page);
  assert.deepEqual(errors, []);
});

test('5. An as-found change on the As-Built is highlighted against the As-Plan; Undo takes it back', async () => {
  const { page, errors } = await setup();
  const recs = await recsOf(page, AB), fr = await splicing(page, AB);
  const k = await fr.evaluate((k0) => { const B = window.AskPage.state.ctx.B, a = k0.split('~'), k2 = [a[0], a[2], a[1]].join('~'); return B.pieceBy[k0] ? k0 : B.pieceBy[k2] ? k2 : ''; }, swapKey(recs, C12));
  assert.ok(k, 'C-12\'s piece');
  await fr.evaluate((key) => { const C = window.UIcore, ST = window.AskPage.state, lid = Object.keys(ST.A.legs).find((l) => ((ST.A.legs[l] || {}).fix || {})[key] != null);
    C.change('as found: C-12 on F1-12', () => { const L = ST.A.legs[lid] = Object.assign({}, ST.A.legs[lid]); L.fix = Object.assign({}, L.fix); L.fix[key] = 1; }); }, k);
  await wait(page, 800);
  const s = await fr.evaluate(() => ({ t: document.getElementById('asbPlan').textContent, chg: document.getElementById('asbPlan').classList.contains('chg'), d: window.AskPage.asbDiff() }));
  assert.equal(s.chg, true, 'highlighted');
  assert.equal(s.d.changed.length, 1, s.d.changed.join(' | ')); assert.match(s.d.changed[0], /^C\d+ – C\d+ \(fibers F13-24 → F1-12\)$/);
  assert.match(s.t, /Changed from it \(as found\): .*\(fibers F13-24 → F1-12\)/);
  assert.deepEqual(s.d.gone, []);
  let saved = null; for (let i = 0; i < 40 && !saved; i++) { await wait(page, 250); saved = await page.evaluate(({ n, key }) => { const A = ((window.__polecam.S.meta[n] || {}).splice2 || {}).A || {}; return Object.values(A.legs || {}).some((L) => ((L || {}).fix || {})[key] === 1) ? 1 : null; }, { n: AB, key: k }); }
  assert.ok(saved, 'the As-Built\'s change saved');
  await fr.evaluate(() => window.AskPage.undo()); await wait(page, 800);
  assert.equal(await fr.evaluate(() => document.getElementById('asbPlan').textContent), `Started from the As-Plan “${NAME}”: its answers were filled in, not locked. Nothing changed from it yet.`);
  await closeFrames(page);
  assert.deepEqual(errors, []);
});

test('6. The As-Plan is unchanged, byte for byte: its details, its records, its saved settings and its photos', async () => {
  const { page, errors } = await setup();
  assert.equal(JSON.stringify(await metaOf(page, NAME)), JSON.stringify(PLAN0.meta), 'its details');
  assert.equal(JSON.stringify(await recsOf(page, NAME)), JSON.stringify(PLAN0.recs), 'its records');
  assert.equal(JSON.stringify((await savedSettings(page)).meta[NAME]), JSON.stringify(PLAN0.saved), 'as saved');
  const ph = await photoKeys(page);
  assert.ok(PLAN0.photos.every((x) => ph.includes(x)), 'its photos');
  assert.ok((await page.evaluate((n) => window.__polecam.S.meta[n].splice2.A.locked, NAME)) === true, 'its fibers still locked');
  assert.ok(await page.evaluate(({ n, k }) => Object.values(window.__polecam.S.meta[n].splice2.A.legs).some((L) => ((L || {}).fix || {})[k] === 13), { n: NAME, k: UG }), 'its CEF UG piece still on F13 (beta 7.62, L3)');
  assert.deepEqual(errors, []);
});

test('7. Without the option: an As-Built made as before (nothing copied); not offered for an As-Plan or with no As-Plan on the phone', async () => {
  const { page, errors } = await setup();
  const r = await create(page, AB0, '');
  assert.equal(r.offer.shown, true); assert.equal(r.offer.value, '');
  assert.ok(r.toasts.some((t) => t === `As-Built Creation “${AB0}” created`), r.toasts.join(' | '));
  const m = await metaOf(page, AB0);
  assert.deepEqual(Object.keys(m).filter((x) => ['links', 'fibers', 'cef', 'splice2', 'splice', 'fromPlan', 'cable', 'xc'].includes(x)), [], 'nothing of the As-Plan');
  assert.equal((await recsOf(page, AB0)).length, 0, 'no records');
  await closeAll(page);
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await wait(page, 300);
  await page.fill('#npSiteFields input >> nth=0', 'DEMO-P'); await wait(page, 150); // ((beta 7.66) a project detail first: then Task shows
  await page.click('#npCatCards [data-cat="survey"]'); await wait(page, 200);
  await page.click('#npPurposeChips .chip[data-p="As-plan"]'); await wait(page, 200);
  assert.equal(await page.evaluate(() => document.getElementById('npFromBox').hidden), true, 'not offered for an As-Plan');
  await closeAll(page);
  const Q = await phone({ name: 'DEMO OWN AS-BUILT', recs: [{ ...project().recs[1], id: 'ownrec00000001', project: 'DEMO OWN AS-BUILT', photos: [] }], meta: { mode: 'survey', purpose: 'As-built', cef: { plans: [] } } });
  const q = await create(Q.page, AB0, '');
  assert.equal(q.offer.shown, false, 'no As-Plan on this phone: not offered');
  const mq = await metaOf(Q.page, AB0);
  assert.deepEqual(Object.keys(m).sort(), Object.keys(mq).sort(), 'the same details as an As-Built made where no As-Plan is offered');
  assert.deepEqual({ ...m, projKey: 0, cid: 0 }, { ...mq, projKey: 0, cid: 0 }, 'and the same values (its own random ids apart)');
  assert.deepEqual(Q.errors, []); await Q.ctx.close();
  assert.deepEqual(errors, []);
});
