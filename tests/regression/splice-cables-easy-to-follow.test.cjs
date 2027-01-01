/* What the owner saw (23 Dec 2026, the splicing PDF of a 10 km trunk as beta 7.70 laid it out, 7 A3 sheets): "Single Line diagram legends is a mess" and
   "Details splicing is a mess. i cannot see where the wires is going.. may be we could arrange it much better? modelling this must be close to perfect, meaning
   every details is accurate and in Good place": the single line's legend ran past the frame, its words over one another; sheets cut through points and words;
   on the detailed drawing the bundles crossed boxes and words between the rows, and nothing said where a cable went on after a sheet's edge.
   Found: 2026-12-23. Fixed in: Beta 7.71 / 2.45.72.
   The rule it guards (splice.js [E76], [E77], [E78]; pipe.js set.rows 2, set.sldRows 2: a splicing begun in 7.71, or one Arrange was pressed on):
   - Detailed: every cable can be followed by eye from one of its points to the other: straight along its row, down one turn to the next row, or to a lettered
     tag that stands exactly twice, the other one where its SEE SHEET says. Its name and length are written once by it. Nothing over anything; each box on one sheet.
   - Single line: each point, with its words, whole on one sheet; the rows whole; nothing over anything; equal fibers said once in the CONNECTIONS table.
   - Both legends: inside the frame, in columns that line up, no words over one another, and only what is on the drawing.
   - Kept with the work (@pin, @fold): the same drawing to the hundredth of a millimetre; a box moved by hand moves alone, its cables going round the others.
   Updated on purpose in Beta 7.74 / 2.45.75: rules 1 and 4 are held for the rows of 7.74 too (set.rows 3, splice-compact-rows-on-one-sheet), beside those of 7.71.
   Updated on purpose in Beta 7.76 / 2.45.77: check 6 holds its recordings without the correction of an LCP's further outputs, and a check of its own says what that correction adds.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/splice-cables-easy-to-follow.test.cjs */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const R = path.resolve(__dirname, '..', '..', 'app');
require(path.join(R, 'dxftpl.js')); require(path.join(R, 'modules/splice/splice.js')); require(path.join(R, 'modules/splice/ask.js')); const PIPE = require(path.join(R, 'modules/splice/pipe.js')); const AK = globalThis.Ask, SP = globalThis.Splice;
const T = require('../splice-trunk-fixture.cjs'), L = require('../splice-loop-fixture.cjs'), F = require('../splice-fixture.cjs');

const ans = (a, b, n) => (n ? { start: a, started: true, to: [].concat(b), toDone: true, count: n, countDone: true } : {});
const CASES = [
  ['the trunk, nothing answered yet', T.hostData(), {}, 3], ['the trunk, 4 fibers', T.hostData(), ans('tksite1', 'tksite2', 4), 4],
  ['a 60 pole loop', L.hostData(L.loop({ poles: 60 })), ans('lpsite1', 'lpsite2', 4), 2], ['100 poles with a branch', L.hostData(L.loop({ poles: 100, branch: true })), ans('lpsite1', 'lpsite2', 2), 4],
  ['a small project to two sites', F.hostData(), ans('d7pp20', ['d7site01', 'd7site02'], 6), 3], ['the same with 12 each, its rows nearly as tall as a sheet', F.hostData(), ans('d7pp20', ['d7site01', 'd7site02'], 12), 3],
];
/** Both drawings of a made-up project, as the page draws them (one canvas) and as they print. E: places kept. */
function draw(d, A0, E, rows) {
  const P = AK.fromApp(d), A = Object.assign(AK.freshAnswers(P), A0), r = PIPE.recompute(P, { v: 2, A, E: Object.assign({ sld: {}, det: {} }, E || {}), set: { tube: 'lowest', rows: rows || 2, sldRows: 2 } }, { stage: 'plan' }), of = (v) => { const m = SP.build(Object.assign({}, r.model, { modelSpace: true }), [v === 'det' ? 'detailed' : 'sld']), prims = m.sheets[0].prims; return { prims, boxes: SP.partBoxes(prims.filter((q) => q.part !== 'title')), fr: m.plan.mspace[v].frames.map((f) => f.r), pin: m.place[v], plan: m.plan }; };
  return { model: r.model, det: of('det'), sld: of('sld') };
}
const memo = new Map(), of = (i, rows) => { const k = i + '|' + (rows || 2); if (!memo.has(k)) memo.set(k, draw(CASES[i][1], CASES[i][2], null, rows)); return memo.get(k); };
const inside = (b, r, t) => b[0] >= r.x0 - t && b[2] <= r.x1 + t && b[1] >= r.y0 - t && b[3] <= r.y1 + t, touches = (b, r) => b[0] < r.x1 - 0.5 && b[2] > r.x0 + 0.5 && b[1] < r.y1 - 0.5 && b[3] > r.y0 + 0.5;
const syms = (q) => [...q.boxes].filter(([k]) => /^sym:/.test(k)).map(([k, e]) => [k, e.box]);
const over = (q) => SP.clashes(q.prims.filter((p) => p.part && !/^(conn|title|legend|frm:)/.test(p.part)), true).filter((c) => c.a.t === 2 || c.b.t === 2).map((c) => [c.a.p, c.b.p]).filter(([a, b]) => a.part !== b.part).map(([a, b]) => `${a.part} ${a.s || ''} × ${b.part} ${b.s || ''}`);
const dist = (p, b) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));

