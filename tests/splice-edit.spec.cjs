/* (Beta 7.34's feedback, stage 28) The splicing details' page edited by hand, in the app's frame with the app's own host, on a made-up project
   (tests/splice-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-edit.spec.cjs
   - One ODF (item 61): Add's palette has one ODF tile (no Homing ODF); placed, its dialog asks the site's name, the FDU ID, New or Existing and
     the size from a drop-down (12 · 24 · 48 · 72 · 144 · 288); the drawing's FDU ID, status and capacity follow; Undo; an old Homing ODF placed
     before (kind 'home') places an ODF and loads as one.
   - New or Existing (items 64, 65), Delete (item 66): see each test's name.
   - Edit everything (item 70): a double-click on a text in Edit opens Edit text on its words (stage 37, item 138: Save or Ctrl+Enter saves, Esc cancels);
     a text box's own words; in View a double-click opens it as before; an element's details in one form (its ID to its record, its pole, its
     size, New or Existing, its words), one Undo step.
   - The bypass (item 60): placed, one form asks both FDUs (FDU ID required, label, size, New or Existing); drawn as a bypass; its page shows
     both FDUs with their active ports (tap a port), the patch cords take the vacant ones; Undo; view only changes nothing.
   - No automatic re-layout (item 62): see its test's name.
   - Model space (item 78): see its test's name.
   - Labels never overlap (item 79): see its test's name.
   - Model space canvas and the grid of sheets (items 85, 83): see its test's name.
   - A port picked on the detailed drawing (item 82): see its test's name.
   - Terminations by buffer (item 81): see its test's name.
   - Cable ends on a side (item 63): a closure moved, its cables end in the middle of a side of each box and run square; a cable selected, its
     bar's Ends ▾ sets each end's side (Auto, Left, Right, Top, Bottom); a round end dragged to another side of its box ends there; Undo;
     the list of changes says it; view only changes nothing.
   - The drawing's menu (item 67): a right-click on an element: Add here ▸, Open, Edit details, Make new/existing, Delete (Remove), Show on the
     map; on the paper: Add here ▸ (an ODF or a text box placed at that point, a closure on the cable right-clicked); greyed with the reason
     (a dummy NAP off a cable, the map for a point placed here, everything that changes in view only); the keyboard (ContextMenu key, arrows,
     Esc); a long press on a phone.
   - Commands (item 69): the command line (modules/cmd/cmdline.js) on the drawing in Edit: MOVE (typed points), COPY (a new point with a new
     ID), ROTATE (in steps of 90°), ALIGN, ERASE, UNDO and REDO typed, each one Undo step; the drawing's ⋯ menu lists them; view only changes
     nothing.
   - Photos (item 68): an element's page (a closure, a cable) has a Photos row: Files adds pictures (kept in the app's photo store, the work
     keeping only references, one Undo step), Camera asks the camera; a tap shows one big (Previous / Next, Delete, Undo brings it back); the
     drawing's menu has Photos; not a picture: nothing added; the project's backup and its share carry them (only the changes: when the
     splicing was saved since) and another phone that takes the share has them; one deleted is swept from the store when the page closes;
     view only shows them and changes nothing. The pictures are made by the test (shapes on a canvas).
   - Box select (stage 32, item 91, Q1, Q2): a mouse drag on empty paper draws a box (left to right a solid blue window: what is wholly inside;
     right to left a dashed green crossing: what it touches too), Shift adds and takes off, never a fiber, a splice or a port on its own; the
     ones picked dragged as one, one Undo; MOVE's "Select objects:" takes W (two corners) and a box dragged; the middle button and Space + a
     drag move the sheet, Space alone repeats the last command. A phone: one finger pans; the Select box button, or a long press on empty
     paper then a drag, draws a box; a long press let go opens the drawing's menu.
   - Copy and the group (stage 32, items 95, 96, Q4, Q5): see the test's name.
   - Words in pieces and a connection's own line (stage 33, items 98, 102): see each test's name.
   - The panel's size (stage 33, item 100): see its test's name.
   - Arrange (stage 33, item 99): see its test's name.
   - The owner's 18th feedback (stage 34): words moved alone, their frame on them (item 106); the fibers' ranges on their sides (item 107, in
     the item 102 test); the Details cards alike (item 108); a reserve port's site ID and date (item 109, in the item 105 test); text
     highlight (item 110); picking, Hide and the command line (item 111); no ODF type words in its box (item 115): see each test's name.
   No page errors. */
/* (changed on purpose in Beta 8.2 / 2.46.2, the owner, 1 Jan 2027: "make it more cleanly and intuitively by design removing unnecessary text": the counts of an ODF's port states stand on the buttons of their brush, not in a line of their own) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
const OTHER = 'DEMO OTHER PROJECT';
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

/** The app with the made-up project (o.phone: 390 x 844, touch; o.meta: more of the project's meta), the splicing page open on it
    (o.other: another phone with a made-up project of its own, nothing open). */
async function openPage(o) {
  o = o || {};
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = F.build(); Object.assign(b.meta, o.meta || {});
  if (o.other) { b.recs = [{ ...b.recs[0], id: 'q1', project: OTHER }]; b.name = OTHER; b.meta = { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR' }; } // (another phone: a made-up project of its own)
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
  if (o.other) return { ctx, page, errors };
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the page\'s frame');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return { ctx, page, fr, errors };
}
const wait = (page, ms) => page.waitForTimeout(ms);
/** A click (a mouse) at a point of the drawing: sheet mm, y up. */
async function clickAt(page, fr, xy, opt) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  await page.mouse.click(fb.x + p.x, fb.y + p.y, opt || {}); await wait(page, 350);
}
/** A double-click at a point of the drawing ((stage 40, item 155) in View: it selects; one click only lights). */
async function dblAt(page, fr, xy) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  await page.mouse.dblclick(fb.x + p.x, fb.y + p.y); await wait(page, 350);
}
/** The middle of a part of the drawing (sheet mm, y up). */
const midOf = (fr, key) => fr.evaluate((k) => { const b = window.UIstage.boxOf(k); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null; }, key);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);
/** A click on a page's button even when it is an option of a closed drop-down (a row of chips shown as one). */
const jsClick = (fr, sel) => fr.evaluate((q) => document.querySelector(q).click(), sel);

