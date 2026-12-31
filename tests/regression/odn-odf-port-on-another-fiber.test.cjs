/* Regression test (the owner, 31 Dec 2026).
   What the owner saw: on an ODN the ODF's ports could not be changed: "The feeder's fibers are on the ports in order".
   The owner: "can you allow that the ODN ODF port can be re-terminated on a different fiber in the same way as the access, this is needed since some ODF has 2 main feeder terminated to it. for example a 48C ODF APC has to feeder moving from to right and the other to
   left. Left feeder takes Ports 1-24 terminated to F1-F24 of that cable and ODF ports 25-48 terminated to F1-F24 of the feeder goint to the right."
   Found: 2026-12-31. Fixed in: Beta 8.0 / 2.46.0.
   Changed on purpose in Beta 8.1 / 2.46.1 (the owner, the same day, after trying it): "on the ODF for termination, can we make the fiber to port termination and deletion be the same with the Access/Core?"; "i tried to change the fiber and port terminated ... port1 to fiber 2 and port2 to
   fiber1, but the ODF on the left side does not reflect the changes. both should shows aligned fiber and ports. Allow also the user to transfer the LCP ID on which port it is being use to accommodate the scenario that a some port of the ODF is damage or some Fibers is damage".
   The rules: any port on any fiber of any feeder, as on ACCESS (setMap: the whole list): a fiber put on a taken port, the one there comes off; nothing changes places by itself; a port can be left with nothing on it. An LCP keeps its ID when its port changes at the ODF; numByPort gives it its
   port's number; back on the port of the rules: its own. An LCP goes on another port with its fiber (a damaged port), or on another fiber with its port (a damaged fiber: spliced onto its own in the closure). A port marked broken with an LCP on it is a thing to fix. The detailed drawing shows
   the ports of a row in their own order, the fiber on each written over it, once a port was changed by hand. The panel, both drawings, the fiber termination plan, the BOQ and the highlight say the same port. By the rules again: as before. A project where no port was changed draws and counts as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/odn-odf-port-on-another-fiber.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), H = require('./_odnspl.cjs'), C = require('./_sheetcheck.cjs'), E = require(path.join(H.root, 'vendor/odn/ends.js')), X = H.X;
const box = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } }, nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, clo = (id) => ({ closure: true, closureId: id, boq: { clo: '72C', cloSt: 'New' } });
/** The made-up network with a second main feeder to the left, and an ODF of n ports. */
const two = (n) => ({ pts: [['g1', -60, 0], ['g2', -120, 0, clo('CL-11')], ['h1', -120, -60], ['h2', -120, -120, box], ['h3', -120, -180, nap]], runs: [{ fid: 'r6', n: 6, size: 72, ex: false, cid: '', path: ['olt', 'g1', 'g2'] }, { fid: 'r7', n: 7, size: 12, ex: false, cid: '', path: ['g2', 'h1', 'h2', 'h3'] }], box: (id) => (id === 'odf' ? { boq: { odf: `${n || 48}F`, conn: 'APC' } } : null) });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), LEFT = range(1, 24).map((p) => [p, 'r6', p]), RIGHT = range(25, 48).map((p) => [p, 'r1', p - 24]), at = (B, p) => { const x = B.onP[p]; return x ? `${x.c.fid} F${x.u}` : ''; };
/** Fibers put on ports as ACCESS's screen does: [[port, cable, fiber]]; what was on that port, and that fiber's port before, come off; [port]: nothing on it. */
const put = (B, L) => { let M = X.termMap(B); L.forEach(([p, k, f]) => { M = M.filter((e) => e.p !== p && !(e.k === k && e.f === f)); if (k) M.push({ k, f, p }); }); return X.setMap(B, M); };
const no = (B, port) => require(path.join(H.root, 'vendor/odn/odn.js')).noOfPort(B.U, port);

