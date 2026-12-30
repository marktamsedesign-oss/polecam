/* Regression test, the Drawing's part of label-arrow-follows-its-label.test.cjs (the owner's photo 5 of 29 Dec 2026): while a closure's label is dragged, its arrow goes from where the label is to the closure, and it is the same once the
   label is let go. ODN, both versions.
   Found: 2026-12-29. Fixed in: Beta 7.84 / 2.45.86. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/label-arrow-live-while-dragged.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnroads.cjs'), { R, N } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const item = (page, id) => page.evaluate((i) => { const m = window.__polecam.drwMv().items.find((x) => x.id === i); return m ? { x: m.x, y: m.y, box: m.box } : null; }, id), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const ver of [1, 2]) test(`Version ${ver}: a closure's label dragged: its arrow with it, live and let go`, { timeout: 200000 }, async () => {
  const { page, ctx, errors, id } = await H.open(env, `DEMO ARROW ${ver}`, { seed: N.SEED, ver, with: (L) => { const r = L.recs.find((x) => x.poleId === 'DP-M3'); r.closure = true; r.closureId = 'CL-0009'; r.boq = { ...(r.boq || {}), clo: '24C', cloSt: 'New' }; } });
  try {
    await N.drawing(page); await page.waitForTimeout(600); await page.click('#drawEditBtn').catch(() => page.keyboard.press('e')); await page.waitForTimeout(500); const k = `clolbl:${id('m3')}`, ll = await page.evaluate((i) => { const p = window.__polecam.points.find((x) => x.id === i); return [p.lat, p.lon]; }, id('m3'));
    await page.evaluate(([a, b]) => { const c = document.getElementById('drawCanvas').getBoundingClientRect(); window.__polecam.drwLook(a, b, 0.14, c.width * 0.45, c.height * 0.45); }, ll); await page.waitForTimeout(1200); const m = await item(page, k); assert.ok(m, 'the label'); const clo = await page.evaluate((i) => window.__polecam.drwMv().items.find((x) => x.id === i).box, `clo:${id('m3')}`);
    await page.mouse.move(m.x, m.y); await page.mouse.down(); const at = []; for (const [dx, dy] of [[30, 60], [60, 120], [70, 150]]) { await page.mouse.move(m.x + dx, m.y + dy, { steps: 3 }); await page.waitForTimeout(120); const d = await page.evaluate(() => window.__polecam.drwMv().drag); assert.ok(d && d.arw, 'an arrow while it is dragged'); const B = d.arw.box; assert.ok(Math.abs(d.arw.a0[0] - B[0]) <= B[2] / 2 + 1.5 && Math.abs(d.arw.a0[1] - B[1]) <= B[3] / 2 + 1.5, `it starts at the label: ${JSON.stringify(d.arw)}`); assert.ok(D(d.arw.a1, clo) < Math.max(clo[2], clo[3]) + 1, 'it points at the closure'); at.push(d.arw.a0); } assert.ok(D(at[0], at[2]) > 5, 'it follows');
    await page.mouse.up(); await page.waitForTimeout(700); assert.equal(await page.evaluate(() => window.__polecam.drwMv().drag), null); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
