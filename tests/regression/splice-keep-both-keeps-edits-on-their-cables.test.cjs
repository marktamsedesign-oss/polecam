/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a shared project opened beside one of the same name (Keep both) gets new record ids, and the app swaps them in every
     text and key. A cable piece of the splicing details is named by its RUN and its two ends in sorted order (<fid>~<a>~<b>); the new ids
     do not sort as the old ones did, so in the copy most pieces were named the other way round: the edits made by hand on the drawings
     (a cable's line, its words, its length, a fiber, a splice) and the fibers an export locked were lost or drawn on nothing.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, the check of E2: "Make sure Keep both's id renaming also renames the new keys").
   Run: node --test tests/regression/splice-keep-both-keeps-edits-on-their-cables.test.cjs */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { F, PIPE, AK, clone } = H;

/* The app's own id swap (app.js idsSwap, Keep both) when this copy of app.js has it; else its rule as the app documents it: an id is swapped
   as a whole text, or as a whole run of 8 or more letters and digits inside a text or a key. */
const SRC = fs.readFileSync(path.join(H.ROOT, 'app.js'), 'utf8');
const real = (() => {
  const a = SRC.indexOf('  const ID_LONG = '), b = SRC.indexOf('  function idsSwap('), c = b < 0 ? -1 : SRC.indexOf('\n  }\n', b);
  if (a < 0 || b < a || c < b) return null;
  const ctx = {}; vm.createContext(ctx); vm.runInContext(`${SRC.slice(a, c + 4)}\nthis.out = idsSwap;`, ctx); return ctx.out;
})();
const ID_LONG = /[A-Za-z0-9]{8,}/g;
const rule = (meta, map) => { const swap = (s) => (map.has(s) ? map.get(s) : s.length < 8 ? s : s.replace(ID_LONG, (t) => map.get(t) || t));
  const walk = (v) => (typeof v === 'string' ? swap(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [swap(k), walk(x)])) : v);
  return walk(meta); };
const idsSwap = (meta, map) => JSON.parse(JSON.stringify((real || rule)(meta, map)));

/* The made-up project with record ids as long as the app's (uid(): 14 letters and digits); a fixed set of new ids for Keep both, in an
   order of their own (as uid() gives them: time, then random letters) */
