/* (beta 7.21, editing aids) The Drawing's editing aids. Run: node --test tests/drawing-aids.spec.cjs (or python3 tests/run_all.py --only drawing-aids).
   The owner (on beta 7.20, with a screen recording of the Drawing showing 20 buttons in one row): "make it more dynamic and intuitive editing like a professional
   way.. helping non technical people understand it even better"; all four aids chosen: handles on the selection, a simple bar and More, alignment guides and nudge,
   a first-time guide and the list of changes. The app (a computer, 1280 x 900; a phone, 360 x 780), the made-up As-Plan project of drawing-hide.spec.cjs and the
   made-up template with the plan's blocks:
   - The bar: what is selected named in plain words; its main tools chosen by its kind, as many as fit (a pole's details on a computer: Edit text, Text size, Colour,
     Turn, Hide, Delete; a symbol: Size first); More ▾ holds the rest in plain-worded groups (a tool there does its work, one Undo step, and puts More away); Esc puts
     More away first; the right-click menu lists the bar's tools, then More's; a phone: at the bottom, its name over one line of finger-sized tools, More a sheet.
   - Handles: a box round one item selected, a square at each corner, the round handle above it: a corner sizes it live and keeps the size as Text + / Size + keep
     it (job.style h or scale, snapped to their steps near them; a text of your own: its own h), the round handle turns it (snapped to 0° / 45° / 90° within 5°;
     Shift: free); one Undo step each; the pointer's look over them; a phone: the box at least 52 px across, its middle drags it, a finger on a corner sizes it.
   - Guides: a drag resting by another item's edge or middle snaps to it, the line shown; a quick drag and an Alt drag are let go where the pointer is.
   - Nudge: the arrow keys move what is selected a pixel (Shift: ten), one Undo step for the burst; with nothing selected they pan.
   - The first-time guide: at the first click on Edit; Next / Back; Got it: not again; ✕: again on the next visit; Don't show again; E goes straight to work; the
     Tutorial's Show the guide opens it.
   - The list of changes: grouped in plain words; a row selects and shows its element; Back to automatic on a row (one Undo step); All back to automatic (asked
     first); the place kept at its foot for Re-arrange automatically.
   Screenshots for a person to look at: SHOTS_DIR=folder. Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn, chgOf, putAllBack } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..', 'app');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null;

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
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

const NAME = 'DEMO AIDS TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s6: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
/** The app with the made-up project and the made-up template on the phone (o.desk: a computer, else a phone o.w wide). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: o.w || 360, height: 780 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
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
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const tbOf = (page) => page.evaluate(() => window.__polecam.drwTb());
const ctxOf = (page) => page.evaluate(() => window.__polecam.drwCtx());
const guideOf = (page) => page.evaluate(() => window.__polecam.drwGuide());
const full = (page, id) => page.evaluate((x) => window.__polecam.drwMvItem(x), id);
const meta = (page) => page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n], NAME);
const settings = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')));
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.4, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0004, LO0 + 0.0008]);
}
/** The plan shown (Edit not touched: the guide test turns it on itself). */
async function planShown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); return s; } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function shown(page, when) { const s = await planShown(page, when); await editOn(page); return s; }
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 60 || m.x > R.l + R.w - 120 || m.y < R.t + 200 || m.y > R.t + R.h - 240) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await tap(page, m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
const tbClick = (page, a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0} ${v0 || ''}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
/** A mouse drag from (x, y) by (dx, dy) in steps; rest: ms held still before letting go (a guide takes hold after a moment). */
async function mouseDrag(page, x, y, dx, dy, rest) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } if (rest) await page.waitForTimeout(rest); const held = await mvOf(page); await page.mouse.up(); await page.waitForTimeout(250); return held; }
/** A finger's drag (the screen's touch events) from (x, y) by (dx, dy). */
async function fingerDrag(page, x, y, dx, dy) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let k = 1; k <= 12; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k / 12, y: y + dy * k / 12 }] }); await page.waitForTimeout(16); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await page.waitForTimeout(250);
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const angD = (a, b) => ((a - b + 540) % 360) - 180;

