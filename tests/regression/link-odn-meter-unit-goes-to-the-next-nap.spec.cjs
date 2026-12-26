/* Regression test (data links 34 and 47; the owner's gap 35, 26 Dec 2026). What the user saw: a meter set to dB on one NAP; Next: the next NAP was back on dBm, and the button that copies the reference did not copy
   the unit. The same number typed gave 3 dB more loss, and nothing said so.
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: a test with nothing read and no unit set by hand is in the unit of the nearest NAP before it whose unit is known (else after it), and says so when that is dB; nothing is written until a reading is
   typed, which keeps the unit with it. dBm set by hand there stays. The button that copies the reference takes the unit into a test with no reading, and says so where that changes it. A test with readings keeps
   its unit; all in dBm: as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-meter-unit-goes-to-the-next-nap.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const M = require('./_opm.cjs'), R = M.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const N02 = { ref: 3, t: { 1: [-19, null], 2: [-19.2, null] }, u: { 1: [0, null], 2: [0, null] }, un: 1, by: 'Juan Demo', byd: '2026-12-26' }, LINE = 'In dB, as on L901_N02. Check it on the meter.';
const shows = (fr) => fr.$eval('.ophf2 [aria-pressed="true"]', (e) => e.textContent), line = (fr) => fr.evaluate(() => { const e = document.getElementById('olUn'); return e && !e.hidden ? e.textContent.trim() : ''; }), button = (fr) => fr.evaluate(() => { const e = document.querySelector('.dlg [data-act="lsame"]'); return e ? e.textContent : ''; });
const next = async (page, fr) => { await fr.click('.otnav .btn.primary'); await page.waitForTimeout(300); assert.match(await M.text(fr, '.dlg h2'), /^L901_N03/); };

test('dB on one NAP: the next one is in dB, said; the reference copied; the reading keeps the unit', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await M.open(env, { opm: { 'DP-A3': N02 } }); try {
    await M.type(page, fr, 't.3.0', '16.23'); assert.equal(await M.loss(fr, 3), '-16.23 dB'); await next(page, fr);
    assert.deepEqual([await shows(fr), await line(fr), await M.rec(page, 'DP-D1')], ['dB', LINE, null], 'only shown'); assert.equal(await button(fr), 'Reference and names as on L901_N02'); await M.tap(page, fr, '.dlg [data-act="lsame"]'); await M.type(page, fr, 't.1.0', '16.23'); assert.equal(await M.loss(fr, 1), '-16.23 dB');
    const h = await M.rec(page, 'DP-D1'); assert.deepEqual([h.un, h.ref, h.t], [1, 3, { 1: [-16.23, null] }]); assert.equal(await line(fr), '', 'its own now'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('without the button: the loss is there, no reference needed; the line goes with the first reading', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await M.open(env, { opm: { 'DP-A3': N02 }, dev: R.COMPUTER }); try {
    await M.type(page, fr, 't.3.0', '16.23'); await next(page, fr); assert.equal(await line(fr), LINE); await M.type(page, fr, 't.1.0', '16.23'); assert.deepEqual([await M.loss(fr, 1), await line(fr), await shows(fr)], ['-16.23 dB', '', 'dB']); assert.equal((await M.rec(page, 'DP-D1')).un, 1); assert.doesNotMatch(await M.text(fr, '#olFig'), /Reference level missing/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('dBm set by hand on the next NAP stays; the button then says the unit', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr: f0 } = await M.open(env, { opm: { 'DP-A3': N02 } }); let fr = f0; try {
    await M.type(page, fr, 't.3.0', '16.23'); await next(page, fr); await M.tap(page, fr, '.ophf2 [data-v="0"]'); assert.deepEqual([await shows(fr), await line(fr)], ['dBm', '']); assert.equal((await M.rec(page, 'DP-D1')).un, 0); await M.shut(page, fr); fr = await M.test(page, 'DP-D1'); assert.deepEqual([await shows(fr), await line(fr), await button(fr)], ['dBm', '', 'Reference, names and unit as on L901_N02']);
    await M.type(page, fr, 'ref', '3'); await M.type(page, fr, 't.1.0', '19'); assert.equal(await M.loss(fr, 1), '-22.00 dB'); await M.shut(page, fr);
    /* the button, with the unit */ await page.evaluate(() => { const p = window.__polecam.points.find((x) => x.poleId === 'DP-D2'); p.opm = { 1: { un: 0 } }; }); fr = await M.test(page, 'DP-D2'); const b = await button(fr); assert.match(b, /^Reference as on L901_N03$/, 'the nearest one, in dBm: no unit to take'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the button into a test set to dBm by hand: it is in dB then, with its words', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await M.open(env, { opm: { 'DP-A3': { ...N02, t: { 1: [-16, null] }, u: undefined }, 'DP-D1': { un: 0 } }, at: 'DP-D1' }); try {
    assert.deepEqual([await shows(fr), await button(fr)], ['dBm', 'Reference, names and unit as on L901_N02']); await M.tap(page, fr, '.dlg [data-act="lsame"]'); assert.equal(await shows(fr), 'dB'); const h = await M.rec(page, 'DP-D1'); assert.deepEqual([h.un, h.ref, h.by], [1, 3, 'Juan Demo']); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a NAP with a reading in dBm keeps its unit, also after the button; all in dBm: as before', { timeout: 200000 }, async () => {
  const A = await M.open(env, { opm: { 'DP-A3': N02, 'DP-D1': { t: { 1: [-19, null] } } }, at: 'DP-D1' }); try { assert.deepEqual([await shows(A.fr), await line(A.fr)], ['dBm', '']); await M.tap(A.page, A.fr, '.dlg [data-act="lsame"]'); assert.equal(await shows(A.fr), 'dBm'); assert.equal(await M.loss(A.fr, 1), '-22.00 dB'); assert.equal((await M.rec(A.page, 'DP-D1')).un, undefined); assert.deepEqual(A.errors, []); } finally { await A.ctx.close(); }
  const { un, u, ...dbm } = N02, B = await M.open(env, { opm: { 'DP-A3': dbm } }); try { await next(B.page, B.fr); assert.deepEqual([await shows(B.fr), await line(B.fr), await button(B.fr)], ['dBm', '', 'Reference and names as on L901_N02']); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});
