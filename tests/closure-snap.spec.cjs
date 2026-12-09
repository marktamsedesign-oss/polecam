/* (stage 37, item 143) The owner: "allow the closure, if the user wants, that it will snap on the end of the cables on a pole" (on the As-Plan Drawing). Run:
   node --test tests/closure-snap.spec.cjs (or python3 tests/run_all.py --only closure-snap).
   The app (a computer, 1366 x 768; a phone, 390 x 844), a made-up As-Plan project (a site, 8 poles on one cable, a hybrid closure on s2, a dummy NAP box on s6)
   and the made-up template with the plan's blocks (its NAP block named as a dummy NAP's, so that the dummy NAP box is drawn):
   - a closure held on the Drawing (Edit) knows where it may snap at its pole (each span's cable line's end there, the cable at the pole, the pole); brought near
     one, it snaps onto it (the pink ring: the drag's end); let go there: kept (on its cable: its along; off it: job.pins[id] { at, end: 1 }, exactly there),
     the plan made again with it there, its label with it; Undo puts it back; the export's job and DXF have it there;
   - More › Snap › Cable ends off: no snapping (the closure slides along its cable only, as before); on again;
   - a dummy NAP box snaps the same way (its pin's at: on the pole);
   - by mouse on a computer, by finger on a phone; screenshots for a person to look at with SHOTS_DIR=folder.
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

const root = path.resolve(__dirname, '..');
const FX = path.join(__dirname, 'fixtures');
// (the made-up template; its NAP block named as the plan names a dummy NAP's block, so that a dummy NAP box is drawn)
const SEED = fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8').replace(/(\r?\n)proposed NAP(\r?\n)/g, '$1dummy nap$2');
const SHOTS = process.env.SHOTS_DIR || null;
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);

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

const NAME = 'DEMO CLOSURE SNAP', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } },
  s6: { nap: true, napId: 'NAP-9006', boq: { owner: 'Electric', clamp: '8-10', napType: 'Dummy NAP', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };

/** The app with the made-up project and template (o.desk: a computer, else a phone); each plan made kept (its job's pins, its report's items, its DXF). */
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
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-dummy-nap.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED);
  await page.evaluate(async () => {
    const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    if (!window.GeDxfTpl) await load('dxftpl.js');
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = []; // (built on the page, not in a worker: each plan kept)
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ pins: JSON.parse(JSON.stringify(job.pins || null)), movable: JSON.parse(JSON.stringify(out.report.movable)), text: out.text }); return out; };
  });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const full = (page, id) => page.evaluate((x) => window.__polecam.drwMvItem(x), id);
