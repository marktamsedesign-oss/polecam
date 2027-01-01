/* (stage 36, item 132) The owner: "right now the drawing offers the closure on first try but if i delete the fiber and redraw once again, the closure
   offering is not there ... it should offer closure every time if it detects two ends of a fiber meet on a pole or HH".
   Route's closure question (the bar's "RUN n ends on RUN m. Add here?" with Not now, Dummy NAP, Closure) on a made-up As-Plan project:
   - a cable drawn to end on another cable's pole: asked; Not now: not asked again for that meeting (another cable ending elsewhere is asked there);
   - the cable deleted (Cables list) and drawn again: asked again (before, Not now was kept for the pole while Route stayed open, so it never came back);
   - a question still open when its cable is deleted: taken back; drawn again: asked once (not twice);
   - a closure added through the question: no question there any more, even with the cable deleted and drawn again;
   - two cables meeting in a hand hole: asked too, a closure only (no dummy NAP in a hand hole); the closure saved on the hand hole's record.
   - (stage 39, item 152) an AE cable and a UG cable of one kind and size (144C figure 8 and 144C air-blown UG, conventional AE and UG of one
     size): the same cable going underground: Connected first and lit (the two RUNs kept, each its own type, joined there with no closure; not
     asked again, not a route check), Closure; a figure 8 and a conventional cable, or 12C and 24C: a closure only
   - (stage 38, item 147) two cables of the same type and size ending at one point: Connected too (one cable, no closure; Undo splits them
     again); cables that differ (12C and 24C, an AE and a UG cable of one size): Not now and Closure only. The same 12C light cable at a pole,
     the same 72C UG in a hand hole.
   Run: node --test tests/route-closure-ask.spec.cjs. Uses an isolated browser profile and a local HTTP server on a free port; every name, number and
   place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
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

const NAME = 'DEMO CLOSURE ASK', T0 = '2026-11-01T08:00:00.000Z', LA0 = 7.10465, LO0 = 125.6010, D = 0.00036;
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const rec = (id, poleId, lat, lon, i, el) => ({ id, project: NAME, element: el || 'Pole', poleId, ...(el ? {} : { poleType: 'Concrete' }), status: el ? 'Proposed' : 'Existing', lat, lon, accuracy: 4,
  created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: el ? {} : { owner: 'Electric', clamp: '8-10' } });
/* a1..a5 along a street (a3 in the middle), b1..b3 coming down to a3 from the north; c1..c2 off a5 to the east; h1 a hand hole south of a2, g1..g2 two
   proposed poles either side of it */
const RECS = [];
for (let i = 0; i < 5; i++) RECS.push(rec(`a${i + 1}`, `CC-${9101 + i}`, LA0, LO0 + i * D, RECS.length));
for (let i = 0; i < 3; i++) RECS.push(rec(`b${i + 1}`, `CC-${9201 + i}`, LA0 + (3 - i) * D, LO0 + 2 * D, RECS.length));
for (let i = 0; i < 2; i++) RECS.push(rec(`c${i + 1}`, `CC-${9301 + i}`, LA0, LO0 + (5 + i) * D, RECS.length));
RECS.push(rec('h1', 'HH-DEMO-01', LA0 - 2 * D, LO0 + D, RECS.length, 'Handhole'));
for (const [i, lo] of [[1, LO0], [2, LO0 + 2 * D]]) RECS.push(rec(`g${i}`, `CC-${9400 + i}`, LA0 - 2 * D, lo, RECS.length));

