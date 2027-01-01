/* (stage 31, items 86-90) The splicing page driven through the owner's Beta 7.37 cases, each fixed finding kept as a regression check, on
   made-up projects only (tests/splice-fixture.cjs, and demo() below: a port of the stage 31 tester's surveyed fixture; every name, ID, place
   and number is made up). Run: node --test tests/splice-scenarios.spec.cjs
   - The detailed drawing's invariants (check() below, from the tester's harness): no fiber line ends loose, none runs through another
     element's box (one entering and leaving on an enclosure's edge passes through it), no box lies on another, every part is on a sheet's
     frame; the words' places ([E48]: the candidate each took, plan.lblPick).
   - F1, F2, F7, F8 (item 86): a bypass and two cables added, the dummy NAP and an ODF moved by hand on the detailed drawing; the words already
     placed stay; "moved by hand" counts the user's moves only; reopened, everything where it was.
   - F13, F5 (item 86): a closure added on a new cable that ends at a dummy NAP, a dummy NAP tapped on a cable's own words: each its own place.
   - F6 (item 88): two exchanges joined by a new cable through a closure: the first question has choices.
   - Item 88, F4, F10, F11: a cable placed with the mouse (ODF › bypass › ODF, both ODFs new), finished by a double-click; the app makes both
     cables, marks the bypass and answers where the work starts; a closure and a dummy NAP added on them; placing ends on the detailed drawing.
   - F12: work drawn before any question is answered is kept.
   - Item 87: quiet (no warning boxes, a toast once, the blue button only for the first questions). Item 90: the frames cover everything;
     frames set by hand with a part outside them say so; the PDF, the A3 sheets and "PDF: n sheets" agree.
   - Stage 32, item 92: on both drawings each kind of part dragged both ways and across another (an element's box, a closure's oval, a cable's
     bundle or line, several picked by a box): every fiber line joined at both ends, square, through no box. Item 93 and Q6: each cable's
     words' arrow ends on its oval, from the words' nearest side, after the words and the bundle are dragged; the bundle's words stay; the A3
     sheets draw the same. Q7: a line and a bundle moved by hand stay where they were put when parts are added.
   No page errors. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };

/* ---------- made-up surveyed projects (the tester's fixture, ported): sites with an ODF, poles every ~50 m, closures and dummy NAPs on given
   poles, cables as RUNs. spec: { name, sites: [{ id, name, code, e, n, ports, live, st }], lines: [{ fid, from, to | toId, fromXY, toXY, n,
   size, ex, enc: { k: { kind: 'clo' | 'dnap', id, st, size } }, endPole, pre }] } ---------- */
function demo(spec) {
  const name = spec.name, recs = [], T0 = Date.UTC(2026, 11, 1, 1, 0, 0), iso = (k) => new Date(T0 + 60000 * k).toISOString();
  const ll = (e, n) => [Math.round((7.05 + n / 111320) * 1e7) / 1e7, Math.round((125.55 + e / 110500) * 1e7) / 1e7];
  const rec = (id, element, poleId, status, e, n, boq, kw) => { const k = recs.length, [lat, lon] = ll(e, n);
    const r = { id, project: name, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: 'DEMO SURVEYOR · DEMO CONTRACTOR', element, status, details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [], ...(kw || {}) };
    if (element === 'Site') r.siteKind = 'Tower'; recs.push(r); return r; };
  spec.sites.forEach((s) => { rec(s.id, 'Site', s.name + ' / ' + s.code, s.st || 'Existing', s.e, s.n, null, { remarks: 'Exchange (made up).' });
    rec(s.id + 'o', 'ODF', 'FDU_001', s.st || 'Existing', s.e + 6, s.n - 8, { odf: (s.ports || 72) + 'F', conn: 'UPC' }, { remarks: (s.ports || 72) + ' ports.' + (s.live ? ' Live ports ' + s.live + ' (made up).' : '') }); });
  const fibers = [], links = []; let pc = 0;
  spec.lines.forEach((Ln, li) => {
    const a = Ln.fromXY, b = Ln.toXY, route = Ln.fromId ? [Ln.fromId] : [Ln.from + 'o'];
    for (let k = 1; k <= Ln.n; k++) { pc++; const t = Ln.endPole ? k / Ln.n : k / (Ln.n + 1), e = a[0] + (b[0] - a[0]) * t, n = a[1] + (b[1] - a[1]) * t + (k % 2 ? 1.2 : -0.8), boq = { owner: 'Electric', clamp: '8-10' }, kw = {}, en = (Ln.enc || {})[k];
      if (en && en.kind === 'clo') { Object.assign(kw, { closure: true, closureId: en.id }); Object.assign(boq, { clo: (en.size || 48) + 'C', cloSt: en.st || 'New' }); }
      if (en && en.kind === 'dnap') { Object.assign(kw, { nap: true, napId: en.id }); Object.assign(boq, { napType: 'Dummy NAP', napSt: en.st || 'New' }); }
      const id = (Ln.pre || 'zl' + li) + String(k).padStart(2, '0'); rec(id, 'Pole', (Ln.ex ? 'TP-' : 'PP-') + String(9000 + pc), Ln.ex ? 'Existing' : 'Proposed', e, n, boq, kw); route.push(id); }
    if (Ln.toId) route.push(Ln.toId); else if (!Ln.endPole) route.push(Ln.to + 'o');
    fibers.push(Object.assign({ n: li + 1, fid: Ln.fid, cab: 'F' + Ln.size, side: 'auto', ex: !!Ln.ex, path: route, fromSt: '', toSt: '', o: 'demo surveyor', t: iso(200 + li) }, Ln.ex ? { cores: Ln.size, cableId: Ln.cid || '' } : {}));
    if (!Ln.ex) route.slice(1).forEach((q, i) => links.push([route[i], q, 'F' + Ln.size]));
  });
  return { name, recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-01', site: name, siteFields: [['Project Name', name]], notes: 'made up', cable: 'F24', links, fibers, linksAt: iso(300) } };
}
/** S2a: DEMO WEST EXCHANGE › a new 24C › DN-8110, a dummy NAP at its end */
const S2A = () => demo({ name: 'DEMO S2 DNAP END', sites: [{ id: 'za', name: 'DEMO WEST EXCHANGE', code: 'DMO811', e: 0, n: 0, ports: 48, live: '1-6' }],
  lines: [{ fid: 'zf1', from: 'za', fromXY: [0, 0], toXY: [500, 120], n: 10, size: 24, endPole: true, enc: { 10: { kind: 'dnap', id: 'DN-8110', st: 'New' } } }] });
/** S1: DEMO WEST EXCHANGE › a new 48C › CL-8005 › DEMO EAST EXCHANGE (both existing) */
const S1 = () => demo({ name: 'DEMO S1 STRAIGHT', sites: [{ id: 'za', name: 'DEMO WEST EXCHANGE', code: 'DMO801', e: 0, n: 0, ports: 48, live: '1-4' }, { id: 'zb', name: 'DEMO EAST EXCHANGE', code: 'DMO802', e: 600, n: 0, ports: 48 }],
  lines: [{ fid: 'zf1', from: 'za', to: 'zb', fromXY: [0, 0], toXY: [600, 0], n: 10, size: 48, enc: { 5: { kind: 'clo', id: 'CL-8005', st: 'New', size: 48 } } }] });
/** a blank canvas: one pole and no cable; everything is drawn on the splicing page */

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
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

/** The app with a made-up project (P: { name, recs, meta }; the splice fixture when none), the splicing page open on it. */
async function openPage(P, phone) {
  P = P || F.build();
  const ctx = await browser.newContext(Object.assign({ viewport: phone ? { width: 390, height: 844 } : { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' }, phone ? { hasTouch: true, isMobile: true } : {}));
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: P.recs, name: P.name, meta: P.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  const fr = await frameOf(page);
  return { ctx, page, fr, errors };
}
async function frameOf(page) {
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the page\'s frame');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return fr;
}
const wait = (page, ms) => page.waitForTimeout(ms);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);
const hook = (page, fn, ...args) => page.evaluate(([f, a]) => Promise.resolve(window.__polecam.splice[f](...a)).then((r) => JSON.parse(JSON.stringify(r === undefined ? null : r))), [fn, args]);
/** A point of the drawing (sheet mm, y up) on the screen. */
async function scr(page, fr, xy) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const p = await fr.evaluate((q) => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), t = sv.createSVGPoint(); t.x = q[0]; t.y = 297 - q[1]; const r = t.matrixTransform(m); return { x: r.x, y: r.y }; }, xy);
  return { x: fb.x + p.x, y: fb.y + p.y };
}
const midOf = (fr, key) => fr.evaluate((k) => { const b = window.UIstage.boxOf(k); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2] : null; }, key);
/** a point's id by its drawn name */
const idOf = (fr, re) => S(fr, (src) => { const re = new RegExp(src, 'i'), p = window.AskPage.state.ctx.B.points.find((q) => re.test(window.UIcore.ptName(q.id) || '')); return p ? p.id : null; }, re.source);
/** a change made as a hand move does it (the stage's own path: a part's dx, dy in its units) */
const moveBy = (fr, view, key, dx, dy) => S(fr, ([v, k, x, y]) => { const ST = window.AskPage.state; window.UI.setView(v); window.UIcore.change('moved', () => { const E = ST.E[v] = Object.assign({}, ST.E[v]), o = Object.assign({}, E[k]); delete o.kp; delete o.pl; o.dx = (o.dx || 0) + x; o.dy = (o.dy || 0) + y; E[k] = o; }); }, [view, key, dx, dy]);

/** The drawing's invariants (view 'det' or 'sld'), in the page's frame: loose fiber ends, fiber lines through another element's box,
    slanted cable stretches, boxes on boxes, parts on no sheet's frame; the words' places (lbl:/clbl:) for F7. */
