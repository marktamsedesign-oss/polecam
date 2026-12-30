/* Regression test (the owner's interface prompt, fix 5). What the user saw (worked out by calculation, then looked at): an ODN As-Plan has eight round buttons over the map; on a short phone, or with the browser's address
   bar showing, the first ones went under the top bar: Add Pin first.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: whatever the height of the screen, no map button is under a bar: Add Pin, Edit route and My location answer a tap at their middle, and every other one can be reached (the buttons take a second column where
   one is too high). A phone with room enough looks as before; the tools start open; no words on the icons.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/ui-map-buttons-clear-of-top-bar.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO SHORT', dev = (w, h) => ({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });
const project = (kind) => { const L = W.toApp(P), m = { ...L.meta }; if (kind === 'CORE') { m.net = 'core'; delete m.odn; } if (kind === 'PAT') { delete m.odn; delete m.net; m.mode = 'inspect'; m.purpose = 'PAT'; m.cat = 'PAT'; } return { [P]: { recs: L.recs, meta: m } }; };
/** Each map button shown: its name, whether a tap at its middle is its own (scrolled to where it needs), and its box. */
const buttons = (page) => page.evaluate(() => [...document.querySelectorAll('#mapbtns > button')].filter((b) => b.offsetParent && b.getBoundingClientRect().width > 4).map((b) => { let r = b.getBoundingClientRect(); const at = () => { const h = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!h && (h === b || b.contains(h)); }, now = at(); if (!now) { b.scrollIntoView({ block: 'nearest' }); r = b.getBoundingClientRect(); } const f = [b.id, now, at(), Math.round(r.x), Math.round(r.y), Math.round(r.height), r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight]; return f; }));

for (const kind of ['ODN', 'CORE', 'PAT']) test(`${kind}: 360 x 640, 390 x 600 and 844 x 390, on the map and in Edit route, Normal and Largest`, { timeout: 280000 }, async () => {
  for (const [w, h] of [[360, 640], [390, 600], [844, 390]]) { const { page, ctx, errors } = await env.open({ dev: dev(w, h), user: R.JUAN, seed: N.SEED, project: P, projects: project(kind) }); try {
    await N.synced(page); for (const fs of [1, 1.45]) { await U.size(page, fs); for (const route of kind === 'PAT' ? [false] : [false, true]) { if (route) { await page.evaluate(() => { const b = document.getElementById('routeBtn'); if (b && b.offsetParent) b.click(); }); await page.waitForTimeout(700); }
      const B = await buttons(page), t = `${w} x ${h}, ${fs}${route ? ', Edit route' : ''}: ${JSON.stringify(B)}`; assert.ok(B.length >= (route ? 3 : 4), t); for (const b of B) { assert.ok(b[2], `${b[0]} can be reached: ${t}`); assert.ok(b[5] >= 43.5 && b[6], `${b[0]} whole on the screen: ${t}`); if (['pinAddBtn', 'routeBtn', 'locateBtn'].includes(b[0])) assert.ok(b[1], `${b[0]} answers a tap as it is: ${t}`); } const over = B.some((a, i) => B.some((c, j) => j > i && Math.abs(a[3] - c[3]) < 40 && Math.abs(a[4] - c[4]) < 40)); assert.ok(!over, `none over another: ${t}`);
      if (route) { await page.evaluate(() => { const b = document.getElementById('routeBtn'); if (b) b.click(); }); await page.waitForTimeout(500); } } } assert.deepEqual(errors, []);
  } finally { await ctx.close(); } }
});
test('a phone with room enough: one column, as before', { timeout: 100000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: dev(390, 844), user: R.JUAN, seed: N.SEED, project: P, projects: project('ODN') }); try { await N.synced(page); const B = await buttons(page); assert.ok(B.length >= 7); assert.equal(new Set(B.map((b) => b[3])).size, 1, JSON.stringify(B)); assert.ok(B.every((b) => b[1])); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
