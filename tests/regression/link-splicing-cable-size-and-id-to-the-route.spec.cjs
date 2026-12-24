/* Regression test (data link 13; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: a cable's size or ID changed on the
   CORE / ACCESS splicing page that stays on the page: the route, the plan and the BOQ keep the old cable.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before; no test looked at it).
   The rule: a cable of the route is changed on its RUN: its size (the cable type of that size, which the plan and the BOQ print) and its cable ID; Undo on the page puts the RUN back.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (tests/splice-fixture.cjs).
   Run: node --test tests/regression/link-splicing-cable-size-and-id-to-the-route.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const P = require('./_splice-app.cjs');
let env = null; before(async () => { env = await P.start(); }); after(async () => { if (env) await env.stop(); });

test('a new cable\'s size and ID changed on the splicing page: on its RUN, the plan\'s line and names, the BOQ; Undo', async () => {
  const { ctx, page, errors, name } = await P.openApp(env, {}); try {
    const run = (fid) => page.evaluate(async ([n, f]) => { const V = window.__polecam, m = V.S.meta[n]; await V.cabLoad(); const r = m.fibers.find((x) => x.fid === f); return { cab: r.cab, cid: r.cableId || '', job: ((await V.planJobNow()).runs || []).filter((x) => x.cable === r.cab).map((x) => +(/(\d+)C\b/.exec(x.label || '') || [])[1]), name: ((V.cabNames() || {}).fid || {})[f] || '', qty: V.qtySheetRows().filter((q) => /^FIBER_\d+$/.test(q[0])).map((q) => q[4]) }; }, [name, fid]);
    const F = await page.evaluate((n) => window.__polecam.S.meta[n].fibers.filter((x) => !x.ex).map((x) => [x.fid, x.cab]), name), [fid, cab0] = F[0], a = await run(fid), size0 = +/\d+/.exec(cab0)[0], want = size0 === 24 ? 48 : 24;
    const fr = await P.openSplicing(page); assert.ok(fr, 'the splicing page'); await fr.evaluate((f) => window.UI.openPanel(`cab:${f}`), fid); await page.waitForTimeout(300);
    const press = async (sel) => { await fr.evaluate((q) => { const b = document.querySelector(q); if (!b) throw new Error(`no ${q}`); b.click(); }, sel); for (let i = 0; i < 40; i++) { await page.waitForTimeout(150); const q = await page.evaluate(() => { const x = document.getElementById('askBox'); if (x.hidden) return 0; const b = x.querySelector('.row button.primary') || [...x.querySelectorAll('.row button')].pop(); b.click(); return 1; }); if (!q && i > 5) break; } };
    await press(`[data-cab="size"][data-id="${fid}"][data-v="${want}"]`); const b = await run(fid); assert.equal(+/\d+/.exec(b.cab)[0], want, `its RUN: ${a.cab} to ${b.cab}`); assert.ok(b.job.length && b.job.every((c) => c === want), `the plan's line for it: ${b.job}`);
    await fr.evaluate((f) => { window.UI.openPanel(`cab:${f}`); }, fid); await page.waitForTimeout(300); const inp = await fr.evaluate((f) => { const e = [...document.querySelectorAll('input')].find((x) => /cid/i.test(x.id + (x.dataset.f || '') + (x.getAttribute('data-cid') || '')) && x.offsetParent); if (!e) return ''; e.id = e.id || 'theCid'; return e.id; }, fid); assert.ok(inp, 'the Cable ID box'); await fr.fill(`#${inp}`, 'DEMO-77'); await fr.press(`#${inp}`, 'Enter'); await page.waitForTimeout(700);
    const c = await run(fid); assert.equal(c.cid, 'DEMO-77', 'its RUN\'s cable ID'); assert.match(c.name, /^DEMO-77/, 'its name on the plan'); assert.equal(c.qty.filter((q) => /^DEMO-77/.test(q)).length, 1, `the BOQ's Cable ID: ${c.qty}`);
    for (let i = 0; i < 2; i++) { await fr.click('#undoBtn'); await page.waitForTimeout(700); } const d = await run(fid); assert.deepEqual([d.cab, d.cid], [a.cab, a.cid], 'Undo twice: the RUN as it was'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
