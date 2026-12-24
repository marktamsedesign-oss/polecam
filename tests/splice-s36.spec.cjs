/* (stage 36) The splicing details' page, in the app's frame with the app's own host, on made-up projects (tests/splice-fixture.cjs and
   tests/splice-cef-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-s36.spec.cjs
   - Item 127 (the owner, on the A and B badges of item 121 over the fibers' words: "can you put it in a way that it never blocks other
     labels or text details ?"): with a closure's page open, each side's badge covers no line of words on the drawing (its box meets no
     word's box on the screen), on the single line and the detailed drawing, on a phone and a computer, zoomed in and out; it stays on its own
     cable near the closure, or a tick joins it to its cable.
   - Item 137 (the owner, on the sheet the page may add so no word runs past every printed sheet: "yes, unless the user move it to remove that
     add 1 sheet"): words moved out past the sheets add a sheet; moved back inside, the sheet goes again: the "PDF: n sheets" count, the frames
     and the PDF's pages.
   - Items 130 and 131 (the owner: "it should capture that ODF detials from the CEF and if the use updates the splcing ODF size or name, it
     should reflect correct on the asplan and cef", "the photo 3 does not show photo 5 and photo 6 closure on a riser Pole"): two sites with a
     CEF plan each, one cable between them: each site's ODF as its CEF plan has it (new or existing, its size, where it is), the CEF's UG cable
     and its closure on the riser pole in the chain, a size or an FDU ID changed on the page written on the CEF plan, a CEF plan changed shown
     the next time the page opens, the closure's splicing kept.
   - Item 131, follow-up (the coordinator: testers on 7.33-7.42 may have a CEF plan pinned to a site and splicing answers at that site): the
     answers made before the CEF plans' closures came in (no closure on the riser poles: the RUN from ODF to ODF), carried over when they
     come in: each ODF port on the same outside fiber end to end (this work's, the reserve and broken ones with their details, the vacant
     ones), the FTP rows the same but for the UG cables, the RUN's fibers spliced straight onto the UG cables'; what a smaller UG cable
     cannot take kept and said on the ODF's page to check, until Checked (Undo too). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..');
const USER = { name: 'DEMO SURVEYOR', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };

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

/** The app with the made-up project (o.phone: 390 x 844, touch; o.edit(b): the project changed before it loads), the splicing page open on it. */
async function openPage(o) {
  o = o || {};
  const ctx = await browser.newContext(o.phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }
    : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = (o.fix || F).build(); if (o.edit) o.edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /vendor\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the page\'s frame');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A && window.AskPage.state.model, null, { timeout: 30000 });
  await page.waitForTimeout(400);
  return { ctx, page, fr, errors };
}
const wait = (page, ms) => page.waitForTimeout(ms);
const S = (fr, fn, arg) => fr.evaluate(fn, arg);
const answer = (fr) => S(fr, () => { const U = window.UIpanel; U.qAct('start', 'd7pp20'); U.qAct('to', 'd7site01'); U.qAct('to', 'd7site02'); U.qAct('toDone'); U.qAct('count', '3'); });
/** A real tap (a finger on a phone, else a mouse's click) on the first element matching sel in the page's frame. */
async function tap(page, fr, sel, phone) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const q = await fr.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, sel);
  assert.ok(q, 'on the page: ' + sel);
  if (phone) await page.touchscreen.tap(fb.x + q.x, fb.y + q.y); else await page.mouse.click(fb.x + q.x, fb.y + q.y);
  await wait(page, 400);
}

