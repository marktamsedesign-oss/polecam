/* (beta 7.30, text highlight) A coloured fill behind a text on the Drawing. Run: node --test tests/text-highlight.spec.cjs (or python3 tests/run_all.py --only
   text-highlight). The owner (3 Dec, on beta 7.29): "on the drawing, can you add a color fill background or highlight text color that can be user by the user
   on certain scenarios?".
   The app (a computer, 1280 x 900; a phone, 390 x 844), a made-up As-Plan project (five poles, a closure on one) on the made-up template with the plan's blocks:
   - A pole's details selected: Highlight (a marker) on its bar beside Colour, its palette (Off, yellow first, light colours, white, any colour) where Colour's
     opens, saying the text keeps its own colour; yellow: kept as its style (hl), one Undo step, the plan made with a fill behind its texts (report.movable hl,
     the display list's fill in that colour round its texts, under them); its text's colour as it was.
   - A text of your own (a note) highlighted yellow: its own hl. Both selected (Shift + click): Light blue on both at once.
   - Automatic Off: another colour and Off, each drawn at once (no plan made); Undo; the export: the style in the job, the DXF's SOLID in that colour (420 and
     62) on the text's layer, just before its text; Back to automatic: its highlight gone with its other edits. The right-click menu: Highlight and its colours.
   - A phone: Highlight reached from the bar or More, its palette on the screen with finger-sized colours.
   - (beta 7.32, highlight order) The owner (4 Dec): "text highlight covers the text it highlighted. Scenario: i just highlighted the site details, bringing in to
     front, the text was put to front but the highlight covers the text and only the site name. if i do click the tower block and sent it to back, the same
     problem occurs." A tower site (its name an attribute of its block, its lat / long a part of it) highlighted white, To front, the tower To back, To front,
     with Automatic On and Off: on the Drawing each text drawn once, over the fills, the tower under them; the export's DXF in that order.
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

const NAME = 'DEMO HIGHLIGHT TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 5; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0, LO0 + i * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
const SITE = { id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'SITE-0001', status: 'Existing', lat: LA0 + 0.00012, lon: LO0 - 1.4 * DD, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }; // ((beta 7.32) the owner's photos: "SITE-0001" with its lat / long on the tower
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.0006]])] };
const KEYS = ['style', 'notes'];
/** The app with the made-up project and template (o.desk: a computer, else a 390 px phone); each export's job (style, notes), report and DXF kept. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  const R1 = o.site ? [...RECS, SITE] : RECS, L1 = o.site ? [['t1', 's1', 'F12'], ...LINKS] : LINKS; // ((beta 7.32) a tower site too
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS: R1, NAME, USER, LINKS: L1 });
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
/** The DXF's entities (ENTITIES section): each one's type and group codes (code → its values). */
function dxfEnts(text) {
  const L = text.split(/\r?\n/), out = []; let on = false, cur = null;
  for (let i = 0; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1].trim();
    if (c === '2' && v === 'ENTITIES' && !on) { on = true; continue; } if (!on) continue;
    if (c === '0') { if (v === 'ENDSEC') break; cur = { type: v, g: {} }; out.push(cur); continue; }
    if (cur) (cur.g[c] = cur.g[c] || []).push(v); }
  return out;
}
/** A note of your own added on the plan at (lat, lon), its text typed; its id. */
async function addNote(page, la, lo, text) {
  await page.keyboard.press('Escape'); await page.click('#drawIcons [data-a="addtext"]'); const fr = await page.evaluate(([a, b]) => window.__polecam.drwLL(a, b), [la, lo]);
  await tap(page, fr[0], fr[1]); await page.waitForTimeout(600); await page.fill('#drawTxtArea', text); await page.waitForTimeout(300);
  const n0 = (await pl(page)).n; await page.click('#drawTxtYes'); await page.waitForTimeout(300); await again(page, n0);
  return `note:${(await meta(page)).drwNotes.slice(-1)[0].id}`;
}

