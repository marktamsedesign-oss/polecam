/* (stage 26) The redesigned splicing details, the app's side: meta.splice2 (v2) beside meta.splice (v1); the host's new calls (setEnclosure,
   setFdu, saved2 in init, save v2); the One PDF, the Drawing's dot and the BOQ through the splicing pipeline (modules/splice/pipe.js,
   window.SplicePipe) when it is there, the old path when it is not. Run: node --test tests/splice-v2.spec.cjs (or python3 tests/run_all.py --only splice-v2).
   - Storage: the page's v2 save is kept in meta.splice2 (v1 untouched; D, the page's data overrides, kept as given), init() gives it back
     as saved2 (with saved, v1), nothing is written when nothing changed, too large is refused; Share (a backup) carries it to another phone; that phone, as an older version, saves its own
     v1 answers later and shares back: the v2 work is not overwritten (the v1 copy is taken, as before); a merge takes a later v2 copy, keeps
     ours when it was saved later here, and never takes a copy that was never started.
   - The host: setEnclosure writes what the record holds (a closure made a dummy NAP on a pole and back, the size, the ID) and lists the rest
     as overlay (a dummy NAP in a handhole, the pigtails); setFdu writes the ODF's own ID (the site's code taken off); deliver takes the
     FTP's CSV (kind 'csv', text/csv) as well as a PDF.
   - The pipeline: a stand-in for pipe.js (the contract's API, until the page side's own file is merged): the One PDF and the hook draw its
     model, the dot reads its issues, the BOQ has its splicing group (fiber splices, terminations, patch cords) only with v2 work; a pipeline
     that fails, or none at all: the dot and the BOQ as before; (beta 7.57, E16) the One PDF of v2 work (its edits) not drawn the old way
     without them: "could not be drawn" said in its toast and its result (the other plans in it), pipe.js asked for again at each One PDF;
     v1 work only: the old path, as before.
   No page errors. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const PROJ = 'DEMO SPLICE V2', T0 = '2026-11-20T08:00:00.000Z';
const USER = { name: 'Demo Tester', mobile: '09170000000', email: 'tester@example.invalid', company: 'DEMO CONTRACTOR' };
const LAT0 = 12.4, LON0 = 122.3, ll = (e, n) => [+(LAT0 + n / 111320).toFixed(7), +(LON0 + e / 108730).toFixed(7)];
/* the project: an exchange and its ODF; the existing 72C underground through a handhole (with its closure), then on six existing poles to a
   second exchange; a new closure on the third pole, a new 24C from it north on four proposed poles to a dummy NAP (made up, as everything here) */
const RECS = [];
const rec = (id, element, poleId, status, e, n, boq, kw) => { const [lat, lon] = ll(e, n), t = new Date(Date.parse(T0) + RECS.length * 60000).toISOString();
  RECS.push({ id, project: PROJ, element, poleId, poleType: element === 'Pole' ? 'Concrete' : '', status, lat, lon, accuracy: 4, created: t, updated: t, takenAt: t, by: USER.name, details: [], boq: boq || {}, remarks: '', closureId: '', marks: [], boxes: 0, ...(element === 'Site' ? { siteKind: 'Tower' } : {}), ...(kw || {}) }); };
