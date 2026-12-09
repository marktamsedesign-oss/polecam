/* (stage 38) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs and
   tests/splice-cef-fixture.cjs: every name, ID, place and number is made up). Run: node --test tests/splice-s38.spec.cjs (SHOTS=<folder>: its
   screenshots there too)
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
