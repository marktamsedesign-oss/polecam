/* (stage 40, items 157, 158 and 155) on the Drawing: NAP boxes, lines to the pole when a label is moved, selecting. Run: node --test tests/drawing-napbox.spec.cjs
   (or python3 tests/run_all.py --only drawing-napbox). The owner (Beta 7.47): "increase the thickness of the NAP box model for all (dummy NAP, 1:4, 1:8, 1:16)
   and if possible its label parallel to the orientation of its model by default. allow the user to adjust it as needed"; "setting a move command on the
   drawing labels generates a line pointing it to its pole. but i turned it off already and it still pop up after the move"; "selecting by double click, and
   esc deselect it".
   The app (a computer, 1366 x 768; a phone, 390 x 844), a made-up As-Plan project of 8 poles with a NAP 1x8 on two of them (s6, s7) and the made-up template:
   - 157: a NAP box drawn thick (its INSERT 0.50 mm in the DXF), its label along the box reading upright; the box's Line thicker (This one), its label Level
     (This one; All like it), Undo, kept with the project; Plan style › NAP boxes: lines Thin and labels Level reach the job (job.napBox) and the DXF, and back;
   - 158: Plan style › Lines to the pole off: a pole's details, number and photo moved by hand: no line to the pole on the Drawing (at once and when the plan
     is made again), in the DXF or in the PDF; on again: the lines back; one label's own Line off: moved, no line (the others' as before);
     ((beta 7.66, changed on purpose) the owner: "disable by default all line pointing": Lines to the pole is off as the app comes, so the test no longer
     turns it off first: it checks it is off, then turns it on and off as before);
   - 155: Esc clears the selection and its toolbar (with Plan style open beside the Drawing: the selection first, then Plan style); a double-click (a phone's
     double-tap) on an item without texts selects it (not the next one under it, as two taps a while apart do); on a pole's details it opens its text, as before.
   Screenshots (157 as it comes and adjusted, 158) with SHOTS_DIR=folder. Uses an isolated browser profile and a local HTTP server; every name, number and place
   is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs'); // ((beta 7.14, View / Edit) the Drawing opens in View: Edit on to change the plan)

const root = path.resolve(__dirname, '..', 'app');
const SEED_SQ = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null;
const angD = (a, b) => Math.abs(((a - b + 540) % 360) - 180), alongOf = (a, b) => Math.min(angD(a, b), angD(a, b + 180));
const up = (a) => { const u = ((+a % 360) + 360) % 360; return u <= 90 + 1e-6 || u > 270 + 1e-6; }; // (reading upright: not upside down)
/** A DXF's entities by handle ({ type, g: code → its values }) and its blocks (name → their entities). */
function dxfOf(text) {
  const R = text.split(/\r?\n/), L = []; let cur = null;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1].trim(); if (c === 0) { cur = { type: v, g: {} }; L.push(cur); continue; } if (cur) (cur.g[c] || (cur.g[c] = [])).push(v); }
  const ents = new Map(), blocks = new Map(); let B = null;
  for (const e of L) { if (e.g[5]) ents.set(e.g[5][0], e); if (e.type === 'BLOCK') { B = []; blocks.set((e.g[2] || [''])[0], B); continue; } if (e.type === 'ENDBLK') { B = null; continue; } if (B) B.push(e); }
  return { ents, blocks };
}
const g1 = (e, c) => (e && e.g[c] ? e.g[c][0] : undefined);
/** an item's open lines in the DXF (a line to its pole: a LINE, an open LWPOLYLINE) */
const openLines = (D, m) => m.handles.map((h) => D.ents.get(h)).filter((e) => e && (e.type === 'LINE' || (e.type === 'LWPOLYLINE' && !(+(g1(e, 70) || 0) & 1))));

