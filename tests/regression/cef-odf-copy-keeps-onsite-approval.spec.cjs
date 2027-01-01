/* Regression test. What the user saw: a project approved on site (the inspector's approval QR) lost its approval, with the toast "The task changed
   after its on-site approval: the approval is cancelled", when someone only opened the CEF plan or the splicing details, or exported, after the
   CEF plan's ODF size, FDU ID or New / Existing had been changed: since beta 7.61 the CEF plan's ODF is copied onto the ODF record at each of
   those steps (cefOdfSync), and that copy cancelled the approval. That went against the owner's rule for group B (17 Dec 2026): "CEF edits after
   an on-site approval stay allowed".
   Found: 2026-12-18 (the owner's leftover list, L1). Fixed in: Beta 7.62 / 2.45.63.
   The rule: a copy that comes from the CEF plan (cefOdfSync: the CEF editor opened, the splicing page opened or its data built, an export,
   Take its CEF plans only; and the CEF sketch saved) writes the ODF record and keeps the on-site approval. An edit made by hand still cancels
   it: the ODF record's own form, and a size set on the splicing page. Nothing differs: nothing is written and the approval stays.
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL and CEDAR POINT, each with a CEF plan), with an ODF record added here.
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
const NAME = CF.NAME;
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const PEDRO = { name: 'Pedro Demo', mobile: '09170000003', email: 'pedro@example.invalid', company: 'DEMO CONTRACTOR' };
const APPROVAL = { at: '2026-12-15T02:00:00.000Z', by: 'DEMO INSPECTOR', name: 'DEMO INSPECTOR' };
const VOID = /approval is cancelled/;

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
  TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cefappr-'));
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); if (TMP) fs.rmSync(TMP, { recursive: true, force: true }); });

const wait = (page, ms) => page.waitForTimeout(ms);
const clone = (x) => JSON.parse(JSON.stringify(x));
const BASE = CF.build(); // (built once: both phones of case 3 have the same plans)
function setCefOdf(b, planId, o) {
  const p = b.meta.cef.plans.find((x) => x.id === planId), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
  for (const k of ['size', 'fdu', 'st']) if (Object.prototype.hasOwnProperty.call(o, k)) { if (o[k] == null) delete e[k]; else e[k] = o[k]; }
}
function odfRec(b, id, siteId, de, kw) {
  const s = b.recs.find((r) => r.id === siteId), r = clone(s); delete r.siteKind;
  return Object.assign(r, { id, element: 'ODF', poleId: '', status: 'Existing', boq: { odf: '48F', conn: 'UPC' }, lon: +(s.lon + de / 108600).toFixed(7), remarks: 'ODF (made up).' }, kw || {});
}
/* CEDAR POINT's CEF plan changed to a 72F ODF, FDU ID CDR02_FDU-001, proposed after the approval; its ODF record still 48F, no ID, existing */
const drift = (b) => { setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' }); b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6)); };
const approved = (b) => { b.meta.approval = clone(APPROVAL); };
const WANT = { poleId: 'FDU-001', odf: '72F', st: 'Proposed' };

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
const recOf = (page, id) => page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); return p ? { poleId: p.poleId, odf: (p.boq || {}).odf || '', st: p.status, updated: p.updated } : null; }, id);
const v3 = (r) => r && { poleId: r.poleId, odf: r.odf, st: r.st };
async function waitRec(page, id, want, ms) {
  let r = null; for (let i = 0; i < (ms || 8000) / 200; i++) { r = v3(await recOf(page, id)); if (JSON.stringify(r) === JSON.stringify(want)) return r; await wait(page, 200); }
  return r;
}
const approval = (page) => page.evaluate((n) => { const m = window.__polecam.S.meta[n]; const st = JSON.parse(localStorage.getItem('polecam.settings')).meta[n]; return { now: !!(m && m.approval), kept: !!(st && st.approval) }; }, NAME);
/** The approval as it stands once the delayed toast (2.7 s after a cancel) has had time: { now, kept, toast } */
async function after3(page) { await wait(page, 3300); const a = await approval(page); return { ...a, toast: (await page.evaluate(() => window.__toasts.slice())).some((t) => VOID.test(t)) }; }
const KEPT = { now: true, kept: true, toast: false }, GONE = { now: false, kept: false, toast: true };
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__cefHost && window.__cefHost.close) window.__cefHost.close(); } catch (e) { /* none */ } try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } });
  await wait(page, 800);
}
async function spliceFrame(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
/* sharing (as tests/regression/share-take-cef-plans-only.spec.cjs does it) */
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
const asked = async (page, ms) => { let a = null; for (let i = 0; i < (ms || 12000) / 150 && !a; i++) { await wait(page, 150); a = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((q) => q.textContent.trim()) })); } return a; };
const press = async (page, label) => { await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, label); await wait(page, 250); };
const settled = async (page) => { for (let i = 0; i < 200; i++) { await wait(page, 150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; } await wait(page, 800); };
async function share(page, file) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, NAME);
  assert.ok(await asked(page), 'Share asks first'); await press(page, 'The whole project');
  for (let i = 0; i < 200; i++) { await wait(page, 150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = path.join(TMP, file); await dl.saveAs(p); await closeAll(page); return p;
}

test('1. approved on site, the CEF plan\'s ODF changed 48F → 72F: opening the CEF editor copies it onto the ODF record and keeps the approval', async () => {
  const { ctx, page, errors } = await phone((b) => { drift(b); approved(b); });
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: '', odf: '48F', st: 'Existing' }, 'as recorded before');
  assert.equal(await page.evaluate(() => window.__polecam.cef.open(null, { pin: 'cfsite02' })), true, 'the CEF editor opened');
  assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT, 'the record as the CEF plan has it');
  assert.deepEqual(await after3(page), KEPT, 'the on-site approval kept, no "approval is cancelled"');
  await closeFrames(page); assert.deepEqual(errors, []); await ctx.close();
});

