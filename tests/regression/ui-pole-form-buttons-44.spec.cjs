/* Regression test (the owner's interface prompt, fix 2). What the user saw: the pole form, which a surveyor uses most, had some of the smallest buttons: the answers still needed 30 px high, the IDs offered 32, the pole
   sizes, clamps and loops 36, the closure and NAP choices 40.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: on a phone and a tablet every button, chip and choice of the pole form can be tapped by a finger (44 px); the answers still needed stay on one line that scrolls sideways; a computer's sizes stay.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/ui-pole-form-buttons-44.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO FORM 44';
async function form(dev, fs, f) {
  const L = W.toApp(P); Object.assign(L.recs.find((r) => r.poleId === 'DP-A3'), { closure: true, closureId: 'CL-07', details: [{ item: '10-pin alley arm', qty: 1 }] }); const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, net: 'access', odn: undefined } } } });
  try { await N.synced(page); await U.size(page, fs); const id = await page.evaluate(() => window.__polecam.points.find((p) => p.poleId === 'DP-A3').id); await page.evaluate((i) => window.__polecam.openEditorFor(i), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(700); await f(page); assert.deepEqual(errors, []); } finally { await ctx.close(); }
}
/** Each tab of the form, one after the other, with everything folded in it opened. */
async function tabs(page, f) { const T = await page.evaluate(() => [...document.querySelectorAll('#edTabs button')].filter((b) => b.offsetParent).map((b, i) => [i, b.textContent.trim()])); assert.ok(T.length > 1, JSON.stringify(T)); for (const [i, t] of T) { await page.evaluate((k) => { [...document.querySelectorAll('#edTabs button')].filter((b) => b.offsetParent)[k].click(); }, i); await page.waitForTimeout(250); await page.evaluate(() => document.querySelectorAll('#editor details').forEach((d) => { d.open = true; })); await page.waitForTimeout(200); await f(t); } }
const SEL = 'button, select, summary, .chip, input[type="text"], input[type="number"], input:not([type])';

for (const [n, dev, fs] of [['a phone of 390 px, Normal', U.P390, 1], ['a phone of 360 px, Largest', U.P360, 1.45], ['a tablet', U.TAB, 1]]) test(`every control of every tab, 44 px: ${n}`, { timeout: 200000 }, () => form(dev, fs, async (page) => {
  const bad = []; await tabs(page, async (t) => { (await U.small(page, '#editor', { sel: SEL })).forEach((x) => bad.push(`${t}: ${x}`)); }); assert.equal(bad.join('\n'), ''); const S = await page.evaluate(() => { const e = document.getElementById('edSum'), B = [...e.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().top)); return [B.length, new Set(B).size, e.offsetParent ? getComputedStyle(e).overflowX : '']; }); assert.ok(S[0] < 2 || S[1] === 1, `the answers still needed on one line: ${S}`); assert.deepEqual(await U.out(page, '#editor'), []);
}));
test('a computer: the sizes it had', { timeout: 120000 }, () => form(U.PC, 1, async (page) => { const h = await page.evaluate(() => { const g = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); return e ? Math.round(e.getBoundingClientRect().height) : 0; }; return [g('#edSum button'), g('#editor .chip.small'), g('#editor .btn.small')]; }); assert.ok(h.every((x) => !x || x < 43), JSON.stringify(h)); }));
