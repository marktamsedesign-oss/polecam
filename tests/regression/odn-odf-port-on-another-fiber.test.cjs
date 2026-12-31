/* Regression test (the owner, 31 Dec 2026).
   What the owner saw: on an ODN the ODF's ports could not be changed: "The feeder's fibers are on the ports in order".
   The owner: "can you allow that the ODN ODF port can be re-terminated on a different fiber in the same way as the access, this is needed since some ODF has 2 main feeder terminated to it. for example a 48C ODF APC has to feeder moving from to right and the other to
   left. Left feeder takes Ports 1-24 terminated to F1-F24 of that cable and ODF ports 25-48 terminated to F1-F24 of the feeder goint to the right."
   Found: 2026-12-31. Fixed in: Beta 8.0 / 2.46.0.
   The rules: any port on any fiber of any feeder, one by one, several at once or typed; what was on the port or the fiber changes place with it; a port can be left with nothing on it. An LCP's ID follows the port that feeds it. The panel, both drawings, the fiber
   termination plan, the BOQ and the highlight say the same port. By the rules again, or one Undo: as before. A project where no port was changed draws and counts as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/odn-odf-port-on-another-fiber.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs'), E = require(path.join(H.root, 'vendor/odn/ends.js')), X = H.X;
const box = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, clo = (id) => ({ closure: true, closureId: id, boq: { clo: '72C', cloSt: 'New' } });
/** The made-up network with a second main feeder to the left, and an ODF of n ports. */
const two = (n) => ({ pts: [['g1', -60, 0], ['g2', -120, 0, clo('CL-11')], ['h1', -120, -60], ['h2', -120, -120, box], ['h3', -120, -180, nap]], runs: [{ fid: 'r6', n: 6, size: 72, ex: false, cid: '', path: ['olt', 'g1', 'g2'] }, { fid: 'r7', n: 7, size: 12, ex: false, cid: '', path: ['g2', 'h1', 'h2', 'h3'] }], box: (id) => (id === 'odf' ? { boq: { odf: `${n || 48}F`, conn: 'APC' } } : null) });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), LEFT = range(1, 24).map((p) => [p, 'r6', p]), RIGHT = range(25, 48).map((p) => [p, 'r1', p - 24]), at = (B, p) => { const x = B.onP[p]; return x ? `${x.c.fid} F${x.u}` : ''; };

