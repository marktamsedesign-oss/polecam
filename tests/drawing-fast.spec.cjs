/* (beta 7.21, fast edits) The Drawing's edits drawn at once, with the plan's places kept. Run: node --test tests/drawing-fast.spec.cjs (or python3
   tests/run_all.py --only drawing-fast). The owner (1 Dec, on beta 7.20): "edit on drawings: is there a much better way that the editing simply works fast
   enough without recalculation or redrawing the plan so much and eating time? make it more dynamic and intuitive editing like a professional way.."; asked,
   "Yes, keep everything in place". The app (a computer, 1280 x 900), a made-up As-Plan project of 14 poles, a tower, a closure and a NAP, and the made-up
   template with the plan's blocks:
   - Never edited: no places kept (the plan as 7.20 makes it). The first edit keeps the places of the plan shown (pmeta plLock; the phone's IndexedDB).
   - A pole's details and a number dragged: drawn there at once on the plan shown (no plan made for it, then or after), nothing else moved; the plan made
     again from nothing (Regenerate plan preview) is the same display list, and so is the export's (its job carries the places kept).
   - Hide and Show: at once, no plan made; shown again: the plan as it was.
   - A pole moved (its record): the plan made again with the places kept: what is not its own stays where it was.
   - Re-arrange automatically (the changed-by-hand list's foot; More): asked first, Cancel keeps them; the places let go and kept again from the plan made
     anew; Undo brings the places back (the plan as it was).
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn, chgOf } = require('./drawing-edit.cjs');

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

const NAME = 'DEMO FAST TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 14; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 7 ? (i - 7) * DD : 0), LO0 + Math.min(i, 7) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s10: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 7 * DD + 0.00008], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD + 0.00008]])] };

/** The app with the made-up project and the made-up template on the phone, on a computer; each export's job (its pins, whether it has the places kept),
 *  report and display list's hash kept. */
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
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
  await page.evaluate(async () => { // (each export's job, report and display list: the builder and the PDF's drawing code on the page, as the export runs them)
    for (const f of ['dxftpl.js', 'dxfpdf.js']) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = f; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ lock: job.lock ? Object.keys(job.lock.at).length : 0, prevEd: !!job.prevEd, numPin: JSON.parse(JSON.stringify(job.numPin || {})), lblPin: JSON.parse(JSON.stringify(job.lblPin || {})),
      movable: JSON.parse(JSON.stringify(out.report.movable.map((m) => ({ id: m.id, how: m.how, box: m.box })))), hash: window.__polecam.planListHash(out.text, out.report), list: window.__polecam.drwPlanList(out.text, out.report) }); return out; };
  });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const lockOf = (page) => page.evaluate(() => window.__polecam.planLock());
const hashOf = (page) => page.evaluate(() => window.__polecam.drwPlanHash());
const liftOf = (page, id) => page.evaluate((x) => window.__polecam.drwLift()[x] || null, id);
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.45, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0007, LO0 + 0.0013]);
}
/** Until a plan is shown, not being made, and (when) as wanted; Edit on. */
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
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
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 80 || m.x > R.l + R.w - 160 || m.y < R.t + 200 || m.y > R.t + R.h - 240) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await page.mouse.click(m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); }
/** Every item's box on the plan shown, by id. */
const boxes = async (page) => Object.fromEntries((await mvOf(page)).items.map((m) => [m.id, m.box.map((v) => +(+v).toFixed(4))]));
/** The ids whose box is not as before (B0), but for those named (skip: a test on the id). */
const movedOf = (B0, B1, skip) => Object.keys(B0).filter((id) => !(skip && skip(id)) && B1[id] && B0[id].some((v, k) => Math.abs(v - B1[id][k]) > 1e-3));
const listOf = (page) => page.evaluate(() => window.__polecam.drwPlanList());
/** Two display lists the same, item by item (each item's lines, fills, texts and pictures, by the item it draws), but for float noise: places within 1 cm (the
 *  PDF's numbers are rounded to 0.01 pt: a move drawn at once on the list can differ there from the plan made with it), its looks and words exactly. */
