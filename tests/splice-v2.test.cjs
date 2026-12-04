/* Run with: node --test tests/splice-v2.test.cjs
   (stage 26) The splicing details' v2 storage (meta.splice2) and the BOQ's splicing group: the pure part of app.js, run on its own (from
   `const splObj` to "the end of the pure part"): spliceClean2 (a copy well formed, or none), splMergeWhich (which copy a merge keeps) and
   splBoqRows (the BOQ rows from the splicing pipeline's count). The browser side (save, Share, the host's calls, the One PDF, the BOQ in the
   app) is tests/splice-v2.spec.cjs. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const a = source.indexOf('  const splObj = '), b = source.indexOf('  /* (stage 26) the end of the pure part */');
const SPL_MAX = +((source.match(/SPL_MAX = (\d+)/) || [])[1] || 0);
const lib = (() => {
  assert.ok(a > 0 && b > a, 'the pure part is in app.js'); assert.ok(SPL_MAX > 1000, `SPL_MAX: ${SPL_MAX}`);
  const ctx = { SPL_MAX }; vm.createContext(ctx);
  vm.runInContext(`${source.slice(a, b)}\nthis.out = { spliceClean2, splMergeWhich, splBoqRows };`, ctx);
  return ctx.out;
})();
const J = (x) => JSON.parse(JSON.stringify(x)); // (out of the vm's realm, for deepEqual)
const A1 = { v: 1, started: true, legs: { L1: { from: 'o1', to: 'p4' } } };

test('spliceClean2: a v2 copy well formed, else none', () => {
  const { spliceClean2: c } = lib;
  for (const bad of [null, undefined, 0, 'x', [], { v: 1, A: A1 }, { v: '2', A: A1 }, { v: 2 }, { v: 2, A: null }, { v: 2, A: [1] }, { v: 2, A: 'x' }]) assert.equal(c(bad), null, JSON.stringify(bad));
  const D = { rec: { t6: { name: 'DEMO-RENAMED' } }, odf: { o1: 72 }, run: {} }; // (the page's data overrides: kept as given)
  const s = J(c({ v: 2, A: A1, D, E: { t3: { size: '72C' } }, title: { project: 'DEMO' }, set: { tube: 'fresh', compact: true }, at: '2026-12-04T10:00:00.000Z', by: 'Demo Tester', o: 'phone-1', extra: 1 }));
  assert.deepEqual(s, { v: 2, A: A1, D, E: { t3: { size: '72C' } }, title: { project: 'DEMO' }, set: { tube: 'fresh', compact: true }, at: '2026-12-04T10:00:00.000Z', by: 'Demo Tester', o: 'phone-1', made: '2026-12-04T10:00:00.000Z' }, 'kept as it is, its own keys only; made: when first saved, else its time');
  const d = J(c({ v: 2, A: {}, D: [1], E: [], title: 'x', set: { tube: 'odd' } }));
  assert.deepEqual([d.D, d.E, d.title, d.set, d.at, d.by, d.o, d.made], [{}, {}, {}, { tube: 'lowest' }, '', '', '', ''], 'the parts missing or not objects: empty; the tube: lowest unless fresh');
  assert.equal(J(c({ v: 2, A: {}, at: 'b', made: 'a' })).made, 'a', 'made kept');
  const L = J(c({ v: 2, A: {}, at: 'x'.repeat(99), by: 'y'.repeat(300), o: 'z'.repeat(300) }));
  assert.deepEqual([L.at.length, L.by.length, L.o.length], [40, 100, 120], 'its stamps clipped');
  assert.equal(c({ v: 2, A: { big: 'x'.repeat(SPL_MAX) } }), null, 'too large to keep: none');
  const half = 'x'.repeat(SPL_MAX / 2); assert.ok(c({ v: 2, A: { half } }) && c({ v: 2, A: {}, E: { half } }), '(each alone fits)'); assert.equal(c({ v: 2, A: { half }, E: { half } }), null, 'the size counts A, D, E, title and set together'); assert.equal(c({ v: 2, A: {}, D: { half, more: half } }), null, '(D too)');
  const loop = { v: 2, A: {} }; loop.A.self = loop.A; assert.equal(c(loop), null, 'not readable (a loop): none');
});

