/* Regression test. What the user saw: the BOQ counted a 15 m maintenance loop on the route's 24C at the entrance of a site with a CEF plan
   (the made-up MAPLE HILL and CEDAR POINT), where the 24C ends at the CEF plan's riser closure and the cable that reaches the site is the CEF
   plan's; the CEF plan's own loop at the riser on its aerial cable (MAPLE HILL: 10 m on its 12C LIGHT) was missing from the BOQ.
   (The owner's gap list of 18 Dec 2026, G3-2; the owner chose "B. Count the CEF plan's loop".)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's gap list, G3-2). Fixed in: Beta 7.63 / 2.45.64.
   The rule: a site with a CEF plan counts the CEF plan's riser loop, not the route's entrance loop; a site without one counts the route's
   loop; each loop is counted once. The CEF plan's riser loop is on its aerial cable (CEF_AE_LOOP in the quantities, a "CEF riser" row in the
   BOQ table); only the loop, not the CEF plan's aerial run (the route's cable reaches the riser). The CEF plan's UG cable (CEF_UG) has no loop.
   In the made-up project (the pole loop 15 m): 25 m of loops with both CEF plans (TP-1005's riser closure 15 m on the 24C, MAPLE HILL's CEF
   loop 10 m on its 12C LIGHT, CEDAR POINT's CEF plan none), where beta 7.62 counted 45 m (the two entrances on the 24C and TP-1005's).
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
const USER = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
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
/** The survey quantities (the BOQ file's sheet): code → [quantity, description]; the BOQ table's maintenance loop rows. */
const qty = async (page) => { await page.evaluate(() => window.__polecam.cefRiser.engine()); await page.evaluate(() => window.__polecam.cefRiser.sync());
  return Object.fromEntries((await page.evaluate(() => window.__polecam.qtySheetRows())).filter((r) => r.length > 1).map((r) => [r[0], r[1]])); };
const desc = async (page, code) => ((await page.evaluate(() => window.__polecam.qtySheetRows())).find((r) => r[0] === code) || [])[3] || '';
const loopRows = async (page) => (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'Maintenance loop').map((r) => r.slice(1, 4)).sort((a, b) => String(a).localeCompare(String(b)));
const LOOPS = (q) => ({ count: q.MLOOP_COUNT, own: q.MLOOP_OWN, m: q.MLOOP_M, f24: q.MLOOP_F24, cef: q.CEF_AE_LOOP });
const foc = (q) => Math.round((q.SPAN_F24 + (q.ALLOW_F24 || 0) + q.MLOOP_M) * 10) / 10;
const noPlan = (...ids) => (b) => { b.meta.cef.plans = b.meta.cef.plans.filter((p) => !ids.includes(p.id)); };
/** On the route: a surveyor's loop on TP-1003, a closure of its own on TP-1002, and a handhole between TP-1002 and TP-1003 (its 20 m loop). */
const midSpan = (b) => {
  const t3 = b.recs.find((r) => r.id === 'cftp03'), t2 = b.recs.find((r) => r.id === 'cftp02'); t3.mloop = true; t3.boq = { ...(t3.boq || {}), mloop: 'Yes' }; Object.assign(t2, { closure: true, closureId: 'DEMO-CL-02', boq: { ...(t2.boq || {}), clo: '24C', cloSt: 'New' } });
  const hh = { ...JSON.parse(JSON.stringify(t2)), id: 'cfhh01', element: 'Handhole', poleId: 'HH-01', poleType: '', status: 'New', closure: false, closureId: '', boq: {}, lat: Math.round(((t2.lat + t3.lat) / 2) * 1e7) / 1e7, lon: Math.round(((t2.lon + t3.lon) / 2) * 1e7) / 1e7 };
  b.recs.push(hh);
  const P = b.meta.fibers[0].path, i = P.indexOf('cftp03'); P.splice(i, 0, 'cfhh01');
  b.meta.links = P.slice(1).map((x, k) => [P[k], x, 'F24']);
};
const asBuilt = (b) => { b.meta.purpose = 'As-built'; };

