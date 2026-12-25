/* A made-up As-Plan project that uses what CORE and ACCESS projects use today (ODN session 1: the guard tests
   tests/regression/odn-guard-core-access-unchanged.test.cjs and .spec.cjs compare what it makes with tests/fixtures/odn-guard-*.json).
   A helper, not a test. Every name, ID, place and number is made up.
   On the CEF project of tests/splice-cef-fixture.cjs (MAPLE HILL, a new tower site with a CEF plan: its ODF, UG cable, riser pole and closure;
   CEDAR POINT with one too), CEDAR POINT an OLT site here with an existing ODF record beside it, and more:
   - a hybrid closure on TP-1002, where RUN 2 (a light 12C, its cable ID typed) leaves north on ten poles GP-2001 … GP-2010;
   - on RUN 2's poles: an LCP 1x4 with a NAP 1x16 (two boxes on one pole), a NAP 1x8, a dummy NAP, a Double NAP, an LCP 1x8, a NAP 1x16,
     a proposed pole, a guy, a grounding, a loop;
   - RUN 3, an existing 72C with its own cable ID, along the road poles TP-1001 … TP-1005 and on to three poles more (one existing closure);
   - RUN 1 (24C) of the CEF project, its cable ID typed too.
   build(net): net 'access' | 'core' writes meta.net (projects made from ODN session 2 on); nothing given: a project as made before. */
'use strict';
const CF = require('./splice-cef-fixture.cjs');

const NAME = 'GUARD TEST MAPLE HILL';
const LAT0 = 12.6, LON0 = 122.5, BY = 'DEMO SURVEYOR · DEMO CONTRACTOR'; // (the same made-up spot as the CEF project's)
const T0 = Date.UTC(2026, 11, 2, 3, 0, 0);
const iso = (k) => new Date(T0 + 60000 * k).toISOString();
const ll = (e, n) => [Math.round((LAT0 + n / 110600) * 1e7) / 1e7, Math.round((LON0 + e / 108600) * 1e7) / 1e7];

