/* (stage 37) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs: every
   name, ID, place and number is made up). Run: node --test tests/splice-s37.spec.cjs (SHOTS=<folder>: its screenshots there too)
   - Item 141 (the owner: deleting a closure on the plan showed an FDU "NOT NAMED YET" on the splicing details that could not be deleted):
     two RUNs meeting where the closure was: "Cables meet at …: no closure" on the list, its page (why no fiber goes on, what to do), Delete
     saying it is on the plan; a closure put there on the page (Not on the As-Plan), deleted there (Undo too).
   (Headless: tests/splice-s37.test.cjs.) */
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
async function shot(page, name) { const d = process.env.SHOTS; if (!d) return; fs.mkdirSync(d, { recursive: true }); await page.screenshot({ path: path.join(d, name + '.png') }); }
/** RUN 2 drawn as two RUNs meeting at CL-0820's pole (d7tn20), and CL-0820 deleted on the plan (its pole a plain pole). */
function meetEdit(b) {
  const f = b.meta.fibers.find((x) => x.fid === 'd7f2'), i = f.path.indexOf('d7tn20'), p = f.path;
  f.path = p.slice(0, i + 1); b.meta.fibers.push(Object.assign({}, f, { n: 3, fid: 'd7f3', path: p.slice(i) }));
  const q = b.recs.find((r) => r.id === 'd7tn20'); q.closure = false; q.closureId = ''; q.boq = Object.assign({}, q.boq, { clo: '', cloSt: '' });
}

/* ---------- item 141: the page follows the plan ---------- */
test('item 141: a closure deleted on the plan where two RUNs meet: "cables meet here", no ODF; its page, Delete says it is on the plan; a closure put there on the page, deleted there (Undo too)', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: meetEdit }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 300);
    const now = () => S(fr, () => { const C = window.UIcore, B = C.ST.ctx.B; return { type: C.ptType('d7tn20'), off: !!B.offBy['off:d7tn20'], page: C.pageOf('d7tn20'), word: C.encWord('d7tn20'), notPlan: C.notPlan(),
      items: window.UIpanel.items().filter((x) => /meet/.test(x.key)).map((x) => x.title + ' | ' + x.go) }; });
    let n = await now();
    assert.deepEqual([n.type, n.off, n.page, n.word], ['meet', false, 'meet:d7tn20', 'Cables meet at TP-0820'], tag + ': where they meet, no ODF');
    assert.deepEqual(n.items, ['Cables meet at TP-0820: no closure | meet:d7tn20'], tag + ': said on the list');
    const sv = await S(fr, () => [...document.querySelectorAll('#sv text')].map((t) => t.textContent));
    assert.ok(sv.includes('CABLES MEET HERE') && !sv.some((s) => /NOT NAMED YET/.test(s)), tag + ': the drawing: a note, no FDU');
    /* its page: from a tap on it on the drawing */
    await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 300);
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.routeOf('sym:d7tn20'))); await wait(page, 400);
    const pg = await S(fr, () => document.getElementById('pbody').innerText);
    assert.match(pg, /Cables meet at TP-0820/); assert.match(pg, /No fiber goes from one to the other/); assert.match(pg, /Put a closure here/);
    await shot(page, '141-meet-page-' + tag);
    /* Delete: it is on the plan (the page's button, the drawing's selection) */
    await tap(page, fr, '#pbody .delrow [data-xf="del"]', phone);
    assert.match(await toastTx(fr), /TP-0820 \(cables meet there with no closure\): on the plan\. Delete or change it there/, tag);
    await S(fr, () => { window.UIcore.ST.sel = ['sym:d7tn20']; window.UI.render(); }); await wait(page, 200);
    assert.deepEqual(await S(fr, () => { const d = window.UIenc.delOf(['sym:d7tn20']); return [d.pts.length, d.plan]; }), [0, ['d7tn20']]);
    await S(fr, () => { window.UIcore.ST.sel = []; window.UI.render(); });
    /* a closure put there on the page: a closure (not on the As-Plan), its page; Undo; again, then deleted there */
    await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    await tap(page, fr, '#pbody [data-xf="meetclo"]', phone); await wait(page, 300);
    n = await now(); assert.deepEqual([n.type, n.page, n.notPlan], ['closure', 'enc:d7tn20', ['d7tn20']], tag + ': a closure now');
    assert.equal(await S(fr, () => window.UIcore.ST.panel.at), 'enc:d7tn20');
    assert.equal(await S(fr, () => window.UIcore.ST.ctx.J.conns.length), 2, tag + ': the connections go through it');
    await shot(page, '141-closure-put-' + tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); n = await now(); assert.equal(n.type, 'meet', tag + ': Undo');
    await S(fr, () => window.UIcore.redo()); await wait(page, 300); n = await now(); assert.equal(n.type, 'closure', tag + ': Redo');
    await S(fr, () => window.UIpanel.openPanel('enc:d7tn20')); await wait(page, 300);
    assert.equal(await S(fr, () => window.UIenc.delOf(['sym:d7tn20']).pts.join()), 'd7tn20', tag + ': deletable (put here)');
    await S(fr, () => window.UIenc.act('del', 'd7tn20')); await wait(page, 400);
    n = await now(); assert.deepEqual([n.type, n.notPlan], ['meet', []], tag + ': deleted: they meet again');
    assert.equal(await S(fr, () => window.UIcore.ST.panel.at), 'meet:d7tn20');
    assert.match(await toastTx(fr), /Deleted: C\d+ \(put here on this page\)/);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); n = await now(); assert.equal(n.type, 'closure', tag + ': Undo brings it back');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- decision 5: the spare fibers spliced through at a CEF plan's closure ---------- */
