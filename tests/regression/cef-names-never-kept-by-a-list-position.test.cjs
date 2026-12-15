/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, CEF catch-all: no edit kept by a list position; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in a CEF plan, a gate's name retyped, a run's length hidden or moved, or a porthole's name changed went to another gate, length or
   porthole when one was added before it: those names were kept by their place in a list ('gateS1', 'lenr<run>_1', 'port<cabin>_1').
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, the catch-all: no saved edit kept by a list position).
   Run: node --test tests/regression/cef-names-never-kept-by-a-list-position.test.cjs
   Every name the isometric, the top view and the sheets draw is kept by ids: an item's, a gate's, a point's of a cable or of a run, a porthole's (or it
   is one of a kind: the site label, the note, the closure, the fibers). Fails if a new name is made from a place in a list. The one number allowed:
   '_1' after a cable leg's length, its second piece (a leg's pieces have no id of their own; the leg is known by its point's id). The plan is the
   engine's made-up one, with two gates on one side, a cabin with two portholes and dimensioned runs. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_cef.cjs');

const E = H.engine();
/** the made-up plan: names of gates, portholes and run lengths shown; a second gate on the bottom side; a cabin whose inside has two portholes */
function plan() {
  const sk = H.named(E);
  sk.site.names = Object.assign({}, sk.site.names, { gate: 1, port: 1, dim: 1, ladder: 1, cabin: 1 });
  sk.gates.push({ side: 'S', off: 3, w: 1 });
  for (const r of sk.runs) if (r.kind === 'trench' || r.kind === 'conduit') r.st = 'P';
  sk.runs.push({ id: 'erun001', kind: 'conduit', st: 'P', pts: [[20, 2], [24, 2], [24, 6.5]] });      /* a conduit of two pieces, their lengths shown */
  sk.els.push({ id: 'ecab001', t: 'cabin', x: 5, y: 12, w: 3, d: 2.4, h: 2.8, rot: 0, inside: { els: [{ id: 'eprt001', t: 'port', x: 3, y: 0.6, z: 2.2 }, { id: 'eprt002', t: 'port', x: 3, y: 1.6, z: 2.2 }], runs: [], gates: [], route: { ae: { pts: [] }, ug: { pts: [], legs: [] } } } });
  return sk;
}
/* in the engine: the plan's ids given (as the editor gives them when a plan is opened), then what each view draws */
const LOOK = `const look = (S) => { const a = buildIso(S, { th: 0.5 }), b = buildTop(S, { th: 0.3, labels: true, dims: true });
  const tx = (P) => P.filter((p) => p.k === 'tx').map((p) => p.s);
  return { keys: [...new Set(a.labs.map((q) => q.key).concat((b.labs || []).map((q) => q.key)))], texts: tx(a.prims.concat(b.prims)), isoKeys: a.labs.map((q) => q.key), isoTexts: tx(a.prims), topTexts: tx(b.prims) }; };`;
const ONE = /^(tid|note|clo|ae|ug)(~[A-Za-z0-9_-]+)?$/;      /* one of a kind (with its cable's id) */
const PLACE = /^(gate[SNEW]\d+|(lenr|port).+_\d+|loopb?\d+|len(ae|ug)\d+|riser\d+|ugd\d+|padx\d+|exit\d+)(~.*)?$/;      /* the forms of before */

test('every name drawn is kept by ids, never by a place in a list (gates, run lengths, portholes, loops, legs, risers)', () => {
  const r = H.run(E, `(() => { ${LOOK} const S = ARG; ptIds(S); const L = look(S), ids = [];
    for (const e of S.els) { ids.push(e.id); if (e.inside) for (const q of e.inside.els || []) ids.push(q.id); }
    for (const q of S.runs) ids.push(q.id, ...(q.pi || [])); for (const g of S.gates) ids.push(g.id);
    for (const C of cables(S)) for (const f of ['ae', 'ug']) for (const p of C[f].pts) ids.push(p.id);
    return { keys: L.keys, isoKeys: L.isoKeys, ids }; })()`, plan());
  for (const f of ['gate.', 'lenr.', 'port.ecab001.', 'loop.', 'lenug.', 'riser.']) assert.ok(r.keys.some((k) => k.startsWith(f)), `the plan draws a name of the kind ${f}`);
  for (const k of ['port.ecab001.eprt001', 'port.ecab001.eprt002']) assert.ok(r.isoKeys.includes(k), `the isometric names the porthole ${k}`);
  const ids = new Set(r.ids.filter(Boolean)), whole = (k) => k.split(/[^A-Za-z0-9]+/).some((w) => ids.has(w));
  for (const k of r.keys) {
    assert.ok(!PLACE.test(k), `${k}: kept by a place in a list`);
    if (ONE.test(k)) continue;
    if (/^(dep|gl|ped|enc|in)(.+)$/.test(k) && ids.has(k.replace(/^(dep|gl|ped|enc|in)/, ''))) continue;      /* (an item's own name of a kind: its id after the kind's letters) */
    assert.ok(whole(k), `${k}: holds the id of what it names, as a whole word`);
    const bare = k.replace(/^(len(?:ae|ug)\..*?)_\d+$/, '$1');      /* (a leg's second piece: allowed, see above) */
    assert.ok(!bare.split(/[^A-Za-z0-9]+/).some((w) => /^\d+$/.test(w)), `${k}: no number of a place`);
  }
});

