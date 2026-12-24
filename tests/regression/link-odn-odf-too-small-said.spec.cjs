/* Regression test (data links 24 and 29; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: an ODF with fewer ports than the legs need was said on the splicing page only; the
   BOQ listed a 12F ODF beside 24 terminations.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (the size changed on the splicing page: already there, the owner's request H of this beta).
   The rule: said in the same words on the ODN network page, in the splicing's things to fix and in the checks before an export; the ODF's size changed on the splicing page is the record's and the BOQ's.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-odf-too-small-said.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const SAY = 'ODF-01 has 12 ports and the legs need 24';

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: a 12F ODF for two legs: said in three places; made 24F on the splicing page, said nowhere; Undo`, { timeout: 180000 }, async () => {
  const P = `DEMO LINK ODF ${dn}`, L = W.toApp(P, { box: (id) => (id === 'odf' ? { boq: { odf: '12F', conn: 'APC' } } : null) }), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const odf = () => page.evaluate(() => [window.__polecam.points.find((p) => p.poleId === 'ODF-01').boq.odf, window.__polecam.boqRows().filter((r) => r[0] === 'ODF').map((r) => r[1]).join()]), has = (L2) => L2.filter((t) => t.includes(SAY)).length;
  const two = async () => [has((await K.networkPage(page)).notes), has((await K.exportChecks(page)).filter((c) => !c.ok).map((c) => c.t))];
  try {
    await N.synced(page); assert.deepEqual(await two(), [1, 1], 'the network page, before an export'); assert.deepEqual(await odf(), ['12F', '12F APC']);
    let fr = await Q.openSplicing(page), s = await K.onSplicing(fr); assert.equal(has(s.fix), 1, 'the splicing');
    /* its size on the splicing page: the ODF's own card on the single line, opened as a double-click does */
    const size = async (v) => { await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((r) => window.AskPage.panel().open(r), `pt:${L.id('odf')}`); await fr.selectOption('[data-eown="size"]', String(v)); await Q.saved(page, fr); await page.keyboard.press('Escape'); await page.waitForTimeout(200); };
    await size(24); assert.equal(has((await K.onSplicing(fr)).fix), 0, 'nothing to fix'); assert.deepEqual(await odf(), ['24F', '24F APC'], 'the record and the BOQ'); await fr.click('#undoBtn'); await Q.saved(page, fr); assert.deepEqual(await odf(), ['12F', '12F APC'], 'Undo'); assert.equal(has((await K.onSplicing(fr)).fix), 1);
    await size(24); await fr.click('#doneBtn'); await page.waitForTimeout(500); assert.deepEqual(await two(), [0, 0], 'said nowhere any more'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
