/* Regression test. What the user saw: after an export locked the fibers, opening the splicing details again showed the CEF UG cable's piece
   (from the riser to the site's ODF) with its fibers no longer locked, and the next save dropped them, so the next export could give that
   cable other fibers than the ones already built. Only the aerial cable's piece kept its lock. (Beta 7.61 found it and left it: "Found, not
   fixed (the same on beta 7.60)"; the owner's leftover list of 18 Dec 2026, L3.)
   Found: 2026-12-18 (Found 18 Dec 2026: the owner's leftover list, L3). Fixed in: Beta 7.62 / 2.45.63.
   The cause: the splicing page reads the saved work twice, once on the project as it was without its CEF plans (to carry what the CEF plans
   changed); that reading took the CEF UG pieces' locked fibers out of the saved work itself (Ask.mergeAnswers kept the saved legs' fibers
   as the same objects, and pruneAnswers took the keys it did not know out of them), so the second reading, with the CEF plans, had lost them.
   The rule: a CEF UG piece's locked fibers (A.legs[].fix) are kept when the saved splicing is opened again, any number of times, as the aerial
   piece's are; the saved work is never changed by reading it. A riser end that changes (the CEF plan's own riser pole cefclo-<plan> and the
   survey pole that took its closure, either way, Undo too) takes the piece's fibers with it. Nothing is unlocked, and the fibers chosen for new
   work are as before (the lowest free).
   Made-up project: tests/splice-cef-fixture.cjs (MAPLE HILL to CEDAR POINT, RUN 1 24F; CEDAR POINT's CEF plan has the ODF, its riser on
   TP-1005). Every name, number and place is made up.
   (beta 7.66, the New project form: changed on purpose) The name is given before the Task tile is tapped: the form shows Task once the
   project has details or a name given outright (#npName, out of sight, as the team code sets it). Nothing else in this test changed.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const CF = require('../splice-cef-fixture.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@example.invalid', company: 'DEMO CONTRACTOR' };
const NAME = CF.NAME, AB = 'DEMO AS-BUILT CEDAR POINT';
const AER = 'cff1~cefclo-cefmpl01~cftp05'; // (RUN 1's aerial piece, MAPLE HILL's riser closure to TP-1005)
let server, browser, base, P = null;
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
after(async () => { if (P) await P.ctx.close(); if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); });

const wait = (page, ms) => page.waitForTimeout(ms);
/** The made-up As-Plan (tests/splice-cef-fixture.cjs). */
const project = () => CF.build();

/** A phone with the As-Plan, its user Juan. */
async function phone(b) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    const jpg = () => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#2a7'; g.fillRect(0, 0, 48, 36); c.toBlob(res, 'image/jpeg', 0.8); });
    const ph = await jpg(), pids = [...recs.flatMap((x) => (x.photos || []).map((q) => q.pid)), ...meta.cef.plans.flatMap((p) => (p.sk.photos || []).map((q) => q.id))];
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); pids.forEach((id) => tx.objectStore('photos').put({ id, clean: ph, thumb: ph }));
        tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER: JUAN });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(() => { window.__toasts = []; const t = document.getElementById('toast');
    new MutationObserver(() => { if (!t.hidden || t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await wait(page, 500); } };
async function frameOf(page) {
  let fr = null; for (let i = 0; i < 160 && !fr; i++) { await wait(page, 250); fr = page.frames().find((f) => /modules\/splice\/splice\.html/.test(f.url())); }
  assert.ok(fr, 'the splicing page opened');
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.model, null, { timeout: 30000 });
  await wait(page, 600);
  return fr;
}
async function closeFrames(page) {
  await page.evaluate(() => { try { if (window.__spliceHost && window.__spliceHost.close) window.__spliceHost.close(); } catch (e) { /* none */ } }); await wait(page, 800);
}
/** Opens a project's splicing page: its frame. */
async function splicing(page, name) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.S.project = n; }, name);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true);
  return frameOf(page);
}
/** What the page knows of a cable piece: its fibers as answered (fix) and as drawn (the plan's legs). */
const pieceOf = (fr, key) => fr.evaluate((k) => { const ST = window.AskPage.state, fx = {}; Object.keys(ST.A.legs || {}).forEach((l) => { const f = (ST.A.legs[l] || {}).fix || {}; if (f[k] != null) fx[l] = f[k]; });
  const dr = []; (ST.ctx.plan.legs || []).forEach((l) => (l.fibers || []).forEach((f) => { if (f.key === k) dr.push(f.text); })); return { fix: fx, drawn: dr, locked: !!ST.A.locked, piece: !!ST.ctx.B.pieceBy[k] }; }, key);

