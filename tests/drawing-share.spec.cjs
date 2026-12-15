/* (beta 7.24, Drawing edits shared) A project's Drawing edits travel with it. Run: node --test tests/drawing-share.spec.cjs (or python3 tests/run_all.py --only
   drawing-share). The owner (2 Dec, on the demo): "Shared project does not include the edits made on the drawing side. can you allow this drawing edits be
   included on shared file? allow a persistent file to be saved both drawings and other details." Phones on a computer (1280 x 900), the made-up As-Plan project
   of drawing-fast.spec.cjs (14 poles, a tower, a closure, a NAP) and the made-up template with the plan's blocks:
   - The whole project shared (Projects › Share; the file opened on another phone that has a project of its own) and its backup (restored on a third phone):
     the places by hand, a colour, an item hidden, a text and a photo of the user's own (its picture), the places kept (7.21's lock), the roads kept,
     Automatic Off, each edit with its date; the plan the other phone makes is the first phone's, item for item (its display list's hash); the meta as an
     app before 7.24 reads it (no Drawing edits in it: they ride in points.json's drawing).
   - Two people's edits: only the changes since the first share; per item the newer wins (both ways), a Back to automatic travels as a deletion, an item the
     sender has no word of stays; a share with no Drawing edits changes nothing of the receiver's.
   - (beta 7.29, the Drawing shared whole) the owner's flow (3 Dec): a Hard to acquire RTA project, Plan style and plan settings of the phone, edits on the RTA
     plan, the merged plan and the proposed poles plan (drags: their places kept; colours, a hide, photos placed, a sheet's name moved), a KMZ reference
     picked, Automatic Off, the project's details and RTA distance, the map sheets' grid moved by hand on the RTA plan and again on the merged plan (one grid
     for the project: gridOff, every plan's sheets on it); the whole project to a phone without it and to one with an
     older copy it had looked at (its places kept again, so each plan's newer), and its backup to a third: each of the three plans' Drawing and DXF is A's;
     the project's Plan style used while it is open there (told once), the phone's own back on its own project.
   Uses isolated browser profiles and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn, chgOf } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null; // (screenshots for a person to look at: SHOTS_DIR=folder)

let server, browser, base;
before(async () => {
  server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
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

const NAME = 'DEMO SHARE TEST', OTHER = 'DEMO OTHER PHONE', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 14; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 7 ? (i - 7) * DD : 0), LO0 + Math.min(i, 7) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s10: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 7 * DD + 0.00008], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD + 0.00008]])] };

/** The app with the made-up project and the made-up template on the phone, on a computer; each export's job (its pins, whether it has the places kept),
 *  report and display list's hash kept. */
async function open(o) {
  o = o || {}; const mine = !o.other; // (o.other: another phone, with a project of its own and not this one)
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS: mine ? RECS : [{ ...RECS[0], id: 'q1', project: OTHER, poleId: 'CC-9901' }], NAME: mine ? NAME : OTHER, USER, LINKS: mine ? LINKS : [] });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  await page.evaluate(async () => { // (each export's job, report and display list: the builder and the PDF's drawing code on the page, as the export runs them)
    for (const f of ['dxftpl.js', 'dxfpdf.js']) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = f; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ lock: job.lock ? Object.keys(job.lock.at).length : 0, prevEd: !!job.prevEd, numPin: JSON.parse(JSON.stringify(job.numPin || {})), lblPin: JSON.parse(JSON.stringify(job.lblPin || {})),
      movable: JSON.parse(JSON.stringify(out.report.movable.map((m) => ({ id: m.id, how: m.how, box: m.box })))), hash: window.__polecam.planListHash(out.text, out.report), list: window.__polecam.drwPlanList(out.text, out.report) }); return out; };
  });
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const lockOf = (page) => page.evaluate(() => window.__polecam.planLock());
const hashOf = (page) => page.evaluate(() => window.__polecam.drwPlanHash());
const liftOf = (page, id) => page.evaluate((x) => window.__polecam.drwLift()[x] || null, id);
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(700);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.45, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0007, LO0 + 0.0013]);
}
/** Until a plan is shown, not being made, and (when) as wanted; Edit on. */
async function shown(page, when) {
  let s = null; for (let i = 0; i < 240; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function exportPlan(page) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => window.__exp); assert.equal(e.length, 1, 'one plan made'); return e[0];
}
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  if (m.x < R.l + 80 || m.x > R.l + R.w - 160 || m.y < R.t + 200 || m.y > R.t + R.h - 240) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await page.mouse.click(m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); }
/** Every item's box on the plan shown, by id. */
const boxes = async (page) => Object.fromEntries((await mvOf(page)).items.map((m) => [m.id, m.box.map((v) => +(+v).toFixed(4))]));
/** The ids whose box is not as before (B0), but for those named (skip: a test on the id). */
const movedOf = (B0, B1, skip) => Object.keys(B0).filter((id) => !(skip && skip(id)) && B1[id] && B0[id].some((v, k) => Math.abs(v - B1[id][k]) > 1e-3));
const listOf = (page) => page.evaluate(() => window.__polecam.drwPlanList());
/** Two display lists the same, item by item (each item's lines, fills, texts and pictures, by the item it draws), but for float noise: places within 1 cm (the
 *  PDF's numbers are rounded to 0.01 pt: a move drawn at once on the list can differ there from the plan made with it), its looks and words exactly. */
