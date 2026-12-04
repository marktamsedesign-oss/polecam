/* (beta 7.33) The splicing details' page (vendor/splice/splice.html and page/*.js) in the app's frame, with the app's own host, on a made-up
   project (tests/splice-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-page.spec.cjs
   - From the Drawing: the page opens on the project (its name, As-Plan), nothing written by opening it; the questions answered (where the work
     starts, where its fibers go, how many fibers), one splice made at a closure by tapping a fiber on each side; Done closes it and the app
     keeps the work (meta.splice2, v2); opened again, the splice and the answers are there; the Drawing's dot counts what the page counts;
     Export › PDF goes through the app's save and share (an A3 PDF) and locks the fibers it shows.
   - The records: a closure's size and ID are written on its record through the app (setEnclosure), Undo puts the size back; an ODF's FDU ID
     on the ODF record (setFdu); none of them kept as the page's own overrides (D.rec, A.encSize); Show it on the map closes the page.
   - A file of the page missing (pipe.js not found): the page says so, nothing is written, Done closes it.
   No page errors. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..');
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

/** A computer with the made-up project (o.noPipe: the page's pipe.js not found). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (!u.startsWith(base)) return r.abort(); if (o.noPipe && /\/vendor\/splice\/pipe\.js(\?|$)/.test(u)) return r.fulfill({ status: 404, body: '' }); return r.continue(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = F.build();
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors };
}
const wait = (page, ms) => page.waitForTimeout(ms);
async function until(fn, what, ms) { const t0 = Date.now(); let v; while (Date.now() - t0 < (ms || 15000)) { v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 150)); } throw new Error(`waited for ${what}: ${JSON.stringify(v)}`); }
async function frameOf(page) { let fr = null; for (let i = 0; i < 120 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /vendor\/splice\/splice\.html/.test(f.url())); } assert.ok(fr, 'the page\'s frame'); return fr; }
/** The page open and ready (its project read, drawn). */
async function ready(page) {
  const fr = await frameOf(page);
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await wait(page, 400); return fr;
}
/** The Drawing open (its Splicing details button shown), the reminder (the splicing details to make) answered Later. */
async function drawing(page) {
  await page.evaluate(() => document.getElementById('drawBtn').click());
  await until(() => page.evaluate(() => { const b = document.getElementById('drawSpl'); return !!b && !b.hidden && !!b.offsetParent; }), 'the Drawing\'s Splicing details button', 60000);
  await wait(page, 700);
  if (await page.evaluate(() => !document.getElementById('askBox').hidden)) { await page.evaluate(() => { const x = document.querySelector('#askBox .askx') || [...document.querySelectorAll('#askBox button')].pop(); x.click(); }); await wait(page, 300); }
}
const hook = (page, fn, ...args) => page.evaluate(([f, a]) => Promise.resolve(window.__polecam.splice[f](...a)).then((r) => JSON.parse(JSON.stringify(r === undefined ? null : r))), [fn, args]);
const recOf = (page, id) => page.evaluate((i) => JSON.parse(JSON.stringify(window.__polecam.points.find((p) => p.id === i))), id);
const state = (fr) => fr.evaluate(() => JSON.parse(JSON.stringify((({ A, D, set, name, viewOnly, lastExport }) => ({ A, D, set, name, viewOnly, lastExport }))(window.AskPage.state))));
const sheetOpen = (page) => page.evaluate(() => !document.getElementById('spliceSheet').hidden);
const tap = async (fr, sel) => { await fr.click(sel); await fr.page().waitForTimeout(250); };
const panelText = (fr) => fr.evaluate(() => document.getElementById('pbody').innerText.replace(/\s+/g, ' '));
const J = (j) => [j.a.k, j.a.f, j.b.k, j.b.f].join(' ');