test('one ODF (item 61): one tile; its dialog: site name, FDU ID, New or Existing, the size drop-down; the drawing follows; Undo; an old Homing ODF is an ODF', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); });
  await fr.click('#addBtn'); await wait(page, 250);
  const tiles = await S(fr, () => [...document.querySelectorAll('.poptx.popover.addpal .tile[data-place]')].map((b) => b.getAttribute('data-place') + ' ' + b.innerText.trim()));
  assert.deepEqual(tiles, ['clo Closure', 'dnap Dummy NAP', 'site ODF', 'cab Cable', 'byp Bypass', 'text Text'], 'one ODF tile, no Homing ODF');
  await fr.click('.poptx.popover [data-place="site"]'); await wait(page, 250);
  assert.match(await S(fr, () => document.getElementById('viewChip').innerText.replace(/\s+/g, ' ')), /Add ODF · tap where it goes/);
  await clickAt(page, fr, [330, 240]);
  const dlg = await S(fr, () => { const o = document.getElementById('ovl'); return { title: o.querySelector('h2').textContent, labels: [...o.querySelectorAll('label')].map((l) => l.childNodes[0].textContent.trim()), sizes: [...o.querySelectorAll('#pfSize option')].map((x) => +x.value), size: +document.getElementById('pfSize').value, st: document.getElementById('pfSt').value, fduPh: document.getElementById('pfFdu').placeholder, free: o.querySelectorAll('input[type="number"]').length }; });
  assert.deepEqual(dlg, { title: 'The ODF', labels: ['Site name', 'FDU ID', 'Size', 'Record status'], sizes: [0, 12, 24, 48, 72, 144, 288], size: 48, st: 'New', fduPh: 'SITE1_FDU_001', free: 0 }, 'its dialog: the size a drop-down, not free text');
  await fr.fill('#pfName', 'demo homing a'); await fr.fill('#pfFdu', 'DMA_FDU_009'); await fr.selectOption('#pfSize', '144'); await fr.selectOption('#pfSt', 'Existing');
  await fr.click('[data-pf="save"]'); await wait(page, 400);
  const id = await S(fr, () => window.AskPage.state.A.canvas.recs.find((r) => r.element === 'Site').id);
  const after = await S(fr, (i) => { const st = window.AskPage.state, p = st.ctx.B.ptBy[i], recs = st.A.canvas.recs; return { name: p.name, fdu: p.fdu, ports: p.ports, status: p.status, odf: recs.find((r) => r.id === i + 'o').boq.odf }; }, id);
  assert.deepEqual(after, { name: 'DEMO HOMING A', fdu: 'DMA_FDU_009', ports: 144, status: 'existing', odf: '144F' }, 'the FDU ID as typed, existing, 144 ports');
  // the FDU ID renamed later from its page (kept with the splicing: a point placed here)
  await S(fr, (i) => window.UI.openPanel('fdu:' + i), id); await wait(page, 300);
  assert.deepEqual(await S(fr, () => { const i = document.getElementById('renIn'); return [i.closest('.fd').querySelector('.fl').textContent, i.value]; }), ['FDU ID', 'DMA_FDU_009']); /* (stage 34, item 108: a box of its own) */
  await S(fr, () => window.UIenc.renAct('ask')); await fr.fill('#renIn', 'DMA_FDU_010'); await S(fr, () => window.UIenc.renAct('ok')); await wait(page, 300);
  assert.equal(await S(fr, (i) => window.AskPage.state.ctx.B.ptBy[i].fdu, id), 'DMA_FDU_010');
  await S(fr, () => window.UIcore.undo()); await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(await S(fr, (i) => { const p = window.AskPage.state.ctx.B.ptBy[i]; return [p.fdu, p.ports, p.status]; }, id), ['SITE1_FDU_001', 48, 'new'], 'Undo: as placed');
  // an old Homing ODF: placing it places an ODF
  await S(fr, () => window.UIenc.placeStart('home')); assert.equal(await S(fr, () => window.AskPage.state.place.kind), 'site');
  await S(fr, () => window.UIenc.placeEnd());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an old Homing ODF saved on the canvas (Beta 7.33) loads as an ODF', async () => {
  const old = { v: 2, A: { canvas: { recs: [{ id: 'cs1', element: 'Site', poleId: 'HOMING 1', status: 'Existing', siteKind: 'Tower', boq: {}, lat: 12.41, lon: 122.33, _odf: 'cs1o' }, { id: 'cs1o', element: 'ODF', poleId: 'FDU_001', status: 'Existing', boq: { odf: '72F' }, lat: 12.41, lon: 122.3301 }], runs: [] } }, D: {}, E: { sld: {}, det: {} }, title: {}, set: { stage: 'plan', tube: 'lowest' } };
  const { ctx, fr, errors } = await openPage({ meta: { splice2: Object.assign({ at: '2026-12-01T02:00:00.000Z', by: 'DEMO SURVEYOR', o: 'DEMO SURVEYOR', made: '2026-12-01T02:00:00.000Z' }, old) } });
  const p = await S(fr, () => { const st = window.AskPage.state, q = st.ctx.B.ptBy.cs1, m = (st.model.points || []).find((x) => x.id === 'cs1'); return { type: q && q.type, fdu: q && q.fdu, ports: q && q.ports, status: q && q.status, drawn: !!m }; });
  assert.deepEqual(p, { type: 'site', fdu: 'HOMING1_FDU_001', ports: 72, status: 'existing', drawn: true }, 'an ODF (a site and its FDU), 72 ports, existing');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('New or Existing (items 64, 65): on a survey closure (kept with the splicing, its record unchanged), on a survey cable (Existing main), on a cable placed here (its dialog); Undo', async () => {
  const { ctx, page, fr, errors } = await openPage();
  const rec = (id) => page.evaluate((i) => JSON.parse(JSON.stringify(window.__polecam.points.find((p) => p.id === i))), id);
  await S(fr, () => window.UI.openPanel('enc:d7tp20')); await wait(page, 300);
  const row = () => S(fr, () => { const r = document.querySelector('#pbody .strow'); return r ? { on: [...r.querySelectorAll('[aria-pressed="true"]')].map((b) => b.textContent), txt: r.innerText.replace(/\s+/g, ' ') } : null; });
  assert.deepEqual((await row()).on, ['New'], 'CL-0720: New, as its record');
  await jsClick(fr, '#pbody .strow [data-v="Existing"]'); await wait(page, 400);
  const r1 = await row(), st1 = await S(fr, () => ({ st: window.AskPage.state.A.st, b: window.AskPage.state.ctx.B.ptBy.d7tp20.status, m: window.AskPage.state.model.points.find((p) => p.id === 'd7tp20').status }));
  assert.deepEqual(r1.on, ['Existing']); assert.match(r1.txt, /kept with the splicing; its survey record says new/);
  assert.deepEqual(st1, { st: { d7tp20: 'Existing' }, b: 'existing', m: 'existing' }, 'existing on the drawings (A.st)');
  assert.equal((await rec('d7tp20')).boq.cloSt, 'New', 'its survey record unchanged');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(await S(fr, () => [window.AskPage.state.A.st || {}, window.AskPage.state.ctx.B.ptBy.d7tp20.status]), [{}, 'new'], 'Undo');
  // a survey cable: Existing main
  await S(fr, () => window.UI.openPanel('cab:d7f2')); await wait(page, 300);
  assert.deepEqual((await row()).on, ['New']);
  await jsClick(fr, '#pbody .strow [data-v="main"]'); await wait(page, 400);
  assert.deepEqual(await S(fr, () => [window.AskPage.state.A.cst, window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'd7f2').every((p) => p.status === 'existing' && p.main)]), [{ d7f2: { ex: true, main: true } }, true], 'existing, the main');
  assert.match((await row()).txt, /kept with the splicing; the route says new/);
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.cst || {}), {});
  // a cable placed here: its dialog (New, Existing, Existing main; its size; its ID)
  await S(fr, () => { window.UI.setMode('edit'); window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:d7site01'); window.UIenc.placeTap('sym:d7site02'); window.UIenc.placeTap('sym:d7site02'); }); await wait(page, 400);
  const dlg = await S(fr, () => ({ title: document.querySelector('#ovl h2').textContent, st: [...document.querySelectorAll('#cfSt option')].map((o) => o.value), at: window.AskPage.state.panel.at }));
  assert.deepEqual([dlg.title, dlg.st], ['The cable', ['new', 'ex', 'main']]); assert.match(dlg.at, /^cab:cv1$/);
  await fr.selectOption('#cfSt', 'main'); await fr.selectOption('#cfSize', '144'); await fr.fill('#cfCid', 'demo-x9'); await fr.click('[data-cf="save"]'); await wait(page, 400);
  const cvr = await S(fr, () => ({ R: window.AskPage.state.A.canvas.runs[0], cid: window.AskPage.state.A.cid.cv1, pc: window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'cv1').map((p) => [p.status, p.size, !!p.main]) }));
  assert.deepEqual([cvr.R.ex, cvr.R.main, cvr.R.size, cvr.cid, cvr.pc], [true, true, 144, 'DEMO-X9', [['existing', 144, true]]], 'its own record: existing main, 144C');
  assert.deepEqual((await row()).on, ['Existing main'], 'its page says so (editable later)');
  await jsClick(fr, '#pbody .strow [data-v="new"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => { const R = window.AskPage.state.A.canvas.runs[0]; return [R.ex, !!R.main, window.AskPage.state.A.cst || {}]; }), [false, false, {}], 'set new later: its own record, nothing kept apart');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Delete (item 66): a closure placed here deleted (the Delete key), a survey closure and a survey cable removed from the splicing details (its record unchanged, Bring back); Undo; view only changes nothing', async () => {
  const { ctx, page, fr, errors } = await openPage();
  const key = (k) => S(fr, (x) => document.dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })), k);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIenc.placeStart('clo'); const k = [...window.UIcore.out().boxes.keys()].find((x) => /^cab:d7f1~/.test(x)); window.UIenc.placeTap(k, [0, 0]); window.UI.closeOverlay(); });
  await wait(page, 300);
  const id = await S(fr, () => window.AskPage.state.A.canvas.recs[0].id);
  await S(fr, (i) => { window.AskPage.state.sel = ['sym:' + i]; window.UI.render(); }, id); await wait(page, 200);
  assert.equal(await S(fr, () => (document.querySelector('[data-a="del"]') || {}).textContent), 'Delete', 'the bar: Delete');
  await key('Delete'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => [(window.AskPage.state.A.canvas.recs || []).length, (window.AskPage.state.A.canvas.ins || []).length, window.AskPage.state.sel.length]), [0, 0, 0], 'deleted (it was on the cable: the cable as before)');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.equal(await S(fr, (i) => !!window.AskPage.state.ctx.B.ptBy[i], id), true, 'Undo brings it back');
  await S(fr, () => window.UIcore.undo()); await wait(page, 200);
  // a survey closure: Remove, asked first; (stage 38, item 146) from the plan too, or Only from the splicing (as before: its record unchanged)
  await S(fr, () => { window.AskPage.state.sel = ['sym:d7tp20']; window.UI.render(); }); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelector('[data-a="del"]').textContent), 'Remove');
  await fr.click('[data-a="del"]'); await wait(page, 250);
  assert.match(await S(fr, () => document.querySelector('#ovl .askdlg').innerText.replace(/\s+/g, ' ')), /Remove closure CL-0720 from the plan too\? .*Or remove it from the splicing details only \(the plan unchanged\)/);
  assert.equal(await S(fr, () => document.querySelector('#ovl [data-askalt]').textContent), 'Only from the splicing');
  await fr.click('[data-askalt]'); await wait(page, 400);
  /* (stage 37, item 141) the 24C's RUN starts on that pole and the 72C passes it: they meet there with no closure (a note, no FDU, no way through) */
  const h = await S(fr, () => ({ hide: window.AskPage.state.A.hide, type: window.UIcore.ptType('d7tp20'), off: Object.keys(window.AskPage.state.ctx.B.offBy || {}).filter((k) => /d7tp20/.test(k)), conns: window.AskPage.state.ctx.J.conns.length }));
  assert.deepEqual(h, { hide: { d7tp20: true }, type: 'meet', off: [], conns: 0 }, 'left out of the splicing details');
  await S(fr, () => window.UI.openPanel('meet:d7tp20')); await wait(page, 300);
  assert.match(await S(fr, () => document.getElementById('pbody').innerText.replace(/\s+/g, ' ')), /Its closure left out here .*left out of the splicing details .*Bring back/, 'its page: Bring back');
  assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'd7tp20').closureId), 'CL-0720', 'its survey record unchanged');
  await S(fr, () => window.UI.openPanel('home')); await wait(page, 300);
  assert.match(await S(fr, () => document.getElementById('pbody').innerText.replace(/\s+/g, ' ')), /REMOVED FROM THE SPLICING DETAILS 1 .*CL-0720 its survey record is unchanged Bring back/i);
  await fr.click('[data-cv="unhide"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => [window.AskPage.state.A.hide, !!window.AskPage.state.ctx.B.ptBy.d7tp20]), [{}, true], 'Bring back');
  // a survey cable from its page
  await S(fr, () => window.UI.openPanel('cab:d7f2')); await wait(page, 300);
  await fr.click('#pbody [data-xf="delcab"]'); await wait(page, 250); await fr.click('[data-askyes]'); await wait(page, 400);
  assert.deepEqual(await S(fr, () => [window.AskPage.state.A.hide, window.AskPage.state.ctx.B.pieces.some((p) => p.fid === 'd7f2'), window.AskPage.state.panel.at]), [{ d7f2: true }, false, 'home'], 'the 24C left out');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.hide), {}, 'Undo');
  // view only: nothing changes
  const a0 = await S(fr, () => JSON.stringify(window.AskPage.state.A));
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UIenc.delItems({ pts: ['d7tp20'], cabs: [], notes: [] }, { now: true }); });
  assert.equal(await S(fr, () => JSON.stringify(window.AskPage.state.A)), a0, 'view only: nothing removed');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Edit everything (item 70): a text edited where it is (double-click in Edit), a text box, View opens as before; the details form, one Undo step', async () => {
  const { ctx, page, fr, errors } = await openPage();
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const scr = async (xy) => { const p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy); return { x: fb.x + p.x, y: fb.y + p.y }; };
  const dbl = async (key) => { const m = await midOf(fr, key); assert.ok(m, key + ' drawn'); const p = await scr(m); await page.mouse.dblclick(p.x, p.y); await wait(page, 350); };
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIstage.zoomAt(2.2, ...(() => { const b = window.UIstage.boxOf('lbl:d7tp20'), sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - (b[1] + b[3]) / 2; const r = t.matrixTransform(m); return [r.x, r.y]; })()); });
  await wait(page, 200);
  await dbl('lbl:d7tp20:n'); /* ((stage 33, item 98) its name: a piece of its words) */
  const box = await S(fr, () => { const t = document.querySelector('#geTxt textarea'); return t ? t.value : null; });
  assert.ok(box && /CL-0720/.test(box), 'the box opens on its words: ' + box);
  await fr.fill('#geTxt textarea', 'CL-0720\ndemo words'); await fr.press('#geTxt textarea', 'Control+Enter'); await wait(page, 350);
  const said = await S(fr, () => ({ e: window.AskPage.state.E.sld['lbl:d7tp20:n'], drawn: window.UIcore.out().prims.filter((p) => p.part === 'lbl:d7tp20:n' && p.k === 'tx').map((p) => p.s), open: window.GeTxt.isOpen(document) }));
  assert.deepEqual(said.e.text, ['CL-0720', 'DEMO WORDS']); assert.ok(said.drawn.includes('DEMO WORDS'), 'drawn as typed'); assert.equal(said.open, false);
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.equal(await S(fr, () => (window.AskPage.state.E.sld['lbl:d7tp20:n'] || {}).text), undefined, 'Undo');
  // Esc cancels
  await dbl('lbl:d7tp20:n'); await fr.fill('#geTxt textarea', 'NOT KEPT'); await fr.press('#geTxt textarea', 'Escape'); await wait(page, 250);
  assert.deepEqual(await S(fr, () => [window.GeTxt.isOpen(document), (window.AskPage.state.E.sld['lbl:d7tp20:n'] || {}).text, window.AskPage.state.undo.length]), [false, undefined, 0], 'Esc: nothing changed');
  // a text box of yours: its words (A.texts), saved by Save (a tap on the shade round it does nothing)
  await S(fr, () => window.UIcore.change('text box added', () => { window.AskPage.state.A.texts = [{ id: 't1', s: 'DEMO NOTE' }]; }));
  await S(fr, () => window.UIstage.showPart('note:t1', 220)); await wait(page, 300); await dbl('note:t1');
  await fr.fill('#geTxt textarea', 'demo note two'); await page.mouse.click(fb.x + 4, fb.y + 300); await wait(page, 300);
  const tAt0 = await S(fr, () => window.AskPage.state.A.texts[0].at); assert.ok(Array.isArray(tAt0) && tAt0.length === 2, '(beta 7.57, E15) its own place, given as it was added: ' + JSON.stringify(tAt0));
  assert.deepEqual(await S(fr, () => [window.GeTxt.isOpen(document), window.AskPage.state.A.texts]), [true, [{ id: 't1', s: 'DEMO NOTE', at: tAt0 }]], 'a tap on the shade: still open, nothing kept');
  await fr.click('#gtYes'); await wait(page, 400);
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.texts), [{ id: 't1', s: 'DEMO NOTE TWO', at: tAt0 }], 'Save saves (its place as it was)');
  // View: a double-click selects it ((stage 40, item 155)); a double-click on what is selected opens what it belongs to (its page), no box
  await S(fr, () => { window.UI.setMode('view'); window.UIstage.showPart('lbl:d7tp20:r', 220); }); await wait(page, 200); await dbl('lbl:d7tp20:r');
  assert.deepEqual(await S(fr, () => [window.GeTxt.isOpen(document), window.AskPage.state.sel]), [false, ['lbl:d7tp20:r']], 'View: a double-click selects it');
  await wait(page, 600); await dbl('lbl:d7tp20:r');
  assert.deepEqual(await S(fr, () => [window.GeTxt.isOpen(document), window.AskPage.state.panel.at]), [false, 'enc:d7tp20'], 'View: its page');
  // the details form: its ID (to its record), its pole, its size, Existing, its words: one change, one Undo
  await fr.click('#elMore'); await fr.click('.elmenu [data-ed="det"]'); await wait(page, 250); /* (stage 33, item 101: ⋯ › Edit all details) */
  const form = await S(fr, () => { const o = document.getElementById('ovl'); return { title: o.querySelector('h2').textContent, id: document.getElementById('dfId').value, pole: document.getElementById('dfPole').value, size: document.getElementById('dfSize').value, st: document.getElementById('dfSt').value, w: !!document.getElementById('dfW') }; });
  assert.deepEqual(form, { title: 'The closure · CL-0720', id: 'CL-0720', pole: 'TP-0720', size: '72', st: 'New', w: true });
  const n0 = await S(fr, () => window.AskPage.state.undo.length);
  await fr.fill('#dfId', 'cl-0799'); await fr.fill('#dfPole', 'tp-0720a'); await fr.selectOption('#dfSize', '144'); await fr.selectOption('#dfSt', 'Existing'); await fr.fill('#dfW', 'CL-0799\nON TP-0720A');
  await fr.click('[data-df="save"]'); await wait(page, 900);
  const after1 = await S(fr, () => { const s = window.AskPage.state; return { n: s.undo.length, st: s.A.st, rec: s.D.rec, name: window.UIcore.ptName('d7tp20'), size: window.UIenc.sizeOf('d7tp20'), ex: window.UIcore.ptSt('d7tp20'), w: s.E.sld['lbl:d7tp20'].text }; });
  assert.equal(after1.n, n0 + 1, 'one Undo step');
  assert.deepEqual([after1.name, after1.size, after1.ex, after1.st, after1.rec.d7tp20, after1.w], ['CL-0799', 144, 'existing', { d7tp20: 'Existing' }, { poleId: 'TP-0720A' }, ['CL-0799', 'ON TP-0720A']]);
  assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'd7tp20').closureId), 'CL-0799', 'its ID on its record (setEnclosure)');
  await S(fr, () => window.UIcore.undo()); await wait(page, 900);
  const back = await S(fr, () => { const s = window.AskPage.state; return [window.UIcore.ptName('d7tp20'), window.UIenc.sizeOf('d7tp20'), window.UIcore.ptSt('d7tp20'), s.A.st || {}, s.D.rec || {}, (s.E.sld['lbl:d7tp20'] || {}).text]; });
  assert.deepEqual(back, ['CL-0720', 72, 'new', {}, {}, undefined], 'Undo: all of it');
  assert.equal(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'd7tp20').closureId), 'CL-0720', 'its record back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the bypass (item 60): placed, its form asks both FDUs (FDU ID required); drawn as a bypass; its page: both FDUs, their active ports; cords take the vacant ones; Undo', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIenc.placeStart('byp'); window.UIenc.placeTap(null, [300, 120]); });
  await wait(page, 400);
  const f0 = await S(fr, () => ({ title: document.querySelector('#ovl h2').textContent, legends: [...document.querySelectorAll('#ovl legend')].map((l) => l.childNodes[0].textContent.trim()), ids: [document.getElementById('bfId0').value, document.getElementById('bfId1').value], sizes: [...document.querySelectorAll('#bfSz0 option')].map((o) => +o.value) }));
  assert.deepEqual(f0, { title: 'The bypass', legends: ['FDU A', 'FDU B'], ids: ['BYPASS1_FDU_001', 'BYPASS1_FDU_002'], sizes: [0, 12, 24, 48, 72, 144, 288] });
  await fr.fill('#bfId1', ''); await fr.click('[data-bf="save"]'); await wait(page, 200);
  assert.deepEqual(await S(fr, () => [document.getElementById('bfErr').hidden, document.getElementById('bfErr').textContent, !document.getElementById('ovl').hidden]), [false, 'FDU B needs its FDU ID.', true], 'FDU ID required');
  await fr.fill('#bfId0', 'dmoby_fdu_011'); await fr.fill('#bfLb0', 'rack 1'); await fr.selectOption('#bfSz0', '48');
  await fr.fill('#bfId1', 'DMOBY_FDU_012'); await fr.selectOption('#bfSz1', '24'); await fr.selectOption('#bfSt1', 'New');
  const n0 = await S(fr, () => window.AskPage.state.undo.length);
  await fr.click('[data-bf="save"]'); await wait(page, 400);
  const rec = await S(fr, () => window.AskPage.state.A.canvas.recs.filter((r) => /^cb1/.test(r.id)).map((r) => [r.id, r.fduId || '', r.fduLabel || '', (r.boq || {}).odf || '', r.status]));
  assert.deepEqual(rec, [['cb1', '', '', '', 'Existing'], ['cb1a', 'DMOBY_FDU_011', 'RACK 1', '48F', 'Existing'], ['cb1b', 'DMOBY_FDU_012', '', '24F', 'New']]);
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), n0 + 1, 'one step');
  // drawn as a bypass (no cable yet): the model's point is a bypass, not an ODF
  assert.deepEqual(await S(fr, () => { const p = window.AskPage.state.model.points.find((q) => q.id === 'cb1'); return [p.type, !!p.bypass]; }), ['closure', true]);
  // two cables (made up), then its page: both FDUs, active ports by a tap; the cords take the vacant ones
  await S(fr, () => { const C = window.UIcore, St = window.AskPage.state; C.change('demo cables', () => { const c = Object.assign({}, St.A.canvas); c.runs = (c.runs || []).concat([{ fid: 'cv1', n: 50, size: 24, ex: false, path: ['d7tp12', 'cb1'], len: 300 }, { fid: 'cv2', n: 51, size: 24, ex: false, path: ['cb1', 'd7site02'], len: 300 }]); St.A.canvas = c; }); window.UI.openPanel('enc:cb1'); });
  await wait(page, 400);
  const cards = await S(fr, () => [...document.querySelectorAll('#pbody .bycard')].map((c) => c.querySelector('.byhd').innerText.replace(/\s+/g, ' ').trim() + ' | ' + c.querySelector('.bysz').innerText.replace(/\s+/g, ' ').trim()));
  assert.deepEqual(cards, ['FDU A ODF1 DMOBY_FDU_011 RACK 1 Existing | 48 ports · active: to be confirmed · vacant: to be confirmed', 'FDU B ODF2 DMOBY_FDU_012 New | 24 ports · active: none · vacant: P1-24']);
  await jsClick(fr, '#pbody [data-by="lrow"][data-k="cb1a"][data-v="1-12"]'); await wait(page, 300);
  await fr.click('#pbody [data-by="lport"][data-k="cb1a"][data-v="13"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.blive), { cb1a: '1-13' });
  assert.match(await S(fr, () => document.querySelector('#pbody .bycard .bysz').innerText), /active: P1-13 · vacant: P14-48/);
  await S(fr, () => window.UIbyp.act('next')); await wait(page, 300);
  const cord = await S(fr, () => (window.AskPage.state.A.spl.cb1.joins || []).map((j) => [j.a.f, j.b.f]));
  assert.deepEqual(cord, [[14, 1]], 'Next free: P14 (P1-13 active)');
  const sld = await S(fr, () => window.UIcore.out('sld').prims.filter((p) => p.k === 'tx').map((p) => p.s).join(' | '));
  assert.match(sld, /ODF1: DMOBY_FDU_011 \(RACK 1\)/); assert.match(sld, /CAPACITY: 48 · ACTIVE: P1-13 · VACANT: P14-48/);
  // a port with a cord is not made active
  await fr.click('#pbody [data-by="lport"][data-k="cb1a"][data-v="14"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.blive), { cb1a: '1-13' }, 'P14 has a cord');
  // Edit FDUs from its page, Undo
  await fr.click('#elMore'); await fr.click('.elmenu [data-by="fedit"]'); await wait(page, 250); /* (⋯ › Edit FDUs) */
  assert.equal(await S(fr, () => document.getElementById('bfLb0').value), 'RACK 1');
  await fr.fill('#bfLb0', ''); await fr.click('[data-bf="save"]'); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.A.canvas.recs.find((r) => r.id === 'cb1a').fduLabel), undefined);
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.A.canvas.recs.find((r) => r.id === 'cb1a').fduLabel), 'RACK 1', 'Undo');
  // view only: nothing changes
  const a0 = await S(fr, () => JSON.stringify(window.AskPage.state.A));
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UI.render(); }); await wait(page, 200);
  await S(fr, () => document.querySelector('#pbody [data-by="lport"][data-k="cb1a"][data-v="20"]').click()); await wait(page, 200);
  assert.equal(await S(fr, () => JSON.stringify(window.AskPage.state.A)), a0, 'view only');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('joined as found (item 59): a fiber in use tapped, then the fiber it is joined to: existing joins crossing, no splice counted, said AS FOUND; Straight again (a join, the whole cable); Undo; a leg on it warned; view only', async () => {
  const { ctx, page, fr, errors } = await openPage();
  // answered (made up): the small cell to PINEWOOD, 2 fibers; the live ports at the two homings: F1-12 in use along the existing main
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('answers', () => { Object.assign(St.A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, tubes: { d7f1: [1, 3] } }); St.A.live = Object.assign({}, St.A.live, { d7site01: '1-12,25-30', d7site02: '1-8' }); }); });
  await S(fr, () => { window.UI.setView('sld'); window.UI.openPanel('enc:d7tp12'); }); await wait(page, 400);
  const [L, R] = await S(fr, () => [window.AskPage.state.cx.A, window.AskPage.state.cx.B]);
  assert.deepEqual([L, R].slice().sort(), ['d7f1~d7site01~d7tp12', 'd7f1~d7tp12~d7tp20'], 'the main\'s two ends open');
  // the Blue buffer (F1-12, all in use) opened on both sides
  await S(fr, (ks) => { const St = window.AskPage.state; ks.forEach((k) => { St.splOpen['d7tp12|' + k] = { 1: 1, 2: 1 }; }); window.UIpanel.renderPanel(); }, [L, R]); await wait(page, 250);
  const dot = (k, f) => `#splSvg [data-cx="dot"][data-k="${k}"][data-f="${f}"] circle`;
  const tapDot = async (k, f) => { await fr.click(dot(k, f), { force: true }); await wait(page, 300); };
  const n0 = await S(fr, () => window.AskPage.state.undo.length);
  await tapDot(L, 2); assert.match(await S(fr, () => document.getElementById('toast').textContent), /in use: tap the fiber it is joined to/);
  await tapDot(R, 3); await tapDot(L, 3); await tapDot(R, 5); await tapDot(L, 4); await tapDot(R, 9);
  const asf = await S(fr, () => (window.AskPage.state.A.asf || {}).d7tp12.map((j) => [j.a.f, j.b.f]));
  assert.deepEqual(asf, [[2, 3], [3, 5], [4, 9]]); assert.equal(await S(fr, () => window.AskPage.state.undo.length), n0 + 3, 'a step each');
  assert.equal(await S(fr, () => document.querySelectorAll('#splSvg .jfound').length), 3, 'three lines, crossing');
  assert.match(await S(fr, () => document.getElementById('cxCount').textContent), /^0 of /, 'no splice of this work');
  assert.match(await S(fr, () => document.getElementById('foundBtn').innerText), /Joined as found[^]*3 joins/);
  await jsClick(fr, '#foundBtn'); await wait(page, 250);
  assert.match(await S(fr, () => document.querySelector('#pbody .srow.fnd').innerText), /F2→F3, F3→F5, F4→F9/);
  assert.match(await S(fr, (k) => document.querySelector(`#splSvg [data-cx="dot"][data-k="${k}"][data-f="2"]`).textContent, R), /F2 OR · cut, free/, 'right F2: cut there now');
  assert.match(await S(fr, () => window.UIcore.out('sld').prims.filter((p) => p.k === 'tx').map((p) => p.s).join(' | ')), /AS FOUND F2→F3, F3→F5, F4→F9/);
  assert.deepEqual(await S(fr, () => window.AskPage.state.ctx.J.conf.filter((q) => q.at === 'd7tp12').length), 0);
  // Undo, Redo
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.A.asf.d7tp12.length), 2);
  await S(fr, () => window.UIcore.redo()); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.A.asf.d7tp12.length), 3);
  // a join tapped: Straight again
  await fr.click('#splSvg .jfound .jfu', { force: true }); await wait(page, 300);
  assert.match(await S(fr, () => document.querySelector('.selbar.fnd').innerText), /Joined as found/);
  await fr.click('.selbar.fnd [data-cx="fstr"]'); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.A.asf.d7tp12.length), 2);
  // a join found on a fiber this work's connection uses: warned; the connection moves to free fibers
  const c0 = await S(fr, (k) => window.AskPage.state.ctx.J.conns[0].pieces.find((p) => p.k === k).list, R);
  assert.deepEqual(c0, [13, 14]);
  await tapDot(L, 6); await tapDot(R, 13);
  assert.match(await S(fr, () => document.getElementById('toast').textContent), /Careful: F13 of .+ \(Connection 1\)/);
  assert.ok(!(await S(fr, (k) => window.AskPage.state.ctx.J.conns[0].pieces.find((p) => p.k === k).list, R)).includes(13), 'moved off F13');
  // Straight again: the whole cable
  await jsClick(fr, '#pbody [data-cx="fall"]'); await wait(page, 300);
  assert.equal(await S(fr, () => (window.AskPage.state.A.asf || {}).d7tp12), undefined);
  // view only: nothing changes
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  const a0 = await S(fr, () => JSON.stringify(window.AskPage.state.A));
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UI.render(); }); await wait(page, 200);
  await tapDot(L, 7); await tapDot(R, 8);
  assert.equal(await S(fr, () => JSON.stringify(window.AskPage.state.A)), a0, 'view only');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('no automatic re-layout (item 62): an ODF and a cable added move nothing already there (the sheet kept); smart guides snap a drag; Align (same row, space across); Fit to the sheet; Undo', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const cen = () => S(fr, () => { const O = window.UIcore.out('sld'), r = {}; O.boxes.forEach((e, k) => { if (/^sym:/.test(k)) r[k] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; }); return r; });
  const moved = (a, b) => Object.keys(a).filter((k) => b[k] && Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) > 0.05);
  const c0 = await cen(), u0 = await S(fr, () => window.AskPage.state.undo.length);
  await S(fr, () => { window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [330, 120]); window.UI.closeOverlay(); }); await wait(page, 400);
  const c1 = await cen(); assert.deepEqual(moved(c0, c1), [], 'an ODF placed: nothing moved');
  assert.ok(await S(fr, () => window.AskPage.state.E.sld['@pin'].s > 0), 'the sheet kept as it was');
  await S(fr, () => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:d7site02'); window.UIenc.placeTap('sym:cs1'); window.UIenc.placeTap('sym:cs1'); window.UI.closeOverlay(); }); await wait(page, 500);
  const c2 = await cen(); assert.deepEqual(moved(c1, c2), [], 'a cable added: nothing moved, the ODF placed stays where it was placed');
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 2, 'a step each');
  // smart guides: RIVERSIDE dragged near CL-0712's centre line snaps to it (a guide drawn while dragging)
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const scr = (xy) => S(fr, (q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); }); await wait(page, 200);
  const a = await scr(c2['sym:d7site02']), t = await scr(c2['sym:d7tp12']);
  await page.mouse.move(fb.x + a.x, fb.y + a.y); await page.mouse.down(); await page.mouse.move(fb.x + a.x + 10, fb.y + a.y - 10, { steps: 3 });
  await page.mouse.move(fb.x + t.x + 1, fb.y + a.y - 30, { steps: 6 }); await wait(page, 100);
  assert.ok(await S(fr, () => document.querySelectorAll('#guideL .guide').length >= 1), 'a guide while dragging');
  await page.mouse.up(); await wait(page, 500);
  const c3 = await cen(); assert.ok(Math.abs(c3['sym:d7site02'][0] - c3['sym:d7tp12'][0]) < 0.05, 'snapped: one above the other');
  // Align: same row (as the first selected), then space across (3)
  await S(fr, () => { window.AskPage.state.sel = ['sym:d7tp12', 'sym:d7site02']; window.UI.render(); window.UItb.align('h'); }); await wait(page, 400);
  const c4 = await cen(); assert.ok(Math.abs(c4['sym:d7site02'][1] - c4['sym:d7tp12'][1]) < 0.05, 'same row'); assert.ok(Math.abs(c4['sym:d7tp12'][1] - c3['sym:d7tp12'][1]) < 0.05, 'the first stays');
  await S(fr, () => { window.AskPage.state.sel = ['sym:d7site01', 'sym:d7tp12', 'sym:d7tp20']; window.UI.render(); window.UItb.align('sx'); }); await wait(page, 400);
  const c5 = await cen(), xs = ['sym:d7site01', 'sym:d7tp12', 'sym:d7tp20'].map((k) => c5[k][0]).sort((p, q) => p - q);
  assert.ok(Math.abs((xs[1] - xs[0]) - (xs[2] - xs[1])) < 0.05, 'equal spacing');
  // Fit to the sheet: fitted again (the pin let go), one step; Undo brings it back
  await S(fr, () => window.UItb.tbAct('fit')); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.E.sld['@pin']), undefined);
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.ok(await S(fr, () => !!window.AskPage.state.E.sld['@pin']));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('cable ends on a side (item 63): a closure moved, its cables square from the middle of a side; Ends ▾ sets an end\'s side; a round end dragged to another side; Undo; view only', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const line = (k) => S(fr, (key) => { const p = window.UIcore.out('sld').prims.filter((q) => q.part === key && q.k === 'pl')[0]; return p ? { pts: p.pts, sides: p.sides || null } : null; }, k);
  const key = await S(fr, () => (window.UIcore.out('sld').prims.filter((q) => q.k === 'pl' && /^cab:.*~d7tp12~d7tp20$/.test(q.part || ''))[0] || {}).part);
  assert.ok(key, 'the cable between CL-0712 and CL-0720');
  const l0 = await line(key); assert.equal(l0.pts.length, 2);
  // CL-0720 moved down: the cable ends in the middle of a side of its box, square
  await S(fr, () => { const C = window.UIcore, S0 = C.ST; C.change('moved', () => { S0.E.sld = Object.assign({}, S0.E.sld); S0.E.sld['sym:d7tp20'] = { dx: 6, dy: -40 }; }, { quiet: true }); }); await wait(page, 300);
  const l1 = await line(key); assert.ok(l1.pts.length >= 3, 'bent: ' + JSON.stringify(l1.pts)); assert.equal(l1.sides.d7tp20, 'L');
  assert.ok(l1.pts.every((q, i) => !i || Math.abs(q[0] - l1.pts[i - 1][0]) < 1e-6 || Math.abs(q[1] - l1.pts[i - 1][1]) < 1e-6), 'square');
  // selected: Ends ▾ in its bar, Auto (left) pressed for CL-0720; Top chosen
  await S(fr, (k) => { const S0 = window.AskPage.state; S0.sel = [k]; window.UI.render(); }, key); await wait(page, 200);
  assert.ok(await S(fr, () => !!document.querySelector('#tb [data-a="ends"]')), 'Ends ▾ in the bar');
  await S(fr, () => document.querySelector('#tb [data-a="ends"]').click()); await wait(page, 200);
  const pal = await S(fr, () => [].map.call(document.querySelectorAll('#tb .pal.ends .endrow'), (r) => r.querySelector('b').textContent + ': ' + r.querySelector('[aria-pressed="true"]').textContent));
  assert.deepEqual(pal, ['End at Closure CL-0712: Auto (right)', 'End at Closure CL-0720: Auto (left)']);
  const u0 = await S(fr, () => window.AskPage.state.undo.length);
  await S(fr, () => document.querySelector('#tb .pal.ends [data-v="d7tp20|T"]').click()); await wait(page, 300);
  assert.deepEqual(await S(fr, (k) => window.AskPage.state.E.sld[k], key), { at: { d7tp20: 'T' } });
  assert.equal((await line(key)).sides.d7tp20, 'T'); assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 1, 'one step');
  assert.ok(await S(fr, () => document.querySelector('#tb .pal.ends [data-v="d7tp20|T"]').getAttribute('aria-pressed') === 'true'), 'the palette stays open, Top pressed');
  // a round end dragged to the right side of CL-0720's box: it ends there
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await S(fr, () => { window.AskPage.state.pal = ''; window.UI.render(); }); await wait(page, 200);
  const hs = await S(fr, () => [].map.call(document.querySelectorAll('#selL .hdl.cend'), (e) => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }));
  assert.equal(hs.length, 2, 'a round handle at each end');
  const tg = await S(fr, () => { const b = window.UIstage.boxOf('sym:d7tp20'), sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = b[2] + 1.5; t.y = 297 - (b[1] + b[3]) / 2; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; });
  const near = await S(fr, () => { const b = window.UIstage.boxOf('sym:d7tp20'), sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - b[3]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; });
  const h = hs.slice().sort((p, q) => Math.hypot(p.x - near.x, p.y - near.y) - Math.hypot(q.x - near.x, q.y - near.y))[0];
  await page.mouse.move(fb.x + h.x, fb.y + h.y); await page.mouse.down(); await page.mouse.move(fb.x + (h.x + tg.x) / 2, fb.y + (h.y + tg.y) / 2, { steps: 3 }); await page.mouse.move(fb.x + tg.x, fb.y + tg.y, { steps: 4 }); await wait(page, 100);
  assert.ok(await S(fr, () => !!document.querySelector('#guideL .guide.side')), 'the side it will end on, shown while dragging');
  await page.mouse.up(); await wait(page, 400);
  assert.deepEqual(await S(fr, (k) => window.AskPage.state.E.sld[k], key), { at: { d7tp20: 'R' } }); assert.equal((await line(key)).sides.d7tp20, 'R');
  // the list of changes says it; Undo twice: Top, then Auto
  assert.match(await S(fr, () => { window.UItb.openChanges(); const t = document.querySelector('.dlg').textContent; window.UI.closeOverlay(); return t; }), /Cable ends[\s\S]*ends: Closure CL-0720 right/);
  await S(fr, () => window.UIcore.undo()); await wait(page, 200); assert.equal((await line(key)).sides.d7tp20, 'T');
  await S(fr, () => window.UIcore.undo()); await wait(page, 200); assert.equal((await line(key)).sides.d7tp20, 'L');
  // view only: no handles, setting a side changes nothing
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UI.render(); }); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('#selL .hdl.cend').length), 0);
  await S(fr, (k) => window.UItb.setEnd(k, 'd7tp20', 'B'), key); await wait(page, 200);
  assert.equal((await line(key)).sides.d7tp20, 'L');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the drawing\'s menu (item 67): right-click an element or the paper; Add here places at that point; Open, Edit details, Make existing, Delete, Show on the map; greyed with the reason; keyboard; view only', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const scr = (xy) => S(fr, (q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  const mid = (k) => S(fr, (key) => { const b = window.UIstage.boxOf(key); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null; }, k);
  const rclick = async (xy) => { const p = await scr(xy); await page.mouse.click(fb.x + p.x, fb.y + p.y, { button: 'right' }); await wait(page, 250); };
  const items = (sel) => S(fr, (q) => [].map.call(document.querySelectorAll(q + ' .cmi'), (b) => b.querySelector('.cmt').textContent.replace('▸', '') + (b.getAttribute('aria-disabled') ? ' (' + b.title + ')' : '')), sel || '#ctxm');
  const pick = (sel) => S(fr, (q) => document.querySelector(q).click(), sel);
  // an element: its menu, it selected; Make existing (one step; Undo)
  await rclick(await mid('sym:d7tp20'));
  assert.deepEqual(await items(), ['Add here', 'Open', 'Edit details', 'Photos', 'Make existing', 'Copy', 'Hide', 'Remove', 'Show on the map', 'Show on the Drawing']); // ((item 68) Photos; (item 71) the Drawing; (stage 32, item 95) Copy; (stage 34, item 111) Hide)
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel), ['sym:d7tp20']);
  await pick('#ctxm [data-cm="st"]'); await wait(page, 300);
  assert.equal(await S(fr, () => window.UIcore.ptSt('d7tp20')), 'existing'); assert.equal(await S(fr, () => !!document.getElementById('ctxm')), false, 'closed');
  await S(fr, () => window.UIcore.undo()); await wait(page, 200); assert.equal(await S(fr, () => window.UIcore.ptSt('d7tp20')), 'new');
  // Open: its splicing; Edit details: its form
  await rclick(await mid('sym:d7tp20')); await pick('#ctxm [data-cm="open"]'); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'enc:d7tp20');
  await rclick(await mid('sym:d7tp20')); await pick('#ctxm [data-cm="det"]'); await wait(page, 300);
  assert.ok(await S(fr, () => !!document.getElementById('dfId') || !!document.getElementById('dfPole')), 'its details form'); await S(fr, () => window.UI.closeOverlay());
  // the keyboard: the ContextMenu key on what is selected; the arrows; Esc closes
  await S(fr, () => { window.AskPage.state.sel = ['sym:d7tp12']; window.UI.render(); document.activeElement.blur(); }); await wait(page, 150);
  await page.keyboard.press('ContextMenu'); await wait(page, 200);
  assert.match(await S(fr, () => document.querySelector('#ctxm .cmh').textContent), /CL-0712/);
  const f0 = await S(fr, () => document.activeElement.getAttribute('data-cm')); await page.keyboard.press('ArrowDown'); assert.notEqual(await S(fr, () => document.activeElement.getAttribute('data-cm')), f0, 'the arrows move');
  await page.keyboard.press('Escape'); await wait(page, 100); assert.equal(await S(fr, () => !!document.getElementById('ctxm')), false);
  // the paper: Add here only; a dummy NAP greyed (off a cable); an ODF placed where right-clicked, its words with it
  const B = await S(fr, () => window.UIstage.boxOf('sym:d7tp20')), at = [B[0] + 30, B[1] - 30];
  await rclick(at); assert.deepEqual(await items(), ['Add here']);
  await pick('#ctxm .cmi.hassub'); await wait(page, 150);
  const sub = await items('.ctxm.sub'); assert.equal(sub.length, 6); assert.match(sub[1], /^Dummy NAP \(Right-click \(or long-press\) a cable/); assert.equal(sub[0], 'ODF');
  await pick('.ctxm.sub [data-v="site"]'); await wait(page, 400); await S(fr, () => window.UI.closeOverlay()); await wait(page, 200);
  const od = await mid('sym:cs1'); assert.ok(Math.hypot(od[0] - at[0], od[1] - at[1]) < 1.5, 'placed where right-clicked: ' + od + ' / ' + at);
  const lb = await mid('lbl:cs1'); assert.ok(lb && Math.hypot(lb[0] - od[0], lb[1] - od[1]) < 15, 'its name with it');
  // a point placed here: Show on the map greyed with the reason; Delete deletes it
  await rclick(od); const it2 = await items(); assert.match(it2.find((x) => /^Show on the map/.test(x)), /^Show on the map \(Only on the splicing details: it was added here, not on the plan\)/); assert.ok(it2.includes('Delete') && it2.includes('Photos')); // ((item 68) Photos too)
  await pick('#ctxm [data-cm="del"]'); await wait(page, 400); assert.equal(await mid('sym:cs1'), null, 'deleted');
  // a cable: Add here ▸ Closure, on it
  const ck = await S(fr, () => (window.UIcore.out('sld').prims.filter((q) => q.k === 'pl' && /^cab:.*~d7tp12~d7tp20$/.test(q.part || ''))[0] || {}).part);
  const cl = await S(fr, (k) => { const p = window.UIcore.out('sld').prims.filter((q) => q.part === k && q.k === 'pl')[0]; return [(p.pts[0][0] + p.pts[1][0]) / 2, p.pts[0][1]]; }, ck);
  const n0 = await S(fr, () => window.AskPage.state.ctx.B.points.length);
  await rclick(cl); assert.match(await S(fr, () => document.querySelector('#ctxm .cmh').textContent), /^Cable/);
  await pick('#ctxm .cmi.hassub'); await wait(page, 150); assert.equal((await items('.ctxm.sub'))[2], 'Closure');
  await pick('.ctxm.sub [data-v="clo"]'); await wait(page, 400); await S(fr, () => window.UI.closeOverlay()); await wait(page, 200);
  assert.equal(await S(fr, () => window.AskPage.state.ctx.B.points.length), n0 + 1, 'a closure on the cable');
  // a text box here
  const tAt = [B[0] - 40, B[1] - 45]; await rclick(tAt); await pick('#ctxm .cmi.hassub'); await wait(page, 150); await pick('.ctxm.sub [data-v="text"]'); await wait(page, 200);
  await S(fr, () => { document.getElementById('cvTxt').value = 'MADE-UP NOTE'; document.querySelector('[data-cvf="add"]').click(); }); await wait(page, 400);
  const nk = await S(fr, () => 'note:' + (window.AskPage.state.A.texts || []).slice(-1)[0].id), nm = await mid(nk); assert.ok(Math.hypot(nm[0] - tAt[0], nm[1] - tAt[1]) < 1.5, 'the text box where asked');
  // view only: what changes is greyed with the reason, Open is not
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UI.render(); }); await wait(page, 200);
  await rclick(await mid('sym:d7tp20')); const it3 = await items();
  ['Add here', 'Edit details', 'Photos', 'Make existing', 'Copy', 'Hide', 'Remove'].forEach((w, i) => assert.equal(it3[[0, 2, 3, 4, 5, 6, 7][i]], w + ' (View only: nothing is changed here)')); // ((item 68) Photos: none yet, none added in view only; (stage 32) Copy)
  assert.equal(it3[1], 'Open');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the drawing\'s menu on a phone (item 67): a long press on an element opens it there', async () => {
  const { ctx, page, fr, errors } = await openPage({ phone: true });
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.sheetTo('peek'); const S0 = window.AskPage.state, B = window.UIstage.boxOf('sym:d7site02'); S0.vb.sld = { x: B[0] - 40, y: 297 - B[3] - 40, w: 100, h: 300 }; window.UIstage.applyVB(); }); await wait(page, 300);
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await S(fr, () => { const b = window.UIstage.boxOf('sym:d7site02'), sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = (b[0] + b[2]) / 2; t.y = 297 - (b[1] + b[3]) / 2; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: fb.x + p.x, y: fb.y + p.y }] }); await wait(page, 750);
  assert.ok(await S(fr, () => !!document.getElementById('ctxm')), 'open while still pressed');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(page, 300);
  assert.match(await S(fr, () => document.querySelector('#ctxm .cmh').textContent), /RIVERSIDE/);
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel), ['sym:d7site02']);
  // a short tap elsewhere closes it, nothing else happens
  await page.touchscreen.tap(fb.x + 30, fb.y + 300); await wait(page, 300);
  assert.equal(await S(fr, () => !!document.getElementById('ctxm')), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('commands (item 69): the command line on the drawing in Edit: MOVE, COPY (a new ID), ROTATE (90° steps), ALIGN, ERASE, UNDO, REDO, one Undo step each; the list; view only', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const mid = (k) => S(fr, (key) => { const b = window.UIstage.boxOf(key); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null; }, k);
  const sel = (keys) => S(fr, (ks) => { const S0 = window.AskPage.state; S0.sel = ks; window.UI.render(); if (document.activeElement) document.activeElement.blur(); }, keys);
  const st = () => S(fr, () => window.UIcmd.ctl().state());
  const type = async (t) => { await page.keyboard.type(t); await page.keyboard.press('Enter'); await wait(page, 150); };
  const undoN = () => S(fr, () => window.AskPage.state.undo.length);
  // MOVE: M, a base point and a second point typed: moved 15 mm to the right, one step
  await fr.click('.ttl'); /* (the keys to the page's frame) */
  const a0 = await mid('sym:d7site02'), u0 = await undoN(); await sel(['sym:d7site02']); await wait(page, 100);
  await type('m'); assert.equal((await st()).cmd, 'MOVE'); assert.match((await st()).prompt, /^Base point/);
  await type('0,0'); assert.match((await st()).prompt, /^Second point/); await type('15,0'); await wait(page, 200);
  const a1 = await mid('sym:d7site02'); assert.ok(Math.abs(a1[0] - a0[0] - 15) < 0.05 && Math.abs(a1[1] - a0[1]) < 0.05, 'moved 15 mm: ' + a0 + ' → ' + a1);
  assert.equal(await undoN(), u0 + 1, 'one step'); assert.equal((await st()).open, false, 'the line closed');
  // COPY: CO, a base point, a second point 40 mm down: a new ODF with a new ID there (Enter ends); one step; the copy selected
  const ids0 = await S(fr, () => window.AskPage.state.ctx.B.points.map((p) => p.id));
  await type('co'); assert.equal((await st()).cmd, 'COPY'); await type('0,0'); await type('0,-40'); await page.keyboard.press('Enter'); await wait(page, 300);
  const ids1 = await S(fr, () => window.AskPage.state.ctx.B.points.map((p) => p.id)), nw = ids1.filter((i) => ids0.indexOf(i) < 0);
  assert.equal(nw.length, 1, 'a new point: ' + nw); assert.notEqual(nw[0], 'd7site02'); assert.equal(await S(fr, (i) => window.UIcore.ptType(i), nw[0]), 'site');
  const c1 = await mid('sym:' + nw[0]); assert.ok(Math.abs(c1[0] - a1[0]) < 0.05 && Math.abs(c1[1] - (a1[1] - 40)) < 0.05, 'where asked: ' + c1);
  assert.equal(await undoN(), u0 + 2, 'one step for the copy'); assert.deepEqual(await S(fr, () => window.AskPage.state.sel), ['sym:' + nw[0]]);
  // ROTATE: RO, Enter (about its own middle), 80: turned 90° (steps of 90°)
  await sel(['sym:d7site02']); await type('ro'); await page.keyboard.press('Enter'); await wait(page, 100); await type('80'); await wait(page, 200);
  assert.equal(await S(fr, () => window.AskPage.state.E.sld['sym:d7site02'].rot), 90);
  // ALIGN: AL on two, Row: their centres level as the first
  await sel(['sym:d7tp12', 'sym:' + nw[0]]); await type('al'); assert.match((await st()).prompt, /^Align \[Row\/Column\/Across\/Down\]/); await type('r'); await wait(page, 200);
  const t12 = await mid('sym:d7tp12'), cA = await mid('sym:' + nw[0]); assert.ok(Math.abs(t12[1] - cA[1]) < 0.05, 'same row');
  // ERASE: the copy deleted
  const u1 = await undoN(); await sel(['sym:' + nw[0]]); await type('e'); await wait(page, 300);
  assert.equal(await mid('sym:' + nw[0]), null, 'erased'); assert.equal(await undoN(), u1 + 1);
  // UNDO and REDO typed
  await sel([]); await type('u'); await wait(page, 200); assert.ok(await mid('sym:' + nw[0]), 'undone: back');
  await type('redo'); await wait(page, 200); assert.equal(await mid('sym:' + nw[0]), null, 'redone: gone');
  // the drawing's ⋯ menu: Commands…, the list with the commands
  await S(fr, () => document.getElementById('cmdBtn').click()); await wait(page, 200);
  const L = await S(fr, () => [].map.call(document.querySelectorAll('.gecmd-sheet .gecmd-it b'), (b) => b.textContent));
  ['COPY', 'MOVE', 'ROTATE', 'ERASE', 'ALIGN', 'UNDO', 'REDO'].forEach((n) => assert.ok(L.indexOf(n) >= 0, n + ' in ' + L.join(' ')));
  await page.keyboard.press('Escape'); await wait(page, 100);
  // view only: MOVE changes nothing
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UI.render(); }); await sel(['sym:d7tp12']); const v0 = await mid('sym:d7tp12');
  await type('m'); await wait(page, 100); assert.equal((await st()).cmd, null); assert.deepEqual(await mid('sym:d7tp12'), v0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('photos (item 68): on an element and a cable, added from the files (Camera asks the camera), seen big, deleted (Undo); in the app\'s photo store; the backup and the share carry them; another phone gets them; swept when deleted; view only', async () => {
  const os = require('node:os'), fs = require('node:fs');
  const { ctx, page, fr, errors } = await openPage();
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'splice-photos-'));
  /* two made-up pictures (shapes on a canvas) and a file that is not a picture */
  const mk = (w, h, c) => page.evaluate(([W, H, col]) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, W, H); g.fillStyle = '#333'; g.fillRect(W * 0.45, 0, W * 0.1, H); g.fillStyle = '#222'; g.fillRect(W * 0.3, H * 0.3, W * 0.4, H * 0.25); return cv.toDataURL('image/jpeg', 0.85).split(',')[1]; }, [w, h, c]);
  const f1 = path.join(TMP, 'demo-1.jpg'), f2 = path.join(TMP, 'demo-2.jpg'), fx = path.join(TMP, 'not-a-picture.txt');
  fs.writeFileSync(f1, Buffer.from(await mk(640, 480, '#9cc1ff'), 'base64')); fs.writeFileSync(f2, Buffer.from(await mk(480, 640, '#d8c8a8'), 'base64')); fs.writeFileSync(fx, 'made-up text\n');
  const store = (pg) => pg.evaluate(() => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const q = r.result.transaction('photos').objectStore('photos').getAllKeys(); q.onsuccess = () => { res(q.result.filter((k) => /^splp/.test(String(k)))); r.result.close(); }; }; }));
  const pick = async (sel, files) => { const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 5000 }), S(fr, (q) => document.querySelector(q).click(), sel)]); await fc.setFiles(files); return fc; };
  const phOf = (k) => S(fr, (key) => (window.AskPage.state.A.photos || {})[key] || [], k);
  // the closure's page: its Photos row (none yet), Camera asks the camera, Files adds two (one Undo step)
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp20')); await wait(page, 300);
  assert.equal(await S(fr, () => document.querySelector('.phrow')), null, 'no photos: no row (stage 33, item 101)');
  await fr.click('#pbody [data-el="cam"]'); await wait(page, 200); /* (its camera in the page's heading opens the row) */
  assert.match(await S(fr, () => document.querySelector('.phrow').textContent), /Photos\s*None yet/);
  const cam = await pick('.phrow [data-pho="cam"]', []); assert.equal(cam.isMultiple(), false); assert.equal(await S(fr, () => document.getElementById('phCam').getAttribute('capture')), 'environment');
  const u0 = await S(fr, () => window.AskPage.state.undo.length);
  await pick('.phrow [data-pho="pick"]', [f1, f2]);
  for (let i = 0; i < 60 && (await S(fr, () => document.querySelectorAll('.phrow .pht img[src^="data:image/"]').length)) < 2; i++) await wait(page, 200);
  const L = await phOf('pt:d7tp20'); assert.equal(L.length, 2, 'two photos on the closure'); L.forEach((x) => { assert.match(x.id, /^splp[A-Za-z0-9]+$/); assert.ok(x.w > 0 && x.h > 0 && x.at); });
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 1, 'one Undo step'); assert.match(await S(fr, () => window.AskPage.state.undo.slice(-1)[0].what), /2 photos added/);
  assert.deepEqual((await store(page)).sort(), L.map((x) => x.id).sort(), 'kept in the app\'s photo store');
  await S(fr, () => window.AskPage.flush()); await wait(page, 300);
  const kept = await page.evaluate(() => window.__polecam.splice.of2()); assert.deepEqual(kept.A.photos['pt:d7tp20'].map((x) => x.id), L.map((x) => x.id), 'the work keeps the references');
  assert.ok(!JSON.stringify(kept).includes('data:image'), 'only references in the work');
  assert.deepEqual((await page.evaluate(() => window.__polecam.splice.pids())).sort(), L.map((x) => x.id).sort());
  // the backup and the share carry them; ((beta 7.57, E21) a send is always the whole project: one asked for the changes since later too)
  const has = (b64, id) => { const t = Buffer.from(b64, 'base64').toString('latin1'); return t.includes(`photos/${id}.jpg`) && t.includes(`thumbs/${id}.jpg`); };
  const bk = await page.evaluate(() => window.__polecam.drwShare.backup()), zip = await page.evaluate(() => window.__polecam.drwShare.zip());
  L.forEach((x) => { assert.ok(has(bk, x.id), 'the backup has ' + x.id); assert.ok(has(zip, x.id), 'the share has ' + x.id); });
  const later = new Date(Date.now() + 3600e3).toISOString(), upd = await page.evaluate((t) => window.__polecam.drwShare.zip(null, { n: 2, full: false, since: t, sender: 'demo-phone-a', pts: [] }), later);
  assert.ok(has(upd, L[0].id), '(beta 7.57, E21) a send asked for only the changes since later is the whole project all the same: its photos too');
  // the drawing's menu: Photos
  const items = await S(fr, () => window.UIctx.items('sym:d7tp20'));
  const it = items.find((x) => x.a === 'ph'); assert.ok(it && !it.why && /^2 photos/.test(it.sub), 'the menu: Photos');
  assert.ok(items.find((x) => x.a === 'ph') && (await S(fr, () => window.UIctx.items(null))).every((x) => x.a !== 'ph'), 'not on the paper');
  // one big: Next, Delete (Undo brings it back)
  await S(fr, () => document.querySelector('.phrow .pht').click()); await wait(page, 400);
  for (let i = 0; i < 30 && !(await S(fr, () => /^data:image\//.test(document.getElementById('phBig').getAttribute('src') || ''))); i++) await wait(page, 150);
  assert.match(await S(fr, () => document.querySelector('.phdlg .sub').textContent), /^Photo 1 of 2/);
  await S(fr, () => document.querySelector('[data-pho="next"]').click()); await wait(page, 200);
  assert.match(await S(fr, () => document.querySelector('.phdlg .sub').textContent), /^Photo 2 of 2/);
  await S(fr, () => document.querySelector('[data-pho="del"]').click()); await wait(page, 300);
  assert.deepEqual((await phOf('pt:d7tp20')).map((x) => x.id), [L[0].id], 'the second deleted');
  assert.match(await S(fr, () => document.querySelector('.phdlg .sub').textContent), /^Photo 1 of 1/);
  await S(fr, () => { window.UI.closeOverlay(); window.AskPage.undo(); }); await wait(page, 200);
  assert.equal((await phOf('pt:d7tp20')).length, 2, 'Undo brings it back');
  // a cable has photos too; not a picture: nothing added
  await S(fr, () => window.UIpanel.openPanel('cab:d7f1')); await wait(page, 300);
  assert.equal(await S(fr, () => document.querySelector('.phrow').getAttribute('data-phk')), 'cab:d7f1');
  await pick('.phrow [data-pho="pick"]', [fx]); await wait(page, 800);
  assert.deepEqual(await phOf('cab:d7f1'), [], 'not a picture: nothing added');
  await pick('.phrow [data-pho="pick"]', [f2]);
  for (let i = 0; i < 40 && !(await phOf('cab:d7f1')).length; i++) await wait(page, 200);
  assert.equal((await phOf('cab:d7f1')).length, 1, 'a photo on the cable');
  // view only: seen, nothing changed
  await S(fr, () => { window.AskPage.state.viewOnly = 'Accepted task: view only'; window.UIpanel.openPanel('enc:d7tp20'); }); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('.phrow .pht').length), 2); assert.equal(await S(fr, () => document.querySelectorAll('.phrow [data-pho="pick"], .phrow [data-pho="cam"]').length), 0);
  await S(fr, () => document.querySelector('.phrow .pht').click()); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('.phdlg [data-pho="del"]').length), 0, 'view only: no Delete');
  await S(fr, () => { window.UI.closeOverlay(); window.UIph.act('pick', 'pt:d7tp20'); }); await wait(page, 200);
  assert.equal((await phOf('pt:d7tp20')).length, 2);
  // one deleted, the page closed: swept from the store (the other kept)
  await S(fr, () => { window.AskPage.state.viewOnly = ''; window.UIph.view('pt:d7tp20', 1); document.querySelector('[data-pho="del"]').click(); window.UI.closeOverlay(); });
  await page.evaluate(() => window.__spliceHost.close()); await wait(page, 800);
  const left = await store(page); assert.ok(!left.includes(L[1].id), 'the deleted photo swept'); assert.ok(left.includes(L[0].id), 'the other kept');
  // another phone takes the share: the project and its splicing photos
  const B = await openPage({ other: true }), zp = path.join(TMP, 'DEMO_SPLICE_PHOTOS_SHARE.zip'); fs.writeFileSync(zp, Buffer.from(zip, 'base64'));
  assert.deepEqual(await store(B.page), []);
  await B.page.setInputFiles('#sharedInput', zp);
  let asked = false; for (let i = 0; i < 80 && !asked; i++) { await wait(B.page, 150); asked = await B.page.evaluate(() => !document.getElementById('askBox').hidden); }
  assert.ok(asked, 'asked what to do with it'); await B.page.evaluate(() => document.querySelector('#askBox .row button.primary').click());
  let got = []; for (let i = 0; i < 120 && got.length < 2; i++) { await wait(B.page, 200); got = await store(B.page); }
  assert.deepEqual(got.sort(), L.map((x) => x.id).sort(), 'the other phone has the photos');
  assert.deepEqual((await B.page.evaluate((n) => window.__polecam.splice.pids(n), F.build().name)).sort(), L.map((x) => x.id).sort());
  assert.deepEqual(B.errors, []); await B.ctx.close();
  assert.deepEqual(errors, []);
  await ctx.close(); fs.rmSync(TMP, { recursive: true, force: true });
});

