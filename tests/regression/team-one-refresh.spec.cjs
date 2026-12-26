/* Regression test (the owner's interface prompt, fix 19, pick F). What the user saw: on Team an icon at the top and a large button at the foot; the icon only pressed the button.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: one button to see on Team that reads the team again, at its foot (its name: tests/regression/words-one-sync.spec.cjs).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/team-one-refresh.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const T0 = '2026-12-24T02:00:00.000Z', REC = { id: 'c1', project: 'DEMO TEAM ONE', element: 'Pole', poleId: 'DP-1', status: 'Existing', lat: 7.1, lon: 125.6, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo' };

for (const [n, dev] of [['a phone', U.P390], ['a computer', U.PC]]) test(`one refresh on Team, and it reads the team: ${n}`, { timeout: 90000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, seed: 'demo-team', project: 'DEMO TEAM ONE', projects: { 'DEMO TEAM ONE': { recs: [REC], meta: { mode: 'survey', purpose: 'As-plan' } } } }); try {
    await R.closeAll(page); await page.evaluate(() => { const e = document.getElementById('teamSheet'); document.querySelectorAll('section.sheet').forEach((s) => { if (s !== e) s.hidden = true; }); e.hidden = false; }); await page.waitForTimeout(300);
    const L = await page.evaluate(() => [...document.querySelectorAll('#teamSheet button')].filter((b) => b.offsetParent && /^(Refresh|Sync)\b/.test((b.getAttribute('aria-label') || b.textContent).trim())).map((b) => b.id)); assert.deepEqual(L, ['tmRefresh']);
    await page.evaluate(() => { window.__b = []; new MutationObserver(() => { const b = document.getElementById('busy'), t = document.getElementById('toast'); if (!b.hidden) window.__b.push(document.getElementById('busyText').textContent); if (!t.hidden) window.__b.push(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden'] }); }); await page.click('#tmRefresh'); await page.waitForTimeout(1200); assert.ok((await page.evaluate(() => window.__b)).length, 'it answers'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
