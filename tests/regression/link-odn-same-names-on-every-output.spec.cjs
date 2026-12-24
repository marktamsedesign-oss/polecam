/* Regression test (data links 25, 27, 33; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: a NAP or an LCP with one name on
   the plan and another in the splicing, the fiber table or the power meter form, so the team on site splices the wrong box.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before).
   (beta 7.76, with data link 27's fix: a typed ID is that name too: the second test.)
   The rule: one box, one name, in every place it is shown: its record, the ODN network page, the plan, the KMZ, the splicing page, both splicing drawings, the fiber table and the loss form.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-same-names-on-every-output.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: the demo network's three LCPs and nine NAPs have the same name in every place`, async () => {
  const P = 'DEMO LINK NAMES', L = W.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); assert.deepEqual(await K.onRecords(page), K.DEMO, 'the records'); assert.deepEqual((await K.networkPage(page)).names, K.DEMO, 'the ODN network page'); assert.deepEqual(await K.onPlan(page), K.DEMO, 'the plan');
    const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr); assert.ok((await Q.kept(page, P)).A, 'the splicing kept'); const s = await K.onSplicing(fr);
    assert.deepEqual(s.names, K.DEMO, 'the splicing page and its fiber table'); assert.deepEqual(s.ports, { 'DP-A2': 2, 'DP-A5': 3, 'DP-B2': 14 }, 'the ODF ports');
    for (const [k, w] of [['sld', 'the single line'], ['det', 'the detailed drawing']]) { const t = s.draw[k].join('\n'); for (const n of Object.values(K.DEMO)) assert.ok(new RegExp(`\\b${n}\\b`).test(t), `${w}: ${n}`); assert.deepEqual([...new Set(t.match(/\bL9\d\d_N\d\d\b/g))].sort(), Object.values(K.naps(K.DEMO)).sort(), `${w}: no other NAP`); }
    const l = await K.lossForm(page, fr); assert.deepEqual(l.names, K.naps(K.DEMO), 'the loss form\'s summary'); assert.deepEqual(l.sheets.slice(1).sort(), Object.values(K.naps(K.DEMO)).sort(), 'a sheet for each NAP');
    await fr.click('#doneBtn'); await page.waitForTimeout(500); assert.deepEqual((await K.inKmz(page)).names, K.DEMO, 'the KMZ, the splicing kept'); assert.deepEqual(await K.onPlan(page), K.DEMO, 'the plan, the splicing kept'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a NAP whose ID a person typed: that name in every place, each other box as it was', async () => {
  const P = 'DEMO LINK NAMES TYPED', L = W.toApp(P), T = 'DEMO-NAP-A3', D = K.sorted({ ...K.DEMO, 'DP-A3 NAP': T }), r = L.recs.find((x) => x.poleId === 'DP-A3'); r.napId = T; const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); assert.deepEqual(await K.onRecords(page), D, 'the records'); assert.deepEqual((await K.networkPage(page)).names, D, 'the ODN network page'); assert.deepEqual(await K.onPlan(page), D, 'the plan'); assert.deepEqual((await K.inKmz(page)).names, D, 'the KMZ');
    const fr = await Q.openSplicing(page), s = await K.onSplicing(fr); assert.deepEqual(s.names, D, 'the splicing page and its fiber table'); assert.deepEqual(s.ports, { 'DP-A2': 2, 'DP-A5': 3, 'DP-B2': 14 }, 'the ODF ports');
    for (const [k, w] of [['sld', 'the single line'], ['det', 'the detailed drawing']]) { const t = s.draw[k].join('\n'); for (const n of Object.values(D)) assert.ok(t.includes(n), `${w}: ${n}`); assert.ok(!t.includes('L901_N02'), `${w}: not the app's`); }
    const l = await K.lossForm(page, fr); assert.deepEqual(l.names, K.naps(D), 'the loss form\'s summary'); assert.deepEqual(l.sheets.slice(1).sort(), Object.values(K.naps(D)).sort(), 'a sheet for each NAP'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
