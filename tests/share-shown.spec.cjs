/* (beta 7.50, shares shown) A shared project's Drawing edits are shown on the other phone, or it says why not. Run: node --test tests/share-shown.spec.cjs
   (beta 7.57, no merge, matching shares) What changed here since: a shared project is opened whole (Open; where the phone has it: Replace, Keep both or
   Cancel, tests/regression/share-replace-keepboth.spec.cjs), Share sends the whole project only, the plan template travels with the file (a phone with no template shows the
   sender's plan at once; the notice below is for a file of an app before that), and a newer app's file is not opened at all (update first).
   The owner (11 Dec, beta 7.49, with a project shared whole): "project edits on the drawing regarding
   elements position, orientation, color and etc is not shown if the user shared the project to its co worker ... it generally generates a new drawing
   forgetting all of the changes made by the other users ... the app projects should be shareable and able to remember on the updates and changes on the
   project file zip being shared".
   Found with the owner's file on a second phone: every edit arrives and is kept, and the plan made there is the sender's when that phone has the plan
   template. A phone with no plan template showed the simple drawing in its place without a word (none of the edits on it); a phone with an older app reads
   only what it knows; and the region and start date changed later did not reach a phone that already had the project.
   Two made-up users, Juan on a computer (1366 x 768) and Maria on a phone (390 x 844), the made-up As-Plan project of drawing-share.spec.cjs (14 poles, a
   tower, a closure, a NAP) and the made-up template with the plan's blocks:
   - A file's app against this one (newer: a later version; the same version: a later beta between two G-eSAA Betas).
   - Juan moves a label, colours one and hides one, and shares the whole project. Maria's phone has no plan template: the question before the file is opened
     says so; her Drawing shows the simple drawing and says why, with the number of edits kept and Load file; every edit is in her copy. She loads the
     template from the notice: the plan is made at once, the notice goes, and the plan is Juan's, item for item.
   - The file as this app makes it (the template in it) on a phone with no template: the plan is Juan's at once, and the phone still has no template of its own.
   - The same file as a newer app makes it: not opened (update the app first); Close leaves the phone as it was.
   - Juan changes the project's region and start date and shares again: Replace gives Maria's copy them; a region she changes later stays with Cancel and
     goes with Replace, as the question says.
   Screenshots (SHOTS_DIR=folder). Uses isolated browser profiles and a local HTTP server; every name, number and place is made up. */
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

const root = path.resolve(__dirname, '..', 'app');
const SEED_FILE = path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), SEED_BL = fs.readFileSync(SEED_FILE, 'utf8'); // (the made-up template with the plan's blocks)
const SHOTS = process.env.SHOTS_DIR || null; // (screenshots for a person to look at: SHOTS_DIR=folder)
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-share-shown-'));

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

