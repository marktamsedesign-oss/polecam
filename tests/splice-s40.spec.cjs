/* (stage 40) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs: every
   name, ID, place and number is made up). Run: node --test tests/splice-s40.spec.cjs (SHOTS=<folder>: its screenshots there too)
   - Item 156 (the owner: "show on drawing. add animation so that the user will surely see it" and "i have added the LCP on the drawing ... if i
     want to view from the splicing to the drawing it makes an error"): an LCP pin added on the plan beside a pole: its menu's Show on the
     Drawing and Show on the map go to its pin (no red "Placed here" toast), the Drawing and the map pulse on it (rings and a blink, then gone),
     the NAP page's own Show buttons too; a cable's Show its first pole; an ODF placed on this page only: said in plain words (not red), each time.
   - Item 155 (the owner: "selecting by double click, and esc deselect it"): in View a click or a tap only lights what is under it (no bar), a
     double-click or a double tap selects it, a double on what is selected opens it; Esc lets it go (and a tap on empty paper); Esc lets go of a
     picked fiber, then Several at once; on a phone Esc lowers an open sheet; in Edit a click still selects.
   - Item 153 (the owner: "photo3 and photo4 as the example for NAP 1:8/1:16 and the 1:4"): an LCP feeds the NAP boxes after it on the cable (an
     output of its splitter), shown on its page (Out 1 → the box, how many free) and on the box's page (Fed from: the app's choice, its own fiber
     of the main, an LCP before it; Undo); the single line and the detailed drawing with each box's symbol and its splitters.
   - Item 153 with the company template (the made-up one): the Drawing's plan made, a NAP 1x8 on the single line is the template's own NAP block
     (its outline and words, as the plan draws it), an LCP the template has no block for: the plan's look (L4).
   - Item 154 (the owner: "on the NAP labels inside splicing, iwant to see only the NAP ID and the pole it is attached to"): a box's words its ID
     and its pole; words edited still shown.
   - Item 153 and E8 (beta 7.57, the owner: "Splicing One PDF uses template NAP boxes only if splicing was opened this session"): the app
     started again, the splicing page not opened, the One PDF's NAP 1x8 is the template's block, as when the page was opened. */
'use strict';
const { test, before, after } = require('node:test');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };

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

/** The app with the made-up project (o.phone: 390 x 844, touch; o.edit(b): the project changed before it loads; o.seed: the made-up company
    template, tests/fixtures/plan-seed-made-up-blocks.dxf; o.style: Plan style's NAP boxes { lw, ta }), the splicing page open on it. */
