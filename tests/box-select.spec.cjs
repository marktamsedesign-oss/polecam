/* (stage 32, item 91, box selection) The window and the crossing box of the Drawing and of the CEF editor. Run: node --test tests/box-select.spec.cjs (or
   python3 tests/run_all.py --only box-select). The owner: "can you add on the command selecting via box? if clicked and drag from left to right creates a
   selection box that selects only objects completely inside the box, while dragging from right to left creates a selection box that selects anything inside or
   touched by the box. this will help the user move or copy portions as needed.. apply it to the asplan drawing, CEF and splicings." Then, how it behaves: a
   mouse's drag on empty space draws the box, the view pans with the wheel's button and Space + drag; one finger still pans, a Box tool and a long press then a
   drag draw a box; copies never land on other details (base point, then place; on touch beside it, picked); a picked group is one unit for every command, one
   Undo step; erasing what others depend on asks first.
   The Drawing (a made-up As-Plan project like command-line.spec.cjs's, its made-up template with the plan's blocks):
   - a computer: in Edit a drag from an empty place draws the box (blue, solid: a window; green, dashed: a crossing); the same place from left to right takes
     only what is wholly inside it, from right to left what it touches too; Shift + a box adds what it takes and takes away what was selected; a drag of one
     selected item moves them all, Undo puts them back in one step; MOVE moves all of it; ROTATE with no base point turns it as one; the bar's Copy: base point,
     the copy follows the pointer, a click puts it, put on top of another detail it goes to free room (what was copied stays selected); "Select objects:" answered by a drag and by W
     (two corners); Esc puts a box being drawn away; Space + a drag and the middle button pan the plan (no box, no command repeated);
   - a phone: one finger pans; More › Box: one finger draws the box (its chip; ✕ ends it); a finger held still, then dragged: a box too; the bar's Copy: the
     copy at once beside it, selected, on no other detail.
   The CEF editor (modules/cef/cef.html in a stand-in for the app, the engine's made-up sample site; its top view):
   - a computer: the window, the crossing and Shift the same (a genset on its pad; a base pad with two ODCs); a drag of one picked element moves them all, one
     Undo step; MOVE moves each once (the genset stands on its pad: not twice); COPY on top of them: the copies go to free room, overlapping nothing (what was copied stays picked);
     ROTATE with no base point: as one (the genset still on its pad); Delete of the riser pole asks first (the FOC route's points on it), Cancel keeps it;
     "Select objects:" answered by a drag; Space + a drag and the middle button move the view;
   - a phone: one finger moves the view; the strip's Box: one finger draws the box; a finger held still, then dragged: a box; the form's Copy: the copies at
     once beside them, picked, overlapping nothing, one Undo step.
   Screenshots for a person to look at: SHOTS_DIR=folder. Uses isolated browser profiles and local HTTP servers; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..', 'app');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null;

/* the CEF editor's made-up plan, made by its engine in Node (as tests/cef-drawing.spec.cjs) */
const CE = vm.createContext({ console, Math: Object.create(Math), JSON }); CE.self = CE; CE.window = CE;
{ let seed = 11; CE.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
for (const f of ['20_isokit.js', '30_core.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), CE, { filename: f });
const SITE = JSON.parse(vm.runInContext('JSON.stringify((() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0002\', link: \'DEMO PROJECT\' }); return S; })())', CE));
const CEF_HOST = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CEF test host</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style>
<script>window.SAVED = []; window.__cefHost = { init: async () => ({ app: { by: 'Juan Dela Cruz', checkedBy: 'Maria Santos', org: 'DEMO CONTRACTOR', link: 'DEMO PROJECT', guide: false, focPct: 10 }, sketch: JSON.stringify(window.SKETCH), photos: {}, logos: {} }),
  save: (s) => { window.SAVED.push(s); }, pref: () => {}, setSign: () => {}, jobDone: () => {}, photoDims: () => null };</script></head>
<body><iframe id="f"></iframe><script>fetch('/__sk.json').then((r) => r.json()).then((o) => { window.SKETCH = o; document.getElementById('f').src = '/modules/cef/cef.html'; });</script></body></html>`;

let server, browser, base;
before(async () => {
  server = http.createServer((req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (rel === '/__host.html') { res.setHeader('Content-Type', 'text/html'); res.end(CEF_HOST); return; }
      if (rel === '/__sk.json') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(SITE)); return; }
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(fs.readFileSync(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const NAME = 'DEMO BOX TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `BX-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(i === 3 ? { status: 'Existing' } : {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE BX9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
/** The app with the made-up project and template (o.desk: a computer 1366 x 768, else a phone 390 x 844). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false, drwGuideOff: true,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  return { ctx, page, errors };
}
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const cmdOf = (page) => page.evaluate(() => window.__polecam.drwCmd());
const boxOf = (page) => page.evaluate(() => window.__polecam.drwBox());
/** A command typed and run (Enter), its first question waited for. */
async function type(page, t) { await page.keyboard.type(t); await page.keyboard.press('Enter'); await page.waitForTimeout(160); return cmdOf(page); }
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
async function drawing(page) {
  await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.4, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0002, LO0 + 0.0008]);
  return idle(page);
}
/** The plan shown and not being made (after a change: the one made with it). */
async function idle(page) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy) { await page.waitForTimeout(300); return s; } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
/** A mouse drag from (x0, y0) to (x1, y1) in steps (keys: held while dragging, e.g. 'Shift'); mid: called before letting go. */
async function mouseDrag(page, x0, y0, x1, y1, o) {
  o = o || {}; if (o.key) await page.keyboard.down(o.key);
  await page.mouse.move(x0, y0); await page.mouse.down(o.button ? { button: o.button } : undefined);
  for (let k = 1; k <= 12; k++) { await page.mouse.move(x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12); await page.waitForTimeout(16); }
  if (o.mid) await o.mid();
  await page.mouse.up(o.button ? { button: o.button } : undefined); if (o.key) await page.keyboard.up(o.key); await page.waitForTimeout(250);
}
/** A finger's drag (the screen's touch events) from (x0, y0) to (x1, y1); mid: called before the finger lifts. */
async function fingerDrag(page, x0, y0, x1, y1, mid) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let k = 1; k <= 12; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / 12, y: y0 + (y1 - y0) * k / 12 }] }); await page.waitForTimeout(16); }
  if (mid) await mid();
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await page.waitForTimeout(300);
}

