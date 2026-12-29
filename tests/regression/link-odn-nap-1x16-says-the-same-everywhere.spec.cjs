/* Regression test (data links 24, 27, 33, 37 and 40). The owner, 29 Dec 2026 (photos 5 to 8): "the NAP on the pole shows 1:16 but on the details splicing it shows 2x1:8.. it should not be. it should be 1:16 only."
   Found: 2026-12-29. Fixed in: Beta 7.83 / 2.45.85.
   The rule, for a project of either version that was there before this one: a NAP 1x16 on a pole is one 1:16 on the pole's record, on the ODN network page, on the splicing, on the plan and in the BOQ. One set by hand on two
   1:8s on the splicing is said on all of them: "2 × 1:8" on its pole's record and beside its ID on the plan.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnv1.cjs, _odnnet.cjs).
   Run: node --test tests/regression/link-odn-nap-1x16-says-the-same-everywhere.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), K = require('./_link.cjs'), Q = require('./_odnpage.cjs'), V1 = require('./_odnv1.cjs'), V2 = require('./_odnnet.cjs'); let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** What each page says of the NAP on that pole (slot: its box): its record, the network page, the splicing, the plan, the BOQ. */
async function says(page, pole, slot) {
  const id = await page.evaluate((k) => { const V = window.__polecam; return V.points.find((p) => p.project === V.S.project && p.poleId === k).id; }, pole), key = `${id}:${slot}`; await R.closeAll(page); await page.evaluate((i) => window.__polecam.openEditorFor(i), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
  const rec = await page.evaluate((s) => { const t = document.getElementById(s === 2 ? 'nap2TypeSel' : 'napTypeSel'), h = document.getElementById(s === 2 ? 'nap2Hint' : 'napHint'); return [t.value, h.hidden ? '' : h.textContent.trim()]; }, slot); await R.closeAll(page);
  const net = (await K.networkPage(page)).words.split('\n').map((x) => x.trim()).filter((x) => x.includes(`at ${pole}`) && / · (1:|2 ×)/.test(x)).map((x) => x.split(' · ')[1])[0]; const fr = await Q.openSplicing(page); await fr.click('[data-view="det"]'); await fr.waitForSelector('.osh svg');
  const spl = await fr.evaluate((k) => { const z = window.AskPage.compute().nap[k]; return [z.split, z.id]; }, key); await fr.click('#doneBtn'); await page.waitForTimeout(400); await N.drawing(page); await page.waitForTimeout(500); const T = await page.evaluate(() => window.__polecam.drwPlanList().texts.map((t) => t[0])); await R.closeAll(page);
  const B = (await page.evaluate(() => window.__polecam.boqRows())).filter((r) => r[0] === 'NAP' && /16 ports/.test(r[1]) && !/8 active/.test(r[1])).map((r) => [r[1], r[3]]).sort(); return { rec, net, split: spl[0], id: T.includes(spl[1]), plan: T.filter((t) => t === '2×1:8').length, boq: B, key };
}
for (const [ver, H, pole, slot, n] of [[1, V1, 'DP-A5', 1, 8], [2, V2, 'DP-A5', 2, 9]]) test(`Version ${ver}: one 1:16 on every page; set on two 1:8s: said on every page; back`, { timeout: 240000 }, async () => {
  const P = `DEMO SAME V${ver}`, L = H.toApp(P); delete L.meta.odn.sp; /* (a project of before) */ const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); try {
    await N.synced(page); const a = await says(page, pole, slot); assert.deepEqual(a, { rec: ['NAP 1x16', ''], net: '1:16', split: 1, id: true, plan: 0, boq: [['16 ports (1 × 1:16)', n]], key: a.key });
    let fr = await Q.openSplicing(page); await fr.click('[data-view="sld"]'); await fr.waitForSelector('.osh svg'); await fr.evaluate((k) => window.AskPage.panel().open(`nap:${k}`), a.key); await fr.click('#elp .osplt [data-n="2"]'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const b = await says(page, pole, slot); assert.deepEqual(b, { rec: ['NAP 1x16', '2 × 1:8 in this box, as set on its splicing (else one 1:16).'], net: '2 × 1:8', split: 2, id: true, plan: 1, boq: [['16 ports (1 × 1:16)', n - 1], ['16 ports (2 × 1:8)', 1]], key: a.key }); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