const NAME = 'DEMO SHARE SHOWN', OTHER = 'DEMO MARIA OWN', T0 = '2026-11-01T08:00:00.000Z';
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' }, MARIA = { name: 'Maria Demo', mobile: '09170000002', email: 'maria@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const COMPUTER = { viewport: { width: 1366, height: 768 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const POLES = []; for (let i = 0; i < 14; i++) POLES.push([`s${i + 1}`, `CC-${9001 + i}`, LA0 + (i > 7 ? (i - 7) * DD : 0), LO0 + Math.min(i, 7) * DD]);
const ON = { s2: { closure: true, closureId: 'CL-9001', boq: { owner: 'Electric', clamp: '8-10', clo: '24C', cloSt: 'New' } }, s4: { status: 'Existing' },
  s10: { nap: true, napId: 'NAP-9001', boq: { owner: 'Electric', clamp: '8-10', napType: 'NAP 1x8', napSt: 'New' } } };
const RECS = POLES.map(([id, poleId, lat, lon], i) => ({ id, project: NAME, element: 'Pole', poleId, poleType: 'Concrete', status: 'Proposed', lat, lon, accuracy: 4.2, created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: JUAN.name, boq: { owner: 'Electric', clamp: '8-10' }, ...(ON[id] || {}) }))
  .concat([{ id: 't1', project: NAME, element: 'Site', siteKind: 'Tower', poleId: 'DEMO SITE MIN9001', status: 'Existing', lat: LA0, lon: LO0 - 1.2 * DD, accuracy: 4.2, created: '2026-11-01T08:30:00.000Z', updated: T0, takenAt: T0, by: JUAN.name, boq: {} }]);
const LINKS = [['t1', 's1', 'F12'], ...POLES.slice(1).map((p, i) => [POLES[i][0], p[0], 'F12'])];
const way = (id, name, hw, pts) => ({ type: 'way', id, tags: { highway: hw, name }, geometry: pts.map(([lat, lon]) => ({ lat, lon })) });
const OVERPASS = { version: 0.6, elements: [way(1, 'MADE-UP ST', 'residential', [[LA0 - 0.00008, LO0 - 0.0006], [LA0 - 0.00008, LO0 + 7 * DD + 0.00008]]),
  way(2, 'SAMPLE AVE', 'tertiary', [[LA0 - 0.00008, LO0 + 7 * DD + 0.00008], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD + 0.00008]])] };
/* (the roads another phone gets by itself, at another time: OpenStreetMap edited since) and (Juan's, got again later: a lane added) */
const OVERPASS_B = { version: 0.6, elements: [way(11, 'OTHER RD', 'residential', [[LA0 + 0.00012, LO0 - 0.0006], [LA0 + 0.00012, LO0 + 7 * DD - 0.0001]]),
  way(12, 'ELSEWHERE BLVD', 'tertiary', [[LA0 + 0.00012, LO0 + 7 * DD - 0.0001], [LA0 + 6 * DD + 0.0006, LO0 + 7 * DD - 0.0001]])] };
const OVERPASS_A2 = { version: 0.6, elements: [...OVERPASS.elements, way(3, 'NEW LANE', 'residential', [[LA0 + 2 * DD, LO0 + 7 * DD + 0.00008], [LA0 + 2 * DD, LO0 + 7 * DD + 0.0009]])] };

/** The app on a computer or a phone (o.dev), its user (o.user); o.other: a phone with a project of its own and not this one; o.noTpl: no plan template on it
 *  (a new phone whose admin shared none: the Simple drawing until one is loaded). */
async function open(o) {
  const mine = !o.other, RD = o.roads || { cur: OVERPASS }, ctx = await browser.newContext({ ...o.dev, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true }); // (o.roads: { cur }: what OpenStreetMap answers this phone now)
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(RD.cur) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, noTpl }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: noTpl ? { dxfPdf: false, dxfCef: false, planOut: 'files' } : { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' },
      meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true } } }));
  }, { RECS: mine ? RECS : [{ ...RECS[0], id: 'q1', project: OTHER, poleId: 'CC-9901' }], NAME: mine ? NAME : OTHER, USER: o.user, LINKS: mine ? LINKS : [], noTpl: !!o.noTpl });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast.noToast, body.noToast #toast{display:none!important}' }); await page.evaluate(() => document.body.classList.add('noToast'));
  if (!o.noTpl) await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, SEED_BL);
  return { ctx, page, errors };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name) }); } };
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const pl = (page) => page.evaluate(() => window.__polecam.drwPlan());
const mvOf = (page) => page.evaluate(() => window.__polecam.drwMv());
const noPlan = (page) => page.evaluate(() => window.__polecam.noPlan());
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n || NAME);
async function drawing(page) {
  await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1100);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  if (await page.evaluate(() => !document.getElementById('askBox').hidden && /to make/.test(document.getElementById('askTitle').textContent))) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); } // (the reminder of the plans to make: Later)
}
/** Until a plan is shown and not being made; edit: Edit on. */
async function shown(page, edit) {
  let s = null; for (let i = 0; i < 480; i++) { await page.waitForTimeout(250); s = await pl(page); if (s && s.on && !s.busy && !s.pending) { await page.waitForTimeout(300); if (edit) await editOn(page); return pl(page); } }
  throw new Error(`no plan shown: ${JSON.stringify(s)}`);
}
async function see(page, id) {
  let m = (await mvOf(page)).items.find((x) => x.id === id); for (let k = 0; k < 150 && !m; k++) { await page.waitForTimeout(100); m = (await mvOf(page)).items.find((x) => x.id === id); } assert.ok(m, `${id} on the plan`);
  await page.evaluate(([X, Y]) => { window.__polecam.drwView({ cx: X, cy: Y, sc: 6 }); window.__polecam.drwRedraw(); }, [m.box[0], m.box[1]]); await page.waitForTimeout(120);
  return (await mvOf(page)).items.find((x) => x.id === id);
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
const ED = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'drwNotes', 'mvOrder'];
const edOf = (M) => Object.fromEntries(ED.filter((k) => M && M[k] != null).map((k) => [k, M[k]]));
/** The plan shown: each item's box (4 decimals) and how it was placed, by id. */
const planOf = async (page) => Object.fromEntries((await mvOf(page)).items.map((m) => [m.id, { how: m.how, box: m.box.map((v) => +(+v).toFixed(3)) }]));
/** Two plans the same, item for item (places within 1 cm). */
function samePlan(A, B, msg) {
  assert.deepEqual(Object.keys(A).sort(), Object.keys(B).sort(), `${msg}: the same items`);
  const off = Object.keys(A).filter((id) => A[id].how !== B[id].how || A[id].box.some((v, k) => Math.abs(v - B[id].box[k]) > 0.01));
  assert.deepEqual(off, [], `${msg}: every item where and as the sender has it`);
}

