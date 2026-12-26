/* Regression test (the owner's interface prompt, fix 14, pick C). What the user saw: on a PAT or a Cleanup, Share on the card asked "PAT KMZ or Project file", and "Hand on: Share the PAT KMZ" sent the same KMZ: the user
   had to know that they were the same.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: Share sends the project file at once, for a colleague of the company, with one line under it: "For the contractor, use Hand on." Hand on is the only way to the locked KMZ, with its lock and its warnings.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/pat-share-and-hand-on.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const T0 = '2026-12-24T02:00:00.000Z', PAT = 'DEMO PAT SHARE', CL = 'DEMO CLEANUP SHARE';
const rec = (project, id, more) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId: `DP-${id}`, poleType: 'Concrete', lat: 7.1046, lon: 125.601, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo', defs: [{ id: `d${id}`, code: 'X1', item: 'No grounding', sev: 'MD', qty: 1, status: 'Open', stage: 'PAT', at: T0, by: 'Juan Demo', ...(more || {}) }] });
const PROJECTS = { [PAT]: { recs: [rec(PAT, 'p1')], meta: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', vendorRep: 'Maria Demo', completedAt: T0, completedBy: 'Juan Demo' } }, [CL]: { recs: [rec(CL, 'c1')], meta: { mode: 'acceptance', stage: 'Cleanup', fromPat: PAT, contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE' } } };
const sending = async (page) => { for (let i = 0; i < 160; i++) { const s = await page.evaluate(() => ({ send: !document.getElementById('sendBox').hidden, name: document.getElementById('sendName').textContent, under: document.getElementById('sendUnder').hidden ? '' : document.getElementById('sendUnder').textContent, ask: document.getElementById('askBox').hidden ? '' : document.getElementById('askBox').textContent })); if (s.send || s.ask) return s; await page.waitForTimeout(150); } return null; };

for (const [n, P] of [['a PAT', PAT], ['a Cleanup', CL]]) test(`${n}: Share sends the project file with no question; Hand on makes the locked KMZ`, { timeout: 120000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: U.P390, user: R.JUAN, seed: 'demo-pat-share', project: P, projects: PROJECTS }); try {
    await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); await page.click('#curTools .tmtool.share'); let s = await sending(page); assert.ok(s && s.send && !s.ask, `no question: ${JSON.stringify(s)}`); assert.match(s.name, /^G-eSAA_DEMO_\w+_SHARE_.*\.zip/); assert.equal(s.under, 'For the contractor, use Hand on.');
    await page.evaluate(() => document.getElementById('sendNo').click()); await page.waitForTimeout(300); const H = await page.evaluate(() => { const b = document.getElementById('sendPat'); return [!!b.offsetParent, document.getElementById('sendPatLbl').textContent]; }); assert.deepEqual(H, [true, P === PAT ? 'Hand on: Share the PAT KMZ' : 'Hand on: Share the cleanup KMZ']); await page.evaluate(() => document.getElementById('sendPat').click()); s = await sending(page);
    if (P === CL) { assert.match(s.ask, /Cleanup not completed/, 'its warning stays'); await R.press(page, 'Share anyway'); s = await sending(page); } for (let k = 0; k < 2 && s && /Check before you continue/.test(s.ask); k++) { await R.press(page, 'Continue'); await page.waitForTimeout(300); s = await sending(page); } assert.ok(s && s.send, JSON.stringify(s)); assert.match(s.name, /_share\.kmz/); assert.equal(s.under, '', 'the line is Share’s only'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
