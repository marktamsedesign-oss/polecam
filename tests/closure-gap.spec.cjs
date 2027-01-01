/* (stage 37, decision 6) Route: a closure's pole left off the cable at its end is a gap too. The owner chose: flag a closure pole on no span (a pole with a
   closure or a dummy NAP, or with a closure pin on it; a box with a closure) within the capture gap of a cable's end as "Gap at <pole>: not linked", with
   Join, as the stage 36 gaps are, on the map's Route pane and in Route tools, on a phone and a computer. Run: node --test tests/closure-gap.spec.cjs (or
   python3 tests/run_all.py --only closure-gap).
   Checks, on a made-up As-Plan project: a tower, RUN 1 (24C figure 8) from it to pole 5; pole 6 beyond it on no span with a closure pin on it (a gap); pole 7
   beyond that, plain (no gap); pole 20 beside the middle of RUN 1 with a closure (no gap: it is not beyond an end); further east 12C light spans on no RUN
   (pole 10 to 11), a manhole with a closure before pole 10 and pole 12 with a dummy NAP after pole 11 (a gap at each end).
   - The Route bar (a computer: the list; a phone: the bar) and the map's Route pane list each gap ("Gap at …: not linked", Join), as routeDrawn has them;
     a RUN picked: its gap; the spans on no RUN picked: theirs.
   - Join: the span from the cable's end to the closure's pole, of that cable; RUN 1 carried on to it; Undo: back.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. SHOTS_DIR=folder keeps screenshots for a person. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const SHOTS = process.env.SHOTS_DIR || null;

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

const NAME = 'DEMO CLOSURE GAP', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036; // about 40 m between poles
const pole = (id, n, lat, lon, more = {}) => ({ id, project: NAME, element: 'Pole', poleId: `CC-${9600 + n}`, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(10 + n).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, ...more, boq: { clamp: '8-10', ...(more.boq || {}) } });
const RECS = [1, 2, 3, 4, 5, 6, 7].map((i) => pole(`s${i}`, i, LA0, LO0 + i * DD))
  .concat([pole('s20', 20, LA0 - 0.6 * DD, LO0 + 3 * DD, { closure: true, closureId: 'CL-9620', boq: { clo: '24C', cloSt: 'New' } }),
    pole('s10', 10, LA0, LO0 + 12 * DD), pole('s11', 11, LA0, LO0 + 13 * DD), pole('s12', 12, LA0, LO0 + 14 * DD, { nap: true, napId: 'NAP-9612', boq: { napType: 'Dummy NAP', napSt: 'New' } }),
    { id: 'm1', project: NAME, element: 'Manhole', poleId: 'MH-9601', status: 'Proposed', lat: LA0, lon: LO0 + 11.25 * DD, accuracy: 4.2, created: '2026-11-01T08:40:00.000Z', updated: T0, takenAt: T0, by: USER.name, closure: true, closureId: 'CL-9601', boq: { clo: '48C', cloSt: 'New' } },
    { id: 'c6', project: NAME, element: 'Closure', poleId: 'CL-9606', status: 'Proposed', lat: LA0 + 0.00001, lon: LO0 + 6 * DD, accuracy: 4.2, created: '2026-11-01T08:41:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} },
    { id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9601', status: 'Existing', lat: LA0, lon: LO0, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F24'], ['s1', 's2', 'F24'], ['s2', 's3', 'F24'], ['s3', 's4', 'F24'], ['s4', 's5', 'F24'], ['s10', 's11', 'L12']];
const FIBERS = [{ n: 1, cab: 'F24', side: 'auto', ex: false, path: ['t1', 's1', 's2', 's3', 's4', 's5'], fromSt: '', toSt: '' }];
const WANT = [['F24', 's5', 's6', ''], ['L12', 's10', 'm1', ''], ['L12', 's11', 's12', '']]; // (each gap: its cable, the cable's end, the closure's point; no other end)

async function open(o) {
  const ctx = await browser.newContext({ viewport: o.desk ? { width: 1366, height: 768 } : { width: 390, height: 844 }, isMobile: !o.desk, hasTouch: !o.desk, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = []; page.__touch = !o.desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIBERS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drwEdTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIBERS, linksAt: '2026-11-01T08:30:00.000Z', cables24: true } } }));
  }, { RECS, NAME, USER, LINKS, FIBERS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('routeBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  return { ctx, page, errors };
}
const shot = async (page, n) => { if (!SHOTS) return; // (the map shows the made-up points first)
  await page.evaluate((desk) => { const P = window.__polecam, b = P.points.filter((p) => Number.isFinite(p.lat)).map((p) => [p.lat, p.lon]); P.map.fitBounds(b, { paddingTopLeft: [30, 90], paddingBottomRight: desk ? [460, 40] : [30, 420], animate: false }); }, !page.__touch); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS, `closure-gap-${n}.png`) }); };
const click = async (page, sel) => { const b = await page.$(sel); assert.ok(b, `${sel} on the screen`); if (page.__touch) await b.tap(); else await b.click(); await page.waitForTimeout(350); };
const drawn = (page) => page.evaluate(() => window.__polecam.routeDrawn());
const gapsOf = (d) => d.gaps.map((g) => [g.cab, g.a, g.p, g.b]).sort((x, y) => x[2].localeCompare(y[2]));
const runs = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => [f.n, f.cab, f.path.join(' ')]));
const linksOf = (page) => page.evaluate((x) => JSON.parse(localStorage.getItem('polecam.settings')).meta[x].links.map((l) => l.slice(0, 3).join(' ')), NAME);
const barText = (page) => page.evaluate(() => document.getElementById('rtBar').innerText.replace(/\s+/g, ' ').trim());
/** The gaps a list shows (its Join buttons): [a, p, b]. */
const joins = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} [data-rt="join"]`)].map((b) => [b.dataset.a, b.dataset.p, b.dataset.b]).sort((x, y) => x[1].localeCompare(y[1])), sel);
const route = async (page) => { await page.evaluate(() => document.getElementById('routeBtn').click()); await page.waitForTimeout(900); };
const W3 = WANT.map((w) => w.slice(1)).sort((x, y) => x[1].localeCompare(y[1]));

test('a computer: a closure\'s pole left off the cable at its end listed as a gap (the bar, a RUN picked, the spans on no RUN picked); Join, Undo', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  try {
    const L0 = await linksOf(page);
    await route(page);
    let d = await drawn(page); assert.deepEqual(gapsOf(d), WANT.slice().sort((x, y) => x[2].localeCompare(y[2])), 'the gaps: pole 6 (its closure pin), the manhole, pole 12 (dummy NAP); not pole 7 (plain), not pole 20 (beside RUN 1)');
    assert.deepEqual(await joins(page, '#rtBar'), W3, 'the bar lists each gap');
    const t = await barText(page); for (const id of ['CC-9606', 'MH-9601', 'CC-9612']) assert.match(t, new RegExp(`Gap at ${id}: not linked Join`)); assert.doesNotMatch(t, /Gap at CC-9607|Gap at CC-9620/);
    assert.deepEqual(await linksOf(page), L0, 'opening Route changes nothing');
    await shot(page, 'computer-1366x768-1-list');
    // a RUN picked: its gap; the spans on no RUN picked: theirs
    await click(page, '#rtBar [data-rt="pick"][data-n="1"]'); assert.deepEqual(await joins(page, '#rtBar'), [['s5', 's6', '']], 'RUN 1 picked: its gap at pole 6');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    await click(page, '#rtBar [data-rt="lpick"][data-k="L12"]'); assert.deepEqual(await joins(page, '#rtBar'), [['s10', 'm1', ''], ['s11', 's12', '']], 'the 12C spans picked: their gaps');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // the map's Route pane (Cables): the same gaps
    assert.deepEqual(await joins(page, '#rbFibers'), W3, 'the Route pane lists each gap');
    // Join at pole 6: the span s5–s6 of RUN 1's cable, RUN 1 carried on to it
    await click(page, '#rtBar [data-rt="join"][data-p="s6"]');
    assert.ok((await linksOf(page)).includes('s5 s6 F24'), 'the span to pole 6, of the 24C cable'); assert.deepEqual((await runs(page))[0], [1, 'F24', 't1 s1 s2 s3 s4 s5 s6'], 'RUN 1 carried on to pole 6');
    d = await drawn(page); assert.deepEqual(gapsOf(d).map((g) => g[2]), ['m1', 's12'], 'pole 6 joined: no gap there (pole 7 beyond it plain: none)');
    assert.deepEqual(await joins(page, '#rtBar'), [], 'RUN 1 picked after Join: its gaps (none)'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    // Join at pole 12: the 12C span s11–s12 (the spans on no RUN: still on none)
    await click(page, '#rtBar [data-rt="join"][data-p="s12"]');
    assert.ok((await linksOf(page)).includes('s11 s12 L12'), 'the span to pole 12, of the 12C cable'); assert.deepEqual((await drawn(page)).loose, [{ cab: 'L12', spans: 2 }]);
    await shot(page, 'computer-1366x768-2-joined');
    // Undo, Undo: back
    await click(page, '#rtUndo'); await click(page, '#rtUndo');
    assert.deepEqual(await linksOf(page), L0, 'Undo: the spans as they were'); assert.deepEqual((await runs(page))[0], [1, 'F24', 't1 s1 s2 s3 s4 s5']); assert.equal((await drawn(page)).gaps.length, 3, 'Undo: the gaps again');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the phone: the gaps in the bar and in Cables (the Route pane); Join there', async () => {
  const { ctx, page, errors } = await open({ desk: false });
  try {
    await route(page);
    const d = await drawn(page); assert.deepEqual(gapsOf(d).map((g) => g[2]), ['m1', 's12', 's6']);
    assert.deepEqual(await joins(page, '#rtBar'), W3, 'the bar lists each gap');
    assert.match(await barText(page), /Gap at CC-9606: not linked Join/);
    await shot(page, 'phone-390x844-1-bar');
    await click(page, '#rtCables');
    assert.deepEqual(await joins(page, '#rbFibers'), W3, 'Cables: each gap');
    await shot(page, 'phone-390x844-2-cables');
    await click(page, '#rbFibers [data-rt="join"][data-p="m1"]');
    assert.ok((await linksOf(page)).includes('s10 m1 L12') || (await linksOf(page)).includes('m1 s10 L12'), 'the span to the manhole, of the 12C cable');
    assert.deepEqual(gapsOf(await drawn(page)).map((g) => g[2]), ['s12', 's6']);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
