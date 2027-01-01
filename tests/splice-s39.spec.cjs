/* (stage 39) The splicing details' page, in the app's frame with the app's own host, on the made-up project (tests/splice-fixture.cjs: every
   name, ID, place and number is made up). Run: node --test tests/splice-s39.spec.cjs (SHOTS=<folder>: its screenshots there too)
   - Item 152 (the owner: "AE to UG same cable must be allow to be connected only without a closure"): where an AE cable and a UG cable of one
     kind and size end (144C figure 8 and 144C air-blown UG; conventional AE and UG of one size), Connected first and lit (one cable, no closure:
     it goes on underground), a closure still offered, no dummy NAP; Connected keeps the two RUNs on the plan (each its own type, length, BOQ and
     PMI) joined there, and the page shows one cable through the pole, its length per part (997m AE + 28m UG). 12C AE and 24C UG, a figure 8 and a
     conventional cable: a closure only. (Route's question: tests/route-closure-ask.spec.cjs.)
   - Item 151 (the owner: "add how to delete reservation or to update it or to remove others like active, broken"): an ODF reservation card's
     Remove reservation (Undo brings it back), its site / site ID / project and its Reserved on date changed in place, its ports changed, Join
     as P25-29 (two cards made the same join by themselves), Not live, Not broken, the Clear (vacant) brush, typed "vacant P25-29" /
     "clear P39" / "not broken P5", this work's ports warned first, one Undo step each, the hint line under the grid.
   - Item 149 (the owner: "added a LCP 1:4 ... it does insert on the cable but does not appear on the splicing details"): every NAP box on the
     cable (a pole's LCP 1x4, a Double LCP 2x1:8 on a pole with a closure, a NAP 1x16 pin beside a pole) is its own element on the single line
     and the detailed drawing, its splitters from its type, fed by the next free fiber of the main after this work's other drops (changed on
     its page, with Undo); the FTP, CONNECTIONS and BOQ follow; Remove asks "from the plan too". */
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

