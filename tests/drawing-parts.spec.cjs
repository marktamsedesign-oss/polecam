/* (beta 7.22, parts) Every part of an element on its own, on the Drawing. Run: node --test tests/drawing-parts.spec.cjs (or python3 tests/run_all.py --only
   drawing-parts). The owner (1 Dec, on beta 7.21, with a picture of a handhole on the plan: "HH" in its circle, "HH-0003 / 7.103414° / 125.618081°" beside
   it): "can the HH block and Label be click separately enabling it to be edit independently? do this to all elements as well"; "is there a way that closure
   label bubble allow user to move the text separately vs the circle bubble? ... i want a free to edit all parts, labels and element of the drawing".
   The app (a computer, 1280 x 900; a phone, 390 x 844), a made-up As-Plan project (eight poles, a tower, a closure and a NAP on poles, a handhole at the end of
   a UG cable) on the made-up template with the plan's blocks:
   - A handhole's symbol, its ID and its lat / long each selected by a tap on it, named on the bar ("Handhole HH-9401", "its ID", "its lat / long"); its ID
     dragged: drawn there at once (no plan made), nothing else moved; its lat / long coloured, its ID hidden and shown, each on its own; the export the same.
   - The handhole moved (its record): its lat / long (where the plan put it) with it; its ID, placed by hand, where it was put. Back to automatic: by it again.
   - A closure's bubble: its lines dragged into the circle (the circle stays, its pointer facing them); the circle selected on its own (a tap on its ring),
     made larger (Size) and hidden on its own, its lines staying; the list of changes names each part.
   - A project edited before 7.22: what it hid or coloured on the handhole (its symbol, ID and lat / long one item then) goes to its ID and lat / long too, once.
   - (beta 7.25, tower arrow) The owner (on beta 7.24, a tower's curved arrow over the labels): "add a way to allow user to edit this arrow as well. sometimes it
     blocks data and cannot be edit..". The tower placed by hand away from its point, its arrow over a pole's details: the arrow selected alone (a tap on its
     curve), named, three handles (its tail, its tip, its bend), its tail dragged off the labels (the plan made with it: there; one Undo step), with Automatic
     Off made straight and thinner (drawn at once, no plan made), Undo; the export with them; Back to automatic; hidden on its own, its tower staying.
   - (beta 7.29, grid moved) The owner (3 Dec, on beta 7.28): "allow also the grid to be moved by the user, the grids will adjust if one box is moved". The
     map sheets' grid selected by a tap on a sheet's frame, dragged: the whole grid moved (pmeta().gridOff), the plan made again on it (its sheets, their
     names); the arrow keys nudge it; Undo / Redo; the list of changes; the export with it; with Automatic Off the plan made all the same (said);
     Back to automatic.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn, chgOf } = require('./drawing-edit.cjs'); // ((beta 7.14, View / Edit) the Drawing opens in View: Edit on to change the plan)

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

const NAME = 'DEMO PARTS TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s6: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} },
    { id: 'h1', project: NAME, element: 'Handhole', poleId: 'HH-9401', status: 'Proposed', lat: LA0 - 0.0003, lon: LO0 + 2 * DD + 0.0001, accuracy: 4.2, created: '2026-11-01T08:10:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']), ['s3', 'h1', 'U144']];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
const KEYS = ['pins', 'style', 'hide', 'gridOff']; // ((beta 7.29, grid moved) and the map sheets' grid moved
/** The app with the made-up project and the made-up template (o.desk: a computer, else a 390 px phone; o.pl: Plan style); each export's job (pins, style, hide),
 *  report and DXF kept. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, pl }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' }, ...(pl ? { plStyle: pl } : {}),
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS, pl: o.pl || null });
  if (o.meta) await page.evaluate(([n, x]) => { const S0 = JSON.parse(localStorage.getItem('polecam.settings')); S0.meta[n] = { ...S0.meta[n], ...x }; localStorage.setItem('polecam.settings', JSON.stringify(S0)); }, [NAME, o.meta]); // (a project edited before: its Drawing's edits)
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  await page.evaluate(async (K) => { // (each export's job fields, report and DXF: the builder on the page, as the export runs it)
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ job: JSON.parse(JSON.stringify(Object.fromEntries(K.filter((k) => k in job).map((k) => [k, job[k]])))), movable: JSON.parse(JSON.stringify(out.report.movable)), text: out.text }); return out; };
  }, KEYS);
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const kept = (page) => page.evaluate((x) => { const m = JSON.parse(localStorage.getItem('polecam.settings')).meta[x]; return { mvPin: m.mvPin || {}, mvStyle: m.mvStyle || {}, mvHide: m.mvHide || {} }; }, NAME);
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
const itemOf = async (page, id) => (await mvOf(page)).items.find((m) => m.id === id);
const barName = (page) => page.evaluate(() => { const N = document.getElementById('drawTbN'); return N ? [N.querySelector('b').textContent, N.querySelector('small').textContent] : null; });
async function drawing(page, look) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo, k]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, k, r.width * 0.5, r.height * 0.5); }, look || [LA0 - 0.0002, LO0 + 2 * DD, 0.25]);
}
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
const again = (page, n0) => shown(page, (x) => x.n > n0);
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
/** The Drawing moved so that an item is well on the screen; its place then. */
async function see(page, id) {
  let m = await itemOf(page, id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = await itemOf(page, id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 60 || m.x > R.l + R.w - 120 || m.y < R.t + 200 || m.y > R.t + R.h - 240) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = await itemOf(page, id); }
  return m;
}
/** Tapped where it is the first under the finger (its middle, else a place inside its box where it comes first: a circle's ring) until it is the one selected. */
async function select(page, id) {
  const m = await see(page, id); let at = [m.x, m.y];
  const first = async (x, y) => { const C = await page.evaluate(([X, Y, ms]) => window.__polecam.drwCands(X, Y, ms), [x, y, !page.__touch]); return C && C.length && C[0].id === id; };
  if (!(await first(at[0], at[1]))) for (const f of [0.92, 0.85, 0.75]) { let ok = null; for (let a = 0; a < 24 && !ok; a++) { const t = a * Math.PI / 12, x = m.x + Math.cos(t) * f * m.w / 2, y = m.y + Math.sin(t) * f * m.h / 2; if (await first(x, y)) ok = [x, y]; } if (ok) { at = ok; break; } }
  for (let k = 1; k <= 6; k++) { await tap(page, at[0], at[1]); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return { ...m, at }; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
const tbClick = (page, a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0} ${v0 || ''}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
/** An item dragged by (dx, dy) page pixels (the mouse). */
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(250); }
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);
const boxOf = async (page, id) => (await itemOf(page, id)).box;