const pinOf = (page, id) => page.evaluate(([n, x]) => ((JSON.parse(localStorage.getItem('polecam.settings')).meta[n] || {}).mvPin || {})[x] || null, [NAME, id]);
const px = (page, q) => page.evaluate(([E, N]) => window.__polecam.drwPx(E, N), q);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.25, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0003, LO0 + 0.0010]);
}
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
const again = (page, n0) => shown(page, (x) => x.n > n0);
/** The item on the screen (brought to the middle of the Drawing first, where a finger reaches it). */
async function see(page, id) {
  let m = null; for (let k = 0; k < 150 && !m; k++) { m = (await mvOf(page)).items.find((x) => x.id === id); if (!m) await page.waitForTimeout(100); } assert.ok(m, `${id} on the plan`);
  await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(120);
  return (await mvOf(page)).items.find((x) => x.id === id);
}
const tap = (page, x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await tap(page, m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
/** Held by mouse or finger at (x, y) and lifted (moved a little): { to(x, y): moved there in steps, up(): let go }. */
async function hold(page, x, y) {
  let c = null, at = [x, y];
  if (page.__touch) { c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); } else { await page.mouse.move(x, y); await page.mouse.down(); }
  const step = async (X, Y) => { if (c) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X, y: Y }] }); else await page.mouse.move(X, Y); await page.waitForTimeout(16); };
  const to = async (X, Y) => { const [x0, y0] = at; for (let k = 1; k <= 10; k++) await step(x0 + (X - x0) * k / 10, y0 + (Y - y0) * k / 10); at = [X, Y]; await page.waitForTimeout(60); };
  await to(x + 14, y + 10);
  return { to, up: async () => { if (c) { await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); } else await page.mouse.up(); await page.waitForTimeout(300); } };
}
/** Export › Plan drawing: the job's pins, the plan's items. */
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden, n: window.__exp.length }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res && st.n) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.ok(e.length >= 1, 'a plan made'); return e[e.length - 1];
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
const tbClick = (page, a) => page.evaluate((a0) => { const b = document.querySelector(`#drawTb [data-a="${a0}"]`); if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0}: not on the toolbar`); b.click(); }, a);

for (const desk of [true, false]) {
  const dev = desk ? 'computer' : 'phone', sz = desk ? '1366x768' : '390x844';
  test(`${dev}: a closure snaps onto the pole or a cable's end at its pole, is kept there (the plan, its label, the export), Undo; Cable ends off and on; a dummy NAP box too`, async () => {
    const { ctx, page, errors } = await open({ desk });
    await drawing(page); let st = await shown(page);
    const c0 = await full(page, 'clo:s2'), l0 = await full(page, 'clolbl:s2'), p0 = await full(page, 'pole:s2');
    assert.ok(c0 && Array.isArray(c0.path) && c0.path.length > 1 && l0 && p0, 'the closure on its cable, its label, its pole');
    assert.equal(await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="cloend"]'); return b ? b.getAttribute('aria-pressed') : null; }), 'true', 'More › Snap › Cable ends: on unless turned off');

    // held: where it may snap; brought onto the pole: snapped (the pink ring), held there for the screenshot; let go: kept exactly there
    let m = await select(page, 'clo:s2'); let H = await hold(page, m.x, m.y), D = (await mvOf(page)).drag;
    assert.ok(D && D.id === 'clo:s2' && Array.isArray(D.ends), `held: ${JSON.stringify(D)}`);
    const why = D.ends.map((e) => e.why); assert.ok(why.includes('the pole') && (why.includes('cable end') || why.includes('the cable at the pole')), `its targets: ${JSON.stringify(D.ends)}`); // (the cable at the pole and a cable's end there: one target when they meet)
    const pole = D.ends.find((e) => e.why === 'the pole'); near(pole.q[0], p0.box[0], 1e-6, 'the pole target: the pole (E)'); near(pole.q[1], p0.box[1], 1e-6, 'the pole target: the pole (N)');
    const P = await px(page, pole.q); await H.to(P[0] + 4, P[1] - 3); D = (await mvOf(page)).drag;
    assert.ok(D.end && D.end.why === 'the pole', `snapped onto the pole: ${JSON.stringify(D.end)}`);
    await shot(page, `closure-snap-held-${dev}-${sz}.png`);
    const n0 = (await pl(page)).n; await H.up();
    let t = await pinOf(page, 'clo:s2'); assert.ok(t && t.end === 1 && Array.isArray(t.at) && t.along == null, `kept as its place: ${JSON.stringify(t)}`);
    near(c0.anchor[0] + t.at[0], p0.box[0], 0.002, 'at: the pole (E)'); near(c0.anchor[1] + t.at[1], p0.box[1], 0.002, 'at: the pole (N)');
    st = await again(page, n0);
    const c1 = await full(page, 'clo:s2'), l1 = await full(page, 'clolbl:s2'); assert.equal(c1.how, 'by hand');
    assert.ok(Math.hypot(c1.box[0] - p0.box[0], c1.box[1] - p0.box[1]) < 1, `the plan draws it on the pole (${c1.box} vs ${p0.box})`);
    near(l1.box[0] - l0.box[0], c1.box[0] - c0.box[0], 0.6, 'its label with it (E)'); near(l1.box[1] - l0.box[1], c1.box[1] - c0.box[1], 0.6, 'its label with it (N)');
    await see(page, 'clo:s2'); await shot(page, `closure-snap-kept-${dev}-${sz}.png`);

    // Undo: where it was
    const n1 = (await pl(page)).n; await page.click('#drawUndo'); await page.waitForTimeout(300); assert.equal(await pinOf(page, 'clo:s2'), null, 'Undo: its pin gone');
    await again(page, n1); const c2 = await full(page, 'clo:s2'); near(c2.box[0], c0.box[0], 0.01, 'Undo: where it was (E)'); near(c2.box[1], c0.box[1], 0.01, 'Undo: where it was (N)');

    // another target (a cable's end or the cable at the pole), as the plan keeps it: on the cable, its along; off it, its at
    m = await select(page, 'clo:s2'); H = await hold(page, m.x, m.y); D = (await mvOf(page)).drag;
    const other = D.ends.filter((e) => e.why !== 'the pole').sort((a, b) => Math.hypot(b.q[0] - pole.q[0], b.q[1] - pole.q[1]) - Math.hypot(a.q[0] - pole.q[0], a.q[1] - pole.q[1]))[0];
    const Q = await px(page, other.q); await H.to(Q[0] - 3, Q[1] + 2); D = (await mvOf(page)).drag; assert.ok(D.end && Math.hypot(D.end.q[0] - other.q[0], D.end.q[1] - other.q[1]) < 1e-6, `snapped onto ${other.why}: ${JSON.stringify(D.end)}`);
    const n2 = (await pl(page)).n; await H.up(); t = await pinOf(page, 'clo:s2');
    if (other.on) assert.ok(t && t.along != null && !t.at && !t.end, `on its cable: its along (${JSON.stringify(t)})`); else { assert.ok(t && t.end === 1 && t.along == null, `off its cable: its at (${JSON.stringify(t)})`); near(c0.anchor[0] + t.at[0], other.q[0], 0.002, 'at (E)'); }
    await again(page, n2); const c3 = await full(page, 'clo:s2'); assert.ok(Math.hypot(c3.box[0] - other.q[0], c3.box[1] - other.q[1]) < 1, `the plan draws it at ${other.why} (${c3.box} vs ${other.q})`);

    // More › Snap › Cable ends off: no snapping, along its cable only; on again
    m = await select(page, 'clo:s2'); await tbClick(page, 'cloend'); await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false, 'off: kept on this phone or computer');
    assert.equal(await page.evaluate(() => document.querySelector('#drawTb [data-a="cloend"]').getAttribute('aria-pressed')), 'false');
    m = (await mvOf(page)).items.find((x) => x.id === 'clo:s2'); H = await hold(page, m.x, m.y); await H.to(P[0], P[1]); D = (await mvOf(page)).drag; assert.equal(D.end, null, 'off: not snapped onto the pole');
    const n3 = (await pl(page)).n; await H.up(); t = await pinOf(page, 'clo:s2'); assert.ok(t && t.along != null && !t.at && !t.end, `off: along its cable only (${JSON.stringify(t)})`);
    await again(page, n3); await select(page, 'clo:s2'); await tbClick(page, 'cloend'); await page.waitForTimeout(150);
    assert.notEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false, 'on again');

    // a dummy NAP box: snapped onto its pole, kept there (its pin's at), the plan draws it there
    const d0 = await full(page, 'nap:s6'), q6 = await full(page, 'pole:s6'); assert.ok(d0 && q6, 'the dummy NAP box on the plan');
    m = await select(page, 'nap:s6'); assert.ok(await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="cloend"]'); return !!b && !b.hidden && !b.closest('[hidden]'); }), 'Snap › Cable ends for a dummy NAP box');
    H = await hold(page, m.x, m.y); D = (await mvOf(page)).drag; assert.ok(D && D.ends && D.ends.some((e) => e.why === 'the pole'), `held: ${JSON.stringify(D && D.ends)}`);
    const R6 = await px(page, [q6.box[0], q6.box[1]]); await H.to(R6[0] + 3, R6[1] + 4); D = (await mvOf(page)).drag; assert.ok(D.end && D.end.why === 'the pole', `the dummy NAP box snapped: ${JSON.stringify(D.end)}`);
    if (!desk) await shot(page, `closure-snap-dummy-nap-held-${dev}-${sz}.png`);
    const n4 = (await pl(page)).n; await H.up(); t = await pinOf(page, 'nap:s6'); assert.ok(t && Array.isArray(t.at), `kept: ${JSON.stringify(t)}`);
    near(d0.anchor[0] + t.at[0], q6.box[0], 0.011, 'its at: the pole (E)'); near(d0.anchor[1] + t.at[1], q6.box[1], 0.011, 'its at: the pole (N)');
    await again(page, n4); const d1 = await full(page, 'nap:s6'); near(d1.box[0], q6.box[0], 0.05, 'the plan draws it on the pole (E)'); near(d1.box[1], q6.box[1], 0.05, 'the plan draws it on the pole (N)');

    // the export's plan: the closure where it was let go (its pin, its DXF block on the cable), the dummy NAP box on its pole
    if (desk) {
      const L = await exportPlan(page); assert.deepEqual(L.pins['nap:s6'], await pinOf(page, 'nap:s6'), 'the export\'s job: the dummy NAP box\'s pin'); assert.ok(L.pins['clo:s2'], 'the closure\'s pin');
      const cl = L.movable.find((x) => x.id === 'clo:s2'), dn = L.movable.find((x) => x.id === 'nap:s6'); assert.equal(cl.how, 'by hand'); near(dn.box[0], q6.box[0], 0.05, 'the export: the dummy NAP box on its pole (E)'); near(dn.box[1], q6.box[1], 0.05, 'the export: (N)');
      assert.ok(Math.hypot(cl.box[0] - c3.box[0], cl.box[1] - c3.box[1]) < 0.05, 'the export: the closure as the Drawing shows it');
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
