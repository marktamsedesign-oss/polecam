/* Regression test (the owner's interface prompt, fix 12). What the user saw in Dark, on the ODN splicing page: the red "1:16" tag of a NAP in By pole (contrast 3.3 to 1), the brown note of what has changed since it was
   done (2.8) and the small "dB" of a port in the other unit (4.1) were hard to read.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: in Dark each of the three is 4.5 to 1 or more on what is under it; in Light their colours are as they were. (The whole page is in the Dark walk of tests/theme.spec.cjs.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up.
   Run: node --test tests/regression/odn-splicing-readable-in-dark.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const M = require('./_opm.cjs'), R = M.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** The contrast of an element's words (or of what its ::after writes) on the first background under it, and the colour. */
const seen = (fr, sel, after) => fr.evaluate(([q, a]) => { const e = document.querySelector(q), n = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c)[1].split(/[\s,/]+/).filter(Boolean).map(Number); return m.length > 3 ? m : [...m, 1]; }, lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  if (!e) return null; const ink = n(getComputedStyle(e, a || null).color); let b = null; for (let x = a ? e.querySelector('input') || e : e; x && !b; x = x.parentElement) { const c = n(getComputedStyle(x).backgroundColor); if (c[3] > 0.9) b = c; } const x = lum(ink), y = lum(b || [255, 255, 255]); return { r: Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 10) / 10, c: ink.slice(0, 3).join() }; }, [sel, after]);

for (const [n, dark] of [['Dark', true], ['Light', false]]) test(`the NAP’s tag, what changed, and the unit: ${n}`, { timeout: 120000 }, async () => {
  const { page, ctx, errors } = await M.open(env, { at: '', opm: { 'DP-A3': { ref: 3, t: { 1: [-19.05, null], 2: [-28.95, null] }, u: { 2: [1, null] }, by: 'Juan Demo', byd: '2026-12-26' } } }); try {
    if (dark) await page.evaluate(() => { const t = document.getElementById('setTheme'); t.value = 'dark'; t.dispatchEvent(new Event('change', { bubbles: true })); }); const fr = await M.Q.openSplicing(page); await fr.click('[data-by="pole"]'); const tag = await seen(fr, '.bx.nap');
    const key = await fr.evaluate(() => [...document.querySelectorAll('.ostop')].find((e) => e.querySelector('[data-act="out"][data-out="1"]')).getAttribute('data-stop')); await fr.click(`[data-act="done"][data-key="${key}"]`); await fr.click(`.ostop[data-stop="${key}"] [data-act="out"][data-out="1"]`); await fr.click('.dlg .opick[data-nap=""]'); await fr.click('.dlg .x'); const chg = await seen(fr, '.oprog .chg');
    await fr.click('[data-by="loss"]'); await fr.click('.olrow[data-nap$="a3:1"]'); await fr.evaluate(() => document.querySelectorAll('.dlg details').forEach((d) => { d.open = true; })); const U = await fr.evaluate(() => [...document.querySelectorAll('.opunit[data-u]')].filter((x) => x.dataset.u).map((e, i) => { e.id = `unit${i}`; return e.dataset.u; })), units = []; assert.deepEqual([U.includes('dB'), U.includes('dBm')], [true, true], U.join()); for (const k of ['dB', 'dBm']) units.push([`the unit ${k}`, await seen(fr, `#unit${U.indexOf(k)}`, '::after')]);
    if (dark) { for (const [w, v] of [['the NAP’s tag', tag], ['what changed', chg], ...units]) assert.ok(v && v.r >= 4.5, `${w}: ${JSON.stringify(v)}`); } else assert.deepEqual([tag.c, chg.c], ['215,25,32', '163,71,0'], 'Light: as they were'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
