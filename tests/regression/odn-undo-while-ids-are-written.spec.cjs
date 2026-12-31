/* Regression test. Found by the whole test run of 31 Dec 2026 on a busy machine (1 run in 20, in beta 7.86 too): Undo of a design pressed about a second after Accept, while the app was writing the NAP and LCP IDs in the background: the design before did not come back whole (an LCP and the IDs
   gone, for good). A slow phone can do the same.
   Found: 2026-12-31. Fixed in: Beta 8.0 / 2.46.0 (odnSync, odnHold; src/app/480-odn-map.js).
   The rule: while a design is written or taken back no ID is written, and never on a record that changed since it was read; the IDs come a moment later. Accept, then one Undo, with the IDs written all the time beside them: every record, cable and number as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odntown.cjs).
   Run: node --test tests/regression/odn-undo-while-ids-are-written.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnroads.cjs'), { R, W } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const state = (page) => page.evaluate(() => { const p = window.__polecam, m = p.S.meta[p.S.project]; return { r: p.points.filter((x) => x.project === p.S.project).map((x) => { const { updated, updatedBy, ...y } = x; return y; }).sort((a, b) => (a.id < b.id ? -1 : 1)), l: m.links, f: (m.fibers || []).map((f) => [f.n, f.cab, f.path]) }; });
/** The app's own background work on the IDs, asked for all the time from here on; off() stops it. */
const busy = (page) => page.evaluate(() => { const V = window.__polecam; window.__syncs = 0; const go = () => { if (window.__stop) return; window.__syncs++; V.odn.sync().catch(() => {}); setTimeout(go, 0); }; window.__stop = false; go(); }), off = async (page) => { const n = await page.evaluate(() => { window.__stop = true; return window.__syncs; }); await page.waitForTimeout(1800); return n; };
for (const dev of ['COMPUTER', 'PHONE']) test(`${dev.toLowerCase()}: Accept and Undo with the IDs written beside them: the design before, whole`, { timeout: 150000 }, async () => {
  const I = W.nap(W.town({ nx: 4, ny: 1, step: 120 }), ['s1_1', 's2_1']), P = `DEMO UNDO IDS ${dev}`, { page, ctx, errors, id } = await H.open(env, P, { I, dev: R[dev] }); try {
    await H.design(page); await page.waitForTimeout(1200); await page.evaluate((K) => { const V = window.__polecam; K.forEach((k) => { const r = V.points.find((x) => x.id === k); Object.assign(r, { nap: true, napId: '', boq: { ...(r.boq || {}), napType: 'NAP 1x16', napSt: 'New' } }); }); }, [id('s3_1'), id('s4_1')]);
    const was = await state(page), ids = was.r.filter((r) => r.napId).length; assert.ok(ids >= 2, 'the design before has its IDs');
    for (let i = 0; i < 4; i++) { await H.propose(page); if (i % 2) await busy(page); await page.click('#odlOk'); await page.waitForFunction(() => /^Designed again/.test(document.getElementById('cloBarText').textContent) && !document.getElementById('cloBar').hidden, null, { timeout: 20000 }); const n4 = await page.evaluate(() => window.__polecam.odn.tree().lcps.map((l) => l.naps.length)); assert.deepEqual(n4, [4], 'designed again');
      await page.waitForTimeout(150 * i); if (!(i % 2)) await busy(page); await page.evaluate(() => document.querySelector('#cloBar [data-clo="odlundo"]').click()); await page.waitForFunction(() => /^Undone/.test((window.__said || []).slice(-1)[0] || document.getElementById('toast').textContent), null, { timeout: 20000 }); const k = await off(page); assert.ok(k > 5, `${k} times beside it`);
      const now = await state(page), added = (s) => ({ ...s, r: s.r.map((r) => (r.id === id('s3_1') || r.id === id('s4_1') ? { ...r, napId: '', boq: { napType: r.boq.napType, napSt: r.boq.napSt } } : r)) }); assert.deepEqual(added(now), added(was), `round ${i + 1}: the design before, whole`); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
