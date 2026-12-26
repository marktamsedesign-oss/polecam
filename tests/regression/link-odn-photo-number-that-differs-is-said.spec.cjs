/* Regression test (data links 46 and 47; the owner's gap 36, 26 Dec 2026). What the user saw: 18.05 typed at port 3, −28.95 dBm on the photo of the meter. It was said under the port only: its square was green, the
   NAP said "within", the Excel form "Within the budget so far", and the approver was not told.
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: a typed reading that is not as on its photo (another number, or that number in the other unit) is said on the square, in the NAP's words and figures, in the Loss list, in the Excel summary and on its photo
   page, and in the question before an approval, which can still be given (the owner's choice); a reading with no photo is said there too. One place compares: loss.js photoOf. "Use the photo's" or "Keep mine" ends it
   everywhere. The loss is still worked out from what is typed, and the company's test form itself stays as it is.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and photo is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-photo-number-that-differs-is-said.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const M = require('./_opm.cjs'), R = M.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const TWO = { ref: 3, t: { 1: [-19, null], 2: [-19.2, null] }, by: 'Juan Demo', byd: '2026-12-26' }, THREE = { ...TWO, t: { ...TWO.t, 3: [-18.05, null] }, ph: { 1: 'opmpabc123def451', 2: 'opmpabc123def452', 3: 'opmpabc123def456' }, pr: { 3: [-28.95, 'dBm'] } }, PH = Object.values(THREE.ph);
const fig = (fr) => fr.$$eval('#olFig .msg', (L) => L.map((e) => e.textContent.trim())), square = (fr, p) => fr.$eval(`#olMap [data-p="${p}"]`, (e) => `${e.className.replace(/\bnow\b/, '').trim()} | ${e.getAttribute('aria-label')}`);
const press = async (page, label) => { await page.waitForFunction((t) => [...document.querySelectorAll('#askBox button')].some((b) => b.offsetParent && b.textContent.trim() === t), label); await page.evaluate((t) => [...document.querySelectorAll('#askBox button')].find((b) => b.offsetParent && b.textContent.trim() === t).click(), label); };
const question = async (page) => { await page.waitForFunction(() => { const e = document.getElementById('askBox'); return e && !e.hidden && e.offsetParent !== null || (e && getComputedStyle(e).display !== 'none' && !e.hidden); }); return page.evaluate(() => document.getElementById('askBox').textContent); };

test('on the page: said at once when the number of the photo comes; the figures, the square, the Loss list; used, or mine kept: it ends', { timeout: 240000 }, async () => {
  for (const how of ['use', 'keep']) {
    const { page, ctx, errors, fr } = await M.open(env, { opm: { 'DP-A3': TWO } }); try {
      await M.type(page, fr, 't.3.0', '18.05'); assert.deepEqual([await fig(fr), await square(fr, 3)], [['3 of 16 ports read, within.'], 'ok | Port 3: within the budget']); await M.reads(page, { v: -28.95, u: 'dBm', ms: 300 }); await M.snap(page, fr, '3'); await fr.waitForFunction(() => /not what is typed/.test(document.querySelector('.olu[data-under="3"]').textContent));
      assert.deepEqual([await fig(fr), await square(fr, 3)], [['Port 3: not as on its photo.'], 'over | Port 3: within the budget, not as on its photo, with a photo']); assert.equal(await M.loss(fr, 3), '-21.05 dB', 'from what is typed');
      if (how === 'use') { await M.tap(page, fr, '.olu[data-under="3"] [data-act="opru"]'); assert.deepEqual(await fig(fr), ['Port 3: more loss than the budget.']); assert.deepEqual((await M.rec(page, 'DP-A3')).t[3], [-28.95, null]); } else { await M.tap(page, fr, '.olu[data-under="3"] [data-act="oprx"]'); assert.deepEqual([await fig(fr), await square(fr, 3)], [['3 of 16 ports read, within.'], 'ok | Port 3: within the budget, with a photo']); } assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
  /* the Loss list */ const { page, ctx, errors } = await M.open(env, { dev: R.COMPUTER, opm: { 'DP-A3': THREE }, photos: PH, at: '' }); try { const fr = await M.Q.openSplicing(page); await fr.click('[data-by="loss"]'); assert.equal(await fr.$eval('.olrow[data-nap$="a3:1"] .oread', (e) => e.textContent), '! Port 3: not as on its photo'); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});

