/* Regression test. What the user saw: an ID typed on the splicing page for the riser closure that the CEF plan adds on its own (no closure
   drawn on the riser pole in the sketch) stayed only in the splicing details: the CEF sheet and the pole record did not show it, so the
   CEF sheet, the plan and the splicing details disagreed. (Beta 7.61's "Not done"; the owner's leftover list of 18 Dec 2026, L4.)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's leftover list, L4). Fixed in: Beta 7.62 / 2.45.63.
   The rule (the owner chose (a): kept in the CEF plan): the ID of a closure the CEF adds on its own is kept in its CEF plan (sk.cloIds, by the
   riser pole's id in the sketch) and named on the CEF sheet where PROPOSED CLOSURE was (as a drawn closure's ID is); typed on the splicing
   page, or on the pole record's form when the closure is on a survey pole (cefClo), it is the same in all three; cleared, it is cleared in
   all three. It travels with the CEF plan (shared whole, Replace, Take its CEF plans only). A drawn closure's ID works as in 7.61 (its name
   in the sketch), and no closure's size changes.
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL: a riser pole 'mrp' with the closure the CEF adds, 14 m east of the site, no
   survey pole within 10 m; CEDAR POINT: a drawn closure 'cclo' on its riser by TP-1005). Every name, number and place is made up.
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
const X = require('./_cef.cjs');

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
const BASE = CF.build(); // (built once: both phones have the same plans)
const project = (edit) => { const b = JSON.parse(JSON.stringify(BASE)); if (edit) edit(b); return b; };
const MPL = (b) => b.meta.cef.plans.find((p) => p.id === 'cefmpl01');
const withId = (v) => (b) => { MPL(b).sk.cloIds = { mrp: v }; };
async function phone(o) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = o.b;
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
async function frameOf(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } }); await wait(page, 800);
}
const E = X.engine();
/** The CEF plan of MAPLE HILL as the phone keeps it: its sketch's IDs (sk.cloIds) and the names its CEF sheet prints for closures. */
const mpl = (page) => page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.S.meta[n].cef.plans.find((p) => p.id === 'cefmpl01'))), NAME);
const sheetClo = (plan) => X.frameTexts(E, plan.sk).flatMap((s) => s.texts.map((q) => q.s)).filter((s) => /^(PROPOSED CLOSURE|CL-\d+)$/.test(s));
/** The splicing page's closure on a pole: the ID typed (Rename), '' to clear it. */
const typeOn = async (page, fr, rec, v) => { await fr.evaluate((r) => { window.UIpanel.openPanel('enc:' + r); window.UIenc.renAct('ask'); }, rec); await wait(page, 300);
  await fr.evaluate((x) => { document.getElementById('renIn').value = x; window.UIenc.renAct('ok'); }, v); await wait(page, 1500); };
/** What the app gives the splicing page for a pole: its closure ID and its CEF mark. */
const onPage = (page, id) => page.evaluate(({ n, r }) => { const q = window.__polecam.splice.data(n).records.find((x) => x.id === r); return q ? { id: q.closureId || '', cef: q.cef || null } : null; }, { n: NAME, r: id });
const rec = (page, id) => page.evaluate((r) => { const p = window.__polecam.points.find((x) => x.id === r); return { id: p.closureId || '', closure: !!p.closure, clo: (p.boq || {}).clo || '', cefClo: p.cefClo || null }; }, id);
/** TP-1001 moved to 3 m from MAPLE HILL's riser (as found on site): the riser closure goes on its pole record (beta 7.61, E). */
const nearRiser = async (page) => { await page.evaluate(() => window.__polecam.cefRiser.engine()); await page.evaluate((n) => { const pc = window.__polecam, q = pc.splice.data(n).records.find((x) => x.id === 'cefclo-cefmpl01'), i = pc.points.findIndex((x) => x.id === 'cftp01');
  pc.points[i] = { ...pc.points[i], lat: q.lat + 0.000027, lon: q.lon }; }, NAME); };
async function splicing(page) { await closeAll(page); assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true); const fr = await frameOf(page); await wait(page, 1000); return fr; }
const formId = async (page, id, v) => { await closeAll(page); await page.evaluate((r) => window.__polecam.openEditorFor(r), id); await wait(page, 1500);
  await page.evaluate((x) => { const i = document.getElementById('closureId'); i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('edSave').click(); }, v); await wait(page, 1500); };