rec('s1', 'Site', 'DEMO EXCHANGE / DMX01', 'Existing', 0, 0);
rec('o1', 'ODF', 'FDU_001', 'Existing', 6, -8, { odf: '72F', conn: 'UPC' });
rec('h1', 'Handhole', 'HH-01', 'Existing', 30, 0, { clo: '72C', cloSt: 'Existing' }, { closure: true, closureId: 'CL-HH1' });
for (let k = 1; k <= 6; k++) rec(`t${k}`, 'Pole', `TP-0${k}`, 'Existing', 20 + 50 * k, k % 2 ? 1.5 : -1, { owner: 'Electric', clamp: '8-10', ...(k === 3 ? { clo: '72C', cloSt: 'New' } : {}) }, k === 3 ? { closure: true, closureId: 'CL-03' } : {});
rec('s2', 'Site', 'DEMO FAR END / DMX02', 'Existing', 380, 0);
rec('o2', 'ODF', 'FDU_001', 'Existing', 386, -8, { odf: '72F', conn: 'UPC' });
for (let k = 1; k <= 4; k++) rec(`p${k}`, 'Pole', `PP-000${k}`, 'Proposed', 166, 50 * k, { height: '9.14m', cls: '7A', clamp: '8-10', ...(k === 4 ? { napType: 'Dummy NAP', napSt: 'New' } : {}) }, k === 4 ? { nap: true, napId: 'DEMO-SC-01' } : {});
const NEW = ['t3', 'p1', 'p2', 'p3', 'p4'];
const FIBERS = [{ n: 1, fid: 'dx1', cab: 'F72', side: 'auto', ex: true, cores: 72, path: ['o1', 'h1', 't1', 't2', 't3', 't4', 't5', 't6', 'o2'], fromSt: '', toSt: '', cableId: '72E-DMX' },
  { n: 2, fid: 'dx2', cab: 'F24', side: 'auto', ex: false, path: NEW, fromSt: '', toSt: '' }];
const LINKS = NEW.slice(1).map((b, i) => [NEW[i], b, 'F24']);
/* the v2 work the page would save (made up): its answers (with fields the Ask core does not know: the joins, a TBF), its edits, its title */
const A2 = (o) => ({ v: 1, start: 'p4', started: true, off: {}, to: ['s1'], later: [], toDone: true, count: 2, counts: {}, countDone: true, size: {}, split: {}, testedDone: false,
  live: {}, tubes: {}, draft: { live: {}, tubes: {} }, legs: {}, ids: {}, coords: {}, locked: false, spl: { t3: { joins: [{ a: { k: 'dx1~o1~t3', f: 13 }, b: { k: 'dx2~t3~p4', f: 1 }, st: 'planned' }] } }, ctbf: {}, cleg: {}, ...(o || {}) });
