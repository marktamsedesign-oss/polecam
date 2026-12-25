/* Regression test (the owner's ODN prompts, session 2, D21). What was asked: the network type and the ODN settings are the same for everyone: they go in a
   shared project (Replace and Keep both) and an As-Built made from an As-Plan takes them.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Every name, number and place is made up.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('shared: the network type and the ODN settings go in the file; Replace and Keep both take them', async () => {
  const net = 'odn', odn = { ver: 2, nap: 8, loops: true };
  const X = await R.shareRound(env, 'DEMO ODN SHARED', { metaA: { mode: 'survey', purpose: 'As-plan', net, odn }, metaB: { mode: 'survey', purpose: 'As-plan' } });
  try { assert.equal(X.mine.net, undefined, 'their older copy had none'); for (const [w, m] of [['Replace', X.replaced], ['Keep both', X.both]]) assert.deepEqual([m.net, m.odn], [net, odn], w); } finally { await X.close(); }
});

test('an As-Built made from an As-Plan takes its network type and ODN settings, shown and not asked again', async () => {
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { 'DEMO ODN PLAN': N.lineProject('DEMO ODN PLAN', 'L12', 0.5, { net: 'odn', odn: { ver: 2, nap: 8 } }) } });
  try {
    const seen = await N.newProject(page, { name: 'DEMO ODN BUILT', purpose: 'As-built', from: 'DEMO ODN PLAN', see: async (p) => [await N.chips(p, 'npNetChips'), await N.chips(p, 'npOdnNap')] });
    assert.deepEqual(seen, [['CORE!', 'ACCESS!', 'ODN*'], ['1 × 1:16!', '2 × 1:8!', '1 × 1:8*']]); const m = await R.metaOf(page, 'DEMO ODN BUILT'); assert.equal(m.net, 'odn'); const { tree, ...o } = m.odn; assert.deepEqual(o, { ver: 2, nap: 8 }); assert.deepEqual(errors, []); // (tree: the network as the app works it out from the route, odn-nap-ids.spec.cjs)
  } finally { await ctx.close(); }
});