function sameList(A, B, msg) {
  const groups = (L) => { const out = new Map(); for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ix = L.items[4 * k + 1], ow = L.own ? L.own[k] : -1; let x;
    if (kind <= 2) { const st = L.styles[ix] || {}, subs = []; for (let q = L.items[4 * k + 2]; q < L.items[4 * k + 2] + L.items[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < L.subs[3 * q + 1]; m++) pts.push([L.pts[2 * (L.subs[3 * q] + m)], L.pts[2 * (L.subs[3 * q] + m) + 1]]); subs.push({ pts, cl: L.subs[3 * q + 2] }); }
      x = { kind, st: JSON.stringify([st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, st.dash]), subs }; }
    else if (kind === 3) { const t = L.texts[ix]; x = { kind, s: t[0], f: t[1], c: t[2], m: t[3] }; } else { const im = L.images[ix]; x = { kind, s: im[0], m: im[1] }; }
    (out.get(ow) || out.set(ow, []).get(ow)).push(x); } return out; };
  const near = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return x.st === y.st && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => near(q[0], y.subs[i].pts[j][0]) && near(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  assert.deepEqual([A.origin, A.K], [B.origin, B.K], `${msg}: its origin and scale`);
  const GA = groups(A), GB = groups(B), bad = [];
  for (const ow of new Set([...GA.keys(), ...GB.keys()])) { const a = GA.get(ow) || [], b = GB.get(ow) || []; if (!(a.length === b.length && a.every((x, k) => same(x, b[k])))) bad.push(ow); }
  assert.deepEqual(bad, [], `${msg}: the items drawn otherwise (by report.movable index)`);
}
/** Regenerate plan preview: the plan made again from nothing (the places kept as they are); until it is shown. */
async function regen(page) {
  const n0 = (await pl(page)).made; await page.evaluate(() => { const b = document.getElementById('drawRegen'); if (b.hidden || b.disabled) throw new Error(`Regenerate: ${b.hidden ? 'hidden' : 'disabled'}`); b.click(); });
  return shown(page, (s) => s.made > n0);
}
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name) }); };
const os = require('node:os');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-drwshare-'));
after(() => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* left */ } });
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n);
const ED = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'drwNotes', 'mvOrder', 'planGrid', 'autoOff'];
const edOf = (M) => Object.fromEntries(ED.filter((k) => M && M[k] != null).map((k) => [k, M[k]]));
/* (beta 7.57, no merge) A file's project is opened whole: asked first (what it holds), then Open, or Replace where this phone has a project of that name
   (tests/regression/share-replace-keepboth.spec.cjs). Two copies are put together only by the team mailbox: `merge` below does it the mailbox's way (the test hook). */
/** The question before a file is opened, answered as a person who wants the file's project: Replace where this phone has it, else Open. */
const answer = (page) => page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')], f = (w) => B.find((x) => x.textContent.trim() === w); (f('Replace') || f('Open') || document.querySelector('#askBox .row button.primary')).click(); });
const askedOf = async (page) => { let a = null; for (let i = 0; i < 80 && !a; i++) { await page.waitForTimeout(150); a = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, b: document.getElementById('askBox').textContent })); } return a; };
const openedOn = async (page) => { for (let i = 0; i < 240; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; } await page.waitForTimeout(800); };
/** A file chosen in Projects › Open shared (a project from a colleague) on page, its question answered as a person going on would. */
async function receive(page, b64, file, shotName) {
  await closeAll(page); const p = path.join(TMP, file); fs.writeFileSync(p, Buffer.from(b64, 'base64'));
  await page.setInputFiles('#sharedInput', p);
  const asked = await askedOf(page); assert.ok(asked, 'asked before it is opened'); if (shotName) await shot(page, shotName); await answer(page);
  await openedOn(page); return asked;
}
/** A file's project put together with the copy on page, as the team mailbox does it (a partner's changes): what the merge did. */
const merge = async (page, b64) => { await closeAll(page); const r = await page.evaluate((x) => window.__polecam.shareOpen.merge(x), b64); await page.waitForTimeout(800); return r; };
/** A backup restored on page (Export › Restore), as a person picks the file. */
async function restore(page, b64, file) {
  await closeAll(page); const p = path.join(TMP, file || 'DEMO_SHARE_TEST_BACKUP.zip'); fs.writeFileSync(p, Buffer.from(b64, 'base64'));
  await page.evaluate(() => { document.getElementById('restoreInput').value = ''; }); await page.setInputFiles('#restoreInput', p);
  const asked = await askedOf(page); assert.ok(asked, 'a backup asks before it is opened'); await answer(page);
  await openedOn(page); return asked;
}
const dragBy = async (page, id, dx, dy) => { const m = await select(page, id); await drag(page, m.x, m.y, dx, dy); await page.waitForTimeout(250); };
/** The phone's plan made again from nothing (its places kept) and shown: its display list's hash and list. */
async function planNow(page) { await regen(page); return { hash: await hashOf(page), list: await listOf(page), lock: await lockOf(page) }; }

