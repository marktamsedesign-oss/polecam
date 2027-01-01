/* (stage 29, sheets for the existing cable) The owner (on beta 7.35): "On the printed pdf export plan, allow user to select if it wants to include grid of
   the existing cable. Default is the new fiber scope only and leave existing on keymap or dxf only exports". Run: node --test tests/existing-sheets.spec.cjs
   (or python3 tests/run_all.py --only existing-sheets). The app (a computer, 1280 x 900; a phone, 390 x 844, touch), a made-up project: a new 12C route (6
   poles along a made-up street) and an existing 72C fiber (8 existing poles going north 1.2 km from its first pole, off the new route), the made-up plan
   template; OpenStreetMap (Overpass) answered with no roads.
   - Plan style › Map sheets › Sheets for the existing cable: Off: new fiber scope only (pressed) / On; its hint says what Off means (the key map, the DXF);
     the card's line says it. Export › Plan drawing shows the same choice (the project has an existing fiber).
   - Off (the default; kept with the project at its first plan): the plan's job leaves the existing fiber's 8 poles out of the sheets' scope (job.newScope);
     the export with its PDF makes the DXF with every sheet (newScope.all) and the PDF from the printed plan's sheets (fewer, the same names, the same
     grid); the Drawing shows the printed plan's sheets; the PMI as with On.
   - On: one plan, every sheet, as before (no newScope).
   - A project whose plan was edited on the Drawing before this choice came (a photo placed by hand): On at its first plan, kept, and said.
   - The phone: the row fits (no page sideways).
   No page errors. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-kit.dxf'), 'utf8');
const A = 'DEMO EXSHEETS A', B = 'DEMO EXSHEETS B', T0 = '2026-12-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LA0 = 7.10465, LO0 = 125.6010, D = 0.00036;
/** The project's records: n1…n6 along the street (n1 and n4 existing), x1…x8 existing north of n1, 150 m apart. */
const recsOf = (proj) => [...Array.from({ length: 6 }, (_, i) => ({ id: `${proj.slice(-1)}n${i + 1}`, project: proj, element: 'Pole', poleId: `CC-${9101 + i}`, poleType: 'Concrete', status: i % 3 === 0 ? 'Existing' : 'Proposed', lat: LA0 + 0.00005, lon: LO0 + i * D, accuracy: 4, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric', clamp: '8-10' } })),
  ...Array.from({ length: 8 }, (_, i) => ({ id: `${proj.slice(-1)}x${i + 1}`, project: proj, element: 'Pole', poleId: `EP-${7001 + i}`, poleType: 'Concrete', status: 'Existing', lat: LA0 + 0.0014 * (i + 1), lon: LO0 - 0.00005, accuracy: 4, created: T0, updated: T0, takenAt: T0, by: USER.name, boq: { owner: 'Electric' } }))];
const metaOf = (proj, more) => { const k = proj.slice(-1), n = Array.from({ length: 6 }, (_, i) => `${k}n${i + 1}`), x = [n[0], ...Array.from({ length: 8 }, (_, i) => `${k}x${i + 1}`)];
  return { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: n.slice(1).map((b, i) => [n[i], b, 'F12']), linksAt: T0,
    fibers: [{ n: 1, fid: `${k}f1`, cab: 'F72', side: 'auto', ex: true, cores: 72, path: x, fromSt: '', toSt: '', o: USER.name, t: T0 }, { n: 2, fid: `${k}f2`, cab: 'F12', side: 'auto', ex: false, path: n, fromSt: '', toSt: '', o: USER.name, t: T0 }], ...(more || {}) }; };
const ROADS = { version: 0.6, elements: [] };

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

/** A computer (or o.phone) with both made-up projects (B: a photo placed by hand on its Drawing, before the choice came), project o.proj open, the
    template; Overpass answered with no roads; the builder on the page: each export's build kept (window.__exp: its job's newScope, its sheets), and which
    of them each PDF was made from (window.__pdf). */
async function open(o) {
  o = o || {};
  const ctx = await browser.newContext({ viewport: o.phone ? { width: 390, height: 844 } : { width: 1280, height: 900 }, isMobile: !!o.phone, hasTouch: !!o.phone, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', async (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if (u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ROADS) }); return r.abort(); });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  const RECS = [...recsOf(A), ...recsOf(B)], META = { [A]: metaOf(A), [B]: metaOf(B, { phPin: { Bn3: [4, 6] } }) };
  await page.evaluate(async ({ RECS, META, USER, proj }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: Object.keys(META), project: proj, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off', drawLegendOpen: false,
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfLabels: 'std' }, meta: META }));
  }, { RECS, META, USER, proj: o.proj || A });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.evaluate(async ({ text, T0 }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-kit.dxf', size: text.length, at: T0, from: 'file', id: '' }; window.__polecam.persist();
    const load = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    if (!window.GeDxfTpl) await load('dxftpl.js'); if (!window.GeDxfPdf) await load('dxfpdf.js');
    const Tp = window.GeDxfTpl, real = Tp.build, Pd = window.GeDxfPdf, realPdf = Pd.toPdf; Tp.__w = true; window.__exp = []; window.__pdf = [];
    Tp.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ ns: job.newScope ? JSON.parse(JSON.stringify(job.newScope)) : null, text: out.text, sheets: out.report.sheets.slice(), geo: out.report.grid.geo, nsr: out.report.newScope || null, values: job.values }); return out; };
    Pd.toPdf = function (text, opt) { window.__pdf.push(window.__exp.findIndex((x) => x.text === text)); return realPdf.call(this, text, opt); };
  }, { text: SEED, T0 });
  return { ctx, page, errors };
}
/** Export › Plan drawing (each question answered as a user going on would): the builds kept and the PDFs' (their builds' index). */
async function exportPlan(page) {
  for (let i = 0; i < 8 && await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length); i++) { await page.goBack(); await page.waitForTimeout(500); }
  await page.evaluate(() => { window.__exp = []; window.__pdf = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  const row = await page.evaluate(() => { const r = document.getElementById('dxfExShRow'); return { hidden: r.hidden, chips: [...r.querySelectorAll('.chip')].map((b) => [b.textContent, b.getAttribute('aria-checked')]), hint: document.getElementById('dxfExShHint').textContent }; });
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('doDxf').click(); });
  for (let i = 0; i < 400; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B2 = [...document.querySelectorAll('#askBox .row button')]; (B2.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B2.pop()).click(); }); continue; }
    if (st.res) break;
  }
  const e = await page.evaluate(() => ({ builds: window.__exp.map(({ text, ...x }) => x), pdf: window.__pdf.slice() }));
  await page.evaluate(() => { document.getElementById('resultBox').hidden = true; });
  for (let i = 0; i < 8 && await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length); i++) { await page.goBack(); await page.waitForTimeout(500); }
  return { row, ...e };
}
/** The Drawing open until its plan is made (fresh: one more than it had made, after a change): the sheets it shows. */
async function drawingSheets(page, fresh) {
  const was = fresh ? await page.evaluate(() => { const s = window.__polecam.drwPlan(); return s ? s.made : 0; }) : 0;
  await page.click('#drawBtn');
  for (let i = 0; i < 240; i++) { const s = await page.evaluate(() => window.__polecam.drwPlan()); if (s && s.on && !s.busy && !s.pending && s.made > was && s.sheets) return s.sheets.map((x) => x.name); await page.waitForTimeout(250); }
  throw new Error('the Drawing made no plan');
}
const styleRow = (page) => page.evaluate(() => { const r = document.getElementById('stExShRow'); return { lbl: r.querySelector('.lbl').textContent, sec: r.closest('details').id, chips: [...r.querySelectorAll('.chip')].map((b) => [b.textContent, b.getAttribute('aria-pressed')]), hint: document.getElementById('stExShHint').textContent, sum: document.querySelector('#stGrid > summary .secsum').textContent }; });
const meta = (page, p) => page.evaluate((p) => { const m = window.__polecam.S.meta[p] || {}; return [m.exSheets, !!m.exSheetsKept]; }, p);
const nm = (s) => String(s).replace(/^GEO(?: \(\d+\))?: /, '');

