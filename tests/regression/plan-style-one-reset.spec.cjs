/* Regression test (the owner's interface prompt, fix 25, pick I). What the user saw in Plan style: "Use company standard" at the top puts back the main choices only, "Reset to recommended" at the foot everything, the owner
   colours the user added too; the names did not tell which is the big one (the owner said so on 15 Dec 2026 too).
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: one way back, at the top: "Back to the company standard…". It asks Main choices, Everything or Cancel, and lists what each one changes. It shows whenever something differs from either. The foot has Done alone.
   What each of the two puts back is as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name is made up.
   Run: node --test tests/regression/plan-style-one-reset.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const resets = (page) => page.evaluate(() => [...document.querySelectorAll('#drwStyle button')].filter((b) => b.offsetParent && /reset|recommended|company standard/i.test(b.textContent)).map((b) => b.textContent.trim())), foot = (page) => page.evaluate(() => [...document.querySelectorAll('#drwStyle > .foot button')].filter((b) => b.offsetParent).map((b) => b.textContent.trim()));
const look = (page) => page.evaluate(() => { const P = window.__polecam.style.pl(); return { photo: P.photo.size, circle: P.vic.circleW, owners: P.num.rta.cats.filter((x) => x.k === 'owner').map((x) => x.owner), foc: window.__polecam.S.exp.focPct }; });

test('one reset; Main choices, Everything, Cancel', { timeout: 150000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev: U.P390, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await V.template(page).catch(() => {}); const open = async () => { await R.closeAll(page); await page.evaluate(() => document.getElementById('dxfSetBtn').click()); await page.waitForSelector('#drwStyle:not([hidden])'); await page.waitForTimeout(600); }, std = await (async () => { await page.evaluate(() => { const S = window.__polecam.S; delete S.plStyle; S.exp.dxfLabels = 'tidy'; S.exp.dxfClampType = true; S.exp.dxfBoqGrid = true; S.exp.focPct = 10; window.__polecam.persist(); }); await open(); return look(page); })();
    assert.deepEqual(await resets(page), [], 'nothing differs: no button'); assert.deepEqual(await foot(page), ['Done']);
    const own = async (main) => { await page.evaluate((m) => { const V2 = window.__polecam, P = JSON.parse(JSON.stringify(V2.style.pl())); if (m) P.photo.size = 24; P.vic.circleW = 12; P.num.rta.cats.push({ k: 'owner', owner: 'DEMO POWER', text: 'RTA-DEMO POWER', color: 4 }); V2.S.plStyle = P; V2.persist(); }, main); await open(); };
    await own(true); const was = await look(page); assert.deepEqual([was.photo, was.circle, was.owners.includes('DEMO POWER')], [24, 12, true]); assert.deepEqual(await resets(page), ['Back to the company standard…']); assert.match(await page.textContent('#psStdT'), /Your own: 1 change from the company standard/);
    const ask = async (b) => { await page.click('#psStdUse'); const q = await R.asked(page); if (b) await R.press(page, b); await page.waitForTimeout(500); return q; }, q = await ask('Cancel'); assert.equal(q.t, 'Back to the company standard?'); assert.deepEqual([...q.b].sort(), ['Cancel', 'Everything', 'Main choices']); assert.match(q.x, /Main choices: Photos on the plan \(now Large\)/); assert.match(q.x, /Everything: those, and [^.]*Location map/); assert.match(q.x, /owner colours you added are taken off: DEMO POWER/i); assert.deepEqual(await look(page), was, 'Cancel: nothing changes');
    await ask('Main choices'); let s = await look(page); assert.deepEqual([s.photo, s.circle, s.owners.includes('DEMO POWER')], [std.photo, 12, true], 'Main choices: the owner’s added colours stay'); assert.deepEqual(await resets(page), ['Back to the company standard…'], 'the others differ still'); const q2 = await ask('Everything'); assert.deepEqual([...q2.b].sort(), ['Cancel', 'Everything']); assert.match(q2.x, /they are the company standard already/); s = await look(page); assert.deepEqual(s, std, 'Everything: they go'); assert.deepEqual(await resets(page), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
