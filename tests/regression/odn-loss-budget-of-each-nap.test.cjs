/* What the owner asked (24 Dec 2026, a photo of an output's box and one of the company's OPTICAL POWER METER TEST RESULTS form): "on this part, can we set the port budget loss
   of each NAP? calculation is shown on photo9. this is essential both for planning stage and asbuilt for reference/comparison. see attached file for reference and export excel
   requirements for each NAP during asbuilt or asplan if needed."
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75.
   The rule it guards (modules/odn/loss.js, reports.js):
   - the budget is the form's sum with the form's values: at no length −22.650 dB for 3 splices, a 1:4, a 1:16 and two couplers (beta 7.80, the owner: "Coupler must be 2. 1 at odf and 1 at nap ports"; −22.400 dB with one, before); the wavelength gives the cable's dB/km;
   - the splices are those on the light's way (the N01 of the first LCP of a sub-feeder: 3; the other NAPs: 4), where they are made, one more for each joint of a cable on the way;
     the length is the route's, or the one typed (OTDR);
   - a reading typed without its minus is taken with it; a port's loss is the average of its trials less the reference level; a port with more loss than the budget is named;
   - what was not typed is never filled in as measured: the length by the route is said to be so, the readings stay empty;
   - the Excel file: a summary, then each NAP's form with the form's own cells, its sums as formulas that give what the app shows.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/odn-loss-budget-of-each-nap.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnspl.cjs'), V = require('./_odnv1.cjs'), L = require('../../app/modules/odn/loss.js'), PR = require('../../app/reports.js');
const byId = (B, o, own, plan) => Object.fromEntries(L.table(B, o, own, plan).map((x) => [x.z.id, x]));

test('the budget is the form\u2019s sum, with the form\u2019s values', () => {
  const B = H.plan(null), T = byId(B, null, null), at0 = byId(B, null, Object.fromEntries(B.naps.map((z) => [z.key, { km: 0 }]))); assert.equal(at0.L901_N01.b.db, -22.65, 'as the form at no length: 3 splices, 1:4, 1:16'); assert.equal(at0.L901_N02.b.db, -22.8);
  assert.deepEqual(at0.L901_N01.b.rows.map((r) => [r.k, r.rate, r.n, r.db]), [['att', 0.29, 0, 0], ['splice', 0.15, 3, -0.45], ['s4', 7.2, 1, -7.2], ['s8', 10.8, 0, 0], ['s16', 13.9, 1, -13.9], ['s32', 16.7, 0, 0], ['coup', 0.25, 2, -0.5], ['term', 0.6, 1, -0.6]].map((r) => [r[0], r[1], r[2], r[3] === 0 ? at0.L901_N01.b.rows.find((x) => x.k === r[0]).db : r[3]]));
  assert.deepEqual(['L901_N01', 'L901_N02', 'L901_N03', 'L901_N04', 'L902_N01', 'L902_N03'].map((k) => [T[k].b.n, T[k].b.km]), [[3, 0.16], [4, 0.2], [4, 0.2], [4, 0.24], [3, 0.28], [4, 0.36]], 'the splices on the way, the route\u2019s length');
  const w = byId(B, { wl: 1310, splice: 0.1 }, null).L901_N01.b; assert.equal(w.wl, 1310); assert.equal(w.db, +(-0.35 * 0.16 - 0.3 - 7.2 - 13.9 - 0.5 - 0.6).toFixed(3)); assert.equal(L.ratesOwn(L.rates({ wl: 1490, splice: 0.15 })), null, 'the form\u2019s values are not kept as the project\u2019s own'); assert.deepEqual(L.ratesOwn(L.rates({ splice: 0.1 })), { splice: 0.1 });
});

test('where its splices are; a joint of the cable on the way is one more; an LCP with no light has no budget, and says why', () => {
  const B = H.plan(null), T = byId(B), way = (B1, x) => x.b.tr.splices.map((s) => `${B1.name(s.id)}: ${s.t}`); assert.deepEqual(way(B, T.L901_N03), ['CL-01: FEEDER 1 onto SUB-FEEDER 1', 'DP-A2: into the 1:4 of L901', 'DP-A2: output 2 onto SUB-FEEDER 3', 'DP-D1: into its splitter']); assert.equal(T.L901_N03.b.tr.port, 2);
  /* as many as the poles' list gives on that way (the same splices, counted there) */
  const W = H.X.works(B).flatMap((g) => g.stops.flatMap((s) => s.items)), l = B.lcp[T.L901_N03.b.tr.lcp]; assert.equal(W.filter((x) => (x.k === 'joint' && x.b.f === l.f && x.b.fid === l.fid) || (x.k === 'feed' && x.l === l.key) || (x.z === T.L901_N03.key)).length, 4);
  const G = H.W.net(null), i = G.runs.findIndex((r) => r.fid === 'r1'); G.runs.splice(i, 1, { ...G.runs[i], path: ['olt', 'f1'] }, { ...G.runs[i], fid: 'r1b', n: 9, path: ['f1', 'f2', 'f3', 'f4'] }); const C = H.plan({ G }), c = byId(C).L901_N01; assert.equal(c.b.n, 4, way(C, c).join('; ')); assert.match(way(C, c)[0], /^DP-F1: .*joined$/);
  const z = B.nap[T.L902_N02.key], A = H.X.setOut(B, z.from[0].lcp, z.from[0].out, ''), D = H.plan(null, null, A), d = L.table(D).find((x) => x.key === z.key); assert.equal(d.b.ok, false); assert.equal(d.b.db, null); assert.match(d.b.why, /No output of a 1:4 feeds it/);
  const one = byId(V.draw(null, ['sld']).B).L901_N01.b; assert.deepEqual(one.tr.split, [4, 8], 'Version 1: a 1:4 and a 1:8'); assert.equal(one.rows.find((r) => r.k === 's8').n, 1);
});

