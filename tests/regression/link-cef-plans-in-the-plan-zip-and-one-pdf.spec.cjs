/* Regression test (data links 16, 17; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: the plan's ZIP without the sites'
   CEF plans, or a One PDF with one of the three plans left out.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before; no test exported the whole ZIP or looked for the three plans in one PDF).
   The rule: Export › Plan drawing puts each site's CEF plan in the ZIP (its DXF and PDF, a folder for each), and the One PDF has the plan's sheets, every CEF plan's and the splicing details.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_nav.cjs).
   Run: node --test tests/regression/link-cef-plans-in-the-plan-zip-and-one-pdf.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const V = require('./_nav.cjs');
let env = null; before(async () => { env = await V.start(); }); after(async () => { if (env) await env.stop(); });

test('two sites with a CEF plan and the splicing made: the plan ZIP has both CEF plans; the One PDF has all three plans', { timeout: 240000 }, async () => {
  const P = V.proj({ name: 'DEMO LINK ZIP' }), { page, ctx, errors } = await env.open({ dev: V.COMPUTER, user: V.JUAN, project: P.name, seed: [require('./_plan.cjs').SEED_BL, 'made-up-template.dxf'], projects: V.set(P) });
  const out = (o) => page.evaluate((x) => { const S = window.__polecam.S; S.exp = { ...(S.exp || {}), dxfMode: 'tpl', dxfCef: true, ...x }; window.__polecam.persist(); }, o);
  try {
    await page.evaluate(() => window.__polecam.splice.open()); await V.answer(await V.splicePage(page)); await page.waitForTimeout(600); await V.closeAll(page); assert.ok(await page.evaluate((n) => !!(window.__polecam.S.meta[n].splice2 || {}).A, P.name), 'the splicing kept');
    await out({ planOut: 'files' }); const z = await V.exportPlan(page, /_CEF_sheets\.dxf$/), dirs = [...new Set(z.names.filter((n) => /^CEF_PLAN_/.test(n)).map((n) => n.split('/')[0]))]; assert.equal(dirs.length, 2, `a folder for each site: ${z.names.join(', ')}`);
    for (const d of dirs) for (const re of [/_CEF_sheets\.dxf$/, /_CEF\.pdf$/]) assert.ok(z.names.some((n) => n.startsWith(`${d}/`) && re.test(n)), `${d}: ${re}`); const dxf = await page.evaluate(() => window.__zip.filter((x) => /_CEF_sheets\.dxf$/.test(x.name)).map((x) => x.data)); assert.equal(dxf.length, 2); for (const t of dxf) assert.match(t, /CABLE ENTRANCE FACILITY/i, 'a CEF plan\'s DXF');
    assert.ok(z.names.some((n) => /_PLAN_.*\.dxf$/i.test(n) && !/CEF/i.test(n)), 'and the plan\'s own DXF');
    await out({ planOut: 'onepdf' }); await V.closeAll(page); await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('exportBtn').click(); }); await page.waitForTimeout(700); await page.evaluate(() => { document.getElementById('resultBox').hidden = true; document.getElementById('xOnePdf').click(); });
    for (let i = 0; i < 500; i++) { await page.waitForTimeout(250); const s = await page.evaluate(() => { const q = document.getElementById('askBox'); if (!q.hidden) { const B = [...q.querySelectorAll('.row button')]; (B.find((b) => /Export (without|as it is)|Export as they are/i.test(b.textContent)) || q.querySelector('.row button.primary') || B.pop()).click(); return 0; } return !document.getElementById('resultBox').hidden; }); if (s) break; }
    const r = await page.evaluate(() => document.getElementById('resultBox').innerText); assert.match(r, /_PLAN_CEF_SPLICING\.pdf/, r); assert.equal((r.match(/CEF plan · /g) || []).length, 2, 'both CEF plans'); assert.match(r, /Splicing details/); assert.doesNotMatch(r, /Left out|not in this PDF/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
