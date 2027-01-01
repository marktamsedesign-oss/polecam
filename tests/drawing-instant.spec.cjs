/* (beta 7.31, instant edits) Every edit on the Drawing seen at once with Automatic On; the plan made again behind it, quietly. Run: node --test
   tests/drawing-instant.spec.cjs (or python3 tests/run_all.py --only drawing-instant). The owner (3 Dec, on beta 7.30): "why if i edit on the drawing there are
   some delay due to "making plan preview" reloads? can this be fix by making it instant without reloading? or the reloads done in background but the changes must
   be seen as instant by the user". The app (a computer, 1280 x 900), a made-up As-Plan project (eight poles, a closure on one) on the made-up template with the
   plan's blocks, the plan's worker made slow on purpose (3 s) so that edits come while a plan is being made:
   - A pole's details sized, coloured, turned and highlighted, and Undo: each drawn at once exactly as the plan made with it; the plan made behind them quietly
     ("Updating…", one at a time, the newest last): when it comes, nothing drawn at once moves; it is the plan made again from nothing.
   - A pole moved (its record): drawn moved at once, the plan made behind it quietly: "Updating…" beside Regenerate, Regenerate not greyed, never "Making the plan
     preview…". Two edits while it is made (a colour, drawn at once exactly; a text edited, drawn as it will be): one more plan asked for, made when the first
     comes (that one not shown), so one plan lands, with all three; the view and the selection kept; what was drawn at once does not move when it lands; it is the
     plan made again from nothing (Regenerate: said, "Making the plan preview again…") and the export's.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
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

const NAME = 'DEMO INSTANT TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0, LO0 + i * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.0006]])] };
const KEYS = ['style', 'notes', 'pins', 'text'];
/** The app with the made-up project and template (o.desk: a computer, else a 390 px phone); each export's job (style, notes), report and DXF kept. */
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
const tbOf = (page) => page.evaluate(() => window.__polecam.drwTb());
const meta = (page) => page.evaluate((x) => JSON.parse(localStorage.getItem('polecam.settings')).meta[x], NAME);
const itemOf = async (page, id) => (await mvOf(page)).items.find((m) => m.id === id);
async function drawing(page, look) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo, k]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, k, r.width * 0.5, r.height * 0.5); }, look || [LA0 - 0.0001, LO0 + 2 * DD, 0.3]);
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
/** Where a tap takes it first (its middle, else a place inside its box). */
async function spotOf(page, id) {
  const m = await see(page, id); const first = async (x, y) => { const C = await page.evaluate(([X, Y, ms]) => window.__polecam.drwCands(X, Y, ms), [x, y, !page.__touch]); return C && C.length && C[0].id === id; };
  if (await first(m.x, m.y)) return [m.x, m.y];
  for (const f of [0.92, 0.85, 0.75, 0.5]) for (let a = 0; a < 24; a++) { const t = a * Math.PI / 12, x = m.x + Math.cos(t) * f * m.w / 2, y = m.y + Math.sin(t) * f * m.h / 2; if (await first(x, y)) return [x, y]; }
  throw new Error(`${id}: no place where a tap takes it`);
}
/** Tapped until it is the one selected. */
async function select(page, id) {
  const at = await spotOf(page, id);
  for (let k = 1; k <= 6; k++) { await tap(page, at[0], at[1]); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return at; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
const tbClick = (page, a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0} ${v0 || ''}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);
/** Regenerate plan preview (the plan made again from nothing, the places kept): its display list, once shown. */
async function regenList(page) {
  const n0 = (await pl(page)).made; await page.evaluate(() => { const b = document.getElementById('drawRegen'); if (b.hidden || b.disabled) throw new Error(`Regenerate: ${b.hidden ? 'hidden' : 'disabled'}`); b.click(); });
  for (let k = 0; k < 240; k++) { const s = await pl(page); if (s.made > n0 && !s.busy) break; await page.waitForTimeout(100); } return listOf(page);
}
const listOf = (page) => page.evaluate(() => window.__polecam.drwPlanList());
const T = (page, a, ...b) => page.evaluate(([x, y]) => window.__polecam.drwTest[x](...y), [a, b]);
/** The plan's worker made slow (ms; 0: as it is): each plan it is asked for, sent to it that much later. */
const slow = (page, ms) => page.evaluate((d) => { if (!window.__slowOn) { window.__slowOn = true; const real = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, t) { if (window.__slow > 0 && m && m.only === 'plan') { setTimeout(() => real.call(this, m, t), window.__slow); return; } return real.call(this, m, t); }; } window.__slow = d; }, ms);
/** What the screen shows, every 40 ms from now: what is said beside Regenerate, quiet or not, Regenerate greyed. */
const watch = (page) => page.evaluate(() => { window.__said = []; clearInterval(window.__sayT); window.__sayT = setInterval(() => { const t = document.getElementById('drawRegenT'), r = document.getElementById('drawRegen'); window.__said.push({ say: t.textContent, quiet: t.classList.contains('quiet'), grey: r.disabled }); }, 40); });
const said = (page) => page.evaluate(() => { clearInterval(window.__sayT); return window.__said; });
/** One item's drawn things in a display list (by its report.movable index), as sameList compares them. */
const ownOf = (L, i) => { const out = []; for (let k = 0; k < L.items.length / 4; k++) if (L.own[k] === i) { const kind = L.items[4 * k], ix = L.items[4 * k + 1]; if (kind <= 2) { const s = []; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) for (let m = 0; m < L.subs[3 * q + 1]; m++) s.push(+L.pts[2 * (L.subs[3 * q] + m)].toFixed(2), +L.pts[2 * (L.subs[3 * q] + m) + 1].toFixed(2)); out.push([kind, L.styles[ix].c, s]); } else if (kind === 3) out.push([kind, L.texts[ix][0], L.texts[ix][2], L.texts[ix][3].map((v) => +v.toFixed(2))]); } return out; };
/** Two display lists the same, item by item, but for float noise (places within 1 cm), as tests/drawing-fast.spec.cjs compares them. */
function sameList(A, B, msg) {
  const groups = (L) => { const out = new Map(); for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ix = L.items[4 * k + 1], ow = L.own ? L.own[k] : -1; let x;
    if (kind <= 2) { const st = L.styles[ix] || {}, subs = []; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < L.subs[3 * q + 1]; m++) pts.push([L.pts[2 * (L.subs[3 * q] + m)], L.pts[2 * (L.subs[3 * q] + m) + 1]]); subs.push({ pts, cl: L.subs[3 * q + 2] }); }
      x = { kind, st: JSON.stringify([st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, st.dash]), subs }; }
    else if (kind === 3) { const t = L.texts[ix]; x = { kind, s: t[0], f: t[1], c: t[2], m: t[3] }; } else { const im = L.images[ix]; x = { kind, s: im[0], m: im[1] }; }
    (out.get(ow) || out.set(ow, []).get(ow)).push(x); } return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return x.st === y.st && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  assert.deepEqual([A.origin, A.K], [B.origin, B.K], `${msg}: its origin and scale`);
  const GA = groups(A), GB = groups(B), bad = [];
  for (const ow of new Set([...GA.keys(), ...GB.keys()])) { const a = GA.get(ow) || [], b = GB.get(ow) || []; if (!(a.length === b.length && a.every((x, k) => same(x, b[k])))) bad.push(ow); }
  assert.deepEqual(bad, [], `${msg}: the items drawn otherwise (by report.movable index)`);
}

