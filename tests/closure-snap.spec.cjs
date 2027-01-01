/* (stage 37, item 143) The owner: "allow the closure, if the user wants, that it will snap on the end of the cables on a pole", then: "closure/dummy NAP should
   snap on the end connecting both ends of the 2 or more cables or end of cables + on the cable as well connecting by intersecting cable end to that cable" (on
   the As-Plan Drawing). Run: node --test tests/closure-snap.spec.cjs (or python3 tests/run_all.py --only closure-snap).
   The app (a computer, 1366 x 768; a phone, 390 x 844), a made-up As-Plan project: a site and poles s1 – s8 with five RUNs: RUN 1 (site → s2), RUN 2 (s2 → s6),
   RUN 3 (s2 → n1, north) so three cables' ends meet at s2, where a hybrid closure is; RUN 4 (s4 → r1, south) branching off RUN 2 at s4, where another closure is
   (a cable's end on a cable passing); RUN 5 (s6 → s8), RUN 2's and 5's ends meeting at s6, where a dummy NAP box is; (stage 38, item 144) RUN 6 (s7 → w1,
   west) branching off RUN 5 at s7, where an LCP pin stands on its pole; RUN 7 (s8 → s9), RUN 5's and 7's ends meeting at s8, where a NAP (1x8) is. The
   made-up template with the plan's blocks (its NAP block copied as a dummy NAP's and an LCP's, so that each box is drawn). The closures start slid along
   their cable (their pins).
   - a closure held on the Drawing (Edit) knows where the cables meet at its pole (the plan's junctions: the three ends at s2; RUN 4's end on RUN 2 at s4), and
     nothing else there (not the pole itself); brought near one, it snaps onto it (the pink ring and its name: the drag's end); let go there: kept (on its
     cable: its along; off it: job.pins[id] { at, end: 1 }, exactly there), the plan made again with it there, its label with it; Undo puts it back; the
     export's job and DXF have it there;
   - More › Snap › Cable ends off: no snapping (the closure slides along its cable only, as before); on again;
   - a dummy NAP box snaps the same way (where RUN 2's and 5's ends meet; its pin's at); (stage 38, item 144; the owner: "all nap box should be working the
     same way") so do a NAP (where RUN 5's and 7's ends meet at s8) and an LCP pin on its pole (on RUN 5 where RUN 6 starts at s7): the same snap points,
     the ring, kept (its pin's at), the plan drawing it there with its ID, Undo, More › Snap › Cable ends off, Alt (a computer) free, the export;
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
const { withBlocks } = require('./seed-blocks.cjs');

const root = path.resolve(__dirname, '..', 'app');
const FX = path.join(__dirname, 'fixtures');
// (the made-up template; its NAP block copied under the names the plan gives a dummy NAP's and an LCP's blocks, so that each box is drawn)
const SEED = withBlocks(fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8'), 'proposed NAP', ['dummy nap', 'proposed LCP']);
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
POLES.push(['n1', 'CC-9011', LA0 + DD, LO0 + DD], ['r1', 'CC-9012', LA0 - DD, LO0 + 3 * DD], ['s9', 'CC-9013', LA0 + 4 * DD, LO0 + 4 * DD], ['w1', 'CC-9014', LA0 + 2 * DD, LO0 + 3 * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { closure: true, closureId: 'CL-9004', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } },
  s6: { nap: true, napId: 'NAP-9006', boq: { owner: 'Electric', clamp: '8-10', napType: 'Dummy NAP', napSt: 'New' } }, s8: { nap: true, napId: 'NAP-9008', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} },
    { id: 'l7', project: NAME, element: 'NAP', poleId: 'LCP-9007', status: 'Proposed', lat: LA0 + 2 * DD, lon: LO0 + 4 * DD + 0.00002, accuracy: 4.2, created: '2026-11-01T08:10:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: { napType: 'LCP 1x4' } }]); // ((stage 38, item 144) an LCP pin by s7: on its pole)
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1, 8).map((p, i) => [POLES[i][0], p[0], 'F12']), ['s2', 'n1', 'F12'], ['s4', 'r1', 'F12'], ['s7', 'w1', 'F12'], ['s8', 's9', 'F12']];
const run = (n, path) => ({ n, cab: 'F12', side: 'auto', ex: false, path, fromSt: '', toSt: '' });
const FIBERS = [run(1, ['t1', 's1', 's2']), run(2, ['s2', 's3', 's4', 's5', 's6']), run(3, ['s2', 'n1']), run(4, ['s4', 'r1']), run(5, ['s6', 's7', 's8']), run(6, ['s7', 'w1']), run(7, ['s8', 's9'])];
const PINS = { 'clo:s2': { along: 9 }, 'clo:s4': { along: -9 } }; // (the closures slid along their cable to start)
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
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIBERS, PINS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: false, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIBERS, linksAt: '2026-11-01T08:30:00.000Z', cables24: true, mvPin: PINS } } }));
  }, { RECS, NAME, USER, LINKS, FIBERS, PINS });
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
/** The reminder of the splicing details still to make (the project has a route): closed. */
async function noAsk(page) { for (let i = 0; i < 3 && await page.isVisible('#askBox'); i++) { await page.evaluate(() => { const x = document.querySelector('#askBox .askx'); if (x) { x.click(); return; } const B = [...document.querySelectorAll('#askBox button')]; B[B.length - 1].click(); }); await page.waitForTimeout(400); } }
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await noAsk(page);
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
  /** clo held, brought onto its target of kind why where the cables meet, held there (a screenshot), let go: kept; the plan made again draws it there. */
  async function snapOnto(page, id, why, name) {
    const c0 = await full(page, id); let m = await select(page, id); const H = await hold(page, m.x, m.y); let D = (await mvOf(page)).drag;
    assert.ok(D && D.id === id && Array.isArray(D.ends), `held: ${JSON.stringify(D)}`);
    assert.ok(D.ends.length >= 1 && D.ends.every((e) => ['ends', 'tee', 'end', 'box'].includes(e.why)), `${id}: only where the cables meet (${JSON.stringify(D.ends)})`);
    const T = D.ends.find((e) => e.why === why); assert.ok(T, `${id}: ${why} among its targets (${JSON.stringify(D.ends)})`);
    const P = await px(page, T.q); await H.to(P[0] + 4, P[1] - 3); D = (await mvOf(page)).drag;
    assert.ok(D.end && D.end.why === why && Math.hypot(D.end.q[0] - T.q[0], D.end.q[1] - T.q[1]) < 1e-9, `snapped onto it: ${JSON.stringify(D.end)}`);
    await shot(page, `closure-snap-${name}-held-${dev}-${sz}.png`);
    const n0 = (await pl(page)).n; await H.up(); const t = await pinOf(page, id);
    if (T.on) assert.ok(t && t.along != null && !t.at && !t.end, `on its cable: its along (${JSON.stringify(t)})`); else { assert.ok(t && t.end === 1 && t.along == null, `off its cable: its at (${JSON.stringify(t)})`); near(c0.anchor[0] + t.at[0], T.q[0], 0.002, 'at (E)'); near(c0.anchor[1] + t.at[1], T.q[1], 0.002, 'at (N)'); }
    await again(page, n0); const c1 = await full(page, id); assert.equal(c1.how, 'by hand');
    assert.ok(Math.hypot(c1.box[0] - T.q[0], c1.box[1] - T.q[1]) < 0.5, `the plan draws it there (${c1.box} vs ${T.q})`); // (its box's middle: a pentagon's box sits a little off its centre; tests/drawing-snap.test.cjs checks the symbol's own point)
    await see(page, id); await shot(page, `closure-snap-${name}-kept-${dev}-${sz}.png`);
    return { c0, c1, T, P };
  }
  /** (stage 37, item 143; stage 38, item 144: any NAP box) a NAP box held: where it may snap at its pole (only where the cables meet), its target of kind why
   *  (n cable ends) among them; taken away from it first (not snapped), then brought onto it (the ring: a screenshot), let go: kept (its pin's at), the plan
   *  made again draws it there, its ID with it (a screenshot). o.alt (a computer): Alt held over it first, not snapped. */
  async function napSnap(page, id, why, n, name, o) {
    o = o || {}; const pid = id.slice(4), d0 = await full(page, id), i0 = await full(page, `idt:${pid}`); assert.ok(d0 && i0, `${id} and its ID on the plan`);
    let m = await select(page, id); assert.ok(await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="cloend"]'); return !!b && !b.hidden && !b.closest('[hidden]'); }), `Snap › Cable ends for ${id}`);
    if (d0.how !== 'by hand') assert.match(await page.textContent('#drawInfo'), /drag it to place it by hand, or onto where cables meet at its pole/, `${id}: the hint`);
    let H = await hold(page, m.x, m.y), D = (await mvOf(page)).drag; const J = D && D.ends && D.ends.find((e) => e.why === why);
    assert.ok(J && J.n === n && D.ends.every((e) => ['ends', 'tee', 'end'].includes(e.why)), `${id} held: ${JSON.stringify(D && D.ends)}`);
    await H.to(m.x + 90, m.y - 70); assert.equal((await mvOf(page)).drag.end, null, 'away: not snapped'); let n0 = (await pl(page)).n; await H.up(); await again(page, n0);
    const away = await pinOf(page, id); assert.ok(away && Array.isArray(away.at), `placed away: ${JSON.stringify(away)}`);
    m = await select(page, id); const R = await px(page, J.q); H = await hold(page, m.x, m.y);
    if (o.alt) { await page.keyboard.down('Alt'); await H.to(R[0] + 3, R[1] + 4); assert.equal((await mvOf(page)).drag.end, null, 'Alt held: free, not snapped'); await page.keyboard.up('Alt'); await H.to(R[0] - 2, R[1] + 3); }
    else await H.to(R[0] + 3, R[1] + 4);
    D = (await mvOf(page)).drag; assert.ok(D.end && D.end.why === why && D.end.n === n && Math.hypot(D.end.q[0] - J.q[0], D.end.q[1] - J.q[1]) < 1e-9, `${id} snapped: ${JSON.stringify(D.end)}`);
    await shot(page, `closure-snap-${name}-held-${dev}-${sz}.png`);
    n0 = (await pl(page)).n; await H.up(); const t = await pinOf(page, id); assert.ok(t && Array.isArray(t.at), `kept: ${JSON.stringify(t)}`);
    near(d0.anchor[0] + t.at[0], J.q[0], 0.011, 'its at: where the cables meet (E)'); near(d0.anchor[1] + t.at[1], J.q[1], 0.011, 'its at: where the cables meet (N)');
    await again(page, n0); const d1 = await full(page, id), i1 = await full(page, `idt:${pid}`); assert.equal(d1.how, 'by hand');
    near(d1.box[0], J.q[0], 0.05, 'the plan draws it there (E)'); near(d1.box[1], J.q[1], 0.05, 'the plan draws it there (N)');
    near(i1.box[0] - i0.box[0], d1.box[0] - d0.box[0], 0.05, 'its ID with it (E)'); near(i1.box[1] - i0.box[1], d1.box[1] - d0.box[1], 0.05, 'its ID with it (N)');
    await see(page, id); await shot(page, `closure-snap-${name}-kept-${dev}-${sz}.png`);
    return { J, d0, d1, away, R };
  }
  test(`${dev}: a closure snaps onto where cables meet at its pole (three cables' ends; a cable's end on a cable passing), is kept there (the plan, its label, the export), Undo; Cable ends off and on; a dummy NAP box, a NAP and an LCP pin too`, async () => {
    const { ctx, page, errors } = await open({ desk });
    await drawing(page); await shown(page);
    assert.equal(await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="cloend"]'); return b ? b.getAttribute('aria-pressed') : null; }), 'true', 'More › Snap › Cable ends: on unless turned off');
    const l0 = await full(page, 'clolbl:s2'), p2 = await full(page, 'pole:s2'); assert.ok(l0 && p2, 'the closure\'s label, its pole');

    // (a) s2: RUN 1's end and RUN 2's and RUN 3's starts meet there: the closure snapped onto that point (on its cable: its along), its label with it
    const A = await snapOnto(page, 'clo:s2', 'ends', 'ends');
    assert.equal(A.T.n, 3, 'three cables\' ends meet there');
    const l1 = await full(page, 'clolbl:s2'); near(l1.box[0] - l0.box[0], A.c1.box[0] - A.c0.box[0], 0.6, 'its label with it (E)'); near(l1.box[1] - l0.box[1], A.c1.box[1] - A.c0.box[1], 0.6, 'its label with it (N)');

    // Undo: where it was (slid along its cable)
    const n1 = (await pl(page)).n; await page.click('#drawUndo'); await page.waitForTimeout(300); assert.deepEqual(await pinOf(page, 'clo:s2'), PINS['clo:s2'], 'Undo: its pin as it was');
    await again(page, n1); const c2 = await full(page, 'clo:s2'); near(c2.box[0], A.c0.box[0], 0.01, 'Undo: where it was (E)'); near(c2.box[1], A.c0.box[1], 0.01, 'Undo: where it was (N)');

    // (b) s4: RUN 4's end on RUN 2 passing: the closure snapped onto where they meet
    await snapOnto(page, 'clo:s4', 'tee', 'tee');

    // More › Snap › Cable ends off: no snapping, along its cable only; on again
    let m = await select(page, 'clo:s2'); await tbClick(page, 'cloend'); await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false, 'off: kept on this phone or computer');
    assert.equal(await page.evaluate(() => document.querySelector('#drawTb [data-a="cloend"]').getAttribute('aria-pressed')), 'false');
    m = (await mvOf(page)).items.find((x) => x.id === 'clo:s2'); let H = await hold(page, m.x, m.y); await H.to(A.P[0], A.P[1]); let D = (await mvOf(page)).drag; assert.equal(D.end, null, 'off: not snapped');
    const n3 = (await pl(page)).n; await H.up(); let t = await pinOf(page, 'clo:s2'); assert.ok(t && t.along != null && !t.at && !t.end, `off: along its cable only (${JSON.stringify(t)})`);
    await again(page, n3); await select(page, 'clo:s2'); await tbClick(page, 'cloend'); await page.waitForTimeout(150);
    assert.notEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false, 'on again');

    // a dummy NAP box: taken away from its pole, then snapped onto where RUN 2's and RUN 5's ends meet at s6, kept there (its pin's at)
    const { J: J6 } = await napSnap(page, 'nap:s6', 'ends', 2, 'dummy-nap');

    // (stage 38, item 144) a NAP (1x8) the same way: onto where RUN 5's and RUN 7's ends meet at s8 (on a computer, Alt held over it first: free); Undo
    const N8 = await napSnap(page, 'nap:s8', 'ends', 2, 'nap-ends', { alt: desk });
    const n5 = (await pl(page)).n; await page.click('#drawUndo'); await page.waitForTimeout(300); assert.deepEqual(await pinOf(page, 'nap:s8'), N8.away, 'Undo: the NAP\'s pin as it was');
    await again(page, n5); const u8 = await full(page, 'nap:s8'); near(u8.box[0], u8.anchor[0] + N8.away.at[0], 0.05, 'Undo: where it was (E)'); near(u8.box[1], u8.anchor[1] + N8.away.at[1], 0.05, 'Undo: where it was (N)');
    // Cable ends off: the NAP not snapped; on again
    m = await select(page, 'nap:s8'); await tbClick(page, 'cloend'); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false);
    m = (await mvOf(page)).items.find((x) => x.id === 'nap:s8'); H = await hold(page, m.x, m.y); await H.to(N8.R[0] + 3, N8.R[1] + 4); assert.equal((await mvOf(page)).drag.end, null, 'off: the NAP not snapped');
    let n6 = (await pl(page)).n; await H.up(); await again(page, n6); await select(page, 'nap:s8'); await tbClick(page, 'cloend'); await page.waitForTimeout(150);
    assert.notEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('polecam.settings')).drwCloEnd), false, 'on again');
    const N8b = await napSnap(page, 'nap:s8', 'ends', 2, 'nap-ends-again');

    // (stage 38, item 144) an LCP pin on its pole s7: onto where RUN 6 starts on RUN 5 passing (a tee)
    const L7 = await napSnap(page, 'nap:s7', 'tee', 0, 'lcp-tee');

    // the export's plan: the closures, the dummy NAP box, the NAP and the LCP where they were let go
    if (desk) {
      const L = await exportPlan(page); assert.deepEqual(L.pins['nap:s6'], await pinOf(page, 'nap:s6'), 'the export\'s job: the dummy NAP box\'s pin'); assert.deepEqual(L.pins['clo:s4'], await pinOf(page, 'clo:s4'), 'the closure\'s pin');
      const c4 = L.movable.find((x) => x.id === 'clo:s4'), dn = L.movable.find((x) => x.id === 'nap:s6'), c4d = await full(page, 'clo:s4'); assert.equal(c4.how, 'by hand');
      near(dn.box[0], J6.q[0], 0.05, 'the export: the dummy NAP box where the ends meet (E)'); near(dn.box[1], J6.q[1], 0.05, 'the export: (N)');
      for (const [id, J] of [['nap:s8', N8b.J], ['nap:s7', L7.J]]) { assert.deepEqual(L.pins[id], await pinOf(page, id), `the export's job: ${id}'s pin`); const x = L.movable.find((y) => y.id === id); near(x.box[0], J.q[0], 0.05, `the export: ${id} where the cables meet (E)`); near(x.box[1], J.q[1], 0.05, `the export: ${id} (N)`); }
      assert.ok(Math.hypot(c4.box[0] - c4d.box[0], c4.box[1] - c4d.box[1]) < 0.05, 'the export: the closure as the Drawing shows it');
    }
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
