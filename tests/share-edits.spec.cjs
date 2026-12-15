/* (stage 40, item 159) Every user's changes kept when two copies of a project are put together. Run: node --test tests/share-edits.spec.cjs (or python3
   tests/run_all.py --only share-edits).
   (beta 7.57, no merge) The owner (13 Dec): "two users' edits are never merged" when a shared project is opened: Projects › Open shared now asks Replace,
   Keep both or Cancel (tests/regression/share-replace-keepboth.spec.cjs). Putting two copies together is left to the team mailbox alone (a coordinator and the field partners,
   restoreMeta with no mode), so the files of this test are put together the way the mailbox does it (the test hook shareOpen.merge), not opened with
   Open shared; a project that is not on the phone yet is still opened with Open shared (Open). What it checks of the merge is as before.
   The owner (beta 7.47): "double check also the drawing edit by the users and then transfer that to another via share a
   project to again edit, the 2nd user edit and the app did not retain the user1 edit.. please make this retainable and persistent so that the files can be
   shared without a problem allow users to retain informations or changes on the project."
   Two made-up users, Juan on a computer (1366 x 768) and Maria on a phone (390 x 844), the made-up As-Plan project of drawing-share.spec.cjs (14 poles, a
   tower, a closure, a NAP) and the made-up template with the plan's blocks:
   - Juan edits the Drawing (a label moved, one hidden, one brought to the front, a colour, a text of his own), the splicing details (an answer, a text moved,
     the title), the CEF plan (its labels) and a record; shares the whole project (Projects › Share › The whole project › Save). Maria opens it: all of it is
     there, and the plan she sees is Juan's, item for item.
   - Maria moves a number; Juan's next changes come; Maria presses Undo: only her own move is taken back, Juan's stay (the cause found:
     Undo put the Drawing back as it was before the import, and those of Juan's edits went back to Juan as deletions).
   - Maria edits other items (a number, a hide, a colour, a draw order, a text of hers; another answer and the text format of the text Juan moved; another CEF
     label and an element moved; another record) and shares the whole project back, while Juan goes on (another label, the same answer again, his CEF label,
     a record both changed). Juan opens Maria's file: both users' changes (each item's later one); the same file again changes nothing; the project sent
     on to Maria (Share's file of several projects) gives her the same.
   - A file from an app before this one (its splicing details and CEF plan without their parts' dates, its draw order as one list): opened as before (the
     splicing details and the CEF plan taken whole, the one saved later).
   Screenshots (SHOTS_DIR=folder): the import and the merged Drawing on both. Uses isolated browser profiles and a local HTTP server; every name, number and
   place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null; // (screenshots for a person to look at: SHOTS_DIR=folder)
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-share-edits-'));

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
  await new Promise((resolve) => server.listen(+process.env.PORT || 0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { if (browser) await browser.close(); if (server) await new Promise((resolve) => server.close(resolve)); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* left */ } });

const NAME = 'DEMO SHARE EDITS', OTHER = 'DEMO MARIA OWN', T0 = '2026-11-01T08:00:00.000Z';
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' }, MARIA = { name: 'Maria Demo', mobile: '09170000002', email: 'maria@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const COMPUTER = { viewport: { width: 1366, height: 768 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 14; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 7 ? (i - 7) * DD : 0), LO0 + Math.min(i, 7) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s10: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: JUAN.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: JUAN.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const FIBERS = [{ n: 1, fid: 'fx1', cab: 'F12', side: 'auto', ex: false, path: ['t1', ...POLES.map((p) => p[0])], fromSt: '', toSt: '' }]; // (one cable: the splicing details follow it)
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 7 * DD + 0.00008], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD + 0.00008]])] };

/** The app on a computer or a phone (o.dev), its user (o.user); o.other: a phone with a project of its own and not this one. The toast hidden (shown for a
 *  screenshot). */
