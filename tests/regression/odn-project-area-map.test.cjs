/* Regression: an ODN's Project area map (the vicinity map sheet) shows its network as clean lines: each street once, thin and solid, the feeder wider and over the sub-feeders, the OLT and each LCP
   marked, a small key. CORE and ACCESS keep the broken line of each cable.
   Found: 2026-12-24. Fixed in: Beta 7.77 / 2.45.79. The owner: "Project area, can you make it more suitable for ODN plan? problem is that the cables are a mess to look at. is there more cleanly
   way of doing this atleast for ODN?"
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the lines (GeDxfTpl.netLines) and on a plan drawn on a made-up client's template that has a VICINITY MAP sheet. Every name and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const P = require('./_plan.cjs'), G = require('../../app/modules/synth/dxfsynth.js');
const len = (L) => L.reduce((t, q, i) => (i ? t + Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0), 0), sum = (N) => N.reduce((t, l) => t + len(l.L), 0);

test('netLines: cables beside each other on a street are one line; a way back is not a second one', () => {
  const N = P.T.netLines([{ L: [[0, 0], [100, 0], [200, 0]], fd: true }, { L: [[0, 1], [100, 1], [100, 80]] }, { L: [[200, 1], [100, 2], [100, 81], [180, 80]] }, { L: [[0, 2], [200, 2], [0, 3]] }], 9);
  assert.equal(N.length, 2, JSON.stringify(N)); /* the feeder, and the one street that leaves it (two cables on it) */ assert.ok(N[0].fd && Math.abs(len(N[0].L) - 200) < 1, 'the feeder whole'); assert.ok(sum(N) > 340 && sum(N) < 380, `each street once: ${sum(N)}`);
  N.slice(1).forEach((l) => { assert.ok(!l.fd); });
  /* joined to the line it leaves */
  const b = N.find((l) => !l.fd && l.L.some((q) => q[1] > 60) && l.L.some((q) => q[1] < 12)); assert.ok(b && Math.min(...b.L.map((q) => Math.abs(q[1]))) < 1e-6, JSON.stringify(b));
  assert.equal(P.T.netLines([{ L: [[0, 0], [100, 0], [0, 1]] }], 9).length, 1); assert.deepEqual(P.T.netLines([], 9), []); assert.deepEqual(P.T.netLines([{ L: [[1, 1]] }], 9), []);
  const far = P.T.netLines([{ L: [[0, 0], [100, 0]] }, { L: [[0, 40], [100, 40]] }], 9); assert.equal(far.length, 2, 'two streets, two lines');
  const old = P.T.netLines([{ L: [[0, 0], [100, 0]], ex: true }, { L: [[0, 1], [100, 1]] }], 9); assert.deepEqual(old.map((l) => l.ex), [false], 'a new cable over an existing one on its street');
});

const SRC = fs.readFileSync(path.join(P.root, '..', 'tests', 'fixtures', 'client-d-made-up-plan.dxf'), 'utf8'), D = G.digest(SRC, 'client-d-made-up-plan.dxf'), SEED = G.make(SRC, G.proposal(D), D).plan;
/* A made-up network on the made-up L of poles: a feeder from the OLT to s3, three sub-feeders on the same poles, one of them with its way back */
const job = (over) => { const j = P.madeUpJob(), by = (id) => j.pts.find((p) => p.id === id), way = (a, b) => { const L = []; for (let i = a; a < b ? i <= b : i >= b; i += a < b ? 1 : -1) L.push(`s${i}`); return L; };
  Object.assign(by('s1'), { el: 'Site' }); Object.assign(by('s3'), { nap: true, napId: 'L901', napType: 'LCP 1x4' });
  const c = [j.pts[5].E, j.pts[5].N]; return { ...j, vicinities: [{ c, size: 900, circle: [c[0], c[1], 220], image: { file: 'VICINITY.jpg', px: 900, py: 900, credit: 'MADE-UP PICTURE', sat: true } }], fibs: [{ n: 1, lbl: 'PROPOSED 72C AE FEEDER 1', fd: true, path: way(1, 3) }, { n: 2, lbl: 'PROPOSED 12C AE SUB-FEEDER 1', fd: false, path: way(3, 9) }, { n: 3, lbl: 'PROPOSED 12C AE SUB-FEEDER 2', fd: false, path: way(3, 12) }, { n: 4, lbl: 'PROPOSED 12C AE SUB-FEEDER 3', fd: false, path: way(3, 7).concat(way(6, 3)) }], ...over }; };
