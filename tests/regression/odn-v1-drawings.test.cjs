/* What the owner asked (24 Dec 2026, with a Version 1 plan and splicing details as references): "using this samples, can you create a sample that this app compatible?"
   Version 1's single line diagram and detailed splicing, as the references show them:
   - single line: the ODF with six ports a leg, the counts (NAPs by their ports), a row per sub-feeder (SUB-FEEDER 1_12F / L901-L904), each LCP beside its N01, the fibers of the LCPs farther
     on over the cable and the N02's fibers under it, the branches under the box they leave from;
   - detailed: the ODF in rows of six, then each box on its cable with F1 to F6 through it, the LCP's own fiber into its 1:4, outputs 3 and 4 into the N01's two 1:8s, 1 and 2 on to the N02.
   Nothing over other words, nothing off its sheet, no box cut by a sheet.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Changed on purpose in beta 7.75: the owner: "there is no 6C fiber right now. 12C light cable is the smallest as of now". A leg's cable is 12C; its ODF ports stay six.
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8 ... it should be 1:16 only": one 1:16 in Version 1 too (odn-v1-nap-is-one-1x16.test.cjs);
   this test's network is one set on two 1:8s, as they all were before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), V = require('./_odnv1.cjs'), C = require('./_sheetcheck.cjs');
const N1 = (t) => ({ nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: `NAP 1x${t || 16}`, nap2St: 'New' } }), N2 = (t) => ({ nap: true, boq: { napType: `NAP 1x${t || 16}`, napSt: 'New' } }), clo = (id) => ({ closure: true, closureId: id, boq: { clo: '72C', cloSt: 'New' } });
/** More of it: a leg of five LCPs and ten NAPs (more than a row holds), a branch of a branch, an N01 with no N02. */
function big() {
  const pts = [['f5', 340, 0, clo('CL-03')], ['f6', 420, 0, clo('CL-04')], ['h1', 420, 50, N1()], ['h2', 470, 50, N1()], ['h3', 470, 100, N2()], ['h4', 520, 50, N2()], ['h5', 420, 100, N1(8)], ['h6', 420, 150, N2()]]; for (let i = 1; i <= 10; i++) pts.push([`g${i}`, 340, i * 50, i % 2 ? N1() : N2()]);
  const run = (fid, n, size, p) => ({ fid, n, size, ex: false, cid: '', path: p }); return { pts, no: ['r1'], runs: [run('r1b', 1, 72, ['olt', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6']), run('r6', 6, 6, ['f5', ...Array.from({ length: 10 }, (_, i) => `g${i + 1}`)]), run('r7', 7, 6, ['f6', 'h1', 'h5', 'h6']), run('r8', 8, 6, ['h1', 'h2', 'h4']), run('r9', 9, 6, ['h2', 'h3'])] };
}
const at = (s, w) => s.prims.filter((p) => p.k === 'tx' && p.s === w).map((p) => p.p), after = (T, w) => T[T.indexOf(w) + 1];

test('single line: the ODF and its legs, the counts, a row per sub-feeder with its LCPs beside their N01s, the branches under the box they leave from', () => {
  const D = V.draw(null, ['sld']), T = V.texts(D.sheets[0]); assert.equal(D.sheets.length, 1); assert.equal(D.sheets[0].head, 'SINGLE LINE DIAGRAM');
  for (const w of ['DEMO OLT', 'LCP: L901-L904, L906 (5)', '72 PORTS · APC', 'PORTS 1-12 FOR 2 LEGS, SIX EACH', 'MAIN FEEDER 1_72C', 'SUB-FEEDER 1_12F', 'L901-L904', 'LEG 1', 'SUB-FEEDER 2_12F', 'LEG 2', 'F2-5 ONTO F2-5', 'F8 ONTO F2', 'SUB-FEEDER 1 BRANCH 1', 'SUB-FEEDER 1 BRANCH 2']) assert.ok(T.includes(w) || T.some((t, i) => `${t} ${T[i + 1]}` === w), w); // (changed on purpose in Beta 7.76: a branch's name as large as the others, on two lines where its place is narrow)
  assert.deepEqual(['LCP 1:4', 'NAP 2 × 1:8', 'NAP 1:8, 8 ACTIVE', 'LINES'].map((w) => after(T, w)), ['5', '8', '2', '144'], 'the counts'); assert.equal(T.some((w) => /1:16/.test(w)), false, 'no 1:16 where every box is on two 1:8s'); // (changed on purpose in beta 7.83, the owner, 29 Dec 2026: a NAP 1x16 is one 1:16 in Version 1 too): the boxes of this network are set on two 1:8s, and say so
  D.B.T.naps.forEach((z) => { assert.equal(T.filter((w) => w === z.id).length, 1, z.id); assert.equal(T[T.indexOf(z.id) + 1], z.size > 8 ? '16 PORTS, 2 × 1:8' : '8 OF 16 ACTIVE', z.id); });
  const s = D.sheets[0], y = (w) => at(s, w)[0][1]; assert.ok(Math.abs(y('L901_N01') - y('L902_N01')) < 0.5 && Math.abs(y('L902_N02') - y('L904_N02')) < 0.5 && Math.abs(y('L901_N01') - y('L904_N02')) < 8, 'one row for the leg (an N01\'s ID stands under its LCP)'); assert.ok(y('L901_N02') < y('L901_N01') - 15, 'the branch under its row'); assert.ok(y('L903_N01') < y('L901_N01') - 15); assert.ok(at(s, 'L901_N01')[0][0] < at(s, 'L902_N01')[0][0], 'the order of the cable');
  assert.ok(T.includes('F3-5') && T.includes('L902-L904'), 'the fibers of the LCPs farther on'); assert.deepEqual(C.problems(D), []);
});
test('detailed: the ODF in rows of six, each closure, each box with its 1:4 and two 1:8s, the fiber and the port of each LCP; the N02 fed on F1 and F2', () => {
  const D = V.draw(null, ['detailed']), T = D.sheets.flatMap(V.texts), has = (w) => assert.ok(T.includes(w), w); assert.ok(D.sheets.every((s) => s.head === 'SPLICING DETAILS'));
  ['F1-6', 'F7-12', 'F13-24', 'F61-72', '1', '72' /* (changed on purpose in Beta 7.76: the spares on their ports) */, 'LEG 1 · ODF PORTS 1-6', 'LEG 2 · ODF PORTS 7-12', 'LCP L901 · FIBER 2 · ODF PORT 2 · DP-A2', 'LCP L903 · FIBER 4 · ODF PORT 4 · DP-C1', 'LCP L906 · FIBER 2 · ODF PORT 8 · DP-B2'].forEach(has); D.B.T.naps.forEach((z) => assert.equal(T.filter((w) => w === `${z.id} (${z.size}P)`).length, 1, z.id));
  assert.equal(T.filter((w) => w === '1:4').length, 5, 'a 1:4 per LCP'); assert.ok(T.filter((w) => w === '1:8').length >= 8 * 2 + 2, 'two 1:8s in a NAP of 16 ports, one in a NAP of 8'); assert.equal(T.includes('1:16'), false); assert.deepEqual(C.problems(D), []);
});
test('a larger network: every NAP once, a leg longer than a row goes on under it; nothing cut, nothing over other words, nothing off its sheet', () => {
  const D = V.draw(big(), ['sld', 'detailed']), sld = D.sheets.filter((s) => s.head === 'SINGLE LINE DIAGRAM').flatMap(V.texts), det = D.sheets.filter((s) => s.head === 'SPLICING DETAILS').flatMap(V.texts); assert.ok(D.B.T.naps.length >= 26, String(D.B.T.naps.length));
  D.B.T.naps.forEach((z) => { assert.equal(sld.filter((w) => w === z.id).length, 1, `${z.id} on the single line`); assert.equal(det.filter((w) => w === `${z.id} (${z.size}P)`).length, 1, `${z.id} detailed`); });
  const n = {}; D.sheets.filter((s) => s.head === 'SPLICING DETAILS').flatMap((s) => s.prims.filter((p) => p.k === 'tx' && p.h === 2.6 && /^[A-Z]{1,2}$/.test(p.s) && p.p[1] > 66).map((p) => p.s)).forEach((w) => { n[w] = (n[w] || 0) + 1; }); Object.entries(n).forEach(([w, k]) => assert.equal(k, 2, 'letter ' + w)); assert.deepEqual(C.problems(D), []);
});
test('changed by hand: the drawing follows; an output with no way is said, not drawn as if it were right', () => {
  const B = V.plan(), D = V.draw(null, ['detailed'], null, V.X.setOut(B, 'a2:1', 1, '')), T = D.sheets.flatMap(V.texts); assert.ok(T.includes('NO LIGHT') || T.includes('NO FEED'), 'the N02\'s first 1:8 has no light'); assert.deepEqual(C.problems(D), []);
});