test('2. the same from the splicing page alone, and from an export (the check before it): the approval kept', async () => {
  { const { ctx, page, errors } = await phone((b) => { drift(b); approved(b); });
    assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true, 'the splicing page opened');
    assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT, 'the record follows the CEF plan');
    assert.deepEqual(await after3(page), KEPT, 'splicing page: approval kept');
    await closeFrames(page); assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone((b) => { drift(b); approved(b); });
    assert.equal(await page.evaluate(() => window.__polecam.cef.odfGate('boq')), true, 'the export goes on (the copy made first, nothing left to say)');
    assert.deepEqual(v3(await recOf(page, 'odfc1')), WANT, 'the record as the CEF plan has it');
    assert.deepEqual(await after3(page), KEPT, 'export: approval kept');
    assert.deepEqual(errors, []); await ctx.close(); }
});

test('3. Take its CEF plans only, from a shared file whose CEF plan has a 96F ODF: the record takes 96F, the approval kept', async () => {
  const P = await phone((b) => { setCefOdf(b, 'cefcdr02', { size: '96F', fdu: 'CDR02_FDU-001', st: 'P' }); }, PEDRO);
  const f = await share(P.page, 'pedro.zip'); assert.deepEqual(P.errors, []); await P.ctx.close();
  const J = await phone((b) => { b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6)); approved(b); });
  await closeAll(J.page); await J.page.evaluate(() => { document.getElementById('sharedInput').value = ''; }); await J.page.setInputFiles('#sharedInput', f);
  const a = await asked(J.page); assert.ok(a && a.b.includes('Take its CEF plans only'), 'Take its CEF plans only offered: ' + JSON.stringify(a));
  await press(J.page, 'Take its CEF plans only'); await settled(J.page);
  assert.deepEqual(await waitRec(J.page, 'odfc1', { poleId: 'FDU-001', odf: '96F', st: 'Proposed' }), { poleId: 'FDU-001', odf: '96F', st: 'Proposed' }, 'the record as the file\'s CEF plan has it');
  assert.deepEqual(await after3(J.page), KEPT, 'approval kept');
  assert.deepEqual(J.errors, []); await J.ctx.close();
});

test('4. (as before) an edit made by hand still cancels the approval: the ODF record\'s own form, and a size set on the splicing page', async () => {
  { const { ctx, page, errors } = await phone((b) => { drift(b); approved(b); });
    await page.evaluate(() => window.__polecam.cef.odfSync()); assert.deepEqual(await after3(page), KEPT, 'the copy first: kept');
    await page.evaluate(() => window.__polecam.openEditorFor('odfc1'));
    await page.waitForFunction(() => !document.getElementById('cefOdfBox').hidden, null, { timeout: 8000 });
    await wait(page, 1500); // (the form takes its starting values 0.9 s after it opens: a change counts from them)
    const picked = await page.evaluate(() => { const c = [...document.querySelectorAll('.boqrow[data-k="conn"] .chip')].find((x) => !x.disabled && !x.classList.contains('on') && x.getAttribute('aria-pressed') !== 'true'); if (!c) return ''; c.click(); return c.textContent; });
    assert.ok(picked, 'another connector picked on the form');
    await wait(page, 300); await page.click('#edSave'); await wait(page, 800);
    assert.deepEqual(await after3(page), GONE, 'the form saved with a change: the approval cancelled, and said');
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, errors } = await phone((b) => { drift(b); approved(b); });
    assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true); await spliceFrame(page);
    assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT); assert.deepEqual(await after3(page), KEPT, 'opening: kept');
    const r = await page.evaluate(() => window.__spliceHost.setOdfSize('cefodf-cefcdr02', 144));
    assert.equal(r && r.ok, true, 'a size set on the splicing page: ' + JSON.stringify(r && r.msg));
    assert.deepEqual(await waitRec(page, 'odfc1', { poleId: 'FDU-001', odf: '144F', st: 'Proposed' }), { poleId: 'FDU-001', odf: '144F', st: 'Proposed' }, 'written on the CEF plan and its record');
    assert.deepEqual(await after3(page), GONE, 'a splicing edit made by hand: the approval cancelled');
    await closeFrames(page); assert.deepEqual(errors, []); await ctx.close(); }
});

test('5. (as before) nothing differs: nothing written, the approval kept', async () => {
  const { ctx, page, errors } = await phone((b) => { setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' }); b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6, { poleId: 'FDU-001', boq: { odf: '72F', conn: 'UPC' }, status: 'Proposed' })); approved(b); });
  const r0 = await recOf(page, 'odfc1');
  assert.equal(await page.evaluate(() => window.__polecam.cef.open(null, { pin: 'cfsite02' })), true); await wait(page, 2000); await closeFrames(page);
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(await recOf(page, 'odfc1'), r0, 'the record not written (its updated time as it was)');
  assert.deepEqual(await after3(page), KEPT);
  assert.deepEqual(errors, []); await ctx.close();
});
