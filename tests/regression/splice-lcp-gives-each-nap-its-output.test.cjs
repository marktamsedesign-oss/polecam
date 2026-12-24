/* Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   CORE and ACCESS: an LCP 1:4 feeding two NAPs or more on one cable gave only the first NAP an output of its splitter; the others were drawn with
   "PORT TBF" and no line from the splitter, and the CONNECTIONS table said only the LCP's ID. Found while checking the owner's "show NAPS it splitted
   into if a 1:4 splitter is selected". Here, on a made-up project: each NAP has its own output, in order, in the table and on the detailed drawing. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { F, AK, PIPE } = H, SP = globalThis.Splice;

function draw(naps, set) {
  const b = F.build(), box = (id, n, t) => { const r = b.recs.find((x) => x.id === id); Object.assign(r, { nap: true, napId: n }); Object.assign(r.boq, { napType: t, napSt: 'New' }); };
  box('d7tn05', 'LCP-0001', 'LCP 1x4'); naps.forEach((id, i) => box(id, 'NAP-00' + (i + 10), 'NAP 1x8'));
  const P = AK.fromApp(F.hostData(b)), A = Object.assign(AK.freshAnswers(P), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 3, countDone: true });
  const r = PIPE.recompute(P, { v: 2, A, set: Object.assign({ tube: 'lowest' }, set) }, { stage: 'plan' });
  return { legs: SP.assign(r.model).legs, det: SP.build(Object.assign({}, r.model, { grid: false }), ['detailed']).sheets.flatMap((s) => s.prims), sld: SP.build(Object.assign({}, r.model, { grid: false }), ['sld']).sheets.flatMap((s) => s.prims) };
}
const words = (p) => p.filter((q) => q.k === 'tx').map((q) => String(q.s));

test('an LCP 1:4 feeding one to three NAPs gives each its own output of the splitter', () => {
  const at = ['d7tn10', 'd7tn12', 'd7tn20'];
  for (const n of [1, 2, 3]) for (const set of [{}, { rows: 2 }, { rows: 3, sldRows: 2 }, { rows: 3, sldRows: 2, ports: 1 }]) {
    const r = draw(at.slice(0, n), set), tag = n + ' NAPs, ' + JSON.stringify(set), out = r.legs.filter((l) => l.aName === 'LCP-0001' && /^NAP/.test(l.bName));
    assert.deepEqual(out.map((l) => [l.bName, l.portsA, l.portsB]), at.slice(0, n).map((x, i) => ['NAP-00' + (i + 10), [i + 2], [1]]), tag);
    for (const v of ['sld', 'det']) { const T = words(r[v]).join(' | '); if (/CONNECTIONS/.test(T)) for (let i = 1; i <= n; i++) assert.ok(T.includes('LCP-0001 S1 OUT ' + i), tag + ', ' + v + ': S1 OUT ' + i + ' in the CONNECTIONS'); }
    const lcp = r.det.filter((q) => /^port:d7tn05~nap:/.test(q.part || ''));
    assert.ok(!lcp.some((q) => q.k === 'tx' && /TBF/.test(q.s)), tag + ': no output of the LCP to be furnished');
    for (let i = 1; i <= n; i++) assert.ok(lcp.some((q) => q.part === 'port:d7tn05~nap:' + (i + 1)), tag + ': output ' + i + ' drawn');
  }
});