/* (stage 29, Beta 7.35's feedback) */
const answer = (fr) => S(fr, () => { const U = window.UIpanel; U.qAct('start', 'd7pp20'); U.qAct('to', 'd7site01'); U.qAct('to', 'd7site02'); U.qAct('toDone'); U.qAct('count', '3'); });
const sldTexts = (fr, re) => S(fr, (src) => { const R = new RegExp(src); return window.UIcore.out('sld').prims.filter((q) => q.k === 'tx' && R.test(q.s)).map((q) => q.s + ' @' + String(q.ref || '').split('~')[0]); }, re.source);
test('the length on a cable (item 77): the PMI\'s figure (the spans as the plan writes them, with their allowance, and the loops) in whole metres; a cable placed here: LENGTH TBF or as typed (never from coordinates); the OTDR distance when read', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  const R = await page.evaluate(async () => (await window.__spliceHost.data()).runs.find((x) => x.fid === 'd7f2'));
  assert.ok(R.segW && R.segW.every((v) => v != null) && R.segW.length === R.path.length - 1, 'each span as the plan writes it');
  assert.equal(R.len, R.segW.reduce((a, b) => a + b, 0) + R.loopW.reduce((a, b) => a + b, 0), 'the spans and the loops');
  assert.ok(R.len > R.lenM, 'more than measured: the allowance and the loops (' + R.len + ' / ' + R.lenM + ')');
  const pcs = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'd7f2').map((p) => p.len));
  assert.equal(pcs.reduce((a, b) => a + b, 0), R.len, 'its stretches add up to it');
  const fmt = (m) => String(m).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + 'm';
  const lens = await sldTexts(fr, /^[0-9,]+m$/); pcs.forEach((m) => assert.ok(lens.includes(fmt(m) + ' @cab:d7f2'), fmt(m) + ' on the single line: ' + lens));
  // a cable placed here, from an ODF placed here: no length from the points' coordinates (LENGTH TBF), then as typed
  const nid = await S(fr, () => { window.UI.setMode('edit'); window.UIenc.placeStart('site'); const id = window.UIenc.placeTap(null, [330, 240], { quiet: true }); window.UI.closeOverlay(); return id; });
  assert.ok(nid, 'an ODF placed');
  const fid = await S(fr, (id) => { const C = window.UIcore, ST = C.ST; C.change('cable added', () => { const c1 = Object.assign({}, ST.A.canvas); c1.runs = (c1.runs || []).concat([{ fid: 'cvx77', n: 77, size: 12, ex: false, path: [id, 'd7pp20'], len: 0 }]); ST.A.canvas = c1; }); return 'cvx77'; }, nid);
  await wait(page, 200);
  const t1 = await sldTexts(fr, /m$|TBF$/); assert.ok(t1.includes('LENGTH TBF @cab:' + fid), 'LENGTH TBF: ' + t1); assert.ok(!t1.some((t) => /km|[0-9]{4,},?[0-9]*m @cab:cvx77/.test(t)), 'no length from coordinates');
  await S(fr, (f) => window.UIenc.cabForm(f), fid); await wait(page, 150);
  await fr.fill('#cfLen', '120'); await S(fr, () => document.querySelector('[data-cf="save"]').click()); await wait(page, 200);
  assert.ok((await sldTexts(fr, /m$/)).includes('120m @cab:' + fid), 'as typed');
  await S(fr, () => window.AskPage.undo()); assert.ok((await sldTexts(fr, /TBF$/)).includes('LENGTH TBF @cab:' + fid), 'Undo');
  // an OTDR reading of a connection it carries: its distance under the length
  await S(fr, () => { const C = window.UIcore, ST = C.ST, cn = Object.values(ST.connBy).find((c) => c.pieces.some((p) => /^d7f2/.test(p.k))); C.change('readings', () => { ST.A.ctest = Object.assign({}, ST.A.ctest, { [cn.key]: { date: '2026-12-01', loss: null, otdr: '1.032 km', opm: '' } }); }); });
  await wait(page, 200);
  assert.ok((await sldTexts(fr, /^OTDR/)).some((t) => /^OTDR 1,032 m @cab:d7f2/.test(t)), 'OTDR 1,032 m on the cable');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('this build on an existing cable (item 75): the express fibers its connections use through an existing closure read "this build" in red on the closure\'s page, its buffer and Main through here say it; their numbers red on the detailed drawing', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp12')); await wait(page, 300);
  const w = await S(fr, () => [...document.querySelectorAll('#splSvg .dot.bld .fn')].map((t) => t.firstChild.textContent.trim() + ' ' + t.querySelector('.tm').textContent));
  assert.deepEqual(w.slice(0, 3), ['F1 BL · this build', 'F2 OR · this build', 'F3 GR · this build'], 'F1-3 this build: ' + w);
  assert.equal(await S(fr, () => getComputedStyle(document.querySelector('#splSvg .dot.bld .fn')).fill), 'rgb(215, 25, 32)', 'red');
  assert.equal(await S(fr, () => document.querySelectorAll('#splSvg .dot.xp:not(.bld)').length > 0), true, 'the others: express');
  assert.match(await S(fr, () => document.querySelector('#splSvg .tb').textContent), /F1-12.*3 this build · 9 express/); /* ((stage 33, item 100) its head on two lines when wider than its column) */
  assert.match(await S(fr, () => document.body.innerText), /Express F1-72 · this build F1-3/);
  await S(fr, () => window.UI.setView('det')); await wait(page, 300);
  const red = await S(fr, () => window.UIcore.out('det').prims.filter((q) => q.k === 'tx' && q.lay === 'SITE_NEW' && /^F[123]$/.test(q.s)).length);
  assert.ok(red >= 3, 'their numbers red at the existing closure (' + red + ')');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('existing joins drawn like the splices (item 72): the fibers passing an existing closure uncut are curves (in use solid blue, express light, this build red), a folded buffer a curved band with how many; no straight grey lines', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('answers', () => { St.A.live = Object.assign({}, St.A.live, { d7site01: '4-20' }); }); }); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp12')); await wait(page, 300);
  const g = () => S(fr, () => ({ lines: document.querySelectorAll('#splSvg line.pthru, #splSvg .pband line').length, all: document.querySelectorAll('#splSvg path.pthru').length, live: document.querySelectorAll('#splSvg path.pthru.live').length, bld: document.querySelectorAll('#splSvg path.pthru.bld').length,
    curve: [...document.querySelectorAll('#splSvg path.pthru')].every((p) => / C/.test(p.getAttribute('d'))), lc: (() => { const p = document.querySelector('#splSvg path.pthru.live'); return p && getComputedStyle(p).stroke; })(), bc: getComputedStyle(document.querySelector('#splSvg path.pthru.bld')).stroke,
    bands: [...document.querySelectorAll('#splSvg .pband')].map((b) => b.querySelector('title').textContent.replace(/^.*: /, '') + (b.querySelector('path') && / C/.test(b.querySelector('path').getAttribute('d')) ? ' ~' : '')), rings: document.querySelectorAll('#splSvg .dot.us .rgx').length }));
  const a = await g();
  assert.equal(a.lines, 0, 'no straight lines');
  assert.deepEqual([a.all, a.live, a.bld, a.curve], [12, 9, 3, true], JSON.stringify(a));
  assert.equal(a.lc, 'rgb(31, 95, 214)', 'in use: the existing blue');
  assert.equal(a.bc, 'rgb(215, 25, 32)', 'this build: red');
  assert.equal(a.bands[0], '4 express · 8 in use ~', 'a folded buffer: one curved band, how many: ' + a.bands);
  assert.equal(a.rings, 18, 'the in-use dots ringed in the existing blue on both sides');
  /* the left Orange opened, the right one folded: its fibers curve to the band's end */
  await S(fr, () => { const t = [...document.querySelectorAll('#splSvg g.tb')].find((q) => q.getAttribute('data-v') === '2'); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); await wait(page, 300);
  const b = await g();
  assert.equal(b.lines, 0); assert.equal(b.all, 12, 'a fiber is drawn only when both its buffers are open');
  assert.match(b.bands[0], /4 express · 8 in use ~/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('trace on existing fibers (item 73): an existing fiber traced through express and joins to where it ends, said (a site\'s port, live; a closure, cut, free); from the closure\'s page (its line moving there, the dash and two end halos on the drawing; Stop) and from a port label on the detailed drawing', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('answers', () => { St.A.live = Object.assign({}, St.A.live, { d7site01: '4-20' }); }); }); await wait(page, 300);
  const say = (k, f) => S(fr, ([k2, f2]) => { const T = window.UIenc.fiberTrace(k2, f2); return T && T.say; }, [k, f]);
  assert.equal(await say('d7f1~d7site01~d7tp12', 5), 'F5 ends at PINEWOOD EXCHANGE P5 (live) and at RIVERSIDE EXCHANGE P5 (live)');
  assert.match(await say('d7f1~d7site02~d7tp20', 2), /F2 ends at SC-PINEWOOD-01 P5 \(as F5\) and at RIVERSIDE EXCHANGE P2$/, 'through the other connection\'s splice');
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('cut F30', () => { const s0 = window.UIjoinCore.touch(St.A, St.ctx.J, 'd7tp12'); s0.cut = (s0.cut || []).concat([30]); }); }); await wait(page, 300);
  assert.equal(await say('d7f1~d7site01~d7tp12', 30), 'F30 ends at PINEWOOD EXCHANGE P30 and at CL-0712, cut, free');
  assert.match(await say('d7f2~d7tn20~d7tp20', 9), /at CL-0720, free \(not spliced\)/, 'a branch cable\'s fiber not spliced');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.match(await say('d7f1~d7site01~d7tp12', 1), /F1 ends at PINEWOOD EXCHANGE P1 and at SC-PINEWOOD-01 P1/, 'through this build\'s splice to the small cell\'s port');
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp12')); await wait(page, 300);
  const A = await S(fr, () => window.AskPage.state.cx.A);
  await fr.click(`#splSvg [data-cx="dot"][data-k="${A}"][data-f="5"] circle`, { force: true }); await wait(page, 300);
  assert.match(await S(fr, () => document.getElementById('splTip').textContent), /Where does F5 end\?/);
  await S(fr, () => document.querySelector('#splTip .trbtn').click()); await wait(page, 300);
  const st = await S(fr, () => { const St = window.AskPage.state; return { bar: (document.querySelector('.trcbar') || {}).textContent || '', key: St.path && St.path.key, parts: St.path && St.path.parts.slice().sort(), dash: document.querySelectorAll('#selL .flow.path polyline').length, ends: [...document.querySelectorAll('#selL .trend')].map((r) => r.getAttribute('data-end')).sort(), line: document.querySelectorAll('#splSvg .pthru.trc').length }; });
  assert.match(st.bar, /F5 ends at PINEWOOD EXCHANGE P5 \(live\) and at RIVERSIDE EXCHANGE P5 \(live\)/);
  assert.equal(st.key, 'trace:' + A + ':5'); assert.deepEqual(st.parts, ['cab:d7f1~d7site01~d7tp12', 'cab:d7f1~d7site02~d7tp20', 'cab:d7f1~d7tp12~d7tp20'], 'its three cables'); assert.ok(st.dash >= 1, 'the moving dash');
  assert.deepEqual(st.ends, ['sym:d7site01', 'sym:d7site02']); assert.equal(st.line, 1, 'its line moves in the closure\'s page');
  await S(fr, () => document.querySelector('.trcbar [data-cx="trstop"]').click()); await wait(page, 200);
  assert.deepEqual(await S(fr, () => [!!window.AskPage.state.path, !!document.querySelector('.trcbar')]), [false, false], 'Stop');
  await S(fr, () => window.UI.setView('det')); await wait(page, 300);
  const p = await S(fr, () => { const q = window.UIenc.pathOf('port:d7site01:4', 'det'); return q && { say: q.say, parts: q.parts, lane: window.Splice.partKey.lane(window.AskPage.state.ctx.kmap[0], 4) }; }); // (beta 7.57, E2: a lane is named by its cable's own key)
  assert.equal(p.say, 'F4-20 end at PINEWOOD EXCHANGE P4-20 (live) and at RIVERSIDE EXCHANGE P4-20 (live)');
  assert.ok(p.parts.includes(p.lane) && p.parts.includes('port:d7site01:4'), 'the in-use lane and the port line: ' + p.parts);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('terminations at an ODF (items 74, 84, 101): the cables\' fibers on its pigtails as the app sets them (live ports terminated), Same numbers applied at once, a fiber moved to another pigtail, reserve and broken ports, a fiber taken off (unterminated), on the detailed drawing and the FTP; two cables a row each (the first cut to F1-36 by Custom, the second put on the next free ports, a clash said and not applied); back to the app\'s; Undo', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('answers', () => { St.A.live = Object.assign({}, St.A.live, { d7site01: '4-20' }); }); }); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 300);
  const tm = (a, v) => S(fr, ([a2, v2]) => { const el = document.querySelector(`[data-tm="${a2}"]${v2 != null ? `[data-v="${v2}"]` : ''}`); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }, [a, v]);
  const rows = () => S(fr, () => [...document.querySelectorAll('#tmSvg [data-tm="pig"] .fn')].map((t) => t.textContent));
  const K = 'd7f1~d7site01~d7tp12', T = () => S(fr, () => (window.AskPage.state.A.term || {}).d7site01 || null);
  const r0 = await rows();
  assert.equal(r0[0], 'P1 this work\'s · F1'); assert.equal(r0[4], 'P5 live · F5', 'today\'s live ports terminated on their fibers');
  assert.equal(await S(fr, () => [...document.querySelectorAll('#pbody .wh')].find((e) => /^Terminations/.test(e.textContent)).querySelector('.m').textContent), '72 of 72', 'its heading says how many (stage 37, item 139; beta 8.2: in fewer words)');
  assert.ok(await S(fr, () => document.getElementById('tmSay').hidden), 'nothing to say yet');
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#tmSet .tmrow[data-i="0"] [data-tm]')].map((b) => b.getAttribute('data-tm') + ':' + b.getAttribute('aria-pressed'))), ['same:true', 'nextp:false', 'cust:false', 'off:false'], 'Same numbers, Next free ports, Custom, Not on the ports');
  const u0 = await S(fr, () => window.AskPage.state.undo.length);
  const say = () => S(fr, () => document.getElementById('tmSay').textContent);
  /* (stage 33, item 101) Same numbers: applied at once, no Apply */
  assert.ok(await tm('same', 0)); await wait(page, 300);
  assert.deepEqual(await S(fr, () => { const t = window.AskPage.state.A.term.d7site01; return [t.mode, t.map.length]; }), ['set', 72]);
  assert.match(await S(fr, () => window.AskPage.state.undo.slice(-1)[0].what), /^ports at PINEWOOD EXCHANGE/);
  assert.equal(await S(fr, () => document.getElementById('tmApply')), null, 'no Apply');
  assert.ok(await S(fr, () => !!document.querySelector('#tmSet [data-tm="undo"]')), 'Undo at hand');
  /* F5 moved to P30 */
  await tm('fib', 5); await wait(page, 150); await tm('pg', 3); await wait(page, 150); await tm('pig', 30); await wait(page, 300);
  assert.ok((await T()).map.some((e) => e.k === K && e.f === 5 && e.p === 30), 'F5 on P30');
  assert.equal(await S(fr, () => { const t = window.AskPage.state.ctx.plan.sites.get('d7site01').term[0]; return t.ports[t.fibers.indexOf(5)]; }), 30, 'the engine terminates it there');
  assert.equal(await S(fr, () => window.UIterm.portOf('d7site01', 'd7f1~d7site01~d7tp12', 5)), 30);
  /* P40 reserve, P41 broken */
  await tm('pg', 4); await wait(page, 150); await tm('pig', 40); await wait(page, 150); await tm('pst', 'reserve'); await wait(page, 300);
  await tm('pig', 41); await wait(page, 150); await tm('pst', 'broken'); await wait(page, 300);
  assert.deepEqual((await T()).pst, { 40: 'reserve', 41: 'broken' });
  assert.deepEqual(await S(fr, () => { const s = window.AskPage.state.ctx.plan.sites.get('d7site01'); return [s.hold, s.broken]; }), [[40], [41]]);
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#tmSvg .tp.reserve, #tmSvg .tp.broken')].map((g) => g.getAttribute('data-v'))), ['40', '41'], 'marked on the panel');
  /* F5 taken off P30: P30 unterminated */
  await tm('pig', 30); await wait(page, 150); await tm('unterm', 30); await wait(page, 300);
  assert.ok(!(await T()).map.some((e) => e.p === 30));
  assert.match(await S(fr, () => [...document.querySelectorAll('#tmSvg [data-tm="pig"] .fn')].map((t) => t.textContent).join('|')), /P30 unterminated/);
  assert.match(await S(fr, () => window.UIenc.fiberTrace('d7f1~d7site01~d7tp12', 5).say), /PINEWOOD EXCHANGE, unterminated/, 'the trace says it');
  const det = await S(fr, () => window.UIcore.out('det').prims.filter((q) => q.k === 'tx').map((q) => q.s).join('|'));
  assert.match(det, /P40 RESERVE/); assert.match(det, /P41 BROKEN/); assert.match(det, /P30 UNTERMINATED/);
  const ftp = await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'd7site01').map((r) => r.port + ' ' + r.state));
  assert.ok(ftp.includes('40 RESERVE') && ftp.includes('41 BROKEN') && ftp.includes('30 UNTERMINATED'), 'on the FTP: ' + ftp);
  /* (item 84) a second cable placed: a row each; the first cut to F1-36, the second put on (the next free ports), a clash said, Apply */
  await S(fr, () => { const C = window.UIcore, ST = C.ST; C.change('cable added', () => { const c1 = Object.assign({}, ST.A.canvas); c1.runs = (c1.runs || []).concat([{ fid: 'cvx74', n: 74, size: 12, ex: false, path: ['d7site01', 'd7tp12'], len: 0 }]); ST.A.canvas = c1; }); }); await wait(page, 400);
  assert.equal(await S(fr, () => document.querySelectorAll('#tmSet .tmrow').length), 2, 'a row each');
  assert.ok(await S(fr, () => !!document.querySelector('#tmSet .tmrow[data-i="1"].off [data-tm="off"][aria-pressed="true"]')), 'the new cable: not on the ports yet');
  const fill = async (i, r, v) => { await fr.fill(`#tmSet .tmrow[data-i="${i}"] input[data-r="${r}"]`, v); await wait(page, 200); };
  const commit = async (i, r) => { await S(fr, ([i2, r2]) => document.querySelector(`#tmSet .tmrow[data-i="${i2}"] input[data-r="${r2}"]`).dispatchEvent(new Event('change', { bubbles: true })), [i, r]); await wait(page, 300); };
  assert.ok(await tm('cust', 0)); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('#tmSet .tmrow[data-i="0"] input[data-r]').length), 3, 'Custom: its numbers');
  await fill(0, 'f1', '36');
  assert.match(await S(fr, () => document.querySelector('#tmSet .tmrow[data-i="0"] .p1').textContent), /to P36/, 'the last port follows');
  assert.ok(await S(fr, () => document.getElementById('tmBox').classList.contains('pv')), 'shown on the drawing (dashed) while typed');
  await commit(0, 'f1');
  assert.deepEqual(await S(fr, (k) => window.AskPage.state.A.term.d7site01.map.filter((e) => e.k === k).length, K), 36, 'applied when the number is done');
  assert.ok(await tm('nextp', 1)); await wait(page, 300);
  assert.deepEqual(await S(fr, (k) => { const o = window.AskPage.state.A.term.d7site01.map.filter((e) => e.k !== k).map((e) => e.p); return [o.length, Math.min(...o), Math.max(...o)]; }, K), [12, 37, 48], 'Next free ports: the 12C on P37-48 at once');
  assert.ok(await tm('cust', 1)); await wait(page, 200);
  const m0 = JSON.stringify(await T());
  await fill(1, 'p0', '30');
  assert.match(await say(), /^Not yet: P30-36 taken twice \(72E-0701, 12C new\)/); assert.ok(await S(fr, () => document.getElementById('tmSay').classList.contains('bad')), 'said in red');
  await commit(1, 'p0'); assert.equal(JSON.stringify(await T()), m0, 'a clash is not applied');
  assert.ok(await tm('nextp', 1)); await wait(page, 300);
  const hv = await T(); const other = hv.map.filter((e) => e.k !== K);
  assert.equal(hv.mode, 'set'); assert.deepEqual([hv.map.filter((e) => e.k === K).length, other.length, other[0].p, other[other.length - 1].p], [36, 12, 37, 48], 'the existing on P1-36, the new 12C on P37-48');
  await tm('auto'); await wait(page, 300);
  assert.ok(!(await T()).map, 'back to the app\'s'); assert.deepEqual((await T()).pst, { 40: 'reserve', 41: 'broken' }, 'the ports\' states kept');
  for (let i = 0; i < 12 && (await S(fr, () => window.AskPage.state.undo.length)) > u0; i++) { await S(fr, () => window.UIcore.undo()); await wait(page, 150); }
  assert.equal(await T(), null, 'Undo: as before');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('an element\'s page (stage 33, item 101): its heading stays at the top (its name, New or Existing, the map, the Drawing, its photos, ⋯), a Details card (what is still needed orange, "n to do"; one line once complete, a tap opens it), no sentences or (i)s until ⋯ › Show tips (remembered); a closure keeps its ports and its splice diagram, Auto ▾ › Next free splices; an ODF: the key a brush (reserve, broken and vacant by a tap, one Undo step each), its connections (a tap lights the path on the drawing, again unlights), a fiber of a second cable dragged to a pigtail; a dummy NAP and a bypass the same', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  const vis = (sel) => S(fr, (q) => [...document.querySelectorAll(q)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }).length, sel);
  const head = () => S(fr, () => { const h = document.querySelector('#pbody .ehd'); return { pos: getComputedStyle(h).position, t: h.querySelector('.tt').textContent, rec: h.querySelector('.rch').textContent, b: [...h.querySelectorAll('.eb button.ib')].map((b) => b.getAttribute('aria-label')) }; });
  const card = () => S(fr, () => { const c = document.getElementById('detCard'); return { open: c.classList.contains('open'), grid: !document.getElementById('detGrid').hidden, nd: (c.querySelector('.dsum .nd') || {}).textContent || '', need: c.querySelectorAll('.fd.need').length }; });
  const undoN = () => S(fr, () => window.AskPage.state.undo.length);
  // a closure: its heading, its card folded (nothing to do), no tips; its ports and its splice diagram as they were
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp20')); await wait(page, 300);
  assert.deepEqual(await head(), { pos: 'sticky', t: 'Closure CL-0720', rec: 'New', b: ['Show it on the map', 'Show it on the Drawing', 'Its photos: 0', 'More'] });
  assert.deepEqual(await card(), { open: false, grid: false, nd: '', need: 0 }, 'complete: one line');
  assert.match(await S(fr, () => document.querySelector('#detCard .dsum .st').textContent), /^CL-0720 · New · Closure · 72C/);
  await jsClick(fr, '#detCard .dsum'); await wait(page, 200);
  assert.equal((await card()).grid, true, 'a tap opens it');
  assert.deepEqual([await vis('#pbody .tipi'), await vis('#pbody .lead'), await vis('#pbody .tipx')], [0, 0, 0], 'no (i)s or sentences');
  assert.ok(await S(fr, () => !!document.querySelector('#pbody .spl.face svg') && !!document.getElementById('splSvg')), 'its ports and its splice diagram');
  // ⋯ › Show tips: the (i)s back, remembered on this device; Hide tips
  await fr.click('#elMore'); await fr.click('.elmenu [data-el="tips"]'); await wait(page, 200);
  assert.ok((await vis('#pbody .tipi')) > 0, 'the (i)s shown'); assert.equal(await S(fr, () => localStorage.getItem('gesaa-splice-tips')), '1');
  await fr.click('#elMore'); assert.equal(await S(fr, () => document.querySelector('.elmenu [data-el="tips"]').textContent), 'Hide tips');
  await fr.click('.elmenu [data-el="tips"]'); await wait(page, 200);
  assert.equal(await vis('#pbody .tipi'), 0); assert.equal(await S(fr, () => localStorage.getItem('gesaa-splice-tips')), '0');
  // Auto ▾ › Next free: spliced at once, one Undo step
  const nSp = () => S(fr, () => +(/(\d+) splices/.exec([...document.querySelectorAll('#pbody .wh')].map((e) => e.textContent).join(' ')) || [0, -1])[1]);
  const s0 = await nSp(), u0 = await undoN();
  await fr.click('#pbody .autobtn'); assert.match(await S(fr, () => document.querySelector('.poptx.menu [data-cx="next"]').textContent), /^Next free/);
  await fr.click('.poptx.menu [data-cx="next"]'); await wait(page, 300);
  assert.ok((await nSp()) > s0, 'more splices: ' + s0 + ' → ' + (await nSp())); assert.equal(await undoN(), u0 + 1, 'one step');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal(await nSp(), s0);
  // an existing ODF: its live ports not answered (orange, 1 to do, the card open); the brush
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 300);
  assert.deepEqual(await head(), { pos: 'sticky', t: 'PINEWOOD EXCHANGE', rec: 'Existing', b: ['Show it on the map', 'Show it on the Drawing', 'Its photos: 0', 'More'] });
  assert.deepEqual(await card(), { open: true, grid: true, nd: '1 to do', need: 1 }, 'what is needed: orange, said');
  const brushes = () => S(fr, () => [...document.querySelectorAll('#pbody .brush [data-el="brush"]')].map((b) => b.textContent + ':' + b.getAttribute('aria-pressed')));
  assert.deepEqual(await brushes(), ['Live ?:true', 'Reserve 0:false', 'Broken 0:false', 'Vacant 69:false'], '(beta 8.2: how many of each, on its button; ?: not answered yet)');
  const port = (q) => jsClick(fr, `#pbody [data-fdu="port"][data-id="d7site01"][data-v="${q}"]`).then(() => wait(page, 250));
  const brush = (b) => jsClick(fr, `#pbody [data-el="brush"][data-v="${b}"]`).then(() => wait(page, 200));
  const pst = () => S(fr, () => ((window.AskPage.state.A.term || {}).d7site01 || {}).pst || {});
  const u1 = await undoN();
  await brush('reserve'); await port(40); await brush('broken'); await port(41);
  assert.deepEqual(await pst(), { 40: 'reserve', 41: 'broken' }); assert.equal(await undoN(), u1 + 2, 'a step each');
  assert.match(await S(fr, () => [...document.querySelectorAll('#pbody [data-el="brush"]')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join(' · ') + ' '), /Reserve 1 · Broken 1/);
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .pc.res, #pbody .pc.brk')].map((e) => e.getAttribute('data-v'))), ['40', '41'], 'marked on the grid');
  await brush('vacant'); await port(41); assert.deepEqual(await pst(), { 40: 'reserve' }, 'vacant again');
  await jsClick(fr, '#pbody [data-fdu="row"][data-id="d7site01"][data-v="61-72"]'); await wait(page, 250);
  assert.deepEqual(await pst(), { 40: 'reserve' }, 'a row\'s button: its 12 vacant (already)');
  await brush('broken'); await jsClick(fr, '#pbody [data-fdu="row"][data-id="d7site01"][data-v="61-72"]'); await wait(page, 250);
  assert.equal(Object.values(await pst()).filter((v) => v === 'broken').length, 12, 'a row\'s button: its 12 broken');
  // its connections: a tap lights the path on the drawing; again: unlit
  const cn = await S(fr, () => [...document.querySelectorAll('#pbody .cnl [data-el="lite"]')].map((b) => b.getAttribute('data-v')));
  assert.equal(cn.length, 1);
  await S(fr, () => { window.AskPage.state.focusConn = null; window.UIpanel.renderPanel(); }); await wait(page, 200); /* (the closure's Next free lit it) */
  await jsClick(fr, '#pbody .cnl [data-el="lite"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, (k) => [window.AskPage.state.focusConn, !!document.querySelector('#selL [data-conn="' + k + '"]'), document.querySelector('#pbody .cnl [data-el="lite"]').getAttribute('aria-pressed')], cn[0]), [cn[0], true, 'true'], 'lit');
  await jsClick(fr, '#pbody .cnl [data-el="lite"]'); await wait(page, 300);
  assert.deepEqual(await S(fr, () => [window.AskPage.state.focusConn, !!document.querySelector('#selL [data-conn]')]), [null, false], 'unlit');
  // a second cable: one of its fibers dragged to a pigtail (the terminations' diagram, as it was)
  await S(fr, () => { const C = window.UIcore, ST = C.ST; C.change('cable added', () => { const c1 = Object.assign({ recs: [] }, ST.A.canvas); c1.runs = (c1.runs || []).concat([{ fid: 'cvx101', n: 101, size: 12, ex: false, path: ['d7site01', 'd7tp12'], len: 0 }]); ST.A.canvas = c1; }); }); await wait(page, 300);
  const K2 = await S(fr, () => [...document.querySelectorAll('#tmSvg [data-tm="tube"]')].map((e) => e.getAttribute('data-k')).filter((k, i, a) => a.indexOf(k) === i)[1]);
  const svgClick = (sel) => S(fr, (q) => document.querySelector(q).dispatchEvent(new MouseEvent('click', { bubbles: true })), sel);
  await svgClick(`#tmSvg [data-tm="tube"][data-k="${K2}"][data-v="1"]`); await wait(page, 200);
  await svgClick('#tmSvg [data-tm="pg"][data-v="1"]'); await wait(page, 200); await svgClick('#tmSvg [data-tm="pg"][data-v="3"]'); await wait(page, 200);
  const a = fr.locator(`#tmSvg [data-tm="fib"][data-k="${K2}"][data-v="2"]`), b = fr.locator('#tmSvg [data-tm="pig"][data-v="30"]');
  /* (both in sight, the pigtail just under the page's heading, which stays at the top) */
  await S(fr, () => { const pb = document.getElementById('pbody'), hb = pb.querySelector('.ehd').getBoundingClientRect().bottom, y = document.querySelector('#tmSvg [data-tm="pig"][data-v="30"]').getBoundingClientRect().top; pb.scrollTop += y - hb - 30; }); await wait(page, 200);
  const ba = await a.boundingBox(), bb = await b.boundingBox(); assert.ok(ba.y + ba.height < 768, 'both in sight');
  await page.mouse.move(ba.x + ba.width / 2, ba.y + ba.height / 2); await page.mouse.down(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2, { steps: 6 }); await page.mouse.up(); await wait(page, 300);
  assert.ok(await S(fr, (k) => window.AskPage.state.A.term.d7site01.map.some((e) => e.k === k && e.f === 2 && e.p === 30), K2), 'dragged: F2 of the 12C on P30');
  // a dummy NAP: complete (one line); Live not offered (new), Reserve to start with; its two connections
  await S(fr, () => window.UIpanel.openPanel('fdu:d7pp20')); await wait(page, 300);
  assert.deepEqual(await head(), { pos: 'sticky', t: 'Small cell SC-PINEWOOD-01', rec: 'New', b: ['Show it on the map', 'Show it on the Drawing', 'Its photos: 0', 'More'] });
  assert.deepEqual(await card(), { open: false, grid: false, nd: '', need: 0 });
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .brush [data-el="brush"]')].map((b) => b.textContent + ':' + b.getAttribute('aria-pressed') + (b.disabled ? ':off' : ''))), ['Live:false:off', 'Reserve 0:true', 'Broken 0:false', 'Vacant 0:false']);
  assert.equal(await S(fr, () => document.querySelectorAll('#pbody .cnl [data-el="lite"]').length), 2);
  assert.ok(await S(fr, () => !!document.querySelector('#pbody .spl.face svg') && !!document.getElementById('tmSvg')), 'its face and its terminations\' diagram');
  // a bypass: the same heading and card (its FDUs' active ports to check: 2 to do); ⋯ › Edit FDUs
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIenc.placeStart('byp'); window.UIenc.placeTap(null, [300, 120]); }); await wait(page, 400);
  await S(fr, () => document.querySelector('[data-bf="save"]').click()); await wait(page, 400);
  await S(fr, () => { const C = window.UIcore, St = window.AskPage.state; C.change('demo cables', () => { const c = Object.assign({}, St.A.canvas); c.runs = (c.runs || []).concat([{ fid: 'cv1', n: 50, size: 24, ex: false, path: ['d7tp12', 'cb1'], len: 300 }, { fid: 'cv2', n: 51, size: 24, ex: false, path: ['cb1', 'd7site02'], len: 300 }]); St.A.canvas = c; }); window.UI.openPanel('enc:cb1'); }); await wait(page, 400);
  assert.deepEqual(await head(), { pos: 'sticky', t: 'Bypass site BYPASS 1', rec: 'Existing', b: ['Its photos: 0', 'More'] });
  assert.deepEqual(await card(), { open: true, grid: true, nd: '2 to do', need: 2 });
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('.elmenu .mi')].map((b) => b.textContent)).then((L) => L.slice(0, 3)), ['Edit all details…', 'Edit FDUs…', 'Show tips']);
  assert.deepEqual([await vis('#pbody .tipi'), await vis('#pbody .lead')], [0, 0]);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('reserve and broken ports\' details (stage 33, item 105; stage 34, item 109: its site\'s name, site ID / PLA ID, project and reserve date, each named over its box; stage 35, item 120: the reserve date set by the page, the day the port is reserved, not typed): a reserve run\'s details (P13-16 one row, typed once for all four), a broken port\'s break (metres) and remarks; empty: orange, not blocking; a tap on a reserve port brings its row, one port alone its own row; in the port\'s title; kept when the app is opened again; PORT NOTES beside the ODF on the detailed drawing (nothing over anything; Arrange puts it back); vacant again drops them (Undo brings them back)', async () => {
  const { ctx, page, fr: fr0, errors } = await openPage(); let fr = fr0;
  await answer(fr); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 300);
  const port = (q) => jsClick(fr, `#pbody [data-fdu="port"][data-id="d7site01"][data-v="${q}"]`).then(() => wait(page, 250));
  const brush = (b) => jsClick(fr, `#pbody [data-el="brush"][data-v="${b}"]`).then(() => wait(page, 200));
  const rows = () => S(fr, () => [...document.querySelectorAll('#pbody .pnr')].map((r) => r.querySelector('.pk').textContent + ' ' + r.querySelector('.pw').textContent + (r.classList.contains('todo') ? ' (to do)' : '') + ' ' + [...r.querySelectorAll('input, .dtv')].map((i) => i.tagName === 'INPUT' ? i.value + (i.classList.contains('need') ? '?' : '') : i.textContent).join('|')));
  const pn = () => S(fr, () => ((window.AskPage.state.A.term || {}).d7site01 || {}).pn || {});
  const D0 = await S(fr, () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }); /* (item 120) the device's day */
  const focused = () => S(fr, () => { const e = document.activeElement, r = e && e.closest && e.closest('.pnr'); return r ? r.getAttribute('data-pnr') + ':' + e.getAttribute('data-pn') : ''; });
  await brush('reserve'); for (const q of [13, 14, 15, 16]) await port(q);
  assert.deepEqual(await rows(), ['P13-16 Reserved (to do) ?||?|Reserved on ' + D0], 'one row for the four, its site name and project orange (its ID may stay empty); (item 120) the day they were reserved');
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .pnr[data-pnr="13-16"] .pf')].map((l) => l.querySelector('span').textContent + ':' + (l.querySelector('input') ? l.querySelector('input').type : 'words'))),
    ['Site name:text', 'Site ID / PLA ID:text', 'Project:text', 'Reserve date:words'], '(item 109) each named over its box; (item 120) the date as words, no box');
  assert.equal(await S(fr, () => document.querySelectorAll('#pbody [data-pn="date"]').length), 0, '(item 120) no date to type');
  assert.deepEqual(await pn(), { 13: { date: D0 }, 14: { date: D0 }, 15: { date: D0 }, 16: { date: D0 } }, '(item 120) set when reserved');
  const pf = (k) => '#pbody .pnr[data-pnr="13-16"] [data-pn="' + k + '"]';
  assert.ok(['', '13-16:site'].includes(await focused()), 'its first box ready where it is in sight: nothing scrolls to it (beta 8.2, port-taps-never-move-the-screen)'); assert.ok(await fr.$(pf('site')));
  await fr.fill(pf('site'), 'Sample Site'); await fr.press(pf('site'), 'Tab'); await wait(page, 300);
  assert.equal(await focused(), '13-16:siteId', 'Tab: on to its site ID');
  await fr.fill(pf('siteId'), 'PLA-0000'); await fr.press(pf('siteId'), 'Tab'); await wait(page, 300);
  assert.equal(await focused(), '13-16:project', 'Tab: on to the project');
  await fr.fill(pf('project'), 'Sample Project'); await fr.press(pf('project'), 'Enter'); await wait(page, 300);
  const R = { site: 'Sample Site', siteId: 'PLA-0000', project: 'Sample Project', date: D0 };
  assert.deepEqual(await pn(), { 13: R, 14: R, 15: R, 16: R }, 'typed once for all four; (item 120) its date kept');
  await brush('broken'); await port(20);
  assert.deepEqual(await rows(), ['P13-16 Reserved Sample Site|PLA-0000|Sample Project|Reserved on ' + D0 + '', 'P20 Broken (to do) ?|?']);
  await fr.fill('#pbody .pnr[data-pnr="20"] [data-pn="m"]', '1250'); await fr.press('#pbody .pnr[data-pnr="20"] [data-pn="m"]', 'Tab'); await wait(page, 300);
  await fr.fill('#pbody .pnr[data-pnr="20"] [data-pn="rem"]', 'Cut near pole 12'); await fr.press('#pbody .pnr[data-pnr="20"] [data-pn="rem"]', 'Enter'); await wait(page, 300);
  assert.deepEqual((await pn())[20], { m: 1250, rem: 'Cut near pole 12' });
  assert.deepEqual(await rows(), ['P13-16 Reserved Sample Site|PLA-0000|Sample Project|Reserved on ' + D0 + '', 'P20 Broken 1250|Cut near pole 12']);
  // in the port's title (the grid and the terminations' diagram)
  assert.deepEqual(await S(fr, () => [13, 20].map((q) => document.querySelector(`#pbody [data-fdu="port"][data-v="${q}"]`).getAttribute('title'))), ['P13 reserve: reserved for Sample Site (PLA-0000) / Sample Project · ' + D0, 'P20 broken: break at 1,250 m · Cut near pole 12']);
  // a tap on P14 (reserve already): its row in sight; Only P14: its own row, its own site
  await brush('reserve'); await port(14);
  assert.equal(await focused(), '13-16:site'); assert.ok(await S(fr, () => !!document.querySelector('#pbody .pnr.on [data-el="pnone"][data-v="14"]')), 'Only P14');
  await jsClick(fr, '#pbody [data-el="pnone"][data-v="14"]'); await wait(page, 300);
  assert.deepEqual((await rows()).slice(0, 3), ['P13 Reserved Sample Site|PLA-0000|Sample Project|Reserved on ' + D0 + '', 'P14 Reserved Sample Site|PLA-0000|Sample Project|Reserved on ' + D0 + '', 'P15-16 Reserved Sample Site|PLA-0000|Sample Project|Reserved on ' + D0 + '']);
  await fr.fill('#pbody .pnr[data-pnr="14"] [data-pn="site"]', 'Sample Site B'); await fr.press('#pbody .pnr[data-pnr="14"] [data-pn="site"]', 'Enter'); await wait(page, 300);
  assert.deepEqual((await pn())[14], Object.assign({}, R, { site: 'Sample Site B' })); assert.deepEqual((await pn())[13], R, 'the others as they were');
  // the detailed drawing: PORT NOTES beside the ODF, nothing over anything
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 400);
  /* ((beta 7.57, E22) each note wrapped to its box's width: its lines read together, each one a note's start (P…) or the rest of the one before) */
  const pnJoin = (L) => L.reduce((o, t) => { if (o.length && !/^(PORT NOTES|P\d)/.test(t)) o[o.length - 1] += ' ' + t; else o.push(t); return o; }, []);
  const notes = () => S(fr, () => window.UIcore.out('det').prims.filter((q) => q.k === 'tx' && q.part === 'lbl:d7site01:pn').map((q) => q.s)).then(pnJoin);
  assert.deepEqual(await notes(), ['PORT NOTES', 'P13 RESERVED ' + D0 + ': SAMPLE SITE (PLA-0000) / SAMPLE PROJECT', 'P14 RESERVED ' + D0 + ': SAMPLE SITE B (PLA-0000) / SAMPLE PROJECT', 'P15-16 RESERVED ' + D0 + ': SAMPLE SITE (PLA-0000) / SAMPLE PROJECT', 'P20 BROKEN AT 1,250 m: CUT NEAR POLE 12']);
  const clash = () => S(fr, () => window.Splice.clashes(window.UIcore.out('det').prims.filter((q) => q.part && !/^(legend|conn|title|frm:)/.test(q.part)), true).filter((c) => c.a.t === 2 || c.b.t === 2).map((c) => c.a.p.part + ' x ' + c.b.p.part));
  assert.deepEqual(await clash(), [], 'nothing over anything');
  assert.equal(await S(fr, () => window.UIcore.out('det').prims.filter((q) => q.part === 'lbl:d7site02:pn').length), 0, 'none at an ODF with no details');
  // moved by hand, then Arrange: back beside the ODF
  const box = () => S(fr, () => window.UIstage.boxOf('lbl:d7site01:pn'));
  const b0 = await box();
  await S(fr, () => { const ST = window.AskPage.state, s = window.UIcore.out('det').place.s; window.UIcore.change('moved by hand', () => { ST.E.det = Object.assign({}, ST.E.det, { 'lbl:d7site01:pn': { dx: 40 / s, dy: 30 / s } }); }); }); await wait(page, 300);
  assert.ok(Math.abs((await box())[0] - b0[0]) > 5, 'moved');
  await fr.click('#arrBtn'); await wait(page, 500);
  const gap = await S(fr, () => { const a = window.UIstage.boxOf('lbl:d7site01:pn'), b = window.UIstage.boxOf('sym:d7site01'), s = window.UIcore.out('det').place.s; return Math.max(0, a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]) / s; });
  assert.ok(gap < 12, 'Arrange: beside the ODF again (' + gap.toFixed(1) + ' mm off its box)'); assert.equal(await S(fr, () => window.AskPage.state.E.det['lbl:d7site01:pn']), undefined); assert.deepEqual(await clash(), []);
  // kept when the app is opened again
  await S(fr, () => window.AskPage.flush()); await wait(page, 300);
  const kept = await page.evaluate(() => window.__polecam.splice.of2()); assert.deepEqual(kept.A.term.d7site01.pn[20], { m: 1250, rem: 'Cut near pole 12' }, 'saved with the work');
  fr = await reopen(page); await wait(page, 300);
  assert.deepEqual((await pn())[13], R); assert.deepEqual((await pn())[20], { m: 1250, rem: 'Cut near pole 12' });
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 300);
  assert.equal((await rows()).length, 4);
  // vacant again: its details dropped; Undo brings them back
  await brush('vacant'); await port(20);
  assert.equal((await pn())[20], undefined); assert.equal(((await S(fr, () => window.AskPage.state.A.term.d7site01.pst)) || {})[20], undefined);
  assert.equal((await rows()).length, 3, 'its row gone');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual((await pn())[20], { m: 1250, rem: 'Cut near pole 12' }, 'Undo: back');
  /* (item 109) an older note ({ site, proj }): read into Site name and Project, its PORT NOTES line as before; a field changed writes project */
  await S(fr, () => { const C = window.UIcore, ST = C.ST; C.change('an older note', () => { const A = ST.A; A.term = Object.assign({}, A.term); const t = Object.assign({}, A.term.d7site01); t.pst = Object.assign({}, t.pst, { 30: 'reserve' }); t.pn = Object.assign({}, t.pn, { 30: { site: 'Old Site', proj: 'Old Project' } }); A.term.d7site01 = t; }); }); await wait(page, 300);
  assert.ok((await rows()).includes('P30 Reserved Old Site||Old Project|Not recorded'), 'its project in Project; (item 120) no date kept: none made up: ' + (await rows()).join(' / '));
  assert.ok((await notes()).includes('P30 RESERVED: OLD SITE / OLD PROJECT'));
  await fr.fill('#pbody .pnr[data-pnr="30"] [data-pn="siteId"]', 'PLA-0030'); await fr.press('#pbody .pnr[data-pnr="30"] [data-pn="siteId"]', 'Enter'); await wait(page, 300);
  assert.deepEqual((await pn())[30], { site: 'Old Site', project: 'Old Project', siteId: 'PLA-0030' }, 'written in the new shape (still no date)');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('terminations by buffer (item 81): no range chips; a heading block per cable (its ID, what it is, where it goes) and the FDU\'s (its ID, the site, its pigtails); each cable\'s buffers and the pigtails by 12 fold and open; a folded one a band with how many; a fiber of the second cable terminated by its own key', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { const C = window.UIcore, ST = C.ST; C.change('cable added', () => { const c1 = Object.assign({ recs: [] }, ST.A.canvas); c1.runs = (c1.runs || []).concat([{ fid: 'cvx81', n: 81, size: 12, ex: false, path: ['d7site01', 'd7tp12'], len: 0 }]); ST.A.canvas = c1; }); }); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 300);
  const q = (sel) => S(fr, (s2) => [...document.querySelectorAll(s2)].map((e) => e.textContent.replace(/\s+/g, ' ').trim()), sel);
  const click = (sel) => S(fr, (s2) => { const el = document.querySelector(s2); if (!el) return false; el.dispatchEvent(new MouseEvent('click', { bubbles: true })); return true; }, sel);
  assert.equal((await q('.tmpg')).length, 0, 'no range chips');
  /* (changed on purpose in Beta 8.2, the owner, 1 Jan 2027: "add 1 for cable Entry model for ODF same with the closures ... removing unnecessary text": the cables' names over the lists are in its Cable Entry picture and its rows, each with its letter) */
  const hd = await q('#odfEntry .fport'), hs = await q('#tmSet .tmrow'); assert.deepEqual([hd.length, hs.length, (await q('.tmcols .ch')).length], [2, 2, 0], 'two cables: ' + hd.join(' | ')); assert.match(hd[0], /^A\s*72E-0701\s*72C → RIVERSIDE/); assert.match(hd[1], /^B\s*12C new\s*12C → CL-0712$/);
  assert.match(hs[0], /^A\s*72E-0701\s*72C existing AE · → RIVERSIDE EXCHANGE \(via CL-0712, CL-0720\)/, '(stage 35, item 125) AE: its cable type'); assert.match(hs[1], /^B\s*12C new\s*→ CL-0712/);
  const K2 = await S(fr, () => [...document.querySelectorAll('#tmSvg [data-tm="tube"]')].map((e) => e.getAttribute('data-k')).filter((k, i, a) => a.indexOf(k) === i)[1]);
  assert.deepEqual([(await q('#tmSvg [data-tm="tube"]')).length, (await q('#tmSvg [data-tm="pg"]')).length], [7, 6], '6 + 1 buffers, 6 groups of 12 pigtails');
  assert.deepEqual([(await q('#tmSvg [data-tm="fib"]')).length, (await q('#tmSvg [data-tm="pig"]')).length], [12, 12], 'the first buffer and the first 12 open');
  assert.ok((await q('#tmSvg .tmx.bn')).includes('12'), 'a folded buffer to a folded group: one band, 12');
  assert.ok(await click('#tmSvg [data-tm="tube"][data-v="2"]')); await wait(page, 200);
  assert.equal((await q('#tmSvg [data-tm="fib"]')).length, 24, 'Orange opened');
  assert.ok(await click('#tmSvg [data-tm="tube"][data-v="2"]')); await wait(page, 200);
  assert.equal((await q('#tmSvg [data-tm="fib"]')).length, 12, 'and folded again');
  assert.ok(await click(`#tmSvg [data-tm="tube"][data-k="${K2}"][data-v="1"]`)); await wait(page, 200);
  assert.ok(await click('#tmSvg [data-tm="pg"][data-v="5"]')); await wait(page, 200);
  assert.ok(await click(`#tmSvg [data-tm="fib"][data-k="${K2}"][data-v="1"]`)); await wait(page, 150);
  assert.match((await q('.spltip'))[0], /F1 of 12C new picked/);
  assert.ok(await click('#tmSvg [data-tm="pig"][data-v="50"]')); await wait(page, 300);
  assert.ok(await S(fr, (k) => window.AskPage.state.A.term.d7site01.map.some((e) => e.k === k && e.f === 1 && e.p === 50), K2), 'F1 of the 12C on P50');
  assert.match((await q('#tmSvg [data-tm="pig"][data-v="50"] .fn'))[0], /^P50 this work's · B:F1$|^P50 vacant · B:F1$/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('back to splicing (item 71): Show on the Drawing (centred and picked) and Show on the map leave "‹ Back to splicing", which brings the page back as it was: its view, zoom and pan, the panel open, the selection, View or Edit', async () => {
  const { ctx, page, errors } = await openPage(); let { fr } = await (async () => ({ fr: page.frames().find((f) => /splice\.html/.test(f.url())) }))();
  await answer(fr); await wait(page, 300);
  const setUp = async (f) => { await S(f, () => { const UI = window.UI; UI.setView('det'); UI.setMode('edit'); window.UIpanel.openPanel('enc:d7tp12'); const St = window.AskPage.state; St.sel = ['sym:d7tp12']; St.vb.det = { x: 40, y: 60, w: 120, h: 70 }; window.UIstage.applyVB(); UI.render(); }); await wait(page, 300); };
  const where = (f) => S(f, () => { const St = window.AskPage.state; return { view: St.view, mode: St.mode, panel: St.panel.at, sel: St.sel.slice(), vb: St.vb.det && [St.vb.det.x, St.vb.det.y, St.vb.det.w, St.vb.det.h].map(Math.round) }; });
  const back = async () => { let f2 = null; for (let i = 0; i < 80; i++) { await wait(page, 250); f2 = page.frames().find((f) => /splice\.html/.test(f.url())); if (f2 && await f2.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.ctx && window.AskPage.state.panel && window.AskPage.state.panel.at !== 'home')).catch(() => false)) break; } await wait(page, 300); return f2; };
  await setUp(fr); const w0 = await where(fr);
  assert.deepEqual(w0, { view: 'det', mode: 'edit', panel: 'enc:d7tp12', sel: ['sym:d7tp12'], vb: [40, 60, 120, 70] });
  /* Show on the Drawing: the page closes, the Drawing shows the closure's pole centred and picked, ‹ Back to splicing over it */
  await S(fr, () => window.UI.showOnDrawing('d7tp12')); await wait(page, 1200);
  const d = await page.evaluate(() => { const b = document.getElementById('drawSplBack'); return { open: !document.getElementById('drawing').hidden, back: !!b && !b.hidden && b.textContent, splice: !!window.__polecam.splice.now() }; });
  assert.deepEqual(d, { open: true, back: '‹ Back to splicing', splice: false });
  await page.click('#drawSplBack'); fr = await back();
  assert.deepEqual(await where(fr), w0, 'back as it was');
  assert.equal(await page.evaluate(() => { const b = document.getElementById('drawSplBack'); return !b || b.hidden; }), true, 'the button gone');
  /* Show on the map: the found record's chip, ‹ Back to splicing */
  await S(fr, () => window.UI.showOnMap('d7tp12')); await wait(page, 1200);
  assert.equal(await page.evaluate(() => document.getElementById('hlList').textContent), '‹ Back to splicing');
  await page.click('#hlList'); fr = await back();
  assert.deepEqual(await where(fr), w0, 'back as it was, from the map');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('model space (item 78): the detailed drawing never laid out again either (an ODF and a cable added move none of its boxes); sheets laid over the drawing: added, moved, hidden; each prints what is inside its frame, clipped; Fit to the sheet; Undo', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const cen = () => S(fr, () => { const O = window.UIcore.out('det'), r = {}; O.boxes.forEach((e, k) => { if (/^sym:/.test(k)) r[k] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; }); return r; });
  const moved = (a, b) => Object.keys(a).filter((k) => b[k] && Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]) > 0.05);
  const c0 = await cen();
  await S(fr, () => { window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [330, 120]); window.UI.closeOverlay(); }); await wait(page, 400);
  const c1 = await cen(); assert.deepEqual(moved(c0, c1), [], 'an ODF placed: no box of the detailed drawing moved');
  assert.ok(await S(fr, () => window.AskPage.state.E.det['@pin'].s > 0), 'the detailed drawing kept where it is');
  await S(fr, () => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:d7site02'); window.UIenc.placeTap('sym:cs1'); window.UIenc.placeTap('sym:cs1'); window.UI.closeOverlay(); }); await wait(page, 500);
  /* (stage 31: a box that grew with its new cable into another is set clear of it, a short way; nothing else moves) */
  const c2 = await cen(), over = await S(fr, () => { const L = []; window.UIcore.out('det').boxes.forEach((e, k) => { if (/^sym:/.test(k)) L.push([k, e.box]); }); return L.filter((a, i) => L.slice(i + 1).some((b) => a[1][0] < b[1][2] - 0.2 && a[1][2] > b[1][0] + 0.2 && a[1][1] < b[1][3] - 0.2 && a[1][3] > b[1][1] + 0.2)).map((a) => a[0]); });
  assert.deepEqual(over, [], 'a cable added: no box on another');
  assert.deepEqual(moved(c1, c2).filter((k) => Math.hypot(c1[k][0] - c2[k][0], c1[k][1] - c2[k][1]) > 25), [], 'a cable added: nothing moved but a box set clear of one it grew into, a short way');
  // a sheet laid over the detailed drawing: its frame drawn on the page (not a sheet of its own there), a sheet of its own when printed
  /* (frames are numbered from 0; a blank one the app left out keeps its number: one more is numbered after the last) */
  const n0 = await S(fr, () => Math.max(...window.UIcore.out('det').ms.frames.map((f) => f.i)) + 1);
  await S(fr, () => { window.UI.setView('det'); window.UItb.tbAct('sheet+'); }); await wait(page, 400);
  const nx = await S(fr, () => window.AskPage.state.E.det['@sheets']); assert.equal(nx, n0, 'one more frame');
  assert.ok(await S(fr, (k) => window.UIcore.out('det').boxes.has('frm:' + k) && window.UIcore.out('det').n === 1, nx), 'its frame drawn over the drawing');
  const nv = await S(fr, () => window.UIcore.out('det').ms.frames.length); /* (its sheet's number: the frames drawn, in order; a blank one left out not counted) */
  assert.equal(await S(fr, (k) => window.UIcore.partInfo('frm:' + k, 'det').name, nx), 'Sheet ' + nv);
  const labs = () => S(fr, () => window.UIcore.sheetsAll().map((sh) => sh.label));
  const L2 = 'Splicing details ' + nv;
  assert.ok((await labs()).includes(L2), 'printed as a sheet of its own');
  // moved over the drawing (half a sheet in): what is inside it prints, every line inside the sheet's drawing area
  await S(fr, (k) => { const ms = window.UIcore.out('det').ms, W = ms.fw; window.UIcore.change('moved', () => { const ST = window.AskPage.state; ST.E.det = Object.assign({}, ST.E.det, { ['frm:' + k]: { dx: -k * W + W / 2, dy: 0 } }); }); }, nx); await wait(page, 400);
  const chk = await S(fr, (L) => { const ms = window.UIcore.out('det').ms, A = ms.area, all = window.UIcore.sheetsAll(), sh = all.filter((s) => s.label === L)[0], one = all.filter((s) => s.label === 'Splicing details 1')[0];
    const draw = (s) => s.prims.filter((q) => /^FIBER|^CLOSURE|^SITE/.test(q.lay) && q.pts && !/^(legend|title|conn)$/.test(q.part || '')), inA = (q) => q.pts.every((p) => p[0] >= A.x0 - 0.02 && p[0] <= A.x1 + 0.02 && p[1] >= A.y0 - 0.02 && p[1] <= A.y1 + 0.02);
    return { n: draw(sh).length, all: draw(sh).every(inA), one: !!one && draw(one).every(inA), frames: ms.frames.length }; }, L2);
  assert.ok(chk.n > 0, 'the frame over the drawing prints its part'); assert.ok(chk.all && chk.one, 'clipped to the drawing area'); assert.equal(chk.frames, nv);
  // hidden: no sheet for it; Undo brings it back
  await S(fr, (k) => { window.AskPage.state.sel = ['frm:' + k]; window.UI.render(); window.UItb.tbAct('hide'); }, nx); await wait(page, 400);
  assert.ok(!(await labs()).includes(L2), 'a hidden sheet prints nothing');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.ok((await labs()).includes(L2));
  // the single line has its own
  await S(fr, () => { window.UI.setView('sld'); window.UItb.tbAct('sheet+'); }); await wait(page, 400);
  assert.ok((await labs()).includes('Single line 2'));
  // Fit 2 × 1 (item 85): the pin let go, the frames laid again as two sheets; Undo
  await S(fr, () => { window.UI.setView('det'); window.UItb.tbAct('fit', '2x1'); }); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.E.det['@pin']), undefined);
  assert.deepEqual(await S(fr, () => window.AskPage.state.E.det['@fit']), [2, 1]);
  assert.equal(await S(fr, () => window.UIcore.out('det').ms.n), 2);
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.ok(await S(fr, () => !!window.AskPage.state.E.det['@pin']));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('labels never overlap (item 79): a closure moved beside a vertical existing cable (the words over its "EXISTING 72 FOC"): every label that met words, a symbol or a line moved (never the symbol) to the nearest free place, a leader where it went further; a cable\'s words along their cable; a hand move starts where the label is drawn', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 500);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); const s = window.UIcore.out('sld').place.s; window.UIcore.change('moved', () => { const ST = window.AskPage.state; ST.E.sld = Object.assign({}, ST.E.sld, { 'sym:d7tn20': { dx: (196 - 280.5) / s, dy: (182 - 202.5) / s } }); }); }); await wait(page, 500);
  const look = (ex) => S(fr, (e) => { const r = window.Splice.build(Object.assign({}, window.AskPage.state.model, { modelSpace: true }, e), ['sld']), P = r.sheets[0].prims.filter((q) => q.part && !/^(legend|conn|title|frm:)/.test(q.part));
    const cl = window.Splice.clashes(P, false).filter((c) => c.a.t === 2 || c.b.t === 2).map((c) => c.a.p.part + ' x ' + c.b.p.part), syms = {};
    P.filter((q) => /^sym:/.test(q.part)).forEach((q) => { syms[q.part] = (syms[q.part] || '') + JSON.stringify(q.pts || q.c || q.p); });
    const v = P.filter((q) => q.k === 'tx' && q.s === 'EXISTING 72 FOC AE' && q.part === 'clbl:d7f1~d7site02~d7tp20')[0];
    return { cl, syms, vrot: v ? Math.abs(v.rot) : null, leaders: r.sheets[0].prims.filter((q) => q.ldr).length }; }, ex || {});
  const was = await look({ noDeclutter: true }), now = await look();
  assert.ok(was.cl.some((c) => /lbl:d7tn20/.test(c) && /clbl:d7f1~d7tp12~d7tp20|cab:d7f1~d7site02~d7tp20/.test(c)), 'as reported: the closure\'s words over the existing cable and its words');
  assert.deepEqual(now.cl, [], 'nothing meets now');
  assert.deepEqual(now.syms, was.syms, 'no symbol moved');
  assert.equal(now.vrot, 90, 'the vertical cable\'s words along it');
  assert.ok(now.leaders >= 1, 'a leader where a label went further than its height');
  // a hand move of a label the drawing moved: from where it is drawn (no jump)
  const auto = await S(fr, () => window.UIcore.out('sld').auto['lbl:d7tn20']); assert.ok(auto, 'the closure\'s words moved clear');
  const b0 = await S(fr, () => window.UIstage.boxOf('lbl:d7tn20:n')), r0 = await S(fr, () => window.UIstage.boxOf('lbl:d7tn20:r')); /* ((stage 33, item 98) its name, a piece of its words) */
  await S(fr, () => { window.AskPage.state.sel = ['lbl:d7tn20:n']; window.UI.render(); window.UIstage.nudge(1, 0); }); await wait(page, 400);
  const b1 = await S(fr, () => window.UIstage.boxOf('lbl:d7tn20:n')), r1 = await S(fr, () => window.UIstage.boxOf('lbl:d7tn20:r'));
  assert.ok(Math.abs(b1[0] - b0[0] - 1) < 0.3 && Math.abs(b1[1] - b0[1]) < 0.3, 'nudged 1 mm from where it was drawn');
  assert.ok(Math.abs(r1[0] - r0[0]) < 0.3 && Math.abs(r1[1] - r0[1]) < 0.3, 'the rest of its words stay where they were drawn: ' + r0 + ' / ' + r1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('show on the Drawing (item 80): centred, picked and ringed on the closure\'s own symbol (not its pole); Esc on the Drawing goes back to splicing', async () => {
  const { ctx, page, errors } = await openPage(); let fr = page.frames().find((f) => /splice\.html/.test(f.url()));
  await answer(fr); await wait(page, 300);
  await S(fr, () => window.UI.showOnDrawing('d7tp12')); await wait(page, 1200);
  const f = await page.evaluate(() => { const x = window.__polecam.drwFound(); return { f: x, v: x && { cx: x.cx, cy: x.cy } }; });
  assert.equal(f.f.id, 'd7tp12'); assert.equal(f.f.sel, 'd7tp12');
  assert.ok(f.f.sym, 'the closure has a symbol of its own on the Drawing');
  assert.ok(Math.abs(f.v.cx - f.f.sym[0]) < 0.01 && Math.abs(f.v.cy - f.f.sym[1]) < 0.01, 'centred on the closure\'s symbol (not its pole)');
  assert.match(f.f.info, /^CL-0712 on TP-0712 · /, 'said as the closure on its pole');
  await page.keyboard.press('Escape');
  let back = null; for (let i = 0; i < 80 && !back; i++) { await wait(page, 250); const f2 = page.frames().find((x) => /splice\.html/.test(x.url())); if (f2 && await f2.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.model)).catch(() => false)) back = f2; }
  assert.ok(back, 'Esc: back to splicing');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a port picked on the detailed drawing (item 82): only its own fibers\' lane lit (not the other spare lanes of its cable), the moving dash one line end to end through the closures', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { const St = window.AskPage.state; window.UIcore.change('answers', () => { St.A.live = Object.assign({}, St.A.live, { d7site01: '4-12,16-20' }); }); }); await wait(page, 300);
  await S(fr, () => window.UI.setView('det')); await wait(page, 300);
  const r = await S(fr, () => {
    const O = window.UIcore.out('det'), ST = window.AskPage.state, lanes = O.prims.filter((q) => q.k === 'pl' && q.part === 'cab:' + ST.ctx.kmap[0] && q.lay === 'FIBER_SPARE').map((q) => q.lnf.length);
    const P = window.UIenc.pathOf('port:d7site01:13', 'det'); ST.path = Object.assign({ view: 'det' }, P); window.UIstage.drawSel();
    const n = {}; P.parts.forEach((k) => { const m = /^lane:(.+)\|(\d+)$/.exec(k); if (m) n[m[2]] = 1; });
    const lit = O.prims.filter((q) => q.k === 'pl' && q.part === 'cab:' + ST.ctx.kmap[0] && q.lay === 'FIBER_SPARE' && q.lnf.some((f) => n[f])).map((q) => q.lnf.length);
    return { lanes, lit, fibers: Object.keys(n).map(Number), say: P.say, flow: document.querySelectorAll('#selL g.flow.path polyline').length };
  });
  assert.deepEqual(r.lanes.sort((a, b) => a - b), [3, 52], 'two spare lanes on the cable: F13-15 and F21-72');
  assert.deepEqual(r.fibers, [13, 14, 15]); assert.deepEqual(r.lit, [3], 'only the F13-15 lane lit');
  assert.match(r.say, /^F13-15 end at PINEWOOD EXCHANGE P13-15/);
  assert.equal(r.flow, 1, 'the moving dash: one line, through both closures, port to port');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('short words, never upside down (item 84): TBC for TO BE CONFIRMED, CAPACITY: 48, Capacity: 72; with the closures and a site moved round, every label reads left to right or bottom to top', async () => {
  const { ctx, page, fr, errors } = await openPage();
  const T = () => S(fr, () => { const o = []; ['sld', 'det'].forEach((v) => window.UIcore.out(v).prims.forEach((q) => { if (q.k === 'tx') o.push({ s: q.s, part: q.part || '', rot: q.rot || 0 }); })); return o; });
  const t0 = await T();
  assert.ok(!t0.some((t) => /TO BE CONFIRMED|\bPORTS\b|\bPorts\b|PASSES UNCUT/.test(t.s)), 'short words: ' + t0.filter((t) => /TO BE CONFIRMED|PORTS|Ports|PASSES UNCUT/.test(t.s)).map((t) => t.s).join(' | '));
  assert.ok(t0.some((t) => /^Capacity: \d+$/.test(t.s)), 'Capacity: 72');
  await answer(fr); await wait(page, 400);
  await S(fr, () => { window.UI.setMode('edit'); const s = window.UIcore.out('sld').place.s; window.UIcore.change('moved', () => { const ST = window.AskPage.state; ST.E.sld = Object.assign({}, ST.E.sld, { 'sym:d7site02': { dx: 120 / s, dy: 30 / s }, 'sym:d7tn20': { dx: -60 / s, dy: -25 / s } }); }); }); await wait(page, 500);
  const up = (r) => { let x = ((r % 360) + 360) % 360; if (x > 180) x -= 360; return x > -89.99 && x <= 90.01; };
  const bad = (await T()).filter((t) => /^(lbl|tag|clbl|len|fib):/.test(t.part) && !up(t.rot));
  assert.deepEqual(bad.map((t) => t.s + ' ' + t.rot), [], 'none upside down');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('model space canvas (items 85, 83): no border or title block on the canvas, the sheets\' frames on it named Sheet 1…; "PDF: n sheets" always in sight, the same as the A3 sheets; Fit 1 sheet / 2 × 2 / Auto; no grid names on a sheet', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 400);
  const st = () => S(fr, () => { const C = window.UIcore, all = C.sheetsAll(), det = all.filter((s) => s.vw === 'det'), O = C.out('det');
    return { title: ['sld', 'det'].some((v) => C.out(v).prims.some((q) => q.part === 'title')), frm0: O.boxes.has('frm:0') && C.partInfo('frm:0', 'det').name, n: O.ms.n, nDet: det.length, all: all.length,
      grid: det.some((s) => s.prims.some((q) => q.lay === 'GRID')), chip: (document.querySelector('#viewChip .shcount') || {}).textContent || '' }; });
  const a = await st();
  assert.equal(a.title, false, 'no title block or border on the canvas');
  assert.equal(a.frm0, 'Sheet 1');
  assert.equal(a.nDet, a.n, 'the A3 sheets: one per frame');
  assert.equal(a.chip, 'PDF: ' + a.all + ' sheet' + (a.all > 1 ? 's' : ''));
  assert.equal(a.grid, false, 'no grid names');
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UItb.tbAct('fit', '1x1'); }); await wait(page, 400);
  let b = await st(); assert.equal(b.n, 1); assert.equal(b.nDet, 1);
  await S(fr, () => window.UItb.tbAct('fit', '2x2')); await wait(page, 400);
  b = await st(); assert.equal(b.n, 4); assert.equal(b.nDet, 4); assert.equal(b.chip, 'PDF: ' + b.all + ' sheets');
  await S(fr, () => window.UItb.tbAct('fit', 'auto')); await wait(page, 400);
  b = await st(); assert.equal(b.nDet, b.n); assert.equal(b.n, a.n, 'auto: as at first');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- (stage 32) box select, rearranging, the copy, the group, the cable words' arrow ---------- */