/** Each cable of the detailed drawing as the eye follows it: its lines joined where they touch; what each joined piece reaches: its points, its lettered tags. */
function follow(q) {
  const s = q.pin.s, S = syms(q), by = new Map(); q.prims.forEach((p) => { const m = /^cab:(.+)$/.exec(p.part || '') || /^fib:(.+)\|\d+$/.exec(p.part || ''); if (!m) return; if (!by.has(m[1])) by.set(m[1], { ln: [], tag: [], tx: [] }); const c = by.get(m[1]); if (p.k === 'tx') { if (/^[A-Z]{1,2}$/.test(p.s) && p.bold) c.tag.push([p.s, p.p]); else c.tx.push(p); } else if (p.k === 'pl' && p.pts && !p.ov && !p.ldr && !p.close) c.ln.push(p.pts); });
  const on = (u, l) => l.some((b, i) => { if (!i) return false; const a = l[i - 1], L2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = Math.max(0, Math.min(1, ((u[0] - a[0]) * (b[0] - a[0]) + (u[1] - a[1]) * (b[1] - a[1])) / L2)); return Math.hypot(u[0] - a[0] - t * (b[0] - a[0]), u[1] - a[1] - t * (b[1] - a[1])) < 0.06 * s; });
  return [...by].map(([key, c]) => { const g = c.ln.map((_, i) => i), top = (i) => (g[i] === i ? i : (g[i] = top(g[i]))), ends = c.ln.map((l) => [l[0], l[l.length - 1]]);
    ends.forEach((a, i) => ends.forEach((b, j) => { if (j > i && (a.some((u) => on(u, c.ln[j])) || b.some((u) => on(u, c.ln[i])))) g[top(j)] = top(i); }));
    const pc = new Map(); ends.forEach((e, i) => { const k = top(i); if (!pc.has(k)) pc.set(k, new Set()); const o = pc.get(k); e.forEach((pt) => { S.forEach(([id, b]) => { if (dist(pt, b) < 4.6 * s) o.add(id); }); c.tag.forEach(([t, at]) => { if (Math.hypot(pt[0] - at[0], pt[1] - at[1]) < 3 * s) o.add('#' + t); }); }); });
    return { key, pieces: [...pc.values()].map((o) => [...o].sort()), tags: c.tag.map((t) => t[0]), at: c.tag, tx: c.tx }; });
}

