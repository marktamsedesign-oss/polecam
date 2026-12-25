/* Regression: an ODN plan's grid sheets come in the order of their names (A-1, A-2, B-1 …: from the top, left to right); CORE's and ACCESS's stay along the route; Plan style has a setting to change either.
   Found: 2026-12-24. Fixed in: Beta 7.77 / 2.45.79. The owner: "exported PDF grid is i guess was sorted randomly? can we make it from the top to buttom? or based on its grid name sort in
   ascending order?"; asked: "ODN by name, others a choice".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on the plan's DXF: the same grids both ways, only their order changes; what was kept by hand on a sheet stays on that grid; and in the app: the order each network's plan asks for, the setting. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs'), R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const gridOf = (rep) => rep.grid.sheets.map((s) => s.name), key = (n) => { const m = /^([A-Z]+)-(\d+)$/.exec(n); return [m[1].length, m[1], +m[2]]; };
const sorted = (L) => L.slice().sort((a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[2] - y[2]); });

test('the plan’s DXF: by name from the top, or along the route', () => {
  const make = (o) => { const r = P.T.build(P.SEED_BL, P.madeUpJob({ viewH: 110, cell: 110, ...o })); return r.rep || r.report; };
  const route = make({}), name = make({ sheetOrder: 'name' }), a = gridOf(route), b = gridOf(name);
  assert.ok(b.length >= 5, String(b.length)); assert.deepEqual(b, sorted(b), 'A-1, A-2, B-1 …'); assert.notDeepEqual(a, b, 'along the route: another order'); assert.deepEqual(a.slice().sort(), b.slice().sort(), 'the same grids');
  assert.deepEqual(name.sheets.filter((s) => /^GEO/.test(s)), b.map((n, i) => `GEO${i ? ` (${i + 1})` : ''}: ${n}`), 'the sheets themselves');
  /* the top sheet is the northernmost */
  const Y = name.grid.sheets.map((s) => s.box[1]); assert.deepEqual(Y, Y.slice().sort((p, q) => q - p)); assert.equal(route.grid.sheets.find((s) => s.name === b[0]).box.join(), name.grid.sheets[0].box.join(), 'a grid’s place never moves');
});

test('in the app: ODN by name, ACCESS along the route, each changed in Plan style', async () => {
  const L = W.toApp('DEMO ODN SHEETS'), acc = R.poles('DEMO ACC SHEETS', 4, { tag: 'sho' });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: 'DEMO ODN SHEETS', projects: { 'DEMO ODN SHEETS': { recs: L.recs, meta: L.meta }, 'DEMO ACC SHEETS': { recs: acc, meta: { mode: 'survey', purpose: 'As-plan', links: R.row(acc) } } } });
  const ord = () => page.evaluate(async () => (await window.__polecam.planJobNow()).sheetOrder || 'route'), say = () => page.evaluate(() => [[...document.querySelectorAll('#stGridOrd .chip')].find((b) => b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true')?.dataset.v || '', document.getElementById('stGridOrdO').textContent]);
  const put = (v) => page.evaluate((x) => document.querySelector(`#stGridOrd .chip[data-v="${x}"]`).click(), v);
  try {
    await N.synced(page); await N.drawing(page); await page.waitForTimeout(700); assert.equal(await ord(), 'name', 'ODN: by name');
    await N.openStyle(page); assert.deepEqual(await say(), ['auto', 'Auto (by grid name)']); await put('route'); await page.waitForTimeout(200); assert.equal(await ord(), 'route'); await put('auto'); await page.waitForTimeout(200); assert.equal(await ord(), 'name');
    await R.closeAll(page); await R.openProject(page, 'DEMO ACC SHEETS'); await N.drawing(page); await page.waitForTimeout(700); assert.equal(await ord(), 'route', 'ACCESS: along the route, as before');
    await N.openStyle(page); assert.deepEqual(await say(), ['auto', 'Auto (along the route)']); await put('name'); await page.waitForTimeout(200); assert.equal(await ord(), 'name', 'ACCESS: by name when asked');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
