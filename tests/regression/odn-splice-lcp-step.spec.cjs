/* Regression: the LCP step on the ODN splicing page: each LCP's feed and its four outputs, changed by tapping, never typing; Undo brings each back; view only: nothing changes.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D9): "A new step on the splicing page: the feeder fiber into the LCP, then each split fiber to its next fiber or to a NAP's 1:16."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up network. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: an output to another NAP by tap, on another fiber, capped; Undo brings each back; the LCP's own fiber: its number and the IDs follow`, async () => {
  const P = 'DEMO ODN STEP', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    const fr = await Q.openSplicing(page), k1 = L.id('a2') + ':1', k2 = L.id('a5') + ':1', tap = async (s) => { await fr.click(s); await page.waitForTimeout(150); };
    assert.equal(await Q.row(fr, k1, 1), 'L901_N02 | DP-A3 · 1:16 · F1 of SUB-FEEDER 1'); assert.equal(await Q.row(fr, k1, 4), 'L901_N01 | its own 1:16, on this pole'); assert.equal(await Q.row(fr, k2, 3), 'Capped | No NAP on this output'); assert.equal((await Q.kept(page, P)).A, null, 'looking saves nothing');
    assert.equal(await fr.evaluate(() => document.querySelectorAll('input,textarea,select').length), 0, 'nothing to type'); const small = await fr.evaluate(() => [...document.querySelectorAll('.orow')].filter((b) => b.getBoundingClientRect().height < 44).length); assert.equal(small, 0, 'rows a finger can tap');
    await tap(`[data-act="out"][data-lcp="${k1}"][data-out="1"]`); await tap(`#ovl [data-nap="${L.id('d1')}:1"]`); assert.equal(await Q.row(fr, k1, 1), 'L901_N03 | DP-D1 · 1:16 · F2 of SUB-FEEDER 3'); assert.equal(await Q.row(fr, k1, 2), 'L901_N02 | DP-A3 · 1:16 · F1 of SUB-FEEDER 1', 'the two change places');
    await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).A, { started: true, outs: { [k1]: { 1: { to: L.id('d1') + ':1' }, 2: { to: L.id('a3') + ':1' } } } }); await tap('#ovl .btnrow [data-act="close"]'); await tap('#undoBtn'); assert.equal(await Q.row(fr, k1, 1), 'L901_N02 | DP-A3 · 1:16 · F1 of SUB-FEEDER 1', 'Undo'); await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).A, {});
    await tap('#redoBtn'); assert.match(await Q.row(fr, k1, 1), /^L901_N03/); await tap('#undoBtn'); await tap(`[data-act="out"][data-lcp="${k2}"][data-out="1"]`); await tap('#ovl [data-act="outf"][data-f="9"]'); assert.match(await Q.row(fr, k2, 1), /F9 of SUB-FEEDER 1$/); await tap('#ovl [data-act="setout"][data-nap=""]'); assert.equal(await Q.row(fr, k2, 1), 'Capped | No NAP on this output'); await tap('#ovl .btnrow [data-act="close"]');
    assert.match(await fr.textContent('#oBad'), /L902_N02 \(DP-A6\) has no light/); await tap('#undoBtn'); await tap('#undoBtn'); assert.match(await Q.row(fr, k2, 1), /F1 of SUB-FEEDER 1$/); assert.equal(await fr.evaluate(() => !!document.getElementById('oBad')), false);
    /* two lights: said at once; tapping the note opens that output */
    await tap(`[data-act="out"][data-lcp="${k1}"][data-out="1"]`); await tap('#ovl [data-act="outf"][data-f="3"]'); assert.match(await fr.textContent('#ovl .msg.bad'), /F3 of SUB-FEEDER 1 carries two lights/); await tap('#ovl .btnrow [data-act="close"]'); await tap('#oBad .onote'); assert.match(await fr.textContent('#ovl h2'), /^L901 · output 1$/); await tap('#ovl .btnrow [data-act="close"]'); await tap('#undoBtn');
    /* the LCP's own fiber: L902 to F5 is L904; the IDs on the plan follow; Undo */
    await tap(`[data-act="feed"][data-lcp="${k2}"]`); await tap('#ovl [data-act="setfeed"][data-f="5"]'); await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).lcp, { [k2]: { f: 5 } }); assert.equal(await page.evaluate((id) => window.__polecam.points.find((p) => p.id === id).nap2Id, L.id('a5')), 'L904_N01'); await tap('#ovl .btnrow [data-act="close"]'); await tap('#undoBtn'); await Q.saved(page, fr); assert.equal(await page.evaluate((id) => window.__polecam.points.find((p) => p.id === id).nap2Id, L.id('a5')), 'L902_N01'); assert.equal((await Q.kept(page, P)).lcp, null);
    /* the rules: a step up, back to the company's */
    await tap('#rulesBtn'); await tap('#ovl [data-act="rfib"][data-rk="outs"][data-i="0"][data-d="1"]'); await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).rules, { outs: [2, 2, 3] }); await tap('#ovl [data-act="rdef"]'); await Q.saved(page, fr); assert.equal((await Q.kept(page, P)).rules, null); await tap('#ovl .btnrow [data-act="close"]');
    /* the phone's Back closes a box first, then the page; open again: as left */
    await tap(`[data-act="out"][data-lcp="${k1}"][data-out="2"]`); assert.equal(await fr.evaluate(() => window.AskPage.back()), true); assert.equal(await fr.evaluate(() => window.AskPage.back()), false); await fr.click('#doneBtn'); await page.waitForTimeout(500); assert.ok(await page.evaluate(() => document.getElementById('spliceSheet').hidden)); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('work the coordinator accepted: the page is view only, nothing is changed', async () => {
  const P = 'DEMO ODN SEEN', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, team: { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } } } } } });
  try { const fr = await Q.openSplicing(page); assert.match(await fr.textContent('#viewOnly'), /^View only: .*accepted by DEMO COORDINATOR/); const was = await Q.kept(page, P); await fr.click(`[data-act="out"][data-lcp="${L.id('a2')}:1"][data-out="1"]`).catch(() => {}); assert.equal(await fr.evaluate(() => { const b = [...document.querySelectorAll('#ovl [data-act="setout"], #ovl [data-act="outf"], [data-act="keep"]')].filter((x) => !x.disabled); b.forEach((x) => x.click()); return [...document.querySelectorAll('[data-act="keep"]')].length; }), 0, 'no Keep button'); await Q.saved(page, fr); assert.ok(await fr.evaluate(() => document.getElementById('undoBtn').disabled)); assert.deepEqual(await Q.kept(page, P), was); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
