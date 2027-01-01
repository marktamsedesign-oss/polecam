/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E6; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in a CEF plan, a loop's name retyped (or a UG leg's length hidden or moved) went to another loop or leg, or vanished, when a
   point of the cable was added or taken away before it, or when the line was drawn again: the names were kept by the point's place in the list
   ('loop1', 'lenug2', 'riser0').
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E6).
   Every point of a cable has an id of its own (given when the plan is opened and when a point is added; kept when the line is drawn again), and the
   names are kept by it: 'loop.<id>', 'lenug.<id>', a riser pipe's and a U-guard's by their pole, an exit pipe in a pad's by the pad. A plan's names of
   before are moved once when it is opened.
   Run: node --test tests/regression/cef-loop-and-length-names-follow-their-point.spec.cjs. Uses an isolated browser profile and a local HTTP server on a
   free port; the CEF editor's own made-up plan. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', 'app');
/* the editor's made-up plan as a plan saved before beta 7.57: no ids on its points, its names kept by a point's place */
const CE = vm.createContext({ console, Math: Object.create(Math), JSON }); CE.self = CE; CE.window = CE;
{ let seed = 11; CE.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
for (const f of ['20_isokit.js', '30_core.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), CE, { filename: f });
const OLD = JSON.parse(vm.runInContext('JSON.stringify((() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0003\', link: \'DEMO PROJECT\' }); return S; })())', CE));
OLD.lab = Object.assign({}, OLD.lab, { loop1: { t: 'ZQ OLD LOOP' }, lenug2: { off: 1 }, riser0: { t: 'ZQ RISER' } });
const HOST = `<!doctype html><html><head><meta charset="utf-8"><title>CEF test host</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style>
<script>window.SAVED = []; window.__cefHost = { init: async () => ({ app: { by: 'Juan Dela Cruz', checkedBy: 'Maria Santos', org: 'DEMO CONTRACTOR', link: 'DEMO PROJECT', guide: false, focPct: 10 }, sketch: JSON.stringify(window.SKETCH), photos: {}, logos: {} }),
  save: (s) => { window.SAVED.push(s); }, pref: () => {}, setSign: () => {}, jobDone: () => {}, photoDims: () => null };</script></head>
<body><iframe id="f"></iframe><script>fetch('/__cefsk.json').then((r) => r.json()).then((o) => { window.SKETCH = o; document.getElementById('f').src = '/modules/cef/cef.html'; });</script></body></html>`;

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (rel === '/__cefhost.html') { res.setHeader('Content-Type', 'text/html'); res.end(HOST); return; }
      if (rel === '/__cefsk.json') { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(OLD)); return; }
      const file = path.resolve(root, '.' + rel);
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.dxf': 'text/plain' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** What the isometric of the plan open shows: its names' keys and its texts; the plan's names (S.lab) and its points' ids. */
const look = (fr) => fr.evaluate(() => { const r = buildIso(ROOT, { th: 0.5 }); return { keys: r.labs.map((b) => b.key), texts: r.prims.filter((p) => p.k === 'tx').map((p) => p.s), lab: Object.keys(ROOT.lab), ae: ROOT.route.ae.pts.map((p) => p.id || null), ug: ROOT.route.ug.pts.map((p) => p.id || null) }; });
const n = (L, s) => L.filter((t) => t === s).length;

test('E6: a loop\'s name and a UG length\'s edit follow their point when points are added, taken away, or the line is drawn again; the names of before move once', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(base + '__cefhost.html');
    let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(100); fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); }
    await fr.waitForFunction(() => window.CEF && CEF.ready && CEF.ready(), null, { timeout: 30000 });

    /* opened: every point has an id; the names kept by a point's place are kept by its id now (by the riser's pole for the riser pipe) */
    let V = await look(fr);
    assert.ok(V.ae.concat(V.ug).every((id) => typeof id === 'string' && id.length > 0), 'every point has an id');
    assert.equal(new Set(V.ae.concat(V.ug)).size, V.ae.length + V.ug.length, 'each its own');
    const LOOP = 'loop.' + V.ae[1], LEN = 'lenug.' + V.ug[2];
    assert.ok(V.lab.includes(LOOP) && V.lab.includes(LEN), `moved to the point's id: ${V.lab.join(', ')}`);
    assert.ok(V.lab.some((k) => /^riser\.e[0-9a-z]+$/.test(k)), 'the riser pipe\'s name by its pole');
    assert.ok(!V.lab.some((k) => /^(loopb?|len(ae|ug)|riser|ugd|padx)\d/.test(k)), 'no name kept by a place any more');
    assert.equal(n(V.texts, 'ZQ OLD LOOP'), 1); assert.equal(n(V.texts, 'ZQ RISER'), 1);
    assert.ok(!V.keys.includes(LEN) && V.keys.some((k) => /^lenug\./.test(k)), 'the hidden length stays hidden, the others are shown');
    const shown0 = V.keys.filter((k) => /^lenug\./.test(k)).sort();

    /* an AE point added before the loop's, then the first one taken away (the editor's delete) */
    await fr.evaluate(() => { push(); ROOT.route.ae.pts.splice(1, 0, { x: -2.3, y: 14.6, loop: 0 }); refresh(true); });
    V = await look(fr);
    assert.ok(V.ae.every(Boolean), 'the point added has its id');
    assert.equal(n(V.texts, 'ZQ OLD LOOP'), 1, 'the loop\'s name: still on its loop, once');
    assert.ok(V.keys.includes(LOOP));
    await fr.evaluate(() => { push(); delPt('ae', 0); refresh(true); });
    V = await look(fr);
    assert.equal(n(V.texts, 'ZQ OLD LOOP'), 1, 'a point before it taken away: still on its loop');

    /* a UG point added in the first leg, then taken away: the hidden length is still the one of its own leg */
    await fr.evaluate(() => { push(); const U = ROOT.route.ug; U.pts.splice(1, 0, { x: (U.pts[0].x + U.pts[1].x) / 2, y: (U.pts[0].y + U.pts[1].y) / 2 }); U.legs.splice(1, 0, { type: 'auto' }); refresh(true); });
    V = await look(fr);
    assert.ok(!V.keys.includes(LEN), 'a point added before it: its leg\'s length still hidden');
    assert.ok(V.keys.filter((k) => /^lenug\./.test(k)).length >= shown0.length, 'the other legs\' lengths shown');
    await fr.evaluate(() => { push(); delPt('ug', 1); refresh(true); });
    V = await look(fr);
    assert.ok(!V.keys.includes(LEN), 'taken away again: still hidden');
    assert.deepEqual(V.keys.filter((k) => /^lenug\./.test(k)).sort(), shown0, 'and the same lengths shown as at first');

    /* the UG line drawn on with the pen (the whole line read again): the points that stay keep their ids */
    const ug0 = V.ug.slice();
    await fr.evaluate(() => { mode = 'route'; penHow = 'ug'; penRaw = null; penStart = null; const U = ROOT.route.ug.pts, l = U[U.length - 1]; penAdd([[l.x + 1.5, l.y]]); });
    V = await look(fr);
    assert.ok(V.ug.length > ug0.length, 'the line drawn on');
    assert.deepEqual(V.ug.slice(0, ug0.length), ug0, 'its points of before keep their ids');
    assert.ok(!V.keys.includes(LEN), 'the hidden length still hidden');
    assert.equal(n(V.texts, 'ZQ OLD LOOP'), 1);

    /* saved and opened again: as it was; the names of before are not moved twice */
    await fr.evaluate(() => CEF.flush());
    const saved = JSON.parse(await page.evaluate(() => window.SAVED[window.SAVED.length - 1]));
    assert.ok(saved.lab[LOOP] && saved.lab[LEN], 'saved by the points\' ids');
    assert.equal(await fr.evaluate((s) => labMigrate(s), saved), 0, 'nothing of before left to move');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
