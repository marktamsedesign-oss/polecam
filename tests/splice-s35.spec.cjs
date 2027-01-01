/* (stage 35) The splicing details' page, in the app's frame with the app's own host, on a made-up project (tests/splice-fixture.cjs: every
   name, ID, place and number is made up). Run: node --test tests/splice-s35.spec.cjs
   - Item 126 (the owner: "i am unable to adjust ports as needed by the user.. it does not change or reflect the ports selected to change"): an
     ODF placed on the page (Add › ODF), with and without a cable: Size ▾ 24 then 144 changes its heading, its grid and its pigtails (before:
     it kept 48, the size picked went to D.odf, which the canvas's own records never read; with no cable it showed 12, the engine's guess for
     a site with no cable, not its ODF's 48); the Reserve, Broken and Vacant brushes on its ports,
     with a mouse and with a finger (phone), each tap answered in words; a size smaller than the ports in use: taken, and said which ports are
     past it. The same on the survey's ODF (its record, through the app) and on a dummy NAP.
   - Item 120 (the owner: "reserve date will be automatically capture on the background. no user can edit it"): a port set reserve (the grid,
     a row of the grid, the Terminations' buttons) gets the device's date, shown as words; kept when its site or project is typed; vacant
     then reserve again: that day; an older reserve with a typed date keeps it, one with none says "Not recorded" (none made up).
   - Item 125 (the owner: "add on the cable details inside the splicing the AE if aerial FOC and UG for the underground"): the app sends each
     cable's AE or UG (its cable type; an existing one of no known type: its spans', AE/UG for both); the single line, the cable's page and
     the cables list say it; a cable placed by hand: chosen on its page (Aerial or underground), Not known prints nothing; typed words kept. */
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
  const b = F.build(); if (o.edit) o.edit(b);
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
/** Add › ODF on the page (a new site, SITE 1), and with o.cable a cable from it to a closure placed on the survey's cable (as the owner did). */
async function placeSite(page, fr, o) {
  await S(fr, () => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  const site = await S(fr, () => { window.UIenc.placeStart('site'); const id = window.UIenc.placeTap(null, [200, 200], { quiet: true }); window.UI.closeOverlay(); return id; });
  if (o && o.cable) {
    const pk = await S(fr, () => window.AskPage.state.ctx.B.pieces.filter((p) => p.fid === 'd7f2')[0].key);
    const c1 = await S(fr, (k) => { window.UIenc.placeStart('clo'); const id = window.UIenc.placeTap('cab:' + k, null, { quiet: true }); window.UI.closeOverlay(); return id; }, pk);
    await S(fr, ([x, y]) => { window.UIenc.placeStart('cab'); window.UIenc.placeTap('sym:' + x); window.UIenc.placeTap('sym:' + y); window.UIenc.placeTap('sym:' + y); }, [site, c1]); await wait(page, 300);
    await S(fr, () => window.UI.closeOverlay()); await wait(page, 300);
    assert.equal(await S(fr, () => window.AskPage.state.A.canvas.runs.length), 1, 'its cable');
  }
  return site;
}
/** An ODF's page as the user sees it: its heading, its grid's ports, its tally, the ports the page counts, its port states. */
const odfNow = (fr, id) => S(fr, (id) => ({ sub: (document.querySelector('#pbody .ehd .es') || {}).textContent || '', grid: document.querySelectorAll(`#pbody [data-fdu="port"][data-id="${id}"]`).length,
  tally: [...document.querySelectorAll('#pbody [data-el="brush"]')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()).join(' · ') + ' ', /* (beta 8.2, the owner: "removing unnecessary text": how many of each stands on its own button) */ ports: (window.AskPage.state.ctx.B.ptBy[id] || {}).ports,
  pst: ((window.AskPage.state.A.term || {})[id] || {}).pst || {}, toast: (document.getElementById('toast') || {}).textContent || '' }), id);
const pickSize = async (page, fr, n, phone) => { if (await S(fr, () => !document.querySelector('#detCard.open'))) await tap(page, fr, '#pbody .dsum', phone); await tap(page, fr, '#pbody [data-dd="ODF size"] .ddbtn', phone); await tap(page, fr, `.ddlist:not([hidden]) [role="option"][data-v="${n}"]`, phone); };

for (const phone of [false, true]) for (const cable of [false, true]) {
  test(`item 126: an ODF placed on the page (Add › ODF${cable ? ', a cable on it' : ', no cable'}), ${phone ? 'a phone\'s taps' : 'a mouse'}: Size ▾ 24 and 144 change its page; the Reserve, Broken and Vacant brushes change its ports, each tap said; a smaller size than the ports in use said`, async () => {
    const { ctx, page, fr, errors } = await openPage({ phone });
    await answer(fr); await wait(page, 300);
    const id = await placeSite(page, fr, { cable });
    await S(fr, (id) => window.UIpanel.openPanel('fdu:' + id), id); await wait(page, 400);
    let o = await odfNow(fr, id);
    assert.equal(o.ports, 48); assert.equal(o.grid, 48, JSON.stringify(o)); assert.match(o.sub, /48 ports/);
    await pickSize(page, fr, 24, phone); o = await odfNow(fr, id);
    assert.deepEqual([o.ports, o.grid, /24 ports/.test(o.sub)], [24, 24, true], 'Size ▾ 24: its heading and grid (it kept 48 before): ' + JSON.stringify(o));
    assert.equal(await S(fr, (id) => window.AskPage.state.D.odf[id + 'o'], id), 24, 'kept with the splicing');
    await pickSize(page, fr, 144, phone); o = await odfNow(fr, id);
    assert.deepEqual([o.ports, o.grid], [144, 144], 'Size ▾ 144');
    // the brushes: Reserve (the first one for a new ODF), Broken, Vacant; each tap answered in words
    assert.equal(await S(fr, () => document.querySelector('#pbody [data-el="brush"][aria-pressed="true"]').getAttribute('data-v')), 'reserve');
    await tap(page, fr, `#pbody [data-fdu="port"][data-id="${id}"][data-v="14"]`, phone); o = await odfNow(fr, id);
    assert.deepEqual(o.pst, { 14: 'reserve' }); assert.match(o.toast, /P14 reserve/); assert.match(o.tally, /Reserve 1 /);
    await tap(page, fr, `#pbody [data-fdu="port"][data-id="${id}"][data-v="2"]`, phone); o = await odfNow(fr, id);
    assert.deepEqual(o.pst, { 2: 'reserve', 14: 'reserve' }); assert.match(o.toast, /P2 reserve/, 'said again (not once a visit)');
    await tap(page, fr, '#pbody [data-el="brush"][data-v="broken"]', phone); await tap(page, fr, `#pbody [data-fdu="port"][data-id="${id}"][data-v="3"]`, phone); o = await odfNow(fr, id);
    assert.deepEqual(o.pst, { 2: 'reserve', 3: 'broken', 14: 'reserve' }); assert.match(o.toast, /P3 broken/);
    await tap(page, fr, '#pbody [data-el="brush"][data-v="vacant"]', phone); await tap(page, fr, `#pbody [data-fdu="port"][data-id="${id}"][data-v="14"]`, phone); o = await odfNow(fr, id);
    assert.deepEqual(o.pst, { 2: 'reserve', 3: 'broken' }); assert.match(o.toast, /P14 vacant/);
    assert.ok(await S(fr, (id) => document.querySelector(`#pbody [data-fdu="port"][data-id="${id}"][data-v="2"]`).classList.contains('res') && document.querySelector(`#pbody [data-fdu="port"][data-id="${id}"][data-v="3"]`).classList.contains('brk'), id), 'shown on the grid');
    // a size smaller than the ports in use: taken, and said
    await tap(page, fr, '#pbody [data-el="brush"][data-v="reserve"]', phone); await tap(page, fr, `#pbody [data-fdu="port"][data-id="${id}"][data-v="40"]`, phone);
    await pickSize(page, fr, 24, phone); o = await odfNow(fr, id);
    assert.equal(o.ports, 24); assert.match(o.toast, /24 ports · P40 \(reserve\) is past port 24: left out until it is larger/, o.toast);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test('item 126: the survey\'s ODF (its record, through the app) and a dummy NAP: the size and the brushes take', async () => {
  const { ctx, page, fr, errors } = await openPage({ edit: (b) => { const r = b.recs.find((x) => x.id === 'd7site02'); if (r) r.status = 'New'; } });
  await answer(fr); await wait(page, 300);
  // a new ODF of the survey: its size goes to its record (the app's), its ports follow
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site02')); await wait(page, 400);
  const r0 = await odfNow(fr, 'd7site02');
  const rid = await S(fr, () => window.AskPage.state.ctx.B.ptBy.d7site02.odf);
  const can = await S(fr, (rid) => !!document.querySelector('#pbody [data-dd="ODF size"]') || !!window.UIcore.appRec(rid), rid);
  if (await S(fr, () => !!document.querySelector('#pbody [data-dd="ODF size"]') || !!document.querySelector('#pbody .dsum'))) {
    await pickSize(page, fr, r0.ports === 24 ? 72 : 24, false); await wait(page, 600);
    const r1 = await odfNow(fr, 'd7site02'); assert.equal(r1.ports, r0.ports === 24 ? 72 : 24, 'its size: ' + JSON.stringify([r0, r1, can]));
  }
  await tap(page, fr, '#pbody [data-el="brush"][data-v="reserve"]'); await tap(page, fr, '#pbody [data-fdu="port"][data-id="d7site02"][data-v="20"]');
  assert.deepEqual((await odfNow(fr, 'd7site02')).pst, { 20: 'reserve' });
  // the dummy NAP: its pigtails' ports
  await S(fr, () => window.UIpanel.openPanel('fdu:d7pp20')); await wait(page, 400);
  const n0 = await odfNow(fr, 'd7pp20'); assert.ok(n0.grid >= 2, 'its ports: ' + JSON.stringify(n0));
  const last = n0.grid;
  await tap(page, fr, '#pbody [data-el="brush"][data-v="broken"]'); await tap(page, fr, `#pbody [data-fdu="port"][data-id="d7pp20"][data-v="${last}"]`);
  const n1 = await odfNow(fr, 'd7pp20'); assert.equal(n1.pst[last], 'broken', JSON.stringify(n1)); assert.match(n1.toast, new RegExp('P' + last + ' broken'));
  await tap(page, fr, '#pbody [data-el="brush"][data-v="vacant"]'); await tap(page, fr, `#pbody [data-fdu="port"][data-id="d7pp20"][data-v="${last}"]`);
  assert.deepEqual((await odfNow(fr, 'd7pp20')).pst, {});
  assert.deepEqual(errors, []);
  await ctx.close();
});

const today = (fr) => S(fr, () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); });
const pnOf = (fr, id) => S(fr, (id) => ((window.AskPage.state.A.term || {})[id] || {}).pn || {}, id);

test('item 120: the reserve date set by the page when a port is reserved (the grid, a row, the Terminations\' buttons), shown as words, kept when its details are typed; vacant then reserve again: that day; an older one kept, or "Not recorded"', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  const D0 = await today(fr);
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 400);
  // the grid: a port
  await tap(page, fr, '#pbody [data-el="brush"][data-v="reserve"]'); await tap(page, fr, '#pbody [data-fdu="port"][data-id="d7site01"][data-v="40"]');
  assert.deepEqual((await pnOf(fr, 'd7site01'))[40], { date: D0 }, 'the grid');
  assert.deepEqual(await S(fr, () => [...document.querySelectorAll('#pbody .pnr[data-pnr="40"] .dtv')].map((e) => e.textContent)), ['Reserved on ' + D0], 'as words');
  assert.equal(await S(fr, () => document.querySelectorAll('#pbody [data-pn="date"]').length), 0, 'nothing to type');
  // its site typed: the date kept
  await fr.fill('#pbody .pnr[data-pnr="40"] [data-pn="site"]', 'Sample Site'); await fr.press('#pbody .pnr[data-pnr="40"] [data-pn="site"]', 'Enter'); await wait(page, 300);
  assert.deepEqual((await pnOf(fr, 'd7site01'))[40], { date: D0, site: 'Sample Site' });
  // a row of the grid (P37-48): the ports not reserve yet get the day, P40 keeps its details
  await S(fr, () => { const C = window.UIcore, ST = C.ST; C.change('an older reserve', () => { const A = ST.A; A.term = Object.assign({}, A.term); const t = Object.assign({}, A.term.d7site01); t.pst = Object.assign({}, t.pst, { 41: 'reserve', 42: 'reserve' }); t.pn = Object.assign({}, t.pn, { 41: { site: 'Old Site', date: '2025-01-02' }, 42: { site: 'Old Site' } }); A.term.d7site01 = t; }); }); await wait(page, 300);
  await tap(page, fr, '#pbody [data-fdu="row"][data-id="d7site01"][data-v="37-48"]');
  const pn = await pnOf(fr, 'd7site01');
  assert.deepEqual([pn[37], pn[40], pn[41], pn[42], pn[48]], [{ date: D0 }, { date: D0, site: 'Sample Site' }, { site: 'Old Site', date: '2025-01-02' }, { site: 'Old Site' }, { date: D0 }], 'a row: the new ones today, the others as they were');
  const words = await S(fr, () => [...document.querySelectorAll('#pbody .pnr')].map((r) => r.getAttribute('data-pnr') + ' ' + r.querySelector('.dtv').textContent));
  assert.ok(words.includes('41 Reserved on 2025-01-02') && words.includes('42 Not recorded'), 'an older date kept; none: none made up · ' + words.join(' / '));
  // vacant, then reserve again: that day
  await tap(page, fr, '#pbody [data-el="brush"][data-v="vacant"]'); await tap(page, fr, '#pbody [data-fdu="port"][data-id="d7site01"][data-v="41"]');
  assert.equal((await pnOf(fr, 'd7site01'))[41], undefined);
  await tap(page, fr, '#pbody [data-el="brush"][data-v="reserve"]'); await tap(page, fr, '#pbody [data-fdu="port"][data-id="d7site01"][data-v="41"]');
  assert.deepEqual((await pnOf(fr, 'd7site01'))[41], { date: D0 }, 'reserved again: that day');
  // the Terminations' buttons (a port picked there, Reserve)
  await S(fr, () => { window.UIterm.act('pig', '50'); }); await wait(page, 300);
  {
    await tap(page, fr, '#pbody [data-tm="pst"][data-v="reserve"]');
    const p50 = (await pnOf(fr, 'd7site01'))[50]; assert.deepEqual(p50, { date: D0 }, 'the Terminations\' Reserve');
  }
  // the detailed drawing's PORT NOTES and the FTP carry it
  const notes = await S(fr, () => window.UIcore.out('det').prims.filter((q) => q.k === 'tx' && q.part === 'lbl:d7site01:pn').map((q) => q.s));
  assert.ok(notes.some((s) => s.indexOf('RESERVED ' + D0) >= 0), notes.join(' / '));
  const ftp = await S(fr, () => window.UIcore.PIPE.ftpOut(window.AskPage.state.ctx).filter((r) => r.at === 'd7site01' && r.port === 37).map((r) => r.resDate));
  assert.deepEqual(ftp, [D0], 'the FTP');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('item 125: AE or UG from the app (a UG cable type; an existing cable of no known type on AE and UG spans: AE/UG) on the single line, its page and the cables list; a cable placed by hand: chosen on its page; typed words kept', async () => {
  const { ctx, page, fr, errors } = await openPage({ edit: (b) => { const [ex, nw] = b.meta.fibers; ex.cab = ''; nw.cab = 'CU24';
    const P = ex.path, h = Math.floor(P.length / 2); b.meta.links = b.meta.links.concat(P.slice(1).map((id, i) => [P[i], id, i < h ? 'CU48' : 'F72'])); } });
  await answer(fr); await wait(page, 300);
  assert.deepEqual(await S(fr, () => window.AskPage.state.P.runs.filter((R) => /^d7f/.test(R.fid)).map((R) => R.fid + ' ' + R.meth)), ['d7f1 AE/UG', 'd7f2 UG'], 'what the app sends');
  const sld = () => S(fr, () => window.UIcore.out('sld').prims.filter((q) => q.k === 'tx' && /FOC|OWN/.test(q.s)).map((q) => q.s));
  let T = await sld(); assert.ok(T.includes('EXISTING 72 FOC AE/UG') && T.includes('24C FOC UG'), T.join(' | '));
  await S(fr, () => window.UIpanel.openPanel('cab:d7f2')); await wait(page, 300);
  const pg = () => S(fr, () => ({ h: (document.querySelector('#pbody .ptop h3') || {}).textContent, f: [...document.querySelectorAll('#pbody .fro, #pbody [data-dd="Aerial or underground"] .ddv')].map((e) => e.textContent) }));
  assert.deepEqual(await pg(), { h: 'TBF · 24C new UG', f: ['Underground (UG) · from the route'] }, 'its page: from the route, not to be changed here');
  await S(fr, () => window.UIpanel.openPanel('home')); await wait(page, 200);
  // a cable placed by hand: not known until chosen on its page
  await S(fr, () => { const C = window.UIcore, St = window.AskPage.state; C.change('a cable by hand', () => { const c = Object.assign({ recs: [], runs: [], ins: [] }, St.A.canvas); c.runs = c.runs.concat([{ fid: 'cv1', n: 50, size: 12, ex: false, path: ['d7tp12', 'd7site02'], len: 300 }]); St.A.canvas = c; }); window.UIpanel.openPanel('cab:cv1'); }); await wait(page, 400);
  assert.deepEqual(await pg(), { h: 'TBF · 12C new', f: ['Not known (nothing printed)'] });
  T = await sld(); assert.ok(T.includes('12C FOC'), 'not known: nothing added · ' + T.join(' | '));
  await tap(page, fr, '#pbody [data-dd="Aerial or underground"] .ddbtn'); await tap(page, fr, '.ddlist:not([hidden]) [data-cab="meth"][data-v="UG"]');
  assert.deepEqual(await pg(), { h: 'TBF · 12C new UG', f: ['Underground (UG)'] });
  assert.deepEqual(await S(fr, () => window.AskPage.state.A.cmeth), { cv1: 'UG' }, 'kept with the splicing');
  T = await sld(); assert.ok(T.includes('12C FOC UG'), T.join(' | '));
  const list = await S(fr, () => { window.UIpanel.openPanel('cabs'); return [...document.querySelectorAll('#pbody [data-go^="cab:"] b')].map((b) => b.textContent); });
  for (const t of ['72E-0701 · 72C existing AE/UG', 'TBF · 24C new UG', 'TBF · 12C new UG']) assert.ok(list.includes(t), t + ' in the cables list: ' + list.join(' | '));
  // words typed over its words: kept, AE chosen after
  const k = await S(fr, () => window.AskPage.state.model.cables.find((c) => c.fid === 'cv1').id);
  await S(fr, (k) => window.UItb.setWords('clbl:' + k, ['MY OWN WORDS']), k); await wait(page, 300);
  await S(fr, () => window.UIpanel.cabAct('meth', 'cv1', 'AE')); await wait(page, 300);
  T = await sld(); assert.ok(T.includes('MY OWN WORDS') && !T.includes('12C FOC AE'), 'typed words kept: ' + T.join(' | '));
  await S(fr, () => window.UIpanel.cabAct('meth', 'cv1', '')); await wait(page, 200);
  assert.equal(await S(fr, () => window.AskPage.state.A.cmeth), undefined, 'Not known: none kept');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- item 121: the closure's left and right cables lit on the drawing ---------- */
/** What is lit now: each side's cable, its letter, colour, lines, and how near its letter is to the closure and its lines reach the far end. */
const litNow = (fr) => S(fr, () => [...document.querySelectorAll('#selL .sidelit')].map((g) => {
  const ST = window.AskPage.state, id = ST.cx && ST.cx.id, key = g.getAttribute('data-key'), U = window.UIstage, e = id ? window.UIspl.orient(id).by[key] : null;
  const pts = [...g.querySelectorAll('.sdln polyline')].flatMap((p) => p.getAttribute('points').split(' ').map((q) => q.split(',').map(Number))), c = g.querySelector('.sdbadge circle');
  const near = (b, q, d) => !!b && q[0] >= b[0] - d && q[0] <= b[2] + d && 297 - q[1] >= b[1] - d && 297 - q[1] <= b[3] + d;
  const far = e && U.boxOf('sym:' + e.path[e.path.length - 1]), me = id && U.boxOf('sym:' + id);
  return { side: g.getAttribute('data-side'), key, at: id, hole: (g.querySelector('.sdbadge text') || {}).textContent, col: g.style.getPropertyValue('--sc'), lines: g.querySelectorAll('.sdln polyline').length,
    reaches: !!far && pts.some((q) => near(far, q, 3)), badgeNear: !!c && near(me, [+c.getAttribute('cx'), +c.getAttribute('cy')], 25) };
}));

test('item 121: a closure\'s page open: its left and right cables lit on the single line from the closure to where each leads, each with its cable\'s letter ((beta 7.86) the same as in its ports and lists) and colour; following the pickers, the swap and a branch; gone with another element, Back and the panel hidden; on the detailed drawing too; never on the sheets', async () => {
  const { ctx, page, fr, errors } = await openPage();
  await answer(fr); await wait(page, 300);
  await S(fr, () => { window.UI.setView('sld'); window.UIstage.fit(); }); await wait(page, 200);
  /* (the sheets as drawn, but for their groups' running numbers) */
  const sheets0 = await S(fr, () => JSON.stringify(window.UIcore.sheetsAll().map((s) => s.prims), (k, v) => (k === 'g' ? undefined : v)));
  assert.deepEqual(await litNow(fr), [], 'nothing lit with no closure open');
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp20')); await wait(page, 400);
  const cx = await S(fr, () => ({ A: window.AskPage.state.cx.A, B: window.AskPage.state.cx.B }));
  let L = await litNow(fr);
  assert.deepEqual(L.map((x) => [x.side, x.key, x.hole]), [['L', cx.A, 'A'], ['R', cx.B, 'B']], 'the left and right picked: hole A and B');
  assert.ok(L.every((x) => x.lines >= 2 && x.reaches && x.badgeNear), 'each from the closure (its letter there) to where it leads: ' + JSON.stringify(L));
  const col = (k) => S(fr, (k) => (window.UIcore.cabOf(k) || {}).status === 'existing' ? '#1f5fd6' : '#d71920', k);
  for (const x of L) assert.equal(x.col, await col(x.key), 'its colour: red new, blue existing');
  // never on the sheets (so never in the PDF or the DXF)
  assert.equal(await S(fr, () => JSON.stringify(window.UIcore.sheetsAll().map((s) => s.prims), (k, v) => (k === 'g' ? undefined : v))), sheets0, 'the sheets as they were');
  assert.notEqual(L[0].col, L[1].col, 'here an existing cable on one side, a new one on the other');
  // the ⇆ swap (a click): the two change sides; (beta 7.86, the owner's photos 10 and 11) each letter goes with its cable, as in the ports and the lists
  const fb = await page.evaluate(() => { const r = document.getElementById('spliceFrame').getBoundingClientRect(); return { x: r.left, y: r.top }; });
  const sw = await S(fr, () => { const r = document.querySelector('#pbody [data-cx="swap"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(fb.x + sw.x, fb.y + sw.y); await wait(page, 400);
  L = await litNow(fr);
  assert.deepEqual(L.map((x) => [x.side, x.key, x.hole]), [['L', cx.B, 'B'], ['R', cx.A, 'A']], 'swapped');
  // a branch picked on the right: lit down to its own end
  const br = await S(fr, (ks) => [...document.querySelectorAll('#pbody [data-cx="sideR"]')].map((b) => b.getAttribute('data-v')).find((k) => ks.indexOf(k) < 0), [cx.A, cx.B]);
  assert.ok(br, 'a third cable end (the branch)');
  await S(fr, (k) => document.querySelector('#pbody [data-cx="sideR"][data-v="' + k + '"]').click(), br); await wait(page, 400);
  L = await litNow(fr);
  assert.equal(L[1].key, br, 'the right follows its picker'); const lt = (k) => S(fr, (k) => window.UIspl.leadOf(window.AskPage.state.cx.id, k).tag, k); assert.equal(L[1].hole, await lt(br), 'the branch’s own letter'); assert.ok(L[1].reaches && L[1].badgeNear, 'the branch from the closure to its end');
  // the detailed drawing: the same two, along their fibers
  await S(fr, () => window.UI.setView('det')); await wait(page, 400);
  L = await litNow(fr);
  assert.deepEqual(L.map((x) => [x.side, x.hole]), [['L', await lt(cx.B)], ['R', await lt(br)]], 'on the detailed drawing too');
  assert.ok(L.every((x) => x.lines > 0), 'its fibers lit');
  await S(fr, () => window.UI.setView('sld')); await wait(page, 300);
  assert.ok(await S(fr, () => !/sidelit|sdbadge/.test(window.Splice.toDXF(window.UIcore.sheetsAll())) && window.UIcore.sheetsAll().every((s) => s.prims.every((q) => !/^side/.test(q.part || '')))), 'not in the DXF');
  // the panel hidden: gone; shown again: back
  await page.mouse.click(...await page.evaluate(() => { const r = document.querySelector('#spliceFrame').contentDocument.getElementById('panelBtn').getBoundingClientRect(), f = document.getElementById('spliceFrame').getBoundingClientRect(); return [f.left + r.x + r.width / 2, f.top + r.y + r.height / 2]; })); await wait(page, 400);
  assert.deepEqual(await litNow(fr), [], 'the panel hidden: nothing lit');
  await page.mouse.click(...await page.evaluate(() => { const r = document.querySelector('#spliceFrame').contentDocument.getElementById('panelBtn').getBoundingClientRect(), f = document.getElementById('spliceFrame').getBoundingClientRect(); return [f.left + r.x + r.width / 2, f.top + r.y + r.height / 2]; })); await wait(page, 400);
  assert.equal((await litNow(fr)).length, 2, 'shown again: lit again');
  // another closure picked: its own two; Back to the list: nothing
  await S(fr, () => window.UIpanel.openPanel('enc:d7tn20')); await wait(page, 400);
  L = await litNow(fr); const cx2 = await S(fr, () => ({ A: window.AskPage.state.cx.A, B: window.AskPage.state.cx.B }));
  assert.deepEqual(L.map((x) => [x.at, x.key]), [['d7tn20', cx2.A], ['d7tn20', cx2.B]], 'another closure: its own');
  await S(fr, () => window.UIpanel.openPanel('fdu:d7site01')); await wait(page, 400);
  assert.deepEqual(await litNow(fr), [], 'an ODF picked: nothing lit');
  await S(fr, () => window.UIpanel.openPanel('enc:d7tp20')); await wait(page, 300);
  const bk = await S(fr, () => { const r = document.querySelector('#pbody [data-p="home"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(fb.x + bk.x, fb.y + bk.y); await wait(page, 400);
  assert.deepEqual(await litNow(fr), [], 'Back to the list: nothing lit');
  assert.deepEqual(errors, []);
  await ctx.close();
});

/* ---------- item 124: a site in the project that no cable reaches ---------- */
/** The made-up project with a third exchange near CL-0820 that no RUN reaches (as the owner's second site was). */
const third = (b) => { const n20 = b.recs.find((r) => r.id === 'd7tn20'), s2 = b.recs.find((r) => r.id === 'd7site02'); b.recs.push({ ...s2, id: 'd7site03', poleId: 'MAPLE HILL EXCHANGE / DMO703', lat: n20.lat + 0.0003, lon: n20.lon + 0.0004, photos: [] }); };

for (const phone of [false, true]) {
  test(`item 124 (${phone ? 'a phone, taps' : 'a computer, a mouse'}): a site no cable reaches (no RUN drawn to it) said plainly on the home page, the list and Where its fibers go; Add its cable: the form with its two ends, one step makes it a homing with its connection; one Undo; a later connection not said again`, async () => {
    const { ctx, page, fr, errors } = await openPage({ phone, edit: third });
    await answer(fr); await wait(page, 300);
    assert.deepEqual(await S(fr, () => window.AskPage.state.ctx.reach.none), ['d7site03'], 'the made-up site no cable reaches');
    await S(fr, () => window.UIpanel.openPanel('home')); await wait(page, 300);
    const said = () => S(fr, () => ({ home: [...document.querySelectorAll('#pbody .msg.unr b')].map((e) => e.textContent), list: window.UIpanel.items().filter((x) => /^unreached:/.test(x.key)).map((x) => x.kind + ': ' + x.title) }));
    assert.deepEqual(await said(), { home: ['No cable reaches MAPLE HILL EXCHANGE'], list: ['soft: No cable reaches MAPLE HILL EXCHANGE'] }, 'on the home page and the list');
    await S(fr, () => window.UIpanel.openPanel('q:to')); await wait(page, 300);
    assert.match(await S(fr, () => document.querySelector('#pbody .unrlead').textContent), /no cable \(a RUN in Route › Cables\) is drawn to it/, 'Where its fibers go says why');
    const n0 = await S(fr, () => window.AskPage.state.ctx.J.conns.length);
    await tap(page, fr, '#pbody .unrrow [data-q="addcab"]', phone);
    assert.deepEqual(await S(fr, () => [document.getElementById('cvFrom').value, document.getElementById('cvTo').value]), ['d7tn20', 'd7site03'], 'its cable from the nearest closure on the work (CL-0820), to it');
    await tap(page, fr, '[data-cvf="add"]', phone); await wait(page, 300);
    const now = () => S(fr, () => { const St = window.AskPage.state; return { to: (St.A.to || []).indexOf('d7site03') >= 0, none: St.ctx.reach.none, runs: ((St.A.canvas || {}).runs || []).map((r) => r.path.join('>')), conns: St.ctx.J.conns.filter((c) => c.end === 'd7site03').length, n: St.ctx.J.conns.length }; });
    assert.deepEqual(await now(), { to: true, none: [], runs: ['d7tn20>d7site03'], conns: 1, n: n0 + 1 }, 'one step: its cable, a homing, its connection');
    assert.match(await S(fr, () => document.getElementById('toast').textContent), /MAPLE HILL EXCHANGE is a homing now/);
    await S(fr, () => window.UIpanel.openPanel('home')); await wait(page, 300);
    assert.deepEqual(await said(), { home: [], list: [] }, 'not said once a cable reaches it');
    await S(fr, () => window.UIcore.undo()); await wait(page, 300);
    assert.deepEqual(await now(), { to: false, none: ['d7site03'], runs: [], conns: 0, n: n0 }, 'one Undo');
    assert.equal((await said()).home.length, 1, 'said again');
    await S(fr, () => window.UIpanel.qAct('later', 'd7site03')); await wait(page, 300);
    assert.deepEqual(await said(), { home: [], list: [] }, 'a later connection: not said again');
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