test('what is typed: the OTDR length, the splices, the readings', () => {
  const B = H.plan(null), k = byId(B).L901_N02.key, t = { 1: ['19.05', -19.15], 2: [18.9, null], 16: [21.0, 21.2] }, own = { [k]: { km: 5.081, sp: 6, ref: 3, t } }, x = byId(B, null, own, { [k]: { km: 0.2, n: 4, db: -22.858 } }).L901_N02;
  assert.deepEqual([x.b.km, x.b.kmBy, x.b.n, x.b.nBy, x.b.db], [5.081, 'otdr', 6, 'hand', +(-0.29 * 5.081 - 0.9 - 22.2).toFixed(3)]); assert.equal(x.plan.db, -22.858);
  assert.deepEqual(x.r.rows.filter((r) => r.avg != null).map((r) => [r.p, r.a, r.b, r.avg, r.la, r.over]), [[1, -19.05, -19.15, -19.1, -22.1, false], [2, -18.9, null, -18.9, -21.9, false], [16, -21, -21.2, -21.1, -24.1, false]]); assert.deepEqual([x.r.n, x.r.avg, x.r.worst], [3, -22.7, { p: 16, la: -24.1 }]);
  const far = byId(B, null, { [k]: { ref: 3, t } }).L901_N02; assert.deepEqual(far.r.over, [16], 'past the route\u2019s budget'); const none = byId(B, null, { [k]: { t } }).L901_N02.r; assert.equal(none.avg, null, 'no reference level: no loss is made up'); assert.deepEqual(none.over, []); assert.equal(L.ports([1, 3, 4, 7, 8, 9]), '1, 3, 4, 7–9');
});