test('a computer: the bar names what is selected in plain words, shows its main tools by its kind and the rest under More ▾ in plain-worded groups; a tool of More does its work (one Undo step) and puts More away; Esc; the right-click menu: the bar\'s tools, then More\'s', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  // a pole's details: named, its main tools on the bar (a pair as Text size: A− and A+), More closed
  await select(page, 'lbl:s3'); let T = await tbOf(page);
  assert.equal(T.name, 'Pole CC-9003 · its details'); assert.deepEqual(T.main, ['text', 'hsz', 'color', 'hl', 'turn', 'hide', 'del']); // ((beta 7.30, text highlight) Highlight beside Colour
  assert.deepEqual(T.onBar, ['text', 'h-', 'h+', 'color', 'hl', 'rot+', 'rot-', 'hide', 'del']); assert.equal(T.xopen, false); assert.equal(T.more, null);
  for (const a of [...T.onBar, 'xtra', 'done']) { const t = T.tools.find((x) => x.a === a); assert.ok(t && !t.hidden && t.w >= 40 && t.h >= 44, `${a} on the bar, a finger's size: ${JSON.stringify(t)}`); }
  const bar = T.tools.filter((t) => T.onBar.includes(t.a) || t.a === 'xtra' || t.a === 'done'); assert.ok(Math.max(...bar.map((t) => t.top)) - Math.min(...bar.map((t) => t.top)) < 8, 'on one line');
  await shot(page, 'aids-laptop-bar.png');
  // More ▾: the rest in plain-worded groups, under the bar
  await tbClick(page, 'xtra'); await page.waitForTimeout(150); T = await tbOf(page); assert.equal(T.xopen, true);
  assert.deepEqual(T.more.groups.map((g) => g.title), ['Apply to', 'Text', 'Label', 'Draw order', 'Copy', 'Automatic', 'Select']); // ((stage 32, box selection) Copy: base point, then place)
  assert.deepEqual(T.more.groups.find((g) => g.g === 'order').tools, ['front', 'forward', 'backward', 'back']); assert.deepEqual(T.more.groups.find((g) => g.g === 'text').tools, ['bold', 'italic']);
  assert.ok(T.more.top >= T.rect.bottom, `More under the bar: ${T.more.top} ${T.rect.bottom}`); await shot(page, 'aids-laptop-more.png');
  // a tool of More: To front (job.order), one Undo step, More put away
  const u0 = (await mvOf(page)).undo.length; await page.click('#drawTbMore [data-a="front"]'); await page.waitForTimeout(200);
  assert.deepEqual((await meta(page)).mvOrder, [{ id: 'lbl:s3', op: 'front' }]); assert.deepEqual((await mvOf(page)).undo.slice(u0), ['brought to front']); assert.equal((await tbOf(page)).xopen, false, 'More put away');
  // Esc: ((stage 40, item 155) the owner: "esc deselect it") the selection ended, its bar and More with it
  await tbClick(page, 'xtra'); await page.waitForTimeout(100); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  assert.equal((await tbOf(page)).xopen, false); assert.deepEqual((await mvOf(page)).sels, [], 'Esc: nothing selected, More put away'); assert.equal((await tbOf(page)).hidden, true, 'its bar put away');
  // the right-click menu: the bar's tools, then More's, each the same button's work
  const m3 = await see(page, 'lbl:s3'); await page.mouse.click(m3.x, m3.y, { button: 'right' }); await page.waitForTimeout(250); let C = await ctxOf(page);
  assert.ok(C.open); const keys = C.items.map((x) => (x.v ? `${x.a}:${x.v}` : x.a)); assert.deepEqual(keys.slice(0, T.onBar.length), T.onBar, 'the bar\'s first');
  for (const k of ['bold', 'italic', 'lead', 'front', 'forward', 'backward', 'back', 'auto']) assert.ok(keys.includes(k), `${k} in the menu`); assert.ok(keys.indexOf('bold') > keys.indexOf('del'), 'then More\'s');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(100);
  // a pole: its size first; Existing / Proposed (its record) under More
  await select(page, 'pole:s4'); T = await tbOf(page); assert.equal(T.name, 'Pole CC-9004'); assert.equal(T.main[0], 'ssz'); assert.ok(T.main.includes('color'));
  await tbClick(page, 'xtra'); await page.waitForTimeout(100); T = await tbOf(page); const st = T.more.groups.find((g) => g.g === 'status'); assert.ok(st && st.title === 'Existing or proposed (changes its record)', JSON.stringify(T.more.groups)); await tbClick(page, 'xtra');
  // a closure, a cable label, several: their names
  await select(page, 'clo:s2'); assert.equal((await tbOf(page)).name, 'Closure · pole CC-9002');
  const cab = (await mvOf(page)).items.find((m) => m.kind === 'cable').id, cf = await full(page, cab); await select(page, cab);
  assert.equal((await tbOf(page)).name, `Cable label · ${cf.text.find((x) => String(x).trim())}`);
  const a = await see(page, 'num:s6'); await page.mouse.click(a.x, a.y); await page.waitForTimeout(200); const b = await see(page, 'num:s7'); await page.keyboard.down('Shift'); await page.mouse.click(b.x, b.y); await page.keyboard.up('Shift'); await page.waitForTimeout(200);
  assert.deepEqual((await mvOf(page)).sels, ['num:s6', 'num:s7']); assert.equal((await tbOf(page)).name, '2 selected · 2 numbers');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a computer: one item selected has its box, a square at each corner and the round handle; a corner sizes it live and keeps it as Text + / Size + do (snapped to their steps), the round handle turns it (0° / 45° / 90° near them, Shift free); one Undo step each; the pointer says what a press does', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  await select(page, 'lbl:s5'); let M = await mvOf(page), F = M.frame, it0 = await full(page, 'lbl:s5');
  assert.deepEqual(M.hdl.map((h) => h.kind).sort(), ['rot', 'sz', 'sz', 'sz', 'sz'], 'four corners and the round handle'); assert.ok(F && F.hw > 0 && F.hh > 0, 'its box');
  // the pointer: resize arrows on a corner, the move cross over it, a grab on the round handle
  const c1 = M.hdl.find((h) => h.kind === 'sz' && h.k === 1), r = M.hdl.find((h) => h.kind === 'rot');
  await page.mouse.move(c1.x, c1.y); await page.waitForTimeout(80); assert.match((await mvOf(page)).cursor, /^(nwse|nesw)-resize$/, 'a corner');
  await page.mouse.move(F.x, F.y); await page.waitForTimeout(80); assert.equal((await mvOf(page)).cursor, 'move', 'over it');
  await page.mouse.move(r.x, r.y); await page.waitForTimeout(80); assert.equal((await mvOf(page)).cursor, 'grab', 'the round handle');
  // a corner dragged out to half as far again from its middle: 150 % (Text + keeps 1.5), live while held, one Undo step
  const u0 = (await mvOf(page)).undo.length, tx = F.x + (c1.x - F.x) * 1.5, ty = F.y + (c1.y - F.y) * 1.5;
  let held = await mouseDrag(page, c1.x, c1.y, tx - c1.x, ty - c1.y, 0); assert.equal(held.hDrag.kind, 'sz'); assert.equal(held.hDrag.v, 1.5, 'snapped to the step 1.5');
  assert.deepEqual((await meta(page)).mvStyle['lbl:s5'], { h: 1.5 }, 'kept as Text + keeps it (job.style h)'); assert.deepEqual((await mvOf(page)).undo.slice(u0), ['resized'], 'one Undo step');
  const it1 = await full(page, 'lbl:s5'); near(it1.boxNow[3] / it0.boxNow[3], 1.5, 0.03, 'drawn 1.5 times as high at once');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(250); assert.ok(!((await meta(page)).mvStyle || {})['lbl:s5'], 'Undo');
  // a symbol: its corner sizes it (job.style scale); an off-step size kept as dragged
  await select(page, 'clo:s2'); M = await mvOf(page); F = M.frame; const k2 = M.hdl.find((h) => h.kind === 'sz' && h.k === 2);
  await mouseDrag(page, k2.x, k2.y, (k2.x - F.x) * 1.12, (k2.y - F.y) * 1.12, 0); const sc = (await meta(page)).mvStyle['clo:s2'].scale; assert.ok(sc > 1.9 && sc < 2.3 && Math.abs(sc - 2) > 0.08, `its scale as dragged: ${sc}`);
  // the round handle: turned 40° from where the plan put it, snapped to 0° / 45° / 90° when within 5°; Shift: free
  await select(page, 'lbl:s5'); M = await mvOf(page); const R = M.hdl.find((h) => h.kind === 'rot'), L5 = await full(page, 'lbl:s5'), it = M.items.find((x) => x.id === 'lbl:s5');
  const turn = async (deg, shift) => { const R0 = (await mvOf(page)).hdl.find((h) => h.kind === 'rot'), I = (await mvOf(page)).items.find((x) => x.id === 'lbl:s5'), rr = Math.hypot(R0.x - I.x, R0.y - I.y), a0 = Math.atan2(R0.y - I.y, R0.x - I.x);
    if (shift) await page.keyboard.down('Shift'); await page.mouse.move(R0.x, R0.y); await page.mouse.down(); for (let k = 1; k <= 14; k++) { const a = a0 - (deg * Math.PI / 180) * k / 14; await page.mouse.move(I.x + rr * Math.cos(a), I.y + rr * Math.sin(a)); await page.waitForTimeout(16); }
    const h = await mvOf(page); await page.mouse.up(); if (shift) await page.keyboard.up('Shift'); await page.waitForTimeout(250); return h; };
  const want = Math.round((L5.box[4] + 40) / 45) * 45, h1 = await turn(40); assert.ok(Math.abs(angD(L5.box[4] + 40, want)) <= 5, `40° from ${L5.box[4]} is near ${want}`);
  assert.equal(h1.hDrag.kind, 'rot'); near(angD((await meta(page)).lblPin.s5[2], want), 0, 0.01, 'snapped'); assert.ok(it, 'its item');
  const a1 = (await meta(page)).lblPin.s5[2]; await turn(17, true); near(angD((await meta(page)).lblPin.s5[2], a1 + 17), 0, 1.5, 'Shift: turned freely');
  assert.ok(Math.abs(angD((await meta(page)).lblPin.s5[2], Math.round(((await meta(page)).lblPin.s5[2]) / 45) * 45)) > 5, 'not on a 45° step');
  assert.deepEqual((await mvOf(page)).undo.slice(-2), ['turned', 'turned'], 'one Undo step each');
  // a text of your own: its corner sizes the note itself (its h), named "Your text"
  await page.keyboard.press('Escape'); await page.click('#drawIcons [data-a="addtext"]'); const fr = await page.evaluate(([la, lo]) => window.__polecam.drwLL(la, lo), [LA0 + 0.0009, LO0 + 0.0004]); await page.mouse.click(fr[0], fr[1]); await page.waitForTimeout(600);
  await page.fill('#drawTxtArea', 'DEMO NOTE'); await page.waitForTimeout(400); const n0 = (await pl(page)).n; await page.click('#drawTxtYes'); await page.waitForTimeout(300);
  await planShown(page, (x) => x.n > n0); const nid = `note:${(await meta(page)).drwNotes[0].id}`; await select(page, nid);
  assert.equal((await tbOf(page)).name, 'Your text · DEMO NOTE'); assert.deepEqual((await tbOf(page)).main.slice(0, 2), ['text', 'hsz'], 'its text and its text size first');
  M = await mvOf(page); F = M.frame; const k0 = M.hdl.find((h) => h.kind === 'sz' && h.k === 0); await mouseDrag(page, k0.x, k0.y, (F.x - k0.x) * 0.25, (F.y - k0.y) * 0.25, 0);
  const nh = (await meta(page)).drwNotes[0].h; assert.ok(nh > 0.6 && nh < 0.9, `the note's own height: ${nh}`); assert.ok(!((await meta(page)).mvStyle || {})[nid], 'not a style of the plan');
  await shot(page, 'aids-laptop-handles.png');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a computer: a drag resting by another item\'s edge or middle snaps to it with its line shown; a quick drag and an Alt drag go where the pointer goes; the arrow keys nudge what is selected (Shift: ten), one Undo step for the burst; with nothing selected they pan', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  // a number dragged up beside another's middle line and held there a moment: snapped, the line shown, let go there
  const a = await see(page, 'num:s3'), b = (await mvOf(page)).items.find((x) => x.id === 'num:s5'); assert.ok(b, 'num:s5');
  const dx = b.x - a.x + 3, dy = -70; let held = await mouseDrag(page, a.x, a.y, dx, dy, 400);
  assert.ok(held.drag && held.drag.lines.length >= 1, `a guide: ${JSON.stringify(held.drag)}`); assert.ok(Math.abs(held.drag.dx - dx) <= 6 && Math.abs(held.drag.dy - dy) <= 6, 'snapped within 6 px');
  const A1 = (await mvOf(page)).items.find((x) => x.id === 'num:s3'); near(A1.x - a.x, held.drag.dx, 0.6, 'let go where it was shown'); near(A1.y - a.y, held.drag.dy, 0.6, 'y');
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left, r.top]; }), X = [A1.x - A1.w / 2, A1.x, A1.x + A1.w / 2].map((v) => v - R[0]), Y = [A1.y - A1.h / 2, A1.y, A1.y + A1.h / 2].map((v) => v - R[1]);
  assert.ok(held.drag.lines.some(([k, at]) => (k === 'x' ? X : Y).some((v) => Math.abs(v - at) < 1)), `its edge or middle on the line: ${JSON.stringify(held.drag.lines)} ${X} ${Y}`);
  await shot(page, 'aids-laptop-guide.png');
  // a quick drag: no guide takes hold, let go where the pointer is
  const c = await see(page, 'num:s6'); held = await mouseDrag(page, c.x, c.y, 41, -37, 0); assert.deepEqual(held.drag.lines, [], 'no line'); const C1 = (await mvOf(page)).items.find((x) => x.id === 'num:s6'); near(C1.x - c.x, 41, 1, 'quick: as dragged'); near(C1.y - c.y, -37, 1, 'y');
  // Alt held, resting by a line: free
  const d = await see(page, 'num:s7'), e5 = (await mvOf(page)).items.find((x) => x.id === 'num:s5'); await page.keyboard.down('Alt'); held = await mouseDrag(page, d.x, d.y, e5.x - d.x + 3, -50, 400); await page.keyboard.up('Alt');
  assert.deepEqual(held.drag.lines, [], 'Alt: no line'); const D1 = (await mvOf(page)).items.find((x) => x.id === 'num:s7'); near(D1.x - d.x, e5.x - d.x + 3, 1, 'Alt: as dragged'); near(D1.y - d.y, -50, 1, 'y');
  // the arrow keys: a pixel a press, Shift ten; drawn at once; one Undo step when they rest
  const L = await select(page, 'lbl:s4'), u0 = (await mvOf(page)).undo.length;
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'Shift+ArrowUp']) await page.keyboard.press(k);
  let mv = await mvOf(page); assert.ok(mv.nudge && mv.drag && mv.drag.kbd, 'a burst of nudges'); assert.deepEqual([mv.drag.dx, mv.drag.dy], [3, -10]);
  const L1 = mv.items.find((x) => x.id === 'lbl:s4'); near(L1.x - L.x, 3, 0.6, 'drawn at once'); near(L1.y - L.y, -10, 0.6, 'y');
  await page.waitForTimeout(1000); mv = await mvOf(page); assert.equal(mv.nudge, null, 'kept'); assert.deepEqual(mv.undo.slice(u0), ['details moved'], 'one Undo step'); assert.ok((await meta(page)).lblPin.s4, 'placed (its pin)');
  const L2 = mv.items.find((x) => x.id === 'lbl:s4'); near(L2.x - L.x, 3, 0.6, 'where it was nudged'); near(L2.y - L.y, -10, 0.6, 'y');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); assert.ok(!((await meta(page)).lblPin || {}).s4, 'Undo: back');
  // a pole nudged (its record's place moves with it, as a drag moves it), Ctrl + Z at once: the nudge kept first (its record saved), then taken back
  const r0 = await recOf(page, 's7'); await select(page, 'pole:s7'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Control+z');
  let r1 = null; for (let k = 0; k < 50; k++) { await page.waitForTimeout(200); r1 = await recOf(page, 's7'); if ((await mvOf(page)).redo.join() === 'pole moved' && r1.lon === r0.lon) break; }
  assert.deepEqual((await mvOf(page)).redo, ['pole moved'], 'the nudge kept (a new step: Redo emptied), then taken back (Redo has it)'); assert.deepEqual([r1.lat, r1.lon], [r0.lat, r0.lon], 'its record as it was');
  await page.waitForTimeout(800); assert.deepEqual([(await recOf(page, 's7')).lat, (await recOf(page, 's7')).lon], [r0.lat, r0.lon], 'and stays so');
  // nothing selected: the arrows pan as before
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); const p0 = (await mvOf(page)).items.find((x) => x.id === 'lbl:s4'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
  const p1 = (await mvOf(page)).items.find((x) => x.id === 'lbl:s4'), W = await page.evaluate(() => document.getElementById('drawCanvas').getBoundingClientRect().width); near(p0.x - p1.x, W * 0.25, 1, 'panned a quarter');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone, 360 px: the bar at the bottom by the thumb, its name over one line of finger-sized tools; More a sheet over the plan above it; a small item\'s box at least 52 px across: its middle drags it, a finger on a corner sizes it', async () => {
  const { ctx, page, errors } = await open({ w: 360 });
  await drawing(page); await shown(page);
  await select(page, 'lbl:s3'); let T = await tbOf(page); const wr = await page.evaluate(() => { const r = document.getElementById('drawWrap').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
  assert.equal(T.at, 'bot', 'at the bottom'); assert.ok(T.rect.bottom > wr.top + (wr.bottom - wr.top) * 0.6, `in the lower part: ${JSON.stringify(T.rect)}`); assert.ok(T.rect.left >= 0 && T.rect.right <= 360, 'on the screen');
  assert.equal(T.name, 'Pole CC-9003 · its details'); assert.ok(T.main.length >= 3 && T.main[0] === 'text', JSON.stringify(T.main));
  const bar = T.tools.filter((t) => T.onBar.includes(t.a) || t.a === 'xtra' || t.a === 'done'); for (const t of bar) assert.ok(t.h >= 44 && t.w >= 40, `${t.a}: a finger's size ${t.w}x${t.h}`);
  assert.ok(Math.max(...bar.map((t) => t.top)) - Math.min(...bar.map((t) => t.top)) < 8, 'its tools on one line'); assert.ok(T.rect.h < 80, `two short lines: ${T.rect.h}`);
  await shot(page, 'aids-phone-bar.png');
  await tbClick(page, 'xtra'); await page.waitForTimeout(150); T = await tbOf(page); assert.ok(T.more && T.more.bottom <= T.rect.top + 1, `More above the bar: ${JSON.stringify(T.more)}`); near(T.more.left, T.rect.left, 2, 'as wide as the bar'); near(T.more.right, T.rect.right, 2, 'right');
  assert.ok(T.more.groups.some((g) => g.g === 'turn'), 'what does not fit, Turn, under More'); await shot(page, 'aids-phone-more.png'); await tbClick(page, 'xtra');
  // its box at least 52 px across on a touch screen; a finger on a corner sizes it; its middle drags it
  let M = await mvOf(page); assert.ok(M.frame.hw * 2 >= 52 && M.frame.hh * 2 >= 52, `52 px at least: ${JSON.stringify(M.frame)}`);
  const C = M.hdl.filter((h) => h.kind === 'sz'); for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) assert.ok(Math.hypot(C[i].x - C[j].x, C[i].y - C[j].y) >= 44, 'corners a finger apart');
  const F = M.frame, c2 = C.find((h) => h.k === 2); await fingerDrag(page, c2.x, c2.y, (c2.x - F.x) * 0.5, (c2.y - F.y) * 0.5);
  const h = ((await meta(page)).mvStyle || {})['lbl:s3']; assert.ok(h && h.h > 1.2, `a finger on a corner: larger ${JSON.stringify(h)}`); assert.ok(!((await meta(page)).lblPin || {}).s3, 'not moved');
  M = await mvOf(page); await fingerDrag(page, M.frame.x, M.frame.y, 0, -40); assert.ok(((await meta(page)).lblPin || {}).s3, 'its middle: moved');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no page sideways');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the first-time guide: at the first click on Edit, three steps with Next / Back; Got it: not again; ✕: again on the next visit; Don\'t show again; E goes straight to work; the Tutorial\'s Show the guide opens it', async () => {
  let { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await planShown(page);
  await page.click('#drawModeEdit'); await page.waitForTimeout(150); let G = await guideOf(page);
  assert.deepEqual([G.open, G.step, G.title, G.next, G.back, G.pic, G.off], [true, 1, 'Tap to select', 'Next', false, true, false], JSON.stringify(G));
  await page.click('#drawGuide [data-g="next"]'); G = await guideOf(page); assert.deepEqual([G.step, G.title, G.back], [2, 'Drag it, size it, turn it', true]); assert.match(G.text, /corner/); assert.match(G.text, /round handle/);
  await shot(page, 'aids-guide.png');
  await page.click('#drawGuide [data-g="back"]'); assert.equal((await guideOf(page)).step, 1, 'Back');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); G = await guideOf(page); assert.deepEqual([G.step, G.next], [3, 'Got it'], 'the arrow keys too'); assert.match(G.text, /Undo/);
  await page.click('#drawGuide [data-g="next"]'); G = await guideOf(page); assert.deepEqual([G.open, G.off], [false, true], 'Got it: put away, not shown again');
  await page.click('#drawModeView'); await page.waitForTimeout(100); await page.click('#drawModeEdit'); await page.waitForTimeout(150); assert.equal((await guideOf(page)).open, false);
  await ctx.close(); assert.deepEqual(errors, []);
  // ✕: again on the next visit (once a visit); Don't show again
  ({ ctx, page, errors } = await open({ desk: true })); await drawing(page); await planShown(page);
  await page.click('#drawModeEdit'); await page.waitForTimeout(150); assert.equal((await guideOf(page)).open, true); await page.click('#drawGuide [data-g="close"]'); G = await guideOf(page); assert.deepEqual([G.open, G.off], [false, false], '✕: put away');
  await page.click('#drawModeView'); await page.waitForTimeout(100); await page.click('#drawModeEdit'); await page.waitForTimeout(150); assert.equal((await guideOf(page)).open, false, 'once a visit');
  await drawing(page); await planShown(page); await page.click('#drawModeEdit'); await page.waitForTimeout(150); assert.equal((await guideOf(page)).open, true, 'the next visit: again');
  await page.click('#drawGuide [data-g="off"]'); assert.equal((await guideOf(page)).open, false); assert.equal((await settings(page)).drwGuideOff, true, 'Don\'t show again: kept on this phone');
  // the Tutorial: Show the guide
  await closeAll(page); await page.evaluate(() => document.getElementById('tutorialBtn').click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('#tutList .tuttopic[data-topic="drawing"]').click()); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#tutSteps .tutguide').length), 1, 'Show the guide in the Drawing topic'); await page.click('#tutSteps .tutguide'); await page.waitForTimeout(150);
  G = await guideOf(page); assert.deepEqual([G.open, G.step], [true, 1], 'opened from the Tutorial'); await page.keyboard.press('Escape'); assert.equal((await guideOf(page)).open, false, 'Esc');
  await ctx.close(); assert.deepEqual(errors, []);
  // E: straight to work (no guide)
  ({ ctx, page, errors } = await open({ desk: true })); await drawing(page); await planShown(page);
  for (let k = 0; k < 20 && !(await page.evaluate(() => window.__polecam.drwMode().on)); k++) await page.waitForTimeout(200);
  await page.keyboard.press('e'); await page.waitForTimeout(150); assert.equal((await page.evaluate(() => window.__polecam.drwMode())).mode, 'edit'); assert.equal((await guideOf(page)).open, false, 'E: no guide');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the list of changes: grouped in plain words (Moved, Turned, Resized, Hidden, Added by you…); a row selects and shows its element; Back to automatic on a row (one Undo step); All back to automatic (asked first); the place kept at its foot', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  const n3 = await see(page, 'num:s3'); await mouseDrag(page, n3.x, n3.y, 40, 30, 0); // moved
  await select(page, 'lbl:s6'); await tbClick(page, 'rot+'); await page.waitForTimeout(150); // turned
  await select(page, 'lbl:s5'); let M = await mvOf(page), F = M.frame; const c1 = M.hdl.find((h) => h.kind === 'sz' && h.k === 1); await mouseDrag(page, c1.x, c1.y, (c1.x - F.x) * 0.5, (c1.y - F.y) * 0.5, 0); // resized
  await select(page, 'lbl:s7'); await tbClick(page, 'hide'); await page.waitForTimeout(200); // hidden
  await page.click('#drawIcons [data-a="addtext"]'); const fr = await page.evaluate(([la, lo]) => window.__polecam.drwLL(la, lo), [LA0 + 0.0009, LO0 + 0.0004]); await page.mouse.click(fr[0], fr[1]); await page.waitForTimeout(600);
  await page.fill('#drawTxtArea', 'DEMO NOTE'); await page.waitForTimeout(400); await page.click('#drawTxtYes'); await page.waitForTimeout(300); // added
  await page.keyboard.press('Escape'); await page.click('#drawChg'); await page.waitForTimeout(250); let C = await chgOf(page);
  assert.equal(C.open, true); assert.deepEqual(C.groups.map((g) => g.title), ['Moved', 'Turned', 'Resized', 'Hidden', 'Added by you']);
  assert.deepEqual(C.groups.find((g) => g.g === 'moved').ids, ['num:s3']); assert.deepEqual(C.groups.find((g) => g.g === 'size').ids, ['lbl:s5']); assert.deepEqual(C.groups.find((g) => g.g === 'hide').ids, ['lbl:s7']);
  assert.equal(C.slot, true, 'a place at its foot for Re-arrange automatically'); assert.equal(C.allBack, true);
  const row = (id) => C.list.find((x) => x.id === id); assert.equal(row('lbl:s5').back, 'Back to automatic'); assert.equal(C.list.find((x) => /^note:/.test(x.id)).back, 'Remove');
  assert.equal(await page.evaluate(() => document.getElementById('drawChgH').textContent), 'Changes on this plan');
  await shot(page, 'aids-laptop-changes.png');
  // a row: selected and shown (the list put away)
  await page.evaluate(() => window.__polecam.drwView({ cx: 0, cy: 0 })); await page.click('#drawChgBox .chgn[data-id="lbl:s5"]'); await page.waitForTimeout(250);
  assert.deepEqual((await mvOf(page)).sels, ['lbl:s5'], 'selected'); assert.equal((await chgOf(page)).open, false);
  const it5 = (await mvOf(page)).items.find((x) => x.id === 'lbl:s5'), Rc = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); near(it5.x, Rc[0], 2, 'in view'); near(it5.y, Rc[1], 2, 'y');
  // Back to automatic on its row: one Undo step
  const u0 = (await mvOf(page)).undo.length; await page.click('#drawChg'); await page.waitForTimeout(200); await page.click('#drawChgBox [data-c="back"][data-id="lbl:s5"]'); await page.waitForTimeout(250);
  assert.ok(!((await meta(page)).mvStyle || {})['lbl:s5'], 'its size back'); assert.equal((await mvOf(page)).undo.length, u0 + 1); C = await chgOf(page); assert.ok(!C.groups.some((g) => g.g === 'size'), 'its group gone');
  // All back to automatic: asked (Cancel keeps them); then all but your own text
  assert.equal(await putAllBack(page, false), 'All back to automatic: 3 elements?'); assert.equal((await chgOf(page)).all, 4, 'Cancel: kept');
  await putAllBack(page, true); C = await chgOf(page); assert.deepEqual(C.rows.map((r) => r.what), ['Added'], 'your own text stays');
  assert.deepEqual(errors, []);
  await ctx.close();
});
