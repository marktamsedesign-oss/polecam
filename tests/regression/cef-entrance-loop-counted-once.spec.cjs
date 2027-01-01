/* Regression test. What the user might have seen: the BOQ asking for more cable than needed at a site with a CEF plan, the loop at the
   site's entrance counted on the route and again in the CEF plan's UG length. (Beta 7.61's "Not done"; the owner's leftover list of
   18 Dec 2026, L5.)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's leftover list, L5, step 0). Fixed in: Beta 7.62 / 2.45.63 (checked: no change needed).
   Step 0 (the made-up project of tests/splice-cef-fixture.cjs, the pole loop 15 m): the route counts one loop at each site's entrance, 15 m
   on the 24C (MAPLE HILL and CEDAR POINT), and the riser closure's own loop on TP-1005 (15 m); the CEF plans' UG cables are counted with
   their UG length and its allowance only (MAPLE HILL 33.5 + 3.4 = 36.9 m, CEDAR POINT 30.5 + 3.1 = 33.6 m), with no loop in them at any loop
   length, and the CEF plan's own loop on its aerial cable at the riser (MAPLE HILL 10 m) is not in the BOQ. So the entrance loop is counted
   once.
   The rule (7.62): the BOQ counts a site's entrance loop once, on the route (MLOOP_…, FOC_…), with or without a CEF plan; the CEF plan's UG
   cable (CEF_UG) never has a loop in it. A site without a CEF plan, and the loops along the route (a surveyor's, a closure's own), as in 7.61.
   Changed on purpose in Beta 7.63 / 2.45.64 (the owner's gap list, G3-2; the owner chose "B. Count the CEF plan's loop"): a site with a CEF
   plan counts the CEF plan's riser loop, not the route's entrance loop; a site without one counts the route's loop; each loop is counted once
   (tests/regression/cef-site-counts-cef-riser-loop.spec.cjs). Cases 1, 2 and 4 now count no route loop at a site with a CEF plan; the CEF
   plan's UG cable still has no loop, and every other count is checked as before.
   Every name, number and place is made up.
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
/** The survey quantities (the BOQ file's sheet): code → quantity. */
const qty = async (page) => { await page.evaluate(() => window.__polecam.cefRiser.engine()); await page.evaluate(() => window.__polecam.cefRiser.sync());
  return Object.fromEntries((await page.evaluate(() => window.__polecam.qtySheetRows())).filter((r) => r.length > 1).map((r) => [r[0], r[1]])); };
/** The pole loop length (Admin settings › Field rules), as the admin sets it. */
const loopLen = (page, m) => page.evaluate((v) => { const S = window.__polecam.S; S.team = { ...(S.team || {}), pol: { ...((S.team || {}).pol || {}), mloopLen: v } }; }, m);
const LOOPS = (q) => ({ count: q.MLOOP_COUNT, own: q.MLOOP_OWN, m: q.MLOOP_M, f24: q.MLOOP_F24 });
const foc = (q) => Math.round((q.SPAN_F24 + (q.ALLOW_F24 || 0) + q.MLOOP_M) * 10) / 10;
const noPlan = (...ids) => (b) => { b.meta.cef.plans = b.meta.cef.plans.filter((p) => !ids.includes(p.id)); };
/** On the route: a surveyor's loop on TP-1003 and a closure of its own on TP-1002 (loops along the route). */
const midSpan = (b) => { const t3 = b.recs.find((r) => r.id === 'cftp03'), t2 = b.recs.find((r) => r.id === 'cftp02'); t3.mloop = true; t3.boq = { ...(t3.boq || {}), mloop: 'Yes' }; Object.assign(t2, { closure: true, closureId: 'DEMO-CL-02', boq: { ...(t2.boq || {}), clo: '24C', cloSt: 'New' } }); };

test('1. A site with a CEF plan (CEDAR POINT): no route loop at its entrance (beta 7.63, G3-2); the CEF\'s UG cable has no loop in it at any loop length', async () => {
  const { ctx, page, errors } = await load(noPlan('cefmpl01'));
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 2, own: 2, m: 30, f24: 2 }, 'two loops of 15 m on the 24C: MAPLE HILL\'s entrance (no CEF plan there) and TP-1005\'s riser closure; none at CEDAR POINT\'s entrance (its CEF plan\'s loop in its place, beta 7.63)');
  assert.equal(q.CEF_UG, 33.6, 'CEDAR POINT\'s UG cable: 30.5 m + 3.1 m allowance, no loop');
  assert.equal(q.FOC_F24, foc(q), 'the 24C: its spans, their allowance and its loops, each once');
  await loopLen(page, 20);
  const r = await qty(page);
  assert.deepEqual(LOOPS(r), { count: 2, own: 2, m: 40, f24: 2 }, 'the loop length 20 m: each loop 20 m');
  assert.equal(r.CEF_UG, 33.6, 'the CEF\'s UG cable the same: no loop in it');
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. Two sites, each with a CEF plan: no route loop at either entrance (beta 7.63, G3-2); TP-1005\'s once', async () => {
  const { ctx, page, errors } = await load();
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 1, own: 1, m: 15, f24: 1 }, 'TP-1005\'s riser closure, once; the two entrances: their CEF plans\' loops in their place (beta 7.63)');
  assert.equal(q.CEF_UG, 70.5, 'the CEF\'s UG cables: 36.9 m + 33.6 m, no loop');
  assert.equal(q.FOC_F24, foc(q));
  await loopLen(page, 20);
  const r = await qty(page);
  assert.deepEqual([r.MLOOP_M, r.CEF_UG], [20, 70.5], 'the loop length 20 m: the loop 20 m; the CEF\'s UG cables the same');
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. (As in 7.61) sites without a CEF plan: their entrance loops', async () => {
  const { ctx, page, errors } = await load(noPlan('cefmpl01', 'cefcdr02'));
  const q = await qty(page);
  assert.deepEqual(LOOPS(q), { count: 2, own: 2, m: 30, f24: 2 }, 'the two entrances, 15 m each');
  assert.equal(q.CEF_UG, undefined, 'no CEF UG cable');
  assert.equal(q.SPAN_F24, 270, 'the whole RUN aerial');
  assert.equal(q.FOC_F24, foc(q));
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. (As in 7.61) loops along the route (a surveyor\'s loop on a pole, a closure\'s own): counted with or without CEF plans', async () => {
  for (const [what, edit, n] of [['with the CEF plans', (b) => midSpan(b), 3], ['without', (b) => { noPlan('cefmpl01', 'cefcdr02')(b); midSpan(b); }, 4]]) { // (with: 5 until beta 7.62, the two entrances counted on the route)
    const { ctx, page, errors } = await load(edit);
    const q = await qty(page);
    assert.deepEqual([q.MLOOP_COUNT, q.MLOOP_M], [n, n * 15], `${what}: TP-1003's and TP-1002's loops added, 15 m each`);
    assert.equal(q.FOC_F24, foc(q));
    assert.deepEqual(errors, []); await ctx.close();
  }
});
