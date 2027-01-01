/* Shared by the regression tests that need the app on a screen (tests/regression/*.spec.cjs). Not a test itself (its name starts with "_").
   The app is served from the repository on a local port and opened in isolated browser profiles, as made-up users with made-up projects:
   every name, number and place here is made up. A project is shared and opened as a person does it (Projects › Share, Projects › Open shared). */
'use strict';
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', '..', 'app');
const T0 = '2026-11-01T08:00:00.000Z';
const JUAN = { name: 'Juan Demo', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const MARIA = { name: 'Maria Demo', mobile: '09170000002', email: 'maria@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const PEDRO = { name: 'Pedro Demo', mobile: '09170000003', email: 'pedro@demo-other.example', company: 'DEMO OTHER COMPANY' };
const COMPUTER = { viewport: { width: 1366, height: 768 } }, PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, TABLET = { viewport: { width: 1366, height: 900 }, isMobile: true, hasTouch: true }; // (a tablet: a computer's room, a finger; it can take a photo)
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };

/** The server, the browser and a folder for the files of one test file. stop() ends them. o.args: more browser switches (the fake camera). */
async function start(o) {
  const server = http.createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = path.resolve(root, '.' + (rel === '/' ? '/index.html' : rel));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
      res.end(await fsp.readFile(file));
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined, args: (o && o.args) || [] });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-regression-'));
  const env = { base, browser, dir, tmp: (name) => path.join(dir, name),
    stop: async () => { await browser.close(); await new Promise((resolve) => server.close(resolve)); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* left */ } } };
  env.open = (o) => open(env, o);
  return env;
}

/** n made-up poles in a row, 40 m apart (ids as the app makes them: 14 letters and digits). o: { tag (in the ids), by, la, lo, first (pole number) }. */
function poles(project, n, o) {
  const O = o || {}, tag = O.tag || 'rg26rec', la = O.la == null ? 7.10465 : O.la, lo = O.lo == null ? 125.601 : O.lo, first = O.first || 9101;
  return Array.from({ length: n }, (_, i) => ({ id: `${tag}${String(i + 1).padStart(14 - tag.length, '0')}`, project, element: 'Pole', poleId: `CC-${first + i}`, poleType: 'Concrete', status: 'Proposed', lat: la, lon: lo + i * 0.00036, accuracy: 4.2,
    created: `2026-11-01T08:${String(i).padStart(2, '0')}:00.000Z`, updated: T0, takenAt: T0, by: O.by || JUAN.name, boq: { owner: 'Electric', clamp: '8-10' } }));
}
/** The poles joined in a row by one cable. */
const row = (recs, cable) => recs.slice(1).map((r, i) => [recs[i].id, r.id, cable || 'F12']);

/** The app as o.user on o.dev (COMPUTER, or PHONE when not given), with o.projects ({ name: { recs, meta } }), o.project open (the first when not
 *  given). o.photos: ids that get a small picture (every record's own when not given: none); o.exp, o.settings: more of its settings;
 *  o.seed: [text, name], its plan template; o.beta: G-eSAA Beta; o.ctx: more of the browser profile's options (permissions, geolocation).
 *  The toast is hidden; window.__said keeps every line it showed. */