test('a gate, a run\'s length and a porthole keep their edits when one is added before them', () => {
  const r = H.run(E, `(() => { ${LOOK} const S = ARG; ptIds(S);
    const sd = sideSpans(S, 'S').gates, gB = sd[1][2], tr = S.runs.find((q) => q.id === 'erun001'), lk = lenrKey(tr, 1), cab = S.els.find((e) => e.id === 'ecab001');
    S.lab = Object.assign({}, S.lab, { ['gate.' + gB]: { t: 'ZQ GATE B' }, [lk]: { t: 'ZQ LEN' }, ['port.ecab001.eprt002']: { t: 'ZQ PORT 2' } });
    const len0 = Math.hypot(tr.pts[2][0] - tr.pts[1][0], tr.pts[2][1] - tr.pts[1][1]);
    S.gates.push({ side: 'S', off: 0.5, w: 1 });                                  /* a gate added before both */
    tr.pts.splice(1, 0, [(tr.pts[0][0] + tr.pts[1][0]) / 2, (tr.pts[0][1] + tr.pts[1][1]) / 2]);     /* a point added in the conduit's first piece */
    cab.inside.els.unshift({ id: 'eprt003', t: 'port', x: 0, y: 1.2, z: 2.2 });     /* a porthole added first */
    ptIds(S); const L = look(S), sd2 = sideSpans(S, 'S').gates;
    return { keys: L.keys, texts: L.texts, isoTexts: L.isoTexts, topTexts: L.topTexts, gB, gB2: sd2[2][2], lk, lk2: lenrKey(tr, 2), lab: Object.keys(S.lab), pi: tr.pi, len0, len2: Math.hypot(tr.pts[3][0] - tr.pts[2][0], tr.pts[3][1] - tr.pts[2][1]) }; })()`, plan());
  assert.equal(r.gB2, r.gB, 'the gate that was second is third now, with its id');
  assert.equal(r.lk2, r.lk, 'the piece that was second is third now: its key is the same');
  assert.ok(Math.abs(r.len2 - r.len0) < 1e-9);
  assert.equal(r.pi.length, new Set(r.pi).size, 'the point added has an id of its own');
  for (const k of ['gate.' + r.gB, r.lk, 'port.ecab001.eprt002']) assert.ok(r.keys.includes(k), `${k} is still drawn`);
  for (const t of ['ZQ GATE B', 'ZQ PORT 2']) assert.equal(r.texts.filter((s) => s === t).length >= 1, true, `${t} still drawn`);
  assert.ok(r.isoTexts.includes('ZQ PORT 2') && r.topTexts.includes('ZQ PORT 2'), 'the porthole\'s name in the isometric and in the top view');
  assert.ok(!r.keys.some((k) => PLACE.test(k)), 'no name by a place');
});

test('the names of a plan of before (gateS1, lenr<run>_1, port<cabin>_1, a cabin door\'s gateS0) are moved once to their ids', () => {
  const sk = plan(), tr = sk.runs.find((q) => q.id === 'erun001');
  sk.lab = Object.assign({}, sk.lab, { gateS1: { t: 'ZQ GATE B' }, ['lenr' + tr.id + '_1']: { off: 1 }, portecab001_1: { t: 'ZQ PORT 2' } });
  sk.els.find((e) => e.id === 'ecab001').inside = Object.assign(sk.els.find((e) => e.id === 'ecab001').inside, { site: { L: 3, W: 2.4, kind: 'room' }, gates: [{ side: 'S', off: 1, w: 0.9 }], lab: { gateS0: { t: 'ZQ DOOR' } } });
  const r = H.run(E, `(() => { ${LOOK} const S = ARG; ptIds(S); const n = labMigrate(S), again = labMigrate(S), L = look(S), tr = S.runs.find((q) => q.id === 'erun001');
    return { n, again, lab: Object.keys(S.lab), inLab: Object.keys(S.els.find((e) => e.id === 'ecab001').inside.lab), door: S.els.find((e) => e.id === 'ecab001').inside.gates[0].id,
      gB: sideSpans(S, 'S').gates[1][2], lk: lenrKey(tr, 1), keys: L.keys, texts: L.texts }; })()`, sk);
  assert.equal(r.n, 4, 'four names moved'); assert.equal(r.again, 0, 'once');
  for (const k of ['gate.' + r.gB, r.lk, 'port.ecab001.eprt002']) assert.ok(r.lab.includes(k), `${k} kept: ${r.lab.join(', ')}`);
  assert.ok(!r.lab.some((k) => PLACE.test(k)), `nothing kept by a place: ${r.lab.join(', ')}`);
  assert.deepEqual(r.inLab, ['gate.' + r.door], 'the cabin door\'s name too');
  assert.ok(!r.keys.includes(r.lk), 'the hidden length stays hidden');
  for (const t of ['ZQ GATE B', 'ZQ PORT 2']) assert.ok(r.texts.includes(t), `${t} drawn`);
});