const steps = (f) => ({ ...f, cab: f.fd ? 'CA72' : 'F12', steps: f.path.slice(1).map((b, i) => ({ a: f.path[i], b, k: 0, n: 1 })) });
const built = (j) => { j.fibs = j.fibs.map(steps); const r = P.T.build(SEED, j); return { rep: r.rep || r.report, text: r.text }; };
const lines = (text) => P.entsOf(text), wide = (text) => { const M = lines(text); return [...M.values()].filter((e) => e.type === 'LWPOLYLINE' && /VICIN/i.test(P.g1(e, 8) || '')); };

test('the sheet of an ODN: each street once, the feeder wider and last, the LCP and the OLT, the key', () => {
  const { rep, text } = built(job({ odn: { ver: 2 } })), V = rep.vicinityNet; assert.ok(V, 'drawn as a network');
  assert.equal(V.lines.filter((l) => l.fd).length, 1); assert.ok(V.lines.length <= 3, `${V.lines.length} lines for 4 cables`); const w = sum(V.lines); assert.ok(w > 11 * 36 - 12 && w < 11 * 36 + 12, `the route once: ${w}`);
  assert.deepEqual([V.lcps, V.olts], [1, 1]); assert.deepEqual(V.key, ['FEEDER', 'SUB-FEEDER', 'LCP', 'OLT']);
  const L = wide(text); assert.ok(L.length, 'its lines on the sheet’s layer'); assert.ok(L.every((e) => !P.g1(e, 6) || /^(CONTINUOUS|BYLAYER)$/i.test(P.g1(e, 6))), 'solid, none broken');
  for (const s of V.key) assert.ok([...lines(text).values()].some((e) => /TEXT/.test(e.type) && e.text === s && /VICIN/i.test(P.g1(e, 8) || '')), `the key says ${s}`);
});
test('with an existing cable: it is in the key; a feeder no longer than the OLT’s mark is not', () => {
  const j = job({ odn: { ver: 2 } }); j.fibs[1].ex = true; j.fibs[1].path = ['s3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 's12']; j.fibs.splice(2, 2); assert.ok(built(j).rep.vicinityNet.key.includes('EXISTING'));
});
test('CORE and ACCESS: as before, one broken line a cable, no key', () => {
  const { rep, text } = built(job({})); assert.equal(rep.vicinityNet, undefined); assert.ok(!/SUB-FEEDER\r?\n/.test([...lines(text).values()].filter((e) => /TEXT/.test(e.type) && /VICIN/i.test(P.g1(e, 8) || '')).map((e) => e.text).join('\n')));
});
/* (beta 7.85, the owner, 29 Dec 2026: "on a project area : add the NAP boxes as well but mini version so it fit without blocking anything") */
test('the NAP boxes in a mini version: each NAP and Dummy NAP, on no line, no mark and no other box; in the key; none on CORE and ACCESS', () => {
  const box = (j) => { const by = (id) => j.pts.find((p) => p.id === id); Object.assign(by('s3'), { nap2: true, nap2Id: 'L901_N01', nap2Type: 'NAP 1x16' }); ['s4', 's5', 's6', 's7', 's9', 's11'].forEach((id, i) => Object.assign(by(id), { nap: true, napId: `L901_N0${i + 2}`, napType: i === 5 ? 'Dummy NAP' : 'NAP 1x16' })); return j; };
  const { rep, text } = built(box(job({ odn: { ver: 2 } }))), V = rep.vicinityNet, B = V.boxes; assert.equal(B.length, 7); assert.equal(B.filter((b) => b.dn).length, 1); assert.deepEqual(V.key, ['FEEDER', 'SUB-FEEDER', 'LCP', 'NAP', 'DUMMY NAP', 'OLT']);
  B.forEach((b, i) => { assert.equal(b.over, 0, `${b.id} covers something`); assert.ok(b.w < 14 && b.h < 9, 'small'); B.slice(i + 1).forEach((c) => assert.ok(Math.abs(b.c[0] - c.c[0]) >= b.w || Math.abs(b.c[1] - c.c[1]) >= b.h, `${b.id} over ${c.id}`)); });
  assert.ok([...lines(text).values()].some((e) => /TEXT/.test(e.type) && e.text === 'DUMMY NAP' && /VICIN/i.test(P.g1(e, 8) || ''))); assert.equal(built(box(job({}))).rep.vicinityNet, undefined, 'CORE and ACCESS as they were');
});