test('the whole project shared and its backup carry the Drawing: places, colour, hidden, notes with their picture, the places kept, Automatic Off; on another phone the plan is the same, item for item', async () => {
  const A = await open(), a = A.page;
  await drawing(a); await shown(a);
  await dragBy(a, 'lbl:s5', 90, -70); await dragBy(a, 'num:s9', -60, 45);
  await select(a, 'lbl:s6'); await a.evaluate(() => document.querySelector('#drawTb [data-a="hide"]').click()); await a.waitForTimeout(200);
  await select(a, 'lbl:s3'); await a.evaluate(() => document.querySelector('#drawTb [data-a="color"]').click()); await a.waitForTimeout(120); await a.evaluate(() => document.querySelector('#drawTbPal button[data-v="1"]').click()); await a.waitForTimeout(300);
  await a.evaluate(async (n) => { // (a text and a photo of the user's own on the plan, as Add text / Add photo keep them; the photo's picture on the phone)
    const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'); g.fillStyle = '#74c0fc'; g.fillRect(0, 0, 640, 480); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); await window.__polecam.cef.keep('drwnSHARE1', b);
    const S = window.__polecam.S, m = S.meta[n]; S.meta[n] = { ...m, drwNotes: [{ id: 'nt1', kind: 'text', at: [787380.5, 786150.25], lines: ['DEMO NOTE SHARED'] }, { id: 'nt2', kind: 'photo', at: [787420.75, 786160.5], photo: { pid: 'drwnSHARE1', px: 640, py: 480 }, size: 14 }] }; window.__polecam.persist();
  }, NAME);
  const PA = await planNow(a); await a.evaluate(() => window.__polecam.drwAuto(false)); await a.waitForTimeout(200); // (Automatic Off: this project's, travels with it)
  const MA = await metaOf(a, NAME), DA = await a.evaluate(() => window.__polecam.drwShare.dates());
  assert.ok(MA.lblPin && MA.lblPin.s5 && MA.numPin && MA.numPin.s9 && MA.mvHide && MA.mvHide['lbl:s6'] && MA.mvStyle && MA.mvStyle['lbl:s3'] && MA.drwNotes.length === 2 && MA.autoOff, `the edits kept: ${JSON.stringify(edOf(MA))}`);
  assert.ok(DA.at.lblPin.s5 && DA.at.numPin.s9 && DA.at.mvHide['lbl:s6'] && DA.at.mvStyle['lbl:s3'] && DA.at.drwNotes.nt2 && DA.at.autoOff['*'], `each dated: ${JSON.stringify(DA)}`);
  assert.ok(PA.lock.meta && PA.lock.meta.id && PA.lock.n > 20, 'its places kept');
  const sm = await a.evaluate(() => window.__polecam.shareMeta()); for (const k of ['lblPin', 'mvHide', 'drwNotes', 'drwAt', 'plLock', 'autoOff']) assert.ok(!(k in sm), `meta as an app before 7.24 reads it: no ${k}`);
  // the whole project shared: opened on another phone
  const zip = await a.evaluate((n) => window.__polecam.drwShare.zip(n), NAME), pack = await a.evaluate((n) => window.__polecam.drwShare.pack(n), NAME);
  assert.ok(pack.lock && pack.roads && pack.stores.drwNotes.length === 2, 'the file carries the places kept, the roads and the notes');
  const B = await open({ other: true }), b = B.page;
  const q = await receive(b, zip, 'G-eSAA_DEMO_1_projects.zip'); assert.match(q.t, /^Project from /); assert.match(q.b, /Drawing edits: \d+/);
  const MB = await metaOf(b, NAME); assert.deepEqual(edOf(MB), edOf(MA), 'its Drawing edits, as they are on the first phone');
  { const { look, ...rest } = MB.drwAt; assert.deepEqual(rest, DA.at, 'each with its date'); assert.ok(MB.look && MB.look.plStyle, '(beta 7.29) and the Plan style it was made with'); }
  assert.ok(await b.evaluate(() => window.__polecam.cef.has('drwnSHARE1')), 'the photo note\'s picture');
  await drawing(b); const sB = await shown(b); assert.equal((await lockOf(b)).locked, true, 'the plan made with the places kept');
  assert.equal(await hashOf(b), PA.hash, 'the plan on the other phone: the first phone\'s, item for item');
  // its backup, restored on a third phone
  const bk = await a.evaluate((n) => window.__polecam.drwShare.backup(n), NAME);
  const Cp = await open({ other: true }), c = Cp.page; await restore(c, bk);
  const MC = await metaOf(c, NAME); assert.deepEqual(edOf(MC), edOf(MA), 'the backup: its Drawing edits');
  await drawing(c); await shown(c); assert.equal((await lockOf(c)).locked, true); assert.equal(await hashOf(c), PA.hash, 'restored: the same plan, item for item');
  assert.ok(await c.evaluate(() => window.__polecam.cef.has('drwnSHARE1')));
  await shot(b, 'share-received-plan.png');
  for (const X of [A, B, Cp]) { assert.deepEqual(X.errors, []); await X.ctx.close(); }
  assert.ok(sB);
});

