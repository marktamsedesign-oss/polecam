/* Regression test. What the user saw: the material list (BOQ) ordered a 48F ODF while the CEF sheet and the splicing details showed 72 ports, so the
   wrong ODF could reach the site; at a site with two ODFs the CEF could update the wrong one. (The owner's fix list of 17 Dec 2026, group D,
   gaps 1 and 9: "Make the CEF plan the one source for the site's ODF size, FDU ID and New/Existing.")
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: the CEF plan is the one source for the site's ODF. Its size, FDU ID and New / Existing are copied onto the As-Plan's ODF record
   every time the CEF editor opens, the splicing page opens or builds its data, and before an export, whether the sketch changed or not; to
   the ODF the site's cable leaves from (the one the splicing details use), else (no cable leaves the site) to the nearest ODF within 45 m;
   a value cleared in the CEF plan is cleared on the record; nothing is written when nothing differs; a record locked by an accepted task is
   not changed; an export says which site's ODF record still differs. On the record's form the three fields read "set in the CEF plan".
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL and CEDAR POINT, each with a CEF plan), with ODF records added here.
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

test('1. drift fixed when the CEF editor opens, the sketch not changed: the record takes 72F / FDU-001 / Proposed', async () => {
  const { ctx, page, errors } = await load(drift);
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: '', odf: '48F', st: 'Existing' }, 'as recorded before');
  assert.equal(await page.evaluate(() => window.__polecam.cef.open(null, { pin: 'cfsite02' })), true, 'the CEF editor opened');
  assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT, 'the record as the CEF plan has it');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. drift fixed from the splicing page alone (the CEF editor never opened)', async () => {
  const { ctx, page, errors } = await load(drift);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true, 'the splicing page opened');
  assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT, 'the record as the CEF plan has it');
  await closeFrames(page);
  /* and when only the splicing data is built (the material list's splicing rows, the page's own reads) */
  await page.evaluate(() => { const p = window.__polecam.points.find((x) => x.id === 'odfc1'); p.boq = { ...p.boq, odf: '24F' }; });
  await page.evaluate(() => window.__polecam.splice.data && window.__polecam.splice.data());
  assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT, 'the record follows again after the splicing data was built');
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. a site with two ODFs: only the one its cable leaves from takes the CEF\'s values; the nearer one is not touched', async () => {
  const { ctx, page, errors } = await load((b) => {
    setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' });
    b.recs.push(odfRec(b, 'odfnear', 'cfsite02', 5, { poleId: 'FDU-OLD', boq: { odf: '24F', conn: 'UPC' } }), odfRec(b, 'odfline', 'cfsite02', -20)); // (20 m west: on the cable's way in)
    const f = b.meta.fibers[0], i = f.path.indexOf('cfsite02'); f.path.splice(i, 0, 'odfline'); b.meta.links = f.path.slice(1).map((x, k) => [f.path[k], x, 'F24']);
  });
  assert.deepEqual(await page.evaluate(() => window.__polecam.cef.odfTarget('cfsite02')), { id: 'odfline', rule: 'cable' }, 'the ODF the cable leaves the site from');
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfline')), WANT, 'the cable\'s ODF as the CEF plan has it');
  assert.deepEqual(v3(await recOf(page, 'odfnear')), { poleId: 'FDU-OLD', odf: '24F', st: 'Existing' }, 'the other ODF beside the site: untouched');
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. no cable leaves the site: the nearest ODF within 45 m takes them (as before); none within 45 m: nothing written', async () => {
  const { ctx, page, errors } = await load((b) => { drift(b); b.recs.push(odfRec(b, 'odffar', 'cfsite02', 30), odfRec(b, 'odfout', 'cfsite01', 60)); });
  assert.deepEqual(await page.evaluate(() => window.__polecam.cef.odfTarget('cfsite02')), { id: 'odfc1', rule: 'near' }, 'the nearest one');
  assert.equal(await page.evaluate(() => window.__polecam.cef.odfTarget('cfsite01')), null, 'MAPLE HILL: its only ODF record is 60 m away');
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfc1')), WANT);
  assert.deepEqual(v3(await recOf(page, 'odffar')), { poleId: '', odf: '48F', st: 'Existing' }, 'the farther one: untouched');
  assert.deepEqual(v3(await recOf(page, 'odfout')), { poleId: '', odf: '48F', st: 'Existing' }, '60 m away: untouched');
  assert.deepEqual(errors, []); await ctx.close();
});