/* ---------- item 127: the A and B badges never on words ---------- */
/** The badges now: each one's box on the screen, the words' boxes it meets, whether it sits on its own lit cable or has a tick to it. */
const badgesNow = (fr) => S(fr, () => {
  const T = [...document.querySelectorAll('#sv .sheet text')].map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0.5 && r.height > 0.5 && (t => true)());
  const meet = (a, b) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
  return [...document.querySelectorAll('#selL .sidelit')].map((g) => {
    const c = g.querySelector('.sdbadge circle'); if (!c) return { side: g.getAttribute('data-side'), none: true };
    const r = c.getBoundingClientRect(), cx = +c.getAttribute('cx'), cy = +c.getAttribute('cy'), tk = g.querySelector('.sdtick');
    const segs = [...g.querySelectorAll('.sdln polyline')].flatMap((p) => { const q = p.getAttribute('points').split(' ').map((v) => v.split(',').map(Number)); return q.slice(1).map((b, i) => [q[i], b]); });
    const dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
    const onCable = segs.some(([a, b]) => dSeg(cx, cy, a, b) < 0.05), tick = tk ? [+tk.getAttribute('x1'), +tk.getAttribute('y1')] : null, tickOn = !!tick && segs.some(([a, b]) => dSeg(tick[0], tick[1], a, b) < 0.05);
    return { side: g.getAttribute('data-side'), hole: g.querySelector('.sdbadge').getAttribute('data-hole'), box: [r.left, r.top, r.right, r.bottom], hits: T.filter((t) => meet(r, t)).length, onCable, tickOn };
  });
});
async function badgesClear(page, fr, what) {
  const out = [];
  for (const z of [1, 2.5, 6, 0.6, 0.35]) {
    await S(fr, (z) => { window.UIstage.fit(); if (z !== 1) window.UIstage.zoomAt(z); window.UIstage.drawSel(); }, z); await wait(page, 150);
    const B = await badgesNow(fr);
    assert.equal(B.length, 2, what + ' x' + z + ': both sides lit');
    for (const b of B) {
      if (b.none) { out.push(z + ':' + b.side + ':none'); continue; }
      assert.equal(b.hits, 0, what + ' x' + z + ': badge ' + b.hole + ' meets no words: ' + JSON.stringify(b));
      assert.ok(b.onCable || b.tickOn, what + ' x' + z + ': badge ' + b.hole + ' on its own cable or a tick to it: ' + JSON.stringify(b));
      out.push(z + ':' + b.hole + (b.onCable ? '' : '+tick'));
    }
    const [a, c] = B; if (!a.none && !c.none) assert.ok(a.box[2] <= c.box[0] || c.box[2] <= a.box[0] || a.box[3] <= c.box[1] || c.box[3] <= a.box[1], what + ' x' + z + ': the two badges apart');
  }
  return out;
}

test('item 127: a closure\'s A and B badges cover no words, on the single line and the detailed drawing, on a computer and a phone, zoomed in and out', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone });
    await answer(fr); await wait(page, 300);
    for (const id of ['d7tp20', 'd7tn20']) {
      await S(fr, () => window.UI.setView('sld')); await wait(page, 200);
      await S(fr, (id) => window.UIpanel.openPanel('enc:' + id, { from: 'tap' }), id); await wait(page, 400);
      const sld = await badgesClear(page, fr, (phone ? 'phone ' : '') + id + ' single line');
      await S(fr, () => window.UI.setView('det')); await wait(page, 400);
      const det = await badgesClear(page, fr, (phone ? 'phone ' : '') + id + ' detailed');
      console.log('# 127', phone ? 'phone' : 'computer', id, 'sld', sld.join(' '), '| det', det.join(' '));
    }
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 137: the sheet added for words past the sheets goes again when they are moved back ---------- */
/** The detailed drawing's sheets now: the chip's count, the frames laid, the sheets the PDF prints and the PDF's own pages. */
const sheetsNow = (fr) => S(fr, () => {
  const C = window.UIcore, ms = C.out('det').ms || { n: 1, frames: [] }, all = C.sheetsAll(), pdf = window.Splice.toPDF(all, { title: 'T' });
  const txt = typeof pdf === 'string' ? pdf : new TextDecoder('latin1').decode(pdf);
  return { chip: ((document.querySelector('.shcount') || {}).textContent || '').trim(), n: ms.n, frames: (ms.frames || []).map((f) => [f.r.x0, f.r.y0, f.r.x1, f.r.y1].map((v) => Math.round(v * 10) / 10).join(',')), sheets: all.length, pages: (txt.match(/\/Type\s*\/Page(?![s\w])/g) || []).length };
});
test('item 137: words moved past the sheets add a sheet; moved back inside, it goes again (the count, the frames, the PDF)', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setView('det'); window.UI.setMode('edit'); window.UIstage.fit(); }); await wait(page, 400);
  const s0 = await sheetsNow(fr);
  assert.ok(s0.n >= 1 && s0.pages === s0.sheets && /PDF: \d+ sheet/.test(s0.chip), 'as laid: ' + JSON.stringify(s0));
  /* (a line of words of the drawing that can be moved: a cable's or a point's words, the one nearest the right edge of the frames) */
  const pick = await S(fr, () => { const C = window.UIcore, O = C.out('det'), F = O.ms.frames, xr = Math.max(...F.map((f) => f.r.x1)), seen = {};
    let best = null; O.prims.forEach((p) => { if (p.k !== 'tx' || !p.part || seen[p.part] || !/^lbl:/.test(p.part) || !C.partInfo(p.part).can.move) return; seen[p.part] = 1; const b = window.Splice.primBox(O.prims.filter((q) => q.part === p.part)); if (!best || b[2] > best.b[2]) best = { key: p.part, b }; });
    return best && { key: best.key, b: best.b, xr }; });
  assert.ok(pick, 'a line of words to move');
  const moveBy = (dx) => S(fr, ([k, dx]) => { const ST = window.AskPage.state; ST.sel = [k]; window.UIstage.nudge(dx, 0); }, [pick.key, dx]);
  for (const dx of [Math.ceil(pick.xr - pick.b[0]) + 8, 500]) {
    await moveBy(dx); await wait(page, 500);
    const s1 = await sheetsNow(fr);
    assert.ok(s1.n > s0.n && s1.sheets > s0.sheets && s1.pages === s1.sheets, 'moved ' + dx + ' mm past the sheets: a sheet more: ' + JSON.stringify(s1) + ' (before ' + JSON.stringify(s0) + ')');
    assert.notEqual(s1.chip, s0.chip, 'the count says so');
    await moveBy(-dx); await wait(page, 500);
    const s2 = await sheetsNow(fr);
    assert.deepEqual(s2, s0, 'moved back inside: the added sheet gone again (the count, the frames, the PDF)');
  }
  /* (a line of words the right edge of the sheets runs through ([E65]: printed whole, a sheet more where it needs one), moved back) */
  const half = Math.round(pick.xr - (pick.b[0] + pick.b[2]) / 2);
  await moveBy(half); await wait(page, 500);
  const s3 = await sheetsNow(fr); console.log('# 137 words across the right edge:', s3.chip, s3.n, 'sheets');
  assert.ok(s3.n >= s0.n && s3.pages === s3.sheets, 'across the edge: ' + JSON.stringify(s3));
  await moveBy(-half); await wait(page, 500);
  assert.deepEqual(await sheetsNow(fr), s0, 'moved back from across the edge: as before');
  /* (and with Undo) */
  await moveBy(500); await wait(page, 400); assert.ok((await sheetsNow(fr)).n > s0.n);
  await S(fr, () => window.UIcore.undo()); await wait(page, 500);
  assert.deepEqual(await sheetsNow(fr), s0, 'Undo: as before');
  assert.deepEqual(errors, []); await ctx.close();
});