/* ---------- the app, in a browser ---------- */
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
  await new Promise((resolve) => server.listen(+process.env.SPEC_PORT || 0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const NAME = 'DEMO NAP BOX TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
/** what is on the made-up poles: a proposed closure (s2), a guying and a grounding (s3), an existing pole (s4), a NAP 1x8 on s6 and s7, a 10-pin alley arm (s8) */
const NAPB = (id) => ({ nap: true, napId: id, boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } });
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s3: { boq: { owner: 'Electric', clamp: '8-10', guy: 'Down guy', ground: 'Yes' } }, s4: { status: 'Existing' },
  s6: NAPB('NAP-9001'), s7: NAPB('NAP-9002'), s8: { details: [{ item: '10-pin alley arm', qty: 1 }] } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }));
const LINKS = POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12']);
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
const TOOL_JOB = ['pins', 'style', 'styleKind', 'leaders', 'leadOff', 'napBox']; // ((beta 7.66) leadOff: the lines off by default)
/** The app with the made-up project and the made-up template (desk: a computer); each export's job (its tool fields), report and DXF kept. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: false, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (ids) => { for (const id of ids) { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'); g.fillStyle = '#d8e4ee'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#7a8796'; g.fillRect(285, 60, 30, 700);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); await window.__polecam.cef.keep(id, b); } }, POLES.map((p) => p[0]));
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_SQ);
  await page.evaluate(async (KEYS) => { // (each export's job (its tool fields), its items, its grid, its DXF: the builder run on the page, as the export runs it)
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ job: JSON.parse(JSON.stringify(Object.fromEntries(KEYS.filter((k) => k in job).map((k) => [k, job[k]])))), movable: JSON.parse(JSON.stringify(out.report.movable)), grid: JSON.parse(JSON.stringify(out.report.grid || null)), text: out.text }); return out; };
  }, TOOL_JOB);
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const tbOf = (page) => page.evaluate(() => window.__polecam.drwTb());
const kept = (page) => page.evaluate((n) => { const m = JSON.parse(localStorage.getItem('polecam.settings')).meta[n]; return { mvPin: m.mvPin || {}, mvStyle: m.mvStyle || {}, mvKind: m.mvKind || {} }; }, NAME);
const itemOf = async (page, id) => (await mvOf(page)).items.find((m) => m.id === id);
const full = (page, id) => page.evaluate((x) => window.__polecam.drwMvItem(x), id);
const sels = async (page) => (await mvOf(page)).sels;
const txtOpen = (page) => page.evaluate(() => !document.getElementById('drawTxtBox').hidden);
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
/** The Drawing opened (Back first to the main screen), looking at the route. */
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.4, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0006, LO0 + 0.0012]);
}
/** Until the plan is shown and not being made again (when: what else it must show); Edit on. */
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
/** Export › Plan drawing: the job's tool fields, the report's items and grid, the DXF. */
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 240; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
/** The PDF's drawing of an export (dxfpdf.js planList, as the PDF draws it): the two-point lines it draws for item id */
const pdfTwoPt = (page, e, id) => page.evaluate(async ([text, movable, grid, x]) => {
  if (!window.GeDxfPdf) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxfpdf.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const L = window.GeDxfPdf.planList(text, { movable, grid }), i = movable.findIndex((m) => m.id === x); let n = 0;
  for (let k = 0; k < L.items.length / 4; k++) { if (L.own[k] !== i || L.items[4 * k] !== 0) continue; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) if (L.subs[3 * q + 1] === 2) n++; }
  return n; }, [e.text, e.movable, e.grid, id]);