const b0 = F.build(), IDS = b0.recs.map((r) => r.id);
const LONG = new Map(IDS.map((id, i) => [id, `dmo${id}q${String(i).padStart(3, '0')}`]));
const relong = (o) => JSON.parse(JSON.stringify(o).replace(/[A-Za-z0-9]+/g, (t) => LONG.get(t) || t));
const NEW = (seed) => new Map(IDS.map((id, i) => [LONG.get(id), `mk${((i * 7919 + seed * 104729) % 46655).toString(36).padStart(3, '0')}${id}z${seed}`]));
const B1 = relong(b0);
const openOn = (b, sv, stage) => PIPE.recompute(AK.fromApp(F.hostData(b)), clone(sv), { stage: stage || 'plan' });
/** Keep both: the project and its splicing work as the file holds them (points.json), every record id swapped */
function keepBoth(b, sv, map) {
  const out = idsSwap({ points: b.recs, fibers: b.meta.fibers, links: b.meta.links, splice2: sv }, map);
  return { b: { name: b.name + ' (from DEMO SURVEYOR)', recs: out.points, meta: Object.assign({}, b.meta, { fibers: out.fibers, links: out.links }) }, sv: out.splice2 };
}
/** Every part of a drawing given an edit of its own: a colour of its own (rgb) */
const rgbOf = (i) => '#' + (0x100000 + i * 997).toString(16).slice(-6);
function everyPart(r) {
  const E = { sld: {}, det: {} }; let i = 0;
  for (const v of ['sld', 'det']) [...new Set(H.prims(r, v).map((q) => q.part).filter(Boolean))].sort().forEach((k) => { E[v][k] = { col: { rgb: rgbOf(++i), aci: 6 } }; });
  return E;
}
/** What each colour is drawn on: its words, and how many lines and dots (the same items, whatever their ids) */
function drawn(r) {
  const out = {};
  for (const v of ['sld', 'det']) H.prims(r, v).forEach((q) => { const c = q.col && q.col.rgb; if (!c || !/^#1/.test(c)) return; const o = out[v + c] = out[v + c] || { tx: [], pl: 0, ci: 0, fl: 0 };
    if (q.k === 'tx') o.tx.push(q.s); else if (o[q.k] != null) o[q.k]++; });
  Object.values(out).forEach((o) => o.tx.sort());
  return out;
}

for (const stage of ['plan', 'built']) {
  test(`${stage === 'built' ? 'As-Built' : 'As-Plan'}: Keep both: every edit on both drawings and every fiber an export locked stays on its item in the copy (several sets of new ids)`, () => {
    const sv0 = relong(H.saved({ set: { ek: 2 } })), r0 = openOn(B1, sv0, stage), L = PIPE.lock({ ctx: r0.ctx, A: r0.A });
    const sv = Object.assign({}, sv0, { A: L.A, E: everyPart(r0) }), r1 = openOn(B1, sv, stage), d1 = drawn(r1);
    assert.ok(Object.keys(d1).length > 60, 'every part drawn with its own colour: ' + Object.keys(d1).length);
    const fix1 = JSON.stringify(r1.A.legs); assert.ok(/fix/.test(fix1), 'fibers locked by the export: ' + fix1);
    let flipped = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const map = NEW(seed), K = keepBoth(B1, sv, map), r2 = openOn(K.b, K.sv, stage);
      const sorted = (k) => k.split('~').slice(1, 3).join('~') === k.split('~').slice(1, 3).sort().join('~');
      flipped += Object.keys(r1.ctx.B.pieceBy).filter((k) => !sorted(k.replace(/[A-Za-z0-9]{8,}/g, (t) => map.get(t) || t))).length;
      assert.deepEqual(drawn(r2), d1, `new ids (set ${seed}): every edit drawn on the same item`);
      const fx = (r) => Object.values(r.A.legs).map((l) => Object.values(l.fix || {}).sort().join(',')).sort().join(';');
      assert.equal(fx(r2), fx(r1), `new ids (set ${seed}): the locked fibers kept`);
      assert.equal(Object.keys(r2.A.legs).map((k) => Object.keys(r2.A.legs[k].fix || {}).every((pk) => !!r2.ctx.B.pieceBy[pk])).every(Boolean), true, `new ids (set ${seed}): each locked piece is one of the copy's`);
    }
    assert.ok(flipped > 0, 'the new ids sort otherwise than the old ones for some pieces (what the test is about)');
  });
}

test('Keep both of work saved by Beta 7.56 (its edits kept by places in lists): read once on the copy, every edit on its cable', () => {
  const C = 'd7f2~d7tn20~d7tp20', MARK = { col: { rgb: '#1f00ff', aci: 6 } };
  const OLD = { sld: { 'len:3': MARK, ['clbl:' + C]: MARK, ['cab:' + C]: MARK, 'fib:3:d7tp20:k1': MARK }, det: { 'cab:3': MARK, 'clbl:3': MARK, 'fib:3:1': MARK, 'spl:d7tp20:3:1': MARK } };
  const sv = relong(H.saved({ E: OLD })), r1 = openOn(B1, sv), d1 = drawn(r1);
  assert.ok(d1['sld#1f00ff'] && d1['sld#1f00ff'].tx.includes('1,001m') && d1['det#1f00ff'] && d1['det#1f00ff'].ci >= 1, 'as saved: on the cable from CL-0720 to CL-0820: ' + JSON.stringify(d1));
  for (const seed of [1, 2, 3]) { const K = keepBoth(B1, sv, NEW(seed)), r2 = openOn(K.b, K.sv); assert.deepEqual(drawn(r2), d1, `new ids (set ${seed})`); assert.equal(r2.set.ek, 2); }
});
