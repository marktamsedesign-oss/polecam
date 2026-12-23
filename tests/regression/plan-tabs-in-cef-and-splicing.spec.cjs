/* What the owner saw: the CEF plan and the splicing details had no way to each other: from one to the other meant Done, the Drawing, and a second small
   round button.
   Found: 2026-12-23 (the owner's navigation list, gap 3). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: both pages' headers have the Drawing's tabs (Plan, CEF plan, Splicing) with their dots, the page's own marked. A tab saves the
   page, closes it and opens the other over the same screen (one page of the plans open at a time), and coming back by a tab finds the page where it was.
   Plan goes to the Drawing. With several tower sites the CEF plan tab asks which. A CEF-Plan task has no tabs. It fails if work is lost on the way.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/plan-tabs-in-cef-and-splicing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const serial = (page, id) => page.evaluate((x) => { const P = window.__polecam, p = (P.S.meta[P.S.project].cef.plans || []).find((q) => q.id === x); return p && p.sk.site.serial; }, id);
const pickSite = async (page, re) => { const q = await N.asked(page, 5000); assert.equal(q && q.t, 'Which CEF plan?'); await page.evaluate((s) => [...document.querySelectorAll('#askBox button')].find((b) => new RegExp(s).test(b.textContent)).click(), re); };

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: CEF plan to splicing and back, in place, the work saved each time; Plan goes to the Drawing`, async () => {
    const P = N.proj({}), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page); await N.drawing(page);
    await page.click('#drwTabs [data-tab="cef"]'); await N.wait(page, 300); await page.evaluate((id) => document.querySelector(`#drawCefList [data-cef="open"][data-pin="${id}"]`).click(), N.S1);
    let cf = await N.cefPage(page); await N.wait(page, 500);
    assert.deepEqual(await N.tabsSay(cf), ['Plan', 'CEF plan* ok', 'Splicing miss'], 'its own marked'); { const T = await N.tabs(cf); assert.ok(T.every((x) => x.h >= 40 && !x.cut && !x.out), JSON.stringify(T)); }

    /* typed, and at once the splicing's tab: saved */
    await cf.evaluate(() => { applyField('site.serial', { value: 'DEMO-501' }); refresh(true); setView('iso'); }); await cf.click('#planTabs [data-ptab="splice"]');
    let fr = await N.splicePage(page); await N.wait(page, 500);
    assert.equal(await serial(page, 'cefmpl01'), 'DEMO-501', 'the CEF plan saved on the way'); assert.deepEqual(await N.sheets(page), ['drawing', 'spliceSheet'], 'over the same screen, one page of the plans at a time');
    assert.deepEqual(await N.tabsSay(fr), ['Plan', 'CEF plan ok', 'Splicing* miss'], 'nothing answered yet: amber'); { const T = await N.tabs(fr); assert.ok(T.every((x) => x.h >= 40 && !x.cut && !x.out), JSON.stringify(T)); }
    await N.answer(fr); await N.wait(page, 400); assert.deepEqual(await N.tabsSay(fr), ['Plan', 'CEF plan ok', 'Splicing* ok'], 'answered: green on the page itself');
    await fr.evaluate(() => window.UI.openPanel('enc:cfcl01') || window.UI.setView('det')); await N.wait(page, 300); const at = await fr.evaluate(() => [window.AskPage.state.view, window.AskPage.state.panel.at]);

    /* back by the tab: the same CEF plan, not asked, where it was */
    await fr.click('#planTabs [data-ptab="cef"]'); cf = await N.cefPage(page); await N.wait(page, 500);
    assert.equal(await page.evaluate(() => window.__polecam.cef.now().id), 'cefmpl01', 'the plan it came from'); assert.equal(await cf.evaluate(() => view), 'iso', 'its view kept');
    assert.ok(await page.evaluate(() => window.__polecam.splice.started()), 'the splicing saved on the way'); assert.deepEqual(await N.sheets(page), ['drawing', 'cefSheet']);
    await N.until(page, () => window.__polecam.splice.ready().then((r) => r.st === 'ok')); await N.wait(page, 400); assert.deepEqual(await N.tabsSay(cf), ['Plan', 'CEF plan* ok', 'Splicing ok']);
    await cf.click('#planTabs [data-ptab="splice"]'); fr = await N.splicePage(page); await N.wait(page, 500);
    assert.deepEqual(await fr.evaluate(() => [window.AskPage.state.view, window.AskPage.state.panel.at]), at, 'the splicing where it was');

    /* Plan: the Drawing under it */
    await fr.click('#planTabs [data-ptab="plan"]'); await N.wait(page, 900); assert.deepEqual(await N.sheets(page), ['drawing']); assert.deepEqual(await N.tabsSay(page), ['Plan*', 'CEF plan ok', 'Splicing ok']);
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. opened from Projects: the CEF plan tab asks which of the two sites, Cancel stays; Plan opens the Drawing over Projects, and back comes to Projects', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.PHONE412 });
  await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow[data-spl] [data-spl="open"]').click()); let fr = await N.splicePage(page); await N.wait(page, 400);
  await fr.click('#planTabs [data-ptab="cef"]'); let q = await N.asked(page, 5000); assert.deepEqual(q.b, ['MAPLE HILL / MPL01 · open', 'CEDAR POINT / CDR02 · open', 'Cancel']);
  await page.evaluate(() => [...document.querySelectorAll('#askBox button')].find((b) => b.textContent === 'Cancel').click()); await N.wait(page, 500); assert.equal(await N.top(page), 'spliceSheet', 'Cancel: still on the splicing');
  await fr.click('#planTabs [data-ptab="cef"]'); await pickSite(page, 'CEDAR'); const cf = await N.cefPage(page); assert.equal(await page.evaluate(() => window.__polecam.cef.now().pin), N.S2); assert.deepEqual(await N.sheets(page), ['projects', 'cefSheet']);
  await cf.click('#planTabs [data-ptab="plan"]'); await N.until(page, () => !document.getElementById('drawing').hidden, null, 20); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), ['projects', 'drawing'], 'over the same screen');
  assert.deepEqual((await N.tabs(page)).map((x) => x.t), ['Plan', 'CEF plan', 'Splicing']); await page.goBack(); await N.wait(page, 600); assert.deepEqual(await N.sheets(page), ['projects']);
  assert.deepEqual(errors, []); await ctx.close();
});