/** A place on the plan near (x, y) (the page's pixels) where a press takes nothing (drwCands): looked for further out (sx, sy: the way out). */
async function drwEmpty(page, x, y, sx, sy) {
  for (let k = 0; k < 120; k++) { const q = [x + sx * 3 * (k % 12), y + sy * 3 * Math.floor(k / 12)]; if (await page.evaluate(([a, b, M]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); if (a < r.left + 4 || a > r.right - 4 || b < r.top + 4 || b > r.bottom - 4) return false; return !window.__polecam.drwCands(a, b, M).some((c) => c.id || c.photo || (c.pt && c.near)); }, [q[0], q[1], !page.__touch])) return q; }
  throw new Error(`no empty place near ${x}, ${y}`);
}
/** An item's box on the page: [x0, y0, x1, y1] (turned as drawn). */
const pageBox = (m) => { const a = (m.deg || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = (m.w * c + m.h * s) / 2, h = (m.w * s + m.h * c) / 2; return [m.x - w, m.y - h, m.x + w, m.y + h]; };
/** The corners of a window round the items ids (the page's pixels): from an empty place left of them to one right of them. */
async function drwWin(page, ids) { const M = (await mvOf(page)).items.filter((m) => ids.includes(m.id)).map(pageBox); const B = [Math.min(...M.map((b) => b[0])), Math.min(...M.map((b) => b[1])), Math.max(...M.map((b) => b[2])), Math.max(...M.map((b) => b[3]))]; return [await drwEmpty(page, B[0] - 5, B[3] + 5, -1, 1), await drwEmpty(page, B[2] + 5, B[1] - 5, 1, -1)]; }
/** The Drawings panel put away (the plan wider). */
async function panelAway(page) { await page.evaluate(() => { const b = document.getElementById('mxClose'); if (b && b.offsetWidth) b.click(); }); await page.waitForTimeout(400); }

test('the Drawing, a computer: in Edit a drag on the empty plan draws a window (wholly inside) or a crossing (touched); Shift adds and takes away; a drag of one moves them all, one Undo step; MOVE, ROTATE as one, Copy (base point, then place; free room; the copies selected); "Select objects:" by a drag and by W; Esc; Space and the middle button pan', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await editOn(page); await panelAway(page); await idle(page);
  const it = async (id) => (await mvOf(page)).items.find((m) => m.id === id);
  const L2 = await it('lbl:s2'), L3 = await it('lbl:s3'); assert.ok(L2 && L3, 'the details of BX-9002 and BX-9003 on the plan');
  // a window round the details of BX-9002: they; the same over their top half: nothing; from right to left: they (touched)
  let [A, B] = await drwWin(page, ['lbl:s2']);
  await mouseDrag(page, A[0], A[1], B[0], B[1], { mid: async () => { const X = await boxOf(page); assert.equal(X.now && X.now.mode, 'w', `a window while dragged: ${JSON.stringify(X)}`); await shot(page, 'drawing-window-drag.png'); } });
  let M = await mvOf(page); assert.ok(M.sels.includes('lbl:s2'), `the window: ${M.sels}`);
  for (const id of M.sels) { const b = pageBox(M.items.find((m) => m.id === id)); assert.ok(b[0] >= Math.min(A[0], B[0]) - 1 && b[2] <= Math.max(A[0], B[0]) + 1 && b[1] >= Math.min(A[1], B[1]) - 1 && b[3] <= Math.max(A[1], B[1]) + 1, `${id} wholly inside the window`); }
  await shot(page, 'drawing-window-picked.png');
  const b2 = pageBox(L2), mid = (b2[1] + b2[3]) / 2, T0 = await drwEmpty(page, b2[0] - 5, b2[1] - 5, -1, -1), T1 = await drwEmpty(page, b2[2] + 5, mid, 1, 0);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.deepEqual((await mvOf(page)).sels, [], 'Esc: nothing selected');
  await mouseDrag(page, T0[0], T0[1], T1[0], T1[1]); M = await mvOf(page); assert.ok(!M.sels.includes('lbl:s2'), `a window over its top half: not taken (${M.sels})`); assert.match(M.info || '', /Nothing wholly inside|selected/, M.info);
  await page.keyboard.press('Escape');
  await mouseDrag(page, T1[0], T1[1], T0[0], T0[1], { mid: async () => { const X = await boxOf(page); assert.equal(X.now && X.now.mode, 'c', 'a crossing while dragged'); await shot(page, 'drawing-crossing-drag.png'); } });
  M = await mvOf(page); assert.ok(M.sels.includes('lbl:s2'), `the crossing over its top half: taken (${M.sels})`);
  // a plain window round BX-9002's details, then Shift + a window round BX-9003's: added; again: taken away
  await page.keyboard.press('Escape'); [A, B] = await drwWin(page, ['lbl:s2']); await mouseDrag(page, A[0], A[1], B[0], B[1]);
  const [C0, C1] = await drwWin(page, ['lbl:s3']); await mouseDrag(page, C0[0], C0[1], C1[0], C1[1], { key: 'Shift' }); M = await mvOf(page);
  assert.ok(M.sels.includes('lbl:s2') && M.sels.includes('lbl:s3'), `Shift: added (${M.sels})`);
  await mouseDrag(page, C0[0], C0[1], C1[0], C1[1], { key: 'Shift' }); M = await mvOf(page); assert.ok(M.sels.includes('lbl:s2') && !M.sels.includes('lbl:s3'), `Shift again: taken away (${M.sels})`);
  await mouseDrag(page, C0[0], C0[1], C1[0], C1[1], { key: 'Shift' }); const SEL = (await mvOf(page)).sels; assert.ok(SEL.includes('lbl:s3'));
  // a drag of one: all of them move together; one Undo step
  const at = async () => { const Q = (await mvOf(page)).items; return Object.fromEntries(SEL.map((id) => { const m = Q.find((x) => x.id === id); return [id, [m.x, m.y]]; })); };
  const P0 = await at(), u0 = (await mvOf(page)).undo.length; const l2 = await it('lbl:s2');
  await mouseDrag(page, l2.x, l2.y, l2.x + 40, l2.y - 30); await idle(page); const P1 = await at();
  for (const id of SEL) { assert.ok(Math.abs(P1[id][0] - P0[id][0] - 40) < 3 && Math.abs(P1[id][1] - P0[id][1] + 30) < 3, `${id} moved with it: ${P0[id]} → ${P1[id]}`); }
  assert.equal((await mvOf(page)).undo.length, u0 + 1, 'one Undo step'); await shot(page, 'drawing-moved.png');
  await page.keyboard.press('Control+z'); await idle(page); const P2 = await at(); for (const id of SEL) assert.ok(Math.hypot(P2[id][0] - P0[id][0], P2[id][1] - P0[id][1]) < 2, `Undo: ${id} back`);
  // MOVE (the command line) on what the boxes selected: all of it, one Undo step
  await page.mouse.move(T1[0] + 60, T1[1]); let C = await type(page, 'm'); assert.equal(C.cmd, 'MOVE'); assert.deepEqual([...C.sel].sort(), [...SEL].sort(), 'MOVE takes what is selected');
  await page.keyboard.press('Enter'); await page.keyboard.type('0,8'); await page.keyboard.press('Enter'); await idle(page);
  const P3 = await at(); for (const id of SEL) assert.ok(P0[id][1] - P3[id][1] > 5, `${id} moved north: ${P0[id]} → ${P3[id]}`);
  await page.keyboard.press('Control+z'); await idle(page);
  // ROTATE 90 with no base point: they turn as one, about their middle (BX-9002's and BX-9003's details: side by side → one over the other)
  const R0 = await at(); C = await type(page, 'ro'); await page.keyboard.press('Enter'); await page.keyboard.type('90'); await page.keyboard.press('Enter'); await idle(page);
  const R1 = await at(), v0 = [R0['lbl:s3'][0] - R0['lbl:s2'][0], R0['lbl:s3'][1] - R0['lbl:s2'][1]], v1 = [R1['lbl:s3'][0] - R1['lbl:s2'][0], R1['lbl:s3'][1] - R1['lbl:s2'][1]];
  assert.ok(Math.abs(v1[0]) < Math.abs(v0[0]) / 3 && Math.abs(v1[1]) > Math.abs(v0[0]) * 0.6, `turned as one: ${v0} → ${v1}`);
  await page.keyboard.press('Control+z'); await idle(page);
  // Copy (the bar's, a mouse): base point, the copies follow the pointer, a click puts them; put on top of BX-9003's details they go to free room; what was copied
  // stays selected, as CAD's COPY keeps it (a finger's Copy selects the copies: below)
  await page.keyboard.press('Escape'); [A, B] = await drwWin(page, ['lbl:s2']); await mouseDrag(page, A[0], A[1], B[0], B[1]);
  const n0 = await page.evaluate((n) => (JSON.parse(localStorage.getItem('polecam.settings')).meta[n].drwNotes || []).length, NAME);
  await page.evaluate(() => { const t = document.querySelector('#drawTb [data-a="xtra"]'); if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); }); await page.waitForTimeout(150);
  await page.click('#drawTb [data-a="copy"]'); await page.waitForTimeout(150); C = await cmdOf(page); assert.equal(C.cmd, 'COPY', `Copy: the command line's COPY ${JSON.stringify(C.prompt)}`); assert.match(C.prompt, /^Base point/);
  const l2b = await it('lbl:s2'), l3b = await it('lbl:s3'); await page.mouse.click(l2b.x, l2b.y); await page.waitForTimeout(120); C = await cmdOf(page); assert.match(C.prompt, /^Second point/, 'then the place');
  await page.mouse.move(l3b.x, l3b.y, { steps: 6 }); await page.waitForTimeout(150); await shot(page, 'drawing-copy-follows.png'); await page.mouse.click(l3b.x, l3b.y); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await idle(page);
  const cp = await page.evaluate((n) => { const N = JSON.parse(localStorage.getItem('polecam.settings')).meta[n].drwNotes || [], M2 = window.__polecam.drwMv(); return { n: N.length, ids: N.map((x) => `note:${x.id}`), sels: M2.sels, items: M2.items.map((m) => ({ id: m.id, kind: m.kind, x: m.x, y: m.y, w: m.w, h: m.h, deg: m.deg })) }; }, NAME);
  assert.equal(cp.n, n0 + 1, 'one copy (a text)'); const nid = cp.ids[cp.ids.length - 1]; assert.deepEqual(cp.sels, ['lbl:s2'], 'what was copied still selected');
  const NO = new Set(['sheetgrid', 'gridname', 'refline', 'refarea', 'cableline', 'messenger', 'towerarrow']), cb = pageBox(cp.items.find((m) => m.id === nid));
  const on = cp.items.filter((m) => m.id !== nid && !NO.has(m.kind)).filter((m) => { const b = pageBox(m); return !(b[2] < cb[0] || b[0] > cb[2] || b[3] < cb[1] || b[1] > cb[3]); }).map((m) => m.id); assert.deepEqual(on, [], 'the copy on no other detail');
  await page.keyboard.press('Control+z'); await idle(page);
  // "Select objects:" answered by a drag, then by W (two corners)
  await page.keyboard.press('Escape'); await page.mouse.move(T1[0] + 60, T1[1]); C = await type(page, 'm'); assert.equal(C.kind, 'select', C.prompt);
  [A, B] = await drwWin(page, ['lbl:s2']); await mouseDrag(page, A[0], A[1], B[0], B[1]); C = await cmdOf(page); assert.ok(C.sel.includes('lbl:s2'), `the drag answers it: ${C.sel}`); assert.equal(C.kind, 'select', 'still asking (Enter ends it)');
  await page.keyboard.type('w'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); C = await cmdOf(page); assert.match(C.prompt, /First corner/);
  [A, B] = await drwWin(page, ['lbl:s3']); await page.mouse.click(A[0], A[1]); await page.waitForTimeout(100); await page.mouse.click(B[0], B[1]); await page.waitForTimeout(150);
  C = await cmdOf(page); assert.ok(C.sel.includes('lbl:s2') && C.sel.includes('lbl:s3'), `W: added (${C.sel})`); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  // Esc while a box is dragged: put away, nothing selected
  await page.keyboard.press('Escape'); await page.mouse.move(A[0], A[1]); await page.mouse.down(); await page.mouse.move(A[0] + 30, A[1] - 30, { steps: 4 }); await page.mouse.move(B[0], B[1], { steps: 4 });
  assert.ok((await boxOf(page)).now, 'the box shown'); await page.keyboard.press('Escape'); await page.waitForTimeout(80); assert.equal((await boxOf(page)).now, null, 'Esc: put away'); await page.mouse.up(); await page.waitForTimeout(150);
  assert.deepEqual((await mvOf(page)).sels, [], 'nothing selected');
  // Space + a drag, and the middle button: the plan pans (no box, nothing selected or moved)
  const view = () => page.evaluate(() => { const v = window.__polecam.drwPlan(); return window.__polecam.drwMv().items.find((m) => m.id === 'pole:s2'); });
  const q0 = await view(); await page.mouse.move(A[0], A[1]); await page.keyboard.down(' '); await mouseDrag(page, A[0], A[1], A[0] + 90, A[1] + 40); await page.keyboard.up(' '); await page.waitForTimeout(150);
  const q1 = await view(); assert.ok(Math.abs(q1.x - q0.x - 90) < 3 && Math.abs(q1.y - q0.y - 40) < 3, `Space + drag: the plan panned ${q0.x},${q0.y} → ${q1.x},${q1.y}`); assert.deepEqual((await mvOf(page)).sels, [], 'no box'); assert.equal((await cmdOf(page)).cmd, null, 'no command repeated');
  await mouseDrag(page, A[0] + 90, A[1] + 40, A[0], A[1], { button: 'middle' }); const q2 = await view(); assert.ok(Math.abs(q2.x - q0.x) < 3 && Math.abs(q2.y - q0.y) < 3, 'the middle button: panned back');
  assert.deepEqual(errors, []); await ctx.close();
});