async function open(env, o) {
  const ctx = await env.browser.newContext({ ...(o.dev || PHONE), deviceScaleFactor: o.dsf || 1, serviceWorkers: 'block', acceptDownloads: true, ...(o.ctx || {}) });
  await ctx.route('**/*', (r) => (r.request().url().startsWith(env.base) ? r.continue() : r.abort()));
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const names = Object.keys(o.projects || {}), recs = names.flatMap((n) => o.projects[n].recs || []), meta = Object.fromEntries(names.map((n) => [n, o.projects[n].meta || { mode: 'survey', purpose: 'As-plan' }]));
  await page.goto(env.base + 'manifest.json');
  await page.evaluate(async ({ recs, names, cur, user, meta, pids, exp, settings }) => {
    const jpg = (k) => new Promise((res) => { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = `hsl(${(k * 47) % 360},70%,45%)`; g.fillRect(0, 0, 48, 36); g.fillStyle = '#fff'; g.fillRect(4 + (k % 30), 6, 10, 10); c.toBlob(res, 'image/jpeg', 0.8); });
    const blobs = []; for (let k = 0; k < pids.length; k++) { const b = await jpg(k + 1); blobs.push({ id: pids[k], clean: b, thumb: b }); }
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction(['points', 'photos'], 'readwrite'); tx.objectStore('points').clear(); recs.forEach((x) => tx.objectStore('points').put(x)); blobs.forEach((x) => tx.objectStore('photos').put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: names, project: cur, sampleDone: true, saveCheck: false, zone: 51, user, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: false, dxfCef: false, planOut: 'files', dxfMarks: 'both', dxfLabels: 'std', ...(exp || {}) }, meta, ...(settings || {}) }));
  }, { recs, names, cur: o.project || names[0] || '', user: o.user || JUAN, meta, pids: o.photos || [], exp: o.exp || null, settings: o.settings || null });
  await page.addInitScript(() => { window.__said = []; });
  if (o.beta) await page.addInitScript(() => { window.GESAA_CHANNEL = 'beta'; }); // (G-eSAA Beta, as its APK sets it)
  await page.goto(env.base + 'index.html');
  await page.waitForFunction((n) => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length >= n, recs.length ? 1 : 0, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: 'body.noToast #toast{display:none!important}' });
  await page.evaluate(() => { document.body.classList.add('noToast'); const t = document.getElementById('toast'); if (t) new MutationObserver(() => { const s = t.textContent.trim(); if (s && window.__said[window.__said.length - 1] !== s) window.__said.push(s); }).observe(t, { childList: true, characterData: true, subtree: true }); });
  if (o.seed) await page.evaluate(async ({ text, name }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    window.__polecam.S.dxfSeed = { name, size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
  }, { text: o.seed[0], name: o.seed[1] });
  return { ctx, page, errors };
}

const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
/** Projects: the card of a project tapped (it becomes the open project). */
async function openProject(page, name) {
  await closeAll(page); if (await page.evaluate((n) => window.__polecam.S.project === n, name)) return; // (it is the open one already: it has no card to tap)
  await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600);
  await page.evaluate((n) => { const c = [...document.querySelectorAll('#taskList [data-name]')].find((x) => x.dataset.name === n); if (!c) throw new Error(`no card for ${n}`); (c.matches('.task') ? c : c.querySelector('.task') || c).click(); }, name);
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(150); if (await page.evaluate((n) => window.__polecam.S.project === n, name)) break; }
  await page.waitForTimeout(600); await closeAll(page); assert.equal(await page.evaluate(() => window.__polecam.S.project), name, `${name} is the open project`);
}
const metaOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.S.meta[x] || null)), n);
const metaEdit = (page, n, patch) => page.evaluate(([x, pa]) => { const S = window.__polecam.S; S.meta[x] = { ...S.meta[x], ...pa }; window.__polecam.persist(); }, [n, patch]);
const recsOf = (page, n) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === x).sort((a, b) => (a.created < b.created ? -1 : a.created > b.created ? 1 : a.id < b.id ? -1 : 1)))), n);
const projects = (page) => page.evaluate(() => [...window.__polecam.S.projects].sort());
const said = (page) => page.evaluate(() => window.__said.slice());
/** The question on the screen ({ t: its title, x: its words, b: its buttons }), waited for; null when none came. */
const asked = async (page, ms) => { let a = null; for (let i = 0; i < (ms || 12000) / 150 && !a; i++) { await page.waitForTimeout(150); a = await page.evaluate(() => (document.getElementById('askBox').hidden ? null : { t: document.getElementById('askTitle').textContent, x: document.getElementById('askText').textContent, b: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) })); } return a; };
const press = async (page, label) => { await page.evaluate((w) => { const B = [...document.querySelectorAll('#askBox .row button')], b = B.find((x) => x.textContent.trim() === w); if (!b) throw new Error(`no ${w}: ${B.map((x) => x.textContent)}`); b.click(); }, label); await page.waitForTimeout(250); };
const settled = async (page) => { for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => document.getElementById('busy').hidden && document.getElementById('askBox').hidden)) break; } await page.waitForTimeout(700); };
/** Projects › Share › The whole project › Save. Returns the file's path (file: its name in the test's folder). */
async function share(env, page, name, file) {
  await closeAll(page); await page.evaluate((n) => { window.__polecam.shareProject(n); }, name);
  const a = await asked(page); assert.ok(a, 'Share asks first'); await press(page, 'The whole project');
  for (let i = 0; i < 200; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => !document.getElementById('sendBox').hidden)) break; }
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('sendSave').click())]);
  const p = env.tmp(file); await dl.saveAs(p); await closeAll(page); await page.waitForTimeout(300); return p;
}
/** Projects › Open shared (or another file input): the file chosen. Returns the question asked. */
async function offer(page, file, input) {
  await closeAll(page); await page.evaluate((q) => { document.querySelector(q).value = ''; }, input || '#sharedInput'); // (as the app's own button does before the file is picked)
  await page.setInputFiles(input || '#sharedInput', file); const a = await asked(page);
  assert.ok(a, `asked before anything is opened (said instead: ${a ? '' : JSON.stringify(await said(page))})`); return a;
}
/** The file opened with the button named (Open, Replace, Keep both), any further question answered with `then` (a list of buttons), and waited for. */
async function openWith(page, file, button, then) { const a = await offer(page, file); await press(page, button); for (const b of then || []) { const q = await asked(page, 6000); if (!q) break; await press(page, b); } await settled(page); return a; }

