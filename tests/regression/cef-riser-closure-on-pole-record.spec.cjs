/* Regression test. What the user saw: the CEF plan's riser closure on a pole of the survey (TP-1005) showed only in the splicing details'
   copy: the pole record had no closure, the BOQ had no closure row for it, an ID typed for it was not in the CEF plan, and the riser's stretch
   was counted twice (as the As-Plan's aerial cable and as the CEF's UG cable). (The owner's fix list of 17 Dec 2026, group E, gap 8.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: a riser within 10 m of a survey pole saves its closure on that pole record (closure, size, New / Existing, the CEF closure's ID),
   marked as from the CEF plan (cefClo), once, when the record has no closure of its own; the ID typed on the splicing page (or the record's
   form) is written back to the CEF closure. No survey pole within 10 m: the riser's own pole (cefclo-) is kept and the page says so. The BOQ
   counts each riser closure once and the CEF's UG cable from the riser to the ODF once, with the CEF's length, the As-Plan's spans it
   replaces left out of the aerial lengths. A record locked by an accepted task is not changed (said as group C says it). Undo on the
   splicing page takes the closure back off the record, and it stays off.
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL: riser 14 m east, no survey pole there; CEDAR POINT: riser and a drawn closure on
   TP-1005; the RUN 270 m: 40 + 50 + 50 + 50 + 55 + 25).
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
const LOCKED = (b) => { b.meta.team = { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } }; };
/** CEDAR POINT's drawn closure (cclo) given an ID in the CEF plan. */
const cefCloId = (v) => (b) => { const p = b.meta.cef.plans.find((x) => x.id === 'cefcdr02'); p.sk.els.find((e) => e.id === 'cclo').name = v; };
async function load(edit) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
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
const rec5 = (page) => page.evaluate(() => { const p = window.__polecam.points.find((x) => x.id === 'cftp05'); return { closure: !!p.closure, id: p.closureId || '', clo: (p.boq || {}).clo || '', st: (p.boq || {}).cloSt || '', cefClo: p.cefClo || null, updated: p.updated }; });
const cefName = (page) => page.evaluate(() => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefcdr02'); return p.sk.els.find((e) => e.id === 'cclo').name || ''; });
async function pageFrame(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  return fr;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__cefHost && window.__cefHost.close) window.__cefHost.close(); } catch (e) { /* none */ } try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } });
  await wait(page, 800);
}
const countToasts = (page) => page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
  new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
const ON_REC = { closure: true, clo: '72C', st: 'New', cefClo: { plan: 'cefcdr02', el: 'cclo' } };
const pick = (r) => ({ closure: r.closure, clo: r.clo, st: r.st, cefClo: r.cefClo });
const OFF_REC = { closure: false, clo: '', st: '', cefClo: null };

