/* Regression test (the owner's interface prompt, fix 4). What the user saw: on a phone the CEF plan's drawing tools were large, but its form was made for a mouse: the (i) of a field 22 px, Menu and Add a gate 28 to 30,
   Site label lines 32, Sketch / Isometric / Sheets and Undo 34, every field and its − and + 36.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: on a phone and a tablet every button and field of the form can be tapped by a finger (44 px; the (i) keeps its look with a larger place to tap); its words are 13 px or more, and what is typed 16 px or more
   (an iPhone zooms the page in on a smaller field). The drawing takes the screen and the form comes up from the bottom, as before; a computer's form stays.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/cef-form-buttons-44-on-phone.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const SEL = 'button, select, summary, input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"]):not([type="color"]):not([type="range"]), .hi';
/** The form at its full height; each place of its Menu, then an item selected: f(name). */
async function places(fr, page, f) {
  const up = () => fr.evaluate(() => { const d = document.querySelector('.desk'); if (d) d.dataset.sh = 'full'; }), menu = () => fr.evaluate(() => { const b = [...document.querySelectorAll('.panel button')].find((x) => x.offsetParent && /^\W*Menu$/.test(x.textContent.trim())); if (b) b.click(); return !!b; }); await up(); await page.waitForTimeout(400);
  const n = await fr.evaluate(() => document.querySelectorAll('.home .hb').length); assert.ok(n >= 5, `${n} places in the Menu`); await f('Menu'); for (let i = 0; i < n; i++) { const t = await fr.evaluate((k) => { const b = document.querySelectorAll('.home .hb')[k], w = b.querySelector('b') ? b.querySelector('b').textContent : b.textContent; b.click(); return w; }, i); await page.waitForTimeout(250); await up(); await fr.evaluate(() => document.querySelectorAll('.panel details').forEach((d) => { d.open = true; })); await page.waitForTimeout(250); await f(t); if (!(await menu())) assert.equal(i, n - 1, `${t}: a way back to the Menu`); await page.waitForTimeout(200); }
  await fr.evaluate(() => { sel = ROOT.els[0].id; refresh(); }); await page.waitForTimeout(300); await up(); await page.waitForTimeout(300); await f('an item selected');
}
const open = async (dev, fs) => { const p = V.proj(), x = await V.open(env, { dev, user: V.JUAN, project: p.name, projects: V.set(p) }); await U.size(x.page, fs); await x.page.evaluate((s) => window.__polecam.cef.open(null, { pin: s }), V.S1); const fr = await V.cefPage(x.page); await x.page.waitForTimeout(600); return { ...x, fr }; };
const words = (fr) => fr.evaluate(() => { const L = [], w = document.createTreeWalker(document.querySelector('.panel .tabbody') || document.querySelector('.panel'), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement, t = w.currentNode.textContent.trim(); if (!t || !e.offsetParent || e.closest('svg, .hi, .leg .n')) continue; const s = parseFloat(getComputedStyle(e).fontSize); if (s < 12.9) L.push(`${t.slice(0, 24)} ${s}`); } document.querySelectorAll('.panel input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="color"]), .panel select').forEach((e) => { const s = parseFloat(getComputedStyle(e).fontSize); if (e.offsetParent && s < 15.9) L.push(`field ${e.value.slice(0, 12)} ${s}`); }); return [...new Set(L)]; });

for (const [n, dev, fs] of [['390 px', U.P390, 1], ['360 px, Largest', U.P360, 1.45], ['a tablet', U.TAB, 1]]) test(`every button and field of the form, 44 px: ${n}`, { timeout: 200000 }, async () => {
  const { page, ctx, errors, fr } = await open(dev, fs); try {
    const bad = []; (await U.small(fr, '.bar', { sel: SEL })).forEach((x) => bad.push(`the bar: ${x}`)); await places(fr, page, async (t) => { (await U.small(fr, '.panel', { sel: SEL })).forEach((x) => bad.push(`${t}: ${x}`)); (await words(fr)).forEach((x) => bad.push(`${t}: small words: ${x}`)); (await U.out(fr, '.panel')).forEach((x) => bad.push(`${t}: past the edge: ${x}`)); }); assert.equal(bad.join('\n'), ''); assert.equal(await U.wide(fr), 0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a computer: its form as it was', { timeout: 120000 }, async () => {
  const { page, ctx, errors, fr } = await open(U.PC, 1); try { const h = await fr.evaluate(() => { const g = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetParent); return e ? Math.round(e.getBoundingClientRect().height) : 0; }; return [g('.f input'), g('.panel .b.s'), g('.hi')]; }); assert.ok(h.every((x) => !x || x < 40), JSON.stringify(h)); assert.deepEqual(errors, []); void page; } finally { await ctx.close(); }
});