/** the workbook as Excel reads it: { sheet name: { cell: { v, f } } } */
function book(sheets) {
  const cells = {}, parts = PR.buildXlsxParts(PR.wordStyles(sheets)), buf = Buffer.concat(parts.map((p) => Buffer.from(p))), files = Object.fromEntries(require('./_app.cjs').zipFiles(buf)), un = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
  sheets.forEach((s, i) => { const x = files[`xl/worksheets/sheet${i + 1}.xml`].toString('utf8'), C = cells[s.name] = {}; x.replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>(.*?)<\/c>)/g, (m, a, at, b) => { if (!b) return m; const f = /<f>(.*?)<\/f>/.exec(b), v = /<v>(.*?)<\/v>/.exec(b), t = /<t[^>]*>(.*?)<\/t>/.exec(b); C[a] = { v: t ? un(t[1]) : v ? (/t="str"/.test(at) ? un(v[1]) : +v[1]) : null, ...(f ? { f: un(f[1]) } : {}) }; return m; }); });
  return { cells, files };
}
test('the Excel file: a summary, then the form of each NAP, in the form\u2019s own cells', () => {
  const B = H.plan(null), T0 = byId(B), k = T0.L901_N01.key, t = {}; for (let p = 1; p <= 16; p++) t[p] = [-19 - p / 100, -19.1 - p / 100]; const own = { [k]: { ref: 3, km: 5.081, t, slot: 'A-01', rem: 'Port 7 cleaned', by: 'A. DEMO, B. SAMPLE', byd: '2026-12-24' } }, R = L.table(B, null, own, { [T0.L901_N02.key]: { km: 0.2, n: 4, db: -22.858 } });
  const { cells: C, files } = book(L.sheets(B, R, null, { built: true, name: 'DEMO FTTH' })); assert.deepEqual(Object.keys(C), ['Summary', ...R.map((x) => x.z.id)]); const F = C.L901_N01, v = (a) => (F[a] || {}).v;
  assert.deepEqual(['B5', 'B6', 'I8', 'AD8', 'AD9', 'N11', 'AD11', 'J15', 'J16', 'J17', 'J18', 'J19', 'J20', 'J21', 'J22', 'S16', 'S17', 'S18', 'S19', 'S20', 'S21', 'S22', 'K30', 'F34', 'J34', 'O34', 'B34', 'F49', 'F66', 'G70', 'G71', 'AA70'].map(v), ['OPTICAL POWER METER', 'TEST RESULTS', 'DEMO OLT – L901', 'ODF-01, port 2', 'L901_N01 at DP-A2', 'X', 5.081, -0.29, -0.15, -7.2, -10.8, -13.9, -16.7, -0.25, -0.6, 3, 1, 0, 1, 0, 2, 1, 3, 1, -19.01, -19.11, 'A-01', 16, 'Port 7 cleaned', 'A. DEMO', 'B. SAMPLE', '24 Dec 2026']); assert.match(v('I9'), /^12 core .*FOC$/);
  assert.equal(F.S15.f, 'AD11'); assert.equal(F.AE24.f, 'SUM(AE15:AG23)'); assert.ok(Math.abs(v('AE24') - R[0].b.db) < 0.001, 'the sum is the app\u2019s'); assert.ok(Math.abs([15, 16, 17, 18, 19, 20, 21, 22].reduce((s, r) => s + v(`J${r}`) * (r === 15 ? v('AD11') : v(`S${r}`)), 0) - v('AE24')) < 0.001, 'as its formulas add up'); assert.equal(v('T34'), -19.06); assert.equal(v('Z34'), -22.06); assert.match(F.Z34.f, /T34-K30/); assert.equal(v('Z52'), R[0].r.avg); assert.equal(v('X12'), undefined);
  const E = C.L901_N02; assert.equal(E.X12.v, '(by the route, not measured by OTDR)', 'a length not measured is said to be so'); assert.equal(E.AD11.v, 0.2); for (const a of ['K30', 'J34', 'O34', 'G70', 'AA70', 'F66']) assert.equal(E[a], undefined, `${a}: empty, nothing made up`); assert.equal(E.T34.v, ''); assert.equal(E.Z52.v, '');
  const rows = Object.keys(C.Summary).filter((a) => /^A\d+$/.test(a) && C[C.Summary[a].v]).map((a) => +a.slice(1)); assert.equal(rows.length, R.length); const hd = Object.fromEntries(Object.entries(C.Summary).filter(([a]) => /^[A-Z]+4$/.test(a)).map(([a, x]) => [x.v, a.slice(0, -1)])), S = (r, h) => (C.Summary[`${hd[h]}${r}`] || {}).v; assert.deepEqual([S(5, 'Length by'), S(6, 'Length by'), S(6, 'As-Plan budget, dB'), S(6, 'Difference, dB'), S(5, 'Ports read'), S(5, 'Result'), S(6, 'Result')], ['OTDR', 'Route', -22.858, 0, '16 of 16', 'Within the budget', 'Not read yet']);
  const s1 = files['xl/worksheets/sheet2.xml'].toString('utf8'); assert.match(s1, /<mergeCell ref="AE24:AH24"\/>/); assert.match(s1, /orientation="portrait" fitToWidth="1" fitToHeight="1"/, 'one page'); const plan = book(L.sheets(B, L.table(B), null, { built: false, name: 'DEMO FTTH' })).cells.Summary; assert.ok(!Object.values(plan).some((x) => x.v === 'As-Plan budget, dB'), 'an As-Plan has nothing to compare with');
});
test('a file with none of it is written as before', () => {
  const st = (s) => Object.fromEntries(require('./_app.cjs').zipFiles(Buffer.concat(PR.buildXlsxParts(s).map((p) => Buffer.from(p))))), a = st([{ name: 'A', cols: [10], rows: [[{ v: 'x', s: PR.STYLES.title }, 3]] }]); assert.doesNotMatch(a['xl/workbook.xml'].toString(), /calcPr/); assert.doesNotMatch(a['xl/worksheets/sheet1.xml'].toString(), /<f>|showGridLines|printOptions/);
});