function check(v) {
  const O = window.UIcore.out(v), s = (O.place && O.place.s) || 1, tol = 0.35 * s + 0.05, prims = O.prims, syms = [], lbl = {};
  O.boxes.forEach((e, k) => { if (/^sym:/.test(k)) syms.push({ id: k.slice(4), b: e.box }); if (/^(lbl|clbl):/.test(k)) lbl[k] = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; });
  /* (beta 7.71: a cable between two rows is one line, its fibers fanned out at its two ends: that line (way) is held to every rule a fiber line is) */
  const ways = prims.filter((q) => q.way && !q.close && q.pts), fib = prims.filter((q) => q.k === 'pl' && q.pts && q.pts.length >= 2 && /^(FIBER|PATCH)/.test(q.lay) && !/^(legend|conn)$/.test(q.part || '')).concat(ways);
  const tags = prims.filter((q) => q.way && q.close && q.pts).map((q) => { const X = q.pts.map((p) => p[0]), Y = q.pts.map((p) => p[1]); return { part: q.part, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; });
  const caps = prims.filter((q) => (q.k === 'ln' || (q.k === 'pl' && q.pts && q.pts.length === 2)) && /^FIBER/.test(q.lay)).map((q) => q.pts || [q.a, q.b]);
  const dots = prims.filter((q) => q.k === 'ci' && /SPLICE/.test(q.lay)).map((q) => q.c);
  const inB = (p, b, g) => p[0] >= b[0] - g && p[0] <= b[2] + g && p[1] >= b[1] - g && p[1] <= b[3] + g, near = (a, b, g) => Math.abs(a[0] - b[0]) <= g && Math.abs(a[1] - b[1]) <= g;
  const onSeg = (p, a, b, g) => { if (p[0] < Math.min(a[0], b[0]) - g || p[0] > Math.max(a[0], b[0]) + g || p[1] < Math.min(a[1], b[1]) - g || p[1] > Math.max(a[1], b[1]) + g) return false; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / L <= g; };
  const loose = []; fib.forEach((q, i) => [q.pts[0], q.pts[q.pts.length - 1]].forEach((p) => {
    if (syms.some((S) => inB(p, S.b, tol)) || dots.some((c) => c && near(c, p, tol * 2)) || caps.some((c) => c && c.some((x) => x && near(x, p, tol * 1.5))) || tags.some((T) => T.part === q.part && inB(p, T.b, tol))) return;
    if (fib.some((q2, j) => j !== i && q2.pts.some((x, k) => near(x, p, tol) || (k && onSeg(p, q2.pts[k - 1], x, tol))))) return;
    loose.push((q.part || '') + ' ' + q.lay + ' @' + p.map((x) => x.toFixed(1)).join(','));
  }));
  const hits = (a, b, B) => { const g = 0.4 * s, R = [B[0] + g, B[1] + g, B[2] - g, B[3] - g]; if (R[0] >= R[2] || R[1] >= R[3]) return false; let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]];
    for (const [p, q] of [[-d[0], a[0] - R[0]], [d[0], R[2] - a[0]], [-d[1], a[1] - R[1]], [d[1], R[3] - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return false; } } return t1 - t0 > 1e-6; };
  const through = []; fib.forEach((q) => { const edge = (p, b) => inB(p, b, tol) && (Math.abs(p[0] - b[0]) <= tol || Math.abs(p[0] - b[2]) <= tol || Math.abs(p[1] - b[1]) <= tol || Math.abs(p[1] - b[3]) <= tol);
    /* (its own boxes: where it ends, and an enclosure it passes through: it enters and leaves on the box's edge) */
    const own = syms.filter((S) => inB(q.pts[0], S.b, tol * 3) || inB(q.pts[q.pts.length - 1], S.b, tol * 3) || q.pts.some((p) => edge(p, S.b)));
    syms.forEach((S) => { if (own.indexOf(S) >= 0) return; for (let k = 1; k < q.pts.length; k++) if (hits(q.pts[k - 1], q.pts[k], S.b)) { through.push((q.part || '') + ' through ' + S.id); break; } }); });
  /* (the fan alone may slant: under 8 mm of the drawing's own size, ending where its own cable's one line begins) */
  const fan = (q, p, o) => Math.hypot(p[0] - o[0], p[1] - o[1]) <= 8 * s && ways.some((w) => w !== q && w.part === q.part && [w.pts[0], w.pts[w.pts.length - 1]].some((x) => near(x, p, tol) || near(x, o, tol)));
  const slant = v === 'det' ? fib.filter((q) => /^cab:/.test(q.part || '') && q.pts.some((p, k) => k && !fan(q, p, q.pts[k - 1]) && Math.abs(p[0] - q.pts[k - 1][0]) > 0.05 * s && Math.abs(p[1] - q.pts[k - 1][1]) > 0.05 * s)).length : 0;
  const over = []; for (let i = 0; i < syms.length; i++) for (let j = i + 1; j < syms.length; j++) { const a = syms[i].b, b = syms[j].b; if (a[0] < b[2] - 0.2 && a[2] > b[0] + 0.2 && a[1] < b[3] - 0.2 && a[3] > b[1] + 0.2) over.push(syms[i].id + '/' + syms[j].id); }
  /* (stage 31, S3: a bypass's two panels each a box of their own: a line that neither ends at nor starts from a panel never crosses it, its
     own bypass's other panel too) */
  const byp = new Set((window.AskPage.state.model.points || []).filter((p) => p.bypass).map((p) => 'sym:' + p.id)), panel = [];
  if (v === 'det') prims.filter((q) => q.k === 'fl' && q.lay === 'HILITE' && byp.has(q.part || '') && q.pts && q.pts.length === 4).forEach((r) => {
    const xs = r.pts.map((p) => p[0]), ys = r.pts.map((p) => p[1]), B = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    fib.forEach((q) => { if ([q.pts[0], q.pts[q.pts.length - 1]].some((p) => inB(p, B, 1.5))) return; for (let k = 1; k < q.pts.length; k++) if (hits(q.pts[k - 1], q.pts[k], B)) { panel.push((q.part || '') + ' through a panel of ' + r.part); break; } }); });
  /* (stage 31, S3: words never over words: the engine's own clash rule, as the tester's harness counts it) */
  const P2 = prims.filter((q) => q.part && !/^(legend|conn|title|frm:)/.test(q.part)), cl = window.Splice.clashes(P2, v === 'det').filter((c) => (c.a.t === 2 || c.b.t === 2) && c.a.p.part !== c.b.p.part);
  const ww = cl.filter((c) => c.a.t === 2 && c.b.t === 2).map((c) => c.a.p.part + ' / ' + c.b.p.part);
  const ms = O.ms || {};
  return { fibers: fib.length, loose, through, panel, ww, clashes: cl.length, clx: cl.map((c) => (c.a.p.part || c.a.p.lay) + ' / ' + c.b.p.part + ' ' + String(c.b.p.s || '').slice(0, 24)), slant, over, outside: ms.outside || 0, frames: (ms.frames || []).length, syms: syms.map((x) => x.id).sort(), lbl, picks: O.picks || {}, at: Object.fromEntries(syms.map((x) => [x.id, [(x.b[0] + x.b[2]) / 2, (x.b[1] + x.b[3]) / 2]])), hs: Object.fromEntries(syms.map((x) => [x.id, x.b[3] - x.b[1]])) };
}
/** Each lit port's fiber traced (UIenc.pathOf), its lines on the detailed drawing joined end to end from that port to a port at another
    element (the tester's traces check, in the page's frame; a bypass's patch cord joined across its ports' squares): { n, ok, broken } */
function traces() {
  const O = window.UIcore.out('det'), res = { n: 0, ok: 0, broken: [] };
  const dSeg = (p, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy); };
  const dPoly = (p, pts) => { let d = Infinity; for (let i = 1; i < pts.length; i++) d = Math.min(d, dSeg(p, pts[i - 1], pts[i])); return d; };
  [...O.boxes.keys()].filter((k) => /^port:/.test(k) && O.boxes.get(k).idx.some((i) => /FIBER_USED|FIBER_NEW/.test(O.prims[i].lay))).forEach((k) => {
    const p = window.UIenc.pathOf(k, 'det'); if (!p) return; const set = new Set(p.parts);
    const lines = O.prims.filter((q) => q.k === 'pl' && q.pts && q.pts.length > 1 && ((set.has(q.part) && /^(FIBER|PATCH)/.test(q.lay)) || (q.way && !q.close && set.has(q.part + '@way')))), dots = O.prims.filter((q) => set.has(q.part) && q.k === 'ci');
    /* (a bypass: its patch cord and the fibers end on the two sides of a port's square, in line) */
    const sq = (a, b) => Math.abs(a[1] - b[1]) < 0.3 && Math.abs(a[0] - b[0]) < Math.max(2.2, 0.65 * ((O.place && O.place.s) || 1)); /* (the square 0.6 of the drawing's units wide) */
    const par = lines.map((_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i]))), u = (a, b) => { par[f(a)] = f(b); }, ends = (q) => [q.pts[0], q.pts[q.pts.length - 1]];
    for (let i = 0; i < lines.length; i++) for (let j = 0; j < lines.length; j++) { if (i === j) continue;
      if (lines[i].way && lines[j].way && lines[i].part === lines[j].part) { u(i, j); continue; } /* (beta 7.71: a cable that goes on at the same letter) */
      if (ends(lines[i]).some((e) => dPoly(e, lines[j].pts) < 0.4 || ends(lines[j]).some((x) => sq(e, x)))) u(i, j);
      else if (dots.some((d) => ends(lines[i]).some((e) => Math.hypot(e[0] - d.c[0], e[1] - d.c[1]) < (d.r || 0.5) + 0.4) && ends(lines[j]).some((e) => Math.hypot(e[0] - d.c[0], e[1] - d.c[1]) < (d.r || 0.5) + 0.4))) u(i, j); }
    const pl = lines.map((q, i) => [q, i]).filter(([q]) => /^port:/.test(q.part)); if (new Set(pl.map(([q]) => q.part.split(':')[1])).size < 2) return;
    res.n++; const mine = pl.filter(([q]) => q.part === k).map(([, i]) => f(i)), others = pl.filter(([q]) => q.part.split(':')[1] !== k.split(':')[1]).map(([, i]) => f(i));
    if (mine.some((c) => others.includes(c))) res.ok++; else res.broken.push(k + ' · ' + p.say);
  });
  return res;
}
/** both drawings clean (what each finding broke) and every trace whole; returns the checks */
async function clean(fr, what, o) {
  const r = {}; for (const v of ['sld', 'det']) { r[v] = await S(fr, check, v);
    assert.deepEqual(r[v].loose, [], `${what}, ${v}: no fiber line ends loose`); assert.deepEqual(r[v].through, [], `${what}, ${v}: no fiber line through another element`); assert.deepEqual(r[v].panel, [], `${what}, ${v}: no fiber line through a bypass's panel it does not end at`);
    assert.deepEqual(r[v].over, [], `${what}, ${v}: no element on another`); assert.equal(r[v].outside, 0, `${what}, ${v}: every part on a sheet`); assert.equal(r[v].slant, 0, `${what}, ${v}: square runs`); }
  if (!(o && o.det === false)) assert.deepEqual(r.det.syms.filter((id) => r.sld.syms.indexOf(id) < 0), [], `${what}: the detailed drawing shows nothing the single line does not`);
  r.tr = await S(fr, traces); assert.deepEqual(r.tr.broken, [], `${what}: every trace whole (${r.tr.ok} of ${r.tr.n})`);
  return r;
}
const answer = (fr, start, to, n) => S(fr, ([s, t, c]) => { const U = window.UIpanel; U.qAct('start', s); [].concat(t).forEach((x) => U.qAct('to', x)); U.qAct('toDone'); U.qAct('count', String(c)); }, [start, to, n]);
const toastTx = (fr) => S(fr, () => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });

test('F1 F2 F7 F8 (item 86): a bypass and two cables added, the dummy NAP and an ODF moved by hand on the detailed drawing: nothing loose, through or on another, every part on a sheet; the words already placed stay; "moved by hand" counts the user\'s moves; reopened where it was', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  const c0 = await clean(fr, 'answered');
  // a bypass placed on the single line, then two cables through it (the owner's photo1 / photo2, made up)
  const byp = await S(fr, () => { window.UI.setView('sld'); window.UIenc.placeStart('byp'); const id = window.UIenc.placeTap(null, [150, 60], { quiet: true }); window.UI.closeOverlay(); return id; });
  assert.ok(byp, 'the bypass placed');
  for (const [a, b] of [['d7site01', byp], [byp, 'd7pp20']]) { await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [a, b]); await wait(page, 200); }
  const c1 = await clean(fr, 'a bypass and two cables added');
  assert.ok(c1.det.syms.indexOf(byp) >= 0, 'the bypass on the detailed drawing once it has cables');
  // F7: each word of what was already there keeps the place it took (the same spot by its element), unless the new parts need it
  const was = Object.keys(c0.det.picks), same = was.filter((k) => c1.det.picks[k] === c0.det.picks[k]);
  assert.ok(was.length >= 8 && same.length >= Math.ceil(was.length * 0.7), `F7: the words kept in place: ${same.length} of ${was.length} (${JSON.stringify([c0.det.picks, c1.det.picks])})`);
  // F8: nothing moved by hand yet
  const chg = () => S(fr, () => { const b = document.getElementById('chgBtn'); return !b || b.hidden ? '' : b.innerText.replace(/\s+/g, ' ').trim(); });
  assert.doesNotMatch(await chg(), /moved/, 'F8: placing is not a move by hand');
  // F1: the dummy NAP moved right, the ODF up, on the detailed drawing: their fibers follow (beta 7.71: to a free place, the rows laid as they now are)
  await moveBy(fr, 'det', 'sym:d7pp20', 60, 0); await moveBy(fr, 'det', 'sym:d7site01', 0, 30); await wait(page, 200);
  const c2 = await clean(fr, 'moved by hand on the detailed drawing');
  assert.ok(c2.det.at.d7pp20[0] - c1.det.at.d7pp20[0] > 20, 'the move kept');
  const others = c1.det.syms.filter((id) => id !== 'd7pp20' && id !== 'd7site01' && c2.det.at[id]);
  assert.deepEqual(others.filter((id) => Math.hypot(c2.det.at[id][0] - c1.det.at[id][0], c2.det.at[id][1] - c1.det.at[id][1]) > 0.5), [], 'a move changes only that element (and its cables)');
  assert.match(await chg(), /^2\b.*moved by hand/, 'F8: the two moves by hand, no more');
  // the next change keeps the hand moves; reopened: every element where it was
  await S(fr, () => { window.UIpanel.qAct('count', '4'); }); await wait(page, 300);
  const c3 = await S(fr, check, 'det'); assert.ok(Math.abs(c3.at.d7pp20[0] - c2.det.at.d7pp20[0]) < 0.5 && Math.abs(c3.at.d7pp20[1] - c2.det.at.d7pp20[1]) < 0.5 + Math.max(0, c3.hs.d7pp20 - c2.det.hs.d7pp20) / 2, 'a hand move is kept by the next change (its box a fiber taller)');
  await fr.click('#doneBtn'); await wait(page, 700);
  const fr2 = await frameOf(page); await S(fr2, () => window.UI.setView('det')); await wait(page, 200);
  const c4 = await clean(fr2, 'reopened');
  assert.deepEqual(c3.syms.filter((id) => !c4.det.at[id] || Math.hypot(c4.det.at[id][0] - c3.at[id][0], c4.det.at[id][1] - c3.at[id][1]) > 0.5), [], 'reopened: every element where it was');
  assert.equal(await S(fr2, () => window.AskPage.state.dirty), false, 'reopened: nothing to save');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F13 F5 (item 86): a closure added on a new cable that ends at a dummy NAP, then a dummy NAP tapped on a cable\'s own words: each in a free place of its own on both drawings, between its neighbours; nothing loose', async () => {
  const { ctx, page, fr, errors } = await openPage(S2A());
  const dn = await idOf(fr, /DN-8110/), west = await idOf(fr, /WEST/);
  assert.ok(dn && west, 'the made-up project\'s points');
  await answer(fr, dn, [west], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); window.UI.setView('sld'); }); await wait(page, 200);
  const c0 = await clean(fr, 'answered');
  const pk = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'zf1')[0].key);
  const c1id = await S(fr, (k) => { window.UIenc.placeStart('clo'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pk);
  assert.ok(c1id, 'C1 placed on the 24C');
  const c1 = await clean(fr, 'a closure added on the 24C');
  for (const v of ['sld', 'det']) { const A = c1[v].at; assert.ok(A[c1id], `${v}: C1 drawn`); assert.ok(A[c1id][0] > A[west][0] && A[c1id][0] < A[dn][0], `${v}: C1 between DEMO WEST EXCHANGE and DN-8110 (${JSON.stringify([A[west], A[c1id], A[dn]])})`); }
  assert.ok(Math.hypot(c1.det.at[dn][0] - c0.det.at[dn][0], c1.det.at[dn][1] - c0.det.at[dn][1]) > 1 || c1.det.at[c1id][0] < c0.det.at[dn][0], 'F13: C1 never takes the place DN-8110 holds');
  // F5: a dummy NAP tapped on the cable's own words (its label, not its line)
  const lk = await S(fr, () => { const ST = window.AskPage.state; window.UI.setView('sld'); let k = null; window.UIcore.out('sld').boxes.forEach((e, key) => { if (!k && /^clbl:/.test(key)) k = key; }); return k; });
  assert.ok(lk, 'a cable\'s words on the single line');
  const d2 = await S(fr, (k) => { window.UIenc.placeStart('dnap'); return window.UIenc.placeTap(k, null, { quiet: true }); }, lk);
  assert.ok(d2, 'F5: placed on the cable whose words were tapped');
  await clean(fr, 'a dummy NAP added on the cable\'s words');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** S3: DEMO WEST EXCHANGE › a new 48C › CL-8215 › DEMO EAST EXCHANGE, a 24C branch from CL-8215 to DN-8216 */
const S3 = () => demo({ name: 'DEMO S3 BYPASS', sites: [{ id: 'za', name: 'DEMO WEST EXCHANGE', code: 'DMO821', e: 0, n: 0, ports: 48, live: '1-4' }, { id: 'zb', name: 'DEMO EAST EXCHANGE', code: 'DMO822', e: 900, n: 0, ports: 48, live: '1-2' }],
  lines: [{ fid: 'zf1', from: 'za', to: 'zb', fromXY: [0, 0], toXY: [900, 0], n: 9, size: 48, pre: 'zc', enc: { 5: { kind: 'clo', id: 'CL-8215', st: 'New', size: 48 } } },
    { fid: 'zf2', fromId: 'zc05', fromXY: [450, 0], toXY: [600, -300], n: 6, size: 24, pre: 'zd', endPole: true, enc: { 6: { kind: 'dnap', id: 'DN-8216', st: 'New' } } }] });

for (const way of ['an ODF', 'a bypass']) test(`F14 (item 86): ${way} added by an existing exchange and one cable from the exchange to it: the existing fibers stay on their ports, every trace whole, the new cable starts at the exchange`, async () => {
  const { ctx, page, fr, errors } = await openPage(S3());
  const west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), dn = await idOf(fr, /DN-8216/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const c0 = await clean(fr, 'answered');
  const wb = await S(fr, (k) => window.UIstage.boxOf(k), 'sym:' + west);
  const od = await S(fr, ([k, p]) => { window.UIenc.placeStart(k); const id = window.UIenc.placeTap(null, p, { quiet: true }); window.UI.closeOverlay(); return id; }, [way === 'an ODF' ? 'site' : 'byp', [wb[2] + 30, wb[1] - 40]]);
  await clean(fr, way + ' placed (no cable yet)', { det: false });
  await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [west, od]); await wait(page, 300);
  const c1 = await clean(fr, way + ' and a cable to it');
  assert.ok(c1.det.syms.indexOf(od) >= 0, 'on the detailed drawing with its cable');
  assert.ok(c1.tr.n >= c0.tr.n, `the traces kept: ${c1.tr.n} (were ${c0.tr.n})`);
  const moved = c0.det.syms.filter((id) => Math.hypot(c1.det.at[id][0] - c0.det.at[id][0], c1.det.at[id][1] - c0.det.at[id][1]) > 0.5);
  assert.ok(moved.length <= 1, `the boxes already there stay (moved: ${JSON.stringify(moved)})`);
  assert.deepEqual(errors, []);
  await ctx.close();
});

for (const how of ['one cable at a time', 'in one way (Connect)']) test(`F22 (item 88): ODF › bypass › ODF drawn by hand after the work started, ${how}: one connection from exchange to exchange, patched P↔P at the bypass, on vacant ports, every trace whole`, async () => {
  const { ctx, page, fr, errors } = await openPage(S3());
  const west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), dn = await idOf(fr, /DN-8216/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const n0 = await S(fr, () => window.AskPage.state.ctx.J.conns.length);
  const wb = await S(fr, (k) => window.UIstage.boxOf(k), 'sym:' + west);
  const b1 = await S(fr, (p) => { window.UIenc.placeStart('byp'); const id = window.UIenc.placeTap(null, p, { quiet: true }); window.UI.closeOverlay(); return id; }, [wb[2] + 30, wb[1] - 40]);
  const ways = how === 'one cable at a time' ? [[west, b1], [b1, east]] : [[west, b1, east]];
  for (const w of ways) { await S(fr, (W) => { window.UIenc.placeStart('cab'); W.forEach((x) => window.UIenc.placeTap('sym:' + x)); window.UIenc.placeTap('sym:' + W[W.length - 1]); window.UI.closeOverlay(); }, w); await wait(page, 300); }
  const cn = await S(fr, ([a, b, by]) => { const ST = window.AskPage.state; return ST.ctx.J.conns.filter((c) => [c.start, c.end].sort().join() === [a, b].sort().join() && c.via.indexOf(by) >= 0).map((c) => ({ n: c.n, ports: [c.pieces[0].list, c.pieces[c.pieces.length - 1].list], st: c.st })); }, [west, east, b1]);
  assert.equal(cn.length, 1, `one connection from DEMO WEST EXCHANGE through the bypass to DEMO EAST EXCHANGE (${JSON.stringify(cn)})`);
  assert.equal(cn[0].n, 2, 'it carries the work\'s count of fibers');
  assert.equal(await S(fr, () => window.AskPage.state.ctx.J.conns.length), n0 + 1, 'the work\'s own connections kept');
  assert.deepEqual(await S(fr, () => window.AskPage.state.ctx.J.conf.map((c) => c.kind + ': ' + c.text)), [], 'no conflict: vacant ports, nothing spliced twice');
  const byPage = await S(fr, (id) => { window.UIpanel.openPanel('enc:' + id); return document.getElementById('pbody').innerText.replace(/\s+/g, ' '); }, b1);
  assert.match(byPage, /passes through the cords/, 'the bypass\'s page names the connection its patch cords carry');
  assert.doesNotMatch(byPage, /No connection/i);
  const c1 = await clean(fr, 'ODF › bypass › ODF drawn by hand');
  assert.ok(c1.tr.n >= 2, `the new connection's traces counted (${c1.tr.ok} of ${c1.tr.n})`);
  /* (stage 32, Q13, the owner: yes to "show the fiber count on a bypass way you drew by hand") on the single line each of the way's two cables
     says the fibers it carries for it, in its words */
  const nF = await S(fr, () => [...new Set(window.UIcore.out('sld').prims.filter((q) => q.k === 'tx' && q.s === '2F' && /^clbl:/.test(q.part || '')).map((q) => q.part))]);
  assert.equal(nF.length, 2, 'the way\'s fiber count, 2F, in the words of both its cables: ' + nF.join());
  // reopened: the same
  await fr.click('#doneBtn'); await wait(page, 700);
  const fr2 = await frameOf(page);
  assert.equal(await S(fr2, ([a, b]) => window.AskPage.state.ctx.J.conns.filter((c) => [c.start, c.end].sort().join() === [a, b].sort().join()).length, [west, east]), 1, 'reopened: the connection there');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S3 (item 86): two bypasses in a row, then CL-8215 › a bypass › DN-8216 (a loop drawn by hand): no box on another, no line loose or through a box (nor through its own bypass\'s other panel), every trace whole; on the single line no words over words', async () => {
  const { ctx, page, fr, errors } = await openPage(S3());
  const west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), dn = await idOf(fr, /DN-8216/), cl = await idOf(fr, /CL-8215/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const put = (k, p) => S(fr, ([k2, q]) => { window.UIenc.placeStart(k2); const id = window.UIenc.placeTap(null, q, { quiet: true }); window.UI.closeOverlay(); return id; }, [k, p]);
  const cab = async (a, b) => { await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [a, b]); await wait(page, 250); };
  const bx = (id) => S(fr, (k) => window.UIstage.boxOf(k), 'sym:' + id);
  const wb = await bx(west), b1 = await put('byp', [wb[2] + 30, wb[1] - 40]); await cab(west, b1); await cab(b1, east);
  const bb = await bx(b1), b2 = await put('byp', [bb[2] + 40, bb[1] - 10]); await cab(b1, b2); await cab(b2, east);
  /* (the tester's harness looks at both drawings after each step: a drawing once seen is kept as it is) */
  const seen = async () => { for (const v of ['sld', 'det', 'sld']) { await S(fr, (w) => { window.UI.setView(w); window.UIstage.fit(); }, v); await wait(page, 150); } };
  const words = (r, what) => assert.deepEqual(r.sld.ww, [], `${what}: on the single line no words over words`);
  await seen(); words(await clean(fr, 'two bypasses in a row'), 'two bypasses in a row');
  const cb = await bx(cl), b3 = await put('byp', [cb[2] + 25, cb[1] - 25]); await cab(cl, b3);
  await seen(); words(await clean(fr, 'CL-8215 › a bypass'), 'CL-8215 › a bypass');
  await cab(b3, dn);
  await seen(); const r = await clean(fr, 'CL-8215 › a bypass › DN-8216'); words(r, 'CL-8215 › a bypass › DN-8216');
  assert.ok(r.sld.clashes <= 8, 'the single line: hardly a line through words (' + r.sld.clashes + '; 106 here before [E42] moved labels further): ' + r.sld.clx.join(' | '));
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** S2b: DEMO WEST EXCHANGE › a new 24C › DN-8120 › another new 24C › DEMO EAST EXCHANGE */
const S2B = () => demo({ name: 'DEMO S2 DNAP MIDDLE', sites: [{ id: 'za', name: 'DEMO WEST EXCHANGE', code: 'DMO811', e: 0, n: 0, ports: 48, live: '1-6' }, { id: 'zb', name: 'DEMO EAST EXCHANGE', code: 'DMO812', e: 900, n: 0, ports: 48, live: '1-2' }],
  lines: [{ fid: 'zf1', from: 'za', fromXY: [0, 0], toXY: [450, 0], n: 8, size: 24, endPole: true, pre: 'zm', enc: { 8: { kind: 'dnap', id: 'DN-8120', st: 'New' } } },
    { fid: 'zf2', fromId: 'zm08', to: 'zb', fromXY: [450, 0], toXY: [900, 0], n: 8, size: 24, pre: 'zn' }] });

test('F21: a dummy NAP in the middle of a line, met by two 24C: both in its pair port (in and out), nothing "to fix" before the user does anything; the first Next is where the work starts', async () => {
  const { ctx, page, fr, errors } = await openPage(S2B());
  const dn = await idOf(fr, /DN-8120/);
  const r = await S(fr, (id) => { const ST = window.AskPage.state, P = window.UIenc.portsOf ? window.UIenc.portsOf(id) : null; return { light: ST.ctx.J.conf.concat([]).filter((c) => c.kind === 'light').length, items: window.UIpanel.items().filter((x) => x.kind === 'bad').map((x) => x.title), first: (window.UIpanel.items()[0] || {}).key, main: P ? P.main.length : null, extra: P ? P.extra.length : null }; }, dn);
  assert.deepEqual(r.items, [], `nothing to fix (${JSON.stringify(r)})`);
  assert.equal(r.light, 0, 'no heavy cable at an extra port');
  if (r.main != null) { assert.equal(r.main, 2, 'the pair port takes both 24C'); assert.equal(r.extra, 0); }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('S2b (item 86): a closure added on the onward 24C past a dummy NAP in the middle, then a dummy NAP on the first 24C: both legs still reach their exchanges, nothing to fix, nothing loose or through', async () => {
  const { ctx, page, fr, errors } = await openPage(S2B());
  const dn = await idOf(fr, /DN-8120/), west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const bad = () => S(fr, () => window.UIpanel.items().filter((x) => x.kind === 'bad').map((x) => x.title));
  const legs = () => S(fr, () => window.AskPage.state.ctx.plan.legs.map((l) => l.b + ':' + (l.routed ? 'routed' : l.state)));
  assert.deepEqual(await bad(), []);
  for (const [k, re] of [['clo', 'zf2'], ['dnap', 'zf1']]) {
    const id = await S(fr, ([k2, r]) => { const pk = window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === r)[0].key; window.UIenc.placeStart(k2); const x = window.UIenc.placeTap('cab:' + pk, null, { quiet: true }); window.UI.closeOverlay(); return x; }, [k, re]);
    assert.ok(id, k + ' placed on ' + re); await wait(page, 200);
    assert.deepEqual(await bad(), [], `${k} on ${re}: nothing to fix (${JSON.stringify(await legs())})`);
    await clean(fr, k + ' added on ' + re);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F17: deleting a closure placed here says what goes with it (its cable to the new site); Undo brings all back', async () => {
  const { ctx, page, fr, errors } = await openPage(S2A());
  const dn = await idOf(fr, /DN-8110/), west = await idOf(fr, /WEST/);
  await answer(fr, dn, [west], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const site = await S(fr, () => { window.UIenc.placeStart('site'); const id = window.UIenc.placeTap(null, [200, 200], { quiet: true }); window.UI.closeOverlay(); return id; });
  const pk = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'zf1')[0].key);
  const c1 = await S(fr, (k) => { window.UIenc.placeStart('clo'); const id = window.UIenc.placeTap('cab:' + k, null, { quiet: true }); window.UI.closeOverlay(); return id; }, pk);
  await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [c1, site]); await wait(page, 300);
  const n0 = await S(fr, () => window.AskPage.state.A.canvas.runs.length);
  // an earlier delete said once already: what goes with this one is said all the same
  await S(fr, () => window.UI.toast('Deleted: something earlier'));
  await S(fr, (id) => { window.UIenc.delItems(['sym:' + id], { now: true }); }, c1); await wait(page, 200);
  const tx = await toastTx(fr);
  assert.match(tx, /^Deleted: .*with its cable to SITE 1/, `the toast says the cable went with it (${tx})`);
  assert.equal(await S(fr, () => window.AskPage.state.A.canvas.runs.length), n0 - 1);
  await S(fr, () => window.UI.undo ? window.UI.undo() : document.getElementById('undoBtn').click()); await wait(page, 200);
  assert.equal(await S(fr, () => window.AskPage.state.A.canvas.runs.length), n0, 'Undo brings the cable back');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F20: the panel follows the element the user selects, moves or adds (a page about another element gives way); the list stays', async () => {
  const { ctx, page, fr, errors } = await openPage(S3());
  const west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), dn = await idOf(fr, /DN-8216/), cl = await idOf(fr, /CL-8215/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, (id) => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); window.UIpanel.openPanel('fdu:' + id); }, east); await wait(page, 300);
  assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'fdu:' + east);
  const m = await midOf(fr, 'sym:' + cl), p = await scr(page, fr, m);
  await page.mouse.click(p.x, p.y); await wait(page, 400);
  assert.deepEqual(await S(fr, () => window.AskPage.state.sel), ['sym:' + cl], 'CL-8215 selected');
  assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'enc:' + cl, 'the panel shows the element selected');
  const nid = await S(fr, () => { window.UIenc.placeStart('dnap'); const k = window.AskPage.state.ctx.B.pieces.filter((q) => q.fid === 'zf2')[0].key; return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); });
  assert.ok(nid, 'a dummy NAP added');
  assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'fdu:' + nid, 'the panel shows the element added');
  await S(fr, () => window.UIpanel.openPanel('home')); await page.mouse.click(p.x, p.y); await wait(page, 400);
  assert.equal(await S(fr, () => window.AskPage.state.panel.at), 'home', 'the list stays');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F19 F18: a phone: after Add the sheet stays lowered, the drawing in sight; the "moved by hand" button clear of the view chip; the toolbar row shows that it scrolls', async () => {
  const { ctx, page, fr, errors } = await openPage(S3(), true);
  const west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), dn = await idOf(fr, /DN-8216/);
  await answer(fr, dn, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const wb = await S(fr, (k) => window.UIstage.boxOf(k), 'sym:' + west);
  const od = await S(fr, (p) => { window.UIenc.placeStart('site'); const id = window.UIenc.placeTap(null, p, { quiet: true }); window.UI.closeOverlay(); return id; }, [wb[2] + 30, wb[1] - 40]);
  await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [west, od]); await wait(page, 400);
  const sh = await S(fr, () => { const pn = document.getElementById('panel'); return { peek: pn.classList.contains('peek'), at: window.AskPage.state.panel.at, h: pn.getBoundingClientRect().height, H: window.innerHeight }; });
  assert.ok(sh.peek && sh.h < sh.H * 0.3, `F19: the sheet lowered after Add (${JSON.stringify(sh)})`);
  assert.match(sh.at, /^cab:/, 'F19: its handle raises the new cable\'s page');
  await moveBy(fr, 'sld', 'sym:' + od, 10, 0); await wait(page, 300);
  const ov = await S(fr, () => { const a = document.getElementById('viewChip').getBoundingClientRect(), b = document.getElementById('chgBtn').getBoundingClientRect(), d = document.getElementById('drwRow');
    return { shown: !document.getElementById('chgBtn').hidden, over: a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom, scrolls: d.scrollWidth > d.clientWidth, shade: /gradient/.test(getComputedStyle(d).backgroundImage) }; });
  assert.ok(ov.shown, 'the moved-by-hand button shown');
  assert.equal(ov.over, false, 'F18: the button does not cover the view chip');
  if (ov.scrolls) assert.ok(ov.shade, 'F18: the toolbar row shows that it scrolls');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/** S5: an existing 96C main DEMO WEST › DEMO EAST with 4 closures (existing and new; express fibers), a closure with 4 cables (CL-8302: two
    branches to dummy NAPs), an ODF with 2 cables (a 48C to CL-8305 and DN-830C), a 12C to DN-830D */