const frameXY = (page) => page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
const scrOf = async (page, fr, xy) => { const fb = await frameXY(page), p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy); return { x: fb.x + p.x, y: fb.y + p.y }; };
/** a point of empty paper (sheet mm, y up) near xy: nothing under it */
const freeNear = (fr, xy) => fr.evaluate((q) => { for (let r = 0; r <= 12; r += 1) for (let a = 0; a < 16; a++) { const p = [q[0] + r * Math.cos(a * Math.PI / 8), q[1] + r * Math.sin(a * Math.PI / 8)]; if (!window.UIstage.hitAllMM(p).length) return p; } return null; }, xy);
/** the box round a part with its words and tags (sheet mm, y up) */
const roomOf = (fr, k) => fr.evaluate((key) => { let U = null; window.UIstage.followers([key]).forEach((k2) => { const b = window.UIstage.boxOf(k2); if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); return U; }, k);
/** a mouse drag (sheet mm) with the look of the box while dragging */
async function mdrag(page, fr, a, b, o) {
  o = o || {}; const A = await scrOf(page, fr, a), B = await scrOf(page, fr, b);
  if (o.shift) await page.keyboard.down('Shift'); if (o.alt) await page.keyboard.down('Alt');
  await page.mouse.move(A.x, A.y); await page.mouse.down(o.button ? { button: o.button } : undefined); await page.mouse.move(A.x + (B.x > A.x ? 6 : -6), A.y + 4, { steps: 2 }); await page.mouse.move(B.x, B.y, { steps: 8 });
  const look = await fr.evaluate(() => { const r = document.querySelector('#boxL rect'); return r ? { m: r.getAttribute('data-box'), dash: r.getAttribute('stroke-dasharray') || '' } : null; });
  await page.mouse.up(o.button ? { button: o.button } : undefined); if (o.alt) await page.keyboard.up('Alt'); if (o.shift) await page.keyboard.up('Shift'); await wait(page, 350); return look;
}
const overlaps = (fr, keys) => fr.evaluate((ks) => { const O = window.UIcore.out(), out = []; ks.forEach((k) => { const b = window.UIstage.boxOf(k); if (!b) return; O.boxes.forEach((e, k2) => { if (k2 === k || !/^(sym|note):/.test(k2)) return; const q = e.box; if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) out.push(k + ' on ' + k2); }); }); return out; }, keys);
const ptIds = (fr) => S(fr, () => window.AskPage.state.ctx.B.points.map((p) => p.id));