async function openPage(o) {
  o = o || {};
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = F.build(); if (o.edit) o.edit(b); const SEED = o.seed ? fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8') : '';
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER, SEED }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, v786st: 1 /* ((beta 7.86) Same stamp on the plan's photos: as this test says, not switched on once) */, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta }, ...(SEED ? { exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std', stamp: true, stampOnPlan: false } } : {}) }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER, SEED });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  if (SEED) { /* (the template, as drawing-fixes.spec.cjs gives it; no plan made: the splicing takes the box from the template itself) */
    await page.evaluate(async (text) => {
      await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
      const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist(); }, SEED);
    if (o.style) await page.evaluate((st) => { for (const [id, v] of [['stNapLw', st.lw], ['stNapTa', st.ta]]) if (v != null) document.querySelector('#' + id + ' .chip[data-v="' + v + '"]').click(); }, o.style); /* (Plan style's chips) */
    assert.equal(await page.evaluate(() => document.getElementById('askBox').hidden), true, 'no box left over the page'); }
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  const fr = await frameOf(page, () => !!(window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model));
  assert.ok(fr, 'the page\'s frame');
  await page.waitForTimeout(400);
  return { ctx, page, fr, errors };
}
/** The page's frame once ready(it) (after the page opened again: ‹ Back to splicing). */
async function frameOf(page, ready) {
  for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); const f = page.frames().find((x) => /modules\/splice\/splice\.html/.test(x.url())); if (f && await f.evaluate(ready).catch(() => false)) return f; }
  return null;
}
const wait = (page, ms) => page.waitForTimeout(ms);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);
const answer = (fr) => S(fr, () => { const U = window.UIpanel; U.qAct('start', 'd7pp20'); U.qAct('to', 'd7site01'); U.qAct('to', 'd7site02'); U.qAct('toDone'); U.qAct('count', '3'); });
const frameBox = (page) => page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
/** A real tap (a finger on a phone, else a mouse's click) on the first element matching sel in the page's frame. */
async function tap(page, fr, sel, phone) {
  const fb = await frameBox(page);
  const q = await fr.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
  assert.ok(q, 'on the page: ' + sel);
  if (phone) await page.touchscreen.tap(fb.x + q.x, fb.y + q.y); else await page.mouse.click(fb.x + q.x, fb.y + q.y);
  await wait(page, 400);
}
/** Where a part of the drawing is on the screen (its middle, or o.at: a point of the sheet in mm, y up). */
async function scrOf(page, fr, key, at) {
  const fb = await frameBox(page);
  const p = await fr.evaluate(({ k, at }) => { const b = k ? window.UIstage.boxOf(k) : null, q = at || (b && [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); if (!q) return null;
    const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, { k: key, at });
  assert.ok(p, 'on the drawing: ' + key); return { x: fb.x + p.x, y: fb.y + p.y };
}
/** A spot of empty paper on the drawing, in sight (nothing under it, not under the page's bars), on the screen. */
async function emptyAt(page, fr) {
  const fb = await frameBox(page);
  const p = await fr.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect();
    for (let y = r.top + r.height * 0.3; y < r.bottom - 60; y += 12) for (let x = r.left + 40; x < r.right - 40; x += 12) {
      const e = document.elementFromPoint(x, y); if (!e || !e.closest('#sv') || e.closest('.drwtb,.rtools,.info,.chg,.viewchip,button')) continue;
      if (!window.UIstage.pickAt(x, y) && !window.UIstage.pickAt(x - 10, y) && !window.UIstage.pickAt(x + 10, y) && !window.UIstage.pickAt(x, y - 10) && !window.UIstage.pickAt(x, y + 10)) return { x, y }; }
    return null; });
  return p && { x: fb.x + p.x, y: fb.y + p.y };
}
/** One tap or click on the drawing (at: a screen point). */
async function tap1(page, at, phone) { if (phone) await page.touchscreen.tap(at.x, at.y); else await page.mouse.click(at.x, at.y); await wait(page, 450); }
/** A double tap (two taps at once) or a double-click. */
async function tap2(page, at, phone) { if (phone) { await page.touchscreen.tap(at.x, at.y); await page.touchscreen.tap(at.x, at.y); } else await page.mouse.dblclick(at.x, at.y); await wait(page, 450); }
const toastOf = (fr) => S(fr, () => { const t = document.getElementById('toast'); return t && !t.hidden ? { m: t.textContent, bad: t.classList.contains('bad') } : null; });
/** A screenshot of the app (the page's frame in it) when SHOTS names a folder. */
async function shot(page, name) { const d = process.env.SHOTS; if (!d) return; fs.mkdirSync(d, { recursive: true });
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t && /^Map servers not reachable/.test(t.textContent)) t.hidden = true; }); /* (the test's blocked map servers: not the page) */
  await page.screenshot({ path: path.join(d, name + '.png') }); }
const undoN = (fr) => S(fr, () => window.AskPage.state.undo.length);
const st = (fr) => S(fr, () => { const s = window.AskPage.state, i = document.getElementById('info'); return { sel: s.sel.slice(), lit: s.lit || null, info: !!i && !i.hidden, lit2: !!document.querySelector('#sv .hv.lit'), panel: String(s.panel.at), on: !!s.panelOn }; });

