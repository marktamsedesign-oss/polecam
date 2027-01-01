/* Regression test (data link 48; the owner, 26 Dec 2026: "ODF slot can be capture using the splicing? The app should automatically capture it from there" and, on the loss budget, "Coupler must be 2. 1 at odf and
   1 at nap ports"). What the user had: the ODF slot of each NAP's power meter test typed by hand, although the splicing knows the ODF port; and a budget with one coupler.
   Found: 2026-12-26. Fixed in: Beta 7.80 / 2.45.82.
   The rule: the ODF slot is the ODF port the NAP's light starts from on the splicing, and follows it when it changes there; one typed stays, and it is said where it is not the splicing's; emptied, or typed as the
   splicing has it, it follows again. The Excel form prints the same. The budget has two couplers. An As-Plan's budget kept before (one coupler) is compared as with two, so nothing is "0.25 dB more loss" by it.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-odf-slot-and-two-couplers-in-the-test.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), L = require(path.resolve(__dirname, '../../app/modules/odn/loss.js'));
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO METER';

test('the slot from the splicing, following it; typed, said, and back; two couplers; in the Excel form', { timeout: 240000 }, async () => {
  const net = W.toApp(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: net.recs, meta: net.meta } } }); try {
    const fr = await Q.openSplicing(page), key = await fr.evaluate(() => { const B = window.AskPage.compute(); return B.naps.find((z) => z.id === 'L901_N02').key; }), port = () => fr.evaluate((k) => { const B = window.AskPage.compute(); return B.lcp[B.nap[k].from[0].lcp].feed.port; }, key);
    const open = async () => { await fr.click('[data-view="fib"]'); await fr.click('[data-by="loss"]'); await fr.click(`[data-act="loss"][data-nap="${key}"]`); await fr.waitForSelector('#olMap', { state: 'attached' }); await fr.evaluate(() => { document.querySelectorAll('.dlg details').forEach((d) => { d.open = true; }); }); }, slot = () => fr.evaluate(() => [document.querySelector('[data-opm="slot"]').value, document.getElementById('olSlot').textContent]);
    const put = async (v) => { await fr.fill('[data-opm="slot"]', v); await fr.press('[data-opm="slot"]', 'Enter'); await Q.saved(page, fr); }, rec = () => page.evaluate(() => { const h = (window.__polecam.points.find((x) => x.poleId === 'DP-A3').opm || {})[1]; return h ? h.slot : undefined; });
    const p0 = await port(); assert.equal(p0, 2); await open(); assert.deepEqual(await slot(), ['2', 'ODF port, from the splicing']); assert.equal(await rec(), undefined, 'nothing written by looking'); assert.match(await fr.$eval('.olc[data-row="coup"]', (e) => e.textContent.replace(/\s+/g, ' ')), /Couplers.*at the ODF and at the NAP’s port.*−0\.25 ×.*2.*−0\.50 dB/);
    await put('A-07'); assert.deepEqual([await slot(), await rec()], [['A-07', 'Typed; on the splicing it is port 2'], 'A-07']); await put('2'); assert.deepEqual([await slot(), await rec()], [['2', 'ODF port, from the splicing'], undefined]); await put('A-07'); await put(''); assert.deepEqual([await slot(), await rec()], [['2', 'ODF port, from the splicing'], undefined]);
    const cells = await fr.evaluate((k) => { const LS = window.GeOdnLoss, T = LS.table(window.AskPage.compute(), null, {}, {}).filter((x) => x.key === k); const S = LS.sheets(window.AskPage.compute(), T, null, { built: false, name: 'X' })[1]; return [S.rows[33].filter((c) => c && c.v != null && c.v !== '').map((c) => c.v).slice(0, 2), S.rows[20].filter((c) => c && c.v != null).map((c) => c.v)]; }, key); assert.deepEqual(cells[0], ['2', 1], 'the form: ODF Slot#, Port #'); assert.ok(cells[1].includes(2) && cells[1].includes(-0.5), `No. of Coupler 2: ${cells[1]}`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the slot follows the port the splicing gives; a typed one wins', () => {
  const x = (port, slot, ok) => ({ h: slot == null ? {} : { slot }, b: { tr: { ok: ok !== false, port } } }); assert.deepEqual([L.slotOf(x(2)), L.slotOf(x(14)), L.slotOf(x(14, 'A-07')), L.slotOf(x(14, ' ')), L.slotOf(x(0, null, false))], ['2', '14', 'A-07', '14', '']);
});

test('an As-Plan’s budget kept with one coupler is compared as with two; one kept now stays as it is', () => {
  assert.deepEqual(L.planOf([0.2, 4, -22.608]), { km: 0.2, n: 4, db: -22.858 }); assert.deepEqual(L.planOf([0.2, 4, -22.858, 2]), { km: 0.2, n: 4, db: -22.858 }); assert.deepEqual(L.planOf([0.2, 4, -22.608], L.rates({ coup: 0.4 })), { km: 0.2, n: 4, db: -23.008 }); assert.equal(L.planOf(null), null);
});
