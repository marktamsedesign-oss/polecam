/* Regression test. What the user saw: nothing, while the outputs were wrong. When the CEF engine did not load, the splicing details used the
   survey's ODF in place of the CEF plan's and a size changed there went to the survey record; when the site's ODF record was locked by an
   accepted task the CEF plan's size was not copied, quietly; when the splicing pipeline did not load, the material list (BOQ) was made
   without its splice, termination and patch cord rows, quietly. (The owner's fix list of 17 Dec 2026, group C, gap 5.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: a failure that changes an output is always said. The splicing page shows a banner and does not change that ODF's size or FDU
   ID until the CEF plan is read; a locked ODF record that differs from its CEF plan is said once per site and in the export check; a BOQ
   made without the splicing rows has a note row saying so and a toast at the export.
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL and CEDAR POINT, each with a CEF plan), with an ODF record added here.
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
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };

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
/** A CEF plan's ODF element (on the site sketch or in a cabin) changed in place: o { size, fdu, st } (null: taken away). */
function setCefOdf(b, planId, o) {
  const p = b.meta.cef.plans.find((x) => x.id === planId), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
  for (const k of ['size', 'fdu', 'st']) if (Object.prototype.hasOwnProperty.call(o, k)) { if (o[k] == null) delete e[k]; else e[k] = o[k]; }
}
/** An ODF record beside a site (east of it by de metres). */
function odfRec(b, id, siteId, de, kw) {
  const s = b.recs.find((r) => r.id === siteId), r = JSON.parse(JSON.stringify(s)); delete r.siteKind;
  return Object.assign(r, { id, element: 'ODF', poleId: '', status: 'Existing', boq: { odf: '48F', conn: 'UPC' }, lon: +(s.lon + de / 108600).toFixed(7), remarks: 'ODF (made up).' }, kw || {});
}
/** The made-up project, changed by edit(b), loaded in the app (not opened anywhere yet). */
async function load(edit, block) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(base) && !(block && block.test(u)) ? r.continue() : r.abort(); }); // (block: files that fail to load, as on a phone that lost them)
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = CF.build(); if (edit) edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors, b };
}
const recOf = (page, id) => page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); return p ? { poleId: p.poleId, odf: (p.boq || {}).odf || '', st: p.status, updated: p.updated } : null; }, id);
const v3 = (r) => r && { poleId: r.poleId, odf: r.odf, st: r.st };
async function waitRec(page, id, want, ms) {
  let r = null; for (let i = 0; i < (ms || 8000) / 200; i++) { r = v3(await recOf(page, id)); if (JSON.stringify(r) === JSON.stringify(want)) return r; await wait(page, 200); }
  return r;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__cefHost && window.__cefHost.close) window.__cefHost.close(); } catch (e) { /* none */ } try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } });
  await wait(page, 800);
}
/* CEDAR POINT's CEF plan: a 72F ODF, FDU ID CDR02_FDU-001, proposed; its ODF record: 48F, no ID, existing (not on the cable: the nearest) */
const drift = (b) => { setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' }); b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6)); };
const WANT = { poleId: 'FDU-001', odf: '72F', st: 'Proposed' };

const LOCKED = (b) => { drift(b); b.meta.team = { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } }; };
const BANNER = /^The CEF plans? for .*CEDAR POINT.* couldn't be read, so this page is using the survey's ODF\. Reopen the CEF plan, then reopen this page\.$/;
const SPL_ROWS = /^(Fiber splice|Fiber termination|Patch cord)/;
const MISS = 'Made without the splicing rows (splices, terminations, patch cords). Open Splicing details, then export again.';
async function pageFrame(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
/** Every toast the app shows, counted (its text each time it is set). */
const countToasts = (page) => page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
  new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
/** The splicing work saved on the page (a cable from MAPLE HILL to CEDAR POINT, 12 fibers), as the app keeps it in meta.splice2. */
let saved2 = null;
async function savedWork() {
  if (saved2) return saved2;
  const { ctx, page, errors, b } = await load(drift);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await pageFrame(page);
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); });
  for (let i = 0; i < 40 && !saved2; i++) { await wait(page, 250); saved2 = await page.evaluate((n) => { const m = JSON.parse(localStorage.getItem('polecam.settings')).meta[n]; return m && m.splice2 && m.splice2.A ? m.splice2 : null; }, b.name); }
  assert.ok(saved2, 'the splicing work saved');
  await closeFrames(page); assert.deepEqual(errors, []); await ctx.close();
  return saved2;
}