test('a handhole\'s symbol, its ID and its lat / long: each selected, named, moved, coloured and hidden on its own; its record moved: its ID placed by hand stays where it was put', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); let P = await shown(page);
  const M = await mvOf(page), it = (id) => M.items.find((m) => m.id === id);
  for (const id of ['pole:h1', 'idt:h1', 'll:h1']) assert.ok(it(id), `${id}: an item of its own`);
  assert.deepEqual(it('pole:h1').with.filter((w) => /h1$/.test(w)).sort(), ['idt:h1', 'll:h1'], 'the handhole carries its ID and lat / long');
  // each selected by a tap on it, named on the bar
  await select(page, 'idt:h1'); assert.deepEqual(await barName(page), ['Handhole HH-9401', 'its ID']);
  await select(page, 'll:h1'); assert.deepEqual(await barName(page), ['Handhole HH-9401', 'its lat / long']);
  await page.evaluate(() => window.__polecam.drwMvTap && window.__polecam.drwMvTap('pole:h1'));
  { const m = await see(page, 'pole:h1'), [x, y] = await page.evaluate((q) => window.__polecam.drwPt(q), 'h1'); for (let k = 0; k < 6; k++) { await tap(page, x, y); await page.waitForTimeout(360); if (JSON.stringify((await mvOf(page)).sels) === '["pole:h1"]') break; } assert.deepEqual((await mvOf(page)).sels, ['pole:h1'], `its symbol (${m.x}, ${m.y})`); }
  assert.deepEqual(await barName(page), ['Handhole HH-9401', '']);
  // its ID dragged: drawn there at once (no plan made), the symbol and the lat / long where they were
  const B0 = { sym: await boxOf(page, 'pole:h1'), id: await boxOf(page, 'idt:h1'), ll: await boxOf(page, 'll:h1') }, sc = (await page.evaluate(() => window.__polecam.drwPh().sc));
  const m1 = await select(page, 'idt:h1'), made0 = (await pl(page)).made; await drag(page, m1.at[0], m1.at[1], 60, -45); await page.waitForTimeout(400);
  let K = await kept(page); assert.ok(K.mvPin['idt:h1'] && Array.isArray(K.mvPin['idt:h1'].at), `kept: its place (${JSON.stringify(K.mvPin)})`);
  P = await pl(page); assert.equal(P.made, made0 + 1, 'the plan shown with it at once (drawn on its display list)'); assert.equal(P.busy, false, 'no plan being made');
  await page.waitForTimeout(1500); assert.equal((await pl(page)).made, made0 + 1, 'nor after'); assert.ok(await page.evaluate(() => window.__polecam.LOG.all().some((x) => x.e === 'draw.move.now')), 'drawn at once (draw.move.now)');
  const B1 = { sym: await boxOf(page, 'pole:h1'), id: await boxOf(page, 'idt:h1'), ll: await boxOf(page, 'll:h1') };
  near(B1.id[0] - B0.id[0], 60 / sc, 0.3, 'its ID moved (E)'); near(B1.id[1] - B0.id[1], 45 / sc, 0.3, '(N)'); assert.deepEqual(B1.sym, B0.sym, 'its symbol where it was'); assert.deepEqual(B1.ll, B0.ll, 'its lat / long where it was');
  await shot(page, 'parts-laptop-hh-id-moved.png');
  // its lat / long coloured on its own; its ID hidden and shown on its own
  await select(page, 'll:h1'); await tbClick(page, 'color'); await page.waitForTimeout(100); await tbClick(page, 'pal', 1); await page.waitForTimeout(300);
  K = await kept(page); assert.deepEqual(K.mvStyle, { 'll:h1': { color: 1 } }, 'only its lat / long');
  await select(page, 'idt:h1'); await tbClick(page, 'hide'); await page.waitForTimeout(300); assert.deepEqual(Object.keys((await kept(page)).mvHide), ['idt:h1'], 'only its ID hidden');
  await page.click('#drawUndo'); await page.waitForTimeout(400); assert.deepEqual(Object.keys((await kept(page)).mvHide), [], 'Undo: shown again');
  // the export: its ID where it was put, its lat / long red, its symbol where the plan puts it
  const e1 = await exportPlan(page); assert.deepEqual(e1.job.pins['idt:h1'].at, K.mvPin['idt:h1'].at, 'the export: its ID\'s place'); assert.deepEqual(e1.job.style, { 'll:h1': { color: 1 } });
  { const x = e1.movable.find((m) => m.id === 'idt:h1'); near(x.box[0], B1.id[0], 0.05, 'the export draws it where the preview did (E)'); near(x.box[1], B1.id[1], 0.05, '(N)'); assert.equal(x.how, 'by hand'); assert.equal(x.placed, true); }
  // the handhole moved (its record): its lat / long (the plan's) with it, its ID (placed by hand) where it was put
  await drawing(page); P = await shown(page); const r0 = await recOf(page, 'h1'), b0 = { id: await boxOf(page, 'idt:h1'), ll: await boxOf(page, 'll:h1'), sym: await boxOf(page, 'pole:h1') };
  const [px, py] = await page.evaluate((q) => window.__polecam.drwPt(q), 'h1'); for (let k = 0; k < 6; k++) { await tap(page, px, py); await page.waitForTimeout(360); if (JSON.stringify((await mvOf(page)).sels) === '["pole:h1"]') break; }
  const n1 = P.n; await drag(page, px, py, 0, 50);
  for (let k = 0; k < 60; k++) { if ((await recOf(page, 'h1')).lat !== r0.lat) break; await page.waitForTimeout(100); }
  assert.ok((await recOf(page, 'h1')).lat < r0.lat, 'its record moved south');
  P = await again(page, n1); const b1 = { id: await boxOf(page, 'idt:h1'), ll: await boxOf(page, 'll:h1'), sym: await boxOf(page, 'pole:h1') };
  const dS = [b1.sym[0] - b0.sym[0], b1.sym[1] - b0.sym[1]]; assert.ok(dS[1] < -50 / sc + 3, `the handhole drawn further south: ${dS}`);
  near(Math.hypot(b1.ll[0] - b1.sym[0], b1.ll[1] - b1.sym[1]), Math.hypot(b0.ll[0] - b0.sym[0], b0.ll[1] - b0.sym[1]), 1, 'its lat / long with it, as near (the plan turns it with its block along the cable)'); near(b1.ll[1] - b0.ll[1], dS[1], 1, '(N)');
  near(b1.id[0], b0.id[0], 0.05, 'its ID where it was put (E)'); near(b1.id[1], b0.id[1], 0.05, '(N)');
  // Back to automatic on its ID: by its handhole again
  await select(page, 'idt:h1'); const n2 = (await pl(page)).n; await tbClick(page, 'auto'); await page.waitForTimeout(300); assert.ok(!(await kept(page)).mvPin['idt:h1'], 'its place let go');
  await again(page, n2); const b2 = await boxOf(page, 'idt:h1'); assert.ok(Math.hypot(b2[0] - b1.sym[0], b2[1] - b1.sym[1]) < Math.hypot(b1.id[0] - b1.sym[0], b1.id[1] - b1.sym[1]), 'by its handhole again');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a closure\'s bubble: its lines moved into the circle, the circle selected, sized and hidden on its own; the list of changes names each part (a phone)', async () => {
  const { ctx, page, errors } = await open({ pl: { clo: { style: 'bubble' } } });
  await drawing(page, [LA0, LO0 + DD, 0.3]); let P = await shown(page);
  assert.ok(await itemOf(page, 'clobub:s2') && await itemOf(page, 'clolbl:s2'), 'its circle and its lines: two items');
  // its lines dragged into its circle (a finger: selected, then dragged): the circle where it was
  const c0 = await boxOf(page, 'clobub:s2'), L0 = await select(page, 'clolbl:s2'); assert.deepEqual(await barName(page), ['Closure label', 'pole CC-9002'], 'named');
  const C = await itemOf(page, 'clobub:s2'), d = [C.x - L0.x, C.y - L0.y], n0 = P.n;
  await drag(page, L0.at[0], L0.at[1], d[0], d[1]); // (selected, then dragged)
  await page.waitForTimeout(500); let K = await kept(page); assert.ok(K.mvPin['clolbl:s2'] && K.mvPin['clolbl:s2'].at, `its lines' place kept: ${JSON.stringify(K.mvPin)}`);
  P = await again(page, n0); const c1 = await boxOf(page, 'clobub:s2'), l1 = await boxOf(page, 'clolbl:s2');
  near(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), 0, 1.5, 'the circle where it was (its pointer turned to its lines)'); assert.ok(Math.hypot(l1[0] - c0[0], l1[1] - c0[1]) < c0[2] / 2, 'its lines inside it');
  // the circle selected on its own (a tap on its ring), made larger, then hidden: its lines stay
  await select(page, 'clobub:s2'); assert.deepEqual(await barName(page), ['Pole CC-9002', 'its closure\'s bubble']); const n1 = (await pl(page)).n; await tbClick(page, 's+'); await page.waitForTimeout(300);
  K = await kept(page); assert.deepEqual(K.mvStyle['clobub:s2'], { scale: 1.25 }, 'its size, its own'); assert.ok(!K.mvStyle['clolbl:s2'], 'not its lines\'');
  P = await again(page, n1); const c2 = await boxOf(page, 'clobub:s2'); assert.ok(c2[3] > c1[3] * 1.15, `larger: ${c1[3]} → ${c2[3]}`);
  await select(page, 'clobub:s2'); await shot(page, 'parts-phone-bubble.png');
  await tbClick(page, 'hide'); await page.waitForTimeout(300); assert.deepEqual(Object.keys((await kept(page)).mvHide), ['clobub:s2'], 'only its circle hidden');
  assert.ok((await itemOf(page, 'clolbl:s2')), 'its lines still there');
  // the list of changes: each part by name
  await page.click('#drawChg'); await page.waitForTimeout(300); const L = await chgOf(page), txt = JSON.stringify(L.list || L);
  assert.match(txt, /bubble/i, `the circle in the list: ${txt}`); assert.match(txt, /Closure label|closure label/, 'its lines in it');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a project edited before 7.22: what it hid or coloured on the handhole (one item then) goes to its ID and lat / long too, once', async () => {
  const { ctx, page, errors } = await open({ desk: true, meta: { mvStyle: { 'pole:h1': { color: 3, scale: 1.5 } }, mvHide: { 'sitelbl:t1': true } } });
  await drawing(page); let P = await shown(page);
  for (let k = 0; k < 40 && !(await kept(page)).mvStyle['idt:h1']; k++) await page.waitForTimeout(150);
  const K = await kept(page); assert.deepEqual(K.mvStyle, { 'pole:h1': { color: 3, scale: 1.5 }, 'idt:h1': { color: 3 }, 'll:h1': { color: 3 } }, 'its colour (not its size) to its ID and lat / long');
  assert.deepEqual(Object.keys(K.mvHide).sort(), ['ll:t1', 'sitelbl:t1'], 'the tower\'s details hidden with their lat / long');
  assert.equal(await page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n].parts, NAME), 1, 'looked at once');
  P = await shown(page, (x) => x.n >= 1 && !x.busy); const e = await exportPlan(page); assert.deepEqual(e.job.style['idt:h1'], { color: 3 }); assert.deepEqual(e.job.hide.sort(), ['ll:t1', 'sitelbl:t1']);
  // coloured since: its symbol alone (not carried over again)
  await drawing(page); await shown(page); const [px, py] = await page.evaluate((q) => window.__polecam.drwPt(q), 'h1');
  for (let k = 0; k < 6; k++) { await tap(page, px, py); await page.waitForTimeout(360); if (JSON.stringify((await mvOf(page)).sels) === '["pole:h1"]') break; }
  await tbClick(page, 'color'); await page.waitForTimeout(100); await tbClick(page, 'pal', 5); await page.waitForTimeout(300);
  const K2 = await kept(page); assert.deepEqual([K2.mvStyle['pole:h1'].color, K2.mvStyle['idt:h1'], K2.mvStyle['ll:h1']], [5, { color: 3 }, { color: 3 }], 'its symbol alone');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a tower\'s arrow (beta 7.25): selected alone, its tail dragged off the labels, made straight and thinner (Automatic Off: at once), Undo, the export, Back to automatic, hidden', async () => {
  const { ctx, page, errors } = await open({ desk: true, meta: { mvPin: { 'site:t1': { at: [60, 40] } } } }); // (the tower placed by hand up the street: its arrow back to its point over a pole's details)
  await drawing(page, [LA0, LO0, 0.35]); await page.evaluate(() => { const b = document.getElementById('mxClose'); if (b && !document.getElementById('drawWhatBox').hidden) b.click(); }); let P = await shown(page);
  let a = await itemOf(page, 'tarr:t1'); assert.ok(a, 'its arrow: an item of its own'); assert.equal(a.kind, 'towerarrow'); assert.ok(!(await itemOf(page, 'site:t1')).with.includes('tarr:t1'), 'not carried with its tower');
  assert.match(a.name, /^Arrow from the tower to DEMO SITE MIN9001/); assert.deepEqual(a.arrow.set, { from: false, to: false, bend: false });
  // selected alone by a tap on its curve (not where a label is over it)
  let at = null; for (const k of [4, 5, 3, 6, 7, 2, 8]) { const [x, y] = a.arrow.page[k], C = await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y, true), [x, y]); if (C && C.length && C[0].id === 'tarr:t1') { at = [x, y]; break; } }
  assert.ok(at, 'taken on its curve'); for (let k = 0; k < 6; k++) { await tap(page, at[0], at[1]); await page.waitForTimeout(360); if (JSON.stringify((await mvOf(page)).sels) === '["tarr:t1"]') break; }
  assert.deepEqual((await mvOf(page)).sels, ['tarr:t1'], 'selected'); assert.deepEqual(await barName(page), ['Site DEMO SITE MIN9001', 'its arrow']);
  let M = await mvOf(page); assert.deepEqual(M.hdl.map((h) => h.kind), ['atail', 'atip', 'abend'], 'its tail, its tip, its bend'); assert.equal(M.frame, null, 'no box round it: its curve lit');
  const T = await page.evaluate(() => window.__polecam.drwTb()), vis = (k) => T.tools.some((t) => t.a === k && !t.hidden);
  assert.ok(vis('color') && vis('s-') && vis('hide') && !vis('rot+') && !vis('h-'), `its colour, its width, Hide (${T.tools.filter((t) => !t.hidden).map((t) => t.a)})`);
  assert.equal(await page.evaluate(() => (document.querySelector('#drawTbMain .drwtbpair[data-k="ssz"] > i') || {}).textContent || null), 'Width', 'its Size: its width');
  await shot(page, 'arrow-selected-handles.png');
  // its tail dragged up above its point, off the pole's details (Automatic On: the plan made with it)
  const H = (k) => M.hdl.find((h) => h.kind === k), tip = H('atip'), sc = (await page.evaluate(() => window.__polecam.drwPh().sc)), n0 = P.n, to = [tip.x - 14, tip.y - 150];
  await drag(page, H('atail').x, H('atail').y, to[0] - H('atail').x, to[1] - H('atail').y); await page.waitForTimeout(300);
  let K = await kept(page); assert.ok(K.mvPin['tarr:t1'] && Array.isArray(K.mvPin['tarr:t1'].from), `its tail kept: ${JSON.stringify(K.mvPin)}`); assert.deepEqual(Object.keys(K.mvPin['tarr:t1']), ['from']);
  near(K.mvPin['tarr:t1'].from[0], -14 / sc, 0.5, 'from its point (E)'); near(K.mvPin['tarr:t1'].from[1], 150 / sc, 0.5, '(N)'); assert.deepEqual(K.mvPin['site:t1'], { at: [60, 40] }, 'its tower where it was');
  assert.equal((await mvOf(page)).undo.slice(-1)[0], 'arrow\'s tail moved', 'one Undo step');
  P = await again(page, n0); a = await itemOf(page, 'tarr:t1'); assert.deepEqual(a.arrow.set, { from: true, to: false, bend: false }); near(a.arrow.from[0] - a.arrow.pt[0], K.mvPin['tarr:t1'].from[0], 0.01, 'drawn from there (E)'); near(a.arrow.from[1] - a.arrow.pt[1], K.mvPin['tarr:t1'].from[1], 0.01, '(N)');
  assert.deepEqual(a.arrow.to, a.arrow.pt, 'its tip at its point');
  // Automatic Off: its bend dragged onto the line from its tail to its tip (straight), then thinner: drawn at once, no plan made
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, false, 'Off');
  M = await mvOf(page); if (!M.hdl.length) { for (let k = 0; k < 6 && JSON.stringify((await mvOf(page)).sels) !== '["tarr:t1"]'; k++) { const q = (await itemOf(page, 'tarr:t1')).arrow.page[5]; await tap(page, q[0], q[1]); await page.waitForTimeout(360); } M = await mvOf(page); }
  const b0 = (await pl(page)).builds, o0 = (await pl(page)).offLocal, bh = H('abend') ? M.hdl.find((h) => h.kind === 'abend') : null, ta = M.hdl.find((h) => h.kind === 'atail'), tp = M.hdl.find((h) => h.kind === 'atip');
  await drag(page, bh.x, bh.y, (ta.x + tp.x) / 2 - bh.x, (ta.y + tp.y) / 2 - bh.y); await page.waitForTimeout(300);
  K = await kept(page); assert.equal(K.mvPin['tarr:t1'].bend, 0, `straight: ${JSON.stringify(K.mvPin['tarr:t1'])}`); P = await pl(page); assert.ok(P.offLocal > o0 && P.offMade === 0, `drawn at once (${P.offLocal - o0}, made ${P.offMade})`);
  a = await itemOf(page, 'tarr:t1'); assert.equal(a.arrow.bend, 0); assert.ok(a.arrow.page.every((q) => Math.abs((q[0] - a.arrow.page[0][0]) * (a.arrow.page[20][1] - a.arrow.page[0][1]) - (q[1] - a.arrow.page[0][1]) * (a.arrow.page[20][0] - a.arrow.page[0][0])) / Math.hypot(a.arrow.page[20][0] - a.arrow.page[0][0], a.arrow.page[20][1] - a.arrow.page[0][1]) < 1), 'a straight arrow');
  const o1 = (await pl(page)).offLocal; await tbClick(page, 's-'); await page.waitForTimeout(300); K = await kept(page); assert.deepEqual(K.mvStyle['tarr:t1'], { scale: 0.9 }, 'thinner'); P = await pl(page); assert.ok(P.offLocal > o1 && P.offMade === 0, 'drawn at once');
  await page.waitForTimeout(1000); assert.equal((await pl(page)).builds, b0, 'no plan made for them');
  await tap(page, 120, 300); await page.waitForTimeout(400); await shot(page, 'arrow-moved-off-labels.png');
  await page.click('#drawUndo'); await page.waitForTimeout(400); assert.ok(!(await kept(page)).mvStyle['tarr:t1'], 'Undo: its width as the plan draws it');
  // the export: its tail and its bend; the plan made with them is the plan shown
  const e = await exportPlan(page), x = e.movable.find((m) => m.id === 'tarr:t1'); assert.deepEqual(e.job.pins['tarr:t1'], { from: K.mvPin['tarr:t1'].from, bend: 0 }); assert.deepEqual(x.arrow.set, { from: true, to: false, bend: true });
  near(x.arrow.from[0], a.arrow.from[0], 0.01, 'the export draws it where the preview did (E)'); near(x.arrow.from[1], a.arrow.from[1], 0.01, '(N)');
  // Back to automatic: where the plan puts it; then hidden on its own (its tower stays)
  await drawing(page, [LA0, LO0, 0.35]); P = await shown(page); a = await itemOf(page, 'tarr:t1');
  for (let k = 0; k < 6 && JSON.stringify((await mvOf(page)).sels) !== '["tarr:t1"]'; k++) { const q = a.arrow.page[10]; await tap(page, q[0], q[1]); await page.waitForTimeout(360); }
  assert.deepEqual((await mvOf(page)).sels, ['tarr:t1']); await tbClick(page, 'auto'); await page.waitForTimeout(300); assert.ok(!(await kept(page)).mvPin['tarr:t1'], 'its tail and bend let go');
  for (let k = 0; k < 120; k++) { a = await itemOf(page, 'tarr:t1'); if (a && !a.arrow.set.from && !a.arrow.set.bend) break; await page.waitForTimeout(250); } assert.deepEqual(a.arrow.from, a.arrow.auto.from, 'by its tower again');
  for (let k = 0; k < 6 && JSON.stringify((await mvOf(page)).sels) !== '["tarr:t1"]'; k++) { const q = a.arrow.page[10]; await tap(page, q[0], q[1]); await page.waitForTimeout(360); }
  await tbClick(page, 'hide'); await page.waitForTimeout(300); assert.deepEqual(Object.keys((await kept(page)).mvHide), ['tarr:t1'], 'only its arrow hidden'); assert.ok((await itemOf(page, 'site:t1')).handles > 0, 'its tower stays');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the map sheets\' grid moved (beta 7.29): a sheet\'s frame selected and dragged, the whole grid moved, the sheets made again; nudged, Undo, the list of changes, the export, Automatic Off, Back to automatic', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page, [LA0 + 0.0004, LO0 + 1.6 * DD, 0.9]); await page.evaluate(() => { const b = document.getElementById('mxClose'); if (b && !document.getElementById('drawWhatBox').hidden) b.click(); }); let P = await shown(page);
  const goOf = () => page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n].gridOff || null, NAME), gridOf = () => page.evaluate(() => window.__polecam.drwPlan().sheets);
  const G0 = await gridOf(), cell = (G0[0].box[2] - G0[0].box[0]), grid = async () => (await mvOf(page)).items.find((m) => m.id === 'sheetgrid');
  let g = await grid(); assert.ok(g && g.kind === 'sheetgrid' && g.paths.length === G0.length, `the map sheets: an item (${G0.length} sheets)`);
  // a tap on a sheet's frame (a side on the screen, nothing else first there) selects the grid
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  const frameAt = async () => { const g1 = await grid(); for (const Q of g1.paths) for (let k = 0; k < 4; k++) for (const f of [0.5, 0.3, 0.7]) { const a = Q[k], b = Q[(k + 1) % 4], q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], xy = await page.evaluate(([E, N]) => window.__polecam.drwPx(E, N), q);
    if (xy[0] < R[0] + 60 || xy[0] > R[2] - 110 || xy[1] < R[1] + 220 || xy[1] > R[3] - 200) continue; const C = await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y, true), xy); if (C && C.length && C[0].id === 'sheetgrid') return xy; } return null; };
  const selGrid = async () => { const xy = await frameAt(); assert.ok(xy, 'a frame to tap'); for (let k = 0; k < 6 && JSON.stringify((await mvOf(page)).sels) !== '["sheetgrid"]'; k++) { await tap(page, xy[0], xy[1]); await page.waitForTimeout(350); } assert.deepEqual((await mvOf(page)).sels, ['sheetgrid'], 'selected'); return xy; };
  const at = await selGrid(); assert.deepEqual(await barName(page), ['Map sheets', 'their grid']);
  { const T0 = await page.evaluate(() => window.__polecam.drwTb()), on = (a) => T0.tools.some((t) => t.a === a && !t.hidden); assert.ok(!on('hide') && !on('front') && !on('del') && !on('rot+'), 'moved only: no Hide, draw order, Delete or Turn'); }
  await shot(page, 'grid-before.png');
  // dragged by its frame: the whole grid moves, kept as gridOff, the plan made again on it
  const sc = (await page.evaluate(() => window.__polecam.drwPh().sc)), n0 = P.n, d = [Math.round(cell * 0.3 * sc), -Math.round(cell * 0.2 * sc)];
  await drag(page, at[0], at[1], d[0], d[1]); await page.waitForTimeout(300);
  let go = await goOf(); assert.ok(go, 'kept'); near(go.e, d[0] / sc, 0.6, 'east (m)'); near(go.n, -d[1] / sc, 0.6, 'north (m)'); assert.equal((await mvOf(page)).undo.slice(-1)[0], 'map sheets moved', 'one Undo step');
  P = await again(page, n0); const G1 = await gridOf(); near(G1[0].box[0] - G0[0].box[0] - Math.round((G1[0].box[0] - G0[0].box[0] - go.e) / cell) * cell, go.e, 0.05, 'the sheets on the moved grid (E)');
  assert.notDeepEqual(G1.map((x) => x.box), G0.map((x) => x.box), 'the sheets made again'); for (const s of G1) near(s.box[2] - s.box[0], cell, 1e-6, `${s.name}: its size`);
  g = await grid(); assert.equal(g.paths.length, G1.length, 'the item: the new sheets'); assert.equal(g.how, 'by hand');
  if (SHOTS) await selGrid();
  await shot(page, 'grid-after.png');
  // the arrow keys nudge it (as other items: 1 px a press); Undo, Redo
  const go1 = await goOf(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1500);
  go = await goOf(); near(go.e - go1.e, 2 / sc, 0.05, 'nudged east'); near(go.n, go1.n, 1e-6, 'not north');
  await page.click('#drawUndo'); await page.waitForTimeout(300); assert.deepEqual(await goOf(), go1, 'Undo: as dragged'); await page.click('#drawRedo'); await page.waitForTimeout(300); assert.deepEqual(await goOf(), go, 'Redo');
  // the list of changes names it
  await page.click('#drawChg'); await page.waitForTimeout(300); const L = JSON.stringify(await chgOf(page)); assert.match(L, /Map sheets/, `in the list of changes: ${L.slice(0, 300)}`); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  // the export: with the grid moved
  const e1 = await exportPlan(page); assert.deepEqual(e1.job.gridOff, [go.e, go.n], 'the export\'s job: the grid moved');
  // Automatic Off: moved again, the plan made for it (said)
  await drawing(page, [LA0 + 0.0004, LO0 + 1.6 * DD, 0.9]); P = await shown(page); await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, false);
  const at2 = await selGrid();
  const n1 = (await pl(page)).n; await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast'); new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  await drag(page, at2[0], at2[1], -40, 0); await page.waitForTimeout(300); assert.ok((await page.evaluate(() => window.__toasts)).some((t) => /Map sheets moved: the plan is made again/.test(t)), 'said');
  P = await again(page, n1); assert.ok(P.n > n1, 'the plan made again on it');
  // Back to automatic: the grid where the plan puts it
  await selGrid();
  const n2 = (await pl(page)).n; await page.click('#drawMvAuto'); await page.waitForTimeout(300); assert.equal(await goOf(), null, 'let go'); P = await again(page, n2);
  assert.deepEqual((await gridOf()).map((x) => x.box), G0.map((x) => x.box), 'the sheets as the plan puts them');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** A finger's drag (the screen's touch events, as tests/drawing-aids.spec.cjs drags) from (x, y) by (dx, dy). */