test('5. New / Existing copied; a CEF FDU ID cleared clears the record\'s; a record\'s own ID is kept while the CEF plan never had one', async () => {
  const { ctx, page, errors, b } = await load((b) => { setCefOdf(b, 'cefcdr02', { size: '48F', fdu: null, st: 'P' }); b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6, { poleId: 'FDU_007', boq: { odf: '24F', conn: 'UPC' } })); });
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: 'FDU_007', odf: '48F', st: 'Proposed' }, 'its size and status from the CEF plan; its own ID kept (the CEF plan has none)');
  const put = (o) => page.evaluate(({ o, name }) => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefcdr02'), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
    for (const k of Object.keys(o)) { if (o[k] == null) delete e[k]; else e[k] = o[k]; } window.__polecam.cef.put(name, p.id, p.sk, { pin: p.pin }); }, { o, name: b.name });
  await put({ st: 'E', fdu: 'CDR02_FDU-009' }); await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: 'FDU-009', odf: '48F', st: 'Existing' }, 'existing in the CEF plan: existing on the record; its FDU ID');
  await put({ fdu: null }); await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: '', odf: '48F', st: 'Existing' }, 'the FDU ID cleared in the CEF plan: cleared on the record');
  await put({ size: null }); await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(v3(await recOf(page, 'odfc1')), { poleId: '', odf: '', st: 'Existing' }, 'the size cleared in the CEF plan: cleared on the record');
  assert.deepEqual(errors, []); await ctx.close();
});

test('6. a record locked by an accepted task is not changed, and nothing throws', async () => {
  const { ctx, page, errors } = await load((b) => { drift(b); b.meta.team = { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } }; });
  const before = await recOf(page, 'odfc1');
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(await recOf(page, 'odfc1'), before, 'the locked record as it was');
  assert.deepEqual(errors, []); await ctx.close();
});

test('7. nothing differs: nothing written, the project not marked changed, its on-site approval kept', async () => {
  const { ctx, page, errors, b } = await load((b) => { setCefOdf(b, 'cefcdr02', { size: '72F', fdu: 'CDR02_FDU-001', st: 'P' }); b.recs.push(odfRec(b, 'odfc1', 'cfsite02', 6, { poleId: 'FDU-001', boq: { odf: '72F', conn: 'UPC' }, status: 'Proposed' }));
    b.meta.approval = { at: '2026-12-15T02:00:00.000Z', by: 'DEMO INSPECTOR', name: 'DEMO INSPECTOR' }; });
  const r0 = await recOf(page, 'odfc1');
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true); await wait(page, 2500); await closeFrames(page);
  await page.evaluate(() => window.__polecam.cef.odfSync());
  assert.deepEqual(await recOf(page, 'odfc1'), r0, 'the record not written again (its updated time as it was)');
  assert.ok(await page.evaluate((n) => !!JSON.parse(localStorage.getItem('polecam.settings')).meta[n].approval, b.name), 'the on-site approval stands');
  assert.deepEqual(errors, []); await ctx.close();
});

