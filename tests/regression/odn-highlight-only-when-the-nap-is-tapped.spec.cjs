/* Regression test (the owner, 30 Dec 2026, photo 4): "i did not selected anything but the app highlighted the NAP nearby.. fix this. highlight will only be trigger when i click a nAP on the map, drawing or on the splicings."
   Before: the number of a pole picked on the Drawing, or the pole tapped on the Map, lit the link of the NAP that stands on that pole.
   Found: 2026-12-30. Fixed in: Beta 7.86 / 2.45.88.
   The rules: a pole, its number or its words light nothing, in View and in Edit, on the Drawing and on the Map; the NAP's box does; what is lit stays while a pole is picked after it, until its x. "Highlight its link" on the pole's card stays.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/odn-highlight-only-when-the-nap-is-tapped.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), R = require('./_app.cjs'), N = require('./_odn.cjs'), V2 = require('./_odnnet.cjs'); let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const bar = (page) => page.evaluate(() => { const b = document.getElementById('lkBar'); return b.hidden ? '' : document.getElementById('lkName').textContent; }), rec = (page, pole) => page.evaluate((k) => { const p = window.__polecam.points.find((x) => x.poleId === k); return { id: p.id, lat: +p.lat, lon: +p.lon }; }, pole);
const open = (P) => { const L = V2.toApp(P); return env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }); };
test('the Drawing: a pole’s number, its details and the pole light nothing; its NAP does; a pole picked after it leaves it lit', { timeout: 110000 }, async () => {
  const { page, ctx, errors } = await open('DEMO ONLY THE NAP D'); try {
    await N.synced(page); await N.drawing(page); await page.waitForTimeout(900); await page.evaluate(() => { const a = document.getElementById('askBox'); if (!a.hidden) [...a.querySelectorAll('button')].pop().click(); });
    const tap = async (pole, item) => { const r = await rec(page, pole); await page.evaluate(([la, lo]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(la, lo, 0.12, c.width * 0.5, c.height * 0.5); }, [r.lat, r.lon]); await page.waitForTimeout(900); const q = await page.evaluate((k) => { const m = window.__polecam.drwMv().items.find((x) => x.id === k); return m ? [m.x, m.y] : null; }, `${item}:${r.id}`); assert.ok(q, `${item} of ${pole} on the plan`); await page.mouse.click(q[0], q[1]); await page.waitForTimeout(1100); return bar(page); };
    for (const mode of ['view', 'edit']) { await page.click(`#drawMode [data-m="${mode}"]`); await page.waitForTimeout(500); assert.equal(await tap('DP-A3', 'num'), '', `${mode}: the pole’s number`); assert.equal(await tap('DP-A3', 'nap'), 'L901_N02', `${mode}: the NAP itself`); assert.equal(await tap('DP-B2', 'num'), 'L901_N02', `${mode}: another pole’s number: the link that was lit stays`); await page.click('#lkOff'); await page.waitForTimeout(400); assert.equal(await bar(page), ''); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the Map: the pole’s pin lights nothing, its NAP’s box does', { timeout: 90000 }, async () => {
  const { page, ctx, errors } = await open('DEMO ONLY THE NAP M'); try {
    await N.synced(page); const r = await rec(page, 'DP-A3'); await page.evaluate(([la, lo]) => window.__polecam.map.setView([la, lo], 19, { animate: false }), [r.lat, r.lon]); await page.waitForTimeout(600);
    await page.evaluate(([la, lo]) => { const V = window.__polecam; let hit = 0; V.map.eachLayer((l) => { if (hit || !l.getLatLng || !l._events || !l._events.click || l.options.pane === 'napPane' || !l.options) return; const q = l.getLatLng(); if (Math.abs(q.lat - la) < 1e-9 && Math.abs(q.lng - lo) < 1e-9) { hit = 1; l.fire('click'); } }); if (!hit) throw new Error('no pin'); }, [r.lat, r.lon]); await page.waitForTimeout(1200); await R.closeAll(page); await page.waitForTimeout(300); assert.equal(await bar(page), '', 'the pole');
    await page.locator(`.nb:not(.lcp)[data-k^="${r.id}:"] i`).first().click(); await page.waitForTimeout(900); assert.equal(await bar(page), 'L901_N02', 'the NAP’s box'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