test('two people\'s Drawing edits merged item by item (the team mailbox\'s way): the newer wins, a deletion (Back to automatic) travels, what the other has no word of stays', async () => {
  const A = await open(), a = A.page;
  await drawing(a); await shown(a); await dragBy(a, 'lbl:s5', 80, -60); await dragBy(a, 'num:s9', -50, 40); await regen(a);
  const T0 = new Date().toISOString(); await a.waitForTimeout(30);
  const B = await open({ other: true }), b = B.page; await receive(b, await a.evaluate((n) => window.__polecam.drwShare.zip(n), NAME), 'G-eSAA_DEMO_1_projects.zip');
  // A moves s7's details; then B moves s3's, s5's and s7's (B's s7 the newer); then A moves s5's again (A's the newer) and puts the number s9 back
  await dragBy(a, 'lbl:s7', 40, -80); await a.waitForTimeout(30);
  await drawing(b); await shown(b); await dragBy(b, 'lbl:s3', -50, -60); await dragBy(b, 'lbl:s5', 30, 30); await dragBy(b, 'lbl:s7', -70, -40); await b.waitForTimeout(30);
  await dragBy(a, 'lbl:s5', 50, 50);
  await a.click('#drawChg'); await a.waitForTimeout(200); await a.evaluate(() => document.querySelector('#drawChgBox [data-c="back"][data-id="num:s9"]').click()); await a.waitForTimeout(400);
  const MA = await metaOf(a, NAME), MB0 = await metaOf(b, NAME); assert.ok(!(MA.numPin || {}).s9, 'A: s9 back to automatic');
  // A's changes since the first share, as the team mailbox sends them (only the changes)
  const upd = await a.evaluate(([n, s]) => window.__polecam.drwShare.zip(n, { n: 2, full: false, since: s, sender: 'demo-phone-a', pts: [] }), [NAME, T0]);
  const pk = await a.evaluate(([n, s]) => window.__polecam.drwShare.pack(n, { n: 2, full: false, since: s }), [NAME, T0]);
  assert.deepEqual(Object.keys(pk.stores.lblPin || {}).sort(), ['s5', 's7'], `only the changes: ${JSON.stringify(pk.stores)}`); assert.ok(pk.gone.numPin && pk.gone.numPin.s9, 'the deletion as one');
  const q = await merge(b, upd); assert.ok(q.result.drw > 0 && /Drawing edits? added/.test(q.said), `what the merge says it brought: ${JSON.stringify(q)}`);
  const MB = await metaOf(b, NAME);
  assert.deepEqual(MB.lblPin.s5, MA.lblPin.s5, 's5: A\'s, the newer'); assert.deepEqual(MB.lblPin.s7, MB0.lblPin.s7, 's7: B\'s, the newer, stays');
  assert.deepEqual(MB.lblPin.s3, MB0.lblPin.s3, 's3: B\'s own (A has no word of it) stays'); assert.ok(!(MB.numPin || {}).s9, 's9: back to automatic, as A did'); assert.ok(MB.drwGone.numPin.s9);
  // the plan B makes with them: s5's details where A put them
  await drawing(b); await shown(b, (s) => s.n > 0); const mv = (await mvOf(b)).items, s5 = mv.find((m) => m.id === 'lbl:s5'), n9 = mv.find((m) => m.id === 'num:s9');
  assert.equal(s5.how, 'by hand'); assert.equal(n9.how, 'auto', 'the number where the plan puts it');
  // nothing of the receiver's lost when the sender had no Drawing edits: a share of a project with none changes nothing here
  const MB1 = await metaOf(b, NAME), none = await a.evaluate(([n, s]) => window.__polecam.drwShare.zip(n, { n: 3, full: false, since: s, sender: 'demo-phone-a', pts: [] }), [NAME, new Date(Date.now() + 60000).toISOString()]);
  await merge(b, none); assert.deepEqual(edOf(await metaOf(b, NAME)), edOf(MB1), 'B\'s Drawing as it was');
  for (const X of [A, B]) { assert.deepEqual(X.errors, []); await X.ctx.close(); }
});

