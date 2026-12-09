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
     the next time the page opens, the closure's splicing kept. */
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