async function open(o) {
  const mine = !o.other, ctx = await browser.newContext({ ...o.dev, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, FIBERS }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, ...(LINKS.length ? { fibers: FIBERS } : {}), cables24: true } } }));
  }, { RECS: mine ? RECS : [{ ...RECS[0], id: 'q1', project: OTHER, poleId: 'CC-9901' }], NAME: mine ? NAME : OTHER, USER: o.user, LINKS: mine ? LINKS : [], FIBERS });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast.noToast, body.noToast #toast{display:none!important}' }); await page.evaluate(() => document.body.classList.add('noToast'));
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  return { ctx, page, errors };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name) }); } };
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1100);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  if (await page.evaluate(() => !document.getElementById('askBox').hidden && /to make/.test(document.getElementById('askTitle').textContent))) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); } // (the reminder of the plans to make: Later)
  await page.evaluate(([la, lo]) => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.45, r.width * 0.5, r.height * 0.5); }, [LA0 + 0.0007, LO0 + 0.0013]);
}
/** Until a plan is shown, not being made, and (when) as wanted; Edit on. */
async function shown(page, when) {
  let s = null; for (let i = 0; i < 480; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && (!when || when(s))) { await page.waitForTimeout(300); await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  const R = await page.evaluate(() => { const r = document.getElementById('drawCanvas').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; });
  const mx = Math.min(80, R.w * 0.2), my = Math.min(200, R.h * 0.25);
  if (m.x < R.l + mx || m.x > R.l + R.w - mx * 2 || m.y < R.t + my || m.y > R.t + R.h - my * 1.2) { await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(80); m = (await mvOf(page)).items.find((x) => x.id === id); }
  return m;
}
async function select(page, id) {
  const m = await see(page, id);
  for (let k = 1; k <= 6; k++) { await page.mouse.click(m.x, m.y); await page.waitForTimeout(360); const s = (await mvOf(page)).sels; if (s.length === 1 && s[0] === id) return m; }
  throw new Error(`${id} not selected: ${JSON.stringify((await mvOf(page)).sels)}`);
}
async function drag(page, x, y, dx, dy) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); }
const dragBy = async (page, id, dx, dy) => { const m = await select(page, id); await drag(page, m.x, m.y, dx, dy); await page.waitForTimeout(300); };
const tool = async (page, id, a) => { await select(page, id); await page.evaluate((x) => document.querySelector(`#drawTb [data-a="${x}"]`).click(), a); await page.waitForTimeout(300); };
const colour = async (page, id, v) => { await tool(page, id, 'color'); await page.evaluate((x) => document.querySelector(`#drawTbPal button[data-v="${x}"]`).click(), v); await page.waitForTimeout(300); };
/** A text of the user's own on the plan, as Add text keeps it. */
const note = (page, n) => page.evaluate(([p, x]) => { const S = window.__polecam.S, m = S.meta[p]; S.meta[p] = { ...m, drwNotes: [...(m.drwNotes || []), x] }; window.__polecam.persist(); }, [NAME, n]);
/** A record changed and saved (its time: now). */
const recEdit = (page, id, patch) => page.evaluate(async ([i, pa]) => {
  const p = window.__polecam.points.find((q) => q.id === i); Object.assign(p, pa, { updated: new Date().toISOString() });
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'); tx.objectStore('points').put(JSON.parse(JSON.stringify(p))); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
}, [id, patch]);
const recOf = (page, id) => page.evaluate((x) => { const p = window.__polecam.points.find((q) => q.id === x); return p ? JSON.parse(JSON.stringify(p)) : null; }, id);
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n || NAME);
const ED = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'drwNotes', 'mvOrder', 'planGrid', 'autoOff'];
const edOf = (M) => Object.fromEntries(ED.filter((k) => M && M[k] != null).map((k) => [k, M[k]]));
/** The Drawing's edits as a set to compare (the draw order by its items, the notes by id; each store's keys in order). */
const edSet = (M) => { const E = edOf(M), o = {}; for (const [k, v] of Object.entries(E)) { if (k === 'planGrid') continue; o[k] = k === 'mvOrder' ? v.map((x) => `${x.id}:${x.op}`).sort() : k === 'drwNotes' ? [...v].sort((a, b) => (a.id < b.id ? -1 : 1)) : Object.fromEntries(Object.keys(v).sort().map((q) => [q, v[q]])); } return o; };

