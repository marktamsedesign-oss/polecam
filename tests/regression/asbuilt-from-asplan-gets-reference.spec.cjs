/* Regression test. What the user saw: an As-Built started from its As-Plan (New project › START FROM THIS AS-PLAN, beta 7.61) had no
   reference: the record form said "Load the As-Plan KMZ as this project's reference" and the BOQ showed no planned column, though the As-Plan
   was on the phone, until its KMZ was exported and loaded by hand. (The owner's leftover list of 18 Dec 2026, L6.)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's leftover list, L6). Fixed in: Beta 7.62 / 2.45.63.
   The rule: an As-Built started from an As-Plan gets the As-Plan as its reference at once, as the As-Plan's own G-eSAA KMZ export gives it
   (its pins with their data and sizes, its route and cables; no photos), kept the way Projects › KMZ reference keeps one (named
   "<As-Plan> (As-Plan)") and going to the team with the project as any reference does (the owner's answer, 18 Dec). A KMZ loaded by hand later
   replaces it. The As-Plan is never changed, and deleting it later leaves the reference working. If the reference cannot be made, the As-Built
   is made all the same and the message says so. An As-Built made with no As-Plan chosen has no reference, as before.
   Found with it: a KMZ loaded by hand over a hidden reference stayed hidden, and was saved only with the next change (beta 7.57 had put a
   comment before "S.refHidden = …; persist();" on the same line); case 6 checks it is shown and kept at once.
   Every name, number and place is made up (tests/splice-cef-fixture.cjs).
   (beta 7.66, the New project form: changed on purpose) The name is given before the Task tile is tapped: the form shows Task once the
   project has details or a name given outright (#npName, out of sight, as the team code sets it). Nothing else in this test changed.
   (beta 7.68: changed on purpose; the owner took the As-Plan's old route for a second cable) That reference is kept and compared as before, and
   not drawn on the map until its button is pressed (case 1; asplan-route-not-a-second-cable.spec.cjs has the drawing).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const os = require('node:os');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const CF = require('../splice-cef-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const NAME = CF.NAME, AB = 'DEMO AS-BUILT MAPLE HILL', ABX = 'DEMO AS-BUILT NO REFERENCE', AB0 = 'DEMO AS-BUILT EMPTY';
const REF = `${NAME} (As-Plan)`;
let server, browser, base, P = null, TMP = null;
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
  TMP = await fsp.mkdtemp(path.join(os.tmpdir(), 'asbref-'));
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (TMP) await fsp.rm(TMP, { recursive: true, force: true }); if (P) await P.ctx.close(); if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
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


const refs = (page) => page.evaluate(() => window.__polecam.team.mbx.refs());
/** What a project's reference holds as planFor reads it (its G-eSAA elements), from the pack the project is shared with. */
const packRef = (page, n) => page.evaluate(async (x) => { const p = await window.__polecam.drwShare.pack(x), r = p && p.ref; if (!r) return null;
  return { name: r.name, n: r.n, pins: r.geo.points.length, lines: r.geo.lines.length, recs: r.geo.points.filter((q) => q.x && q.x.element).map((q) => ({ id: q.x.pole_id || q.n || '', element: q.x.element, status: q.x.status || '', height: q.x.new_pole_size || '' })).sort((a, b) => (a.id < b.id ? -1 : 1)) }; }, n);
const packKeys = (page) => page.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, q = d.transaction('packs').objectStore('packs').getAllKeys(); q.onsuccess = () => { d.close(); res(q.result.map(String).filter((k) => k.startsWith('~ref:')).sort()); }; q.onerror = () => rej(q.error); }; r.onerror = () => rej(r.error); }));
const boqOf = async (page, n) => { await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, n); return page.evaluate(() => window.__polecam.boqOut()); };
/** The record form of a pin: the As-Plan line it shows (null: hidden). */
async function planLine(page, n, id) {
  await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, n);
  await page.evaluate((r) => window.__polecam.openEditorFor(r), id); await wait(page, 1500);
  const t = await page.evaluate(() => { const e = document.getElementById('boqPlan'); return e.hidden ? null : e.textContent; });
  await closeAll(page); return t;
}
async function reload(page) {
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
}
/** The As-Plan's phone; the As-Built AB made from it. */
let PLAN0 = null, made = null, SETUP = null;
const setup = () => SETUP || (SETUP = setup1());
async function setup1() {
  P = await phone(project());
  PLAN0 = { meta: await metaOf(P.page, NAME), recs: await recsOf(P.page, NAME), saved: (await savedSettings(P.page)).meta[NAME], photos: await photoKeys(P.page), ref: (await refs(P.page))[NAME] || null };
  assert.equal(PLAN0.ref, null, 'the As-Plan has no reference of its own');
  made = await create(P.page, AB, NAME);
  return P;
}
const of = (recs, old) => { const r = recs.find((x) => x.fromPlan === old); assert.ok(r, `a record from ${old}`); return r; };