test('the owner’s example: the left feeder on ports 1 to 24, the right one on 25 to 48, each on its own F1 to F24', () => {
  const B0 = H.plan(two()), A = X.follow(B0, X.setTerm(B0, LEFT.concat(RIGHT))), B = H.plan(two(), {}, A); range(1, 24).forEach((p) => assert.equal(at(B, p), `r6 F${p}`)); range(25, 48).forEach((p) => assert.equal(at(B, p), `r1 F${p - 24}`));
  const by = (pole) => B.lcps.find((l) => l.pole === pole); assert.deepEqual(['h2', 'a2', 'a5', 'b2'].map((p) => by(p).feed.port), [2, 26, 27, 38], 'each LCP on the port of its fiber'); assert.ok(B.lcps.every((l) => l.feed.ok)); assert.deepEqual(H.bad(B), H.bad(B0), 'nothing new is wrong');
  /* the ID follows the port (the owner, 26 Dec 2026: "LCP ID … must be based on the odf ports it leads to") */
  const odn = { ord: 1 }, C0 = H.plan(two(), odn), C1 = H.run(two(), odn, X.follow(C0, X.setTerm(C0, LEFT.concat(RIGHT)))).plan; assert.equal(C1.lcps.find((l) => l.pole === 'h2').id, 'L901'); assert.equal(C1.lcps.find((l) => l.pole === 'a2').id, `L${require(path.join(H.root, 'vendor/odn/odn.js')).noOfPort(C1.U, 26)}`); assert.notEqual(C1.lcps.find((l) => l.pole === 'a2').id, C0.lcps.find((l) => l.pole === 'a2').id);
});
test('the panel, the termination plan, the BOQ and both drawings say the same port', () => {
  const B0 = H.plan(two()), A = X.follow(B0, X.setTerm(B0, LEFT.concat(RIGHT))), D = H.draw(two(), ['sld', 'detailed'], {}, A), B = D.B, p = E.at(B, 'pt:odf'); assert.equal(p.odf, true);
  p.joins.forEach((q) => assert.equal(at(B, q.a.f), `${q.b.k.split(':')[1]} F${q.b.f}`)); assert.equal(p.joins.length, 48);
  const R = X.ftpRows(B); R.forEach((r) => assert.equal(at(B, r.port), `${/2/.test(r.cable) ? 'r6' : 'r1'} F${r.fiber}`, JSON.stringify(r))); assert.equal(new Set(R.map((r) => r.port)).size, R.length, 'each port once');
  assert.deepEqual(C.problems(D), [], 'nothing over anything on the drawings'); const T = D.sheets.flatMap((s) => H.texts(s)); assert.ok(T.includes('PORTS 1-12, 25-48 FOR 3 LEGS, TWELVE EACH'), 'the single line'); assert.ok(T.some((t) => /ODF PORTS 25-36/.test(t)), 'the leg says its ports');
  /* the port boxes of the ODF: each number once, on the row of its fiber */
  const nums = D.sheets.flatMap((s) => s.prims.filter((x) => x.k === 'tx' && x.part !== 'title' && x.tr && x.tr[0] === 'p' && /^\d+$/.test(x.s)).map((x) => +x.s)); range(1, 48).forEach((n) => assert.ok(nums.includes(n), `port ${n} is drawn`));
  assert.equal(X.boq(B).terminations[0].n, X.boq(B0).terminations[0].n + 12, 'the spare fibers put on ports are counted');
});
test('one port, a swap, nothing on it, a typed line, by the rules again', () => {
  const B0 = H.plan(two(72)), p = E.at(B0, 'pt:odf'), was = [at(B0, 3), at(B0, 40)]; assert.ok(was[0] && was[1] && was[0] !== was[1]); const [fid, f] = [was[1].split(' ')[0], +was[1].split('F')[1]], r = E.tie(B0, p, 'o:', 3, `c:${fid}:d`, f); assert.match(r.say, /^Port 3 on F/); const B1 = H.plan(two(72), {}, r.A); assert.deepEqual([at(B1, 3), at(B1, 40)], [was[1], was[0]], 'the two change places');
  const o = E.tie(B1, E.at(B1, 'pt:odf'), 'o:', 3, `c:${fid}:d`, f); assert.match(o.say, /taken off/); const B2 = H.plan(two(72), {}, o.A); assert.equal(at(B2, 3), ''); assert.ok(B2.odf.freeL.includes(3)); const l = B2.lcps.find((x) => !x.feed.ok); assert.equal(!!l, B1.lcps.some((x) => x.feed.port === 3), 'an LCP on it has no feed, and it is said'); if (l) assert.match(l.feed.why, /on no port of the ODF/);
  const t = E.typed('P25-48 → F1-24', true); assert.equal(t.L[0].x, 'pf'); const m = E.ties(B0, 'pt:odf', 'o:', 'c:r6:d', t.L[0].L); assert.equal(m.n, 24); const B3 = H.plan(two(72), {}, m.A); range(25, 48).forEach((q) => assert.equal(at(B3, q), `r6 F${q - 24}`)); const cut = E.ties(B3, 'pt:odf', 'o:', 'c:r6:d', [[25, 0], [26, 0]], true); assert.equal(cut.n, 2); assert.equal(at(H.plan(two(72), {}, cut.A), 26), '');
  assert.deepEqual(X.termRules(B3).ports, undefined); const B4 = H.plan(two(72), {}, X.termRules(B3)); range(1, 72).forEach((q) => assert.equal(at(B4, q), at(B0, q))); const back = X.setTerm(B1, [[3, was[0].split(' ')[0], +was[0].split('F')[1]]]); assert.equal(back.ports, undefined, 'back by hand: nothing kept');
});
test('what names a cable or a port that is gone is left out; an older project is as it was', () => {
  const B0 = H.plan(two()), B = H.plan(two(), {}, { ports: { 5: ['gone', 3], 900: ['r1', 1], 7: ['r7', 1], 9: ['r1', 400] } }); range(1, 48).forEach((p) => assert.equal(at(B, p), at(B0, p), `port ${p}`)); assert.equal(B.odf.hand, 0);
  /* (every port as the rules of before gave it: the legs' in order, then the spare fibers) */
  const G = H.plan({}), n = G.legs.length * G.U.legFibers; G.legs.forEach((g) => range(1, G.U.legFibers).forEach((f) => assert.equal(G.legPort(g, f), g.f0 + f))); assert.deepEqual(G.odf.freeL.length ? [G.odf.freeL[0], G.odf.freeL[G.odf.freeL.length - 1]] : null, G.odf.free); assert.ok(n > 0);
  const V = X.forVer({ ver: 1, ports: { 1: 0 }, read: { 'odf|1': { opm: '0.4 dB', e: 1 } } }, 2); assert.equal(V.ports, undefined); assert.ok(V.read['odf|1'], 'what was read at the ODF is the same in both versions');
});
test('three hundred random terminations: each port on one fiber, each fiber on one port, both drawings whole', () => {
  let s = 5; const rnd = (n) => { s = (s * 16807) % 2147483647; return 1 + (s % n); }; let B = H.plan(two(96)), A = {}; for (let i = 0; i < 300; i++) { const cut = rnd(9) === 1; A = X.setTerm(B, [cut ? [rnd(96), null] : [rnd(96), rnd(2) === 1 ? 'r1' : 'r6', rnd(72)]]); B = H.plan(two(96), {}, A); const F = Object.values(B.onP).map((x) => `${x.c.fid}|${x.u}`); assert.equal(new Set(F).size, F.length); Object.keys(B.onP).forEach((p) => assert.equal(B.portOf(B.onP[p].c, B.onP[p].u), +p)); }
  const D = H.draw(two(96), ['sld', 'detailed'], {}, A); assert.deepEqual(C.problems(D), []);
});
