/* Regression test. What the user saw: the CEF plan's riser closure on a survey pole (the made-up CEDAR POINT: its riser on TP-1005, the CEF's
   UG cable a 72C, the route's cable there a 24C) showed 72C right after the CEF plan put it on the pole record, then 24C "auto (its largest
   cable)" once the pole's record form was opened, the project opened again, the route changed or the splicing ran; the BOQ then counted a
   24C closure at TP-1005, and a route change could cancel the on-site approval for it. A change of the CEF plan never reached the record.
   (The owner's gap list of 18 Dec 2026, G3-1; beta 7.62's "Found, not fixed".)
   Found: 2026-12-18 (Found 18 Dec 2026: beta 7.62, L4, and the owner's gap list, G3-1). Fixed in: Beta 7.63 / 2.45.64.
   The rule: a riser closure the CEF plan puts on a pole record keeps the CEF plan's size and New / Existing (boq.cloCef) until its size or
   New / Existing is chosen by hand; the route's auto-size never changes it; when the CEF plan changes it, the record follows, with no approval
   cancelled; the record form labels its size "from the CEF plan". One marked by beta 7.61 / 7.62 (cefClo with boq.cloAuto) is read the same
   way. An ordinary closure still follows its largest cable, and the splicing page's Undo still takes the riser closure off for good.
   Every name, number and place is made up (tests/splice-cef-fixture.cjs).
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
const NAME = CF.NAME;
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const APPROVAL = { at: '2026-12-15T02:00:00.000Z', by: 'DEMO INSPECTOR', name: 'DEMO INSPECTOR' };
const VOID = /approval is cancelled/;
let server, browser, base;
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
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
const clone = (x) => JSON.parse(JSON.stringify(x));
const BASE = CF.build();
const approved = (b) => { b.meta.approval = clone(APPROVAL); };
/** TP-1005 as beta 7.62 left it after a route change: the CEF plan's closure, resized to the route's 24C, marked as the route's. */
const old762 = (b) => { Object.assign(b.recs.find((r) => r.id === 'cftp05'), { closure: true, closureId: '', cefClo: { plan: 'cefcdr02', el: 'cclo' }, boq: { clo: '24C', cloSt: 'New', cloAuto: true } }); };
/** An ordinary closure on TP-1002, its size the app's (its largest cable's, the 24C). */
const plainClo = (b) => { Object.assign(b.recs.find((r) => r.id === 'cftp02'), { closure: true, closureId: '', boq: { clo: '24C', cloSt: 'New', cloAuto: true } }); };
/** A phone with the made-up project (edit(b) first), its toasts kept in window.__toasts. */
async function phone(edit, user) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = clone(BASE); if (edit) edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER: user || JUAN });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors, b };
}
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x), b = p.boq || {}; return { closure: !!p.closure, clo: b.clo || '', st: b.cloSt || '', cef: !!b.cloCef, auto: !!b.cloAuto, plan: (p.cefClo || {}).plan || '' }; }, id);
const CEF72 = { closure: true, clo: '72C', st: 'New', cef: true, auto: false, plan: 'cefcdr02' };
const approval = (page) => page.evaluate((n) => { const m = window.__polecam.S.meta[n]; const st = JSON.parse(localStorage.getItem('polecam.settings')).meta[n]; return { now: !!(m && m.approval), kept: !!(st && st.approval) }; }, NAME);
async function after3(page) { await wait(page, 3300); const a = await approval(page); return { ...a, toast: (await page.evaluate(() => window.__toasts.slice())).some((t) => VOID.test(t)) }; }
const KEPT = { now: true, kept: true, toast: false };
/** The CEF engine loaded and the riser closures put (as the splicing, the BOQ and the CEF editor do). */
const synced = async (page) => { await page.evaluate(() => window.__polecam.cefRiser.engine()); await page.evaluate(() => window.__polecam.cefRiser.sync()); };
/** CEDAR POINT's CEF plan with its UG cable as cab (the riser closure takes its size). */
const cefUg = (page, cab) => page.evaluate(({ c, n }) => { const pc = window.__polecam, G = pc.cef.of(n), p = G.plans.find((x) => x.id === 'cefcdr02'), sk = JSON.parse(JSON.stringify(p.sk)); sk.route.ug.cable = c; pc.cef.put(n, 'cefcdr02', sk, { pin: p.pin }); }, { c: cab, n: NAME });
async function pageFrame(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
async function closeFrames(page) { await page.evaluate(() => { try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } }); await wait(page, 800); }
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
/** The pole record form of id: its closure size as shown (value and label); then size (if given) chosen by hand; then Save. */
async function form(page, id, size) {
  await closeAll(page); await page.evaluate((r) => window.__polecam.openEditorFor(r), id); await wait(page, 1500);
  const shown = await page.evaluate(() => { const s = document.getElementById('cloSzSel'); return { v: s.value, label: s.selectedOptions[0] ? s.selectedOptions[0].textContent : '' }; });
  if (size) await page.evaluate((v) => { const s = document.getElementById('cloSzSel'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, size);
  await page.evaluate(() => document.getElementById('edSave').click()); await wait(page, 1500); await closeAll(page);
  return shown;
}
async function reload(page) {
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 2500); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; });
}

