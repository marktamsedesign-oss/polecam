/* Regression test (found 2026-12-18 by the owner, splicing details, Access OSP; fixed in Beta 7.62 / 2.45.63). Do not delete or weaken; if
   behaviour must change, update this test on purpose and say so in the README ("What changed").
   What the user saw: a site's new 12F ODF, a new 72C UG to a proposed closure, a new 12C AE on from it through four dummy NAPs (each straight
     spliced F1-12) to an existing closure. Before splicing, the detailed drawing said "P1-12 SPARE → <closure> (NOT SPLICED)" and every
     dummy NAP drew F1-12 through. Once the 72C's F1-12 were spliced by hand to the 12C's F1-12 at the closure ("F1-12 → F1-12 of B"), the
     ODF's box lost its port rows, the first dummy NAP drew nothing inside and the next piece of the 12C started cut: "BEFORE AND AFTER
     SPLICING DESTROYS THE CLOSURE CONNECTIONS AND THE ODF PORTS IS NOT SHOWN".
   Found: 2026-12-18. Fixed in: Beta 7.62 / 2.45.63 (modules/splice/splice.js: a splice made by hand, model.spares, goes on along its two
     cables as far as its fibers really go; the ODF gives each of its ports a row saying where that fiber ends. modules/splice/pipe.js: the
     main's fibers cut by hand at a closure, model.cuts, stop it there).
   The rule: a splice made by hand at a closure carries its fibers on past each cable's far end, through a dummy NAP or closure where that
     cable is straight spliced or goes on uncut, to where they really end (a site's ODF, the end of the cable, a fiber cut there, fibers other
     work uses). The ODF's ports on those fibers each get a row (P1 → <where it ends>). A drawing with no splice made by hand is unchanged.
   Every name, ID, place and number here is made up.
   Run: node --test tests/regression/splice-hand-splice-keeps-odf-ports-and-dummy-naps.test.cjs */
'use strict';
const path = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..', '..', 'app');
const V = path.join(ROOT, 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

const cl = (o) => JSON.parse(JSON.stringify(o));
const tl = { tube: 'lowest' };
const words = (m, view) => SP.build(m, [view]).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => String(p.s)));
/* (updated on purpose in Beta 7.74 / 2.45.75: a drawing in the compact rows says STRAIGHT SPLICING over a dummy NAP no more, "without redundancy labels" (the owner): its splices are drawn, one dot a
   fiber, and counted here; the words are still looked for on the rows of 7.71) */
const r71 = (m) => Object.assign({}, m, { detRows: 2 });
/** The new splices drawn inside the dummy NAPs of the detailed drawing. */
const dots = (m) => { const p = SP.build(Object.assign({}, m, { modelSpace: true }), ['detailed']).sheets[0].prims, B = SP.partBoxes(p.filter((q) => q.part)), N = m.points.filter((x) => x.type === 'dnap').map((x) => B.get('sym:' + x.id).box); return p.filter((q) => q.k === 'ci' && q.lay === 'SPLICE_NEW' && N.some((b) => q.c[0] > b[0] && q.c[0] < b[2] && q.c[1] > b[1] && q.c[1] < b[3])).length; };
const F12 = Array.from({ length: 12 }, (_, i) => i + 1);
const DNAPS = ['hc02', 'hc04', 'hc06', 'hc08'];

/* A made-up chain as the app gives it: DEMO TOWER (a new 12F ODF) — 72C UG — closure HC-01 — 12C AE through four dummy NAPs (HC01_C01_D01..D04,
   straight spliced) — EC-0099 (an existing closure on an existing pole). o.mid: a new closure HC-05 on the 12C between D02 and D03. */
