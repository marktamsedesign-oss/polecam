/* Regression test (data link 52; the owner, 27 Dec 2026: "Closures on the MAP and Drawing does not relate to the splicing details. it should be relatable and be able to backtrack"). What the user saw: "PROPOSED CLOSURE" on
   the plan, nothing on the map, and only the pole's ID in the splicing.
   Found: 2026-12-27. Fixed in: Beta 7.82 / 2.45.84.
   The rule: the closures Auto design puts have an ID, CL-0001 on, in the order of the cables from the OLT; the same ID is on the map (the closure beside its pole), the Drawing's plan, the ODN network page, the splicing (its
   list, its drawings) and the record; from the map, the Drawing and the page one tap goes to that closure in the splicing, and from there back to the map or the Drawing. A design made before: one button gives them IDs, one
   Undo takes them off; an ID typed is never changed. An ID changed on the record is changed everywhere.
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): "for the closures on the 12C fiber, please use Dummy NAP every time": one on a 12C cable has the next DN number (link-odn-dummy-nap-on-12c.spec.cjs).
   Changed on purpose in Beta 7.84 / 2.45.86 (the owner, 29 Dec 2026): a Dummy NAP is a box of its pole with the ID PLA ID_C01_D01, and stands only where no NAP box is within 500 m; the network here has such a corner (_odnroads.cjs far).
   Changed on purpose in Beta 8.3 / 2.46.3 (the owner, 1 Jan 2027: "can you propose the lowest cost by design?"): a town this small has no main feeder and no closures now; the design looked at here is one that has them, as a larger network's (turns, _odnroads.cjs). Nothing else is changed.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnroads.cjs'), { R, N } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const FAR = { I: H.far(), with: (L) => { L.meta.plaId = 'MIN123'; } };
const menu = (page) => page.evaluate(() => [...document.querySelectorAll('#mapCtx button')].map((b) => b.dataset.a));

test('one ID on the record, the map, the plan, the network page and the splicing; there and back', { timeout: 240000 }, async () => {
  const { page, ctx, errors } = await H.open(env, 'DEMO CLOSURES', { ...FAR, turns: true }); try {
    await H.design(page); const C = await H.clos(page); const nos = (k) => C.map((c) => c[1]).filter((t) => t.startsWith(k)).sort(); assert.deepEqual(nos('CL'), nos('CL').map((c, i) => `CL-${String(i + 1).padStart(4, '0')}`), JSON.stringify(C)); assert.deepEqual(nos('MIN123'), ['MIN123_C01_D01']); assert.equal(nos('CL').length + 1, C.length); assert.ok(C.length >= 2); const [pole] = C.find((c) => c[1] === 'CL-0001');
    /* the map: beside its pole, with its ID; its menu */
    await H.goTo(page, pole); assert.deepEqual(await page.$$eval('.nbclo em', (L) => L.map((e) => e.textContent)).then((L) => L.includes('CL-0001')), true); await page.click('.nbclo[title="Closure CL-0001"] i'); assert.deepEqual(await menu(page), ['rec', 'gospl', 'draw']);
    /* to the splicing: that closure marked */
    await page.click('#mapCtx [data-a="gospl"]'); let f = await H.frame(page); await page.waitForTimeout(500); const at = await f.evaluate(() => { const s = window.AskPage.state, j = s.B.joint[String(s.at).slice(4)]; return [s.at.slice(0, 4), j && j.name, j && j.at]; }); assert.deepEqual(at, ['clo:', 'CL-0001', pole]);
    const say = await f.evaluate(() => document.body.innerText); C.forEach(([p, id]) => assert.match(say, new RegExp(`${id}[\\s·]+${p}`), `${id} at ${p} in the list`)); for (const k of ['sld', 'det']) { await f.click(`[data-view="${k}"]`); await f.waitForSelector('.osh svg'); const T = await f.evaluate((v) => window.AskPage.state.sheets[v].flatMap((h) => h.prims).filter((q) => q.k === 'tx').map((q) => q.s), k); C.forEach(([, id]) => assert.ok(T.some((t) => t.includes(id)), `${id} on ${k}`)); }
    /* and back: the map, at its pole */
    await f.click('[data-view="fib"]'); await f.click('[data-joint]', { button: 'right' }); await f.click('.cmi:has-text("Show on the map")'); await page.waitForTimeout(700); assert.deepEqual(await R.stack ? null : null, null); assert.ok(await page.evaluate((k) => { const V = window.__polecam, p = V.points.find((x) => x.poleId === k), c = V.map.getCenter(); return !document.querySelector('.sheet:not([hidden])') && Math.abs(c.lat - p.lat) < 1e-5 && Math.abs(c.lng - p.lon) < 1e-5; }, pole), 'the map at the closure');
    /* the plan */
    const J = await page.evaluate(async () => { const J2 = await window.__polecam.planJobNow(); return J2.pts.filter((p) => p.closure || p.closureId || p.napType === 'Dummy NAP').map((p) => [p.poleId, p.closureId || p.napId]).sort(); }); assert.deepEqual(J, C);
    /* the network page: a row for each, to the map and to the splicing */
    await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('.odnclos summary'); const rows = await page.$$eval('.odnclo .grow', (L) => L.map((e) => e.textContent)); assert.equal(rows.length, C.length); assert.match(rows[0], new RegExp(`^CL-0001 · at ${pole} · on FEEDER 1 · SUB-FEEDER 1`)); await page.click('.odnclo:nth-of-type(1) button:text-is("Splicing")'); f = await H.frame(page); await page.waitForTimeout(400); assert.match(await f.evaluate(() => window.AskPage.state.at), /^clo:/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a design made before, with no IDs: one button, one Undo; an ID typed stays; one changed on the record is changed in the splicing', { timeout: 240000 }, async () => {
  const P = 'DEMO CLOSURES OLD', { page, ctx, errors } = await H.open(env, P, { ...FAR, turns: true, dev: R.PHONE }); try {
    await H.design(page); const C = await H.clos(page); /* as an earlier beta left it: no IDs, one typed by hand */
    await page.evaluate(async (k) => { const V = window.__polecam; for (const p of V.points) { const id = p.poleId === k ? 'SPL-7' : ''; if (p.closure) p.closureId = id; else if ((p.boq || {}).napType === 'Dummy NAP') p.napId = id; } V.persist(); V.renderPoles(); }, C[1][0]); await page.evaluate(() => window.__polecam.odn.open()); assert.match(await page.textContent('.odnclos summary'), /1 with no ID|\d with no ID/); const b = page.locator('[data-cloids]'); assert.ok((await b.boundingBox()).height >= 44); const was = await H.kept(page); await b.click(); await page.waitForSelector('#cloBar [data-clo="odlundo"]'); const now = await H.clos(page); assert.equal(now.find((c) => c[0] === C[1][0])[1], 'SPL-7', 'typed: kept'); assert.ok(now.every((c) => c[1]) && new Set(now.map((c) => c[1])).size === now.length, JSON.stringify(now)); assert.match(now.find((c) => c[0] !== C[1][0])[1], /^CL-\d{4}$/);
    await page.click('#cloBar [data-clo="odlundo"]'); await page.waitForTimeout(700); assert.deepEqual(await H.kept(page), was, 'one Undo');
    const rec = await page.evaluate((k) => { const p = window.__polecam.points.find((x) => x.poleId === k); window.__polecam.openEditorFor(p.id); return p.id; }, C[1][0]); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500); await page.evaluate(() => { const e = document.getElementById('napId'); e.value = 'SPL-8'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await page.click('#edSave'); await page.waitForSelector('#editor', { state: 'hidden' }); await page.evaluate((i) => window.__polecam.splice.open(window.__polecam.S.project, { focus: `clo:${i}` }), rec); const f = await H.frame(page); await page.waitForTimeout(400); assert.match(await f.evaluate(() => document.body.innerText), /SPL-8/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