test('splMergeWhich: the later copy wins; one never started never replaces started work', () => {
  const { splMergeWhich: w } = lib, S = (at, started) => ({ at, A: { started } });
  assert.equal(w(S('2026-12-04T10:00:00Z', true), null), '', 'nothing came');
  assert.equal(w(null, S('2026-12-04T10:00:00Z', false)), 'take', 'none here: taken');
  assert.equal(w(S('2026-12-04T10:00:00Z', true), S('2026-12-04T11:00:00Z', true)), 'take', 'the incoming one later');
  assert.equal(w(S('2026-12-04T11:00:00Z', true), S('2026-12-04T10:00:00Z', true)), 'later', 'ours saved later');
  assert.equal(w(S('2026-12-04T10:00:00Z', true), S('2026-12-04T10:00:00Z', true)), '', 'the same time: nothing to say');
  assert.equal(w(S('2026-12-04T10:00:00Z', true), S('2026-12-04T12:00:00Z', false)), 'started', 'later but never started: ours kept');
  assert.equal(w(S('2026-12-04T10:00:00Z', true), { at: '2026-12-04T12:00:00Z' }), 'started', '(no answers at all)');
  assert.equal(w(S('2026-12-04T10:00:00Z', false), S('2026-12-04T12:00:00Z', true)), 'take', 'ours not started: the later one taken');
  assert.equal(w({ at: '2026-12-04T10:00:00Z' }, S('2026-12-04T09:00:00Z', true)), 'later', 'the time decides otherwise');
});

test('splBoqRows: fiber splices by enclosure, terminations by ODF or dummy NAP, patch cords; none with a count of 0', () => {
  const { splBoqRows: r } = lib, names = { t3: 'CL-03', p4: 'DEMO-SC-01', o1: 'FDU_001' }, nameOf = (id) => names[id] || '';
  for (const bad of [null, undefined, 0, 'x', [], {}]) assert.deepEqual(J(r(bad, nameOf)), [], JSON.stringify(bad));
  const b = { closures: [{ id: 't3', size: '72C' }], dnaps: [{ id: 'p4' }], odfs: [{ id: 'o1' }], splices: [{ enc: 't3', n: 4 }, { enc: 'p4', n: 2.4 }, { enc: 'gone', n: 1 }, { enc: 'h1', n: 0 }, { enc: 'x', n: -3 }, { enc: 'y', n: 'two' }, null], terminations: [{ at: 'o1', n: 2 }, { at: 'p4', n: '2' }], patchCords: 1 };
  assert.deepEqual(J(r(b, nameOf)), [
    { item: 'Fiber splice', size: 'Fusion', forWhat: 'Closure / dummy NAP', id: 'CL-03', n: 4 },
    { item: 'Fiber splice', size: 'Fusion', forWhat: 'Closure / dummy NAP', id: 'DEMO-SC-01', n: 2 },
    { item: 'Fiber splice', size: 'Fusion', forWhat: 'Closure / dummy NAP', id: 'gone', n: 1 },
    { item: 'Fiber termination', size: 'Port', forWhat: 'ODF / dummy NAP', id: 'FDU_001', n: 2 },
    { item: 'Fiber termination', size: 'Port', forWhat: 'ODF / dummy NAP', id: 'DEMO-SC-01', n: 2 },
    { item: 'Patch cord', size: 'ODF to ODF', forWhat: 'Bypass', id: '', n: 1 },
  ], 'named by their records (else the id as given), counts whole, 0 or less or not a number: no row');
  assert.deepEqual(J(r({ splices: [{ enc: 't3', n: 1 }], patchCords: 0 })).map((x) => x.id), ['t3'], 'no names: the ids; no patch cords: no row');
  assert.deepEqual(J(r({ splices: 'x', terminations: { a: 1 }, patchCords: 'x' }, nameOf)), [], 'not lists: nothing');
});
