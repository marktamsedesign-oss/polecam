/* What the owner saw: Projects had a row for each CEF plan, none for the splicing details.
   Found: 2026-12-23 (the owner's navigation list, gap 1). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: Projects shows one "Splicing details" row beside the CEF plans' with the state its step says (not made yet, what is left,
   ready) and a button: Start when not made yet, Open after; it opens the splicing details of that project. Only where the step is: an As-Plan or an
   As-Built with cables.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/projects-splicing-row.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const row = (page) => page.evaluate(() => [...document.querySelectorAll('#curCef .cefrow[data-spl]')].map((d) => [d.querySelector('span').textContent, ...[...d.querySelectorAll('button')].map((b) => b.textContent)]));
const rowSoon = async (page) => { await N.until(page, () => ![...document.querySelectorAll('#curCef .cefrow[data-spl]')].some((d) => /checking/.test(d.textContent)), null, 15); return row(page); };

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: the row's state and its button; it opens the splicing details`, async () => {
    const P = N.proj({}), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D });
    await N.steps(page); assert.deepEqual(await rowSoon(page), [['Splicing details · not made yet', 'Start']]);
    assert.ok(await page.evaluate(() => { const L = [...document.querySelectorAll('#curCef .cefrow')]; return L.length === 3 && L[2].dataset.spl === 'none'; }), 'after the CEF plans\' rows');
    await page.click('#curCef [data-spl="open"]'); const fr = await N.splicePage(page); assert.equal(await N.top(page), 'spliceSheet');
    await N.answer(fr); assert.ok(await N.until(page, () => window.__polecam.splice.ready().then((r) => r.st === 'ok'))); await N.wait(page, 600);
    await page.evaluate(() => window.__spliceHost.close()); await N.wait(page, 700); await N.closeAll(page);
    await N.steps(page); assert.deepEqual(await rowSoon(page), [['Splicing details · ready', 'Open']]);
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. only where the step is: an As-Built has it, an Audit and a project with no cables do not; another project\'s steps count its splicing too', async () => {
  const A = N.proj({ name: 'DEMO ROW PLAN', splice2: N.SAVED }), E = N.proj({ name: 'DEMO ROW BUILT', purpose: 'As-built', tag: 'i' }), B = N.proj({ name: 'DEMO ROW AUDIT', purpose: 'Audit', tag: 'g' }), C = N.proj({ name: 'DEMO ROW DRY', cables: false, tag: 'h' });
  const { ctx, page, errors } = await N.open(env, { projects: N.set(B, C, A, E), project: B.name, dev: N.DESK });
  const card = () => page.evaluate((n) => { const c = [...document.querySelectorAll('#taskList .task')].find((x) => x.dataset.name === n); return c ? c.querySelector('.tp').textContent : ''; }, A.name);
  await N.steps(page); assert.deepEqual(await row(page), [], 'an Audit');
  assert.ok(await N.until(page, (n) => { const c = [...document.querySelectorAll('#taskList .task')].find((x) => x.dataset.name === n); return !!c && /Next: Export the plan drawing/.test(c.querySelector('.tp').textContent); }, A.name, 15), `the other project's card goes past its ready splicing: ${await card()}`);
  await N.closeAll(page); await N.openProject(page, C.name); await N.steps(page); assert.deepEqual(await row(page), [], 'no cables');
  await N.closeAll(page); await N.openProject(page, A.name); await N.steps(page); assert.deepEqual(await rowSoon(page), [['Splicing details · ready', 'Open']]);
  await N.closeAll(page); await N.openProject(page, E.name); await N.steps(page); assert.deepEqual(await rowSoon(page), [['Splicing details · not made yet', 'Start']], 'an As-Built');
  assert.deepEqual(errors, []); await ctx.close();
});
