/* REGRESSION TEST (moved here from tests/share-replace.spec.cjs in 7.57). What the user saw (2026-12-14, the 7.57 prompt, part 1; the owner on 13 Dec:
   "two users' edits are never merged"): a project shared to a phone that already had it was put together with the copy there, record by record and
   edit by edit, so neither user's work printed as it was made. Fixed in 7.57 / 2.45.58: Replace, Keep both or Cancel; a changes-only file is refused;
   a file made with a newer G-eSAA (a later Beta too) is refused; the plan template and logo travel once by hash; the file says what it holds first;
   an older update opened after a newer one says so before Replace.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
/* (beta 7.57, no merge) A shared project is never put together with the one on this phone. Run: node --test tests/regression/share-replace-keepboth.spec.cjs
   The owner (13 Dec): "two users' edits are never merged". A project in a file under a name this phone already has is asked about: Replace (this
   phone's copy goes, the file's opens exactly as sent), Keep both (the file's opens as "<name> (from <sender>)", with its own copy of everything) or
   Cancel (nothing changes). Before that every file says what it holds; a file made with a newer G-eSAA is not opened; a file with only the changes is
   not applied; Share always sends the whole project; the plan template (and the logo) the project's plans are made on travels with it and is used
   for that project only.
   Two made-up users, Juan on a computer (1366 x 768) and Maria on a phone (390 x 844), a made-up survey of six poles with photos, Drawing edits, a
   Plan style, splicing details and a CEF plan, and two made-up plan templates (tests/fixtures):
   - Share offers the whole project only; the file carries the template once and names it; the folder never travels.
   - A project that is not on the phone: what the file holds, Cancel (nothing) or Open; opened, it is the sender's, item for item, made on the sender's
     template while the phone's own template stays for its other projects.
   - The same name here: Cancel | Keep both | Replace, in that order in one row, with what Replace loses; Cancel changes nothing.
   - Keep both: "<name> (from Juan)", then "(from Juan 2)"; the copy already here is untouched, the new copy shares no record and no photo with it,
     and deleting it leaves the first one whole.
   - Replace: the phone's copy is the sender's, exactly; what was changed here and never shared is gone; this phone's own share number stays.
   - A file made with a newer G-eSAA: refused, with Close and Update (Close alone with no internet). A file with only the changes: refused.
   - A file of several projects: the list, then each project of the same name asked about; Cancel there changes nothing at all.
   - Export › Restore backup: the same question, "from your backup".
   - A file from another company: said, and asked again before it is opened.
   Screenshots (SHOTS_DIR=folder). Isolated browser profiles and a local HTTP server; every name, number and place is made up. */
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

const root = path.resolve(__dirname, '..', '..', 'app');
const SEED_A = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'), SEED_B = fs.readFileSync(path.join(__dirname, '..', 'fixtures', 'plan-seed-made-up-kit.dxf'), 'utf8');
const SHOTS = process.env.SHOTS_DIR || null;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-share-replace-'));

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