/* ---------- items 130 and 131: a site's CEF plan in the splicing details ---------- */
const CF = require('./splice-cef-fixture.cjs');
const LABEL_A = 'PROPOSED 72F ODF @EXISTING ODC 2', LABEL_B = 'PROPOSED 48F ODF @EXISTING 2-POST OPEN RACK';
/** CEDAR POINT with an ODF record of the As-Plan beside it (FDU_002, 24 ports): it takes a copy of the CEF plan's ODF. */
const withOdf = (b) => { const s = b.recs.find((r) => r.id === 'cfsite02'), r = JSON.parse(JSON.stringify(s)); delete r.siteKind;
  b.recs.push(Object.assign(r, { id: 'cfodf02', element: 'ODF', poleId: 'FDU_002', status: 'Existing', boq: { odf: '24F', conn: 'UPC' }, lat: +(s.lat + 0.00005).toFixed(7), remarks: 'ODF (made up).' })); };
const answerC = (fr) => S(fr, () => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); });
/** A CEF plan's ODF as the app keeps it. */
const cefOdf = (page, id) => page.evaluate((id) => { const p = window.__polecam.cef.plans().find((x) => x.id === id), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
  return { size: e.size || '', fdu: e.fdu || '', st: e.st }; }, id);
const recOf = (page, id) => page.evaluate((id) => { const p = window.__polecam.points.find((x) => x.id === id); return p ? { poleId: p.poleId, odf: (p.boq || {}).odf || '' } : null; }, id);
const ptsOf = (fr) => S(fr, () => Object.fromEntries(window.AskPage.state.model.points.map((p) => [p.id, { type: p.type, name: p.name, status: p.status, fdu: p.fdu || '', ports: p.ports || 0, odfAt: p.odfAt || '' }])));
const cabsOf = (fr) => S(fr, () => Object.fromEntries(window.AskPage.state.model.cables.map((c) => [c.id, { size: c.size, len: c.length, st: c.status, meth: c.meth || '', name: c.name }])));
const wordsOf = (fr, v) => S(fr, (v) => window.UIcore.out(v).prims.filter((p) => p.k === 'tx').map((p) => String(p.s)), v);
/** The page closed (its work saved) and opened again on the project as the app has it now. */
async function reopen(page) {
  await page.evaluate(() => window.__spliceHost.close());
  for (let i = 0; i < 40 && (await page.evaluate(() => !!window.__polecam.splice.now())); i++) await wait(page, 250);
  await wait(page, 400); assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  for (let i = 0; i < 120; i++) {
    await wait(page, 250); const fr = page.frames().find((f) => /vendor\/splice\/splice\.html/.test(f.url()));
    if (fr && (await fr.evaluate(() => !!(window.AskPage && window.AskPage.state && window.AskPage.state.model)).catch(() => false))) { await wait(page, 500); return fr; }
  }
  throw new Error('the page did not open again');
}

