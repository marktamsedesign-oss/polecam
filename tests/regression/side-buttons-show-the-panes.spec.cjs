/* Regression: on a computer, side buttons at the left edge show or put away the Map Layers and the Projects panes; the panes can be dragged into another order; kept as the user left them.
   Added: Beta 7.77 / 2.45.79. The owner, with a picture: "under map view, can you add a collapsible panel side ways? on computer there will be a side button to view the MAP Layer Pane, Project Pane,
   and Soon to add the Network Layer pane. when a user clicked then the expanded layers will be shown same as photo3. allow user to drag the pane sorting as needed. by default: MAP Layer, Project,
   then Network Layer (future)."
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer in the Globe view: each button by itself and both, the map's width, « and », dragging a pane by its title and by its button, Alt + down, after a restart; the Capture view has
   the Projects' alone; a phone has none of it. Every project is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');
let env; before(async () => { env = await P.start(); }); after(async () => { if (env) await env.stop(); });
const SET = () => ({ dev: P.COMPUTER, projects: P.projects(), project: P.NAME.AP, settings: { territories: ['T3', 'T5'], pane: { open: true, show: {} } } });
const look = (page) => page.evaluate(() => { const b = (q) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.height > 1 && r.width > 1 ? { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null; }; return { rail: b('#paneRail'), lay: b('#ggLay'), proj: b('#ppBody'), head: b('#projPane .pp-head'), map: b('#map'), on: [...document.querySelectorAll('#paneRail button[aria-pressed]')].filter((e) => e.offsetHeight).map((e) => `${e.id}:${e.getAttribute('aria-pressed')}`).join(' ') }; });
const drag = async (page, from, dy) => { await page.mouse.move(from.x, from.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) await page.mouse.move(from.x, from.y + dy * i / 10); await page.mouse.up(); await page.waitForTimeout(250); };

test('computer: each button shows its pane or puts it away; the map takes the room', async () => {
  const { page, errors, ctx } = await env.open(SET());
  try {
    await page.waitForTimeout(700); let s = await look(page); assert.ok(s.rail && s.rail.l === 0 && s.rail.w >= 40, JSON.stringify(s.rail)); assert.equal(s.on, 'paneLay:true paneProj:true', 'Map Layers first, then Projects'); assert.ok(s.lay && s.proj && s.lay.t < s.head.t, 'as before: the layers above'); const both = s.map.w;
    await page.click('#paneLay'); s = await look(page); assert.equal(s.on, 'paneLay:false paneProj:true'); assert.ok(!s.lay && s.proj.h > 400, 'the Projects take the whole height'); assert.equal(s.map.w, both);
    await page.click('#paneProj'); await page.waitForTimeout(250); s = await look(page); assert.equal(s.on, 'paneLay:false paneProj:false'); assert.ok(!s.lay && !s.proj && s.map.w > both + 200, `the map alone: ${both} → ${s.map.w}`); assert.ok(s.rail, 'the buttons stay');
    await page.click('#paneLay'); await page.waitForTimeout(250); s = await look(page); assert.equal(s.on, 'paneLay:true paneProj:false'); assert.ok(s.lay && !s.proj && s.lay.h > 400, 'the layers alone'); await page.click('#paneProj'); s = await look(page); assert.ok(s.lay && s.proj);
    await page.click('#ppTog'); await page.waitForTimeout(200); s = await look(page); assert.ok(!s.lay && !s.proj); await page.click('#ppTog'); await page.waitForTimeout(200); s = await look(page); assert.ok(s.lay && s.proj, '« and »: both again');
    for (const id of ['paneLay', 'paneProj']) assert.ok((await page.getAttribute('#' + id, 'title')).length > 10, id); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('computer: dragged into another order, by the title, by the button, by the keys; kept', async () => {
  const { page, errors, ctx } = await env.open(SET());
  try {
    await page.waitForTimeout(700); let s = await look(page); const top = s.lay.t; const h = await page.locator('#projPane .pp-head b').first().boundingBox(); await drag(page, { x: h.x + 8, y: h.y + h.height / 2 }, top + 40 - h.y);
    s = await look(page); assert.ok(s.head.t < s.lay.t, `Projects above: ${s.head.t} ${s.lay.t}`); assert.equal(s.on, 'paneProj:true paneLay:true', 'its button too');
    const b = await page.locator('#paneProj').boundingBox(); await drag(page, { x: b.x + b.width / 2, y: b.y + b.height / 2 }, b.height * 1.4); s = await look(page); assert.ok(s.lay.t < s.head.t, 'back by its button'); assert.equal(s.on, 'paneLay:true paneProj:true', 'a drag is not a click');
    await page.focus('#paneLay'); await page.keyboard.press('Alt+ArrowDown'); await page.waitForTimeout(150); s = await look(page); assert.ok(s.head.t < s.lay.t, 'Alt + down'); await page.click('#paneLay'); await page.waitForTimeout(900);
    const kept = await page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.S.pane))); assert.deepEqual([kept.pord, kept.poff], [['proj', 'lay'], { lay: true }]);
    await page.reload(); await page.waitForFunction(() => window.__gesaaUp && window.__polecam); await page.waitForTimeout(900); s = await look(page); assert.equal(s.on, 'paneProj:true paneLay:false', 'as it was left'); assert.ok(!s.lay && s.proj);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the Capture view has the Projects’ alone; a phone has no side buttons', async () => {
  const a = await env.open(SET());
  try { await a.page.waitForTimeout(700); await a.page.evaluate(() => window.GeGlobe._t.view(true)); await a.page.waitForTimeout(300); const s = await look(a.page); assert.equal(s.on, 'paneProj:true'); assert.ok(s.proj && !s.lay); await a.page.click('#paneProj'); await a.page.waitForTimeout(200); assert.ok(!(await look(a.page)).proj); assert.deepEqual(a.errors, []); } finally { await a.ctx.close(); }
  const p = await env.open({ ...SET(), dev: P.PHONE }); try { await p.page.waitForTimeout(500); const s = await look(p.page); assert.equal(s.rail, null); assert.ok(s.map.l === 0); assert.deepEqual(p.errors, []); } finally { await p.ctx.close(); }
});