const NAME = 'DEMO REPLACE', NAME2 = 'DEMO SECOND', OTHER = 'DEMO MARIA OWN', T0 = '2026-11-01T08:00:00.000Z';
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' }, MARIA = { name: 'Maria Demo', mobile: '09170000002', email: 'maria@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const COMPUTER = { viewport: { width: 1366, height: 768 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const IDS = [1, 2, 3, 4, 5, 6].map((i) => `dm26rec${String(i).padStart(7, '0')}`); // (ids as the app makes them: 14 letters and digits)
const PH2 = 'dm26pho0000001', NOTE_PH = 'drwnDEMO0000001', SPL_PH = 'splpDEMO0000001', CEF_PH = 'cefpDEMO0000001';
const RECS = IDS.map((id, i) => ({ id, project: NAME, element: 'Pole', poleId: `CC-${9101 + i}`, poleType: 'Concrete', status: 'Proposed', lat: LA0, lon: LO0 + i * DD, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: JUAN.name, boq: { owner: 'Electric', clamp: '8-10' },
  ...(i === 0 ? { photos: [{ pid: id, label: 'Photo' }, { pid: PH2, label: 'Side' }] } : {}) })); // (the first: two photos; the others: the one kept under their id)
const LINKS = IDS.slice(1).map((id, i) => [IDS[i], id, 'F12']);
const SPL = { v: 2, A: { started: true, start: IDS[0], photos: { p1: [{ id: SPL_PH }] } }, D: { rec: { [IDS[1]]: { poleId: 'CC-9102' } } }, E: {}, title: { note: 'DEMO NOTE' }, set: { tube: 'lowest' }, at: T0, by: JUAN.name, o: 'juan', made: T0 };
const CEF = { plans: [{ id: 'cefDEMO1', pin: IDS[0], sk: { site: { name: 'DEMO SITE' }, els: [{ id: 'e1', k: 'rack', x: 10, y: 20 }], runs: [], photos: [{ id: CEF_PH }] }, at: T0, by: JUAN.name, o: 'juan', made: T0 }], gone: {} };
const DRW = { mvPin: { [`lbl:${IDS[1]}`]: { dx: 12, dy: -6 } }, mvStyle: { [`lbl:${IDS[2]}`]: { color: '#c62828' } }, mvHide: { [`num:${IDS[3]}`]: 1 }, drwNotes: [{ id: 'ntDEMO01', at: [500010, 785020], text: 'DEMO NOTE ON THE PLAN', photo: { pid: NOTE_PH } }] };
const PIDS_ALL = [...IDS, PH2, NOTE_PH, SPL_PH, CEF_PH];

/** The app on a computer or a phone (o.dev), its user (o.user). o.mine: with the made-up survey (else a phone with a project of its own); o.seed: its
 *  plan template (text, name); o.logo: a company logo on it. The toast is hidden (shown for a screenshot). */
async function open(o) {
  const ctx = await browser.newContext({ ...o.dev, deviceScaleFactor: 1, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, META, PIDS }) => {
    const jpg = (k) => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = `hsl(${(k * 47) % 360},70%,45%)`; g.fillRect(0, 0, 48, 36); g.fillStyle = '#fff'; g.fillRect(4 + k, 6, 10, 10); c.toBlob(res, 'image/jpeg', 0.8); });
    const blobs = []; for (let k = 0; k < PIDS.length; k++) { const b = await jpg(k + 1); blobs.push({ id: PIDS[k], clean: b, thumb: b }); }
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'); tx.objectStore('points').clear(); RECS.forEach((x) => tx.objectStore('points').put(x)); blobs.forEach((x) => tx.objectStore('photos').put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std' }, meta: { [NAME]: META } }));
  }, o.mine ? { RECS, NAME, USER: o.user, META: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, linksAt: T0, cables24: true, splice2: SPL, cef: CEF, ...DRW }, PIDS: PIDS_ALL }
    : { RECS: [{ ...RECS[0], id: 'mariaown000001', project: OTHER, poleId: 'CC-9901', photos: undefined }], NAME: OTHER, USER: o.user, META: { mode: 'survey', purpose: 'As-plan' }, PIDS: ['mariaown000001'] });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast.noToast, body.noToast #toast{display:none!important}' }); await page.evaluate(() => document.body.classList.add('noToast'));
  await page.evaluate(async ({ text, name, logo, co }) => {
    const put = (rec) => new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put(rec); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; await put({ k: '~dxfseed', text }); S.dxfSeed = { name, size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' };
    if (logo) { const c = document.createElement('canvas'); c.width = 40; c.height = 20; const g = c.getContext('2d'); g.fillStyle = '#0b5'; g.fillRect(0, 0, 40, 20); const data = c.toDataURL('image/png').split(',')[1]; await put({ k: '~logo', co, at: '2026-11-01T08:00:00.000Z', type: 'image/png', data, px: 40, py: 20 }); S.logoInfo = { co, at: '2026-11-01T08:00:00.000Z', px: 40, py: 20 }; }
    window.__polecam.persist();
  }, { text: o.seed[0], name: o.seed[1], logo: !!o.logo, co: o.user.company });
  return { ctx, page, errors };
}
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, name) }); } };
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
const projects = (page) => page.evaluate(() => [...window.__polecam.S.projects].sort());
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n || NAME);
const recsOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === x).sort((a, b) => (a.created < b.created ? -1 : a.created > b.created ? 1 : a.id < b.id ? -1 : 1)))), n || NAME);
/** A stored photo's bytes, as a short word to compare ('' : not on the phone). */
const phOf = (page, pids) => page.evaluate(async (L) => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }), out = {};
  for (const pid of L) { const rec = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').get(pid); q.onsuccess = () => res(q.result); q.onerror = () => res(null); });
    if (!rec || !rec.clean) { out[pid] = ''; continue; } const u = new Uint8Array(rec.clean.__ab ? rec.clean.__ab : await rec.clean.arrayBuffer()); /* (as the app keeps a picture: its bytes; as seeded here: a Blob) */ let h = 0; for (let i = 0; i < u.length; i++) h = (Math.imul(h, 31) + u[i]) | 0; out[pid] = `${u.length}:${h >>> 0}`; }
  d.close(); return out;
}, pids);
const photoKeys = (page) => page.evaluate(async () => { const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); const k = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAllKeys(); q.onsuccess = () => res(q.result.map(String)); }); d.close(); return k.filter((x) => !/^draft~/.test(x)).sort(); });
const packKeys = (page) => page.evaluate(async () => { const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); const k = await new Promise((res) => { const q = d.transaction('packs').objectStore('packs').getAllKeys(); q.onsuccess = () => res(q.result.map(String)); }); d.close(); return k.sort(); });
/** A record changed and saved (its time: now). */
const recEdit = (page, id, patch) => page.evaluate(async ([i, pa]) => {
  const p = window.__polecam.points.find((q) => q.id === i); Object.assign(p, pa, { updated: new Date().toISOString() });
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'); tx.objectStore('points').put(JSON.parse(JSON.stringify(p))); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
}, [id, patch]);
const metaEdit = (page, n, patch) => page.evaluate(([x, pa]) => { const S = window.__polecam.S; S.meta[x] = { ...S.meta[x], ...pa }; window.__polecam.persist(); }, [n, patch]);
const ED = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'drwNotes', 'mvOrder'];
/** What a project is on a phone, to compare with another: its records, route, Drawing edits, Plan style, splicing details, CEF plans (idOf: how to say
 *  an id, to compare a copy whose ids were swapped). */
