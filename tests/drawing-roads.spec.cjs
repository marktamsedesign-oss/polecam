/* (stage 35, item 123, roads at once) The roads are on the Drawing from its first frame, and stay through the edits. Run: node --test tests/drawing-roads.spec.cjs
   (or python3 tests/run_all.py --only drawing-roads). The owner (on beta 7.41): "double check drawing on the roads why it is not shown for a couple of seconds.
   this is important." The plan (and so its roads) was kept only while the app was open: at each start of the app the Drawing showed its own drawing, without
   roads, until the plan's worker had made the plan (about 2 s on a phone). The app (a phone, 390 x 844; a computer, 1280 x 900), a made-up As-Plan project
   (eight poles, a closure on one) on the made-up template with the plan's blocks, OpenStreetMap answered by a made-up street (MADE-UP ST), the plan's worker
   made slow on purpose (3 s) after the app starts again, so a plan being made would come late:
   - The plan made once (its roads got and kept): kept on the phone. The app started again, the Drawing opened: its first frame is the plan, with the street;
     never "Making the plan preview…"; the plan kept is not made again (nothing changed, the same day). A colour changed on it: every frame the plan, the plan
     made behind it kept in its place.
   - No plan kept on the phone (another project's, say): the Drawing's own drawing first, with the roads kept with the project under it from its first frame;
     the plan when it comes, with the street. Edit route: the Drawing's own drawing, the roads under it.
   - Edits with the worker slow (a colour, Undo, a pole moved, zoomed): every frame until the plan made behind them comes is the plan, with the street.
   No page errors. Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..', 'app');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null; // (screenshots for a person to look at: SHOTS_DIR=folder)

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

const NAME = 'DEMO ROADS TEST', T0 = '2026-11-01T08:00:00.000Z', STREET = 'MADE-UP ST';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0, LO0 + i * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, STREET, 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.0006]])] };

/** The app with the made-up project and template (o.desk: a computer, else a 390 px phone). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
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
  await start(page);
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  return { ctx, page, errors };
}
/** The app started (again): its records read, the plan kept on the phone read, every frame of the Drawing watched (frames()). */
async function start(page, reload) {
  if (reload) await page.reload(); else await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('drawBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.waitForFunction(() => !window.__polecam.planShown || window.__polecam.planShown() !== 'not read', null, { timeout: 10000 }); // (the plan kept on the phone read)
  await page.evaluate(() => { // each frame of the Drawing's canvas: its background starts one; the plan's own transform (y up) marks the plan drawn in it; the roads drawn under the Drawing's own drawing counted
    if (window.__frames) return; window.__frames = [];
    const P = CanvasRenderingContext2D.prototype, fr = P.fillRect, st = P.setTransform, sk = P.stroke, mine = (g) => g.canvas && g.canvas.id === 'drawCanvas';
    P.fillRect = function (x, y, w, h) { if (mine(this) && x === 0 && y === 0 && w === this.canvas.width && h === this.canvas.height) window.__frames.push({ plan: false, under: 0 }); return fr.apply(this, arguments); };
    P.setTransform = function (a, b, c, d) { if (mine(this) && arguments.length >= 6 && a > 0 && b === 0 && c === 0 && d < 0) { const F = window.__frames[window.__frames.length - 1]; if (F) F.plan = true; } return st.apply(this, arguments); };
    P.stroke = function () { if (mine(this) && String(this.strokeStyle).toLowerCase() === '#d5dae0') { const F = window.__frames[window.__frames.length - 1]; if (F) F.under++; } return sk.apply(this, arguments); };
  });
}
const frames = (page) => page.evaluate(() => window.__frames.splice(0));
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const listOf = (page) => page.evaluate(() => window.__polecam.drwPlanList());
const streetIn = (L) => !!L && L.texts.some((t) => t[0] === STREET);
/** The plan's worker made slow (ms; 0: as it is): each plan it is asked for, sent to it that much later. */
const slow = (page, ms) => page.evaluate((d) => { if (!window.__slowOn) { window.__slowOn = true; const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, t) { if (window.__slow > 0 && m && m.only === 'plan') { setTimeout(() => real.call(this, m, t), window.__slow); return; } return real.call(this, m, t); }; } window.__slow = d; }, ms);
/** What is said beside Regenerate, every 40 ms from now. */
const watch = (page) => page.evaluate(() => { window.__said = []; clearInterval(window.__sayT); window.__sayT = setInterval(() => window.__said.push(document.getElementById('drawRegenT').textContent), 40); });
const said = (page) => page.evaluate(() => { clearInterval(window.__sayT); return [...new Set(window.__said)]; });
async function drawing(page) {
  await closeAll(page); await frames(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(150);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); const b = document.getElementById('mxClose'); if (b && !document.getElementById('drawWhatBox').hidden) b.click(); });
}
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && !s.pending && (!when || when(s))) return s; }
  throw new Error(`no plan shown: ${JSON.stringify(s && { on: s.on, busy: s.busy, say: s.say })}`);
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };

test('The app started again: the Drawing opens with the plan kept on the phone, its roads in its first frame; no plan kept: the roads kept under the Drawing\'s own drawing from its first frame, and in Edit route', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); let P = await shown(page);
  assert.ok(streetIn(await listOf(page)), `the plan made has the street (its roads got and kept): ${JSON.stringify((await listOf(page)).texts.map((t) => t[0]).slice(0, 12))}`);
  const kept = () => page.evaluate(() => (window.__polecam.planShown ? window.__polecam.planShown() : null));
  for (let i = 0; i < 40 && !(await kept()); i++) await page.waitForTimeout(250); // (kept a moment after it is made)
  // the app started again, the plan's worker slow: the Drawing's first frame is the plan kept, with the street
  await start(page, true); await slow(page, 3000); await watch(page);
  await drawing(page); await page.waitForTimeout(600);
  let F = await frames(page); P = await pl(page);
  assert.ok(F.length > 0, 'the Drawing drawn'); assert.ok(F[0].plan, `its first frame is the plan (with its roads), not the Drawing's own drawing without them: ${JSON.stringify(F.slice(0, 4))}`);
  assert.ok(F.every((f) => f.plan), 'every frame since: the plan'); assert.ok(P.on && P.kept, `the plan kept, shown: ${JSON.stringify({ on: P.on, kept: P.kept })}`);
  assert.ok(streetIn(await listOf(page)), 'with the street'); await shot(page, 'roads-1-started-again.png');
  const K = await kept(); assert.ok(K && K.proj === NAME, `the plan kept on the phone is this project's: ${JSON.stringify(K)}`);
  P = await shown(page); assert.equal(P.builds, 0, 'nothing changed, the same day: not made again'); assert.ok((await said(page)).every((x) => !/^Making/.test(x)), 'never "Making the plan preview…"');
  // an edit on the plan kept (a colour): drawn on it at once, the plan made behind it; every frame the plan; then kept on the phone in its place
  await editOn(page); await frames(page);
  await page.evaluate(() => { window.__polecam.drwTest.sel(['lbl:s3']); window.__polecam.drwTest.act('pal', '1'); }); await page.waitForTimeout(300);
  P = await pl(page); assert.ok(P.busy || P.pending, 'the plan made behind the edit');
  P = await shown(page); F = await frames(page);
  assert.ok(F.length >= 2 && F.every((f) => f.plan), `every frame of the edit on the plan kept: the plan: ${JSON.stringify(F)}`); assert.ok(streetIn(await listOf(page)), 'the plan made: with the street');
  for (let i = 0; i < 40 && (await kept()).made === K.made; i++) await page.waitForTimeout(250);
  assert.notEqual((await kept()).made, K.made, 'the plan made after the edit kept in its place');
  // no plan kept on the phone (another project's, say): the Drawing's own drawing first, the roads kept with the project under it from its first frame
  await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').delete('~planshown'); tx.oncomplete = () => { d.close(); res(); }; }; }));
  await start(page, true); assert.equal(await kept(), null, 'no plan kept'); await slow(page, 3000);
  await drawing(page); await page.waitForTimeout(500);
  F = await frames(page); P = await pl(page);
  assert.ok(F.length > 0 && !F[0].plan, `the plan not there yet: ${JSON.stringify(F.slice(0, 3))}`); assert.ok(P.busy && !P.on, 'being made');
  assert.ok(F.every((f) => f.plan || f.under > 0), `every frame with the roads under it: ${JSON.stringify(F)}`); assert.ok(P.roadsUnder >= 1, `the roads kept drawn under it: ${P.roadsUnder}`);
  await shot(page, 'roads-2-own-drawing-with-roads.png');
  P = await shown(page); assert.ok(streetIn(await listOf(page)), 'then the plan, with the street'); F = await frames(page); assert.ok(F.length && F[F.length - 1].plan, 'the plan drawn');
  // Edit route: the Drawing's own drawing, the roads under it
  await page.click('#drawEdit'); await page.waitForTimeout(400); F = await frames(page); P = await pl(page);
  assert.ok(F.length && F.every((f) => f.plan || f.under > 0) && !F[F.length - 1].plan, `Edit route: the Drawing's own drawing, the roads under it in every frame: ${JSON.stringify(F)}`); assert.ok(P.roadsUnder >= 1);
  await shot(page, 'roads-3-edit-route.png');
  await page.click('#drawEdit'); await page.waitForTimeout(400); F = await frames(page); assert.ok(F.length && F[F.length - 1].plan, 'Edit route off: the plan again');
  assert.deepEqual(errors, []); await ctx.close();
});

test('Edits with the plan made slowly behind them (a colour, Undo, a pole moved, zoomed): every frame is the plan, with its roads', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page); await editOn(page); assert.ok(streetIn(await listOf(page)), 'the plan has the street');
  await slow(page, 2000); await frames(page);
  const T = (a, ...b) => page.evaluate(([x, y]) => window.__polecam.drwTest[x](...y), [a, b]);
  await T('sel', ['lbl:s3']); await T('act', 'pal', '1'); await page.waitForTimeout(200);
  await page.click('#drawUndo'); await page.waitForTimeout(200);
  await T('move', ['pole:s5'], [6, 4]); await page.waitForTimeout(200);
  const r = await page.evaluate(() => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; });
  await page.mouse.move(r[0], r[1]); for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -150); await page.waitForTimeout(60); }
  let P = await pl(page); assert.ok(P.busy || P.pending, 'the plan being made behind them');
  P = await shown(page); const F = await frames(page);
  assert.ok(F.length >= 4, `drawn as they came: ${F.length} frames`); assert.deepEqual(F.filter((f) => !f.plan), [], 'never a frame without the plan (and its roads)');
  assert.ok(streetIn(await listOf(page)), 'the plan that came: with the street');
  assert.deepEqual(errors, []); await ctx.close();
});
