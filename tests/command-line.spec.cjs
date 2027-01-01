/* (beta 7.22, command line) The CAD-style command line on the Drawing and in the CEF editor. Run: node --test tests/command-line.spec.cjs (or python3
   tests/run_all.py --only command-line). The owner: "allow to use a commands by typing the command and appear the text on cursor+selectables list of function
   related to what was typed,. same as any cad does its work. example. typing 'cop' allow the user to select "Copy" command as first o the list or the other below
   ... Copy, Move, Scale, Rotate, and other helping commands. this is for the all plans includes Asplan, asbuilt and CEF." and, asked about COPY: "Copy only the
   details that is not survey related ... those elements that do not require photos line the add pin (must be added to BOQ if it is new). Labels can be copied
   but will now be a text copy and not related to the survey.."
   The Drawing (the made-up As-Plan project of drawing-aids.spec.cjs, its made-up template with the plan's blocks, plus a hybrid closure and a handhole placed by
   Add Pin, no photos):
   - a computer: letters typed on the plan open the line at the pointer and in the bar at the plan's foot, "cop" lists COPY first and the others like it below,
     ↓ / Tab / Esc; E in View and V in Edit keep their keys; W opens the line (the Drawing no longer pans by it); the Command button lists them all to search;
   - COPY: a pole's details → a text of yours with its words (two copies, until Enter: one Undo step; Redo); the Add Pin closure → a new closure record (CL-0002)
     counted in the BOQ; the Add Pin handhole → a new handhole record (HH-0002); a surveyed pole → not copied, said why; Undo takes the records back;
   - MOVE (asking what to select; a displacement typed), ROTATE (30° typed), SCALE (1.5 typed), Space repeating the last command, Esc cancelling; one Undo step each;
   - a phone: Command opens the list (no typing); MOVE picked: Edit on, its questions in the bar, Done and the options as buttons, taps answering.
   The CEF editor (modules/cef/cef.html in a stand-in for the app, the engine's made-up sample site): the same line; COPY of an element (a typed displacement), MOVE
   (a click, then a point typed from it), ROTATE, ERASE, each one Undo step, Redo (Ctrl + Y); a phone: its round Command button opens the list.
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
const SITE = JSON.parse(vm.runInContext('JSON.stringify((() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0001\', link: \'DEMO PROJECT\' }); return S; })())', CE));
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

const NAME = 'DEMO COMMAND TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const PIN = { source: 'map', details: [], marks: [], models: [], adjusted: true, updated: T0, takenAt: T0, by: USER.name };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(i === 3 ? { status: 'Existing' } : {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} },
    { ...PIN, id: 'cl1', project: NAME, element: 'Closure', poleId: 'CL-0001', status: 'Proposed', lat: LA0 + 0.00002, lon: LO0 + 2 * DD + 0.00002, created: '2026-11-01T08:10:00.000Z', boq: { clo: '24C' } }, // (a hybrid closure placed by Add Pin: on pole s3)
    { ...PIN, id: 'hh1', project: NAME, element: 'Handhole', poleId: 'HH-0001', status: 'Proposed', lat: LA0 + 4 * DD, lon: LO0 + 4 * DD + 0.0004, created: '2026-11-01T08:11:00.000Z', boq: {} }]); // (a handhole placed by Add Pin)
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']), ['s8', 'hh1', 'F12']];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
/** The app with the made-up project and template (o.desk: a computer 1280 x 900, else a phone 390 x 800). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 800 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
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
const full = (page, id) => page.evaluate((x) => window.__polecam.drwMvItem(x), id);
const meta = (page) => page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n], NAME);
const recsOf = (page, el) => page.evaluate((e) => window.__polecam.points.filter((p) => p.element === e).map((p) => JSON.parse(JSON.stringify(p))), el);
const boqQty = (page, item, size) => page.evaluate(([i, s]) => window.__polecam.boqRows().filter((r) => r[0] === i && r[1] === s).reduce((t, r) => t + r[3], 0), [item, size]);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);
const angD = (a, b) => ((a - b + 540) % 360) - 180;
async function drawing(page) {
  await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.4, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0004, LO0 + 0.0008]);
  return idle(page);
}
/** The plan shown and not being made (after a change: the one made with it). */
async function idle(page) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy) { await page.waitForTimeout(300); return s; } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 60 || m.x > R.l + R.w - 120 || m.y < R.t + 160 || m.y > R.t + R.h - 200) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await tap(page, m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
/** A command typed and run (Enter), its first question waited for. */
async function type(page, s, key) { await page.keyboard.type(s); await page.keyboard.press(key || 'Enter'); await page.waitForTimeout(160); return cmdOf(page); }
const last = (C) => C.hist[C.hist.length - 1] || '';

test('a computer: a letter typed on the plan opens the line at the pointer and in the bar; "cop" lists COPY first, the others like it below; ↓, Tab, Esc; E in View and V in Edit keep their keys; W opens the line; the Command button lists them all to search', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { x: r.left + r.width * 0.45, y: r.top + r.height * 0.55 }; });
  await page.mouse.move(R.x, R.y); await page.waitForTimeout(50);
  await page.keyboard.type('cop'); await page.waitForTimeout(150); let C = await cmdOf(page);
  assert.equal(C.open, true); assert.equal(C.bar, true, 'the bar at the plan\'s foot'); assert.equal(C.tip, true, 'and at the pointer'); assert.equal(C.text, 'cop');
  assert.equal(C.list[0], 'COPY', `COPY first: ${C.list}`); assert.ok(C.list.includes('COLOR') && C.list.indexOf('COLOR') > 0, `the others like it below: ${C.list}`);
  const tip = await page.evaluate(() => { const r = document.querySelector('.gecmd-tip').getBoundingClientRect(); return { l: r.left, t: r.top, txt: document.querySelector('.gecmd-tip').textContent }; });
  assert.ok(tip.l >= R.x && tip.l <= R.x + 40 && tip.t >= R.y && tip.t <= R.y + 40, `the tip at the pointer: ${JSON.stringify(tip)} ${JSON.stringify(R)}`); assert.match(tip.txt, /COP/);
  const bar = await page.evaluate(() => { const b = document.querySelector('#drawWrap .gecmd-bar').getBoundingClientRect(), w = document.getElementById('drawWrap').getBoundingClientRect(); return { b: b.bottom, w: w.bottom, txt: document.querySelector('#drawWrap .gecmd-bar').textContent }; });
  assert.ok(bar.w - bar.b < 20, 'the bar at the foot of the plan'); assert.match(bar.txt, /Command:/);
  await shot(page, 'cmd-drawing-list.png');
  await page.keyboard.press('ArrowDown'); C = await cmdOf(page); assert.equal(C.hi, 1, '↓: the next one lit');
  await page.keyboard.press('Tab'); C = await cmdOf(page); assert.equal(C.text.toUpperCase(), 'COLOR', 'Tab: completed to the one lit');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); C = await cmdOf(page); assert.equal(C.open, false, 'Esc: put away'); assert.equal(C.bar, false);
  // 7.14's keys: E (View → Edit), V (Edit → View); the line stays shut for them
  await page.keyboard.press('e'); await page.waitForTimeout(150); assert.equal((await page.evaluate(() => window.__polecam.drwMode())).mode, 'edit', 'E: Edit'); assert.equal((await cmdOf(page)).open, false);
  await page.keyboard.press('v'); await page.waitForTimeout(150); assert.equal((await page.evaluate(() => window.__polecam.drwMode())).mode, 'view', 'V: View'); assert.equal((await cmdOf(page)).open, false);
  // W: the line (the Drawing no longer pans by W)
  const v0 = await page.evaluate(() => ({ ...window.__polecam.drw.view })); await page.keyboard.press('w'); await page.waitForTimeout(100); C = await cmdOf(page);
  assert.equal(C.open, true); assert.equal(C.text, 'w'); assert.deepEqual(await page.evaluate(() => ({ ...window.__polecam.drw.view })), v0, 'not panned'); await page.keyboard.press('Escape');
  // an unknown command: said, the line stays
  await page.keyboard.type('qqq'); await page.keyboard.press('Enter'); await page.waitForTimeout(100); C = await cmdOf(page); assert.match(last(C), /Unknown command "QQQ"/); assert.equal(C.open, true); await page.keyboard.press('Escape');
  // the Command button: every command, to search or scroll
  await page.click('#drawCmd'); await page.waitForTimeout(150); C = await cmdOf(page); assert.equal(C.sheet, true);
  for (const n of ['COPY', 'MOVE', 'ROTATE', 'SCALE', 'ERASE', 'HIDE', 'SHOW', 'TEXT', 'COLOR', 'DRAWORDER', 'MATCHPROP', 'SELECTSIMILAR', 'RESET', 'UNDO', 'REDO', 'ZOOM', 'PAN', 'DIST', 'ID', 'REGEN', 'AUTOMATIC', 'REARRANGE', 'EXPORT', 'PLANSTYLE', 'EDIT', 'VIEW']) assert.ok(C.sheetList.includes(n), `${n} listed: ${C.sheetList}`);
  await page.fill('.gecmd-sheet .gecmd-q', 'sc'); await page.waitForTimeout(100); C = await cmdOf(page); assert.equal(C.sheetList[0], 'SCALE', `searched: ${C.sheetList}`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); assert.equal((await cmdOf(page)).sheet, false, 'Esc: put away');
  // DIST and ID (View is enough): two clicks, the distance in metres; a point's coordinates
  const a = await see(page, 'pole:s1'), b = await see(page, 'pole:s2');
  await page.mouse.move(a.x, a.y); await type(page, 'di'); await page.mouse.click(a.x, a.y); await page.waitForTimeout(100); await page.mouse.move(b.x, b.y); await page.waitForTimeout(100); await shot(page, 'cmd-drawing-dist.png'); await page.mouse.click(b.x, b.y); await page.waitForTimeout(150);
  C = await cmdOf(page); const dm = /Distance = ([\d.]+) m/.exec(C.hist.join('\n')); assert.ok(dm, C.hist.join(' | ')); near(+dm[1], Math.hypot(a.box[0] - b.box[0], a.box[1] - b.box[1]), 4, 'the distance between the two poles drawn');
  await type(page, 'id'); await page.mouse.click(a.x, a.y); await page.waitForTimeout(150); assert.match(last(await cmdOf(page)), /E = [\d.]+ m, N = [\d.]+ m \(UTM 51N\); 7\.10\d+°, 125\.60\d+°/);
  assert.equal((await page.evaluate(() => window.__polecam.drwMode())).mode, 'view', 'DIST and ID: still View');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('COPY: a pole\'s details → a text of yours with its words (two, until Enter: one Undo step; Redo); the closure and the handhole placed by Add Pin → new records of their kind (the closure in the BOQ); a surveyed pole → not copied, said why; Undo takes the records back', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await editOn(page);
  const own = (await full(page, 'lbl:s3')).text.map(String), u0 = (await mvOf(page)).undo.length;
  const m = await select(page, 'lbl:s3');
  let C = await type(page, 'co'); assert.equal(C.cmd, 'COPY'); assert.deepEqual(C.sel, ['lbl:s3'], 'what was selected'); assert.match(C.prompt, /^Base point/);
  await page.mouse.click(m.x, m.y); await page.waitForTimeout(100); C = await cmdOf(page); assert.match(C.prompt, /^Second point or <use first point as displacement>:/);
  const sc = (await page.evaluate(() => ({ ...window.__polecam.drw.view }))).sc;
  // (stage 32) a copy never lands on another detail (the label itself too): where it is put, or the free room nearest it
  const FR = await page.evaluate((d) => window.__polecam.drwCopyFree(['lbl:s3'], d), [70 / sc, -50 / sc]);
  await page.mouse.move(m.x + 70, m.y + 50); await page.waitForTimeout(120); C = await cmdOf(page); assert.match(C.ro, /^[\d.]+ m < [\d.]+°$/, `the distance and angle at the pointer: ${C.ro}`);
  await page.mouse.click(m.x + 70, m.y + 50); await page.waitForTimeout(200);
  await page.mouse.click(m.x - 70, m.y + 60); await page.waitForTimeout(200); C = await cmdOf(page); assert.match(C.prompt, /^Second point or <exit>:/, 'copies until Enter');
  await page.keyboard.press('Enter'); await page.waitForTimeout(300); C = await cmdOf(page); assert.equal(C.cmd, null);
  let N = (await page.evaluate(() => window.__polecam.drwNotes())).notes; assert.equal(N.length, 2, 'two texts of yours');
  for (const n of N) { assert.equal(n.kind, 'text'); assert.deepEqual(n.lines, own, 'its words'); }
  near(N[0].at[0] - m.box[0], FR.d[0], 0.6, `the first where it was put${FR.moved ? ' (on another detail there: in the free room nearest it)' : ''} (E)`); near(N[0].at[1] - m.box[1], FR.d[1], 0.6, '(N)');
  assert.deepEqual((await mvOf(page)).undo.slice(u0), ['copy (command)'], 'one Undo step');
  assert.deepEqual((await meta(page)).mvText || {}, {}, 'the label itself as it was (drawing-only copies)');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); assert.equal((await page.evaluate(() => window.__polecam.drwNotes())).notes.length, 0, 'Undo: both gone');
  await page.keyboard.press('Control+y'); await page.waitForTimeout(300); assert.equal((await page.evaluate(() => window.__polecam.drwNotes())).notes.length, 2, 'Redo: both back');
  // the hybrid closure placed by Add Pin (drawn on pole s3): a new closure record, counted in the BOQ
  await idle(page); await page.keyboard.press('Escape');
  const q0 = await boqQty(page, 'Closure', '24C'); assert.equal(q0, 1);
  await select(page, 'clo:s3'); C = await type(page, 'cp'); assert.equal(C.cmd, 'COPY'); assert.match(last(C), /1 item to copy/);
  const FC = await page.evaluate((d) => window.__polecam.drwCopyFree(['clo:s3'], d), [0, 30]); // ((stage 32) 30 m north, or the free room nearest it)
  C = await type(page, '', 'Enter'); assert.match(C.prompt, /^Displacement/); await type(page, '0,30'); await page.waitForTimeout(400);
  let CL = await recsOf(page, 'Closure'); assert.equal(CL.length, 2, 'a new closure record');
  const c2 = CL.find((r) => r.id !== 'cl1'), c1 = CL.find((r) => r.id === 'cl1');
  assert.equal(c2.poleId, 'CL-0002', 'its own number'); assert.equal(c2.source, 'map'); assert.equal(c2.status, 'Proposed'); assert.deepEqual(c2.boq, { clo: '24C' }, 'its size'); assert.ok(!c2.photos && !c2.marks.length, 'no photo');
  near((c2.lat - c1.lat) * 110574, FC.d[1], 1, `placed 30 m north of the one copied${FC.moved ? ` (on another detail there: the free room nearest it, ${FC.d})` : ''}`);
  assert.equal(await boqQty(page, 'Closure', '24C'), 2, 'in the BOQ');
  // the handhole placed by Add Pin
  await idle(page); await page.keyboard.press('Escape'); await select(page, 'pole:hh1'); await type(page, 'copy'); await type(page, '', 'Enter'); await type(page, '-12,8'); await page.waitForTimeout(400);
  const HH = await recsOf(page, 'Handhole'); assert.equal(HH.length, 2); assert.equal(HH.find((r) => r.id !== 'hh1').poleId, 'HH-0002');
  // a surveyed pole: not copied, said why
  await idle(page); await page.keyboard.press('Escape'); const nP = (await recsOf(page, 'Pole')).length;
  await select(page, 'pole:s5'); C = await type(page, 'co'); assert.equal(C.cmd, null, 'nothing to do'); assert.match(last(C), /Not copied: CC-9005 is a surveyed pole/);
  assert.equal((await recsOf(page, 'Pole')).length, nP, 'no pole made');
  // Undo: the handhole, then the closure
  await page.keyboard.press('Escape'); await page.keyboard.press('Control+z'); await page.waitForTimeout(800); assert.equal((await recsOf(page, 'Handhole')).length, 1, 'Undo: the handhole copied gone');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(800); assert.equal((await recsOf(page, 'Closure')).length, 1, 'Undo: the closure copied gone');
  assert.equal(await boqQty(page, 'Closure', '24C'), 1);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('MOVE (what to select asked; a displacement typed), Space repeating it, Esc cancelling; ROTATE 30° and SCALE 1.5 typed; one Undo step each', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await editOn(page);
  const n0 = await full(page, 'num:s5'), u0 = (await mvOf(page)).undo.length;
  let C = await type(page, 'm'); assert.equal(C.cmd, 'MOVE'); assert.equal(C.prompt, 'Select objects:', 'nothing selected: asked');
  const n = await see(page, 'num:s5'); await page.mouse.click(n.x, n.y); await page.waitForTimeout(150); C = await cmdOf(page); assert.deepEqual(C.sel, ['num:s5']); assert.deepEqual((await mvOf(page)).sels, ['num:s5'], 'shown selected');
  C = await type(page, '', 'Enter'); assert.match(C.prompt, /^Base point/);
  C = await type(page, 'd'); assert.match(C.prompt, /^Displacement/, 'the option by its first letter');
  await type(page, '5,3'); await idle(page);
  let n1 = await full(page, 'num:s5'); near(n1.box[0] - n0.box[0], 5, 0.05, 'moved 5 m east'); near(n1.box[1] - n0.box[1], 3, 0.05, '3 m north');
  assert.ok(((await meta(page)).numPin || {}).s5, 'kept as a drag keeps it');
  // Space: MOVE again, on what is selected; Esc cancels
  await page.mouse.move(n.x + 200, n.y); await page.keyboard.press(' '); await page.waitForTimeout(150); C = await cmdOf(page); assert.equal(C.cmd, 'MOVE', 'Space: the last command again'); assert.match(C.prompt, /^Base point/, 'on what is selected');
  await page.keyboard.press('Escape'); await page.waitForTimeout(100); C = await cmdOf(page); assert.equal(C.cmd, null); assert.equal(last(C), '*Cancel*');
  // ROTATE: Enter (each about its own middle), 30
  await page.keyboard.press('Escape'); const l6 = await select(page, 'lbl:s6'), a6 = (await full(page, 'lbl:s6')).box[4];
  C = await type(page, 'ro'); assert.match(C.prompt, /^Base point or <each about its own middle>/); C = await type(page, '', 'Enter'); assert.match(C.prompt, /^Rotation angle/);
  await type(page, '30'); await page.waitForTimeout(300);
  const L6 = ((await meta(page)).lblPin || {}).s6; assert.ok(Array.isArray(L6) && L6.length > 2, JSON.stringify(L6)); near(angD(L6[2], a6 + 30), 0, 0.05, 'turned 30° (counter-clockwise)');
  // SCALE: Enter, 1.5
  await page.keyboard.press('Escape'); await select(page, 'lbl:s5'); await type(page, 'sc'); C = await type(page, '', 'Enter'); assert.match(C.prompt, /^Scale factor or \[Reference\]/);
  await type(page, '1.5'); await page.waitForTimeout(300); assert.equal(((await meta(page)).mvStyle || {})['lbl:s5'].h, 1.5, 'its text 1.5 times');
  assert.deepEqual((await mvOf(page)).undo.slice(u0), ['move (command)', 'rotate (command)', 'scale (command)'], 'one Undo step each');
  await page.keyboard.press('Escape'); await page.keyboard.press('Control+z'); await page.waitForTimeout(300); assert.ok(!((await meta(page)).mvStyle || {})['lbl:s5'], 'Undo: the size back');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); assert.ok(!((await meta(page)).lblPin || {}).s6, 'Undo: the turn back');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(300); assert.ok(!((await meta(page)).numPin || {}).s5, 'Undo: the move back');
  void l6; assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone: the Command button opens the list (no typing); MOVE picked: Edit on, its questions in the bar with Done and its options as buttons; taps answer; ✕ cancels', async () => {
  const { ctx, page, errors } = await open({});
  await drawing(page);
  for (let i = 0; i < 40 && (await page.evaluate(() => document.getElementById('drawCmd').hidden)); i++) await page.waitForTimeout(150);
  const b = await page.evaluate(() => { const r = document.getElementById('drawCmd').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
  assert.ok(b.w >= 44 && b.h >= 44, `a finger's size: ${JSON.stringify(b)}`);
  await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(200); let C = await cmdOf(page); assert.equal(C.sheet, true, 'the list'); assert.equal(C.tip, false);
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('gecmd-q')), false, 'no keyboard pushed up');
  await shot(page, 'cmd-phone-list.png');
  const it = await page.evaluate(() => { const r = document.querySelector('.gecmd-sheet [data-n="MOVE"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }); assert.ok(it.h >= 44);
  await page.touchscreen.tap(it.x, it.y); await page.waitForTimeout(250); C = await cmdOf(page);
  assert.equal(C.cmd, 'MOVE'); assert.equal(C.prompt, 'Select objects:'); assert.equal((await page.evaluate(() => window.__polecam.drwMode())).mode, 'edit', 'Edit on');
  const n0 = await full(page, 'num:s5'), n = await see(page, 'num:s5'); await page.touchscreen.tap(n.x, n.y); await page.waitForTimeout(250); C = await cmdOf(page); assert.deepEqual(C.sel, ['num:s5'], 'a tap selects');
  const btn = (k) => page.evaluate((x) => { const B = [...document.querySelectorAll('#drawWrap .gecmd-bar button')].find((q) => q.textContent.trim().startsWith(x)); if (!B) return null; const r = B.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, t: B.textContent }; }, k);
  let D = await btn('Done'); assert.ok(D && D.h >= 40, JSON.stringify(D)); assert.equal(D.t, 'Done (1)'); await shot(page, 'cmd-phone-select.png'); await page.touchscreen.tap(D.x, D.y); await page.waitForTimeout(200);
  C = await cmdOf(page); assert.match(C.prompt, /^Base point/); D = await btn('Displacement'); assert.ok(D, 'the option as a button'); await page.touchscreen.tap(D.x, D.y); await page.waitForTimeout(200);
  C = await cmdOf(page); assert.match(C.prompt, /^Displacement/); await page.fill('#drawWrap .gecmd-in', '0,10'); D = await btn('Enter'); await page.touchscreen.tap(D.x, D.y); await idle(page);
  const n1 = await full(page, 'num:s5'); near(n1.box[1] - n0.box[1], 10, 0.05, 'moved 10 m north'); near(n1.box[0] - n0.box[0], 0, 0.05, 'not east');
  // ✕ cancels
  await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(150); const r2 = await page.evaluate(() => { const r = document.querySelector('.gecmd-sheet [data-n="ROTATE"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.touchscreen.tap(r2.x, r2.y); await page.waitForTimeout(200); assert.equal((await cmdOf(page)).cmd, 'ROTATE'); D = await page.evaluate(() => { const r = document.querySelector('#drawWrap .gecmd-bar [data-k="esc"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.touchscreen.tap(D.x, D.y); await page.waitForTimeout(150); C = await cmdOf(page); assert.equal(C.cmd, null); assert.equal(C.bar, false);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no page sideways');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** The CEF editor in its stand-in host: { ctx, page, fr (its frame), errors }. */
async function cefOpen(vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: !!vp.touch, isMobile: !!vp.touch }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '__host.html');
  let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(100); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
  await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready(), null, { timeout: 30000 });
  return { ctx, page, fr, errors };
}
/** An element's place on the page (the top view), and the element. */
async function elAt(page, fr, id) { const fb = await (await page.$('iframe')).boundingBox(); const q = await fr.evaluate((x) => { const e = ROOT.els.find((k) => k.id === x); const m = SVG.top.getScreenCTM(); const p = new DOMPoint(e.x, -e.y).matrixTransform(m); return { x: p.x, y: p.y, e: JSON.parse(JSON.stringify(e)) }; }, id); return { x: fb.x + q.x, y: fb.y + q.y, e: q.e }; }
const cefCmd = (fr) => fr.evaluate(() => CEF.cmd());

test('the CEF editor: the same line; COPY an element (a typed displacement), MOVE one (a click, then a point typed from it), ROTATE, ERASE; one Undo step each; Redo; a phone: its Command button opens the list', async () => {
  let { ctx, page, fr, errors } = await cefOpen({ width: 1280, height: 900 });
  const id = await fr.evaluate(() => { setView('top'); return ROOT.els.find((q) => q.t === 'odc').id; }); await page.waitForTimeout(300);
  const n0 = await fr.evaluate(() => ROOT.els.length), h0 = await fr.evaluate(() => hist.length);
  let A = await elAt(page, fr, id); await page.mouse.click(A.x, A.y); await page.waitForTimeout(200); assert.deepEqual(await fr.evaluate(() => sel), { k: 'el', id });
  await page.mouse.move(A.x + 40, A.y + 30); await page.keyboard.type('co'); await page.waitForTimeout(150); let C = await cefCmd(fr);
  assert.equal(C.open, true); assert.equal(C.list[0], 'COPY', `COPY first: ${C.list}`); await shot(page, 'cmd-cef-list.png');
  await page.keyboard.press('Enter'); await page.waitForTimeout(100); C = await cefCmd(fr); assert.equal(C.cmd, 'COPY'); assert.deepEqual(C.sel, [`el:${id}`]);
  // (stage 32) a copy never lands on another item: 2 m to the right, or (the pad's other ODC is there) the free room nearest it
  const FR = await fr.evaluate((x) => cefFree([`el:${x}`], [2, 0]), id);
  await page.keyboard.press('Enter'); await page.keyboard.type('2,0'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  const after = await fr.evaluate((x) => ({ n: ROOT.els.length, h: hist.length, c: ROOT.els.filter((q) => q.t === 'odc' && q.id !== x).map((q) => [q.x, q.y]) }), id);
  assert.equal(after.n, n0 + 1, 'a copy'); assert.ok(after.c.some(([x, y]) => Math.abs(x - (A.e.x + FR.d[0])) < 0.011 && Math.abs(y - (A.e.y + FR.d[1])) < 0.011), `2 m to the right${FR.moved ? ` (taken: the free room nearest it, ${FR.d})` : ''}: ${JSON.stringify(after.c)} from ${A.e.x}, ${A.e.y}`); assert.equal(after.h, h0 + 1, 'one Undo step');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); assert.equal(await fr.evaluate(() => ROOT.els.length), n0, 'Undo: the copy gone');
  await page.keyboard.press('Control+y'); await page.waitForTimeout(200); assert.equal(await fr.evaluate(() => ROOT.els.length), n0 + 1, 'Redo: back');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200);
  // MOVE: picked first, a click for the base point, the second point typed from it
  A = await elAt(page, fr, id); await page.mouse.click(A.x, A.y); await page.waitForTimeout(150); await page.keyboard.type('m'); await page.keyboard.press('Enter'); await page.waitForTimeout(100);
  await page.mouse.click(A.x, A.y); await page.waitForTimeout(100); C = await cefCmd(fr); assert.match(C.prompt, /^Second point/);
  await page.mouse.move(A.x + 80, A.y); await page.keyboard.type('1.5'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  let e1 = (await elAt(page, fr, id)).e; assert.ok(Math.abs(e1.x - (A.e.x + 1.5)) < 0.011 && Math.abs(e1.y - A.e.y) < 0.011, `1.5 m towards the pointer: ${e1.x}, ${e1.y} from ${A.e.x}, ${A.e.y}`);
  // ROTATE 90 (Enter: about its own middle)
  await page.keyboard.type('ro'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.type('90'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  e1 = (await elAt(page, fr, id)).e; assert.equal(((+e1.rot || 0) - (+A.e.rot || 0) + 360) % 360, 90, 'turned 90°');
  // ERASE, Undo
  const h1 = await fr.evaluate(() => hist.length); await page.keyboard.type('e'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  assert.equal(await fr.evaluate((x) => ROOT.els.some((q) => q.id === x), id), false, 'erased'); assert.equal(await fr.evaluate(() => hist.length), h1 + 1, 'one Undo step');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(200); assert.equal(await fr.evaluate((x) => ROOT.els.some((q) => q.id === x), id), true, 'Undo: back');
  assert.deepEqual(errors, []); await ctx.close();
  // a phone: the round Command button, the list
  ({ ctx, page, fr, errors } = await cefOpen({ width: 412, height: 915, touch: true }));
  const b = await fr.evaluate(() => { const B = document.getElementById('bCmd'), r = B.getBoundingClientRect(); return { inFab: !!B.closest('.fab'), w: r.width, h: r.height, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  assert.ok(b.inFab && b.w >= 44 && b.h >= 44, JSON.stringify(b)); const fb = await (await page.$('iframe')).boundingBox();
  await page.touchscreen.tap(fb.x + b.x, fb.y + b.y); await page.waitForTimeout(200); C = await cefCmd(fr); assert.equal(C.sheet, true);
  for (const k of ['COPY', 'MOVE', 'ROTATE', 'ERASE', 'HIDE', 'SHOW', 'UNDO', 'REDO', 'ZOOM', 'PAN', 'DIST', 'ID', 'ROUTE', 'LADDER', 'CONDUIT', 'EXPORT']) assert.ok(C.sheetList.includes(k), `${k}: ${C.sheetList}`);
  await shot(page, 'cmd-cef-phone-list.png');
  assert.deepEqual(errors, []); await ctx.close();
});