/* ---------- the splicing details (the page's own save, as the page makes it) and the CEF plan ---------- */
async function frameOf(page, re) { let fr = null; for (let i = 0; i < 100 && !fr; i++) { await page.waitForTimeout(250); fr = page.frames().find((f) => re.test(f.url())); } assert.ok(fr, `the frame ${re}`); return fr; }
/** The splicing details opened, saved as the page saves (change: the work as kept now → as the user leaves it), closed. */
async function spliceEdit(page, change) {
  await closeAll(page);
  assert.equal(await page.evaluate(() => window.__polecam.splice.open()), true, 'the splicing details open');
  const fr = await frameOf(page, /vendor\/splice\/splice\.html/); await fr.waitForFunction(() => window.AskPage && window.AskPage.state && window.AskPage.state.A, null, { timeout: 30000 });
  const k = await splOf(page), s = change(k ? { A: k.A, D: k.D, E: k.E, title: k.title, set: k.set } : { A: { v: 1 }, D: {}, E: {}, title: {}, set: { tube: 'lowest' } });
  const r = await page.evaluate((x) => JSON.parse(JSON.stringify(window.__spliceHost.save({ v: 2, ...x }))), s); assert.deepEqual(r, { ok: true, msg: '' }, 'saved');
  await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(500);
}
const splOf = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.splice.of2() || null)));
const splWork = (s) => (s ? { A: s.A, D: s.D, E: s.E, title: s.title, set: s.set } : null);
const CEF_ID = 'cefDEMO1';
/** The tower site's CEF plan saved as the CEF editor saves it (change: its drawing as kept now → as the user leaves it). */
async function cefEdit(page, change) { const p = await cefOf(page), sk = change(p ? JSON.parse(JSON.stringify(p.sk)) : null); await page.evaluate(([id, x]) => window.__polecam.cef.put(window.__polecam.S.project, id, x, { pin: 't1' }), [CEF_ID, sk]); }
const cefOf = (page) => page.evaluate((id) => { const m = window.__polecam.S.meta[window.__polecam.S.project], p = m && m.cef && m.cef.plans.find((x) => x.id === id); return p ? JSON.parse(JSON.stringify(p)) : null; }, CEF_ID);

/* ---------- Share, as a person shares and opens ---------- */
/** Projects › the card's Share: The whole project (the only choice since beta 7.57), then Save (the website downloads the file). Returns the file's path. */
async function share(page, pick, file) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, NAME);
  let asked = null; for (let i = 0; i < 80 && !asked; i++) { await page.waitForTimeout(150); asked = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : document.getElementById('askBox').textContent)); }
  assert.ok(asked, 'Share asks what to share');
  await page.evaluate((p) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => /^The whole project/.test(x.textContent)); if (!b) throw new Error(`no ${p}: ${B.map((x) => x.textContent)}`); b.click(); }, pick);
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = path.join(TMP, file); await dl.saveAs(p); await closeAll(page); await page.waitForTimeout(300); return p;
}
/** A file brought in. The project is not on the phone: Projects › Open shared, its question (what the file holds) answered with Open. It is: the two
 *  copies put together as the team mailbox does it (shots: the question, or the Drawing before; and what is said after, toast shown). */
async function receive(page, file, shots) {
  await closeAll(page); const here = await page.evaluate((n) => window.__polecam.S.projects.includes(n), NAME);
  if (here) {
    if (shots) await shot(page, shots[0]);
    const r = await page.evaluate((b64) => window.__polecam.shareOpen.merge(b64), fs.readFileSync(file).toString('base64')); await page.waitForTimeout(900);
    if (shots) await shot(page, shots[1]);
    return { asked: null, said: r.said, result: r.result };
  }
  if (shots) await page.evaluate(() => document.body.classList.remove('noToast'));
  await page.setInputFiles('#sharedInput', file);
  let asked = null; for (let i = 0; i < 80 && !asked; i++) { await page.waitForTimeout(150); asked = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, b: document.getElementById('askBox').textContent })); }
  assert.ok(asked, 'asked before it is opened'); if (shots) await shot(page, shots[0]);
  await page.evaluate(() => document.querySelector('#askBox .row button.primary').click());
  for (let i = 0; i < 160; i++) { await page.waitForTimeout(150); if (await page.evaluate((n) => window.__polecam.S.projects.includes(n) && document.getElementById('busy').hidden, NAME)) break; }
  await page.waitForTimeout(900); const said = await page.evaluate(() => { const t = document.getElementById('toast'); return t ? t.textContent : ''; });
  if (shots) { await shot(page, shots[1]); await page.evaluate(() => document.body.classList.add('noToast')); }
  return { asked, said };
}
/** The project's state that a share's merge makes (its bookkeeping of files received left out): meta, records, to compare before and after. */
const stateOf = async (page) => { const { recv, updates, shares, syncIn, chg, ...m } = await metaOf(page); return { m, recs: await page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === n).sort((a, b) => (a.id < b.id ? -1 : 1)))), NAME) }; };