test('the Drawing, a phone: one finger pans; More › Box: one finger draws the box (its chip; ✕ ends it); a finger held still, then dragged: a box too; Copy: beside it, selected, on no other detail', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await editOn(page); await panelAway(page); await idle(page);
  const pv = () => page.evaluate(() => window.__polecam.drwMv().items.find((m) => m.id === 'pole:s2'));
  let [A, B] = await drwWin(page, ['lbl:s2']); const q0 = await pv();
  await fingerDrag(page, A[0], A[1], B[0], B[1]); const q1 = await pv(); assert.ok(Math.hypot(q1.x - q0.x, q1.y - q0.y) > 20, 'one finger: the plan panned'); assert.deepEqual((await mvOf(page)).sels, [], 'nothing selected');
  // More › Box: the chip; one finger draws the box
  await page.evaluate(() => document.querySelector('#drawIcons [data-a="more"], #drawIcons [data-i="more"]') && document.querySelector('#drawIcons [data-a="more"], #drawIcons [data-i="more"]').click()); await page.waitForTimeout(200);
  const tile = await page.evaluate(() => { const b = document.querySelector('#drawIcoPop [data-a="box"]'); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
  assert.ok(tile && tile.h >= 40, `More › Box: ${JSON.stringify(tile)}`); await page.touchscreen.tap(tile.x, tile.y); await page.waitForTimeout(200);
  let X = await boxOf(page); assert.ok(X.on && X.chip, `Box on, its chip shown: ${JSON.stringify(X)}`);
  [A, B] = await drwWin(page, ['lbl:s2']); await fingerDrag(page, A[0], A[1], B[0], B[1], async () => { assert.equal((await boxOf(page)).now.mode, 'w'); await shot(page, 'drawing-phone-box.png'); });
  let M = await mvOf(page); assert.ok(M.sels.includes('lbl:s2'), `the finger's box: ${M.sels}`);
  await page.click('#drawBoxOn'); await page.waitForTimeout(150); X = await boxOf(page); assert.ok(!X.on && !X.chip, 'the chip: Box off');
  // a finger held still, then dragged (Box off): a box
  await page.keyboard.press('Escape'); await page.evaluate(() => window.__polecam.drwCmd && 0); [A, B] = await drwWin(page, ['lbl:s3']);
  await holdDrag(page, A[0], A[1], B[0], B[1], 650); M = await mvOf(page); assert.ok(M.sels.includes('lbl:s3'), `held, then dragged: a box (${M.sels})`);
  // Copy (the bar's, a finger): at once, beside it, selected; on no other detail
  const n0 = await page.evaluate((n) => (JSON.parse(localStorage.getItem('polecam.settings')).meta[n].drwNotes || []).length, NAME);
  await page.evaluate(() => { const t = document.querySelector('#drawTb [data-a="xtra"]'); if (t && t.getAttribute('aria-expanded') !== 'true') t.click(); }); await page.waitForTimeout(200);
  const cbtn = await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="copy"]'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.touchscreen.tap(cbtn.x, cbtn.y); await page.waitForTimeout(400); await idle(page);
  assert.equal((await cmdOf(page)).cmd, null, 'a finger: no base point asked');
  const cp = await page.evaluate((n) => { const N = JSON.parse(localStorage.getItem('polecam.settings')).meta[n].drwNotes || [], M2 = window.__polecam.drwMv(); return { n: N.length, ids: N.map((x) => `note:${x.id}`), sels: M2.sels, items: M2.items.map((m) => ({ id: m.id, kind: m.kind, x: m.x, y: m.y, w: m.w, h: m.h, deg: m.deg })) }; }, NAME);
  assert.equal(cp.n, n0 + 1, 'a copy (a text)'); const nid = cp.ids[cp.ids.length - 1]; assert.deepEqual(cp.sels, [nid], 'the copy selected, ready to drag');
  const NO = new Set(['sheetgrid', 'gridname', 'refline', 'refarea', 'cableline', 'messenger', 'towerarrow']), cb = pageBox(cp.items.find((m) => m.id === nid));
  assert.deepEqual(cp.items.filter((m) => m.id !== nid && !NO.has(m.kind)).filter((m) => { const b = pageBox(m); return !(b[2] < cb[0] || b[0] > cb[2] || b[3] < cb[1] || b[1] > cb[3]); }).map((m) => m.id), [], 'on no other detail');
  await shot(page, 'drawing-phone-copied.png');
  assert.deepEqual(errors, []); await ctx.close();
});

