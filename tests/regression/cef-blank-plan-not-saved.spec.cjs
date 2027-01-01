/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E4; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a CEF plan opened on a site pin and closed with nothing drawn (Done) was saved all the same, as a new plan of that pin; at a
   merge the blank plan, saved later, won over a teammate's real plan of the same pin and the real plan was marked gone, its photos with it.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E4: no blank CEF plan saved).
   A new plan is kept only once something is on it: an element, a run, a gate, a point of a cable, a photo, a label, a text changed on the Sheets,
   or site details typed other than the project's (cefDrawn in app.js). A plan already kept is saved as before.
   Run: node --test tests/regression/cef-blank-plan-not-saved.spec.cjs. Uses an isolated browser profile and a local HTTP server on a free port;
   every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', 'app');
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

const NAME = 'DEMO BLANK CEF TEST', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const SF = [['Project Name', 'DEMO RELOC'], ['Serial Number', 'OWO-0000-002'], ['PLA ID', 'DEMO-0002'], ['Site name', 'DEMO_SITE']];
/* two site pins: site1 with no name of its own (it takes the project's), site2 named in its record */
const RECS = [['site1', 'SITE-0001', 7.10490, 125.6030, 'Proposed'], ['site2', 'DEMO NORTH / DMO-N1', 7.10520, 125.6070, 'Existing']]
  .map(([id, poleId, lat, lon, status], i) => ({ id, project: NAME, element: 'Site', poleId, status, lat, lon, created: `2026-11-01T08:1${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name }));

/** A phone with the made-up project and its two site pins, no CEF plan yet. */
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, SF }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [], cables24: true, siteFields: SF } } }));
  }, { RECS, NAME, USER, SF });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length >= 1, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors };
}
/** The CEF plan of a site pin opened in its editor (a new one where the pin has none), as the app opens it. */
async function cef(page, pin) {
  assert.equal(await page.evaluate((p) => window.__polecam.cef.open(null, { pin: p }), pin), true);
  let fr = null;
  for (let i = 0; i < 80; i++) { await page.waitForTimeout(300); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); if (fr && await fr.evaluate(() => !!(window.CEF && CEF.ready && CEF.ready())).catch(() => false)) break; fr = null; }
  assert.ok(fr, 'the editor is ready');
  return fr;
}
/** Done, as a user taps it (it saves, then closes the editor). */
const done = async (page, fr) => { await fr.evaluate(() => document.getElementById('bDone').click()); await page.waitForTimeout(800); };
const plansOf = (page, pin) => page.evaluate((p) => window.__polecam.cef.plans().filter((q) => q.pin === p), pin);
const gone = (page) => page.evaluate(() => window.__polecam.cef.of().gone);
async function type(fr, k, v) {
  const sel = `#f_${k.replace(/\W/g, '_')}`;
  await fr.evaluate(() => { openTab = 'site'; tab = tabSync = 'site'; sel = null; refresh(true); }); await fr.waitForTimeout(300);
  await fr.fill(sel, v); await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), sel); await fr.waitForTimeout(250);
}

test('E4: a new CEF plan opened and closed with nothing drawn is not saved; drawn on, or its site details typed, it is', async () => {
  const { ctx, page, errors } = await open();
  try {
    let fr = await cef(page, 'site1');
    assert.equal(await fr.evaluate(() => ROOT.els.length + ROOT.runs.length), 0, 'a new, blank plan');
    await fr.evaluate(() => CEF.flush());
    assert.deepEqual(await plansOf(page, 'site1'), [], 'its save while open (the editor saves as the user works): nothing kept');
    await done(page, fr);
    assert.deepEqual(await plansOf(page, 'site1'), [], 'Done with nothing drawn: no plan kept for the pin');
    assert.deepEqual(await gone(page), {}, 'and nothing marked gone');
    assert.equal(await page.evaluate(() => window.__polecam.cef.plans().length), 0, 'no CEF plan at all in the project');

    /* opened again, something drawn: kept, with what was drawn */
    fr = await cef(page, 'site1');
    await fr.evaluate(() => { ROOT.els.push(newEl('cabin', 4, 4)); refresh(true); });
    await done(page, fr);
    const P = await plansOf(page, 'site1');
    assert.equal(P.length, 1, 'drawn on: the plan is kept');
    assert.deepEqual(P[0].sk.els.map((e) => e.t), ['cabin'], 'with what was drawn');

    /* a kept plan opened and closed again: still the one plan of the pin, as it was */
    fr = await cef(page, 'site1'); await done(page, fr);
    assert.deepEqual((await plansOf(page, 'site1')).map((p) => [p.id, p.sk.els.length]), [[P[0].id, 1]], 'opened and closed again: the same plan, kept');

    /* nothing drawn but site details of its own typed: kept (what was typed is not lost) */
    fr = await cef(page, 'site2');
    await type(fr, 'site.name', 'DEMO NORTH B');
    await done(page, fr);
    const Q = await plansOf(page, 'site2');
    assert.equal(Q.length, 1, 'a site name of its own typed: the plan is kept');
    assert.equal(Q[0].sk.site.name, 'DEMO NORTH B');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('E4: a teammate\'s real plan of a pin stays its plan after this phone opened a blank one there and closed it', async () => {
  const { ctx, page, errors } = await open();
  try {
    let fr = await cef(page, 'site1');
    const real = await fr.evaluate(() => { const s = sampleSite(); s.sample = false; return s; });
    await done(page, fr);
    assert.deepEqual(await plansOf(page, 'site1'), [], 'the blank plan opened here: not kept, so it can never be taken for the later save of the pin');
    /* the teammate's plan of the same pin, saved earlier, arrives on this phone */
    await page.evaluate(({ n, sk }) => window.__polecam.cef.put(n, 'cefdemoreal1', sk, { pin: 'site1', at: '2026-11-01T08:00:00.000Z', by: 'Maria Santos', o: 'demo-other-phone' }), { n: NAME, sk: real });
    const P = await plansOf(page, 'site1');
    assert.deepEqual(P.map((p) => [p.id, p.by, p.sk.els.length]), [['cefdemoreal1', 'Maria Santos', real.els.length]], 'the pin\'s one plan: the real one');
    fr = await cef(page, 'site1');
    assert.equal(await fr.evaluate(() => ROOT.els.length), real.els.length, 'the pin opens the real plan');
    await done(page, fr);
    assert.deepEqual((await plansOf(page, 'site1')).map((p) => p.id), ['cefdemoreal1'], 'still the real plan only');
    assert.deepEqual(await gone(page), {}, 'nothing marked gone');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