CASES.forEach(([what, , , most], i) => {
  for (const rows of [2, 3]) test(`1. detailed (rows of ${rows === 2 ? '7.71' : '7.74'}), ${what}: every cable can be followed from point to point; nothing over anything; each box on one sheet`, () => {
    const q = of(i, rows).det; assert.ok(q.fr.length <= most, `${q.fr.length} sheets`); assert.equal(q.plan.detClash, 0, JSON.stringify(q.plan.detClashOf)); assert.deepEqual(over(q), [], 'no words over anything'); assert.ok(q.plan.detMinH * q.pin.s >= 1.39, 'the smallest words');
    for (const [k, b] of syms(q)) assert.equal(q.fr.filter((r) => touches(b, r)).length, 1, `${k} on one sheet`);
    const home = (b) => q.fr.findIndex((r) => touches(b, r)), C = follow(q), seen = {}; assert.ok(C.length >= 3); for (const c of C) {
      for (const p of c.pieces) assert.ok(p.length >= 2 && p.some((x) => x[0] !== '#'), `${c.key}: a line that goes nowhere: ${p}`);
      const pts = new Set(c.pieces.flat().filter((x) => x[0] !== '#')); assert.ok(pts.size >= 2, `${c.key}: both its points: ${[...pts]}`); c.tags.forEach((t) => { (seen[t] = seen[t] || []).push(c.key); });
      for (const p of c.pieces) for (const t of p.filter((x) => x[0] === '#')) { const near = c.at.filter((x) => '#' + x[0] === t).map((x) => home([x[1][0] - 1, x[1][1] - 1, x[1][0] + 1, x[1][1] + 1])), sy = p.filter((x) => x[0] !== '#').map((k) => home(q.boxes.get(k).box)); assert.ok(sy.every((n) => near.includes(n)), `${c.key} ${t}: its tag on its point's own sheet: ${near} / ${sy}`); }
      if (!c.tags.length) c.pieces.forEach((p) => assert.ok(p.filter((x) => x[0] !== '#').length >= 2, `${c.key}: without a tag, drawn all the way: ${p}`)); }
    for (const t of Object.keys(seen)) assert.ok(seen[t].length === 2 && seen[t][0] === seen[t][1], `tag ${t}: ${seen[t]}`);
  });

  test(`2. single line, ${what}: each point and its words whole on one sheet, nothing over anything; both legends inside the frame, in line, only what is drawn`, () => {
    const D = of(i), q = D.sld; assert.deepEqual(over(q), []); for (const [k, e] of q.boxes) { if (!/^(sym|lbl):/.test(k)) continue; const n = q.fr.filter((r) => touches(e.box, r)).length; assert.equal(n, 1, `${k} on ${n} sheets`); }
    const pr = SP.build(D.model, ['sld', 'detailed']); let seen = 0; pr.sheets.forEach((sh, j) => { const G = sh.prims.filter((p) => p.part === 'legend' && p.k === 'tx'); if (!G.length) return; seen++; const W = G.filter((p) => p.h >= 2).map((p) => { const w = SP.textW(String(p.s), p.h, p.bold); return { s: String(p.s), x: p.al === 'c' ? p.p[0] - w / 2 : p.p[0], w, y: p.p[1], h: p.h, lay: p.lay }; });
      const Z = W.filter((t) => t.h === 2 && t.lay === 'LEGEND'), Y = [...new Set(Z.map((t) => t.y.toFixed(1)))], X = [...new Set(Z.map((t) => t.x.toFixed(1)))]; for (const t of W) assert.ok(t.x >= 10 && t.x + t.w <= 410 && t.y >= 52 && t.y <= 273, `sheet ${j + 1}: ${t.s} at ${t.x}, ${t.y}`);
      assert.ok(Z.length > 3 && Y.length * X.length < Z.length + Y.length, `in rows and columns: ${Z.length} in ${X.length} × ${Y.length}`); for (const a of W) for (const b of W) if (a !== b && Math.abs(a.y - b.y) < a.h * 0.9) assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x, `${a.s} over ${b.s}`); }); assert.equal(seen, 2, 'one for each drawing');
  });
});

test('3. as printed: a tag\'s SEE SHEET is where the same letter stands', () => {
  let n = 0; for (const i of [0, 1, 3]) { const { model } = of(i), S = SP.build(model, ['sld', 'detailed']).sheets.map((s) => s.prims.filter((p) => p.k === 'tx' && /^cab:/.test(p.part || ''))); S.forEach((tx, j) => tx.forEach((p) => { const m = /^SEE SHEET (\d+)$/.exec(p.s); if (!m) return; n++; const let1 = tx.filter((q) => q.part === p.part && /^[A-Z]{1,2}$/.test(q.s)).map((q) => q.s); assert.ok(let1.length, `${p.part}: a letter on sheet ${j + 1}`); assert.ok(let1.some((t) => S[+m[1] - 1].some((q) => q.part === p.part && q.s === t)), `${p.part} ${let1} on sheet ${j + 1}: ${p.s}`); })); }
  assert.ok(n >= 4, `${n} tags`);
});

