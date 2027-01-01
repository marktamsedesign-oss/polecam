/* (stage 36, item 136) The splicing page's straight splices by the cable's type, on the page itself (modules/splice/splice.html in the app's frame) and
   in the app's own window (its One PDF and Drawing dot: SplicePipe with the app's cable list), on a made-up As-Plan project: a made-up site and four new
   cables on made-up poles 100 m apart, as the app hands them to the page (lengths as the PMI counts them: the spans with their allowance, the loops):
   - RUN 1, a light cable (L12), 4.2 km, a dummy NAP every 500 m: straight spliced at dummy NAPs, every stretch uncut within 2 km;
   - RUN 2, a 72C figure 8 (F72), 8.5 km, a hybrid closure every 500 m: at hybrid closures, every stretch within 4 km;
   - RUN 3, a 24C figure 8 (F24), 4.2 km, dummy NAPs only: none (a dummy NAP is not its closure), the note "a hybrid closure every 4 km";
   - RUN 4, a light cable, 4.2 km, dummy NAPs at 500 m and 4 km only: the note "a dummy NAP every 2 km";
   - a dummy NAP's card says why (a dummy NAP or hybrid closure every 2 km on a light cable);
   - the app's window computes the same. No page errors. (Beta 7.59: with Plan style › Automatic closures Off, so that nothing is asked before the
     page opens and the notes are the page's own; with it On: tests/regression/auto-closures-on-the-plan.spec.cjs.) Run: node --test tests/splice-straight.spec.cjs (the rule itself, 1.9 / 2.1 / 4.2 /
   8.5 km: tests/splice-straight.test.cjs). Every name, number and place is made up. */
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
      if (rel === '/org.json') { res.writeHead(404).end(); return; }
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(+process.env.PORT || 0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const NAME = 'DEMO STRAIGHT SPLICES', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.1050, LO0 = 125.6000, RR = 6371008.8, rad = Math.PI / 180;
const dLat = (m) => m / (RR * rad), dLon = (m) => m / (RR * rad * Math.cos(LA0 * rad));
const RECS = [{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9701', status: 'New', lat: LA0, lon: LO0, accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: {} }];
const FIB = [];
/** A cable from the site: n poles 100 m apart toward (dn, de); kindAt(j): 'dnap' | 'closure' | '' at its j-th pole. */
function cable(nRun, cab, k, n, dn, de, kindAt) {
  const ids = ['t1'];
  for (let j = 1; j <= n; j++) {
    const id = `${k}${j}`, kd = kindAt(j), no = 9000 + nRun * 100 + j;
    const x = kd === 'dnap' ? { nap: true, napId: `DNP-${no}`, boq: { napType: 'Dummy NAP', napSt: 'New' } } : kd === 'closure' ? { closure: true, closureId: `CL-${no}`, boq: { clo: '72C', cloSt: 'New' } } : {};
    RECS.push({ id, project: NAME, element: 'Pole', poleId: `PP-${no}`, poleType: 'Concrete', status: 'Proposed', lat: LA0 + dLat(dn * j * 100), lon: LO0 + dLon(de * j * 100), accuracy: 4.2, created: T0, updated: T0, takenAt: T0, by: USER.name,
      ...x, boq: { height: '9.14m', cls: '7A', clamp: '8-10', ...(x.boq || {}) } });
    ids.push(id);
  }
  FIB.push({ n: nRun, fid: `gf${nRun}`, cab, side: 'auto', ex: false, path: ids, fromSt: '', toSt: '', o: USER.name, t: T0 });
}
cable(1, 'L12', 'a', 42, 1, 0, (j) => (j % 5 === 0 ? 'dnap' : ''));
cable(2, 'F72', 'b', 85, 0, 1, (j) => (j % 5 === 0 ? 'closure' : ''));
cable(3, 'F24', 'c', 42, 0, -1, (j) => (j % 5 === 0 ? 'dnap' : ''));
cable(4, 'L12', 'd', 42, -1, 0, (j) => (j === 5 || j === 40 ? 'dnap' : ''));
const LINKS = FIB.flatMap((f) => f.path.slice(1).map((id, i) => [f.path[i], id, f.cab]));

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIB }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off',
      plStyle: { aclo: { auto: false } }, // ((beta 7.59) Plan style › Automatic closures Off: the page's own rule and notes with the user's boxes only, as this test checks them; On: tests/regression/auto-closures-on-the-plan.spec.cjs)
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, fibers: FIB, cables24: true } } }));
  }, { RECS, NAME, USER, LINKS, FIB });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors };
}

/** What the rule gives, cable by cable (by the first pole of each RUN: a, b, c, d): its enclosures straight spliced, each with its kind, its
    distance and where it is (m along the cable, as the page counts it); each stretch uncut; its note. In the page's frame or the app's window. */