/* ---------- (beta 7.29, the Drawing shared whole) the owner's flow (3 Dec): "the edits, the grids and the settings of other users edit on the drawing is not
   being pass through even if the whole project is shared" ---------- */
const crypto = require('node:crypto');
const RN = 'DEMO RTA SHARE', RLA = 7.10465, RLON = [125.6010, 125.60137, 125.60174, 125.60212, 125.60248, 125.60286, 125.60322, 125.60358];
const RKIND = [['Proposed', 'Globe', '', 'GT-9401'], ['Existing', 'Concrete', 'Electric', 'CC-9402'], ['Existing', 'Concrete', 'PLDT', 'CC-9403'], ['Existing', 'Concrete', 'Electric', 'CC-9404'], ['Existing', 'Globe', '', 'GT-9405'], ['Proposed', 'Globe', '', 'GT-9406'], ['Existing', 'Concrete', 'Electric', 'CC-9407'], ['Proposed', 'Globe', '', 'GT-9408']];
const RRECS = RLON.map((lon, i) => ({ id: `p${i + 1}`, project: RN, element: 'Pole', poleId: RKIND[i][3], poleType: RKIND[i][1], status: RKIND[i][0], lat: RLA, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name,
  boq: { ...(RKIND[i][2] ? { owner: RKIND[i][2] } : {}), clamp: '8-10', ...(RKIND[i][0] === 'Proposed' ? { height: '9.14m', cls: '7A' } : {}) } }))
  .concat([{ id: 't1', project: RN, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: RLA + 0.0003, lon: RLON[0] - 0.0003, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: USER.name, boq: {} }]);