test('box select (stage 32, item 91, Q1): a mouse drag on empty paper boxes (left to right: wholly inside, a solid blue window; right to left: touched too, a dashed green crossing), Shift adds and takes off; the group moves as one (one Undo); "Select objects:" takes W and a drag; the middle button and Space + drag move the sheet', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.AskPage.state.sel = []; window.UI.render(); }); await wait(page, 300);
  const sel = () => S(fr, () => window.AskPage.state.sel.slice()), mid = (k) => midOf(fr, k), undoN = () => S(fr, () => window.AskPage.state.undo.length);
  const X = 'sym:d7site02', Y = 'sym:d7tp12', UX = await roomOf(fr, X), BY = await S(fr, (k) => window.UIstage.boxOf(k), Y);
  // a window round RIVERSIDE and its words: it is selected, a solid blue box while dragging
  const w0 = await freeNear(fr, [UX[0] - 2, UX[3] + 2]), w1 = [UX[2] + 2, UX[1] - 2];
  let look = await mdrag(page, fr, w0, w1); assert.deepEqual(look, { m: 'w', dash: '' }, 'a window'); assert.ok((await sel()).indexOf(X) >= 0, 'in the window: ' + (await sel()));
  assert.ok((await sel()).every((k) => !/^fib:.*\|.*\|/.test(k) && !/^spl:|^port:/.test(k)), 'no fiber, splice or port on its own');
  // right to left over a corner of CL-0712, Shift: added (a dashed green crossing); again: taken off; left to right over the same corner: not picked
  const c0 = await freeNear(fr, [BY[2] + 3, BY[3] + 3]), c1 = [(BY[0] + BY[2]) / 2, (BY[1] + BY[3]) / 2];
  look = await mdrag(page, fr, c0, c1, { shift: true }); assert.equal(look.m, 'c'); assert.equal(look.dash, '6 4');
  let s = await sel(); assert.ok(s.indexOf(X) >= 0 && s.indexOf(Y) >= 0, 'both: ' + s);
  await mdrag(page, fr, c0, c1, { shift: true }); s = await sel(); assert.ok(s.indexOf(X) >= 0 && s.indexOf(Y) < 0, 'taken off: ' + s);
  await mdrag(page, fr, c0, c1, { shift: true }); 
  // the two dragged as one: both moved as much; one Undo takes it back
  const a0 = await mid(X), b0 = await mid(Y), u0 = await undoN(), g = await S(fr, (k) => { const O = window.UIcore.out(), e = O.boxes.get(k); const q = O.prims[e.idx[0]]; return q.pts ? q.pts[0] : q.p; }, X);
  await mdrag(page, fr, g, [g[0] + 12, g[1] - 6], { alt: true });
  const a1 = await mid(X), b1 = await mid(Y); assert.ok(Math.abs(a1[0] - a0[0] - 12) < 0.3 && Math.abs(b1[0] - b0[0] - 12) < 0.3 && Math.abs(a1[1] - a0[1] + 6) < 0.3 && Math.abs(b1[1] - b0[1] + 6) < 0.3, 'moved together: ' + [a0, a1, b0, b1].join(' | '));
  assert.equal(await undoN(), u0 + 1, 'one step'); await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.ok(Math.hypot((await mid(X))[0] - a0[0], (await mid(X))[1] - a0[1]) < 0.05 && Math.hypot((await mid(Y))[0] - b0[0], (await mid(Y))[1] - b0[1]) < 0.05, 'one Undo: both back');
  // the command line: MOVE with nothing selected asks "Select objects:"; W, two corners: the window; a mouse box answers it too
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); }); await fr.click('.ttl');
  await page.keyboard.type('m'); await page.keyboard.press('Enter'); await wait(page, 150);
  const st = () => S(fr, () => window.UIcmd.ctl().state());
  assert.equal((await st()).kind, 'select'); assert.match((await st()).prompt, /Select objects/);
  await page.keyboard.type('w'); await page.keyboard.press('Enter'); await wait(page, 100); assert.match((await st()).prompt, /First corner/);
  await S(fr, (p) => window.UIcmd.tap(p), w0); await wait(page, 100); assert.match((await st()).prompt, /Other corner/); await S(fr, (p) => window.UIcmd.tap(p), w1); await wait(page, 150);
  assert.ok((await st()).sel.indexOf(X) >= 0, 'W: ' + (await st()).sel);
  await mdrag(page, fr, c0, c1); assert.ok((await st()).sel.indexOf(Y) >= 0, 'a box dragged answers it: ' + (await st()).sel);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await wait(page, 150);
  // the middle button pans (nothing selected, no box); Space held + a drag on a part pans and moves nothing; Space alone: the last command again
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); });
  const vb = () => S(fr, () => Object.assign({}, window.AskPage.state.vb.sld)), v0 = await vb();
  await mdrag(page, fr, c1, [c1[0] + 30, c1[1] + 10], { button: 'middle' }); const v1 = await vb();
  assert.ok(Math.abs(v1.x - v0.x) > 5, 'panned: ' + v0.x + ' → ' + v1.x); assert.deepEqual(await sel(), []);
  const y0 = await mid(Y); await fr.click('.ttl'); await page.keyboard.down('Space'); await wait(page, 80);
  assert.ok(await S(fr, () => document.getElementById('stage').classList.contains('spacepan')));
  await mdrag(page, fr, c1, [c1[0] - 20, c1[1] - 10]); await page.keyboard.up('Space'); await wait(page, 150);
  const v2 = await vb(); assert.ok(Math.abs(v2.x - v1.x) > 5, 'Space + drag panned'); assert.deepEqual(await mid(Y), y0, 'nothing moved'); assert.equal((await st()).cmd, null, 'Space after a pan: nothing else');
  await page.keyboard.press('Space'); await wait(page, 150); assert.equal((await st()).cmd, 'MOVE', 'Space alone: the last command again');
  await page.keyboard.press('Escape'); await wait(page, 100);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('box select on a phone (stage 32, item 91, Q2): one finger pans; the Select box button, or a long press on empty paper then a drag, draws a box; a long press let go: the menu; Copy puts the copy beside it in free room, selected (item 95)', async () => {
  const { ctx, page, fr, errors } = await openPage({ phone: true });
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.sheetTo('peek'); const S0 = window.AskPage.state, B = window.UIstage.boxOf('sym:d7site02'); S0.vb.sld = { x: B[0] - 40, y: 297 - B[3] - 40, w: 100, h: 300 }; window.UIstage.applyVB(); S0.sel = []; window.UI.render(); }); await wait(page, 300);
  await S(fr, () => { window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); }); await wait(page, 400); /* (the panel lowered: the round buttons free) */
  const cdp = await ctx.newCDPSession(page), X = 'sym:d7site02', UX = await roomOf(fr, X);
  const touch = async (a, b, o) => { o = o || {}; const A = await scrOf(page, fr, a), B = b ? await scrOf(page, fr, b) : A; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A.x, y: A.y }] }); await wait(page, o.hold || 60);
    if (b) for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A.x + (B.x - A.x) * i / 8, y: A.y + (B.y - A.y) * i / 8 }] }); await wait(page, 30); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(page, 350); };
  const sel = () => S(fr, () => window.AskPage.state.sel.slice()), vb = () => S(fr, () => Object.assign({}, window.AskPage.state.vb.sld));
  const w0 = await freeNear(fr, [UX[0] - 2, UX[3] + 2]), w1 = [UX[2] + 2, UX[1] - 2];
  // one finger: pans, selects nothing
  const v0 = await vb(); await touch(w0, w1); assert.ok(Math.abs((await vb()).y - v0.y) > 2, 'panned'); assert.deepEqual(await sel(), []);
  await S(fr, (v) => { window.AskPage.state.vb.sld = v; window.UIstage.applyVB(); }, v0); await wait(page, 200);
  // the Select box button: a finger's drag boxes
  const bb = await S(fr, () => { const r = document.getElementById('boxBtn').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, hid: document.getElementById('boxBtn').hidden }; }), fb = await frameXY(page);
  assert.equal(bb.hid, false, 'the button in Edit'); await page.touchscreen.tap(fb.x + bb.x, fb.y + bb.y); await wait(page, 250);
  assert.equal(await S(fr, () => document.getElementById('boxBtn').getAttribute('aria-pressed')), 'true');
  await touch(w0, w1); assert.ok((await sel()).indexOf(X) >= 0, 'boxed: ' + (await sel()));
  await page.touchscreen.tap(fb.x + bb.x, fb.y + bb.y); await wait(page, 250); await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); });
  // a long press on empty paper, then a drag: a box; let go without a drag: the drawing's menu there
  await touch(w0, w1, { hold: 750 }); assert.ok((await sel()).indexOf(X) >= 0, 'long press + drag boxed: ' + (await sel()));
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); }); await touch(w0, null, { hold: 750 });
  assert.ok(await S(fr, () => !!document.getElementById('ctxm')), 'the menu on letting go'); await page.touchscreen.tap(fb.x + 30, fb.y + 300); await wait(page, 300);
  // Copy (the bar's button, a finger): beside it in free room, selected, one Undo step
  await S(fr, (k) => { window.AskPage.state.sel = [k]; window.UI.render(); }, X); await wait(page, 200);
  const ids0 = await ptIds(fr), u0 = await S(fr, () => window.AskPage.state.undo.length);
  const cb = await S(fr, () => { const b = document.querySelector('#tb [data-a="copy"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  assert.ok(cb, 'a Copy button on the bar'); await page.touchscreen.tap(fb.x + cb.x, fb.y + cb.y); await wait(page, 500);
  const nw = (await ptIds(fr)).filter((i) => ids0.indexOf(i) < 0); assert.equal(nw.length, 1, 'one copy: ' + nw);
  assert.deepEqual(await sel(), ['sym:' + nw[0]], 'selected'); assert.deepEqual(await overlaps(fr, ['sym:' + nw[0]]), [], 'on no other part');
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 1, 'one step');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('copy and the group (stage 32, items 95, 96, Q4, Q5): Copy with a mouse: the copies follow the pointer, a click puts them on no other part, one Undo step, not joined; Esc stops; COPY onto a part is put clear of it; a group turns about its middle (the bar, and ROTATE with Enter, its prompt saying so); the menu\'s Delete takes the group; a closure\'s Delete names the fibers it cuts', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const sel = () => S(fr, () => window.AskPage.state.sel.slice()), mid = (k) => midOf(fr, k), undoN = () => S(fr, () => window.AskPage.state.undo.length);
  const setSel = (ks) => S(fr, (k) => { window.AskPage.state.sel = k; window.UI.render(); }, ks);
  const tb = async (a) => { const p = await S(fr, (q) => { const b = document.querySelector('#tb [data-a="' + q + '"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, a); assert.ok(p, 'the bar\'s ' + a); const fb = await frameXY(page); await page.mouse.click(fb.x + p.x, fb.y + p.y); await wait(page, 300); };
  const X = 'sym:d7site02', Y = 'sym:d7tp12', Z = 'sym:d7site01';
  // Copy two ODFs: their outlines follow the pointer; a click on CL-0712 puts them clear of it
  await setSel([X, Z]); const ids0 = await ptIds(fr), u0 = await undoN();
  await tb('copy'); assert.ok(await S(fr, () => !!window.AskPage.state.carry), 'carrying');
  const ty = await mid(Y), T = await scrOf(page, fr, ty); await page.mouse.move(T.x - 20, T.y - 10); await page.mouse.move(T.x, T.y, { steps: 4 }); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('#boxL rect.carry').length), 2, 'two outlines follow');
  await page.mouse.click(T.x, T.y); await wait(page, 600);
  const nw = (await ptIds(fr)).filter((i) => ids0.indexOf(i) < 0); assert.equal(nw.length, 2, 'two copies: ' + nw);
  assert.deepEqual(await overlaps(fr, nw.map((i) => 'sym:' + i)), [], 'on no other part'); assert.equal(await undoN(), u0 + 1, 'one step for both');
  assert.deepEqual((await sel()).sort(), nw.map((i) => 'sym:' + i).sort(), 'the copies selected');
  assert.equal(await S(fr, (ids) => ids.filter((id) => Object.keys(window.AskPage.state.A.spl || {}).indexOf(id) >= 0 && (window.AskPage.state.A.spl[id].joins || []).length).length, nw), 0, 'not joined (Q4)');
  // Esc: no copy
  await setSel([X]); await tb('copy'); await page.keyboard.press('Escape'); await wait(page, 200);
  assert.equal(await S(fr, () => !!window.AskPage.state.carry), false); await page.mouse.click(T.x, T.y); await wait(page, 300); assert.equal((await ptIds(fr)).length, ids0.length + 2, 'no copy after Esc');
  // COPY typed, its second point on CL-0712: put clear of it
  await setSel([X]); await fr.click('.ttl'); const x0 = await mid(X);
  await page.keyboard.type('co'); await page.keyboard.press('Enter'); await page.keyboard.type(x0.map((v) => v.toFixed(2)).join(',')); await page.keyboard.press('Enter');
  await page.keyboard.type(ty.map((v) => v.toFixed(2)).join(',')); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await wait(page, 500);
  const nw2 = (await ptIds(fr)).filter((i) => ids0.indexOf(i) < 0 && nw.indexOf(i) < 0); assert.equal(nw2.length, 1); assert.deepEqual(await overlaps(fr, ['sym:' + nw2[0]]), [], 'COPY: on no other part');
  // a group turned (the bar): each turned, their places about the group's middle; ROTATE with Enter: the same, 90°
  const G2 = nw.map((i) => 'sym:' + i); await setSel(G2); const p0 = await Promise.all(G2.map(mid)), m0 = [(p0[0][0] + p0[1][0]) / 2, (p0[0][1] + p0[1][1]) / 2];
  await tb('rot+'); const p1 = await Promise.all(G2.map(mid)), E = await S(fr, (ks) => ks.map((k) => (window.AskPage.state.E.sld[k] || {}).rot), G2);
  assert.deepEqual(E, [15, 15]); assert.ok(Math.abs(Math.hypot(p1[0][0] - p1[1][0], p1[0][1] - p1[1][1]) - Math.hypot(p0[0][0] - p0[1][0], p0[0][1] - p0[1][1])) < 0.5, 'as far apart');
  const a0 = Math.atan2(p0[1][1] - p0[0][1], p0[1][0] - p0[0][0]), a1 = Math.atan2(p1[1][1] - p1[0][1], p1[1][0] - p1[0][0]); assert.ok(Math.abs(((a1 - a0) * 180 / Math.PI) - 15) < 2, 'their line turned 15°: ' + ((a1 - a0) * 180 / Math.PI).toFixed(1));
  await fr.click('.ttl'); await page.keyboard.type('ro'); await page.keyboard.press('Enter'); await wait(page, 100);
  assert.match(await S(fr, () => window.UIcmd.ctl().state().prompt), /^Base point or <about the group's middle>/, 'ROTATE on a group: the prompt says the group turns about its middle');
  await page.keyboard.press('Enter'); await page.keyboard.type('90'); await page.keyboard.press('Enter'); await wait(page, 400);
  const p2 = await Promise.all(G2.map(mid)), a2 = Math.atan2(p2[1][1] - p2[0][1], p2[1][0] - p2[0][0]), m2 = [(p2[0][0] + p2[1][0]) / 2, (p2[0][1] + p2[1][1]) / 2];
  assert.ok(Math.abs(((((a2 - a1) * 180 / Math.PI) + 360) % 360) - 90) < 2 && Math.hypot(m2[0] - m0[0], m2[1] - m0[1]) < 1.5, 'ROTATE, Enter: the group about its middle: ' + [m0, m2].join(' | '));
  // the menu on one of the group: Delete (the 2 selected): both, one step
  const u1 = await undoN(), q = await scrOf(page, fr, p2[0]); await page.mouse.click(q.x, q.y, { button: 'right' }); await wait(page, 250);
  const lab = await S(fr, () => [].map.call(document.querySelectorAll('#ctxm .cmi'), (b) => b.textContent)); assert.ok(lab.some((t) => /Delete \(the 2 selected\)/.test(t)), lab.join(' | '));
  await S(fr, () => [].filter.call(document.querySelectorAll('#ctxm .cmi'), (b) => /Delete/.test(b.textContent))[0].click()); await wait(page, 400);
  if (await S(fr, () => !!document.querySelector('[data-askyes]'))) { await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 300); }
  assert.equal(await mid(G2[0]), null); assert.equal(await mid(G2[1]), null); assert.equal(await undoN(), u1 + 1, 'one step');
  // a closure placed on a cable, F1-4 spliced there: Delete asks first and names the fibers it cuts
  const cab = await S(fr, () => { let k = null; window.UIcore.out('sld').boxes.forEach((e, k2) => { if (!k && /^cab:.*d7site02/.test(k2)) k = k2; }); return k; });
  const cp = await S(fr, (k) => { const q = window.UIcore.out('sld').prims.find((p) => p.part === k && p.k === 'pl'); const a = q.pts[0], b = q.pts[q.pts.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }, cab);
  const ids2 = await ptIds(fr); await S(fr, (a) => { window.UIenc.placeStart('clo'); window.UIenc.placeTap(a[0], a[1]); window.UI.closeOverlay(); }, [cab, cp]); await wait(page, 400);
  const cl = (await ptIds(fr)).filter((i) => ids2.indexOf(i) < 0)[0]; assert.ok(cl, 'a closure placed');
  await S(fr, (id) => { const S0 = window.AskPage.state, e = S0.ctx.J.C(id).ends; window.UIcore.change('joined', () => { S0.A.spl = Object.assign({}, S0.A.spl); S0.A.spl[id] = { joins: [1, 2, 3, 4].map((f) => ({ a: { k: e[0], f }, b: { k: e[1], f }, st: 'planned' })) }; }, { quiet: true }); }, cl); await wait(page, 300); await setSel(['sym:' + cl]); await S(fr, () => window.UItb.tbAct('del')); await wait(page, 300);
  const ask = await S(fr, () => { const d = document.querySelector('.askdlg'); return d ? d.textContent : ''; }); assert.match(ask, /It cuts F1–4 of /, 'names the fibers: ' + ask);
  await S(fr, () => document.querySelector('.ovl [data-ov="close"]').click()); await wait(page, 200); assert.ok(await mid('sym:' + cl), 'Cancel: kept');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- (stage 33) words in pieces, a connection's own line, the panel's size, Arrange ---------- */
/** the DXF's texts: each one's words and where it is */
const dxfTexts = (fr) => S(fr, () => { const d = window.Splice.toDXF(window.UIcore.sheetsAll()).split(/\r?\n/).map((s) => s.trim()), out = [];
  for (let i = 0; i + 1 < d.length; i += 2) if (d[i] === '0' && d[i + 1] === 'TEXT') { const o = {}; for (let j = i + 2; j + 1 < d.length && d[j] !== '0'; j += 2) o[d[j]] = d[j + 1]; out.push({ s: o['1'], x: +o['10'], y: +o['20'] }); }
  return out; });
const near = (a, b, d) => Math.abs(a[0] - b[0]) < (d || 0.3) && Math.abs(a[1] - b[1]) < (d || 0.3);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];

test('words in pieces (stage 33, item 98): an element\'s name, its details and each connection\'s line picked and moved on their own, on both drawings; its symbol dragged takes its words as they are; a box picks the pieces; one Undo each; the PDF and DXF sheets keep them where they were put; an older project\'s words moved as a whole still are', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.AskPage.state.sel = []; window.UI.render(); }); await wait(page, 300);
  const sel = () => S(fr, () => window.AskPage.state.sel.slice()), mid = (k) => midOf(fr, k), undoN = () => S(fr, () => window.AskPage.state.undo.length);
  const pieces = (id, v) => S(fr, ([i, w]) => { const L = []; window.UIcore.out(w).boxes.forEach((e, k) => { if (k.indexOf('lbl:' + i + ':') === 0) L.push(k); }); return L.sort(); }, [id, v]);
  // RIVERSIDE's words: its name, its details and its connection's line, three parts
  const P = await pieces('d7site02', 'sld'), N = 'lbl:d7site02:n', R = 'lbl:d7site02:r', K = P.find((k) => /^lbl:d7site02:c/.test(k));
  assert.ok(P.indexOf(N) >= 0 && P.indexOf(R) >= 0 && K && P.length === 3, 'three pieces: ' + P);
  assert.deepEqual(await S(fr, (ks) => ks.map((k) => window.UIcore.partInfo(k).sub), [N, R, K]), ['its name', 'its details', 'a connection\'s line']);
  assert.equal(await S(fr, () => window.UIcore.out('sld').boxes.has('lbl:d7site02')), false, 'no part for the words as a whole');
  // a click on the name picks the name only
  await clickAt(page, fr, await mid(N)); assert.deepEqual(await sel(), [N], 'the name alone');
  assert.match(await S(fr, () => document.getElementById('info').textContent), /its name/);
  // the name dragged: it moves, the details and the line stay; one Undo step
  const n0 = await mid(N), r0 = await mid(R), k0 = await mid(K), u0 = await undoN();
  await mdrag(page, fr, n0, [n0[0] + 9, n0[1] + 7], { alt: true });
  const n1 = await mid(N); assert.ok(near(sub(n1, n0), [9, 7], 0.4), 'the name moved: ' + sub(n1, n0));
  assert.ok(near(await mid(R), r0, 0.01) && near(await mid(K), k0, 0.01), 'its details and its line stayed');
  assert.equal(await undoN(), u0 + 1, 'one step'); assert.deepEqual(await sel(), [N]);
  assert.deepEqual(Object.keys(await S(fr, () => window.AskPage.state.E.sld)).filter((k) => /^lbl:d7site02/.test(k)), [N], 'kept as the name\'s own move');
  // the connection's line dragged on its own too
  await clickAt(page, fr, k0); assert.deepEqual(await sel(), [K], 'the line alone');
  await mdrag(page, fr, k0, [k0[0] + 4, k0[1] - 5], { alt: true }); assert.ok(near(sub(await mid(K), k0), [4, -5], 0.4), 'the line moved');
  assert.ok(near(await mid(N), n1, 0.01) && near(await mid(R), r0, 0.01), 'the name and the details stayed');
  // the DXF (and the PDF, from the same sheets): the name and the line where they were put, the details where they were
  const T = await dxfTexts(fr), nm = (L, s) => L.filter((t) => t.s === s).map((t) => [t.x, t.y]);
  await S(fr, () => { window.UIcore.undo(); window.UIcore.undo(); }); await wait(page, 300);
  assert.ok(near(await mid(N), n0, 0.01) && near(await mid(K), k0, 0.01), 'two Undo: both back');
  const T0 = await dxfTexts(fr), sh = await S(fr, () => window.UIcore.sheetsAll().length);
  assert.ok(sh >= 2, 'the sheets');
  const nameW = await S(fr, (k) => window.UIcore.out('sld').prims.filter((q) => q.part === k && q.k === 'tx').map((q) => q.s), N), detW = await S(fr, (k) => window.UIcore.out('sld').prims.filter((q) => q.part === k && q.k === 'tx').map((q) => q.s), R);
  const moved = (s) => { const a = nm(T0, s), b = nm(T, s); return b.filter((p) => !a.some((q) => near(p, q, 0.01))).length; };
  assert.ok(nameW.length && nameW.every((s) => moved(s) === 1), 'the DXF: the name moved (once, on the single line): ' + nameW);
  assert.ok(detW.every((s) => moved(s) === 0), 'the DXF: the details where they were: ' + detW);
  assert.ok((await S(fr, () => window.Splice.toPDF(window.UIcore.sheetsAll(), { title: 'x' }).length)) > 1000, 'the PDF');
  // the symbol dragged: its words with it, as they are to it
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); });
  await mdrag(page, fr, n0, [n0[0] - 5, n0[1] + 6], { alt: true }); const nA = await mid(N); /* (the name put somewhere of its own first) */
  const g = await S(fr, () => { const O = window.UIcore.out(), e = O.boxes.get('sym:d7site02'); const q = O.prims[e.idx[0]]; return q.pts ? q.pts[0] : q.p; });
  const s0 = await mid('sym:d7site02'), rA = await mid(R), kA = await mid(K);
  await mdrag(page, fr, g, [g[0] + 10, g[1] - 4], { alt: true });
  const dS = sub(await mid('sym:d7site02'), s0); assert.ok(near(dS, [10, -4], 0.4), 'the symbol moved: ' + dS);
  for (const [k, a] of [[N, nA], [R, rA], [K, kA]]) assert.ok(near(sub(await mid(k), a), dS, 0.05), k + ' went with it: ' + sub(await mid(k), a));
  // a box (a window round the words): their pieces picked, each its own
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); });
  const U = await S(fr, (ks) => { let U = null; ks.forEach((k) => { const b = window.UIstage.boxOf(k); U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); return U; }, [R, K]);
  await S(fr, (b) => { const S0 = window.AskPage.state; S0.vb.sld = { x: b[0] - 40, y: 297 - b[3] - 40, w: b[2] - b[0] + 80, h: b[3] - b[1] + 80 }; window.UIstage.applyVB(); }, U); await wait(page, 200);
  const w0 = await freeNear(fr, [U[0] - 1, U[1] - 1]); assert.ok(w0, 'empty paper by the words'); await mdrag(page, fr, w0, [U[2] + 1, U[3] + 1]);
  const sb = await sel(); assert.ok(sb.indexOf(R) >= 0 && sb.indexOf(K) >= 0 && sb.indexOf(N) < 0, 'the details and the line, not the name: ' + sb);
  // an older project's words moved as a whole (lbl:<id>): all its pieces moved as much; a piece of it moved after that, from there
  const u = await S(fr, () => window.UIstage.unitOf('lbl:d7pp20:n')), q0 = await Promise.all(['n', 'r'].map((p) => mid('lbl:d7pp20:' + p)));
  await S(fr, (u2) => { const ST = window.AskPage.state; window.UIcore.change('old words', () => { ST.E.sld = Object.assign({}, ST.E.sld, { 'lbl:d7pp20': { dx: 6 / u2, dy: 0 } }); }); }, u); await wait(page, 300);
  const q1 = await Promise.all(['n', 'r'].map((p) => mid('lbl:d7pp20:' + p)));
  assert.ok(q1.every((p, i) => near(sub(p, q0[i]), [6, 0], 0.05)), 'the older edit moves every piece: ' + q1.map((p, i) => sub(p, q0[i])).join(' | '));
  // the detailed drawing: the same, a closure's name and its details each their own
  await S(fr, () => { window.UI.setView('det'); window.UIstage.fit(); window.AskPage.state.sel = []; window.UI.render(); }); await wait(page, 300);
  const D = await pieces('d7tp20', 'det'), DN = 'lbl:d7tp20:n', DR = 'lbl:d7tp20:r';
  assert.ok(D.indexOf(DN) >= 0 && D.indexOf(DR) >= 0, 'the detailed drawing\'s pieces: ' + D);
  assert.ok((await pieces('d7pp20', 'det')).filter((k) => /:c/.test(k)).length === 2, 'the dummy NAP\'s two connections\' lines: ' + (await pieces('d7pp20', 'det')));
  const dn0 = await mid(DN), dr0 = await mid(DR); await clickAt(page, fr, dn0); assert.deepEqual(await sel(), [DN]);
  await mdrag(page, fr, dn0, [dn0[0] + 6, dn0[1] + 5], { alt: true });
  assert.ok(near(sub(await mid(DN), dn0), [6, 5], 0.4) && near(await mid(DR), dr0, 0.01), 'the name moved, the details stayed');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.ok(near(await mid(DN), dn0, 0.01), 'Undo');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('one line per cable (stage 33, item 102, as the owner had it): two connections along one cable at a closure: one line of words, only the fibers\' numbers (F1-3, F4-6, no →), each range picked and moved on its own; a click lights only that connection\'s path over the same cable line, its two ends ringed, the panel on that connection; the dummy NAP\'s line of one connection the same', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); window.AskPage.state.sel = []; window.UI.render(); }); await wait(page, 300);
  const sel = () => S(fr, () => window.AskPage.state.sel.slice()), mid = (k) => midOf(fr, k);
  // the fibers' words on the single line: only numbers, never where they go
  const W = await S(fr, () => { const O = window.UIcore.out('sld'), out = []; O.prims.forEach((q) => { if (q.k === 'tx' && /^fib:/.test(q.part || '')) out.push(q.s); }); return out; });
  assert.ok(W.length && W.every((t) => /^(F\d+(-\d+)?)(, ?F\d+(-\d+)?)*,?$|^TBF$/.test(t)), 'only fibers\' numbers: ' + W.join(' | '));
  // along the cable leaving CL-0720 to CL-0820: one line, a range per connection, each its own part
  const L = await S(fr, () => { const O = window.UIcore.out('sld'), out = {}; O.boxes.forEach((e, k) => { const a = window.UIcore.pkOf(k, 'sld'); if (a.kind === 'fib' && a.id === 'd7tp20' && a.pc != null) out[k] = { s: e.idx.map((i) => O.prims[i]).filter((q) => q.k === 'tx').map((q) => q.s).join(' '), y: (e.box[1] + e.box[3]) / 2, cab: a.cab }; }); return out; });
  const byCab = {}; Object.keys(L).forEach((k) => { (byCab[L[k].cab] = byCab[L[k].cab] || []).push(k); });
  const two = Object.values(byCab).find((ks) => ks.length === 2).sort(); assert.ok(two, 'a cable with two connections: ' + JSON.stringify(L));
  assert.deepEqual(two.map((k) => L[k].s), ['F1-3', 'F4-6'], 'its words: F1-3 and F4-6, no comma (stage 34, item 107)');
  const cabL = await S(fr, (k) => window.UIcore.out('sld').prims.filter((q) => q.part === 'cab:d7f2~d7tn20~d7tp20' && q.k === 'pl'), two[0]);
  assert.equal(cabL.length, 1, 'the cable: one line');
  /* (stage 34, item 107, the owner: "can you move the fiber assignments on the left or right side where it will be splice into?") the level
     cable's two ranges: one over the line, one under it, each on the side of the cable it is spliced into (CL-0712's above, RIVERSIDE's below) */
  const ly = cabL[0].pts.reduce((m, p) => m + p[1], 0) / cabL[0].pts.length;
  assert.ok((L[two[0]].y - ly) * (L[two[1]].y - ly) < 0, 'on the two sides of the line: ' + [L[two[0]].y, ly, L[two[1]].y].map((v) => v.toFixed(1)).join(' / '));
  const sy = await S(fr, () => ['sym:d7tp12', 'sym:d7site02'].map((k) => { const b = window.UIstage.boxOf(k); return (b[1] + b[3]) / 2; }));
  assert.ok(Math.sign(L[two[0]].y - ly) === Math.sign(sy[0] - ly) && Math.sign(L[two[1]].y - ly) === Math.sign(sy[1] - ly), 'each on its own cable\'s side');
  const path = () => S(fr, () => { const p = window.AskPage.state.path; return p ? { conns: p.conns.slice(), parts: p.parts.slice(), ends: (p.ends || []).slice().sort(), rings: document.querySelectorAll('rect.trend').length } : null; });
  const zoom = (ks) => S(fr, (q) => { const S0 = window.AskPage.state; let U = null; q.forEach((k) => { const b = window.UIstage.boxOf(k); U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); });
    const r = document.getElementById('sv').getBoundingClientRect(), w = Math.max(U[2] - U[0] + 60, (U[3] - U[1] + 60) * r.width / r.height), h = w * r.height / r.width; /* (the stage's own shape, as a zoom keeps it) */
    S0.vb[S0.view] = { x: (U[0] + U[2]) / 2 - w / 2, y: 297 - (U[1] + U[3]) / 2 - h / 2, w, h }; window.UIstage.applyVB(); }, ks); /* (the ranges side by side: seen closer, as a person would) */
  await zoom(two); await wait(page, 200);
  const seen = [];
  for (const k of two) {
    const n0 = await S(fr, () => window.UIcore.out('sld').prims.length);
    await wait(page, 600); await dblAt(page, fr, await mid(k)); assert.deepEqual(await sel(), [k], 'picked alone');
    assert.equal(await S(fr, () => window.UIcore.out('sld').prims.length), n0, 'lit over the drawing: no line added');
    const p = await path(); assert.ok(p && p.conns.length === 1, 'one connection lit: ' + JSON.stringify(p)); seen.push(p.conns[0]);
    const other = two.find((x) => x !== k); assert.ok(p.parts.indexOf(k) >= 0 && p.parts.indexOf(other) < 0, 'its own line lit, not the other\'s');
    assert.ok(await S(fr, ([ps, c]) => ps.filter((q) => /^(fib|lbl):/.test(q)).every((q) => window.UIcore.partInfo(q).conn.indexOf(c) >= 0), [p.parts, p.conns[0]]), 'only lines of words that hold it: ' + p.parts);
    assert.equal(p.ends.length, 2, 'its two ends'); assert.equal(p.rings, 2, 'ringed');
    assert.match(await S(fr, (q) => window.UIcore.partInfo(q).sub, k), new RegExp(await S(fr, (c) => window.AskPage.state.connBy[c].label, p.conns[0])), 'its bar names the connection');
    assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'con:' + p.conns[0], 'the panel on that connection');
  }
  assert.notEqual(seen[0], seen[1], 'each its own connection');
  // the dummy NAP's line of one connection: that connection alone; on the detailed drawing too
  const dk = await S(fr, () => { let k = null; window.UIcore.out('sld').boxes.forEach((e, k2) => { if (!k && /^lbl:d7pp20:c/.test(k2)) k = k2; }); return k; });
  await zoom([dk]); await wait(page, 600); await dblAt(page, fr, await mid(dk)); let p = await path(); assert.ok(p && p.conns.length === 1 && p.parts.indexOf(dk) >= 0, 'the dummy NAP\'s line: ' + JSON.stringify(p));
  await page.keyboard.press('Escape'); await wait(page, 200); assert.equal(await path(), null, 'Esc stops it');
  await S(fr, () => { window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 300);
  const dd = await S(fr, () => { let k = null; window.UIcore.out('det').boxes.forEach((e, k2) => { if (!k && /^lbl:d7pp20:c/.test(k2)) k = k2; }); return k; });
  await zoom([dd]); await wait(page, 600); await dblAt(page, fr, await mid(dd)); p = await path(); assert.ok(p && p.conns.length === 1, 'on the detailed drawing: ' + JSON.stringify(p));
  // in Edit: one line moved, the other stays
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.AskPage.state.sel = []; window.UI.render(); }); await zoom(two); await wait(page, 300);
  const a0 = await mid(two[0]), b0 = await mid(two[1]); await mdrag(page, fr, a0, [a0[0] + 4, a0[1] - 9], { alt: true });
  assert.ok(near(sub(await mid(two[0]), a0), [4, -9], 0.4) && near(await mid(two[1]), b0, 0.01), 'one line moved, the other stayed: ' + [sub(await mid(two[0]), a0), sub(await mid(two[1]), b0)].join(' | '));
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** the app reloaded in the same browser (what it keeps on this device kept), the splicing page opened again */
async function reopen(page) {
  await page.reload(); await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 800); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 }); await wait(page, 400); return fr;
}
/** the splice diagram's words beyond its own width (cut off), and whether it (or anything) is wider than the panel */
const cutOff = (fr) => S(fr, () => { const sv = document.getElementById('splSvg'); if (!sv) return ['no diagram']; const vb = sv.viewBox.baseVal, out = [];
  sv.querySelectorAll('text').forEach((t) => { const b = t.getBBox(); if (b.width && (b.x < vb.x - 0.5 || b.x + b.width > vb.x + vb.width + 0.5)) out.push(t.textContent + ' ' + Math.round(b.x) + '..' + Math.round(b.x + b.width) + ' of ' + Math.round(vb.width)); });
  const pb = document.getElementById('pbody'); if (sv.getBoundingClientRect().width > pb.clientWidth + 1) out.push('wider than the panel'); if (pb.scrollWidth > pb.clientWidth + 1) out.push('the panel scrolls sideways: ' + pb.scrollWidth + ' > ' + pb.clientWidth); return out; });