test('Automatic On: an item sized, coloured, turned, highlighted and Undo drawn at once exactly, the plan made behind them quietly (nothing moves when it comes); a pole moved: the plan made behind it quietly, two edits while it is made (one plan lands, the view and selection kept, nothing drawn at once moves); Regenerate said', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await page.evaluate(() => { const b = document.getElementById('mxClose'); if (b && !document.getElementById('drawWhatBox').hidden) b.click(); }); let P = await shown(page); assert.equal(P.auto, true, 'Automatic On');
  // a pole's details: sized, coloured, turned, highlighted, Undo: each drawn at once exactly; the plan made behind them quietly (the worker slow: one at a time,
  // the newest last), and when it comes nothing drawn at once moves
  await slow(page, 1500); await select(page, 'lbl:s3'); const b0 = P.builds, o0 = P.onLocal, i3 = (await mvOf(page)).items.findIndex((m) => m.id === 'lbl:s3'); await watch(page);
  for (const [a, v] of [['h+'], ['pal', 1], ['rot+'], ['hlpal', '#FFFF00']]) { const n0 = (await pl(page)).onLocal; await T(page, 'act', a, v); await page.waitForTimeout(150); assert.equal((await pl(page)).onLocal, n0 + 1, `${a}: drawn at once`); }
  await page.click('#drawUndo'); await page.waitForTimeout(200); P = await pl(page); assert.equal(P.onLocal, o0 + 5, 'Undo: drawn at once'); assert.equal(P.onMade, 0);
  assert.ok(P.busy && !P.loud && P.quiet, 'the plan made behind them, quietly'); assert.equal((await itemOf(page, 'lbl:s3')).fills, undefined, 'Undo: its highlight off again');
  const L0 = await listOf(page); for (let k = 0; k < 200; k++) { P = await pl(page); if (!P.busy && !P.pending) break; await page.waitForTimeout(100); }
  P = await pl(page); assert.equal(P.builds, b0 + 2, 'two plans made: the first not shown (asked for again meanwhile), the newest with all five'); const S0 = await said(page);
  assert.ok(S0.every((x) => !/^Making/.test(x.say) && !x.grey) && S0.some((x) => x.say === 'Updating…' && x.quiet), `only "Updating…", quietly: ${[...new Set(S0.map((x) => x.say))]}`);
  const L1 = await listOf(page); sameList(L1, L0, 'the plan that came: what was drawn at once, where and as it was'); await slow(page, 0);
  sameList(L1, await regenList(page), 'and the plan made again from nothing');
  // a pole moved (its record) while the plan's worker is slow: drawn moved at once; the plan made behind it, quietly
  await slow(page, 3000); await select(page, 'lbl:s3'); await page.keyboard.press('Escape'); await page.waitForTimeout(200); await shot(page, 'instant-0-before.png'); await T(page, 'sel', ['lbl:s3']); const bb = (await pl(page)).builds; await watch(page);
  await T(page, 'move', ['pole:s5'], [6, 4]); for (let k = 0; k < 40 && !(await pl(page)).busy; k++) await page.waitForTimeout(50);
  P = await pl(page); assert.ok(P.busy && !P.loud && P.quiet && P.say === 'Updating…' && !P.regenGrey, `made behind, quietly: ${JSON.stringify({ busy: P.busy, loud: P.loud, say: P.say, grey: P.regenGrey })}`);
  assert.ok(await page.evaluate(() => window.__polecam.LOG.all().slice(-12).some((x) => x.e === 'draw.rec.now')), 'the pole drawn moved at once');
  // two edits while it is made: a colour (drawn at once exactly) and a text (drawn as it will be): one more plan asked for
  await T(page, 'sel', ['lbl:s3']); const oc = (await pl(page)).onLocal; await T(page, 'act', 'pal', 3); await page.waitForTimeout(150); assert.equal((await pl(page)).onLocal, oc + 1, 'the colour drawn at once, the plan still being made');
  const own3 = ownOf(await listOf(page), i3);
  await T(page, 'sel', ['lbl:s6']); await T(page, 'act', 'text'); await page.waitForTimeout(700); await page.fill('#drawTxtArea', 'DEMO TEXT A\nDEMO TEXT B'); await page.click('#drawTxtYes'); await page.waitForTimeout(300);
  P = await pl(page); assert.ok(P.busy && (P.again || P.pending), `one more asked for, while the first is made: ${JSON.stringify({ busy: P.busy, again: P.again })}`); const v0 = await page.evaluate(() => window.__polecam.drwPt('s1')); // (where the plan is looked at now)
  assert.deepEqual((await page.evaluate(() => window.__polecam.drwLift()['lbl:s6'] || {})).lines, ['DEMO TEXT A', 'DEMO TEXT B'], 'its text drawn as it will be');
  await shot(page, 'instant-1-edited-while-updating.png');
  for (let k = 0; k < 200; k++) { P = await pl(page); if (!P.busy && !P.pending) break; await page.waitForTimeout(100); }
  const S1 = await said(page); assert.ok(S1.every((x) => !/^Making/.test(x.say) && !x.grey), `never "Making the plan preview…", Regenerate never greyed: ${[...new Set(S1.map((x) => x.say))]}`); assert.ok(S1.some((x) => x.say === 'Updating…' && x.quiet), '"Updating…" said quietly');
  P = await pl(page); assert.equal(P.builds, bb + 2, 'two plans made: the first not shown, the newest with all three'); assert.ok(await page.evaluate(() => window.__polecam.LOG.all().some((x) => x.e === 'draw.plan.again')), 'the first one not shown (draw.plan.again)');
  assert.equal(P.say, '', 'nothing said once it is in'); assert.deepEqual(await page.evaluate(() => window.__polecam.drwPt('s1')), v0, 'the view kept'); assert.deepEqual((await mvOf(page)).sels, ['lbl:s6'], 'the selection kept');
  assert.deepEqual(ownOf(await listOf(page), i3), own3, 'the colour drawn at once: where and as it was when the plan came');
  assert.equal(await page.evaluate(() => window.__polecam.drwLift()['lbl:s6']), undefined, 'the text in the plan now'); assert.ok(JSON.stringify((await listOf(page)).texts).includes('DEMO TEXT A'));
  await shot(page, 'instant-2-landed.png');
  // the plan as it came is the plan made again from nothing; Regenerate is said
  await slow(page, 600); const L2 = await listOf(page); await watch(page); sameList(L2, await regenList(page), 'the plan that came: the plan made again from nothing'); assert.ok((await said(page)).some((x) => /^Making the plan preview again/.test(x.say) && x.grey), 'Regenerate: said, greyed while it is made');
  await slow(page, 0); const e = await exportPlan(page); assert.deepEqual(e.job.text['lbl:s6'], ['DEMO TEXT A', 'DEMO TEXT B']); assert.equal(e.job.style['lbl:s3'].color, 3);
  assert.deepEqual(errors, []);
  await ctx.close();
});
