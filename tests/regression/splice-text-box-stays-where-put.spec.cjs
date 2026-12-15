/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: on the splicing page, a text box on the single line moved by itself: about 2.4 mm when another text box was added,
     about 0.6 mm when a closure was hidden.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E15).
   Run: node --test tests/regression/splice-text-box-stays-where-put.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

test('the page: a text box added stays where it is on the sheet when another is added, when a closure is hidden, and when the page is opened again', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: X.kept({ A: { to: ['d7site01', 'd7site02'], count: 3 }, set: { ek: 2 } }) });
  let fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  const add = (id, s) => fr.evaluate(([i, t]) => window.UIcore.change('text box added', () => { const ST = window.AskPage.state; ST.A.texts = (ST.A.texts || []).concat([{ id: i, s: t }]); }), [id, s]);
  const box = (k) => fr.evaluate((key) => { window.UI.setView('sld'); const b = window.UIstage.boxOf(key); return b && b.map((v) => +v.toFixed(2)); }, k);
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); });
  await add('t1', 'DEMO NOTE ONE'); await page.waitForTimeout(300);
  const b1 = await box('note:t1'); assert.ok(b1, 'drawn');
  assert.equal(await fr.evaluate(() => Array.isArray(window.AskPage.state.A.texts[0].at)), true, 'its own place, kept with it');
  await add('t2', 'DEMO NOTE TWO'); await page.waitForTimeout(300);
  assert.deepEqual(await box('note:t1'), b1, 'another added: the first stays');
  const b2 = await box('note:t2');
  await add('t3', 'DEMO NOTE THREE'); await page.waitForTimeout(300);
  assert.deepEqual([await box('note:t1'), await box('note:t2')], [b1, b2], 'a third added: the first two stay');
  await fr.evaluate(() => window.UIcore.change('hidden', () => { const ST = window.AskPage.state; ST.A.hide = Object.assign({}, ST.A.hide, { d7tp20: true }); })); await page.waitForTimeout(300);
  assert.deepEqual([await box('note:t1'), await box('note:t2')], [b1, b2], 'CL-0720 hidden: none moves');
  const b3 = await box('note:t3');
  /* saved, opened again: where they were */
  await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(800);
  fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page again');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); });
  assert.deepEqual([await box('note:t1'), await box('note:t2'), await box('note:t3')], [b1, b2, b3], 'opened again: each where it was');
  assert.deepEqual(errors, []); await ctx.close();
});