test('8. after the copy the material list counts the CEF\'s 72F ODF, as the splicing page\'s ODF card shows', async () => {
  const { ctx, page, errors } = await load(drift);
  const odfRows = () => page.evaluate(() => window.__polecam.boqRows().filter((r) => /odf/i.test(String(r[0]))).map((r) => [String(r[1]).split(' ')[0], r[3], r[2]])); // ([size, qty, New / Existing]: the size before its connector)
  const r0 = await odfRows(); assert.ok(r0.some(([sz]) => sz === '48F'), 'before: the material list has the record\'s 48F (' + JSON.stringify(r0) + ' of ' + JSON.stringify(await page.evaluate(() => window.__polecam.boqRows())) + ')');
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }); await wait(page, 800);
  const card = await fr.evaluate(() => { const p = window.AskPage.state.model.points.find((x) => x.id === 'cfsite02'); return p ? p.ports : 0; });
  assert.equal(card, 72, 'the splicing page\'s ODF card: 72 ports');
  assert.deepEqual(await waitRec(page, 'odfc1', WANT), WANT);
  const rows = await odfRows();
  assert.ok(rows.some(([sz, , st]) => sz === '72F' && /^(New|Proposed)/.test(st)) && !rows.some(([sz]) => sz === '48F'), 'the material list: a new 72F (proposed), the 48F gone (' + JSON.stringify(rows) + ')');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});

test('9. before an export: an ODF record that still differs is said, naming its site; none said when all match', async () => {
  const { ctx, page, errors } = await load((b) => { drift(b); b.meta.team = { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } }; });
  const D = await page.evaluate(() => window.__polecam.cef.odfDiffs());
  assert.equal(D.length, 1); assert.match(D[0].site, /^CEDAR POINT/); assert.equal(D[0].locked, true);
  const g = page.evaluate(() => window.__polecam.cef.odfGate('boq'));
  await page.waitForFunction(() => !document.getElementById('askBox').hidden, null, { timeout: 8000 });
  const said = await page.evaluate(() => ({ t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent }));
  assert.match(said.t, /ODF differs from its CEF plan/); assert.match(said.x, /The ODF record at CEDAR POINT( \/ CDR02)? is locked by an accepted task, so it still shows 48F/); assert.match(said.x, /The CEF plan says 72F, FDU-001, Proposed/); // ((beta 7.61, C) a locked record said as group C words it)
  await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((x) => x.textContent === 'Cancel').click());
  assert.equal(await g, false, 'Cancel: no export');
  await ctx.close();
  /* all match: nothing asked */
  const L = await load(drift);
  assert.equal(await L.page.evaluate(() => window.__polecam.cef.odfGate('boq')), true, 'the copy made first, then nothing to say');
  assert.equal(await L.page.evaluate(() => document.getElementById('askBox').hidden), true);
  assert.deepEqual(errors.concat(L.errors), []); await L.ctx.close();
});

test('the ODF record\'s form: its size, FDU ID and New / Existing read "set in the CEF plan" and cannot be changed there; Open the CEF plan', async () => {
  const { ctx, page, errors } = await load(drift);
  await page.evaluate(() => window.__polecam.cef.odfSync());
  await page.evaluate(() => window.__polecam.openEditorFor ? window.__polecam.openEditorFor('odfc1') : null);
  await page.waitForFunction(() => !document.getElementById('cefOdfBox').hidden, null, { timeout: 8000 });
  const f = await page.evaluate(() => ({ info: document.getElementById('cefOdfInfo').textContent, id: document.getElementById('poleId').readOnly, st: document.getElementById('svStatus').disabled,
    odf: [...document.querySelectorAll('.boqrow[data-k="odf"] .chip')].every((c) => c.disabled), conn: [...document.querySelectorAll('.boqrow[data-k="conn"] .chip')].some((c) => !c.disabled) }));
  assert.match(f.info, /set in the CEF plan of CEDAR POINT/);
  assert.deepEqual([f.id, f.st, f.odf, f.conn], [true, true, true, true], 'ID, status and size read-only; the connector still chosen here');
  await page.click('#cefOdfBtn'); await wait(page, 1500);
  assert.deepEqual(await page.evaluate(() => { const c = window.__polecam.cef.now(); return c && c.pin; }), 'cfsite02', 'its CEF plan opened');
  await closeFrames(page);
  assert.deepEqual(errors, []); await ctx.close();
});