test('1. the CEF engine does not load: the splicing page says so, and the ODF\'s size and FDU ID are not changed there', async () => {
  const { ctx, page, errors } = await load(drift, /\/modules\/cef\//);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true, 'the splicing page opened');
  const fr = await pageFrame(page);
  const bn = await fr.evaluate(() => { const e = document.getElementById('cefDown'); return { shown: !!e && !e.hidden && e.getBoundingClientRect().height > 0, t: e ? e.textContent : '' }; });
  assert.equal(bn.shown, true, 'the banner is shown'); assert.match(bn.t, BANNER);
  const r0 = await recOf(page, 'odfc1');
  const sz = await page.evaluate(() => window.__spliceHost.setOdfSize('odfc1', 144)), fd = await page.evaluate(() => window.__spliceHost.setFdu('odfc1', 'FDU-777'));
  assert.equal(sz.ok, false, 'a size: refused'); assert.match(sz.msg, /CEDAR POINT.* couldn't be read, and it sets this ODF's size and FDU ID: reopen the CEF plan, then reopen this page/);
  assert.equal(fd.ok, false, 'an FDU ID: refused');
  assert.deepEqual(await recOf(page, 'odfc1'), r0, 'nothing written to the survey\'s ODF record');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. the CEF engine loads: no banner, and a size set on the page goes to the CEF plan (no false alarm)', async () => {
  const { ctx, page, errors } = await load(drift);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await pageFrame(page);
  assert.equal(await fr.evaluate(() => { const e = document.getElementById('cefDown'); return !!e && e.hidden && !e.textContent; }), true, 'no banner');
  const r = await page.evaluate(() => window.__spliceHost.setOdfSize('cefodf-cefcdr02', 144));
  assert.equal(r.ok, true, 'the size set: ' + JSON.stringify(r && r.msg));
  const plan = await page.evaluate(() => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefcdr02'), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }; return f(p.sk.els).size; });
  assert.equal(plan, '144F', 'written in the CEF plan');
  assert.deepEqual(await waitRec(page, 'odfc1', { ...WANT, odf: '144F' }), { ...WANT, odf: '144F' }, 'and copied onto the ODF record');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. a locked ODF record that differs from its CEF plan: said once for its site, and in the export check', async () => {
  const { ctx, page, errors } = await load(LOCKED);
  await countToasts(page);
  await page.evaluate(() => window.__polecam.cef.odfSync()); await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true); await pageFrame(page); await closeFrames(page);
  await page.evaluate(() => window.__polecam.cef.odfSync());
  const said = (await page.evaluate(() => window.__toasts)).filter((t) => /^The ODF record .*is locked by an accepted task/.test(t)); // ((beta 7.61, E) the ODF record's (group E says a pole record's riser closure on its own)
  assert.equal(said.length, 1, 'said once: ' + JSON.stringify(said));
  assert.match(said[0], /^The ODF record at CEDAR POINT( \/ CDR02)? is locked by an accepted task, so it still shows 48F, no FDU ID, Existing\. The CEF plan says 72F, FDU-001, Proposed\.$/);
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: '', odf: '48F', st: 'Existing' }, 'the locked record as it was');
  const g = page.evaluate(() => window.__polecam.cef.odfGate('boq'));
  await page.waitForFunction(() => !document.getElementById('askBox').hidden, null, { timeout: 8000 });
  const x = await page.evaluate(() => document.getElementById('askText').textContent);
  assert.match(x, /The ODF record at CEDAR POINT( \/ CDR02)? is locked by an accepted task, so it still shows 48F, no FDU ID, Existing\. The CEF plan says 72F, FDU-001, Proposed\./, 'the export check lists it');
  await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((q) => q.textContent === 'Cancel').click());
  assert.equal(await g, false);
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. the splicing pipeline does not load at the BOQ export: a note row and a toast; the rest of the BOQ complete', async () => {
  const s2 = await savedWork();
  const ok = await load((b) => { drift(b); b.meta.splice2 = s2; });
  const full = await ok.page.evaluate(() => window.__polecam.boqOut());
  await ok.ctx.close();
  const { ctx, page, errors } = await load((b) => { drift(b); b.meta.splice2 = s2; }, /\/modules\/splice\/pipe\.js/);
  await countToasts(page);
  const T = await page.evaluate(() => window.__polecam.boqOut());
  assert.equal(T.splMiss, true);
  assert.ok(T.notes.includes(MISS), 'the note row: ' + JSON.stringify(T.notes));
  assert.ok((await page.evaluate(() => window.__toasts)).includes(MISS), 'the toast');
  assert.ok(!T.rows.some((r) => SPL_ROWS.test(String(r[0]))), 'no splicing rows (they could not be counted)');
  const rest = full.rows.filter((r) => !SPL_ROWS.test(String(r[0])));
  assert.ok(rest.length > 0); assert.deepEqual(T.rows, rest, 'every other row as when the pipeline loads');
  assert.deepEqual(errors, []); await ctx.close();
});

test('5. the splicing pipeline loads: the BOQ has its splicing rows and no note row', async () => {
  const s2 = await savedWork();
  const { ctx, page, errors } = await load((b) => { drift(b); b.meta.splice2 = s2; });
  await countToasts(page);
  const T = await page.evaluate(() => window.__polecam.boqOut());
  assert.equal(T.splMiss, false);
  assert.ok(T.rows.some((r) => SPL_ROWS.test(String(r[0]))), 'splicing rows: ' + JSON.stringify(T.rows.map((r) => r[0])));
  assert.ok(!T.notes.includes(MISS), 'no note row');
  assert.ok(!(await page.evaluate(() => window.__toasts)).includes(MISS), 'no toast');
  assert.deepEqual(errors, []); await ctx.close();
});
