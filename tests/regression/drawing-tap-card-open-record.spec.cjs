/* What the owner saw: a pole tapped on the Drawing (which opens in View since 7.14) wrote one long line and nothing more: no way to its record, a dead end.
   Found: 2026-12-23 (the owner's navigation list, gap 2). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: a point tapped on the Drawing shows a small card, in View and in Edit, on a phone and a computer: its ID, kind, status and number, then its buttons
   (Open record and Show on map always; Open its CEF plan and Splicing details › where they apply), then everything the line said, unchanged, under Details
   (closed in View; in Edit open on a computer, closed on a phone). On a phone in Edit the card is one line and one row of buttons, Back to automatic with
   them for an item placed by hand, so that with the selection's bar above it no more of the plan is covered than before. Open record is its form over the Drawing; Save, or closing it, comes back to the Drawing with the place it looked at,
   View or Edit, and what was selected kept; the change is on the Drawing. A cable has the card too (no record). Several selected: the line alone. It fails
   if a tap on the Drawing becomes a dead end again.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/drawing-tap-card-open-record.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const tap = async (page, desk, id) => { const p = await page.evaluate((i) => window.__polecam.drwPt(i), id); if (desk) await page.mouse.click(p[0], p[1]); else await page.touchscreen.tap(p[0], p[1]); await N.wait(page, 400); };
for (const [dev, D, desk] of [['a phone', N.PHONE412, false], ['a computer', N.DESK, true]]) {
  test(`1. ${dev}, View: a pole's card, Open record, Save, Close and the phone's Back`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.capture(page); await N.drawing(page);
    assert.equal(await N.card(page), null, 'nothing tapped: no card'); await tap(page, desk, 'cftp02'); const c = await N.card(page);
    assert.equal(c.t, 'TP-1002 \u00b7 Concrete pole \u00b7 Existing \u00b7 No. 3'); assert.deepEqual(c.b, ['Open record', 'Show on map']); assert.equal(c.open, false, 'Details closed in View'); assert.ok(c.in, `on the plan, its buttons whole: ${JSON.stringify(c)}`);
    assert.match(c.info, /^No\. 3 \u00b7 TP-1002 \u00b7 Pole \u00b7 Existing \u00b7 .*E 445783\.2 N 1392954\.4$/, 'all the line said is kept'); const at = await N.look(page);

    await page.click('#drawCardRec'); assert.ok(await N.until(page, () => !document.getElementById('editor').hidden)); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), ['drawing', 'editor'], 'over the Drawing');
    assert.equal(await N.recId(page), 'TP-1002'); await page.fill('#svRemarks', 'DEMO note'); await page.selectOption('#svStatus', 'Proposed'); await page.click('#edSave');
    assert.ok(await N.until(page, () => document.getElementById('editor').hidden)); await N.wait(page, 900); assert.deepEqual(await N.sheets(page), ['drawing'], 'saved: the Drawing');
    const s = await N.card(page); assert.equal(s && s.t, 'TP-1002 \u00b7 Globe pole \u00b7 Proposed \u00b7 No. 3', 'still selected, as changed (a proposed pole is a Globe pole)'); assert.deepEqual(await N.look(page), at, 'looking where it did, in View');
    assert.equal(await page.evaluate(() => window.__polecam.points.find((x) => x.id === 'cftp02').svRemarks || window.__polecam.points.find((x) => x.id === 'cftp02').remarks), 'DEMO note');

    for (const how of ['close', 'back']) { await page.click('#drawCardRec'); await N.until(page, () => !document.getElementById('editor').hidden); await N.wait(page, 500); if (how === 'close') await page.click('#editor header [data-close], #editor header .x, #editor header button'); else await page.goBack();
      assert.ok(await N.until(page, () => document.getElementById('editor').hidden)); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), ['drawing'], how); assert.equal((await N.card(page)).t, s.t, how); assert.deepEqual(await N.look(page), at, how); }
    await page.goBack(); await N.wait(page, 500); assert.deepEqual(await N.sheets(page), [], 'then the map'); assert.deepEqual(errors, []); await ctx.close();
  });

  test(`2. ${dev}, Edit with the plan's preview: the same card, small on a phone; the selection comes back after the record`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); await N.template(page); await N.capture(page); await N.drawing(page); await N.planShown(page);
    await page.click('#drawModeEdit'); await N.wait(page, 200); await tap(page, desk, 'cftp02'); const c = await N.card(page), picked = () => page.evaluate(() => (window.__polecam.drwTb() || {}).name || document.querySelector('#drawTb b').textContent);
    assert.equal(c.t, 'TP-1002 \u00b7 Concrete pole \u00b7 Existing \u00b7 No. 3'); assert.deepEqual(c.b, ['Open record', 'Show on map']); assert.equal(c.open, desk, 'Details in Edit: open on a computer, closed on a phone'); const at = await N.look(page), was = await picked(); assert.match(was, /TP-1002/); assert.equal(at.mode, 'edit');
    await page.click('#drawCardRec'); await N.until(page, () => !document.getElementById('editor').hidden); await N.wait(page, 500); await page.fill('#svRemarks', 'DEMO note 2'); await page.click('#edSave'); await N.until(page, () => document.getElementById('editor').hidden); await N.wait(page, 900);
    assert.equal((await N.card(page)).t, c.t); assert.deepEqual(await N.look(page), at, 'still in Edit, looking where it did'); assert.equal(await picked(), was, 'the item selected again'); assert.ok(await page.isVisible('#drawTb'), 'with its bar');
    await page.click('#drawCardMore summary'); assert.equal((await N.card(page)).open, !desk); await N.wait(page, 200); assert.ok(await page.evaluate(() => { const a = document.getElementById('drawTb').getBoundingClientRect(), b = document.getElementById('drawCard').getBoundingClientRect(); return a.bottom <= b.top || a.top >= b.bottom; }), 'the bar keeps clear of the card, Details open or closed');
    await page.click('#drawCardMore summary'); const num = () => page.evaluate(() => { const m = window.__polecam.drwMv().items.find((x) => x.id === 'num:cftp02'); return { x: m.x, y: m.y, on: window.__polecam.drwMv().sels.join() }; });
    let n = await num(); for (let k = 0; k < 6 && n.on !== 'num:cftp02'; k++) { if (desk) await page.mouse.click(n.x, n.y); else await page.touchscreen.tap(n.x, n.y); await N.wait(page, 400); n = await num(); } assert.equal(n.on, 'num:cftp02', 'its number picked');
    await page.mouse.move(n.x, n.y); await page.mouse.down(); for (let k = 1; k <= 8; k++) { await page.mouse.move(n.x, n.y - 5 * k); await N.wait(page, 20); } await page.mouse.up(); await N.wait(page, 500);
    const h = await N.card(page), H = await page.evaluate(() => document.getElementById('drawCard').offsetHeight); assert.deepEqual([h.t, h.b], [c.t, ['Open record', 'Show on map', 'Back to automatic']], 'moved by hand: Back to automatic with the buttons'); assert.ok(h.in, JSON.stringify(h)); if (!desk) assert.ok(H <= 84, `one line and one row on a phone: ${H} px`);
    await page.click('#drawMvAuto'); await N.wait(page, 600); const b = await N.card(page); assert.deepEqual(b && b.b, ['Open record', 'Show on map'], 'back to automatic: no more on the card'); assert.match(b.info, /where the plan puts it/); assert.deepEqual(errors, []); await ctx.close();
  });
}

test('3. what else is tapped: a site (its CEF plan and its splicing), a closure, a cable; the largest text on a small phone keeps every button whole', async () => {
  const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true } }); await N.drawing(page);
  const show = async (id) => { await page.evaluate((i) => window.__polecam.drwShow(i), id); await N.wait(page, 250); return N.card(page); };
  for (const fs of ['1', '1.45']) { await page.evaluate((v) => document.documentElement.style.setProperty('--fs', v), fs);
    let c = await show(N.S1); assert.match(c.t, /^MAPLE HILL \/ MPL01 \u00b7 Tower site \u00b7 New( \u00b7 No\. 1)?$/); assert.deepEqual(c.b, ['Open record', 'Show on map', 'Open its CEF plan', 'Splicing details \u203a', 'Highlight off'], 'beta 7.84, on purpose: the highlighter on every network type: a site tapped lights its link'); assert.ok(c.in, `${fs}: ${JSON.stringify(c)}`);
    c = await show('cfcl01'); assert.match(c.t, /^CL-0701 \u00b7 Closure \u00b7 Existing/); assert.deepEqual(c.b, ['Open record', 'Show on map', 'Splicing details \u203a']); assert.ok(c.in, fs); }
  await page.evaluate(() => document.documentElement.style.setProperty('--fs', '1')); await show('cftp02');
  const m = await page.evaluate(() => { const a = window.__polecam.drwPt('cftp03'), b = window.__polecam.drwPt('cftp04'); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }); await page.touchscreen.tap(m[0], m[1]); await N.wait(page, 400);
  const c = await N.card(page); assert.equal(c.t, 'RUN 1 \u00b7 AE Figure 8 24C FOC'); assert.deepEqual(c.b, ['Show on map', 'Splicing details \u203a', 'Highlight link'], 'a cable has no record'); assert.match(c.info, /^RUN 1 \u00b7 AE Figure 8 24C FOC \u00b7 MAPLE HILL \/ MPL01 \u2192 CEDAR POINT \/ CDR02 \u00b7 270 m \u00b7 6 spans$/);
  assert.deepEqual(errors, []); await ctx.close();
});