test('1. An As-Built started from its As-Plan has the As-Plan as its reference: kept on the phone, named "<As-Plan> (As-Plan)", with the As-Plan\'s elements and sizes', async () => {
  const { page, errors } = await setup();
  assert.ok(made.toasts.some((t) => t.includes(`As-Built Creation “${AB}” created, started from the As-Plan “${NAME}”. The As-Plan is kept for its BOQ (not drawn: the Reference KMZ button shows it).`)), made.toasts.join(' | '));
  const r = (await refs(page))[AB];
  assert.ok(r, 'the As-Built has a reference');
  assert.equal(r.name, REF);
  assert.deepEqual([r.n.plan, r.n.sized > 0, r.n.lines > 0], [PLAN0.recs.length, true, true], `every element of the As-Plan, with sizes, and its route (${JSON.stringify(r.n)})`);
  assert.deepEqual((await savedSettings(page)).refs[AB], r, 'kept at once (saved on the phone)');
  assert.equal((await page.evaluate(() => window.__polecam.S.refHidden || {}))[AB], true, '(beta 7.68, changed on purpose) kept, not drawn on the map until the Reference button is pressed');
  const pk = await packRef(page, AB);
  assert.ok(pk, 'it goes with the project when it is shared or sent to the team (its Drawing pack)');
  assert.equal(pk.name, REF);
  assert.deepEqual(pk.recs.map((x) => x.id), PLAN0.recs.map((x) => x.poleId || '').sort(), 'the As-Plan\'s elements, by their IDs');
  const pp = pk.recs.find((x) => x.id === 'PP-0001');
  assert.deepEqual([pp.element, pp.status, pp.height], ['Pole', 'Proposed', '9'], 'as planned: TP-1003 a proposed 9 m pole (the As-Built\'s record is New)');
  assert.equal(of(await recsOf(page, AB), 'cftp03').status, 'New');
  assert.deepEqual(errors, []);
});

test('2. Planned against built: the BOQ has its planned column from the As-Plan, and the record form shows the As-Plan\'s element', async () => {
  const { page, errors } = await setup();
  const B = await boqOf(page, AB);
  const pl = B.notes.find((t) => t.startsWith('Planned: '));
  assert.equal(pl, `Planned: the As-Plan KMZ “${REF}” (this project's reference), ${PLAN0.recs.length} elements. Difference = built minus planned.`, B.notes.join(' | '));
  assert.equal(B.notes.some((t) => /^In the As-Plan, not found|^Built, not in the As-Plan/.test(t)), false, `every element matched: ${B.notes.join(' | ')}`);
  assert.ok(B.rows.some((c) => /Pole/.test(c[0]) && String(c[3]).trim() !== ''), `a planned quantity in the BOQ: ${JSON.stringify(B.rows.slice(0, 6))}`);
  const id = of(await recsOf(page, AB), 'cftp03').id, t = await planLine(page, AB, id);
  assert.ok(t && t.startsWith('As-Plan PP-0001'), `the form: ${t}`);
  assert.doesNotMatch(t, /Load the As-Plan KMZ/);
  assert.deepEqual(errors, []);
});

test('3. If the reference cannot be made, the As-Built is made all the same and the message says so', async () => {
  const { page, errors } = await setup();
  await page.evaluate(() => { window.__kml0 = window.PoleCore.buildKml; window.PoleCore.buildKml = () => { throw new Error('made-up failure'); }; });
  let m; try { m = await create(page, ABX, NAME); } finally { await page.evaluate(() => { window.PoleCore.buildKml = window.__kml0; }); }
  assert.ok((await page.evaluate(() => window.__polecam.S.projects)).includes(ABX), 'the As-Built is made');
  assert.ok(m.toasts.some((t) => t.includes(`As-Built Creation “${ABX}” created, started from the As-Plan “${NAME}”. The As-Plan's reference could not be made: load its KMZ by hand.`)), m.toasts.join(' | '));
  assert.equal((await refs(page))[ABX], undefined, 'no reference');
  assert.ok((await recsOf(page, ABX)).length === PLAN0.recs.length, 'its records from the As-Plan all the same');
  assert.deepEqual(errors, []);
});

test('4. Unchanged: an As-Built made with no As-Plan chosen has no reference and no planned column, as before', async () => {
  const { page, errors } = await setup();
  const m = await create(page, AB0, '');
  assert.ok(m.toasts.some((t) => t.includes(`As-Built Creation “${AB0}” created`)), m.toasts.join(' | '));
  assert.equal(m.toasts.some((t) => /reference/.test(t)), false, 'nothing said of a reference');
  assert.equal((await refs(page))[AB0], undefined, 'no reference');
  const B = await boqOf(page, AB0);
  assert.equal(B.notes.some((t) => t.startsWith('Planned: ')), false, 'no planned column');
  assert.deepEqual(errors, []);
});

