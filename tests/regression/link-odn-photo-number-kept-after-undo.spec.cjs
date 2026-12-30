/* Regression test (data link 47; the owner's gap 38, 26 Dec 2026). What the user saw: a photo of port 3 being read while port 4 is typed; Undo (port 4 was wrong), and port 3 said "The photo could not be read", with
   no button to read it again.
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: the number read from a photo stays with that photo for as long as the page is open: an Undo or a Redo gives it back to every trial that has the photo and no number. An Undo of the photo takes its number
   too; "Keep mine" and ✕ are steps of their own; a photo that could not be read says so, also after an Undo. Nothing goes in the test by itself, and no approval ends by it.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and photo is made up (_odnnet.cjs); the reader's answer is given (_opm.cjs reads).
   Run: node --test tests/regression/link-odn-photo-number-kept-after-undo.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const M = require('./_opm.cjs'), R = M.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const OPM = { ref: 3, t: { 1: [-19, null], 2: [-19.2, null] }, by: 'Juan Demo', byd: '2026-12-26' }, USE = '[Use −18.32 dBm] from the photo [✕]', FAILED = 'The photo could not be read: type its number.';
/** L901_N02's test on the splicing page (a tablet: its Undo is there, and it takes a photo). */
const box = async (page, fr) => { await fr.click('.olrow[data-nap$="a3:1"]'); await fr.waitForSelector('.dlg'); if (await fr.$('.dlg [data-act="test"]')) await fr.click('.dlg [data-act="test"]'); await fr.waitForSelector('#olMap', { state: 'attached' }); await fr.$$eval('.dlg details', (L) => L.forEach((e) => { e.open = true; })); await page.waitForTimeout(250); };
async function start(answer) { const o = await M.open(env, { dev: R.TABLET, opm: { 'DP-A3': OPM }, at: '' }), fr = await M.Q.openSplicing(o.page); await fr.click('[data-by="loss"]'); await box(o.page, fr); await M.reads(o.page, answer); return { ...o, fr }; }
const say = (fr, w) => fr.waitForFunction((x) => { const e = document.querySelector('.olu[data-under="3"]'); return !!e && e.textContent.includes(x); }, w), pr = async (page) => ((await M.rec(page, 'DP-A3')) || {}).pr;
const undo = async (page, fr, id) => { if (await fr.$('.dlg .x')) await fr.click('.dlg .x'); await fr.click(id || '#undoBtn'); await M.Q.saved(page, fr); };

test('another port typed while the photo is read, then Undo: the photo’s number is still offered', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await start({ v: -18.32, u: 'dBm', ms: 3000 }); try {
    await M.snap(page, fr, '3'); await M.type(page, fr, 't.4.0', '18'); await say(fr, 'Use −18.32 dBm'); assert.equal(await M.under(fr, 3), USE); await undo(page, fr); await box(page, fr); assert.equal(await fr.inputValue('[data-opm="t.4.0"]'), ''); assert.equal(await M.under(fr, 3), USE); assert.deepEqual(await pr(page), { 3: [-18.32, 'dBm'] });
    await undo(page, fr, '#redoBtn'); await box(page, fr); assert.equal(await fr.inputValue('[data-opm="t.4.0"]'), '-18'); assert.equal(await M.under(fr, 3), USE); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the photo itself undone while it is read, then Redo: the photo and its number; undone, its number goes with it', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await start({ v: -18.32, u: 'dBm', ms: 2000 }); try {
    await M.snap(page, fr, '3'); await undo(page, fr); await page.waitForTimeout(2300); let h = await M.rec(page, 'DP-A3'); assert.deepEqual([h.ph, h.pr], [undefined, undefined]); await undo(page, fr, '#redoBtn'); await box(page, fr); assert.equal(await M.under(fr, 3), USE); h = await M.rec(page, 'DP-A3'); assert.deepEqual([Object.keys(h.ph), h.pr], [['3'], { 3: [-18.32, 'dBm'] }]);
    await undo(page, fr); h = await M.rec(page, 'DP-A3'); assert.deepEqual([h.ph, h.pr], [undefined, undefined]); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('✕, Undo, Redo: offered again, then gone; a photo that could not be read says so before and after', { timeout: 200000 }, async () => {
  const A = await start({ v: -18.32, u: 'dBm' }); try {
    await M.snap(A.page, A.fr, '3'); await say(A.fr, 'Use −18.32 dBm'); await M.tap(A.page, A.fr, '.olu[data-under="3"] [data-act="oprx"]'); assert.equal(await M.under(A.fr, 3), ''); await undo(A.page, A.fr); await box(A.page, A.fr); assert.equal(await M.under(A.fr, 3), USE); await undo(A.page, A.fr, '#redoBtn'); await box(A.page, A.fr); assert.equal(await M.under(A.fr, 3), ''); assert.deepEqual(await pr(A.page), { 3: 0 }); assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
  const B = await start(null); try { await M.snap(B.page, B.fr, '3'); await say(B.fr, FAILED); await M.type(B.page, B.fr, 't.4.0', '18'); assert.equal(await M.under(B.fr, 3), FAILED); await undo(B.page, B.fr); await box(B.page, B.fr); assert.equal(await M.under(B.fr, 3), FAILED); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});