test('1. MAPLE HILL with its CEF plan: no route loop at its entrance; its CEF plan\'s 10 m loop on its 12C LIGHT, once', async () => {
  const { ctx, page, errors } = await load(noPlan('cefcdr02'));
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 1, own: 1, m: 15, f24: 1, cef: 10 }, 'the route: CEDAR POINT\'s entrance (no CEF plan there) 15 m; the CEF plan: MAPLE HILL\'s riser loop 10 m');
  assert.match(await desc(page, 'CEF_AE_LOOP'), /MAPLE HILL \/ MPL01 12C LIGHT 10 m$/, 'said: whose loop, on which cable');
  assert.equal(q.FOC_F24, foc(q), 'the 24C: its spans, their allowance and its one loop');
  assert.deepEqual(await loopRows(page), [['10 m', 'CEF riser, 12C LIGHT', 1], ['15 m', 'Site entrance', 1]], 'the BOQ table: CEDAR POINT\'s entrance, MAPLE HILL\'s CEF riser loop');
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. CEDAR POINT with its CEF plan: no route loop at its entrance; its CEF plan has no loop (no aerial cable drawn): none counted for it', async () => {
  const { ctx, page, errors } = await load(noPlan('cefmpl01'));
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 2, own: 2, m: 30, f24: 2, cef: 0 }, 'the route: MAPLE HILL\'s entrance and TP-1005\'s riser closure, 15 m each; CEDAR POINT\'s CEF plan: no loop');
  assert.match(await desc(page, 'CEF_AE_LOOP'), /CEDAR POINT \/ CDR02 none$/, 'said: none for CEDAR POINT');
  assert.equal(q.FOC_F24, foc(q));
  assert.deepEqual(await loopRows(page), [['15 m', 'Pole', 1], ['15 m', 'Site entrance', 1]], 'the BOQ table: TP-1005\'s and MAPLE HILL\'s entrance only');
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. Both sites with their CEF plans: 25 m of loops (TP-1005 15 m on the 24C, MAPLE HILL\'s CEF loop 10 m); the CEF\'s UG cables have no loop', async () => {
  const { ctx, page, errors } = await load();
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 1, own: 1, m: 15, f24: 1, cef: 10 }, 'TP-1005\'s riser closure on the route; MAPLE HILL\'s CEF loop');
  assert.equal(q.MLOOP_M + q.CEF_AE_LOOP, 25, '25 m of loops in all (beta 7.62: 45 m)');
  assert.equal(q.CEF_UG, 70.5, 'the CEF\'s UG cables: 36.9 m + 33.6 m, no loop in them');
  assert.equal(q.FOC_F24, foc(q));
  assert.equal(q.FIBER_1, Math.round((q.SPAN_F24 + (q.ALLOW_F24 || 0) + 15) * 10) / 10, 'RUN 1: its spans, their allowance and TP-1005\'s loop');
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. TP-1005\'s riser closure loop: 15 m, counted once (the loop length 20 m: 20 m; the CEF plan\'s loop and UG cable unchanged)', async () => {
  const { ctx, page, errors } = await load();
  const q = await qty(page);
  assert.deepEqual(await loopRows(page), [['10 m', 'CEF riser, 12C LIGHT', 1], ['15 m', 'Pole', 1]], 'the BOQ table: TP-1005\'s loop once, MAPLE HILL\'s CEF riser loop once');
  await page.evaluate((v) => { const S = window.__polecam.S; S.team = { ...(S.team || {}), pol: { ...((S.team || {}).pol || {}), mloopLen: v } }; }, 20);
  const r = await qty(page);
  assert.deepEqual([r.MLOOP_COUNT, r.MLOOP_M, r.CEF_UG, r.CEF_AE_LOOP], [1, 20, 70.5, 10], 'the loop length 20 m: TP-1005\'s loop 20 m; the CEF\'s UG cables the same; MAPLE HILL\'s CEF loop on its light cable 10 m, as its CEF plan has it');
  assert.equal(q.CEF_AE_LOOP, 10);
  assert.deepEqual(errors, []); await ctx.close();
});

test('5. The same on an As-Built with the CEF plans', async () => {
  const { ctx, page, errors } = await load(asBuilt);
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 1, own: 1, m: 15, f24: 1, cef: 10 }, 'TP-1005\'s riser closure; MAPLE HILL\'s CEF loop; no entrance loop at either site');
  assert.equal(q.CEF_UG, 70.5);
  assert.equal(q.FOC_F24, foc(q));
  assert.deepEqual(errors, []); await ctx.close();
});

test('6. (As before) sites without a CEF plan: their route entrance loops, 15 m each; no CEF line', async () => {
  const { ctx, page, errors } = await load(noPlan('cefmpl01', 'cefcdr02'));
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 2, own: 2, m: 30, f24: 2, cef: undefined }, 'the two entrances, 15 m each');
  assert.equal(q.CEF_UG, undefined, 'no CEF UG cable');
  assert.equal(q.FOC_F24, foc(q));
  assert.deepEqual(await loopRows(page), [['15 m', 'Site entrance', 2]], 'the BOQ table: the two entrances');
  assert.deepEqual(errors, []); await ctx.close();
});

test('7. (As before) loops along the route (a surveyor\'s loop, a closure\'s own, a handhole\'s 20 m): each counted, the same with or without CEF plans', async () => {
  for (const [what, base] of [['with the CEF plans', null], ['without', noPlan('cefmpl01', 'cefcdr02')]]) {
    const one = async (edit) => { const { ctx, page, errors } = await load(edit); const q = await qty(page); assert.equal(q.FOC_F24, foc(q), `${what}: the 24C with its loops`); assert.deepEqual(errors, []); await ctx.close(); return q; };
    const q0 = await one(base), q1 = await one((b) => { if (base) base(b); midSpan(b); });
    assert.deepEqual([q1.MLOOP_COUNT - q0.MLOOP_COUNT, q1.MLOOP_M - q0.MLOOP_M, q1.MLOOP_BOX], [3, 50, 1], `${what}: TP-1002's and TP-1003's loops 15 m each and the handhole's 20 m added`);
  }
});