test('3. a riser within 10 m of the survey pole TP-1005: its closure saved on that pole record, marked from the CEF plan; the ID typed on the splicing page is in the CEF plan', async () => {
  const { ctx, page, errors } = await load(cefCloId('CDR02-CL-07'));
  assert.deepEqual(pick(await rec5(page)), OFF_REC, 'before: the pole record has no closure');
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await pageFrame(page); await wait(page, 1000);
  const r = await rec5(page);
  assert.deepEqual(pick(r), ON_REC, 'the closure on the record, its size and New / Existing, marked from the CEF plan (its closure cclo)');
  assert.equal(r.id, 'CDR02-CL-07', 'its ID: the CEF closure\'s');
  await fr.evaluate(() => { window.UIpanel.openPanel('enc:cftp05'); window.UIenc.renAct('ask'); }); await wait(page, 300);
  await fr.evaluate(() => { document.getElementById('renIn').value = 'CDR02-CL-09'; window.UIenc.renAct('ok'); }); await wait(page, 1200);
  assert.equal((await rec5(page)).id, 'CDR02-CL-09', 'the ID typed on the page: on the record');
  assert.equal(await cefName(page), 'CDR02-CL-09', 'and on the CEF plan\'s closure');
  await closeFrames(page);
  /* the record's form: an ID typed there goes to the CEF plan too */
  await page.evaluate(() => window.__polecam.openEditorFor('cftp05')); await wait(page, 800);
  assert.equal(await page.evaluate(() => !document.getElementById('cloCefHint').hidden), true, 'the form says the closure is from the CEF plan');
  await page.evaluate(() => { const i = document.getElementById('closureId'); i.value = 'CDR02-CL-11'; i.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('edSave').click(); }); await wait(page, 1200);
  assert.equal((await rec5(page)).id, 'CDR02-CL-11'); assert.equal(await cefName(page), 'CDR02-CL-11', 'the form\'s ID on the CEF plan\'s closure');
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. no survey pole within 10 m of the riser (MAPLE HILL): its own pole kept on the splicing page, and the page says so', async () => {
  const { ctx, page, errors } = await load();
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await pageFrame(page); await wait(page, 800);
  assert.ok(await fr.evaluate(() => window.AskPage.state.model.points.some((p) => p.id === 'cefclo-cefmpl01')), 'MAPLE HILL\'s riser pole kept');
  const note = await fr.evaluate(() => { const e = document.getElementById('cefNote'); return { shown: !!e && !e.hidden && e.getBoundingClientRect().height > 0, t: e ? e.textContent : '' }; });
  assert.equal(note.shown, true, 'the page\'s line is shown');
  assert.match(note.t, /^MAPLE HILL( \/ MPL01)?: the CEF plan's riser pole is not a pole of the survey \(none within 10 m\), so its closure is on a pole of its own here, and the BOQ counts it from the CEF plan\.$/);
  assert.doesNotMatch(note.t, /CEDAR POINT/, 'CEDAR POINT\'s riser is on a survey pole: not listed');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('5. the BOQ: each riser closure counted once; the CEF\'s UG cable counted once with its own length; the riser\'s stretch not counted as aerial too', async () => {
  const { ctx, page, errors } = await load();
  await page.evaluate(() => window.__polecam.cefRiser.engine());
  await page.evaluate(() => window.__polecam.cefRiser.sync()); await page.evaluate(() => window.__polecam.cefRiser.sync()); // (twice: still once)
  const clo = (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'Closure');
  assert.deepEqual(clo, [['Closure', '72C', 'New', 2]], 'two riser closures, each once: TP-1005\'s record and MAPLE HILL\'s from its CEF plan (' + JSON.stringify(clo) + ')');
  const T = await page.evaluate(() => window.__polecam.boqOut());
  assert.equal(T.rows.filter((r) => /^Closure/.test(String(r[0]))).length >= 1, true, 'the BOQ file has the closure row');
  const Q = Object.fromEntries((await page.evaluate(() => window.__polecam.qtySheetRows())).filter((r) => r.length > 1).map((r) => [r[0], r[1]]));
  assert.equal(Q.CEF_UG, 70.5, 'the CEF\'s UG cable, riser to ODF: 36.9 m (MAPLE HILL) + 33.6 m (CEDAR POINT), once');
  assert.equal(Q.SPAN_F24, 231, 'the aerial 24C: 270 m less the 25 m span to CEDAR POINT (its riser on TP-1005) and 14 m of the 40 m span to MAPLE HILL (its riser 14 m out)');
  assert.equal(Q.CEF_AE_OFF, 39, 'the aerial length the CEF\'s UG cable takes, said');
  assert.equal(Q.SPAN_F24 + Q.CEF_AE_OFF, 270, 'nothing lost, nothing counted twice');
  const all = await page.evaluate(async () => window.__polecam.splice.boq());
  assert.equal(all.filter((r) => r[0] === 'Closure').reduce((t, r) => t + (+r[3] || 0), 0), 2, 'with the splicing rows added: still two closures (' + JSON.stringify(all.filter((r) => r[0] === 'Closure')) + ')');
  assert.deepEqual(errors, []); await ctx.close();
});

test('6. the pole record locked by an accepted task: not changed; said once, as group C says it', async () => {
  const { ctx, page, errors } = await load(LOCKED);
  await countToasts(page);
  const r0 = await rec5(page);
  await page.evaluate(() => window.__polecam.cefRiser.engine());
  assert.deepEqual(await page.evaluate(() => window.__polecam.cefRiser.sync()), [], 'nothing written');
  await page.evaluate(() => window.__polecam.cefRiser.sync());
  assert.deepEqual(await rec5(page), r0, 'the locked record as it was');
  const said = (await page.evaluate(() => window.__toasts)).filter((t) => /is locked by an accepted task/.test(t));
  assert.equal(said.length, 1, 'said once: ' + JSON.stringify(said));
  assert.match(said[0], /^The pole record TP-1005 at CEDAR POINT( \/ CDR02)? is locked by an accepted task, so it still has no closure\. The CEF plan puts its riser closure there\.$/);
  assert.deepEqual(errors, []); await ctx.close();
});

test('7. Undo on the splicing page takes the closure back off the pole record, and it stays off; Redo puts it back', async () => {
  const { ctx, page, errors } = await load();
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = await pageFrame(page); await wait(page, 1000);
  assert.deepEqual(pick(await rec5(page)), ON_REC, 'put on when the page opened');
  assert.equal(await fr.evaluate(() => { const u = window.AskPage.state.undo; return u.length ? u[u.length - 1].what : ''; }), 'Riser closure from the CEF plan', 'a step of its own on the page\'s Undo');
  await fr.evaluate(() => window.UIcore.undo()); await wait(page, 1200);
  assert.deepEqual(pick(await rec5(page)), OFF_REC, 'Undo: off the pole record');
  await fr.evaluate(() => window.UIcore.redo()); await wait(page, 1200);
  assert.deepEqual(pick(await rec5(page)), ON_REC, 'Redo: on again');
  await fr.evaluate(() => window.UIcore.undo()); await wait(page, 1200);
  await closeFrames(page);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  fr = await pageFrame(page); await wait(page, 1200);
  await page.evaluate(() => window.__polecam.cefRiser.sync());
  assert.deepEqual(pick(await rec5(page)), OFF_REC, 'reopened: it stays off');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});
