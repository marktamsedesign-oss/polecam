/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in the splicing details, what was edited by hand on one cable (its length words moved, its words recoloured, a fiber
     or a splice hidden) went to the next cable, or was lost, after a closure before it was hidden, added or brought back, or a route
     changed: the edits were kept by the cable's place in the list (len:3, cab:3, fib:3:12, spl:<point>:3:12, fib:3:<point>:k1).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E2).
   Run: node --test tests/regression/splice-edits-jump-to-another-cable.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { SP, MARK } = H;

/* The made-up project: PINEWOOD EXCHANGE (d7site01) - CL-0712 (d7tp12) - CL-0720 (d7tp20) - CL-0820 (d7tn20) - the small cell (d7pp20),
   and CL-0720 - RIVERSIDE EXCHANGE (d7site02). The cable edited: the new 24C from CL-0720 to CL-0820, 1,001 m, the 4th in the list
   (place 3); the one after it, CL-0820 to the small cell, is 1,000 m. */
const C = 'd7f2~d7tn20~d7tp20', NEXT = 'd7f2~d7pp20~d7tn20';
/** As Beta 7.56 kept the edits (no set.ek): by the cable's place in the list and its connection's number */
const OLD = () => ({
  sld: { 'len:3': MARK, ['clbl:' + C]: MARK, ['cab:' + C]: MARK, 'fib:3:d7tp20:k1': MARK },
  det: { 'cab:3': MARK, 'clbl:3': MARK, 'fib:3:1': MARK, 'spl:d7tp20:3:1': MARK } });
/** The same edits under their keys of 7.57 */
const NOW = { sld: ['len:' + C, 'clbl:' + C, 'cab:' + C, 'fib:' + C + '|d7tp20|d7site01'], det: ['cab:' + C, 'clbl:' + C, 'fib:' + C + '|1', 'spl:d7tp20|' + C + '|1'] };

/** Every edit is on the cable from CL-0720 to CL-0820 and on nothing else (read from what is drawn, not from the keys) */
function onItsCable(r, say) {
  const S = H.prims(r, 'sld'), mS = H.marked(S), wS = H.words(mS);
  assert.ok(wS.includes('1,001m'), say + ': the single line: its length words keep the edit: ' + wS);
  assert.ok(!wS.includes('1,000m'), say + ': the single line: the next cable\'s length words do not take it');
  assert.ok(mS.some((q) => q.k === 'pl' && q.ref === 'cab:' + C), say + ': the single line: its line');
  assert.ok(mS.every((q) => !q.ref || q.ref === 'cab:' + C || /^leg:/.test(q.ref)), say + ': the single line: no other cable: ' + mS.map((q) => q.ref));
  const f = mS.filter((q) => q.k === 'tx' && q.s === 'F1-2'); assert.equal(f.length, 1, say + ': the single line: its fibers\' words at CL-0720, once: ' + wS);
  assert.ok(H.dist(H.symBox(S, 'd7tp20'), f[0].p) < H.dist(H.symBox(S, 'd7tn20'), f[0].p), say + ': the single line: the words at CL-0720, not at CL-0820');
  const D = H.prims(r, 'det'), mD = H.marked(D), wD = H.words(mD), a = H.symBox(D, 'd7tp20'), b = H.symBox(D, 'd7tn20');
  assert.ok(wD.some((s) => /1,001m/.test(s)), say + ': the detailed drawing: its words keep the edit: ' + wD);
  assert.ok(!wD.some((s) => /1,000m/.test(s)), say + ': the detailed drawing: the next cable\'s words do not take it');
  const lines = mD.filter((q) => q.k === 'pl'), lo = Math.min(a[0], b[0]), hi = Math.max(a[2], b[2]);
  assert.ok(lines.length >= 3, say + ': the detailed drawing: its fiber lines, its fiber 1 and its splice: ' + lines.length);
  lines.forEach((q) => q.pts.forEach((p) => assert.ok(p[0] >= lo - 0.5 && p[0] <= hi + 0.5, say + ': the detailed drawing: a line of another cable took the edit (x ' + p[0].toFixed(1) + ', its two closures ' + lo.toFixed(1) + ' to ' + hi.toFixed(1) + ')')));
  const dots = mD.filter((q) => q.k === 'ci'); assert.ok(dots.length >= 1, say + ': the detailed drawing: its splice at CL-0720');
  dots.forEach((q) => assert.ok(H.inside(a, q.c, 0.5), say + ': the detailed drawing: the splice is in CL-0720'));
}

test('work saved by Beta 7.56 opens with every edit on the right item, each under its cable\'s own key; opened twice: the same', () => {
  const sv = H.saved({ E: OLD() }), r = H.open(sv);
  onItsCable(r, 'as saved');
  for (const v of ['sld', 'det']) assert.deepEqual(Object.keys(r.E[v]).sort(), NOW[v].slice().sort(), v + ': each edit under its key of now');
  for (const v of ['sld', 'det']) Object.keys(r.E[v]).forEach((k) => assert.deepEqual(r.E[v][k], MARK, k + ': the edit as it was'));
  assert.equal(r.set.ek, 2, 'marked: its keys are read once');
  assert.deepEqual(sv.E, OLD(), 'the saved work given is not changed');
  // a second time, marked or not: nothing changes
  const r2 = H.open(H.again(sv, r)); assert.deepEqual(r2.E, r.E, 'opened again: the same'); onItsCable(r2, 'opened again');
  const m2 = SP.editsNow(r.E, r.model); assert.equal(m2.n, 0, 'read a second time: nothing renamed'); assert.equal(m2.E, r.E);
});