test('the panel\'s size (stage 33, item 100): its edge dragged on a computer (the arrow keys too), kept on this device, a double-click as it was; the splice diagram laid out for its width with no words cut off, narrow or wide; on a phone the sheet\'s head dragged to a height, kept', async () => {
  const { ctx, page, fr: fr0, errors } = await openPage(); let fr = fr0;
  await answer(fr); await wait(page, 300);
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp20', { from: 'tap' })); await wait(page, 400);
  const pw = (f) => S(f || fr, () => Math.round(document.getElementById('panel').getBoundingClientRect().width)), kept = (f) => S(f || fr, () => JSON.parse(localStorage.getItem('gesaa-splice-panel') || '{}'));
  const vbw = () => S(fr, () => document.getElementById('splSvg').viewBox.baseVal.width);
  const w0 = await pw(), v0 = await vbw(); assert.equal(w0, 400, 'as it was'); assert.deepEqual(await cutOff(fr), []);
  // the edge dragged 240 px to the left: wider, the diagram wider with it, kept
  const fb = await frameXY(page), gr = await S(fr, () => { const r = document.getElementById('pgrip').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, cur: getComputedStyle(document.getElementById('pgrip')).cursor }; });
  assert.equal(gr.cur, 'col-resize');
  await page.mouse.move(fb.x + gr.x, fb.y + gr.y); await page.mouse.down(); await page.mouse.move(fb.x + gr.x - 120, fb.y + gr.y, { steps: 6 }); await page.mouse.move(fb.x + gr.x - 240, fb.y + gr.y, { steps: 6 }); await page.mouse.up(); await wait(page, 400);
  const w1 = await pw(); assert.ok(Math.abs(w1 - 640) <= 2, 'wider: ' + w1); assert.ok(Math.abs((await kept()).w - 640) <= 2, 'kept: ' + JSON.stringify(await kept()));
  assert.ok((await vbw()) > v0 + 150, 'the diagram as wide: ' + v0 + ' → ' + (await vbw())); assert.deepEqual(await cutOff(fr), []);
  // the narrowest (End on the edge): nothing cut off; the arrow keys widen it in steps; the drawing keeps its room
  await S(fr, () => document.getElementById('pgrip').focus()); await page.keyboard.press('End'); await wait(page, 400);
  assert.equal(await pw(), 300); assert.deepEqual(await cutOff(fr), [], 'narrow: no words cut off');
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp12', { from: 'tap' })); await wait(page, 400); assert.deepEqual(await cutOff(fr), [], 'narrow, another closure');
  await S(fr, () => document.getElementById('pgrip').focus()); await page.keyboard.press('ArrowLeft'); await wait(page, 300); assert.equal(await pw(), 320, 'a step wider');
  await page.keyboard.press('Home'); await wait(page, 300); assert.equal(await pw(), 1000, 'the widest');
  assert.ok((await S(fr, () => document.getElementById('stage').getBoundingClientRect().width)) >= 340, 'the drawing keeps its room'); assert.deepEqual(await cutOff(fr), []);
  await page.keyboard.press('End'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await wait(page, 300); assert.equal(await pw(), 340);
  // the app opened again: the panel as it was left
  fr = await reopen(page); await S(fr, () => { if (!window.AskPage.state.panelOn) window.UIpanel.openPanel('enc:d7tp20', { from: 'tap' }); }); await wait(page, 400);
  assert.equal(await pw(fr), 340, 'kept on this device');
  // a double-click on the edge: as it was
  const g2 = await S(fr, () => { const r = document.getElementById('pgrip').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), fb2 = await frameXY(page);
  await page.mouse.dblclick(fb2.x + g2.x, fb2.y + g2.y); await wait(page, 400); assert.equal(await pw(fr), 400); assert.ok(!(await kept(fr)).w, 'as it was');
  assert.deepEqual(errors, []);
  await ctx.close();
  // a phone: the sheet's head dragged up 160 px and let go: it stays there (half, its own height), kept; the diagram fits the phone
  const P = await openPage({ phone: true }); const pg = P.page; let f2 = P.fr;
  await answer(f2); await wait(pg, 300); await S(f2, () => window.UIpanel.openPanel('enc:d7tp20', { from: 'tap' })); await wait(pg, 500);
  assert.deepEqual(await cutOff(f2), [], 'the phone: no words cut off');
  const ph = (f) => S(f, () => { const p = document.getElementById('panel'); return { h: Math.round(p.getBoundingClientRect().height), c: ['peek', 'half', 'full'].find((c) => p.classList.contains(c)), B: Math.round(document.querySelector('.body').getBoundingClientRect().height) }; });
  const h0 = await ph(f2); assert.equal(h0.c, 'half');
  const cdp = await P.ctx.newCDPSession(pg), fbp = await frameXY(pg), hd = await S(f2, () => { const r = document.querySelector('#phead .grab').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const A = { x: fbp.x + hd.x, y: fbp.y + hd.y };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A.x, y: A.y }] }); await wait(pg, 60);
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A.x, y: A.y - 16 * i }] }); await wait(pg, 40); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(pg, 500);
  const h1 = await ph(f2); assert.equal(h1.c, 'half', 'stays half'); assert.ok(Math.abs(h1.h - (h0.h + 160)) <= 12, 'as high as let go: ' + h0.h + ' → ' + h1.h);
  const k2 = await S(f2, () => JSON.parse(localStorage.getItem('gesaa-splice-panel') || '{}')); assert.ok(Math.abs(k2.h * h1.B - h1.h) <= 3, 'kept: ' + JSON.stringify(k2));
  f2 = await reopen(pg); await wait(pg, 300); assert.equal((await ph(f2)).c, 'peek', 'the page opens on the drawing, the panel lowered (beta 7.70)'); const h3 = await S(f2, () => { const r = document.querySelector('#phead .grab').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), fb3 = await frameXY(pg); await pg.touchscreen.tap(fb3.x + h3.x, fb3.y + h3.y); await wait(pg, 500); const h2 = await ph(f2);
  assert.ok(h2.c === 'half' && Math.abs(h2.h - h1.h) <= 3, 'the app opened again and the panel raised: as high: ' + JSON.stringify(h2));
  assert.deepEqual(P.errors, []);
  await P.ctx.close();
});