const RULE = (J, B) => {
  const out = {};
  ['a', 'b', 'c', 'd'].forEach((k) => {
    const pcs = B.pieces.filter((p) => p.path && p.path.some((id) => String(id).charAt(0) === k && /^\w\d+$/.test(id))).sort((x, y) => x.j - y.j); if (!pcs.length) return;
    const fid = pcs[0].fid, at = {}; let s = 0; pcs.forEach((p) => { s += +p.len || 0; at[p.to] = s; });
    const on = [...J.strS].filter(([id, v]) => v.on && at[id] != null).map(([id, v]) => ({ id, k: v.k, every: v.every, light: !!v.light, s: at[id], kind: B.ptBy[id] && B.ptBy[id].type })).sort((x, y) => x.s - y.s);
    const cuts = [0, ...on.map((o) => o.s), s];
    out[k] = { total: s, on, stretches: cuts.slice(1).map((x, i) => x - cuts[i]), over: (J.strOver || []).filter((o) => String(o.fid) === String(fid)).map((o) => ({ len: o.len, every: o.every, k: o.k })) };
  });
  return out;
};

test('the splicing page: straight splices by the cable\'s type (a light cable a dummy NAP within 2 km, the others a hybrid closure within 4 km); its notes, its words; the app\'s window the same', async () => {
  const { ctx, page, errors } = await open();
  try {
    await page.evaluate(() => window.__polecam.splice.open());
    let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
    assert.ok(fr, 'the page\'s frame');
    await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.ctx && window.AskPage.state.ctx.J && window.AskPage.state.model, null, { timeout: 60000 });
    await page.waitForTimeout(500);
    const pg = await fr.evaluate(`JSON.parse(JSON.stringify((${RULE})(window.AskPage.state.ctx.J, window.AskPage.state.ctx.B)))`); // (RULE: this file's own function, run there)
    // RUN 1: a light cable, dummy NAPs
    assert.ok(pg.a.total > 4200, `RUN 1 as the PMI counts it (allowance, loops): ${pg.a.total} m`);
    assert.ok(pg.a.on.length >= 2 && pg.a.on.every((o) => o.kind === 'dnap' && o.k === 'dnap' && o.every === 2000 && o.light), `RUN 1: at dummy NAPs, 2 km: ${JSON.stringify(pg.a.on)}`);
    assert.ok(pg.a.stretches.every((m) => m <= 2000), `RUN 1: every stretch within 2 km: ${pg.a.stretches}`); assert.deepEqual(pg.a.over, []);
    // RUN 2: a 72C figure 8, hybrid closures
    assert.ok(pg.b.on.length >= 2 && pg.b.on.every((o) => o.kind === 'closure' && o.k === 'closure' && o.every === 4000 && !o.light), `RUN 2: at hybrid closures, 4 km: ${JSON.stringify(pg.b.on)}`);
    assert.ok(pg.b.stretches.every((m) => m <= 4000), `RUN 2: every stretch within 4 km: ${pg.b.stretches}`); assert.ok(pg.b.stretches.some((m) => m > 2000), 'not every 2 km'); assert.deepEqual(pg.b.over, []);
    // RUN 3: a 24C figure 8 with dummy NAPs only: none, its note
    assert.deepEqual(pg.c.on, [], 'RUN 3: not at its dummy NAPs'); assert.deepEqual(pg.c.over.map((o) => [o.every, o.k]), [[4000, 'closure']], 'RUN 3: its note');
    // RUN 4: a light cable with nowhere before 2 km
    assert.deepEqual(pg.d.over.map((o) => [o.every, o.k]), [[2000, 'dnap']], `RUN 4: its note: ${JSON.stringify(pg.d)}`);
    // the notes (To check), a dummy NAP's card, the Project settings
    const words = await fr.evaluate(() => {
      const st = window.AskPage.state, J = st.ctx.J, txt = (h) => new DOMParser().parseFromString(h, 'text/html').body.textContent.replace(/\s+/g, ' ');
      const notes = window.UIpanel.items().filter((x) => /^strover:/.test(x.key)).map((x) => `${x.title} · ${x.sub}`);
      const id = [...J.strS].find(([i, v]) => v.on && v.light && !v.late)[0], mh = window.UIspl.mainHtml(id, J.C(id), true);
      return { notes, card: txt(mh.x) };
    });
    assert.equal(words.notes.length, 2, `two notes: ${JSON.stringify(words.notes)}`);
    assert.ok(words.notes.some((t) => /with no closure to straight splice it in \(a hybrid closure every 4 km\)$/.test(t)), `the 24C's note: ${JSON.stringify(words.notes)}`);
    assert.ok(words.notes.some((t) => /with no closure to straight splice it in \(a dummy NAP every 2 km\)$/.test(t)), `the light cable's note: ${JSON.stringify(words.notes)}`);
    assert.match(words.card, /a dummy NAP or hybrid closure straight splices the main every 2 km/, `the dummy NAP's card: ${words.card.slice(0, 400)}`);
    // the app's own window (its One PDF, the Drawing's dot): SplicePipe with the app's cable list (PoleCore), the same
    await page.evaluate(async () => {
      const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
      if (!window.Splice) await load('modules/splice/splice.js'); if (!window.Ask) await load('modules/splice/ask.js'); if (!window.SplicePipe) await load('modules/splice/pipe.js');
      window.__strR = window.SplicePipe.recompute(window.Ask.fromApp(window.__polecam.splice.data()), null, { stage: 'plan' });
    });
    const app = await page.evaluate(`({ cables: !!(window.PoleCore && window.PoleCore.CABLES), R: JSON.parse(JSON.stringify((${RULE})(window.__strR.ctx.J, window.__strR.ctx.B))) })`);
    assert.equal(app.cables, true, 'the app\'s window has its cable list');
    assert.deepEqual(app.R, pg, 'the app\'s window: the same as the page');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