test('a closure before the cable hidden, then brought back: every edit stays on that cable (old work, and work edited now)', () => {
  const sv = H.saved({ E: OLD() }), r = H.open(sv); onItsCable(r, 'before');
  // CL-0712 removed from the splicing details: the two cables it joined become one, every cable after them is one place earlier
  const s1 = H.again(sv, r); s1.A = Object.assign({}, s1.A, { hide: { d7tp12: true } });
  const r1 = H.open(s1); assert.equal(r1.ctx.kmap[2], C, 'the cable is now the 3rd in the list'); assert.equal(r1.ctx.kmap[3], NEXT);
  onItsCable(r1, 'CL-0712 hidden');
  // and brought back
  const s2 = H.again(s1, r1); s2.A = Object.assign({}, s2.A, { hide: {} });
  const r2 = H.open(s2); assert.equal(r2.ctx.kmap[3], C); onItsCable(r2, 'CL-0712 brought back');
  // work edited in 7.57 (its keys as the drawing gives them now)
  const E = { sld: {}, det: {} }; for (const v of ['sld', 'det']) NOW[v].forEach((k) => { E[v][k] = MARK; });
  const n0 = H.saved({ E, set: { ek: 2 } }), n1 = H.saved({ E, set: { ek: 2 }, A: { hide: { d7tp12: true } } });
  onItsCable(H.open(n0), 'edited now'); onItsCable(H.open(n1), 'edited now, CL-0712 hidden');
});

test('an old key that names no cable or connection of now is kept where it is, never put on another cable; what is not an old key is left alone', () => {
  const E = { sld: { 'len:9': MARK, 'fib:9:d7tp20:k1': MARK, 'fib:3:d7tp20:k7': MARK, 'lbl:d7site01:ck9': MARK, 'sym:d7tp20': { dx: 2 }, 'lbl:d7site01:n': MARK, 'note:t1': { dx: 1 }, '@pin': { s: 1, px: 0, py: 0 } },
    det: { 'cab:9': MARK, 'clbl:9': MARK, 'fib:9:1': MARK, 'spl:d7tp20:9:1': MARK, 'spl:d7tp20:3:99': MARK, 'port:d7site01:13': MARK, ['clbl:' + C]: { dx: 5 }, 'clbl:3': MARK } };
  const sv = H.saved({ E }), r = H.open(sv);
  for (const k of ['len:9', 'fib:9:d7tp20:k1', 'fib:3:d7tp20:k7', 'lbl:d7site01:ck9', 'sym:d7tp20', 'lbl:d7site01:n', 'note:t1', '@pin']) assert.deepEqual(r.E.sld[k], E.sld[k], 'sld ' + k + ' kept where it is');
  for (const k of ['cab:9', 'clbl:9', 'fib:9:1', 'spl:d7tp20:9:1', 'spl:d7tp20:3:99', 'port:d7site01:13']) assert.deepEqual(r.E.det[k], E.det[k], 'det ' + k + ' kept where it is');
  // its key of now already holds an edit (a copy merged from a phone on 7.57): neither is lost, the one of now is the one drawn
  assert.deepEqual(r.E.det['clbl:' + C], { dx: 5 }); assert.deepEqual(r.E.det['clbl:3'], MARK);
  assert.equal(Object.keys(r.E.sld).length, Object.keys(E.sld).length); assert.equal(Object.keys(r.E.det).length, Object.keys(E.det).length);
  // none of them is drawn on a cable: only PINEWOOD's name and its port 13 line took the colour
  const mS = H.marked(H.prims(r, 'sld')), mD = H.marked(H.prims(r, 'det'));
  assert.ok(mS.length && mS.every((q) => q.part === 'lbl:d7site01:n'), 'sld: ' + [...new Set(mS.map((q) => q.part))]);
  assert.ok(mD.length && mD.every((q) => q.part === 'port:d7site01:13'), 'det: ' + [...new Set(mD.map((q) => q.part))]);
});

test('a connection\'s line at an end and the places kept for the words follow too; a key is never made from a place in a list', () => {
  // lbl:<point>:ck1 (the line of connection 1 in an end\'s words) and '@lh' (where each cable\'s words were put last)
  const E = { sld: { 'lbl:d7site01:ck1': MARK, '@lh': { 'e:3:d7tp20#0': 2, 'e:9:d7tp20#0': 1, 'n:d7site01#0': 3 } }, det: { '@lh': { 'cab:3#0': 1, 'cab:9#0': 2, 'n:d7tp20#0': 4 } } };
  const r = H.open(H.saved({ E }));
  assert.deepEqual(Object.keys(r.E.sld).sort(), ['@lh', 'lbl:d7site01:c.d7pp20'], 'the line of the connection from the small cell: by its far end');
  assert.deepEqual(r.E.sld['@lh'], { ['e:' + C + '|d7tp20#0']: 2, 'n:d7site01#0': 3 }, 'sld: a kept place follows its cable; one of no cable now is dropped (a place is only a hint)');
  assert.deepEqual(r.E.det['@lh'], { ['cab:' + C + '#0']: 1, 'n:d7tp20#0': 4 }, 'det: the same');
  const m = H.marked(H.prims(r, 'sld')); assert.ok(m.length && m.every((q) => q.part === 'lbl:d7site01:c.d7pp20'), 'drawn on that line: ' + [...new Set(m.map((q) => q.part))]);
  // every part of both drawings: where a cable is named it is by its own key
  const keys = new Set(Object.values(r.ctx.kmap));
  for (const v of ['sld', 'det']) H.prims(r, v).forEach((q) => [q.part, q.grp].forEach((k) => { if (!k) return; const a = SP.partParse(k, v);
    if (/^(cab|clbl|len|fib|spl)$/.test(a.kind)) assert.ok(keys.has(a.cab), v + ' ' + k + ': its cable by its own key'); }));
});
