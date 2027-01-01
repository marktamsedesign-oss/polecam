/* (stage 37) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs: every
   name, ID, place and number is made up). Run: node --test tests/splice-s37.spec.cjs (SHOTS=<folder>: its screenshots there too)
   - Item 141 (the owner: deleting a closure on the plan showed an FDU "NOT NAMED YET" on the splicing details that could not be deleted):
     two RUNs meeting where the closure was: "Cables meet at …: no closure" on the list, its page (why no fiber goes on, what to do), Delete
     saying it is on the plan; a closure put there on the page (Not on the As-Plan), deleted there (Undo too).
   - Item 139 (the owner's photo 3, the ODF's fibers on its ports): unterminate and terminate one at a time and many at once: typed
     ("unterminate F37-72", "F13-24 → P13-24"), a drag over the pigtails, Pick several and a buffer's box; asked first when a fiber of this work
     comes off; Undo each; how many terminated and free at the top; the FTP, the single line and the BOQ follow. Phone and computer.
   - Item 140 (the owner's photo 4): on a made-up chain (SITE EAST, closure CX-01, dummy NAP DN-EAST, closure CX-02, SITE WEST; a 6-fiber
     connection, F1-12 spliced straight through and terminated at both ODFs) the single line names F1-12 on every piece, both sides of the
     dummy NAP too, and P1-12 → SITE … P1-12 on the ODFs' lines; the CONNECTIONS table keeps the connection's own P1-6.
   (Headless: tests/splice-s37.test.cjs.) */
/* (changed on purpose in Beta 8.2 / 2.46.2, the owner, 1 Jan 2027: "make it more cleanly and intuitively by design removing unnecessary text": the counts of an ODF's port states stand on the buttons of their brush; the headings of its ranges say what is free) */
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
    await S(fr, () => { document.getElementById('toast').hidden = true; }); /* ((stage 38) the page is longer (item 147's choices): Delete's message no longer over the button, as after its few seconds) */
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
    await wait(page, 250); const fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url()));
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
  await S(fr, () => { document.querySelector('#pbody .spares').scrollIntoView({ block: 'center' }); document.getElementById('toast').hidden = true; }); await wait(page, 200);
  await shot(page, 'd5-spares-spliced-computer');
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="off"]'); await wait(page, 400);
  const dlg = await S(fr, () => { const d = document.querySelector('.ddask, dialog[open], .ovl:not([hidden])'); return d ? d.innerText : ''; });
  if (/Live at/.test(dlg)) { await S(fr, () => { const b = [...document.querySelectorAll('button')].find((x) => /Leave them unspliced/.test(x.textContent)); b.click(); }); await wait(page, 400); }
  n = await now(); assert.deepEqual([n.on, n.all, n.off, n.n], [0, 12, 12, 12], 'left unspliced: 12 splices');
  pg = await S(fr, () => document.querySelector('#pbody .spares').innerText);
  assert.match(pg, /12 spare fibers left unspliced \(F13-24\): they end here/); assert.match(pg, /Splice the spares through/);
  await S(fr, () => document.querySelector('#pbody .spares').scrollIntoView({ block: 'center' })); await wait(page, 200);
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

test('decision 5 on a phone: the spares button tapped with a finger, both ways', async () => {
  const { ctx, page, errors, name } = await answeredBefore({ phone: true });
  const fr = await pinned(page, name), CLO = 'cefclo-cefmpl01', n = () => S(fr, (id) => window.UIenc.count(id), CLO);
  await S(fr, (id) => window.UIpanel.openPanel('enc:' + id, { from: 'tap' }), CLO); await wait(page, 500);
  await S(fr, () => { document.querySelector('#pbody .spares').scrollIntoView({ block: 'center' }); document.getElementById('toast').hidden = true; }); await wait(page, 200);
  assert.equal(await n(), 24); await shot(page, 'd5-spares-spliced-phone');
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="off"]', true); await wait(page, 300);
  if (await S(fr, () => !!document.querySelector('[data-askyes]'))) { await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 400); }
  assert.equal(await n(), 12, 'left unspliced');
  await S(fr, () => document.querySelector('#pbody .spares').scrollIntoView({ block: 'center' })); await wait(page, 200); await shot(page, 'd5-spares-unspliced-phone');
  await tap(page, fr, '#pbody .spares [data-cx="spares"][data-v="on"]', true); assert.equal(await n(), 24, 'spliced through again');
  assert.deepEqual(errors, []); await ctx.close();
});

