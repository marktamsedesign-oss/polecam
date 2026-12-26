/* Regression test (data link 34; the owner's gap 37, 26 Dec 2026). What the user saw: a power meter test approved by Maria; the ± beside the reference, the cable length and the number of splices changed its loss or its
   budget, and her name stayed on it with nothing said.
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: what changes a loss or a budget on an approved test takes the approval from the app (witA) off, and says so: the ± and the button that copies a reference with the words for a reading, the length and the
   splices (typed, tapped, set back to the plan) with the words for the budget. Undo brings the value and the name back. The project's wavelength and loss values leave it (the owner's choice), as do the ODF slot, the
   remarks, the same length again, and an approver's name typed by hand.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-approval-ends-with-reference-length-splices.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const M = require('./_opm.cjs'), R = M.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const OPM = { ref: 3, t: { 1: [-19, null], 2: [-19.2, null] }, by: 'Juan Demo', byd: '2026-12-25', wit: 'Maria Demo', witd: '2026-12-25', witA: 1 }, MARIA = ['Maria Demo', '2026-12-25', 1], NONE = [undefined, undefined, undefined];
const READ = 'The readings changed after the approval: it is taken off. Approve them again.', BUDGET = 'The loss budget changed after the approval: it is taken off. Approve the test again.';
const state = async (page) => { const h = await M.rec(page, 'DP-A3'); return { w: [h.wit, h.witd, h.witA], by: h.by, task: await page.evaluate((p) => !!window.__polecam.S.meta[p].approval, M.P) }; }, more = (fr) => fr.$$eval('.dlg details', (L) => L.forEach((e) => { e.open = true; }));
/** The approved test, opened; o: { opm, others, box: on the splicing page }. f(page, fr, said). */
async function on(o, f) {
  const x = await M.open(env, { dev: R.TABLET, opm: { 'DP-A3': { ...OPM, ...(o.opm || {}) }, ...(o.others || {}) }, meta: { approval: { n: 'Maria Demo', at: '2026-12-25T02:00:00Z' } }, at: o.box ? '' : 'DP-A3' }), { page, ctx, errors } = x; let fr = x.fr;
  try { if (o.box) { fr = await M.Q.openSplicing(page); await fr.click('[data-by="loss"]'); await fr.click('.olrow[data-nap$="a3:1"]'); } await more(fr); const said = await M.listen(fr); await f(page, fr, said); assert.deepEqual(errors, []); } finally { await ctx.close(); }
}
const loss = (fr) => fr.$$eval('#olFig b', (L) => L.map((e) => e.textContent.replace('−', '-')));

test('the ±: the approval of the test and of the project are off, and it is said; Undo brings the reference and the name back', { timeout: 200000 }, () => on({ box: true }, async (page, fr, said) => {
  assert.equal((await loss(fr))[1], '-22.10 dB'); await M.tap(page, fr, '.dlg [data-act="lpm"]'); assert.equal((await loss(fr))[1], '-16.10 dB'); assert.equal((await M.rec(page, 'DP-A3')).ref, -3); assert.deepEqual(await state(page), { w: NONE, by: 'Juan Demo', task: false }); assert.ok((await said()).includes(READ), await said());
  await fr.click('.dlg .x'); await fr.click('#undoBtn'); await M.Q.saved(page, fr); assert.equal((await M.rec(page, 'DP-A3')).ref, 3); assert.deepEqual(await state(page), { w: MARIA, by: 'Juan Demo', task: false });
}));

test('the length typed; one splice more; the splices as on the plan again: off, with the words for the budget', { timeout: 240000 }, async () => {
  await on({}, async (page, fr, said) => { await M.type(page, fr, 'km', '2.5'); assert.deepEqual(await state(page), { w: NONE, by: 'Juan Demo', task: false }); assert.ok((await said()).includes(BUDGET), await said()); assert.equal(await fr.inputValue('[data-opm="wit"]'), '', 'the form too'); });
  await on({}, async (page, fr, said) => { await fr.click('.dlg [data-act="lsp"][data-d="1"]'); await M.Q.saved(page, fr); assert.deepEqual((await state(page)).w, NONE); assert.ok((await said()).includes(BUDGET), await said()); });
  await on({ opm: { sp: 5, km: 2.5 } }, async (page, fr, said) => { await fr.click('.dlg [data-act="lsp0"]'); await M.Q.saved(page, fr); assert.deepEqual((await state(page)).w, NONE); assert.ok((await said()).includes(BUDGET), await said()); });
  await on({ opm: { sp: 5, km: 2.5 } }, async (page, fr, said) => { await fr.click('.dlg [data-act="lkm0"]'); await M.Q.saved(page, fr); assert.deepEqual((await state(page)).w, NONE); assert.ok((await said()).includes(BUDGET), await said()); });
});

test('the slot, the remarks, the same length again, the wavelength: her name stays, nothing said; a name typed by hand stays too', { timeout: 200000 }, async () => {
  await on({ opm: { km: 2.5 }, box: true }, async (page, fr, said) => { await M.type(page, fr, 'slot', '7'); await M.type(page, fr, 'rem', 'made up'); await M.type(page, fr, 'km', '2.5'); await fr.click('.dlg .x'); await fr.click('[data-act="wave"][data-w="1310"]'); await M.Q.saved(page, fr); assert.deepEqual((await state(page)).w, MARIA); assert.doesNotMatch(await said(), /taken off/); });
  await on({ opm: { witA: undefined } }, async (page, fr, said) => { await M.tap(page, fr, '.dlg [data-act="lpm"]'); await M.type(page, fr, 'km', '2.5'); assert.deepEqual((await state(page)).w, ['Maria Demo', '2026-12-25', undefined]); assert.doesNotMatch(await said(), /taken off/); });
});

test('the button that copies the reference, with a tester’s name typed by hand: off, and said', { timeout: 200000 }, () => on({ opm: { ref: undefined, byA: 1 }, others: { 'DP-D1': { ref: 3, t: { 1: [-19, null] }, by: 'Ana Demo', byd: '2026-12-25' } } }, async (page, fr, said) => {
  await M.tap(page, fr, '.dlg [data-act="lsame"]'); const h = await M.rec(page, 'DP-A3'); assert.deepEqual([h.ref, h.by], [3, 'Ana Demo']); assert.deepEqual((await state(page)).w, NONE); assert.ok((await said()).includes(READ), await said());
}));
