/* Regression test (the owner's interface prompt, fix 17). What the user saw: on the CEF plan Undo in the top bar and again in the row of tools, both on the screen at once.
   Found: 2026-12-25. Fixed in: Beta 7.80 / 2.45.82.
   The rule: one Undo to see: the row of tools' own, beside Delete; the top bar's only while the row is not there (the sheets of a cabin's inside). Each undoes. On a phone the tabs get the room. A view only plan: none.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/cef-one-undo.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const U = require('./_ui.cjs'), V = require('./_nav.cjs'), R = U.R; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const undos = (fr) => fr.evaluate(() => [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 4 && r.height > 4 && b.offsetParent && (b.id === 'bUndo' || b.dataset.a === 'tool-undo'); }).map((b) => (b.id === 'bUndo' ? 'top bar' : 'tools')));
const press = (fr) => fr.evaluate(() => { const b = [...document.querySelectorAll('#bUndo, #tb [data-a="tool-undo"]')].find((x) => x.offsetParent && x.getBoundingClientRect().width > 4); if (b.disabled) return 'greyed'; b.click(); return ''; });

for (const [n, dev] of [['a phone', U.P360], ['a computer', U.PC]]) test(`one Undo on every view, and it works: ${n}`, { timeout: 150000 }, async () => {
  const p = V.proj(), { page, ctx, errors } = await V.open(env, { dev, user: V.JUAN, project: p.name, projects: V.set(p) }); try {
    await page.evaluate((s) => window.__polecam.cef.open(null, { pin: s }), V.S1); const fr = await V.cefPage(page); await page.waitForTimeout(500);
    const move = () => fr.evaluate(() => { const e = S.els[0], x = e.x; push(''); e.x = Math.round((x + 0.5) * 100) / 100; refresh(true); return [e.id, x, e.x]; }), at = (id) => fr.evaluate((q) => S.els.find((e) => e.id === q).x, id);
    const check = async (name, where) => { assert.deepEqual(await undos(fr), [where], name); const m = await move(); await page.waitForTimeout(250); assert.deepEqual(await undos(fr), [where], `${name}, something moved`); assert.equal(await press(fr), '', name); await page.waitForTimeout(250); assert.equal(await at(m[0]), m[1], `${name}: Undo brings it back`); };
    for (const [v, name] of [['top', 'the Sketch'], ['iso', 'the Isometric'], ['sheets', 'the Sheets']]) { await fr.evaluate((q) => { setView(q); refresh(true); }, v); await page.waitForTimeout(500); await check(name, 'tools'); }
    await fr.evaluate(() => { let c = S.els.find((e) => e.t === 'cabin'); if (!c) { c = Object.assign(newEl('cabin', 8, 9), { w: 3, d: 4, h: 2.8 }); S.els.push(c); } if (!c.inside) c.inside = newRoom(c); setView('top'); roomIn(c.id); }); await page.waitForTimeout(500); assert.equal(await fr.evaluate(() => !!S.room), true); await check('a cabin’s inside', 'tools'); await fr.evaluate(() => { setView('sheets'); refresh(true); }); await page.waitForTimeout(500); assert.deepEqual(await undos(fr), ['top bar'], 'its sheets: the row of tools is not there'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