/* ---------- Share, as a person shares and opens ---------- */
/** Projects › the card's Share: The whole project (or what: Only the changes), then Save (the website downloads the file). Returns the file's path;
 *  share.asked: what Share said. (beta 7.57: the whole project is the only choice.) */
async function share(page, file, what) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, NAME);
  let asked = null; for (let i = 0; i < 80 && !asked; i++) { await page.waitForTimeout(150); asked = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : document.getElementById('askBox').textContent)); }
  assert.ok(asked, 'Share asks what to share'); share.asked = asked;
  await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => new RegExp(w).test(x.textContent)); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, what || '^The whole project');
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = path.join(TMP, file); await dl.saveAs(p); await closeAll(page); await page.waitForTimeout(300); return p;
}
/** Projects › Open shared: the file chosen; the question as asked (t: its title, b: all of it, btns); answered with the button named (pick). */
async function receive(page, file, pick, shotName) {
  await closeAll(page);
  await page.setInputFiles('#sharedInput', file);
  let asked = null; for (let i = 0; i < 80 && !asked; i++) { await page.waitForTimeout(150); asked = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, b: document.getElementById('askBox').innerText, btns: [...document.querySelectorAll('#askBox .row button')].map((x) => x.textContent.trim()) })); }
  assert.ok(asked, 'asked before it is opened'); if (shotName) await shot(page, shotName);
  await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, pick);
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; }
  await page.waitForTimeout(900); return asked;
}
/* ---------- a file as another app makes it (a stored ZIP rewritten) ---------- */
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