test('a computer: Highlight beside Colour on a pole\'s details and a note; yellow, both light blue, Automatic Off drawn at once, Undo, the export\'s SOLID, Back to automatic, the right-click menu', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); let P = await shown(page);
  const nid = await addNote(page, LA0 - 0.00022, LO0 + 2.6 * DD, 'DEMO NOTE TO SEE'); P = await pl(page);
  // a pole's details: Highlight on the bar, right after Colour; its palette where Colour's opens (one at a time), saying how it goes with Colour
  await select(page, 'lbl:s3'); let T = await tbOf(page);
  assert.equal(T.name, 'Pole CC-9003 · its details'); assert.equal(T.main[T.main.indexOf('color') + 1], 'hl', `Highlight after Colour: ${T.main}`);
  { const t = T.tools.find((x) => x.a === 'hl'); assert.ok(t && !t.hidden && t.w >= 40 && t.h >= 44, `on the bar, a finger's size: ${JSON.stringify(t)}`); }
  assert.equal(await page.evaluate(() => document.querySelector('#drawTb [data-a="hl"]').title), 'Highlight: off (a fill behind the text; the text keeps its colour)');
  await tbClick(page, 'color'); await page.waitForTimeout(80); await tbClick(page, 'hl'); await page.waitForTimeout(80); T = await tbOf(page);
  assert.equal(T.pal, null, 'Colour\'s palette put away'); assert.deepEqual(T.hl.map((b) => b.v), ['0', '#FFFF00', '#FFF3A0', '#C8F7C5', '#CDE8FF', '#FFD1E8', '#FFD8A8', '#FFFFFF'], 'Off, yellow first, light colours, white');
  assert.equal(T.hl[0].pressed, 'true', 'Off now'); assert.ok(T.hl.every((b) => b.w >= 36 && b.right <= 1280), 'each one a finger\'s size, on the screen');
  assert.ok(await page.evaluate(() => !!document.querySelector('#drawTbHl input[type="color"]')), 'any colour: the browser\'s picker');
  assert.match(await page.evaluate(() => document.querySelector('#drawTbHl small').textContent), /keeps its own colour \(Colour\)/, 'how it goes with Colour');
  // yellow: its style, one Undo step, the plan made with the fill behind its texts
  const n0 = P.n, txt0 = (await itemOf(page, 'lbl:s3')); await tbClick(page, 'hlpal', '#FFFF00'); await page.waitForTimeout(200);
  assert.deepEqual(((await meta(page)).mvStyle || {})['lbl:s3'], { hl: '#FFFF00' }, 'kept as its style'); assert.equal((await mvOf(page)).undo.slice(-1)[0], 'style hlpal', 'one Undo step');
  T = await tbOf(page); assert.equal(T.hl, null, 'its palette put away'); assert.equal(T.hlc, '#FFFF00', 'its colour on the marker');
  P = await again(page, n0); let it = await itemOf(page, 'lbl:s3');
  assert.equal(it.hl, '#FFFF00', 'the plan: its highlight'); assert.equal(it.fills.length, 1, 'one fill'); assert.equal(it.fills[0].c, '#FFFF00', 'in yellow');
  { const f = it.fills[0].b, w = f[2] - f[0], h = f[3] - f[1]; assert.ok(w > 0 && h > 0, 'a box'); near(it.box[2], txt0.box[2], 0.01, 'its box as before (width)'); near(it.box[3], txt0.box[3], 0.01, '(height)'); }
  // a note of your own: its own highlight
  await select(page, nid); T = await tbOf(page); assert.ok(T.tools.some((x) => x.a === 'hl' && !x.hidden), 'Highlight on a note');
  const n1 = (await pl(page)).n; await tbClick(page, 'hl'); await page.waitForTimeout(80); await tbClick(page, 'hlpal', '#FFFF00'); await page.waitForTimeout(200);
  assert.equal((await meta(page)).drwNotes.find((n) => `note:${n.id}` === nid).hl, '#FFFF00', 'the note\'s own'); assert.ok(!((await meta(page)).mvStyle || {})[nid], 'not a style of the plan');
  await again(page, n1); it = await itemOf(page, nid); assert.equal(it.fills.length, 1, 'the note: one fill'); assert.equal(it.fills[0].c, '#FFFF00');
  { await tbClick(page, 'done'); await page.waitForTimeout(200); const a = await itemOf(page, 'lbl:s3'), b = await itemOf(page, nid); // (a closer look at both for a person)
    await page.evaluate(([x, y]) => { window.__polecam.drwView({ cx: x, cy: y, sc: 6 }); window.__polecam.drwRedraw(); }, [(a.box[0] + b.box[0]) / 2, a.box[1] * 0.6 + b.box[1] * 0.4]); await page.waitForTimeout(300); await shot(page, 'hl-laptop-details-note-yellow.png'); }
  // both selected (Shift + click): light blue on both at once
  await select(page, 'lbl:s3'); { const at = await spotOf(page, nid); await page.keyboard.down('Shift'); await page.mouse.click(at[0], at[1]); await page.keyboard.up('Shift'); await page.waitForTimeout(300); }
  assert.deepEqual([...(await mvOf(page)).sels].sort(), ['lbl:s3', nid].sort(), 'both selected');
  T = await tbOf(page); assert.equal(T.hlc, '#FFFF00', 'both yellow');
  const n2 = (await pl(page)).n; await tbClick(page, 'hl'); await page.waitForTimeout(80); await tbClick(page, 'hlpal', '#CDE8FF'); await page.waitForTimeout(200);
  assert.deepEqual(((await meta(page)).mvStyle || {})['lbl:s3'], { hl: '#CDE8FF' }); assert.equal((await meta(page)).drwNotes.find((n) => `note:${n.id}` === nid).hl, '#CDE8FF', 'both');
  assert.equal((await mvOf(page)).undo.slice(-1)[0], 'style hlpal'); assert.equal((await mvOf(page)).undo.filter((u) => u === 'style hlpal').length, 3, 'one Undo step for both');
  await again(page, n2); for (const id of ['lbl:s3', nid]) assert.equal((await itemOf(page, id)).fills[0].c, '#CDE8FF', `${id}: light blue`);
  // Automatic Off: another colour, then Off: each drawn at once, no plan made
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, false, 'Off');
  await select(page, 'lbl:s3'); const b0 = (await pl(page)).builds, o0 = (await pl(page)).offLocal;
  await tbClick(page, 'hl'); await page.waitForTimeout(80); await tbClick(page, 'hlpal', '#C8F7C5'); await page.waitForTimeout(300);
  P = await pl(page); assert.ok(P.offLocal > o0 && P.offMade === 0, `drawn at once (${P.offLocal - o0}, made ${P.offMade})`); it = await itemOf(page, 'lbl:s3'); assert.equal(it.fills.length, 1); assert.equal(it.fills[0].c, '#C8F7C5', 'light green at once');
  await select(page, nid); const o1 = (await pl(page)).offLocal; await tbClick(page, 'hl'); await page.waitForTimeout(80); await tbClick(page, 'hlpal', '0'); await page.waitForTimeout(300);
  assert.ok(!('hl' in (await meta(page)).drwNotes.find((n) => `note:${n.id}` === nid)), 'Off: none kept'); P = await pl(page); assert.ok(P.offLocal > o1 && P.offMade === 0, 'Off drawn at once');
  assert.ok(!(await itemOf(page, nid)).fills || !(await itemOf(page, nid)).fills.length, 'its fill gone at once');
  await page.waitForTimeout(800); assert.equal((await pl(page)).builds, b0, 'no plan made for them');
  await page.click('#drawUndo'); await page.waitForTimeout(400); assert.equal((await meta(page)).drwNotes.find((n) => `note:${n.id}` === nid).hl, '#CDE8FF', 'Undo: light blue again');
  for (let k = 0; k < 20 && !((await itemOf(page, nid)).fills || []).length; k++) await page.waitForTimeout(150); assert.equal((await itemOf(page, nid)).fills[0].c, '#CDE8FF', 'drawn again');
  // the right-click menu: Highlight with its colours under it
  { const at = await spotOf(page, 'lbl:s3'); await page.mouse.click(at[0], at[1], { button: 'right' }); await page.waitForTimeout(250);
    const C = await page.evaluate(() => { const M = document.getElementById('drawCtx'); return { open: !M.hidden, a: [...M.querySelectorAll(':scope > button')].map((b) => b.dataset.a) }; }); assert.ok(C.open && C.a.includes('hl'), `in the menu: ${C.a}`);
    await page.click('#drawCtx > button[data-a="hl"]'); await page.waitForTimeout(150);
    const V = await page.evaluate(() => [...document.querySelectorAll('#drawCtx .pal.hl button')].map((b) => [b.dataset.v, b.getAttribute('aria-checked')])); assert.equal(V.length, 8); assert.deepEqual(V.find((x) => x[1] === 'true'), ['#C8F7C5', 'true'], 'its colour ticked');
    await page.keyboard.press('Escape'); await page.waitForTimeout(100); }
  // the export: its style and the note's own; the DXF's fill (a SOLID in that colour on its text's layer, just before its text)
  const e = await exportPlan(page); assert.deepEqual(e.job.style['lbl:s3'], { hl: '#C8F7C5' }); assert.equal(e.job.notes.find((n) => `note:${n.id}` === nid).hl, '#CDE8FF');
  const E = dxfEnts(e.text), byH = new Map(E.map((x, k) => [(x.g['5'] || [])[0], k]));
  for (const [id, hex] of [['lbl:s3', '#C8F7C5'], [nid, '#CDE8FF']]) { const x = e.movable.find((m) => m.id === id); assert.ok(x.hl && x.hl.c === hex && x.hl.h, `${id}: its highlight reported ${JSON.stringify(x.hl)}`);
    const k = byH.get(x.hl.h), s = E[k]; assert.equal(s.type, 'SOLID', `${id}: a SOLID`); assert.equal(+s.g['420'][0], parseInt(hex.slice(1), 16), `${id}: its colour (420)`); assert.ok(+s.g['62'][0] >= 1 && +s.g['62'][0] <= 255, 'and the nearest of AutoCAD\'s (62)');
    const nx = E[k + 1]; assert.ok(['TEXT', 'MTEXT', 'INSERT'].includes(nx.type), `${id}: just before its text (${nx.type})`); if (nx.type !== 'INSERT') assert.equal(s.g['8'][0], nx.g['8'][0], `${id}: on its text's layer`); }
  // Back to automatic: its highlight gone with its other edits
  await drawing(page); P = await shown(page); await select(page, 'lbl:s3'); await tbClick(page, 'auto'); await page.waitForTimeout(300); assert.ok(!((await meta(page)).mvStyle || {})['lbl:s3'], 'Back to automatic: none kept');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** (beta 7.32, highlight order) the Drawing's list shown, in its order: each drawn thing's item id, kind (2: a fill) and text */
