/* Regression test (data link 47; the owner, 26 Dec 2026: "reader accuracy is not so much, it is confuse and treat 1310, 1490 or 1550 as the reading ... it must be fast and accurate"; their meters: "PON meter, several rows").
   In the app, on made-up screens (_meter.cjs): the wavelength in the same large digits as the reading; PON meters with a row for each wavelength. The loss budget's wavelength is offered first, the others one tap away by their
   wavelength; a meter on another wavelength than the budget's is said; "Low" is said as no light. The page goes on while it reads.
   Before: on 40 such screens beta 7.80 took a wavelength as the reading 5 times, and could not say which wavelength a reading is at.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and picture is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), M = require('./_meter.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const LOOKS = ['lcd', 'grey', 'blue', 'green', 'black', 'white', 'tft'];
test('48 screens, each look, turned, blurred, with grain and glare: the reading right on nearly all, a wavelength never in its place, each row of a PON meter', { timeout: 300000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN }); try {
    let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, num = () => { const v = (rnd() < 0.92 ? -1 : 1) * rnd() * 38; return `${v < 0 ? '-' : ''}${Math.abs(v).toFixed(2)}`; }, ms = []; let ok = 0, units = 0, rows = 0, all = 0, sure = 0, n = 0; const bad = [];
    for (let i = 0; i < 48; i++) {
      const u = rnd() < 0.7 ? 'dBm' : 'dB', o = { look: LOOKS[i % 7], u, tilt: (rnd() - 0.5) * 10, blur: rnd() < 0.5 ? rnd() * 1.3 : 0, noise: rnd() < 0.5 ? rnd() * 14 : 0, glare: rnd() < 0.4 ? rnd() * 0.3 : 0, size: 0.85 + rnd() * 0.6, lean: rnd() * 0.13, seed: i + 5 };
      if (i % 2) Object.assign(o, { rows: ['1310', '1490', '1550'].map((w) => [w, num(), u]), wseg: rnd() < 0.5, over: rnd() < 0.3 }); else Object.assign(o, { big: true, t: num(), wl: ['1310', '1490', '1550'][(i / 2) % 3] });
      const b = await M.photo(page, o), q = await page.evaluate(async (d) => { const a = Uint8Array.from(atob(d), (c) => c.charCodeAt(0)), t = performance.now(), r = await window.__polecam.meterRead(new Blob([a], { type: 'image/jpeg' }), 1490); return { r, ms: performance.now() - t }; }, b.toString('base64')), r = q.r, w = o.rows ? o.rows[1] : [o.wl, o.t, u]; ms.push(q.ms); n++;
      assert.ok(!r || r.v == null || ![13.1, 14.9, 15.5].includes(Math.abs(r.v)), `screen ${i}: a wavelength as the reading (${JSON.stringify(r)})`); if (r && r.v === +w[1]) { ok++; if (r.u === u) units++; } else { bad.push([i, o.look, w.join(' '), r && r.v]); if (r && r.v != null && r.sure) sure++; }
      if (o.rows) o.rows.forEach((x) => { all++; if (r && r.rows.some((y) => y.nm === +x[0] && y.v === +x[1])) rows++; }); }
    ms.sort((a, b) => a - b); const say = `${ok} of ${n} right, ${units} with their unit, ${rows} of ${all} rows; ${Math.round(ms[n >> 1])} ms: ${JSON.stringify(bad)}`; assert.ok(ok >= 45 && units >= 44, say); assert.ok(rows >= all * 0.92, say); assert.ok(sure <= 1, `sure of a wrong one: ${sure}: ${say}`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
const under = (fr, p) => fr.evaluate((q) => { const e = document.querySelector(`.olu[data-under="${q}"]`); return e.hidden ? '' : [...e.querySelectorAll('.oln > *')].map((x) => (x.tagName === 'BUTTON' ? `[${x.textContent}]` : x.textContent)).join(' '); }, p);
test('phone, in the power meter test: the budget\'s wavelength first, the others one tap away; a meter on another wavelength is said; no light is said', { timeout: 300000 }, async () => {
  const P = 'DEMO PON', L = W.toApp(P), { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const key = await page.evaluate(() => `${window.__polecam.points.find((x) => x.poleId === 'DP-A3').id}:1`); await page.evaluate((k) => window.__polecam.splice.open('', { test: k }), key); let fr = null; for (let i = 0; i < 100 && !fr; i++) { fr = page.frames().find((x) => /modules\/odn\/splice\.html/.test(x.url())) || null; if (!fr) await page.waitForTimeout(100); } await fr.waitForSelector('#olMap'); await page.waitForTimeout(400);
    const snap = async (p, o) => { const b = await M.photo(page, { look: 'lcd', tilt: 2, blur: 0.5, noise: 8, ...o }), [fc] = await Promise.all([page.waitForEvent('filechooser'), fr.click(`.oph[data-p="${p}"]`)]); await fc.setFiles({ name: 'meter.jpg', mimeType: 'image/jpeg', buffer: b }); await fr.waitForSelector(`.oph.has[data-p="${p}"]`); await page.waitForTimeout(150); await fr.waitForFunction((q) => !/Reading/.test(document.querySelector(`.olu[data-under="${q}"]`).textContent), p, { timeout: 60000 }); return under(fr, p); };
    const rows = [['1310', '-21.02', 'dBm'], ['1490', '-18.52', 'dBm'], ['1550', '-19.87', 'dBm']]; await fr.fill('[data-opm="ref"]', '3'); await fr.press('[data-opm="ref"]', 'Enter'); assert.equal(await snap(1, { rows }), '[Use −18.52 dBm] from the photo, at 1490 nm [1310: −21.02] [1550: −19.87] [✕]');
    const fit = await fr.evaluate(() => [[...document.querySelectorAll('.olu button')].every((b) => b.getBoundingClientRect().height >= 43.5), document.querySelector('.dlg').scrollWidth <= document.querySelector('.dlg').clientWidth + 1]); assert.deepEqual(fit, [true, true], '44 px to tap, and it fits');
    await fr.click('.olu[data-under="1"] button:text-is("1310: −21.02")'); await Q.saved(page, fr); assert.equal(await fr.inputValue('[data-opm="t.1.0"]'), '-21.02'); assert.equal(await under(fr, 1), ''); assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.points.find((x) => x.poleId === 'DP-A3').opm[1].pr))), { 1: [-21.02, 'dBm', 1310] });
    assert.equal(await snap(2, { big: true, t: '-23.40', u: 'dBm', wl: '1310' }), '[Use −23.40 dBm] from the photo, at 1310 nm (the loss budget is at 1490) [✕]'); assert.equal(await snap(3, { rows: [rows[0], ['1490', 'Low', ''], rows[2]] }), 'The meter shows no light at 1490 nm. [1310: −21.02] [1550: −19.87]'); assert.equal(await fr.inputValue('[data-opm="t.3.0"]'), '', 'nothing goes in by itself');
    /* one that is not read for sure: offered and said so; beside a number typed already: nothing is said against it */
    await page.evaluate(() => { window.__spliceHost.opmRead = async () => ({ v: -17.35, u: 'dBm', nm: 1490, sure: false, rows: [] }); }); assert.equal(await snap(4, { t: '-17.35', u: 'dBm' }), '[Use −17.35 dBm] from the photo · hard to read: check it [✕]'); assert.equal(await fr.evaluate(() => document.querySelector('.olu[data-under="4"] .btn').classList.contains('primary')), false);
    await fr.fill('[data-opm="t.5.0"]', '19.9'); await fr.press('[data-opm="t.5.0"]', 'Enter'); await Q.saved(page, fr); assert.equal(await snap(5, { t: '-17.35', u: 'dBm' }), ''); assert.equal(await fr.inputValue('[data-opm="t.5.0"]'), '-19.9'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