function build(net) {
  const b = CF.build(), recs = b.recs, meta = b.meta;
  recs.forEach((r) => { r.project = NAME; });
  const by = (id) => recs.find((r) => r.id === id);
  const rec = (id, element, poleId, status, e, n, boq, kw) => {
    const k = recs.length, [lat, lon] = ll(e, n);
    const r = { id, project: NAME, created: iso(k), takenAt: iso(k), source: 'map', poleId, poleType: element === 'Pole' ? 'Concrete' : '', lat, lon, updated: iso(k), by: BY, element, status,
      details: [], boq: boq || {}, remarks: '', closureId: '', boxes: 0, marks: [], accuracy: 4, adjusted: true, photos: [], ...(kw || {}) };
    recs.push(r); return r;
  };
  Object.assign(by('cfsite02'), { siteKind: 'OLT', poleId: 'CEDAR POINT OLT / CDR02' });
  rec('ggodf01', 'ODF', 'FDU_009', 'Existing', 276, -8, { odf: '72F', conn: 'UPC' }, { remarks: '72 ports. Live ports 1-6 (made up).' });
  Object.assign(by('cftp02'), { closure: true, closureId: 'CL-2000' }); Object.assign(by('cftp02').boq, { clo: '48C', cloSt: 'New' });
  Object.assign(by('cftp04').boq, { guy: 'Down guy', ground: 'Yes' });
  const box = { // GP-20nn's number: [its boxes on the record, their kinds and sizes]
    2: [{ nap: true, napId: 'LCP-01', nap2: true, nap2Id: 'NAP-01' }, { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' }],
    3: [{ nap: true, napId: 'NAP-02' }, { napType: 'NAP 1x8', napSt: 'New' }],
    4: [{ nap: true, napId: 'GRD123_C01_D01' }, { napType: 'Dummy NAP', napSz: '12F', napSt: 'New' }],
    5: [{ nap: true, napId: 'NAP-03' }, { napType: 'Double NAP', napSt: 'New' }],
    7: [{ nap: true, napId: 'LCP-02' }, { napType: 'LCP 1x8', napSt: 'New' }],
    8: [{ nap: true, napId: 'NAP-04' }, { napType: 'NAP 1x16', napSt: 'Existing' }],
    10: [{ nap: true, napId: 'NAP-05' }, { napType: 'NAP 1x8', napSt: 'New' }] };
  const north = [];
  for (let k = 1; k <= 10; k++) {
    const [kw, bq] = box[k] || [{}, {}], pp = k === 9;
    north.push(rec(`gggp${String(k).padStart(2, '0')}`, 'Pole', pp ? 'PP-0001' : `GP-20${String(k).padStart(2, '0')}`, pp ? 'Proposed' : 'Existing', 90 + (k % 2 ? 1.2 : -0.8), k * 42,
      { ...(pp ? { height: '9.14m', cls: '7A' } : { owner: 'Electric' }), clamp: '8-10', ...bq, ...(k === 6 ? { mloop: 'Yes' } : {}), ...(k === 10 ? { guy: 'Down guy', ground: 'Yes' } : {}) }, kw).id);
  }
  const east = [1, 2, 3].map((k) => rec(`ggtp${k}`, 'Pole', `TP-101${k}`, 'Existing', 290 + k * 44, k % 2 ? 1 : -1, { owner: 'Electric', clamp: '8-10', ...(k === 2 ? { clo: '72C', cloSt: 'Existing' } : {}) }, k === 2 ? { closure: true, closureId: 'CL-1012' } : {}).id);
  meta.fibers[0].cableId = '24A7Y26-00001';
  meta.fibers.push({ n: 2, fid: 'ggf2', cab: 'L12', side: 'auto', ex: false, path: ['cftp02', ...north], fromSt: '', toSt: '', cableId: 'LMR-0002', o: 'demo surveyor', t: iso(101) },
    { n: 3, fid: 'ggf3', cab: 'F72', side: 'auto', ex: true, cores: 72, path: ['cftp01', 'cftp02', 'cftp03', 'cftp04', 'cftp05', ...east], fromSt: '', toSt: '', cableId: '72E-0901', o: 'demo surveyor', t: iso(102) });
  const seq = ['cftp02', ...north]; meta.links.push(...seq.slice(1).map((x, i) => [seq[i], x, 'L12']));
  meta.cables24 = true; if (net) meta.net = net;
  return { name: NAME, recs, meta };
}

/** What the project makes, small enough to keep and to read when it differs: from what the app's hooks return. */
const round = (x, n) => (typeof x === 'number' ? Math.round(x * 10 ** (n == null ? 2 : n)) / 10 ** (n == null ? 2 : n) : x);
/** The DXF's entities counted per layer and kind (its ENTITIES section), sorted. */
function dxfCounts(dxf) {
  const L = dxf.split(/\r?\n/), n = {}; let on = false, kind = '', lay = ''; const put = () => { if (kind) { const k = `${lay} · ${kind}`; n[k] = (n[k] || 0) + 1; } kind = ''; lay = ''; };
  for (let i = 0; i + 1 < L.length; i += 2) { const c = +L[i].trim(), v = L[i + 1].trim();
    if (c === 0) { put(); if (v === 'SECTION') on = (L[i + 3] || '').trim() === 'ENTITIES'; else if (v === 'ENDSEC') on = false; else if (on) kind = v; } else if (on && c === 8 && !lay) lay = v; }
  return Object.fromEntries(Object.entries(n).sort(([a], [b]) => (a < b ? -1 : 1)));
}
/** The KMZ's doc.kml: its folders with their placemarks, in order. */
function kmlTree(kml) {
  const out = [], st = []; const re = /<(Folder|Placemark)\b[^>]*>|<\/(Folder|Placemark)>|<name>([\s\S]*?)<\/name>/g; let m;
  const nm = (s) => s.replace(/^<!\[CDATA\[|\]\]>$/g, '').trim();
  while ((m = re.exec(kml))) {
    if (m[1]) { const o = { k: m[1], n: null }; st.push(o); out.push([st.length - 1, o]); } else if (m[2]) st.pop(); else if (st.length && st[st.length - 1].n == null) st[st.length - 1].n = nm(m[3]); }
  return out.map(([d, o]) => `${'  '.repeat(d)}${o.k === 'Folder' ? '[' : ''}${o.n || '?'}${o.k === 'Folder' ? ']' : ''}`);
}
/** The splicing pipeline's result (SplicePipe.recompute): points, cables, links, fibers per link, BOQ and FTP rows, the drawings (a mark of their items). */
function spliceSum(r, SP) {
  /* (Beta 7.73, the owner's own request for CORE and ACCESS too: a fiber's line ends where its fan begins, a dummy NAP's splices go straight across
     (splice.js [E79]; tests/regression/splice-straight-across-in-dummy-nap.test.cjs). noStrait draws it as 7.71 did: everything else is still held to 7.71's drawings).
     (Beta 7.74, the owner's own drawing of the splicing details, "my expected output": a splicing not begun yet is laid in compact rows, splice.js [E80],
     tests/regression/splice-compact-rows-on-one-sheet.test.cjs. Here it is drawn in 7.71's rows, detRows 2, as one kept from then is)
     (Beta 7.76, the owner's own request for ACCESS too, "can you show the whole ODF ports here? including the spare": the box of an ODF says its ports no cable reaches, model.odfAll,
     tests/regression/odn-link-highlighter-labels-and-spare-ports.test.cjs. Here without them, as one kept from before is;
     and an LCP feeding two NAPs or more gives each its own output of the splitter, tests/regression/splice-lcp-gives-each-nap-its-output.test.cjs: here (set.outs1, where the answers
     are given below) only the first has one, as recorded) */
  const M = Object.assign(r.model, { noStrait: true, odfAll: false }, r.model.detRows === 3 ? { detRows: 2 } : {}), S = SP.build(M, ['sld', 'detailed']).sheets.map((s) => ({ kind: s.kind, n: s.prims.length, mark: mark(JSON.stringify(s.prims).replace(/"g":"g\d+"/g, '"g"')) }));
  return { issues: [r.issues, r.left, r.fix], points: M.points.map((p) => [p.id, p.kind || p.type || '', p.name || p.label || '', p.size == null ? '' : p.size]), cables: M.cables.map((c) => [c.id, c.from, c.to, c.size || c.cores || '', c.name || c.label || '', round(c.len || 0, 0)]),
    links: (M.links || []).length, fibers: (M.links || []).map((l) => JSON.stringify(l)).sort(), boq: r.boq, ftp: r.ftp, sheets: S };
}
const mark = (t) => require('node:crypto').createHash('md5').update(t).digest('hex').slice(0, 12);
/** The project opened in the app (net: see build) and what it makes: { out, errors, drawing (how many things its Drawing shows) }. R: tests/regression/_app.cjs. */
async function fromApp(R, env, net) {
  const b = build(net), seed = [require('./regression/_plan.cjs').SEED_BL, 'made-up-template.dxf'];
  const { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed, projects: { [b.name]: { recs: b.recs, meta: b.meta } } });
  try {
    await page.evaluate(async () => { const V = window.__polecam; await V.cabLoad(); V.cef.odfSync(); }); await R.settled(page);
    const o = await page.evaluate(async () => { const V = window.__polecam, J = await V.planJobNow();
      return { boqRows: V.boqRows(), boqTable: V.boqTable(), qty: V.qtySheetRows(), cabNames: V.cabNames(), kml: await V.xc.kmz(), data: await V.splice.data(), job: J }; });
    await R.exportPlan(page, null);
    const dxf = await page.evaluate(() => (window.__zip.find((x) => /_PLAN_.*\.dxf$/i.test(x.name) && !/CEF/i.test(x.name)) || {}).data || '');
    await page.evaluate(() => document.getElementById('drawBtn').click()); let drawing = 0;
    for (let i = 0; i < 160 && !drawing; i++) { await page.waitForTimeout(250); const q = await R.asked(page, 160); if (q) await R.press(page, q.b.find((x) => /Not now|Later|No|✕|Close/i.test(x)) || q.b[0]);
      drawing = await page.evaluate(() => { const M = window.__polecam.drwMv && window.__polecam.drwMv(); return M && M.items ? M.items.length : 0; }); }
    const J = o.job;
    return { errors, drawing, raw: { data: o.data, job: J }, out: { boqRows: o.boqRows, boqTable: o.boqTable, qty: dated(o.qty), cabNames: o.cabNames, kmz: kmlTree(o.kml), dxf: dxfCounts(dxf),
      planLabels: { points: J.pts.map((p) => [p.poleId, p.el, p.label1 || '', p.napType || '', p.napId || '', p.closureId || '']), cables: (J.spans || []).concat(J.exSpans || []).map((s) => [s.ia, s.ib, s.lenW, ...(s.cabLbl || []).map((c) => c.t)]), runs: (J.runs || []).map((r) => r.label) },
      splice: JSON.parse(JSON.stringify({ ...o.data, title: { ...o.data.title, date: 'DATE' } })) } };
  } finally { await ctx.close(); }
}
/** The kept inputs (tests/fixtures/odn-guard-inputs.json) through the plan builder and the splicing pipeline, in Node. net: written on the splicing data and the job as the app does. */
function fromEngines(net) {
  const I = JSON.parse(JSON.stringify(require('./fixtures/odn-guard-inputs.json'))), P = require('./regression/_plan.cjs'), H = require('./regression/_splice.cjs'), AK = globalThis.Ask, SP = globalThis.Splice, PIPE = globalThis.SplicePipe || H.PIPE;
  if (net) { I.data.net = net; I.job.net = net; }
  const host = () => JSON.parse(JSON.stringify({ ...I.data, title: { ...I.data.title, date: '2026-12-02' } })), A = Object.assign(AK.freshAnswers(AK.fromApp(host())), { start: 'cfsite01', started: true, to: ['cfsite02'], toDone: true, count: 2, countDone: true });
  const run = (a) => PIPE.recompute(AK.fromApp(host()), a ? { v: 2, A: a, D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest', detRows: 2, sldRows: 2, outs1: true } } : null, {}), r = run(null), q = run(A);
  const job = { ...I.job, date: new Date('2026-11-20T08:00:00Z') };
  return { dxf: dxfCounts(P.T.build(P.SEED_BL, job).text), fresh: spliceSum(r, SP), answered: spliceSum(q, SP), names: Object.fromEntries(q.model.cables.map((c) => [c.id, c.name])) };
}
/** Rows with today's date and the app's version left out. */
var dated = (rows) => JSON.parse(JSON.stringify(rows).replace(/20\d\d-\d\d-\d\d( \d\d:\d\d)?/g, 'DATE').replace(/G-eSAA (Beta )?[\d.]+/g, 'G-eSAA'));
module.exports = { NAME, fromApp, fromEngines, build, dxfCounts, kmlTree, spliceSum };