const S5 = () => demo({ name: 'DEMO S5 MIXED', sites: [{ id: 'za', name: 'DEMO WEST EXCHANGE', code: 'DMO831', e: 0, n: 0, ports: 96, live: '1-12' }, { id: 'zb', name: 'DEMO EAST EXCHANGE', code: 'DMO832', e: 1300, n: 0, ports: 96, live: '1-8' }],
  lines: [
    { fid: 'zf1', from: 'za', to: 'zb', fromXY: [0, 0], toXY: [1300, 0], n: 12, size: 96, ex: true, cid: '96E-0831', pre: 'zm', enc: { 2: { kind: 'clo', id: 'CL-8301', st: 'Existing', size: 96 }, 4: { kind: 'clo', id: 'CL-8302', st: 'New', size: 96 }, 7: { kind: 'clo', id: 'CL-8303', st: 'Existing', size: 96 }, 10: { kind: 'clo', id: 'CL-8304', st: 'New', size: 96 } } },
    { fid: 'zf2', fromId: 'zm04', fromXY: [400, 0], toXY: [500, 350], n: 6, size: 24, pre: 'zp', endPole: true, enc: { 6: { kind: 'dnap', id: 'DN-830A', st: 'New' } } },
    { fid: 'zf3', fromId: 'zm04', fromXY: [400, 0], toXY: [300, -300], n: 4, size: 12, pre: 'zq', endPole: true, enc: { 4: { kind: 'dnap', id: 'DN-830B', st: 'New' } } },
    { fid: 'zf4', from: 'za', fromXY: [0, 0], toXY: [-100, 400], n: 6, size: 48, pre: 'zr', endPole: true, enc: { 3: { kind: 'clo', id: 'CL-8305', st: 'New', size: 48 }, 6: { kind: 'dnap', id: 'DN-830C', st: 'New' } } },
    { fid: 'zf5', fromId: 'zm10', fromXY: [1000, 0], toXY: [1100, 300], n: 5, size: 12, pre: 'zs', endPole: true, enc: { 5: { kind: 'dnap', id: 'DN-830D', st: 'New' } } }] });
