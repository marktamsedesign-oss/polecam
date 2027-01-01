/* (beta 7.22, automatic) Automatic On / Off on the Drawing. Run: node --test tests/drawing-auto.spec.cjs (or python3 tests/run_all.py --only drawing-auto).
   The owner (1 Dec, on beta 7.21): "allow also to put automatic/recalculation On or Off. allowing user to edit with great detail and freedom as they want it
   to be"; asked, "No rebuild at all while the user edit. Lengths, tables and BOQ update only if the PIN or MAP or any newly added elements is present … off is
   pointing to editing of elements and its placement". The app (a computer, 1280 x 900), the made-up As-Plan project of tests/drawing-fast.spec.cjs (14 poles,
   a tower, a closure and a NAP) and the made-up template with the plan's blocks:
   - Off (the button in the row of tools, per project, said on the plan): a sequence of edits of every kind (moved, a number, sized, a symbol sized, turned,
     coloured, hidden and shown, the draw order, Undo and Redo): no plan made for any of them (the worker's builds counted); the export is the plan shown,
     item by item (places within 1 cm).
   - Off, a pole moved (its record): drawn at once, "Values update at export · Update now" until the plan made in the background with the places kept comes:
     its span lengths then as the record says, nothing placed moved.
   - Update now (Off: the values now), On again (the plan made with the edits); a project of its own: On.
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

const NAME = 'DEMO AUTO TEST', T0 = '2026-11-01T08:00:00.000Z';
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
function sameList(A, B, msg, skip) {
  const groups = (L) => { const out = new Map(); for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ix = L.items[4 * k + 1], ow = L.own ? L.own[k] : -1; let x;
    if (kind <= 2) { const st = L.styles[ix] || {}, subs = []; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < L.subs[3 * q + 1]; m++) pts.push([L.pts[2 * (L.subs[3 * q] + m)], L.pts[2 * (L.subs[3 * q] + m) + 1]]); subs.push({ pts, cl: L.subs[3 * q + 2] }); }
      x = { kind, st: JSON.stringify([st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, st.dash]), subs }; }
    else if (kind === 3) { const t = L.texts[ix]; x = { kind, s: t[0], f: t[1], c: t[2], m: t[3] }; } else { const im = L.images[ix]; x = { kind, s: im[0], m: im[1] }; }
    (out.get(ow) || out.set(ow, []).get(ow)).push(x); } return out; };
  const near = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return x.st === y.st && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => near(q[0], y.subs[i].pts[j][0]) && near(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  assert.deepEqual([A.origin, A.K], [B.origin, B.K], `${msg}: its origin and scale`);
  const GA = groups(A), GB = groups(B), bad = [];
  for (const ow of new Set([...GA.keys(), ...GB.keys()])) { if (skip && skip.has(ow)) continue; const a = GA.get(ow) || [], b = GB.get(ow) || []; if (!(a.length === b.length && a.every((x, k) => same(x, b[k])))) bad.push(ow); }
  if (bad.length && process.env.DBG) for (const ow of bad.slice(0, 3)) { const a = GA.get(ow) || [], b = GB.get(ow) || []; console.log('BAD', ow, a.length, b.length); for (let k = 0; k < Math.max(a.length, b.length); k++) if (!a[k] || !b[k] || !same(a[k], b[k])) { console.log(' #' + k, JSON.stringify(a[k]).slice(0, 400)); console.log('  vs', JSON.stringify(b[k]).slice(0, 400)); break; } }
  assert.deepEqual(bad, [], `${msg}: the items drawn otherwise (by report.movable index)`);
}
/** Regenerate plan preview: the plan made again from nothing (the places kept as they are); until it is shown. */
async function regen(page) {
  const n0 = (await pl(page)).made; await page.evaluate(() => { const b = document.getElementById('drawRegen'); if (b.hidden || b.disabled) throw new Error(`Regenerate: ${b.hidden ? 'hidden' : 'disabled'}`); b.click(); });
  return shown(page, (s) => s.made > n0);
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };

/** The items hidden on the plan shown (the preview keeps them in its drawing, the Drawing leaves them off): their ids and report indexes. */
const hiddenOf = (page) => page.evaluate(() => { const ids = [], ix = []; for (let i = 0; ; i++) { const m = window.__polecam.drwMvAt(i); if (!m) break; if (m.hidden) { ids.push(m.id); ix.push(i); } } return { ids, ix }; });
const tb = (page, a) => page.evaluate((x) => { const b = document.querySelector(`#drawTb [data-a="${x}"]`); if (!b) throw new Error(`no tool ${x}`); b.click(); }, a);
const autoBtn = (page) => page.evaluate(() => { const b = document.querySelector('#drawIcons [data-a="auto"]'); return { hidden: b.hidden, pressed: b.getAttribute('aria-pressed'), cap: b.querySelector('span').textContent, title: b.title }; });

