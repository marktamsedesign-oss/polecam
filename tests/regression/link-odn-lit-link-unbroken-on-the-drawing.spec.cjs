/* Regression test (data link 37), the Map's and the Drawing's part of odn-lit-link-unbroken-by-eye.test.cjs. The owner, 29 Dec 2026 (photo 3): "on the map we can see the lighter does not show continue its highlight"; (photo 7) "on
   the same highight, map shows there is a gap that there is no cable drawing between the NAP and the closure". The light went from pole to pole, off the cable, wherever the plan puts something into a cable's line (a pull-off, a
   pole it passes), and a cable that starts in a closure had no line to the box on that closure's own pole.
   Found: 2026-12-29. Fixed in: Beta 7.84 / 2.45.86.
   The rule: for every NAP, in both versions, the light on the Drawing is one unbroken line on the cables as drawn, from the ODF to the NAP's box; on the Map along the poles of the same cables; the cable between a closure and the
   box on its pole is drawn. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnroads.cjs, _odncorner.cjs).
   Run: node --test tests/regression/link-odn-lit-link-unbroken-on-the-drawing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnroads.cjs'), C = require('./_odncorner.cjs'), { R, N, W, NAPS } = H, onClo = () => { const I = W.nap(W.town({ nx: 3, ny: 2 }), NAPS.concat('m1')); I.records = I.records.filter((r) => !['m11', 'm12', 's3_1'].includes(r.id)); return I; }; /* (a NAP on the first closure's pole) */ let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const dSeg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l)) : 0; return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y); };
const near = (p, V) => V.reduce((m, q, i) => (i ? Math.min(m, dSeg(p, V[i - 1], q)) : m), Infinity);
/** Each NAP lit: { id, W: the lit lines, at: its box, segs } */
const every = (page) => page.evaluate(async () => { const V = window.__polecam, T = V.odn.tree(), out = [], M = V.drwMv().items; for (const z of T.naps) { await V.lit.set({ nap: z.key }); const id = z.key.split(':')[0], m = M.find((x) => x.id === `nap:${id}`); out.push({ id: z.id, W: V.lit.ways(), box: m ? m.anchor && m.box ? [m.box[0], m.box[1], Math.max(m.box[2], m.box[3])] : null : null, segs: V.lit.segs().map((s) => s.ids) }); } await V.lit.set(null); return { L: out, lines: V.lit.lines().map((l) => ({ V: l.V, jump: !!l.jump, id: l.ids[0] })), clo: V.points.filter((p) => p.project === V.S.project && p.closure && (p.nap || p.nap2)).map((p) => String(p.id)) }; });
function check({ L, lines, clo }, w) {
  assert.ok(L.length > 1, w); for (const z of L) { assert.ok(z.W.length, `${w}, ${z.id}: lit`); assert.ok(z.box, `${w}, ${z.id}: its box`);
    /* one line: from the first, every other touches one that is reached */
    const on = [z.W[0]], left = z.W.slice(1); for (let more = true; more;) { more = false; for (let i = left.length - 1; i >= 0; i--) { const P = left[i]; if (on.some((Q) => near(P[0], Q) < 0.6 || near(P[P.length - 1], Q) < 0.6 || near(Q[0], P) < 0.6 || near(Q[Q.length - 1], P) < 0.6)) { on.push(P); left.splice(i, 1); more = true; } } } assert.deepEqual(left.map((P) => P[0].map(Math.round)), [], `${w}, ${z.id}: a piece that stands alone`);
    assert.ok(z.W.some((P) => near(z.box, P) < z.box[2] / 2 + 0.8), `${w}, ${z.id}: up to its box`);
    /* on the cables as drawn */
    let off = 0; z.W.forEach((P) => P.forEach((q, i) => { if (!i) return; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) / 3)); for (let k = 0; k <= n; k++) { const p = [P[i - 1][0] + (q[0] - P[i - 1][0]) * k / n, P[i - 1][1] + (q[1] - P[i - 1][1]) * k / n]; off = Math.max(off, Math.min(...lines.map((l) => near(p, l.V)))); } })); assert.ok(off < 3.5, `${w}, ${z.id}: ${off.toFixed(1)} m off the drawn cable`); }
  clo.forEach((id) => assert.ok(lines.some((l) => l.jump && l.id === id), `${w}: the cable from the closure to the box on its pole is drawn`));
}
for (const ver of [1, 2]) test(`Version ${ver}: a made-up town, and a corner with a pull-off: every NAP lit without a gap, on the cables as drawn`, { timeout: 240000 }, async () => {
  for (const [w, o] of [['town', { I: onClo() }], ['corner', { I: C.corner() }]]) { const { page, ctx, errors } = await H.open(env, `DEMO LIT ${w} ${ver}`, { ...o, ver, seed: N.SEED }); try { await H.design(page); if (w === 'corner') assert.ok(await page.evaluate(() => window.__polecam.points.some((x) => x.element === 'Pull-off')), 'a pull-off there'); await N.drawing(page); await page.waitForTimeout(700); const D = await every(page); check(D, `${w}, Version ${ver}`); if (w === 'town') assert.ok(D.clo.length, 'a closure and a box on one pole'); assert.deepEqual(errors, []); } finally { await ctx.close(); } }
});