test('Arrange (stage 33, item 99): a button on the detailed drawing (on the single line only while it has something to arrange, beta 7.71; not in view only); straight fiber lines, everything in line, nothing over anything, as the app lays it out, what was moved by hand too; words, highlights and text boxes kept; one Undo puts it all back', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
  const shown = () => S(fr, () => !document.getElementById('arrBtn').hidden);
  assert.equal(await shown(), false, 'not on the single line');
  await S(fr, () => { window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 300); assert.equal(await shown(), true, 'on the detailed drawing');
  const stat = () => S(fr, () => { const O = window.UIcore.out('det'), P = O.prims; let slant = 0, bends = 0; P.forEach((q) => { if (q.k === 'pl' && /^FIBER/.test(q.lay) && q.pts) { bends += q.pts.length - 2; for (let i = 1; i < q.pts.length; i++) { const a = q.pts[i - 1], b = q.pts[i]; if (Math.abs(a[0] - b[0]) > 0.05 && Math.abs(a[1] - b[1]) > 0.05) slant++; } } });
    const cl = window.Splice.clashes(P.filter((q) => q.part && !/^(legend|conn|title|frm:)/.test(q.part)), true).filter((c) => c.a.t === 2 || c.b.t === 2).map((c) => c.a.p.part + ' x ' + c.b.p.part);
    const bx = {}; O.boxes.forEach((e, k) => { if (/^(sym|lbl):/.test(k)) bx[k] = e.box.map((v) => +v.toFixed(2)); }); return { slant, bends, cl, bx }; });
  const F0 = await stat(); assert.deepEqual(F0.cl, [], 'as laid out: nothing over anything');
  // moved by hand: two closures, a name, the dummy NAP; words typed, a highlight, a note kept
  await S(fr, () => { const ST = window.AskPage.state, s = window.UIcore.out('det').place.s; window.UIcore.change('moved by hand', () => { ST.E.det = Object.assign({}, ST.E.det, { 'sym:d7tp20': { dx: 14 / s, dy: 22 / s }, 'sym:d7tn20': { dx: -9 / s, dy: -12 / s, hl: '#FFEE00' }, 'lbl:d7site01:n': { dx: 30 / s, dy: -12 / s }, 'sym:d7pp20': { dx: -8 / s, dy: -16 / s, rot: 15 }, 'note:demo1': { dx: 0.5, dy: 0.3 } }); }); }); await wait(page, 400);
  const M = await stat(); assert.ok(M.bends > F0.bends, 'moved by hand: the fiber lines bent: ' + F0.bends + ' → ' + M.bends);
  const Eof = () => S(fr, () => { const o = JSON.parse(JSON.stringify(window.AskPage.state.E.det)); delete o['@at']; return o; }); /* ('@at': where each is, noted when the work is saved) */
  const E1 = await Eof(), u0 = await S(fr, () => window.AskPage.state.undo.length);
  // Arrange
  await fr.click('#arrBtn'); await wait(page, 500);
  const A = await stat(); assert.equal(A.slant, F0.slant, 'no slanted fiber line'); assert.equal(A.bends, F0.bends, 'straight fiber lines'); assert.deepEqual(A.cl, [], 'nothing over anything');
  const cen = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; /* (a highlight makes its box a little larger) */
  for (const k of Object.keys(F0.bx)) assert.ok(A.bx[k] && near(cen(A.bx[k]), cen(F0.bx[k]), 0.1), k + ' where the app puts it: ' + F0.bx[k] + ' / ' + A.bx[k]);
  const E2 = await S(fr, () => window.AskPage.state.E.det); assert.deepEqual(E2, { 'sym:d7tn20': { hl: '#FFEE00' }, 'note:demo1': { dx: 0.5, dy: 0.3 } }, 'its highlight and a text box\'s place kept');
  assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 1, 'one step');
  assert.equal(await S(fr, () => window.AskPage.state.undo[window.AskPage.state.undo.length - 1].what), 'arranged');
  // again: already as the app lays it out, nothing changes
  await fr.click('#arrBtn'); await wait(page, 300); assert.equal(await S(fr, () => window.AskPage.state.undo.length), u0 + 1, 'nothing to arrange');
  // one Undo: everything back where it was put
  await S(fr, () => window.UIcore.undo()); await wait(page, 400);
  assert.deepEqual(await Eof(), E1, 'Undo: as it was'); assert.equal((await stat()).bends, M.bends);
  // view only: no Arrange
  await S(fr, () => { window.AskPage.state.viewOnly = true; window.UI.render(); }); assert.equal(await shown(), false, 'view only: not there');
  assert.equal(await S(fr, () => window.UI.arrange()), false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- (stage 34) the owner's 18th feedback ---------- */
/** the words of a view (an element's pieces, a cable's words and lengths, the fibers' words on the single line) */
const wordKeys = (fr, v) => S(fr, (w) => [...window.UIcore.out(w).boxes.keys()].filter((k) => /^(lbl|tag|clbl|len):/.test(k) || (w === 'sld' && /^fib:/.test(k))), v);
const boxesOf = (fr, keys) => S(fr, (K) => { const o = {}; K.forEach((k) => { const b = window.UIstage.boxOf(k); o[k] = b ? b.map((x) => +x.toFixed(2)) : null; }); return o; }, keys);
/** a point of a part where a tap or a click takes that part (sheet mm, y up) */
const grab = (fr, k) => S(fr, (key) => { const b = window.UIstage.boxOf(key); if (!b) return null; for (const f of [[0.5, 0.5], [0.3, 0.5], [0.7, 0.5], [0.5, 0.3], [0.5, 0.7], [0.15, 0.5], [0.85, 0.5]]) { const p = [b[0] + (b[2] - b[0]) * f[0], b[1] + (b[3] - b[1]) * f[1]]; if (window.UIstage.hitAllMM(p)[0] === key) return p; } return null; }, k);
/** the selection's frame (its amber pick) and the part as drawn, on the screen (px): [the frame's middle less the part's (x, y), whether the
    frame is round the part (most of it: the drawn letters are a little larger than the words' box)] */
const frameOf = (fr, k) => S(fr, (key) => { const q = CSS.escape(key), U = (els) => { let u = null; els.forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width && !r.height) return; u = u ? [Math.min(u[0], r.left), Math.min(u[1], r.top), Math.max(u[2], r.right), Math.max(u[3], r.bottom)] : [r.left, r.top, r.right, r.bottom]; }); return u; };
  const part = U([...document.querySelectorAll('#sv g[data-part="' + q + '"]')]), pick = U([...document.querySelectorAll('#selL .pick[data-pick="' + q + '"], #selL .selbox[data-sel="' + q + '"]')]);
  if (!part || !pick) return null; const mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const I = Math.max(0, Math.min(pick[2], part[2]) - Math.max(pick[0], part[0])) * Math.max(0, Math.min(pick[3], part[3]) - Math.max(pick[1], part[1]));
  return { d: [mid(pick)[0] - mid(part)[0], mid(pick)[1] - mid(part)[1]], round: I >= 0.8 * (part[2] - part[0]) * (part[3] - part[1]) }; }, k);