function sameList(A, B, msg) {
  const groups = (L) => { const out = new Map(); for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ix = L.items[4 * k + 1], ow = L.own ? L.own[k] : -1; let x;
    if (kind <= 2) { const st = L.styles[ix] || {}, subs = []; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < L.subs[3 * q + 1]; m++) pts.push([L.pts[2 * (L.subs[3 * q] + m)], L.pts[2 * (L.subs[3 * q] + m) + 1]]); subs.push({ pts, cl: L.subs[3 * q + 2] }); }
      x = { kind, st: JSON.stringify([st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, st.dash]), subs }; }
    else if (kind === 3) { const t = L.texts[ix]; x = { kind, s: t[0], f: t[1], c: t[2], m: t[3] }; } else { const im = L.images[ix]; x = { kind, s: im[0], m: im[1] }; }
    (out.get(ow) || out.set(ow, []).get(ow)).push(x); } return out; };
  const near = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return x.st === y.st && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => near(q[0], y.subs[i].pts[j][0]) && near(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  assert.deepEqual([A.origin, A.K], [B.origin, B.K], `${msg}: its origin and scale`);
  const GA = groups(A), GB = groups(B), bad = [];
  for (const ow of new Set([...GA.keys(), ...GB.keys()])) { const a = GA.get(ow) || [], b = GB.get(ow) || []; if (!(a.length === b.length && a.every((x, k) => same(x, b[k])))) bad.push(ow); }
  assert.deepEqual(bad, [], `${msg}: the items drawn otherwise (by report.movable index)`);
}
/** Regenerate plan preview: the plan made again from nothing (the places kept as they are); until it is shown. */
async function regen(page) {
  const n0 = (await pl(page)).made; await page.evaluate(() => { const b = document.getElementById('drawRegen'); if (b.hidden || b.disabled) throw new Error(`Regenerate: ${b.hidden ? 'hidden' : 'disabled'}`); b.click(); });
  return shown(page, (s) => s.made > n0);
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };

test('the first edit keeps the plan\'s places; a pole\'s details and a number dragged are drawn there at once (no plan made), nothing else moves; made again from nothing and exported: the same plan', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); let P = await shown(page);
  let K = await lockOf(page); assert.equal(K.meta, null, `never edited: no places kept (${JSON.stringify(K)})`); assert.equal(K.locked, false, 'the plan as 7.20 makes it');
  const B0 = await boxes(page), h0 = await hashOf(page);
  // a pole's details dragged: kept at once, drawn on the plan shown, nothing lifted over it, no plan made for it
  const m5 = await select(page, 'lbl:s5'); const n0 = P.made; await drag(page, m5.x, m5.y, 90, -70); await page.waitForTimeout(120);
  K = await lockOf(page); assert.ok(K.meta && K.meta.id && K.n > 20, `the plan's places kept at the first edit: ${JSON.stringify(K)}`); assert.equal(K.local, 1, 'drawn on the plan shown');
  P = await pl(page); assert.equal(P.made, n0 + 1, 'the plan shown with it at once'); assert.equal(P.busy, false, 'no plan being made');
  assert.deepEqual(Object.keys(await page.evaluate(() => window.__polecam.drwLift())), [], 'nothing drawn apart from the plan');
  let B1 = await boxes(page); assert.deepEqual(movedOf(B0, B1), ['lbl:s5'], 'only it moved');
  const sc = await page.evaluate(() => window.__polecam.drwMv().items.length && window.__polecam.drwPh().sc);
  assert.ok(Math.abs((B1['lbl:s5'][0] - B0['lbl:s5'][0]) * sc - 90) < 3 && Math.abs((B1['lbl:s5'][1] - B0['lbl:s5'][1]) * sc - 70) < 3, `where it was let go: ${B0['lbl:s5']} → ${B1['lbl:s5']} (${sc} px / m)`);
  assert.equal((await mvOf(page)).items.find((m) => m.id === 'lbl:s5').how, 'by hand');
  await page.waitForTimeout(1500); assert.equal((await pl(page)).made, n0 + 1, 'no plan made behind it');
  // a number dragged: the same
  const u9 = await select(page, 'num:s9'); await drag(page, u9.x, u9.y, -60, 45); await page.waitForTimeout(120);
  assert.equal((await lockOf(page)).local, 2); B1 = await boxes(page); assert.deepEqual(movedOf(B0, B1).sort(), ['lbl:s5', 'num:s9'], 'only those two moved');
  await page.waitForTimeout(800); assert.equal((await pl(page)).made, n0 + 2, 'no plan made behind it');
  await shot(page, 'fast-moved-at-once.png');
  const h1 = await hashOf(page), L1 = await listOf(page); assert.notEqual(h1, h0);
  // the plan made again from nothing with the places kept: the same display list (but for float noise); the export's is that plan's, bit for bit
  P = await regen(page); assert.equal(P.made, n0 + 3); assert.equal((await lockOf(page)).locked, true, 'made with the places kept');
  const h2 = await hashOf(page); sameList(L1, await listOf(page), 'made again from nothing: the plan drawn at once');
  assert.deepEqual(movedOf(B0, await boxes(page)).sort(), ['lbl:s5', 'num:s9']);
  const e = await exportPlan(page); assert.ok(e.lock > 20, `the export's job: the places kept (${e.lock})`); assert.equal(e.prevEd, false, 'never the preview\'s own extras');
  assert.equal(e.hash, h2, 'the export: the plan shown, item for item'); sameList(L1, e.list, 'the export: the plan drawn at once');
  assert.equal(e.movable.find((m) => m.id === 'lbl:s5').how, 'by hand'); assert.equal(e.movable.find((m) => m.id === 'num:s9').how, 'by hand');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Hide and Show at once, no plan made; shown again: the plan as it was; made again from nothing: the same', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); let P = await shown(page);
  const m3 = await select(page, 'lbl:s3'); await drag(page, m3.x, m3.y, 0, -60); await page.waitForTimeout(150); // (an edit: the places kept, the plan shown made with them)
  P = await regen(page); const h0 = await hashOf(page), n0 = P.made, L0 = (await lockOf(page)).local;
  await select(page, 'lbl:s6'); await page.evaluate(() => document.querySelector('#drawTb [data-a="hide"]').click()); await page.waitForTimeout(120);
  assert.equal((await liftOf(page, 'lbl:s6') || {}).hide, true, 'left off the plan shown at once');
  P = await pl(page); assert.equal(P.made, n0 + 1, 'the plan shown with it at once'); assert.equal(P.keepHid, true); assert.equal((await lockOf(page)).local, L0 + 1);
  await page.waitForTimeout(1200); assert.equal((await pl(page)).made, n0 + 1, 'no plan made behind it'); const h1 = await hashOf(page);
  P = await regen(page); assert.equal(await hashOf(page), h1, 'made again from nothing: the same'); assert.equal((await liftOf(page, 'lbl:s6') || {}).hide, true);
  // Show (More › Hidden › Show): at once; the plan as before it was hidden
  await page.evaluate(() => document.querySelector('#drawIcons [data-a="more"]').click()); await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelector('#drawIcoPop [data-a="hidden"]').click()); await page.waitForTimeout(150);
  const n1 = (await pl(page)).made; await page.evaluate(() => document.querySelector('#drawIcoPop [data-a="unhide"]').click()); await page.waitForTimeout(120);
  assert.equal(await liftOf(page, 'lbl:s6'), null, 'drawn as the plan has it, at once'); assert.equal((await pl(page)).made, n1 + 1);
  assert.equal(await hashOf(page), h0, 'the plan as before it was hidden');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a pole moved (its record): the plan made again with the places kept, what is not its own where it was; Re-arrange automatically: asked, let go, kept again; Undo: the places back', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  const m5 = await select(page, 'lbl:s5'); await drag(page, m5.x, m5.y, 70, -60); await page.waitForTimeout(150);
  let P = await regen(page); const B0 = await boxes(page);
  // the pole s12 dragged 50 px east: its record moves; the plan made with the places kept
  const r0 = await recOf(page, 's12'); await see(page, 'pole:s12'); const p = await page.evaluate(() => window.__polecam.drwPt('s12'));
  for (let k = 1; k <= 6; k++) { await page.mouse.click(p[0], p[1]); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === 'pole:s12') break; }
  assert.deepEqual((await mvOf(page)).sels, ['pole:s12']);
  const n0 = (await pl(page)).made; await drag(page, p[0], p[1], 50, 0);
  for (let k = 0; k < 60; k++) { const r = await recOf(page, 's12'); if (r.lon !== r0.lon) break; await page.waitForTimeout(100); }
  assert.notEqual((await recOf(page, 's12')).lon, r0.lon, 'its record moved');
  P = await shown(page, (s) => s.made > n0); assert.equal((await lockOf(page)).locked, true, 'made with the places kept');
  const own = (id) => /s1[123]\b|s1[123]-|-s1[123]\b/.test(id) || /^(span|cab|cable|run|len)/.test(id); // (its own and its spans' labels, and the cable's: they follow it)
  const B1 = await boxes(page), mv = movedOf(B0, B1, own); assert.deepEqual(mv, [], `nothing else moved: ${mv.map((id) => `${id} ${B0[id]} → ${B1[id]}`).join('; ')}`);
  assert.ok(B1['lbl:s5'] && B1['lbl:s5'].every((v, k) => Math.abs(v - B0['lbl:s5'][k]) < 1e-3), 'the details placed by hand where they were');
  // Re-arrange automatically: in the list's foot and under More; asked first (Cancel: kept)
  await page.click('#drawChg'); await page.waitForTimeout(200); assert.ok((await chgOf(page)).open, 'the changed-by-hand list');
  assert.equal(await page.evaluate(() => !!document.querySelector('#drawChgBox [data-c="rearrange"]')), true, 'Re-arrange automatically at its foot');
  await page.click('#drawChgBox [data-c="rearrange"]'); await page.waitForTimeout(300);
  const q = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, b: document.getElementById('askBox').textContent })); assert.ok(q && /Re-arrange automatically/.test(q.t), `asked first: ${JSON.stringify(q)}`);
  assert.match(q.b, /stays as you made it/); assert.match(q.b, /Undo/);
  await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((b) => b.textContent === 'Cancel').click()); await page.waitForTimeout(300);
  assert.ok((await lockOf(page)).meta.id, 'Cancel: the places kept');
  await page.evaluate(() => document.querySelector('#drawIcons [data-a="more"]').click()); await page.waitForTimeout(150);
  assert.equal(await page.evaluate(() => !!document.querySelector('#drawIcoPop [data-a="rearr"]')), false, 'not under More too ((beta 7.80, interface fix 18, changed on purpose) in the list only)'); await shot(page, 'fast-rearrange-more.png'); await page.keyboard.press('Escape'); if (!(await page.evaluate(() => !document.getElementById('drawChgBox').hidden))) await page.click('#drawChg'); await page.waitForTimeout(200);
  const n1 = (await pl(page)).made, id1 = (await lockOf(page)).meta.id, K1 = await page.evaluate(() => window.__polecam.planLockRead()); await page.evaluate(() => document.querySelector('#drawChgBox [data-c="rearrange"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => [...document.querySelectorAll('#askBox .row button')].find((b) => b.textContent === 'Re-arrange').click());
  P = await shown(page, (s) => s.made > n1); assert.equal((await lockOf(page)).locked, false, 'let go: the plan made anew, its places found again');
  assert.deepEqual((await mvOf(page)).undo.slice(-1), ['re-arranged automatically'], 'one Undo step');
  assert.equal((await mvOf(page)).items.find((m) => m.id === 'lbl:s5').how, 'by hand', 'what was placed by hand stays');
  for (let k = 0; k < 40 && !(await lockOf(page)).meta.id; k++) await page.waitForTimeout(100);
  const K = await lockOf(page); assert.ok(K.meta.id && K.meta.id !== id1 && K.n > 20, `its places kept again, from that plan: ${JSON.stringify(K)}`);
  // Undo: the places as they were, the plan as it was
  const n2 = (await pl(page)).made; await page.click('#drawUndo'); await page.waitForTimeout(200);
  P = await shown(page, (s) => s.made > n2); const K2 = await page.evaluate(() => window.__polecam.planLockRead());
  assert.deepEqual(K2.at, K1.at, 'the places back, as they were'); assert.equal((await lockOf(page)).locked, true);
  assert.deepEqual(movedOf(B1, await boxes(page)), [], 'Undo: the plan as it was before Re-arrange');
  assert.deepEqual(errors, []);
  await ctx.close();
});