/** The CEF editor in its stand-in host: { ctx, page, fr (its frame), errors }. */
async function cefOpen(vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: !!vp.touch, isMobile: !!vp.touch }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '__host.html');
  let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(100); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready(), null, { timeout: 30000 }).catch((x) => { throw new Error(`the CEF editor not ready: ${errors.join(' | ')} ${x.message}`); });
  await fr.evaluate(() => { setView('top'); }); await page.waitForTimeout(300);
  return { ctx, page, fr, errors };
}
/** The elements and lines of the top view on the page: [{ k ('el:<id>' | 'run:<id>'), t, x0, y0, x1, y1 (their box on the page) }]. */
async function cefItems(page, fr) {
  const fb = await (await page.$('iframe')).boundingBox();
  const L = await fr.evaluate(() => { const m = SVG.top.getScreenCTM(), P = (p) => { const q = new DOMPoint(p[0], -p[1]).matrixTransform(m); return [q.x, q.y]; }, box = (Q) => { const xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    return ROOT.els.filter((e) => !hidEl(S, e) && !rackHost(S, e)).map((e) => ({ k: 'el:' + e.id, t: e.t, b: box(elPoly(e).map(P)) })).concat(ROOT.runs.filter((r) => !r.hid).map((r) => ({ k: 'run:' + r.id, t: r.kind, b: box(r.pts.map(P)) }))); });
  return L.map((q) => ({ k: q.k, t: q.t, x0: fb.x + q.b[0], y0: fb.y + q.b[1], x1: fb.x + q.b[2], y1: fb.y + q.b[3] }));
}
const cefBox = (fr) => fr.evaluate(() => CEF.box());
/** The two corners (the page's pixels) of a window round the item k: from an empty place left of it to one right of it. */
async function cefWin(page, fr, k) { const Q = (await cefItems(page, fr)).find((q) => q.k === k); return [await cefEmpty(page, fr, Q.x0 - 4, Q.y1 + 4, -1, 1), await cefEmpty(page, fr, Q.x1 + 4, Q.y0 - 4, 1, -1)]; }
/** A place on the top view near (x, y) (the page's pixels) where a press takes nothing (no item, no name): looked for further out (sx, sy: the way out). */
async function cefEmpty(page, fr, x, y, sx, sy) {
  const fb = await (await page.$('iframe')).boundingBox();
  for (let k = 0; k < 120; k++) { const q = [x + sx * 3 * (k % 12), y + sy * 3 * Math.floor(k / 12)]; if (await fr.evaluate(([a, b]) => { const r = SVG.top.getBoundingClientRect(); if (a < r.left + 4 || a > Math.min(r.right, innerWidth) - 4 || b < r.top + 4 || b > Math.min(r.bottom, innerHeight) - 4) return false; const s = toSvg('top', a, b), m = [s[0], -s[1]]; return !hitTest(m) && !labAt(topLabs, m); }, [q[0] - fb.x, q[1] - fb.y])) return q; }
  throw new Error(`no empty place near ${x}, ${y}`);
}
const cefCmd = (fr) => fr.evaluate(() => CEF.cmd());
const same = (a, b, msg) => assert.deepEqual([...a].sort(), [...b].sort(), msg);
/** An element's place now: { x, y, rot } (metres). */
const elNow = (fr, k) => fr.evaluate((id) => { const e = ROOT.els.find((q) => q.id === id) || null; return e && { x: e.x, y: e.y, rot: +e.rot || 0 }; }, k.slice(3));
/** A finger's long press (held still ms) and then its drag, by the screen's touch events. */
async function holdDrag(page, x0, y0, x1, y1, ms, mid) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] }); await page.waitForTimeout(ms);
  for (let k = 1; k <= 12; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * k / 12, y: y0 + (y1 - y0) * k / 12 }] }); await page.waitForTimeout(16); }
  if (mid) await mid();
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await page.waitForTimeout(300);
}

