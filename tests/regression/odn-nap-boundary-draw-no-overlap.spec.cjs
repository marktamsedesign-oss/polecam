/* Regression: a NAP's boundary is drawn by tapping its corners, on the map and on the Drawing; two may not overlap.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner's session 6: "Draw boundary around a NAP; the app refuses an overlap with another NAP's boundary
   (says where), and lets the user edit points, delete, Undo".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with real taps on a computer (the map) and a phone (the Drawing): drawn; the next one refused where it overlaps, naming the NAP and showing the place;
   side by side (its corners put on the first's) kept; a corner dragged, added, taken away, taken back; deleted; Undo; Cancel keeps all. Made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const areas = (page) => page.evaluate(() => window.__polecam.odn.areas()), now = (page) => page.evaluate(() => window.__polecam.odn.area());
/** Metres as the made-up network has them (x east, y north) → the screen, on the map or the Drawing. */
const spot = (page, x, y, on) => page.evaluate(([q, d]) => { const P = window.__polecam; if (d) { const c = P.drwLL(q.lat, q.lon); return c; } const m = P.map, c = m.latLngToContainerPoint([q.lat, q.lon]), r = m.getContainer().getBoundingClientRect(); return [r.left + c.x, r.top + c.y]; }, [N.at(x, y), on === 'drawing']);
const tapAt = async (page, dev, x, y, on) => { const c = await spot(page, x, y, on); if (dev === R.PHONE) await page.touchscreen.tap(c[0], c[1]); else await page.mouse.click(c[0], c[1]); await page.waitForTimeout(180); };
const drag = async (page, a, b, on) => { const p = await spot(page, ...a, on), q = await spot(page, ...b, on); await page.mouse.move(p[0], p[1]); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, { steps: 4 }); await page.mouse.move(q[0], q[1], { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(250); };

for (const [dn, dev, on] of [['computer, the map', R.COMPUTER, 'map'], ['phone, the Drawing', R.PHONE, 'drawing']]) test(`${dn}: drawn, an overlap refused, side by side kept, points changed, deleted, Undo`, async () => {
  const P = 'DEMO ODN AREAS', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); if (on === 'drawing') { await N.drawing(page); await page.click('#drawModeEdit'); await page.waitForTimeout(300); }
    const nap = async (id) => { // the NAP's boundary, as a person starts it: the page's button (the map), the card's (the Drawing)
      if (on === 'map') { await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); await page.locator(`[data-nap="${L.id(id)}:1"]`).click(); await page.waitForTimeout(600); await page.evaluate((c) => window.__polecam.map.setView([c.lat, c.lon], 18, { animate: false }), N.at(120, 180)); await page.waitForTimeout(300); }
      else { await N.pick(page, L.id(id)); await page.click('#drawArea'); await page.waitForTimeout(500); }
      const a = await now(page); assert.ok(a, 'the corners can be tapped'); assert.equal(a.surf, on); return a; };
    let a = await nap('a3'); assert.match(a.bar, /^Boundary of L901_N02: tap its first corner \(0\)$/); assert.equal(await page.isDisabled('#arBarDone'), true);
    if (on === 'drawing') { const h = await page.evaluate(() => { const b = document.getElementById('arBar').getBoundingClientRect(); return [b.left, b.right, innerWidth]; }); assert.ok(h[0] >= 0 && h[1] <= h[2], 'the bar on the screen'); }
    const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (const q of box(95, 160, 145, 200)) await tapAt(page, dev, ...q, on);
    a = await now(page); assert.equal(a.n, 4, a.bar); await page.click('#arBarBack'); assert.equal((await now(page)).n, 3, '\u21b6: the last corner'); await tapAt(page, dev, 95, 200, on); assert.equal((await now(page)).n, 4);
    await page.click('#arBarDone'); await page.waitForTimeout(500); let A = await areas(page); assert.equal(A.length, 1); assert.equal(A[0].k, 'nap'); assert.equal(A[0].nap, L.id('a3') + ':1'); assert.equal(A[0].pts.length, 4); assert.equal(await now(page), null, 'the bar put away'); if (on === 'drawing') await N.planShown(page);
    await nap('d1'); for (const q of box(40, 100, 120, 180)) await tapAt(page, dev, ...q, on); await page.click('#arBarDone'); await page.waitForTimeout(400); a = await now(page); assert.ok(a, 'not kept'); assert.equal(a.bad, 'overlap'); assert.match(a.bar, /^It overlaps the boundary of L901_N02 by \d+ m\u00b2 \(the red place\)/); assert.equal((await areas(page)).length, 1);
    if (dev === R.COMPUTER) { await drag(page, [120, 100], [97, 100], on); await drag(page, [120, 180], [94, 161], on); } else { await page.click('#arBarCancel'); await page.waitForTimeout(200); await nap('d1'); for (const q of box(40, 100, 94, 159)) await tapAt(page, dev, ...q, on); }
    a = await now(page); const c0 = A[0].pts[0]; assert.ok(a.pts.some((p) => Math.abs(p[0] - c0[0]) < 1e-9 && Math.abs(p[1] - c0[1]) < 1e-9), 'the corner put on the first\u2019s corner'); await page.click('#arBarDone'); await page.waitForTimeout(500); A = await areas(page); assert.equal(A.length, 2, 'side by side: kept'); if (on === 'drawing') await N.planShown(page);
    // its points: a side tapped adds one, a corner tapped takes it away, Cancel keeps all
    await nap('a3'); a = await now(page); assert.match(a.bar, /drag a corner; tap a side to add one, a corner to take it away \(4\)/); await tapAt(page, dev, 120, 201, on); assert.equal((await now(page)).n, 5); await tapAt(page, dev, 145, 200, on); assert.equal((await now(page)).n, 4); await page.click('#arBarCancel'); await page.waitForTimeout(200); assert.deepEqual(await areas(page), A, 'Cancel: as it was');
    await nap('a3'); await tapAt(page, dev, 145, 200, on); await page.click('#arBarDone'); await page.waitForTimeout(500); assert.equal((await areas(page))[0].pts.length, 3); if (on === 'drawing') { await N.planShown(page); await page.click('#drawUndo'); await page.waitForTimeout(700); assert.deepEqual(await areas(page), A, 'Undo on the Drawing'); await R.closeAll(page); }
    await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); if (on === 'map') { await page.click('.arundo'); await page.waitForTimeout(300); assert.deepEqual(await areas(page), A, 'Undo on the page'); }
    const T = await page.evaluate(() => [...document.querySelectorAll('.odnarea .grow')].map((x) => x.textContent)); assert.equal(T.length, 2); assert.match(T[0], /^L901_N02 \u00b7 [\d,]+ m\u00b2$/); assert.match(T[1], /^L901_N03 \u00b7 /);
    await page.locator('.odnarea').first().locator('button', { hasText: 'Delete' }).click(); await page.waitForTimeout(300); assert.equal((await areas(page)).length, 1); await page.click('.arundo'); await page.waitForTimeout(300); assert.deepEqual(await areas(page), A, 'the deleted one back');
    const wide = await page.evaluate(() => { const b = document.getElementById('odnNetB'); return b.scrollWidth - b.clientWidth; }); assert.ok(wide <= 1, 'nothing runs off the page'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a cluster drawn: its name asked, its lines from the name; it may lie over a boundary', async () => {
  const P = 'DEMO ODN CLUSTER', L = W.toApp(P, {}), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); await page.locator('.odnbtns button', { hasText: 'Draw a cluster' }).click(); await page.waitForTimeout(500); await page.evaluate((c) => window.__polecam.map.setView([c.lat, c.lon], 18, { animate: false }), N.at(120, 180)); await page.waitForTimeout(300);
    for (const q of [[60, 130], [180, 130], [180, 230], [60, 230]]) await tapAt(page, R.COMPUTER, ...q, 'map'); await page.click('#arBarDone'); await page.waitForSelector('#promptBox:not([hidden])'); await page.fill('#promptInput', 'cluster1 - 40L'); await page.click('#promptYes'); await page.waitForTimeout(500);
    const A = await areas(page); assert.equal(A.length, 1); assert.equal(A[0].name, 'cluster1 - 40L'); assert.ok(await page.evaluate(() => [...document.querySelectorAll('.ref-label')].some((x) => x.textContent === 'cluster1 - 40L')), 'its name on the map');
    await page.evaluate(() => window.__polecam.odn.open()); await page.waitForTimeout(400); assert.match(await page.textContent('.odnareas'), /1 cluster, 40 lines.*cluster1 - 40L \u00b7 40 lines/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