async function drawn(page) { const M = (await mvOf(page)).items, L = await page.evaluate(() => window.__polecam.drwPlanList()), out = [];
  for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ow = L.own ? L.own[k] : -1; out.push({ id: ow >= 0 && M[ow] ? M[ow].id : '-', kind, s: kind === 3 ? L.texts[L.items[4 * k + 1]][0] : '', c: kind <= 2 ? String(L.styles[L.items[4 * k + 1]].c).toUpperCase() : '' }); } return out; }
/** the site's name and lat / long each drawn once over the white fills, the tower under them (the owner's scenario); asked: the texts sent under the tower */
async function siteOk(page, tag, asked) {
  const Q = await drawn(page), at = (id, f) => Q.map((q, k) => [q, k]).filter(([q]) => q.id === id && f(q)).map(([, k]) => k);
  const fS = at('sitelbl:t1', (q) => q.kind === 2 && q.c === '#FFFFFF'), fL = at('ll:t1', (q) => q.kind === 2 && q.c === '#FFFFFF'), tS = at('sitelbl:t1', (q) => q.kind === 3), tL = at('ll:t1', (q) => q.kind === 3), tw = at('site:t1', () => true);
  assert.equal(fS.length, 1, `${tag}: the name's fill`); assert.equal(fL.length, 1, `${tag}: the lat / long's fill`); assert.ok(tS.length >= 1 && tL.length >= 2, `${tag}: their texts`);
  assert.equal(Q.filter((q) => q.kind === 3 && q.s === 'SITE-0001').length, 1, `${tag}: the name drawn once`);
  assert.ok(Math.min(...tS) > fS[0] && Math.min(...tL) > fL[0], `${tag}: each text over its fill`);
  if (!asked) { assert.ok(Math.max(fS[0], fL[0]) < Math.min(...tS, ...tL), `${tag}: both fills under both texts`); assert.ok(tw.length && Math.max(...tw) < Math.min(fS[0], fL[0]), `${tag}: the tower's lines under the fills`); }
}
/** the right-click menu's draw order step on what is selected */
async function ctxOrder(page, id, op) { const at = await spotOf(page, id); await page.mouse.click(at[0], at[1], { button: 'right' }); await page.waitForTimeout(250); await page.click(`#drawCtx > button[data-a="${op}"]`); await page.waitForTimeout(250); }

