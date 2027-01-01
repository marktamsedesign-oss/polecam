/* Regression test. What the user saw: the cable ID typed on the splicing page (a RUN's Cable ID, e.g. C-12) showed only there: not on the plan
   (DXF and its PDF), not in the KMZ and not in the material list, so a crew could not match a cable on site to the plan. (The owner's fix list
   of 17 Dec 2026, group F, gap 6.)
   Found: 2026-12-17 (the owner's fix list). Fixed in: Beta 7.61 / 2.45.62.
   The rule: a cable ID set once shows on every output. The plan's cable label of that RUN ends with it (PROPOSED 24C FIG-8 AE · C-12: app.js
   planFibs gives job.fibs[].lbl, dxftpl.js cabSpans / cableLabels write it, dxfpdf.js prints the PDF from that DXF); the KMZ's cable line
   (kmzFibers, core.js buildKml) ends its name with it and has a cable_id field; the BOQ file's Survey quantities sheet has a Cable ID column,
   filled on that RUN's FIBER_<n> row (blank for the others); a cable label placed by hand stays where it was put. A RUN without a cable ID:
   the plan's DXF and PDF and the KMZ's cable lines byte for byte as beta 7.60 made them (their SHA-256 below).
   (A browser test, .spec.cjs: the label is made by the app.) Made-up project: tests/splice-cef-fixture.cjs (one RUN, MAPLE HILL to CEDAR POINT).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fsp = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const CF = require('../splice-cef-fixture.cjs');
const P = require('./_plan.cjs');

const root = path.resolve(__dirname, '..', '..', 'app');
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

const wait = (page, ms) => page.waitForTimeout(ms);
/** A CEF plan's ODF element (on the site sketch or in a cabin) changed in place: o { size, fdu, st } (null: taken away). */
function setCefOdf(b, planId, o) {
  const p = b.meta.cef.plans.find((x) => x.id === planId), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }, e = f(p.sk.els);
  for (const k of ['size', 'fdu', 'st']) if (Object.prototype.hasOwnProperty.call(o, k)) { if (o[k] == null) delete e[k]; else e[k] = o[k]; }
}
/** An ODF record beside a site (east of it by de metres). */
function odfRec(b, id, siteId, de, kw) {
  const s = b.recs.find((r) => r.id === siteId), r = JSON.parse(JSON.stringify(s)); delete r.siteKind;
  return Object.assign(r, { id, element: 'ODF', poleId: '', status: 'Existing', boq: { odf: '48F', conn: 'UPC' }, lon: +(s.lon + de / 108600).toFixed(7), remarks: 'ODF (made up).' }, kw || {});
}
/** The made-up project, changed by edit(b), loaded in the app (not opened anywhere yet). */
async function load(edit, block) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(base) && !(block && block.test(u)) ? r.continue() : r.abort(); }); // (block: files that fail to load, as on a phone that lost them)
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const b = CF.build(); if (edit) edit(b);
  await page.goto(base + 'manifest.json');
  await page.evaluate(async ({ recs, name, meta, USER }) => {
    await new Promise((res, rej) => { const r = indexedDB.open('polecam', 2); r.onupgradeneeded = () => { const d = r.result; for (const [n, k] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: k }); };
      r.onsuccess = () => { const d = r.result, tx = d.transaction('points', 'readwrite'), st = tx.objectStore('points'); st.clear(); recs.forEach((x) => st.put(x)); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); });
    localStorage.setItem('polecam.settings', JSON.stringify({ projects: [name], project: name, sampleDone: true, saveCheck: false, zone: 51, user: USER, v17: 1, v20: 1, v64addr: 1, plNotice: 1, routeTip: true, rtGrabTip: true, drawHintOff: true,
      drawMapKind: 'off', meta: { [name]: meta } }));
  }, { recs: b.recs, name: b.name, meta: b.meta, USER });
  await page.goto(base + 'index.html');
  await page.waitForFunction(() => !!window.__polecam && !!document.getElementById('exportBtn') && window.__polecam.points.length > 0, null, { timeout: 60000 });
  await wait(page, 1000);
  await page.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  return { ctx, page, errors, b };
}

const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
/* what beta 7.60 (2.45.61) made of the same project, its RUN without a cable ID (the job's EXPORTED_BY line and date set to made-up ones, as below) */
/* (beta 7.66, N1, changed on purpose: the owner asked on 19 Dec for the label lines to be off by default. The plan of a RUN without a cable ID is
   7.60's less its 10 label lines (two-point LWPOLYLINEs; no other entity added, moved or changed), so its DXF hash is of that plan, and its PDF's (printed from that DXF by dxfpdf.js).
   7.60's were dxf 9c34d5f5a50fc6c3, pdf 2e639745d3057d39.) */
const BEFORE = { dxf: '2d78462ec08f405e', pdf: '23632337f4e102ee', kml1: 'f6b4364c2268d83e', kml2: '8cc5c064af0478bb' };
const LBL = 'PROPOSED 24C FIG-8 AE';
const two = (b) => b.meta.fibers.push({ ...b.meta.fibers[0], n: 2, fid: 'cff2', path: ['cftp02', 'cftp03', 'cftp04'] }); // (a second RUN, on part of the first's way)
const cid = (id) => (b) => { b.meta.fibers[0].cableId = id; };
/** The app's outputs for the made-up project changed by edit(b): the plan's job, the KMZ's cable lines, the Survey quantities sheet. */
async function outputs(...edits) {
  const { ctx, page, errors } = await load((b) => edits.forEach((e) => e(b)));
  const o = await page.evaluate(async () => ({ job: await window.__polecam.planJobNow(), kml: window.__polecam.kmzFibKml(), qty: window.__polecam.qtySheetRows() }));
  assert.deepEqual(errors, []); await ctx.close(); return o;
}
/** The plan's DXF and PDF built from a job (its EXPORTED_BY line and date made up: the same each run). */
async function plan(job) {
  const j = JSON.parse(JSON.stringify(job)); j.values.EXPORTED_BY = 'Exported by DEMO SURVEYOR · G-eSAA · made-up'; j.date = new Date(0);
  const out = P.T.build(P.SEED_SQ, j), pdf = Buffer.from(await P.PDF.toPdf(out.text, { title: 'MADE-UP PLAN' }));
  return { out, dxf: out.text, pdf, pdfT: P.pdfTexts(pdf).map((x) => x.s) };
}
const cabItems = (out) => out.report.movable.filter((m) => m.kind === 'cable');