test('the same number in the other unit; and beside a port with more loss than the budget: both are said', { timeout: 200000 }, async () => {
  const A = await M.open(env, { opm: { 'DP-A3': { ...THREE, pr: { 3: [-18.05, 'dB'] } } }, photos: PH }); try { assert.deepEqual(await fig(A.fr), ['Port 3: not as on its photo.']); assert.match(await M.under(A.fr, 3), /The photo says dB, not dBm\./); assert.deepEqual(A.errors, []); } finally { await A.ctx.close(); }
  const B = await M.open(env, { opm: { 'DP-A3': { ...TWO, t: { 3: [-24.5, null], 5: [-18.05, null] }, ph: { 3: PH[0], 5: PH[1] }, pr: { 3: [-18.32, 'dBm'], 5: [-28.95, 'dBm'] } } }, photos: PH }); try { assert.deepEqual(await fig(B.fr), ['Port 3: more loss than the budget.', 'Port 3, 5: not as on its photo.']); assert.equal(await square(B.fr, 3), 'over | Port 3: more loss than the budget, not as on its photo, with a photo'); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});

test('the Excel file: the summary’s Result and the photo page say it, in red; the loss as typed', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await M.open(env, { dev: R.COMPUTER, opm: { 'DP-A3': THREE }, photos: PH, at: '' }); try {
    const fr = await M.Q.openSplicing(page); await fr.click('#exportBtn'); const [dl] = await Promise.all([page.waitForEvent('download'), (async () => { await fr.click('#ovl [data-ex="opm"]'); for (let i = 0; i < 100; i++) { await page.waitForTimeout(150); if (await page.evaluate(() => { const e = document.getElementById('sendBox'); return !!e && !e.hidden; })) { await page.evaluate(() => document.getElementById('sendSave').click()); break; } } })()]);
    const Z = Object.fromEntries(R.zipFiles(fs.readFileSync(await dl.path()))), S = (n) => Z[`xl/worksheets/sheet${n}.xml`].toString('utf8'), names = Z['xl/workbook.xml'].toString('utf8').match(/<sheet [^>]*name="[^"]*"/g).map((x) => /name="([^"]*)"/.exec(x)[1]);
    assert.ok(S(1).includes('>Within the budget so far. Not as on its photo: port 3<'), 'the summary'); const pg = S(names.indexOf('L901_N02 photos') + 1); assert.ok(pg.includes('-18.05 dBm') && pg.includes('Loss -21.05 dB'), 'as typed'); assert.match(pg, /<rPr>(?:(?!<\/rPr>).)*FFC92A2A(?:(?!<\/rPr>).)*<\/rPr><t[^>]*>\s*The photo shows -28\.95 dBm</); assert.equal((pg.match(/The photo shows/g) || []).length, 1); assert.doesNotMatch(S(names.indexOf('L901_N02') + 1), /28\.95|photo/i, 'the company’s form'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the approval: the approver is told, port by port, and of a missing photo; can still approve', { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await M.open(env, { user: R.MARIA, opm: { 'DP-A3': { ...THREE, t: { ...THREE.t, 4: [-19.1, -19.2] }, ph: { ...THREE.ph, 4: 'opmpabc123def457' } } }, photos: [...PH, 'opmpabc123def457'] }); try {
    const go = () => fr.click('.dlg [data-act="lwit"]'); await go(); const q = await question(page); assert.ok(q.includes('Not as on the photo:\nL901_N02, port 3: typed -18.05 dBm, the photo shows -28.95 dBm\n'), q); assert.ok(q.includes('Photo missing:\nL901_N02: port 4, trial 2\n'), q); await press(page, 'Cancel'); await page.waitForTimeout(300); assert.equal((await M.rec(page, 'DP-A3')).wit, undefined);
    await go(); await press(page, 'Approve'); await fr.waitForFunction(() => document.querySelector('[data-opm="wit"]').value !== ''); await M.Q.saved(page, fr); assert.equal((await M.rec(page, 'DP-A3')).wit, 'Maria Demo'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  /* nothing to say: the question as it was */ const B = await M.open(env, { user: R.MARIA, opm: { 'DP-A3': { ...THREE, pr: undefined } }, photos: PH }); try { await B.fr.click('.dlg [data-act="lwit"]'); assert.doesNotMatch(await question(B.page), /photo/i); assert.deepEqual(B.errors, []); } finally { await B.ctx.close(); }
});

test('where the approver’s QR code is scanned: asked first, only when there is something to say', { timeout: 200000 }, async () => {
  const team = { t: 'polecam-team', id: 'demo-list', name: 'DEMO LIST', rev: 1, admins: [], key: 'BDemoKeyOfAMadeUpCompanyList', co: ['DEMO CONTRACTOR'] };
  for (const say of [true, false]) {
    const { page, ctx, errors, fr } = await M.open(env, { opm: { 'DP-A3': say ? THREE : { ...THREE, pr: undefined } }, photos: PH, settings: { team } }); try {
      assert.match(await fr.textContent('.dlg [data-act="lwit"]'), /Scan the approver.s QR/); await fr.click('.dlg [data-act="lwit"]'); if (say) { const q = await question(page); assert.ok(/L901_N02, port 3: typed -18\.05 dBm, the photo shows -28\.95 dBm/.test(q) && q.includes('Show this to the approver.'), q); assert.equal(await page.evaluate(() => document.getElementById('qrScan').hidden), true); await press(page, 'Scan the QR'); }
      await page.waitForSelector('#qrScan:not([hidden])'); assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  }
});
