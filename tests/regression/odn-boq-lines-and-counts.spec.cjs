/* Regression: an ODN project's BOQ counts its LCPs, its NAPs by size, its lines (NAPs x 16 or 8) and its feeder and sub-feeder cables; ACCESS as before.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's session 5: "lines = NAPs x their ports".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   (Beta 7.77 / 2.45.79, the owner: "NAP box only holds 16 ports, meaning it is either 1 1:16 or 2 1:8"; an 1x8 is one box with 8 of its 16 ports active; "how many 1:4 and how many 1:8 or 1:16": the NAP
   rows say the box and its splitters, and each splitter has its own row.)
   Checked in the app with the made-up network (_odnnet.cjs), one of its NAPs a 1:8: the rows and their numbers, the cables' metres the same as the survey quantities
   (FIBER_n) rounded up; the same route on ACCESS has its old rows and no new one. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), O = require('../../app/modules/odn/odn.js');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const box = (id) => (id === 'a7' ? { boq: { napType: 'NAP 1x8', napSt: 'New' } } : null), rows = (page) => page.evaluate(() => window.__polecam.boqRows()), pick = (B, re) => B.filter((r) => re.test(r[0])).map((r) => r.slice(0, 4));

test('the ports of a NAP: 16, or 8 for a 1:8', () => { assert.deepEqual(['NAP 1x16', 'NAP 1x8', '', 'NAP changed to 1:16'].map((t) => O.ports(t)), [16, 8, 16, 16]); });
test('ODN: LCPs, NAPs by size, lines, cables by feeder', async () => {
  const P = 'DEMO ODN BOQ', L = W.toApp(P, { box }), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const B = await rows(page), F = Object.fromEntries((await page.evaluate(() => window.__polecam.fibQty())).filter((r) => /^FIBER_\d/.test(r[0])).map((r) => [r[0], Math.ceil(r[1])]));
    assert.deepEqual(pick(B, /^(LCP|NAP|Lines|Splitter)$/), [['LCP', '1x4', 'New', 3], ['Splitter', '1:4', 'LCP', 3], ['NAP', '16 ports (1 × 1:16)', 'New', 8], ['Splitter', '1:16', 'NAP', 8], ['Lines', 'NAP 1:16, 16 each', 'New', 8 * 16], ['NAP', '16 ports (1 × 1:8, 8 active)', 'New', 1], ['Splitter', '1:8', 'NAP', 1], ['Lines', 'NAP 1:8, 8 each', 'New', 8]]);
    assert.deepEqual(pick(B, /cable$/), [['Feeder cable', '72C', 'metres, with its loops', F.FIBER_1], ['Sub-feeder cable', '12C', 'metres, with its loops', F.FIBER_2 + F.FIBER_3 + F.FIBER_4]]); assert.ok(F.FIBER_1 > 200);
    assert.equal(pick(B, /^Closure$/).length, 1); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('ACCESS: the rows as before', async () => {
  const P = 'DEMO ACC BOQ', L = W.toApp(P, { box, meta: { net: 'access', odn: undefined } }), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try { await page.waitForTimeout(1200); const B = await rows(page); assert.deepEqual(pick(B, /^(LCP|NAP|Lines|.*cable)$/), [['NAP', 'LCP 1x4', 'New', 3], ['NAP', 'NAP 1x16', 'New', 8], ['NAP', 'NAP 1x8', 'New', 1]]); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