const D2 = () => ({ rec: { t6: { name: 'DEMO-RENAMED' } }, odf: { o1: 72 }, run: { dx2: { cores: 24 } } }); // (the page's data overrides (after demo 7): kept as given)
/** (beta 7.57, E16) a made-up one-page PDF (base64), blank: the plan's part of a One PDF */
const TINY = (() => { const objs = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] >>']; let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; }); const xr = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`; return Buffer.from(out, 'latin1').toString('base64'); })();
const SAVE2 = (o) => ({ v: 2, A: A2(o && o.A), D: D2(), E: { sld: { 'cab:dx2': { dx: 4 } }, det: {} }, title: { note: 'DEMO NOTE' }, set: { tube: 'lowest', detOne: false } });
/* a stand-in for modules/splice/pipe.js, as the contract gives its API: the Ask core's own model (so the sheets are real), the title marked,
   its issues and BOQ made up; window.__pipeCalls: what it was given. ?fail: it throws (a pipeline that fails) */
const PIPE = (fail) => `window.SplicePipe = { version: 'stub-1', recompute: function (proj, saved2, opts) {
  (window.__pipeCalls = window.__pipeCalls || []).push({ id: proj.id, saved2: JSON.parse(JSON.stringify(saved2 || null)), opts: JSON.parse(JSON.stringify(opts || null)) });
  ${fail ? "throw new Error('the stand-in pipeline fails');" : ''}
  var K = window.Ask, set = { stage: (opts && opts.stage) || 'plan', tube: ((saved2 && saved2.set) || {}).tube || 'lowest' }, A = K.mergeAnswers(proj, Object.assign({}, saved2 && saved2.A, { v: 1 })), m = K.modelOf(proj, A, set).model;
  m.title = Object.assign({}, m.title, { note: 'STAND-IN PIPELINE' });
  return { P: K.compute(proj, A, set), A: A, model: m, issues: 3, ftp: [],
    boq: { closures: [{ size: '72C', st: 'New', n: 1 }], dnaps: 1, odfs: [{ id: 'o1', size: 72, st: 'Existing' }], splices: [{ enc: 't3', n: 4 }, { enc: 'p4', n: 2 }, { enc: 'NOT A RECORD', n: 1 }],
      terminations: [{ at: 'o1', n: 2 }, { at: 'p4', n: 2 }], patchCords: 1 } }; } };`;

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      if (rel === '/org.json') { res.writeHead(404).end(); return; } // (the tests make their own company list, as run_all.py's server)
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

/** A computer with the made-up project (o.none: a phone with no project yet, the user's details only). o.pipe: 'stub' (the stand-in pipe.js),
    'fail' (one that throws), else none (pipe.js not found, as before the page side's file is merged); net.pipe counts its loads. */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' });
  const net = { pipe: 0 };
  await ctx.route('**/*', async (r) => {
    const u = r.request().url(); if (!u.startsWith(base)) return r.abort();
    if (/\/modules\/splice\/pipe\.js(\?|$)/.test(u)) { if (!r.request().frame().parentFrame()) net.pipe++; /* (the app's window: the page loads its own) */ return o.pipe ? r.fulfill({ status: 200, contentType: 'application/javascript', body: PIPE(o.pipe === 'fail') }) : r.fulfill({ status: 404, body: '' }); }
    return r.continue();
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, PROJ, USER, LINKS, FIBERS, none }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); if (!none) RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: none ? [] : [PROJ], project: none ? '' : PROJ, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      meta: none ? {} : { [PROJ]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, linksAt: '2026-11-20T09:00:00.000Z', fibers: FIBERS, cable: 'F24' } } }));
  }, { RECS, PROJ, USER, LINKS, FIBERS, none: !!o.none });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn'), null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  for (let i = 0; i < 4; i++) { // (a phone with no project opens New project by itself; the user goes back)
    const open = await page.evaluate(() => { const s = [...document.querySelectorAll('section.sheet:not([hidden])')].pop(); if (!s) return ''; const b = s.querySelector('[data-close]'); if (b) b.click(); return s.id; });
    if (!open) break; await page.waitForTimeout(400);
  }
  return { ctx, page, errors, net };
}
async function frameOf(page, re) { let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => re.test(f.url())); } assert.ok(fr, `the frame ${re}`); return fr; }
/** The splicing details opened (the page in its frame, the host ready); close: Done. */
async function openPage(page) {
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true, 'the splicing details open');
  const fr = await frameOf(page, /modules\/splice\/splice\.html/);
  await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A, null, { timeout: 30000 });
  return fr;
}
const closePage = async (page) => { await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(500); };
const host = (page, fn, ...args) => page.evaluate(([f, a]) => Promise.resolve(window.__spliceHost[f](...a)).then((r) => JSON.parse(JSON.stringify(r === undefined ? null : r))), [fn, args]);
const hook = (page, fn, ...args) => page.evaluate(([f, a]) => Promise.resolve(window.__polecam.splice[f](...a)).then((r) => JSON.parse(JSON.stringify(r === undefined ? null : r))), [fn, args]);
const recOf = (page, id) => page.evaluate((i) => JSON.parse(JSON.stringify(window.__polecam.points.find((p) => p.id === i))), id);
/** A backup of the open project (base64), and one restored from base64 (as Projects › Open shared projects reads it). */
const backup = (page) => page.evaluate(() => window.__polecam.drwShare.backup());
const restore = (page, b64) => page.evaluate(async (b) => { const u = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)); window.__xcZip = new Blob([u], { type: 'application/zip' }); return window.__polecam.xc.restore(); }, b64);

