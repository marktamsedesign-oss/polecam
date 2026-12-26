/* Regression test (the owner's interface prompt, fix 24). What the user saw in Project details: a name with a Rename button and no label, and under it another field "Project Name", the one printed on the plan; and on a PAT
   the site asked for twice, "Site name" and "LOCATION / SITE" on its form.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: the first is labelled "Name in the app", with a line on what it is for and where the printed one is. On a PAT the Location says what the site's details say and follows them until the user types something
   there; one already typed never changes by itself; a completed (signed) one's form does not change.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/project-details-says-which-name.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const T0 = '2026-12-24T02:00:00.000Z', NEW = 'DEMO PAT EMPTY', OWN = 'DEMO PAT TYPED', DONE = 'DEMO PAT SIGNED', rec = (project, id) => ({ id, project, kind: 'acceptance', element: 'Pole', poleId: `DP-${id}`, poleType: 'Concrete', lat: 7.1046, lon: 125.601, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo', defs: [] });
const PATS = { [NEW]: { recs: [rec(NEW, 'n1')], meta: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR' } }, [OWN]: { recs: [rec(OWN, 'o1')], meta: { mode: 'acceptance', stage: 'PAT', site: 'DEMO CORNER 3', contractor: 'DEMO CONTRACTOR' } }, [DONE]: { recs: [rec(DONE, 'd1')], meta: { mode: 'acceptance', stage: 'PAT', contractor: 'DEMO CONTRACTOR', completedAt: T0 } } };
const details = async (page) => { await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById('curMore').open = true; }); await page.waitForTimeout(200); };
const siteName = (page, v) => page.evaluate((q) => { const row = [...document.querySelectorAll('#curSiteFields .sf')].find((r) => /site\s*name/i.test(r.textContent)), i = row.querySelector('input'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, v), loc = (page) => page.evaluate(() => [document.getElementById('mSite').value, window.__polecam.S.meta[window.__polecam.S.project].site || '']);

test('an As-Plan: "Name in the app", tied to its field, and where the printed name is', { timeout: 90000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev: U.P360, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await U.size(page, 1.45); await details(page); const s = await page.evaluate(() => { const i = document.getElementById('renameProject'), l = document.querySelector('label[for="renameProject"]'), q = l.getBoundingClientRect(), f = i.getBoundingClientRect(); return { t: l.textContent, over: q.height > 5 && q.bottom <= f.top + 1, tied: i.labels[0] === l, v: i.value, h: document.getElementById('renameHint').textContent }; });
    assert.deepEqual([s.t, s.over, s.tied, s.v], ['Name in the app', true, true, p.name]); assert.equal(s.h, 'The name in the lists and in file names. What prints on the plan is Project Name, below.'); assert.deepEqual(await U.out(page, '#renameBox'), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a PAT: Location follows Site name until typed; one typed, and a signed form, stay', { timeout: 120000 }, async () => {
  const { page, ctx, errors } = await env.open({ dev: U.P390, user: R.JUAN, seed: 'demo-which-name', project: NEW, projects: PATS }); try {
    const use = async (n) => { await page.evaluate((q) => { const W = window.__polecam; W.S.project = q; W.persist(); W.renderPoles(); }, n); await details(page); };
    await use(NEW); await siteName(page, 'DEMO SITE 7'); assert.deepEqual(await loc(page), ['DEMO SITE 7', 'DEMO SITE 7']); await siteName(page, 'DEMO SITE 8'); assert.deepEqual(await loc(page), ['DEMO SITE 8', 'DEMO SITE 8'], 'it follows'); await page.evaluate(() => { const i = document.getElementById('mSite'); i.value = 'DEMO GATE 2'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await siteName(page, 'DEMO SITE 9'); assert.deepEqual(await loc(page), ['DEMO GATE 2', 'DEMO GATE 2'], 'typed by hand: it stays');
    await use(OWN); await siteName(page, 'DEMO SITE 7'); assert.deepEqual(await loc(page), ['DEMO CORNER 3', 'DEMO CORNER 3'], 'its own Location'); await use(DONE); await siteName(page, 'DEMO SITE 7'); assert.deepEqual(await loc(page), ['', ''], 'a signed form'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
