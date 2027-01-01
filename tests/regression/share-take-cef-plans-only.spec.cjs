/* Regression test. What the user saw: when one person drew the CEF plans and another did the survey and the splicing, sharing made one of
   them lose work or ended with two copies, because a shared project could only be taken whole (Replace, Keep both or Cancel). (The owner's fix
   list of 17 Dec 2026, group G, gap 7; approved by the owner: the CEF is a separate part of the plan.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: the CEF part can be taken whole, alone, never merged. "Take its CEF plans only" is offered when the shared file has CEF plans and
   the project is on this phone: meta.cef becomes the file's exactly (no CEF plan of this phone stays unless it is in the file); the records,
   the route, the photos and meta.splice2 stay as they are, byte for byte; the splicing keeps its answers for plans with the same id, fibers
   locked by an export stay locked, and the page says which sites to check (a plan new, changed or gone); group D's copy then puts the sites'
   ODF records as the new plans say. Replace and Keep both work as before.
   Two made-up phones: Juan Demo (the survey and the splicing) and Pedro Demo (the CEF plans), on the made-up project of
   tests/splice-cef-fixture.cjs with a third site (BIRCH FIELD) added here. Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');
const CF = require('../splice-cef-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const PEDRO = { name: 'Pedro Demo', mobile: '09170000003', email: 'pedro@example.invalid', company: 'DEMO CONTRACTOR' };
const NAME = CF.NAME, TAKE = 'Take its CEF plans only';
let server, browser, base, TMP;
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
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cefonly-'));
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); if (TMP) fs.rmSync(TMP, { recursive: true, force: true }); });

const wait = (page, ms) => page.waitForTimeout(ms);
const clone = (x) => JSON.parse(JSON.stringify(x));
/** The made-up project with a third site, BIRCH FIELD (60 m north of TP-1003, no cable), and a photo on TP-1001. */
const BASE = CF.build(); // (built once: the CEF's engine gives its rooms new ids at each build, and both phones have the same plans)
function project() {
  const b = clone(BASE), s2 = b.recs.find((r) => r.id === 'cfsite02'), t3 = b.recs.find((r) => r.id === 'cftp03');
  b.recs.push({ ...clone(s2), id: 'cfsite03', poleId: 'BIRCH FIELD / BRC03', status: 'New', lat: +(t3.lat + 60 / 110600).toFixed(7), lon: t3.lon, remarks: 'New tower site (made up).', created: '2026-12-02T01:30:00.000Z', updated: '2026-12-02T01:30:00.000Z' });
  b.recs.find((r) => r.id === 'cftp01').photos = [{ pid: 'cftp01', label: 'Photo' }];
  return b;
}
/** BIRCH FIELD's CEF plan, as Pedro drew it (CEDAR POINT's sketch at BIRCH FIELD's pin). */
function birchPlan(b, id) {
  const p = clone(b.meta.cef.plans.find((x) => x.id === 'cefcdr02')), s = b.recs.find((r) => r.id === 'cfsite03');
  Object.assign(p.sk.site, { name: 'BIRCH FIELD', id: 'BRC03', lat: String(s.lat), lon: String(s.lon) });
  return Object.assign(p, { id: id || 'cefbrc03', pin: 'cfsite03', at: '2026-12-16T02:00:00.000Z', made: '2026-12-16T02:00:00.000Z', by: 'PEDRO DEMO', o: 'pedro demo' });
}
const cefOdfEl = (plan) => { const f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }; return f(plan.sk.els); };

/** A phone with the project (o.b: { recs, meta }; none: a project of its own), its user (o.user). */
async function phone(o) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = o.b || { name: 'DEMO OWN PROJECT', recs: [{ ...project().recs[1], id: 'ownrec00000001', project: 'DEMO OWN PROJECT', photos: [] }], meta: { mode: 'survey', purpose: 'As-plan' } };
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    const jpg = () => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#2a7'; g.fillRect(0, 0, 48, 36); c.toBlob(res, 'image/jpeg', 0.8); });
    const ph = await jpg();
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); recs.forEach((x) => (x.photos || []).forEach((q) => tx.objectStore('photos').put({ id: q.pid, clean: ph, thumb: ph })));
        tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER: o.user });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