/* ---------- item 156: Show on the Drawing and on the map, for every element of the plan, with a pulse ---------- */
/** (as the owner's photo: an LCP added on the plan) an LCP 1x4 pin, LCP-0009, standing on TP-0810 (made up), on RUN 2 (the new 24C). */
function lcpPin(b) {
  const q = b.recs.find((x) => x.id === 'd7tn10');
  b.recs.push(Object.assign(JSON.parse(JSON.stringify(q)), { id: 'd7lcp09', element: 'NAP', poleId: 'LCP-0009', napId: 'LCP-0009', status: 'New', poleType: '', lat: q.lat + 0.00003, created: q.created.replace('Z', '1Z'),
    boq: { napType: 'LCP 1x4', napSt: 'New' } }));
}
test('item 156: an LCP pin added on the plan: Show on the Drawing and Show on the map go to its pin (no red error), the Drawing and the map pulse on it, then stop; its page\'s own Show buttons; a cable\'s: its first pole; an ODF placed here only: plain words, each time', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, errors } = await openPage({ phone, edit: lcpPin }), tag = phone ? 'phone' : 'computer'; let { fr } = { fr: page.frames().find((f) => /splice\.html/.test(f.url())) };
    await answer(fr); await wait(page, 500);
    assert.equal(await S(fr, () => window.UIcore.ptType('d7tn10~nap')), 'nap', tag + ': the LCP a box on the cable');
    assert.deepEqual(await S(fr, () => ['d7tn10~nap', 'd7tp12', 'd7site01', 'd7tn05'].map((i) => window.UIcore.showRec(i))), ['d7lcp09', 'd7tp12', 'd7site01', 'd7tn05'], tag + ': each its record on the plan (the LCP: its pin)');
    /* the menu (as the owner's photo): Show on the Drawing and on the map, not "Placed here" */
    await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); window.UIstage.showPart('sym:d7tn10~nap', 160); }); await wait(page, 300);
    const at = await scrOf(page, fr, 'sym:d7tn10~nap'), fb = await frameBox(page);
    await S(fr, (q) => window.UIctx.open(q.x, q.y, 'sym:d7tn10~nap'), { x: at.x - fb.x, y: at.y - fb.y }); await wait(page, 300);
    const items = await S(fr, () => [...document.querySelectorAll('#ctxm .cmi[data-cm="map"], #ctxm .cmi[data-cm="drw"]')].map((b) => [b.getAttribute('data-cm'), b.getAttribute('data-v'), b.getAttribute('aria-disabled') || '']));
    assert.deepEqual(items, [['map', 'd7lcp09', ''], ['drw', 'd7lcp09', '']], tag + ': both on, to its pin');
    await shot(page, '156-menu-' + tag);
    await tap(page, fr, '#ctxm .cmi[data-cm="drw"]', phone); await wait(page, 400);
    const d = await page.evaluate(() => { const f = window.__polecam.drwFound(), b = document.getElementById('drawSplBack'); return { open: !document.getElementById('drawing').hidden, found: f && f.id, pulse: window.__polecam.drwPulse(), back: !!b && !b.hidden }; });
    assert.equal(d.open, true, tag + ': the Drawing open'); assert.equal(d.found, 'd7lcp09', tag + ': on the LCP\'s pin'); assert.equal(d.back, true, tag);
    assert.ok(d.pulse && d.pulse.id === 'd7lcp09' && d.pulse.ms < 2600, tag + ': it pulses: ' + JSON.stringify(d.pulse));
    await shot(page, '156-drawing-pulse-' + tag);
    await wait(page, 3000);
    assert.equal(await page.evaluate(() => window.__polecam.drwPulse()), null, tag + ': then it stops (the found ring stays)');
    assert.equal(await page.evaluate(() => window.__polecam.drwFound().id), 'd7lcp09', tag);
    await page.click('#drawSplBack'); fr = await frameOf(page, () => !!(window.AskPage && window.AskPage.state && window.AskPage.state.ctx));
    assert.ok(fr, tag + ': back to splicing');
    /* the LCP's page: its own Show buttons, to its pin; the map pulses */
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.pageOf('d7tn10~nap'))); await wait(page, 400);
    assert.deepEqual(await S(fr, () => ['data-map', 'data-drw'].map((a) => { const b = document.querySelector('#pbody [' + a + ']') || document.querySelector('#phead [' + a + '], .ptop [' + a + ']'); return b && b.getAttribute(a); })), ['d7lcp09', 'd7lcp09'], tag + ': its page\'s Show buttons');
    await tap(page, fr, '.ptop [data-map], #pbody [data-map]', phone); await wait(page, 300);
    const m = await page.evaluate(() => ({ pulse: window.__polecam.mapPulse(), rings: document.querySelectorAll('.gesaa-pulse i').length, chip: (document.getElementById('hlList') || {}).textContent }));
    assert.deepEqual(m, { pulse: true, rings: 3, chip: '‹ Back to splicing' }, tag + ': the map pulses on it');
    await shot(page, '156-map-pulse-' + tag);
    await wait(page, 3500);
    assert.equal(await page.evaluate(() => window.__polecam.mapPulse()), false, tag + ': then it stops');
    await page.click('#hlList'); fr = await frameOf(page, () => !!(window.AskPage && window.AskPage.state && window.AskPage.state.ctx));
    assert.ok(fr, tag + ': back to splicing from the map');
    /* a cable: its first pole */
    const cab = await S(fr, () => { window.UI.setView('sld'); const k = [...window.UIcore.out('sld').boxes.keys()].find((x) => /^cab:/.test(x)); window.UIctx.open(200, 200, k);
      const b = document.querySelector('#ctxm .cmi[data-cm="drw"]'), r = [k, b.getAttribute('data-v'), b.getAttribute('aria-disabled') || '']; window.UIctx.close && window.UIctx.close(); return r; });
    assert.ok(cab[1] && !cab[2], tag + ': a cable: its first pole: ' + cab.join(' '));
    await page.keyboard.press('Escape'); await wait(page, 200);
    /* an ODF placed on this page only: plain words (not red), each time it is asked */
    const id = await S(fr, () => { window.UI.setMode('edit'); window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [330, 120]); window.UI.closeOverlay(); window.UI.setMode('view'); return Object.keys(window.AskPage.state.ctx.B.ptBy).find((k) => /^cs\d+$/.test(k)); });
    assert.ok(id, tag + ': an ODF placed here');
    for (let n = 0; n < 2; n++) {
      await S(fr, (k) => window.UIctx.open(200, 200, 'sym:' + k), id); await wait(page, 200);
      assert.equal(await S(fr, () => { const b = document.querySelector('#ctxm .cmi[data-cm="drw"]'); return b.getAttribute('aria-disabled') + ' ' + b.getAttribute('data-soft'); }), 'true 1', tag);
      await tap(page, fr, '#ctxm .cmi[data-cm="drw"]', phone);
      assert.deepEqual(await toastOf(fr), { m: 'Only on the splicing details: it was added here, not on the plan', bad: false }, tag + ': said plainly (' + (n + 1) + ')');
      if (!n) await shot(page, '156-page-only-' + tag);
      await page.keyboard.press('Escape'); await wait(page, 200); await S(fr, () => { const t = document.getElementById('toast'); if (t) t.hidden = true; });
    }
    assert.equal(await page.evaluate(() => !document.getElementById('drawing').hidden), false, tag + ': the Drawing not opened');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 155: a double click or double tap selects, Esc lets go ---------- */