test('item 130: each site\'s ODF as its CEF plan has it; a size or an FDU ID set on the page is written on the CEF plan and on the As-Plan\'s ODF record (Undo too)', async () => {
  const { ctx, page, fr, errors } = await openPage({ fix: CF, edit: withOdf });
  await answerC(fr); await wait(page, 600);
  let P = await ptsOf(fr);
  assert.deepEqual(P.cfsite01, { type: 'site', name: 'MAPLE HILL', status: 'new', fdu: 'MPL01_FDU_001', ports: 72, odfAt: LABEL_A }, 'MAPLE HILL: the 72F ODF proposed in its ODC 2');
  assert.deepEqual(P.cfsite02, { type: 'site', name: 'CEDAR POINT', status: 'new', fdu: 'CDR02_FDU_002', ports: 48, odfAt: LABEL_B }, 'CEDAR POINT (an existing site): the 48F ODF proposed in its rack, a new FDU; its ID the As-Plan record\'s');
  { const w = await wordsOf(fr, 'sld'); assert.ok(w.includes(LABEL_A) && w.includes(LABEL_B), 'the single line: the CEF\'s lines'); }
  /* (changed on purpose, beta 7.74, the owner's own drawing of 24 Dec 2026: over an ODF of the compact detailed drawing its ID, capacity and ports, not the CEF's line too) */
  { const w = await wordsOf(fr, 'det'); assert.ok(!w.includes(LABEL_A) && !w.includes(LABEL_B), 'the detailed drawing: not said there again'); assert.ok(w.includes('MPL01_FDU_001') && w.includes('CDR02_FDU_002') && w.includes('Capacity: 72') && w.includes('Capacity: 48'), JSON.stringify(w)); }
  /* its page says where its ODF comes from */
  await S(fr, () => window.UIpanel.openPanel('fdu:cfsite02')); await wait(page, 400);
  assert.ok(await S(fr, (L) => [...document.querySelectorAll('.fro')].some((e) => e.textContent.indexOf(L + ' · its ODF in the site\'s CEF plan') === 0), LABEL_B), 'its page: the CEF plan\'s ODF');
  /* a size */
  await S(fr, () => { window.UIpanel.openPanel('fdu:cfsite02'); window.UIpanel.fduAct('size', 'cfsite02', '72'); }); await wait(page, 1200);
  assert.deepEqual(await cefOdf(page, 'cefcdr02'), { size: '72F', fdu: '', st: 'P' }, 'on the CEF plan');
  assert.deepEqual(await recOf(page, 'cfodf02'), { poleId: 'FDU_002', odf: '72F' }, 'on the As-Plan\'s ODF record');
  P = await ptsOf(fr); assert.equal(P.cfsite02.ports, 72); assert.equal(P.cfsite02.odfAt, 'PROPOSED 72F ODF @EXISTING 2-POST OPEN RACK', 'the CEF\'s words follow');
  /* an FDU ID */
  await S(fr, () => window.UIenc.renAct('ask')); await wait(page, 300);
  await S(fr, () => { document.getElementById('renIn').value = 'fdu_009'; window.UIenc.renAct('ok'); }); await wait(page, 1200);
  assert.deepEqual(await cefOdf(page, 'cefcdr02'), { size: '72F', fdu: 'CDR02_FDU_009', st: 'P' }, 'on the CEF plan (the CEF prints it with its ODF)');
  assert.deepEqual(await recOf(page, 'cfodf02'), { poleId: 'FDU_009', odf: '72F' }, 'on the As-Plan\'s ODF record');
  assert.equal((await ptsOf(fr)).cfsite02.fdu, 'CDR02_FDU_009');
  /* MAPLE HILL (no ODF record in the As-Plan): the CEF plan only */
  await S(fr, () => { window.UIpanel.openPanel('fdu:cfsite01'); window.UIpanel.fduAct('size', 'cfsite01', '144'); }); await wait(page, 1200);
  assert.deepEqual(await cefOdf(page, 'cefmpl01'), { size: '144F', fdu: '', st: 'P' });
  /* Undo, three times: as it was, on both */
  for (let i = 0; i < 3; i++) { await S(fr, () => window.UIcore.undo()); await wait(page, 1200); }
  assert.deepEqual(await cefOdf(page, 'cefcdr02'), { size: '48F', fdu: 'CDR02_FDU_002', st: 'P' }, 'its size, and the ID it showed before (now written)'); assert.deepEqual(await cefOdf(page, 'cefmpl01'), { size: '72F', fdu: '', st: 'P' });
  assert.deepEqual(await recOf(page, 'cfodf02'), { poleId: 'FDU_002', odf: '48F' }, 'the As-Plan\'s copy: as the CEF plan has it (24F before: a copy that did not follow it)');
  P = await ptsOf(fr); assert.deepEqual([P.cfsite01.ports, P.cfsite02.ports, P.cfsite02.fdu], [72, 48, 'CDR02_FDU_002']);
  /* the CEF plan changed (its ODF made existing, 96F… as its editor would): shown the next time the page opens */
  await page.evaluate(() => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefmpl01'), e = p.sk.els.find((q) => q.t === 'odf'); e.size = '144F'; e.st = 'E'; window.__polecam.cef.put(window.__polecam.points[0].project, p.id, p.sk, { pin: p.pin }); });
  const fr2 = await reopen(page); P = await ptsOf(fr2);
  assert.deepEqual([P.cfsite01.ports, P.cfsite01.status, P.cfsite01.odfAt], [144, 'existing', 'ODF'], 'an existing ODF of the CEF');
  assert.deepEqual(errors, []); await ctx.close();
});

test('item 131: the CEF plans\' closures on the riser poles and their UG cables in the chain (ODF, UG cable, closure, the RUN), answered like any closure; a CEF plan changed: shown the next time, the closure\'s answers kept', async () => {
  const { ctx, page, fr, errors } = await openPage({ fix: CF });
  await answerC(fr); await wait(page, 800);
  let P = await ptsOf(fr), K = await cabsOf(fr);
  assert.deepEqual(Object.keys(P).sort(), ['cefclo-cefmpl01', 'cfsite01', 'cfsite02', 'cftp05'], 'the two sites, the closure on MAPLE HILL\'s riser pole (a pole of its own) and the one on TP-1005 (the As-Plan\'s: not drawn twice)');
  assert.deepEqual([P['cefclo-cefmpl01'].type, P['cefclo-cefmpl01'].status, P.cftp05.type, P.cftp05.status], ['closure', 'new', 'closure', 'new']);
  assert.deepEqual(K, {
    'cefug-cefmpl01~cefclo-cefmpl01~cfsite01': { size: 72, len: 36.9, st: 'new', meth: 'UG', name: '' },
    'cff1~cefclo-cefmpl01~cftp05': { size: 24, len: K['cff1~cefclo-cefmpl01~cftp05'].len, st: 'new', meth: 'AE', name: '' },
    'cefug-cefcdr02~cfsite02~cftp05': { size: 72, len: 33.6, st: 'new', meth: 'UG', name: '' } }, 'ODF, UG cable, closure, the RUN, closure, UG cable, ODF');
  assert.equal(await S(fr, () => window.AskPage.compute().left), 0, 'every question answered');
  const sld = await wordsOf(fr, 'sld'), det = await wordsOf(fr, 'det');
  assert.ok(sld.includes('36.9m') && sld.includes('33.6m') && sld.filter((s) => s === '72C FOC UG').length === 2, 'the single line: the UG cables');
  assert.ok(det.includes('PROPOSED CLOSURE C1') && det.includes('PROPOSED CLOSURE C2'), 'the detailed drawing: both closures');
  /* like any closure: its two sides (the ports circle), its FTP rows, the BOQ's splices */
  await S(fr, () => window.UIpanel.openPanel('enc:cefclo-cefmpl01', { from: 'tap' })); await wait(page, 500);
  assert.equal(await S(fr, () => document.querySelectorAll('#selL .sidelit').length), 2, 'its two sides lit');
  const ftp = await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'cfsite01' && /^CEDAR POINT P\d+$/.test(r.far) && r.cableType === '72C FOC UG').length);
  assert.equal(ftp, 12, 'the FTP: MAPLE HILL\'s 12 ports, on the CEF\'s UG cable, to CEDAR POINT');
  const boq = await page.evaluate(() => window.__polecam.splice.boq());
  const spl = boq.find((r) => r[0] === 'Fiber splice'); assert.ok(spl && /C1/.test(spl[4]) && /TP-1005/.test(spl[4]), 'the BOQ: ' + JSON.stringify(spl));
  /* its UG cable's size is the CEF's */
  await S(fr, () => window.UIpanel.cabAct('size', 'cefug-cefmpl01', '48')); await wait(page, 600);
  assert.equal((await cabsOf(fr))['cefug-cefmpl01~cefclo-cefmpl01~cfsite01'].size, 72, 'not changed here');
  /* its closure ID kept with the splicing */
  await S(fr, () => { window.UIpanel.openPanel('enc:cefclo-cefmpl01'); window.UIenc.renAct('ask'); }); await wait(page, 300);
  await S(fr, () => { document.getElementById('renIn').value = 'HC-0101'; window.UIenc.renAct('ok'); }); await wait(page, 1000);
  assert.equal((await ptsOf(fr))['cefclo-cefmpl01'].name, 'HC-0101');
  /* the CEF plans changed: CEDAR POINT's UG cable a 48C; shown the next time, the closure's answers kept */
  const name = await page.evaluate(() => window.__polecam.points[0].project);
  await page.evaluate((n) => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefcdr02'); p.sk.route.ug.cable = '48C DUCT'; window.__polecam.cef.put(n, p.id, p.sk, { pin: p.pin }); }, name);
  let fr2 = await reopen(page); P = await ptsOf(fr2); K = await cabsOf(fr2);
  assert.equal(P['cefclo-cefmpl01'].name, 'HC-0101', 'its ID kept');
  assert.equal(K['cefug-cefcdr02~cfsite02~cftp05'].size, 48, 'the UG cable as the CEF has it now');
  assert.equal(await S(fr2, () => window.AskPage.compute().left), 0, 'still answered');
  /* MAPLE HILL's closure taken off the CEF plan (no closure on the riser pole): the RUN at its ODF again */
  await page.evaluate((n) => { const p = window.__polecam.cef.plans().find((x) => x.id === 'cefmpl01'); p.sk.site.clo = 'none'; window.__polecam.cef.put(n, p.id, p.sk, { pin: p.pin }); }, name);
  fr2 = await reopen(page); P = await ptsOf(fr2); K = await cabsOf(fr2);
  assert.ok(!P['cefclo-cefmpl01'] && !Object.keys(K).some((k) => /cefug-cefmpl01/.test(k)), 'no closure, no UG cable');
  assert.ok(K['cff1~cfsite01~cftp05'], 'the RUN at MAPLE HILL\'s ODF: ' + Object.keys(K).join(', '));
  assert.deepEqual(errors, []); await ctx.close();
});

