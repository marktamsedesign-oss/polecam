/* What the owner saw: the closure on the riser pole is one thing on two pages (the CEF plan draws it, the splicing splices in it) and neither led to the
   other; nor did a site's ODF.
   Found: 2026-12-23 (the owner's navigation list, gap 3). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: in the CEF plan the riser closure (its name, its pole, or a closure drawn there) offers "Open in splicing \u203a": the splicing opens on that
   closure, and "\u2039 CEF plan" comes back to the closure that was picked. In the splicing a site's ODF offers "Open its CEF plan \u203a", and "\u2039 Splicing" (the
   phone's Back too) comes back to that ODF. What each page was itself opened from is kept: its own back still goes there. A CEF-Plan task offers none.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/cef-riser-closure-to-splicing-and-back.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const openCef = async (page) => { await N.drawing(page); await page.click('#drwTabs [data-tab="cef"]'); await N.wait(page, 300); await page.evaluate((id) => document.querySelector(`#drawCefList [data-cef="open"][data-pin="${id}"]`).click(), N.S1); const f = await N.cefPage(page); await N.wait(page, 400); return f; };
/** What is picked on the CEF plan (as a tap picks it), and the text of its link. */
const pickIt = (cf, h) => cf.evaluate((q) => { const j = routeGeom(S).joins.find((x) => x.auto && x.pole), s = q === 'lab' ? { k: 'lab', key: 'clo' + (j.ck || '') } : { k: 'el', id: j.pole.id }; pick(s, true); refresh(true); const b = document.querySelector('[data-a="to-splice"]'); return b && b.offsetParent ? b.textContent : null; }, h);

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: the riser closure in the splicing, and back to it; then on to the Drawing`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    let cf = await openCef(page);
    for (const h of ['lab', 'pole']) {
      assert.equal(await pickIt(cf, h), 'Open in splicing \u203a', h); const was = await cf.evaluate(() => JSON.stringify(sel)); await N.wait(page, 200);
      if (dev === 'a phone') await cf.evaluate(() => document.querySelector('[data-a="to-splice"]').scrollIntoView({ block: 'center' }));
      await cf.click('[data-a="to-splice"]'); const fr = await N.splicePage(page); await N.wait(page, 600);
      const s = await fr.evaluate(() => { const C = window.UIcore, at = window.AskPage.state.panel.at, id = at.slice(4); return { at, type: C.ptType(id), cef: /^cefclo-cefmpl01/.test(id) }; });
      assert.deepEqual([s.type, s.cef], ['closure', true], `on that closure: ${s.at}`); assert.equal((await N.back(fr)).t, '\u2039 CEF plan');
      await N.goBack(page, fr); cf = await N.cefPage(page); await N.wait(page, 500);
      assert.equal(await cf.evaluate(() => JSON.stringify(sel)), was, 'the closure picked again'); assert.equal(await page.evaluate(() => window.__polecam.cef.now().id), 'cefmpl01'); assert.equal((await N.back(cf)).t, '\u2039 Drawing', 'what the CEF plan was opened from is kept');
    }
    await N.goBack(page, cf); assert.deepEqual(await N.sheets(page), ['drawing']);
    /* (the history keeps one step for each screen open: a frame sent back by it lost one, and the next Back closed two screens) */
    assert.equal(await page.evaluate(() => history.state && history.state.sheet), 'drawing'); await page.goBack(); await N.wait(page, 600); assert.deepEqual(await N.sheets(page), []); assert.ok(await page.evaluate(() => !!window.__polecam && !history.state), 'the app still open, on the map');
    assert.deepEqual(errors, []); await ctx.close();
  });

  test(`2. ${dev}: a site's ODF in the splicing opens its CEF plan, and back to that ODF (${dev === 'a phone' ? 'the phone\'s Back' : 'the button'})`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    await N.steps(page); await page.evaluate(() => document.querySelector('#projects .cefrow[data-spl] [data-spl="open"]').click()); let fr = await N.splicePage(page); await N.wait(page, 400);
    await fr.evaluate((id) => window.UI.openPanel(`fdu:${id}`), N.S1); await N.wait(page, 400);
    const b = await fr.evaluate(() => { const x = document.querySelector('[data-cefgo]'); return x && x.offsetParent ? x.textContent : null; }); assert.equal(b, 'Open its CEF plan \u203a');
    await fr.evaluate(() => document.querySelector('[data-cefgo]').click()); const cf = await N.cefPage(page); await N.wait(page, 500);
    assert.equal(await page.evaluate(() => window.__polecam.cef.now().pin), N.S1, 'that site\'s'); assert.equal((await N.back(cf)).t, '\u2039 Splicing'); assert.deepEqual(await N.sheets(page), ['projects', 'cefSheet']);
    if (dev === 'a phone') { await page.goBack(); await N.wait(page, 900); } else await N.goBack(page, cf);
    fr = await N.splicePage(page); await N.wait(page, 500); assert.equal(await fr.evaluate(() => window.AskPage.state.panel.at), `fdu:${N.S1}`, 'on that ODF again'); assert.equal((await N.back(fr)).t, '\u2039 Projects');
    assert.equal(await fr.evaluate(() => { window.UI.openPanel('enc:cfcl01'); return document.querySelectorAll('[data-cefgo]').length; }), 0, 'a closure of the route: no CEF plan of its own');
    await N.goBack(page, fr); assert.deepEqual(await N.sheets(page), ['projects']); assert.deepEqual(errors, []); await ctx.close();
  });
}