async function stateOf(page, n) {
  const m = await metaOf(page, n), recs = await recsOf(page, n);
  return { recs: recs.map((r) => ({ ...r, project: '' })), links: m.links || [], ed: Object.fromEntries(ED.filter((k) => m[k] != null).map((k) => [k, m[k]])), look: m.look || null,
    spl: m.splice2 ? { A: m.splice2.A, D: m.splice2.D, E: m.splice2.E, title: m.splice2.title, set: m.splice2.set, at: m.splice2.at } : null, cef: m.cef ? m.cef.plans.map((p) => ({ id: p.id, pin: p.pin, sk: p.sk, at: p.at })) : null, purpose: m.purpose, contractor: m.contractor };
}

/* ---------- Share and open, as a person does ---------- */
const asked = async (page, ms) => { let a = null; for (let i = 0; i < (ms || 12000) / 150 && !a; i++) { await page.waitForTimeout(150); a = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((q) => q.textContent.trim()), stack: document.querySelector('#askBox .row').classList.contains('stack') })); } return a; };
const press = async (page, label) => { await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, label); await page.waitForTimeout(250); };
const settled = async (page) => { for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; } await page.waitForTimeout(700); };
/** Projects › Share: what it asks (share.asked), The whole project, Save (the website downloads the file). Returns the file's path. */
async function share(page, file, name) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, name || NAME);
  const a = await asked(page); assert.ok(a, 'Share asks first'); share.asked = a;
  await press(page, 'The whole project');
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = path.join(TMP, file); await dl.saveAs(p); await closeAll(page); await page.waitForTimeout(300); return p;
}
/** Projects › Open shared: the file chosen; the question as asked. */
async function offer(page, file, input) { await closeAll(page); await page.evaluate((q) => { document.querySelector(q).value = ''; }, input || '#sharedInput'); /* (as the app's own button does before the file is picked) */ await page.setInputFiles(input || '#sharedInput', file); const a = await asked(page); assert.ok(a, `asked before anything is opened (said instead: ${a ? '' : await page.evaluate(() => document.getElementById('toast').textContent)})`); return a; }

/* ---------- a file changed as another app would make it (a stored ZIP rewritten) ---------- */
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
/** A copy of a shared file with its bundle.json (and each points.json) changed. */
function fileWith(src, name, bundle, points) {
  const F = zipFiles(fs.readFileSync(src)); const b = JSON.parse(F.get('bundle.json').toString('utf8')); bundle(b); F.set('bundle.json', Buffer.from(JSON.stringify(b)));
  if (points) for (const p of b.projects) { const m = JSON.parse(F.get(p.file).toString('utf8')); points(m); F.set(p.file, Buffer.from(JSON.stringify(m))); }
  const out = path.join(TMP, name); fs.writeFileSync(out, zipOf(F)); return out;
}