test('1. A CEF plan whose riser closure the CEF adds on its own: CL-07 typed on the splicing page is kept in the CEF plan and the CEF sheet shows it', async () => {
  const J = await phone({ b: project(), user: JUAN }), page = J.page;
  const p0 = await mpl(page);
  assert.equal(p0.sk.els.some((e) => e.t === 'clo'), false, 'no closure drawn in MAPLE HILL\'s sketch');
  assert.deepEqual(sheetClo(p0), ['PROPOSED CLOSURE', 'PROPOSED CLOSURE'], 'before: the CEF sheet names it PROPOSED CLOSURE (the plan and the isometric)');
  let fr = await splicing(page);
  assert.deepEqual(await onPage(page, 'cefclo-cefmpl01'), { id: '', cef: { plan: 'cefmpl01', el: '', rp: 'mrp' } }, 'its own riser pole, the closure the CEF adds');
  await typeOn(page, fr, 'cefclo-cefmpl01', 'CL-07');
  const p1 = await mpl(page);
  assert.deepEqual(p1.sk.cloIds, { mrp: 'CL-07' }, 'kept in the CEF plan, by its riser pole');
  assert.deepEqual(sheetClo(p1), ['CL-07', 'CL-07'], 'the CEF sheet names it CL-07');
  assert.equal(JSON.stringify(p1.sk.els), JSON.stringify(p0.sk.els), 'nothing drawn changed in the sketch');
  await closeFrames(page);
  fr = await splicing(page);
  assert.equal((await onPage(page, 'cefclo-cefmpl01')).id, 'CL-07', 'the splicing page opened again: CL-07');
  assert.equal(await fr.evaluate(() => window.UIcore.AK.nameOf(window.AskPage.state.ctx.B, window.AskPage.state.A, 'cefclo-cefmpl01')), 'CL-07', 'named CL-07 on the page');
  await closeFrames(page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('2. The riser on a survey pole: the pole record\'s closure ID is CL-07; changed on the splicing page or the record\'s form, the CEF plan\'s changes too', async () => {
  const J = await phone({ b: project(withId('CL-07')), user: JUAN }), page = J.page;
  await nearRiser(page);
  const fr = await splicing(page);
  const r = await rec(page, 'cftp01');
  assert.deepEqual([r.closure, r.id, r.cefClo], [true, 'CL-07', { plan: 'cefmpl01', el: '', rp: 'mrp' }], 'the closure on TP-1001\'s record, its ID from the CEF plan');
  assert.equal((await onPage(page, 'cftp01')).id, 'CL-07', 'and on the splicing page');
  await typeOn(page, fr, 'cftp01', 'CL-08');
  assert.equal((await rec(page, 'cftp01')).id, 'CL-08', 'typed on the splicing page: the record');
  assert.deepEqual((await mpl(page)).sk.cloIds, { mrp: 'CL-08' }, 'and the CEF plan');
  assert.equal((await rec(page, 'cftp01')).clo, r.clo, 'its size as it was');
  await closeFrames(page);
  await formId(page, 'cftp01', 'CL-10');
  assert.equal((await rec(page, 'cftp01')).id, 'CL-10', 'the record\'s form: the record');
  const p = await mpl(page);
  assert.deepEqual(p.sk.cloIds, { mrp: 'CL-10' }, 'the CEF plan');
  assert.deepEqual(sheetClo(p), ['CL-10', 'CL-10'], 'the CEF sheet');
  /* (the record's form, saved, sets a CEF riser closure's size to the route cable's: the same on 7.61 for a drawn closure, not this test's;
     the owner's record, tests/PENDING-REGRESSION.md) */
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('3. Shared, then opened on another phone with Replace and with Take its CEF plans only: CL-07 is there', async () => {
  const P = await phone({ b: project(), user: PEDRO });
  let fr = await splicing(P.page); await typeOn(P.page, fr, 'cefclo-cefmpl01', 'CL-07'); await closeFrames(P.page);
  assert.deepEqual((await mpl(P.page)).sk.cloIds, { mrp: 'CL-07' });
  const f = await share(P.page, 'autoclo.zip'); assert.deepEqual(P.errors, []); await P.ctx.close();
  const J = await phone({ b: project(), user: JUAN }), page = J.page;
  assert.equal((await mpl(page)).sk.cloIds, undefined, 'Juan\'s phone: no ID yet');
  const a = await offer(page, f); assert.ok(a.b.includes(TAKE), a.b.join(' | ')); await press(page, TAKE); await settled(page);
  assert.deepEqual((await mpl(page)).sk.cloIds, { mrp: 'CL-07' }, 'Take its CEF plans only: CL-07 in the CEF plan');
  fr = await splicing(page); assert.equal((await onPage(page, 'cefclo-cefmpl01')).id, 'CL-07', 'and on the splicing page'); await closeFrames(page);
  await page.evaluate((n) => { const S = window.__polecam.S, G = S.meta[n].cef, i = G.plans.findIndex((p) => p.id === 'cefmpl01'); const pl = JSON.parse(JSON.stringify(G.plans[i])); delete pl.sk.cloIds; G.plans[i] = pl; }, NAME);
  await offer(page, f); await press(page, 'Replace'); await settled(page);
  assert.deepEqual((await mpl(page)).sk.cloIds, { mrp: 'CL-07' }, 'Replace: CL-07 in the CEF plan');
  assert.deepEqual(sheetClo(await mpl(page)), ['CL-07', 'CL-07'], 'and on the CEF sheet');
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('4. The ID cleared: cleared everywhere (the splicing page on the CEF\'s own pole; the record\'s form on a survey pole)', async () => {
  let J = await phone({ b: project(withId('CL-07')), user: JUAN }), page = J.page;
  let fr = await splicing(page);
  assert.equal((await onPage(page, 'cefclo-cefmpl01')).id, 'CL-07', 'CL-07 from the CEF plan');
  await typeOn(page, fr, 'cefclo-cefmpl01', '');
  let p = await mpl(page);
  assert.equal(p.sk.cloIds, undefined, 'the CEF plan: none');
  assert.deepEqual(sheetClo(p), ['PROPOSED CLOSURE', 'PROPOSED CLOSURE'], 'the CEF sheet: PROPOSED CLOSURE again');
  await closeFrames(page); fr = await splicing(page);
  assert.equal((await onPage(page, 'cefclo-cefmpl01')).id, '', 'the splicing page: none'); await closeFrames(page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
  J = await phone({ b: project(withId('CL-07')), user: JUAN }); page = J.page;
  await nearRiser(page); await splicing(page); await closeFrames(page);
  assert.equal((await rec(page, 'cftp01')).id, 'CL-07');
  await formId(page, 'cftp01', '');
  const r = await rec(page, 'cftp01');
  assert.deepEqual([r.closure, r.id], [true, ''], 'the record: its closure kept, no ID');
  p = await mpl(page);
  assert.equal(p.sk.cloIds, undefined, 'the CEF plan: none');
  assert.deepEqual(sheetClo(p), ['PROPOSED CLOSURE', 'PROPOSED CLOSURE'], 'the CEF sheet');
  await splicing(page); assert.equal((await onPage(page, 'cftp01')).id, '', 'the splicing page'); await closeFrames(page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('5. (As in 7.61) a drawn closure\'s ID: typed on the splicing page, on its pole record and on its closure in the sketch; no ID kept by riser pole', async () => {
  const J = await phone({ b: project(), user: JUAN }), page = J.page;
  const fr = await splicing(page);
  assert.deepEqual((await rec(page, 'cftp05')).cefClo, { plan: 'cefcdr02', el: 'cclo' }, 'CEDAR POINT\'s drawn closure on TP-1005\'s record, as in 7.61');
  await typeOn(page, fr, 'cftp05', 'CDR02-CL-09');
  assert.equal((await rec(page, 'cftp05')).id, 'CDR02-CL-09', 'the record');
  const c = await page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.S.meta[n].cef.plans.find((p) => p.id === 'cefcdr02').sk)), NAME);
  assert.equal(c.els.find((e) => e.id === 'cclo').name, 'CDR02-CL-09', 'its closure in the sketch');
  assert.equal(c.cloIds, undefined, 'no ID kept by riser pole for a drawn closure');
  assert.equal((await mpl(page)).sk.cloIds, undefined, 'MAPLE HILL\'s plan untouched');
  await closeFrames(page);
  assert.deepEqual(J.errors, []); await J.ctx.close();
});