/* ---------- item 131, follow-up: the sites' answers carried over when their CEF closures come in ---------- */
const PINS = { cefmpl01: 'cfsite01', cefcdr02: 'cfsite02' }, K0C = 'cff1~cfsite01~cfsite02';
const ftpOf = (fr) => S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).map((r) => ({ at: r.at, port: r.port, fiber: r.fiber, far: r.far, state: r.state, res: [r.resSite, r.breakM].join('|'), ct: r.cableType })));
/** The made-up project with its CEF plans not pinned to their sites yet (the page as before them: the RUN from ODF to ODF), answered on the
    page: the homing, 12 fibers, both ODFs 48 ports (no ODF record), CEDAR POINT none live, MAPLE HILL's terminations set (Same numbers:
    the RUN's F1-24 on P1-24), P20 reserved for a made-up site, P22 broken at 35 m. The page closed (its work saved). */
async function answeredBefore(o) {
  const op = await openPage(Object.assign({ fix: CF, edit: (b) => b.meta.cef.plans.forEach((p) => { p.pin = ''; }) }, o)), { page, fr } = op;
  assert.deepEqual(Object.keys(await cabsOf(fr)), [K0C], 'no closure on the riser poles yet: the RUN from ODF to ODF');
  await answerC(fr); await wait(page, 500);
  await S(fr, () => { const U = window.UIpanel; U.fduAct('size', 'cfsite01', 48); U.fduAct('size', 'cfsite02', 48); U.fduAct('none', 'cfsite02'); U.openPanel('fdu:cfsite01'); }); await wait(page, 500);
  await S(fr, () => window.UIterm.act('same', 0)); await wait(page, 400);
  await S(fr, () => { const T = window.UIterm; T.setPst('cfsite01', [20], 'reserve'); T.pnSet('cfsite01', [20], 'site', 'DEMO RESERVE SITE'); T.setPst('cfsite01', [22], 'broken'); T.pnSet('cfsite01', [22], 'm', '35'); }); await wait(page, 600);
  assert.equal(await S(fr, () => window.AskPage.compute().left), 0, 'answered');
  const A = await S(fr, () => JSON.parse(JSON.stringify(window.AskPage.state.A)));
  assert.ok(A.term.cfsite01.map.length === 24 && A.term.cfsite01.map.every((m) => m.k === K0C && m.f === m.p), 'MAPLE HILL\'s terminations on the RUN\'s piece');
  const f0 = await ftpOf(fr), name = await page.evaluate(() => window.__polecam.points[0].project);
  await page.evaluate(() => window.__spliceHost.close()); for (let i = 0; i < 40 && (await page.evaluate(() => !!window.__polecam.splice.now())); i++) await wait(page, 250);
  assert.ok(await page.evaluate((n) => JSON.stringify(window.__polecam.splice.of2(n).A).includes('"cff1~cfsite01~cfsite02"'), name), 'kept as they were');
  return Object.assign(op, { f0, name });
}
/** The CEF plans pinned to their sites (o.ug: MAPLE HILL's UG cable), the page opened again. */
async function pinned(page, name, o) {
  await page.evaluate(({ n, PINS, ug }) => { window.__polecam.cef.plans(n).forEach((p) => { if (ug && p.id === 'cefmpl01') p.sk.route.ug.cable = ug; window.__polecam.cef.put(n, p.id, p.sk, { pin: PINS[p.id] }); }); }, { n: name, PINS, ug: (o || {}).ug || '' });
  return reopen(page);
}
const sameRows = (f0, f1, what) => {
  const old = f0.filter((r) => r.at === 'cfsite01' || r.at === 'cfsite02');
  assert.ok(old.some((r) => r.far) && old.some((r) => r.state === 'RESERVE') && old.some((r) => r.state === 'BROKEN'), what + ': the rows before');
  old.forEach((r) => { const z = f1.find((y) => y.at === r.at && y.port === r.port); assert.ok(z, `${what}: ${r.at} P${r.port} there`);
    assert.deepEqual([z.fiber, z.far, z.state, z.res], [r.fiber, r.far, r.state, r.res], `${what}: ${r.at} P${r.port}`); if (z.fiber !== '' && z.fiber != null) assert.equal(z.ct, '72C FOC UG', `${what}: ${r.at} P${r.port} on the UG cable`); });
};