/** One round between two made-up users who both have the project `name`: Juan (a computer; his copy: o.metaA, o.expA, o.settingsA, then o.editA(page))
 *  shares the whole project; Maria (a phone; her older copy: o.metaB, …) opens the file with Replace, then once more with Keep both.
 *  Returns { A, B, f (the file's path), file (what it holds), mine (Maria's details before), replaced (after Replace), bothName, both (the copy
 *  kept beside), close() }. */
async function shareRound(env, name, o) {
  const recs = o.recs || poles(name, 4);
  const A = await env.open({ dev: COMPUTER, user: JUAN, projects: { [name]: { recs, meta: o.metaA } }, exp: o.expA, settings: o.settingsA, photos: o.photos });
  const B = await env.open({ dev: PHONE, user: MARIA, projects: { [name]: { recs: o.recsB || recs, meta: o.metaB } }, exp: o.expB, settings: o.settingsB, photos: o.photos });
  const close = async () => { await A.ctx.close(); await B.ctx.close(); };
  try {
    if (o.editA) await o.editA(A.page);
    const mine = await metaOf(B.page, name), f = await share(env, A.page, name, `${name.replace(/\W+/g, '_')}.zip`), file = fileRead(f);
    await openWith(B.page, f, 'Replace'); const replaced = await metaOf(B.page, name);
    await openWith(B.page, f, 'Keep both'); const bothName = (await projects(B.page)).find((n) => n !== name), both = await metaOf(B.page, bothName);
    return { A, B, f, file, mine, replaced, bothName, both, close };
  } catch (e) { await close(); throw e; }
}

/** Export › Plan drawing (the plan template: o.seed of open), every question answered as a person exporting it would. Returns { names (the ZIP's
 *  files), readme, result (the result's words), said (the messages), data: { name: base64 } for the files whose name matches keep (a RegExp) }. */