test('from the Drawing: the questions, one splice, Done; opened again the work is there; the Drawing\'s dot counts as the page; Export › PDF through the app', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page);
  await page.click('#drawSpl');
  let fr = await ready(page);
  const head = await fr.evaluate(() => ({ name: document.getElementById('projName').textContent, stage: document.getElementById('stageBadge').textContent, vonly: document.getElementById('viewOnly').hidden, nohost: document.getElementById('nohost').hidden, sheet: document.querySelectorAll('#sv rect').length }));
  assert.deepEqual(head, { name: F.NAME, stage: 'AS-PLAN', vonly: true, nohost: true, sheet: head.sheet }, 'the project, As-Plan, not view-only');
  assert.ok(head.sheet > 0, 'its single line diagram drawn');
  await wait(page, 800);
  assert.equal(await hook(page, 'of2'), null, 'opening it writes nothing');
  // the questions: where the work starts, where its fibers go, how many fibers
  await tap(fr, '#pstat .next'); assert.match(await panelText(fr), /Where the work starts/);
  await tap(fr, '[data-q="start"][data-v="d7pp20"]');
  await tap(fr, '#pstat .next'); assert.match(await panelText(fr), /Where its fibers go/);
  await tap(fr, '[data-q="to"][data-v="d7site01"]'); await tap(fr, '[data-q="toDone"]');
  await tap(fr, '#pstat .next'); assert.match(await panelText(fr), /How many fibers/);
  await fr.evaluate(() => document.querySelector('[data-q="count"][data-v="2"]').click()); await wait(page, 300);
  let s = await state(fr);
  assert.deepEqual([s.A.start, s.A.to, s.A.count, s.A.started, s.A.toDone, s.A.countDone], ['d7pp20', ['d7site01'], 2, true, true, true], 'answered');
  // one splice at the closure CL-0820 (on TP-0820): F5 of the cable in, F5 of the cable out, tapped on the closure's drawing
  await fr.evaluate(() => window.UI.openPanel('enc:d7tn20')); await wait(page, 400);
  assert.match(await panelText(fr), /Closure CL-0820/);
  await tap(fr, '#splSvg [data-cx="dot"][data-side="L"][data-f="5"]');
  await tap(fr, '#splSvg [data-cx="dot"][data-side="R"][data-f="5"]');
  s = await state(fr);
  const joins = ((s.A.spl || {}).d7tn20 || {}).joins || [];
  assert.equal(joins.length, 1, `one splice at CL-0820: ${JSON.stringify(s.A.spl)}`);
  const ends = [joins[0].a.k, joins[0].b.k].sort();
  assert.deepEqual([ends, joins[0].a.f, joins[0].b.f], [['d7f2~d7pp20~d7tn20', 'd7f2~d7tn20~d7tp20'], 5, 5], 'F5 to F5, the two ends of the new 24C there');
  const counts = await fr.evaluate(() => { const k = window.UIpanel.counts(); return k.bad.length + k.todo.length; });
  // Done: closed, the work kept by the app (v2)
  await tap(fr, '#doneBtn'); await wait(page, 600);
  assert.equal(await sheetOpen(page), false, 'Done closes the page');
  const k = await hook(page, 'of2');
  assert.equal(k.v, 2); assert.deepEqual([k.A.start, k.A.to, k.A.count], ['d7pp20', ['d7site01'], 2]); assert.deepEqual(k.A.spl.d7tn20.joins.map(J), joins.map(J), 'the splice kept');
  assert.deepEqual(k.set, { stage: 'plan', tube: 'lowest' }); assert.ok(k.at && k.by === USER.name, 'who and when');
  assert.equal(await hook(page, 'started'), true);
  const rd = await hook(page, 'ready'); assert.equal(rd.issues, counts, `the Drawing's dot: what the page counts still to answer or fix (${JSON.stringify(rd)})`);
  // opened again from the Drawing: the work is there
  await page.click('#drawSpl'); fr = await ready(page);
  s = await state(fr);
  assert.deepEqual(s.A.spl.d7tn20.joins.map(J), joins.map(J), 'the splice is there');
  assert.deepEqual([s.A.start, s.A.to, s.A.count], ['d7pp20', ['d7site01'], 2], 'the answers are there');
  await fr.evaluate(() => window.UI.openPanel('enc:d7tn20')); await wait(page, 400);
  assert.match(await panelText(fr), /1 of 24 splices/, 'the closure says so');
  // Export › PDF: the app's save and share (an A3 PDF); the export locks the fibers it shows
  await page.evaluate(() => { const Fi = window.File; window.__files = []; window.File = class extends Fi { constructor(b, n, o) { super(b, n, o); window.__files.push(this); } }; });
  await tap(fr, '#exportBtn'); await tap(fr, '[data-ex="pdf"]');
  await until(() => page.evaluate(() => window.__files.length), 'the PDF delivered');
  const f = await page.evaluate(async () => { const x = window.__files.pop(); return { n: x.name, t: x.type, size: x.size, head: await x.slice(0, 5).text() }; });
  await page.evaluate(() => { const b = document.getElementById('sendNo'); if (b && !document.getElementById('sendBox').hidden) b.click(); });
  assert.match(f.n, /\.pdf$/); assert.equal(f.t, 'application/pdf'); assert.equal(f.head, '%PDF-'); assert.ok(f.size > 5000, `an A3 PDF (${f.size} bytes)`);
  s = await state(fr);
  assert.equal(s.lastExport.kind, 'pdf'); assert.equal(s.A.locked, true, 'the export locks the fibers it shows');
  await tap(fr, '#ovl [data-ov="close"]'); await tap(fr, '#doneBtn'); await wait(page, 600);
  assert.equal((await hook(page, 'of2')).A.locked, true, 'kept locked');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the records: a closure\'s size and ID written through the app (Undo puts the size back), an ODF\'s FDU ID; none kept as the page\'s own', async () => {
  const { ctx, page, errors } = await open();
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await ready(page);
  assert.equal((await recOf(page, 'd7tn20')).boq.clo, '24C');
  await fr.evaluate(() => window.UI.openPanel('enc:d7tn20')); await wait(page, 400);
  // the size: 24C → 48C on the record; Undo: 24C again
  await tap(fr, '[data-fold="e.size"]');
  await fr.evaluate(() => document.querySelector('#encSize [data-cx="esize"][data-v="48"]').click());
  await until(async () => (await recOf(page, 'd7tn20')).boq.clo === '48C', 'the record 48C');
  let s = await state(fr); assert.equal((s.A.encSize || {}).d7tn20, undefined, 'held by the record, not the page');
  assert.match(await panelText(fr), /48C/);
  await tap(fr, '#undoBtn');
  await until(async () => (await recOf(page, 'd7tn20')).boq.clo === '24C', 'Undo: the record 24C again');
  // its ID: CL-0820 → CL-0821 on the record (closureId)
  await tap(fr, '[data-ren="ask"]'); await fr.fill('#renIn', 'cl-0821'); await tap(fr, '[data-ren="ok"]');
  await until(async () => (await recOf(page, 'd7tn20')).closureId === 'CL-0821', 'the record renamed');
  assert.match(await panelText(fr), /Closure CL-0821/);
  // the exchange's ODF: its FDU ID (the ODF record's own part, the site's code kept off it)
  await fr.evaluate(() => window.UI.openPanel('fdu:d7site01')); await wait(page, 400);
  assert.match(await panelText(fr), /DMO701_FDU_001/);
  await tap(fr, '[data-ren="ask"]'); await fr.fill('#renIn', 'FDU_002'); await tap(fr, '[data-ren="ok"]');
  await until(async () => (await recOf(page, 'd7odf01')).poleId === 'FDU_002', 'the ODF record renamed');
  assert.match(await panelText(fr), /DMO701_FDU_002/);
  s = await state(fr); assert.deepEqual(s.D.rec || {}, {}, 'no override kept: the records hold them');
  // Show it on the map: the page closes, the app's map shows the ODF
  await fr.click('[data-map="d7odf01"]'); await wait(page, 800);
  assert.equal(await sheetOpen(page), false, 'the page closed for the map');
  assert.equal(await hook(page, 'of2'), null, 'nothing of the splicing started: nothing kept by the page (the records hold the changes)');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a file of the page missing (pipe.js not found): the page says so, nothing is written, Done closes it', async () => {
  const { ctx, page, errors } = await open({ noPipe: true });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await frameOf(page);
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A, null, { timeout: 30000 });
  const v = await fr.evaluate(() => ({ note: document.getElementById('nohost').hidden ? '' : document.getElementById('nohost').innerText, app: document.querySelector('.app').hidden }));
  assert.match(v.note, /did not load/); assert.equal(v.app, true);
  await fr.evaluate(() => window.AskPage.flush()); await wait(page, 300);
  await tap(fr, '#nhDone'); await wait(page, 500);
  assert.equal(await sheetOpen(page), false, 'Done closes it');
  assert.equal(await hook(page, 'of2'), null, 'nothing written');
  assert.deepEqual(errors, []);
  await ctx.close();
});
