/* (beta 7.20, Drawing) Hide / Show on the Drawing's tools, the edits shown at once, and the closure label that renamed the site. Run: node --test
   tests/drawing-hide.spec.cjs (or python3 tests/run_all.py --only drawing-hide). The owner (on beta 7.19): "Add also on the editing tool the hide or unhide
   label/element icon so that the user can hide or unhide the same way as the CEF plan drawing does"; "under drawing, every edit reloads the drawing and it takes
   time for a large surveys.. is there a more faster way to do it?"; "error: Closure Label syncs with the Site Name. it should not be".
   The app (a computer, 1280 x 900; a phone, 360 x 780), the made-up As-Plan project of drawing-records.spec.cjs and the made-up template with the plan's blocks:
   - Hide (eye-off) on the toolbar and the right-click menu: the item gone from the plan at once (before the plan is made again), its record as it was (a NAP
     stays in its record); the row's orange eye says how many are hidden; Show hidden draws them faded, a tap selects one, Show (eye) brings it back at once;
     Undo and Redo; kept with the project (mvHide); the export's job leaves it out of the DXF (job.hide, never the preview's hideKeep), the preview keeps it in its
     drawing (hideKeep) so that Show is at once; on a 360 px phone the row still fits with the eye.
   - The edits shown at once: a text edited is drawn with its new lines before the plan made with it comes; the plan's job after the Drawing's edits (the last
     job with the edits as they are now) is the job planJob makes (drwJobCheck).
   - A closure's label (bubble): its FACING line edited stays the closure label's (the plan's text); the site's record keeps its name.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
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

const NAME = 'DEMO HIDE TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 8; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 4 ? (i - 4) * DD : 0), LO0 + Math.min(i, 4) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s6: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 4 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 4 * DD + 0.00008], [LA0 + 3 * DD + 0.0006, LO0 + 4 * DD + 0.00008]])] };
const KEYS = ['hide', 'hideKeep', 'text'];
/** The app with the made-up project and the made-up template on the phone (o.desk: a computer, else a phone o.w wide; o.pl: Plan style); each export's job
 *  (its hide, hideKeep, text), report and DXF kept. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1280, height: 900 } : { width: o.w || 360, height: 780 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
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
const liftOf = (page, id) => page.evaluate((x) => window.__polecam.drwLift()[x] || null, id);
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
const keptHide = (page) => page.evaluate((x) => Object.keys(JSON.parse(localStorage.getItem('polecam.settings')).meta[x].mvHide || {}), NAME);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.4, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0004, LO0 + 0.0008]);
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
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 50 || m.x > R.l + R.w - 110 || m.y < R.t + 190 || m.y > R.t + R.h - 230) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await tap(page, m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
/** The toolbar's Hide / Show: shown, its words, its icon. */
const hideTool = (page) => page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="hide"]'); return b && !b.hidden && !document.getElementById('drawTb').hidden ? { cap: b.querySelector('span').textContent, icon: b.querySelector('use').getAttribute('href'), title: b.title } : null; });
const tbClick = (page, a) => page.evaluate((a0) => { const b = document.querySelector(`#drawTb [data-a="${a0}"]`); if (!b || b.hidden || b.closest('[hidden]')) throw new Error(`${a0}: not on the toolbar`); b.click(); }, a);
/** The row's orange eye (Show hidden): shown, its words, pressed. */
const eyeOf = (page) => page.evaluate(() => { const b = document.querySelector('#drawIcons [data-a="showhid"]'), r = document.getElementById('drawIcons'); const bb = b.getBoundingClientRect(); return { shown: !b.hidden && !!b.offsetWidth, cap: `${b.querySelector('.hidn').textContent} ${b.querySelector('span').textContent.toLowerCase()}`, w: bb.width, h: bb.height, min: Math.min(...[...r.querySelectorAll('button')].filter((x) => x.offsetWidth).map((x) => x.getBoundingClientRect().width)), pressed: b.getAttribute('aria-pressed'), fits: r.scrollWidth <= r.clientWidth + 1, icon: b.querySelector('use').getAttribute('href') }; });
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };

test('Hide and Show (the eye): left off the plan at once, its record as it was; Show hidden draws it faded to select and Show again at once; Undo, Redo; kept; the export leaves it out', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  await drawing(page); let P = await shown(page);
  assert.equal((await eyeOf(page)).shown, false, 'nothing hidden: no eye in the row');
  // Hide a pole's details: the toolbar's eye-off, gone at once (before the plan is made again), off the selection; the row's eye says 1 hidden
  await select(page, 'lbl:s3'); let H = await hideTool(page); assert.deepEqual([H.cap, H.icon], ['Hide', '#ce-eyeoff'], `the toolbar's Hide: ${JSON.stringify(H)}`);
  let n0 = P.n, b0 = P.builds; await tbClick(page, 'hide'); // ((stage 26) no plan made for it: builds, not n, which the plan shown, edited at once (drwHideNow), takes too)
  assert.equal((await liftOf(page, 'lbl:s3') || {}).hide, true, 'left off the plan shown at once'); assert.equal((await pl(page)).builds, b0, '(before the plan is made again)');
  assert.deepEqual(await keptHide(page), ['lbl:s3'], 'kept with the project'); assert.deepEqual((await mvOf(page)).sels, [], 'off the selection');
  let E = await eyeOf(page); assert.ok(E.shown && E.cap === '1 hidden' && E.pressed === 'false', `the row's eye: ${JSON.stringify(E)}`);
  P = await again(page, n0); assert.equal(P.keepHid, true, 'the preview keeps it in its drawing (hideKeep)'); assert.equal((await liftOf(page, 'lbl:s3') || {}).hide, true, 'and leaves it off itself');
  assert.ok(await page.evaluate(() => window.__polecam.drwOwn('lbl:s3')), 'its lines and texts are in the preview\'s drawing');
  // a NAP hidden: its record keeps it (not a delete)
  const r6 = await recOf(page, 's6'); await select(page, 'nap:s6'); n0 = (await pl(page)).n; await tbClick(page, 'hide'); assert.equal((await liftOf(page, 'nap:s6') || {}).hide, true);
  assert.deepEqual(await recOf(page, 's6'), r6, 'the NAP\'s record as it was'); assert.equal((await eyeOf(page)).cap, '2 hidden');
  // Show hidden: both faded at once; one tapped is selected, the toolbar's eye says Show (the right-click menu too), Show: drawn again at once
  await page.click('#drawIcons [data-a="showhid"]'); E = await eyeOf(page); assert.equal(E.pressed, 'true'); assert.equal(E.icon, '#ce-eye');
  for (const id of ['lbl:s3', 'nap:s6']) { const L = await liftOf(page, id); assert.ok(L && L.ghost && !L.hide, `${id} faded: ${JSON.stringify(L)}`); }
  await select(page, 'lbl:s3'); H = await hideTool(page); assert.deepEqual([H.cap, H.icon], ['Show', '#ce-eye'], `on what is hidden: Show ${JSON.stringify(H)}`);
  await shot(page, 'hide-show-hidden.png');
  const m3 = await see(page, 'lbl:s3'); await page.mouse.click(m3.x, m3.y, { button: 'right' }); await page.waitForTimeout(250);
  const C = await page.evaluate(() => window.__polecam.drwCtx()); assert.ok(C.open && C.items.some((x) => x.a === 'hide' && x.cap === 'Show'), `the right-click menu: Show (${JSON.stringify(C.items.map((x) => [x.a, x.cap]))})`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  b0 = (await pl(page)).builds; await tbClick(page, 'hide'); assert.equal(await liftOf(page, 'lbl:s3'), null, 'Show: drawn as the plan has it, at once'); assert.equal((await pl(page)).builds, b0);
  assert.deepEqual(await keptHide(page), ['nap:s6']); assert.equal((await eyeOf(page)).cap, '1 hidden');
  // Undo: hidden again; Redo: shown
  await page.click('#drawUndo'); await page.waitForTimeout(200); assert.deepEqual((await keptHide(page)).sort(), ['lbl:s3', 'nap:s6'], 'Undo: hidden again'); assert.ok((await liftOf(page, 'lbl:s3')).ghost, '(faded: Show hidden is on)');
  await page.click('#drawRedo'); await page.waitForTimeout(200); assert.deepEqual(await keptHide(page), ['nap:s6'], 'Redo: shown again');
  // Show hidden off: the NAP left off again, off the selection
  await select(page, 'nap:s6'); await page.click('#drawIcons [data-a="showhid"]'); await page.waitForTimeout(150);
  assert.equal((await liftOf(page, 'nap:s6')).hide, true); assert.deepEqual((await mvOf(page)).sels, [], 'what is hidden off the selection'); assert.equal((await eyeOf(page)).pressed, 'false');
  // the plan's job after these edits: the job planJob makes
  const J = await page.evaluate(() => window.__polecam.drwJobCheck()); assert.ok(J && J.same && J.key, `the quick job is planJob's: ${JSON.stringify(J)}`);
  // the export: job.hide, no hideKeep; the DXF without the NAP's entities, the label's kept
  const ex = await exportPlan(page); assert.deepEqual(ex.job.hide, ['nap:s6'], 'the export\'s job'); assert.ok(!('hideKeep' in ex.job), 'never the preview\'s hideKeep');
  const nap = ex.movable.find((m) => m.id === 'nap:s6'); assert.ok(nap && nap.hidden && nap.handles.length === 0, `left out of the DXF: ${JSON.stringify(nap && { hidden: nap.hidden, handles: nap.handles })}`);
  assert.ok(ex.text.includes('PROP.POLE CC-9003'), 'the label shown again is in it');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the edits at once: a text edited drawn with its new lines before the plan comes; the closure label\'s FACING line is its own, the site keeps its name', async () => {
  const { ctx, page, errors } = await open({ desk: true, pl: { clo: { style: 'bubble' } } });
  await drawing(page); let P = await shown(page);
  // a pole's details: one more line, drawn at once
  await select(page, 'lbl:s5'); await tbClick(page, 'text'); await page.waitForTimeout(600);
  const t0 = await page.evaluate(() => window.__polecam.drwTxt().text), L1 = [...t0.split('\n'), 'DEMO NOTE'];
  await page.fill('#drawTxtArea', L1.join('\n')); let n0 = P.n; await page.click('#drawTxtYes'); await page.waitForTimeout(60);
  let L = await liftOf(page, 'lbl:s5'); assert.deepEqual(L && L.lines, L1, `its new lines at once: ${JSON.stringify(L)}`); assert.equal((await pl(page)).n, n0, '(before the plan is made again)');
  P = await again(page, n0); assert.equal(await liftOf(page, 'lbl:s5'), null, 'the plan made with it: as it prints');
  assert.ok((await page.evaluate(() => window.__polecam.drwPlan().perf)).quick, 'that plan\'s job: the last one with the edit (quick)');
  // the closure's bubble: its FACING line edited, kept as the label's; the site's record keeps its name
  const m = await see(page, 'clolbl:s2'); assert.ok(m, 'the closure\'s bubble'); await select(page, 'clolbl:s2'); await tbClick(page, 'text'); await page.waitForTimeout(600);
  const c0 = (await page.evaluate(() => window.__polecam.drwTxt().text)).split('\n'), k = c0.findIndex((x) => /^FACING /.test(x)); assert.ok(k >= 0, `a FACING line: ${JSON.stringify(c0)}`);
  assert.equal(c0[k], 'FACING DEMO SITE MIN9001', 'facing the site');
  const c1 = c0.slice(); c1[k] = 'FACING DEMO SITE MIN9001 SECTOR A'; await page.fill('#drawTxtArea', c1.join('\n')); n0 = (await pl(page)).n; await page.click('#drawTxtYes'); await page.waitForTimeout(300);
  assert.equal((await recOf(page, 't1')).poleId, 'DEMO SITE MIN9001', 'the site\'s name as it was (7.19 renamed it)');
  const T = await page.evaluate((x) => JSON.parse(localStorage.getItem('polecam.settings')).meta[x].mvText || {}, NAME); assert.deepEqual(T['clolbl:s2'], c1, 'the closure label\'s own text');
  P = await again(page, n0); const ex = await exportPlan(page);
  const site = ex.movable.find((x) => x.id === 'sitelbl:t1'), clo = ex.movable.find((x) => x.id === 'clolbl:s2');
  assert.ok(site.text.includes('DEMO SITE MIN9001') && !site.text.some((x) => /SECTOR A/.test(x)), `the site's label: ${JSON.stringify(site.text)}`);
  assert.ok(clo.text.includes('FACING DEMO SITE MIN9001 SECTOR A'), `the closure's label: ${JSON.stringify(clo.text)}`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a phone, 360 px: Hide on the toolbar (or under its More), the row with the orange eye still on one line', async () => {
  const { ctx, page, errors } = await open({ w: 360 });
  await drawing(page); await shown(page);
  await select(page, 'lbl:s3');
  const shownTool = await page.evaluate(() => { const b = document.querySelector('#drawTb [data-a="hide"]'); return !!b && !b.hidden && !b.classList.contains('ov'); });
  if (!shownTool) await page.evaluate(() => document.querySelector('#drawTb [data-a="xtra"]').click()); // (a phone: under More when the toolbar has no room)
  await tbClick(page, 'hide'); await page.waitForTimeout(200);
  assert.deepEqual(await keptHide(page), ['lbl:s3']); const E = await eyeOf(page); assert.ok(E.shown && E.fits, `the row with its eye fits 360 px: ${JSON.stringify(E)}`); assert.ok(E.min >= 44 && E.h >= 44, `its tools finger-sized: ${JSON.stringify(E)}`);
  await shot(page, 'hide-phone.png');
  assert.deepEqual(errors, []);
  await ctx.close();
});