test('a shared project is replaced, kept beside or left: never put together', { timeout: 900000 }, async () => {
  const A = await open({ dev: COMPUTER, user: JUAN, mine: true, seed: [SEED_A, 'plan-seed-made-up-blocks.dxf'], logo: true });
  const B = await open({ dev: PHONE, user: MARIA, seed: [SEED_B, 'plan-seed-made-up-kit.dxf'] });
  const hashA = await A.page.evaluate(() => window.__polecam.shareOpen.tplHashHere()), hashB = await B.page.evaluate(() => window.__polecam.shareOpen.tplHashHere());
  assert.ok(hashA && hashB && hashA !== hashB, 'two phones, two plan templates');
  await metaEdit(A.page, NAME, { folder: 'fdemo1' }); await A.page.evaluate(() => { const S = window.__polecam.S; S.plStyle = { ...(S.plStyle || {}), demoMark: 'JUAN STYLE' }; window.__polecam.persist(); });

  /* --- Share: the whole project only; what the file carries --- */
  const f1 = await share(A.page, 'u1.zip');
  assert.deepEqual(share.asked.b, ['Cancel', 'The whole project'], 'Share offers the whole project, nothing else'); assert.doesNotMatch(share.asked.x, /Only the changes/); assert.match(share.asked.x, /This is update 1\b/); assert.match(share.asked.x, /Replace its copy with yours, or Keep both/);
  const Z1 = zipFiles(fs.readFileSync(f1)), b1 = JSON.parse(Z1.get('bundle.json').toString('utf8')), p1 = JSON.parse(Z1.get('p1/points.json').toString('utf8'));
  assert.deepEqual(b1.update, { n: 1, full: true, sender: JUAN.email }, 'numbered, whole'); assert.equal(p1.meta.folder, undefined, 'its folder on Juan’s computer stays there'); assert.equal(p1.meta.tplUse, undefined);
  assert.equal(p1.tpl.name, 'plan-seed-made-up-blocks.dxf'); assert.equal(p1.tpl.hash, hashA); const tplNames = [...Z1.keys()].filter((n) => n.startsWith('tpl/'));
  assert.equal(tplNames.filter((n) => /\.dxf$/.test(n)).length, 1, 'the template once'); assert.equal(Z1.get(tplNames.find((n) => /\.dxf$/.test(n))).toString('utf8'), SEED_A, 'the template itself'); assert.ok(p1.tpl.logo && tplNames.some((n) => /^tpl\/logo-.*\.png$/.test(n)), 'and the logo its plans show');

  /* --- not on Maria's phone: what the file holds, Cancel, then Open --- */
  const before = { projects: await projects(B.page), photos: await photoKeys(B.page), packs: await packKeys(B.page) };
  let a = await offer(B.page, f1); await shot(B.page, 'share-replace-1-new.png');
  assert.equal(a.t, 'Project from Juan Demo'); assert.deepEqual(a.b, ['Cancel', 'Open']);
  for (const re of [/^DEMO REPLACE$/m, /From Juan Demo · DEMO CONTRACTOR/, /Shared .* · update 1/, /Made with G-eSAA \d+\.\d+\.\d+/, /Survey · 6 records · 7 photos/, /Drawing edits: 4/, /Plan style: comes with it/, /Plan template: plan-seed-made-up-blocks\.dxf \(comes with it\)/, /Splicing details: yes/, /CEF plans: 1/]) assert.match(a.x, re);
  await press(B.page, 'Cancel'); await settled(B.page);
  assert.deepEqual({ projects: await projects(B.page), photos: await photoKeys(B.page), packs: await packKeys(B.page) }, before, 'Cancel: nothing changed');
  a = await offer(B.page, f1); await press(B.page, 'Open'); await settled(B.page);
  assert.deepEqual(await projects(B.page), [OTHER, NAME].sort()); assert.equal(await B.page.evaluate(() => window.__polecam.S.project), NAME, 'opened');
  const sA1 = await stateOf(A.page), lookA = (await A.page.evaluate(() => window.__polecam.shareOpen.look()));
  assert.deepEqual({ ...(await stateOf(B.page)), look: null }, { ...sA1, look: null }, 'Maria’s copy is Juan’s: records, route, Drawing edits, splicing details, CEF plan');
  assert.deepEqual((await metaOf(B.page)).look, lookA, 'made with Juan’s Plan style'); assert.equal(lookA.plStyle.demoMark, 'JUAN STYLE');
  assert.deepEqual(await phOf(B.page, PIDS_ALL), await phOf(A.page, PIDS_ALL), 'every photo, the same bytes'); assert.ok(Object.values(await phOf(B.page, PIDS_ALL)).every(Boolean));
  const mB = await metaOf(B.page); assert.equal(mB.folder, undefined, 'at the top level of Maria’s list'); assert.equal(mB.recv[JUAN.email].n, 1, 'update 1 from Juan noted');
  assert.equal(mB.tplUse.hash, hashA); assert.equal(mB.tplUse.name, 'plan-seed-made-up-blocks.dxf');
  assert.equal(await B.page.evaluate((n) => window.__polecam.shareOpen.seedHash(n), NAME), hashA, 'its plans are made on Juan’s template');
  assert.equal(await B.page.evaluate((n) => window.__polecam.shareOpen.seedHash(n), OTHER), hashB, 'her other project on her own'); assert.equal(await B.page.evaluate(() => window.__polecam.shareOpen.tplHashHere()), hashB, 'her own template as it was');
  assert.equal(await B.page.evaluate((n) => window.__polecam.shareOpen.logoHash(n), NAME), await A.page.evaluate((n) => window.__polecam.shareOpen.logoHash(n), NAME), 'with Juan’s logo'); assert.equal(await B.page.evaluate((n) => window.__polecam.shareOpen.logoHash(n), OTHER), '', 'none for her own project');
  assert.equal((await packKeys(B.page)).filter((k) => k.startsWith('~tplshare:')).length, 1, 'one copy of the template');

  /* --- both change their copy; Juan shares update 2; Maria has shared hers once (her own number) --- */
  await recEdit(B.page, IDS[4], { remarks: 'MARIA WAS HERE' }); await metaEdit(B.page, NAME, { mvPin: { ...DRW.mvPin, [`lbl:${IDS[5]}`]: { dx: 1, dy: 1 } }, shares: { n: 1, at: new Date().toISOString(), full: true } });
  await recEdit(A.page, IDS[2], { remarks: 'JUAN CHANGED THIS' }); await metaEdit(A.page, NAME, { mvStyle: { ...DRW.mvStyle, [`lbl:${IDS[4]}`]: { color: '#1565c0' } } });
  const f2 = await share(A.page, 'u2.zip'); assert.match(share.asked.x, /This is update 2 \(update 1 was shared /); assert.deepEqual(share.asked.b, ['Cancel', 'The whole project'], 'a second share: still the whole project only');
  const sB0 = await stateOf(B.page), phB0 = await phOf(B.page, PIDS_ALL), keysB0 = await photoKeys(B.page);
  a = await offer(B.page, f2); await shot(B.page, 'share-replace-2-same-name.png');
  assert.equal(a.t, 'DEMO REPLACE is already on this phone'); assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace', 'Take its CEF plans only'], 'Cancel | Keep both | Replace, in that order (then, beta 7.61, G: Take its CEF plans only, the file having a CEF plan)'); assert.equal(a.stack, false, 'side by side');
  for (const re of [/update 2/, /On this phone: 6 records · 7 photos/, /Replace: this phone’s copy is overwritten by the one in the file\. Changes made on this phone that were never shared are lost\./, /Keep both: the one in the file opens as “DEMO REPLACE \(from Juan\)”, with its own copy of everything\. This phone’s copy is not touched\./, /Cancel: nothing changes\./, /Plan template: plan-seed-made-up-blocks\.dxf/]) assert.match(a.x, re);
  await press(B.page, 'Cancel'); await settled(B.page);
  assert.deepEqual(await stateOf(B.page), sB0, 'Cancel: her copy as it was'); assert.deepEqual(await photoKeys(B.page), keysB0); assert.deepEqual(await projects(B.page), [OTHER, NAME].sort());

  /* --- Keep both --- */
  a = await offer(B.page, f2); await press(B.page, 'Keep both'); await settled(B.page);
  const COPY = `${NAME} (from Juan)`; assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY].sort()); assert.equal(await B.page.evaluate(() => window.__polecam.S.project), COPY, 'the copy is opened');
  assert.deepEqual(await stateOf(B.page), sB0, 'the copy already here is untouched'); assert.deepEqual(await phOf(B.page, PIDS_ALL), phB0, 'and its photos');
  const cR = await recsOf(B.page, COPY), mC = await metaOf(B.page, COPY), sA2 = await stateOf(A.page);
  assert.equal(cR.length, 6); assert.ok(cR.every((r) => !IDS.includes(r.id) && /^[A-Za-z0-9]{14,}$/.test(r.id)), 'no record of the copy has an id of the first one');
  const idMap = Object.fromEntries(sA2.recs.map((r, i) => [r.id, cR[i].id])); // (by the order they were made in)
  assert.deepEqual(cR.map((r) => ({ ...r, id: '', project: '', photos: undefined })), sA2.recs.map((r) => ({ ...r, id: '', project: '', photos: undefined })), 'the copy’s records are Juan’s (update 2)');
  assert.deepEqual(mC.links, sA2.links.map(([x, y, c]) => [idMap[x], idMap[y], c]), 'its route joins its own records'); assert.deepEqual(Object.keys(mC.mvPin), [`lbl:${idMap[IDS[1]]}`], 'its Drawing edits name its own records'); assert.equal(mC.mvStyle[`lbl:${idMap[IDS[4]]}`].color, '#1565c0');
  assert.equal(mC.splice2.A.start, idMap[IDS[0]]); assert.equal(mC.cef.plans[0].pin, idMap[IDS[0]]);
  const cPids = [...cR.flatMap((r) => (r.photos ? r.photos.map((p) => p.pid) : [r.id])), mC.drwNotes[0].photo.pid, mC.splice2.A.photos.p1[0].id, mC.cef.plans[0].sk.photos[0].id];
  assert.equal(new Set(cPids).size, 10); assert.ok(cPids.every((p) => !PIDS_ALL.includes(p)), 'no photo of the copy is a photo of the first one'); assert.match(mC.splice2.A.photos.p1[0].id, /^splp/); assert.match(mC.cef.plans[0].sk.photos[0].id, /^cefp/); assert.match(mC.drwNotes[0].photo.pid, /^drwn/);
  const phC = await phOf(B.page, cPids), phA = await phOf(A.page, PIDS_ALL); assert.ok(Object.values(phC).every(Boolean), 'its own copy of every photo'); assert.deepEqual(Object.values(phC).sort(), Object.values(phA).sort(), 'the same pictures as Juan’s');
  assert.equal(mC.tplUse.hash, hashA); assert.equal((await packKeys(B.page)).filter((k) => k.startsWith('~tplshare:')).length, 1, 'the same template: no second copy');
  a = await offer(B.page, f2); assert.match(a.x, /opens as “DEMO REPLACE \(from Juan 2\)”/); await press(B.page, 'Keep both'); await settled(B.page);
  const COPY2 = `${NAME} (from Juan 2)`; assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY, COPY2].sort());
  await B.page.evaluate((n) => window.__polecam.shareOpen.del(n), COPY2); await settled(B.page);
  assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY].sort()); assert.deepEqual(await phOf(B.page, PIDS_ALL), phB0, 'a copy deleted: the first one keeps its photos'); assert.ok(Object.values(await phOf(B.page, cPids)).every(Boolean), 'and the other copy its own');
  assert.deepEqual(await stateOf(B.page), sB0);

  /* --- Replace --- */
  const sC0 = await stateOf(B.page, COPY), other0 = await stateOf(B.page, OTHER);
  a = await offer(B.page, f2); await B.page.evaluate(() => document.body.classList.remove('noToast')); await press(B.page, 'Replace'); await settled(B.page); await shot(B.page, 'share-replace-3-replaced.png');
  const said = await B.page.evaluate(() => document.getElementById('toast').textContent); await B.page.evaluate(() => document.body.classList.add('noToast')); assert.match(said, /“DEMO REPLACE” replaced with the one from Juan \(update 2\)/);
  assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY].sort()); assert.equal(await B.page.evaluate(() => window.__polecam.S.project), NAME);
  assert.deepEqual({ ...(await stateOf(B.page)), look: null }, { ...sA2, look: null }, 'Maria’s copy is Juan’s, exactly'); assert.deepEqual((await metaOf(B.page)).look, lookA);
  assert.equal((await recsOf(B.page)).find((r) => r.id === IDS[4]).remarks || '', '', 'what she changed and never shared is gone'); assert.equal((await metaOf(B.page)).mvPin[`lbl:${IDS[5]}`], undefined);
  assert.deepEqual(await phOf(B.page, PIDS_ALL), await phOf(A.page, PIDS_ALL), 'with every photo');
  const mB2 = await metaOf(B.page); assert.equal(mB2.shares.n, 1, 'her own share number stays'); assert.equal(mB2.recv[JUAN.email].n, 2, 'update 2 from Juan noted'); assert.equal(mB2.tplUse.hash, hashA);
  assert.deepEqual(await stateOf(B.page, COPY), sC0, 'the copy kept beside it is untouched'); assert.deepEqual(await stateOf(B.page, OTHER), other0, 'and her other project');

  /* --- a file made with a newer G-eSAA; a file with only the changes --- */
  const sB3 = await stateOf(B.page), fNew = fileWith(f2, 'newer.zip', (b) => { b.exportedBy.app = 'G-eSAA 9.0.0'; delete b.exportedBy.beta; });
  a = await offer(B.page, fNew); await shot(B.page, 'share-replace-4-newer.png');
  assert.equal(a.t, 'Update G-eSAA first'); assert.equal(a.x, 'This file was made with G-eSAA 9.0.0. Update G-eSAA on this phone to 9.0.0 or newer to open it.'); assert.deepEqual(a.b, ['Close', 'Update']);
  await press(B.page, 'Close'); await settled(B.page); assert.deepEqual(await stateOf(B.page), sB3, 'not opened'); assert.equal(await B.page.evaluate(() => !document.getElementById('askBox').hidden), false, 'nothing more is asked');
  await B.ctx.setOffline(true); a = await offer(B.page, fNew); assert.deepEqual(a.b, ['Close'], 'no internet: Close alone'); assert.match(a.x, /No internet now/); await press(B.page, 'Close'); await B.ctx.setOffline(false); await settled(B.page);
  const fDelta = fileWith(f2, 'delta.zip', (b) => { b.update.full = false; }, (m) => { m.update = { n: 2, full: false, since: T0 }; m.points = m.points.slice(0, 1); });
  a = await offer(B.page, fDelta); assert.equal(a.t, 'Only the changes'); assert.deepEqual(a.b, ['Close']); assert.match(a.x, /holds only the changes of “DEMO REPLACE” \(update 2 from Juan Demo\), not the project/); assert.match(a.x, /Ask Juan to share the whole project/);
  await press(B.page, 'Close'); await settled(B.page); assert.deepEqual(await stateOf(B.page), sB3, 'not applied');
  // (added in 7.57, the old tests' review) an older update opened after a newer one from the same sender: said before Replace, Cancel changes nothing
  a = await offer(B.page, f1); assert.equal(a.t, 'DEMO REPLACE is already on this phone'); assert.match(a.x, /⚠ This is update 1, older than update 2 from Juan, opened on this phone \(shared [^)]+\)\. Replace would bring back the older copy\./);
  await press(B.page, 'Cancel'); await settled(B.page); assert.deepEqual(await stateOf(B.page), sB3, 'Cancel: nothing changed');
  a = await offer(B.page, f2); assert.doesNotMatch(a.x, /older than update/, 'the same update again: nothing said'); await press(B.page, 'Cancel'); await settled(B.page);

  /* --- another company's file: said, and asked again --- */
  const fCo = fileWith(f2, 'otherco.zip', (b) => { b.exportedBy.company = 'ANOTHER DEMO CO'; });
  a = await offer(B.page, fCo); assert.match(a.x, /⚠ This file is from ANOTHER DEMO CO, not from your company \(DEMO CONTRACTOR\)\./); await press(B.page, 'Replace');
  a = await asked(B.page); assert.equal(a.t, 'Another company’s projects'); await press(B.page, 'Cancel'); await settled(B.page); assert.deepEqual(await stateOf(B.page), sB3, 'Cancel there: nothing changed');

  /* --- a file of several projects --- */
  await A.page.evaluate(async ([n2, rec]) => { const S = window.__polecam.S; S.projects.push(n2); S.meta[n2] = { mode: 'survey', purpose: 'As-plan' }; window.__polecam.points.push(rec);
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'); tx.objectStore('points').put(rec); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); }); window.__polecam.persist(); },
  [NAME2, { id: 'dm26sec0000001', project: NAME2, element: 'Pole', poleId: 'CC-9201', poleType: 'Concrete', status: 'Proposed', lat: LA0 + DD, lon: LO0, accuracy: 4, created: T0, updated: T0, takenAt: T0, by: JUAN.name, boq: {}, photos: [] }]);
  await closeAll(A.page); await A.page.evaluate(() => document.getElementById('projBtn') && document.getElementById('projBtn').click()); await A.page.waitForTimeout(600);
  await A.page.evaluate(() => document.getElementById('bulkShareBtn').click()); await A.page.waitForTimeout(500); await A.page.evaluate(() => document.getElementById('bsAll').click()); await A.page.waitForTimeout(300);
  await A.page.evaluate(() => document.getElementById('bsGo').click()); for (let i = 0; i < 200; i++) { await A.page.waitForTimeout(150); if (await A.page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([A.page.waitForEvent('download'), A.page.evaluate(() => document.getElementById('sendSave').click())]); const fMany = path.join(TMP, 'many.zip'); await dl.saveAs(fMany); await closeAll(A.page);
  const ZM = zipFiles(fs.readFileSync(fMany)); assert.equal([...ZM.keys()].filter((n) => /^tpl\/.*\.dxf$/.test(n)).length, 1, 'two projects, the template once');
  a = await offer(B.page, fMany); await shot(B.page, 'share-replace-5-several.png');
  assert.equal(a.t, 'Projects from Juan Demo'); assert.deepEqual(a.b, ['Cancel', 'Open the 2 projects']); assert.match(a.x, /^• DEMO REPLACE · Survey · 6 records · 7 photos · 5 Drawing edits · Plan style · plan template · splicing details · 1 CEF plan$/m); assert.match(a.x, /^• DEMO SECOND · Survey · 1 record · 0 photos · Plan style · plan template$/m); assert.match(a.x, /^2 projects from Juan Demo · DEMO CONTRACTOR, shared .* · made with G-eSAA \d+\.\d+\.\d+/); assert.match(a.x, /1 of them is already on this phone: you are asked about it next/);
  await press(B.page, 'Open the 2 projects'); a = await asked(B.page); assert.equal(a.t, 'DEMO REPLACE is already on this phone'); assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace', 'Take its CEF plans only']); // ((beta 7.61, G) its 1 CEF plan: the fourth choice
  await press(B.page, 'Cancel'); await settled(B.page); assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY].sort(), 'Cancel: the other project of the file is not opened either'); assert.deepEqual(await stateOf(B.page), sB3);
  a = await offer(B.page, fMany); await press(B.page, 'Open the 2 projects'); a = await asked(B.page); await press(B.page, 'Replace'); await settled(B.page);
  assert.deepEqual(await projects(B.page), [OTHER, NAME, COPY, NAME2].sort()); assert.equal((await recsOf(B.page, NAME2)).length, 1); assert.deepEqual({ ...(await stateOf(B.page)), look: null }, { ...sA2, look: null });

  /* --- Export › Restore backup: the same question, from your backup --- */
  const bk = path.join(TMP, 'backup.zip'); fs.writeFileSync(bk, Buffer.from(await B.page.evaluate((n) => window.__polecam.drwShare.backup(n), NAME), 'base64'));
  await recEdit(B.page, IDS[0], { remarks: 'AFTER THE BACKUP' }); const sB4 = await stateOf(B.page);
  a = await offer(B.page, bk, '#restoreInput'); await shot(B.page, 'share-replace-6-backup.png');
  assert.equal(a.t, 'DEMO REPLACE is already on this phone'); assert.deepEqual(a.b, ['Cancel', 'Keep both', 'Replace']); assert.match(a.x, /^From your backup$/m); assert.match(a.x, /opens as “DEMO REPLACE \(from your backup\)”/);
  await press(B.page, 'Cancel'); await settled(B.page); assert.deepEqual(await stateOf(B.page), sB4, 'Cancel: as it was');
  a = await offer(B.page, bk, '#restoreInput'); await press(B.page, 'Keep both'); await settled(B.page);
  const BK = `${NAME} (from your backup)`; assert.ok((await projects(B.page)).includes(BK)); assert.deepEqual(await stateOf(B.page), sB4, 'the project is untouched'); assert.equal((await recsOf(B.page, BK)).length, 6); assert.equal((await recsOf(B.page, BK))[0].remarks || '', '', 'the copy is the backup’s');
  assert.equal((await metaOf(B.page, BK)).tplUse.hash, hashA, 'a backup carries the template its plans are made on');
  a = await offer(B.page, bk, '#restoreInput'); await press(B.page, 'Replace'); await settled(B.page);
  assert.equal((await recsOf(B.page))[0].remarks || '', '', 'Replace: the project is the backup’s'); assert.deepEqual({ ...(await stateOf(B.page)), look: null }, { ...sB3, look: null }); assert.equal((await metaOf(B.page)).shares.n, 1);

  /* --- the template goes when no project uses it any more --- */
  for (const n of [NAME, COPY, BK]) { await B.page.evaluate((x) => window.__polecam.shareOpen.del(x), n); await settled(B.page); }
  assert.equal((await packKeys(B.page)).filter((k) => k.startsWith('~tplshare:')).length, 1, 'a project still uses Juan’s template (DEMO SECOND): it stays');
  await B.page.evaluate((x) => window.__polecam.shareOpen.del(x), NAME2); await settled(B.page);
  assert.equal((await packKeys(B.page)).filter((k) => /^~(tplshare|logoshare):/.test(k)).length, 0, 'no project uses Juan’s template or logo: off the phone'); assert.equal(await B.page.evaluate(() => window.__polecam.shareOpen.tplHashHere()), hashB, 'her own stays');
  assert.deepEqual(await projects(B.page), [OTHER]); assert.deepEqual(await photoKeys(B.page), ['mariaown000001'], 'and no photo is left behind');
  assert.deepEqual(A.errors, [], 'no script error on the computer'); assert.deepEqual(B.errors, [], 'none on the phone');
  await A.ctx.close(); await B.ctx.close();
});