/** New project › Survey › As-Built Creation, named name, started from the As-Plan from ('': none chosen). What the form offered. */
async function create(page, name, from) {
  await closeAll(page);
  await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])');
  await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await wait(page, 300);
  const before = await page.evaluate(() => !document.getElementById('npFromBox').hidden);
  await page.fill('#npName', name); // ((beta 7.66) first: Task shows once the project has details or a name given outright
  await page.click('#npCatCards [data-cat="survey"]'); await wait(page, 200);
  await page.click('#npPurposeChips .chip[data-p="As-built"]'); await wait(page, 200);
  const offer = await page.evaluate(() => ({ shown: !document.getElementById('npFromBox').hidden, label: document.querySelector('#npFromBox > span').textContent, opts: [...document.getElementById('npFromPlan').options].map((o) => o.value), value: document.getElementById('npFromPlan').value }));
  if (from) await page.selectOption('#npFromPlan', from);
  await page.evaluate(() => { window.__toasts = []; });
  await page.click('#npCreate');
  for (let i = 0; i < 100; i++) { await wait(page, 150); if (await page.evaluate((n) => window.__polecam.S.projects.includes(n) && document.getElementById('busy').hidden && document.getElementById('newProj').hidden, name)) break; }
  await wait(page, 600);
  return { before, offer, toasts: await page.evaluate(() => window.__toasts.slice()) };
}


/** The UG piece of a CEF plan's cable (cefug-<plan>) on the page now: its key ('' : none). */
const ugKey = (fr, plan) => fr.evaluate((p) => { const L = window.AskPage.state.ctx.B.pieces.filter((pc) => pc.fid === 'cefug-' + p); return L.length === 1 ? L[0].key : ''; }, plan);
/** The page's splicing: MAPLE HILL to CEDAR POINT, 12 fibers; the pieces in keys given fibers from first; then locked by the export. */
async function lockOn(page, fr, keys, first) {
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }); await wait(page, 800);
  await fr.evaluate(({ ks, f }) => { const C = window.UIcore, ST = window.AskPage.state;
    ks.forEach((k) => { const lid = ((ST.ctx.basePlan || ST.ctx.plan).legs || []).find((l) => (l.fibers || []).some((x) => x.key === k)).id; // (the answers' leg ids are the base plan's)
      C.change('fibers from F' + f, () => { const L = ST.A.legs[lid] = Object.assign({}, ST.A.legs[lid]); L.fix = Object.assign({}, L.fix); L.fix[k] = f; }, { quiet: true }); }); }, { ks: keys, f: first });
  await wait(page, 600);
  await fr.evaluate(() => { const C = window.UIcore, ST = window.AskPage.state, lk = C.PIPE.lockOf(ST.ctx, ST.A); C.change('fibers locked by the export', () => { ST.A.locked = true; lk.apply(ST.A); }, { quiet: true }); });
  let ok = false; for (let i = 0; i < 40 && !ok; i++) { await wait(page, 250); ok = await page.evaluate((n) => { const m = window.__polecam.S.meta[n]; return !!(m && m.splice2 && m.splice2.A && m.splice2.A.locked); }, NAME); }
  assert.ok(ok, 'the splicing saved, its fibers locked');
}
/** The fix saved for a piece (meta.splice2): { leg: first fiber }. */
const savedFix = (page, key) => page.evaluate(({ n, k }) => { const A = ((window.__polecam.S.meta[n] || {}).splice2 || {}).A || {}, o = {}; Object.keys(A.legs || {}).forEach((l) => { const f = (A.legs[l] || {}).fix || {}; if (f[k] != null) o[l] = f[k]; }); return o; }, { n: NAME, k: key });
const LOCKED_13 = (pc, what) => { assert.equal(pc.piece, true, what + ': on the route'); assert.deepEqual(pc.drawn, ['F13-24'], what + ': drawn on F13-24'); assert.deepEqual(Object.values(pc.fix), [13], what + ': from F13'); assert.equal(pc.locked, true, what + ': locked'); };