test('item 155: View: a click or tap lights it only (no bar), a double-click or double tap selects it, a double on what is selected opens it; Esc and a tap on empty paper let go; Esc lets go of a picked fiber, then Several at once; a phone\'s open sheet lowered; Edit: a click selects', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer', K = 'sym:d7tp12';
    await answer(fr); await wait(page, 300);
    /* (a phone's sheet lowered first: the drawing is fitted again as it goes down) */
    await S(fr, () => { window.UI.setMode('view'); window.UI.setView('sld'); window.UIpanel.openPanel('home'); window.AskPage.state.panelOn = false; window.UI.render(); }); await wait(page, 700);
    await S(fr, () => { window.UIstage.fit(); window.UIstage.showPart('sym:d7tp12', 160); }); await wait(page, 300);
    const at = await scrOf(page, fr, K);
    /* one tap: lit only */
    await tap1(page, at, phone);
    let s = await st(fr);
    assert.deepEqual([s.sel, s.lit, s.info, s.lit2], [[], K, false, true], tag + ': one tap lights it only: ' + JSON.stringify(s));
    await shot(page, '155-lit-' + tag);
    await page.keyboard.press('Escape'); await wait(page, 300);
    s = await st(fr); assert.deepEqual([s.sel, s.lit, s.lit2], [[], null, false], tag + ': Esc: not lit');
    await wait(page, 500);
    /* a double: selected (its bar) */
    await tap2(page, at, phone);
    s = await st(fr); assert.deepEqual([s.sel, s.lit, s.info], [[K], null, true], tag + ': a double selects it: ' + JSON.stringify(s));
    await shot(page, '155-selected-' + tag);
    await page.keyboard.press('Escape'); await wait(page, 300);
    s = await st(fr); assert.deepEqual([s.sel, s.info], [[], false], tag + ': Esc lets go');
    /* a tap on empty paper lets go */
    await wait(page, 500); await tap2(page, at, phone); assert.deepEqual((await st(fr)).sel, [K], tag);
    const empty = await emptyAt(page, fr); assert.ok(empty, tag + ': empty paper in sight');
    await wait(page, 500); await tap1(page, empty, phone);
    s = await st(fr); assert.deepEqual([s.sel, s.lit, s.info], [[], null, false], tag + ': a tap on empty paper: nothing selected: ' + JSON.stringify(s));
    /* a double on what is selected: opens it */
    await wait(page, 500); await tap2(page, at, phone); await wait(page, 500); await tap2(page, at, phone);
    s = await st(fr); assert.equal(s.panel, 'enc:d7tp12', tag + ': a double on the selected: its page'); if (phone) assert.equal(s.on, true, tag + ': the sheet up');
    await page.keyboard.press('Escape'); await wait(page, 300); s = await st(fr); assert.deepEqual(s.sel, [], tag + ': Esc: let go first');
    if (phone) { await page.keyboard.press('Escape'); await wait(page, 300); assert.equal((await st(fr)).on, false, tag + ': Esc again: the sheet lowered'); }
    /* Esc on a picked fiber, then on Several at once */
    await S(fr, () => { window.UIpanel.openPanel('fdu:d7site01'); }); await wait(page, 400);
    const click = (sel) => S(fr, (q) => { const el = document.querySelector(q); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }, sel);
    const tx = () => S(fr, () => { const x = (window.AskPage.state.termX || {}).d7site01 || {}; return { pick: !!(x.pick || x.sel), ms: x.ms ? (x.ms.on ? 'on' : 'off') + ':' + Object.keys(x.ms.set || {}).length : '' }; });
    assert.ok(await click('#tmSvg [data-tm="fib"]')); await wait(page, 200);
    assert.equal((await tx()).pick, true, tag + ': a fiber picked');
    await S(fr, () => document.activeElement && document.activeElement.blur && document.activeElement.blur());
    await page.keyboard.press('Escape'); await wait(page, 250);
    assert.deepEqual(await tx(), { pick: false, ms: '' }, tag + ': Esc lets go of it');
    assert.equal((await st(fr)).panel, 'fdu:d7site01', tag + ': its page stays');
    assert.ok(await click('#pbody [data-tm="ms"]')); await wait(page, 150); assert.ok(await click('#tmSvg [data-tm="fib"]')); await wait(page, 200);
    assert.deepEqual(await tx(), { pick: false, ms: 'on:1' }, tag + ': Several at once, one picked');
    await S(fr, () => document.activeElement && document.activeElement.blur && document.activeElement.blur());
    await page.keyboard.press('Escape'); await wait(page, 250); assert.deepEqual(await tx(), { pick: false, ms: 'on:0' }, tag + ': Esc: its picks go');
    await page.keyboard.press('Escape'); await wait(page, 250); assert.deepEqual(await tx(), { pick: false, ms: '' }, tag + ': Esc again: Pick several off');
    /* Edit: a tap selects, as before */
    await S(fr, () => { window.UIpanel.openPanel('home'); window.AskPage.state.panelOn = false; window.UI.setMode('edit'); window.UI.render(); }); await wait(page, 700);
    await S(fr, () => window.UIstage.showPart('sym:d7tp12', 160)); await wait(page, 300);
    await tap1(page, await scrOf(page, fr, K), phone);
    s = await st(fr); assert.deepEqual([s.sel, s.info], [[K], true], tag + ': Edit: one tap selects: ' + JSON.stringify(s));
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- items 153 and 154: an LCP feeds the NAP boxes after it; the boxes' symbols, splitters and words ---------- */
/** An LCP 1x4 on TP-0805, a NAP 1x8 on TP-0810 after it, a NAP 1x16 pin on PP-0010 and a Double LCP 2x1:8 on CL-0820's pole: all made up,
    on RUN 2 (the new 24C). */
function napEdit(b) {
  const r = (id) => b.recs.find((x) => x.id === id);
  Object.assign(r('d7tn05'), { nap: true, napId: 'LCP-0001' }); Object.assign(r('d7tn05').boq, { napType: 'LCP 1x4', napSt: 'New' });
  Object.assign(r('d7tn10'), { nap: true, napId: 'NAP-0010' }); Object.assign(r('d7tn10').boq, { napType: 'NAP 1x8', napSt: 'New' });
  Object.assign(r('d7tn20'), { nap: true, napId: 'DLCP-0003' }); Object.assign(r('d7tn20').boq, { napType: 'Double LCP 2x1:8', napSt: 'New' });
  const q = r('d7pp10'); b.recs.push(Object.assign(JSON.parse(JSON.stringify(q)), { id: 'd7nap02', element: 'NAP', poleId: 'NAP-0002', napId: 'NAP-0002', status: 'New', poleType: '', lat: q.lat + 0.00003, created: q.created.replace('Z', '1Z'),
    boq: { napType: 'NAP 1x16', napSt: 'New' } }));
}
test('items 153 and 154: an LCP\'s outputs feed the NAP boxes after it (its page: Out 1 → the box; the box\'s page: Fed from, changed, Undo; the FTP and the BOQ follow); each box its symbol, its splitters as wedges, its words its ID and its pole (words edited still shown)', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: napEdit }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 600);
    const ftpOf = (at) => S(fr, (a) => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === a).map((r) => r.port + ' F' + r.fiber + ' ' + r.far).join(' / '), at);
    const boq = async () => { await wait(page, 600); return ((await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice') || [])[3]; }; /* (after the page's save: its 500 ms keep) */
    assert.match(await ftpOf('d7tn10~nap'), /^1 F\d+ LCP-0001 S1 OUT 1$/, tag + ': NAP-0010 on an output of LCP-0001: ' + await ftpOf('d7tn10~nap'));
    const b0 = await boq();
    const per = () => S(fr, () => { const r = {}; (window.UIenc.boq().spl || []).forEach((x) => { r[x.id] = x.n; }); return r; });
    const p0 = await per();
    /* the LCP's page: its outputs */
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.pageOf('d7tn05~nap'))); await wait(page, 400);
    assert.match(await S(fr, () => document.querySelector('#pbody .napo').textContent), /^Out 1 → NAP-0010 · 3 free$/, tag + ': its splitter\'s outputs');
    /* the box's page: what feeds it */
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.pageOf('d7tn10~nap'))); await wait(page, 400);
    const pg = await S(fr, () => document.getElementById('pbody').innerText.replace(/\s+/g, ' '));
    assert.match(pg, /its splitter takes an output of LCP-0001's splitter/, tag); assert.match(pg, /from LCP-0001 S1 OUT 1/, tag);
    const opts = await S(fr, () => [...document.querySelectorAll('#napFrom option')].map((o) => o.value + '=' + o.textContent));
    assert.deepEqual(opts, ['=The app\'s choice (LCP-0001)', 'home=Its own fiber of the main', 'd7tn05~nap=LCP-0001 (an output of its splitter)'], tag + ': Fed from');
    await S(fr, () => document.querySelector('#napFrom').scrollIntoView({ block: 'center' })); await wait(page, 150);
    await shot(page, '153-nap-page-' + tag);
    const u0 = await undoN(fr);
    await fr.selectOption('#napFrom', 'home'); await wait(page, 500);
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step'); assert.match((await toastOf(fr)).m, /^NAP-0010: its own fiber of the main · Undo takes it back$/, tag);
    assert.match(await ftpOf('d7tn10~nap'), /^1 F\d+ RIVERSIDE EXCH\./, tag + ': its own fiber of the main: ' + await ftpOf('d7tn10~nap'));
    const p1 = await per();
    assert.deepEqual([p1['d7tn05~nap'], p1.d7tp20], [p0['d7tn05~nap'] - 1, p0.d7tp20 + 1], tag + ': the BOQ: the splice of its fiber at the tap (CL-0720), not at the LCP\'s output: ' + JSON.stringify([p0, p1]));
    assert.equal(await boq(), b0, tag + ': the BOQ\'s splices as many');
    await S(fr, () => window.UIcore.undo()); await wait(page, 500);
    assert.match(await ftpOf('d7tn10~nap'), /LCP-0001 S1 OUT 1$/, tag + ': Undo: fed from the LCP');
    assert.deepEqual(await per(), p0, tag + ': the BOQ back'); assert.equal(await boq(), b0, tag);
    /* the single line: each box's symbol (its own look per kind), its ID and its pole only */
    await S(fr, () => { window.UIpanel.openPanel('home'); window.AskPage.state.panelOn = false; window.UI.setMode('view'); window.UI.setView('sld'); window.UIstage.fit(); window.UI.render(); }); await wait(page, 300);
    const sld = await S(fr, () => (window.UIcore.out('sld').prims || []).filter((q) => q.k === 'tx').map((q) => String(q.s)));
    for (const w of ['LCP-0001', 'NAP-0010', 'POLE: TP-0805', 'POLE: TP-0810', 'PROPOSED LCP 1X4', 'PROPOSED NAP 1X8', 'L4', 'N']) assert.ok(sld.includes(w), tag + ': on the single line: ' + w);
    assert.ok(!sld.some((w) => /SPLITTER|^NEW LCP|^LCP 1X4$/.test(w)), tag + ': (154) no kind or splitter words on the box: ' + sld.filter((w) => /SPLIT|LCP/.test(w)).join(' / '));
    await shot(page, '153-sld-' + tag);
    await S(fr, () => window.UIstage.showPart('sym:d7tn05~nap', 320)); await wait(page, 300);
    await shot(page, '154-labels-' + tag);
    /* (154) its words edited: still shown */
    const lk = await S(fr, () => [...window.UIcore.out('sld').boxes.keys()].find((k) => /^lbl:d7tn05~nap/.test(k)));
    assert.ok(lk, tag + ': its words a part of its own');
    await S(fr, (k) => window.UItb.setWords(k, ['LCP-0001', 'POLE: TP-0805', 'BY THE ROAD']), lk); await wait(page, 300);
    assert.ok(await S(fr, () => (window.UIcore.out('sld').prims || []).some((q) => q.k === 'tx' && q.s === 'BY THE ROAD')), tag + ': words edited shown');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    /* the detailed drawing: each splitter a wedge with its ratio, its fiber named at its point, the fibers through the box dashed */
    await S(fr, () => { window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 300);
    const det = await S(fr, () => { const P = window.UIcore.out('det').prims || []; return { tx: P.filter((q) => q.k === 'tx').map((q) => String(q.s)), wedges: P.filter((q) => q.k === 'fl' && q.lay === 'SPLITTER' && q.part !== 'legend').length, dash: P.filter((q) => q.k === 'pl' && q.dash).length }; });
    for (const w of ['1:4', '1:8', '1:16', 'LCP-0001', 'NAP-0010', 'DLCP-0003']) assert.ok(det.tx.includes(w), tag + ': on the detailed drawing: ' + w);
    assert.equal(det.wedges, 5, tag + ': a wedge per splitter (1 + 1 + 2 + 1)');
    assert.ok(det.dash > 0, tag + ': the fibers through a box dashed');
    await shot(page, '153-det-' + tag);
    await S(fr, (px) => window.UIstage.showPart('sym:d7tn05~nap', px), phone ? 300 : 520); await wait(page, 300);
    await shot(page, '153-det-lcp-' + tag);
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 153 (with item 157): the plan's own NAP box (GeDxfTpl.napShape, the made-up company template) ---------- */
test('item 153: with the company template the single line draws a NAP 1x8 as the plan draws it (GeDxfTpl.napShape: its block, its words, its lines as thick as Plan style says, no plan made first); an LCP the template has no block for: the plan\'s look', async () => {
  const edit = (b) => { const r = (id) => b.recs.find((x) => x.id === id); Object.assign(r('d7tn10'), { nap: true, napId: 'NAP-0010' }); Object.assign(r('d7tn10').boq, { napType: 'NAP 1x8', napSt: 'New' });
    Object.assign(r('d7tn05'), { nap: true, napId: 'LCP-0001' }); Object.assign(r('d7tn05').boq, { napType: 'LCP 1x4', napSt: 'New' }); };
  const syms = (page) => page.evaluate(async () => { const o = await window.__polecam.napSyms(); return Object.keys(o).map((k) => ({ k, w: o[k].w, h: o[k].h, lw: o[k].lw, block: o[k].block, tx: o[k].prims.filter((q) => q.k === 'tx').map((q) => q.s + '@' + q.rot), pl: o[k].prims.filter((q) => q.k === 'pl').length })); });
  const { ctx, page, fr, errors } = await openPage({ edit, seed: true });
  const ns = await syms(page);
  assert.equal(await page.evaluate(() => !!(window.__polecam.drwPlan() || {}).on), false, 'no plan made on the Drawing');
  assert.equal(ns.length, 1, 'one kind drawn with a block: ' + JSON.stringify(ns));
  assert.equal(ns[0].k, 'NAP 1x8|new'); assert.equal(ns[0].block, 'G-ESAA proposed NAP', 'the plan\'s copy of the block');
  assert.ok(ns[0].w > ns[0].h && ns[0].pl >= 1, 'its block upright: ' + JSON.stringify(ns[0])); assert.deepEqual(ns[0].tx, ['NAP@0'], 'its words');
  assert.equal(ns[0].lw, 0.5, 'Plan style\'s default: Thick, 0.50 mm');
  await answer(fr); await wait(page, 600);
  const pt = await S(fr, () => { const B = window.AskPage.state.ctx.B.ptBy; return [!!(B['d7tn10~nap'] || {}).sym, !!(B['d7tn05~nap'] || {}).sym]; });
  assert.deepEqual(pt, [true, false], 'the NAP its block, the LCP none');
  await S(fr, () => { window.UI.setMode('view'); window.UI.setView('sld'); window.UIstage.fit(); window.UI.render(); }); await wait(page, 300);
  const near = (k) => S(fr, (key) => { const b = window.UIstage.boxOf(key); if (!b) return null; const P = window.UIcore.out('sld').prims || [], inB = (q) => q[0] >= b[0] - 1 && q[0] <= b[2] + 1 && q[1] >= b[1] - 1 && q[1] <= b[3] + 1;
    return P.filter((q) => (q.k === 'tx' && inB(q.p)) || (q.k === 'pl' && q.pts.every(inB) && !(q.col && q.col.rgb === '#ffffff'))).map((q) => (q.k === 'tx' ? q.s : 'pl@' + q.lw)); }, k);
  const n10 = await near('sym:d7tn10~nap');
  assert.ok(n10.includes('NAP') && n10.includes('pl@0.5'), 'the NAP 1x8: the template\'s block, its words, its lines at 0.50 mm: ' + n10.join(' / '));
  assert.ok((await near('sym:d7tn05~nap')).includes('L4'), 'the LCP: the plan\'s look: ' + (await near('sym:d7tn05~nap')).join(' / '));
  await S(fr, () => window.UIstage.showPart('sym:d7tn10~nap', 300)); await wait(page, 300);
  await shot(page, '153-sld-template-computer');
  assert.deepEqual(errors, []); await ctx.close();
  /* Plan style › NAP boxes: lines Extra thick, labels Level: the splicing follows */
  const o2 = await openPage({ edit, seed: true, style: { lw: 70, ta: 'level' } });
  const n2 = await syms(o2.page);
  assert.equal(n2.length, 1); assert.equal(n2[0].lw, 0.7, 'Extra thick: 0.70 mm'); assert.deepEqual(n2[0].tx, ['NAP@0'], 'Level');
  await answer(o2.fr); await wait(o2.page, 600);
  await S(o2.fr, () => { window.UI.setMode('view'); window.UI.setView('sld'); window.UIstage.fit(); window.UI.render(); }); await wait(o2.page, 300);
  const m2 = await S(o2.fr, () => { const b = window.UIstage.boxOf('sym:d7tn10~nap'), P = window.UIcore.out('sld').prims || [], inB = (q) => q[0] >= b[0] - 1 && q[0] <= b[2] + 1 && q[1] >= b[1] - 1 && q[1] <= b[3] + 1;
    return P.filter((q) => q.k === 'pl' && q.pts.every(inB) && !(q.col && q.col.rgb === '#ffffff')).map((q) => q.lw); });
  assert.ok(m2.includes(0.7), 'its lines at 0.70 mm on the single line: ' + m2.join(', '));
  /* Thin: the template's own lines (0.25 mm) */
  await o2.page.evaluate(() => document.querySelector('#stNapLw .chip[data-v="thin"]').click());
  const n3 = await syms(o2.page); assert.equal(n3[0].lw, 0.25, 'Thin: 0.25 mm'); assert.equal(n3[0].block, 'G-ESAA proposed NAP THIN');
  assert.deepEqual(o2.errors, []); await o2.ctx.close();
});

/* ---------- item 153 and E8 (beta 7.57): the One PDF after the app is started again, the splicing page not opened ---------- */
test('item 153 and E8 (beta 7.57): the app started again, the splicing page not opened: the One PDF draws the NAP 1x8 as the template\'s block, as when the page is open', async () => {
  const edit = (b) => { const r = b.recs.find((x) => x.id === 'd7tn10'); Object.assign(r, { nap: true, napId: 'NAP-0010' }); Object.assign(r.boq, { napType: 'NAP 1x8', napSt: 'New' }); };
  const streams = (b64) => (Buffer.from(b64, 'base64').toString('latin1').match(/stream\n[\s\S]*?\nendstream/g) || []).join('\n');
  const pdf = (page) => page.evaluate(() => window.__polecam.splice.pdf()).then((r) => { assert.equal(r.pipe, true, 'drawn by the splicing pipeline'); return streams(r.b64); });
  const { ctx, page, fr, errors } = await openPage({ edit, seed: true });
  await answer(fr); await wait(page, 600);
  assert.equal(await S(fr, () => !!(window.AskPage.state.ctx.B.ptBy['d7tn10~nap'] || {}).sym), true, 'the page: the template\'s block');
  const open = await pdf(page);
  await page.evaluate(() => window.__spliceHost.close()); await wait(page, 800); /* (Done: the work saved) */
  assert.equal(await page.evaluate(() => !!(window.__polecam.splice.of2() || {}).A), true, 'the work saved');
  await page.reload();
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  assert.equal(await page.evaluate(() => window.__polecam.splice.now()), null, 'the splicing page not opened');
  assert.equal(await pdf(page), open, 'the One PDF as with the page open: the NAP box the template\'s block');
  assert.deepEqual(errors, []); await ctx.close();
});