/* ---------- item 139: the ODF's fibers on its ports, several at once ---------- */
/** A drag from the middle of one element to another's in the page's frame (a mouse, or a finger on a phone). */
async function drag(page, ctx, fr, selA, selB, phone) {
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  await fr.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), selA); await wait(page, 150);
  const at = (s) => fr.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, s);
  const a = await at(selA), b = await at(selB), N = 6;
  if (!phone) { await page.mouse.move(fb.x + a.x, fb.y + a.y); await page.mouse.down(); for (let i = 1; i <= N; i++) await page.mouse.move(fb.x + a.x + (b.x - a.x) * i / N, fb.y + a.y + (b.y - a.y) * i / N); await page.mouse.up(); }
  else { const cdp = await ctx.newCDPSession(page), T = (type, i) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: fb.x + a.x + (b.x - a.x) * i / N, y: fb.y + a.y + (b.y - a.y) * i / N }] });
    await T('touchStart', 0); for (let i = 1; i <= N; i++) { await T('touchMove', i); await wait(page, 30); } await T('touchEnd', N); await cdp.detach(); }
  await wait(page, 400);
}
test('item 139: an ODF\'s fibers unterminated and terminated several at once (typed, a drag over the pigtails, Pick several and a buffer\'s box), asked first for this work\'s, Undo each; the counts, the FTP, the single line and the BOQ follow', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer', K = 'd7f1~d7site01~d7tp12';
    await answer(fr); await wait(page, 300);
    await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 400);
    const head = () => S(fr, () => [...document.querySelectorAll('#pbody .wh')].find((e) => /^Terminations/.test(e.textContent)).querySelector('.m').textContent);
    const map = () => S(fr, () => window.UIterm.curMap('d7site01'));
    const ftp = (q) => S(fr, (q2) => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'd7site01' && q2.indexOf(r.port) >= 0).map((r) => r.port + ' ' + r.state), q);
    const sld = () => S(fr, () => window.UIcore.out('sld').prims.filter((q) => q.k === 'tx').map((q) => q.s).filter((t) => /→ SC-PINEWOOD-01/.test(t)));
    const termBoq = async () => (await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber termination')[3];
    const undoN = () => S(fr, () => window.AskPage.state.undo.length);
    const u0 = await undoN(), b0 = await termBoq(), sl0 = await sld();
    assert.equal(await head(), '72 of 72', tag + ': the counts at the top');
    assert.deepEqual(sl0, ['P1-3 → SC-PINEWOOD-01 P1-3', 'P1-3 → SC-PINEWOOD-01 P4-6'], tag + ': the ODFs\' lines (PINEWOOD, RIVERSIDE)');
    /* typed: unterminate F37-72 (said before it is done; Enter) */
    await fr.fill('#tmType', 'unterminate F37-72'); await wait(page, 200);
    assert.equal(await S(fr, () => document.getElementById('tmTypeSay').textContent), 'Will take F37-72 of 72E-0701 off P37-72 (36 free then)');
    await fr.press('#tmType', 'Enter'); await wait(page, 500);
    assert.equal(await head(), '36 of 72 · 36 free (P37-72)', tag);
    assert.deepEqual(await ftp([1, 37, 72]), ['1 PLANNED', '37 UNTERMINATED', '72 UNTERMINATED'], tag + ': the FTP');
    assert.match(await toastTx(fr), /PINEWOOD EXCHANGE: F37-72 of 72E-0701 off P37-72, unterminated \(36 free\)/);
    assert.equal(await undoN(), u0 + 1, tag + ': one step');
    await shot(page, '139-typed-' + tag);
    /* a typed one that does not fit: said in red, not done */
    await fr.fill('#tmType', 'F13-24 → P1-6'); await wait(page, 200);
    assert.deepEqual(await S(fr, () => [document.getElementById('tmTypeSay').textContent, document.getElementById('tmTypeSay').classList.contains('bad'), document.getElementById('tmTypeGo').disabled]), ['Not yet: 12 fibers (F13-24), 6 ports (P1-6)', true, true]);
    await fr.fill('#tmType', ''); await wait(page, 100);
    /* a drag over P1-6: picked; Unterminate asks first (P1-3 this work's): Cancel, then Take them off */
    await drag(page, ctx, fr, '#tmSvg [data-tm="pig"][data-v="1"] .hit', '#tmSvg [data-tm="pig"][data-v="6"] .hit', phone);
    assert.match(await S(fr, () => document.getElementById('tmMsBar').innerText), /^P1-6 · 6 ports picked/, tag + ': picked by a drag');
    assert.equal(await S(fr, () => document.querySelectorAll('#tmSvg .tmd.ms').length), 6, tag + ': lit');
    await S(fr, () => { document.getElementById('toast').hidden = true; }); /* (the last change's words, read above) */
    await shot(page, '139-picked-' + tag);
    await tap(page, fr, '#tmMsBar [data-tm="msoff"]', phone);
    assert.match(await S(fr, () => document.querySelector('.askdlg').innerText), /A fiber of this work[\s\S]*Take F1-6 of 72E-0701 off P1-6\? P1-3 are this work's/);
    await shot(page, '139-ask-' + tag);
    await S(fr, () => document.querySelector('.askdlg [data-ov="close"]').click()); await wait(page, 300);
    assert.equal((await map()).length, 36, tag + ': Cancel: nothing done');
    await tap(page, fr, '#tmMsBar [data-tm="msoff"]', phone); await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 500);
    assert.ok(!(await map()).some((e) => e.p <= 6), tag + ': P1-6 free');
    assert.deepEqual(await ftp([1, 6, 7]), ['1 UNTERMINATED', '6 UNTERMINATED', '7 PLANNED'], tag + ': the FTP');
    assert.deepEqual(await sld(), ['P7-9 → SC-PINEWOOD-01 P1-3', 'P1-3 → SC-PINEWOOD-01 P4-6'], tag + ': the connection goes on F7-9 (P7-9) here');
    assert.match(await toastTx(fr), /F1-6 of 72E-0701 off P1-6, unterminated \(42 free\) · this work's now on P7-9/);
    await S(fr, () => window.UIcore.undo()); await wait(page, 400);
    assert.deepEqual(await sld(), sl0, tag + ': Undo'); assert.equal(await head(), '36 of 72 · 36 free (P37-72)');
    /* Pick several: the Orange buffer's box picks F13-24; on the next free ports (P37-48) */
    await tap(page, fr, '#tmMs [data-tm="ms"]', phone);
    await tap(page, fr, '#tmSvg [data-tm="tsel"][data-v="2"] .hit', phone);
    assert.match(await S(fr, () => document.getElementById('tmMsBar').innerText), /^F13-24 of 72E-0701 · 12 fibers picked/);
    await S(fr, () => { document.getElementById('toast').hidden = true; document.querySelector('#tmSvg [data-tm="tsel"][data-v="2"]').scrollIntoView({ block: 'center' }); }); await wait(page, 200);
    await shot(page, '139-buffer-' + tag);
    await tap(page, fr, '#tmMsBar [data-tm="msput"][data-v="next"]', phone);
    assert.deepEqual((await map()).filter((e) => e.k === K && e.f >= 13 && e.f <= 24).map((e) => e.p), [37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48], tag + ': F13-24 on P37-48');
    assert.equal(await head(), '36 of 72 · 36 free (P13-24, P49-72)', tag);
    /* a tap picks in Pick several; typed back: F13-24 → P13 */
    await tap(page, fr, '#tmMs [data-tm="ms"]', phone);
    await fr.fill('#tmType', 'F13-24 → P13'); await wait(page, 200); await tap(page, fr, '#tmTypeGo', phone);
    assert.deepEqual((await map()).filter((e) => e.k === K && e.f >= 13 && e.f <= 24).map((e) => e.p), [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24], tag + ': back on P13-24');
    /* every fiber off: none terminated (not the app's again); the connection's terminations leave the BOQ */
    await fr.fill('#tmType', 'unterminate F1-72'); await wait(page, 200); await fr.press('#tmType', 'Enter'); await wait(page, 300);
    await S(fr, () => document.querySelector('[data-askyes]').click()); await wait(page, 600);
    assert.equal(await head(), '0 of 72 · 72 free (P1-72)', tag);
    assert.deepEqual(await ftp([1, 72]), ['1 UNTERMINATED', '72 UNTERMINATED']);
    for (let i = 0; i < 20 && (await termBoq()) === b0; i++) await wait(page, 250);
    assert.equal(await termBoq(), b0 - 3, tag + ': the BOQ: 3 terminations less');
    assert.match(await toastTx(fr), /this work's now on no port here/);
    for (let i = 0; i < 12 && (await undoN()) > u0; i++) { await S(fr, () => window.UIcore.undo()); await wait(page, 150); }
    assert.equal(await S(fr, () => (window.AskPage.state.A.term || {}).d7site01 || null), null, tag + ': Undo: as before');
    for (let i = 0; i < 20 && (await termBoq()) !== b0; i++) await wait(page, 250); /* (the app's BOQ: once the page has saved) */
    assert.equal(await termBoq(), b0); assert.equal(await head(), '72 of 72');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 140: the fibers that run end to end named on every piece ---------- */
/** A made-up chain as the app keeps it: SITE EAST (48F ODF) — UG 72C — closure CX-01 — AE 12C — dummy NAP DN-EAST — AE 12C — closure CX-02 — UG 72C — SITE WEST (48F ODF). */
const chainFix = { build() {
  const recs = [], NM = 'DEMO CHAIN TEST', t0 = Date.parse('2026-12-01T08:00:00Z'), iso = (k) => new Date(t0 + k * 60000).toISOString();
  const rec = (id, element, poleId, e, boq, kw) => { const k = recs.length; recs.push(Object.assign({ id, project: NM, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat: 13.1 + (e % 7) / 1e6, lon: 121.9 + e / 108600,
    updated: iso(k), by: 'DEMO SURVEYOR', element, status: 'Proposed', details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [] }, element === 'Site' ? { siteKind: 'Tower' } : {}, kw || {})); };
  rec('x7se', 'Site', 'SITE EAST / XE01', 0); rec('x7seo', 'ODF', 'FDU_001', 6, { odf: '48F', conn: 'UPC' });
  rec('x7p1', 'Pole', 'XP-0001', 60, { clo: '72C', cloSt: 'New' }, { closure: true, closureId: 'CX-01' }); rec('x7p2', 'Pole', 'XP-0002', 120);
  rec('x7p3', 'Pole', 'XP-0003', 180, { napType: 'Dummy NAP', napSt: 'New' }, { nap: true, napId: 'DN-EAST' }); rec('x7p4', 'Pole', 'XP-0004', 240);
  rec('x7p5', 'Pole', 'XP-0005', 300, { clo: '72C', cloSt: 'New' }, { closure: true, closureId: 'CX-02' }); rec('x7sw', 'Site', 'SITE WEST / XW01', 360); rec('x7swo', 'ODF', 'FDU_001', 366, { odf: '48F', conn: 'UPC' });
  const fib = (n, fid, cab, p, cableId) => ({ n, fid, cab, side: 'auto', ex: false, path: p, fromSt: '', toSt: '', cableId, o: 'demo surveyor', t: iso(100 + n) });
  const fibers = [fib(1, 'x7u1', 'CU72', ['x7seo', 'x7p1'], 'U72-001'), fib(2, 'x7a1', 'F12', ['x7p1', 'x7p2', 'x7p3', 'x7p4', 'x7p5'], 'A12-001'), fib(3, 'x7u2', 'CU72', ['x7p5', 'x7swo'], 'U72-002')];
  const links = fibers.flatMap((f) => f.path.slice(1).map((b, i) => [f.path[i], b, f.cab]));
  return { name: NM, recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', startDate: '2026-12-01', site: 'DEMO CHAIN', siteFields: [['Project Name', 'DEMO CHAIN'], ['Site name', 'SITE EAST']],
    notes: 'Made-up chain for the splicing details.', cable: 'F12', links, fibers, linksAt: iso(200) } };
} };
test('item 140: the fibers that run end to end, site to site, are named on every piece of the single line (both sides of the dummy NAP) and on the ODFs\' lines; the CONNECTIONS table keeps the connection\'s own', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, fix: chainFix }), tag = phone ? 'phone' : 'computer';
    await S(fr, () => { const U = window.UIpanel; U.qAct('start', 'x7sw'); U.qAct('to', 'x7se'); U.qAct('toDone'); U.qAct('count', '6'); }); await wait(page, 400);
    const words = () => S(fr, () => window.UIcore.out('sld').prims.filter((q) => q.k === 'tx').map((q) => String(q.s)));
    /* F1-12 terminated on P1-12 at both ODFs; F7-12 spliced straight through at both closures by the page (stage 36's carry-over: cef) */
    const keys = await S(fr, () => { const C = window.UIcore, ST = C.ST, B = ST.ctx.B, at = (a, b) => B.pieces.find((p) => [p.from, p.to].includes(a) && [p.from, p.to].includes(b)).key;
      const K = { u1: at('x7se', 'x7p1'), a1: at('x7p1', 'x7p3'), a2: at('x7p3', 'x7p5'), u2: at('x7p5', 'x7sw') }, seq = Array.from({ length: 12 }, (_, i) => i + 1);
      C.change('test: the chain spliced and terminated', () => { const A = ST.A;
        A.term = Object.assign({}, A.term, { x7se: { mode: 'free', map: seq.map((f) => ({ k: K.u1, f, p: f })) }, x7sw: { mode: 'free', map: seq.map((f) => ({ k: K.u2, f, p: f })) } });
        A.spl = Object.assign({}, A.spl, { x7p1: { joins: seq.map((f) => Object.assign({ a: { k: K.u1, f }, b: { k: K.a1, f }, st: 'planned' }, f > 6 ? { cef: 1 } : {})), cut: [] }, x7p5: { joins: seq.map((f) => Object.assign({ a: { k: K.a2, f }, b: { k: K.u2, f }, st: 'planned' }, f > 6 ? { cef: 1 } : {})), cut: [] } }); });
      return K; }); await wait(page, 500);
    assert.ok(keys.u1 && keys.a1 && keys.a2 && keys.u2, tag + ': four pieces');
    assert.deepEqual(await S(fr, () => window.AskPage.state.ctx.J.conf.map((x) => x.text)), [], tag + ': nothing to see to');
    const w = await words();
    assert.deepEqual(w.filter((x) => /^F\d/.test(x)), ['F1-12', 'F1-12', 'F1-12', 'F1-12', 'F1-12', 'F1-12'], tag + ': F1-12 at both closures and both sides of DN-EAST');
    assert.ok(w.includes('P1-12 → SITE WEST P1-12') && w.includes('P1-12 → SITE EAST P1-12'), tag + ': the ODFs\' lines');
    assert.ok(w.includes('SITE WEST P1-6') && w.includes('SITE EAST P1-6'), tag + ': the CONNECTIONS table: the connection\'s own P1-6');
    const ftp = await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'x7se' && r.port >= 6 && r.port <= 7).map((r) => r.port + ' ' + r.state + ' ' + r.far));
    assert.deepEqual(ftp, ['6 PLANNED SITE WEST P6', '7 SPARE '], tag + ': the FTP: the connection\'s own told apart');
    await S(fr, (ph) => { window.UIpanel.openPanel('fdu:x7p3'); window.UI.setView('sld'); if (ph) window.UI.sheetTo('peek'); window.UIstage.fit(); document.getElementById('toast').hidden = true; }, phone); await wait(page, 700);
    if (phone) for (let i = 0; i < 3; i++) { await S(fr, () => document.querySelector('[data-z="in"]').click()); await wait(page, 250); } /* (the dummy NAP in the middle: near enough to read) */
    await shot(page, '140-sld-' + tag);
    assert.deepEqual(errors, []); await ctx.close();
  }
});