/** the frame where it was on the part (f0: as first picked): 'on', else how far off */
const frameOn = async (fr, k, f0) => { const f = await frameOf(fr, k); if (!f) return 'no frame'; if (!f.round) return 'not round it'; if (!f0) return 'on'; const e = Math.hypot(f.d[0] - f0.d[0], f.d[1] - f0.d[1]); return e < 1.5 ? 'on' : 'off by ' + e.toFixed(1) + ' px'; };
/** a drag of what is selected from a to b (sheet mm): a mouse (Alt held: no snapping) or a finger (CDP touch); mid(): checked while it is held */
async function dragHeld(page, fr, a, b, o) {
  o = o || {}; const A = await scrOf(page, fr, a), B = await scrOf(page, fr, b); let seen = null;
  if (o.touch) { const c = await page.context().newCDPSession(page);
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: A.x, y: A.y }] }); await wait(page, 60);
    for (let i = 1; i <= 10; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: A.x + (B.x - A.x) * i / 10, y: A.y + (B.y - A.y) * i / 10 }] }); await wait(page, 30); }
    if (o.mid) seen = await o.mid(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await wait(page, 400); return seen; }
  await page.keyboard.down('Alt'); await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(A.x + 5, A.y + 5, { steps: 2 }); await page.mouse.move(B.x, B.y, { steps: 10 });
  if (o.mid) seen = await o.mid(); await page.mouse.up(); await page.keyboard.up('Alt'); await wait(page, 400); return seen;
}
/** one piece of words moved onto (or next to) another: only it moves, its frame on it while held, after and after Undo; every other word where it was */
async function moveOnly(page, fr, v, k, onto, o) {
  o = o || {};
  await S(fr, ([w, key]) => { window.UI.setView(w); window.UI.setMode('edit'); window.AskPage.state.sel = []; window.UI.render(); window.UIstage.showPart(key, 260); }, [v, k]); await wait(page, 350);
  const all = (await wordKeys(fr, v)).concat(await S(fr, (w) => [...window.UIcore.out(w).boxes.keys()].filter((q) => /^sym:/.test(q)), v)), b0 = await boxesOf(fr, all);
  const g = await grab(fr, k); assert.ok(g, v + ' ' + k + ': a point that takes it');
  const P = await scrOf(page, fr, g); if (o.touch) await page.touchscreen.tap(P.x, P.y); else await page.mouse.click(P.x, P.y); await wait(page, 700);
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel.slice()), [k], v + ': ' + k + ' picked alone');
  const f0 = await frameOf(fr, k); assert.equal(await frameOn(fr, k), 'on', v + ' ' + k + ': its frame on it');
  const B = b0[k], N = b0[onto], to = [N[2] + (B[2] - B[0]) / 2 - 1.2, (N[1] + N[3]) / 2 + 0.6], d = [to[0] - (B[0] + B[2]) / 2, to[1] - (B[1] + B[3]) / 2];
  const held = await dragHeld(page, fr, g, [g[0] + d[0], g[1] + d[1]], { touch: o.touch, mid: () => frameOn(fr, k, f0) });
  assert.equal(held, 'on', v + ' ' + k + ': its frame with it while dragged');
  const b1 = await boxesOf(fr, all), moved = all.filter((q) => q !== k && b1[q] && b0[q] && b1[q].some((x, i) => Math.abs(x - b0[q][i]) > 0.05));
  assert.deepEqual(moved, [], v + ': ' + k + ' dropped on ' + onto + ': nothing else moved');
  const dk = [(b1[k][0] + b1[k][2] - B[0] - B[2]) / 2, (b1[k][1] + b1[k][3] - B[1] - B[3]) / 2];
  if (!o.touch) assert.ok(Math.hypot(dk[0] - d[0], dk[1] - d[1]) < 0.6, v + ' ' + k + ': where it was dropped (' + dk.map((x) => x.toFixed(2)) + ' for ' + d.map((x) => x.toFixed(2)) + ')');
  else assert.ok(Math.hypot(dk[0], dk[1]) > 2, v + ' ' + k + ': moved by the finger');
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel.slice()), [k], 'still picked'); assert.equal(await frameOn(fr, k, f0), 'on', v + ' ' + k + ': its frame on it after the drag');
  await S(fr, () => window.UIcore.undo()); await wait(page, 400);
  const b2 = await boxesOf(fr, all), back = all.filter((q) => b2[q] && b0[q] && b2[q].some((x, i) => Math.abs(x - b0[q][i]) > 0.05));
  assert.deepEqual(back, [], v + ' ' + k + ': Undo puts it back, the others as they were');
  if ((await S(fr, () => window.AskPage.state.sel.slice())).indexOf(k) >= 0) assert.equal(await frameOn(fr, k, f0), 'on', v + ' ' + k + ': its frame on it after Undo');
}
/** the made-up project with a bypass (BYPASS 1, between CL-0712 and RIVERSIDE) and RIVERSIDE's ODF new */
async function withBypass(page, fr) {
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIenc.placeStart('byp'); window.UIenc.placeTap(null, [300, 120]); }); await wait(page, 400);
  await S(fr, () => document.querySelector('[data-bf="save"]').click()); await wait(page, 400);
  await S(fr, () => { const C = window.UIcore, St = window.AskPage.state; C.change('demo cables', () => { const c = Object.assign({}, St.A.canvas); c.runs = (c.runs || []).concat([{ fid: 'cv1', n: 50, size: 24, ex: false, path: ['d7tp12', 'cb1'], len: 300 }, { fid: 'cv2', n: 51, size: 24, ex: false, path: ['cb1', 'd7site02'], len: 300 }]); St.A.canvas = c; }); });
  await S(fr, () => window.UIenc.setSt('d7site02', 'New')); await wait(page, 400);
}

test('moving words (stage 34, item 106, the owner: "Moving labels affects or moves un selected labels"): one piece dropped on or beside another moves alone, on both drawings, every kind (an existing ODF\'s name and its details, a new ODF\'s, a closure\'s, the dummy NAP\'s, the bypass\'s, a cable\'s words, the fibers\' words); its frame on it while dragged, after and after Undo; the name picked: its details stay, and the reverse', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300); await withBypass(page, fr);
  await page.addStyleTag({ content: '#toast{display:none!important}' }); await fr.addStyleTag({ content: '#toast{display:none!important}' });
  const W = { sld: await wordKeys(fr, 'sld'), det: await S(fr, () => { window.UI.setView('det'); return null; }).then(() => wordKeys(fr, 'det')) };
  const first = (v, re) => W[v].find((k) => re.test(k));
  for (const v of ['sld', 'det']) {
    const cab = first(v, /^clbl:/), fib = first(v, /^fib:/), fib2 = fib && W[v].find((k) => /^fib:/.test(k) && k !== fib && k.split('|').slice(0, 2).join('|') === fib.split('|').slice(0, 2).join('|'));
    const plan = [['lbl:d7site01:n', 'lbl:d7site01:r'], ['lbl:d7site01:r', 'lbl:d7site01:n'], ['lbl:d7site02:n', first(v, /^lbl:d7site02:(r|c)/) || 'lbl:d7site01:n'], ['lbl:d7tp20:n', first(v, /^lbl:d7tp20:(r|c)/) || cab],
      ['lbl:d7pp20:n', first(v, /^lbl:d7pp20:(r|c)/)], ['lbl:cb1:n', first(v, /^lbl:cb1:(r|c)/) || cab], [cab, 'lbl:d7tp12:n']].concat(fib && fib2 ? [[fib, fib2]] : []);
    for (const [k, onto] of plan) { if (!k || !onto || W[v].indexOf(k) < 0 || W[v].indexOf(onto) < 0) { assert.ok(v === 'det' && /^fib:/.test(String(k)), v + ': ' + k + ' and ' + onto + ' on the drawing'); continue; } await moveOnly(page, fr, v, k, onto); }
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('moving words with a finger and several boxed (stage 34, item 106): a phone\'s finger moves only the piece it picked (both drawings); a box round several pieces moves those, every other word stays', async () => {
  let { ctx, page, fr, errors } = await openPage({ phone: true });
  await answer(fr); await wait(page, 300);
  await page.addStyleTag({ content: '#toast{display:none!important}' }); await fr.addStyleTag({ content: '#toast{display:none!important}' });
  await S(fr, () => { window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); }); await wait(page, 400);
  await moveOnly(page, fr, 'sld', 'lbl:d7site01:r', 'lbl:d7site01:n', { touch: true });
  await moveOnly(page, fr, 'det', 'lbl:d7tp20:n', (await wordKeys(fr, 'det')).find((k) => /^lbl:d7tp20:(r|c)/.test(k)), { touch: true });
  assert.deepEqual(errors, []); await ctx.close();
  ({ ctx, page, fr, errors } = await openPage());
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setView('sld'); window.UI.setMode('edit'); window.AskPage.state.sel = []; window.UI.render(); window.UIstage.showPart('lbl:d7site01:n', 300); }); await wait(page, 300);
  // a window round the PINEWOOD ODF's name and details
  const all = await wordKeys(fr, 'sld'), b0 = await boxesOf(fr, all), U = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(b0['lbl:d7site01:n'][i], b0['lbl:d7site01:r'][i]));
  const p0 = await freeNear(fr, [U[0] - 1.5, U[3] + 1.5]), p1 = [U[2] + 1.5, U[1] - 1.5];
  await mdrag(page, fr, p0, p1); const picked = await S(fr, () => window.AskPage.state.sel.slice());
  assert.ok(picked.indexOf('lbl:d7site01:n') >= 0 && picked.indexOf('lbl:d7site01:r') >= 0 && picked.every((k) => /^(lbl|tag|clbl|len|fib):/.test(k)), 'boxed: ' + picked);
  const F0 = {}; for (const k of picked) F0[k] = await frameOf(fr, k);
  const g = await grab(fr, 'lbl:d7site01:r'), held = await dragHeld(page, fr, g, [g[0] + 12, g[1] - 7], { mid: async () => { const o = []; for (const k of picked) o.push(k + ' ' + await frameOn(fr, k, F0[k])); return o; } });
  assert.ok(held.every((t) => / on$/.test(t)), 'their frames with them while dragged: ' + held);
  const b1 = await boxesOf(fr, all);
  all.forEach((k) => { const dx = (b1[k][0] - b0[k][0]), dy = (b1[k][1] - b0[k][1]); if (picked.indexOf(k) >= 0) assert.ok(Math.abs(dx - 12) < 0.6 && Math.abs(dy + 7) < 0.6, k + ' moved with the box: ' + [dx, dy]); else assert.ok(Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05, k + ' not picked: where it was (' + [dx, dy] + ')'); });
  for (const k of picked) assert.equal(await frameOn(fr, k, F0[k]), 'on', k + ': its frame on it');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the Details cards (stage 34, item 108, the owner: "i prefer the GUI of photo2 ... do this for all elements that needs details editing easy"): every kind\'s card alike, on a computer and a phone: each field named in plain words over a box as wide as the card, the ID a box to type in (Enter writes it, Esc puts it back); the folded line says it all', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone });
    await answer(fr); await wait(page, 300); await withBypass(page, fr);
    await page.addStyleTag({ content: '#toast{display:none!important}' }); await fr.addStyleTag({ content: '#toast{display:none!important}' });
    const kinds = { 'a new closure': 'enc:d7tp20', 'an existing closure': 'enc:d7tp12', 'the dummy NAP': 'enc:d7pp20', 'an existing ODF': 'fdu:d7site01', 'a new ODF': 'fdu:d7site02', 'the bypass site': 'enc:cb1', 'an existing cable': 'cab:d7f1', 'a new cable': 'cab:d7f2' };
    for (const [what, r] of Object.entries(kinds)) {
      await S(fr, (q) => { window.UI.openPanel(q); }, r); await wait(page, 400);
      if (phone) { await S(fr, () => window.UI.sheetTo('full')); await wait(page, 300); }
      const c = await S(fr, () => { const d = document.getElementById('detCard'); if (!d) return null; if (!d.classList.contains('open')) d.querySelector('.dsum').click(); return true; }); assert.ok(c, what + ': a Details card'); await wait(page, 250);
      const card = await S(fr, () => { const d = document.getElementById('detCard'), g = d.querySelector('.dgrid'), gw = g.getBoundingClientRect().width - parseFloat(getComputedStyle(g).paddingLeft) - parseFloat(getComputedStyle(g).paddingRight);
        return { sum: d.querySelector('.dsum .st').textContent, cols: getComputedStyle(g).gridTemplateColumns.split(' ').length, pencil: d.querySelectorAll('[data-ren="ask"], .idask, .idv').length,
          rows: [...d.querySelectorAll('.fd')].map((f) => { const l = f.querySelector('.fl'), cs = getComputedStyle(l), boxes = [...f.querySelectorAll('.fc .ddbtn, .fc .fbox, .fc > .fro, .fc input[type=text]:not(.fbox input)')].filter((e) => e.offsetParent);
            return { l: l.textContent.trim(), up: cs.textTransform, w: boxes.map((e) => +(e.getBoundingClientRect().width / gw).toFixed(2)), above: boxes.every((e) => e.getBoundingClientRect().top >= l.getBoundingClientRect().bottom - 1) }; }) }; });
      assert.ok(card.sum.length > 3, what + ': its folded line: ' + card.sum);
      assert.equal(card.cols, 1, what + ': one field a row'); assert.equal(card.pencil, 0, what + ': no ID as words and a pencil');
      card.rows.forEach((f) => {
        assert.equal(f.up, 'none', what + ' · ' + f.l + ': not in capitals'); assert.match(f.l, /^[A-Z0-9]/, what + ': its name starts with a capital'); assert.ok(/[a-z]/.test(f.l) || /^([A-Z]{1,4} ?)+$/.test(f.l), what + ' · ' + f.l + ': sentence case (FDU ID: two short names)');
        assert.ok(f.above, what + ' · ' + f.l + ': its name over its box'); f.w.forEach((x) => assert.ok(x > 0.9, what + ' · ' + f.l + ': its box as wide as the card (' + x + ')'));
      });
      assert.ok(card.rows.some((f) => f.w.length), what + ': boxes');
      // its ID a box of its own (an element's, a cable's)
      const idSel = /^cab:/.test(r) ? '#cidIn' : '#renIn';
      if (r !== 'enc:cb1') assert.ok(await S(fr, (q) => { const i = document.querySelector('#detCard ' + q); return !!i && i.type === 'text' && !i.readOnly; }, idSel), what + ': its ID typed in place');
      // folded again: one line
      await S(fr, () => document.querySelector('#detCard .dsum').click()); await wait(page, 250);
      assert.equal(await S(fr, () => document.getElementById('detCard').classList.contains('open')), false, what + ': folds');
      await S(fr, () => document.querySelector('#detCard .dsum').click()); await wait(page, 250);
    }
    // the closure's ID: typed in its box, Enter writes it (one Undo step); Esc puts back what it was
    await S(fr, () => window.UI.openPanel('enc:d7tp20')); await wait(page, 400);
    await fr.fill('#detCard #renIn', 'CL-0799'); await fr.press('#detCard #renIn', 'Escape'); await wait(page, 250);
    assert.equal(await S(fr, () => document.getElementById('renIn').value), 'CL-0720', 'Esc: as it was'); assert.equal(await S(fr, () => window.UIcore.ptName('d7tp20')), 'CL-0720');
    await fr.fill('#detCard #renIn', 'cl-0799'); await fr.press('#detCard #renIn', 'Enter'); await wait(page, 400);
    assert.equal(await S(fr, () => window.UIcore.ptName('d7tp20')), 'CL-0799', 'Enter: renamed');
    assert.match(await S(fr, () => document.querySelector('#detCard .dsum .st').textContent), /^CL-0799 · /, 'its folded line too');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal(await S(fr, () => window.UIcore.ptName('d7tp20')), 'CL-0720', 'one Undo step');
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});

test('text highlight on the splicing drawings (stage 34, item 110, the owner: "text highlight is not found on the CEF, please put it here and on the splicng as well"): as the Drawing\'s (its colours and any other colour) for a word piece on both drawings; a fill behind it, turned with it; in the PDF and the DXF; kept when the app is opened again; Undo', async () => {
  const { ctx, page, fr: fr0, errors } = await openPage(); let fr = fr0;
  await answer(fr); await wait(page, 300);
  await page.addStyleTag({ content: '#toast{display:none!important}' }); await fr.addStyleTag({ content: '#toast{display:none!important}' });
  const pickOne = async (v, k) => { await S(fr, ([w, key]) => { window.UI.setView(w); window.UI.setMode('edit'); window.AskPage.state.sel = []; window.UI.render(); window.UIstage.showPart(key, 260); }, [v, k]); await wait(page, 350);
    const P = await scrOf(page, fr, await grab(fr, k)); await page.mouse.click(P.x, P.y); await wait(page, 600); assert.deepEqual(await S(fr, () => window.AskPage.state.sel.slice()), [k]); };
  const fill = (v, k) => S(fr, ([w, key]) => { const f = window.UIcore.out(w).prims.find((q) => q.k === 'fl' && q.lay === 'HILITE' && q.part === key); return f ? f.col.rgb : null; }, [v, k]);
  // the single line: the ODF's details; the palette as the Drawing's: Off, its seven colours and any other colour
  await pickOne('sld', 'lbl:d7site01:r');
  await fr.click('#tb [data-a="hl"]'); await wait(page, 200);
  const pal = await S(fr, () => ({ sw: [...document.querySelectorAll('.pal [data-a="hlpick"]')].map((b) => b.getAttribute('data-v')), any: !!document.querySelector('.pal .hlpick input[type=color]#hlAny') }));
  assert.deepEqual(pal, { sw: ['0', '#FFFF00', '#FFF3A0', '#C8F7C5', '#CDE8FF', '#FFD1E8', '#FFD8A8', '#FFFFFF'], any: true }, 'Off, the Drawing\'s seven, another colour');
  await fr.click('.pal [data-a="hlpick"][data-v="#FFFF00"]'); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.E.sld['lbl:d7site01:r'].hl), '#FFFF00'); assert.equal(await fill('sld', 'lbl:d7site01:r'), '#FFFF00', 'a fill behind it');
  assert.equal(await fill('sld', 'lbl:d7site01:n'), null, 'its name: none');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal(await fill('sld', 'lbl:d7site01:r'), null, 'Undo: none'); await S(fr, () => window.UIcore.redo()); await wait(page, 300);
  // any other colour, on a turned piece of the detailed drawing: the box turned with it
  await pickOne('det', 'lbl:d7tp20:n');
  await S(fr, () => window.UItb.tbAct('rot+')); await wait(page, 300);
  await fr.click('#tb [data-a="hl"]'); await wait(page, 200);
  await S(fr, () => { const i = document.getElementById('hlAny'); i.value = '#abcdef'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.E.det['lbl:d7tp20:n'].hl), '#ABCDEF', 'any colour');
  const turned = await S(fr, () => { const O = window.UIcore.out('det'), f = O.prims.find((q) => q.k === 'fl' && q.lay === 'HILITE' && q.part === 'lbl:d7tp20:n'), t = O.prims.find((q) => q.k === 'tx' && q.part === 'lbl:d7tp20:n'); return [Math.atan2(f.pts[1][1] - f.pts[0][1], f.pts[1][0] - f.pts[0][0]) * 180 / Math.PI, t.rot]; });
  assert.ok(Math.abs(turned[0] - turned[1]) < 0.5 && turned[1] !== 0, 'the box turned with the words: ' + turned);
  // the PDF and the DXF: the fills
  const out = await S(fr, () => { const sh = window.UIcore.sheetsAll(), d = window.Splice.toDXF(sh), p = window.Splice.toPDF(sh); let s = ''; for (let i = 0; i < p.length; i++) s += String.fromCharCode(p[i]); return { dxf: (d.match(/\nSOLID\r?\n\s*5\r?\n[0-9A-F]+\r?\n\s*330\r?\n17\r?\n\s*100\r?\nAcDbEntity\r?\n\s*8\r?\nSPL_HILITE\r?\n/g) || []).length, /* ((beta 7.59) the DXF is AutoCAD 2000's: a SOLID's handle, owner and AcDbEntity before its layer) */ y: /\n?1 1 0 rg [^\n]* h f/.test(s), any: /0\.671 0\.804 0\.937 rg [^\n]* h f/.test(s) }; });
  assert.ok(out.dxf >= 4 && out.y && out.any, 'in the DXF (SOLIDs) and the PDF (both fills): ' + JSON.stringify(out));
  // kept when the app is opened again
  await S(fr, () => window.AskPage.flush()); await wait(page, 300);
  const kept = await page.evaluate(() => window.__polecam.splice.of2()); assert.deepEqual([kept.E.sld['lbl:d7site01:r'].hl, kept.E.det['lbl:d7tp20:n'].hl], ['#FFFF00', '#ABCDEF'], 'saved with the work');
  fr = await reopen(page); await wait(page, 300);
  assert.deepEqual([await fill('sld', 'lbl:d7site01:r'), await fill('det', 'lbl:d7tp20:n')], ['#FFFF00', '#ABCDEF'], 'drawn again');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('picking on the splicing drawings (stage 34, item 111, the owner: "unable to select elements or labels ... (check others as well). selecting elements and labels allow user to hide, delete or do some command on the that selection"): a closure picked inside its box on the detailed drawing (where nothing of it is drawn), a click, a right-click, a finger; its menu and a label\'s have Hide and Delete; the edit bar and the command line act on what is picked', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await page.addStyleTag({ content: '#toast{display:none!important}' }); await fr.addStyleTag({ content: '#toast{display:none!important}' });
  await S(fr, () => { window.UI.setView('det'); window.UI.setMode('edit'); window.AskPage.state.sel = []; window.UI.render(); window.UIstage.showPart('sym:d7tp20', 320); }); await wait(page, 400);
  // a point inside the closure's box with nothing drawn there
  const free = await S(fr, () => { const b = window.UIstage.boxOf('sym:d7tp20'); for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const p = [b[0] + (b[2] - b[0]) * i / 20, b[1] + (b[3] - b[1]) * j / 20]; if (!window.UIstage.hitAllMM(p).length) return p; } return null; });
  assert.ok(free, 'empty room inside the closure\'s box'); const P = await scrOf(page, fr, free);
  await page.mouse.click(P.x, P.y); await wait(page, 600);
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel.slice()), ['sym:d7tp20'], 'a click inside its box picks it');
  const bar = await S(fr, () => [...document.querySelectorAll('#tb [data-a]')].filter((b) => b.offsetParent).map((b) => b.getAttribute('data-a')));
  assert.ok(bar.includes('hide') && bar.includes('del'), 'its edit bar: Hide, Delete: ' + bar);
  await page.mouse.click(P.x, P.y, { button: 'right' }); await wait(page, 300);
  const menu = await S(fr, () => ({ head: document.querySelector('#ctxm .cmh').textContent, it: [...document.querySelectorAll('#ctxm .cmi')].filter((b) => !b.getAttribute('aria-disabled')).map((b) => b.getAttribute('data-cm')) }));
  assert.match(menu.head, /CL-0720/); assert.ok(menu.it.includes('hide') && menu.it.includes('del'), 'its menu: Hide, Delete: ' + menu.it);
  await S(fr, () => document.querySelector('#ctxm [data-cm="hide"]').click()); await wait(page, 400);
  assert.equal(await S(fr, () => (window.AskPage.state.E.det['sym:d7tp20'] || {}).hide), true, 'Hide from its menu: hidden'); assert.equal(await S(fr, () => window.UIcore.out('det').boxes.has('sym:d7tp20')), false, 'off the drawing');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.ok(await S(fr, () => window.UIcore.out('det').boxes.has('sym:d7tp20')), 'Undo: back');
  // a label: its menu has Hide; a box of two: Hide takes both
  await S(fr, () => { window.AskPage.state.sel = []; window.UI.render(); }); const L = await scrOf(page, fr, await grab(fr, 'lbl:d7tp20:n'));
  await page.mouse.click(L.x, L.y, { button: 'right' }); await wait(page, 300);
  assert.ok(await S(fr, () => !!document.querySelector('#ctxm [data-cm="hide"]:not([aria-disabled])')), 'a label\'s menu: Hide');
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel.slice()), ['lbl:d7tp20:n'], 'the label picked');
  await S(fr, () => document.querySelector('#ctxm [data-cm="hide"]').click()); await wait(page, 400);
  assert.equal(await S(fr, () => (window.AskPage.state.E.det['lbl:d7tp20:n'] || {}).hide), true, 'the label hidden'); await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  // the command line on what is picked: HIDE
  await S(fr, () => { window.UI.setView('sld'); window.AskPage.state.sel = ['lbl:d7site01:n']; window.UI.render(); if (document.activeElement) document.activeElement.blur(); }); await fr.click('.ttl'); await wait(page, 200);
  await S(fr, () => { window.AskPage.state.sel = ['lbl:d7site01:n']; window.UI.render(); }); await page.keyboard.type('hide'); await page.keyboard.press('Enter'); await wait(page, 400);
  assert.equal(await S(fr, () => (window.AskPage.state.E.sld['lbl:d7site01:n'] || {}).hide), true, 'HIDE on the selection');
  await S(fr, () => window.UIcore.undo()); await wait(page, 300);
  assert.deepEqual(errors, []);
  await ctx.close();
  // a finger on a phone: a tap inside the closure's box picks it
  const ph = await openPage({ phone: true }); await answer(ph.fr); await wait(ph.page, 300);
  await S(ph.fr, () => { window.AskPage.state.panelOn = false; window.UI.sheetTo('peek'); window.UI.setView('det'); window.UI.setMode('edit'); window.AskPage.state.sel = []; window.UI.render(); window.UIstage.showPart('sym:d7tp20', 260); }); await wait(ph.page, 500);
  const free2 = await S(ph.fr, () => { const b = window.UIstage.boxOf('sym:d7tp20'); for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const p = [b[0] + (b[2] - b[0]) * i / 20, b[1] + (b[3] - b[1]) * j / 20]; if (!window.UIstage.hitAllMM(p).length) return p; } return null; });
  const Q = await scrOf(ph.page, ph.fr, free2); await ph.page.touchscreen.tap(Q.x, Q.y); await wait(ph.page, 700);
  assert.deepEqual(await S(ph.fr, () => window.AskPage.state.sel.slice()), ['sym:d7tp20'], 'a tap inside its box picks it');
  assert.deepEqual(ph.errors, []);
  await ph.ctx.close();
});

test('the detailed drawing\'s ODF boxes (stage 34, item 115, the owner: "remove this Exist. ODF, since it is understandable that using the legends this is a existing ODF"): no EXIST. ODF or PROP. ODF on the sheet, the legend lists the existing ODF and the new one; no other words in their boxes', async () => {
  let { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300); await S(fr, () => window.UIenc.setSt('d7site02', 'New')); await wait(page, 300);
  const T = await S(fr, () => window.UIcore.sheetsAll().filter((s) => s.vw === 'det').flatMap((s) => s.prims).filter((q) => q.k === 'tx').map((q) => ({ s: String(q.s), part: q.part || '' })));
  assert.ok(T.length > 50, 'the detailed drawing\'s sheets');
  assert.deepEqual(T.filter((t) => /EXIST\. ODF|PROP\. ODF/.test(t.s)), [], 'no ODF type words');
  const leg = T.filter((t) => t.part === 'legend').map((t) => t.s); assert.ok(leg.includes('EXISTING ODF') && leg.includes('NEW ODF'), 'the legend: ' + leg.join(' | '));
  assert.ok(T.some((t) => t.s === 'DUMMY NAP'), 'the dummy NAP\'s box keeps its words');
  assert.deepEqual(errors, []);
  await ctx.close();
  /* (its middle stays empty of other words: with a bypass and a reserve run at the other end, the 72E-0701's words went into the new ODF's box
     once its title was gone) */
  ({ ctx, page, fr, errors } = await openPage());
  await answer(fr); await wait(page, 300); await withBypass(page, fr);
  await S(fr, () => { const T = window.UIterm, P = [13, 14, 15, 16]; T.setPst('d7site01', P, 'reserve'); T.pnSet('d7site01', P, 'site', 'Sample Site'); T.pnSet('d7site01', P, 'siteId', 'PLA-0000'); T.pnSet('d7site01', P, 'project', 'Sample Project'); T.pnSet('d7site01', P, 'date', '2026-12-08'); }); await wait(page, 300);
  const inBox = await S(fr, () => { const o = window.UIcore.out('det'), bx = (q) => o.boxes.get(q) && o.boxes.get(q).box, out = [];
    ['d7site01', 'd7site02'].forEach((id) => { const B = bx('sym:' + id); if (!B) { out.push('no box for ' + id); return; }
      /* (stage 35, item 125: each line of words on its own; a cable's words whose long last line passes under the box's corner are not in it) */
      o.prims.filter((p) => p.k === 'tx' && /^(clbl|len|lbl):/.test(p.part || '') && p.part.indexOf('lbl:' + id + ':') !== 0).forEach((p) => { const q = window.Splice.primBox([p]); if (q[0] < B[2] - 0.2 && q[2] > B[0] + 0.2 && q[1] < B[3] - 0.2 && q[3] > B[1] + 0.2 && out.indexOf(p.part + ' in ' + id) < 0) out.push(p.part + ' in ' + id); }); });
    return out; });
  assert.deepEqual(inBox, [], 'no other words in an ODF\'s box');
  assert.deepEqual(errors, []);
  await ctx.close();
});