const CF = require('./splice-cef-fixture.cjs');
const answerC = (fr) => S(fr, () => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); });
const cabsOf = (fr) => S(fr, () => Object.fromEntries(window.AskPage.state.model.cables.map((c) => [c.id, { size: c.size, len: c.length, st: c.status, meth: c.meth || '', name: c.name }])));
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
test('decision 5: the spares the page spliced through at a CEF plan\'s closure: one button leaves them unspliced, one splices them through again (Undo too); the splice count, the BOQ, the FTP and the drawings follow', async () => {
  const { ctx, page, errors, name } = await answeredBefore();
  const fr = await pinned(page, name), CLO = 'cefclo-cefmpl01';
  const now = () => S(fr, (id) => { const s = window.AskPage.state.A.spl[id], c = window.AskPage.compute(); return { on: s.joins.filter((j) => j.cef).length, all: s.joins.length, off: (s.spares || []).length, n: window.UIenc.count(id), left: c.left }; }, CLO);
  let n = await now(); assert.deepEqual([n.on, n.all, n.off, n.n], [12, 24, 0, 24], 'carried: F13-24 spare splices');
  const words = () => S(fr, () => ['sld', 'det'].map((v) => window.UIcore.out(v).prims.filter((p) => p.k === 'tx').map((p) => String(p.s)))), wd0 = await words();
  const f0 = await ftpOf(fr), boq0 = (await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice');
  await S(fr, (id) => window.UIpanel.openPanel('enc:' + id, { from: 'tap' }), CLO); await wait(page, 500);
  let pg = await S(fr, () => document.querySelector('#pbody .spares').innerText);
  assert.match(pg, /12 spare fibers spliced through \(F13-24\)/); assert.match(pg, /Leave the spares unspliced/); assert.doesNotMatch(pg, /Splice the spares through/);
  await shot(page, 'd5-spares-spliced-computer');
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="off"]'); await wait(page, 400);
  const dlg = await S(fr, () => { const d = document.querySelector('.ddask, dialog[open], .ovl:not([hidden])'); return d ? d.innerText : ''; });
  if (/Live at/.test(dlg)) { await S(fr, () => { const b = [...document.querySelectorAll('button')].find((x) => /Leave them unspliced/.test(x.textContent)); b.click(); }); await wait(page, 400); }
  n = await now(); assert.deepEqual([n.on, n.all, n.off, n.n], [0, 12, 12, 12], 'left unspliced: 12 splices');
  pg = await S(fr, () => document.querySelector('#pbody .spares').innerText);
  assert.match(pg, /12 spare fibers left unspliced \(F13-24\): they end here/); assert.match(pg, /Splice the spares through/);
  await shot(page, 'd5-spares-unspliced-computer');
    const f1 = await ftpOf(fr);
  assert.deepEqual(f1, f0, 'the FTP: the same rows (a spare port names no far end, before or after)');
  /* the drawings: the closure's F13-24 words gone from the single line; the detailed drawing: MAPLE HILL's spare ports end at C1, not spliced */
  const wd1 = await words();
  assert.ok(wd0[0].includes('F13-24') && !wd1[0].includes('F13-24'), 'the single line: ' + JSON.stringify(wd1[0].filter((x) => /^F\d/.test(x))));
  assert.ok(!wd0[1].some((x) => /→ C1 \(NOT SPLICED\)/.test(x)) && wd1[1].includes('P13-19 SPARE → C1 (NOT SPLICED)') && wd1[1].includes('P23-24 SPARE → C1 (NOT SPLICED)'), 'the detailed drawing');
  const boq1 = (await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice');
  assert.equal(+boq1[2], +boq0[2] - 12, 'the app\'s BOQ: 12 splices less: ' + JSON.stringify([boq0, boq1]));
  await S(fr, () => window.UIcore.undo()); await wait(page, 400); n = await now(); assert.deepEqual([n.on, n.off, n.n], [12, 0, 24], 'Undo');
  await S(fr, () => window.UIcore.redo()); await wait(page, 400); n = await now(); assert.deepEqual([n.on, n.off, n.n], [0, 12, 12], 'Redo');
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="on"]'); await wait(page, 400);
  n = await now(); assert.deepEqual([n.on, n.all, n.off, n.n], [12, 24, 0, 24], 'spliced through again');
  assert.deepEqual(await ftpOf(fr), f0, 'the FTP as before'); assert.deepEqual(await words(), wd0, 'the drawings as before');
  /* kept when the page is closed and opened again */
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="off"]'); await wait(page, 400);
  if (await S(fr, () => [...document.querySelectorAll('button')].some((x) => /Leave them unspliced/.test(x.textContent) && x.offsetParent))) { await S(fr, () => [...document.querySelectorAll('button')].find((x) => /Leave them unspliced/.test(x.textContent) && x.offsetParent).click()); await wait(page, 400); }
  const fr2 = await reopen(page), s2 = await S(fr2, (id) => window.AskPage.state.A.spl[id], CLO);
  assert.deepEqual([s2.joins.length, s2.spares.length], [12, 12], 'kept');
  assert.deepEqual(errors, []); await ctx.close();
});
