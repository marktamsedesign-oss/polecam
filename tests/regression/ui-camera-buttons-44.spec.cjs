/* Regression test (the owner's interface prompt, fix 3). What the user saw: in the camera, zoom (0.5×, 1×, 2×, 4×) was 38 px high and the bar that reads the pole's ID 36; while marking a photo the five tools were 40 and
   the four colors 30.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: they can be tapped by a finger (44 px; a color keeps its round look and gets a larger place to tap); the ID bar stays on one line at 360 px, whole; nothing goes past the edge; the white capture button stays.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/ui-camera-buttons-44.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), R = U.R; let env = null; before(async () => { env = await R.start({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO CAMERA 44';
for (const [n, dev, fs] of [['360 px, Normal', U.P360, 1], ['360 px, Largest', U.P360, 1.45], ['390 px, Normal', U.P390, 1]]) test(`zoom, the ID bar and the marks of a photo: ${n}`, { timeout: 150000 }, async () => {
  const L = W.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, net: 'access', odn: undefined } } } }); try {
    await N.synced(page); await U.size(page, fs); await page.evaluate(() => document.getElementById('captureBtn').click()); await page.waitForSelector('#camera:not([hidden])', { timeout: 20000 }); await page.waitForTimeout(1500);
    /* both bars as they are at their fullest: every zoom, and the ID bar with all its buttons */ await page.evaluate(() => { document.getElementById('zoomBar').hidden = false; document.querySelectorAll('#zoomBar button').forEach((b) => { b.hidden = false; }); document.getElementById('scanPrompt').hidden = false; document.getElementById('scanPhoto').hidden = false; }); await page.waitForTimeout(200);
    assert.equal((await U.small(page, '#zoomBar')).join('\n'), '', 'zoom'); assert.equal((await U.small(page, '#scanPrompt')).join('\n'), '', 'the ID bar'); const bar = await page.evaluate(() => { const B = [...document.querySelectorAll('#scanPrompt .spb')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()), Z = document.getElementById('zoomBar').getBoundingClientRect(); return { one: new Set(B.map((r) => Math.round(r.top))).size, n: B.length, right: Math.max(...B.map((r) => r.right), Z.right) - innerWidth, left: Math.min(...B.map((r) => r.left), Z.left), over: B.some((r, i) => i && r.left < B[i - 1].right - 0.5) }; }); assert.ok(bar.n >= 5 && bar.one === 1 && bar.right <= 0 && bar.left >= 0 && !bar.over, `on one line, on the screen: ${JSON.stringify(bar)}`);
    await page.click('#camClose'); await page.waitForTimeout(500); await page.evaluate(() => { const e = document.getElementById('boxer'); e.hidden = false; e.style.zIndex = 2000; }); await page.waitForTimeout(250); assert.equal((await U.small(page, '#boxModes')).join('\n'), '', 'the marks: tools and colors'); assert.deepEqual(await U.out(page, '#boxer'), []);
    const sw = await page.$$eval('#boxColors .sw', (S) => S.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), getComputedStyle(e).borderRadius]; })); assert.ok(sw.length >= 4 && sw.every((x) => x[0] === x[1] && x[2] === '50%'), `still round: ${JSON.stringify(sw)}`); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