/** The As-Plan's phone: CEDAR POINT's UG piece (and RUN 1's aerial piece) on F13-24, locked by an export; the page closed. */
let SETUP = null, UG = '';
const setup = () => SETUP || (SETUP = (async () => {
  P = await phone(project());
  const fr = await splicing(P.page, NAME);
  UG = await ugKey(fr, 'cefcdr02');
  assert.equal(UG, 'cefug-cefcdr02~cfsite02~cftp05', 'CEDAR POINT\'s UG piece: from its riser closure on TP-1005 to the site (its ODF)');
  await lockOn(P.page, fr, [UG, AER], 13);
  LOCKED_13(await pieceOf(fr, UG), 'before closing: the UG piece');
  await closeFrames(P.page); await closeAll(P.page);
  return P;
})());

test('1. Export locks fibers 13-24 on the CEF UG piece; the splicing page opened again: still 13-24 and locked', async () => {
  const { page, errors } = await setup();
  const fr = await splicing(page, NAME);
  LOCKED_13(await pieceOf(fr, UG), 'opened again: the UG piece');
  LOCKED_13(await pieceOf(fr, AER), 'and the aerial piece');
  await closeFrames(page);
  assert.deepEqual(errors, []);
});

test('2. Opened again, nothing changed, saved, opened again: still 13-24 and locked; meta.splice2 holds the same fix for that piece', async () => {
  const { page, errors } = await setup();
  const before = await savedFix(page, UG);
  assert.deepEqual(Object.values(before), [13], 'saved: from F13');
  for (let n = 0; n < 2; n++) {
    let fr = await splicing(page, NAME);
    await fr.evaluate(() => { window.AskPage.state.dirty = true; window.UIcore.save(); }); // (the page saves what it shows, as after any change)
    await wait(page, 1200);
    assert.deepEqual(await savedFix(page, UG), before, `saved again (${n + 1}): the same fix, same leg`);
    assert.equal(await page.evaluate((x) => window.__polecam.S.meta[x].splice2.A.locked, NAME), true, 'saved locked');
    await closeFrames(page);
    fr = await splicing(page, NAME);
    LOCKED_13(await pieceOf(fr, UG), `opened again (${n + 1}): the UG piece`);
    await closeFrames(page);
  }
  assert.deepEqual(errors, []);
});