test('item 131, follow-up: the answers made at the sites before their CEF closures came in, carried over once: each ODF port on the same outside fiber end to end, the FTP rows the same but for the UG cables', async () => {
  const { ctx, page, errors, f0, name } = await answeredBefore();
  const fr = await pinned(page, name);
  const K = await cabsOf(fr), KU1 = 'cefug-cefmpl01~cefclo-cefmpl01~cfsite01', KU2 = 'cefug-cefcdr02~cfsite02~cftp05', K1 = 'cff1~cefclo-cefmpl01~cftp05';
  assert.deepEqual(Object.keys(K).sort(), [KU2, KU1, K1].sort(), 'the closures on the riser poles in the chain');
  const A = await S(fr, () => JSON.parse(JSON.stringify(window.AskPage.state.A)));
  assert.deepEqual(Object.keys(A.cefIn).sort(), ['cefug-cefcdr02', 'cefug-cefmpl01']);
  assert.deepEqual([A.cefIn['cefug-cefmpl01'].from, A.cefIn['cefug-cefmpl01'].ug, A.cefIn['cefug-cefmpl01'].to, A.cefIn['cefug-cefmpl01'].n, A.cefIn['cefug-cefcdr02'].n], [K0C, KU1, K1, 24, 12]);
  assert.ok(A.term.cfsite01.map.every((m) => m.k === KU1 && m.f === m.p) && A.term.cfsite01.map.length === 24, 'MAPLE HILL\'s terminations on its UG cable, the same fibers on the same ports');
  assert.deepEqual(A.term.cfsite01.pst, { 20: 'reserve', 22: 'broken' });
  /* the closures: the RUN's fibers that reached each ODF straight onto its UG cable's (this work's in its connection, the rest spare splices) */
  const j1 = A.spl['cefclo-cefmpl01'].joins, j2 = A.spl.cftp05.joins;
  assert.ok(j1.length === 24 && j1.every((j) => j.a.k === K1 && j.b.k === KU1 && j.a.f === j.b.f), 'C1: F1-24');
  assert.ok(j2.length === 12 && j2.every((j) => j.a.k === K1 && j.b.k === KU2 && j.a.f === j.b.f), 'C2: F1-12');
  assert.deepEqual(j1.filter((j) => !j.cef).map((j) => j.a.f), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  /* the FTP: every row as before (port, fiber, far end, state, the reserve's site, the break), on the UG cables */
  const f1 = await ftpOf(fr); sameRows(f0, f1, 'carried');
  const c = await S(fr, () => { const c2 = window.AskPage.compute(); return { left: c2.left, conf: c2.J.conf.map((q) => q.kind + ': ' + (q.text || '')), conns: c2.J.conns.map((x) => x.start + '>' + x.end + ' ' + x.pieces.map((p) => p.k + ':' + p.list.join(',')).join(' ')) }; });
  assert.deepEqual([c.left, c.conf], [0, []], 'nothing to fix');
  assert.deepEqual(c.conns, [`cfsite01>cfsite02 ${KU1}:1,2,3,4,5,6,7,8,9,10,11,12 ${K1}:1,2,3,4,5,6,7,8,9,10,11,12 ${KU2}:1,2,3,4,5,6,7,8,9,10,11,12`], 'one connection, end to end on the same fibers');
  const boq = await page.evaluate(() => window.__polecam.splice.boq()), spl = boq.find((r) => r[0] === 'Fiber splice');
  assert.ok(spl && /C1/.test(spl[4]) && /TP-1005/.test(spl[4]), 'the app\'s BOQ: ' + JSON.stringify(spl));
  /* the screenshots: MAPLE HILL's ODF page and its closure */
  const shots = process.env.S36V_SHOTS;
  await S(fr, () => window.UIpanel.openPanel('fdu:cfsite01', { from: 'tap' })); await wait(page, 600); if (shots) await page.screenshot({ path: path.join(shots, 's36-131b-carried-odf-computer.png') });
  await S(fr, () => window.UIpanel.openPanel('enc:cefclo-cefmpl01', { from: 'tap' })); await wait(page, 600); if (shots) await page.screenshot({ path: path.join(shots, 's36-131b-carried-closure-computer.png') });
  /* not written until a change is made on the page; then once, with what each answer was */
  assert.ok(!(await page.evaluate((n) => !!window.__polecam.splice.of2(n).A.cefIn, name)), 'opening and looking writes nothing');
  await S(fr, () => { window.UIpanel.openPanel('enc:cefclo-cefmpl01'); window.UIenc.renAct('ask'); }); await wait(page, 300);
  await S(fr, () => { document.getElementById('renIn').value = 'HC-0101'; window.UIenc.renAct('ok'); }); await wait(page, 1000);
  const fr2 = await reopen(page), sv = await page.evaluate((n) => window.__polecam.splice.of2(n).A, name);
  assert.ok(sv.cefIn['cefug-cefmpl01'].was['term:cfsite01'].map.every((m) => m.k === K0C), 'saved: the terminations as they were, kept');
  assert.ok(sv.term.cfsite01.map.every((m) => m.k === KU1), 'saved: carried');
  sameRows(f0, await ftpOf(fr2), 'opened again');
  assert.equal(JSON.stringify(await S(fr2, () => window.AskPage.state.A.spl['cefclo-cefmpl01'].joins)), JSON.stringify(j1), 'nothing carried twice');
  assert.deepEqual(errors, []); await ctx.close();
});

test('item 131, follow-up: a UG cable smaller than what reached the ODF: what it cannot take kept and said on the ODF\'s page to check, until Checked (Undo too)', async () => {
  const shots = process.env.S36V_SHOTS;
  for (const phone of [false, true]) {
    const { ctx, page, errors, f0, name } = await answeredBefore({ phone });
    const fr = await pinned(page, name, { ug: '12C DUCT' });
    const A = await S(fr, () => JSON.parse(JSON.stringify(window.AskPage.state.A))), x = A.cefIn['cefug-cefmpl01'];
    assert.deepEqual([x.n, x.held.filter((h) => h.kind === 'term').map((h) => h.p).join(',')], [12, '13,14,15,16,17,18,19,20,21,22,23,24'], 'the UG cable\'s 12 fibers carried; P13-24 held');
    assert.equal(x.was['term:cfsite01'].map.length, 24, 'kept as they were');
    const L = await S(fr, () => window.UIpanel.items().filter((i) => i.kind === 'bad').map((i) => ({ t: i.title, s: i.sub, go: i.go })));
    assert.equal(L.length, 1, JSON.stringify(L)); assert.equal(L[0].t, 'Check at MAPLE HILL'); assert.equal(L[0].go, 'fdu:cfsite01');
    assert.match(L[0].s, /12 fibers.*P13-24 \(they were on F13-24\).*Checked/);
    /* this work's 12 and the ports under 13 as before */
    const f1 = await ftpOf(fr);
    f0.filter((r) => r.at === 'cfsite01' && r.port <= 12).forEach((r) => { const z = f1.find((y) => y.at === r.at && y.port === r.port); assert.deepEqual([z.fiber, z.far, z.state], [r.fiber, r.far, r.state]); });
    /* on the ODF's page: said, with Checked (a real tap); then gone from the list; Undo brings it back */
    await S(fr, () => window.UIpanel.openPanel('fdu:cfsite01', { from: 'tap' })); await wait(page, 600);
    assert.equal(await S(fr, () => document.querySelectorAll('.cefchk').length), 1);
    if (shots) await page.screenshot({ path: path.join(shots, `s36-131b-to-check-odf-${phone ? 'phone' : 'computer'}.png`) });
    await tap(page, fr, '.cefchk [data-q="cefok"]', phone); await wait(page, 500);
    assert.equal(await S(fr, () => window.UIpanel.items().filter((i) => i.kind === 'bad').length), 0, 'Checked: nothing left to check');
    assert.equal(await S(fr, () => window.AskPage.state.A.cefIn['cefug-cefmpl01'].held.length), 12, 'still kept');
    await S(fr, () => window.UIcore.undo()); await wait(page, 500);
    assert.equal(await S(fr, () => window.UIpanel.items().filter((i) => i.kind === 'bad').length), 1, 'Undo: to check again');
    assert.deepEqual(errors, []); await ctx.close();
  }
});