async function exportPlan(page, keep) {
  await page.evaluate(async (k) => {
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const C = window.PoleCore; if (!C.__mzReal) C.__mzReal = C.makeZipParts; window.__zip = null; const re = k ? new RegExp(k) : null;
    const b64 = (u) => { let x = ''; for (let i = 0; i < u.length; i += 32768) x += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(x); };
    C.makeZipParts = function (parts) { window.__zip = parts.map((x) => ({ name: x.name, data: typeof x.data === 'string' ? x.data : '', b64: re && re.test(x.name) && x.data instanceof Uint8Array ? b64(x.data) : '' })); return C.__mzReal.apply(this, arguments); };
  }, keep ? keep.source : '');
  await closeAll(page); await page.evaluate(() => { window.__zip = null; window.__said.length = 0; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 480; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden && !!window.__zip }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  await page.waitForTimeout(800);
  const out = await page.evaluate(() => ({ names: (window.__zip || []).map((x) => x.name), readme: ((window.__zip || []).find((x) => /README\.txt$/.test(x.name)) || {}).data || '',
    result: document.getElementById('resultBox').innerText, said: window.__said.slice(), data: Object.fromEntries((window.__zip || []).filter((x) => x.b64).map((x) => [x.name, x.b64])) }));
  assert.ok(out.names.length, 'the export made its ZIP'); await closeAll(page); return out;
}
/** A company logo kept on the phone as Settings › Company logo keeps it (a small picture of the colour given), for the user's company. */
const logoPut = (page, colour) => page.evaluate(async (fill) => {
  const S = window.__polecam.S, co = (S.user && S.user.company) || '', c = document.createElement('canvas'); c.width = 40; c.height = 20; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, 40, 20); const data = c.toDataURL('image/png').split(',')[1];
  await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~logo', co, at: '2026-11-01T08:00:00.000Z', type: 'image/png', data, px: 40, py: 20 }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
  S.logoInfo = { co, at: '2026-11-01T08:00:00.000Z', px: 40, py: 20 }; window.__polecam.persist(); return data;
}, colour);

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
/** What a shared file holds: { bundle, points: [each project's points.json], names: the files in it }. */
function fileRead(src) { const F = zipFiles(fs.readFileSync(src)), b = JSON.parse(F.get('bundle.json').toString('utf8')); return { bundle: b, points: b.projects.map((p) => JSON.parse(F.get(p.file).toString('utf8'))), names: [...F.keys()], files: F }; }
/** A copy of a shared file with its bundle.json (and each points.json) changed. */
function fileWith(env, src, name, bundle, points) {
  const F = zipFiles(fs.readFileSync(src)); const b = JSON.parse(F.get('bundle.json').toString('utf8')); if (bundle) bundle(b); F.set('bundle.json', Buffer.from(JSON.stringify(b)));
  if (points) for (const p of b.projects) { const m = JSON.parse(F.get(p.file).toString('utf8')); points(m); F.set(p.file, Buffer.from(JSON.stringify(m))); }
  const out = env.tmp(name); fs.writeFileSync(out, zipOf(F)); return out;
}

/* ---------- (beta 7.64) the next step and the records, the way a user gets to them ---------- */
/* On a computer (body.deskpane) the strip above the bottom bar shows the next step and Records, as before. On a phone or a tablet the strip
   shows no words: its round button #sumIcon (the photo gallery and the number of captures) opens the records, the next step at their top
   (#listNext). These do it the way the user does, on either; the screen is left as it was found (the records closed again). */
const onDesk = (page) => page.evaluate(() => document.body.classList.contains('deskpane'));
const backTo = async (page, n) => { for (let i = 0; i < 8; i++) { if ((await page.evaluate(() => [...document.querySelectorAll('section.sheet')].filter((s) => !s.hidden).length)) <= n) return; await page.goBack(); await page.waitForTimeout(250); } };
/** The next step as the user sees it: { where: 'strip' | 'records', shown (the strip, or the round button), title, line, btn (null: no step),
    ico (the step's icon on a phone), text (all the words shown), list (step lists shown: none), rec (Records there) }. */
