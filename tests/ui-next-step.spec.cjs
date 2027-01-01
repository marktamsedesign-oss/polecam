/* (B5, interface fixes) The next step on the map strip: "Next: <step>", one plain line, the step's own button (#sumStep), Records on the right.
   Run: node --test tests/ui-next-step.spec.cjs (or python3 tests/run_all.py --only ui-next-step).
   A phone (390 x 844) with made-up projects:
   - An As-plan survey with a site, four poles, an ODF and a closure, and no route: "Next: Link the route" / "Join the poles in the order you
     captured them." / Link the route, which turns on route mode. Linked: "Next: Export the plan drawing" / Make the plan, which opens Export.
     Exported and backed up: "Next: Complete" opens Projects at Mark task complete. Completed: "Survey complete" / "Export again after any change."
   - Records (#sumRecords) opens the records; no text on the strip says "step N of M" and no step list shows on it.
   (beta 7.64, gallery button: changed on purpose) The phone's strip shows none of its words: its round button #sumIcon opens the records with the
   next step at their top (#listNext, the same words and step). So this phone reads the step and runs it the way its user does (nextStep,
   runStep, openRecords in tests/regression/_app.cjs); every text checked is the same as before. A completed PAT or cleanup shows no Next block.
   - A PAT shows its next step (Export the Deficiency List); a FAT with every fix accepted its own (Export the final Deficiency List); a completed
     PAT and a completed cleanup show no step part, as Projects' Next button is hidden for them.
   - A cleanup with an open item (visit mode): "Next: <pin> · Pole", the distance, and Open the pin opens its card.
   - 360 x 640 with the text size at 1.45: the strip fits the screen and covers neither the map buttons nor the bottom bar.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const { nextStep, runStep, openRecords } = require('./regression/_app.cjs'); // (beta 7.64) the strip's words on a phone: at the top of the records

const root = path.resolve(__dirname, '..', 'app');
let server, browser, base, ctx, page;
const errors = [];
const USER = { name: 'Mila Torres', mobile: '09170000006', email: 'mila@demo-telco.example', company: 'DEMO TELCO' };
const T0 = '2026-11-01T08:00:00.000Z', DONE = '2026-11-02T08:00:00.000Z';
const P = { plan: 'DEMO PLAN B5', pat: 'DEMO PAT B5', patDone: 'DEMO PAT DONE B5', cl: 'DEMO CLEANUP B5', clDone: 'DEMO CLEANUP DONE B5', fat: 'DEMO FAT B5' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036; // (about 40 m)
const sv = (id, el, poleId, k, extra) => ({ id, project: P.plan, element: el, poleId, poleType: el === 'Pole' ? 'Concrete' : undefined, status: 'Existing', lat: LA0, lon: LO0 + k * DD, created: `2026-11-01T08:0${Math.min(9, Math.max(0, k + 1))}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: el === 'Pole' ? { owner: 'Electric' } : {}, ...(extra || {}) });
const def = (st) => ({ id: `d-${Math.random().toString(36).slice(2, 8)}`, cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: null, status: st, stage: 'PAT', foundAt: T0, foundBy: USER.name, remarks: '',
  ...(st !== 'Open' ? { fixedAt: T0, fixedBy: 'DEMO CREW', fixedStage: 'Cleanup' } : {}), ...(st === 'Verified' ? { verifiedAt: T0, verifiedBy: USER.name, verifyStage: 'FAT' } : {}) });
const acc = (id, project, poleId, k, st) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId, poleType: 'Concrete', lat: LA0 + 0.002, lon: LO0 + k * DD, created: T0, updated: T0, takenAt: T0, by: USER.name, photos: [], details: [], defs: [def(st)] });
const RECS = [sv('s1', 'Site', 'DEMO SITE 1', -1, { siteKind: 'Tower' }), sv('p1', 'Pole', 'CC-7501', 0), sv('p2', 'Pole', 'CC-7502', 1), sv('p3', 'Pole', 'CC-7503', 2), sv('p4', 'Pole', 'CC-7504', 3),
  sv('f1', 'ODF', 'ODF-0001', 4), sv('c1', 'Closure', 'CL-0001', 1, { lat: LA0 + 0.00001 }),
  acc('a1', P.pat, 'CC-7511', 0, 'Open'), acc('a2', P.patDone, 'CC-7521', 1, 'Open'), acc('a3', P.cl, 'CC-7531', 2, 'Open'), acc('a4', P.clDone, 'CC-7541', 3, 'Rectified'), acc('a5', P.fat, 'CC-7551', 4, 'Verified')];
const LINKS = [['s1', 'p1', 'F12'], ['p1', 'p2', 'F12'], ['p2', 'p3', 'F12'], ['p3', 'p4', 'F12'], ['p4', 'f1', 'F12']];
const am = (stage, extra) => ({ mode: 'acceptance', stage, contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', ...(extra || {}) });
const META = { [P.plan]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] }, [P.pat]: am('PAT'), [P.patDone]: am('PAT', { completedAt: DONE }),
  [P.cl]: am('Cleanup', { fromPat: P.patDone }), [P.clDone]: am('Cleanup', { fromPat: P.patDone, completedAt: DONE }), [P.fat]: am('FAT', { fromPat: P.patDone, fromStage: 'Cleanup' }) };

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
  ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, USER, P, META }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: Object.values(P), project: P.plan, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, meta: META }));
  }, { RECS, USER, P, META });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

async function closeAll() {
  await page.evaluate(() => { const v = document.getElementById('vcClose'); if (v && v.getClientRects().length) v.click(); });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('section.sheet')].some((s) => !s.hidden)))) return; await page.goBack(); await page.waitForTimeout(250); }
}
async function use(name, meta) {
  await closeAll();
  await page.evaluate(([n, m]) => { const pc = window.__polecam; if (m) pc.S.meta[n] = { ...pc.S.meta[n], ...m }; pc.S.project = n; pc.persist(); pc.renderPoles(); }, [name, meta || null]);
  await page.waitForTimeout(500);
}
const strip = () => nextStep(page); // ((beta 7.64) on this phone: the round button, then the Next block at the top of the records)
const sheetOpen = (id) => page.waitForSelector(`#${id}:not([hidden])`, { timeout: 8000 });

test('As-plan, no route: "Next: Link the route", its line, Link the route turns on route mode; linked, the strip moves to Export the plan drawing', async () => {
  await use(P.plan);
  let s = await strip();
  assert.deepEqual([s.title, s.line, s.btn], ['Next: Link the route', 'Join the poles in the order you captured them.', 'Link the route']);
  assert.ok(s.shown && s.rec, 'the strip and Records show');
  assert.doesNotMatch(s.text, /step \d+ of \d+/i); assert.equal(s.list, 0, 'no step list on the strip');
  await runStep(page); await page.waitForTimeout(600);
  assert.ok(await page.evaluate(() => document.body.classList.contains('routing')), 'route mode is on');
  // linked (in capture order), route mode closed
  await page.evaluate((L) => { const pc = window.__polecam, n = pc.S.project; pc.S.meta[n] = { ...pc.S.meta[n], links: L }; pc.persist(); document.getElementById('routeBtn').click(); }, LINKS);
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => document.body.classList.contains('routing')), false);
  s = await strip();
  assert.deepEqual([s.title, s.line, s.btn], ['Next: Export the plan drawing', 'Make the plan as one PDF, or as AutoCAD files.', 'Make the plan']);
  await runStep(page); await sheetOpen('export'); await closeAll();
});

test('Records on the strip opens the records', async () => {
  await use(P.plan);
  await openRecords(page); await sheetOpen('list'); await closeAll(); // ((beta 7.64) on a phone: the round button)
});

test('exported and backed up: "Next: Complete" opens Projects at Mark task complete; completed: "Survey complete", Export again', async () => {
  const now = new Date(Date.now() + 60000).toISOString();
  await use(P.plan, { planAt: now, exports: { backup: now, dxf: now } });
  let s = await strip();
  assert.deepEqual([s.title, s.line, s.btn], ['Next: Complete', 'Finish the survey and make the completion report.', 'Complete']);
  assert.equal(await page.evaluate(() => document.getElementById('mapSummary').dataset.complete), '1');
  await runStep(page); await sheetOpen('projects'); await page.waitForTimeout(500);
  assert.ok(await page.evaluate(() => { const r = document.getElementById('doneBtn').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'Mark task complete in view');
  await use(P.plan, { completedAt: DONE });
  s = await strip();
  assert.deepEqual([s.title, s.line, s.btn], ['Survey complete', 'Export again after any change.', 'Export again']);
  await runStep(page); await sheetOpen('export'); await closeAll();
});

test('PAT and FAT show their next step; a completed PAT and a completed cleanup show no step part', async () => {
  await use(P.pat);
  let s = await strip();
  assert.deepEqual([s.title, s.line, s.btn], ['Next: Export the Deficiency List', 'The PDF to sign and the Excel to track the fixes.', 'Export']);
  await use(P.fat);
  s = await strip();
  assert.deepEqual([s.title, s.btn], ['Next: Export the final Deficiency List', 'Export']);
  for (const n of [P.patDone, P.clDone]) {
    await use(n); s = await strip();
    assert.equal(s.btn, null, `${n}: no step button`); if (s.where === 'strip') assert.doesNotMatch(s.title, /^Next:/, `${n}: the totals: ${s.title}`); else assert.equal(s.title, null, `${n}: no Next block at the top of the records`); // ((beta 7.64) a phone: the totals are not on the map)
    await page.click('#projectBtn'); await sheetOpen('projects'); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.getElementById('wfNext').hidden), true, `${n}: as Projects' Next button`); await closeAll();
    assert.ok(s.rec, 'Records still there');
  }
});

test('visit mode: "Next: <pin> · Pole", the distance, Open the pin opens its card', async () => {
  await use(P.cl);
  const s = await strip();
  assert.equal(s.title, 'Next: CC-7531 · Pole'); assert.match(s.line, /tap to open|GPS not ready yet|of you|at this pin/i); assert.equal(s.btn, 'Open the pin');
  await runStep(page); await page.waitForSelector('#visitCard:not([hidden])', { timeout: 8000 });
  assert.match(await page.textContent('#vcTitle'), /CC-7531/); await closeAll();
});

test('360 x 640, text size 1.45: the strip fits and covers neither the map buttons nor the bottom bar', async () => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => { const pc = window.__polecam; pc.S.textScale = 1.45; pc.persist(); document.documentElement.style.setProperty('--fs', '1.45'); });
  for (const [n, m] of [[P.plan, { links: [], completedAt: null }], [P.pat, null], [P.cl, null]]) {
    await use(n, m); await page.waitForTimeout(400);
    const g = await page.evaluate(() => {
      const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
      const ms = R(document.getElementById('mapSummary')), btns = [...document.querySelectorAll('.mapbtns > button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').map((b) => ({ id: b.id, ...R(b) }));
      const bar = R(document.getElementById('bottombar')), cap = R(document.getElementById('captureBtn')), step = document.getElementById('sumStep');
      return { ms, w: innerWidth, h: innerHeight, over: btns.filter((b) => hit(ms, b)).map((b) => b.id), bar: hit(ms, bar), cap: hit(ms, cap), step: step.hidden ? null : R(step), title: document.getElementById('sumTitle').textContent };
    });
    assert.ok(g.ms.l >= 0 && g.ms.r <= g.w && g.ms.t >= 0, `${n}: on the screen: ${JSON.stringify(g)}`);
    assert.deepEqual(g.over, [], `${n}: no map button under the strip: ${JSON.stringify(g)}`);
    assert.equal(g.bar, false, `${n}: clear of the bottom bar`); assert.equal(g.cap, false, `${n}: clear of Capture`);
    if (g.step) assert.ok(g.step.r <= g.w && g.step.b <= g.ms.b, `${n}: its button inside it`);
  }
  assert.deepEqual(errors, [], 'no page errors');
});
