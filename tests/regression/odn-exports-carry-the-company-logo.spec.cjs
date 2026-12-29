/* Regression: every export of an ODN project (the plan's PDF and DXF, the CEF plan, the splicing sheets) prints the company's logo where it prints that company's name, as on ACCESS.
   Found: 2026-12-24. Fixed in: Beta 7.77 / 2.45.79. The owner, with a picture of a cover that had the company's name in place of its logo: "Export: PDF and other export should follow the company LOGO
   same as the access exports".
   The cause: a project opened from a file of another company that has no logo printed none (beta 7.57: never the receiver's logo on another company's plan), but where the project names no contractor
   its sheets already name the company of this device: its name without its logo.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked in the app on both versions: the logo in the plan's file, on every page of the splicing PDF; a project that names another company prints this one's logo too (beta 7.85, on purpose: the owner, 29 Dec 2026, "it is always the rule that whoever
   exported the files, that contractor logo will be use"; until 7.84 it printed none). Every name is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), Q = require('./_odnpage.cjs'), V2 = require('./_odnnet.cjs'), V1 = require('./_odnv1.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const LOGO = /COMPANY_LOGO\.(png|jpg)$/, logoOf = (e) => { const k = e.names.find((n) => LOGO.test(n)); return k ? e.data[k] || '?' : ''; };
const pages = (s) => ({ pages: (s.match(/\/Type \/Page \//g) || []).length, drawn: (s.match(/\/Im1 Do Q/g) || []).length });
async function splicingPdf(page, name) {
  const fr = await Q.openSplicing(page, name); await page.evaluate(() => { window.__got = []; window.__spliceHost.deliver = (n, d) => { const u = typeof d === 'string' ? new TextEncoder().encode(d) : new Uint8Array(d); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.__got.push(btoa(s)); return Promise.resolve(); }; });
  await page.waitForTimeout(500); await fr.evaluate(() => window.AskPage.exportAs('pdf')); for (let i = 0; i < 80 && !(await page.evaluate(() => window.__got.length)); i++) await page.waitForTimeout(100);
  const f = await page.evaluate(() => window.__got[0]); assert.ok(f, 'the splicing PDF'); await page.evaluate(() => window.__polecam.splice.close && window.__polecam.splice.close()); return pages(Buffer.from(f, 'base64').toString('latin1'));
}

for (const ver of ['1', '2']) test(`Version ${ver}: opened from a file of a company with no logo, it names no contractor`, async () => {
  const name = `DEMO ODN LOGO ${ver}`, other = `DEMO ODN OTHER ${ver}`, L = (ver === '1' ? V1 : V2).toApp(name, { meta: { contractor: '', logoUse: { none: true } } }), O = (ver === '1' ? V1 : V2).toApp(other, { meta: { contractor: 'OTHER DEMO BUILDERS', logoUse: { none: true } } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: name, projects: { [name]: { recs: L.recs, meta: L.meta }, [other]: { recs: O.recs, meta: O.meta } } });
  try {
    const mine = await R.logoPut(page, '#0b5'); await N.synced(page);
    assert.equal(logoOf(await R.exportPlan(page, LOGO)), mine, 'the plan prints this company’s logo'); assert.ok(await page.evaluate(() => window.__polecam.shareOpen.logoHash()), 'the CEF plan’s title block too');
    const P = await splicingPdf(page, name); assert.ok(P.pages >= 2, String(P.pages)); assert.equal(P.drawn, P.pages, 'every splicing sheet has it');
    /* another company's project: who exports it is this company, so its logo (beta 7.85, on purpose) */
    await R.closeAll(page); await R.openProject(page, other); assert.ok(await page.evaluate(() => window.__polecam.shareOpen.logoHash())); if (ver === '2') { assert.equal(logoOf(await R.exportPlan(page, LOGO)), mine); const Z = await splicingPdf(page, other); assert.equal(Z.drawn, Z.pages); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