test('Automatic Off: edits of every kind drawn at once, no plan made for any; the export is the plan shown', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); let P = await shown(page);
  assert.equal(P.auto, true, 'On by default'); let A = await autoBtn(page); assert.deepEqual([A.hidden, A.pressed, A.cap], [false, 'false', 'Auto On']); assert.equal(P.autoSay, null, 'nothing said on the plan while On');
  await page.click('#drawIcons [data-a="auto"]'); await page.waitForTimeout(200);
  P = await pl(page); assert.equal(P.auto, false, 'Off'); A = await autoBtn(page); assert.deepEqual([A.pressed, A.cap], ['true', 'Auto Off']); assert.match(A.title, /no plan is made/);
  assert.equal(P.autoSay, 'Automatic: Off', 'said plainly on the plan');
  assert.equal(await page.evaluate(() => window.__polecam.S.meta['DEMO AUTO TEST'].autoOff), true, 'kept with the project');
  const b0 = P.builds, B0 = await boxes(page), steps = [];
  const step = async (what, fn) => { const n0 = (await pl(page)).offLocal; await fn(); await page.waitForTimeout(150); const s = await pl(page); steps.push(`${what}: ${s.offLocal - n0}`); assert.equal(s.offMade, 0, `${what}: drawn at once (nothing made for it: ${s.offMade})`); assert.ok(s.offLocal > n0, `${what}: drawn at once`); assert.equal(s.busy, false, `${what}: no plan being made`); };
  // moved: a pole's details, a number
  await step('details moved', async () => { const m = await select(page, 'lbl:s5'); await drag(page, m.x, m.y, 80, -60); });
  await step('number moved', async () => { const m = await select(page, 'num:s9'); await drag(page, m.x, m.y, -50, 40); });
  // sized: a label's texts, a symbol
  await step('text larger', async () => { await select(page, 'lbl:s3'); await tb(page, 'h+'); });
  await step('symbol larger', async () => { await select(page, 'pole:s7'); await tb(page, 's+'); });
  // turned, coloured
  await step('turned', async () => { await select(page, 'lbl:s11'); await tb(page, 'rot+'); });
  await step('coloured', async () => { await select(page, 'lbl:s3'); await tb(page, 'color'); await page.waitForTimeout(80); await page.evaluate(() => { const b = [...document.querySelectorAll('#drawTbPal button[data-v]')].find((x) => x.dataset.v === '1'); if (!b) throw new Error('no red'); b.click(); }); });
  // hidden, the draw order
  await step('hidden', async () => { await select(page, 'num:s6'); await tb(page, 'hide'); });
  await step('to front', async () => { await select(page, 'lbl:s9'); await tb(page, 'front'); });
  // Undo and Redo
  await step('Undo', async () => { await page.click('#drawUndo'); });
  await step('Redo', async () => { await page.click('#drawRedo'); });
  console.log(`  ${steps.join('; ')}`);
  await page.waitForTimeout(1200); P = await pl(page); assert.equal(P.builds, b0, `no plan made for any of them (${P.builds - b0})`);
  const B1 = await boxes(page), mv = movedOf(B0, B1).sort(); assert.ok(mv.includes('lbl:s5') && mv.includes('num:s9') && mv.includes('lbl:s3') && mv.includes('lbl:s11'), `the items edited: ${mv}`);
  const L1 = await listOf(page), hid = await hiddenOf(page); assert.deepEqual(hid.ids, ['num:s6'], 'the item hidden: kept in the preview\'s drawing (left off by the Drawing), left out of the export');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'auto-off-edits.png') });
  // the export: the plan made with the edits and the places kept is the plan shown
  const e = await exportPlan(page); assert.ok(e.lock > 20, `the export's job: the places kept (${e.lock})`); sameList(L1, e.list, 'the export: the plan shown', new Set(hid.ix));
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** An item's texts on the plan shown (its words, by its report index). */
const wordsOf = (page, id) => page.evaluate((x) => { let i = -1; for (let k = 0; ; k++) { const m = window.__polecam.drwMvAt(k); if (!m) break; if (m.id === x) { i = k; break; } } if (i < 0) return null; const L = window.__polecam.drwPlanList(); const out = []; for (let k = 0; k < L.items.length / 4; k++) if (L.own[k] === i && L.items[4 * k] === 3) out.push(L.texts[L.items[4 * k + 1]][0]); return out; }, id);