test('Off (the default): the printed plan and the Drawing have the new route\'s sheets; the DXF every sheet on their grid; On: every sheet, as before', async () => {
  const { ctx, page, errors } = await open();
  assert.deepEqual(await meta(page, A), [undefined, false], 'not set before its first plan');
  const sc = await page.evaluate(() => window.__polecam.exSheets.scope());
  assert.equal(sc.exs, 'off'); assert.deepEqual(sc.ns, { out: Array.from({ length: 8 }, (_, i) => `Ax${i + 1}`), xcab: false }, 'the existing fiber\'s poles off the new route; its first pole (on the new route) in');
  assert.deepEqual(await meta(page, A), ['off', false], 'kept at its first plan');
  // Plan style › Map sheets
  await page.click('#drawBtn'); await page.waitForTimeout(800); await page.evaluate(() => document.getElementById('drawSetBtn').click()); await page.waitForTimeout(900);
  let r = await styleRow(page);
  assert.equal(r.lbl, 'Sheets for the existing cable'); assert.equal(r.sec, 'stGrid'); assert.deepEqual(r.chips, [['Off: new fiber scope only', 'true'], ['On', 'false']]);
  assert.match(r.hint, /^Off: the printed plan \(the PDF of the sheets, the One PDF\) and the Drawing have map sheets for the new fiber scope only\. The existing cable is still drawn and shown on the key map, and the AutoCAD file \(DXF\) has its sheets too\. The BOQ and the PMI are the same either way\. This project: 1 existing fiber\.$/);
  assert.match(r.sum, / · new fiber scope only$/);
  // the Drawing: the printed plan's sheets
  for (let i = 0; i < 8 && await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length); i++) { await page.goBack(); await page.waitForTimeout(500); }
  const dOff = await drawingSheets(page);
  // the export: the DXF every sheet (newScope.all), its PDF from the printed plan's build
  const eOff = await exportPlan(page);
  assert.deepEqual([eOff.row.hidden, eOff.row.chips], [false, [['Off: new fiber scope only', 'true'], ['On', 'false']]]); assert.match(eOff.row.hint, /^The PDF prints the new fiber’s sheets only; the existing cable stays on the key map and in the DXF/);
  assert.equal(eOff.builds.length, 2, 'the DXF, then the printed plan');
  const [dxf, prt] = eOff.builds;
  assert.equal(dxf.ns.all, true); assert.equal(prt.ns.all, undefined); assert.deepEqual(eOff.pdf, [1], 'the PDF from the printed plan');
  assert.ok(prt.sheets.length < dxf.sheets.length, `fewer printed sheets: ${dxf.sheets} / ${prt.sheets}`);
  assert.deepEqual(dxf.geo, prt.geo, 'the same grid'); assert.deepEqual(dxf.nsr.scope, prt.sheets.map(nm), 'the DXF says which it prints');
  assert.deepEqual(prt.sheets.map(nm).filter((x) => !dxf.sheets.map(nm).includes(x)), [], 'the same names');
  assert.deepEqual(dOff, prt.sheets.map(nm), 'the Drawing shows the printed plan\'s sheets');
  // On: one plan, every sheet, as before
  await page.evaluate(() => document.getElementById('drawSetBtn').click()); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('#stExSh [data-v="on"]').click()); await page.waitForTimeout(300);
  assert.deepEqual(await meta(page, A), ['on', false]); r = await styleRow(page);
  assert.deepEqual(r.chips, [['Off: new fiber scope only', 'false'], ['On', 'true']]); assert.match(r.hint, /^On: map sheets for the existing cable too/); assert.match(r.sum, / · existing cable sheets on$/);
  const eOn = await exportPlan(page);
  assert.equal(eOn.builds.length, 1); assert.equal(eOn.builds[0].ns, null); assert.deepEqual(eOn.pdf, [0]);
  assert.ok(eOn.builds[0].sheets.length > prt.sheets.length, 'the existing fiber\'s sheets printed');
  for (const k of Object.keys(eOn.builds[0].values).filter((x) => /^PMI_/.test(x))) assert.equal(dxf.values[k], eOn.builds[0].values[k], `${k} the same`);
  const dOn = await drawingSheets(page, true); assert.deepEqual(dOn, eOn.builds[0].sheets.map(nm), 'the Drawing: every sheet');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a plan edited on the Drawing before the choice came keeps its sheets: On, kept and said; the phone: the rows fit', async () => {
  const { ctx, page, errors } = await open({ proj: B, phone: true });
  const sc = await page.evaluate(() => window.__polecam.exSheets.scope());
  assert.deepEqual([sc.exs, sc.ns], ['on', null]); assert.deepEqual(await meta(page, B), ['on', true]);
  await page.click('#drawBtn'); await page.waitForTimeout(800); await page.evaluate(() => document.getElementById('drawSetBtn').click()); await page.waitForTimeout(900);
  await page.evaluate(() => { const d = document.getElementById('stGrid'); d.open = true; document.getElementById('stExShRow').scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(400);
  const r = await styleRow(page);
  assert.deepEqual(r.chips, [['Off: new fiber scope only', 'false'], ['On', 'true']]); assert.match(r.hint, /Kept On for this project: its plan was edited on the Drawing before this choice came, so its sheets stay as they were\./);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, 'no page sideways');
  const box = await page.evaluate(() => { const b = document.getElementById('stExSh').getBoundingClientRect(); return [b.left, b.right]; }); assert.ok(box[0] >= 0 && box[1] <= 390, `the chips on the screen: ${box}`);
  await page.evaluate(() => document.querySelector('#stExSh [data-v="off"]').click()); await page.waitForTimeout(300);
  assert.deepEqual(await meta(page, B), ['off', false], 'the user\'s choice: no longer kept');
  const sc2 = await page.evaluate(() => window.__polecam.exSheets.scope()); assert.equal(sc2.ns.out.length, 8);
  assert.deepEqual(errors, []);
  await ctx.close();
});
