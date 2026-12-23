/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: on the splicing page, "Fiber order" set to "by number" on the detailed drawing showed on the screen only: the One PDF
     printed the fibers in the other order ("fewer crossings"), and the page opened again forgot it.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E7).
   Run: node --test tests/regression/splice-fiber-order-by-number-prints.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/** A PDF's drawing (its pages' content streams), without its Info (title, creator) */
const streams = (bytes) => (bytes.match(/stream\n[\s\S]*?\nendstream/g) || []).join('\n');

test('"Fiber order: by number" tapped on the page: saved with the work, the One PDF draws it as the page does; Undo takes it back', async () => {
  const sv = X.kept({ A: { to: ['d7site01', 'd7site02'], count: 3 }, set: { ek: 2 } });
  const { ctx, page, errors } = await X.openApp(env, { splice2: sv });
  const pdf0 = streams((await X.onePdf(page)).bytes);
  const fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setView('det'); window.UI.render(); }); await page.waitForTimeout(300);
  await fr.click('[aria-label="More for the drawing"]'); await page.waitForTimeout(200); /* (the drawing's More menu: Fiber order) */
  await fr.click('#lanesBtn'); await page.waitForTimeout(1200);
  assert.equal(await fr.evaluate(() => !!window.AskPage.state.set.lanesOff), true, 'on the page');
  assert.equal(await page.evaluate(() => (window.__polecam.splice.of2().set || {}).lanesOff), true, 'saved with the work');
  const mine = await fr.evaluate(() => { const b = window.Splice.toPDF(window.UIcore.sheetsAll()); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; });
  const pdf1 = streams((await X.onePdf(page)).bytes);
  assert.notEqual(pdf1, pdf0, 'the One PDF changed');
  assert.equal(pdf1, streams(mine), 'the One PDF draws what the page exports');
  await fr.click('#undoBtn'); await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => (window.__polecam.splice.of2().set || {}).lanesOff), undefined, 'Undo: fewer crossings again, saved');
  assert.equal(streams((await X.onePdf(page)).bytes), pdf0, 'the One PDF as before');
  assert.deepEqual(errors, []); await ctx.close();
});
