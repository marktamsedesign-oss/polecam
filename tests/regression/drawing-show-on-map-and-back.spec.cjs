/* What the owner saw: from the Drawing there was no way to see a pole on the map: close the Drawing, look for it, open the Drawing again and look for it there.
   Found: 2026-12-23 (the owner's navigation list, gap 2). Fixed in: Beta 7.69 / 2.45.70.
   The rule it guards: Show on map, on the card of what is tapped on the Drawing, closes the Drawing and centres the map on that pin, ringed as Find rings it (a cable: the
   whole of it in view, lit), with "‹ Drawing" in the same place and look as the photo's "‹ Photo" (never both), clear of the Projects pane on a computer, in
   the Globe view too. ‹ Drawing opens the Drawing where it was: the place it looked at, View or Edit, what was selected. It is gone once used, once the
   found pin is let go (its ✕), once the Drawing is opened another way, and in another project.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/drawing-show-on-map-and-back.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const N = require('./_nav.cjs');

let env; before(async () => { env = await N.start(); }); after(async () => { if (env) await env.stop(); });
const tap = async (page, desk, p) => { if (desk) await page.mouse.click(p[0], p[1]); else await page.touchscreen.tap(p[0], p[1]); await N.wait(page, 400); };
const pt = (page, id) => page.evaluate((i) => window.__polecam.drwPt(i), id);
/** ‹ Drawing as it shows: null (not there) or { t, free: nothing over it, at: [left, top] }. */
const ret = (page) => page.evaluate(() => { const b = document.getElementById('drwRetMap'); if (!b.offsetParent) return null; const r = b.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { t: b.textContent, free: o === b || b.contains(o), at: [Math.round(r.left), Math.round(r.top)], h: Math.round(r.height), photo: !!document.getElementById('pvRetMap').offsetParent }; });
/** How far a record's pin is from the middle of the map as seen, px; its zoom; every point given in view. */
const mapAt = (page, ids) => page.evaluate((L) => { const m = window.__polecam.map, s = m.getSize(), P = L.map((id) => { const r = window.__polecam.points.find((x) => x.id === id), p = m.latLngToContainerPoint([r.lat, r.lon]); return [p.x, p.y]; }); return { off: Math.round(Math.hypot(P[0][0] - s.x / 2, P[0][1] - s.y / 2)), z: m.getZoom(), all: P.every(([x, y]) => x > 8 && y > 8 && x < s.x - 8 && y < s.y - 8) }; }, ids);
for (const [dev, D, desk, globe] of [['a phone', N.PHONE412, false, false], ['a computer', N.DESK, true, false], ['a computer in the Globe view', N.DESK, true, true]]) {
  test(`1. ${dev}: a pole on the map and \u2039 Drawing back; a cable likewise`, async () => {
    const P = N.proj({ splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(P), dev: D }); if (!globe) await N.capture(page); await N.drawing(page);
    await page.evaluate(() => { const v = window.__polecam.points.find((x) => x.id === 'cftp04'); window.__polecam.drwLook(v.lat, v.lon, 0.55, 180, 260); }); await N.wait(page, 200);
    await tap(page, desk, await pt(page, 'cftp04')); const c = await N.card(page), at = await N.look(page); assert.match(c.t, /^TP-1004 /);
    await page.click('#drawCardMap'); assert.ok(await N.until(page, () => !document.querySelector('section.sheet:not([hidden])'))); await N.wait(page, 600);
    let m = await mapAt(page, ['cftp04']), b = await ret(page); assert.ok(m.off <= 2 && m.z >= 19, `centred on the pin: ${JSON.stringify(m)}`); assert.equal(await page.evaluate(() => document.getElementById('hlChipId').textContent), 'TP-1004', 'and ringed');
    assert.deepEqual([b && b.t, b && b.free, b && b.photo], ['\u2039 Drawing', true, false], JSON.stringify(b)); assert.ok(b.h >= 40); assert.equal(await page.evaluate(() => { const a = document.getElementById('pvRetMap'), d = document.getElementById('drwRetMap'), k = ['left', 'top', 'backgroundColor', 'color', 'minHeight', 'fontSize', 'zIndex'], w = a.hidden; a.hidden = false; const A = getComputedStyle(a), B = getComputedStyle(d), same = k.every((x) => A[x] === B[x]); a.hidden = w; return same; }), true, 'the place and look of \u2039 Photo');
    await page.click('#drwRetMap'); assert.ok(await N.until(page, () => !document.getElementById('drawing').hidden)); await N.wait(page, 900);
    assert.deepEqual([await N.look(page), (await N.card(page)).t, await ret(page)], [at, c.t, null], 'the Drawing where it was, the pole selected'); assert.equal(await page.evaluate(() => document.getElementById('hlChip').hidden), true);

    const a = await pt(page, 'cftp03'), z = await pt(page, 'cftp04'); await tap(page, desk, [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]); const k = await N.card(page); assert.match(k.t, /^RUN 1 /);
    await page.click('#drawCardMap'); await N.until(page, () => !document.querySelector('section.sheet:not([hidden])')); await N.wait(page, 600);
    m = await mapAt(page, [N.S1, 'cftp01', 'cftp03', 'cftp05', N.S2]); assert.ok(m.all, `the whole cable in view: ${JSON.stringify(m)}`); assert.equal(await page.evaluate(() => document.querySelectorAll('#map .drwret-run').length), 1, 'lit'); b = await ret(page); assert.ok(b && b.free);
    await page.click('#drwRetMap'); await N.until(page, () => !document.getElementById('drawing').hidden); await N.wait(page, 900); assert.equal((await N.card(page)).t, k.t, 'the cable selected again'); assert.deepEqual(await N.look(page), at); assert.equal(await page.evaluate(() => document.querySelectorAll('#map .drwret-run').length), 0);
    assert.deepEqual(errors, []); await ctx.close();
  });
}

test('2. in Edit, back in Edit; \u2039 Drawing ends with the found pin, another way in, and another project', async () => {
  const A = N.proj({ splice2: N.SAVED }), B = N.proj({ name: 'DEMO OTHER PLAN', tag: 'b', splice2: N.SAVED }), { ctx, page, errors } = await N.open(env, { projects: N.set(A, B), dev: N.PHONE412 }); await N.template(page); await N.drawing(page); await N.planShown(page);
  const go = async () => { await page.evaluate(() => window.__polecam.drwShow('cftp02')); await N.wait(page, 200); await page.click('#drawCardMap'); await N.until(page, () => !document.querySelector('section.sheet:not([hidden])')); await N.wait(page, 500); assert.ok(await ret(page)); };
  await page.click('#drawModeEdit'); await N.wait(page, 200); await tap(page, false, await pt(page, 'cftp02')); const at = await N.look(page); assert.equal(at.mode, 'edit'); await page.click('#drawCardMap'); await N.wait(page, 900); await page.click('#drwRetMap'); await N.until(page, () => !document.getElementById('drawing').hidden); await N.wait(page, 900);
  assert.deepEqual(await N.look(page), at, 'Edit again'); assert.match((await N.card(page)).t, /^TP-1002 /);
  await go(); await page.click('#hlX'); await N.wait(page, 200); assert.equal(await ret(page), null, 'the pin let go');
  await N.drawing(page); await go(); await N.drawing(page); await page.goBack(); await N.wait(page, 600); assert.equal(await ret(page), null, 'the Drawing opened from the bottom bar: gone');
  await N.drawing(page); await go(); await N.openProject(page, B.name); assert.equal(await ret(page), null, 'another project');
  assert.deepEqual(errors, []); await ctx.close();
});
