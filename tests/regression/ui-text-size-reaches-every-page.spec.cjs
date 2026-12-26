/* Regression test (the owner's interface prompt, fix 1). What the user saw: Text size set to Largest to read outdoors: the map and the forms grew, the CEF plan, the splicing and the ODN splicing stayed small.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: Settings › Text size reaches the CEF plan and both splicing pages, which open in a frame of their own: before they are drawn, and while they are open. Only the words of the page: the drawing and what is
   printed are the same at every size. Small and Very small leave these pages at Normal. At Largest on a phone of 360 px nothing goes past the edge, and each number of the power meter form is whole. (The older tests set --fs by hand inside the frame, and passed.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up.
   Run: node --test tests/regression/ui-text-size-reaches-every-page.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), M = require('./_opm.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const back = (fr) => fr.evaluate(() => { const b = document.getElementById('doneBtn') || document.getElementById('bDone'); return [getComputedStyle(document.documentElement).getPropertyValue('--fs').trim(), parseFloat(getComputedStyle(b.querySelector('.lbl') || b).fontSize)]; });
const near = (a, b, t) => assert.ok(Math.abs(a - b) < 0.06, `${t}: ${a}, not ${b}`);

for (const [n, dev] of [['a phone of 360 px', U.P360], ['a computer', U.PC]]) test(`the CEF plan and the splicing follow Text size: ${n}`, { timeout: 200000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    const see = async () => { const o = {}; await page.evaluate((s) => window.__polecam.cef.open(null, { pin: s }), V.S1); let fr = await V.cefPage(page); await page.waitForTimeout(500); o.cef = await back(fr); o.cefWide = await U.wide(fr); o.names = await fr.evaluate(() => { const t = [...document.querySelectorAll('#views svg text, #shd svg text')].filter((e) => e.getClientRects().length); return t.slice(0, 40).map((e) => `${e.textContent}|${e.getAttribute('font-size') || getComputedStyle(e).fontSize}`); }); await V.goBack(page, fr); await page.evaluate(() => window.__polecam.splice.open()); fr = await V.splicePage(page); await page.waitForTimeout(500); o.spl = await back(fr); o.splWide = await U.wide(fr); return [o, fr]; };
    await U.size(page, 1); const [a, f1] = await see(); assert.equal(a.cef[0], '1'); assert.equal(a.spl[0], '1'); await V.goBack(page, f1); await U.size(page, 1.45); const [b, fr] = await see(); assert.equal(b.cef[0], '1.45'); assert.equal(b.spl[0], '1.45'); near(b.cef[1] / a.cef[1], 1.45, 'the CEF plan'); near(b.spl[1] / a.spl[1], 1.45, 'the splicing'); assert.deepEqual([a.cefWide, a.splWide, b.cefWide, b.splWide], [0, 0, 0, 0], 'no page scrolls sideways'); assert.deepEqual(b.names, a.names, 'the drawing’s own words as they were');
    /* while it is open */ await U.size(page, 1.15); near((await back(fr))[1] / a.spl[1], 1.15, 'changed while the splicing is open'); /* Small, which a phone updated from an old version may still be set to: these pages stay at Normal, never smaller than they were */ await U.size(page, 0.9); assert.deepEqual(await back(fr), a.spl, 'Small: as at Normal'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('the ODN splicing and its power meter form: every number whole at Largest on 360 px, in both units', { timeout: 200000 }, async () => {
  const { page, ctx, errors } = await M.open(env, { dev: U.P360, at: '', opm: { 'DP-A3': { ref: 3, t: { 1: [-19.05, -19.15], 2: [-28.95, null] }, u: { 2: [1, null] }, by: 'Juan Demo', byd: '2026-12-26' } } }); try {
    await U.size(page, 1); let fr = await M.test(page, 'DP-A3'); const a = await back(fr); assert.equal(a[0], '1'); await M.shut(page, fr); await U.size(page, 1.45); fr = await M.test(page, 'DP-A3'); const b = await back(fr); assert.equal(b[0], '1.45'); near(b[1] / a[1], 1.45, 'the ODN splicing'); assert.equal(await U.wide(fr), 0);
    const cut = () => fr.evaluate(() => [...document.querySelectorAll('.dlg input')].filter((e) => e.value && e.scrollWidth > e.clientWidth).map((e) => `${e.dataset.opm} ${e.value} ${e.scrollWidth} > ${e.clientWidth}`)); assert.deepEqual(await cut(), []); assert.deepEqual(await fr.$$eval('.olp[data-port="2"] .opunit', (S) => S.map((e) => e.dataset.u || '')), ['dB', '']); await M.type(page, fr, 't.7.1', '-31.27'); assert.deepEqual(await cut(), []);
    const over = await fr.evaluate(() => { const d = document.querySelector('.dlg'), L = [...d.querySelectorAll('.olp .la, .olp input, .oph, .olfig b')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > innerWidth); return [d.scrollWidth - d.clientWidth, L.length, [...d.querySelectorAll('.olfig b')].filter((e) => e.scrollWidth > e.clientWidth + 1).length]; }); assert.deepEqual(over, [0, 0, 0]); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