/** The Drawing's own drawing of an item now: its two-point lines (a line to its pole) */
const twoPt = async (page, id) => { const o = await page.evaluate((x) => window.__polecam.drwOwn(x), id); return o ? o.lines.filter((L) => L.length === 2).length : 0; };
/** The Drawing moved so that an item is well on the screen; its place then. */
async function see(page, id) {
  let m = await itemOf(page, id); assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 50 || m.x > R.l + R.w - 110 || m.y < R.t + 190 || m.y > R.t + R.h - 230) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = await itemOf(page, id); }
  return m;
}
/** Tapped (on its middle, or on its point: pt) until it is the one selected; how many taps it took. */
async function select(page, id, pt) {
  const m = await see(page, id); const [x, y] = pt ? await page.evaluate((q) => window.__polecam.drwPt(q), pt) : [m.x, m.y];
  for (let k = 1; k <= 6; k++) { await tap(page, x, y); await page.waitForTimeout(360); const s = await sels(page); if (s.length === 1 && s[0] === id) return k; }
  throw new Error(`${id} not selected at ${x}, ${y}: ${JSON.stringify(await sels(page))}; under it: ${JSON.stringify(await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y), [x, y]))}`);
}
const tbClick = (page, a, v) => page.evaluate(([a0, v0]) => { const g = document.querySelector(`#drawTb [data-a="${a0}"]`); const b = v0 != null ? g.querySelector(`button[data-v="${v0}"]`) : g; if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0} ${v0 || ''}: not on the toolbar`); b.click(); }, [a, v == null ? null : String(v)]);
/** the toolbar's More open */
async function more(page) { if (!(await page.evaluate(() => document.querySelector('#drawTb [data-a="xtra"]').getAttribute('aria-expanded') === 'true'))) await tbClick(page, 'xtra'); await page.waitForTimeout(120); }
const pressed = (T, a, v) => { const t = T.tools.find((x) => x.a === a); if (!t) return undefined; const b = v == null ? t : (t.seg || []).find((x) => x.v === v); return b ? b.pressed === 'true' : undefined; };
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(150); }
const centre = (page, E, N, mpp) => page.evaluate(([X, Y, m]) => { const d = window.devicePixelRatio || 1; window.__polecam.drwView({ cx: X, cy: Y, ...(m ? { sc: d / m } : {}) }); window.__polecam.drwRedraw(); }, [E, N, mpp || 0]);
const shot = async (page, name) => { if (SHOTS) { await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, name) }); } };
/** Plan style open (beside the Drawing on a computer), its section sec open */
async function planStyle(page, sec) { await page.click('#drawSetBtn'); await page.waitForTimeout(700); await page.evaluate((s) => { document.getElementById(s).open = true; }, sec); }
/** the plan made again after a change (n0: the preview shown before it) */
const again = (page, n0) => shown(page, (x) => x.n > n0);
/** a NAP box and its label as the DXF draws them: its INSERT's block and weight, its label's text and angle */
function napDxf(e, pid) {
  const D = dxfOf(e.text), m = e.movable.find((x) => x.id === `nap:${pid}`), t = e.movable.find((x) => x.id === `napt:${pid}`); assert.ok(m && t, `nap:${pid} and its label exported`);
  const I = m.handles.map((h) => D.ents.get(h)).find((x) => x && x.type === 'INSERT'), X = t.handles.map((h) => D.ents.get(h)).find((x) => x && /TEXT$/.test(x.type));
  return { b: g1(I, 2), lw: g1(I, 370), rot: +(g1(I, 50) || 0), lines: (D.blocks.get(g1(I, 2)) || []).filter((x) => /LINE|CIRCLE|ARC/.test(x.type)).map((x) => g1(x, 370)), s: g1(X, 1), a: +(g1(X, 50) || 0) };
}

test('157 (a computer): a NAP box drawn thick, its label along it reading upright; its Line, its label Level (This one, All like it), Undo, kept; Plan style › NAP boxes', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); let P = await shown(page);
  const N = await full(page, 'nap:s6'), L = await full(page, 'napt:s6');
  assert.equal(N.kind, 'nap'); assert.ok(N.canNow.lw && N.canNow.ta, 'the box: its Line, its label\'s angle'); assert.equal(L.kind, 'naptext'); assert.equal(L.par, 'nap:s6', 'its label a part of it');
  assert.ok(L.canNow.ta && L.canNow.text && L.canNow.rotate, 'the label: its angle, its text, turned'); assert.equal(L.ta, 'along');
  assert.ok(alongOf(L.box[4], N.box[4]) < 0.5 && up(L.box[4]), `along the box (${N.box[4]}), reading upright (${L.box[4]})`);
  await centre(page, N.box[0], N.box[1] - 8, 0.12); await shot(page, '157-default-computer.png');
  // the DXF: its block's copy, its INSERT 0.50 mm, its label along it
  let e = await exportPlan(page), x = napDxf(e, 's6'); assert.ok(!('napBox' in e.job), 'the default: no napBox');
  assert.ok(/^G-ESAA /.test(x.b) && !/THIN$/.test(x.b), x.b); assert.equal(x.lw, '50', '0.50 mm'); assert.ok(x.lines.length && x.lines.every((w) => w === '-2'), 'its lines: the INSERT\'s weight'); assert.equal(x.s, 'NAP');
  assert.ok(alongOf(x.a, x.rot) < 1e-3 && up(x.a), `the DXF: its label along it (${x.a}, the box ${x.rot})`);
  // the box's Line thicker (This one); its label Level (This one)
  await drawing(page); P = await shown(page);
  await select(page, 'nap:s6'); let T = await tbOf(page); assert.ok(T.main.includes('lw'), `its Line on the bar (${T.main})`);
  await tbClick(page, 'lw+'); await page.waitForTimeout(300); assert.deepEqual((await kept(page)).mvStyle['nap:s6'], { lw: 70 }, 'Thicker: 0.70 mm, this one');
  await select(page, 'napt:s6'); await more(page); T = await tbOf(page); assert.equal(pressed(T, 'napta', 'along'), true, 'Along the box pressed');
  await tbClick(page, 'napta', 'level'); P = await again(page, P.n); assert.deepEqual((await kept(page)).mvStyle['napt:s6'], { ta: 'level' });
  let l6 = await full(page, 'napt:s6'), l7 = await full(page, 'napt:s7'); assert.ok(angD(l6.box[4], 0) < 0.5, `Level (${l6.box[4]})`); assert.equal(l6.ta, 'level'); assert.ok(angD(l7.box[4], 0) > 45, 'the other one along its box');
  await centre(page, N.box[0], N.box[1] - 8, 0.12); await select(page, 'nap:s6'); await shot(page, '157-adjusted-computer.png');
  await centre(page, N.box[0] + 29, N.box[1] - 8, 0.12); await select(page, 'napt:s6'); await more(page); await shot(page, '157-adjusted-label-computer.png');
  e = await exportPlan(page); x = napDxf(e, 's6'); assert.equal(x.lw, '70', 'the DXF: 0.70 mm'); assert.ok(angD(x.a, 0) < 1e-3, 'its label level'); assert.equal(napDxf(e, 's7').lw, '50', 'the other one as it was');
  assert.deepEqual(e.job.style['nap:s6'], { lw: 70 }); assert.deepEqual(e.job.style['napt:s6'], { ta: 'level' });
  // Undo: back; All like it: every label level; its own Along over it
  await drawing(page); P = await shown(page);
  await page.click('#drawUndo'); await page.waitForTimeout(300); await page.click('#drawUndo'); P = await shown(page); await page.waitForTimeout(600); P = await shown(page);
  let K = await kept(page); assert.ok(!K.mvStyle['nap:s6'] && !K.mvStyle['napt:s6'], `Undo: back (${JSON.stringify(K.mvStyle)})`);
  l6 = await full(page, 'napt:s6'); assert.ok(alongOf(l6.box[4], N.box[4]) < 0.5, 'along again');
  await select(page, 'napt:s6'); await more(page); await tbClick(page, 'scope', 'kind'); await tbClick(page, 'napta', 'level'); P = await again(page, P.n);
  K = await kept(page); assert.deepEqual(K.mvKind.naptext, { ta: 'level' }, 'All like it'); for (const id of ['napt:s6', 'napt:s7']) assert.ok(angD((await full(page, id)).box[4], 0) < 0.5, `${id} level`);
  await select(page, 'napt:s7'); await more(page); await tbClick(page, 'scope', 'one'); await tbClick(page, 'napta', 'along'); P = await again(page, P.n);
  assert.deepEqual((await kept(page)).mvStyle['napt:s7'], { ta: 'along' }); assert.ok(alongOf((await full(page, 'napt:s7')).box[4], (await full(page, 'nap:s7')).box[4]) < 0.5, 'its own Along over All like it');
  // a label turned by hand, then Along: turned back
  await select(page, 'napt:s7'); await tbClick(page, 'rot+'); P = await shown(page); await page.waitForTimeout(500); P = await shown(page);
  assert.ok((await kept(page)).mvPin['napt:s7'] && (await kept(page)).mvPin['napt:s7'].rot != null, 'turned by hand'); assert.equal((await full(page, 'napt:s7')).ta, 'hand');
  await select(page, 'napt:s7'); await more(page); await tbClick(page, 'napta', 'along'); await page.waitForTimeout(400); P = await shown(page);
  assert.ok(!((await kept(page)).mvPin['napt:s7'] || {}).rot, 'Along: turned back'); assert.equal((await full(page, 'napt:s7')).ta, 'along');
  // Plan style › NAP boxes: lines Thin, labels Level (the job's napBox, the DXF); back to the default
  await page.keyboard.press('Escape'); await planStyle(page, 'stCab');
  assert.equal(await page.evaluate(() => document.querySelector('#stNapLw [data-v="50"]').getAttribute('aria-pressed')), 'true', 'Thick by default');
  await page.click('#stNapLw [data-v="thin"]'); await page.click('#stNapTa [data-v="level"]'); await page.waitForTimeout(200);
  assert.deepEqual(await page.evaluate(() => window.__polecam.style.pl().nap), { lw: 'thin', ta: 'level' });
  e = await exportPlan(page); assert.deepEqual(e.job.napBox, { lw: 'thin', ta: 'level' }); x = napDxf(e, 's7');
  assert.ok(/ THIN$/.test(x.b) && x.lw == null, `Thin: its block as the template draws it (${x.b}, ${x.lw})`); assert.ok(alongOf(x.a, x.rot) < 1e-3, 'its own Along kept');
  await drawing(page); await planStyle(page, 'stCab'); await page.click('#stNapLw [data-v="50"]'); await page.click('#stNapTa [data-v="along"]'); await page.waitForTimeout(200);
  e = await exportPlan(page); assert.ok(!('napBox' in e.job), 'back to the default');
  await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(800);
  K = await kept(page); assert.deepEqual(K.mvKind.naptext, { ta: 'level' }, 'kept with the project'); assert.deepEqual(K.mvStyle['napt:s7'], { ta: 'along' });
  assert.deepEqual(errors, []); await ctx.close();
});

test('157 (a phone): the box\'s Line and its label\'s Along / Level from the toolbar', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); let P = await shown(page); const N = await full(page, 'nap:s6');
  await centre(page, N.box[0], N.box[1] - 8, 0.12); await shot(page, '157-default-phone.png');
  await select(page, 'nap:s6'); await tbClick(page, 'lw+'); await page.waitForTimeout(300); assert.deepEqual((await kept(page)).mvStyle['nap:s6'], { lw: 70 });
  await select(page, 'napt:s6'); await more(page); await tbClick(page, 'napta', 'level'); P = await again(page, P.n);
  assert.ok(angD((await full(page, 'napt:s6')).box[4], 0) < 0.5, 'level');
  await centre(page, N.box[0], N.box[1] - 4, 0.12); await select(page, 'nap:s6'); await shot(page, '157-adjusted-phone.png'); await select(page, 'napt:s6'); await more(page); await shot(page, '157-adjusted-label-phone.png');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no page sideways');
  assert.deepEqual(errors, []); await ctx.close();
});

test('158 (a computer): Lines to the pole off: a pole\'s details, number and photo moved: no line on the Drawing, in the DXF or the PDF; on again: back; one label\'s own Line off', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  await planStyle(page, 'stPole'); await page.waitForTimeout(200); // ((beta 7.66) off as the app comes)
  assert.deepEqual(await page.evaluate(() => { const P = window.__polecam.style.pl(); return [P.lead, P.num.leader]; }), [{ photo: false, details: false, labels: false }, false], 'off');
  await drawing(page); let P = await shown(page); const IDS = ['lbl:s3', 'num:s4', 'ph:s5'];
  for (const id of IDS) {
    const m = await see(page, id); await select(page, id); await drag(page, m.x, m.y, 90, -70); await page.waitForTimeout(250);
    assert.equal(await twoPt(page, id), 0, `${id} moved: no line to its pole at once`);
    P = await shown(page); await page.waitForTimeout(800); P = await shown(page); assert.equal(await twoPt(page, id), 0, `${id}: none when the plan is made again`);
    const f = await full(page, id); assert.equal(f.how, 'by hand', `${id}: placed by hand`); await page.keyboard.press('Escape');
  }
  await see(page, 'lbl:s3'); await shot(page, '158-computer.png');
  let e = await exportPlan(page), D = dxfOf(e.text); assert.deepEqual(e.job.leaders, { photo: false, details: false, number: false, labels: false }); assert.equal(e.job.leadOff, true);
  for (const id of IDS) { const m = e.movable.find((x) => x.id === id); assert.equal(openLines(D, m).length, 0, `${id}: no line in the DXF`); assert.equal(await pdfTwoPt(page, e, id), 0, `${id}: none in the PDF`); }
  // on again: the lines back (the ones moved too)
  await drawing(page); await planStyle(page, 'stPole'); for (const k of ['photo', 'details', 'number']) await page.click(`#stLead [data-k="${k}"]`); await page.waitForTimeout(200);
  await drawing(page); P = await shown(page); for (const id of IDS) assert.ok(await twoPt(page, id) > 0, `${id}: its line back`);
  e = await exportPlan(page); D = dxfOf(e.text);
  for (const id of IDS) { const m = e.movable.find((x) => x.id === id); assert.ok(openLines(D, m).length > 0, `${id}: its line in the DXF`); assert.ok(await pdfTwoPt(page, e, id) > 0, `${id}: in the PDF`); }
  // one label's own Line off: moved, no line; the others as before (a label moved now: its line at once)
  await drawing(page); P = await shown(page);
  await select(page, 'lbl:s8'); await more(page); await tbClick(page, 'lead'); P = await again(page, P.n); assert.deepEqual((await kept(page)).mvStyle['lbl:s8'], { lead: false });
  let m = await see(page, 'lbl:s8'); await select(page, 'lbl:s8'); await drag(page, m.x, m.y, -80, -60); await page.waitForTimeout(250);
  assert.equal(await twoPt(page, 'lbl:s8'), 0, 'its own Line off: no line at once'); P = await shown(page); await page.waitForTimeout(800); P = await shown(page); assert.equal(await twoPt(page, 'lbl:s8'), 0, 'nor when made again');
  await page.keyboard.press('Escape'); m = await see(page, 'lbl:s7'); await select(page, 'lbl:s7'); await drag(page, m.x, m.y, -80, -60); await page.waitForTimeout(250);
  assert.ok(await twoPt(page, 'lbl:s7') > 0, 'another label moved: its line at once'); P = await shown(page); await page.waitForTimeout(800); P = await shown(page); assert.ok(await twoPt(page, 'lbl:s7') > 0, 'and when made again');
  e = await exportPlan(page); D = dxfOf(e.text); assert.equal(openLines(D, e.movable.find((x) => x.id === 'lbl:s8')).length, 0, 'lbl:s8: no line in the DXF'); assert.ok(openLines(D, e.movable.find((x) => x.id === 'lbl:s7')).length > 0, 'lbl:s7: its line');
  assert.deepEqual(errors, []); await ctx.close();
});

