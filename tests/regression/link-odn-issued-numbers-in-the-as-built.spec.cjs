/* Regression test (data link 28; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: numbers and ODF ports that were
   issued with an exported splicing change on the As-Built when a planned LCP was not built.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before).
   The rule: what an export issued (the LCPs' numbers and fibers, the NAPs' names) is kept in the project, goes with an As-Built started from it, and stays when a box is taken off.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-issued-numbers-in-the-as-built.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

test('the splicing exported once, an As-Built started from it, the first LCP and its NAP not built: L902 and L906 keep their numbers and ports', async () => {
  const P = 'DEMO LINK ISSUED', B = 'DEMO LINK ISSUED BUILT', L = W.toApp(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); let fr = await Q.openSplicing(page); await K.exported(page, fr, 'pdf'); await Q.saved(page, fr); assert.equal((await Q.kept(page, P)).A.locked, true); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); assert.deepEqual(await K.onRecords(page), K.DEMO, 'the As-Built as planned');
    await K.takeBoxes(page, 'DP-A2'); const rec = await K.onRecords(page), want = Object.fromEntries(Object.entries(K.DEMO).filter(([k]) => !/^DP-A2 /.test(k)));
    assert.deepEqual(rec, want, 'the records'); fr = await Q.openSplicing(page); const s = await K.onSplicing(fr);
    for (const p of ['DP-A5', 'DP-B2']) assert.equal(s.names[`${p} LCP`], want[`${p} LCP`], `${p} in the splicing`); assert.deepEqual([s.ports['DP-A5'], s.ports['DP-B2']], [3, 14], 'the ODF ports'); assert.equal(s.names['DP-A6 NAP'], 'L902_N02'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