/** a hand move in sheet mm (the stage's own units for that part) */
const moveMM = (fr, view, key, mx, my) => S(fr, ([v, k, x, y]) => { const ST = window.AskPage.state; window.UI.setView(v); const u = window.UIstage.unitOf(k); window.UIcore.change('moved', () => { const E = ST.E[v] = Object.assign({}, ST.E[v]), o = Object.assign({}, E[k]); delete o.kp; delete o.pl; o.dx = (o.dx || 0) + x / u; o.dy = (o.dy || 0) + y / u; E[k] = o; }); }, [view, key, mx, my]);

test('F1 (item 86, S5): a closure with four cables and express fibers moved by hand on the detailed drawing, a dummy NAP on the single line, a closure added on a branch: its fibers follow, nothing loose, every trace whole', async () => {
  const { ctx, page, fr, errors } = await openPage(S5());
  const dnA = await idOf(fr, /DN-830A/), dnB = await idOf(fr, /DN-830B/), dnC = await idOf(fr, /DN-830C/), dnD = await idOf(fr, /DN-830D/), west = await idOf(fr, /WEST/), east = await idOf(fr, /EAST/), c2 = await idOf(fr, /CL-8302/);
  await answer(fr, dnA, [west, east], 2); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  await clean(fr, 'answered');
  await moveMM(fr, 'det', 'sym:' + c2, 0, 30); await wait(page, 200);
  await clean(fr, 'CL-8302 moved on the detailed drawing');
  await moveMM(fr, 'sld', 'sym:' + dnA, 0, -20); await wait(page, 200);
  await clean(fr, 'DN-830A moved on the single line');
  const pk = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'zf2')[0].key);
  await S(fr, (k) => { window.UIenc.placeStart('clo'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pk);
  await clean(fr, 'a closure added on the 24C to DN-830A');
  assert.ok([dnB, dnC, dnD].every(Boolean));
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* (stage 31, S5, the owner: "as i add more elements on the single line diagram, the more the detailed splicing details destroys itself") the
   work done on the single line only, the detailed drawing opened once at the end; and the same steps with the detailed drawing looked at
   after each (from the first answers on: one seen before them is kept as it was seen, F9): its boxes the same either way */
const onCable = (kind, fid) => async (fr) => { const id = await S(fr, ([k, f]) => { const pk = window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === f)[0].key; window.UIenc.placeStart(k); const x = window.UIenc.placeTap('cab:' + pk, null, { quiet: true }); window.UI.closeOverlay(); return x; }, [kind, fid]); assert.ok(id, kind + ' placed on ' + fid); };
const answerBy = (start, to, n) => async (fr) => { const ids = await S(fr, (L) => L.map((src) => { const re = new RegExp(src, 'i'), p = window.AskPage.state.ctx.B.points.find((q) => re.test(window.UIcore.ptName(q.id) || '')); return p ? p.id : null; }), [start].concat(to).map((r) => r.source)); await answer(fr, ids[0], ids.slice(1), n); };
const editSld = async (fr) => S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); });
const moveOn = (re, mx, my, v) => async (fr) => { const id = await idOf(fr, re); await moveMM(fr, v || 'sld', 'sym:' + id, mx, my); if (v) await S(fr, () => window.UI.setView('sld')); };
/* (a mouse drag on a drawing, as a user does it: smart guides snap it) */
const dragOn = (re, d, v) => async (fr, page) => {
  const id = await idOf(fr, re); await S(fr, (w) => { window.UI.setView(w); window.UIstage.fit(); }, v); await wait(page, 200);
  const m = await midOf(fr, 'sym:' + id), a = await scr(page, fr, m), b = await scr(page, fr, [m[0] + d[0], m[1] + d[1]]);
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(a.x + 6, a.y + 6, { steps: 3 }); await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up(); await wait(page, 300);
  if (v !== 'sld') await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); });
};
const viaBypass = async (fr, page) => {
  const byp = await S(fr, () => { window.UIenc.placeStart('byp'); const id = window.UIenc.placeTap(null, [150, 60], { quiet: true }); window.UI.closeOverlay(); return id; }); assert.ok(byp, 'the bypass placed');
  for (const [a, b] of [['d7site01', byp], [byp, 'd7pp20']]) { await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); window.UI.closeOverlay(); }, [a, b]); await wait(page, 200); }
};
async function sldOnly(P, steps, look) {
  const { ctx, page, fr, errors } = await openPage(P);
  const both = async () => { if (!look) return; for (const v of ['det', 'sld']) { await S(fr, (w) => { window.UI.setView(w); window.UIstage.fit(); }, v); await wait(page, 150); } };
  for (const st of steps) { await st(fr, page); await wait(page, 250); await both(); }
  const unseen = await S(fr, () => !(window.AskPage.state.seen || {}).det);
  await S(fr, () => { window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 250);
  return { ctx, fr, errors, unseen };
}
for (const [name, P, steps, det] of [
  ['S5: DN-830A moved, then a closure added on each of three branches', () => S5(), [answerBy(/DN-830A/, [/WEST/, /EAST/], 2), editSld, moveOn(/DN-830A/, 0, -20), onCable('clo', 'zf2'), onCable('clo', 'zf3'), onCable('clo', 'zf5')]],
  ['S5 as the tester found it: four legs, CL-8302 dragged on the detailed drawing, then DN-830A dragged and a closure added beside DN-830B', () => S5(), [answerBy(/DN-830A/, [/DN-830B/, /WEST/, /EAST/, /DN-830D/], 2), editSld, dragOn(/CL-8302/, [0, 30], 'det'), dragOn(/DN-830A/, [30, 0], 'sld'), onCable('clo', 'zf2')], true],
  ['S2b: a closure on the onward 24C, a dummy NAP on the first', () => S2B(), [answerBy(/DN-8120/, [/WEST/, /EAST/], 2), editSld, onCable('clo', 'zf2'), onCable('dnap', 'zf1')]],
  ['the owner\'s photo1 steps (made up): a bypass and two cables through it', undefined, [async (fr) => answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3), editSld, viaBypass]]]) {
  test(`item 86, ${name},${det ? ' then' : ''} on the single line only, the detailed drawing opened once at the end: nothing loose, through a box or on another there; the same as when it is looked at after each step`, async () => {
    const a = await sldOnly(P && P(), steps, false);
    if (!det) assert.ok(a.unseen, 'the detailed drawing not opened before the end');
    const r = await clean(a.fr, name + ', the detailed drawing opened at the end');
    assert.deepEqual(a.errors, []); await a.ctx.close();
    const b = await sldOnly(P && P(), steps, true);
    const r2 = await clean(b.fr, name + ', the detailed drawing looked at after each step');
    const off = r.det.syms.filter((id) => !r2.det.at[id] || Math.hypot(r2.det.at[id][0] - r.det.at[id][0], r2.det.at[id][1] - r.det.at[id][1]) > 0.5);
    assert.deepEqual(off, [], 'the detailed drawing the same whether or not it was opened between the steps');
    assert.deepEqual(b.errors, []); await b.ctx.close();
  });
}

/* (stage 32, item 92, the owner: "can you allow the users to rearrange the elements on the splicing details.. the fiber line on this drawing
   must not be broken if it is connected"; the video: a cable's bundle moved left, its lines left hanging) everything moved with the mouse as a
   user does it, both ways and across another element: an element's box, a closure's oval, a cable's bundle (its oval and its lines), a cable's
   line on the single line, several selected by a box: after each, every fiber line joined at both ends, square, through no box */
/** a point of a part where a tap takes that part (sheet mm, y up) */
const grab = (fr, key) => S(fr, (k) => { const O = window.UIcore.out(), e = O.boxes.get(k); if (!e) return null; const pts = [];
  e.idx.forEach((i) => { const q = O.prims[i]; if (q.pts) q.pts.forEach((p, j) => { pts.push(p); if (j) pts.push([(p[0] + q.pts[j - 1][0]) / 2, (p[1] + q.pts[j - 1][1]) / 2]); }); if (q.p) pts.push(q.p); if (q.c) pts.push([q.c[0], q.c[1] + q.r]); });
  return pts.find((p) => window.UIstage.hitAllMM(p)[0] === k) || null; }, key);
/** a mouse drag on the drawing from a to b (sheet mm, y up) */
async function drag(page, fr, a, b, o) {
  const A = await scr(page, fr, a), B = await scr(page, fr, b), mod = o && o.shift ? 'Shift' : o && o.alt ? 'Alt' : null; if (mod) await page.keyboard.down(mod); /* (Alt: no smart guide) */
  await page.mouse.move(A.x, A.y); await page.mouse.down(); await page.mouse.move(A.x + 6, A.y + 6, { steps: 3 }); await page.mouse.move(B.x, B.y, { steps: 12 }); await page.mouse.up();
  if (mod) await page.keyboard.up(mod); await wait(page, 350);
}
/** a part dragged by d (sheet mm) from where a tap takes it */
async function dragPart(page, fr, key, d) { await S(fr, (k) => { window.AskPage.state.sel = []; window.UIstage.showPart(k, 260); }, key); /* (nothing selected: no handle in the way) */ await wait(page, 150); const a = await grab(fr, key); assert.ok(a, 'a place to take ' + key); await drag(page, fr, a, [a[0] + d[0], a[1] + d[1]], { alt: true }); await S(fr, () => window.UIstage.fit()); await wait(page, 150); }
const boxOfK = (fr, k) => S(fr, (x) => window.UIstage.boxOf(x), k);