const undoN = (fr) => S(fr, () => window.AskPage.state.undo.length);
/** A screenshot with the page's last word (its toast) hidden, sel in sight. */
async function shotQ(page, fr, name, sel) { await S(fr, (q) => { const t = document.getElementById('toast'); if (t) t.hidden = true; const e = q && document.querySelector(q); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await wait(page, 150); await shot(page, name); }

/* ---------- item 152: AE to UG, the same cable ---------- */
test('item 152: an AE and a UG cable of one kind and size: Connected first (one cable on the page, its parts AE and UG, two RUNs on the plan), a closure still offered, no dummy NAP; Undo; cables that differ: a closure only', async () => {
  const acts = (fr) => S(fr, () => [...document.querySelectorAll('#pbody .meetch button')].map((b) => b.querySelector('b').textContent + (b.classList.contains('primary') ? '*' : '')));
  const cnOf = (page) => page.evaluate(() => window.__polecam.fibers().map((f) => `${f.n}:${(f.cn || []).join(',')}`));
  const piece = (fr) => S(fr, () => { const c = window.AskPage.state.model.cables.find((x) => x.fid === 'd7f2' && /d7tp20/.test(x.id)); return c ? { id: c.id, meth: c.meth || '', parts: (c.parts || []).map((q) => q.m + ':' + (q.len > 0)), len: c.length } : null; });
  const sldTx = (fr) => S(fr, () => (window.UIcore.out('sld').prims || []).filter((q) => q.k === 'tx').map((q) => q.s).join(' | '));
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: meetEdit('F144', 'U144') }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 300);
    assert.equal(await typeOf(fr, 'd7tn20'), 'meet', tag);
    assert.match(await sldTx(fr), /SAME CABLE, AE TO UG: CONNECT IT/, tag + ': the note says so');
    await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual(await acts(fr), ['Connected*', 'Closure'], tag + ': Connected first and lit, no dummy NAP');
    assert.match(await S(fr, () => document.getElementById('pbody').innerText), /same cable going from aerial to underground/);
    assert.match(await S(fr, () => document.querySelector('#pbody [data-xf="meetjoin"]').textContent), /it goes on underground/);
    await shotQ(page, fr, '152-meet-ae-ug-' + tag, '#pbody .meetch');
    await tap(page, fr, '#pbody [data-xf="meetjoin"]', phone); await wait(page, 900);
    assert.deepEqual(await runsOf(page), ['1:d7f1:F72:d7odf01>d7odf02', '2:d7f2:F144:d7tp20>d7tn20', '3:d7f3:U144:d7tn20>d7pp20'], tag + ': two RUNs kept on the plan, each its own type');
    assert.deepEqual(await cnOf(page), ['1:', '2:d7tn20', '3:d7tn20'], tag + ': connected at TP-0820');
    assert.match(await toastTx(fr), /One cable at TP-0820 \(no closure\): the AE cable goes on underground/);
    assert.equal(await typeOf(fr, 'd7tn20'), '', tag + ': no meeting on the page');
    const pc = await piece(fr); assert.deepEqual([pc.meth, pc.parts], ['AE/UG', ['AE:true', 'UG:true']], tag + ': one cable, its two parts');
    assert.match(await sldTx(fr), /\d[\d,]*m AE \+ \d[\d,]*m UG/, tag + ': its length per part');
    assert.match(await sldTx(fr), /144C FOC AE\/UG/);
    /* the plan: each part its own (the route check, the riser, the BOQ's cables) */
    assert.deepEqual(await page.evaluate(() => window.__polecam.routeAdvice().filter((a) => /TP-0820: no closure/.test(a.text)).map((a) => a.text)), [], tag + ': no route check there');
    assert.ok((await page.evaluate(() => window.__polecam.risers())).includes('d7tn20'), tag + ': a riser pole');
    await shotQ(page, fr, '152-connected-' + tag, '#pbody');
    await S(fr, () => window.UIcore.undo()); await wait(page, 800);
    assert.deepEqual(await cnOf(page), ['1:', '2:', '3:'], tag + ': Undo');
    assert.equal(await typeOf(fr, 'd7tn20'), 'meet');
    await S(fr, () => window.UIcore.redo()); await wait(page, 800);
    assert.deepEqual(await cnOf(page), ['1:', '2:d7tn20', '3:d7tn20'], tag + ': Redo');
    assert.deepEqual(errors, []); await ctx.close();
  }
  /* the plan's own figures stay each part's (the BOQ, the PMI's loops, the RUNs' cable words): Connected changes none of them */
  { const { ctx, page, fr, errors } = await openPage({ edit: meetEdit('CA24', 'CU24') });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual(await acts(fr), ['Connected*', 'Closure'], 'conventional AE and UG 24C');
    const plan = () => page.evaluate(async () => ({ boq: (await window.__polecam.splice.boq()).filter((r) => !/^Fiber /.test(r[0])), loops: window.__polecam.fibLoops(), runs: window.__polecam.splice.data().runs.map((r) => [r.n, r.cab, r.meth, r.len]) }));
    const was = await plan(); assert.deepEqual(was.runs.slice(1).map((r) => [r[1], r[2]]), [['CA24', 'AE'], ['CU24', 'UG']]);
    await tap(page, fr, '#pbody [data-xf="meetjoin"]', false); await wait(page, 900);
    assert.deepEqual(await plan(), was, 'the BOQ, the PMI\'s loops and each RUN\'s type, AE or UG and length: as before');
    assert.deepEqual(errors, []); await ctx.close(); }
  { const { ctx, page, fr, errors } = await openPage({ edit: meetEdit('F144', 'U144') });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    await S(fr, () => document.querySelector('#pbody [data-xf="meetpclo"]').click()); await wait(page, 900);
    const r = await recOf(page, 'd7tn20'); assert.deepEqual([r.closure, r.boq.cloSt], [true, 'New'], 'a closure when the user wants one');
    assert.equal(await typeOf(fr, 'd7tn20'), 'closure');
    assert.deepEqual(errors, []); await ctx.close(); }
  for (const [c1, c2, what, want] of [['F12', 'CU24', '12C AE and 24C UG', ['Closure*']], ['F24', 'CA24', 'figure 8 and conventional 24C', ['Closure*']], ['CU72', 'CU72', 'the same 72C UG (as 7.46)', ['Connected*', 'Closure']]]) {
    const { ctx, page, fr, errors } = await openPage({ edit: meetEdit(c1, c2) });
    await answer(fr); await wait(page, 300); await S(fr, () => window.UIpanel.openPanel('meet:d7tn20')); await wait(page, 300);
    assert.deepEqual((await acts(fr)).slice(0, want.length), want, what);
    if (what === '12C AE and 24C UG') await shotQ(page, fr, '152-closure-only-computer', '#pbody .meetch');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 151: an ODF's reserved, live and broken ports changed or taken off ---------- */
const PC = (id, q) => `#pbody .ports [data-fdu="port"][data-id="${id}"][data-v="${q}"]`;
test('item 151: a reservation removed (vacant, Undo), its date and its ports changed in place, two side by side joined (Join as P25-29, or by themselves when made the same); Not live, Not broken; the Clear (vacant) chip and typed "vacant P27-29", "clear P39", "not broken P5", "not live P61-62"; this work\'s ports asked first; one step each; said under the grid', async () => {
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone }), tag = phone ? 'phone' : 'computer', id = 'd7site01';
    await answer(fr); await wait(page, 300);
    await S(fr, (i) => window.UIpanel.openPanel('fdu:' + i), id); await wait(page, 400);
    const pst = () => S(fr, (i) => Object.entries(((window.AskPage.state.A.term || {})[i] || {}).pst || {}).map(([p, v]) => p + v[0]).join(' '), id);
    const pn = () => S(fr, (i) => ((window.AskPage.state.A.term || {})[i] || {}).pn || {}, id);
    const live = () => S(fr, (i) => window.AskPage.state.A.live[i], id);
    const rows = () => S(fr, () => [...document.querySelectorAll('#pbody .pnr')].map((r) => r.getAttribute('data-pnr') + ' ' + [...r.querySelectorAll('.chip')].map((b) => b.textContent).join('|')));
    const say = () => S(fr, () => document.getElementById('pmSay').textContent);
    const D0 = await S(fr, () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
    /* made with the page's own calls: P25-28 and P29 reserved (one site ID and project, two sites), P39 reserved, P5 broken, P61-64 live */
    await S(fr, (i) => { const P = window.UIpanel, T = window.UIterm;
      P.paintMany(i, [25, 26, 27, 28], 'reserve'); T.pnSet(i, [25, 26, 27, 28], 'site', 'NORTH TOWER'); T.pnSet(i, [25, 26, 27, 28], 'siteId', 'PLA-0025'); T.pnSet(i, [25, 26, 27, 28], 'project', 'SAMPLE FIBER PROJECT');
      P.paintMany(i, [29], 'reserve'); T.pnSet(i, [29], 'site', 'SOUTH TOWER'); T.pnSet(i, [29], 'siteId', 'PLA-0025'); T.pnSet(i, [29], 'project', 'SAMPLE FIBER PROJECT');
      P.paintMany(i, [39], 'reserve'); T.pnSet(i, [39], 'site', 'EAST HUT'); P.paintMany(i, [5], 'broken'); T.pnSet(i, [5], 'm', '120'); P.paintMany(i, [61, 62, 63, 64], 'live'); window.AskPage.state.pnFocus = null; window.UIpanel.renderPanel(); }, id);
    await wait(page, 400);
    assert.equal(await pst(), '5b 25r 26r 27r 28r 29r 39r', tag); assert.equal(await live(), '61-64', tag);
    /* said under the grid; each card its own way off; P29 beside P25-28: Join as P25-29; the live run a row with Not live */
    assert.match(await S(fr, () => [...document.querySelectorAll('#pbody .wh')].map((e) => e.textContent).join(' ')), /A reserved, live or broken port: tap it to change it, or use its row under the ports\./, tag); /* (beta 8.2: behind the (i) beside Ports) */
    assert.deepEqual(await rows(), ['5 Not broken', '25-28 Change|Remove reservation', '29 Change|Join as P25-29|Remove reservation', '39 Change|Remove reservation'], tag);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody [data-lvr]')].map((r) => r.getAttribute('data-lvr') + ' ' + r.textContent)), ['61-64 P61-64LiveNot live'], tag);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .pnr .pk')].map((e) => e.tagName + ' ' + e.textContent)), ['BUTTON P5', 'BUTTON P25-28', 'BUTTON P29', 'BUTTON P39'], tag + ': its ports a tap away');
    await shotQ(page, fr, '151-odf-cards-' + tag, '#pbody .ports');
    /* P29's site typed the same as P25-28's (all its details then the same): one row by themselves */
    let u0 = await undoN(fr);
    await fr.fill('#pbody .pnr[data-pnr="29"] [data-pn="site"]', 'NORTH TOWER'); await fr.press('#pbody .pnr[data-pnr="29"] [data-pn="site"]', 'Enter'); await wait(page, 300);
    assert.deepEqual((await rows()).slice(1, 3), ['25-29 Change|Remove reservation', '39 Change|Remove reservation'], tag + ': joined by themselves');
    assert.equal(await undoN(fr), u0 + 1, tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    assert.deepEqual((await rows()).slice(1, 3), ['25-28 Change|Remove reservation', '29 Change|Join as P25-29|Remove reservation'], tag + ': Undo');
    /* P25-28's date changed: Change, a date box in its place, another day picked (one step), its words again */
    u0 = await undoN(fr);
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="date:25-28"]', phone);
    assert.equal(await S(fr, () => { const e = document.activeElement; return e && e.getAttribute('data-pn') === 'date' && e.closest('[data-pnr]').getAttribute('data-pnr') + ' ' + e.value; }), '25-28 ' + D0, tag + ': a date box, its day in it');
    await shotQ(page, fr, '151-odf-date-' + tag, '#pbody .pnr[data-pnr="25-28"]');
    await fr.fill('#pbody .pnr[data-pnr="25-28"] [data-pn="date"]', '2026-11-30'); await wait(page, 400);
    const P1 = await pn(); assert.deepEqual([25, 26, 27, 28, 29].map((q) => P1[q].date), ['2026-11-30', '2026-11-30', '2026-11-30', '2026-11-30', D0], tag + ': its date');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.deepEqual(await S(fr, () => [document.querySelectorAll('#pbody [data-pn="date"]').length, document.querySelector('#pbody .pnr[data-pnr="25-28"] .dtv').textContent]), [0, 'Reserved on 2026-11-30'], tag + ': its words again');
    assert.match(await toastTx(fr), /P25-28, reserve date: 2026-11-30/, tag);
    /* Join as P25-29: P29 takes P25-28's details (one step); Undo splits them again */
    u0 = await undoN(fr);
    await tap(page, fr, '#pbody [data-el="pnjoin"][data-v="25-28"]', phone);
    assert.deepEqual((await rows()).slice(1, 3), ['25-29 Change|Remove reservation', '39 Change|Remove reservation'], tag);
    assert.deepEqual((await pn())[29], { site: 'NORTH TOWER', siteId: 'PLA-0025', project: 'SAMPLE FIBER PROJECT', date: '2026-11-30' }, tag + ': its details');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.match(await toastTx(fr), /PINEWOOD EXCHANGE P25-29: one reservation now \(P29 takes P25-28's details\) · Undo splits them again/, tag);
    await shotQ(page, fr, '151-odf-joined-' + tag, '#pbody .pnr[data-pnr="25-29"]');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    assert.equal((await pn())[29].site, 'SOUTH TOWER', tag + ': Undo'); await S(fr, () => window.UIcore.redo()); await wait(page, 300); assert.equal((await pn())[29].site, 'NORTH TOWER', tag + ': Redo');
    /* its ports typed in place: P25-31 (P30-31 added with its details), then P27-31 (P25-26 back to vacant); one step each */
    u0 = await undoN(fr);
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:25-29"]', phone);
    assert.equal(await S(fr, () => { const e = document.activeElement; return e && e.hasAttribute('data-pnrg') ? e.value : ''; }), 'P25-29', tag + ': a box in its place');
    await fr.fill('#pbody .pnr[data-pnr="25-29"] input[data-pnrg]', 'P25-31'); await shotQ(page, fr, '151-odf-range-' + tag, '#pbody .pnr[data-pnr="25-29"]');
    await fr.press('#pbody .pnr[data-pnr="25-29"] input[data-pnrg]', 'Enter'); await wait(page, 400);
    assert.equal(await pst(), '5b 25r 26r 27r 28r 29r 30r 31r 39r', tag); assert.deepEqual((await pn())[31], (await pn())[25], tag + ': with its details');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step'); assert.match(await toastTx(fr), /P25-31 reserved now \(P30-31 added, with its details\)/, tag);
    assert.equal(await S(fr, () => document.querySelectorAll('#pbody input[data-pnrg]').length), 0, tag + ': its words again');
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:25-31"]', phone);
    await fr.fill('#pbody .pnr[data-pnr="25-31"] input[data-pnrg]', '27-31'); await fr.press('#pbody .pnr[data-pnr="25-31"] input[data-pnrg]', 'Enter'); await wait(page, 400);
    assert.equal(await pst(), '5b 27r 28r 29r 30r 31r 39r', tag); assert.equal((await pn())[25], undefined, tag); assert.match(await toastTx(fr), /P27-31 reserved now · P25-26 back to vacant/, tag);
    assert.equal(await undoN(fr), u0 + 2, tag);
    /* left as it was: nothing changed; past the ODF's ports: said, not changed */
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:27-31"]', phone); await fr.press('#pbody .pnr[data-pnr="27-31"] input[data-pnrg]', 'Enter'); await wait(page, 300);
    assert.equal(await undoN(fr), u0 + 2, tag + ': unchanged'); assert.equal(await S(fr, () => document.querySelectorAll('#pbody input[data-pnrg]').length), 0, tag);
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:27-31"]', phone); await fr.fill('#pbody .pnr[data-pnr="27-31"] input[data-pnrg]', 'P27-80'); await fr.press('#pbody .pnr[data-pnr="27-31"] input[data-pnrg]', 'Enter'); await wait(page, 300);
    assert.equal(await undoN(fr), u0 + 2, tag); assert.match(await toastTx(fr), /Not changed: PINEWOOD EXCHANGE has 72 ports \(no P73-80\)/, tag);
    /* this work's ports asked first: P5's card typed P3-5 (P3 this work's): Cancel, nothing; then yes, one step */
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:5"]', phone); await fr.fill('#pbody .pnr[data-pnr="5"] input[data-pnrg]', 'P3-5'); await fr.press('#pbody .pnr[data-pnr="5"] input[data-pnrg]', 'Enter'); await wait(page, 400);
    let q = await askBox(fr); assert.equal(q && q.title, 'Ports of this work', tag); assert.match(q.text, /^Make P3-4 broken\? P3 is this work's/, tag);
    await tap(page, fr, '.askdlg [data-ov="close"]', phone); await wait(page, 300);
    assert.equal(await undoN(fr), u0 + 2, tag + ': Cancel: not done'); assert.match(await pst(), /^5b 27r/, tag);
    await tap(page, fr, '#pbody [data-el="pnedit"][data-v="rg:5"]', phone); await fr.fill('#pbody .pnr[data-pnr="5"] input[data-pnrg]', 'P3-5'); await fr.press('#pbody .pnr[data-pnr="5"] input[data-pnrg]', 'Enter'); await wait(page, 400);
    await tap(page, fr, '.askdlg [data-askyes]', phone);
    assert.match(await pst(), /^3b 4b 5b 27r/, tag); assert.equal(await undoN(fr), u0 + 3, tag + ': one step'); assert.deepEqual((await pn())[3], { m: 120 }, tag + ': its details');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.match(await pst(), /^5b 27r/, tag + ': Undo');
    /* Remove reservation: P39 vacant, its details gone (one step); Undo brings it back */
    u0 = await undoN(fr);
    await tap(page, fr, '#pbody [data-el="pnoff"][data-v="39"]', phone);
    assert.doesNotMatch(await pst(), /39/, tag); assert.equal((await pn())[39], undefined, tag); assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.match(await toastTx(fr), /PINEWOOD EXCHANGE: P39 reservation removed: vacant · the details of P39 dropped \(Undo brings them back\)/, tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal((await pn())[39].site, 'EAST HUT', tag + ': Undo');
    /* Not broken (repaired): P5 vacant; Not live: P61-64 vacant; one step each, Undo */
    await tap(page, fr, '#pbody [data-el="pnoff"][data-v="5"]', phone);
    assert.match(await pst(), /^27r/, tag); assert.match(await toastTx(fr), /P5 not broken \(repaired\): vacant/, tag); assert.equal(await undoN(fr), u0 + 1, tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.match(await pst(), /^5b/, tag);
    await tap(page, fr, '#pbody [data-el="liveoff"][data-v="61-64"]', phone);
    assert.equal(await live(), '', tag); assert.match(await toastTx(fr), /P61-64 not live/, tag); assert.equal(await undoN(fr), u0 + 1, tag);
    assert.equal(await S(fr, () => document.querySelectorAll('#pbody [data-lvr]').length), 0, tag + ': its row gone');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300); assert.equal(await live(), '61-64', tag + ': Undo');
    /* typed: "not broken P25" said, not done; "vacant P27-29", "clear P39", "not broken P5", "not live P61-62": one step each */
    await fr.fill('#pmType', 'not broken P27'); await wait(page, 150);
    assert.equal(await say(), 'Not yet: P27 is not broken', tag); assert.equal(await S(fr, () => document.getElementById('pmGo').disabled), true, tag);
    for (const [t, w, re] of [['vacant P27-29', 'Will mark P27-29 vacant', /^5b 30r 31r 39r$/], ['clear P39', 'Will mark P39 vacant', /^5b 30r 31r$/], ['not broken P5', 'Will make P5 not broken: vacant', /^30r 31r$/]]) {
      u0 = await undoN(fr); await fr.fill('#pmType', t); await wait(page, 150); assert.equal(await say(), w, tag + ': ' + t);
      await fr.press('#pmType', 'Enter'); await wait(page, 400); assert.match(await pst(), re, tag + ': ' + t); assert.equal(await undoN(fr), u0 + 1, tag + ': ' + t + ': one step');
    }
    await fr.fill('#pmType', 'not live P61-62'); await wait(page, 150); assert.equal(await say(), 'Will make P61-62 not live: vacant', tag);
    await fr.press('#pmType', 'Enter'); await wait(page, 400); assert.equal(await live(), '63-64', tag);
    /* Pick several, then Clear (vacant): P30, P31 and P63 vacant, one step */
    await tap(page, fr, '#pmMs [data-el="pms"]', phone);
    for (const p of [30, 31, 63]) await tap(page, fr, PC(id, p), phone);
    assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pmBar [data-el="pmset"]')].map((b) => b.textContent)), ['Live', 'Reserve', 'Broken', 'Clear (vacant)'], tag);
    await shotQ(page, fr, '151-odf-clear-' + tag, '#pmBar');
    u0 = await undoN(fr); await tap(page, fr, '#pmBar [data-el="pmset"][data-v="vacant"]', phone);
    assert.equal(await pst(), '', tag); assert.equal(await live(), '64', tag); assert.equal(await undoN(fr), u0 + 1, tag + ': one step');
    assert.deepEqual(errors, []); await ctx.close();
  }
});

/* ---------- item 149: every NAP box on the cable on the splicing details ---------- */
/** An LCP 1x4 on TP-0805 (the pole's own NAP), a NAP 1x16 pin on PP-0010 (a NAP record standing on its pole) and a Double LCP 2x1:8 on CL-0820's
    pole (a closure and a NAP on one pole): all made up, on RUN 2 (the new 24C). */
function napEdit(b) {
  const r = (id) => b.recs.find((x) => x.id === id);
  Object.assign(r('d7tn05'), { nap: true, napId: 'LCP-0001' }); Object.assign(r('d7tn05').boq, { napType: 'LCP 1x4', napSt: 'New' });
  Object.assign(r('d7tn20'), { nap: true, napId: 'DLCP-0003' }); Object.assign(r('d7tn20').boq, { napType: 'Double LCP 2x1:8', napSt: 'New' });
  const q = r('d7pp10'); b.recs.push(Object.assign(JSON.parse(JSON.stringify(q)), { id: 'd7nap02', element: 'NAP', poleId: 'NAP-0002', napId: 'NAP-0002', status: 'New', poleType: '', lat: q.lat + 0.00003, created: q.created.replace('Z', '1Z'),
    boq: { napType: 'NAP 1x16', napSt: 'New' } }));
}
let BOQ0 = 0;
test('item 149: an LCP 1x4, a NAP 1x16 (its pin on its pole) and a Double LCP 2x1:8 (on a closure\'s pole) on the cable: each on the single line and the detailed drawing with its splitters, the next free fiber of the main dropped to each (changed on its page, Undo), the FTP, CONNECTIONS and the BOQ follow; removed from the plan too or from the splicing only', async () => {
  { const { ctx, page, fr } = await openPage(); await answer(fr); await wait(page, 500); BOQ0 = ((await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice') || [])[3]; await ctx.close(); } /* (the same work with no NAP box) */
  for (const phone of [false, true]) {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: napEdit }), tag = phone ? 'phone' : 'computer';
    await answer(fr); await wait(page, 500);
    /* (stage 40, item 153: an LCP before it feeds a NAP box by default; here the NAP 1x16 takes its own fiber of the main, as stage 39 drew it) */
    await S(fr, () => window.UIpanel.napFrom('d7pp10~nap', 'home')); await wait(page, 500);
    const words = (v) => S(fr, (w) => (window.UIcore.out(w).prims || []).filter((q) => q.k === 'tx').map((q) => String(q.s)), v);
    const lcpIn = () => S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'd7tn05~nap').map((r) => 'F' + r.fiber).join());
    const types = await S(fr, () => ['d7tn05~nap', 'd7pp10~nap', 'd7tn20~nap', 'd7tn20'].map((i) => i + ':' + window.UIcore.ptType(i)));
    assert.deepEqual(types, ['d7tn05~nap:nap', 'd7pp10~nap:nap', 'd7tn20~nap:nap', 'd7tn20:closure'], tag + ': each box its own point; CL-0820 and the Double LCP both on its pole');
    let sld = await words('sld');
    /* ((stage 40, item 154) a box's words: its ID and its pole only; its kind in the legend) */
    for (const w of ['LCP-0001', 'DLCP-0003', 'NAP-0002', 'POLE: TP-0805', 'POLE: PP-0010', 'PROPOSED LCP 1X4', 'PROPOSED DOUBLE LCP 2X1:8', 'PROPOSED NAP 1X16'])
      assert.ok(sld.includes(w), tag + ': on the single line: ' + w + ' · ' + sld.filter((x) => /SPLIT|NAP|LCP/.test(x)).join(' / '));
    assert.ok(sld.some((w) => /CL-0820/.test(w)), tag + ': the closure too');
    const det = await S(fr, () => { window.UI.setView('det'); return (window.UIcore.out('det').prims || []).filter((q) => q.k === 'tx').map((q) => String(q.s)); });
    for (const w of ['1:4', '1:8', '1:16', 'LCP-0001', 'F7']) assert.ok(det.includes(w), tag + ': on the detailed drawing: ' + w); /* ((stage 40, item 153) each splitter a wedge with its ratio, its fiber at its point) */
    await S(fr, () => window.UI.setView('sld'));
    /* the main passes each box on its own fibers (the work's F1-6 through, no splice there); each box the next free fiber after them (F7, F8-9, F10); the FTP, CONNECTIONS and the BOQ */
    const legs = await S(fr, () => window.AskPage.state.ctx.J.conns.map((c) => c.start + '>' + c.end + ' ' + c.pieces.map((q) => window.UIcore.SP.fmtRanges(q.list, 'F')).join(' ')));
    assert.ok(legs.includes('d7pp20>d7site01 F1-3 F1-3 F1-3 F1-3 F1-3 F1-3 F1-3'), tag + ': the work through the boxes: ' + legs.join(' / '));
    assert.ok(legs.some((l) => /^d7tn05~nap>d7site02 F7 F\d+$/.test(l)) && legs.some((l) => /^d7tn20~nap>d7site02 F8-9 F8-9 F8-9 F\d+-\d+$/.test(l)) && legs.some((l) => /^d7pp10~nap>d7site02 F10 F10 F10 F10 F\d+$/.test(l)), tag + ': each box a fiber of its own, the next free: ' + legs.join(' / '));
    const ftp = await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => /~nap$/.test(r.at)).map((r) => r.fdu + ' ' + r.port + ' F' + r.fiber + ' ' + r.far));
    assert.deepEqual(ftp.map((x) => x.replace(/ (P\d+|\(PORT TBF\))$/, ' P#')), ['LCP-0001 1 F7 RIVERSIDE EXCH. P#', 'DLCP-0003 1 F8 RIVERSIDE EXCH. P#', 'DLCP-0003 2 F9 RIVERSIDE EXCH. P#', 'NAP-0002 1 F10 RIVERSIDE EXCH. P#'], tag + ': the FTP: ' + ftp.join(' / '));
    assert.ok(sld.includes('NAP-0002 S1 IN') && sld.includes('DLCP-0003 S1-2 IN'), tag + ': the CONNECTIONS');
    const spl = ((await page.evaluate(() => window.__polecam.splice.boq())).find((r) => r[0] === 'Fiber splice') || [])[3];
    assert.equal(spl, BOQ0 + 8, tag + ': the BOQ: a splice for each splitter\'s fiber (4), and 4 more at CL-0720 (the tap of the main)');
    await shot(page, '149-sld-' + tag);
    /* its page: its splitter, the fiber dropped to it, its outputs */
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.pageOf('d7tn05~nap'))); await wait(page, 400);
    const pg = await S(fr, () => document.getElementById('pbody').innerText.replace(/\s+/g, ' '));
    assert.match(pg, /Splicing LCP-0001 new LCP/, tag); assert.match(pg, /new LCP 1x4 · splitter 1:4 · on TP-0805/, tag);
    assert.match(pg, /Splitter 1:4 In: F7 of 24C new[^·]*( · from RIVERSIDE EXCHANGE P\d+)? Out: P1-P4 \(4 ports\)/, tag);
    await shotQ(page, fr, '149-nap-page-' + tag, '#napFib');
    /* another fiber typed: F9 (one step), on the drawing; The app's choice: back */
    let u0 = await undoN(fr);
    await fr.fill('#napFib', '9'); await fr.press('#napFib', 'Tab'); await wait(page, 500);
    assert.equal(await lcpIn(), 'F9', tag + ': F9 dropped');
    assert.equal(await undoN(fr), u0 + 1, tag + ': one step'); assert.match(await toastTx(fr), /LCP-0001: F9 of the main dropped to it · Undo takes it back/, tag);
    await S(fr, () => window.UIcore.undo()); await wait(page, 400); assert.equal(await lcpIn(), 'F7', tag + ': Undo');
    /* removed from the plan too: the pole's NAP off (its record); the main goes on through its pole; Undo: back */
    u0 = await undoN(fr);
    await tap(page, fr, '#pbody [data-xf="napdel"]', phone);
    const q = await askBox(fr); assert.equal(q.title, 'Remove LCP-0001 from the plan too?', tag); assert.match(q.text, /the pole's NAP off/, tag);
    assert.deepEqual(q.acts.filter((t) => /Remove|Only/.test(t)), ['Only from the splicing', 'Remove from the plan'].filter((t) => q.acts.includes(t)), tag);
    await tap(page, fr, '.askdlg [data-askyes]', phone); await wait(page, 900);
    assert.equal((await recOf(page, 'd7tn05')).nap, false, tag + ': off on the plan');
    assert.equal(await S(fr, () => window.UIcore.ptType('d7tn05~nap')), '', tag + ': gone here');
    await S(fr, () => window.UIcore.undo()); await wait(page, 900);
    assert.equal((await recOf(page, 'd7tn05')).nap, true, tag + ': Undo: back on the plan'); assert.equal(await S(fr, () => window.UIcore.ptType('d7tn05~nap')), 'nap', tag);
    /* the pin's NAP 1x16 from the splicing only: left out here (Bring back), its record kept */
    await S(fr, () => window.UIpanel.openPanel(window.UIcore.pageOf('d7pp10~nap'))); await wait(page, 400);
    await tap(page, fr, '#pbody [data-xf="napdel"]', phone); await tap(page, fr, '.askdlg [data-askalt]', phone); await wait(page, 600);
    assert.equal(await S(fr, () => window.UIcore.ptType('d7pp10~nap')), '', tag + ': left out here'); assert.ok(await recOf(page, 'd7nap02'), tag + ': its record kept');
    await S(fr, () => window.UIcore.undo()); await wait(page, 500); assert.equal(await S(fr, () => window.UIcore.ptType('d7pp10~nap')), 'nap', tag + ': Undo');
    assert.deepEqual(errors, []); await ctx.close();
  }
});