test('the owner’s example: the left feeder on ports 1 to 24, the right one on 25 to 48, each on its own F1 to F24', () => {
  const B0 = H.plan(two()), A = X.follow(B0, put(B0, LEFT.concat(RIGHT))), B = H.plan(two(), {}, A); range(1, 24).forEach((p) => assert.equal(at(B, p), `r6 F${p}`)); range(25, 48).forEach((p) => assert.equal(at(B, p), `r1 F${p - 24}`));
  const by = (pole) => B.lcps.find((l) => l.pole === pole); assert.deepEqual(['h2', 'a2', 'a5', 'b2'].map((p) => by(p).feed.port), [2, 26, 27, 38], 'each LCP on the port of its fiber'); assert.ok(B.lcps.every((l) => l.feed.ok)); assert.deepEqual(H.bad(B), H.bad(B0), 'nothing new is wrong');
  /* the IDs stay with the LCPs; one step gives them their ports' numbers; by the rules again: their own */
  const odn = { ord: 1 }, C0 = H.plan(two(), odn), A1 = X.follow(C0, put(C0, LEFT.concat(RIGHT))), C1 = H.plan(two(), odn, A1), ids = (P) => Object.fromEntries(P.lcps.map((l) => [l.pole, l.id])); assert.deepEqual(ids(C1), ids(C0), 'their IDs stay'); assert.ok(X.offPort(C1).length >= 2);
  const A2 = X.follow(C1, X.numByPort(C1)), C2 = H.plan(two(), odn, A2); C2.lcps.forEach((l) => { if (no(C2, l.feed.port)) assert.equal(l.id, `L${no(C2, l.feed.port)}`); }); assert.deepEqual(X.offPort(C2), []); assert.equal(new Set(C2.lcps.map((l) => l.id)).size, C2.lcps.length, 'no number twice'); assert.equal(C2.lcps.find((l) => l.pole === 'h2').id, 'L901');
  const A3 = X.follow(C2, X.termRules(C2)), C3 = H.plan(two(), odn, A3); assert.deepEqual(ids(C3), ids(C0)); assert.equal(A3.nos, undefined);
});
test('the owner’s photo: port 1 on F2, port 2 on F1: L901 on port 1 with its ID, and the drawing shows it: the ports in order, each fiber over its port', () => {
  for (const [ver, V, n] of [[1, require('./_odnv1.cjs'), 6], [2, H, 12]]) {
    const pl = (A) => (ver === 1 ? V.run(null, {}, A).plan : V.plan(null, {}, A)), B0 = pl(), a = put(B0, [[1, 'r1', 2], [2, 'r1', 1]]), A = X.follow(B0, a), B = pl(A); assert.deepEqual([at(B, 1), at(B, 2)], ['r1 F2', 'r1 F1']); const l0 = B0.lcps.find((l) => l.feed.port === 2), l1 = B.lcps.find((l) => l.key === l0.key); assert.deepEqual([l1.feed.port, l1.id], [1, l0.id]);
    const row = (D) => { const S = D.sheets.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => ({ ...p, x: p.p[0], y: p.p[1] }))), P = S.filter((p) => p.k === 'tx' && p.tr && p.tr[0] === 'p' && p.tr[1] >= 1 && p.tr[1] <= n), box = P.filter((p) => /^\d+$/.test(p.s)), y = box.find((p) => p.s === '1').y; return { P, nums: box.filter((p) => Math.abs(p.y - y) < 0.1).sort((p, q) => p.x - q.x).map((p) => +p.s), over: (k) => { const b = box.find((p) => +p.s === k), f = P.filter((p) => /^F\d+$/.test(p.s) && Math.abs(p.x - b.x) < 0.1 && p.y > b.y && p.y < b.y + 5); return f.map((p) => p.s).join(); }, under: (k) => { const b = box.find((p) => +p.s === k), f = P.filter((p) => /^L\d/.test(p.s) && Math.abs(p.x - b.x) < 0.1 && p.y < b.y); return f.map((p) => p.s).join(); } }; };
    const D1 = V.draw(null, ['detailed'], {}, A), r = row(D1); assert.deepEqual(r.nums, range(1, n), 'the ports in their own order'); assert.deepEqual([r.over(1), r.over(2), r.over(3)], ['F2', 'F1', 'F3'], 'the fiber on each, over it'); assert.equal(r.under(1), l0.id); assert.equal(r.under(2), ''); assert.deepEqual(C.problems(D1), []);
    const D0 = V.draw(null, ['detailed']), r0 = row(D0); assert.deepEqual(r0.nums, range(1, n)); assert.equal(r0.over(1), '', 'nothing changed: as before'); assert.equal(X.ftpRows(B).find((q) => q.port === 1).fiber, 2);
  }
});
test('a damaged port: the LCP on another port with its fiber; a damaged fiber: on another fiber with its port; the ID stays; a broken port is said', () => {
  for (const [ver, V] of [[1, require('./_odnv1.cjs')], [2, H]]) {
    const pl = (A) => (ver === 1 ? V.run(null, {}, A).plan : V.plan(null, {}, A)), B0 = pl(), l = B0.lcps[0], p0 = l.feed.port, f0 = l.feed.path[0].f, bad0 = B0.bad; assert.equal(l.feed.path.length, 2);
    const Bk = pl({ ...(B0.A || {}), pst: { [p0]: 'broken' } }); assert.equal(Bk.bad, bad0 + 1); assert.match(Bk.issues.find((x) => x.k === 'brk').t, new RegExp(`${l.name} is on ODF port ${p0}, which is marked broken`)); const F = X.portsFor(Bk, l.key); assert.ok(F.length > 5 && !F.some((q) => q.port === p0 || Bk.lcps.some((z) => z.feed.port === q.port)), 'only ports no LCP is on'); const p1 = F[F.length - 1].port;
    const A1 = X.follow(Bk, X.movePort(Bk, l.key, p1), null, true), B1 = pl(A1), m = B1.lcp[l.key]; assert.deepEqual([m.feed.ok, m.feed.port, m.feed.path[0].f, m.id, B1.bad], [true, p1, f0, l.id, bad0]); assert.equal(at(B1, p0), '', 'nothing on the broken port'); assert.equal(X.movePort(B1, l.key, B1.lcps[1].feed.port), null, 'not where another LCP is');
    const G = X.fibersFor(B0, l.key); assert.ok(G.length > 5 && !G.includes(f0)); const u = G[G.length - 1], A2 = X.follow(B0, X.moveFiber(B0, l.key, u), null, true), B2 = pl(A2), w = B2.lcp[l.key]; assert.deepEqual([w.feed.ok, w.feed.port, w.feed.path[0].f, w.feed.path[1].f, w.id], [true, p0, u, l.feed.path[1].f, l.id], 'its port and its fiber on the sub-feeder as before'); assert.equal(at(B2, p0), `r1 F${u}`); assert.ok(!Object.values(B2.onP).some((x) => x.c.fid === 'r1' && x.u === f0), 'the damaged fiber on no port'); B0.lcps.slice(1).forEach((z) => assert.equal(B2.lcp[z.key].feed.port, z.feed.port, 'the others as they were'));
    for (const A of [A1, A2]) assert.deepEqual(C.problems(V.draw(null, ['sld', 'detailed'], {}, A)), []);
    const T = V.draw(null, ['detailed'], {}, { ...A1, pst: { [p0]: 'broken', 13: 'reserve', 14: 'reserve' }, pn: { [p0]: { m: 1250, rem: 'cut' } } }).sheets.flatMap((s) => s.prims).filter((p) => p.k === 'tx').map((p) => p.s); assert.ok(T.includes('PORT NOTES') && T.includes(`P${p0} BROKEN AT 1,250 m: CUT`) && T.includes('P13-14 RESERVED'), 'said on the drawing as on ACCESS'); const Rw = X.ftpRows(pl({ ...A1, pst: { [p0]: 'broken', 13: 'reserve' } })); assert.deepEqual([p0, 13].map((p) => Rw.find((r) => r.port === p).state), ['BROKEN', 'RESERVE'], 'and in the termination plan');
  }
});
test('the panel, the termination plan, the BOQ and both drawings say the same port', () => {
  const B0 = H.plan(two()), A = X.follow(B0, put(B0, LEFT.concat(RIGHT))), D = H.draw(two(), ['sld', 'detailed'], {}, A), B = D.B, p = E.at(B, 'pt:odf'); assert.equal(p.odf, true);
  p.joins.forEach((q) => assert.equal(at(B, q.a.f), `${q.b.k.split(':')[1]} F${q.b.f}`)); assert.equal(p.joins.length, 48);
  const R = X.ftpRows(B); R.forEach((r) => assert.equal(at(B, r.port), `${/2/.test(r.cable) ? 'r6' : 'r1'} F${r.fiber}`, JSON.stringify(r))); assert.equal(new Set(R.map((r) => r.port)).size, R.length, 'each port once');
  assert.deepEqual(C.problems(D), [], 'nothing over anything on the drawings'); const T = D.sheets.flatMap((s) => H.texts(s)); assert.ok(T.includes('PORTS 1-12, 25-48 FOR 3 LEGS, TWELVE EACH'), 'the single line'); assert.ok(T.some((t) => /ODF PORTS 25-36/.test(t)), 'the leg says its ports');
  /* the port boxes of the ODF: each number once, on the row of its fiber */
  const nums = D.sheets.flatMap((s) => s.prims.filter((x) => x.k === 'tx' && x.part !== 'title' && x.tr && x.tr[0] === 'p' && /^\d+$/.test(x.s)).map((x) => +x.s)); range(1, 48).forEach((n) => assert.ok(nums.includes(n), `port ${n} is drawn`));
  assert.equal(X.boq(B).terminations[0].n, X.boq(B0).terminations[0].n + 12, 'the spare fibers put on ports are counted');
});
test('one port, nothing on it, by the rules again; what a fiber is put on comes off', () => {
  const B0 = H.plan(two(72)), [k, u] = at(B0, 40).split(' F'), A1 = put(B0, [[3, k, +u]]), B1 = H.plan(two(72), {}, A1); assert.deepEqual([at(B1, 3), at(B1, 40)], [`${k} F${u}`, ''], 'nothing changes places by itself'); assert.ok(B1.odf.freeL.includes(40)); const l = B0.lcps.find((x) => x.feed.port === 3); if (l) { assert.equal(B1.lcp[l.key].feed.ok, false); assert.match(B1.lcp[l.key].feed.why, /on no port of the ODF/); }
  const B2 = H.plan(two(72), {}, put(B1, [[3]])); assert.equal(at(B2, 3), ''); const B3 = H.plan(two(72), {}, put(B0, range(25, 48).map((q) => [q, 'r6', q - 24]))); range(25, 48).forEach((q) => assert.equal(at(B3, q), `r6 F${q - 24}`));
  assert.deepEqual(X.termRules(B3).ports, undefined); const B4 = H.plan(two(72), {}, X.termRules(B3)); range(1, 72).forEach((q) => assert.equal(at(B4, q), at(B0, q))); assert.equal(X.setMap(B1, X.termMap(B0)).ports, undefined, 'back by hand: nothing kept');
});
test('what names a cable or a port that is gone is left out; an older project is as it was', () => {
  const B0 = H.plan(two()), B = H.plan(two(), {}, { ports: { 5: ['gone', 3], 900: ['r1', 1], 7: ['r7', 1], 9: ['r1', 400] } }); range(1, 48).forEach((p) => assert.equal(at(B, p), at(B0, p), `port ${p}`)); assert.equal(B.odf.hand, 0);
  /* (every port as the rules of before gave it: the legs' in order, then the spare fibers) */
  const G = H.plan({}), n = G.legs.length * G.U.legFibers; G.legs.forEach((g) => range(1, G.U.legFibers).forEach((f) => assert.equal(G.legPort(g, f), g.f0 + f))); assert.deepEqual(G.odf.freeL.length ? [G.odf.freeL[0], G.odf.freeL[G.odf.freeL.length - 1]] : null, G.odf.free); assert.ok(n > 0);
  const V = X.forVer({ ver: 1, ports: { 1: 0 }, pst: { 4: 'broken' }, pn: { 4: { m: 120 } }, read: { 'odf|1': { opm: '0.4 dB', e: 1 } } }, 2); assert.equal(V.ports, undefined); assert.deepEqual([V.pst, V.pn], [{ 4: 'broken' }, { 4: { m: 120 } }], 'its reserve and broken ports too'); assert.ok(V.read['odf|1'], 'what was read at the ODF is the same in both versions');
});
test('three hundred random terminations: each port on one fiber, each fiber on one port, both drawings whole', () => {
  let s = 5; const rnd = (n) => { s = (s * 16807) % 2147483647; return 1 + (s % n); }; let B = H.plan(two(96)), A = {}; for (let i = 0; i < 300; i++) { const cut = rnd(9) === 1; A = put(B, [cut ? [rnd(96)] : [rnd(96), rnd(2) === 1 ? 'r1' : 'r6', rnd(72)]]); B = H.plan(two(96), {}, A); const F = Object.values(B.onP).map((x) => `${x.c.fid}|${x.u}`); assert.equal(new Set(F).size, F.length); Object.keys(B.onP).forEach((p) => assert.equal(B.portOf(B.onP[p].c, B.onP[p].u), +p)); }
  const D = H.draw(two(96), ['sld', 'detailed'], {}, A); assert.deepEqual(C.problems(D), []);
});
test('a few ports changed, ODFs of 24 to 144 ports: words over nothing, every port drawn once', () => {
  let s = 11; const rnd = (n) => { s = (s * 16807) % 2147483647; return 1 + (s % n); }; for (const n of [24, 48, 72, 96, 144]) for (let i = 0; i < 8; i++) { let B = H.plan(two(n)), A = {}; for (let k = 0; k < 1 + (i % 4) * 2; k++) { A = put(B, [[rnd(n), rnd(2) === 1 ? 'r1' : 'r6', rnd(24)]]); B = H.plan(two(n), {}, A); } if (i % 2) A = { ...A, pst: { [rnd(n)]: 'broken', [rnd(n)]: 'reserve' } };
    const D = H.draw(two(n), ['detailed'], {}, A); assert.deepEqual(C.problems(D), [], `${n} ports, try ${i}`); const nums = D.sheets.flatMap((q) => q.prims.filter((x) => x.k === 'tx' && x.tr && x.tr[0] === 'p' && /^\d+$/.test(x.s) && x.h > 1.6).map((x) => +x.s)); range(1, n).forEach((p) => assert.equal(nums.filter((z) => z === p).length, 1, `${n} ports, try ${i}: port ${p}`)); }
});