for (const rows of [2, 3]) test('4. ' + (rows === 2 ? '' : '(rows of 7.74) ') + 'kept with the work: the same to the hundredth of a millimetre; a box moved by hand moves alone, and a NAP put in after that is drawn clear of it', () => {
  const D = of(2, rows), E = { det: { '@pin': { s: D.det.pin.s, px: D.det.pin.px, py: D.det.pin.py }, '@fold': JSON.parse(JSON.stringify(D.det.plan.detFold)) }, sld: { '@pin': { s: D.sld.pin.s, px: D.sld.pin.px, py: D.sld.pin.py } } }, was = new Map(syms(D.det)), A = CASES[2][2], far = (q, w) => syms(q).filter(([k, b]) => w.has(k) && b.some((v, i) => Math.abs(v - w.get(k)[i]) > 0.01)).map((x) => x[0]);
  const same = draw(CASES[2][1], A, E, rows); assert.deepEqual(far(same.det, was), []); assert.deepEqual(far(same.sld, new Map(syms(D.sld))), []); assert.deepEqual(same.det.fr, D.det.fr, 'its sheets too');
  const key = [...was.keys()].filter((k) => /nap/.test(k))[3], E1 = Object.assign({}, E, { det: Object.assign({}, E.det, { [key]: { dx: 0, dy: -12 } }) }), m = draw(CASES[2][1], A, E1, rows); assert.deepEqual(far(m.det, was), [key]); assert.equal(m.det.plan.detClash, 0);
  const b = L.loop({ poles: 60 }), r = b.recs.find((x) => x.id === 'lpp030'); r.nap = true; r.napId = 'NAP-9777'; Object.assign(r.boq, { napType: 'NAP 1x8', napSt: 'New' }); const a = draw(L.hostData(b), A, E1, rows); assert.equal(a.det.plan.detClash, 0, JSON.stringify(a.det.plan.detClashOf)); assert.ok(a.det.boxes.has('sym:lpp030~nap')); for (const c of follow(a.det)) assert.ok(new Set(c.pieces.flat().filter((x) => x[0] !== '#')).size >= 2, c.key);
});

test('5. what the legends and the CONNECTIONS table say: only what is drawn; fibers alike on every cable said once', () => {
  const say = (i) => SP.build(of(i).model, ['sld', 'detailed']).sheets.map((s) => s.prims.filter((p) => p.k === 'tx' && p.part === 'legend' && p.h === 2 && p.lay === 'LEGEND').map((p) => p.s)).filter((x) => x.length), conn = (i) => SP.build(of(i).model, ['sld']).sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx' && p.part === 'conn').map((p) => p.s));
  assert.deepEqual(say(5), [['PROPOSED CLOSURE', 'EXISTING CLOSURE', 'NEW FOC', 'EXISTING FOC', 'EXISTING ODF', 'PROPOSED DUMMY NAP'], ['ONE CABLE: ITS FIBERS SIDE BY SIDE', 'THE SAME CABLE, DRAWN AS ONE LINE', 'CABLE GOES ON AT THE SAME LETTER', 'WORKING FIBER (PROPOSED)', 'EXISTING SPARE FIBERS', 'NEW SPLICE', 'PROPOSED CLOSURE', 'EXISTING CLOSURE', 'EXISTING ODF', 'DUMMY NAP (SMALL CELL)']]);
  assert.deepEqual(say(0), [['PROPOSED CLOSURE', 'EXISTING CLOSURE', 'NEW FOC', 'NEW ODF', 'EXISTING ODF', 'PROPOSED DUMMY NAP', 'PROPOSED NAP 1X8', 'PROPOSED NAP 1X16', 'PROPOSED NAP CHANGED TO 1:16', 'EXISTING LCP 1X4'], ['ONE CABLE: ITS FIBERS SIDE BY SIDE', 'THE SAME CABLE, DRAWN AS ONE LINE', 'CABLE GOES ON AT THE SAME LETTER', 'NEW CABLE, SPARE FIBERS (PROPOSED)', 'NEW SPLICE', 'FIBERS NOT SPLICED: THEY END HERE', 'FIBERS NOT CUT AT A NAP BOX', 'PROPOSED CLOSURE', 'EXISTING CLOSURE', 'NEW ODF', 'EXISTING ODF', 'PROPOSED NAP BOX', 'EXISTING NAP BOX', 'DUMMY NAP (SMALL CELL)', 'SPLITTER, NO INPUT FIBER YET']], 'nothing answered: no working fiber on it, none in its legend');
  assert.deepEqual(conn(5).filter((t) => /F1/.test(t)), ['12F · F1-12 (4 CABLES)', '12F · F13-24 > F13-24 > F1-12']);
});