test('item 92: on the detailed drawing each cable\'s bundle, a closure\'s oval, an element\'s box and several selected by a box dragged both ways and across another element: every fiber line joined at both ends, square, through no box; the bundle\'s oval goes where it was dropped', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  await clean(fr, 'answered');
  const cabs = await S(fr, () => [...window.UIcore.out('det').boxes.keys()].filter((k) => /^cab:/.test(k)));
  assert.ok(cabs.length >= 2, 'the bundles: ' + cabs.join(', '));
  const oval = (k) => S(fr, (x) => { const o = window.UIcore.out('det').prims.find((q) => q.ov && q.part === x); if (!o) return null; const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }, k);
  for (const k of cabs) {
    for (const d of [[-12, 14], [10, -26]]) {
      const o0 = await oval(k); await dragPart(page, fr, k, d); const o1 = await oval(k);
      await clean(fr, `${k} dragged by ${d}`);
      assert.ok(Math.abs((o1[1] - o0[1]) - d[1]) < 2.5, `${k}: its oval at the level it was dropped (${(o1[1] - o0[1]).toFixed(1)} of ${d[1]})`);
    }
  }
  // a closure's oval (its box on the detailed drawing) up past the bundles, an ODF's box down and across the closure to its other side
  await dragPart(page, fr, 'sym:d7tp12', [0, 40]); await clean(fr, 'the closure CL-0712 dragged up');
  await dragPart(page, fr, 'sym:d7tp12', [0, -70]); await clean(fr, 'the closure CL-0712 dragged down past its cables');
  const b1 = await boxOfK(fr, 'sym:d7site01'), bc = await boxOfK(fr, 'sym:d7tp12');
  await dragPart(page, fr, 'sym:d7site01', [bc[2] - b1[0] + 30, -60]); await clean(fr, 'the north ODF dragged across the closure to its other side');
  await dragPart(page, fr, 'sym:d7site01', [-(bc[2] - b1[0] + 30), 60]); await clean(fr, 'and back');
  // several selected by a window round the dummy NAP and its words, then dragged together
  const bd = await boxOfK(fr, 'sym:d7pp20'), bl = await boxOfK(fr, 'lbl:d7pp20'), U = [Math.min(bd[0], bl[0]) - 3, Math.min(bd[1], bl[1]) - 3, Math.max(bd[2], bl[2]) + 3, Math.max(bd[3], bl[3]) + 3];
  await drag(page, fr, [U[0], U[3]], [U[2], U[1]]);
  const sel = await S(fr, () => window.AskPage.state.sel.slice().sort());
  assert.ok(sel.includes('sym:d7pp20') && sel.includes('lbl:d7pp20:n') && sel.includes('lbl:d7pp20:r'), 'the window picked the dummy NAP and its words (each piece, stage 33): ' + sel.join(', '));
  const g = await grab(fr, 'sym:d7pp20'); await drag(page, fr, g, [g[0] + 15, g[1] - 25]); await clean(fr, 'the dummy NAP and its words dragged together');
  const E = await S(fr, () => window.AskPage.state.E.det);
  assert.ok(!Object.keys(E).some((k) => /^lbl:d7pp20(:|$)/.test(k) && (E[k].dx || E[k].dy) && !E[k].kp), 'its words went with it, not moved twice');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('item 92: on the single line an element dragged across another, a cable\'s line dragged up, down and along, several selected by a crossing box dragged: every line joined to its boxes, square', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const lines = await S(fr, () => [...window.UIcore.out('sld').boxes.keys()].filter((k) => /^cab:/.test(k)));
  const ends = (k) => S(fr, (x) => { const O = window.UIcore.out('sld'), q = O.prims.find((p) => p.part === x && p.k === 'pl' && /^FOC_/.test(p.lay)), ids = x.slice(4).split('~').slice(1, 3);
    const on = (p, b) => p[0] >= b[0] - 0.6 && p[0] <= b[2] + 0.6 && p[1] >= b[1] - 0.6 && p[1] <= b[3] + 0.6;
    const sq = q.pts.every((p, i) => !i || Math.abs(p[0] - q.pts[i - 1][0]) < 1e-6 || Math.abs(p[1] - q.pts[i - 1][1]) < 1e-6);
    return { sq, on: ids.every((id) => { const b = O.boxes.get('sym:' + id); return b && [q.pts[0], q.pts[q.pts.length - 1]].some((p) => on(p, b.box)); }), n: q.pts.length }; }, k);
  for (const k of lines) for (const d of [[0, 12], [0, -18], [15, 0]]) {
    await dragPart(page, fr, k, d); const e = await ends(k);
    assert.ok(e.on && e.sq, `${k} dragged by ${d}: its ends on its boxes, square (${JSON.stringify(e)})`);
    await clean(fr, `${k} dragged by ${d}`);
  }
  const bA = await boxOfK(fr, 'sym:d7tp12'), bB = await boxOfK(fr, 'sym:d7tp20');
  await dragPart(page, fr, 'sym:d7tp12', [bB[2] - bA[0] + 20, 30]); await clean(fr, 'CL-0712 dragged across CL-0720');
  // a crossing box (right to left) touching the dummy NAP's symbol and its cable's line
  const bd = await boxOfK(fr, 'sym:d7pp20'); await drag(page, fr, [bd[2] - 1, bd[3] + 4], [bd[0] - 6, bd[1] + (bd[3] - bd[1]) / 2]);
  const sel = await S(fr, () => window.AskPage.state.sel.slice());
  assert.ok(sel.includes('sym:d7pp20'), 'the crossing box picked what it touched: ' + sel.join(', '));
  const g = await grab(fr, 'sym:d7pp20'); await drag(page, fr, g, [g[0] - 10, g[1] + 20]); await clean(fr, 'the crossing box\'s pick dragged together');
  for (const k of lines) { const e = await ends(k); assert.ok(e.on && e.sq, `${k} still joined after the moves: ${JSON.stringify(e)}`); }
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* (stage 32, item 93, the owner's video: the words' arrow pointing at their own corner, or left where it was; Q6: "moving a cable's oval leaves
   its words where the user put them; only the arrow follows") each cable's words' arrow ends on its cable's oval (the tip on its edge), starts
   from the side of the words nearest the oval and stays clear of them; after the words are dragged and after the bundle (with its oval) is
   dragged; the bundle's words stay where they were; the A3 sheets (and so the PDF) draw the same arrows */
const arrows = (fr, sheet) => S(fr, (sh) => { let P = window.UIcore.out('det').prims;
  if (sh) { const all = window.UIcore.sheetsAll(); P = [].concat(...all.filter((s) => s.prims.some((q) => q.ov)).map((s) => s.prims)); }
  const box = (L) => { let b = null; L.forEach((q) => { const pts = q.pts || (q.p ? [q.p] : []); pts.forEach((p) => { b = b ? [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])] : [p[0], p[1], p[0], p[1]]; }); }); return b; };
  const out = { '@s': sh ? 1 : window.UIcore.out('det').place.s || 1 }; P.forEach((q) => { if (!q.ov || !/^cab:/.test(q.part || '')) return; const k = q.part.slice(4), b = box([q]), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], rx = (b[2] - b[0]) / 2, ry = (b[3] - b[1]) / 2;
    const L = P.filter((p) => p.ldr === 'clbl:' + k), hd = L.find((p) => p.k === 'fl'), sh2 = L.find((p) => p.k === 'pl');
    const T = P.filter((p) => p.part === 'clbl:' + k && p.k === 'tx'), tb = T.length ? window.UIstage && !sh ? window.UIstage.boxOf('clbl:' + k) : null : null;
    out[k] = { c, n: L.length, on: hd ? Math.abs(((hd.pts[0][0] - c[0]) / rx) ** 2 + ((hd.pts[0][1] - c[1]) / ry) ** 2 - 1) : null, s: sh2 ? sh2.pts[0] : null, tb, words: T.map((p) => p.p) }; });
  return out; }, !!sheet);
const checkArrows = (A, what) => { const ks = Object.keys(A).filter((k) => k[0] !== '@' && A[k].n), sc = A['@s']; assert.ok(ks.length, what + ': arrows drawn');
  ks.forEach((k) => { const a = A[k]; assert.ok(a.on < 0.06, `${what}: ${k}'s arrow ends on its oval (${a.on.toFixed(3)})`);
    if (!a.tb) return; const b = a.tb, s = a.s, inside = s[0] > b[0] + 0.05 && s[0] < b[2] - 0.05 && s[1] > b[1] + 0.05 && s[1] < b[3] - 0.05; assert.ok(!inside, `${what}: ${k}'s arrow starts clear of its words`);
    const gx = Math.max(b[0] - a.c[0], 0, a.c[0] - b[2]), gy = Math.max(b[1] - a.c[1], 0, a.c[1] - b[3]), g = 0.45 * sc, d = (v, w) => Math.abs(v - w) < 0.15 * sc; /* (0.45 of the drawing's mm clear of the words) */
    assert.ok(gy >= gx ? d(s[1], a.c[1] < b[1] ? b[1] - g : b[3] + g) : d(s[0], a.c[0] < b[0] ? b[0] - g : b[2] + g), `${what}: ${k}'s arrow from the words' side nearest its oval (${JSON.stringify([s, b, a.c])})`); }); };

test('item 93 and Q6: each cable\'s words\' arrow ends on its oval, from the words\' nearest side, after the words and the bundle are dragged; the bundle\'s words stay; the A3 sheets draw the same', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  let A = await arrows(fr); checkArrows(A, 'as laid');
  const k = Object.keys(A).find((x) => x[0] !== '@' && A[x].n); assert.ok(k);
  await dragPart(page, fr, 'clbl:' + k, [25, 18]); A = await arrows(fr); checkArrows(A, 'its words dragged up and right');
  await dragPart(page, fr, 'clbl:' + k, [-50, -40]); A = await arrows(fr); checkArrows(A, 'its words dragged down and left');
  const w0 = A[k].words; await dragPart(page, fr, 'cab:' + k, [-10, 14]); A = await arrows(fr); checkArrows(A, 'its bundle dragged');
  assert.ok(A[k].words.every((p, i) => Math.hypot(p[0] - w0[i][0], p[1] - w0[i][1]) < 0.05), 'the words stayed where they were (Q6)');
  await clean(fr, 'the words and the bundle moved');
  const P = await arrows(fr, true); checkArrows(P, 'the A3 sheets');
  assert.deepEqual(Object.keys(P).filter((x) => x[0] !== '@' && P[x].n).sort(), Object.keys(A).filter((x) => x[0] !== '@' && A[x].n).sort(), 'the same arrows on the A3 sheets');
  assert.ok(await S(fr, () => { const s = window.Splice.toPDF(window.UIcore.sheetsAll(), { title: 't' }); return s && (s.length || s.byteLength) > 1000; }), 'the PDF made');
  assert.deepEqual(errors, []);
  await ctx.close();
});
/* (stage 32, Q7, the owner: "a part moved by hand is never moved again by the app, even when parts are added on the single line") a cable's
   line moved by hand on the single line and a bundle moved by hand on the detailed drawing stay where they were put when an ODF and a cable are
   added; nothing loose */
