/* What the owner saw: the Drawing had tabs to its CEF plan and its splicing only when it was opened by a task's pencil; opened from the bottom bar, as
   most users open it, it had none, and nothing said whether those plans were made.
   Found: 2026-12-23 (the owner's navigation list, gap 3). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: every Drawing of an As-Plan or As-Built has the tabs Plan, CEF plan, Splicing in its header, whichever way it was opened, each
   plan with a dot: green made or ready, amber not made yet or not finished. The dots change as the plans are made, without opening the Drawing
   again. They fit a 360 px phone, at the largest text size too. A computer keeps the Drawing's title beside them.
   It fails if the tabs ever show only after the pencil again.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/plan-tabs-on-every-drawing.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const WHOLE = N.proj({}).meta.cef.plans.find((p) => p.id === 'cefmpl01').sk; // (the made-up site's plan, drawn)
const NOTMADE = ['Plan*', 'CEF plan miss', 'Splicing miss'];

for (const [dev, D] of [['a phone', N.PHONE412], ['a computer', N.DESK]]) {
  test(`1. ${dev}: the Drawing opened from the bottom bar has its tabs and dots; the dots change as the plans are made`, async () => {
    const P = N.proj({ plans: ['cefcdr02'] }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page);
    await N.drawing(page);
    assert.deepEqual(await N.tabsSay(page), NOTMADE, 'the bottom bar\'s Drawing: the three tabs, both plans still to make');
    let T = await N.tabs(page); assert.deepEqual(T.map((x) => [x.cut, x.out]), [[false, false], [false, false], [false, false]], 'whole, on the screen'); assert.ok(T.every((x) => x.h >= 40), JSON.stringify(T));
    assert.equal(T[1].say, 'CEF plan: 1 not made yet'); assert.equal(T[2].say, 'Splicing: not made yet');
    assert.equal(await page.evaluate(() => !!document.getElementById('drawTitle').offsetParent), dev === 'a computer', 'a phone: in the title\'s place; a computer: beside it');

    /* the CEF plan tab: the site pins, as before; the plan made there: green, on the Drawing still open */
    await page.click('#drwTabs [data-tab="cef"]'); await N.wait(page, 300);
    await page.evaluate((id) => document.querySelector(`#drawCefList [data-cef="open"][data-pin="${id}"]`).click(), N.S1);
    const cf = await N.cefPage(page); await cf.evaluate(() => { applyField('site.serial', { value: 'DEMO-77' }); refresh(true); saveNow(); });
    assert.ok(await N.until(page, (id) => window.__polecam.cef.now() && (window.__polecam.S.meta[window.__polecam.S.project].cef.plans || []).some((x) => x.pin === id), N.S1, 10), 'saved');
    await N.goBack(page, cf); assert.equal(await N.top(page), 'drawing');
    assert.deepEqual(await N.tabsSay(page), ['Plan*', 'CEF plan ok', 'Splicing miss'], 'made: green at once');

    /* the splicing: answered, but that blank CEF plan leaves one thing to fix: amber, and it says so; the plan drawn whole: green */
    await page.click('#drwTabs [data-tab="splice"]'); const fr = await N.splicePage(page); await N.answer(fr);
    assert.ok(await N.until(page, () => window.__polecam.splice.ready().then((r) => r.st === 'open' && r.left === 1)), 'one left'); await N.wait(page, 500); assert.equal((await N.tabs(fr))[2].say, 'Splicing: 1 to do or to fix');
    await N.goBack(page, fr); await page.evaluate(({ id, sk }) => { const P = window.__polecam, n = P.S.project, q = P.S.meta[n].cef.plans.find((x) => x.pin === id); P.cef.put(n, q.id, sk, { pin: id }); }, { id: N.S1, sk: WHOLE });
    await page.click('#drwTabs [data-tab="splice"]'); const fr2 = await N.splicePage(page); assert.ok(await N.until(page, () => window.__polecam.splice.ready().then((r) => r.st === 'ok')), 'answered'); await N.wait(page, 500);
    await N.goBack(page, fr2); assert.equal(await N.top(page), 'drawing');
    assert.ok(await N.until(page, () => !!document.querySelector('#drwTabs [data-tab="splice"] .pdot.ok'), null, 15), 'ready: green'); assert.deepEqual(await N.tabsSay(page), ['Plan*', 'CEF plan ok', 'Splicing ok']);
    assert.equal((await N.tabs(page))[2].say, 'Splicing: made');

    /* closed and opened again: there again */
    await N.closeAll(page); await N.drawing(page); await N.until(page, () => !!document.querySelector('#drwTabs [data-tab="splice"] .pdot.ok'), null, 15);
    assert.deepEqual(await N.tabsSay(page), ['Plan*', 'CEF plan ok', 'Splicing ok']); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. an As-Built too, and the task opened next: the tabs and dots are of the task shown', async () => {
  const B = N.proj({ name: 'DEMO TABS BUILT', purpose: 'As-built', splice2: N.SAVED }), P = N.proj({ name: 'DEMO TABS PLAN', plans: [], tag: 'q' });
  const { ctx, page, errors } = await N.open(env, { projects: N.set(B, P), project: B.name, dev: N.PHONE412 });
  await N.drawing(page); assert.ok(await N.until(page, () => !!document.querySelector('#drwTabs [data-tab="splice"] .pdot.ok, #drwTabs [data-tab="splice"] .pdot.miss'), null, 15));
  const st = await page.evaluate(() => window.__polecam.splice.ready().then((r) => (r.st === 'ok' ? 'ok' : 'miss')));
  assert.deepEqual((await N.tabs(page)).map((x) => [x.t, x.dot]), [['Plan', ''], ['CEF plan', 'ok'], ['Splicing', st]]); await N.closeAll(page);
  await N.openProject(page, P.name); await N.drawing(page); assert.deepEqual(await N.tabsSay(page), NOTMADE); assert.deepEqual(errors, []); await ctx.close();
});