/* ---------- a file as an app before this one makes it (a stored ZIP rewritten) ---------- */
function zipFiles(buf) {
  const out = new Map(); let i = 0;
  while (i + 30 <= buf.length && buf.readUInt32LE(i) === 0x04034b50) { const m = buf.readUInt16LE(i + 8), n = buf.readUInt32LE(i + 18), ln = buf.readUInt16LE(i + 26), lx = buf.readUInt16LE(i + 28), nm = buf.toString('utf8', i + 30, i + 30 + ln), d = i + 30 + ln + lx; assert.equal(m, 0, 'stored'); out.set(nm, Buffer.from(buf.subarray(d, d + n))); i = d + n; }
  return out;
}
function zipOf(files) {
  const loc = [], cen = []; let off = 0;
  for (const [nm, data] of files) { const n = Buffer.from(nm, 'utf8'), crc = zlib.crc32(data) >>> 0, h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8); h.writeUInt32LE(0, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10); c.writeUInt32LE(0, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    loc.push(h, n, data); cen.push(c, n); off += 30 + n.length + data.length; }
  const cd = Buffer.concat(cen), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.size, 8); e.writeUInt16LE(files.size, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cd, e]);
}

test('(stage 40, item 159) two users\' copies of one project put together (the team mailbox\'s way): each one\'s Drawing edits, splicing details, CEF plan and records are kept; Undo after an import takes back only one\'s own; the same file twice changes nothing; a file of an app before this one as before', { timeout: 900000 }, async () => {
  const J = await open({ user: JUAN, dev: COMPUTER }), a = J.page;
  // ---- Juan: the Drawing, the splicing details, the CEF plan, a record; then the whole project shared
  await drawing(a); await shown(a);
  await dragBy(a, 'lbl:s5', 90, -70); await tool(a, 'lbl:s6', 'hide'); await tool(a, 'lbl:s3', 'front'); await colour(a, 'lbl:s7', '1');
  await note(a, { id: 'ntJ', kind: 'text', at: [787380.5, 786150.25], lines: ['DEMO NOTE JUAN'] });
  await spliceEdit(a, () => ({ A: { v: 1, started: true, start: 's1', spl: { 'demo-k1': { t: [1, 2] }, 'demo-k3': { t: [5] } } }, D: {}, E: { sld: { 'lbl:s2': { dx: 2, dy: 3 } } }, title: { note: 'DEMO JUAN' }, set: { tube: 'lowest' } }));
  await cefEdit(a, () => ({ v: 1, site: { id: 'DEMO SITE MIN9001', h: 30 }, gates: [], els: [{ id: 'e1', k: 'odf', x: 1, y: 2 }, { id: 'e2', k: 'cab', x: 5, y: 6 }], lab: { e1: { t: 'ODF DEMO A' }, e2: { t: 'CABINET DEMO B' } }, photos: [] }));
  await recEdit(a, 's2', { notes: 'DEMO NOTE JUAN' });
  const MJ0 = await metaOf(a), SJ0 = await splOf(a), CJ0 = await cefOf(a);
  assert.ok(MJ0.lblPin.s5 && MJ0.mvHide['lbl:s6'] && MJ0.mvStyle['lbl:s7'] && MJ0.mvOrder.some((x) => x.id === 'lbl:s3') && MJ0.drwNotes.length === 1, `Juan's Drawing edits: ${JSON.stringify(edOf(MJ0))}`);
  assert.ok(SJ0.T && SJ0.G && SJ0.A.started, 'the splicing details kept with their parts’ dates'); assert.ok(CJ0.T && CJ0.G, 'the CEF plan with its parts’ dates');
  const f0 = await share(a, 'whole', 'DEMO_JUAN_whole_1.zip');

  // ---- Maria (phone): opens it; everything of Juan's there; the plan she sees is Juan's
  const M = await open({ user: MARIA, dev: PHONE, other: true }), b = M.page;
  const r0 = await receive(b, f0, ['phone-1-maria-opens-juans-project.png', 'phone-2-maria-opened.png']);
  assert.match(r0.asked.b, /Splicing details: yes/, 'the question says the splicing details come with it'); assert.match(r0.asked.b, /CEF plans: 1/);
  const MB0 = await metaOf(b);
  assert.deepEqual(edSet(MB0), edSet(MJ0), 'Maria’s Drawing edits: Juan’s, each one');
  assert.deepEqual(splWork(await splOf(b)), splWork(SJ0), 'the splicing details: Juan’s'); assert.deepEqual((await cefOf(b)).sk, CJ0.sk, 'the CEF plan: Juan’s');
  assert.equal((await recOf(b, 's2')).notes, 'DEMO NOTE JUAN', 'the record Juan changed');
  await drawing(a); await shown(a); await drawing(b); await shown(b);
  const hashA = await a.evaluate(() => window.__polecam.drwPlanHash()), hashB = await b.evaluate(() => window.__polecam.drwPlanHash());
  const byHand = async (page) => (await mvOf(page)).items.filter((m) => ['lbl:s5', 'lbl:s6', 'lbl:s7', 'lbl:s3'].includes(m.id)).map((m) => [m.id, m.box.map((v) => +(+v).toFixed(2))]).sort();
  assert.deepEqual(await byHand(b), await byHand(a), 'Juan’s items on Maria’s plan where Juan left them'); assert.ok(hashA && hashB, 'both plans drawn');
  await shot(b, 'phone-3-maria-drawing-with-juans-edits.png');

  // ---- Maria moves a number; Juan's next changes come; Maria's Undo takes back only hers
  await dragBy(b, 'num:s9', -40, 35); assert.ok((await metaOf(b)).numPin.s9, 'Maria’s move');
  await drawing(a); await shown(a); await dragBy(a, 'lbl:s8', 70, -50); await recEdit(a, 's5', { notes: 'DEMO JUAN 2' });
  const f1 = await share(a, 'whole', 'DEMO_JUAN_whole_2.zip');
  await receive(b, f1);
  const MB1 = await metaOf(b); assert.ok(MB1.lblPin.s8 && MB1.lblPin.s5 && MB1.numPin.s9, `Juan's update with Maria's own move: ${JSON.stringify(edOf(MB1))}`);
  await drawing(b); await shown(b);
  assert.deepEqual((await mvOf(b)).undo, ['number moved'], 'Undo: Maria’s own move');
  await b.click('#drawUndo'); await b.waitForTimeout(900);
  const MB2 = await metaOf(b);
  assert.ok(!MB2.numPin || !MB2.numPin.s9, 'Undo took back Maria’s move');
  assert.deepEqual([MB2.lblPin.s5, MB2.lblPin.s8, MB2.mvHide['lbl:s6'], MB2.mvStyle['lbl:s7']], [MJ0.lblPin.s5, MB1.lblPin.s8, true, MJ0.mvStyle['lbl:s7']], 'Juan’s edits stay after Maria’s Undo (before: they were taken back with it and went back to Juan as deletions)');
  assert.ok(MB2.mvOrder.some((x) => x.id === 'lbl:s3') && MB2.drwNotes.some((n) => n.id === 'ntJ'), 'Juan’s draw order and text stay');
  const gone = (await b.evaluate(() => window.__polecam.drwShare.dates())).gone;
  assert.deepEqual(Object.keys(gone).filter((k) => k !== 'numPin'), [], `nothing of Juan's dated as taken away: ${JSON.stringify(gone)}`);

  // ---- Maria's own edits, then the whole project back to Juan; Juan goes on meanwhile
  await dragBy(b, 'num:s11', -40, 35); await tool(b, 'lbl:s12', 'hide'); await colour(b, 'lbl:s13', '2'); await tool(b, 'lbl:s9', 'front');
  await note(b, { id: 'ntM', kind: 'text', at: [787420.75, 786160.5], lines: ['DEMO NOTE MARIA'] });
  await spliceEdit(b, (s) => { s.A.spl['demo-k2'] = { t: [3] }; s.E.sld['lbl:s2'] = { ...s.E.sld['lbl:s2'], size: 3.5 }; delete s.A.spl['demo-k3']; return s; });
  await cefEdit(b, (sk) => { sk.lab.e2 = { t: 'CABINET DEMO B2' }; sk.els = sk.els.map((e) => (e.id === 'e2' ? { ...e, x: 7 } : e)); return sk; });
  await recEdit(b, 's3', { notes: 'DEMO NOTE MARIA' }); await recEdit(b, 's4', { notes: 'DEMO MARIA FIRST' });
  const MB3 = await metaOf(b), SB3 = await splOf(b);
  await drawing(b); await shown(b); await shot(b, 'phone-4-maria-drawing-her-edits.png');
  const f2 = await share(b, 'whole', 'DEMO_MARIA_whole_1.zip');
  await drawing(a); await shown(a); await dragBy(a, 'lbl:s10', 60, -60);
  await spliceEdit(a, (s) => { s.A.spl['demo-k1'] = { t: [1, 2, 4] }; s.title.note = 'DEMO JUAN 2'; return s; });
  await cefEdit(a, (sk) => { sk.lab.e1 = { t: 'ODF DEMO A2' }; return sk; });
  await recEdit(a, 's4', { notes: 'DEMO JUAN LATER' });
  await a.evaluate(() => { const S = window.__polecam.S; S.plStyle = { ...(S.plStyle || {}), num: { h: 5, d: 8, g: 2, color: 3 } }; window.__polecam.persist(); }); // (his Plan style changed after his share)
  const MJ1 = await metaOf(a);

  // ---- Juan opens Maria's file: both users' changes
  const r2 = await receive(a, f2, ['computer-1-juan-opens-marias-project.png', 'computer-2-juan-merged.png']);
  assert.match(r2.said, /Drawing edits? added, yours kept/, `said after: ${r2.said}`); assert.match(r2.said, /Splicing details: \d+ changes? from Maria Demo added, yours kept/, r2.said);
  assert.match(r2.said, /CEF plan of DEMO SITE MIN9001: \d+ changes? from Maria Demo added, yours kept/, r2.said);
  const MJ2 = await metaOf(a), EJ = edSet(MJ2);
  assert.deepEqual(await a.evaluate(() => JSON.parse(JSON.stringify((window.__polecam.S.plStyle || {}).num || null))), { h: 5, d: 8, g: 2, color: 3 }, 'Juan\u2019s Plan style, changed after his share, kept (Maria\u2019s file carried the older one he had sent)');
  assert.deepEqual([MJ2.lblPin.s5, MJ2.lblPin.s8, MJ2.lblPin.s10], [MJ0.lblPin.s5, MJ1.lblPin.s8, MJ1.lblPin.s10], 'Juan’s labels where he put them');
  assert.ok(MJ2.mvHide['lbl:s6'] && MJ2.mvHide['lbl:s12'], 'hidden: Juan’s and Maria’s'); assert.deepEqual([MJ2.mvStyle['lbl:s7'], MJ2.mvStyle['lbl:s13']], [MJ0.mvStyle['lbl:s7'], MB3.mvStyle['lbl:s13']], 'both colours');
  assert.deepEqual(MJ2.numPin, { s11: MB3.numPin.s11 }, 'Maria’s number; the one she took back stays taken back');
  assert.deepEqual(EJ.mvOrder, ['lbl:s3:front', 'lbl:s9:front'], 'the draw order: both'); assert.deepEqual(EJ.drwNotes.map((n) => n.id), ['ntJ', 'ntM'], 'both texts');
  const SJ2 = await splOf(a);
  assert.deepEqual(SJ2.A.spl, { 'demo-k1': { t: [1, 2, 4] }, 'demo-k2': { t: [3] } }, 'the splicing answers: Juan’s later one, Maria’s new one, the one Maria took away');
  assert.deepEqual(SJ2.E.sld['lbl:s2'], { dx: 2, dy: 3, size: 3.5 }, 'one text: Juan’s move and Maria’s text format'); assert.equal(SJ2.title.note, 'DEMO JUAN 2');
  const CJ2 = await cefOf(a);
  assert.deepEqual(CJ2.sk.lab, { e1: { t: 'ODF DEMO A2' }, e2: { t: 'CABINET DEMO B2' } }, 'the CEF labels: each one’s'); assert.equal(CJ2.sk.els.find((e) => e.id === 'e2').x, 7, 'Maria’s element moved');
  assert.deepEqual(await Promise.all(['s2', 's3', 's4', 's5'].map(async (i) => (await recOf(a, i)).notes)), ['DEMO NOTE JUAN', 'DEMO NOTE MARIA', 'DEMO JUAN LATER', 'DEMO JUAN 2'], 'the records: each one’s, the later of the one both changed');
  await drawing(a); await shown(a); await shot(a, 'computer-3-juan-drawing-merged.png');
  const nj = (await mvOf(a)).items.find((m) => m.id === 'num:s11'); assert.ok(nj, 'Maria\u2019s number on Juan\u2019s plan');

  // ---- the same file again: nothing changes
  const st0 = await stateOf(a); const r3 = await receive(a, f2); const st1 = await stateOf(a);
  assert.deepEqual(st1, st0, 'Maria’s file opened twice: the project as it was'); assert.doesNotMatch(r3.said, /(edits?|changes? from .*) added/, `nothing added: ${r3.said}`);

  // ---- sent on to Maria (Share's file of several projects) and Juan's backup on her phone: she has the same as Juan
  const zB = await a.evaluate((n) => window.__polecam.drwShare.zip(n), NAME), fB = path.join(TMP, 'G-eSAA_DEMO_1_projects.zip'); fs.writeFileSync(fB, Buffer.from(zB, 'base64'));
  const rB = await receive(b, fB, ['phone-5-maria-opens-merged.png', 'phone-6-maria-merged.png']);
  assert.match(rB.said, /Drawing edits? added, yours kept/, `said after: ${rB.said}`); assert.match(rB.said, /Splicing details: \d+ changes? from Juan Demo added, yours kept/, rB.said);
  const MB4 = await metaOf(b);
  assert.deepEqual(edSet(MB4), EJ, 'Maria’s Drawing edits: the same as Juan’s');
  assert.deepEqual(splWork(await splOf(b)), splWork(SJ2), 'the splicing details: the same'); assert.deepEqual((await cefOf(b)).sk, CJ2.sk, 'the CEF plan: the same');
  assert.deepEqual(await Promise.all(['s2', 's3', 's4', 's5'].map(async (i) => (await recOf(b, i)).notes)), ['DEMO NOTE JUAN', 'DEMO NOTE MARIA', 'DEMO JUAN LATER', 'DEMO JUAN 2'], 'the records: the same');
  await drawing(b); await shown(b); await shot(b, 'phone-7-maria-drawing-merged.png');
  // (Juan's backup restored on her phone: asked Replace, Keep both or Cancel, tests/regression/share-replace-keepboth.spec.cjs)

  // ---- a file from an app before this one (no parts' dates; the draw order as one list): opened as before
  const z = zipFiles(fs.readFileSync(f2)), key = [...z.keys()].find((k) => /points\.json$/.test(k)), P = JSON.parse(z.get(key).toString('utf8'));
  const later = new Date(Date.now() + 3600000).toISOString(), s2 = P.meta.splice2, c2 = P.meta.cef.plans[0];
  assert.ok(s2.T && c2.T, 'this app\u2019s file: the parts\u2019 dates in it');
  delete s2.T; delete s2.G; s2.at = later; s2.by = 'DEMO OLDER APP'; s2.A = { ...s2.A, spl: { 'demo-k1': { t: [9] } } };
  delete c2.T; delete c2.G; c2.at = later; c2.by = 'DEMO OLDER APP'; c2.sk = { ...c2.sk, lab: { e1: { t: 'ODF OLDER APP' } } };
  assert.ok(P.drawing.at.mvOrder, 'the draw order dated in the file'); P.drawing.at.mvOrder = { '*': Object.values(P.drawing.at.mvOrder).sort().pop() }; if (P.drawing.gone) delete P.drawing.gone.mvOrder;
  z.set(key, Buffer.from(JSON.stringify(P), 'utf8')); const fO = path.join(TMP, 'DEMO_MARIA_OLDER_APP.zip'); fs.writeFileSync(fO, zipOf(z));
  const rO = await receive(a, fO);
  assert.match(rO.said, /CEF plan of DEMO SITE MIN9001: taken from DEMO OLDER APP/, `the CEF plan, whole, as before: ${rO.said}`); assert.match(rO.said, /Splicing details: taken from DEMO OLDER APP/, rO.said);
  const SO = await splOf(a); assert.deepEqual(SO.A.spl, { 'demo-k1': { t: [9] } }, 'the splicing details: taken whole, the one saved later (as before)'); assert.equal(SO.by, 'DEMO OLDER APP');
  assert.deepEqual((await cefOf(a)).sk.lab, { e1: { t: 'ODF OLDER APP' } }, 'the CEF plan: taken whole (as before)');
  assert.deepEqual(edSet(await metaOf(a)).mvOrder, EJ.mvOrder, 'the draw order of an older app\u2019s file: both items kept');

  assert.deepEqual(J.errors, []); assert.deepEqual(M.errors, []);
  await J.ctx.close(); await M.ctx.close();
});