test('1. The pole record form opened and saved: the CEF riser closure keeps 72C, labelled "from the CEF plan"', async () => {
  const { ctx, page, errors } = await phone();
  await synced(page);
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'put on TP-1005 by the CEF plan: 72C, the CEF plan\'s');
  const f = await form(page, 'cftp05');
  assert.deepEqual(f, { v: '72C', label: '72C · from the CEF plan' }, 'the form shows the CEF plan\'s size and says so');
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'saved: still 72C');
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. The project opened again (the closures\' auto-size on opening): 72C', async () => {
  const { ctx, page, errors } = await phone();
  await synced(page);
  await reload(page);
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'opened again');
  assert.equal(await page.evaluate(() => window.__polecam.clo.sync('open')), 0, 'nothing for the auto-size to change');
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72);
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. A route change (the closures\' auto-size after it): 72C, and the on-site approval kept', async () => {
  const { ctx, page, errors } = await phone(approved);
  await synced(page);
  assert.deepEqual(await after3(page), KEPT, 'putting it on kept the approval (as in 7.61)');
  assert.equal(await page.evaluate(() => window.__polecam.clo.sync('route')), 0, 'nothing for the auto-size to change');
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72);
  assert.deepEqual(await after3(page), KEPT, 'the approval kept');
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. The splicing run (the page opened, the route cable set to 48C there): the CEF riser closure keeps 72C', async () => {
  const { ctx, page, errors } = await phone();
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  await pageFrame(page); await wait(page, 1200);
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'put on when the splicing opened');
  const r = await page.evaluate(() => window.__spliceHost.setRun('cff1', { size: 48 }));
  assert.equal(r && r.ok, true, 'the page\'s cable size written: ' + JSON.stringify(r));
  await wait(page, 800);
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'still the CEF plan\'s 72C after the route\'s auto-size');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('5. The BOQ counts one 72C closure at TP-1005 (with MAPLE HILL\'s from its CEF plan: two), and no 24C', async () => {
  const { ctx, page, errors } = await phone();
  await synced(page); await page.evaluate(() => window.__polecam.clo.sync('route'));
  const clo = (await page.evaluate(() => window.__polecam.boqRows())).filter((x) => x[0] === 'Closure');
  assert.deepEqual(clo, [['Closure', '72C', 'New', 2]], 'two riser closures, 72C each: ' + JSON.stringify(clo));
  assert.deepEqual(errors, []); await ctx.close();
});

test('6. The CEF plan\'s UG cable changed to a 48C: the pole record follows (48C), with no approval cancelled', async () => {
  { const { ctx, page, errors } = await phone(approved); // the CEF editor's own save
    await synced(page);
    assert.equal(await page.evaluate(() => window.__polecam.cef.open(null, { pin: 'cfsite02' })), true, 'the CEF editor opened');
    await wait(page, 2500);
    const ok = await page.evaluate((n) => { const p = window.__polecam.cef.of(n).plans.find((x) => x.id === 'cefcdr02'), sk = JSON.parse(JSON.stringify(p.sk)); sk.route.ug.cable = '48C DUCT'; return window.__cefHost.save(JSON.stringify(sk)); }, NAME);
    assert.equal(ok, true, 'saved by the CEF editor');
    let r = null; for (let i = 0; i < 40; i++) { await wait(page, 250); r = await recOf(page, 'cftp05'); if (r.clo === '48C') break; }
    assert.deepEqual(r, { ...CEF72, clo: '48C' }, 'the record as the CEF plan has it now');
    assert.deepEqual(await after3(page), KEPT, 'the approval kept');
    await page.evaluate(() => { try { window.__cefHost.close(); } catch (e) { /* none */ } }); await wait(page, 500);
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone(approved); // a CEF plan changed elsewhere (a shared file's): the next splicing or BOQ
    await synced(page);
    await cefUg(page, '48C DUCT'); await page.evaluate(() => window.__polecam.cefRiser.sync());
    assert.deepEqual(await recOf(page, 'cftp05'), { ...CEF72, clo: '48C' }, 'the record as the CEF plan has it now');
    assert.deepEqual(await after3(page), KEPT, 'the approval kept');
    assert.deepEqual(errors, []); await ctx.close(); }
});