test('the CEF editor, a computer: a window takes what is wholly inside, a crossing what it touches; Shift adds and takes away; a drag of one moves them all (one Undo step); MOVE, COPY (free room), ROTATE as one; Delete asks first what others depend on; "Select objects:" by a drag; Space and the middle button move the view', async () => {
  const { ctx, page, fr, errors } = await cefOpen({ width: 1366, height: 768 });
  let L = await cefItems(page, fr); const by = (t, n) => L.filter((q) => q.t === t)[n || 0];
  const GEN = by('gen'), PAD = L.find((q) => q.t === 'pad' && GEN.x0 >= q.x0 && GEN.x1 <= q.x1 && GEN.y0 >= q.y0 && GEN.y1 <= q.y1); assert.ok(PAD && GEN, 'the genset on its pad');
  const W0 = [PAD.x0 - 6, PAD.y0 - 6], W1 = [PAD.x1 + 7, PAD.y1 + 6], HALF = [PAD.x1 + 7, (PAD.y0 + PAD.y1) / 2 - 2];
  // a window over both: both; a window over their top half: nothing (nothing wholly inside); the same box from right to left: both (touched)
  await mouseDrag(page, W0[0], W0[1], W1[0], W1[1], { mid: async () => { const B = await cefBox(fr); assert.equal(B.now && B.now.mode, 'w', `a window while dragged: ${JSON.stringify(B)}`); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-window-drag.png') }); } });
  same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'the window: the pad and its genset');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-window-picked.png') });
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); assert.deepEqual((await cefBox(fr)).picks, [], 'Esc: none picked');
  await mouseDrag(page, W0[0], W0[1], HALF[0], HALF[1]); assert.deepEqual((await cefBox(fr)).picks, [], 'a window over half of them: nothing');
  await mouseDrag(page, HALF[0], HALF[1], W0[0], W0[1], { mid: async () => { const B = await cefBox(fr); assert.equal(B.now && B.now.mode, 'c', 'a crossing while dragged'); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-crossing-drag.png') }); } });
  same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'the crossing over half of them: both');
  // Shift + a window: the base pad of the ODCs and the ODCs added; again: taken away
  const BP = L.find((q) => q.t === 'pad' && q !== PAD), OD = L.filter((q) => q.t === 'odc'); const X0 = [BP.x0 - 6, BP.y0 - 6], X1 = [BP.x1 + 6, BP.y1 + 5];
  await mouseDrag(page, X0[0], X0[1], X1[0], X1[1], { key: 'Shift' }); same((await cefBox(fr)).picks, [PAD.k, GEN.k, BP.k, ...OD.map((q) => q.k)], 'Shift: added');
  await mouseDrag(page, X0[0], X0[1], X1[0], X1[1], { key: 'Shift' }); same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'Shift again: taken away');
  // a drag of one of them: both move, one Undo step
  const p0 = await elNow(fr, PAD.k), g0 = await elNow(fr, GEN.k), h0 = await fr.evaluate(() => hist.length);
  await mouseDrag(page, (GEN.x0 + GEN.x1) / 2, (GEN.y0 + GEN.y1) / 2, (GEN.x0 + GEN.x1) / 2 + 80, (GEN.y0 + GEN.y1) / 2 + 40);
  let p1 = await elNow(fr, PAD.k), g1 = await elNow(fr, GEN.k);
  assert.ok(p1.x - p0.x > 1, `moved right: ${p0.x} → ${p1.x}`); assert.ok(Math.abs((p1.x - p0.x) - (g1.x - g0.x)) < 0.011 && Math.abs((p1.y - p0.y) - (g1.y - g0.y)) < 0.011, `together: pad ${p1.x - p0.x}, ${p1.y - p0.y}; genset ${g1.x - g0.x}, ${g1.y - g0.y}`);
  assert.equal(await fr.evaluate(() => hist.length), h0 + 1, 'one Undo step'); same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'still picked');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-moved.png') });
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); assert.deepEqual([await elNow(fr, PAD.k), await elNow(fr, GEN.k)], [p0, g0], 'Undo: both back');
  // MOVE (the command line) on them: each once (the genset stands on the pad: not moved twice)
  await mouseDrag(page, W0[0], W0[1], W1[0], W1[1]); await page.mouse.move(W1[0] + 30, W1[1] + 30);
  await page.keyboard.type('m'); await page.keyboard.press('Enter'); await page.waitForTimeout(120); let C = await cefCmd(fr); assert.equal(C.cmd, 'MOVE'); same(C.sel, [PAD.k, GEN.k], 'MOVE takes what is picked');
  await page.keyboard.press('Enter'); await page.keyboard.type('0,-2'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  p1 = await elNow(fr, PAD.k); g1 = await elNow(fr, GEN.k); assert.ok(Math.abs(p1.y - (p0.y - 2)) < 0.011 && Math.abs(g1.y - (g0.y - 2)) < 0.011, `2 m down, each once: pad ${p0.y} → ${p1.y}, genset ${g0.y} → ${g1.y}`);
  // COPY 1 m to the right (on top of them): the copies go to free room, overlapping nothing; what was copied stays picked (as CAD's COPY)
  const n0 = await fr.evaluate(() => ROOT.els.length), was = await fr.evaluate(() => ROOT.els.map((e) => e.id));
  await page.keyboard.type('co'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); await page.keyboard.press('Enter'); await page.keyboard.type('1,0'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const cp = await fr.evaluate((W) => { const P = CEF.box().picks, E = ROOT.els.filter((e) => !W.includes(e.id)), O = S.els.filter((e) => !E.includes(e) && !hidEl(S, e) && !rackHost(S, e)); return { n: ROOT.els.length, picks: P, ts: E.map((e) => e.t), hits: E.filter((e) => O.some((o) => GeBox.overlap({ pts: elPoly(e), closed: true }, { pts: elPoly(o), closed: true }))).length, say: dragNote }; }, was);
  assert.equal(cp.n, n0 + 2, 'two copies'); same(cp.ts, ['pad', 'gen'], `the copies: ${JSON.stringify(cp)}`); same(cp.picks, [PAD.k, GEN.k], 'what was copied still picked'); assert.equal(cp.hits, 0, 'the copies land on nothing'); assert.match(cp.say || '', /free room/, cp.say);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); assert.equal(await fr.evaluate(() => ROOT.els.length), n0, 'Undo: the copies gone');
  // ROTATE 90 with no base point: the group about its middle (the genset still on its pad)
  { const [A, B] = await cefWin(page, fr, PAD.k); await mouseDrag(page, A[0], A[1], B[0], B[1]); } same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'picked again (2 m lower)');
  await page.keyboard.type('ro'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); await page.keyboard.press('Enter'); await page.keyboard.type('90'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const rt = await fr.evaluate(([a, b]) => { const P = ROOT.els.find((e) => 'el:' + e.id === a), G = ROOT.els.find((e) => 'el:' + e.id === b); return { pr: +P.rot || 0, gr: +G.rot || 0, on: elPoly(G).every((q) => inPoly(q, elPoly(P))) }; }, [PAD.k, GEN.k]);
  assert.equal(((rt.pr - (p0.rot || 0)) % 360 + 360) % 360, 90); assert.equal(((rt.gr - (g0.rot || 0)) % 360 + 360) % 360, 90); assert.ok(rt.on, 'the genset still wholly on its pad: turned as one');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
  // Delete what others depend on: asked first (the riser pole: the FOC route's points on it); Cancel keeps it; Delete; Undo
  await page.keyboard.press('Escape'); const RP = by('rpole'); await page.mouse.click((RP.x0 + RP.x1) / 2, (RP.y0 + RP.y1) / 2); await page.waitForTimeout(200);
  assert.deepEqual((await cefBox(fr)).picks, [RP.k], 'the riser pole picked'); await page.keyboard.press('Delete'); await page.waitForTimeout(200);
  let Q = await fr.evaluate(() => { const d = document.getElementById('askb'); return d ? d.textContent : null; }); assert.match(Q || '', /Delete .*\?.*FOC route/, `asked first: ${Q}`);
  await fr.click('#askb [data-i="1"]'); await page.waitForTimeout(150); assert.ok(await elNow(fr, RP.k), 'Cancel: kept');
  await page.keyboard.press('Delete'); await page.waitForTimeout(150); await fr.click('#askb [data-i="0"]'); await page.waitForTimeout(200); assert.equal(await elNow(fr, RP.k), null, 'Delete: gone');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); assert.ok(await elNow(fr, RP.k), 'Undo: back');
  // "Select objects:" answered by a drag (nothing picked first)
  await page.keyboard.press('Escape'); await page.mouse.move(W1[0] + 40, W1[1] + 40); await page.keyboard.type('m'); await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  C = await cefCmd(fr); assert.equal(C.kind, 'select', `asks what to select: ${C.prompt}`);
  { const [A, B] = await cefWin(page, fr, PAD.k); await mouseDrag(page, A[0], A[1], B[0], B[1]); } C = await cefCmd(fr); same(C.sel, [PAD.k, GEN.k], 'the box answers it'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  // Space + a drag, and the middle button: the view moves, nothing picked, nothing moved
  await page.keyboard.press('Escape'); const v0 = await fr.evaluate(() => ({ ...VB.top })), n1 = await fr.evaluate(() => JSON.stringify(ROOT.els));
  await page.mouse.move(W0[0], W0[1]); await page.keyboard.down(' '); await mouseDrag(page, W0[0], W0[1], W0[0] + 120, W0[1] + 60); await page.keyboard.up(' ');
  let v1 = await fr.evaluate(() => ({ ...VB.top })); assert.ok(Math.abs(v1.x - v0.x) > 1, `Space + drag: the view moved ${JSON.stringify([v0, v1])}`); assert.deepEqual((await cefBox(fr)).picks, [], 'no box'); assert.equal(await fr.evaluate(() => JSON.stringify(ROOT.els)), n1, 'nothing moved');
  assert.equal((await cefCmd(fr)).cmd, null, 'Space with a drag: no command repeated');
  await mouseDrag(page, W0[0], W0[1], W0[0] - 120, W0[1] - 60, { button: 'middle' }); const v2 = await fr.evaluate(() => ({ ...VB.top })); assert.ok(Math.abs(v2.x - v1.x) > 1, 'the middle button: the view moved'); assert.deepEqual((await cefBox(fr)).picks, [], 'no box');
  assert.deepEqual(errors, []); await ctx.close();
});

test('the CEF editor, a phone: one finger moves the view; the strip\'s Box: one finger draws the box; a finger held still, then dragged: a box too; Copy: the copies beside them, picked, landing on nothing', async () => {
  const { ctx, page, fr, errors } = await cefOpen({ width: 390, height: 844, touch: true });
  await fr.evaluate(() => { const G = ROOT.els.find((e) => e.t === 'gen'), P = elPoly(G), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); VB.top = fitBox([Math.min(...xs) - 5, Math.min(...ys) - 5, Math.max(...xs) + 5, Math.max(...ys) + 5], 0.5); applyVB('top'); drawOverlay(); relabel(); }); await page.waitForTimeout(200); // (closer: the genset's pad fills the view)
  let L = await cefItems(page, fr); const GEN = L.find((q) => q.t === 'gen'), PAD = L.find((q) => q.t === 'pad' && GEN.x0 >= q.x0 && GEN.x1 <= q.x1 && GEN.y0 >= q.y0 && GEN.y1 <= q.y1);
  // one finger: the view moves, nothing picked
  let [A, B] = await cefWin(page, fr, PAD.k); const v0 = await fr.evaluate(() => ({ ...VB.top }));
  await fingerDrag(page, A[0], A[1], B[0], B[1]); const v1 = await fr.evaluate(() => ({ ...VB.top })); assert.ok(Math.abs(v1.x - v0.x) > 0.5, 'one finger: the view moved'); assert.deepEqual((await cefBox(fr)).picks, [], 'nothing picked');
  // the strip's Box: one finger draws the box (a window: the pad and its genset)
  // ((beta 7.80) the owner's interface fix 7: on a phone the tools used least are under More: Box is there until it is on; then it is in the row)
  if (!await fr.isVisible('#tb [data-a="tool-box"]')) { await fr.click('#tb [data-a="tool-more"]'); await page.waitForTimeout(200); }
  const where = () => fr.evaluate(() => { const b = document.querySelector('#tb [data-a="tool-box"]:not([hidden]), #tbpop:not([hidden]) [data-a="tool-box"]'), r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; }); const bb = await where(), fb = await (await page.$('iframe')).boundingBox();
  assert.ok(bb.w >= 36 && bb.h >= 36, `the Box button, big enough for a finger: ${JSON.stringify(bb)}`); await page.touchscreen.tap(fb.x + bb.x, fb.y + bb.y); await page.waitForTimeout(250);
  assert.equal((await cefBox(fr)).on, true, 'Box on'); assert.equal(await fr.evaluate(() => document.querySelector('#tb [data-a="tool-box"]').getAttribute('aria-pressed')), 'true');
  [A, B] = await cefWin(page, fr, PAD.k);
  await fingerDrag(page, A[0], A[1], B[0], B[1], async () => { const X = await cefBox(fr); assert.equal(X.now && X.now.mode, 'w', 'the window while dragged'); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-phone-box.png') }); });
  same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'the box: both picked');
  const b2 = await where(); await page.touchscreen.tap(fb.x + b2.x, fb.y + b2.y); await page.waitForTimeout(250); assert.equal((await cefBox(fr)).on, false, 'Box off');
  // a finger held still, then dragged: a box (a crossing, right to left)
  await fr.evaluate(() => { sel = null; CMDSEL = []; refresh(true); }); [A, B] = await cefWin(page, fr, GEN.k);
  await holdDrag(page, B[0], (B[1] + A[1]) / 2, A[0], (B[1] + A[1]) / 2 + 2, 650); const P = (await cefBox(fr)).picks; assert.ok(P.includes(GEN.k) && P.includes(PAD.k), `held, then dragged from right to left: a crossing: ${P}`);
  // Copy (the form's, a finger): the copies beside them, picked, landing on nothing; one Undo step
  await fr.evaluate(() => { sel = null; CMDSEL = []; refresh(true); }); [A, B] = await cefWin(page, fr, PAD.k); await holdDrag(page, A[0], A[1], B[0], B[1], 650); same((await cefBox(fr)).picks, [PAD.k, GEN.k], 'picked by a long press and a window');
  const n0 = await fr.evaluate(() => ROOT.els.length), h0 = await fr.evaluate(() => hist.length);
  const cb = await fr.evaluate(() => { const b = [...document.querySelectorAll('[data-a="dup"]')].find((x) => x.offsetWidth); if (!b) return null; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  if (cb) await page.touchscreen.tap(fb.x + cb.x, fb.y + cb.y); else { await page.touchscreen.tap(fb.x + 5, fb.y + 5).catch(() => {}); await fr.evaluate(() => { ptrLast = 'touch'; action('dup'); }); }
  await page.waitForTimeout(400);
  const cp = await fr.evaluate(() => { const P = CEF.box().picks, E = P.map((k) => ROOT.els.find((e) => 'el:' + e.id === k)).filter(Boolean), O = S.els.filter((e) => !E.includes(e) && !hidEl(S, e) && !rackHost(S, e)); return { n: ROOT.els.length, h: hist.length, ts: E.map((e) => e.t), hits: E.filter((e) => O.some((o) => GeBox.overlap({ pts: elPoly(e), closed: true }, { pts: elPoly(o), closed: true }))).length, cmd: CEF.cmd().cmd }; });
  assert.equal(cp.cmd, null, 'a finger: no base point asked'); assert.equal(cp.n, n0 + 2, 'two copies'); same(cp.ts, ['pad', 'gen'], 'the copies picked'); assert.equal(cp.hits, 0, 'landing on nothing'); assert.equal(cp.h, h0 + 1, 'one Undo step');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'cef-phone-copied.png') });
  assert.deepEqual(errors, []); await ctx.close();
});
