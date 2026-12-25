/* Regression test (data link 1; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: a project's name, site name or ID
   corrected in Project details, and the CEF plan or the splicing sheets still printing the old one.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before; no test looked at the splicing's title block).
   The rule: the project's details are the one source for the title blocks of its CEF plan and of its splicing details; a correction there reaches both.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_nav.cjs).
   Run: node --test tests/regression/link-project-details-on-cef-and-splicing-titles.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const V = require('./_nav.cjs');
let env = null; before(async () => { env = await V.start(); }); after(async () => { if (env) await env.stop(); });

test('the project name in Project details: in the CEF plan\'s title and on every splicing sheet, with the site name and the PLA ID there; corrected: both follow', async () => {
  const P = V.proj({ name: 'DEMO LINK TITLES', edit: (b) => { b.meta.siteFields = [['Project Name', 'DEMO RING ONE'], ['Site name', 'DEMO-SITE-ONE'], ['PLA ID', 'DMO1-PLA-0001']]; } });
  const { page, ctx, errors } = await env.open({ dev: V.COMPUTER, user: V.JUAN, project: P.name, projects: V.set(P) });
  const look = async () => {
    await V.closeAll(page); const cef = await page.evaluate(async () => (await window.__polecam.cef.planFiles()).filter((f) => /_CEF_sheets\.dxf$/.test(f.name)).map((f) => String(f.data)).join('\n'));
    await page.evaluate(() => window.__polecam.splice.open()); const fr = await V.splicePage(page), spl = await fr.evaluate(() => { const C = window.AskPage.state.ctx || {}, SP = window.Splice, m = window.AskPage.state.model || C.model; return SP.build(m, ['sld', 'detailed']).sheets.map((s) => s.prims.filter((q) => q.k === 'tx' && q.part === 'title').map((q) => q.s).join('\n')); });
    await V.closeAll(page); return { cef, spl };
  };
  const has = (o, w, own) => { if (!own) assert.ok(o.cef.includes(w), `the CEF plan: ${w}`); /* (own: a site's plan prints the site's own name and ID, from its pin) */ assert.ok(o.spl.length > 1 && o.spl.every((t) => t.includes(w)), `every splicing sheet: ${w} (${o.spl[0].replace(/\n/g, ' | ').slice(0, 300)})`); };
  try {
    const a = await look(); has(a, 'DEMO RING ONE'); for (const w of ['DEMO-SITE-ONE', 'DMO1-PLA-0001']) has(a, w, true);
    await page.click('#projectBtn'); await page.waitForSelector('#projects:not([hidden])'); await page.evaluate(() => { for (let d = document.getElementById('curSiteFields').closest('details'); d; d = d.parentElement.closest('details')) d.open = true; });
    await page.evaluate(() => { const box = document.getElementById('curSiteFields'); [['DEMO RING ONE', 'DEMO RING TWO'], ['DEMO-SITE-ONE', 'DEMO-SITE-TWO']].forEach(([w, n]) => { const i = [...box.querySelectorAll('input, textarea')].find((e) => e.value === w); if (!i) throw new Error(`no field with ${w}`); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); }); await page.waitForTimeout(300);
    const b = await look(); has(b, 'DEMO RING TWO'); for (const w of ['DEMO-SITE-TWO', 'DMO1-PLA-0001']) has(b, w, true); for (const w of ['DEMO RING ONE', 'DEMO-SITE-ONE']) { assert.ok(!b.cef.includes(w), `the CEF plan has no ${w} any more`); assert.ok(b.spl.every((t) => !t.includes(w)), `the splicing has no ${w} any more`); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