test('meta.splice2: the page\'s v2 save kept beside v1, given back as saved2; nothing written when nothing changed or for a look (drawn work kept, F12); too large refused; started and the dot read it', async () => {
  const { ctx, page, errors } = await open();
  await openPage(page);
  const i0 = await host(page, 'init');
  assert.equal(i0.saved2, null, 'nothing saved yet'); assert.ok('saved' in i0, 'saved (v1) still given');
  assert.deepEqual(await host(page, 'save', { ...SAVE2(), A: A2({ started: false }), D: {}, E: {}, title: {} }), { ok: true, msg: '' }, 'a look (nothing started, nothing drawn): nothing written');
  assert.equal(await hook(page, 'of2'), null);
  // (stage 31, F12) drawn before a question is answered (a part moved, a record renamed, a title): kept, still not started
  assert.deepEqual(await host(page, 'save', { ...SAVE2(), A: A2({ started: false }) }), { ok: true, msg: '' }, 'drawn, nothing answered: written');
  const k0 = await hook(page, 'of2'); assert.equal(k0.A.started, false); assert.deepEqual(k0.E, SAVE2().E, 'the move kept'); assert.deepEqual(k0.D, D2(), 'the rename kept');
  assert.deepEqual(await host(page, 'save', SAVE2()), { ok: true, msg: '' }, 'saved');
  const k1 = await hook(page, 'of2');
  assert.equal(k1.v, 2); assert.deepEqual(k1.A, A2()); assert.deepEqual(k1.D, D2(), 'D kept as given'); assert.deepEqual(k1.E, SAVE2().E); assert.deepEqual(k1.title, { note: 'DEMO NOTE' }); assert.deepEqual(k1.set, { tube: 'lowest', detOne: false });
  assert.ok(k1.at && k1.made && k1.by === USER.name && k1.o, `who and when: ${JSON.stringify([k1.at, k1.by, k1.o])}`);
  assert.equal(await hook(page, 'of'), null, 'meta.splice (v1) left as it was');
  const i1 = await host(page, 'init');
  assert.deepEqual(i1.saved2, { v: 2, A: A2(), D: D2(), E: SAVE2().E, title: { note: 'DEMO NOTE' }, set: { tube: 'lowest', detOne: false }, at: k1.at }, 'init gives it back');
  await page.waitForTimeout(20);
  assert.deepEqual(await host(page, 'save', SAVE2()), { ok: true, msg: '' }); assert.equal((await hook(page, 'of2')).at, k1.at, 'the same work again: not written (never the later copy for looking)');
  const big = await host(page, 'save', { ...SAVE2(), E: { sld: { big: 'x'.repeat(210000) } } });
  assert.equal(big.ok, false); assert.match(big.msg, /too large/); assert.equal((await hook(page, 'of2')).at, k1.at, 'too large: kept as it was');
  assert.deepEqual(await host(page, 'save', { ...SAVE2(), set: { tube: 'fresh', detOne: true } }), { ok: true, msg: '' });
  const k2 = await hook(page, 'of2'); assert.deepEqual(k2.set, { tube: 'fresh', detOne: true }); assert.ok(k2.at > k1.at, 'changed: written'); assert.equal(k2.made, k1.made, 'made: when it was first saved');
  await page.waitForTimeout(20); assert.deepEqual(await host(page, 'save', { ...SAVE2(), set: { tube: 'fresh', detOne: true }, D: { rec: {} } }), { ok: true, msg: '' });
  const k3 = await hook(page, 'of2'); assert.deepEqual(k3.D, { rec: {} }, 'D alone changed (a rename written to its record, dropped): written'); assert.ok(k3.at > k2.at);
  await closePage(page);
  assert.equal(await hook(page, 'started'), true, 'started: the v2 work');
  const r = await hook(page, 'ready'); assert.notEqual(r.st, 'none', `the Drawing's dot: made (${JSON.stringify(r)})`);
  assert.equal(await hook(page, 'changed', '2026-01-01T00:00:00.000Z'), 1, 'what changed since a time (the Send screen\'s "Since update N: …" line; beta 7.57: no longer Share › Only the changes): the splicing details changed');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('Share: the v2 work goes to another phone; that phone, as an older version, saves its v1 answers later and shares back: the v2 work not overwritten; (beta 7.57, no merge) a copy opened again is taken as it came, whatever its time', async () => {
  const A = await open();
  await openPage(A.page); assert.equal((await host(A.page, 'save', SAVE2())).ok, true); await closePage(A.page);
  const k1 = await hook(A.page, 'of2'), zip = await backup(A.page);
  // the other phone: the backup opened there (a project new to it takes the meta whole)
  const B = await open({ none: true });
  assert.equal(await restore(B.page, zip), true, 'restored');
  assert.deepEqual(await hook(B.page, 'of2', PROJ), k1, 'the v2 work came with it'); assert.deepEqual(k1.D, D2(), '(D with it)');
  // as an older version: it keeps meta.splice2 as it came and saves its own answers (v1) later; then shares back
  const later = new Date(Date.parse(k1.at) + 3600000).toISOString(), V1 = { v: 1, A: { ...A2(), spl: undefined, ctbf: undefined, cleg: undefined, count: 4 }, tube: 'lowest', at: later, by: 'OLDER PHONE', o: 'older-phone', made: later };
  await B.page.evaluate(([p, v]) => { const P = window.__polecam, S = P.S; S.project = p; S.meta[p] = { ...S.meta[p], splice: JSON.parse(JSON.stringify(v)) }; P.persist(); }, [PROJ, V1]);
  const back = await backup(B.page);
  assert.equal(await restore(A.page, back), true, 'the copy from the other phone opened (Replace)');
  assert.deepEqual(await hook(A.page, 'of2'), k1, 'the v2 work not overwritten by the older phone\'s later v1 save');
  assert.equal((await hook(A.page, 'of')).at, later, 'its v1 answers taken, as before');
  // (beta 7.57, no merge) the file's work is taken as it came, whatever its time: this phone's copy saved later is not kept back, and a copy
  // never started replaces started work when Replace is chosen (until 7.56 a merge kept the later copy, and never took one not started)
  const here = new Date(Date.parse(later) + 3600000).toISOString();
  await A.page.evaluate(([p, at]) => { const P = window.__polecam, S = P.S; S.meta[p] = { ...S.meta[p], splice2: { ...S.meta[p].splice2, title: { note: 'SAVED LATER HERE' }, at } }; P.persist(); }, [PROJ, here]);
  assert.equal(await restore(A.page, back), true, 'opened again (Replace)');
  assert.deepEqual(await hook(A.page, 'of2'), k1, 'the work as the file holds it, not this phone\'s later save');
  await B.page.evaluate((p) => { const P = window.__polecam, S = P.S; S.meta[p] = { ...S.meta[p], splice2: { ...S.meta[p].splice2, A: { ...S.meta[p].splice2.A, started: false } } }; P.persist(); }, PROJ);
  assert.equal(await restore(A.page, await backup(B.page)), true, 'a copy never started, opened (Replace)');
  assert.equal((await hook(A.page, 'of2')).A.started, false, 'taken as it came');
  for (const gone of ['merge', 'count']) assert.equal(await A.page.evaluate((g) => typeof window.__polecam.splice[g], gone), 'undefined', `no ${gone} hook: nothing is put together`);
  assert.deepEqual([...A.errors, ...B.errors], []);
  await A.ctx.close(); await B.ctx.close();
});

test('the host: setEnclosure writes what the record holds (a closure made a dummy NAP and back, the size, the ID) and lists the rest as overlay; setFdu writes the ODF\'s own ID', async () => {
  const { ctx, page, errors } = await open();
  await openPage(page);
  const keep = (r) => ({ owner: r.boq.owner, clamp: r.boq.clamp, poleId: r.poleId, lat: r.lat });
  const t3 = await recOf(page, 't3');
  let r = await host(page, 'setEnclosure', 't3', { type: 'dnap' });
  assert.equal(r.ok, true, r.msg); assert.deepEqual([r.written, r.overlay], [['type'], []]);
  let x = await recOf(page, 't3');
  assert.deepEqual([x.closure, x.closureId, x.nap, x.napId], [false, '', true, 'CL-03'], 'the closure made a dummy NAP: its ID carried over');
  assert.deepEqual([x.boq.napType, x.boq.napSz, x.boq.napSt, 'clo' in x.boq, 'cloSt' in x.boq], ['Dummy NAP', '72C', 'New', false, false], 'its size and status carried over');
  assert.deepEqual(keep(x), keep(t3), 'the pole itself as it was'); assert.ok(x.updated > t3.updated && x.updatedBy, 'saved as an edit');
  assert.equal(r.project.records.find((q) => q.id === 't3').boq.napType, 'Dummy NAP', 'the page given the project as it is now');
  r = await host(page, 'setEnclosure', 't3', { type: 'closure', size: '48C', name: ' cl-03a ' });
  assert.deepEqual([r.ok, r.written, r.overlay], [true, ['type', 'size', 'name'], []]);
  x = await recOf(page, 't3');
  assert.deepEqual([x.closure, x.closureId, x.nap, x.napId, x.boq.clo, x.boq.cloSt, 'napType' in x.boq, 'cloAuto' in x.boq], [true, 'CL-03A', false, '', '48C', 'New', false, false], 'and back: a closure, its size chosen, renamed');
  r = await host(page, 'setEnclosure', 'h1', { type: 'dnap', pig: 4 });
  assert.deepEqual([r.ok, r.written, r.overlay], [true, [], ['type', 'pig']], 'a handhole holds no dummy NAP; the pigtails: no field');
  assert.equal((await recOf(page, 'h1')).updated, RECS.find((q) => q.id === 'h1').updated, 'nothing written');
  r = await host(page, 'setEnclosure', 'p4', { size: 24, name: 'demo-sc-01b', pig: 2, colour: 'red' });
  assert.deepEqual([r.ok, r.written, r.overlay], [true, ['size', 'name'], ['colour', 'pig']]);
  x = await recOf(page, 'p4'); assert.deepEqual([x.napId, x.boq.napSz, x.boq.napType], ['DEMO-SC-01B', '24C', 'Dummy NAP'], 'the dummy NAP: its size and ID');
  assert.deepEqual((await host(page, 'setEnclosure', 'p4', { size: '96C' })).overlay, ['size'], 'a size not in the list: overlay');
  assert.deepEqual((await host(page, 'setEnclosure', 'p4', { type: 'closure' })).written, ['type'], 'a dummy NAP made a closure');
  assert.deepEqual((await host(page, 'setEnclosure', 'p4', { type: 'dnap' })).written, ['type'], 'and back');
  r = await host(page, 'setEnclosure', 't5', { name: 'CL-05' }); assert.deepEqual([r.written, r.overlay], [[], ['name']], 'no closure there: its ID is overlay');
  r = await host(page, 'setEnclosure', 't5', { type: 'closure', name: 'CL-05' }); assert.deepEqual(r.written, ['type', 'name'], 'a closure added on a plain pole');
  x = await recOf(page, 't5'); assert.deepEqual([x.closure, x.closureId, x.boq.cloSt], [true, 'CL-05', 'New']);
  for (const [id, ch] of [['o1', { type: 'closure' }], ['gone', { type: 'closure' }]]) { r = await host(page, 'setEnclosure', id, ch); assert.equal(r.ok, false, `${id}: refused`); assert.ok(r.msg); }
  // setFdu: the ODF's own ID, the site's code taken off
  r = await host(page, 'setFdu', 'o1', 'dmx01_fdu_002'); assert.deepEqual([r.ok, r.poleId], [true, 'FDU_002']); assert.equal((await recOf(page, 'o1')).poleId, 'FDU_002');
  r = await host(page, 'setFdu', 'o2', 'DMX01_FDU_009'); assert.equal(r.poleId, 'DMX01_FDU_009', 'another site\'s code is not this ODF\'s: kept whole');
  r = await host(page, 'setFdu', 'o1', 'FDU_003'); assert.equal((await recOf(page, 'o1')).poleId, 'FDU_003');
  for (const [id, v] of [['o1', '  '], ['t3', 'FDU_001']]) assert.equal((await host(page, 'setFdu', id, v)).ok, false, `${id} ${JSON.stringify(v)}: refused`);
  assert.equal((await hook(page, 'now')).wrote, true, 'the Drawing is drawn anew at Done');
  // deliver: the FTP's CSV (kind 'csv', after demo 7) through the app's save and share, as text/csv; a name with no extension gets its kind's
  await page.evaluate(() => { const F = window.File; window.__files = []; window.File = class extends F { constructor(b, n, o) { super(b, n, o); window.__files.push({ n, t: (o && o.type) || '', size: this.size }); } }; });
  const sent = async (...a) => { await host(page, 'deliver', ...a); await page.waitForTimeout(150); const f = await page.evaluate(() => window.__files.pop()); await page.evaluate(() => { const b = document.getElementById('sendNo'); if (b && !document.getElementById('sendBox').hidden) b.click(); }); return f; };
  assert.deepEqual(await sent('DEMO SPLICE FTP.csv', 'FIBER,PORT\n1,1\n', 'csv'), { n: 'DEMO_SPLICE_FTP.csv', t: 'text/csv', size: 15 }, 'a CSV: text/csv');
  assert.deepEqual(await sent('DEMO SPLICE FTP', 'FIBER,PORT\n', 'csv'), { n: 'DEMO_SPLICE_FTP.csv', t: 'text/csv', size: 11 }, 'by its kind');
  assert.deepEqual(await sent('DEMO.pdf', [37, 80, 68, 70], 'pdf'), { n: 'DEMO.pdf', t: 'application/pdf', size: 4 }, 'a PDF as before');
  await closePage(page);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the splicing pipeline (a stand-in for pipe.js): the One PDF draws its model, the dot reads its issues; v1 work upgraded for it; one that fails, or none: the dot and the BOQ the old way, the One PDF of v2 work says it could not be drawn (E16)', async () => {
  const save = async (page) => { await openPage(page); assert.equal((await host(page, 'save', SAVE2())).ok, true); await closePage(page); };
  const calls = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipeCalls || [])));
  // the stand-in pipeline
  const P1 = await open({ pipe: 'stub' });
  await save(P1.page);
  let pdf = await hook(P1.page, 'pdf');
  assert.equal(pdf.pipe, true, 'drawn from the pipeline\'s model'); assert.ok(pdf.sheets >= 2 && /^single line/i.test(pdf.labels[0]), JSON.stringify(pdf.labels));
  assert.ok(Buffer.from(pdf.b64, 'base64').subarray(0, 5).toString() === '%PDF-', 'a PDF');
  let c = (await calls(P1.page)).pop();
  assert.equal(c.id, PROJ); assert.deepEqual(c.saved2, { A: A2(), D: D2(), E: SAVE2().E, title: { note: 'DEMO NOTE' }, set: { tube: 'lowest', detOne: false } }, 'given the v2 work'); assert.equal(c.opts.stage, 'plan');
  const r = await hook(P1.page, 'ready');
  assert.deepEqual([r.issues, r.fix], [3, 3], `the dot: the pipeline's issues (${JSON.stringify(r)})`); assert.ok(['open', 'fix'].includes(r.st));
  await hook(P1.page, 'ready'); await hook(P1.page, 'pdf');
  assert.equal(P1.net.pipe, 1, 'pipe.js loaded once');
  // the BOQ: its splicing group from the pipeline's count (the records' own rows as before)
  const SPL = ['Fiber splice', 'Fiber termination', 'Patch cord'], splRows = (rows) => rows.filter((x) => SPL.includes(x[0]));
  let rows = await hook(P1.page, 'boq');
  assert.deepEqual(splRows(rows), [['Fiber splice', 'Fusion', 'Closure / dummy NAP', 7, 'CL-03, DEMO-SC-01, NOT A RECORD'], ['Fiber termination', 'Port', 'ODF / dummy NAP', 4, 'FDU_001, DEMO-SC-01'], ['Patch cord', 'ODF to ODF', 'Bypass', 1, '']]);
  const own = rows.filter((x) => !SPL.includes(x[0]));
  assert.ok(own.some((x) => x[0] === 'Closure' && x[1] === '72C') && own.some((x) => x[0] === 'Dummy NAP'), 'the closures and the dummy NAP: the records\' own rows');
  // v1 work only (as an older phone saved it): upgraded for the pipeline (its answers, no edits)
  await P1.page.evaluate((p) => { const P = window.__polecam, S = P.S, m = { ...S.meta[p] }; delete m.splice2; m.splice = { v: 1, A: { v: 1, start: 'p4', started: true, to: ['s1'] }, tube: 'fresh', at: '2026-11-21T08:00:00.000Z', by: 'OLDER PHONE', o: 'older', made: '2026-11-21T08:00:00.000Z' }; S.meta[p] = m; P.persist(); }, PROJ);
  pdf = await hook(P1.page, 'pdf'); assert.equal(pdf.pipe, true);
  c = (await calls(P1.page)).pop(); assert.deepEqual(c.saved2, { A: { v: 1, start: 'p4', started: true, to: ['s1'] }, D: {}, E: {}, title: {}, set: { tube: 'fresh' } }, 'the v1 answers, as the page upgrades them');
  rows = await hook(P1.page, 'boq'); assert.deepEqual(splRows(rows), [], 'v1 answers only: the BOQ as before'); assert.deepEqual(rows, own, 'the same rows as with the group, without it');
  assert.deepEqual(P1.errors, []); await P1.ctx.close();
  // a pipeline that fails: (beta 7.57, E16, the owner: "Splicing One PDF silently drops every edit if the engine fails") the v2 work is not
  // drawn the old way without its edits: the One PDF says it could not be drawn (its toast, its result), the other plans in it (before: the old path)
  const P2 = await open({ pipe: 'fail' });
  await save(P2.page);
  await assert.rejects(hook(P2.page, 'pdf'), /could not be drawn/, 'not drawn without its edits');
  assert.ok((await calls(P2.page)).length >= 1, 'it was tried');
  const one = await hook(P2.page, 'onePdf', [{ label: 'Plan', b64: TINY }]);
  assert.match(one.toast, /^One PDF: 1 pages · Plan · the splicing details could not be drawn: not in it$/, one.toast);
  assert.match(one.inside, /Splicing detailsCould not be drawn: not in this PDF/, one.inside); assert.match(one.sum, /not in it: Splicing details/, one.sum);
  const none = await hook(P2.page, 'onePdf', []);
  assert.match(none.toast, /^The splicing details could not be drawn: no PDF made/, 'nothing else to put in it: said so, no PDF');
  const r2 = await hook(P2.page, 'ready'); assert.equal(r2.issues, undefined, 'the dot: the old way'); assert.notEqual(r2.st, 'none');
  assert.deepEqual(P2.errors, []); await P2.ctx.close();
  // no pipe.js at all (not found): the dot the old way, asked for once for it; (beta 7.57, E16) the One PDF of v2 work: not drawn without its
  // edits, pipe.js asked for again each time (before: the old path, tried once)
  const P3 = await open();
  await save(P3.page);
  await hook(P3.page, 'ready'); const n3 = P3.net.pipe; await hook(P3.page, 'ready');
  assert.equal(P3.net.pipe, n3, 'the dot: not found, not asked for again');
  await assert.rejects(hook(P3.page, 'pdf'), /could not be drawn/); assert.equal(P3.net.pipe, n3 + 1, 'the One PDF: asked for again');
  await assert.rejects(hook(P3.page, 'pdf'), /could not be drawn/); assert.equal(P3.net.pipe, n3 + 2, 'and again');
  /* v1 work only (an older phone's answers, no edits): the old path, as before */
  await P3.page.evaluate((p) => { const P = window.__polecam, S = P.S, m = { ...S.meta[p] }; delete m.splice2; m.splice = { v: 1, A: { v: 1, start: 'p4', started: true, to: ['s1'] }, tube: 'fresh', at: '2026-11-21T08:00:00.000Z', by: 'OLDER PHONE', o: 'older', made: '2026-11-21T08:00:00.000Z' }; S.meta[p] = m; P.persist(); }, PROJ);
  pdf = await hook(P3.page, 'pdf'); assert.equal(pdf.pipe, false); assert.ok(pdf.sheets >= 2);
  assert.deepEqual((await hook(P3.page, 'boq')).filter((x) => ['Fiber splice', 'Fiber termination', 'Patch cord'].includes(x[0])), [], 'no pipeline: the BOQ as before');
  assert.deepEqual(P3.errors, []); await P3.ctx.close();
});