test('Q7: a line and a bundle moved by hand stay where they were put when an ODF and a cable are added', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  const ovalAt = (k) => S(fr, (x) => { const o = window.UIcore.out('det').prims.find((q) => q.ov && q.part === x); if (!o) return null; const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }, k);
  const cabsD = await S(fr, () => [...window.UIcore.out('det').boxes.keys()].filter((k) => /^cab:/.test(k))), kd = cabsD[0];
  await dragPart(page, fr, kd, [-8, 12]); const o1 = await ovalAt(kd);
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const lines = await S(fr, () => [...window.UIcore.out('sld').boxes.keys()].filter((k) => /^cab:/.test(k))), ks = lines[0];
  const level = (k) => S(fr, (x) => { const q = window.UIcore.out('sld').prims.find((p) => p.part === x && p.k === 'pl' && /^FOC_/.test(p.lay)); let best = null; for (let j = 0; j + 1 < q.pts.length; j++) { const a = q.pts[j], b = q.pts[j + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!best || l > best.l) best = { l, a, b }; } return best; }, k);
  await dragPart(page, fr, ks, [0, 14]); const l1 = await level(ks);
  await S(fr, () => { window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [360, 60]); window.UI.closeOverlay(); }); await wait(page, 500);
  await S(fr, () => { const ids = window.AskPage.state.ctx.B.points.map((p) => p.id), nw = ids[ids.length - 1]; window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:d7site02'); window.UIenc.placeTap('sym:' + nw); window.UIenc.placeTap('sym:' + nw); window.UI.closeOverlay(); }); await wait(page, 600);
  const l2 = await level(ks); assert.ok(Math.abs(l2.a[1] - l1.a[1]) < 0.05 && Math.abs(l2.b[1] - l1.b[1]) < 0.05, 'the line where it was put: ' + JSON.stringify([l1, l2]));
  await clean(fr, 'an ODF and a cable added after the moves');
  await S(fr, () => { window.UI.setView('det'); }); await wait(page, 300);
  const o2 = await ovalAt(kd); assert.ok(Math.hypot(o2[0] - o1[0], o2[1] - o1[1]) < 0.3, 'the bundle\'s oval where it was put: ' + [o1, o2].join(' → '));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F6 (item 88): two exchanges joined by a new cable through a closure: the first question has choices, one tap answers it and the blue button goes on', async () => {
  const { ctx, page, fr, errors } = await openPage(S1());
  const nx = await S(fr, () => { const b = document.querySelector('#pstat .next'); return b ? b.innerText.trim() : ''; });
  assert.match(nx, /Where the work starts/, 'the blue button: the first question');
  await fr.click('#pstat .next'); await wait(page, 300);
  const opts = await S(fr, () => [...document.querySelectorAll('#pbody .opt[data-q="start"]')].map((b) => b.innerText.replace(/\s+/g, ' ')));
  assert.ok(opts.length >= 2, `the exchanges the cable reaches offered: ${JSON.stringify(opts)}`);
  await fr.click('#pbody .opt[data-q="start"]'); await wait(page, 300);
  assert.ok(await S(fr, () => !!window.AskPage.state.A.start), 'answered');
  assert.doesNotMatch(await S(fr, () => { const b = document.querySelector('#pstat .next'); return b ? b.innerText : ''; }), /Where the work starts/, 'the blue button goes on');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('item 88, F4 F10 F11: ODF › bypass › ODF placed with the mouse, a double-click on the last one finishing it: two cables made and the bypass marked, New and the size asked once, where the work starts answered from its ends; a closure and a dummy NAP added on them; placing ends on the detailed drawing; the bypass\'s form never says "Nothing changed"', async () => {
  const { ctx, page, fr, errors } = await openPage(S2A());
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const put = (kind, xy) => S(fr, ([k, p]) => { window.UIenc.placeStart(k); const id = window.UIenc.placeTap(null, p, { quiet: true }); window.UI.closeOverlay(); return id; }, [kind, xy]);
  const a = await put('site', [60, 60]), b = await put('site', [340, 60]);
  // F11: a bypass placed (its form shown), saved as it came: no "Nothing changed"
  const byp = await S(fr, () => { window.UIenc.placeStart('byp'); window.UIenc.placeTap(null, [200, 60]); return window.AskPage.state.A.canvas.recs.filter((r) => /^BYPASS/.test(r.poleId || '') || r.bypass || r._byp).map((r) => r.id)[0] || null; });
  await S(fr, () => { const s = document.querySelector('#ovl [data-bf="save"]'); if (s) s.click(); }); await wait(page, 300);
  assert.doesNotMatch(await toastTx(fr), /Nothing changed/, 'F11: no "Nothing changed" after the bypass\'s form');
  await S(fr, () => window.UI.closeOverlay()); await S(fr, () => window.UIstage.fit()); await wait(page, 200);
  const bid = byp || (await S(fr, () => window.AskPage.state.ctx.B.points.filter((p) => p.bypass).map((p) => p.id)[0]));
  assert.ok(a && b && bid, `the ODFs and the bypass placed: ${JSON.stringify([a, b, bid])}`);
  // F10: placing ends when the detailed drawing is shown
  await S(fr, (x) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); }, a);
  await S(fr, () => window.UI.setView('det')); await wait(page, 150);
  assert.equal(await S(fr, () => window.AskPage.state.place), null, 'F10: no placing on the detailed drawing');
  assert.doesNotMatch(await S(fr, () => document.getElementById('viewChip').innerText), /Add cable/);
  // item 88 and F4: with the mouse, ODF › bypass › ODF, the last one double-clicked
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); window.UIenc.placeStart('cab'); }); await wait(page, 200);
  for (const id of [a, bid]) { const p = await scr(page, fr, await midOf(fr, 'sym:' + id)); await page.mouse.click(p.x, p.y); await wait(page, 600); }
  const pb = await scr(page, fr, await midOf(fr, 'sym:' + b)); await page.mouse.dblclick(pb.x, pb.y); await wait(page, 500);
  const r = await S(fr, () => { const ST = window.AskPage.state; return { place: ST.place, runs: ST.A.canvas.runs.map((R) => ({ path: R.path, size: R.size, ex: R.ex })), byp: ST.A.byp || {}, start: ST.A.start, to: ST.A.to, form: !!document.querySelector('#ovl #cfSt'), ids: document.querySelectorAll('#ovl [id^="cfCid"]').length, panel: ST.panel && ST.panel.at }; });
  assert.equal(r.place, null, 'F4: the double-click finished it');
  assert.equal(r.runs.length, 2, `two cables, split at the bypass: ${JSON.stringify(r.runs)}`);
  assert.deepEqual(r.runs.map((R) => [R.path[0], R.path[R.path.length - 1]]), [[a, bid], [bid, b]]);
  assert.ok(r.byp[bid], 'the bypass marked one');
  assert.ok(r.runs.every((R) => R.size === 12 && !R.ex), 'new, 12C (the smallest that carries the work) by default');
  assert.ok(r.form && r.ids === 2, 'one form: New or Existing and the size once, each cable\'s ID');
  assert.ok(r.start === a || r.start === b, 'where the work starts: an end'); assert.deepEqual(r.to, [r.start === a ? b : a], 'its fibers go to the other end');
  assert.doesNotMatch(String(r.panel || ''), /^fdu:/, 'F4: the double-click opened no element\'s page');
  await fr.click('#ovl [data-cf="save"]'); await wait(page, 300);
  // a closure on the second cable, a dummy NAP on the first: the app cuts them; nothing loose
  const pcs = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => /^cv/.test(p.fid)).map((p) => p.key));
  const cl = await S(fr, (k) => { window.UIenc.placeStart('clo'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pcs[pcs.length - 1]);
  const dn = await S(fr, (k) => { window.UIenc.placeStart('dnap'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pcs[0]);
  assert.ok(cl && dn, 'a closure and a dummy NAP placed on the new cables');
  await S(fr, () => window.UI.setView('det')); await wait(page, 200);
  await clean(fr, 'ODF › dummy NAP › bypass › closure › ODF');
  assert.deepEqual((await S(fr, () => window.UIcore.notPlan())).sort(), [a, b, bid, cl, dn].sort(), 'the points added here: not on the As-Plan');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('F12: work drawn before any question is answered (a closure added, a part moved) is kept on Done and there when the page opens again; the elements added only here are marked "not on the As-Plan" and listed once', async () => {
  const { ctx, page, fr, errors } = await openPage();
  assert.equal(await S(fr, () => !!window.AskPage.state.A.started), false, 'nothing answered');
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); });
  const pk = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'd7f1')[0].key);
  const c1 = await S(fr, (k) => { window.UIenc.placeStart('clo'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pk);
  await moveBy(fr, 'sld', 'sym:d7tp12', 0, 12); await wait(page, 700);
  assert.deepEqual(await S(fr, () => window.UIcore.notPlan()), [c1], 'C1 is not on the As-Plan');
  assert.equal(await S(fr, () => document.querySelectorAll('#selL .notplan').length), 1, 'a quiet mark on it');
  await S(fr, () => { window.AskPage.state.missOpen = true; window.UIpanel.renderHead(); });
  assert.equal(await S(fr, () => [...document.querySelectorAll('#missList .item')].filter((b) => /Not on the As-Plan/.test(b.innerText)).length), 1, 'listed once');
  await fr.click('#doneBtn'); await wait(page, 700);
  const k = await hook(page, 'of2');
  assert.ok(k, 'F12: saved');
  assert.equal(k.A.started, false, 'still not started (it never wins a merge over started work)');
  assert.ok((k.A.canvas.recs || []).some((r) => r.id === c1), 'the closure kept'); assert.ok(k.E.sld['sym:d7tp12'] && k.E.sld['sym:d7tp12'].dy, 'the move kept');
  const fr2 = await frameOf(page);
  assert.ok(await S(fr2, (id) => !!window.AskPage.state.ctx.B.ptBy[id], c1), 'reopened: the closure there');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('item 87, quiet: the blue button only for the first questions; no warning box once answered; a bypass offered folded, never asked; a toast said once, a refusal not repeated; item 90: the frames cover everything on both drawings, the PDF, the A3 sheets and "PDF: n sheets" agree; frames set by hand with a part outside them: "n items outside the sheets · Fit" and Fit covers it again', async () => {
  const { ctx, page, fr, errors } = await openPage();
  assert.match(await S(fr, () => (document.querySelector('#pstat .next') || {}).innerText || ''), /Where the work starts/);
  await answer(fr, 'd7pp20', ['d7site01'], 2); await wait(page, 300);
  const head = await S(fr, () => ({ next: !!document.querySelector('#pstat .next'), q: (document.querySelector('#pstat .stl.q') || {}).innerText || '' }));
  assert.equal(head.next, false, 'answered: no blue button'); assert.match(head.q, /Ready|to do|to fix/, 'one small count');
  for (const at of ['home', 'enc:d7tp20', 'fdu:d7site01', 'fdu:d7pp20']) { await S(fr, (x) => window.UIpanel.openPanel(x), at); await wait(page, 150);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .msg.warn')].map((m) => m.innerText.slice(0, 60))), [], `${at}: no warning box`); }
  assert.equal(await S(fr, () => [...document.querySelectorAll('#pbody .byoffer [aria-expanded="true"], #pbody .byoffer.open')].length), 0, 'the bypass offer folded');
  assert.equal(await S(fr, () => window.UIpanel.items().filter((x) => /bypass/i.test(x.title || '')).length), 0, 'no "Make a bypass?" in the count');
  const said = (m, kind) => S(fr, ([x, k]) => { const t = document.getElementById('toast'); t.hidden = true; t.textContent = ''; window.UI.toast(x, k); return t.hidden ? '' : t.textContent; }, [m, kind]);
  assert.equal(await said('DEMO NOTE: said once', ''), 'DEMO NOTE: said once'); assert.equal(await said('DEMO NOTE: said once', ''), '', 'an information said once a visit');
  assert.equal(await said('Undone: DEMO', ''), 'Undone: DEMO'); assert.equal(await said('Undone: DEMO', ''), 'Undone: DEMO', 'Undo always said');
  assert.equal(await said('DEMO REFUSAL', 'bad'), 'DEMO REFUSAL'); assert.equal(await said('DEMO REFUSAL', 'bad'), '', 'a refusal not repeated at once');
  // item 90
  const sheets = () => S(fr, () => { const C = window.UIcore, all = C.sheetsAll(), pdf = new TextDecoder('latin1').decode(window.Splice.toPDF(all, { title: 'DEMO' })), chip = (document.querySelector('.shcount') || {}).innerText || '';
    return { all: all.length, pdf: (pdf.match(/\/Type\s*\/Page\b(?!s)/g) || []).length, chip, out: (document.querySelector('.shout') || {}).innerText || '' }; });
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  await clean(fr, 'answered');
  let s = await sheets(); assert.equal(s.pdf, s.all, 'the PDF: a page per A3 sheet'); assert.equal(s.chip, 'PDF: ' + s.all + ' sheet' + (s.all > 1 ? 's' : ''), '"PDF: n sheets" the same'); assert.equal(s.out, '');
  // grown: a box moved far to the right; the frames follow
  await moveBy(fr, 'det', 'sym:d7pp20', 400, 0); await wait(page, 200);
  await clean(fr, 'grown to the right');
  // frames set by hand (one sheet), a part outside them: said, never cut silently; Fit covers it again
  await S(fr, () => { const ST = window.AskPage.state; window.UIcore.change('frames', () => { ST.E.det = Object.assign({}, ST.E.det, { '@sheets': 0 }); }); }); await wait(page, 300);
  s = await sheets(); assert.match(s.out, /^\d+ items? outside the sheets · Fit$/, `said: ${s.out}`); assert.equal(s.pdf, s.all);
  await S(fr, () => window.UItb.tbAct('fit', 'auto')); await wait(page, 300);
  s = await sheets(); assert.equal(s.out, '', 'Fit: nothing outside'); assert.equal(s.pdf, s.all); assert.equal((await S(fr, check, 'det')).outside, 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* (stage 32, item 97, the owner: "The app automatically edit the detailed splicing if single line diagram changes.. the single line diagram will be
   the source of truth in terms of elements and connections on the detailed") after hand edits on the detailed drawing (a closure, a cable's
   bundle and its words moved): an ODF and a cable added on the single line, the cable's end then dragged to a closure (re-pointed), a closure
   added on the 24C and erased again (asked first, its fibers named), the ODF erased while on the detailed drawing. After each: the detailed
   drawing shows what the single line does, nothing loose or through a box, every trace whole, the hand placements where they were put and the
   splices of the cables not touched as they were */
test('item 97: the single line is the source of the detailed drawing: added, re-pointed and erased on it after hand edits on the detailed drawing, the detailed follows; nothing placed by hand moves, no line breaks, the other splices kept', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr, 'd7pp20', ['d7site01', 'd7site02'], 3); await wait(page, 300);
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('det'); window.UIstage.fit(); }); await wait(page, 200);
  let kd = await S(fr, () => [...window.UIcore.out('det').boxes.keys()].filter((k) => /^cab:/.test(k)));
  assert.ok(kd.length, 'the bundles: ' + kd.join()); kd = kd.find((k) => /d7f1/.test(k)) || kd[0];
  await moveMM(fr, 'det', 'sym:d7tn20', 0, 18); await moveMM(fr, 'det', kd, 0, -9); await moveMM(fr, 'det', 'clbl:' + kd.slice(4), 6, 10); await wait(page, 200);
  const hand = ['sym:d7tn20', kd, 'clbl:' + kd.slice(4)];
  const where = () => S(fr, (ks) => { window.UI.setView('det'); const O = window.UIcore.out('det'); return ks.map((k) => { const o = k[0] === 'c' && k[1] === 'a' ? O.prims.find((q) => q.ov && q.part === k) : null; if (o) { const xs = o.pts.map((p) => p[0]), ys = o.pts.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; } const b = window.UIstage.boxOf(k); return b ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[3] - b[1]] : null; }); }, hand);
  const joins = () => S(fr, () => ['d7tp12', 'd7tp20', 'd7tn20'].map((id) => ((window.AskPage.state.ctx.J.C(id) || {}).joins || []).map((j) => j.a.k + '.' + j.a.f + '=' + j.b.k + '.' + j.b.f).sort().join(' ')));
  const at0 = await where(), J0 = await joins(); assert.ok(at0.every(Boolean), 'the hand-moved parts on the detailed drawing: ' + JSON.stringify(at0));
  const same = async (what) => { const at = await where(); hand.forEach((k, i) => assert.ok(at[i] && Math.abs(at[i][0] - at0[i][0]) < 0.3 && Math.abs(at[i][1] - at0[i][1]) < 0.3 + (/^sym:/.test(k) ? Math.max(0, at[i][2] - at0[i][2]) / 2 : 0) /* (a box taller with one more cable on it, its fibers where they were: beta 7.71) */, `${what}: ${k} where it was put (${at0[i]} → ${at[i]})`)); };
  await clean(fr, 'the hand edits on the detailed drawing');
  // an ODF and a cable to it added on the single line
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const nw = await S(fr, () => { window.UIenc.placeStart('home'); window.UIenc.placeTap(null, [360, 40]); window.UI.closeOverlay(); const ids = window.AskPage.state.ctx.B.points.map((p) => p.id); return window.AskPage.state.A.canvas.recs.filter((r) => r.element === 'Site').map((r) => r.id).pop(); });
  await S(fr, (x) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:d7site02'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + x); window.UI.closeOverlay(); }, nw); await wait(page, 400);
  const fid = await S(fr, () => window.AskPage.state.A.canvas.runs.slice(-1)[0].fid);
  await clean(fr, 'an ODF and a cable added on the single line'); await same('an ODF and a cable added');
  assert.ok(await S(fr, (x) => { window.UI.setView('det'); return !!window.UIstage.boxOf('sym:' + x); }, nw), 'the new ODF on the detailed drawing');
  assert.deepEqual(await joins(), J0, 'an ODF and a cable added: the other cables\' splices as they were');
  // its end dragged from the exchange to CL-0820 on the single line (re-pointed)
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const pk = await S(fr, (f) => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === f)[0].key, fid);
  await S(fr, (k) => { window.AskPage.state.sel = ['cab:' + k]; window.UI.render(); window.UIstage.drawSel(); }, pk); await wait(page, 200);
  assert.equal(await S(fr, () => document.querySelectorAll('#sv [data-h="end"]').length), 2, 'the cable\'s two end handles');
  const h0 = await S(fr, (k) => { const O = window.UIcore.out('sld'), ln = O.prims.find((p) => p.part === 'cab:' + k && p.k === 'pl'), b = window.UIstage.boxOf('sym:d7site02'); const d = (p) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3])); const P = [ln.pts[0], ln.pts[ln.pts.length - 1]]; return d(P[0]) <= d(P[1]) ? P[0] : P[1]; }, pk);
  const A0 = await scr(page, fr, h0), tgt = await scr(page, fr, await midOf(fr, 'sym:d7tn20'));
  await page.mouse.move(A0.x, A0.y); await page.mouse.down(); await page.mouse.move(A0.x + 8, A0.y + 8, { steps: 3 }); await page.mouse.move(tgt.x, tgt.y, { steps: 12 }); await page.mouse.up(); await wait(page, 400);
  if (await S(fr, () => !!document.querySelector('[data-askyes]'))) await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 300);
  assert.deepEqual(await S(fr, (f) => window.AskPage.state.A.canvas.runs.find((R) => R.fid === f).path, fid), ['d7tn20', nw], 'the cable now from CL-0820 to the new ODF');
  await clean(fr, 'the cable re-pointed to CL-0820'); await same('the cable re-pointed');
  assert.ok(await S(fr, (f) => { window.UI.setView('det'); const pc = window.AskPage.state.ctx.B.pieces.find((p) => p.fid === f); return !!pc && [pc.from, pc.to].indexOf('d7tn20') >= 0 && [...window.UIcore.out('det').boxes.keys()].some((k) => /^cab:/.test(k) && String(window.UIcore.partInfo(k).cab || '') === pc.key); }, fid), 'the detailed drawing: the cable at CL-0820');
  assert.deepEqual((await joins()).slice(0, 2), J0.slice(0, 2), 'the cable re-pointed: the splices at CL-0712 and CL-0720 as they were');
  // a closure added on the 24C, then erased on the single line: asked first, its fibers named; the detailed drawing as before it
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const pk2 = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'd7f2')[0].key);
  const cl = await S(fr, (k) => { window.UIenc.placeStart('clo'); return window.UIenc.placeTap('cab:' + k, null, { quiet: true }); }, pk2); await wait(page, 300);
  await clean(fr, 'a closure added on the 24C'); await same('a closure added on the 24C');
  assert.ok(await S(fr, (x) => { window.UI.setView('det'); return !!window.UIstage.boxOf('sym:' + x); }, cl), 'the new closure on the detailed drawing');
  /* (F1-2 spliced there by the user: what an erase cuts) */
  await S(fr, (id) => { const S0 = window.AskPage.state, e = S0.ctx.J.C(id).ends; window.UIcore.change('joined', () => { S0.A.spl = Object.assign({}, S0.A.spl); S0.A.spl[id] = { joins: [1, 2].map((f) => ({ a: { k: e[0], f }, b: { k: e[1], f }, st: 'planned' })) }; }, { quiet: true }); }, cl); await wait(page, 200);
  await clean(fr, 'F1-2 spliced at the new closure'); await same('F1-2 spliced at the new closure');
  const del = () => S(fr, () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true })));
  await S(fr, (x) => { window.UI.setView('sld'); window.AskPage.state.sel = ['sym:' + x]; window.UI.render(); }, cl); await wait(page, 150);
  await del(); await wait(page, 300);
  const ask = await S(fr, () => { const d = document.querySelector('.askdlg'); return d ? d.innerText.replace(/\s+/g, ' ') : ''; });
  assert.match(ask, /It cuts F\d/, 'asked first, the fibers it cuts named: ' + ask);
  await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 400);
  assert.ok(await S(fr, (x) => { window.UI.setView('det'); return !window.UIstage.boxOf('sym:' + x) && !window.UIcore.out('det').prims.some((q) => String(q.part || '').indexOf(x) >= 0); }, cl), 'the closure gone from the detailed drawing with its fiber lines');
  await clean(fr, 'the closure erased'); await same('the closure erased');
  assert.deepEqual((await joins()).slice(0, 2), J0.slice(0, 2), 'the closure erased: the splices at CL-0712 and CL-0720 as they were');
  // the ODF erased while on the detailed drawing: the same change on the single line (its cable with it)
  await S(fr, (x) => { window.UI.setView('det'); window.AskPage.state.sel = ['sym:' + x]; window.UI.render(); }, nw); await wait(page, 150);
  await del(); await wait(page, 300);
  if (await S(fr, () => !!document.querySelector('[data-askyes]'))) await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 400);
  assert.ok(await S(fr, (x) => { window.UI.setView('sld'); return !window.UIstage.boxOf('sym:' + x); }, nw), 'erased on the detailed drawing: gone from the single line too');
  assert.ok(!(await S(fr, (f) => window.AskPage.state.A.canvas.runs.some((R) => R.fid === f), fid)), 'its cable with it');
  await clean(fr, 'the ODF erased on the detailed drawing'); await same('the ODF erased'); assert.deepEqual(await joins(), J0, 'all erased: every splice as it was');
  assert.deepEqual(errors, []);
  await ctx.close();
});
