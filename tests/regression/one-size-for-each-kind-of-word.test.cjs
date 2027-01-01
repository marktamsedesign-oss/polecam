/* What the owner asked (24 Dec 2026, testing beta 7.75): "similar elements or text labels must have a similar size on first creation of drawing. this is all
   true for CEF and splicings": on the ODN single line a cable's name was 1.46, 1.90 or 2.40 mm, a fiber's number 1.25 to 1.90 mm; on a CEF plan a name with little
   room was made smaller than those beside it (2.16, 1.97, 1.79 mm; a row of its table 1.43 mm beside 1.80).
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule it guards, on a drawing just made:
   - words that differ only in their numbers (L901_N01 and L902_N03, 40m and 1,250m, FEEDER 1_72C and SUB-FEEDER 2_12F) are in one size on one drawing: the ODN single line
     and detailed drawing of both versions (modules/odn/spldraw.js alike), CORE and ACCESS (modules/splice/splice.js), the isometric and the top view of a CEF plan;
   - ODN: a branch's name on two lines keeps its number with its word;
   - a CEF plan begun from here on (site.txt1: modules/cef/ui.js start) has its names in one size, one with no room there gets an arrow; a plan made before keeps its look.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/one-size-for-each-kind-of-word.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), vm = require('node:vm');
const R = path.resolve(__dirname, '..', '..', 'app'), V1 = require('./_odnv1.cjs'), V2 = require('./_odnspl.cjs'), CEF = require('./_cef.cjs');

/** The kinds of words that stand in more than one size: words that differ only in their numbers are one kind (kind(p): a name for it, null for a word that is not looked at). */
function mixed(prims, kind) {
  const by = new Map(); let n = 0; prims.filter((p) => p.k === 'tx' && String(p.s).trim()).forEach((p) => { const k = kind(p); if (k == null) return; n++; if (!by.has(k)) by.set(k, new Map()); const m = by.get(k), h = p.h.toFixed(2); if (!m.has(h)) m.set(h, p.s); });
  assert.ok(n > 10, 'words to look at'); return [...by].filter(([, m]) => m.size > 1).map(([k, m]) => `${k}: ${[...m].map(([h, s]) => `${s} ${h}`).join(', ')}`);
}
const same = (s) => String(s).replace(/[\d.,]*\d/g, '#');