const RLINKS = [['t1', 'p1', 'F12'], ...RLON.slice(1).map((_, i) => [`p${i + 1}`, `p${i + 2}`, 'F12'])];
const ROVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[RLA - 0.00004, 125.6004], [RLA - 0.00004, 125.6040]])] };
const REXP = { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfPhotos: false, rtaPlans: 'two', rtaMerge: true, dxfMarks: 'both', dxfLabels: 'std' };
const rll = (la, lo) => `${lo},${la},0`, rpm = (n, g) => `<Placemark><name>${n}</name>${g}</Placemark>`;
const RKML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HLD</name><Folder><name>HLD</name>${rpm('DEMO HLD ROUTE', `<LineString><coordinates>${rll(RLA + 0.0002, 125.6005)} ${rll(RLA + 0.0002, 125.6038)}</coordinates></LineString>`)}${rpm('DEMO FDT-01', `<Point><coordinates>${rll(RLA + 0.00015, 125.6020)}</coordinates></Point>`)}</Folder></Document></kml>`;
const USER_B = { name: 'Maria Santos', mobile: '09170000002', email: 'maria@demo-contractor.example', company: 'DEMO CONTRACTOR' };
/** A phone with the made-up Hard to acquire RTA project (mine) or with a project of its own only (o.other), the made-up template; each plan built kept (its type, DXF, display list's hash). */
async function openR(o) {
  o = o || {}; const mine = !o.other;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ROVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, user, links, exp, mine }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp, meta: { [name]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: mine ? links : [], cables24: true, ...(mine ? { rtaHard: { on: true, d: 1, tel: [] } } : {}) } } }));
  }, { recs: mine ? RRECS : [{ ...RRECS[0], id: 'q1', project: OTHER, poleId: 'CC-9901' }], name: mine ? RN : OTHER, user: o.user || USER, links: RLINKS, exp: REXP, mine });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
    for (const f of ['dxftpl.js', 'dxfpdf.js']) if (!(f === 'dxftpl.js' ? window.GeDxfTpl : window.GeDxfPdf)) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = f; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ type: (job.values || {}).PROJECT_TYPE || '', text: out.text, hash: window.__polecam.planListHash(out.text, out.report) }); return out; };
  }, SEED_BL);
  if (mine) await page.evaluate(async (ids) => { for (const [id, k] of ids) { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d'); g.fillStyle = `hsl(${k * 40},40%,80%)`; g.fillRect(0, 0, 600, 800); g.fillStyle = '#7a8796'; g.fillRect(285, 60, 30, 700); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); await window.__polecam.cef.keep(id, b); } }, RRECS.filter((r) => r.element === 'Pole').map((r, k) => [r.id, k]));
  return { ctx, page, errors };
}
async function drawingR(page) { await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(800); await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); }
async function showR(page, k) { if (await page.evaluate(() => window.__polecam.rta.shown()) === k) return pl(page); const n0 = (await pl(page)).made; await page.evaluate((x) => window.__polecam.rta.show(x), k); return shown(page, (s) => s.made > n0); }
const editR = (page, patch) => page.evaluate((p) => { const P = window.__polecam, S = P.S, n = S.project, m = S.meta[n]; S.meta[n] = { ...m, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { ...(m[k] || {}), ...v }])) }; P.persist(); }, patch); // (as the Drawing's tools keep an edit)
/** Each of the three plans on the Drawing made again from nothing (the places kept) and its display list's hash; the export's three DXFs (SHA-256) and their lists' hashes. */
async function threePlans(page, shotName) {
  const out = {}; await drawingR(page); await shown(page);
  out.sheets = {}; for (const k of ['a', 'b', 'm']) { await showR(page, k); await regen(page); out[k] = await hashOf(page); out.sheets[k] = (await pl(page)).sheets.map((x) => [x.sheet, x.name, x.box.map((v) => +(+v).toFixed(3))]); if (k === 'm' && shotName) await shot(page, shotName); } // ((beta 7.29, grid moved) each plan's map sheets: their names and boxes)
  await closeAll(page); await page.evaluate(() => { window.__exp = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 320; i++) { await page.waitForTimeout(250); const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; } if (st.res) break; }
  const ex = await page.evaluate(() => window.__exp.map((x) => ({ type: x.type, hash: x.hash, text: x.text })));
  out.dxf = Object.fromEntries(ex.map((x) => [x.type, { list: x.hash, sha: crypto.createHash('sha256').update(x.text).digest('hex').slice(0, 16) }])); return out;
}
/** A share file opened on page (Projects › Open shared), its question answered as a person going on would (Open; Replace where the phone has the project). */
async function receiveR(page, b64, file) { const a = await receive(page, b64, file); await page.waitForTimeout(400); return a; }
/** (beta 7.29, grid moved) The map sheets' grid moved by hand on the plan shown: a side of a sheet's frame tapped (the grid selected), dragged by (dx, dy) px; until the plan is made again on it. */
async function moveGridR(page, dx, dy) {
  const it = async () => (await mvOf(page)).items.find((m) => m.id === 'sheetgrid'); let g = await it(); assert.ok(g && g.paths && g.paths.length, 'the map sheets: an item');
  const Q = g.paths[0]; await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2]); await page.waitForTimeout(250);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }); let xy = null; g = await it();
  for (const P of g.paths) for (let k = 0; k < 4 && !xy; k++) for (const f of [0.5, 0.3, 0.7, 0.15, 0.85]) { if (xy) break; const a = P[k], b = P[(k + 1) % 4], q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], p = await page.evaluate(([E, N]) => window.__polecam.drwPx(E, N), q);
    if (!p || p[0] < R[0] + 60 || p[0] > R[2] - 110 || p[1] < R[1] + 220 || p[1] > R[3] - 200) continue; const C = await page.evaluate(([X, Y]) => window.__polecam.drwCands(X, Y, true), p); if (C && C.length && C[0].id === 'sheetgrid') xy = p; }
  assert.ok(xy, 'a side of a sheet\'s frame to take'); for (let k = 0; k < 6 && JSON.stringify((await mvOf(page)).sels) !== '["sheetgrid"]'; k++) { await page.mouse.click(xy[0], xy[1]); await page.waitForTimeout(350); }
  assert.deepEqual((await mvOf(page)).sels, ['sheetgrid'], 'the grid selected'); const n0 = (await pl(page)).made; await drag(page, xy[0], xy[1], dx, dy); return shown(page, (x) => x.made > n0);
}
const goOf = (page) => page.evaluate((n) => { const P = window.__polecam, m = P.S.meta[n]; return JSON.parse(JSON.stringify({ own: (P.rta.own('gridOff')), seen: m.gridOff || null, ed: JSON.stringify(P.rta.ed() || {}).includes('gridOff') })); }, RN);
const looks = (page) => page.evaluate(() => { const S = window.__polecam.S; return JSON.parse(JSON.stringify({ plStyle: S.plStyle || {}, focPct: S.exp.focPct, clamp: S.exp.dxfClampType, on: S.lookOn || null, mine: !!S.lookMine })); });

test('(beta 7.29) the owner\'s flow: Hard to acquire RTA, Plan style, edits on the three plans, a grid name moved, a KMZ reference, Automatic Off; the whole project shared to a phone without it and to one with an older copy it looked at (Replace), and its backup: each plan the same, Drawing and DXF', async () => {
  const A = await openR(), a = A.page, X = [A];
  try {
    await a.evaluate(() => { const S = window.__polecam.S; S.plStyle = { ...(S.plStyle || {}), photo: { size: 24, near: 16, stamp: 'addr' }, grid: { split: 0, pos: 'bl', h: 9, color: 0, leaders: 'auto' }, num: { h: 4, d: 7, g: 2, color: 2 } }; window.__polecam.persist(); }); // (Plan style: the photos' size, the sheet's name corner and size, the numbers' size)
    await drawingR(a); await shown(a);
    const grid = (await mvOf(a)).items.find((m) => m.kind === 'gridname'); assert.ok(grid, 'a sheet\'s name on the plan');
    // edits on the RTA plan and the merged plan (a drag on each: their places kept), a KMZ reference picked for the plan
    await dragBy(a, 'lbl:p5', 40, -50); await editR(a, { mvStyle: { 'num:p1': { color: 3 } } });
    await showR(a, 'm'); await dragBy(a, 'lbl:p7', -40, -60); await editR(a, { mvHide: { 'lbl:p3~PP': true } }); await editR(a, { mvStyle: { 'num:p1': { color: 5 } } });
    await showR(a, 'a'); await closeAll(a);
    await a.setInputFiles('#refInput', { name: 'DEMO HLD.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(RKML) }); for (let i = 0; i < 80 && !(await a.evaluate((n) => !!(window.__polecam.S.refs || {})[n], RN)); i++) await a.waitForTimeout(200);
    await a.evaluate((n) => { const P = window.__polecam, r = P.S.refs[n]; P.S.meta[n] = { ...P.S.meta[n], refPick: { ref: `${r.name}|${r.at}`, all: true } }; P.persist(); }, RN);
    const zip0 = await a.evaluate((n) => window.__polecam.drwShare.zip(n), RN);
    // phone C: that copy, each plan looked at (made, its places kept again)
    const C = await openR({ other: true, user: USER_B }), c = C.page; X.push(C); await receiveR(c, zip0, 'G-eSAA_DEMO_RTA_1.zip');
    // more on each plan: colours, a photo placed, the grid's name moved, a drag on the merged plan; Automatic Off; the project's details, its RTA distance; Plan style and plan settings
    await drawingR(a); await shown(a); await showR(a, 'a');
    await editR(a, { mvStyle: { 'num:p1': { color: 4 } }, phPin: { p2: [12, 18] }, mvPin: { [grid.id]: { at: [5, -4] } } });
    // (beta 7.29, grid moved) the map sheets' grid moved on the RTA plan, and again (another amount) on the merged plan: one grid for the project (each plan's sheets on it)
    await moveGridR(a, 90, -40); const g1 = await goOf(a); assert.ok(g1.own && (g1.own.e || g1.own.n) && !g1.ed, `moved on the RTA plan: the project's gridOff ${JSON.stringify(g1)}`);
    await showR(a, 'm'); await editR(a, { mvStyle: { 'num:p1': { color: 6 } } }); await editR(a, { phPin: { p4: [-14, 20] } }); await dragBy(a, 'lbl:p2', 30, -40);
    await moveGridR(a, -50, 70); const g2 = await goOf(a); assert.ok(g2.own && JSON.stringify(g2.own) !== JSON.stringify(g1.own) && !g2.ed, `moved on the merged plan: the project's grid again, no plan's own ${JSON.stringify(g2)}`);
    assert.deepEqual(g2.seen, g2.own, 'the merged plan on the project\'s grid');
    await showR(a, 'b'); await editR(a, { mvStyle: { 'num:p6': { color: 1 } } });
    await a.evaluate(() => window.__polecam.drwAuto(false));
    await closeAll(a); await a.evaluate((n) => { const P = window.__polecam, S = P.S; S.meta[n] = { ...S.meta[n], site: 'DEMO SITE NAME 2', rtaHard: { ...S.meta[n].rtaHard, d: 2 } }; S.exp = { ...S.exp, focPct: 15, dxfClampType: false }; S.plStyle = { ...S.plStyle, photo: { ...S.plStyle.photo, size: 30 } }; P.persist(); }, RN);
    const PA = await threePlans(a, 'share-rta-merged-A.png'), LA = await looks(a);
    assert.ok(PA.a && PA.b && PA.m && PA.dxf['MERGED PLAN'] && PA.dxf['RTA PLAN'] && PA.dxf['PROPOSED POLES PLAN'], `three plans: ${JSON.stringify(PA)}`);
    assert.deepEqual([PA.dxf['RTA PLAN'].list, PA.dxf['PROPOSED POLES PLAN'].list, PA.dxf['MERGED PLAN'].list], [PA.a, PA.b, PA.m], 'A: each export as its Drawing');
    { const GO = (await metaOf(a, RN)).gridOff, cell = PA.sheets.a[0][2][2] - PA.sheets.a[0][2][0], mod = (v) => +((((v % cell) + cell) % cell).toFixed(2)); // (one grid: every plan's sheets on the moved grid)
      for (const k of ['a', 'b', 'm']) for (const x of PA.sheets[k]) assert.deepEqual([mod(x[2][0] - GO.e), mod(x[2][1] - GO.n)], [mod(PA.sheets.a[0][2][0] - GO.e), mod(PA.sheets.a[0][2][1] - GO.n)], `${k} ${x[1]}: on the project's grid`); }
    // phone C looks at its older copy again (after A's last plan), then the whole project comes
    const pre = await threePlans(c); assert.notEqual(pre.m, PA.m, 'the older copy: not yet A\'s');
    for (const k of ['a', 'b', 'm']) assert.notDeepEqual(pre.sheets[k].map((x) => x[2]), PA.sheets[k].map((x) => x[2]), `${k}: A's sheets on the grid moved, the older copy's where the plan puts them`);
    const zip1 = await a.evaluate((n) => window.__polecam.drwShare.zip(n), RN);
    const pk = await a.evaluate((n) => window.__polecam.drwShare.pack(n), RN);
    assert.ok(pk.rta && Object.keys(pk.rta.items).some((k) => k.includes('"m"')), 'the plans\' own edits item by item'); assert.ok(pk.ref && pk.ref.geo, 'the KMZ reference'); assert.ok(pk.stores.look && pk.stores.look.plStyle.photo.size === 30, 'Plan style'); assert.deepEqual(pk.stores.gridOff, (await metaOf(a, RN)).gridOff, 'the grid moved (gridOff)');
    assert.ok(pk.stores.site === 'DEMO SITE NAME 2' && pk.stores.rtaHard.d === 2, 'the project\'s settings');
    // phone B: no copy
    const B = await openR({ other: true, user: USER_B }), b = B.page; X.push(B); const L0 = await looks(b);
    await receiveR(b, zip1, 'G-eSAA_DEMO_RTA_2.zip'); const PB = await threePlans(b, 'share-rta-merged-B.png');
    assert.deepEqual(PB, PA, 'B: each of the three plans as A\'s, its Drawing and its DXF');
    const LB = await looks(b); assert.deepEqual([LB.plStyle, LB.focPct, LB.clamp, LB.on], [LA.plStyle, 15, false, RN], 'B: the project\'s Plan style while it is open');
    assert.equal((await metaOf(b, RN)).lookSaid, 1, 'told once'); assert.deepEqual((await metaOf(b, RN)).gridOff, (await metaOf(a, RN)).gridOff, 'the grid moved');
    await b.evaluate((o) => { window.__polecam.S.project = o; window.__polecam.persist(); }, OTHER); const LB2 = await looks(b);
    assert.deepEqual([LB2.plStyle, LB2.focPct, LB2.clamp, LB2.on, LB2.mine], [L0.plStyle, L0.focPct, L0.clamp, null, false], 'B\'s own project: B\'s own Plan style back');
    // phone C: its older copy replaced by A's (Replace)
    await receiveR(c, zip1, 'G-eSAA_DEMO_RTA_3.zip'); const PC = await threePlans(c);
    assert.deepEqual(PC, PA, 'C (an older copy it had looked at): each plan as A\'s');
    // A's backup restored on phone D
    const bk = await a.evaluate((n) => window.__polecam.drwShare.backup(n), RN), D = await openR({ other: true, user: USER_B }), d = D.page; X.push(D);
    await restore(d, bk, 'DEMO_RTA_SHARE_BACKUP.zip');
    for (let i = 0; i < 120; i++) { await d.waitForTimeout(150); if (await d.evaluate((n) => window.__polecam.S.project === n && window.__polecam.points.filter((q) => q.project === n).length > 8, RN)) break; } await d.waitForTimeout(1200);
    assert.deepEqual(await threePlans(d), PA, 'the backup restored: each plan as A\'s');
    for (const Y of X) assert.deepEqual(Y.errors, []);
  } finally { for (const Y of X) await Y.ctx.close(); }
});
