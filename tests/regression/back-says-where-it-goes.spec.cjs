/* What the owner saw: the splicing details' button always read "Done: back to the Drawing", wherever they were opened from (Export, Projects, the map), and
   on a phone it was a tick with no word.
   Found: 2026-12-23 (the owner's navigation list, gap 3). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: the splicing's and the CEF plan's back button names the screen it goes to: "\u2039 Drawing", "\u2039 Export", "\u2039 Projects", "\u2039 Map", its
   word shown on a phone too, 44 px or more, and it goes there. It fails if it reads "back to the Drawing" from anywhere else.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/back-says-where-it-goes.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const FROM = {
  Drawing: { sheet: 'drawing', splice: async (page) => { await N.drawing(page); await page.click('#drwTabs [data-tab="splice"]'); }, cef: async (page) => { await N.drawing(page); await page.click('#drwTabs [data-tab="cef"]'); await N.wait(page, 300); await page.evaluate(() => document.querySelector('#drawCefList [data-cef="open"]').click()); } },
  Export: { sheet: 'export', splice: async (page) => { await page.evaluate(() => document.getElementById('exportBtn').click()); await N.until(page, () => !!document.querySelector('#dxfPlansNeed [data-plan="spl"]') && !document.getElementById('dxfPlansNeed').hidden, null, 15); await page.evaluate(() => document.querySelector('#dxfPlansNeed [data-plan="spl"]').click()); },
    cef: async (page) => { await page.evaluate(() => document.getElementById('exportBtn').click()); await N.until(page, () => !!document.querySelector('#dxfPlansNeed [data-plan="cef"]') && !document.getElementById('dxfPlansNeed').hidden, null, 15); await page.evaluate(() => document.querySelector('#dxfPlansNeed [data-plan="cef"]').click()); } },
  Projects: { sheet: 'projects', splice: async (page) => { await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow[data-spl] [data-spl="open"]').click()); }, cef: async (page) => { await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow:not([data-spl]) button').click()); } },
  Map: { sheet: '', splice: async (page) => { await page.evaluate(() => window.__polecam.splice.open()); }, cef: async (page) => { const n = await N.nextStep(page); assert.match(n.title, /CEF plan/); await N.runStep(page); } } };

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: the splicing and the CEF plan, each opened from the Drawing, Export, Projects and the map: the word, its size, and it goes there`, async () => {
    const P = N.proj({ plans: ['cefcdr02'] }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    for (const [from, F] of Object.entries(FROM)) for (const kind of ['splice', 'cef']) {
      await F[kind](page); const fr = await (kind === 'splice' ? N.splicePage : N.cefPage)(page); await N.wait(page, 400);
      const b = await N.back(fr), at = `${kind} from ${from}: ${JSON.stringify(b)}`;
      assert.equal(b.t, `\u2039 ${from}`, at); assert.ok(b.h >= 44 && b.w >= 44 && !b.out, at); if (from !== 'Drawing') assert.doesNotMatch(b.say, /Drawing/i, at); assert.match(b.say, new RegExp(`^Back to (the )?${from}`, 'i'), at);
      await N.goBack(page, fr); assert.equal(await N.top(page), F.sheet, `${at}: it goes there`); await N.closeAll(page);
    }
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. a phone: its own Back goes the same way; Show on the map, back to the splicing: that page now says \u2039 Map', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.PHONE412 });
  await FROM.Projects.splice(page); let fr = await N.splicePage(page); await N.wait(page, 400); assert.equal((await N.back(fr)).t, '\u2039 Projects'); await page.goBack(); await N.wait(page, 800);
  for (let i = 0; i < 3 && await N.top(page) === 'spliceSheet'; i++) { await page.goBack(); await N.wait(page, 600); } assert.equal(await N.top(page), 'projects', 'the phone\'s Back'); await N.closeAll(page);
  await FROM.Drawing.splice(page); fr = await N.splicePage(page); await N.wait(page, 400); await fr.evaluate(() => window.UI.showOnMap('cfcl01')); await N.wait(page, 1000); assert.equal(await N.top(page), '', 'on the map');
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /Back to splicing/.test(x.textContent)); b.click(); }); fr = await N.splicePage(page); await N.wait(page, 500);
  assert.equal((await N.back(fr)).t, '\u2039 Map', 'the Drawing is not under it any more'); await N.goBack(page, fr); assert.equal(await N.top(page), '');
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. a 360 px phone: both headers fit, the word and the tabs whole', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } });
  for (const kind of ['splice', 'cef']) {
    await FROM.Projects[kind](page); const fr = await (kind === 'splice' ? N.splicePage : N.cefPage)(page); await N.wait(page, 500); const b = await N.back(fr), T = await N.tabs(fr);
    assert.equal(b.t, '\u2039 Projects', 'the longest word'); assert.ok(b.h >= 44 && !b.out, JSON.stringify(b)); assert.ok(T.every((x) => !x.cut && !x.out), `${kind}: ${JSON.stringify(T)}`);
    assert.ok(await fr.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${kind}: no sideways scroll`);
    await fr.evaluate(() => document.documentElement.style.setProperty('--fs', '1.45')); await N.wait(page, 200); // the largest text of the app: the way back whole, nothing over it, no sideways scroll (the tabs' words may shorten)
    const big = await fr.evaluate(() => { const b = document.getElementById('doneBtn') || document.getElementById('bDone'), r = b.getBoundingClientRect(), l = b.querySelector('.lbl').getBoundingClientRect(), t = document.getElementById('planTabs').getBoundingClientRect(); return { btn: [r.left, r.right], word: [l.left, l.right], tabs: [t.left, t.right, t.top - r.bottom], sc: document.documentElement.scrollWidth - innerWidth }; });
    assert.ok(big.word[1] <= big.btn[1] && (big.btn[1] <= big.tabs[0] || big.tabs[2] >= -0.5) && big.tabs[1] <= 360 && big.sc <= 0, `${kind}, largest text: ${JSON.stringify(big)}`); await N.goBack(page, fr); await N.closeAll(page);
  }
  assert.deepEqual(errors, []); await ctx.close();
});