/* (the owner: "Nothing you already have moves by itself") what beta 7.70 drew of the four projects answered, kept as it kept them (rows none or true, nothing said of the single line): every item but the
   legend and the title block, to the hundredth of a millimetre. Taken from beta 7.70 itself; a change here means that drawings already made would change without Arrange */
const WAS = { 'the trunk, 4 fibers': ['f434138ac337', '1f40700f4bc6'], 'a 60 pole loop': ['aff1d2996560', 'e6eb5fffeed9'], '100 poles with a branch': ['99b1f439bb56', '134b81820ae5'], 'the same with 12 each, its rows nearly as tall as a sheet': ['2ff7dfd68508', '1644aa4f1e25'] };
/* (beta 7.76, changed on purpose) an LCP 1:4 that feeds two NAPs or more has an output for each of them now (splice-lcp-gives-each-nap-its-output); beta 7.70 left the further ones blank. So the recordings
   are held without that one correction (set.outs1, as the guard of CORE and ACCESS does), and what the correction adds to a kept drawing is checked by itself: the outputs' lines and words, nothing moved. */
const kept70 = (name, set) => { const [, d, A0] = CASES.find((c) => c[0] === name), P = AK.fromApp(d), A = Object.assign(AK.freshAnswers(P), A0), r = PIPE.recompute(P, { v: 2, A, E: { sld: {}, det: {} }, set: Object.assign({ tube: 'lowest' }, set) }, { stage: 'plan' }); return SP.build(r.model, ['sld', 'detailed']).sheets.map((sh) => sh.prims.filter((p) => !/^(legend|title)$/.test(p.part || '')).map((p) => Object.assign({}, p, { g: 0 }))); };
const cent = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 + 0 : v));
test('6. kept by beta 7.70: drawn as it was, to the hundredth of a millimetre, until Arrange', () => {
  const md5 = (x) => require('node:crypto').createHash('md5').update(x).digest('hex').slice(0, 12), got = {};
  Object.keys(WAS).forEach((name) => { got[name] = [{}, { rows: true }].map((o) => md5(cent(kept70(name, Object.assign({ outs1: true }, o))))); });
  assert.deepEqual(got, WAS);
});
test('6. what the LCP\'s further outputs add to a drawing kept by beta 7.70: their lines and words; nothing moves, nothing goes', () => {
  const bare = (p) => { const { pt, part, lnk, ...q } = p; return cent(q); }, say = {};
  Object.keys(WAS).forEach((name) => [{}, { rows: true }].forEach((o) => {
    const A = kept70(name, Object.assign({ outs1: true }, o)), B = kept70(name, o); assert.equal(A.length, B.length, `${name}: as many sheets`);
    A.forEach((was, k) => { const left = new Map(), lost = []; B[k].forEach((p) => { const t = bare(p); left.set(t, (left.get(t) || 0) + 1); }); was.forEach((p) => { const t = bare(p), n = left.get(t) || 0; if (n > 1) left.set(t, n - 1); else if (n) left.delete(t); else lost.push(JSON.parse(t)); });
      const more = [...left.keys()].map((t) => JSON.parse(t)), named = more.filter((p) => p.k === 'tx'); assert.equal(lost.length, named.length, `${name}, sheet ${k + 1}: ${cent(lost.slice(0, 2))}`);
      lost.forEach((p) => { const q = named.find((x) => cent(x.p) === cent(p.p)); assert.ok(q && /^ S\d+ OUT \d+$/.test(q.s.slice(p.s.length)) && q.s.startsWith(p.s), `${name}: ${p.s}`); assert.equal(cent({ ...q, s: '' }), cent({ ...p, s: '' }), 'the same place and size'); (say[name] = say[name] || new Set()).add(q.s); });
      more.filter((p) => p.k !== 'tx').forEach((p) => assert.equal(p.lay, 'SPLITTER', cent(p))); });
  }));
  assert.deepEqual(Object.keys(say), ['100 poles with a branch']); assert.deepEqual([...say['100 poles with a branch']].sort(), ['NAP-9004 S1 OUT 2', 'NAP-9004 S1 OUT 3', 'NAP-9010 S1 OUT 2']);
});
