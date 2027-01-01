/* (stage 38) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs and
   tests/splice-cef-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-s38.spec.cjs (SHOTS=<folder>: its
   screenshots there too)
   - Item 145 (the owner: "ODF ports: drag over them, can you do the same for the live, broken, vacant, reserve port selection? can you also add
     this to the closures/dummy NAP?"): an ODF's port brushes on many ports at once (a drag over the ports, Pick several, a row's box, typed
     "reserve P25-36"), one Undo each, a reserve dated and its details asked once, this work's ports asked first; a closure's and a dummy NAP's
     fibers several at once (a drag along a side, a buffer's box, typed "F13-24 → F13-24 of …", "cut F25-36", "through F1-12"): spliced,
     unspliced, through or cut, marked broken or spare (kept out of the work), a dummy NAP's to its pigtails; one Undo each; the count and the
     BOQ follow. Phone and computer.
   - Item 146 (the owner: "remove a closure on the splicing details should also remove that same closure elsewhere on the plan"): a plan's
     closure deleted on the page asks "Remove closure … from the plan too?": from the plan (the pole's Closure answer off, or its Closure
     record deleted; Undo and Redo), only from the splicing (left out here, as before), or not at all; a CEF plan's closure is said to be its.
   - Item 147 (the owner's photo: "CABLES MEET HERE / NO CLOSURE ON THE PLAN"): where two RUNs of the same cable end (type and size, AE or UG
     alike), Connected (one RUN on the plan), Closure or Dummy NAP; where they differ, a closure only. Each made on the plan, with Undo.
   (Route's question with the same rule: tests/route-closure-ask.spec.cjs.) */
'use strict';
const { test, before, after } = require('node:test');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const F = require('./splice-fixture.cjs');

