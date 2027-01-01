/* (beta 7.33) The splicing details' page (modules/splice/splice.html and page/*.js) in the app's frame, with the app's own host, on a made-up
   project (tests/splice-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-page.spec.cjs
   - From the Drawing: the page opens on the project (its name, As-Plan), nothing written by opening it; the questions answered (where the work
     starts, where its fibers go, how many fibers), one splice made at a closure by tapping a fiber on each side; Done closes it and the app
     keeps the work (meta.splice2, v2); opened again, the splice and the answers are there; the Drawing's dot counts what the page counts;
     Export › PDF goes through the app's save and share (an A3 PDF) and locks the fibers it shows.
   - The records: a closure's size and ID are written on its record through the app (setEnclosure), Undo puts the size back; an ODF's FDU ID
     on the ODF record (setFdu); none of them kept as the page's own overrides (D.rec, A.encSize); Show it on the map closes the page.
   - A file of the page missing (pipe.js not found): the page says so, nothing is written, Done closes it.
   - On a phone (390 x 844, touch; Beta 7.33's feedback): a port (detailed) and a fiber (single line) tapped in View at the fit zoom: the
     moving dash along its path stays a few px wide on the screen, in the sheet's units (not a fixed screen width); Add on the toolbar row (in
     its first screen), from View: Edit, its palette (as the CEF editor's: a tile each, a drawn symbol and a short name; on the screen whole,
     under the toolbar; Add again or Esc closes it), a closure picked (the banner says to tap a cable), placed on a cable, Undo takes it away; a dummy
     NAP given 8 pigtails: CAPACITY: 8 · ODF PORTS: P1-P8 · SPLICES: 8 in the model and on the drawing, its unused ones P7-8 SPARE, the BOQ's
     terminations 8, the FTP 8 rows; no "splicing only" on the page.
   No page errors. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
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
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (!u.startsWith(base)) return r.abort(); if (o.noPipe && /\/modules\/splice\/pipe\.js(\?|$)/.test(u)) return r.fulfill({ status: 404, body: '' }); return r.continue(); });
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
async function frameOf(page) { let fr = null; for (let i = 0; i < 120 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); } assert.ok(fr, 'the page\'s frame'); return fr; }
/** The page open and ready (its project read, drawn). */
async function ready(page) {
  const fr = await frameOf(page);
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await wait(page, 400); return fr;
}
/** The Drawing open (its Splicing tab shown; until Beta 7.69 / 2.45.70 a round button, #drawSpl), the reminder (the splicing details to make) answered Later. */
async function drawing(page) {
  await page.evaluate(() => document.getElementById('drawBtn').click());
  await until(() => page.evaluate(() => { const b = document.querySelector('#drwTabs [data-tab="splice"]'); return !!b && !b.hidden && !!b.offsetParent; }), 'the Drawing\'s Splicing tab', 60000);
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
  await page.click('#drwTabs [data-tab="splice"]');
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
  assert.deepEqual(k.set, { stage: 'plan', tube: 'lowest', rows: 3, sldRows: 2, ports: 1, ek: 2 }); /* (ports: every port of its ODFs shown, changed on purpose in Beta 7.76) */ /* (rows: a new splicing's detailed drawing in rows, beta 7.70; 3, the compact rows of 7.74) */ /* (beta 7.57, E2: ek, its edits' keys are 7.57's, read no more) */ assert.ok(k.at && k.by === USER.name, 'who and when');
  assert.equal(await hook(page, 'started'), true);
  const rd = await hook(page, 'ready'); assert.equal(rd.issues, counts, `the Drawing's dot: what the page counts still to answer or fix (${JSON.stringify(rd)})`);
  // opened again from the Drawing: the work is there
  await page.click('#drwTabs [data-tab="splice"]'); fr = await ready(page);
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
  await tap(fr, '#pbody .dsum'); /* (stage 33, item 101: its size in its details card) */
  await fr.evaluate(() => document.querySelector('#encSize [data-cx="esize"][data-v="48"]').click());
  await until(async () => (await recOf(page, 'd7tn20')).boq.clo === '48C', 'the record 48C');
  let s = await state(fr); assert.equal((s.A.encSize || {}).d7tn20, undefined, 'held by the record, not the page');
  assert.match(await panelText(fr), /48C/);
  await tap(fr, '#undoBtn');
  await until(async () => (await recOf(page, 'd7tn20')).boq.clo === '24C', 'Undo: the record 24C again');
  // its ID: CL-0820 → CL-0821 on the record (closureId)
  await fr.fill('#detCard #renIn', 'cl-0821'); await fr.press('#detCard #renIn', 'Enter'); await wait(page, 250); /* (stage 34, item 108: its ID a box in its details) */
  await until(async () => (await recOf(page, 'd7tn20')).closureId === 'CL-0821', 'the record renamed');
  assert.match(await panelText(fr), /Closure CL-0821/);
  // the exchange's ODF: its FDU ID (the ODF record's own part, the site's code kept off it)
  await fr.evaluate(() => window.UI.openPanel('fdu:d7site01')); await wait(page, 400);
  assert.match(await panelText(fr), /DMO701_FDU_001/);
  await tap(fr, '#elMore'); await tap(fr, '.elmenu [data-ren="ask"]'); /* (⋯ › Rename ID: its details opened, its ID box ready) */
  assert.equal(await fr.evaluate(() => document.activeElement && document.activeElement.id), 'renIn');
  await fr.fill('#renIn', 'FDU_002'); await fr.press('#renIn', 'Enter'); await wait(page, 250);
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

test('on a phone: a port\'s moving dash thin at the fit zoom; Add on the toolbar (a closure placed); a dummy NAP\'s 8 pigtails as its drawings say; no "splicing only"', async () => {
  const { ctx, page, errors } = await open({ phone: true });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await ready(page);
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  /** A finger's tap on a part of the drawing (its key), the sheet lowered first so it is not under it. */
  const tapKey = async (k, twice) => { /* (twice: a double tap, (stage 40, item 155) in View what selects) */
    await fr.evaluate(() => window.UI.sheetTo('peek')); await wait(page, 450);
    /* (stage 35: near its left end, not its middle: a long port label's middle can sit under the drawing's round tools on the right) */
    const p = await fr.evaluate((key) => { const b = window.UIstage.boxOf(key), sv = document.getElementById('sv'), m = sv.getScreenCTM(), q = sv.createSVGPoint(); q.x = b[0] + Math.min(4, (b[2] - b[0]) / 2); q.y = 297 - (b[1] + b[3]) / 2; const r = q.matrixTransform(m); return { x: r.x, y: r.y }; }, k);
    await page.touchscreen.tap(fb.x + p.x, fb.y + p.y); if (twice) await page.touchscreen.tap(fb.x + p.x, fb.y + p.y); await wait(page, 500);
  };
  const tapEl = async (sel) => { const p = await fr.evaluate((q) => { const b = document.querySelector(q).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); await page.touchscreen.tap(fb.x + p.x, fb.y + p.y); await wait(page, 400); };
  // the questions: the start's choices say "new dummy NAP", no "splicing only"
  await tap(fr, '#pstat .next'); assert.match(await panelText(fr), /Where the work starts/);
  assert.doesNotMatch(await fr.evaluate(() => document.body.textContent), /splicing only/i, 'no "splicing only" (the start\'s choices, the help)');
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'd7pp20'); U.qAct('to', 'd7site01'); U.qAct('to', 'd7site02'); U.qAct('toDone'); U.qAct('count', '3'); }); await wait(page, 500);
  // its pigtails: 8, on its panel
  await fr.evaluate(() => window.UI.openPanel('fdu:d7pp20')); await wait(page, 400);
  await tap(fr, '#pbody .dsum'); await fr.fill('#pigN', '8'); await tap(fr, '[data-xf="pign"]'); /* (stage 33, item 101: in its details card) */
  const d = await fr.evaluate(() => {
    const S = window.AskPage.state, K = { A: S.A, ctx: S.ctx }, pt = S.ctx.model.points.find((p) => p.id === 'd7pp20');
    const tx = window.Splice.build(S.ctx.model, ['sld', 'detailed']).sheets.flatMap((sh) => sh.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
    return { pig: S.A.pig, mpig: pt.pig, splN: pt.splN, count: window.SplicePipe.enc.count(K, 'd7pp20'), lab: tx.filter((t) => /CAPACITY|ODF PORTS|SPARE$|PIGTAIL|SPLICING ONLY/.test(t)), svg: document.getElementById('sv').textContent,
      term: window.SplicePipe.boqOut(K).terminations.find((t) => t.at === 'd7pp20'), ftp: window.SplicePipe.ftpOut(S.ctx).filter((r) => r.at === 'd7pp20').map((r) => 'P' + r.port + ' ' + r.state), page: document.body.textContent };
  });
  assert.deepEqual([d.pig, d.mpig, d.splN, d.count], [{ d7pp20: 8 }, 8, 8, 8], 'A.pig 8: the model\'s (the One PDF\'s) pigtails and splices are the page\'s');
  assert.deepEqual(d.lab, ['CAPACITY: 8 · ODF PORTS: P1-P8 · SPLICES: 8', 'P7-8 SPARE', 'CAPACITY: 8 · ODF PORTS: P1-P8 · SPLICES: 8', 'P7-8 SPARE'], 'the single line, then the detailed drawing');
  assert.ok(d.svg.includes('CAPACITY: 8 · ODF PORTS: P1-P8 · SPLICES: 8') && d.svg.includes('P7-8 SPARE'), 'on the page\'s drawing');
  assert.equal(d.term.n, 8, 'the BOQ: 8 terminations at the dummy NAP');
  assert.deepEqual(d.ftp, ['P1 PLANNED', 'P2 PLANNED', 'P3 PLANNED', 'P4 PLANNED', 'P5 PLANNED', 'P6 PLANNED', 'P7 SPARE', 'P8 SPARE'], 'the FTP: its 8 pigtails, P7-8 spare');
  assert.match(d.page, /On the drawings: CAPACITY: 8 · ODF PORTS: P1-P8 · SPLICES: 8/); assert.doesNotMatch(d.page, /splicing only/i, 'no "splicing only" on its panel');
  // the moving dash: a port on the detailed drawing, a fiber on the single line, tapped in View at the fit zoom
  for (const [v, re] of [['det', /^port:d7pp20:1$/], ['sld', /^fib:/]]) {
    await fr.evaluate((w) => { window.AskPage.state.path = null; window.UI.setMode('view'); window.UI.setView(w); window.UIstage.fit(); }, v); await wait(page, 400);
    const k = await fr.evaluate((r) => [...window.UIcore.out().boxes.keys()].find((x) => new RegExp(r).test(x)), re.source);
    await tapKey(k, true);
    const f = await fr.evaluate(() => { const pl = document.querySelector('#selL .flow polyline'), c = pl && getComputedStyle(pl), kk = window.UIstage.k(), px = (x) => parseFloat(x) * (c.vectorEffect === 'non-scaling-stroke' ? 1 : kk);
      return pl ? { path: window.AskPage.state.path && window.AskPage.state.path.key, k: kk, w: px(c.strokeWidth), dash: c.strokeDasharray.split(/[ ,]+/).map(px), anim: c.animationName } : null; });
    assert.ok(f && f.path === k, `${v}: ${k} tapped: its path moves (${JSON.stringify(f)})`);
    assert.ok(f.k < 1.2, `${v}: the phone's fit zoom (${f.k} px per mm)`);
    assert.ok(f.w >= 1.5 && f.w <= 3, `${v}: the dash ${f.w} px wide on the screen`);
    assert.ok(f.dash.every((x) => x >= 3 && x <= 6), `${v}: dashes and gaps a few px (${f.dash})`); assert.notEqual(f.anim, 'none');
  }
  // Add on the toolbar: in the row's first screen; from View it goes to Edit and opens its menu; a closure placed on a cable
  await fr.evaluate(() => { window.AskPage.state.path = null; window.UI.setMode('view'); window.UI.setView('sld'); window.UIstage.fit(); window.UI.sheetTo('peek'); }); await wait(page, 450);
  const ab = await fr.evaluate(() => { const b = document.getElementById('addBtn').getBoundingClientRect(); return { r: b.right, w: window.innerWidth, t: document.getElementById('addBtn').innerText.trim() }; });
  assert.ok(ab.r <= ab.w && ab.t === 'Add', `Add in the toolbar row's first screen (${JSON.stringify(ab)})`);
  const palOpen = () => fr.evaluate(() => !!document.querySelector('.poptx.popover.addpal'));
  await tapEl('#addBtn'); assert.equal(await palOpen(), true, 'Add opens its palette'); await tapEl('#addBtn'); assert.equal(await palOpen(), false, 'Add again closes it');
  await tapEl('#addBtn'); await page.keyboard.press('Escape'); await wait(page, 250); assert.equal(await palOpen(), false, 'Esc closes it');
  await tapEl('#addBtn');
  const m = await fr.evaluate(() => { const t = document.querySelector('.poptx.popover.addpal'), r = t.getBoundingClientRect(), bar = document.getElementById('drwRow').getBoundingClientRect(), B = [...t.querySelectorAll('.tile[data-place]')];
    return { mode: window.AskPage.state.mode, items: B.map((b) => b.getAttribute('data-place')), names: B.map((b) => b.innerText.trim()), icons: B.every((b) => !!b.querySelector('svg use')), hints: B.every((b) => /: (tap|type)/.test(b.getAttribute('aria-label'))),
      whole: r.left >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight && t.scrollHeight <= t.clientHeight + 1, under: r.top >= bar.bottom - 1, h: r.height, tall: Math.max(...B.map((b) => b.getBoundingClientRect().height)) }; });
  assert.equal(m.mode, 'edit', 'from View: Edit'); assert.deepEqual(m.items, ['clo', 'dnap', 'site', 'cab', 'byp', 'text'], 'closure, dummy NAP, ODF (one: a homing or not follows from the work), cable, bypass, text');
  assert.deepEqual(m.names, ['Closure', 'Dummy NAP', 'ODF', 'Cable', 'Bypass', 'Text'], 'short names');
  assert.ok(m.icons && m.hints, 'each a drawn symbol; what to tap in its label, not on it');
  assert.ok(m.whole && m.under && m.h < 220 && m.tall < 70, `compact: on the screen whole, under the toolbar (${JSON.stringify(m)})`);
  await tapEl('.poptx.popover [data-place="clo"]');
  assert.equal(await fr.evaluate(() => (window.AskPage.state.place || {}).kind), 'clo', 'placing a closure'); assert.equal(await palOpen(), false, 'picking closes the palette');
  assert.match(await fr.evaluate(() => document.getElementById('viewChip').innerText.replace(/\s+/g, ' ')), /Add closure · tap a cable/, 'the banner: what to tap');
  const cab = await fr.evaluate(() => [...window.UIcore.out().boxes.keys()].find((x) => /^cab:d7f1~/.test(x)));
  await tapKey(cab);
  const pl = await fr.evaluate(() => ({ place: window.AskPage.state.place, recs: ((window.AskPage.state.A.canvas || {}).recs || []).filter((r) => r.closure).map((r) => r.closureId), form: !!document.querySelector('#ovl:not([hidden])') }));
  assert.deepEqual([pl.place, pl.recs, pl.form], [null, ['C1'], true], 'C1 placed on the cable, its details open (place, then edit)');
  await fr.evaluate(() => { window.UI.closeOverlay(); window.UI.sheetTo('peek'); }); await wait(page, 450); await tapEl('#undoBtn');
  assert.deepEqual(await fr.evaluate(() => ((window.AskPage.state.A.canvas || {}).recs || []).length), 0, 'Undo takes it away');
  assert.deepEqual(errors, []);
  await ctx.close();
});