test('5. The As-Plan is not changed; deleting it later leaves the As-Built\'s reference working, after the app is opened again too', async () => {
  const { page, errors } = await setup();
  await closeAll(page);
  assert.deepEqual(await metaOf(page, NAME), PLAN0.meta, 'the As-Plan\'s settings as they were');
  assert.deepEqual(await recsOf(page, NAME), PLAN0.recs, 'its records as they were');
  assert.equal(JSON.stringify((await savedSettings(page)).meta[NAME]), JSON.stringify(PLAN0.saved), 'as saved, byte for byte');
  assert.equal((await refs(page))[NAME], undefined, 'still no reference of its own');
  const r0 = (await refs(page))[AB];
  await page.evaluate(() => document.getElementById('projectBtn').click()); await wait(page, 600);
  await require('./_app.cjs').tapDelete(page, NAME); // ((beta 7.80, interface fix 13) through the card's menu)
  let asked = false; for (let i = 0; i < 60 && !asked; i++) { await wait(page, 150); asked = await page.evaluate(() => !document.getElementById('askBox').hidden); }
  assert.ok(asked, 'Delete asks first');
  await page.evaluate(() => { const b = [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent.trim() === 'Delete'); b.click(); });
  for (let i = 0; i < 60; i++) { await wait(page, 150); if (!(await page.evaluate((n) => window.__polecam.S.projects.includes(n), NAME))) break; }
  assert.equal((await page.evaluate(() => window.__polecam.S.projects)).includes(NAME), false, 'the As-Plan deleted');
  assert.deepEqual((await refs(page))[AB], r0, 'the As-Built\'s reference as it was');
  const want = `Planned: the As-Plan KMZ “${REF}” (this project's reference), ${PLAN0.recs.length} elements. Difference = built minus planned.`;
  assert.ok((await boqOf(page, AB)).notes.includes(want), 'the BOQ still plans from it');
  await reload(page);
  assert.deepEqual((await refs(page))[AB], r0, 'opened again: still its reference');
  assert.ok((await boqOf(page, AB)).notes.includes(want), 'opened again: the BOQ still plans from it');
  assert.ok((await planLine(page, AB, of(await recsOf(page, AB), 'cftp03').id)).startsWith('As-Plan PP-0001'));
  assert.deepEqual(errors, []);
});

test('6. A KMZ loaded by hand replaces it, is shown though the reference was hidden, and is kept at once (the app opened again has it)', async () => {
  const { page, errors } = await setup();
  const r0 = (await refs(page))[AB], k0 = await packKeys(page);
  assert.ok(k0.includes(`~ref:${r0.id}`), 'its pack is on the phone');
  const f = path.join(TMP, 'DEMO_HAND_REFERENCE.kml');
  await fsp.writeFile(f, `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HAND</name>
<Placemark><name>DEMO-H1</name><Point><coordinates>125.6010,7.1046,0</coordinates></Point></Placemark>
<Placemark><name>DEMO-H2</name><Point><coordinates>125.6020,7.1047,0</coordinates></Point></Placemark>
</Document></kml>`);
  await closeAll(page); await page.evaluate((x) => { window.__polecam.S.project = x; }, AB);
  await page.evaluate((x) => { const pc = window.__polecam; pc.team.patchS({ refHidden: { ...(pc.S.refHidden || {}), [x]: true } }); }, AB); // (the As-Plan reference hidden on the map)
  await page.setInputFiles('#refInput', f);
  for (let i = 0; i < 80 && ((await refs(page))[AB] || {}).name !== 'DEMO_HAND_REFERENCE.kml'; i++) await wait(page, 150);
  await wait(page, 800);
  const r1 = (await refs(page))[AB];
  assert.equal(r1.name, 'DEMO_HAND_REFERENCE.kml', 'replaced by the KMZ loaded by hand');
  assert.equal(r1.n.pins, 2);
  assert.equal((await page.evaluate(() => window.__polecam.S.refHidden || {}))[AB], false, 'shown on the map (beta 7.57 left it hidden)');
  const sv = await savedSettings(page);
  assert.deepEqual([sv.refs[AB], (sv.refHidden || {})[AB]], [r1, false], 'kept at once, shown');
  const k1 = await packKeys(page);
  assert.equal(k1.includes(`~ref:${r0.id}`), false, 'the As-Plan reference\'s pack is gone');
  assert.ok(k1.includes(`~ref:${r1.id}`));
  await reload(page);
  assert.equal(((await refs(page))[AB] || {}).name, 'DEMO_HAND_REFERENCE.kml', 'opened again: the one loaded by hand');
  assert.equal((await boqOf(page, AB)).notes.some((t) => t.includes(REF)), false, 'the BOQ no longer plans from the As-Plan');
  assert.deepEqual(errors, []);
});