const root = path.resolve(__dirname, '..', 'app');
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
  let fr = null; for (let i = 0; i < 120 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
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

const toastTx = (fr) => S(fr, () => { const t = document.getElementById('toast'); return t && !t.hidden ? t.textContent : ''; });
/** A screenshot of the app (the page's frame in it) when SHOTS names a folder. */
async function shot(page, name) { const d = process.env.SHOTS; if (!d) return; fs.mkdirSync(d, { recursive: true });
  await page.evaluate(() => { const t = document.getElementById('toast'); if (t && /^Map servers not reachable/.test(t.textContent)) t.hidden = true; }); /* (the test's blocked map servers: not the page) */
  await page.screenshot({ path: path.join(d, name + '.png') }); }
/** RUN 2 drawn as two RUNs meeting at CL-0820's pole (d7tn20), and CL-0820 deleted on the plan (its pole a plain pole); cab: the second RUN's cable
    (both: c2 undefined), c1: the first's. */
function meetEdit(c1, c2) {
  return (b) => {
    const f = b.meta.fibers.find((x) => x.fid === 'd7f2'), i = f.path.indexOf('d7tn20'), p = f.path;
    f.path = p.slice(0, i + 1); if (c1) f.cab = c1; b.meta.fibers.push(Object.assign({}, f, { n: 3, fid: 'd7f3', path: p.slice(i), cab: c2 || c1 || f.cab }));
    const q = b.recs.find((r) => r.id === 'd7tn20'); q.closure = false; q.closureId = ''; q.boq = Object.assign({}, q.boq, { clo: '', cloSt: '' });
  };
}
const recOf = (page, id) => page.evaluate((i) => { const p = window.__polecam.points.find((x) => x.id === i); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
const runsOf = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => `${f.n}:${f.fid}:${f.cab}:${f.path[0]}>${f.path[f.path.length - 1]}`));
const typeOf = (fr, id) => S(fr, (i) => window.UIcore.ptType(i) || '', id);
const askBox = (fr) => S(fr, () => { const d = document.querySelector('.askdlg'); return d ? { title: d.querySelector('h2').textContent, text: d.querySelector('.lead').textContent, acts: [...d.querySelectorAll('button')].map((b) => b.textContent) } : null; });

/* ---------- item 146: a closure removed on the page, from the plan too ---------- */
test('item 146: a plan closure deleted on the page: "Remove closure … from the plan too?"; from the plan (the pole\'s Closure off; Undo, Redo), only from the splicing, Cancel', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 300);
    assert.equal(await typeOf(fr, 'd7tn20'), 'closure', tag);
    await S(fr, () => window.UIpanel.openPanel('enc:d7tn20')); await wait(page, 300);
    const rm = async () => { await tap(page, fr, '#elMore', phone); await wait(page, 200); assert.equal(await S(fr, () => document.querySelector('.elmenu [data-xf="del"]').textContent), 'Remove closure…'); await tap(page, fr, '.elmenu [data-xf="del"]', phone); await wait(page, 300); };
    await rm();
    let q = await askBox(fr);
    assert.equal(q.title, 'Remove closure from the plan too?', tag);
    assert.match(q.text, /^Remove closure CL-0820 from the plan too\? The cables there will only meet/, tag);
    assert.match(q.text, /the pole's Closure off/);
    assert.deepEqual(q.acts, ['Cancel', 'Only from the splicing', 'Remove from the plan'], tag + ': three ways');
    await shot(page, '146-question-' + tag);
    /* Cancel: nothing */
    await tap(page, fr, '.askdlg [data-ov="close"]', phone); await wait(page, 200);
    assert.equal(await askBox(fr), null); assert.equal((await recOf(page, 'd7tn20')).closure, true, tag + ': Cancel');
    /* from the plan: its record's Closure off (ID, size and status with it); the page follows (the cable passes the pole) */
    await rm();
    await tap(page, fr, '.askdlg [data-askyes]', phone); await wait(page, 900);
    let r = await recOf(page, 'd7tn20');
    assert.deepEqual([r.closure, r.closureId, r.boq.clo, r.boq.cloSt], [false, '', undefined, undefined], tag + ': off in its record');
    assert.equal(await typeOf(fr, 'd7tn20'), '', tag + ': not a closure on the page any more');
    assert.match(await toastTx(fr), /Removed from the plan: CL-0820 \(the pole's Closure off\) · the cables there only meet · Undo brings it back/);
    assert.equal(await S(fr, () => !!(window.UIcore.ST.A.hide || {}).d7tn20), false, tag + ': not left out (it is off the plan)');
    await shot(page, '146-plan-after-' + tag);
    /* Undo, Redo, Undo */
    await S(fr, () => window.UIcore.undo()); await wait(page, 700);
    r = await recOf(page, 'd7tn20'); assert.deepEqual([r.closure, r.closureId, r.boq.clo], [true, 'CL-0820', '24C'], tag + ': Undo');
    assert.equal(await typeOf(fr, 'd7tn20'), 'closure');
    await S(fr, () => window.UIcore.redo()); await wait(page, 700);
    assert.equal((await recOf(page, 'd7tn20')).closure, false, tag + ': Redo');
    await S(fr, () => window.UIcore.undo()); await wait(page, 700);
    assert.equal((await recOf(page, 'd7tn20')).closure, true, tag + ': Undo again');
    /* only from the splicing: left out here, the record unchanged */
    await S(fr, () => window.UIpanel.openPanel('enc:d7tn20')); await wait(page, 300);
    await rm();
    await tap(page, fr, '.askdlg [data-askalt]', phone); await wait(page, 500);
    assert.equal((await recOf(page, 'd7tn20')).closure, true, tag + ': the plan unchanged');
    assert.equal(await S(fr, () => !!(window.UIcore.ST.A.hide || {}).d7tn20), true, tag + ': left out here');
    await S(fr, () => window.UIcore.undo()); await wait(page, 400);
    assert.equal(await S(fr, () => !!(window.UIcore.ST.A.hide || {}).d7tn20), false);
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test('item 146: a dummy NAP and a Closure pin record from the plan; a closure put on the page only is just deleted', async () => {
  /* a Closure pin (its own record) beside TP-0812, the pole's own answer off */
  const pin = (b) => { const q = b.recs.find((r) => r.id === 'd7tn12'); b.recs.push(Object.assign({}, q, { id: 'd7clo12', element: 'Closure', poleId: 'CL-0812', closureId: 'CL-0812', status: 'Proposed', lat: q.lat + 0.00003, boq: { clo: '24C' }, created: '2026-12-01T03:00:00.000Z' })); };
  const { ctx, page, fr, errors } = await openPage({ edit: pin });
  await answer(fr); await wait(page, 300);
  assert.equal(await typeOf(fr, 'd7tn12'), 'closure', 'the pin stands on TP-0812');
  await S(fr, () => window.UIenc.act('del', 'd7tn12')); await wait(page, 300);
  let q = await askBox(fr); assert.match(q.text, /^Remove closure CL-0812 from the plan too\?/); assert.match(q.text, /its Closure record deleted/);
  await S(fr, () => document.querySelector('.askdlg [data-askyes]').click()); await wait(page, 900);
  assert.equal(await recOf(page, 'd7clo12'), null, 'the Closure record deleted');
  assert.equal(await page.evaluate(() => !!(JSON.parse(localStorage.getItem('polecam.settings')).meta['SPLICE TEST SC-PINEWOOD-01'].gone || {}).d7clo12), true, 'its deletion passed on');
  assert.equal(await typeOf(fr, 'd7tn12'), '', 'the page follows');
  await S(fr, () => window.UIcore.undo()); await wait(page, 800);
  assert.equal((await recOf(page, 'd7clo12')).element, 'Closure', 'Undo: the record back');
  assert.equal(await page.evaluate(() => !!(JSON.parse(localStorage.getItem('polecam.settings')).meta['SPLICE TEST SC-PINEWOOD-01'].gone || {}).d7clo12), false);
  assert.equal(await typeOf(fr, 'd7tn12'), 'closure');
  /* the dummy NAP SC-PINEWOOD-01 on PP-0020: the pole's NAP off */
  await S(fr, () => window.UIenc.act('del', 'd7pp20')); await wait(page, 300);
  q = await askBox(fr); assert.equal(q.title, 'Remove dummy NAP from the plan too?'); assert.match(q.text, /the pole's NAP off/);
  await S(fr, () => document.querySelector('.askdlg [data-askyes]').click()); await wait(page, 900);
  let r = await recOf(page, 'd7pp20'); assert.deepEqual([r.nap, r.napId, r.boq.napType], [false, '', undefined], 'its NAP off');
  await S(fr, () => window.UIcore.undo()); await wait(page, 800);
  r = await recOf(page, 'd7pp20'); assert.deepEqual([r.nap, r.napId, r.boq.napType], [true, 'SC-PINEWOOD-01', 'Dummy NAP'], 'Undo');
  assert.deepEqual(errors, []); await ctx.close();
  /* a closure put on the page where cables meet: deleted here, no question about the plan */
  const o2 = await openPage({ edit: meetEdit() });
  await answer(o2.fr); await wait(o2.page, 300);
  await S(o2.fr, () => window.UIenc.act('meetclo', 'd7tn20')); await wait(o2.page, 300);
  assert.equal(await typeOf(o2.fr, 'd7tn20'), 'closure');
  await S(o2.fr, () => window.UIenc.act('del', 'd7tn20')); await wait(o2.page, 400);
  assert.equal(await askBox(o2.fr), null, 'not asked');
  assert.equal(await typeOf(o2.fr, 'd7tn20'), 'meet', 'deleted here');
  assert.deepEqual(o2.errors, []); await o2.ctx.close();
});

test('item 146: a CEF plan\'s closure on its riser pole: said to be the CEF plan\'s, left out here only', async () => {
  const CF = require('./splice-cef-fixture.cjs');
  const { ctx, page, fr, errors } = await openPage({ fix: CF });
  await S(fr, () => window.UIenc.act('del', 'cefclo-cefmpl01')); await wait(page, 300);
  const q = await askBox(fr);
  assert.equal(q.title, 'A CEF plan\'s closure');
  assert.match(q.text, /is the CEF plan's closure \(its riser pole, .+\): remove or change it on that CEF plan/);
  assert.ok(q.acts.includes('Only from the splicing') && !q.acts.includes('Remove from the plan'), q.acts.join());
  await shot(page, '146-cef-closure-computer');
  await S(fr, () => document.querySelector('.askdlg [data-askyes]').click()); await wait(page, 400);
  assert.equal(await S(fr, () => !!(window.UIcore.ST.A.hide || {})['cefclo-cefmpl01']), true, 'left out here');
  assert.deepEqual(errors, []); await ctx.close();
});

/* ---------- item 147: where cables meet with no closure ---------- */
test('item 147: two RUNs of the same cable: Connected (one RUN on the plan), Closure or Dummy NAP; cables that differ: a closure only; Undo', async () => {
  const acts = (fr) => S(fr, () => [...document.querySelectorAll('#pbody .meetch button')].map((b) => b.querySelector('b').textContent));
  /* the same 24C figure 8 both sides (a figure 8: no dummy NAP) */
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: meetEdit() }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 300);
    await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual(await acts(fr), ['Connected', 'Closure'], tag);
    assert.match(await S(fr, () => document.getElementById('pbody').innerText), /same cable/);
    await shot(page, '147-meet-choices-24C-' + tag);
    await tap(page, fr, '#pbody [data-xf="meetjoin"]', phone); await wait(page, 900);
    assert.deepEqual(await runsOf(page), ['1:d7f1:F72:d7odf01>d7odf02', '2:d7f2:F24:d7tp20>d7pp20'], tag + ': one RUN on the plan');
    assert.equal(await typeOf(fr, 'd7tn20'), '', tag + ': no meeting on the page');
    assert.match(await toastTx(fr), /One cable at TP-0820 \(no closure\)/);
    await S(fr, () => window.UIcore.undo()); await wait(page, 800);
    assert.deepEqual((await runsOf(page)).length, 3, tag + ': Undo: two RUNs again');
    assert.equal(await typeOf(fr, 'd7tn20'), 'meet');
    await S(fr, () => window.UIcore.redo()); await wait(page, 800);
    assert.deepEqual((await runsOf(page)).length, 2, tag + ': Redo');
    assert.deepEqual(errors, []); await ctx.close();
  }
  /* the same 12C light cable both sides: a dummy NAP too */
  { const { ctx, page, fr, errors } = await openPage({ edit: meetEdit('L12') });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual(await acts(fr), ['Connected', 'Closure', 'Dummy NAP'], 'light 12C');
    await shot(page, '147-meet-choices-12C-light-computer');
    await S(fr, () => document.querySelector('#pbody [data-xf="meetpdn"]').click()); await wait(page, 900);
    const r = await recOf(page, 'd7tn20'); assert.deepEqual([r.nap, r.boq.napType, r.boq.napSt], [true, 'Dummy NAP', 'New'], 'a dummy NAP on the plan');
    assert.equal(await typeOf(fr, 'd7tn20'), 'dnap'); assert.equal(await S(fr, () => window.UIcore.ST.panel.at), await S(fr, () => window.UIcore.pageOf('d7tn20')), 'its page');
    await S(fr, () => window.UIcore.undo()); await wait(page, 800);
    assert.equal(!!(await recOf(page, 'd7tn20')).nap, false, 'Undo'); assert.equal(await typeOf(fr, 'd7tn20'), 'meet');
    assert.deepEqual(errors, []); await ctx.close(); }
  /* the same 72C UG both sides: Connected, Closure (no dummy NAP: a UG cable is not a light cable... a pole with UG: as the app's rule) */
  { const { ctx, page, fr, errors } = await openPage({ edit: meetEdit('CU72') });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    const a = await acts(fr); assert.deepEqual(a.slice(0, 2), ['Connected', 'Closure'], 'UG 72C');
    assert.deepEqual(errors, []); await ctx.close(); }
  /* 12C and 24C; a 24C AE and a 24C UG: a closure only */
  for (const [c1, c2, what] of [['F12', 'F24', '12C vs 24C'], ['F24', 'CU24', 'AE vs UG 24C']]) {
    const phone = what === '12C vs 24C', { ctx, page, fr, errors } = await openPage({ phone, edit: meetEdit(c1, c2) });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual(await acts(fr), ['Closure'], what);
    assert.match(await S(fr, () => document.getElementById('pbody').innerText), /differ/);
    await shot(page, '147-meet-closure-only-' + (phone ? 'phone' : 'computer'));
    await tap(page, fr, '#pbody [data-xf="meetpclo"]', phone); await wait(page, 900);
    const r = await recOf(page, 'd7tn20'); assert.deepEqual([r.closure, r.boq.cloSt], [true, 'New'], what + ': a closure on the plan');
    assert.equal(await typeOf(fr, 'd7tn20'), 'closure');
    await S(fr, () => window.UIcore.undo()); await wait(page, 800);
    assert.equal(!!(await recOf(page, 'd7tn20')).closure, false, what + ': Undo');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 145: several at once ---------- */
/** A drag from the middle of one element to another's in the page's frame (a mouse, or a finger on a phone); o.mid(): before it is let go. */
async function drag(page, ctx, fr, selA, selB, phone, o) {
  o = o || {};
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await fr.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), selA); await wait(page, 150);
  const at = (s) => fr.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, s);
  const a = await at(selA), b = await at(selB), N = 8;
  if (!phone) { await page.mouse.move(fb.x + a.x, fb.y + a.y); await page.mouse.down(); for (let i = 1; i <= N; i++) await page.mouse.move(fb.x + a.x + (b.x - a.x) * i / N, fb.y + a.y + (b.y - a.y) * i / N); if (o.mid) await o.mid(); await page.mouse.up(); }
  else { const cdp = await ctx.newCDPSession(page), T = (type, i) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: fb.x + a.x + (b.x - a.x) * i / N, y: fb.y + a.y + (b.y - a.y) * i / N }] });
    await T('touchStart', 0); for (let i = 1; i <= N; i++) { await T('touchMove', i); await wait(page, 30); } if (o.mid) await o.mid(); await T('touchEnd', N); await cdp.detach(); }
  await wait(page, 450);
}
const undoN = (fr) => S(fr, () => window.AskPage.state.undo.length);
/** A screenshot with the page's last word (its toast) hidden, sel in sight. */
async function shotQ(page, fr, name, sel) { await S(fr, (q) => { const t = document.getElementById('toast'); if (t) t.hidden = true; const e = q && document.querySelector(q); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await wait(page, 150); await shot(page, name); }
const PC = (id, q) => `#pbody .ports [data-fdu="port"][data-id="${id}"][data-v="${q}"]`;

test('item 145: an ODF\'s ports marked several at once (a drag with the brush, Pick several and a row\'s box, typed), one step each; a reserve dated and its details one row; this work\'s ports asked first; a single tap as before', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer', id = 'd7site01';
    await answer(fr); await wait(page, 300);
    await S(fr, (i) => window.UIpanel.openPanel('fdu:' + i), id); await wait(page, 400);
    const pst = () => S(fr, (i) => Object.entries(((window.AskPage.state.A.term || {})[i] || {}).pst || {}).map(([p, v]) => p + v[0]).join(' '), id);
    const say = () => S(fr, () => document.getElementById('pmSay').textContent);
    const today = await S(fr, () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); });
    assert.match(await S(fr, () => document.querySelector('#pmMs [data-el="pms"]').title), /a drag over the ports marks all of them live/, tag); /* (beta 8.2: said by the button, not in a line of its own) */
    /* the Reserve brush dragged over P25-36: all of them reserve, one step, dated today, their details one row (its first box in sight) */
    await tap(page, fr, '#pbody [data-el="brush"][data-v="reserve"]', phone);
    let u0 = await undoN(fr), lit = null;
    await drag(page, ctx, fr, PC(id, 25), PC(id, 36), phone, { mid: async () => { lit = await S(fr, () => [...document.querySelectorAll('#pbody .pc.msv')].map((e) => +e.getAttribute('data-v'))); await shot(page, '145-odf-drag-reserve-' + tag); } });
    assert.deepEqual(lit, [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36], tag + ': lit as it is dragged');
    assert.equal(await pst(), '25r 26r 27r 28r 29r 30r 31r 32r 33r 34r 35r 36r', tag);
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.deepEqual(await S(fr, (i) => [...new Set(Object.values(window.AskPage.state.A.term[i].pn).map((n) => n.date))], id), [today], tag + ': reserved today');
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody [data-pnr]')].map((r) => r.getAttribute('data-pnr'))), ['25-36'], tag + ': its details one row');
    assert.match(await toastTx(fr), /PINEWOOD EXCHANGE: P25-36 reserve, reserved today/);
    await shot(page, '145-odf-dragged-reserve-' + tag);
    /* the Broken brush over two rows (P40 to P50); a single tap as before (P70 broken, P70 again: its row) */
    await tap(page, fr, '#pbody [data-el="brush"][data-v="broken"]', phone);
    await drag(page, ctx, fr, PC(id, 40), PC(id, 50), phone);
    assert.match(await pst(), /36r 40b 41b .* 50b$/, tag + ': P40-50 broken');
    assert.equal(await undoN(fr), u0 + 2, tag);
    await tap(page, fr, PC(id, 70), phone); assert.match(await pst(), / 50b 70b$/, tag + ': a tap'); assert.equal(await undoN(fr), u0 + 3, tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.doesNotMatch(await pst(), /70b/, tag + ': Undo');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal(await pst(), '25r 26r 27r 28r 29r 30r 31r 32r 33r 34r 35r 36r', tag + ': Undo the drag');
    /* Pick several: two ports and a row's box picked, then Broken (one step); this work's not among them */
    await tap(page, fr, '#pmMs [data-el="pms"]', phone);
    await tap(page, fr, PC(id, 5), phone); await tap(page, fr, PC(id, 7), phone); await tap(page, fr, '#pbody [data-fdu="row"][data-id="d7site01"][data-v="61-72"]', phone);
    assert.match(await S(fr, () => document.getElementById('pmBar').innerText), /^P5, P7, P61-72 · 14 ports picked/, tag);
    await tap(page, fr, PC(id, 7), phone); assert.match(await S(fr, () => document.getElementById('pmBar').innerText), /^P5, P61-72 · 13 ports picked/, tag + ': again: not');
    await shot(page, '145-odf-picked-' + tag);
    u0 = await undoN(fr);
    await tap(page, fr, '#pmBar [data-el="pmset"][data-v="broken"]', phone);
    assert.match(await pst(), /^5b 25r .* 36r 61b .* 72b$/, tag);
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.match(await S(fr, () => document.getElementById('pmBar').innerText), /^Pick several/, tag + ': the pick emptied');
    await tap(page, fr, '#pmBar [data-el="pmdone"]', phone); assert.equal(await S(fr, () => !!document.getElementById('pmBar')), false, tag + ': Done');
    /* typed: one that does not fit said, not done; "reserve P1-4": P1-3 are this work's, asked first (Cancel, then Mark them reserve) */
    await fr.fill('#pmType', 'reserve P80'); await wait(page, 150);
    assert.equal(await say(), 'Not yet: PINEWOOD EXCHANGE has 72 ports (no P80)', tag); assert.equal(await S(fr, () => document.getElementById('pmGo').disabled), true);
    await fr.fill('#pmType', 'reserve P1-4'); await wait(page, 150);
    assert.equal(await say(), 'Will mark P1-4 reserve (P1-3 this work\'s: asked first)', tag);
    u0 = await undoN(fr);
    await fr.press('#pmType', 'Enter'); await wait(page, 400);
    const q = await askBox(fr); assert.equal(q.title, 'Ports of this work', tag);
    assert.match(q.text, /^Mark P1-4 reserve\? P1-3 are this work's: .* end there\. Marked reserve, the connection takes other ports here if it can/, tag);
    await tap(page, fr, '.askdlg [data-ov="close"]', phone);
    await wait(page, 300); assert.equal(await undoN(fr), u0, tag + ': Cancel: not done');
    await fr.press('#pmType', 'Enter'); await wait(page, 400); await shot(page, '145-odf-typed-asks-' + tag);
    await tap(page, fr, '.askdlg [data-askyes]', phone);
    assert.match(await pst(), /^1r 2r 3r 4r 5b 25r/, tag); assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.equal(await S(fr, () => document.getElementById('pmType').value), '', tag + ': the box emptied');
    assert.match(await S(fr, () => [...document.querySelectorAll('#pbody [data-el="brush"]')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join(' · ') + ' '), /Reserve 16 · Broken 13/, tag);
    /* the Live brush dragged: P61-66 live, no longer broken (one step); the FTP follows */
    await tap(page, fr, '#pbody [data-el="brush"][data-v="live"]', phone);
    u0 = await undoN(fr);
    await drag(page, ctx, fr, PC(id, 61), PC(id, 66), phone);
    assert.equal(await S(fr, (i) => window.AskPage.state.A.live[i], id), '61-66', tag);
    assert.match(await pst(), /36r 67b .* 72b$/, tag + ': no longer broken'); assert.equal(await undoN(fr), u0 + 1, tag);
    assert.deepEqual(await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'd7site01' && [1, 5, 25, 61, 67].indexOf(r.port) >= 0).map((r) => r.port + ' ' + r.state)),
      ['1 RESERVE', '5 BROKEN', '25 RESERVE', '67 BROKEN'], tag + ': the FTP');
    const wk = await S(fr, (i) => { const ST = window.AskPage.state, f = ST.ctx.plan.fdus.find((x) => x.id === i), ps = ST.A.term[i].pst, lv = window.UIcore.SP.parseRanges(ST.A.live[i]); return f.legs[0].ports.map((p) => p + (ps[p] || '') + (lv.indexOf(p) >= 0 ? 'live' : '')); }, id);
    assert.deepEqual(wk, ['6', '7', '8'], tag + ': this work\'s leg on vacant ports');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

const DOT = (side, f) => `#splSvg .dot[data-side="${side}"][data-f="${f}"]`;
const msBarTx = (fr) => S(fr, () => { const b = document.getElementById('cxMsBar'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; });
/** The splices between the two open cable ends (left fiber > right fiber), in the left's order. */
const joinsAt = (fr, id) => S(fr, (i) => { const c = window.UIspl.cur(i), x = c.x; return c.S.joins.filter((j) => !j.str && [j.a.k, j.b.k].sort().join() === [x.A, x.B].sort().join()).map((j) => { const a = j.a.k === x.A ? j.a : j.b, b = a === j.a ? j.b : j.a; return a.f + '>' + b.f; }).sort((p, q) => parseInt(p, 10) - parseInt(q, 10)); }, id);
const typeCx = async (page, fr, t) => { await fr.fill('#cxType', t); await wait(page, 150); return S(fr, () => [document.getElementById('cxSay').textContent, !document.getElementById('cxGo').disabled]); };
/** The app's BOQ splice count. want: wait (up to 5 s) for it, as the page saves to the app half a second after a change (core.js keep()). */
const boqSpl = async (page, want) => { let v; for (let i = 0; i < 20; i++) { v = ((await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice') || [])[3]; if (want === undefined || v === want) return v; await page.waitForTimeout(250); } return v; };

test('item 145: a closure\'s fibers several at once (a drag along a side, a buffer\'s heading, typed): spliced, unspliced, the main cut and through, marked broken or spare; one step each; the count and the BOQ follow; a single tap as before', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer', id = 'd7tp20', K72 = 'd7f1~d7tp12~d7tp20', K24 = 'd7f2~d7tn20~d7tp20';
    await answer(fr); await wait(page, 300);
    await S(fr, (i) => window.UIpanel.openPanel('enc:' + i), id); await wait(page, 400);
    assert.deepEqual(await S(fr, (i) => { const x = window.UIspl.cur(i).x; return [x.A, x.B]; }, id), [K72, K24], tag + ': 72E on the left, 24C on the right');
    const nAt = () => S(fr, () => ['d7tp12', 'd7tp20', 'd7tn20', 'd7pp20'].map((i) => window.UIenc.count(i))), j0 = await joinsAt(fr, id), n0 = await nAt();
    assert.deepEqual(j0, ['1>1', '2>2', '3>3'], tag + ': the app\'s splices between the two open ends');
    /* a single tap, outside Pick several: as before (picked, its tip) */
    await tap(page, fr, DOT('R', 9), phone);
    assert.deepEqual(await S(fr, (i) => window.UIspl.cur(i).x.pick, id), { k: K24, f: 9, side: 'R' }, tag + ': a tap picks one');
    await tap(page, fr, DOT('R', 9), phone); assert.equal(await S(fr, (i) => window.UIspl.cur(i).x.pick, id), null, tag);
    /* a drag along the right side (24C F7-12): picked; Splice: same numbers (72E F7-12), one step */
    let lit = null;
    await drag(page, ctx, fr, DOT('R', 7), DOT('R', 12), phone, { mid: async () => { lit = await S(fr, () => [...document.querySelectorAll('#splSvg .dot.msv')].map((g) => g.getAttribute('data-side') + g.getAttribute('data-f'))); } });
    assert.deepEqual(lit, ['R7', 'R8', 'R9', 'R10', 'R11', 'R12'], tag + ': lit as it is dragged');
    assert.match(await msBarTx(fr), /^Right F7-12 · 6 fibers picked 0 spliced · 6 free · 0 marked/, tag);
    await shotQ(page, fr, '145-closure-picked-' + tag);
    let u0 = await undoN(fr);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="same"]', phone);
    assert.deepEqual(await joinsAt(fr, id), ['1>1', '2>2', '3>3', '7>7', '8>8', '9>9', '10>10', '11>11', '12>12'], tag + ': spliced');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    const n1 = await nAt(); assert.equal(n1[1], n0[1] + 6, tag + ': CL-0720\'s splices');
    { const want = n1.reduce((a, b) => a + b, 0); assert.equal(await boqSpl(page, want), want, tag + ': the app\'s BOQ: the splices of every closure and dummy NAP'); }
    assert.match(await S(fr, () => document.getElementById('cxMsBar').innerText), /^Pick several/, tag + ': the pick emptied');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.deepEqual(await joinsAt(fr, id), j0, tag + ': Undo');
    /* a buffer's heading in Pick several: its 12 (24C F13-24), then the left's 72E F25-36 by a drag: Splice them (each to each, in order) */
    await tap(page, fr, `#splSvg [data-cx="tube"][data-k="${K24}"][data-v="2"]`, phone);
    assert.match(await msBarTx(fr), /^Right F13-24 · 12 fibers picked/, tag + ': a buffer\'s heading');
    await tap(page, fr, `#splSvg [data-cx="tube"][data-k="${K72}"][data-v="3"]`, phone);
    assert.match(await msBarTx(fr), /^Left F25-36 · Right F13-24 · 24 fibers picked/, tag);
    await shotQ(page, fr, '145-closure-two-sides-' + tag);
    u0 = await undoN(fr);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="pair"]', phone);
    assert.deepEqual((await joinsAt(fr, id)).slice(3), ['25>13', '26>14', '27>15', '28>16', '29>17', '30>18', '31>19', '32>20', '33>21', '34>22', '35>23', '36>24'], tag + ': each to each');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.equal(await S(fr, () => window.AskPage.state.undo[window.AskPage.state.undo.length - 1].what), '12 fibers spliced at CL-0720', tag);
    /* unspliced: the 24C's F13-24 dragged; Unsplice (one step) */
    await drag(page, ctx, fr, DOT('R', 13), DOT('R', 18), phone);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="unsplice"]', phone);
    assert.deepEqual((await joinsAt(fr, id)).slice(3), ['31>19', '32>20', '33>21', '34>22', '35>23', '36>24'], tag + ': F13-18 unspliced');
    await tap(page, fr, '#cxMsBar [data-cx="msdone"]', phone);
    /* typed: one that does not fit said in red; "F1-6 → F7-12 of B" (the 24C's F7-12), "unsplice F7-12 of B"; Enter */
    assert.deepEqual(await typeCx(page, fr, 'F1-12 → F1-6 of B'), ['Not yet: 12 fibers (F1-12), 6 on the other side (F1-6)', false], tag);
    assert.deepEqual(await typeCx(page, fr, 'F1 → F1 of cable 9'), ['Not yet: no cable 9 here (3 cable ends: 1 to 3)', false], tag);
    assert.deepEqual(await typeCx(page, fr, 'F37-42 → F7-12 of B'), ['Will splice 72E-0701 F37-42 ⇄ 24C new AE F7-12', true], tag);
    await shot(page, '145-closure-typed-' + tag);
    u0 = await undoN(fr); await fr.press('#cxType', 'Enter'); await wait(page, 400);
    assert.ok((await joinsAt(fr, id)).includes('37>7'), tag + ': typed'); assert.equal(await undoN(fr), u0 + 1, tag);
    assert.equal(await S(fr, () => document.getElementById('cxType').value), '', tag + ': the box emptied');
    /* the main (72E): cut F49-60 (free on both sides), through again; a fiber this build uses or a spliced one refused */
    assert.deepEqual(await typeCx(page, fr, 'cut F49-60'), ['Will cut F49-60 of the main here: free on both sides, to splice', true], tag);
    await fr.press('#cxType', 'Enter'); await wait(page, 400);
    assert.deepEqual(await S(fr, (i) => window.UIspl.cur(i).S.express.filter((f) => f >= 45 && f <= 64), id), [45, 46, 47, 48, 61, 62, 63, 64], tag + ': cut');
    assert.deepEqual(await typeCx(page, fr, 'through F49-60'), ['Will pass F49-60 of the main through uncut (express)', true], tag);
    await fr.press('#cxType', 'Enter'); await wait(page, 400);
    assert.equal((await S(fr, (i) => window.UIspl.cur(i).S.express, id)).filter((f) => f >= 49 && f <= 60).length, 12, tag + ': through again');
    assert.deepEqual(await typeCx(page, fr, 'through F31'), ['Not yet: F31 of the main is spliced here. Unsplice it first', false], tag);
    /* marked broken (the 72E's F61-64, typed) and spare (the 24C's F21-24 is spliced: refused; F1 is: refused) ; kept out of the work ([E70]) */
    assert.deepEqual(await typeCx(page, fr, 'broken F61-64'), ['Will mark F61-64 of 72E-0701 broken: kept out of this work', true], tag);
    u0 = await undoN(fr); await fr.press('#cxType', 'Enter'); await wait(page, 500);
    assert.deepEqual(await S(fr, (i) => window.AskPage.state.A.fmark[i], id), { [K72]: { 61: 'broken', 62: 'broken', 63: 'broken', 64: 'broken' } }, tag);
    assert.equal(await undoN(fr), u0 + 1, tag);
    assert.equal(await S(fr, (k) => (window.AskPage.state.model.cables.find((c) => c.id === k) || {}).out, K72), '61-64', tag + ': the engine keeps them out');
    assert.deepEqual(await typeCx(page, fr, 'spare F21-24 of B'), ['Not yet: F21-24 of 24C new AE are spliced here: only a free fiber is marked (unsplice it first)', false], tag);
    assert.deepEqual(await typeCx(page, fr, 'F61 → F1 of B'), ['Not yet: F61 of 72E-0701 is marked broken here. Clear its mark first', false], tag);
    assert.deepEqual(await typeCx(page, fr, 'spare F1-2 of B'), ['Not yet: F1-2 of 24C new AE are spliced here: only a free fiber is marked (unsplice it first)', false], tag);
    await fr.fill('#cxType', ''); await wait(page, 100);
    await S(fr, (i) => { window.UIspl.cur(i).x.A = 'd7f1~d7tp12~d7tp20'; const k = 'd7f1~d7tp12~d7tp20'; window.AskPage.state.splOpen[i + '|' + k] = Object.assign({}, window.AskPage.state.splOpen[i + '|' + k], { 6: 1 }); window.UIpanel.renderPanel(); }, id); await wait(page, 300);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#splSvg .dot.mk.broken')].map((g) => g.getAttribute('data-f'))), ['61', '62', '63', '64'], tag + ': marked on the diagram');
    assert.match(await S(fr, () => document.querySelector('#splSvg .dot.mk.broken .fn').textContent), /^F61 .* · broken$/, tag);
    await shotQ(page, fr, '145-closure-broken-' + tag, '#splSvg .dot.mk.broken');
    /* cleared by Pick several (a drag over F61-64) and Clear mark; Undo puts the marks back */
    await drag(page, ctx, fr, DOT('L', 61), DOT('L', 64), phone);
    assert.match(await msBarTx(fr), /^Left F61-64 · 4 fibers picked 0 spliced · 0 free · 4 marked/, tag);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="clear"]', phone);
    assert.equal(await S(fr, () => window.AskPage.state.A.fmark), undefined, tag + ': cleared');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    assert.equal(Object.keys((await S(fr, (i) => window.AskPage.state.A.fmark[i], id))[K72]).length, 4, tag + ': Undo');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

test('item 145: a dummy NAP\'s fibers several at once: the main\'s cut and through, to its pigtails; one step each', async () => {
  const dn2 = (b) => { const q = b.recs.find((r) => r.id === 'd7pp10'); q.nap = true; q.napId = 'SC-DEMO-02'; q.boq = Object.assign({}, q.boq, { napType: 'Dummy NAP', napSt: 'New' }); };
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: dn2 }), tag = phone ? 'phone' : 'computer', id = 'd7pp10', KA = 'd7f2~d7pp10~d7tn20';
    await answer(fr); await wait(page, 300);
    await S(fr, (i) => window.UIpanel.openPanel('fdu:' + i), id); await wait(page, 400);
    assert.equal(await S(fr, (i) => window.UIcore.ptType(i), id), 'dnap');
    const exp = () => S(fr, (i) => window.UIspl.cur(i).S.express.join(','), id);
    assert.equal(await exp(), '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24', tag + ': the 24C passes through');
    /* its fibers dragged (left F19-24, its second buffer opened): Cut, then Through; no pigtails yet: To its pigtails said */
    await tap(page, fr, `#splSvg [data-cx="tube"][data-k="${KA}"][data-v="2"]`, phone);
    await drag(page, ctx, fr, DOT('L', 19), DOT('L', 24), phone);
    assert.match(await msBarTx(fr), /^Left F19-24 · 6 fibers picked/, tag);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#cxMsBar [data-cx="msdo"]')].map((b) => b.textContent + (b.disabled ? ':off' : ''))),
      ['Splice: same numbers', 'Splice: next free', 'Unsplice:off', 'Through:off', 'Cut', 'To its pigtails:off', 'Broken', 'Spare', 'Clear mark:off'], tag);
    await shotQ(page, fr, '145-dnap-picked-' + tag);
    let u0 = await undoN(fr);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="cut"]', phone);
    assert.equal(await exp(), '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18', tag + ': cut'); assert.equal(await undoN(fr), u0 + 1, tag);
    await drag(page, ctx, fr, DOT('L', 19), DOT('L', 24), phone);
    await tap(page, fr, '#cxMsBar [data-cx="msdo"][data-v="thru"]', phone);
    assert.match(await exp(), /,24$/, tag + ': through again');
    await tap(page, fr, '#cxMsBar [data-cx="msdone"]', phone);
    /* this build's fibers (F1-6) are not cut; with 6 pigtails, "pigtails F13-18" puts them on P1-6 (one step), the main cut there */
    assert.deepEqual(await typeCx(page, fr, 'cut F1-6'), ['Not yet: F1-6 of the main carry this build (Connection 1) through here', false], tag);
    assert.deepEqual(await typeCx(page, fr, 'pigtails F13-18'), ['Not yet: fewer than 6 free pigtails at SC-DEMO-02 (0)', false], tag);
    await S(fr, (i) => window.UIenc.setPig(i, 6), id); await wait(page, 900);
    assert.deepEqual(await typeCx(page, fr, 'pigtails F13-18'), ['Will put F13-18 of 24C new AE on P1-6 (the main cut there)', true], tag);
    u0 = await undoN(fr); await fr.press('#cxType', 'Enter'); await wait(page, 500);
    assert.deepEqual(await S(fr, (i) => window.UIterm.curMap(i).map((e) => e.f + '>P' + e.p), id), ['13>P1', '14>P2', '15>P3', '16>P4', '17>P5', '18>P6'], tag + ': on its pigtails');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.doesNotMatch(await exp(), /\b1[3-8]\b/, tag + ': cut there');
    await shotQ(page, fr, '145-dnap-pigtails-' + tag, '#tmSvg');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    assert.deepEqual(await S(fr, (i) => window.UIterm.curMap(i).length, id), 0, tag + ': Undo');
    assert.deepEqual(errors, []); await ctx.close();
  }
});
