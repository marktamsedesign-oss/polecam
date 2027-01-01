/* (beta 7.24, RTA strategy) the owner: "Planning Scenario: Hard to acquire RTA Strategy: Apply RTA (electical or other Telco) + Propose pole on each side of
   their poles (ELectrical + other Telco if user specified); this is done so that the Contractor will process the Request to attach (RTA) and Proposed Pole
   permits separately all using the same plan pdf or a separate plan pdf. Separate BOQ per planned attachments and BOQ accounting all items." In the browser.
   Run: node --test tests/rta-strategy.spec.cjs (or python3 tests/run_all.py --only rta-strategy).
   A made-up As-Plan project: 6 made-up poles 37–42 m apart on a 12C figure 8 cable: proposed (Globe), electric, PLDT, electric (a coop's), an existing
   Globe pole, proposed; the made-up template on the phone (its title block's project field made @@PROJECT_TYPE@@, so the title blocks show which plan).
   - Plan style › Hard to acquire RTA (a card, last): off, its line; on: whose poles (Electric always, a chip for PLDT with its count), the distance, the
     proposed poles' size; the line says how many poles.
   - Export › Plan drawing › Both plans: hidden while off; on: One PDF, RTA plan first (default) or Each plan its own PDF, kept. The AutoCAD ZIP: the RTA
     plan's DXF and the proposed poles plan's (their title blocks RTA PLAN and PROPOSED POLES PLAN), the sheets in one PDF (RTA plan first) or in each
     plan's folder with its own PDF; the proposed poles plan: a proposed pole 1 m beside each electric pole, along the cable, carrying it (the spans
     through it), its PMI (no RTA for them, the proposed poles counted); One PDF to print: one PDF with both plans' sheets, or a ZIP of two PDFs.
   - (the merged plan; the owner, 2 Dec: "is there also a 3rd plan that merge electrical/other telco attachment and this propose poles on the same pdf?")
     Export › Plan drawing › Merged plan only, or Also the merged plan with the two plans: their poles as the RTA plan draws them (the cable on them, their
     RTA rows) and each one's proposed pole beside it (not on the cable, its own number, its size), MERGED PLAN in the title blocks; in one PDF after the
     two plans, or in its own folder; One PDF to print alone. The Drawing's switch: Merged.
   - Export › Material list: three BOQs (the RTA plan's with its RTA rows, the proposed poles plan's, all items: each item at the larger of the two) and
     each plan's survey quantities and theirs.
   - The Drawing: the switch (RTA plan / Proposed poles); the proposed poles plan drawn (the proposed poles in place of the electric poles); a proposed
     pole tapped: its distance and side, further (+0.5 m), the other side, as the plan then has it; Edit goes back to the RTA plan.
   - Byte for byte: the choice off (never set, or set and taken off, after the Drawing showed the proposed poles plan): the plan's DXF and the Excel BOQ
     as before; the records and the route untouched by plan (b).
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { editOn } = require('./drawing-edit.cjs');

const root = path.resolve(__dirname, '..', 'app');
const C = require(path.join(root, 'core.js'));
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8').replace(/@@PROJECT@@/g, '@@PROJECT_TYPE@@'); // (the made-up template; its project field: the project type)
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

const NAME = 'DEMO RTA PLANS', T0 = '2026-11-01T08:00:00.000Z';
const USER = { name: 'Juan Dela Cruz', mobile: '09170000001', email: 'juan@demo-contractor.example', company: 'DEMO CONTRACTOR' };
const LON = [125.6010, 125.60137, 125.60174, 125.60212, 125.60248, 125.60286];
const KIND = [['Proposed', 'Globe', '', 'GT-9401'], ['Existing', 'Concrete', 'Electric', 'CC-9402'], ['Existing', 'Concrete', 'PLDT', 'CC-9403'], ['Existing', 'Concrete', 'Electric', 'CC-9404'], ['Existing', 'Globe', '', 'GT-9405'], ['Proposed', 'Globe', '', 'GT-9406']];
const RECS = LON.map((lon, i) => ({ id: `p${i + 1}`, project: NAME, element: 'Pole', poleId: KIND[i][3], poleType: KIND[i][1], status: KIND[i][0], lat: 7.10465, lon, accuracy: 4.2, created: `2026-11-01T08:0${i}:00.000Z`, updated: T0, takenAt: T0, by: USER.name,
  boq: { ...(KIND[i][2] ? { owner: KIND[i][2] } : {}), ...(i === 3 ? { ownerName: 'DEMO COOP' } : {}), clamp: '8-10', ...(KIND[i][0] === 'Proposed' ? { height: '9.14m', cls: '7A' } : {}) } }));
const LINKS = LON.slice(1).map((_, i) => [`p${i + 1}`, `p${i + 2}`, 'F12']);
/** (beta 7.27, proposed pole drag) a made-up street along the poles, 4 m south of them (OpenStreetMap's answer, made up): the plan draws poles beside it */
const OVERPASS = { version: 0.6, elements: [{ type: 'way', id: 1, tags: { highway: 'residential', name: 'MADE-UP ST' }, geometry: [[7.10461, 125.6004], [7.10461, 125.6036]].map(([lat, lon]) => ({ lat, lon })) }] };

