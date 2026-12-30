/* Regression test (the owner's interface prompt, fix 18, pick E). What the user saw: in the Drawing's Edit, More had "All automatic" and the orange button's list "All back to automatic": the same, asked in two ways;
   Re-arrange stood in both places too.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: both are in the list of the button that counts what was changed by hand, only: there the user sees what goes back. The button shows whatever was changed. It asks first, and one Undo brings all back; the
   texts and photos the user added stay.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/drawing-one-back-to-automatic.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const KEYS = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin'];

for (const [n, dev] of [['a phone', U.P390], ['a computer', U.PC]]) test(`one button for it, in the list; Undo brings it all back; a photo, a number, a pole's details, a cable label, each alone: ${n}`, { timeout: 300000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await V.template(page); await V.drawing(page); await V.planShown(page); await page.evaluate(() => [...document.querySelectorAll('.drwico .drwmode button, #drawing .drwmode button')].find((b) => /^Edit$/.test(b.textContent.trim())).click()); await page.waitForTimeout(500);
    const pins = () => page.evaluate(([x, K]) => { const m = window.__polecam.S.meta[x]; return K.reduce((a, k) => a.concat(Object.keys(m[k] || {}).map((i) => `${k}:${i}`)), []).sort(); }, [p.name, KEYS]), chip = () => page.evaluate(() => { const b = document.getElementById('drawChg'), r = b.getBoundingClientRect(); return !b.hidden && r.width > 10 ? +document.getElementById('drawChgN').textContent : null; });
    const nudge = async (re) => { const id = await page.evaluate((s) => { const it = window.__polecam.drwMv().items.find((x) => new RegExp(s).test(x.id) && !x.hidden); if (!it) return null; window.__polecam.drwTest.sel([it.id]); window.__polecam.drwTest.move([it.id], [2, 1]); return it.id; }, re); await page.waitForTimeout(500); return id; };
    const kinds = []; for (const [w, re] of [['a photo', '^ph:'], ['a number', '^num:'], ['a pole’s details', '^lbl:'], ['a cable label', '^cab:']]) { const id = await nudge(re); if (!id || !(await pins()).length) continue; kinds.push(w); assert.equal(await chip(), 1, `${w} (${id}): the button counts it`); await page.evaluate(() => document.getElementById('drawUndo').click()); await page.waitForTimeout(400); assert.deepEqual(await pins(), [], `${w}: Undo`); } assert.ok(kinds.length >= 3, `moved by itself: ${kinds.join()}`);
    for (const re of ['^num:', '^lbl:']) await nudge(re); const was = await pins(); assert.ok(was.length >= 2, was.join()); await page.keyboard.press('Escape'); await page.click('#drawIcons [data-a="more"]'); await page.waitForTimeout(200); const more = await page.evaluate(() => [...document.querySelectorAll('#drawIcoPop [data-a]')].map((b) => b.dataset.a)); assert.ok(more.includes('several') && more.includes('box') && more.includes('phlines'), more.join()); assert.ok(!more.includes('autoall') && !more.includes('rearr'), more.join()); await page.keyboard.press('Escape');
    await page.click('#drawChg'); await page.waitForTimeout(250); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#drawing button')].filter((b) => b.offsetParent && /^All (back to )?automatic$/.test(b.textContent.trim())).map((b) => b.textContent.trim())), ['All back to automatic']); await page.click('#drawChgBox [data-c="all"]'); const q = await R.asked(page); assert.match(q.t, /^All back to automatic: \d+ elements\?$/); await R.press(page, 'All back to automatic'); await page.waitForTimeout(400); assert.deepEqual(await pins(), [], 'all back'); assert.equal(await chip(), 0);
    await page.evaluate(() => document.getElementById('drawUndo').click()); await page.waitForTimeout(400); assert.deepEqual(await pins(), was, 'one Undo brings all back'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