test('Automatic Off: a pole moved (its record) drawn at once, its values wait ("Values update at export"), then come from the plan made with the places kept: its spans\' lengths, nothing placed moved', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  const m5 = await select(page, 'lbl:s5'); await drag(page, m5.x, m5.y, 70, -50); await page.waitForTimeout(150); // (an edit: the places kept)
  await regen(page); await page.evaluate(() => window.__polecam.drwAuto(false)); await page.waitForTimeout(100);
  let P = await pl(page); assert.equal(P.auto, false); const b0 = P.builds, B0 = await boxes(page), w0 = [await wordsOf(page, 'span:s11|s12'), await wordsOf(page, 'span:s12|s13')];
  assert.ok(w0[0] && w0[0].length && w0[1] && w0[1].length, `the spans' lengths on the plan: ${JSON.stringify(w0)}`);
  // the pole s12 dragged 60 px east: its record moves
  const r0 = await recOf(page, 's12'); await see(page, 'pole:s12'); const p = await page.evaluate(() => window.__polecam.drwPt('s12'));
  for (let k = 1; k <= 6; k++) { await page.mouse.click(p[0], p[1]); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === 'pole:s12') break; }
  assert.deepEqual((await mvOf(page)).sels, ['pole:s12']);
  await drag(page, p[0], p[1], 60, 0);
  for (let k = 0; k < 60; k++) { const r = await recOf(page, 's12'); if (r.lon !== r0.lon) break; await page.waitForTimeout(50); }
  assert.notEqual((await recOf(page, 's12')).lon, r0.lon, 'its record moved');
  P = await pl(page); assert.equal(P.valWait, true, 'its values wait'); assert.match(P.autoSay || '', /^(Values update at export · Update now|Updating values…)$/, `said on the plan: ${P.autoSay}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'auto-values-wait.png') });
  for (let k = 0; k < 240; k++) { P = await pl(page); if (!P.valWait && !P.busy) break; await page.waitForTimeout(250); }
  assert.equal(P.valWait, false, 'the values came'); assert.equal(P.autoSay, 'Automatic: Off'); assert.equal(P.builds, b0 + 1, `one plan made, in the background (${P.builds - b0})`);
  const w1 = [await wordsOf(page, 'span:s11|s12'), await wordsOf(page, 'span:s12|s13')]; assert.notDeepEqual(w1, w0, `its spans' lengths as its record says now: ${JSON.stringify(w0)} → ${JSON.stringify(w1)}`);
  const own = (id) => /s1[123]\b|s1[123]-|-s1[123]\b/.test(id) || /^(span|cab|cable|run|len)/.test(id); // (its own and its spans' labels, and the cable's: they follow it)
  const B1 = await boxes(page), mv = movedOf(B0, B1, own); assert.deepEqual(mv, [], `nothing placed moved: ${mv.map((id) => `${id} ${B0[id]} → ${B1[id]}`).join('; ')}`);
  assert.ok(B1['lbl:s5'].every((v, k) => Math.abs(v - B0['lbl:s5'][k]) < 1e-3), 'the details placed by hand where they were');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Update now (Off: the values now, nothing moves; the command REGEN calls it), On again (the plan made with the edits), per project', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  await page.evaluate(() => window.__polecam.drwAuto(false)); await page.waitForTimeout(100);
  const m7 = await select(page, 'lbl:s7'); await drag(page, m7.x, m7.y, -60, 50); await page.waitForTimeout(150); await tb(page, 'h+'); await page.waitForTimeout(150);
  let P = await pl(page); const b0 = P.builds, L0 = await listOf(page), hid = await hiddenOf(page);
  assert.equal(P.offMade, 0, `drawn at once: ${JSON.stringify(await page.evaluate(() => window.__polecam.LOG.all().filter((x) => /draw\.off/.test(JSON.stringify(x))).slice(-4)))}`);
  await page.evaluate(() => window.__polecam.drwUpdateNow()); for (let k = 0; k < 240; k++) { P = await pl(page); if (!P.valWait && !P.busy && P.builds > b0) break; await page.waitForTimeout(250); }
  assert.equal(P.builds, b0 + 1, 'Update now: one plan made'); assert.equal(P.auto, false, 'still Off'); sameList(L0, await listOf(page), 'Update now: the plan as shown', new Set(hid.ix));
  // On again: the plan made with the edits (as beta 7.21 makes it), the same
  await page.click('#drawIcons [data-a="auto"]'); for (let k = 0; k < 240; k++) { P = await pl(page); if (P.auto && !P.busy) break; await page.waitForTimeout(250); }
  assert.equal(P.auto, true); assert.equal(P.autoSay, null, 'nothing said on the plan'); sameList(L0, await listOf(page), 'On again: the plan as shown', new Set(hid.ix));
  assert.equal(await page.evaluate(() => window.__polecam.S.meta['DEMO AUTO TEST'].autoOff), undefined, 'On: nothing kept');
  assert.deepEqual(errors, []);
  await ctx.close();
});