async function nextStep(page) {
  if (await onDesk(page)) return page.evaluate(() => { const ms = document.getElementById('mapSummary'), b = document.getElementById('sumStep');
    return { where: 'strip', shown: ms.getClientRects().length > 0 && getComputedStyle(ms).display !== 'none', title: document.getElementById('sumTitle').textContent, line: document.getElementById('sumSub').textContent,
      btn: b.hidden ? null : b.textContent, ico: null, text: ms.innerText, list: ms.querySelectorAll('.step, ol, li, #wfSteps').length, rec: !document.getElementById('sumRecords').hidden }; });
  const shown = await page.evaluate(() => { const g = document.getElementById('sumIcon'); return !!g && g.getClientRects().length > 0 && g.checkVisibility(); });
  const n0 = await page.evaluate(() => [...document.querySelectorAll('section.sheet')].filter((s) => !s.hidden).length);
  await page.click('#sumIcon'); await page.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await page.waitForTimeout(250);
  const r = await page.evaluate(() => { const L = document.getElementById('listNext'), b = document.getElementById('listNextStep'), on = !L.hidden && L.getClientRects().length > 0;
    return { where: 'records', title: on ? document.getElementById('listNextTitle').textContent : null, line: on ? document.getElementById('listNextSub').textContent : null, btn: on ? b.textContent.trim() : null,
      ico: on ? b.dataset.ico : null, text: on ? L.innerText : '', list: L.querySelectorAll('.step, ol, li, #wfSteps').length, rec: true }; });
  await backTo(page, n0); return { shown, ...r };
}
/** Runs the next step: the strip's button on a computer; on a phone the round button, then the step's button at the top of the records. */
async function runStep(page) {
  if (await onDesk(page)) { await page.click('#sumStep'); return; }
  if (await page.evaluate(() => document.getElementById('list').hidden)) { await page.click('#sumIcon'); await page.waitForSelector('#list:not([hidden])', { timeout: 8000 }); }
  await page.click('#listNextStep');
}
/** Opens the records: Records on the strip (a computer), the round button on a phone; then the view asked for ('list', the default, or 'photos'). */
async function openRecords(page, view) {
  if (await onDesk(page)) await page.click('#sumRecords'); else await page.click('#sumIcon');
  await page.waitForSelector('#list:not([hidden])', { timeout: 8000 });
  const tab = (view || 'list') === 'photos' ? '#listViewPhotos' : '#listViewList';
  if (await page.evaluate((t) => { const b = document.querySelector(t); return !!b && b.getClientRects().length > 0 && b.getAttribute('aria-selected') !== 'true'; }, tab)) await page.click(tab);
  await page.waitForTimeout(250);
}

/* ---------- the app's own code, read as text (for the lists a test checks) ---------- */
const src = (file) => fs.readFileSync(path.join(root, file), 'utf8');
/** A list of words written in a file as `const NAME = [ … ]` (its comments left out; `...OTHER` taken from the lists given in `known`). */
function listOf(text, name, known) {
  const m = new RegExp(`\\b${name} = \\[([^\\]]*)\\]`).exec(text); assert.ok(m, `the list ${name} is in the code`);
  const body = m[1].replace(/\/\*[\s\S]*?\*\//g, ''), out = [];
  for (const part of body.split(',').map((s) => s.trim()).filter(Boolean)) { const sp = /^\.\.\.(\w+)$/.exec(part); if (sp) { assert.ok(known && known[sp[1]], `${name} takes ${sp[1]}`); out.push(...known[sp[1]]); } else { const w = /^'([^']*)'$/.exec(part); assert.ok(w, `${name}: ${part}`); out.push(w[1]); } }
  return out;
}

/** Projects is open: the card's Delete, as a user does it ((beta 7.80, interface fix 13) ⋯ More › Delete task…; the bin while there is no folder). The question is then on the screen. */
async function tapDelete(page, name) { const bin = `button.tmtool.del[aria-label="Delete ${name}"]`; if (await page.$(bin)) { await page.click(bin); return; } await page.click(`button.tmtool.pf-more-t[aria-label="More ${name}"]`); await page.waitForTimeout(200); await page.click('#pfMenu button:has-text("Delete task…")'); }
module.exports = { root, tapDelete, T0, JUAN, MARIA, PEDRO, COMPUTER, PHONE, TABLET, start, open, poles, row, closeAll, openProject, nextStep, runStep, openRecords, metaOf, metaEdit, recsOf, projects, said, asked, press, settled, share, offer, openWith, shareRound, exportPlan, logoPut, zipFiles, zipOf, fileRead, fileWith, src, listOf };