test('3. a 360 px phone: the tabs and their dots are whole; at the largest text size nothing runs off the screen', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } });
  await N.drawing(page); await N.until(page, () => !!document.querySelector('#drwTabs [data-tab="splice"] .pdot.ok'), null, 15);
  assert.deepEqual(await N.tabsSay(page), ['Plan*', 'CEF plan ok', 'Splicing ok']);
  for (const fs of [1, 1.45]) {
    await page.evaluate((v) => document.documentElement.style.setProperty('--fs', String(v)), fs); await N.wait(page, 200);
    const T = await N.tabs(page), H = await page.evaluate(() => { const h = document.querySelector('#drawing>header'); return { over: h.scrollWidth - h.clientWidth, dots: [...document.querySelectorAll('#drwTabs .pdot')].map((d) => { const r = d.getBoundingClientRect(), b = d.closest('button').getBoundingClientRect(); return r.width > 6 && r.right <= b.right + 0.5; }) }; });
    assert.deepEqual(T.map((x) => x.out), [false, false, false], `text ${fs}`); assert.ok(H.over <= 1, `text ${fs}: the header is not wider than the phone (${H.over})`); assert.deepEqual(H.dots, [true, true], 'the dots are never cut off');
    if (fs === 1) assert.deepEqual(T.map((x) => x.cut), [false, false, false], 'the words whole');
  }
  assert.deepEqual(errors, []); await ctx.close();
});

test('4. with the plan template on the phone (Command and Plan style beside the tabs): the words and the dots whole at 412, 390 and 360 px', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: N.PHONE412 });
  await N.template(page); await N.drawing(page); await N.planShown(page); await N.until(page, () => !!document.querySelector('#drwTabs [data-tab="splice"] .pdot.ok'), null, 15);
  for (const width of [412, 390, 360]) {
    await page.setViewportSize({ width, height: 800 }); await N.wait(page, 300); const T = await N.tabs(page), H = await page.evaluate(() => { const h = document.querySelector('#drawing>header'), B = [...h.querySelectorAll('.drwsetbtn')].filter((b) => b.offsetParent); return { over: h.scrollWidth - h.clientWidth, b: B.map((b) => [b.id, b.innerText.trim(), Math.round(b.getBoundingClientRect().right)]) }; });
    assert.deepEqual(T.map((x) => [x.t, x.dot, x.cut, x.out]), [['Plan', '', false, false], ['CEF plan', 'ok', false, false], ['Splicing', 'ok', false, false]], `${width} px: ${JSON.stringify([T, H])}`);
    assert.deepEqual(H.b.map((x) => x[0]), ['drawCmd', 'drawSetBtn'], 'both buttons beside them'); assert.ok(H.over <= 1 && H.b.every((x) => x[2] <= width), `${width} px: ${JSON.stringify(H)}`);
  }
  assert.deepEqual(errors, []); await ctx.close();
});