const asked = async (page, ms) => { let a = null; for (let i = 0; i < (ms || 12000) / 150 && !a; i++) { await wait(page, 150); a = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((q) => q.textContent.trim()) })); } return a; };
const press = async (page, label) => { await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, label); await wait(page, 250); };
const settled = async (page) => { for (let i = 0; i < 200; i++) { await wait(page, 150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; } await wait(page, 800); };
/** Projects › Share › The whole project › Save: the file's path. */
async function share(page, file) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, NAME);
  assert.ok(await asked(page), 'Share asks first'); await press(page, 'The whole project');
  for (let i = 0; i < 200; i++) { await wait(page, 150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = path.join(TMP, file); await dl.saveAs(p); await closeAll(page); return p;
}
/** Projects › Open shared: the file chosen; the question as asked. */
async function offer(page, file) { await closeAll(page); await page.evaluate(() => { document.getElementById('sharedInput').value = ''; }); await page.setInputFiles('#sharedInput', file); const a = await asked(page); assert.ok(a, 'asked before it is opened'); return a; }
/** Pedro's phone, its CEF plans as edit(b) makes them, shares the project: the file. */
const files = new Map();
async function pedroFile(key, edit) {
  if (files.has(key)) return files.get(key);
  const b = project(); edit(b); const P = await phone({ b, user: PEDRO });
  const f = await share(P.page, `${key}.zip`), cef = await P.page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.S.meta[n].cef)), NAME), recs = await P.page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === n))), NAME);
  assert.deepEqual(P.errors, []); await P.ctx.close();
  const out = { f, cef, recs }; files.set(key, out); return out;
}
const THREE = (b) => { b.meta.cef.plans.push(birchPlan(b)); }; // (the same two plans as Juan's, and BIRCH FIELD's: new)
/** Juan's splicing work: the cable from MAPLE HILL to CEDAR POINT, 12 fibers, its fibers locked by an export (meta.splice2). */
let juanSpl = null;
async function splicingWork() {
  if (juanSpl) return juanSpl;
  const J = await phone({ b: project(), user: JUAN });
  assert.equal(await J.page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await frameOf(J.page);
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }); await wait(J.page, 800);
  await fr.evaluate(() => { const C = window.UIcore, ST = window.AskPage.state, lk = C.PIPE.lockOf(ST.ctx, ST.A); C.change('fibers locked by the export', () => { ST.A.locked = true; lk.apply(ST.A); }, { quiet: true }); });
  for (let i = 0; i < 40 && !juanSpl; i++) { await wait(J.page, 250); juanSpl = await J.page.evaluate((n) => { const m = window.__polecam.S.meta[n]; return m && m.splice2 && m.splice2.A && m.splice2.A.locked ? JSON.parse(JSON.stringify(m.splice2)) : null; }, NAME); }
  assert.ok(juanSpl, 'Juan\'s splicing work saved, its fibers locked');
  await closeFrames(J.page); assert.deepEqual(J.errors, []); await J.ctx.close();
  return juanSpl;
}
/** Juan's phone: the survey, his splicing and his two CEF plans (edit: changed before). */
async function juan(edit) { const spl = await splicingWork(), b = project(); b.meta.splice2 = clone(spl); if (edit) edit(b); return phone({ b, user: JUAN }); }
async function frameOf(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } }); await wait(page, 800);
}
const metaOf = (page) => page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.S.meta[n] || null)), NAME);
const recsOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === x).sort((a, b) => (a.id < b.id ? -1 : 1)))), n || NAME);
const photosOf = (page) => page.evaluate(async () => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const all = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }), out = {};
  for (const rec of all) { const u = new Uint8Array(rec.clean ? await rec.clean.arrayBuffer() : new ArrayBuffer(0)); let h = 0; for (let i = 0; i < u.length; i++) h = (Math.imul(h, 31) + u[i]) | 0; out[rec.id] = `${u.length}:${h >>> 0}`; }
  d.close(); return out; });