test('3. The riser closure put on a pole record after the lock (a survey pole now within 10 m), then taken off with Undo: the lock follows the piece', async () => {
  const Q = await phone(project()), page = Q.page;
  let fr = await splicing(page, NAME);
  const k0 = await ugKey(fr, 'cefmpl01');
  assert.equal(k0, 'cefug-cefmpl01~cefclo-cefmpl01~cfsite01', 'MAPLE HILL\'s UG piece: from the CEF plan\'s own riser pole (no survey pole within 10 m)');
  await lockOn(page, fr, [k0], 13);
  LOCKED_13(await pieceOf(fr, k0), 'locked on the riser pole');
  await closeFrames(page); await closeAll(page);
  /* TP-1001 moved to 3 m from the riser (as found on site): the riser closure goes on its pole record (beta 7.61, E) */
  const move = (to) => page.evaluate(async (t) => { const pc = window.__polecam, i = pc.points.findIndex((x) => x.id === 'cftp01'), was = { lat: pc.points[i].lat, lon: pc.points[i].lon };
    pc.points[i] = { ...pc.points[i], lat: t.lat, lon: t.lon }; return was; }, to);
  const r = await page.evaluate((n) => { const q = window.__polecam.splice.data(n).records.find((x) => x.id === 'cefclo-cefmpl01'); return { lat: q.lat, lon: q.lon }; }, NAME);
  const was = await move({ lat: r.lat + 0.000027, lon: r.lon }); // (3 m north of the riser)
  fr = await splicing(page, NAME); await wait(page, 600);
  assert.equal(await page.evaluate(() => (window.__polecam.points.find((x) => x.id === 'cftp01').cefClo || {}).plan), 'cefmpl01', 'the riser closure on TP-1001\'s record, from MAPLE HILL\'s CEF plan');
  assert.equal(await fr.evaluate(() => { const u = window.AskPage.state.undo; return u.length ? u[u.length - 1].what : ''; }), 'Riser closure from the CEF plan');
  const k1 = await ugKey(fr, 'cefmpl01');
  assert.equal(k1, 'cefug-cefmpl01~cfsite01~cftp01', 'the UG piece to TP-1001 now (its ends in the route\'s order)');
  LOCKED_13(await pieceOf(fr, k1), 'on the pole record: the lock followed');
  await fr.evaluate(() => window.UIcore.undo()); await wait(page, 1500);
  assert.equal(await page.evaluate(() => !!window.__polecam.points.find((x) => x.id === 'cftp01').cefClo), false, 'Undo: off the record');
  LOCKED_13(await pieceOf(fr, await ugKey(fr, 'cefmpl01')), 'Undo: still locked');
  await closeFrames(page); await closeAll(page);
  /* TP-1001 back where it was: the riser's own pole again */
  await move(was);
  fr = await splicing(page, NAME);
  assert.equal(await ugKey(fr, 'cefmpl01'), k0, 'the UG piece from the riser pole again');
  LOCKED_13(await pieceOf(fr, k0), 'back on the riser pole: the lock followed');
  await closeFrames(page);
  assert.deepEqual(Q.errors, []); await Q.ctx.close();
});

test('4. An As-Built started from that As-Plan: the CEF UG piece starts with 13-24, not locked (the rule of beta 7.61, H)', async () => {
  const { page, errors } = await setup();
  await create(page, AB, NAME);
  const fr = await splicing(page, AB);
  const k = await ugKey(fr, 'cefcdr02');
  assert.ok(k && k !== UG, 'the UG piece on the As-Built\'s own record ids: ' + k);
  const pc = await pieceOf(fr, k);
  assert.deepEqual(Object.values(pc.fix), [13], 'filled in: from F13');
  assert.deepEqual(pc.drawn, ['F13-24'], 'drawn on F13-24');
  assert.equal(pc.locked, false, 'not locked');
  await closeFrames(page);
  assert.deepEqual(errors, []);
});

test('5. (As in 7.61) the aerial piece\'s lock; a cable with no fibers given still gets the lowest free fibers, locked or not', async () => {
  const { page, errors } = await setup();
  let fr = await splicing(page, NAME);
  LOCKED_13(await pieceOf(fr, AER), 'the aerial piece');
  const um = await ugKey(fr, 'cefmpl01'), m = await pieceOf(fr, um);
  assert.deepEqual(m.drawn, ['F1-12'], 'MAPLE HILL\'s UG piece (no fibers given): the lowest free, F1-12, kept by the export');
  await closeFrames(page);
  const Q = await phone(project());
  fr = await splicing(Q.page, NAME);
  await fr.evaluate(() => { const U = window.UIpanel; U.qAct('start', 'cfsite01'); U.qAct('to', 'cfsite02'); U.qAct('toDone'); U.qAct('count', '12'); }); await wait(Q.page, 800);
  for (const k of [await ugKey(fr, 'cefmpl01'), AER, await ugKey(fr, 'cefcdr02')]) {
    const pc = await pieceOf(fr, k);
    assert.deepEqual([pc.drawn, pc.fix, pc.locked], [['F1-12'], {}, false], 'a new splicing, nothing given: ' + k + ' on the lowest free fibers, not locked');
  }
  await closeFrames(Q.page);
  assert.deepEqual(Q.errors, []); await Q.ctx.close();
  assert.deepEqual(errors, []);
});