test('a shared project’s Drawing edits are shown on the other phone, or it says why not', { timeout: 900000 }, async () => {
  const A = await open({ dev: COMPUTER, user: JUAN }), a = A.page;
  const B = await open({ dev: PHONE, user: MARIA, other: true, noTpl: true }), b = B.page;

  /* --- a file's app against this one --- */
  const newer = (by, me) => a.evaluate(([x, y]) => window.__polecam.fileNewer(x, y), [by, me]);
  assert.equal(await newer({ app: 'G-eSAA 2.45.51' }, { app: '2.45.45', beta: '' }), true, 'a later version is newer');
  assert.equal(await newer({ app: 'G-eSAA 2.45.45' }, { app: '2.45.45', beta: '' }), false, 'the same version is not');
  assert.equal(await newer({ app: 'G-eSAA 2.45.45' }, { app: '2.45.51', beta: '7.49' }), false, 'an earlier version is not');
  assert.equal(await newer({ app: 'G-eSAA 2.46.0' }, { app: '2.45.99', beta: '' }), true, 'compared part by part');
  assert.equal(await newer({ app: 'G-eSAA 2.45.52', beta: '7.50' }, { app: '2.45.52', beta: '7.49' }), true, 'the same version: a later beta');
  assert.equal(await newer({ app: 'G-eSAA 2.45.52', beta: '7.10' }, { app: '2.45.52', beta: '7.9' }), true, 'beta 7.10 is after beta 7.9');
  assert.equal(await newer({ app: 'G-eSAA 2.45.52', beta: '7.9' }, { app: '2.45.52', beta: '7.10' }), false, 'and not the other way');
  assert.equal(await newer({ app: 'G-eSAA 2.45.52', beta: '7.50' }, { app: '2.45.52', beta: '' }), false, 'G-eSAA of the same version: not said');
  assert.equal(await newer({}, { app: '2.45.52', beta: '' }), false, 'a file that names no app (an old one): not said');
  assert.equal(await newer(null), false, 'nothing known of it: not said');

  /* --- Juan edits his Drawing and shares the whole project --- */
  await drawing(a); await shown(a, true); assert.equal((await noPlan(a)).shown, false, 'Juan has the template: no notice on his Drawing');
  await dragBy(a, 'lbl:s5', 90, -70); await colour(a, 'lbl:s7', '1'); await tool(a, 'lbl:s6', 'hide'); await page0(a);
  const mA = await metaOf(a), EA = edOf(mA); assert.ok(EA.lblPin && EA.lblPin.s5 && EA.mvStyle && EA.mvStyle['lbl:s7'] && EA.mvHide && EA.mvHide['lbl:s6'], `Juan’s three edits: ${JSON.stringify(EA)}`);
  await shown(a); const PA = await planOf(a); assert.equal(PA['lbl:s5'].how, 'by hand', 'his label, placed by hand');
  await shot(a, 'share-shown-1-juan.png');
  const f1 = await share(a, 'DEMO_SHOWN_1.zip');

  const Z1 = zipFiles(fs.readFileSync(f1)), P1 = JSON.parse(Z1.get('p1/points.json').toString('utf8'));
  assert.ok(P1.tpl && P1.tpl.name === 'plan-seed-made-up-blocks.dxf' && [...Z1.keys()].some((k) => /^tpl\/.*\.dxf$/.test(k)), '(beta 7.57) the file carries the plan template');

  /* --- the file as an app before beta 7.57 made it (no plan template in it); Maria's phone has no plan template --- */
  const Z0 = new Map([...Z1].filter(([k]) => !k.startsWith('tpl/'))); delete P1.tpl; Z0.set('p1/points.json', Buffer.from(JSON.stringify(P1)));
  const f0 = path.join(TMP, 'DEMO_SHOWN_NO_TEMPLATE.zip'); fs.writeFileSync(f0, zipOf(Z0));
  const q1 = await receive(b, f0, 'Open', 'share-shown-2-maria-asked.png');
  assert.equal(q1.t, 'Project from Juan Demo'); assert.deepEqual(q1.btns, ['Cancel', 'Open']);
  assert.match(q1.b, /Drawing edits: 3/, `the Drawing's edits are in the file: ${q1.b}`);
  assert.match(q1.b, /Survey · 15 records · 0 photos/, 'the photos counted are the ones in the file');
  assert.match(q1.b, /Plan template: none in the file, and this phone has no plan template yet\. The Drawing’s edits are kept, and show on the plan once it has one/, 'said before the file is opened');
  assert.deepEqual(edOf(await metaOf(b)), EA, 'every edit of Juan’s is in Maria’s copy');
  await drawing(b); await b.waitForTimeout(2500);
  const s1 = await pl(b), n1 = await noPlan(b);
  assert.equal(s1.on, false, 'no template: the simple drawing'); assert.equal(n1.shown, true, 'and the Drawing says why');
  assert.equal(n1.why, 'tpl'); assert.equal(n1.edits, 3, 'the three edits kept');
  assert.match(n1.text, /^No plan template on this phone yet: this is the simple drawing\. This project’s 3 Drawing edits \(places, turns, colours\) are kept and will show on the plan\.$/, n1.text);
  assert.deepEqual(n1.btns, ['Load file…'], 'no admin’s template known: Load file only');
  await shot(b, 'share-shown-3-maria-no-template.png');

  /* --- she loads the template from the notice: the plan, with Juan's edits --- */
  const [fc] = await Promise.all([b.waitForEvent('filechooser'), b.click('#drawNoPlan [data-a="load"]')]); await fc.setFiles(SEED_FILE);
  await shown(b); const n2 = await noPlan(b); assert.equal(n2.shown, false, 'the plan is here: the notice is gone'); assert.equal(n2.why, null);
  samePlan(await planOf(b), PA, 'Maria’s plan is Juan’s');
  await shot(b, 'share-shown-4-maria-plan.png');

  /* --- (beta 7.57) the file as this app makes it, on a phone with no plan template: Juan's template comes with it, the plan is his at once --- */
  const D = await open({ dev: PHONE, user: { ...MARIA, name: 'Ana Demo', mobile: '09170000004', email: 'ana@demo-contractor.example' }, other: true, noTpl: true }), d = D.page;
  const qD = await receive(d, f1, 'Open');
  assert.match(qD.b, /Plan template: plan-seed-made-up-blocks\.dxf \(comes with it\)/, `the template is named before it is opened: ${qD.b}`);
  await drawing(d); await shown(d); const nD = await noPlan(d); assert.equal(nD.shown, false, 'the plan is made on the template that came with the project: no notice');
  samePlan(await planOf(d), PA, 'Ana’s plan is Juan’s, with no template of her own'); assert.equal(await d.evaluate(() => !!window.__polecam.S.dxfSeed), false, 'her phone still has no plan template of its own');
  assert.deepEqual(D.errors, [], 'no errors on Ana’s'); await D.ctx.close();

  /* --- the same file as a newer app makes it: not opened --- */
  const C = await open({ dev: PHONE, user: { ...MARIA, name: 'Pedro Demo', email: 'pedro@demo-contractor.example' }, other: true }), c = C.page;
  const Z = zipFiles(fs.readFileSync(f1)), bj = JSON.parse(Z.get('bundle.json').toString('utf8')); bj.exportedBy = { ...bj.exportedBy, app: 'G-eSAA 99.0.1', beta: '9.1' }; Z.set('bundle.json', Buffer.from(JSON.stringify(bj)));
  const f9 = path.join(TMP, 'DEMO_SHOWN_NEWER.zip'); fs.writeFileSync(f9, zipOf(Z));
  const q9 = await receive(c, f9, 'Close', 'share-shown-5-newer-app.png');
  assert.equal(q9.t, 'Update G-eSAA first'); assert.deepEqual(q9.btns, ['Close', 'Update']);
  assert.match(q9.b, /This file was made with G-eSAA 99\.0\.1 · Beta 9\.1\. Update G-eSAA on this phone to 99\.0\.1 · Beta 9\.1 or newer to open it\./, `a newer app’s file is said: ${q9.b}`);
  assert.equal(await metaOf(c), null, 'Close: the project is not on the phone');
  await C.ctx.close();

  /* --- the region and the start date changed later: Replace gives them to a phone that has the project --- */
  await a.evaluate((n) => { const S = window.__polecam.S; S.meta[n] = { ...S.meta[n], region: 'R11', startDate: '2026-11-05' }; window.__polecam.persist(); }, NAME); // (as Projects › Region and Start date keep them)
  await a.waitForTimeout(300); const f2 = await share(a, 'DEMO_SHOWN_2.zip');
  const before = await metaOf(b); assert.ok(!before.region, 'Maria’s copy has no region yet');
  const q2 = await receive(b, f2, 'Replace'); assert.equal(q2.t, `${NAME} is already on this phone`); assert.deepEqual(q2.btns, ['Cancel', 'Keep both', 'Replace']);
  const mB = await metaOf(b); assert.equal(mB.region, 'R11', 'the region reached Maria’s copy'); assert.equal(mB.startDate, '2026-11-05', 'and the start date');
  assert.deepEqual(edOf(mB), EA, 'with Juan’s Drawing edits');
  await b.waitForTimeout(1100); await b.evaluate((n) => { const S = window.__polecam.S; S.meta[n] = { ...S.meta[n], region: 'R10' }; window.__polecam.persist(); }, NAME); await b.waitForTimeout(300);
  await receive(b, f2, 'Cancel');
  assert.equal((await metaOf(b)).region, 'R10', 'a region she changed later stays with Cancel');
  await receive(b, f2, 'Replace');
  assert.equal((await metaOf(b)).region, 'R11', 'and Replace takes Juan’s, as the question says');

  assert.deepEqual(A.errors, [], 'no errors on Juan’s'); assert.deepEqual(B.errors, [], 'no errors on Maria’s');
  await A.ctx.close(); await B.ctx.close();
});
/** The selection let go (Esc), so nothing is left picked on the plan. */
async function page0(page) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }

/* ---------- the owner's follow-up (11 Dec): "the changes made to this drawing that has a grid, generated roads and photos placements.. all these changes must
   be able to share as well ... include the plan styles and settings made by the user that edit the project" ---------- */
const kept = (page) => page.evaluate(() => window.__polecam.planKept());
const roadNames = async (page) => [...new Set(((await kept(page)).roads || []).flatMap((x) => x.names))].sort();
/** Get the roads again on the Drawing, answered yes; the plan made with them. */
async function roadsAgain(page) {
  await page.evaluate(() => document.getElementById('drawRoads').click());
  let ok = false; for (let i = 0; i < 80 && !ok; i++) { await page.waitForTimeout(150); ok = await page.evaluate(() => !document.getElementById('askBox').hidden && /^Get the roads/.test(document.getElementById('askTitle').textContent)); }
  assert.ok(ok, 'Get the roads again asks first'); await page.evaluate(() => document.querySelector('#askBox .row button.primary').click());
  await page.waitForTimeout(1500); return shown(page);
}
test('the roads, the map sheets and the Plan style go with a shared project (Replace)', { timeout: 900000 }, async () => {
  const RA = { cur: OVERPASS }, A = await open({ dev: COMPUTER, user: JUAN, roads: RA }), a = A.page;
  const PEDRO = { ...MARIA, name: 'Pedro Demo', mobile: '09170000003', email: 'pedro@demo-contractor.example' };
  const C = await open({ dev: COMPUTER, user: PEDRO, roads: { cur: OVERPASS_B } }), c = C.page; // (Pedro has the project's records himself; his phone gets its own roads)

  /* --- each phone makes its plan with the roads it got itself: two plans --- */
  await drawing(c); await shown(c); assert.deepEqual(await roadNames(c), ['ELSEWHERE BLVD', 'OTHER RD'], 'Pedro’s phone keeps the roads it got');
  await drawing(a); await shown(a, true); assert.deepEqual(await roadNames(a), ['MADE-UP ST', 'SAMPLE AVE'], 'Juan’s phone keeps the roads it got');
  await dragBy(a, 'lbl:s5', 90, -70); await page0(a); await shown(a);
  const PA1 = await planOf(a), SA1 = (await pl(a)).sheets; assert.ok(SA1 && SA1.length, 'Juan’s plan has its map sheets');
  const f1 = await share(a, 'DEMO_ROADS_1.zip');

  /* --- the whole project: Juan's roads in place of Pedro's own for the same place; the same plan, the same map sheets --- */
  await receive(c, f1, 'Replace');
  assert.deepEqual(await roadNames(c), ['MADE-UP ST', 'SAMPLE AVE'], 'Juan’s roads are Pedro’s now (before: his own stayed, and his plan was another)');
  await drawing(c); await shown(c);
  samePlan(await planOf(c), PA1, 'Pedro’s plan is Juan’s'); assert.deepEqual((await pl(c)).sheets, SA1, 'with Juan’s map sheets');
  const mC1 = await metaOf(c); assert.equal(((mC1.look || {}).exp || {}).dxfLabels, 'std', 'the project came with Juan’s Plan style and plan settings');
  await shot(c, 'share-shown-6-pedro-roads.png');

  /* --- Juan gets the roads again (a lane was added) and sets the Pole labels to Tidy; shared again (the whole project, the only choice) --- */
  await c.waitForTimeout(1100); RA.cur = OVERPASS_A2;
  await roadsAgain(a); assert.deepEqual(await roadNames(a), ['MADE-UP ST', 'NEW LANE', 'SAMPLE AVE'], 'Juan’s roads got again');
  await a.evaluate(() => document.querySelector('#dxfLbl .chip[data-v="tidy"]').click()); await a.waitForTimeout(600); // (Plan style › Pole labels: Tidy)
  await drawing(a); await shown(a); const PA2 = await planOf(a), SA2 = (await pl(a)).sheets;
  assert.notDeepEqual(PA2, PA1, 'Juan’s plan changed (Tidy labels, the new roads)');
  const f2 = await share(a, 'DEMO_ROADS_2.zip');
  assert.doesNotMatch(share.asked, /Only the changes/, 'Share offers the whole project only'); assert.match(share.asked, /This is update 2/);
  const D2 = JSON.parse(zipFiles(fs.readFileSync(f2)).get('p1/points.json').toString('utf8')).drawing;
  assert.ok(D2 && D2.full !== false && D2.roads && D2.roads.parts.length >= 1 && D2.stores.look && D2.stores.look.exp.dxfLabels === 'tidy', 'the file carries the roads got since and the Plan style');

  /* --- Pedro opens it (Replace): the roads, the Plan style and the plan as Juan's --- */
  await receive(c, f2, 'Replace');
  assert.deepEqual(await roadNames(c), ['MADE-UP ST', 'NEW LANE', 'SAMPLE AVE'], 'the roads got again reached Pedro');
  assert.equal((((await metaOf(c)).look || {}).exp || {}).dxfLabels, 'tidy', 'and the Pole labels: Tidy');
  await drawing(c); await shown(c);
  samePlan(await planOf(c), PA2, 'Pedro’s plan is Juan’s again'); assert.deepEqual((await pl(c)).sheets, SA2, 'with Juan’s map sheets');
  await shot(c, 'share-shown-7-pedro-update.png');

  /* --- the same file opened again (Replace): the same roads and the same plan --- */
  await receive(c, f2, 'Replace'); assert.deepEqual(await roadNames(c), ['MADE-UP ST', 'NEW LANE', 'SAMPLE AVE'], 'the same file again: the same roads');
  await drawing(c); await shown(c); samePlan(await planOf(c), PA2, 'and the same plan');

  assert.deepEqual(A.errors, [], 'no errors on Juan’s'); assert.deepEqual(C.errors, [], 'no errors on Pedro’s');
  await A.ctx.close(); await C.ctx.close();
});