async function open(o) {
  const ctx = await browser.newContext(o && o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : o && o.wide ? { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' } : { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [], linksAt: '2026-11-01T08:00:00.000Z', cables24: true, cable: 'L12' } } }));
  }, { RECS, NAME, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => window.__polecam.mapView(la, lo, 18), [LA0 + D, LO0 + 2 * D]); await page.waitForTimeout(400);
  await page.click('#routeBtn'); await page.waitForTimeout(500);
  return { ctx, page, errors };
}
/** The questions waiting (their points' IDs, the first shown in the bar) and the bar's question as shown. */
const asked = (page) => page.evaluate(() => window.__polecam.rtState().pend);
const ask = (page) => page.evaluate(() => { const q = document.querySelector('#rtBar .rt-ask'); return q ? { text: q.querySelector('div').textContent, acts: [...q.querySelectorAll('button')].map((b) => b.textContent) } : null; });
const cables = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => `${f.n}:${f.path.join(',')}`));
const tap = async (page, id) => { await page.evaluate((i) => window.__polecam.routeTap(i), id); await page.waitForTimeout(250); };
/** A new cable drawn through the points as a user does (New cable, Start, each point tapped, Finish). */
/** The point shown for the closure tapped again on the map (its pin, as a user confirms). */
async function confirmAt(page, id) {
  await page.waitForTimeout(700); const r = RECS.find((x) => x.id === id), [x, y] = await page.evaluate(([la, lo]) => window.__polecam.mapPt(la, lo), [r.lat, r.lon]);
  await page.mouse.click(x, y); await page.waitForTimeout(600);
}
async function draw(page, ids, cab) {
  await page.click('#rtNewCab'); await page.waitForTimeout(300);
  if (cab) { await page.click(`#rtPop [data-ncab="${cab}"]`); await page.waitForTimeout(200); } /* ((stage 38) the cable picked in the New cable sheet) */
  await page.click('#rtSheetStart'); await page.waitForTimeout(300);
  for (const id of ids) await tap(page, id);
  await page.click('#rtFinish'); await page.waitForTimeout(400);
}
/** Cable n deleted from the Cables list (its delete button tapped twice: asked, then done), the list closed again. */
async function del(page, n) {
  await page.click('#rtCables'); await page.waitForTimeout(300);
  for (let k = 0; k < 2; k++) { await page.click(`#rbFibers button[data-cc="del"][data-n="${n}"]`); await page.waitForTimeout(250); }
  await page.evaluate(() => window.__polecam.routeTools(false)); await page.waitForTimeout(300);
}

