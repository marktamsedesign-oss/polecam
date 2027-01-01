/* What the owner asked (24 Dec 2026, testing beta 7.75): "similar elements or text labels must have a similar size on first creation of drawing. this is all
   true for CEF and splicings."
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule it guards, in the app's CEF editor, on a computer and a phone: a plan begun from here on has every name in one size (site.txt1, kept with the plan; the
   drawing itself: one-size-for-each-kind-of-word.test.cjs); a plan made before opens and is saved as it was, without it; Text › Auto gives it to that plan too, and
   Undo takes it back; a size the user picks is kept as picked.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/cef-new-plan-names-in-one-size.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), A = require('./_app.cjs');
let env; before(async () => { env = await A.start(); }); after(async () => env && env.stop());
const NAME = 'DEMO CEF SIZES', site = (id, poleId, lon) => ({ id, project: NAME, element: 'Site', poleId, status: 'Proposed', lat: 7.1049, lon, created: A.T0, updated: A.T0, takenAt: A.T0, by: A.JUAN.name });
async function cef(page, pin) {
  assert.equal(await page.evaluate((p) => window.__polecam.cef.open(null, { pin: p }), pin), true);
  for (let i = 0; i < 100; i++) { await page.waitForTimeout(200); const fr = page.frames().find((f) => /modules\/cef\/cef\.html/.test(f.url())); if (fr && await fr.evaluate(() => !!(window.CEF && CEF.ready && CEF.ready())).catch(() => false)) return fr; }
  throw new Error('the editor did not open');
}
const done = async (page, fr) => { await fr.evaluate(() => document.getElementById('bDone').click()); await page.waitForTimeout(700); };
const kept = (page, pin) => page.evaluate((p) => { const q = window.__polecam.cef.plans().find((x) => x.pin === p); return q && { txt: q.sk.site.txt, txt1: q.sk.site.txt1, els: q.sk.els.length }; }, pin);
const text = async (fr, v) => { if (!await fr.evaluate(() => !!document.querySelector('[data-a="txt-set"]'))) { await fr.evaluate(() => { const b = document.querySelector('[data-a="tool-txt"]') || document.getElementById('bTxt'); b.click(); }); await fr.waitForTimeout(300); } await fr.evaluate((q) => document.querySelector(`[data-a="txt-set"][data-v="${q}"]`).click(), v); await fr.waitForTimeout(300); };

for (const [name, dev] of [['a computer', A.COMPUTER], ['a phone', A.PHONE]]) test(`A new CEF plan's names in one size; one made before kept as it was, until Auto is pressed (${name})`, async () => {
  const old = { id: 'cefold1', pin: 's2', name: 'DEMO SOUTH', updated: A.T0, sk: { v: 3, site: { name: 'DEMO SOUTH', id: 'DEMO-S2', lat: 7.1049, lon: 125.607, L: 20, W: 16 }, gates: [], els: [{ id: 'e1', t: 'cabin', x: 4, y: 4, w: 3, d: 2.4, h: 2.6 }], runs: [], photos: [], iso: 0, lab: {} } };
  const { page, errors, ctx } = await A.open(env, { dev, user: A.JUAN, projects: { [NAME]: { recs: [site('s1', 'SITE-0001', 125.603), site('s2', 'DEMO SOUTH', 125.607)], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', cef: { plans: [old], gone: {} } } } } });
  try {
    await A.closeAll(page); let fr = await cef(page, 's1'); assert.equal(await fr.evaluate(() => ROOT.site.txt1), 1, 'a new plan: one size'); await fr.evaluate(() => { ROOT.els.push(newEl('cabin', 4, 4)); refresh(true); }); await text(fr, '140'); await done(page, fr);
    assert.deepEqual(await kept(page, 's1'), { txt: 140, txt1: 1, els: 1 }, 'the size picked is kept with it');
    fr = await cef(page, 's2'); assert.equal(await fr.evaluate(() => ROOT.els.length), 1, 'the plan made before'); assert.equal(await fr.evaluate(() => ROOT.site.txt1 == null), true, 'as it was'); await done(page, fr); assert.equal((await kept(page, 's2')).txt1, undefined, 'and saved as it was');
    fr = await cef(page, 's2'); await text(fr, 'auto'); assert.equal(await fr.evaluate(() => ROOT.site.txt1), 1, 'Auto: one size for it too'); await fr.evaluate(() => undo()); await fr.waitForTimeout(200); assert.equal(await fr.evaluate(() => ROOT.site.txt1 == null), true, 'Undo: as it was');
    await text(fr, 'auto'); await done(page, fr); assert.deepEqual(await kept(page, 's2'), { txt: undefined, txt1: 1, els: 1 }, 'kept with the plan'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