async function fingerDrag(page, x, y, dx, dy) {
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let k = 1; k <= 12; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k / 12, y: y + dy * k / 12 }] }); await page.waitForTimeout(16); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await page.waitForTimeout(250);
}
/** a finger's tap (touch events) at (x, y) */
async function fingerTap(page, x, y) { const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(40); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await page.waitForTimeout(350); }

test('the map sheets\' grid on a phone (beta 7.29): a finger on a sheet\'s frame selects it, between the labels and the cable over it too; a label tapped is the label\'s; a finger drags the grid', async () => {
  const { ctx, page, errors } = await open({});
  const look = [LA0 - 0.00022, LO0 + 2.5 * DD, 0.18]; await drawing(page, look); let P = await shown(page);
  // the grid moved so that a sheet's side runs across the street, its cable and the poles' details (between the 3rd and 4th poles)
  const ph = await page.evaluate(() => window.__polecam.drwPh()), G0 = (await page.evaluate(() => window.__polecam.drwPlan().sheets))[0].box, L3 = (await mvOf(page)).items.find((m) => m.id === 'lbl:s3'), xE = +(L3.box[0] - L3.box[2] * 0.15).toFixed(2); // (through the 3rd pole's details)
  await page.evaluate(([n, e]) => { const S0 = window.__polecam.S; S0.meta[n] = { ...S0.meta[n], gridOff: { e, n: 0 } }; window.__polecam.persist(); }, [NAME, +(xE - G0[0]).toFixed(2)]);
  await drawing(page, look); P = await shown(page, (x) => x.n >= 1);
  for (let k = 0; k < 40 && !(await mvOf(page)).items.some((m) => m.id === 'sheetgrid' && m.paths.some((Q) => Q.some((q) => Math.abs(q[0] - xE) < 0.05))); k++) await page.waitForTimeout(250);
  const M = (await mvOf(page)).items, g = M.find((m) => m.id === 'sheetgrid'); assert.ok(g, 'the grid: an item');
  const Q = g.paths.find((q) => q.some((p) => Math.abs(p[0] - xE) < 0.05)), ys = Q.filter((p) => Math.abs(p[0] - xE) < 0.05).map((p) => p[1]); assert.ok(ys.length === 2, 'a sheet\'s side at the place asked');
  // along that side, where the street, its cable, an arm and the poles' details are: a place on it in no item's box but with items within a finger (between them),
  // and a label within a finger of the side, tapped on itself
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }), scP = (await page.evaluate(() => window.__polecam.drwPh().sc));
  const onScr = (xy) => xy[0] >= R[0] + 20 && xy[0] <= R[2] - 80 && xy[1] >= R[1] + 150 && xy[1] <= R[3] - 200;
  const inBox = (m, q) => { const B = m.box, a = (B[4] || 0) * Math.PI / 180, dx = q[0] - B[0], dy = q[1] - B[1], u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return Math.abs(u) <= B[2] / 2 && Math.abs(v) <= B[3] / 2; };
  let between = null;
  for (let N = Math.max(Math.min(...ys), ph.xy.s3[1] - 40); N <= Math.min(Math.max(...ys), ph.xy.s3[1] + 40) && !between; N += 0.2) {
    const xy = await page.evaluate(([E, N0]) => window.__polecam.drwPx(E, N0), [xE, N]); if (!onScr(xy)) continue;
    const C = await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y, false), xy), ids = C.map((c) => c.id).filter(Boolean); if (!ids.includes('sheetgrid')) continue;
    const others = ids.filter((id) => id !== 'sheetgrid'); if (others.length && !M.filter((m) => others.includes(m.id) && m.kind !== 'cableline' && !m.paths).some((m) => inBox(m, [xE, N]))) between = { xy, others, first: C[0].id };
  }
  const LBK = new Set(['details', 'number', 'span', 'loop', 'closurelabel', 'idtext', 'latlong', 'cable', 'sitedetails']), aabb = (B) => { const a = (B[4] || 0) * Math.PI / 180, ex = (Math.abs(Math.cos(a)) * B[2] + Math.abs(Math.sin(a)) * B[3]) / 2, ey = (Math.abs(Math.sin(a)) * B[2] + Math.abs(Math.cos(a)) * B[3]) / 2; return [B[0] - ex, B[1] - ey, B[0] + ex, B[1] + ey]; };
  let onLabel = null; for (const m of M.filter((x) => LBK.has(x.kind))) { const b = aabb(m.box), gap = Math.max(b[0] - xE, xE - b[2], 0); if (gap * scP > 9 || m.box[1] < Math.min(...ys) || m.box[1] > Math.max(...ys)) continue;
    const q = [Math.max(b[0] + 2 / scP, Math.min(b[2] - 2 / scP, xE)), m.box[1]]; if (!inBox(m, q)) continue; const xy = await page.evaluate(([E, N0]) => window.__polecam.drwPx(E, N0), q); if (!onScr(xy)) continue; onLabel = { id: m.id, xy }; break; }
  assert.ok(between, 'a place on the side between the items over it'); assert.ok(onLabel, 'a label within a finger of the side');
  // a finger there: the grid; a finger on the label (its side nearest the frame): the label
  assert.equal(between.first, 'sheetgrid', `the grid first there (with ${between.others} within a finger)`);
  await fingerTap(page, between.xy[0], between.xy[1]); assert.deepEqual((await mvOf(page)).sels, ['sheetgrid'], 'a finger on the frame: the grid selected');
  await shot(page, 'grid-phone-selected.png');
  await fingerTap(page, onLabel.xy[0], onLabel.xy[1]); assert.deepEqual((await mvOf(page)).sels, [onLabel.id], `a finger on ${onLabel.id}, by the frame: the label`);
  console.log(`  on the frame between ${between.others.join(', ')}: the grid; on ${onLabel.id} beside it: the label`);
  // the grid selected again, a finger drags it: moved, the plan made again on it
  await fingerTap(page, between.xy[0], between.xy[1]); assert.deepEqual((await mvOf(page)).sels, ['sheetgrid']);
  const go0 = await page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n].gridOff, NAME), sc = (await page.evaluate(() => window.__polecam.drwPh().sc)), n0 = (await pl(page)).n;
  await fingerDrag(page, between.xy[0], between.xy[1], -60, 0); await page.waitForTimeout(300);
  const go1 = await page.evaluate((n) => JSON.parse(localStorage.getItem('polecam.settings')).meta[n].gridOff, NAME); near(go1.e - go0.e, -60 / sc, 0.8, 'a finger moved it west (m)'); near(go1.n, go0.n, 0.8, 'not north');
  P = await again(page, n0); const g2 = (await mvOf(page)).items.find((m) => m.id === 'sheetgrid'); assert.ok(g2.paths.some((q) => q.some((p) => Math.abs(p[0] - (xE - 60 / sc)) < 1)), 'its side where the finger left it');
  await shot(page, 'grid-phone-moved.png');
  assert.deepEqual(errors, []);
  await ctx.close();
});