test('(stage 36, item 132) the closure question: asked when a cable ends on another; Not now kept for that meeting only; the cable deleted and drawn again: asked again; an open question of a deleted cable taken back', async () => {
  const { ctx, page, errors } = await open();
  try {
    await draw(page, ['a1', 'a2', 'a3', 'a4', 'a5']);
    assert.deepEqual(await asked(page), [], 'one cable: nothing meets');
    await draw(page, ['b1', 'b2', 'b3', 'a3']);
    assert.deepEqual(await cables(page), ['1:a1,a2,a3,a4,a5', '2:b1,b2,b3,a3']);
    assert.deepEqual(await asked(page), ['CC-9103'], 'RUN 2 ends on RUN 1: asked');
    assert.deepEqual(await ask(page), { text: 'CC-9103 · RUN 2 ends on RUN 1. Add here?', acts: ['Not now', 'Dummy NAP', 'Closure'] }, 'the bar asks');
    await page.click('#rtBar [data-rt="askno"]'); await page.waitForTimeout(300);
    assert.deepEqual([await asked(page), await ask(page)], [[], null], 'Not now: no question');
    /* another cable starting at a5 (the end of RUN 1): asked there; a3 (Not now, nothing changed there) not again */
    await draw(page, ['a5', 'c1', 'c2']);
    assert.deepEqual(await asked(page), ['CC-9105'], 'RUN 3 starts on RUN 1 at a5: asked there only');
    await page.click('#rtBar [data-rt="askno"]'); await page.waitForTimeout(300);
    /* RUN 2 deleted and drawn again: a new cable meets RUN 1 at a3: asked again (the owner's case) */
    await del(page, 2);
    assert.deepEqual(await cables(page), ['1:a1,a2,a3,a4,a5', '2:a5,c1,c2'], 'RUN 2 deleted (RUN 3 now RUN 2)');
    await draw(page, ['b1', 'b2', 'b3', 'a3']);
    assert.deepEqual(await asked(page), ['CC-9103'], 'drawn again: asked again');
    assert.match((await ask(page)).text, /^CC-9103 · RUN 3 ends on RUN 1\. Add here\?$/);
    /* the question left open and its cable deleted: taken back; drawn once more: asked once */
    await del(page, 3);
    assert.deepEqual([await asked(page), await ask(page)], [[], null], 'its cable deleted: the question taken back');
    await draw(page, ['b1', 'b2', 'b3', 'a3']);
    assert.deepEqual(await asked(page), ['CC-9103'], 'drawn once more: asked, once');
    /* while it is still open, another cable to a3: the open question stands, not a second one */
    await draw(page, ['g2', 'a3']);
    assert.deepEqual(await asked(page), ['CC-9103'], 'still deciding: not asked twice');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(stage 36, item 132) a closure added through the question: not asked there again, even with the cable drawn again; two cables meeting in a hand hole: asked, a closure only', async () => {
  const { ctx, page, errors } = await open();
  try {
    await draw(page, ['a1', 'a2', 'a3', 'a4', 'a5']); await draw(page, ['b1', 'b2', 'b3', 'a3']);
    assert.deepEqual(await asked(page), ['CC-9103']);
    await page.click('#rtBar [data-rt="askclo"]'); await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(() => window.__polecam.rtState().conf), { id: 'a3', kind: 'clo' }, 'Closure: the pole shown, a second tap adds it');
    await confirmAt(page, 'a3');
    const a3 = await page.evaluate(() => { const p = window.__polecam.points.find((x) => x.id === 'a3'); return [!!p.closure, p.boq.cloSt]; });
    assert.deepEqual(a3, [true, 'New'], 'the closure on the pole\'s record');
    assert.deepEqual(await asked(page), [], 'no question left');
    await del(page, 2); await draw(page, ['b1', 'b2', 'b3', 'a3']);
    assert.deepEqual(await asked(page), [], 'a closure there: not asked, even drawn again');
    /* a hand hole: two cables meeting in it */
    await draw(page, ['g1', 'h1']); assert.deepEqual(await asked(page), [], 'one cable into the hand hole: nothing meets');
    await draw(page, ['h1', 'g2']);
    assert.deepEqual(await asked(page), ['HH-DEMO-01'], 'a second cable from the hand hole: asked');
    assert.deepEqual(await ask(page), { text: 'HH-DEMO-01 · RUN 4 starts on RUN 3. Add here?', acts: ['Not now', 'Connected', 'Closure'] }, 'no dummy NAP in a hand hole; (stage 38, item 147) the same cable: Connected too');
    await page.click('#rtBar [data-rt="askclo"]'); await page.waitForTimeout(500); await confirmAt(page, 'h1');
    assert.equal(await page.evaluate(() => !!window.__polecam.points.find((x) => x.id === 'h1').closure), true, 'the closure on the hand hole\'s record');
    assert.deepEqual(await asked(page), []);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/* ---------- (stage 38, item 147) one rule with the splicing details: the same cable (type and size) ending there: Connected too ---------- */
const fs = require('node:fs');
async function shot(page, name) { const d = process.env.SHOTS; if (!d) return; fs.mkdirSync(d, { recursive: true }); await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.hidden = true; }); await page.screenshot({ path: path.join(d, name + '.png') }); }
test('(stage 38, item 147) the same cable ending where another ends: Connected (one cable, no closure; Undo), Dummy NAP and Closure; cables that differ: a closure only', async () => {
  /* the same 12C light cable at a pole: Connected, Dummy NAP, Closure; Connected makes one cable, Undo splits it again */
  for (const o of [{ wide: true }, { phone: true }]) {
    const { ctx, page, errors } = await open(o);
    try {
      await draw(page, ['a1', 'a2', 'a3'], 'L12'); await draw(page, ['a3', 'a4', 'a5'], 'L12');
      assert.deepEqual(await ask(page), { text: 'CC-9103 · RUN 2 starts on RUN 1. Add here?', acts: ['Not now', 'Connected', 'Dummy NAP', 'Closure'] }, 'the same 12C light cable');
      await shot(page, `147-map-three-choices-${o.phone ? 'phone' : 'computer'}`);
      await page.click('#rtBar [data-rt="askjoin"]'); await page.waitForTimeout(500);
      assert.deepEqual(await cables(page), ['1:a1,a2,a3,a4,a5'], 'one cable');
      assert.deepEqual([await asked(page), await ask(page)], [[], null], 'nothing asked');
      await page.click('#rtUndo'); await page.waitForTimeout(400);
      assert.deepEqual(await cables(page), ['1:a1,a2,a3', '2:a3,a4,a5'], 'Undo: two cables again');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
  /* the same 72C UG in a hand hole: Connected and Closure (no dummy NAP in a hand hole) */
  { const { ctx, page, errors } = await open();
    try {
      await draw(page, ['g1', 'h1'], 'CU72'); await draw(page, ['h1', 'g2'], 'CU72');
      assert.deepEqual((await ask(page)).acts, ['Not now', 'Connected', 'Closure'], 'the same 72C UG');
      await page.click('#rtBar [data-rt="askjoin"]'); await page.waitForTimeout(500);
      assert.deepEqual(await cables(page), ['1:g1,h1,g2'], 'one UG cable through the hand hole');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); } }
  /* 12C and 24C; a 24C AE and a 24C UG: Not now and Closure only */
  for (const [c1, c2, what, o] of [['F12', 'F24', '12C vs 24C', { phone: true }], ['F24', 'CU24', 'AE vs UG 24C', { wide: true }]]) {
    const { ctx, page, errors } = await open(o);
    try {
      await draw(page, ['a1', 'a2', 'a3'], c1); await draw(page, ['a3', 'a4', 'a5'], c2);
      assert.deepEqual((await ask(page)).acts, ['Not now', 'Closure'], what);
      if (what === '12C vs 24C') await shot(page, '147-map-closure-only-phone');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});

/* ---------- (stage 39, item 152) AE to UG: the same cable going underground ---------- */
test('(stage 39, item 152) an AE and a UG cable of one kind and size: Connected first (two RUNs joined, no closure; not asked again, no route check; Undo); a closure where they differ', async () => {
  const cn = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => `${f.n}:${(f.cn || []).join(',')}`));
  const prim = (page) => page.evaluate(() => [...document.querySelectorAll('#rtBar .rt-ask button.primary')].map((b) => b.textContent));
  const ends = (page) => page.evaluate(() => window.__polecam.routeAdvice().filter((a) => /^RUN \d+ (ends|starts) at CC-9103/.test(a.text)).map((a) => a.text));
  for (const o of [{ wide: true }, { phone: true }]) {
    const { ctx, page, errors } = await open(o), tag = o.phone ? 'phone' : 'computer';
    try {
      await draw(page, ['a1', 'a2', 'a3'], 'F144'); await draw(page, ['a3', 'a4', 'a5'], 'U144');
      assert.deepEqual(await ask(page), { text: 'CC-9103 · RUN 2 starts on RUN 1: the same cable, AE to UG. Connect them?', acts: ['Not now', 'Connected', 'Closure'] }, tag + ': 144C AE and 144C UG');
      assert.deepEqual(await prim(page), ['Connected'], tag + ': Connected lit');
      await shot(page, `152-map-ae-ug-${tag}`);
      assert.equal((await ends(page)).length, 2, tag + ': before: both ends at a plain pole');
      await page.click('#rtBar [data-rt="askjoin"]'); await page.waitForTimeout(500);
      assert.deepEqual(await cables(page), ['1:a1,a2,a3', '2:a3,a4,a5'], tag + ': two RUNs kept (each its own type)');
      assert.deepEqual(await cn(page), ['1:a3', '2:a3'], tag + ': connected at CC-9103');
      assert.deepEqual([await asked(page), await ask(page)], [[], null], tag + ': nothing asked');
      assert.deepEqual(await ends(page), [], tag + ': no route check there');
      assert.ok((await page.evaluate(() => window.__polecam.risers())).includes('a3'), tag + ': a riser pole');
      /* RUN 2 extended and finished again: not asked there again */
      await page.click('#rtUndo'); await page.waitForTimeout(400);
      assert.deepEqual(await cn(page), ['1:', '2:'], tag + ': Undo');
      assert.equal((await ends(page)).length, 2, tag + ': Undo: the check back');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
  /* conventional AE and UG of one size: Connected first; a figure 8 and a conventional AE cable of one size, 12C AE and 24C UG: a closure only */
  for (const [c1, c2, what, acts] of [['CA24', 'CU24', 'conventional AE and UG 24C', ['Not now', 'Connected', 'Closure']], ['F24', 'CA24', 'figure 8 and conventional 24C', ['Not now', 'Closure']],
    ['F12', 'CU24', '12C AE and 24C UG', ['Not now', 'Closure']], ['F144', 'CU144', 'figure 8 and conventional UG 144C', ['Not now', 'Closure']]]) {
    const { ctx, page, errors } = await open();
    try {
      await draw(page, ['a1', 'a2', 'a3'], c1); await draw(page, ['a3', 'a4', 'a5'], c2);
      assert.deepEqual((await ask(page)).acts, acts, what);
      if (acts.length > 2) { assert.deepEqual(await prim(page), ['Connected'], what); await page.click('#rtBar [data-rt="askjoin"]'); await page.waitForTimeout(500); assert.deepEqual(await cn(page), ['1:a3', '2:a3'], what + ': connected'); }
      else assert.deepEqual(await prim(page), ['Closure'], what);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});