/* ---------- ODN ---------- */
const LN = { V1: { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x8', nap2St: 'New' } }, V2: { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } } };
const NP = { V1: { nap: true, boq: { napType: 'NAP 1x8', napSt: 'New' } }, V2: { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } } };
/** A made-up network of legs and branches (the same for the same seed). */
function town(seed, V) {
  let s = seed; const R1 = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (n) => Math.floor(R1() * n), pts = [], runs = [], at = []; let id = 0, fid = 0, lc = 0;
  const add = (x, y, k) => { const i = `q${++id}`; pts.push([i, x, y, k]); return i; }, run = (p) => { fid += 1; runs.push({ fid: `y${fid}`, n: 10 + fid, size: 12, ex: false, cid: '', path: p }); };
  for (let g = 0; g < 1 + pick(2); g++) { const y = 300 + g * 400, p = [g ? 'f4' : 'f2']; for (let i = 0; i < 2 + (seed % 5); i++) { const k = i === 0 || (R1() < 0.35 && lc < 8) ? LN[V] : NP[V]; if (k === LN[V]) lc++; const q = add(60 + i * 60, y, k); p.push(q); at.push([q, 60 + i * 60, y]); } run(p); }
  for (let b = 0; b < 1 + pick(3); b++) { const [q, x, y] = at[pick(at.length)], p = [q]; for (let i = 0; i < 1 + pick(4); i++) p.push(add(x + 20 + i * 50, y + 40 + b * 40, i === 0 && R1() < 0.7 ? LN[V] : NP[V])); run(p); }
  return { no: V === 'V1' ? ['r2', 'r3', 'r4', 'r5'] : ['r2', 'r4'], pts, runs };
}
/** A word's kind on an ODN drawing: what it is and where it stands (in the ODF's box, in an LCP's or a NAP's box, or beside a cable); the title, the legend and table and the letters of a sign are not looked at. */
const odnKind = (p) => { const w = same(p.s), at = /^(lcp|nap|pt|clo)/.exec(p.ref || p.part || ''); if (/^(TITLE|TABLE|SPLITTER)$/.test(p.lay) || p.rot || w.length < 2 || /^L\d$/.test(p.s) || p.h >= 3) return null;
  if (/^((MAIN |SUB-)?FEEDER|BRANCH)\b/.test(w) && !/·|:/.test(w)) return 'a cable\'s name'; if (w === '#m') return 'a length'; return [w, p.lay, p.bold ? 'bold' : '', at ? at[1] : ''].join('|'); };
for (const [V, H] of [['V1', V1], ['V2', V2]]) test(`ODN Version ${V[1]}: each kind of word in one size, on the single line and the detailed drawing, of 41 networks`, () => {
  for (const [name, G] of [['the usual one', null], ...Array.from({ length: 40 }, (_, i) => [`network ${i + 1}`, town(101 + i * 7919, V)])]) for (const view of ['sld', 'detailed']) {
    const P = H.draw(G, [view]).sheets.flatMap((s) => s.prims); assert.deepEqual(mixed(P, odnKind), [], `${name}, ${view}`);
    assert.deepEqual(P.filter((p) => p.k === 'tx' && /^(BRANCH|FEEDER)$/.test(p.s)).map((p) => p.s), [], `${name}, ${view}: a name's number stays with its word`);
  }
});

/* ---------- CORE and ACCESS ---------- */
test('CORE and ACCESS: words that differ only in their numbers in one size, on the single line and the detailed drawing', () => {
  require(path.join(R, 'dxftpl.js')); require(path.join(R, 'modules/splice/splice.js')); require(path.join(R, 'modules/splice/ask.js')); const PIPE = require(path.join(R, 'modules/splice/pipe.js')), AK = globalThis.Ask, SP = globalThis.Splice;
  const T = require('../splice-trunk-fixture.cjs'), L = require('../splice-loop-fixture.cjs'), F = require('../splice-fixture.cjs'), ans = (a, b, n) => ({ start: a, started: true, to: [].concat(b), toDone: true, count: n, countDone: true });
  for (const [name, d, A0] of [['a trunk, nothing answered', T.hostData(), {}], ['a trunk, 4 fibers', T.hostData(), ans('tksite1', 'tksite2', 4)], ['a 60 pole loop', L.hostData(L.loop({ poles: 60 })), ans('lpsite1', 'lpsite2', 4)], ['two sites, 12 fibers', F.hostData(), ans('d7pp20', ['d7site01', 'd7site02'], 12)]]) {
    const P = AK.fromApp(d), r = PIPE.recompute(P, { v: 2, A: Object.assign(AK.freshAnswers(P), A0), E: { sld: {}, det: {} }, set: { stage: 'plan', tube: 'lowest', rows: 3, sldRows: 2, ports: 1 } }, { stage: 'plan' }), S = SP.build(r.model, ['sld', 'detailed']).sheets;
    for (const one of [true, false]) { const Q = S.filter((s) => /SINGLE/.test(s.head) === one).flatMap((s) => s.prims).filter((p) => !/^(title|legend|conn|frm)/.test(p.part || '')); assert.deepEqual(mixed(Q, (p) => { const w = same(p.s); return w.length < 3 || /^F#|, #|^(FROM|TO|VIA|FIBERS)$/.test(w) || /^P#/.test(w) /* (a port's words at the port in an ODF, and in the list of words under it: two kinds) */ ? null : w; }), [], `${name}, ${one ? 'single line' : 'detailed'}`); }
  }
});

/* ---------- CEF plan ---------- */
const cefSheets = (more) => JSON.parse(vm.runInContext(`JSON.stringify(buildSheets((() => { const S = sampleSite(); ${more} return S; })(), {}))`, CEF.engine()));
/** The names of the isometric and the top view: the sheet's title block, its table, the site's name, its two sizes and the north arrow are not looked at. */
const cefNames = (s) => s.prims.filter((p) => p.k === 'tx' && !p.b && p.p[0] < 318 && p.p[1] > 34 && !/^[\d.]+ m$/.test(p.s));
test('A new CEF plan: every name on the isometric and the top view in one size; one with no room gets an arrow, not smaller letters', () => {
  for (const [name, more] of [['the sample', ''], ['seen from the other side', 'S.iso = 1;'], ['a smaller site', 'S.site.L = 18; S.site.W = 15;'], ['closer', "S.site.vz = { iso: { n: 'fill' }, top: { n: 'fill' } };"]]) {
    const L = cefSheets(`S.site.txt1 = 1; ${more}`), V = L.filter((s) => /ISOMETRIC|TOP VIEW/.test(s.name)); assert.equal(V.length, 2);
    for (const s of V) { const N = cefNames(s), h = [...new Set(N.map((p) => p.h.toFixed(2)))]; assert.ok(N.length > 12, `${name}, ${s.name}: its names`); assert.deepEqual(h, ['2.16'], `${name}, ${s.name}`); }
    const row = V[0].prims.filter((p) => p.k === 'tx' && /^(OPEN TRENCH CONDUIT|\(1\.5m DEEP\)|RISER POLE \(EXISTING\)|CLOSURE)$/.test(p.s) && p.p[0] > 318).map((p) => p.h.toFixed(2)); assert.ok(row.length >= 3 && new Set(row).size === 1, `${name}: the table's words in one size: ${row}`);
  }
});
test('A CEF plan made before keeps its look: a name with little room made smaller, as it was', () => {
  const s = cefSheets('').find((q) => q.name === 'ISOMETRIC'), h = [...new Set(cefNames(s).map((p) => p.h.toFixed(2)))].sort(); assert.deepEqual(h, ['1.79', '2.16']);
});
