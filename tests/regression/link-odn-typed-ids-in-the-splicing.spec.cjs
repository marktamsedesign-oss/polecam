/* Regression test (data link 27; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: a NAP ID or an LCP ID typed on the record was printed on the plan and in the
   KMZ, but the splicing page, its drawings, the fiber table and the loss form had the app's own number, and nothing said so.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule (the owner's choice): the ID a person typed is the box's name everywhere. The app's number still decides the fiber, the ODF port and the order. A NAP with no typed ID keeps the
   app's name under an LCP with a typed one. Two boxes with one name: said on the ODN network page and in the splicing's things to fix.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-typed-ids-in-the-splicing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** A box's ID typed in its pole's form (the first box, or the second). */
const type = (page, pole, v, second) => K.edit(page, pole, ([t, s]) => { const i = document.getElementById(s ? 'nap2Id' : 'napId'); if (!i.value) throw new Error('no ID in the box yet'); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, [v, second]);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a NAP's and an LCP's typed IDs in every place, typed again: all follow; two the same: said`, { timeout: 240000 }, async () => {
  const P = `DEMO LINK TYPED ${dn}`, L = W.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const everywhere = async (want, gone) => {
    const X = { records: await K.onRecords(page) }, n = await K.networkPage(page); X.network = n.names; X.plan = await K.onPlan(page); const kmz = await K.inKmz(page); X.kmz = kmz.names; const fr = await Q.openSplicing(page), s = await K.onSplicing(fr), F = await K.lossForm(page, fr); X.splicing = s.names; X.form = F.names; await fr.click('#doneBtn'); await page.waitForTimeout(400);
    for (const [k, o] of Object.entries(X)) assert.deepEqual(o, k === 'form' ? K.naps(want) : want, `${k}`); assert.deepEqual([s.ports['DP-A2'], s.ports['DP-A5'], s.ports['DP-B2']], [2, 3, 14], 'the ODF ports, by the app\'s numbers');
    for (const k of ['sld', 'det']) for (const id of [want['DP-A6 NAP'], want['DP-B2 LCP']]) assert.ok(s.draw[k].some((t) => t.toUpperCase().includes(id)), `${id} on the ${k} drawing`);
    const told = n.words.split('\n').filter((t) => gone.some((g) => t.includes(g))); assert.ok(told.every((t) => /the app’s number|the app's number/.test(t)), `the network page tells the app's number as that: ${told}`);
    for (const g of gone) { assert.ok(!s.page.includes(g), `${g} not on the splicing page`); for (const k of ['sld', 'det']) assert.ok(!s.draw[k].some((t) => t.includes(g)), `${g} not on the ${k} drawing`); assert.ok(!JSON.stringify(s.ftp).includes(g), `${g} not in the fiber table`); assert.ok(!F.words.some((t) => t.includes(g)) && !F.sheets.some((t) => t.includes(g)), `${g} not in the loss form`); assert.ok(!kmz.kml.includes(g), `${g} not in the KMZ`); }
    return { n, s };
  };
  try {
    await N.synced(page); await type(page, 'DP-A6', 'TYPED-07'); await type(page, 'DP-B2', 'LCP-DEMO');
    const want = K.sorted({ ...K.DEMO, 'DP-A6 NAP': 'TYPED-07', 'DP-B2 LCP': 'LCP-DEMO' }); await everywhere(want, ['L902_N02']); /* (L906's NAPs with no typed ID keep the app's names, so L906 stays in them) */
    if (dn === 'computer') {
      await type(page, 'DP-A6', 'TYPED-08'); await type(page, 'DP-B2', 'LCP-DEMO2'); await everywhere(K.sorted({ ...want, 'DP-A6 NAP': 'TYPED-08', 'DP-B2 LCP': 'LCP-DEMO2' }), ['L902_N02', 'TYPED-07']);
      await type(page, 'DP-A7', 'TYPED-08'); const n = await K.networkPage(page), re = /TYPED-08.*(DP-A6.*DP-A7|DP-A7.*DP-A6)/; assert.ok(n.notes.some((t) => re.test(t)), `the network page: ${n.notes}`); const fr = await Q.openSplicing(page), s = await K.onSplicing(fr); assert.ok(s.fix.some((t) => re.test(t)), `the splicing's things to fix: ${s.fix}`);
    }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