test('7. A record beta 7.62 left (the CEF plan\'s closure marked as the route\'s, resized to 24C): read as the CEF plan\'s, 72C again, the approval kept', async () => {
  const { ctx, page, errors } = await phone((b) => { old762(b); approved(b); });
  let r = null; for (let i = 0; i < 40; i++) { await wait(page, 250); r = await recOf(page, 'cftp05'); if (r.cef && r.clo === '72C') break; }
  assert.deepEqual(r, CEF72, 'on opening: marked as the CEF plan\'s and its size put back');
  await page.evaluate(() => window.__polecam.clo.sync('route'));
  assert.deepEqual(await recOf(page, 'cftp05'), CEF72, 'the route\'s auto-size leaves it');
  assert.deepEqual(await after3(page), KEPT, 'the approval kept');
  assert.deepEqual(errors, []); await ctx.close();
});

test('8. (as before) A size chosen by hand (144C on the form) stays: neither the project opened again nor a CEF plan change moves it', async () => {
  const { ctx, page, errors } = await phone();
  await synced(page);
  await form(page, 'cftp05', '144C');
  const hand = { closure: true, clo: '144C', st: 'New', cef: false, auto: false, plan: 'cefcdr02' };
  assert.deepEqual(await recOf(page, 'cftp05'), hand, 'chosen by hand: 144C');
  await reload(page);
  await cefUg(page, '48C DUCT'); await synced(page);
  assert.deepEqual(await recOf(page, 'cftp05'), hand, 'still 144C');
  assert.deepEqual(errors, []); await ctx.close();
});

test('9. (as before) An ordinary closure follows its largest cable: TP-1002\'s 24C is a 48C once the route cable is a 48C', async () => {
  const { ctx, page, errors } = await phone((b) => { plainClo(b); b.meta.fibers = b.meta.fibers.map((f) => (f.fid === 'cff1' ? { ...f, cab: 'F48' } : f)); });
  let r = null; for (let i = 0; i < 20; i++) { r = await recOf(page, 'cftp02'); if (r.clo === '48C') break; await wait(page, 250); }
  assert.deepEqual(r, { closure: true, clo: '48C', st: 'New', cef: false, auto: true, plan: '' }, 'TP-1002: 48C, the app\'s');
  await synced(page);
  assert.deepEqual(await recOf(page, 'cftp02'), { closure: true, clo: '48C', st: 'New', cef: false, auto: true, plan: '' }, 'the CEF plans leave it');
  assert.deepEqual(errors, []); await ctx.close();
});

test('10. (as before) Undo on the splicing page takes the riser closure off the pole record, and it stays off', async () => {
  const { ctx, page, errors } = await phone();
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = await pageFrame(page); await wait(page, 1000);
  const on = await recOf(page, 'cftp05');
  assert.deepEqual([on.closure, on.plan], [true, 'cefcdr02'], 'put on when the page opened');
  await fr.evaluate(() => window.UIcore.undo()); await wait(page, 1200);
  const OFF = { closure: false, clo: '', st: '', cef: false, auto: false, plan: '' };
  assert.deepEqual(await recOf(page, 'cftp05'), OFF, 'Undo: off, the CEF plan\'s mark too');
  await closeFrames(page);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  fr = await pageFrame(page); await wait(page, 1200);
  await page.evaluate(() => window.__polecam.cefRiser.sync());
  assert.deepEqual(await recOf(page, 'cftp05'), OFF, 'reopened: it stays off');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});