test('the owner\'s scenario (beta 7.32): a tower site\'s details highlighted white, To front, the tower To back and To front, Automatic On and Off: the name and lat / long over the fills, the tower under them; the export\'s DXF in that order', async () => {
  const { ctx, page, errors } = await open({ desk: true, site: true });
  await drawing(page, [SITE.lat - 0.00002, SITE.lon, 0.12]); let P = await shown(page);
  const ids = (await mvOf(page)).items.filter((m) => /t1$/.test(m.id)).map((m) => `${m.id} ${m.kind}`); assert.ok(['sitelbl:t1 sitedetails', 'll:t1 latlong', 'site:t1 site'].every((x) => ids.includes(x)), `the site's items: ${ids}`);
  const look = async (name) => { if (!SHOTS) return; try { await tbClick(page, 'done'); } catch { /* nothing selected */ } await page.evaluate(() => { const w = document.getElementById('drawWhatBox'); if (w && !w.hidden) document.getElementById('mxClose').click(); }); await page.waitForTimeout(200); // (for a person: the tower and its details, the whole of them on the screen)
    const B = []; for (const id of ['site:t1', 'sitelbl:t1', 'll:t1']) { const b = (await itemOf(page, id)).box; B.push([b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2]); }
    const x0 = Math.min(...B.map((b) => b[0])), y0 = Math.min(...B.map((b) => b[1])), x1 = Math.max(...B.map((b) => b[2])), y1 = Math.max(...B.map((b) => b[3]));
    await page.evaluate(([x, y, sc]) => { window.__polecam.drwView({ cx: x, cy: y, sc }); window.__polecam.drwRedraw(); }, [(x0 + x1) / 2, (y0 + y1) / 2, Math.min(560 / (x1 - x0), 560 / (y1 - y0))]); await page.waitForTimeout(400); await shot(page, name); };
  // the details (its name, its lat / long) highlighted white together
  await select(page, 'sitelbl:t1'); { const a = await spotOf(page, 'll:t1'); await page.keyboard.down('Shift'); await page.mouse.click(a[0], a[1]); await page.keyboard.up('Shift'); await page.waitForTimeout(300); }
  assert.deepEqual([...(await mvOf(page)).sels].sort(), ['ll:t1', 'sitelbl:t1'], 'both selected');
  let n = P.n; await tbClick(page, 'hl'); await page.waitForTimeout(80); await tbClick(page, 'hlpal', '#FFFFFF'); await page.waitForTimeout(200); P = await again(page, n);
  assert.equal((await itemOf(page, 'sitelbl:t1')).hl, '#FFFFFF'); await siteOk(page, 'highlighted');
  // on the tower, as in the owner's photos: both dragged onto its middle
  { const a = await spotOf(page, 'sitelbl:t1'), tw = await itemOf(page, 'site:t1'), b = [tw.x, tw.y + tw.h * 0.12]; n = (await pl(page)).n;
    await page.mouse.move(a[0], a[1]); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12); await page.waitForTimeout(30); } await page.mouse.up(); P = await again(page, n);
    const t = await itemOf(page, 'site:t1'); for (const id of ['sitelbl:t1', 'll:t1']) { const m = await itemOf(page, id); assert.ok(Math.abs(m.x - t.x) < t.w / 2 && Math.abs(m.y - t.y) < t.h / 2, `${id} on the tower`); } }
  await siteOk(page, 'on the tower'); await look('hl-order-site-on-tower.png');
  // To front (the right-click menu, as in the owner's photo), the tower To back, To front: each a plan
  n = (await pl(page)).n; await ctxOrder(page, 'sitelbl:t1', 'front'); P = await again(page, n); await siteOk(page, 'the details To front');
  await look('hl-order-site-details-front.png');
  // Automatic Off: the tower To back, Forward, the lat / long Forward: drawn at once (no plan made), the same (a second To front or To back of one item takes its first back: a plan)
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, false, 'Off');
  for (const [id, op] of [['site:t1', 'back'], ['site:t1', 'forward'], ['ll:t1', 'forward']]) { await select(page, id); const o0 = (await pl(page)).offLocal, b0 = (await pl(page)).builds; await ctxOrder(page, id, op); await page.waitForTimeout(300);
    P = await pl(page); assert.ok(P.offLocal > o0 && P.builds === b0, `Automatic Off, ${id} ${op}: drawn at once (${P.offLocal - o0}, builds ${P.builds - b0})`); await siteOk(page, `Automatic Off, ${id} ${op}`); }
  await look('hl-order-site-automatic-off.png');
  // Automatic On again: the tower To front (a plan)
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(250); assert.equal((await pl(page)).auto, true, 'On');
  await select(page, 'site:t1'); n = (await pl(page)).n; await ctxOrder(page, 'site:t1', 'front'); P = await again(page, n); await siteOk(page, 'the tower To front');
  // the export: the DXF's entities in that order (the tower's INSERT, its attributes (the name kept, invisible) and end; the fills; the name a TEXT; the lat / long)
  const e = await exportPlan(page), E = dxfEnts(e.text), byH = new Map(E.map((x, k) => [(x.g['5'] || [])[0], k])), mv = (id) => e.movable.find((m) => m.id === id);
  const ins = byH.get(mv('site:t1').handles.find((h) => E[byH.get(h)].type === 'INSERT')); let end = ins; while (E[end + 1] && ['ATTRIB', 'SEQEND'].includes(E[end + 1].type)) end++;
  const att = E.slice(ins + 1, end).filter((x) => x.type === 'ATTRIB' && (x.g['1'] || [])[0] === 'SITE-0001'); assert.equal(att.length, 1, 'the name: its attribute kept'); assert.ok(+att[0].g['70'][0] & 1, 'invisible');
  const fS = byH.get(mv('sitelbl:t1').hl.h), fL = byH.get(mv('ll:t1').hl.h), tS = E.findIndex((x) => x.type === 'TEXT' && (x.g['1'] || [])[0] === 'SITE-0001'), tL = mv('ll:t1').handles.map((h) => byH.get(h)).filter((k) => E[k].type === 'MTEXT' || E[k].type === 'TEXT');
  assert.equal(E.filter((x) => x.type === 'TEXT' && (x.g['1'] || [])[0] === 'SITE-0001').length, 1, 'the name: one TEXT');
  assert.ok(end < Math.min(fS, fL) && Math.max(fS, fL) < Math.min(tS, ...tL), `the DXF: the tower (${ins}…${end}), the fills (${fS}, ${fL}), then the texts (${tS}, ${tL})`);
  assert.equal(E[fS].type, 'SOLID'); assert.equal(+E[fS].g['420'][0], 0xFFFFFF, 'white');
  if (SHOTS) fs.writeFileSync(path.join(SHOTS, 'hl-order-site.dxf'), e.text); // (for a person: its PDF made from it)
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone: Highlight from the bar or More, its palette on the screen with finger-sized colours; a pole\'s details highlighted yellow', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page, [LA0 - 0.0001, LO0 + 2 * DD, 0.4]); let P = await shown(page);
  await select(page, 'lbl:s3'); let T = await tbOf(page);
  if (!T.onBar.includes('hl')) { await tbClick(page, 'xtra'); await page.waitForTimeout(200); T = await tbOf(page); assert.ok(T.more && T.more.groups.some((g) => g.tools.includes('hl')), `under More: ${JSON.stringify(T.more)}`); }
  await tbClick(page, 'hl'); await page.waitForTimeout(150); T = await tbOf(page);
  assert.ok(T.hl && T.hl.length === 8, 'its palette'); for (const b of T.hl) { assert.ok(b.w >= 40 && b.h >= 40, `${b.v}: a finger's size`); assert.ok(b.left >= 0 && b.right <= 390 && b.top >= 0 && b.bottom <= 844, `${b.v}: on the screen`); }
  await shot(page, 'hl-phone-palette.png');
  const n0 = P.n; await tbClick(page, 'hlpal', '#FFFF00'); await page.waitForTimeout(200); assert.deepEqual(((await meta(page)).mvStyle || {})['lbl:s3'], { hl: '#FFFF00' });
  await again(page, n0); assert.equal((await itemOf(page, 'lbl:s3')).fills[0].c, '#FFFF00');
  await tbClick(page, 'done'); await page.waitForTimeout(300); await shot(page, 'hl-phone-details-yellow.png');
  assert.deepEqual(errors, []);
  await ctx.close();
});
