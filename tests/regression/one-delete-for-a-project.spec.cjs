/* Regression test (the owner's interface prompt, fix 13, pick B). What the user saw: three buttons that do the same: the bin on the project's card, "Delete task…" in its ⋯ menu, "Delete this project…" at the foot of
   Project details.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: one Delete for a project: "Delete task…" in its card's ⋯ menu. While there is no project folder a card has no such menu: there the bin, and no other. It asks as before, and Recently deleted brings the project
   back within 7 days.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/one-delete-for-a-project.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** Every Delete of the project a user can see now: the card's bin, its menu's row, Project details' button (a CEF plan's own Delete is another thing). */
const seen = (page) => page.evaluate(() => [...document.querySelectorAll('#projects button, #pfMenu button')].filter((e) => e.offsetParent && !e.closest('.cefrow') && /^(Delete( task…| this project…)?|Delete .*)$/.test((e.getAttribute('aria-label') || e.textContent).trim())).map((e) => (e.textContent || e.getAttribute('aria-label')).trim()));
const cards = async (page) => { await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700); }, open = (page) => page.evaluate(() => document.querySelectorAll('#projects details').forEach((d) => { d.open = true; }));

for (const [n, dev] of [['a phone', U.P390], ['a computer', U.PC]]) test(`${n}: one Delete, in the card's menu; deleted and restored`, { timeout: 150000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await cards(page); await open(page); await page.waitForTimeout(300); const more = await page.$(`button.tmtool.pf-more-t[aria-label="More ${p.name}"]`); assert.ok(more, 'the app’s folders are on: the card has its menu'); assert.deepEqual(await seen(page), [], 'no bin, no button in Project details');
    await page.click(`button.tmtool.pf-more-t[aria-label="More ${p.name}"]`); await page.waitForTimeout(250); assert.deepEqual(await seen(page), ['Delete task…']); const recs = await R.recsOf(page, p.name); await page.click('#pfMenu button:has-text("Delete task…")'); const q = await R.asked(page); assert.match(q.x, /Recently deleted for 7 days/); await R.press(page, 'Delete');
    for (let i = 0; i < 60 && (await R.projects(page)).includes(p.name); i++) await page.waitForTimeout(150); assert.ok(!(await R.projects(page)).includes(p.name), 'deleted'); await cards(page); await page.click('#binRow'); await page.waitForTimeout(500); await page.evaluate(() => [...document.querySelectorAll('#binList .binrow button')].find((b) => /Restore/.test(b.textContent)).click()); for (let i = 0; i < 60 && !(await R.projects(page)).includes(p.name); i++) await page.waitForTimeout(150);
    await page.waitForTimeout(400); assert.deepEqual(await R.recsOf(page, p.name), recs, 'restored: the same project'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('no folder at all: the bin, and no other', { timeout: 90000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev: U.P390, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await page.evaluate(() => { const S = window.__polecam.S; S.projFolders = []; if (S.pfAuto) S.pfAuto.on = false; }); await cards(page); await open(page); await page.waitForTimeout(300); assert.deepEqual(await seen(page), ['Delete']); await R.tapDelete(page, p.name); assert.match((await R.asked(page)).x, /Recently deleted/); await R.press(page, 'Keep'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