test('1. a RUN with the cable ID C-12: its label on the plan (DXF) and on the PDF ends with it', async () => {
  const o = await outputs(cid('C-12'));
  assert.equal(o.job.fibs[0].lbl, `${LBL} · C-12`, 'the label the plan is given');
  const p = await plan(o.job);
  assert.ok(p.dxf.includes(`${LBL} · C-12`), 'the DXF\'s cable label');
  assert.ok(p.pdfT.some((s) => s === `${LBL} · C-12`), 'the PDF\'s cable label: ' + JSON.stringify(p.pdfT.filter((s) => /24C/.test(s))));
  assert.ok(cabItems(p.out).every((m) => /RUN 1\|/.test(m.id)), 'its id is still its RUN and span (a label placed by hand keeps its place)');
});

test('2. a RUN without a cable ID: the plan\'s DXF and PDF byte for byte as beta 7.60 made them, less the label lines (off by default since 7.66)', async () => {
  const o = await outputs();
  assert.equal(o.job.fibs[0].lbl, LBL, 'the label as before');
  const p = await plan(o.job);
  assert.equal(sha(p.dxf), BEFORE.dxf, 'the DXF (SHA-256)'); assert.equal(sha(p.pdf), BEFORE.pdf, 'the PDF (SHA-256)');
  /* and an ID taken away again: as before too */
  const q = await plan((await outputs((b) => { b.meta.fibers[0].cableId = ''; })).job);
  assert.equal(sha(q.dxf), BEFORE.dxf); assert.equal(sha(q.pdf), BEFORE.pdf);
});

test('3. the KMZ: the cable line of the RUN with C-12 says it (its name and a cable_id field); a cable without an ID as before', async () => {
  const run = (kml, n) => (kml.match(new RegExp(`<Placemark><name>RUN ${n}:[\\s\\S]*?</Placemark>`)) || [''])[0];
  const a = await outputs(two), c = await outputs(two, cid('C-12'));
  assert.equal(sha(a.kml), BEFORE.kml2, 'no cable ID: the cable lines as beta 7.60 wrote them');
  assert.equal(sha((await outputs()).kml), BEFORE.kml1);
  assert.match(run(c.kml, 1), /<name>RUN 1: [^<]* · Fig-8 24C · C-12<\/name>/); assert.match(run(c.kml, 1), /<Data name="cable_id"><value>C-12<\/value><\/Data>/);
  assert.equal(run(c.kml, 2), run(a.kml, 2), 'RUN 2 (no cable ID): its line as it was');
  assert.equal(run(c.kml, 1).replace(' · C-12</name>', '</name>').replace('<Data name="cable_id"><value>C-12</value></Data>', ''), run(a.kml, 1), 'RUN 1: only its ID added');
});

test('4. the BOQ file: a Cable ID column on the cable rows (Survey quantities), C-12 on that RUN\'s row, blank for the others', async () => {
  const c = await outputs(two, cid('C-12')), head = c.qty.find((r) => r[0] === 'Code');
  assert.deepEqual(head, ['Code', 'Quantity', 'Unit', 'What it counts', 'Cable ID']);
  const row = (n) => c.qty.find((r) => r[0] === `FIBER_${n}`);
  assert.equal(row(1)[4], 'C-12'); assert.equal(row(2)[4], '', 'RUN 2: blank');
  assert.ok(c.qty.filter((r) => r.length === 5 && r[0] !== 'Code' && !/^FIBER_1$/.test(r[0])).every((r) => r[4] === ''), 'every other row: blank');
});

test('5. a cable label placed by hand stays where it was put, now with the ID', async () => {
  const p0 = await plan((await outputs()).job), it0 = cabItems(p0.out)[0]; assert.ok(it0, 'a cable label on the plan');
  const key = it0.key, at = [it0.box[0] - it0.anchor[0] + 7, it0.box[1] - it0.anchor[1] - 11];
  const pin = (b) => { b.meta.cabPin = { [key]: { at, rot: 25 } }; };
  const a = await plan((await outputs(pin)).job), c = await plan((await outputs(pin, cid('C-12'))).job);
  const A = P.by(a.out.report.movable, it0.id), B = P.by(c.out.report.movable, it0.id);
  assert.ok(A && B, 'the same item with its ID'); assert.equal(A.how, 'by hand'); assert.equal(B.how, 'by hand');
  assert.ok(Math.hypot(B.box[0] - A.box[0], B.box[1] - A.box[1]) < 0.01 && P.apart(B.box[4], A.box[4]) < 0.01, `where it was put, turned as it was (${B.box} / ${A.box})`);
  assert.deepEqual(P.dxfTexts(c.out.text, B).map((x) => x.s), [`${LBL} · C-12`], 'its words, with the ID');
});