function data(o) {
  o = o || {};
  const recs = [], ll = (e) => [13.2, Math.round((121.8 + e / 108600) * 1e7) / 1e7];
  const R = (id, element, poleId, e, x) => { const [lat, lon] = ll(e); recs.push(Object.assign({ id, element, poleId, status: 'Proposed', siteKind: element === 'Site' ? 'Tower' : '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat, lon,
    boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' } }, x || {})); };
  R('hcs', 'Site', 'DEMO TOWER / HC01', 0); R('hcso', 'ODF', 'HC01_FDU_001', 5, { boq: { odf: '12F', conn: 'UPC' } });
  R('hc01', 'Pole', 'HP-0001', 60, { closure: true, closureId: 'HC-01', boq: { clo: '72C', cloSt: 'New' } });
  const ae = ['hc01'];
  for (let k = 2; k <= 10; k++) {
    const id = 'hc' + String(k).padStart(2, '0'); ae.push(id);
    const x = k % 2 === 0 && k <= 8 ? { nap: true, napId: 'HC01_C01_D0' + k / 2, boq: { napType: 'Dummy NAP', napSt: 'New' } }
      : k === 5 && o.mid ? { closure: true, closureId: 'HC-05', boq: { clo: '24C', cloSt: 'New' } } : {};
    R(id, 'Pole', 'HP-' + String(k).padStart(4, '0'), 60 + (k - 1) * 50, x);
  }
  R('hcx', 'Pole', 'EC-0099', 560, { status: 'Existing', closure: true, closureId: 'EC-0099', boq: { clo: '24C', cloSt: 'Existing' } }); ae.push('hcx');
  const run = (fid, n, size, p, meth, cid) => ({ fid, n, ex: false, size, cab: 'F' + size, fam: 'Figure 8', notSet: false, fpt: 12, cid, meth, len: 0, path: p, sizes: [12, 24, 48, 72, 96, 144] });
  return { id: 'HAND SPLICE TEST', name: 'HAND SPLICE TEST', site: 'DEMO TOWER', refNames: [], title: { company: 'DEMO CONTRACTOR', project: 'DEMO HAND SPLICE', planId: 'HC-PLA', site: 'DEMO TOWER', exchange: '', dwgNo: '', date: '2026-12-18', note: '', sign: [] }, records: recs,
    runs: [run('hcu', 1, 72, ['hcs', 'hc01'], 'UG', 'U72-901'), run('hca', 2, 12, ae, 'AE', 'A12-901')] };
}
const KU = 'hcu~hc01~hcs', KA = 'hca~hc01~hc02';
/** The chain started at the site, the dummy NAPs straight spliced; o.hand: F1-12 of the 72C spliced by hand to F1-12 of the 12C at HC-01
    (as the page saves "F1-12 → F1-12 of B"); o.cut: the 12C's F1-12 cut at HC-05 (o.mid), not spliced there */
function chain(o) {
  o = o || {}; const P = AK.fromApp(data(o));
  const A0 = Object.assign(AK.freshAnswers(P), { start: 'hcs', started: true, str: Object.fromEntries(DNAPS.map((d) => [d, true])) });
  const r0 = PIPE.recompute(P, { v: 2, A: A0, set: tl }, { stage: 'plan' });
  if (!o.hand) return r0;
  const A = cl(r0.A); A.spl = Object.assign({}, A.spl, { hc01: { joins: F12.map((f) => ({ a: { k: KU, f }, b: { k: KA, f }, st: 'planned' })), cut: [] } });
  if (o.cut) A.spl.hc05 = { joins: [], cut: F12.slice() };
  return PIPE.recompute(P, { v: 2, A, set: tl }, { stage: 'plan' });
}
const old = (m) => Object.assign({}, m, { noHandCarry: true }); /* the engine as it was (beta 7.61) */
const legsOn = (m, key) => { const c = SP.assign(m).cableInfo.find((x) => x.key === key); return c ? c.legs.reduce((a, l) => a.concat(l.fibers), []).sort((x, y) => x - y) : null; };
const odfRows = (d) => d.filter((x) => /^P\d+ → /.test(x));
/** A drawing's parts, its group names numbered by first use (each build counts its groups on from the last) */
const drawn = (m, view) => { const G = new Map(); return JSON.stringify(SP.build(m, [view]).sheets.map((s) => s.prims), (k, v) => (k === 'g' && typeof v === 'string' ? (G.has(v) || G.set(v, 'g' + G.size), G.get(v)) : v)); };

test('before any splice made by hand: the drawings are as they were (P1-12 SPARE → HC-01 (NOT SPLICED), the dummy NAPs straight spliced F1-12)', () => {
  const r = chain();
  assert.equal(r.model.spares.length, 0, 'no splice made by hand');
  const d = words(r.model, 'detailed');
  assert.ok(d.includes('P1-12 SPARE → HC-01 (NOT SPLICED)'), 'the ODF\'s row as before: ' + odfRows(d).join(' | '));
  assert.equal(dots(r.model), 4, 'each dummy NAP: F1-12 straight spliced (spare fibers, drawn as one line)'); assert.equal(words(r71(r.model), 'detailed').filter((x) => x === 'STRAIGHT SPLICING F1-12').length, 4, 'said over it in the rows of 7.71');
  for (const v of ['sld', 'detailed']) assert.ok(drawn(r.model, v) === drawn(old(r.model), v), v + ': the same as the engine before the fix');
});

test('F1-12 spliced by hand at the closure: the ODF keeps a row per port, the fibers go on through every dummy NAP to the existing closure', () => {
  const r = chain({ hand: true });
  assert.equal(r.model.spares.length, 1, 'the splice made by hand reaches the engine (model.spares)');
  const d = words(r.model, 'detailed'), s = words(r.model, 'sld');
  /* the ODF: P1 → EC-0099 (NOT SPLICED) … P12, where each fiber really ends */
  assert.deepEqual(odfRows(d), F12.map((p) => 'P' + p + ' → EC-0099 (NOT SPLICED)'), 'the ODF\'s port rows: ' + odfRows(d).join(' | '));
  assert.ok(d.includes('Terminated Ports: P1-12'), 'the terminated ports as before');
  /* every piece of the 12C carries F1-12 (as a leg's fibers), none starts cut */
  const pieces = SP.assign(r.model).cableInfo.filter((c) => /^hca~/.test(c.key)).map((c) => c.key);
  assert.equal(pieces.length, 5, 'the 12C in five pieces (HC-01, D01..D04, EC-0099)');
  for (const k of pieces) assert.deepEqual(legsOn(r.model, k), F12, k + ': F1-12 carried on');
  assert.deepEqual(legsOn(r.model, KU), F12, 'the 72C: F1-12');
  assert.equal(d.filter((x) => x === 'NO LINK USES IT').length, 0, 'no piece of the chain said unused');
  /* each dummy NAP: F1-12 through it, straight spliced (a splice dot each), still saying so */
  const P = SP.assign(r.model);
  for (const id of DNAPS) {
    const th = (P.thru.get(id) || []).filter((t) => t.str);
    assert.deepEqual([...new Set(th.reduce((a, t) => a.concat(t.a.f), []))].sort((x, y) => x - y), F12, id + ': F1-12 drawn through, straight spliced');
  }
  assert.equal(dots(r.model), 4 * 12, 'each dummy NAP still straight spliced, F1-12'); assert.equal(words(r71(r.model), 'detailed').filter((x) => x === 'STRAIGHT SPLICING F1-12').length, 4, 'said over it in the rows of 7.71');
  assert.ok(s.filter((x) => x === 'F1-12').length >= 6, 'the single line: F1-12 named along the chain: ' + s.filter((x) => /^F\d/.test(x)).join(' '));
  /* the engine as it was: the bug this guards against (no port rows, the pieces past the first dummy NAP unused) */
  const d0 = words(old(r.model), 'detailed');
  assert.equal(odfRows(d0).length, 0, 'before the fix: the ODF had no port rows');
  assert.ok(d0.filter((x) => x === 'NO LINK USES IT').length > 0, 'before the fix: the pieces past D01 said NO LINK USES IT');
});

test('a fiber cut by hand at a closure on the way stops the carry there: P1 → HC-05 (NOT SPLICED); past it, unused as before', () => {
  const r = chain({ mid: true, hand: true, cut: true });
  assert.deepEqual(r.model.cuts, [{ at: 'hc05', k: ['hca~hc04~hc05', 'hca~hc05~hc06'], f: F12 }], 'the cut reaches the engine (model.cuts)');
  const d = words(r.model, 'detailed');
  assert.deepEqual(odfRows(d), F12.map((p) => 'P' + p + ' → HC-05 (NOT SPLICED)'), 'the ODF\'s port rows end at HC-05: ' + odfRows(d).join(' | '));
  for (const k of ['hca~hc01~hc02', 'hca~hc02~hc04', 'hca~hc04~hc05']) assert.deepEqual(legsOn(r.model, k), F12, k + ': carried');
  for (const k of ['hca~hc05~hc06', 'hca~hc06~hc08', 'hca~hc08~hcx']) assert.deepEqual(legsOn(r.model, k), [], k + ': not carried past the cut');
  /* not cut there: it goes on through HC-05 (the same cable, uncut) to EC-0099 */
  const r2 = chain({ mid: true, hand: true });
  assert.equal(r2.model.cuts, undefined, 'nothing cut by hand: no model.cuts');
  assert.deepEqual(odfRows(words(r2.model, 'detailed')), F12.map((p) => 'P' + p + ' → EC-0099 (NOT SPLICED)'), 'uncut at HC-05: on to EC-0099');
  assert.deepEqual(legsOn(r2.model, 'hca~hc08~hcx'), F12, 'the last piece carried');
});