test('3. a CEF-Plan task: its editor has no tabs, only its way back; an As-Plan with no cable stays on its CEF plan and says why', async () => {
  const C = N.proj({ name: 'DEMO CEF TASK', purpose: 'CEF-plan', cables: false, edit: (b) => { b.meta.cef.plans = b.meta.cef.plans.slice(0, 1).map(({ pin, ...x }) => x); b.recs = []; } }), P = N.proj({ name: 'DEMO NO CABLE', cables: false, tag: 'q' });
  const { ctx, page, errors } = await N.open(env, { projects: N.set(C, P), project: P.name, dev: N.PHONE412 });
  await page.evaluate((id) => window.__polecam.cefRiser && document.getElementById('projectBtn').click(), 0); await N.wait(page, 500);
  await page.evaluate(() => document.querySelector('#projects .cefrow:not([data-spl]) button').click()); let cf = await N.cefPage(page); await N.wait(page, 300);
  assert.deepEqual((await N.tabs(cf)).map((x) => x.t), ['Plan', 'CEF plan', 'Splicing']); await page.evaluate(() => { window.__said.length = 0; }); await cf.click('#planTabs [data-ptab="splice"]'); await N.wait(page, 500);
  assert.equal(await N.top(page), 'cefSheet', 'still on the CEF plan'); assert.ok((await N.said(page)).some((t) => /^Draw the cables first/.test(t)), JSON.stringify(await N.said(page)));
  await N.goBack(page, cf); await N.closeAll(page); await N.openProject(page, C.name); await N.wait(page, 600);
  if (!(await page.evaluate(() => !document.getElementById('cefSheet').hidden))) await page.evaluate(() => { document.getElementById('projectBtn').click(); setTimeout(() => document.querySelector('#projects .cefrow:not([data-spl]) button').click(), 300); });
  cf = await N.cefPage(page); await N.wait(page, 300); assert.equal(await N.tabs(cf), null, 'no tabs'); const b = await N.back(cf); assert.match(b.t, /^\u2039 (Map|Projects)$/); assert.ok(b.h >= 44 && !b.out, JSON.stringify(b));
  assert.deepEqual(errors, []); await ctx.close();
});