/** The app with the made-up project (meta: more of its meta, exp: of S.exp) and the made-up template; each plan built kept (its job and DXF), each ZIP's and Excel's parts kept. */
async function open(o) {
  const ctx = await browser.newContext({ ...((o || {}).desk ? { viewport: { width: 1280, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: 'block' }); // ((beta 7.26) o.desk: a laptop, a mouse)
  await ctx.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(base)) return r.continue(); if ((o || {}).roads && u.startsWith('https://overpass-api.de/')) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(OVERPASS) }); return r.abort(); }); // ((beta 7.27) o.roads: the made-up street)
  const page = await ctx.newPage(), errors = []; page.__touch = !(o || {}).desk;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ RECS, NAME, USER, LINKS, o }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); RECS.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [NAME], project: NAME, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true, drawMapKind: 'off',
      exp: { dxfMode: 'tpl', dxfPdf: true, dxfCef: false, planOut: 'files', dxfPhotos: false, ...(o.exp || {}) }, meta: { [NAME]: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: LINKS, cables24: true, ...(o.meta || {}) } } }));
  }, { RECS, NAME, USER, LINKS, o: o || {} });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await page.addStyleTag({ content: '#toast{display:none!important}' });
  await page.evaluate(async (text) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => { const d = r.result, tx = d.transaction('packs', 'readwrite'); tx.objectStore('packs').put({ k: '~dxfseed', text }); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    const S = window.__polecam.S; S.dxfSeed = { name: 'plan-seed-made-up-blocks.dxf', size: text.length, at: '2026-11-01T08:00:00.000Z', from: 'file', id: '' }; window.__polecam.persist();
    if (!window.GeDxfTpl) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'dxftpl.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
    const T = window.GeDxfTpl, real = T.build; T.__w = true; window.__exp = [];
    T.build = function (seed, job) { const out = real.call(this, seed, job); window.__exp.push({ job: JSON.parse(JSON.stringify({ pts: job.pts.map((p) => ({ id: p.id, status: p.status, E: p.E, N: p.N, label1: p.label1, el: p.el, height: p.height, noLL: !!p.noLL })), hide: job.hide || [], style: job.style || {}, spans: job.spans.map((s) => ({ ia: s.ia, ib: s.ib, len: s.len })), values: job.values, pmiItems: job.pmiItems, photos: job.photos, seqOf: job.seqOf })), text: out.text, drawnAt: JSON.parse(JSON.stringify(out.report.drawnAt || {})) }); return out; };
    const PR = window.PoleReports, xl = PR.buildXlsxParts; window.__xl = []; PR.buildXlsxParts = function (sheets) { window.__xl.push(JSON.parse(JSON.stringify(sheets))); return xl.apply(this, arguments); };
    const PC = window.PoleCore, zp = PC.makeZipParts; window.__zip = []; PC.makeZipParts = function (files) { window.__zip.push(files.map((f) => ({ name: f.name, n: typeof f.data === 'string' ? f.data.length : f.data.length }))); return zp.apply(this, arguments); };
  }, SEED);
  return { ctx, page, errors };
}
const closeAll = async (page) => { for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => document.querySelectorAll('section.sheet:not([hidden])').length))) return; await page.goBack(); await page.waitForTimeout(500); } };
/** An export button pressed on the Export screen (id: doDxf, xOnePdf, doBoq), the questions answered; → the result's file name. */
async function exportGo(page, id) {
  await closeAll(page); await page.evaluate(() => { window.__exp = []; window.__xl = []; window.__zip = []; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(900);
  await page.evaluate((id) => { document.getElementById('resultBox').hidden = true; document.getElementById(id).click(); }, id);
  for (let i = 0; i < 320; i++) {
    await page.waitForTimeout(250);
    const st = await page.evaluate(() => ({ ask: !document.getElementById('askBox').hidden, res: !document.getElementById('resultBox').hidden }));
    if (st.ask) { await page.evaluate(() => { const B = [...document.querySelectorAll('#askBox .row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || document.querySelector('#askBox .row button.primary') || B.pop()).click(); }); continue; }
    if (st.res) break;
  }
  return page.evaluate(() => ({ name: document.getElementById('resultName').textContent.replace(/ · .*$/, ''), exp: window.__exp, xl: window.__xl, zip: window.__zip, inside: [...document.querySelectorAll('#resultInside b')].map((b) => b.textContent) }));
}
const setRta = (page, r) => page.evaluate(({ r, NAME }) => { const P = window.__polecam, S = P.S; S.meta[NAME] = { ...S.meta[NAME] }; if (r) S.meta[NAME].rtaHard = r; else delete S.meta[NAME].rtaHard; P.persist(); }, { r, NAME });
const utm = (lat, lon) => { const u = C.utmForward(lat, lon, 51, false); return [u.E, u.N]; };
const cellV = (c) => (c && typeof c === 'object' ? c.v : c);

test('Plan style › Hard to acquire RTA: the card (last), off; on: whose poles (Electric always, PLDT with its count), the distance, the size; its line', async () => {
  const { ctx, page, errors } = await open();
  try {
    await page.evaluate(() => document.getElementById('goPlanStyle').click()); await page.waitForTimeout(900);
    const card = () => page.evaluate(() => { const d = document.getElementById('stHard'); return { hidden: d.hidden, sum: d.querySelector(':scope > summary .secsum').textContent, on: document.getElementById('rhOn').checked,
      owners: [...document.querySelectorAll('#rhOwners .chip')].map((b) => [b.textContent, b.getAttribute('aria-pressed') === 'true', b.disabled]), rows: ['rhOwnRow', 'rhDRow', 'rhSzRow'].map((id) => !document.getElementById(id).hidden),
      d: [...document.querySelectorAll('#rhD .chip')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.v), cards: [...document.querySelectorAll('#plCards > details.stsec:not([hidden])')].map((x) => x.id) }; });
    let c = await card();
    assert.equal(c.cards[c.cards.length - 1], 'stHard', 'the last card shown'); assert.equal(c.hidden, false); // ((beta 7.72) the cards shown: the ODN network card is on ODN projects only)
    assert.equal(c.sum, 'Off: the RTA plan only'); assert.equal(c.on, false); assert.deepEqual(c.rows, [false, false, false]);
    await page.tap('#stHard > summary'); await page.waitForTimeout(500);
    await page.tap('#rhOnRow .swi'); await page.waitForTimeout(500);
    c = await card();
    assert.equal(c.on, true); assert.deepEqual(c.rows, [true, true, true]);
    assert.deepEqual(c.owners, [['Electric (2)', true, true], ['PLDT (1)', false, false]], 'the electric poles always; PLDT to tick');
    assert.equal(c.sum, 'On · 2 poles (electric 2) · 1 m beside'); assert.deepEqual(c.d, ['1']);
    await page.tap('#rhOwners .chip[data-k="PLDT"]'); await page.waitForTimeout(400);
    await page.tap('#rhD .chip[data-v="1.5"]'); await page.waitForTimeout(400);
    await page.selectOption('#rhH', '10.6m'); await page.waitForTimeout(400);
    c = await card();
    assert.equal(c.sum, 'On · 3 poles (electric 2, PLDT 1) · 1.5 m beside');
    assert.deepEqual(await page.evaluate(() => window.__polecam.rta.cfg()), { d: 1.5, tel: ['PLDT'], size: { height: '10.6m' }, pole: {}, ll: true }); // ((beta 7.26) ll: the proposed poles' lat / long shown)
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rhLL .chip')].map((b) => [b.textContent, b.getAttribute('aria-pressed')])), [['Show', 'true'], ['Hide', 'false']], '(beta 7.26) their lat / long: Show');
    assert.equal(await page.evaluate(() => document.getElementById('rhH').options[0].textContent), 'Height: 9.14m (as your proposed poles)');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('section.sheet:not([hidden]) .body')].some((b) => b.scrollWidth > b.clientWidth + 1)), false, 'nothing sideways');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Export › Plan drawing › Both plans: hidden while off; One PDF (RTA plan first) or each its own; both plans\' DXFs, title blocks, proposed poles and PMI', async () => {
  const { ctx, page, errors } = await open();
  try {
    await page.evaluate(() => document.getElementById('exportBtn').click()); await page.waitForTimeout(900);
    assert.equal(await page.evaluate(() => document.getElementById('dxfPlansRow').hidden), true, 'no choice while off');
    await closeAll(page); await setRta(page, { on: true, d: 1, tel: [] });
    await page.evaluate(() => document.getElementById('exportBtn').click()); await page.waitForTimeout(900);
    await page.evaluate(() => { const c = document.getElementById('dxfCard'); if (!c.classList.contains('xopen')) c.querySelector('.head').click(); }); await page.waitForTimeout(500);
    const ch = () => page.evaluate(() => ({ hidden: document.getElementById('dxfPlansRow').hidden, chips: [...document.querySelectorAll('#dxfPlans .chip')].map((b) => [b.textContent, b.getAttribute('aria-checked') === 'true']), hint: document.getElementById('dxfPlansHint').textContent, v: window.__polecam.S.exp.rtaPlans || '' }));
    let c = await ch();
    assert.equal(c.hidden, false); assert.deepEqual(c.chips, [['One PDF, RTA plan first', true], ['Each plan its own PDF', false], ['Merged plan only', false]]);
    assert.deepEqual(await page.evaluate(() => [document.getElementById('dxfPlansMRow').hidden, document.getElementById('dxfPlansM').checked]), [false, false], '(the merged plan) Also the merged plan: off');
    assert.match(c.hint, /^The RTA plan’s sheets, then the proposed poles plan’s, in one PDF; the AutoCAD files side by side/);
    // one PDF: both DXFs, one PDF of the sheets (the RTA plan first)
    let r = await exportGo(page, 'doDxf');
    assert.match(r.name, /_PLAN_UTM51N_DXF\.zip$/);
    assert.equal(r.exp.length, 2, 'two plans built');
    const [A, B] = r.exp;
    assert.equal(A.job.values.PROJECT_TYPE, 'RTA PLAN'); assert.equal(B.job.values.PROJECT_TYPE, 'PROPOSED POLES PLAN');
    assert.ok(A.text.includes('RTA PLAN') && !A.text.includes('PROPOSED POLES PLAN'), 'the RTA plan\'s title blocks'); assert.ok(B.text.includes('PROPOSED POLES PLAN'), 'the proposed poles plan\'s title blocks');
    const names = r.zip[0].map((f) => f.name);
    assert.deepEqual(names.filter((n) => /\.(dxf|pdf)$/.test(n)).map((n) => n.replace(/^.*_PLAN_UTM51N/, '…')), ['…_RTA_PLAN.dxf', '…_PROPOSED_POLES_PLAN.dxf', '…_SHEETS.pdf']);
    assert.ok(names.includes('README.txt'));
    // the proposed poles plan: p2 and p4 (electric) left off, a proposed pole 1 m beside each along the cable; the cable through them
    assert.deepEqual(A.job.pts.map((p) => p.id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    assert.deepEqual(B.job.pts.map((p) => p.id), ['p1', 'p2~PP', 'p3', 'p4~PP', 'p5', 'p6']);
    for (const k of ['p2', 'p4']) {
      const a = A.job.pts.find((p) => p.id === k), b = B.job.pts.find((p) => p.id === `${k}~PP`), d = Math.hypot(b.E - a.E, b.N - a.N);
      assert.equal(b.status, 'Proposed'); assert.equal(b.label1, 'PROP.POLE');
      assert.ok(Math.abs(d - 1) < 0.01, `${k}: 1 m beside (${d.toFixed(3)} m)`);
      assert.ok(Math.abs(b.N - a.N) < 0.02, `${k}: along the cable (east–west), the same side of the road`);
    }
    assert.deepEqual(B.job.spans.map((s) => `${s.ia}-${s.ib}`), ['p1-p2~PP', 'p2~PP-p3', 'p3-p4~PP', 'p4~PP-p5', 'p5-p6']);
    assert.ok(Math.abs((B.job.spans[0].len - A.job.spans[0].len) - 1) < 0.02 && Math.abs((A.job.spans[1].len - B.job.spans[1].len) - 1) < 0.02, 'the spans each side 1 m longer and shorter');
    // the PMI: no RTA for the electric poles in the proposed poles plan; the proposed poles counted
    assert.equal(A.job.values.PMI_RTA_LOCAL_COOP, '2'); assert.equal(B.job.values.PMI_RTA_LOCAL_COOP, '0');
    assert.equal(A.job.values.PMI_RTA_OTHER_PLDT, '1'); assert.equal(B.job.values.PMI_RTA_OTHER_PLDT, '1', 'PLDT not ticked: RTA in both');
    assert.equal(A.job.values.PMI_PROPOSED_POLE, '2'); assert.equal(B.job.values.PMI_PROPOSED_POLE, '4');
    assert.equal(B.job.pmiItems.points.filter((x) => x.v.PMI_PROPOSED_POLE).length, 4, 'each sheet\'s BOQ table: the proposed poles where they are');
    // the records and the route as they were
    assert.deepEqual(await page.evaluate(() => [window.__polecam.points.map((p) => p.id).join(','), JSON.stringify(window.__polecam.S.meta['DEMO RTA PLANS'].links)]), ['p1,p2,p3,p4,p5,p6', JSON.stringify(LINKS)]);
    assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('polecam.settings'))).meta[NAME].links.length, 5, 'saved as they are');
    // each plan its own PDF: each plan in its folder, with its DXF and its PDF
    await page.evaluate(() => document.querySelector('#dxfPlans .chip[data-v="two"]').click()); await page.waitForTimeout(300);
    c = await ch(); assert.equal(c.v, 'two'); assert.deepEqual(c.chips.map((x) => x[1]), [false, true, false]); assert.match(c.hint, /^Each plan its own PDF, and its AutoCAD file and pictures in its own folder/);
    r = await exportGo(page, 'doDxf');
    assert.deepEqual(r.zip[0].map((f) => f.name).filter((n) => /\.(dxf|pdf)$/.test(n)).map((n) => n.replace(/[^/]*_PLAN_UTM51N/, '…')), ['RTA_PLAN/…_RTA_PLAN.dxf', 'PROPOSED_POLES_PLAN/…_PROPOSED_POLES_PLAN.dxf', 'RTA_PLAN/…_RTA_PLAN_SHEETS.pdf', 'PROPOSED_POLES_PLAN/…_PROPOSED_POLES_PLAN_SHEETS.pdf']);
    // One PDF to print: two PDFs in one ZIP (each its own), then one PDF of both
    await closeAll(page); await page.evaluate(() => { window.__polecam.S.exp.planOut = 'onepdf'; window.__polecam.persist(); });
    r = await exportGo(page, 'xOnePdf');
    assert.match(r.name, /_PLANS\.zip$/); assert.deepEqual(r.zip[r.zip.length - 1].map((f) => f.name.replace(/^.*_\d{8}_\d{4}_/, '')), ['RTA_PLAN.pdf', 'PROPOSED_POLES_PLAN.pdf']);
    await page.evaluate(() => { window.__polecam.S.exp.rtaPlans = 'one'; window.__polecam.persist(); });
    r = await exportGo(page, 'xOnePdf');
    assert.match(r.name, /_PLAN\.pdf$/); assert.deepEqual(r.inside, ['RTA plan', 'Proposed poles plan'], 'one PDF: the RTA plan first');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(the merged plan) Merged plan only, and Also the merged plan with the two plans: their poles with the cable and their RTA, the proposed poles beside them, MERGED PLAN', async () => {
  const { ctx, page, errors } = await open({ meta: { rtaHard: { on: true, d: 1, tel: [] } }, exp: { rtaPlans: 'merged' } });
  try {
    let r = await exportGo(page, 'doDxf');
    assert.equal(r.exp.length, 1, 'one plan: the merged plan');
    const M = r.exp[0].job;
    assert.equal(M.values.PROJECT_TYPE, 'MERGED PLAN'); assert.ok(r.exp[0].text.includes('MERGED PLAN'));
    assert.deepEqual(M.pts.map((p) => p.id), ['p1', 'p2', 'p2~PP', 'p3', 'p4', 'p4~PP', 'p5', 'p6'], 'their poles kept, each one\'s proposed pole after it');
    assert.deepEqual(M.spans.map((s) => `${s.ia}-${s.ib}`), ['p1-p2', 'p2-p3', 'p3-p4', 'p4-p5', 'p5-p6'], 'the cable once, on their poles (as the RTA plan)');
    for (const k of ['p2', 'p4']) { const a = M.pts.find((p) => p.id === k), b = M.pts.find((p) => p.id === `${k}~PP`); assert.equal(b.status, 'Proposed'); assert.equal(b.label1, 'PROP.POLE'); assert.ok(Math.abs(Math.hypot(b.E - a.E, b.N - a.N) - 1) < 0.01, `${k}: its proposed pole 1 m beside it`); }
    assert.equal(M.values.PMI_RTA_LOCAL_COOP, '2', 'the RTA of their poles'); assert.equal(M.values.PMI_PROPOSED_POLE, '4', 'and the proposed poles: all items');
    const nums = Object.values(M.seqOf); assert.equal(new Set(nums).size, nums.length, `every point its own number: ${JSON.stringify(M.seqOf)}`); assert.ok(M.seqOf['p2~PP'] && M.seqOf['p2'], 'their pole and its proposed pole each numbered');
    assert.deepEqual(r.zip[0].map((f) => f.name).filter((n) => /\.(dxf|pdf)$/.test(n)).map((n) => n.replace(/^.*_PLAN_UTM51N/, '…')), ['…_MERGED_PLAN.dxf', '…_MERGED_PLAN_SHEETS.pdf']);
    // with the two plans: each in its folder; in one PDF after them
    await page.evaluate(() => { const S = window.__polecam.S; S.exp.rtaPlans = 'two'; S.exp.rtaMerge = true; window.__polecam.persist(); });
    r = await exportGo(page, 'doDxf');
    assert.deepEqual(r.exp.map((x) => x.job.values.PROJECT_TYPE), ['RTA PLAN', 'PROPOSED POLES PLAN', 'MERGED PLAN']);
    assert.deepEqual(r.zip[0].map((f) => f.name).filter((n) => /\.dxf$/.test(n)).map((n) => n.replace(/[^/]*_PLAN_UTM51N/, '…')), ['RTA_PLAN/…_RTA_PLAN.dxf', 'PROPOSED_POLES_PLAN/…_PROPOSED_POLES_PLAN.dxf', 'MERGED_PLAN/…_MERGED_PLAN.dxf']);
    await page.evaluate(() => { window.__polecam.S.exp.rtaPlans = 'one'; window.__polecam.persist(); });
    r = await exportGo(page, 'doDxf');
    assert.deepEqual(r.zip[0].map((f) => f.name).filter((n) => /\.(dxf|pdf)$/.test(n)).map((n) => n.replace(/^.*_PLAN_UTM51N/, '…')), ['…_RTA_PLAN.dxf', '…_PROPOSED_POLES_PLAN.dxf', '…_MERGED_PLAN.dxf', '…_SHEETS.pdf']);
    assert.ok(r.inside.includes('README.txt'));
    // the two plans as before with it: the same RTA and proposed poles plans
    assert.deepEqual(r.exp[1].job.pts.map((p) => p.id), ['p1', 'p2~PP', 'p3', 'p4~PP', 'p5', 'p6']);
    // One PDF to print: the merged plan alone
    await closeAll(page); await page.evaluate(() => { const S = window.__polecam.S; S.exp.planOut = 'onepdf'; S.exp.rtaPlans = 'merged'; window.__polecam.persist(); });
    r = await exportGo(page, 'xOnePdf');
    assert.match(r.name, /_PLAN\.pdf$/); assert.deepEqual(r.inside, ['Merged plan']);
    assert.deepEqual(await page.evaluate(() => [window.__polecam.points.map((p) => p.id).join(','), JSON.stringify(window.__polecam.S.meta['DEMO RTA PLANS'].links)]), ['p1,p2,p3,p4,p5,p6', JSON.stringify(LINKS)], 'the records and the route as they were');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('Export › Material list: three BOQs (the RTA plan\'s, the proposed poles plan\'s, all items) and each plan\'s survey quantities', async () => {
  const { ctx, page, errors } = await open({ meta: { rtaHard: { on: true, d: 1, tel: ['PLDT'] } } });
  try {
    const r = await exportGo(page, 'doBoq');
    assert.match(r.name, /_BOQ\.xlsx$/);
    const X = r.xl[0], sh = (n) => X.find((x) => x.name === n), rowsOf = (n) => sh(n).rows.map((q) => q.map(cellV));
    assert.deepEqual(X.map((x) => x.name), ['BOQ RTA plan', 'BOQ proposed poles', 'BOQ all items', 'Quantities RTA plan', 'Quantities proposed poles', 'Quantities all items', 'Exported by']);
    const row = (n, item, size) => rowsOf(n).find((q) => q[0] === item && (size == null || q[1] === size));
    assert.match(rowsOf('BOQ RTA plan')[0][0], /RTA PLAN — DEMO RTA PLANS$/); assert.match(rowsOf('BOQ proposed poles')[0][0], /PROPOSED POLES PLAN — DEMO RTA PLANS$/);
    assert.deepEqual(row('BOQ RTA plan', 'Attachment (RTA)', 'LOCAL COOP').slice(3), [2, 'CC-9402, CC-9404']);
    assert.deepEqual(row('BOQ RTA plan', 'Attachment (RTA)', 'PLDT').slice(3), [1, 'CC-9403']);
    assert.equal(row('BOQ proposed poles', 'Attachment (RTA)'), undefined, 'the proposed poles plan: no RTA (PLDT ticked)');
    const np = (n) => row(n, 'New Globe pole');
    assert.equal(np('BOQ RTA plan')[3], 2); assert.equal(np('BOQ proposed poles')[3], 5, 'its 2 and 3 proposed beside the others\' poles (the size of the project\'s proposed poles)');
    const all = rowsOf('BOQ all items'), H = all.find((q) => q[0] === 'Item');
    assert.deepEqual(H, ['Item', 'Size / type', 'For / status', 'RTA plan', 'Proposed poles plan', 'All items']);
    assert.deepEqual(all.find((q) => q[0] === 'New Globe pole').slice(3), [2, 5, 5]);
    assert.deepEqual(all.find((q) => q[0] === 'Attachment (RTA)' && q[1] === 'LOCAL COOP').slice(3), [2, 0, 2]);
    assert.ok(all.some((q) => /^All items: each item at the larger of its quantities in the two plans/.test(String(q[0]))), 'said');
    const Q = (n, code) => rowsOf(n).find((q) => q[0] === code);
    assert.equal(Q('Quantities RTA plan', 'POLES_NEW')[1], 2); assert.equal(Q('Quantities proposed poles', 'POLES_NEW')[1], 5);
    const qa = Q('Quantities all items', 'POLES_NEW'); assert.deepEqual(qa.slice(1, 4), [2, 5, 5]);
    const span = Q('Quantities all items', 'SPAN_TOTAL'); assert.equal(span[3], Math.max(span[1], span[2]), 'the route\'s length: the longer plan\'s');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('The Drawing: the switch (RTA plan / Proposed poles / Merged); the proposed poles plan drawn; a proposed pole\'s distance and side (on its pole\'s record); Edit stays on the plan shown', async () => {
  const { ctx, page, errors } = await open({ meta: { rtaHard: { on: true, d: 1, tel: [] } } });
  try {
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500);
    const sw = () => page.evaluate(() => ({ hidden: document.getElementById('drawPlanSw').hidden, on: [...document.querySelectorAll('#drawPlanSw button')].map((b) => [b.textContent, b.getAttribute('aria-checked') === 'true']), shown: window.__polecam.rta.shown(), title: document.getElementById('drawTitle').textContent }));
    let s = await sw();
    assert.equal(s.hidden, false); assert.deepEqual(s.on, [['RTA plan', true], ['Proposed poles', false], ['Merged', false]]); assert.equal(s.shown, 'a');
    const A = await page.evaluate(() => window.__polecam.rta.drawn());
    assert.deepEqual(A.map((x) => x.id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    await page.tap('#drawPlanSw button[data-v="b"]'); await page.waitForTimeout(1500);
    s = await sw(); assert.equal(s.shown, 'b'); assert.deepEqual(s.on.map((x) => x[1]), [false, true, false]); assert.match(s.title, / · proposed poles$/);
    let B = await page.evaluate(() => window.__polecam.rta.drawn());
    assert.deepEqual(B.map((x) => x.id), ['p1', 'p2~PP', 'p3', 'p4~PP', 'p5', 'p6']);
    const dist = (b, k) => { const a = A.find((x) => x.id === k); return Math.hypot(b.xy[0] - a.xy[0], b.xy[1] - a.xy[1]); };
    // the plan preview of the proposed poles plan: its proposed poles' details and numbers drawn (not taken for points deleted)
    await page.waitForFunction(() => { const M = window.__polecam.drwMv(); return !!M && M.items.some((x) => x.id === 'lbl:p2~PP'); }, null, { timeout: 60000 });
    assert.deepEqual((await page.evaluate(() => window.__polecam.drwMv().lifted)).filter((x) => /~PP/.test(x.id)), [], 'nothing of the proposed poles lifted off the plan');
    assert.ok(Math.abs(dist(B.find((x) => x.id === 'p2~PP'), 'p2') - 1) < 0.01);
    // a proposed pole tapped: its distance and side; further; the other side
    await page.evaluate(() => window.__polecam.rta.tap('p2~PP')); await page.waitForTimeout(300);
    assert.match(await page.textContent('#drawInfo'), /proposed pole beside CC-9402: 1 m ahead along the cable/);
    await page.evaluate(() => [...document.querySelectorAll('#drawInfo .rhinfo button')].find((b) => b.textContent === '+').click()); await page.waitForTimeout(1200);
    B = await page.evaluate(() => window.__polecam.rta.drawn());
    assert.ok(Math.abs(dist(B.find((x) => x.id === 'p2~PP'), 'p2') - 1.5) < 0.01, 'further: 1.5 m');
    assert.match(await page.textContent('#drawInfo'), /beside CC-9402: 1.5 m ahead/, 'still selected, said');
    const ahead = B.find((x) => x.id === 'p2~PP').xy[0] - A.find((x) => x.id === 'p2').xy[0];
    await page.evaluate(() => [...document.querySelectorAll('#drawInfo .rhinfo button')].find((b) => b.textContent === 'Other side').click()); await page.waitForTimeout(1200);
    B = await page.evaluate(() => window.__polecam.rta.drawn());
    assert.ok(Math.sign(B.find((x) => x.id === 'p2~PP').xy[0] - A.find((x) => x.id === 'p2').xy[0]) === -Math.sign(ahead), 'the other side of its pole');
    assert.deepEqual(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'p2').rtaPP), { d: 1.5, back: true }, '(beta 7.26, RTA plans editable) kept on its pole\'s record');
    // (the merged plan) Merged: their poles and the proposed poles
    await page.tap('#drawPlanSw button[data-v="m"]'); await page.waitForTimeout(1500);
    s = await sw(); assert.equal(s.shown, 'm'); assert.match(s.title, / · merged$/);
    assert.deepEqual((await page.evaluate(() => window.__polecam.rta.drawn())).map((x) => x.id), ['p1', 'p2', 'p2~PP', 'p3', 'p4', 'p4~PP', 'p5', 'p6']);
    await page.waitForFunction(() => { const M = window.__polecam.drwMv(); return !!M && M.items.some((x) => x.id === 'lbl:p4~PP') && M.items.some((x) => x.id === 'lbl:p4'); }, null, { timeout: 60000 });
    assert.deepEqual((await page.evaluate(() => window.__polecam.drwMv().lifted)).filter((x) => /p[24]/.test(x.id)), [], 'their poles\' and the proposed poles\' labels drawn');
    // (beta 7.26, RTA plans editable) Edit stays on the plan shown
    await page.evaluate(() => document.getElementById('drawModeEdit').click()); await page.waitForTimeout(1200);
    s = await sw(); assert.equal(s.shown, 'm', 'Edit on the merged plan'); assert.equal(await page.evaluate(() => window.__polecam.drwMode().mode), 'edit');
    assert.deepEqual(await page.evaluate(() => window.__polecam.points.map((p) => p.id).join(',')), 'p1,p2,p3,p4,p5,p6');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.26, RTA plans editable) R1: each plan its own Drawing edits over the RTA plan\'s; Edit, the exports and the share keep them apart', async () => {
  const { ctx, page, errors } = await open({ meta: { rtaHard: { on: true, d: 1, tel: [] } }, exp: { rtaPlans: 'two', rtaMerge: true, dxfPdf: false } });
  try {
    const edit = (patch) => page.evaluate((patch) => { const P = window.__polecam, S = P.S, n = S.project, m = S.meta[n]; S.meta[n] = { ...m, ...Object.fromEntries(Object.entries(patch).map(([k, v]) => [k, { ...(m[k] || {}), ...v }])) }; P.persist(); }, patch); // (as the Drawing's tools keep an edit)
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500);
    // on the RTA plan: a colour of pole 1's number
    await edit({ mvStyle: { 'num:p1': { color: 3 } } });
    // the merged plan: Edit stays; its own: pole 3's proposed pole's details hidden, pole 1's number another colour
    await page.tap('#drawPlanSw button[data-v="m"]'); await page.waitForTimeout(1500);
    await editOn(page); assert.equal(await page.evaluate(() => window.__polecam.rta.shown()), 'm', 'Edit on the merged plan');
    assert.deepEqual(await page.evaluate(() => window.__polecam.rta.seen('mvStyle')), { 'num:p1': { color: 3 } }, 'the RTA plan\'s edit shows on it');
    await edit({ mvHide: { 'lbl:p3~PP': true } });
    await edit({ mvStyle: { 'num:p1': { color: 5 } } });
    assert.deepEqual((await page.evaluate(() => window.__polecam.rta.ed())).m.set, { mvStyle: { 'num:p1': { color: 5 } }, mvHide: { 'lbl:p3~PP': true } }, 'kept as the merged plan\'s own (and its grid kept with its places by hand, as the RTA plan\'s)');
    assert.deepEqual(await page.evaluate(() => [window.__polecam.rta.own('mvStyle'), window.__polecam.rta.own('mvHide')]), [{ 'num:p1': { color: 3 } }, null], 'the RTA plan\'s as they were');
    const sv = await page.evaluate(() => window.__polecam.rta.saved()); assert.deepEqual([sv.mvStyle, sv.mvHide || null, !!sv.rtaEd], [{ 'num:p1': { color: 3 } }, null, true], 'saved so: the RTA plan\'s and the plans\' own apart');
    // the proposed poles plan: the RTA plan's edit, none of the merged plan's
    await page.tap('#drawPlanSw button[data-v="b"]'); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__polecam.drwMode().mode), 'edit');
    assert.deepEqual(await page.evaluate(() => [window.__polecam.rta.seen('mvStyle'), window.__polecam.rta.seen('mvHide')]), [{ 'num:p1': { color: 3 } }, null]);
    // the exports: each plan with its own
    const r = await exportGo(page, 'doDxf'), J = Object.fromEntries(r.exp.map((x) => [x.job.values.PROJECT_TYPE, x.job]));
    assert.deepEqual(J['RTA PLAN'].style['num:p1'], { color: 3 }); assert.deepEqual(J['PROPOSED POLES PLAN'].style['num:p1'], { color: 3 }); assert.deepEqual(J['MERGED PLAN'].style['num:p1'], { color: 5 });
    assert.deepEqual([J['RTA PLAN'].hide, J['PROPOSED POLES PLAN'].hide, J['MERGED PLAN'].hide], [[], [], ['lbl:p3~PP']]);
    // the share: the plans' own ride with the Drawing's edits (rtaEd); the RTA plan's stores as they are
    const D = await page.evaluate(() => window.__polecam.drwShare.pack());
    assert.deepEqual(D.stores.rtaEd.m.set, { mvStyle: { 'num:p1': { color: 5 } }, mvHide: { 'lbl:p3~PP': true } }); assert.deepEqual(D.stores.mvStyle, { 'num:p1': { color: 3 } }); assert.equal(D.stores.mvHide, undefined);
    assert.equal((await page.evaluate(() => window.__polecam.shareMeta())).rtaEd, undefined, 'not in the meta shared (in the Drawing\'s)');
    // Back from the Drawing: the project's own meta again
    await closeAll(page); assert.equal(await page.evaluate(() => window.__polecam.rta.view()), null);
    assert.deepEqual(await page.evaluate(() => window.__polecam.rta.seen('mvStyle')), { 'num:p1': { color: 3 } });
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('(beta 7.26, RTA plans editable) R2, R3: a proposed pole\'s details (size, lat / long) on its pole\'s record, both plans; Plan style: their lat / long hidden; the switch clear of the drawing shown', async () => {
  const { ctx, page, errors } = await open({ meta: { rtaHard: { on: true, d: 1, tel: [] } }, exp: { rtaPlans: 'two', rtaMerge: true, dxfPdf: false } });
  try {
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500);
    // R4: the switch under the drawing shown, at 390 px (this phone) and on a laptop
    const clear = () => page.evaluate(() => { const a = document.getElementById('drawPlanSw').getBoundingClientRect(), L = ['drawPv', 'drawXHid', 'drawLegend'].map((id) => document.getElementById(id)).filter((e) => e && !e.hidden && e.getClientRects().length).map((e) => [e.id, e.getBoundingClientRect()]);
      return L.filter(([, b]) => b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom).map(([id]) => id).concat(a.left < 0 || a.right > innerWidth ? ['off the screen'] : []); });
    assert.deepEqual(await clear(), [], 'nothing under the switch (phone)');
    await page.setViewportSize({ width: 1366, height: 768 }); await page.waitForTimeout(600); assert.deepEqual(await clear(), [], 'nothing under the switch (laptop)'); await page.setViewportSize({ width: 360, height: 740 }); await page.waitForTimeout(600); assert.deepEqual(await clear(), [], 'nothing under the switch (360 px)'); await page.setViewportSize({ width: 390, height: 844 });
    // R2: the merged plan, pole 4's proposed pole tapped: its height and its lat / long hidden, from the information line
    await page.tap('#drawPlanSw button[data-v="m"]'); await page.waitForTimeout(1500);
    await page.evaluate(() => window.__polecam.rta.tap('p4~PP')); await page.waitForTimeout(300);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#drawInfo .rhinfo select')].map((x) => x.getAttribute('aria-label'))), ['Height of the proposed pole', 'Class of the proposed pole', 'Clamp of the proposed pole']);
    await page.selectOption('#drawInfo .rhinfo select[aria-label="Height of the proposed pole"]', '10.6m'); await page.waitForTimeout(1500);
    await page.evaluate(() => window.__polecam.rta.tap('p4~PP')); await page.waitForTimeout(300);
    await page.evaluate(() => [...document.querySelectorAll('#drawInfo .rhinfo button')].find((b) => /^Lat \/ long: shown$/.test(b.textContent)).click()); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(() => window.__polecam.points.find((p) => p.id === 'p4').rtaPP), { height: '10.6m', ll: false }, 'kept on its pole\'s record');
    assert.match(await page.textContent('#drawInfo'), /New pole 10\.6m/);
    // moved on the Drawing (Edit, as a drag: the arrow keys): placed by hand, on its pole's record; Back to its distance
    await editOn(page); await page.waitForFunction(() => { const M = window.__polecam.drwMv(); return !!M && M.items.some((x) => x.id === 'pole:p2~PP'); }, null, { timeout: 60000 });
    { const q = await page.evaluate(() => window.__polecam.drwPt('p2~PP')); let ok = false; for (let k = 0; k < 6 && !ok; k++) { await page.mouse.click(q[0], q[1]); await page.waitForTimeout(360); ok = (await page.evaluate(() => window.__polecam.drwMv().sels.join())) === 'pole:p2~PP'; } // (selected first, as a person does: a tap, again for the next item under it)
      assert.ok(ok, 'its proposed pole selected'); for (let k = 0; k < 3; k++) { await page.keyboard.press('Shift+ArrowUp'); await page.waitForTimeout(60); } await page.waitForTimeout(2500); } // (moved as a drag is: the arrow keys nudge what is selected, a burst one move)
    const at2 = await page.evaluate(() => (window.__polecam.points.find((p) => p.id === 'p2').rtaPP || {}).at);
    assert.ok(Array.isArray(at2) && at2.length === 2, `dragged: its place by hand on its pole's record: ${JSON.stringify(at2)}`);
    await page.evaluate(() => window.__polecam.rta.tap('p2~PP')); await page.waitForTimeout(300); assert.match(await page.textContent('#drawInfo'), /placed by hand/);
    await page.evaluate(() => [...document.querySelectorAll('#drawInfo .rhinfo button')].find((b) => b.textContent === 'Back to its distance').click()); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => (window.__polecam.points.find((p) => p.id === 'p2').rtaPP || {}).at), undefined, 'back to its distance');
    let r = await exportGo(page, 'doDxf'); const row = (j, id) => r.exp[j].job.pts.find((p) => p.id === id);
    assert.deepEqual([1, 2].map((j) => [row(j, 'p4~PP').height, row(j, 'p4~PP').noLL, row(j, 'p2~PP').height, row(j, 'p2~PP').noLL]), [['10.6m', true, '9.14m', false], ['10.6m', true, '9.14m', false]], 'both plans: its size, its lat / long off; the other one as set');
    assert.equal(row(0, 'p4').noLL, false, 'their pole keeps its lat / long');
    const B = await exportGo(page, 'doBoq'); const nb = B.xl[0].find((x) => x.name === 'BOQ proposed poles').rows.map((q) => q.map(cellV)).filter((q) => q[0] === 'New Globe pole').map((q) => [q[1], q[3]]);
    assert.deepEqual(nb.sort(), [['10.6m 7A', 1], ['9.14m 7A', 3]], 'the BOQ: its own size');
    // R3: Plan style, the proposed poles' lat / long hidden: all of them, their poles keep theirs
    await closeAll(page); await page.evaluate(() => document.getElementById('goPlanStyle').click()); await page.waitForTimeout(900);
    await page.tap('#stHard > summary'); await page.waitForTimeout(400); await page.tap('#rhLL .chip[data-v="0"]'); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => window.__polecam.rta.cfg().ll), false); assert.match(await page.evaluate(() => document.querySelector('#stHard .secsum').textContent), /their lat \/ long hidden$/);
    r = await exportGo(page, 'doDxf');
    assert.deepEqual(r.exp.map((x) => x.job.pts.filter((p) => p.noLL).map((p) => p.id)), [[], ['p2~PP', 'p4~PP'], ['p2~PP', 'p4~PP']]);
    const lat2 = (7.10465).toFixed(6); assert.ok(r.exp[0].text.includes(lat2), 'the RTA plan: the lat / long written');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/** (beta 7.26) A drag on the Drawing as a person makes it: a laptop's mouse (down, moves, up), or a phone's finger (touch events, as the other drag specs send them). */
async function dragBy(page, x, y, dx, dy) {
  if (!page.__touch) { await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + dx * k / 12, y + dy * k / 12); await page.waitForTimeout(16); } await page.mouse.up(); return; }
  const c = await page.context().newCDPSession(page);
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let k = 1; k <= 12; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k / 12, y: y + dy * k / 12 }] }); await page.waitForTimeout(16); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach();
}

for (const dev of ['laptop', 'phone']) {
  test(`(beta 7.26, RTA plans editable) ${dev}: a proposed pole dragged on the merged plan and on the proposed poles plan (Edit): placed by hand on its pole's record, one Undo step, the exports draw it there`, async () => {
    const { ctx, page, errors } = await open({ desk: dev === 'laptop', meta: { rtaHard: { on: true, d: 1, tel: [] } }, exp: { rtaPlans: 'two', rtaMerge: true, dxfPdf: false } });
    const tap = (x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    try {
      await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500);
      const rec = (id) => page.evaluate((id) => window.__polecam.points.find((p) => p.id === id).rtaPP || null, id);
      for (const [k, id] of [['m', 'p2'], ['b', 'p4']]) {
        await page.evaluate((k) => window.__polecam.rta.show(k), k); await page.waitForTimeout(1200); if (k === 'm') await editOn(page);
        assert.equal(await page.evaluate(() => window.__polecam.drwMode().mode), 'edit');
        await page.waitForFunction((id) => { const M = window.__polecam.drwMv(); return !!M && M.items.some((x) => x.id === `pole:${id}~PP`); }, id, { timeout: 60000 });
        const q = await page.evaluate((id) => window.__polecam.drwPt(`${id}~PP`), id); let ok = false;
        for (let n = 0; n < 6 && !ok; n++) { await tap(q[0], q[1]); await page.waitForTimeout(360); ok = (await page.evaluate(() => window.__polecam.drwMv().sels.join())) === `pole:${id}~PP`; } // (a tap selects it, again the next item under it)
        assert.ok(ok, `${k}: its proposed pole selected`);
        const u0 = (await page.evaluate(() => window.__polecam.drwMv().undo)).length;
        await dragBy(page, q[0], q[1], 0, -40);
        let at = null; for (let n = 0; n < 60 && !at; n++) { await page.waitForTimeout(100); at = (await rec(id) || {}).at || null; }
        assert.ok(Array.isArray(at) && at.length === 2, `${k}: dragged: its place by hand on ${id}'s record (${JSON.stringify(await rec(id))})`);
        const u1 = await page.evaluate(() => window.__polecam.drwMv().undo); assert.equal(u1.length, u0 + 1, `${k}: one Undo step: ${JSON.stringify(u1)}`); assert.equal(u1[u1.length - 1], 'proposed pole moved');
        const P0 = await page.evaluate((id) => window.__polecam.points.find((p) => p.id === id), id); assert.ok(at[0] > P0.lat, `${k}: up the screen: north of its pole`);
        const D = await page.evaluate((id) => window.__polecam.rta.drawn().find((x) => x.id === `${id}~PP`), id), U = utm(at[0], at[1]); assert.ok(Math.hypot(D.xy[0] - U[0], D.xy[1] - U[1]) < 0.05, `${k}: drawn where it was let go`);
      }
      // the exports: each plan draws it there; Undo takes the last one back (its record as before)
      const r = await exportGo(page, 'doDxf'), J = Object.fromEntries(r.exp.map((x) => [x.job.values.PROJECT_TYPE, x.job])), A2 = (await rec('p2')).at, A4 = (await rec('p4')).at;
      for (const [plan, id, at] of [['MERGED PLAN', 'p2', A2], ['PROPOSED POLES PLAN', 'p2', A2], ['PROPOSED POLES PLAN', 'p4', A4], ['MERGED PLAN', 'p4', A4]]) { const w = J[plan].pts.find((p) => p.id === `${id}~PP`), U = utm(at[0], at[1]); assert.ok(Math.hypot(w.E - U[0], w.N - U[1]) < 0.05, `${plan}: ${id}'s proposed pole where it was let go`); }
      await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1500); await page.evaluate(() => window.__polecam.rta.show('b')); await page.waitForTimeout(1200);
      await page.evaluate(() => document.getElementById('drawUndo').click()); await page.waitForTimeout(1500);
      assert.equal(await rec('p4'), null, 'Undo: its place by hand taken back'); assert.ok(Array.isArray((await rec('p2')).at), 'the other one kept');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
}

/* (beta 7.27, proposed pole drag) the owner (2 Dec, on beta 7.26): "propose poles move but not moving on the spot set by the user correctly". A proposed pole
   dragged by a finger or a mouse lands where it is let go, within 10 cm in plan metres: 2 m, 8 m and 20 m in different directions, beside a made-up street (the
   plan draws poles beside it): on the Drawing at once, once the plan is made again, after the Drawing is opened again, on the other plan, and in the DXF (the PDF is
   drawn from it); its details and its number move with it, the cable's lines on the proposed poles plan end by it. */
for (const [dev, k0, k1, moves] of [['laptop', 'm', 'b', [[2, 0], [0, 8], [-14.14, -14.14]]], ['phone', 'b', 'm', [[-1.41, 1.41], [0, -8], [20, 0]]]]) {
  test(`(beta 7.27, proposed pole drag) ${dev}: a proposed pole lands where it is let go (2 m, 8 m, 20 m), on the Drawing at once and when the plan is made again, after the Drawing opens again, on the other plan and in the DXF`, async () => {
    const { ctx, page, errors } = await open({ desk: dev === 'laptop', roads: true, meta: { rtaHard: { on: true, d: 1, tel: [] } }, exp: { rtaPlans: 'two', rtaMerge: true, dxfPdf: false } });
    const tap = (x, y) => (page.__touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)), id = 'p4~PP';
    const atOf = () => page.evaluate((id) => window.__polecam.rta.at(id), id), made = async () => { for (let n = 0; n < 300; n++) { if (await page.evaluate(() => window.__polecam.rta.made())) return; await page.waitForTimeout(100); } assert.fail('the plan made again'); };
    const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const near = () => page.evaluate((id) => Object.fromEntries(window.__polecam.drwMv().items.filter((m) => m.id === `lbl:${id}` || m.id === `num:${id}` || (m.kind === 'cableline' && m.id.split(/[:|]/).includes(id))).map((m) => [m.id, m.box.slice(0, 5)])), id); // (its details, its number, the cable's lines to it: plan metres; a line: its centre, length, angle)
    try {
      await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1200);
      await page.evaluate((k) => window.__polecam.rta.show(k), k0); await page.waitForTimeout(800); await editOn(page); await made();
      const P4 = RECS.find((r) => r.id === 'p4'); await page.evaluate(([lat, lon, mpp]) => window.__polecam.drwLook(lat, lon, mpp), [P4.lat, P4.lon, dev === 'laptop' ? 0.1 : 0.15]); await page.waitForTimeout(400);
      const sc = await page.evaluate(() => window.__polecam.rta.sc()); assert.ok(sc > 4, `zoomed in: ${sc} px a metre`);
      let want = null;
      for (const [mE, mN] of moves) {
        const a0 = await atOf(), b0 = await near(), q = await page.evaluate((id) => window.__polecam.drwPt(id), id); let ok = false;
        for (let n = 0; n < 6 && !ok; n++) { await tap(q[0], q[1]); await page.waitForTimeout(360); ok = (await page.evaluate(() => window.__polecam.drwMv().sels.join())) === `pole:${id}`; }
        assert.ok(ok, 'its proposed pole selected');
        const dx = Math.round(mE * sc), dy = Math.round(-mN * sc); want = [a0[0] + dx / sc, a0[1] - dy / sc]; // (where it is let go, in plan metres: as many pixels as moved)
        await dragBy(page, q[0], q[1], dx, dy);
        let a1 = null; for (let n = 0; n < 40; n++) { await page.waitForTimeout(100); a1 = await atOf(); if (off(a1, want) < 0.1) break; }
        assert.ok(off(a1, want) < 0.1, `${dev} ${mE},${mN} m: at once where it was let go: ${off(a1, want).toFixed(3)} m off (${a1} vs ${want})`);
        await made(); const a2 = await atOf();
        assert.ok(off(a2, want) < 0.1, `${dev} ${mE},${mN} m: the plan made again: ${off(a2, want).toFixed(3)} m off`);
        const b1 = await near(), dd = [a2[0] - a0[0], a2[1] - a0[1]];
        for (const k of [`lbl:${id}`, `num:${id}`]) assert.ok(b0[k] && b1[k] && off([b1[k][0] - b0[k][0], b1[k][1] - b0[k][1]], dd) < 0.1, `${dev} ${mE},${mN} m: ${k} moved with it: ${b0[k] && b1[k] && off([b1[k][0] - b0[k][0], b1[k][1] - b0[k][1]], dd).toFixed(3)} m apart`);
        const L = Object.keys(b1).filter((k) => k.startsWith('cableline:')); assert.equal(L.length, k0 === 'b' ? 2 : 0, `the cable's lines to it: ${L}`); // (the proposed poles plan: the cable on it, along the street; the merged plan: on its pole)
        for (const k of L) { const [cx, cy, len, , deg] = b1[k], u = [Math.cos(deg * Math.PI / 180), Math.sin(deg * Math.PI / 180)], t = (a2[0] - cx) * u[0] + (a2[1] - cy) * u[1];
          assert.ok(Math.abs(Math.abs(t) - len / 2) < 0.25, `${dev} ${mE},${mN} m: ${k} ends by it (along the street): ${(Math.abs(t) - len / 2).toFixed(3)} m`); }
      }
      // the Drawing opened again; the other plan; the DXF of both
      await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1200); await made();
      assert.ok(off(await atOf(), want) < 0.1, `opened again: ${off(await atOf(), want).toFixed(3)} m off`);
      await page.evaluate((k) => window.__polecam.rta.show(k), k1); await page.waitForTimeout(1000); await made();
      assert.ok(off(await atOf(), want) < 0.1, `on the other plan: ${off(await atOf(), want).toFixed(3)} m off`);
      const r = await exportGo(page, 'doDxf');
      for (const x of r.exp.filter((e) => e.job.pts.some((p) => p.id === id))) assert.ok(off(x.drawnAt[id], want) < 0.1, `${x.job.values.PROJECT_TYPE}: in the DXF ${off(x.drawnAt[id], want).toFixed(3)} m off`);
      assert.equal(r.exp.filter((e) => e.job.pts.some((p) => p.id === id)).length, 2, 'both plans with it');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
}

test('Byte for byte without the choice: the plan\'s DXF and the Excel BOQ as before (never set; set, the proposed poles plan shown, then taken off)', async () => {
  const { ctx, page, errors } = await open();
  try {
    const r0 = await exportGo(page, 'doDxf'), b0 = await exportGo(page, 'doBoq');
    assert.equal(r0.exp.length, 1); assert.equal(r0.exp[0].job.values.PROJECT_TYPE, undefined, 'no plan word');
    assert.deepEqual(r0.zip[0].map((f) => f.name).filter((n) => /\.(dxf|pdf)$/.test(n)).map((n) => n.replace(/^.*_PLAN_UTM51N/, '…')), ['….dxf', '…_SHEETS.pdf']);
    assert.deepEqual(b0.xl[0].map((x) => x.name), ['BOQ', 'Survey quantities', 'Exported by']);
    // on: both plans made and the proposed poles plan shown on the Drawing; then off again
    await setRta(page, { on: true, d: 1, tel: ['PLDT'] }); await exportGo(page, 'doDxf');
    await closeAll(page); await page.evaluate(() => document.getElementById('drawBtn').click()); await page.waitForTimeout(1200); await page.evaluate(() => window.__polecam.rta.show('b')); await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__polecam.rta.shown()), 'b');
    await setRta(page, { on: false, d: 1, tel: ['PLDT'] });
    const r1 = await exportGo(page, 'doDxf'), b1 = await exportGo(page, 'doBoq');
    assert.equal(r1.exp.length, 1);
    const strip = (t) => t.replace(/\d{4}-\d{2}-\d{2}/g, 'DATE');
    assert.ok(strip(r1.exp[0].text) === strip(r0.exp[0].text), 'the DXF byte for byte');
    const zn = (z) => z.map((f) => [f.name.replace(/_\d{8}_\d{4}/, '_D'), /\.dxf$/.test(f.name) ? f.n : 0]); // (the time of the export in the names aside)
    assert.deepEqual(zn(r1.zip[0]), zn(r0.zip[0]));
    { const tm = (x) => JSON.stringify(x).replace(/\d{1,2}:\d{2}(:\d{2})? [AP]M/g, 'T'), j0 = tm(b0.xl[0]), j1 = tm(b1.xl[0]); let i = 0; // (the time of the export aside)
      while (i < j0.length && j0[i] === j1[i]) i++;
      assert.ok(j0 === j1, `the Excel BOQ as before: from ${i}: ${j0.slice(i - 80, i + 80)} ≠ ${j1.slice(i - 80, i + 80)}`); }
    assert.deepEqual(await page.evaluate(() => [window.__polecam.points.map((p) => p.id).join(','), JSON.stringify(window.__polecam.S.meta['DEMO RTA PLANS'].links)]), ['p1,p2,p3,p4,p5,p6', JSON.stringify(LINKS)]);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
