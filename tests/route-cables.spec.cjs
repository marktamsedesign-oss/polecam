/* (stage 36, item 128) Route: the cables drawn and the cables listed are the same. The owner: "can you check why it shows cable on the drawing without a
   cable on the pane on the right side? can you make this cable drawing and selection intuitive?". The cause: the pane counted and listed only the RUNs
   (the cables), while the map, the Drawing, the plan and the BOQ draw every span with its cable type, on a RUN or not; spans with a cable type on no RUN
   were drawn as a cable ("PROPOSED 12C LIGHT FOC AE") with "Cables · 0" beside them.
   Checks, on a made-up As-Plan project: a tower, RUN 1 (24C figure 8) from it to pole 3; then 12C light cable spans on no RUN (pole 3 to 5, and 7 to 9,
   pole 6 between them on no span: a gap); one 48C figure 8 span on no RUN (pole 10 to 11).
   - The list in the Route bar (a computer): each RUN drawn, each cable type of the spans on no RUN ("12C light FOC AE · 4 spans · not a cable yet") and
     each gap ("Gap at …: not linked", Join), the same as what the map draws (window.__polecam.routeDrawn); the phone: the spans on no RUN and the gaps in
     the bar, the RUNs under Cables · n (Route tools), the same as drawn.
   - Join: the gap's two spans, of the same cable; Make cable: the spans of that cable made a RUN, end to end; Undo: back, a step at a time.
   - A tap (a click on a computer, a touch on the phone) on a cable on the map picks it: the same cable lit on the map and shown in the bar (RUN n, its ends,
     its length; Extend, Split, Details, Delete); a tap on spans on no RUN picks them (Make cable); a tap off the cables: none. A RUN picked in the list:
     the same. Split at a pole in its middle: two RUNs, Undo: one again. Delete (tapped twice), Undo. Esc puts the pick away.
   - The Drawing's Edit route: the same list as the Drawing draws; a tap on a RUN or on spans on no RUN picks them; Make cable there.
   - Opening and using Route changes nothing on its own (the spans on no RUN stay as they were until Make cable).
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

const NAME = 'DEMO ROUTE CABLES', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'demo.tester', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036; // about 40 m between poles
/** s1 … s9 along a street from the tower, s10 and s11 off s9 */
const AT = (i) => (i < 9 ? [LA0, LO0 + (i + 1) * DD] : [LA0 + (i - 8) * DD, LO0 + 9 * DD]);
const RECS = Array.from({ length: 11 }, (_, i) => ({ id: `s${i + 1}`, project: NAME, element: 'Pole', poleId: `CC-${9201 + i}`, poleType: 'Concrete', status: 'Proposed', lat: AT(i)[0], lon: AT(i)[1], accuracy: 4.2,
  created: `2026-11-01T08:${String(10 + i)}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { clamp: '8-10' } }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9201', status: 'Existing', lat: LA0, lon: LO0, accuracy: 4.2, created: '2026-11-01T08:09:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F24'], ['s1', 's2', 'F24'], ['s2', 's3', 'F24'], ['s3', 's4', 'L12'], ['s4', 's5', 'L12'], ['s7', 's8', 'L12'], ['s8', 's9', 'L12'], ['s10', 's11', 'F48']];
const FIBERS = [{ n: 1, cab: 'F24', side: 'auto', ex: false, path: ['t1', 's1', 's2', 's3'] }];

async function open(o) {
  o = o || {};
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
const shot = async (page, n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `route-cables-${n}.png`) }); };
const press = async (page, x, y) => { if (page.__touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); await page.waitForTimeout(450); };
const click = async (page, sel) => { const b = await page.$(sel); assert.ok(b, `${sel} on the screen`); if (page.__touch) await b.tap(); else await b.click(); await page.waitForTimeout(350); };
const drawn = (page) => page.evaluate(() => window.__polecam.routeDrawn());
const picked = (page) => page.evaluate(() => window.__polecam.rtPicked());
const runs = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => [f.n, f.cab, f.path.join(' ')]));
const linksOf = (page) => page.evaluate((x) => JSON.parse(localStorage.getItem('polecam.settings')).meta[x].links.map((l) => l.slice(0, 3).join(' ')), NAME);
const barText = (page) => page.evaluate(() => document.getElementById('rtBar').innerText.replace(/\s+/g, ' ').trim());
/** The list in the Route bar, as it is on the screen: the RUNs (n), the spans on no RUN (their cable), the gaps (pole, pole, pole). */
const listed = (page) => page.evaluate(() => ({ runs: [...document.querySelectorAll('#rtBar .rt-list [data-rt="pick"]')].map((b) => +b.dataset.n),
  loose: [...document.querySelectorAll('#rtBar .rt-list [data-rt="lpick"]')].map((b) => [b.dataset.k, b.innerText.replace(/\s+/g, ' ').trim()]),
  gaps: [...document.querySelectorAll('#rtBar [data-rt="join"]')].map((b) => [b.dataset.a, b.dataset.p, b.dataset.b].join(' ')) }));
/** The middle of the span a–b on the map, on the screen (the map moved there first). */
const mapPt = (page, a, b, f = 0.5) => page.evaluate(([a, b, f]) => { const P = window.__polecam, A = P.points.find((p) => p.id === a), B = b ? P.points.find((p) => p.id === b) : A, m = P.map;
  const ll = [A.lat + (B.lat - A.lat) * f, A.lon + (B.lon - A.lon) * f]; m.setView(ll, 19, { animate: false });
  const c = m.latLngToContainerPoint(ll), r = m.getContainer().getBoundingClientRect(); return [r.left + c.x, r.top + c.y]; }, [a, b, f]);
const route = async (page) => { await page.evaluate(() => document.getElementById('routeBtn').click()); await page.waitForTimeout(900); };

test('a computer: the Route bar lists what the map draws; a gap joined, the spans on no RUN made a cable, Undo; a click on the map picks the same cable', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  try {
    const L0 = await linksOf(page);
    await route(page);
    let d = await drawn(page);
    assert.deepEqual(d.runs, [1], 'RUN 1 drawn');
    assert.deepEqual(d.loose, [{ cab: 'L12', spans: 4 }, { cab: 'F48', spans: 1 }], 'the spans on no RUN drawn, by their cable');
    assert.deepEqual(d.gaps.map((g) => [g.cab, [g.a, g.b].sort().join(' '), g.p]), [['L12', 's5 s7', 's6']], 'pole 6: a gap in the 12C light cable');
    let l = await listed(page);
    assert.deepEqual(l.runs, d.runs, 'the list: each RUN drawn');
    assert.deepEqual(l.loose.map((x) => x[0]), d.loose.map((x) => x.cab), 'the list: each cable of the spans on no RUN');
    assert.equal(l.loose[0][1], '12C light FOC AE 4 spans · not a cable yet'); assert.equal(l.loose[1][1], '48C figure 8 FOC AE 1 span · not a cable yet');
    assert.equal(l.gaps.length, 1);
    let t = await barText(page);
    assert.match(t, /Cables · 1/); assert.match(t, /RUN 1 24C figure 8 FOC AE DEMO SITE MIN9201 \(site\) → CC-9203 · \d+ m/); assert.match(t, /Gap at CC-9206: not linked Join/);
    assert.doesNotMatch(t, /Tap ＋ New cable|Hold a site/, 'no long tips in the bar');
    assert.deepEqual(await linksOf(page), L0, 'opening Route changes nothing');
    await shot(page, 'desk-1-list');

    // a click on RUN 1 on the map: picked, lit, in the bar
    let [x, y] = await mapPt(page, 's1', 's2'); await press(page, x, y);
    let p = await picked(page);
    assert.deepEqual([p.pick, p.fibSel, p.fibAdd, p.tools], [{ n: 1 }, 1, null, false], 'RUN 1 picked and lit');
    t = await barText(page);
    assert.match(t, /^RUN 1 24C figure 8 FOC AE ▾/); assert.match(t, /DEMO SITE MIN9201 \(site\) → CC-9203 · \d+ m/); assert.match(t, /✎ Extend ✂ Split Span › Details Delete/);
    await shot(page, 'desk-2-run-picked');
    // a click on the 12C spans on no RUN: they are picked
    [x, y] = await mapPt(page, 's7', 's8'); await press(page, x, y);
    p = await picked(page); assert.deepEqual(p.pick, { loose: 'L12' }); assert.equal(p.fibSel, null);
    assert.match(await barText(page), /^12C light FOC AE ↶ ✕ 4 spans · \d+ m · not a cable yet Make cable Span › Delete Gap at CC-9206: not linked Join/);
    // a click off the cables: none picked
    [x, y] = await mapPt(page, 's5', 's5'); await press(page, x, y + 90);
    p = await picked(page); assert.equal(p.pick, null, 'a click off the cables: none picked');
    // the list: RUN 1 picked there is the same
    await click(page, '#rtBar [data-rt="pick"][data-n="1"]');
    p = await picked(page); assert.deepEqual([p.pick, p.fibSel], [{ n: 1 }, 1]);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    assert.equal((await picked(page)).pick, null, 'Esc: none picked');

    // Join the gap: two 12C spans at pole 6, the list again
    await click(page, '#rtBar [data-rt="join"]');
    d = await drawn(page); assert.deepEqual(d.loose, [{ cab: 'L12', spans: 6 }, { cab: 'F48', spans: 1 }]); assert.deepEqual(d.gaps, []);
    assert.ok((await linksOf(page)).includes('s5 s6 L12') && (await linksOf(page)).includes('s6 s7 L12'), 'the gap joined with the 12C cable');
    // Make cable: the 12C spans one RUN, end to end, picked
    await click(page, '#rtBar [data-rt="mk"][data-k="L12"]');
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3'], [2, 'L12', 's3 s4 s5 s6 s7 s8 s9']]);
    p = await picked(page); assert.deepEqual([p.pick, p.fibSel], [{ n: 2 }, 2], 'the new cable picked');
    assert.match(await barText(page), /^RUN 2 12C light FOC AE ▾ ↶ ✕ CC-9203 → CC-9209 · \d+ m/);
    await shot(page, 'desk-3-made');
    await click(page, '#rtBar [data-rt="unpick"]');
    d = await drawn(page); l = await listed(page);
    assert.deepEqual(d.runs, [1, 2]); assert.deepEqual(l.runs, [1, 2]); assert.deepEqual(d.loose, [{ cab: 'F48', spans: 1 }]); assert.deepEqual(l.loose.map((q) => q[0]), ['F48']);
    assert.match(await barText(page), /Cables · 2/);
    // Undo: the spans on no RUN again; Undo: the gap again
    await click(page, '#rtUndo');
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3']]); assert.deepEqual((await drawn(page)).loose, [{ cab: 'L12', spans: 6 }, { cab: 'F48', spans: 1 }]);
    await click(page, '#rtUndo');
    assert.deepEqual(await linksOf(page), L0, 'Undo, Undo: as it was');
    assert.equal((await listed(page)).gaps.length, 1);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a computer: a RUN picked, split at a pole in its middle (Undo), deleted with a second tap (Undo); the 48C span made a cable from its own pick', async () => {
  const { ctx, page, errors } = await open({ desk: true });
  try {
    await route(page);
    await click(page, '#rtBar [data-rt="pick"][data-n="1"]');
    await click(page, '#rtBar [data-rt="split"]');
    assert.match(await barText(page), /Tap the pole to split RUN 1 at/);
    let [x, y] = await mapPt(page, 's2'); await press(page, x, y);
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2'], [2, 'F24', 's2 s3']], 'split at pole 2');
    assert.deepEqual((await drawn(page)).runs, [1, 2]);
    await click(page, '#rtUndo');
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3']], 'Undo: one again');
    // an end is not a middle: nothing split
    await click(page, '#rtBar [data-rt="split"]'); [x, y] = await mapPt(page, 's3'); await press(page, x, y);
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3']], 'its end: not split');
    await page.keyboard.press('Escape'); await page.waitForTimeout(250);
    assert.equal((await picked(page)).split, null, 'Esc: Split off');
    await click(page, '#rtBar [data-rt="del"]');
    assert.match(await barText(page), /Tap again to delete/); assert.equal((await runs(page)).length, 1, 'one tap: not deleted');
    await click(page, '#rtBar [data-rt="del"]');
    assert.deepEqual(await runs(page), []); assert.match(await barText(page), /Cables · 0/);
    assert.deepEqual((await drawn(page)).loose.map((g) => g.cab), ['L12', 'F48'], 'its spans gone with it (no other cable used them), as before');
    assert.deepEqual((await listed(page)).loose.map((g) => g[0]), ['L12', 'F48']);
    await click(page, '#rtUndo');
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3']], 'Undo: RUN 1 back');
    // the 48C span: picked on the map, Make cable from the pick
    [x, y] = await mapPt(page, 's10', 's11'); await press(page, x, y);
    assert.deepEqual((await picked(page)).pick, { loose: 'F48' });
    await click(page, '#rtBar [data-rt="mk"]');
    assert.deepEqual((await runs(page)).pop(), [2, 'F48', 's10 s11']);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the phone: the bar lists the spans on no RUN and the gap, Cables · n the RUNs, as drawn; a touch on the map picks; Make cable; a RUN picked in Cables', async () => {
  const { ctx, page, errors } = await open({ desk: false });
  try {
    await route(page);
    let d = await drawn(page), l = await listed(page);
    assert.deepEqual(l.runs, [], 'the phone: the RUNs under Cables · n'); assert.deepEqual(l.loose.map((x) => x[0]), d.loose.map((x) => x.cab)); assert.equal(l.gaps.length, d.gaps.length);
    assert.match(await barText(page), /^＋ New cable Cables · 1/);
    const bh = await page.evaluate(() => document.getElementById('rtBar').getBoundingClientRect().height); assert.ok(bh <= 844 * 0.45, `the bar leaves the map room: ${bh}`);
    await shot(page, 'phone-1-list');
    let [x, y] = await mapPt(page, 's2', 's3'); await press(page, x, y);
    assert.deepEqual((await picked(page)).pick, { n: 1 }, 'a touch on RUN 1');
    [x, y] = await mapPt(page, 's3', 's4'); await press(page, x, y);
    assert.deepEqual((await picked(page)).pick, { loose: 'L12' }, 'a touch on the 12C spans');
    await shot(page, 'phone-2-loose-picked');
    await click(page, '#rtBar [data-rt="mk"]');
    assert.deepEqual(await runs(page), [[1, 'F24', 't1 s1 s2 s3'], [2, 'L12', 's3 s4 s5'], [3, 'L12', 's7 s8 s9']], 'two pieces: two RUNs (the gap not joined)');
    assert.equal((await picked(page)).pick, null, 'two made: none picked');
    assert.match(await barText(page), /Cables · 3/);
    await click(page, '#rtCables');
    const cards = await page.evaluate(() => [...document.querySelectorAll('#rbFibers .ccard')].length); assert.equal(cards, 3, 'Cables: each RUN');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rbFibers .lcard')].map((c) => c.dataset.lk)), ['F48'], 'Cables: the spans on no RUN too');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#rbFibers [data-rt="join"]')].length), 1, 'Cables: the gap too');
    await click(page, '#rbFibers [data-ccp="3"]');
    const p = await picked(page); assert.deepEqual([p.pick, p.fibSel, p.tools], [{ n: 3 }, 3, false], 'RUN 3 picked from Cables');
    await shot(page, 'phone-3-run-picked');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the Drawing\'s Edit route: the list as the Drawing draws it; a tap on a RUN or on spans on no RUN picks them; Make cable there', async () => {
  for (const desk of [true, false]) {
    const { ctx, page, errors } = await open({ desk });
    try {
      await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1800);
      await page.evaluate(() => { const b = document.querySelector('#askBox .askx'); if (b && !document.getElementById('askBox').hidden) b.click(); });
      await page.evaluate(() => document.getElementById('drawEdit').click()); await page.waitForTimeout(1500);
      let d = await drawn(page);
      assert.ok(d.drawing, 'the Drawing\'s Edit route');
      assert.deepEqual(d.drawing.runs, [1]); assert.deepEqual(d.drawing.loose, ['F48', 'L12'], 'the Drawing draws the spans on no RUN');
      const l = await listed(page);
      assert.deepEqual(l.runs, desk ? [1] : []); assert.deepEqual(l.loose.map((x) => x[0]).sort(), d.drawing.loose);
      await shot(page, `${desk ? 'desk' : 'phone'}-drawing-1`);
      // the phone: the Drawing zoomed in on the cables first (its poles are close at the whole plan's size; a tap near one is the pole's)
      if (!desk) await page.evaluate(() => { const P = window.__polecam, a = P.drwPt('t1'), b = P.drwPt('s5'), v = { ...P.drw.view }, r = document.getElementById('drawCanvas').getBoundingClientRect();
        const X = (a[0] + b[0]) / 2 - r.left, Y = (a[1] + b[1]) / 2 - r.top; P.drwView({ cx: v.cx + (X - r.width / 2) / v.sc, cy: v.cy - (Y - r.height / 2) / v.sc, sc: v.sc * 2.5 }); P.drwRedraw(); });
      await page.waitForTimeout(300);
      const mid = await page.evaluate(() => { const r = window.__polecam.drwRuns().find((q) => q.n === 1), L = r.lines[0], k = Math.floor(L.length / 2); return [(L[k - 1][0] + L[k][0]) / 2, (L[k - 1][1] + L[k][1]) / 2]; });
      await press(page, mid[0], mid[1]);
      let p = await picked(page); assert.deepEqual([p.pick, p.fibSel], [{ n: 1 }, 1], 'RUN 1 tapped on the Drawing');
      const sp = await page.evaluate(() => { const a = window.__polecam.drwPt('s3'), b = window.__polecam.drwPt('s4'); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; });
      await press(page, sp[0], sp[1]);
      p = await picked(page); assert.deepEqual(p.pick, { loose: 'L12' }, 'the 12C spans tapped on the Drawing');
      await shot(page, `${desk ? 'desk' : 'phone'}-drawing-2-loose-picked`);
      await click(page, '#rtBar [data-rt="join"]'); await click(page, '#rtBar [data-rt="mk"]');
      await page.waitForTimeout(600);
      d = await drawn(page);
      assert.deepEqual(d.drawing.runs, [1, 2]); assert.deepEqual(d.drawing.loose, ['F48']);
      assert.deepEqual((await runs(page))[1], [2, 'L12', 's3 s4 s5 s6 s7 s8 s9']);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});
