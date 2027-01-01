/* Regression test. What the user saw: the plan (As-Plan / As-Built) named a cable "PROPOSED 24C FIG-8 FOC AE · C-1234" while the splicing
   details named the same cable "24C FOC AE C-1234-L1" (the owner's cable ID written here as C-1234): the leg (L1, L2 …) the splicing adds was missing on the
   plan and on the CEF plan.
   The owner (19 Dec 2026): "Can we add L1 on asplan/asbuilt same as the splicing … includes the CEF also."
   Found: 2026-12-19 (the owner's message). Fixed in: Beta 7.65 / 2.45.66.
   The rule: a RUN's cable ID shows on every output as the splicing names that cable: its ID and its leg (C-12-L1; a branch off it at a closure
   C-12-L2 …; an existing RUN its ID and recorded leg). app.js cabNames runs the splicing's own pipeline (pipe.js names) headless and cabNameOf
   gives each RUN's name; the Drawing, the plan, the KMZ and the BOQ load it first (splBoqLoad). The CEF plan's cable labels (30_core.js
   focName) end with the names the app hands it (APP.cabIds: the aerial cable cut at the site's riser closure, and the CEF's UG cable).
   A RUN without a cable ID: no name added anywhere (as before). (cable-id-on-plan-kmz-boq.spec.cjs: the bare ID while the splicing's pipeline
   is not loaded.)
   (A browser test, .spec.cjs: the names are made by the app.) Made-up project: tests/splice-cef-fixture.cjs (one RUN, MAPLE HILL to CEDAR POINT,
   a CEF plan at each site).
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

const LBL = 'PROPOSED 24C FIG-8 AE';
const cid = (id) => (b) => { b.meta.fibers[0].cableId = id; };
/** The splicing page's own cable names (its model: RUN fid → name). */
async function spliceNames(page) {
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null;
  for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); const f = page.frames().find((x) => /modules\/splice\/splice\.html/.test(x.url()));
    if (f && await f.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.model)).catch(() => false)) fr = f; }
  assert.ok(fr, 'the splicing page opened');
  return fr.evaluate(() => { const o = {}; (window.AskPage.state.model.cables || []).forEach((c) => { if (c.fid != null && c.name && !o[c.fid]) o[c.fid] = c.name; }); return o; });
}
/** The CEF plan of a site pin opened in the app: what the app handed it (APP.cabIds) and its cable labels (aerial, UG). */
async function cefLabels(page, pin) {
  assert.equal(await page.evaluate((p) => window.__polecam.cef.open(null, { pin: p }), pin), true);
  let fr = null; for (let i = 0; i < 100 && !fr; i++) { await wait(page, 300); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
  assert.ok(fr, 'the CEF page opened');
  await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready() && typeof S !== 'undefined' && !!S, null, { timeout: 30000 });
  return fr.evaluate(() => { const rg = routeGeom(S); return { ids: APP.cabIds, ae: focName(S, rg, 'ae', 0), ug: focName(S, rg, 'ug', 0) }; });
}

test('1. a RUN with the cable ID C-12: the plan, the KMZ and the BOQ name it C-12-L1, as the splicing does', async () => {
  const { ctx, page, errors } = await load(cid('C-12'));
  await page.evaluate(() => window.__polecam.cabLoad()); // (as the Drawing, the plan and the exports do before they are made)
  const N = await page.evaluate(() => window.__polecam.cabNames());
  assert.ok(N && N.fid, 'the splicing\'s names, worked out by the app');
  assert.equal(N.fid.cff1, 'C-12-L1', 'RUN 1: its ID and its leg');
  const o = await page.evaluate(async () => ({ job: await window.__polecam.planJobNow(), kml: window.__polecam.kmzFibKml(), qty: window.__polecam.qtySheetRows() }));
  assert.equal(o.job.fibs[0].lbl, `${LBL} · C-12-L1`, 'the plan\'s cable label');
  assert.match(o.kml, /<name>RUN 1: [^<]* · Fig-8 24C · C-12-L1<\/name>/, 'the KMZ\'s cable line');
  assert.match(o.kml, /<Data name="cable_id"><value>C-12-L1<\/value><\/Data>/);
  assert.equal(o.qty.find((r) => r[0] === 'FIBER_1')[4], 'C-12-L1', 'the BOQ\'s Cable ID');
  /* the very names the splicing page shows */
  const sp = await spliceNames(page);
  assert.equal(sp.cff1, 'C-12-L1', 'the splicing page: ' + JSON.stringify(sp));
  Object.keys(N.fid).forEach((f) => assert.equal(N.fid[f], sp[f], `cable ${f}: the app's name is the splicing page's`));
  assert.deepEqual(errors, []); await ctx.close();
});

test('2. the CEF plan: its aerial and UG cable labels end with the splicing\'s names (C-12-L…)', async () => {
  for (const [pin, plan] of [['cfsite01', 'cefmpl01'], ['cfsite02', 'cefcdr02']]) {
    const { ctx, page, errors } = await load(cid('C-12')); // (one app per site: the CEF page opened once in each)
    await page.evaluate(() => window.__polecam.cabLoad());
    const N = await page.evaluate(() => window.__polecam.cabNames()), want = (N.cef[plan] || [])[0] || {};
    assert.match(String(want.ae), /^C-12-L\d+$/, `${plan}: the aerial cable's name (${JSON.stringify(N.cef)})`);
    assert.match(String(want.ug), /^C-12-L\d+$/, `${plan}: the UG cable's name`);
    assert.notEqual(want.ae, want.ug, 'two cables, two legs');
    const c = await cefLabels(page, pin);
    assert.deepEqual(c.ids[0], want, `${plan}: what the app handed the CEF page`);
    assert.match(c.ae, /^PROPOSED .*FOC AE · /); assert.match(c.ug, /^PROPOSED .*FOC UG · /);
    assert.equal(c.ae.split('FOC AE · ')[1], want.ae, `${plan}: the aerial label "${c.ae}" (it says no length)`);
    assert.equal(c.ug.split('FOC UG · ')[1].replace(/: [\d.]+m$/, ''), want.ug, `${plan}: the UG label "${c.ug}" (then its length)`);
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test('3. a RUN without a cable ID: no name added (the plan, the KMZ, the BOQ, the CEF labels as before)', async () => {
  const { ctx, page, errors } = await load();
  await page.evaluate(() => window.__polecam.cabLoad());
  const N = await page.evaluate(() => window.__polecam.cabNames());
  assert.deepEqual(N ? N.fid : {}, {}, 'no names');
  const o = await page.evaluate(async () => ({ job: await window.__polecam.planJobNow(), kml: window.__polecam.kmzFibKml(), qty: window.__polecam.qtySheetRows() }));
  assert.equal(o.job.fibs[0].lbl, LBL);
  assert.ok(!/cable_id/.test(o.kml), 'no cable_id in the KMZ');
  assert.equal(o.qty.find((r) => r[0] === 'FIBER_1')[4], '');
  const c = await cefLabels(page, 'cfsite01');
  assert.ok(!/\u00b7/.test(c.ae) && !/\u00b7/.test(c.ug), `the CEF labels without a name: "${c.ae}" / "${c.ug}"`);
  assert.deepEqual(errors, []); await ctx.close();
});
