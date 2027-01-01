/* Regression test (the owner, 31 Dec 2026, photo 1).
   What the owner saw: on the plan of an Auto design an LCP, L907, stood with its NAP on the last pole of a road that ends there. No branch can leave it later.
   The owner: "shows an LCP and NAP at dead end roads, can we not put the LCP on the end of road as much as possible? since LCP will have future branches."
   Found: 2026-12-31. Fixed in: Beta 8.0 / 2.46.0.
   The rules: with the same number of LCPs, the design whose LCPs are not at the end of a road is taken; an LCP that is the only one of its sub-feeder goes to the closure of the feeder its sub-feeder leaves; no LCP more for it, no NAP beyond its limit,
   and never an LCP in a box of its own. Where all the NAPs of an LCP are at road ends there is no other place for it.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every street and pole is made up.
   Run: node --test tests/regression/odn-auto-design-lcp-not-at-a-dead-end.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), L = require('../../app/modules/odn/link.js'), O = require('../../app/modules/odn/odn.js'), X = require('../../app/modules/odn/spl.js'), W = require('./_odntown.cjs');
const meta = (ver) => ({ net: 'odn', odn: { ver, nap: 16, ord: 1 } }), des = (I, ver) => { const D = L.design(I, { meta: meta(ver) }); assert.equal(D.why, undefined); return D; };
/** Is this LCP on the last pole of its cable, with no more than 75 m of road past it? */
function atEnd(D, l) {
  const by = new Map(D.P.records.map((r) => [r.id, r])), go = new Set(); D.runs.forEach((r) => r.path.forEach((id, i) => { if (id !== l.pole) return; if (i) go.add(r.path[i - 1]); if (i < r.path.length - 1) go.add(r.path[i + 1]); })); if (go.size !== 1) return false;
  const p = by.get(l.pole), q = by.get([...go][0]), seen = new Set([l.pole]), st = [l.pole]; let far = 0; while (st.length) for (const e of D.X.adj[st.pop()] || []) { const z = D.X.by[e.to]; if (seen.has(e.to) || !z || O.dist(z, p) >= O.dist(z, q)) continue; seen.add(e.to); far = Math.max(far, O.dist(z, p)); st.push(e.to); } return far <= 75;
}
/** A main road with the OLT at its start and one street, 40 m from pole to pole, that ends after n poles. */
function street(n, main) {
  const R = [W.olt(-20, 12)], len = n * 40 + 5; for (let i = 0; i < (main || 6); i++) R.push(W.rec(`m${i + 1}`, 10 + i * 40, 7)); for (let i = 1; i <= n; i++) R.push(W.rec(`s${i}`, 126, 7 + i * 40));
  return { records: R, runs: [], spans: [], roads: [W.road([[0, 0], [130, 0], [(main || 6) * 40, 0]], 'Demo Main Road', 'secondary'), W.road([[130, 0], [130, len]], 'Demo Street')], lines: [], areas: [] };
}
for (const ver of [1, 2]) test(`Version ${ver}: five NAPs along a street that ends: two LCPs, none on the last pole`, () => {
  const D = des(W.nap(street(10), ['s2', 's4', 's6', 's8', 's10']), ver); assert.equal(D.T.lcps.length, 2); assert.deepEqual(D.T.lcps.filter((l) => atEnd(D, l)).map((l) => l.pole), []); assert.ok(!D.T.lcps.some((l) => l.pole === 's10'), D.T.lcps.map((l) => l.pole).join()); assert.ok(D.T.naps.every((z) => z.lcp && z.d <= 600.5));
});
for (const ver of [1, 2]) test(`Version ${ver}: one NAP at the end of a street: its LCP in the closure of the feeder at the corner, where a branch can leave later`, () => {
  const D = des(W.nap(street(6), ['s6', 'm6', 'm5']), ver), by = new Map(D.P.records.map((r) => [r.id, r])), fd = new Set(D.T.cables.filter((c) => c.role === 'feeder').flatMap((c) => c.ids)); D.T.lcps.forEach((l) => { assert.ok(!atEnd(D, l), `${l.id} at ${l.pole}`); if (!by.get(l.pole).nap || O.isLcp(by.get(l.pole).boq.napType)) assert.ok(by.get(l.pole).closure && fd.has(l.pole), `${l.id} in a closure of the feeder`); });
});
/** A made-up town whose streets end: a main road, streets of 60 to 480 m off it, some with a short lane. */
function town(rnd) {
  const R = [W.olt(-20, 12)], roads = [], n = 2 + Math.floor(rnd() * 5), xs = []; let x = 60, k = 0; for (let i = 0; i < n; i++) { xs.push(x); x += 80 + rnd() * 160; } const end = x - 40;
  roads.push(W.road([[0, 0], ...xs.map((q) => [q, 0]), [end, 0]], 'Demo Main Road', 'secondary')); for (let q = 10; q < end; q += 40) R.push(W.rec(`m${++k}`, q, 7));
  xs.forEach((q, i) => { const up = rnd() < 0.6 ? 1 : -1, len = 60 + rnd() * 420, st = [[q, 0], [q, up * len]]; let lane = null, c = 0; if (rnd() < 0.4 && len > 200) { const y = len * (0.3 + rnd() * 0.5); lane = [y, (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 35)]; st.splice(1, 0, [q, up * y]); }
    roads.push(W.road(st, `Demo Street ${i + 1}`)); for (let y = 40; y <= len; y += 40) R.push(W.rec(`s${i}_${++c}`, q - 4, up * y)); if (lane) { roads.push(W.road([[q, up * lane[0]], [q + lane[1], up * lane[0]]], `Demo Lane ${i + 1}`)); R.push(W.rec(`l${i}`, q + lane[1] * 0.95, up * lane[0] + 4)); } });
  return { records: R, runs: [], spans: [], roads, lines: [], areas: [] };
}
/* (the LCPs of 200 towns before the fix: as many, and 50 and 29 of them at a dead end; now 9 and 9) */
for (const [ver, lcps] of [[1, 730], [2, 659]]) test(`Version ${ver}, 200 made-up towns whose streets end: no LCP more than before, few at a dead end, spliced by the rules`, () => {
  let s = 17, n = 0, all = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, bad = [];
  for (let i = 0; i < 200; i++) {
    const I = town(rnd), K = I.records.filter((r) => r.element === 'Pole' && rnd() < 0.12 + 0.25 * rnd()).map((r) => r.id); if (!K.length) continue; W.nap(I, K); const D = des(I, ver), by = new Map(D.P.records.map((r) => [r.id, r])), fd = new Set(D.T.cables.filter((c) => c.role === 'feeder').flatMap((c) => c.ids)), nap = new Set(O.boxes(D.P, {}).filter((b) => !b.lcp).map((b) => b.pole)); n++; all += D.T.lcps.length;
    assert.ok(D.T.naps.every((z) => z.lcp), `town ${i}: every NAP has its LCP`); D.T.lcps.forEach((l) => { assert.ok(nap.has(l.pole) || (by.get(l.pole).closure && fd.has(l.pole)), `town ${i}: ${l.id} in a box of its own`); if (atEnd(D, l)) bad.push(D.T.naps.filter((z) => z.lcp === l.key).length); });
    const B = X.plan(D.P, { odn: { ver, nap: 16 } }, {}); assert.deepEqual(B.issues.filter((x) => x.bad && !/No ODF/.test(x.t)).map((x) => x.t), [], `town ${i}`);
  }
  assert.ok(n > 195, `${n} towns`); assert.equal(all, lcps, 'as many LCPs as before'); assert.ok(bad.length <= all * 0.02, `${bad.length} of ${all} LCPs at a dead end`);
});