test('158 (a phone): Lines to the pole off, a pole\'s details moved: no line', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  await planStyle(page, 'stPole'); await page.waitForTimeout(200); // ((beta 7.66) off as the app comes)
  await drawing(page); await shown(page);
  const m = await see(page, 'lbl:s3'); await select(page, 'lbl:s3'); await drag(page, m.x, m.y, 60, -90); await page.waitForTimeout(250);
  assert.equal(await twoPt(page, 'lbl:s3'), 0, 'no line at once'); await shown(page); await page.waitForTimeout(800); await shown(page); assert.equal(await twoPt(page, 'lbl:s3'), 0, 'none when made again');
  await shot(page, '158-phone.png');
  assert.deepEqual(errors, []); await ctx.close();
});

test('155 (a computer): Esc clears the selection and its toolbar (Plan style beside: the selection first); a double-click selects an item without texts, opens a pole\'s details\' text', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); await shown(page);
  await select(page, 'guy:s3'); assert.equal((await tbOf(page)).hidden, false);
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.deepEqual(await sels(page), [], 'Esc: none selected'); assert.equal((await tbOf(page)).hidden, true, 'its toolbar closed');
  await select(page, 'nap:s6'); await more(page); await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.deepEqual(await sels(page), [], 'with More open: none selected'); assert.equal((await tbOf(page)).hidden, true);
  await select(page, 'guy:s3'); await page.click('#drawSetBtn'); await page.waitForTimeout(700);
  const open2 = () => page.evaluate(() => [...document.querySelectorAll('section.sheet:not([hidden])')].map((s) => s.id));
  assert.ok((await open2()).includes('drwStyle'), 'Plan style open'); assert.deepEqual(await sels(page), ['guy:s3']);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); assert.deepEqual(await sels(page), [], 'Esc: the selection first'); assert.ok((await open2()).includes('drwStyle'), 'Plan style still open');
  await page.keyboard.press('Escape'); await page.waitForTimeout(400); assert.ok(!(await open2()).includes('drwStyle'), 'Esc again: Plan style closed'); assert.ok((await open2()).includes('drawing'));
  // a double-click on a closure (its loop and cable under it): the closure, not the next one under it; two clicks a while apart: the next one
  const c2 = await see(page, 'clo:s2'), [x, y] = [c2.x, c2.y];
  const C = await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y).map((c) => c.id), [x, y]); assert.equal(C[0], 'clo:s2'); assert.ok(C.length > 1, `more under it (${C})`);
  await page.mouse.dblclick(x, y); await page.waitForTimeout(400); assert.deepEqual(await sels(page), ['clo:s2'], 'a double-click: selected'); assert.equal(await txtOpen(page), false, 'no text to edit');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  await page.mouse.click(x, y); await page.waitForTimeout(400); await page.mouse.click(x, y); await page.waitForTimeout(400); assert.notDeepEqual(await sels(page), ['clo:s2'], 'two clicks a while apart: the next one under it');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  // a double-click on a pole's details: its text (as before)
  const d = await see(page, 'lbl:s7'); await page.mouse.dblclick(d.x, d.y); await page.waitForTimeout(500); assert.equal(await txtOpen(page), true, 'a pole\'s details: Edit text');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await txtOpen(page), false); await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.deepEqual(await sels(page), []);
  assert.deepEqual(errors, []); await ctx.close();
});

test('155 (a phone): a double-tap selects an item without texts (not the next one under it), opens a pole\'s details\' text', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  const c2 = await see(page, 'clo:s2'), [x, y] = [c2.x, c2.y]; assert.equal((await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y).map((c) => c.id), [x, y]))[0], 'clo:s2');
  await page.touchscreen.tap(x, y); await page.waitForTimeout(90); await page.touchscreen.tap(x, y); await page.waitForTimeout(400);
  assert.deepEqual(await sels(page), ['clo:s2'], 'a double-tap: selected'); assert.equal(await txtOpen(page), false); assert.equal((await tbOf(page)).hidden, false, 'its toolbar');
  await tbClick(page, 'done'); await page.waitForTimeout(200); assert.deepEqual(await sels(page), [], '✕: none selected');
  const d = await see(page, 'lbl:s7'); await page.touchscreen.tap(d.x, d.y); await page.waitForTimeout(90); await page.touchscreen.tap(d.x, d.y); await page.waitForTimeout(500);
  assert.equal(await txtOpen(page), true, 'a pole\'s details: Edit text');
  assert.deepEqual(errors, []); await ctx.close();
});