const KEEP_OUT = ['cef', 'cefSwap', 'cefOdfSeen', 'cefTplUse']; // (what the take changes: the CEF plans, the sites to check, group D's marker, the CEF template)
const restOf = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => !KEEP_OUT.includes(k)));
const cefIds = (m) => ((m.cef && m.cef.plans) || []).map((p) => p.id).sort();

test('1. Take its CEF plans only: meta.cef is the file\'s exactly; the records, the route, the photos and meta.splice2 unchanged byte for byte', async () => {
  const P = await pedroFile('three', THREE), J = await juan();
  const m0 = await metaOf(J.page), r0 = await recsOf(J.page), ph0 = await photosOf(J.page);
  assert.deepEqual(cefIds(m0), ['cefcdr02', 'cefmpl01'], 'Juan: two CEF plans');
  const a = await offer(J.page, P.f);
  assert.equal(a.t, `${NAME} is already on this computer`);
  assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace', TAKE], 'the choice beside Replace and Keep both');
  assert.match(a.x, /CEF plans: 3/); assert.match(a.x, /Take its CEF plans only: this computer’s CEF plans are replaced by the file’s 3 CEF plans, whole \(none of this computer’s is kept beside them\)\. The survey, the route, the photos, the Drawing and the splicing details on this computer stay as they are\./);
  await press(J.page, TAKE); await settled(J.page);
  const m1 = await metaOf(J.page);
  assert.deepEqual(m1.cef, P.cef, 'meta.cef: the file\'s, exactly');
  assert.deepEqual(await recsOf(J.page), r0, 'the records: byte for byte');
  assert.equal(JSON.stringify(m1.splice2), JSON.stringify(m0.splice2), 'meta.splice2: byte for byte');
  assert.deepEqual([m1.links, m1.fibers, m1.linksAt], [m0.links, m0.fibers, m0.linksAt], 'the route');
  assert.deepEqual(restOf(m1), restOf(m0), 'every other detail of the project');
  assert.deepEqual(await photosOf(J.page), ph0, 'the photos');
  assert.ok((await J.page.evaluate(() => window.__toasts)).includes('Took 3 CEF plans from Pedro\'s file. Survey and splicing kept.'), 'said in one line');
  assert.deepEqual(await J.page.evaluate(() => [...window.__polecam.S.projects]), [NAME], 'no second copy');
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('2. the splicing answers of the two plans with the same id kept; the new plan\'s site to check; the locked fibers still locked', async () => {
  const P = await pedroFile('three', THREE), spl = await splicingWork();
  /* the page's answers as a plain reopen shows them (no take), to compare */
  const J0 = await juan(); assert.equal(await J0.page.evaluate(() => window.__polecam.splice.open()), true);
  const f0 = await frameOf(J0.page); await wait(J0.page, 800);
  const st0 = await f0.evaluate(() => ({ left: window.AskPage.compute().left, locked: window.AskPage.state.A.locked, legs: JSON.stringify(window.AskPage.state.A.legs) }));
  await closeFrames(J0.page); assert.deepEqual(J0.errors, []); await J0.ctx.close();
  assert.equal(st0.locked, true); assert.ok(spl.A.locked);
  const J = await juan();
  await offer(J.page, P.f); await press(J.page, TAKE); await settled(J.page);
  assert.deepEqual((await metaOf(J.page)).cefSwap.sites.map((x) => [x.plan, x.how]), [['cefbrc03', 'new']], 'only BIRCH FIELD\'s plan is new; the other two the same');
  assert.equal(await J.page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await frameOf(J.page); await wait(J.page, 800);
  const st = await fr.evaluate(() => ({ left: window.AskPage.compute().left, locked: window.AskPage.state.A.locked, legs: JSON.stringify(window.AskPage.state.A.legs), start: window.AskPage.state.A.start }));
  assert.equal(st.left, 0, 'still answered'); assert.equal(st.locked, true, 'the fibers the export locked: still locked'); assert.equal(st.legs, st0.legs, 'each leg\'s locked fibers as a reopen without the take shows them');
  const note = await fr.evaluate(() => { const e = document.getElementById('cefSwap'); return { shown: !!e && !e.hidden && e.getBoundingClientRect().height > 0, t: document.getElementById('cefSwapT').textContent }; });
  assert.equal(note.shown, true, 'the page says which sites to check');
  assert.match(note.t, /^CEF plans taken from Pedro's file: check the splicing at BIRCH FIELD( \/ BRC03)? \(a new CEF plan: its fibers were carried onto the CEF's UG cable\)\.$/);
  assert.doesNotMatch(note.t, /MAPLE HILL|CEDAR POINT/, 'the same plans: nothing to check');
  await fr.evaluate(() => document.getElementById('cefSwapOk').click()); await wait(J.page, 500);
  assert.equal(await fr.evaluate(() => document.getElementById('cefSwap').hidden), true, 'Checked: the line goes');
  assert.equal((await metaOf(J.page)).cefSwap, undefined, 'and is not shown again');
  await closeFrames(J.page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('3. a CEF plan removed in the file: its closure and UG cable leave the splicing (the RUN at the site again), and the page says so', async () => {
  const P = await pedroFile('gone', (b) => { b.meta.cef.plans = b.meta.cef.plans.filter((p) => p.id !== 'cefmpl01'); b.meta.cef.gone = { cefmpl01: '2026-12-16T03:00:00.000Z' }; });
  const J = await juan();
  await offer(J.page, P.f); await press(J.page, TAKE); await settled(J.page);
  const m = await metaOf(J.page);
  assert.deepEqual(cefIds(m), ['cefcdr02'], 'MAPLE HILL\'s plan gone'); assert.deepEqual(m.cef.gone, { cefmpl01: '2026-12-16T03:00:00.000Z' }, 'with the file\'s deletion');
  assert.deepEqual(m.cefSwap.sites.map((x) => [x.plan, x.how]), [['cefmpl01', 'gone']]);
  assert.equal(await J.page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await frameOf(J.page); await wait(J.page, 800);
  const ids = await fr.evaluate(() => ({ pts: window.AskPage.state.model.points.map((p) => p.id), runs: (window.AskPage.state.P.runs || []).map((r) => r.fid) }));
  assert.ok(!ids.pts.includes('cefclo-cefmpl01') && !ids.runs.includes('cefug-cefmpl01'), 'MAPLE HILL\'s closure and UG cable gone: ' + JSON.stringify(ids));
  assert.ok(ids.runs.includes('cefug-cefcdr02'), 'CEDAR POINT\'s kept');
  const t = await fr.evaluate(() => document.getElementById('cefSwapT').textContent);
  assert.match(t, /check the splicing at MAPLE HILL( \/ MPL01)? \(its CEF plan was removed: its riser closure and UG cable are gone\)\./);
  await closeFrames(J.page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('4. the choice is not offered when the file has no CEF plans, or when the project is not on this phone', async () => {
  const P0 = await pedroFile('none', (b) => { b.meta.cef = { plans: [], gone: {} }; });
  const J = await juan();
  let a = await offer(J.page, P0.f);
  assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace'], 'no CEF plans in the file: as before'); assert.doesNotMatch(a.x, /Take its CEF plans only/);
  await press(J.page, 'Cancel'); await settled(J.page); assert.deepEqual(J.errors, []); await J.ctx.close();
  const P = await pedroFile('three', THREE), N = await phone({ user: JUAN });
  a = await offer(N.page, P.f);
  assert.deepEqual(a.b, ['Cancel', 'Open'], 'not on this phone: Open, as before'); assert.doesNotMatch(a.x, /Take its CEF plans only/);
  await press(N.page, 'Cancel'); await settled(N.page); assert.deepEqual(N.errors, []); await N.ctx.close();
});

test('5. Replace and Keep both work as before (a file with CEF plans)', async () => {
  const P = await pedroFile('three', THREE), J = await juan();
  const r0 = await recsOf(J.page), m0 = await metaOf(J.page);
  await offer(J.page, P.f); await press(J.page, 'Keep both'); await settled(J.page);
  const COPY = `${NAME} (from Pedro)`;
  assert.deepEqual(await J.page.evaluate(() => [...window.__polecam.S.projects].sort()), [NAME, COPY].sort(), 'kept beside');
  assert.deepEqual(await recsOf(J.page), r0, 'Juan\'s copy untouched'); assert.deepEqual(await metaOf(J.page), m0, 'its details too');
  assert.deepEqual(await J.page.evaluate((n) => window.__polecam.S.meta[n].cef.plans.length, COPY), 3, 'the copy: the file\'s three plans');
  await offer(J.page, P.f); await press(J.page, 'Replace'); await settled(J.page);
  const m1 = await metaOf(J.page), r1 = await recsOf(J.page);
  assert.deepEqual(m1.cef, P.cef, 'Replace: the file\'s CEF plans'); assert.equal(m1.splice2, undefined, 'and the file\'s project whole (Pedro had no splicing)');
  assert.deepEqual(r1.map((r) => r.id), P.recs.map((r) => r.id).sort(), 'the file\'s records');
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('6. nothing is combined: a plan of this phone that is not in the file is not kept, and one in both is the file\'s', async () => {
  const P = await pedroFile('three', THREE);
  const J = await juan((b) => { const mp = b.meta.cef.plans.find((x) => x.id === 'cefmpl01'); mp.sk.els.find((e) => e.id === 'mrp').x = 26; mp.at = '2026-12-16T05:00:00.000Z'; // (Juan moved MAPLE HILL's riser pole, later than Pedro's plan)
    b.meta.cef.plans.push(birchPlan(b, 'cefjuan03')); }); // (and drew BIRCH FIELD's plan himself, under an id of his own)
  assert.deepEqual(cefIds(await metaOf(J.page)), ['cefcdr02', 'cefjuan03', 'cefmpl01']);
  await offer(J.page, P.f); await press(J.page, TAKE); await settled(J.page);
  const m = await metaOf(J.page);
  assert.deepEqual(cefIds(m), ['cefbrc03', 'cefcdr02', 'cefmpl01'], 'Juan\'s own BIRCH FIELD plan not kept beside the file\'s');
  assert.deepEqual(m.cef, P.cef, 'MAPLE HILL\'s: the file\'s, not Juan\'s later one');
  assert.deepEqual(m.cefSwap.sites.map((x) => [x.plan, x.how]).sort(), [['cefbrc03', 'new'], ['cefjuan03', 'gone'], ['cefmpl01', 'changed']]);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('7. after the take, group D\'s copy: the site\'s ODF record as the new CEF plan says', async () => {
  const P = await pedroFile('odf72', (b) => { THREE(b); const e = cefOdfEl(b.meta.cef.plans.find((x) => x.id === 'cefcdr02')); Object.assign(e, { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' }); });
  const J = await juan((b) => { const s = b.recs.find((r) => r.id === 'cfsite02'), r = clone(s); delete r.siteKind;
    b.recs.push(Object.assign(r, { id: 'odfc1', element: 'ODF', poleId: '', status: 'Existing', boq: { odf: '48F', conn: 'UPC' }, lon: +(s.lon + 6 / 108600).toFixed(7), remarks: 'ODF (made up).' })); });
  await offer(J.page, P.f); await press(J.page, TAKE); await settled(J.page);
  let r = null; for (let i = 0; i < 40; i++) { r = await J.page.evaluate(() => { const p = window.__polecam.points.find((x) => x.id === 'odfc1'); return { poleId: p.poleId, odf: (p.boq || {}).odf, st: p.status }; }); if (r.odf === '72F') break; await wait(J.page, 200); }
  assert.deepEqual(r, { poleId: 'FDU-001', odf: '72F', st: 'Proposed' }, 'CEDAR POINT\'s ODF record as the file\'s plan says');
  assert.deepEqual((await metaOf(J.page)).cefSwap.sites.map((x) => [x.plan, x.how]).sort(), [['cefbrc03', 'new'], ['cefcdr02', 'changed']]);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});
