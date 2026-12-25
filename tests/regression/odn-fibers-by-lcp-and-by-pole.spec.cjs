/* Regression: the ODN's Fibers screen for the team that splices. By LCP: the light's way in from the ODF port, the 1:4, and each output on a line of its fiber's color, with the color's
   name. By pole: the poles in walking order, each splice as fiber to fiber, a tick kept with the project (and said when its splices changed after it); Find shows one pole, NAP or LCP.
   As-Plan opens by LCP, As-Built by pole. On a phone nothing is wider than the screen and every button is big enough for a finger.
   Found: 2026-12-24. Fixed in: Beta 7.74 / 2.45.75. The owner: "can you make this more intuitive ... easy to use by our team that does the implementation."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), R = require('./_app.cjs'), Q = require('./_odnpage.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });
const P = 'DEMO ODN FIBERS';
const open = async (dev, stage) => { const L = W.toApp(P), x = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: Object.assign(L.meta, stage === 'built' ? { purpose: 'As-built' } : {}) } } }); const fr = await Q.openSplicing(x.page); return { ...x, fr }; };
const txt = (fr, s) => fr.$$eval(s, (L) => L.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));

test('by LCP: the way in, the 1:4, the four outputs in their colors; Find; an output still changed by a tap', async () => {
  const { page, ctx, fr, errors } = await open(R.COMPUTER, 'plan'); assert.equal(await fr.getAttribute('[data-by="lcp"]', 'aria-pressed'), 'true', 'As-Plan opens by LCP');
  const c = await fr.$eval('.olcp', (e) => ({ h: e.querySelector('h3').textContent, way: e.querySelector('.way').textContent.replace(/\s+/g, ' '), n: [...e.querySelectorAll('.oouts .orow')].map((r) => [r.querySelector('.n').textContent, r.querySelector('b').textContent, r.querySelector('small').textContent, r.style.getPropertyValue('--fc'), r.className]) }));
  assert.match(c.h, /^L901/); assert.match(c.way, /ODF port 2.*2.*FEEDER 1.*2.*SUB-FEEDER 1/); assert.equal(c.n.length, 4); assert.ok(c.n.some((r) => / F1 Blue of SUB-FEEDER 1$/.test(r[2]) && r[3] === '#1f5fd6'), JSON.stringify(c.n)); assert.match(c.n[3][4], /own/);
  const ids = await txt(fr, '.olcp h3'); await fr.fill('#fibFind', 'l906_n02'); assert.deepEqual((await txt(fr, '.olcp h3')).map((t) => t.slice(0, 4)), ['L906']); await fr.fill('#fibFind', 'NOT THERE'); assert.match((await txt(fr, '.oempty'))[0], /Nothing here is called/); await fr.fill('#fibFind', ''); assert.deepEqual(await txt(fr, '.olcp h3'), ids);
  await fr.click('.olcp [data-act="out"][data-out="2"]'); assert.match(await fr.textContent('.dlg h2'), /L901 · output 2/); await fr.click('.dlg .x'); assert.deepEqual(errors, []); await ctx.close();
});
test('by pole: every splice fiber to fiber; a tick is kept, undone with Undo, and said when its splices change', async () => {
  const { page, ctx, fr, errors } = await open(R.COMPUTER, 'plan'); await fr.click('[data-by="pole"]'); const S = await txt(fr, '.ostop'); assert.ok(S.length > 5); assert.equal(await fr.$('.olcp'), null);
  const at = S.findIndex((t) => /L901_N01/.test(t)); assert.match(S[at], /F2 Orange.*SUB-FEEDER 1.*L901 input/); assert.match(S[at], /L901 output 1.*F1 Blue/); assert.match(S[at], /L901 output 4.*L901_N01/); const goes = S.find((t) => /L901_N02/.test(t)); assert.match(goes, /Goes on, not cut:/);
  const key = await fr.$$eval('.ostop', (L, i) => L[i].getAttribute('data-stop'), at), tick = `[data-act="done"][data-key="${key}"]`, state = () => fr.$eval(`.ostop[data-stop="${key}"]`, (e) => e.className); await fr.click(tick); assert.match(await state(), /done/); assert.match((await txt(fr, '.oprog'))[0], /^1 of \d+ poles done/);
  await Q.saved(page, fr); const kept = (await Q.kept(page, P)).A.done; assert.deepEqual(Object.keys(kept), [key], 'kept with the project');
  await fr.click('#undoBtn'); assert.doesNotMatch(await state(), /done/); await fr.click('#redoBtn'); assert.match(await state(), /done/);
  /* output 1 and 2 of that LCP change places: other fibers are spliced there now */
  await fr.click(`.ostop[data-stop="${key}"] [data-act="out"][data-out="1"]`); await fr.click('.dlg .opick[data-nap=""]'); await fr.click('.dlg .x'); assert.match(await state(), /changed/); assert.match((await txt(fr, `.ostop[data-stop="${key}"] .ochg`))[0], /changed after they were marked done/); assert.match((await txt(fr, '.oprog'))[0], /1 changed since/);
  await fr.click(tick); assert.match(await state(), /done/, 'ticked again'); await fr.fill('#fibFind', 'L901_N02'); assert.equal((await txt(fr, '.ostop')).length, 1); assert.deepEqual(errors, []); await ctx.close();
});
test('As-Built opens by pole; on a phone all of it fits and is big enough to tap', async () => {
  const { ctx, fr, errors } = await open(R.PHONE, 'built'); assert.equal(await fr.getAttribute('[data-by="pole"]', 'aria-pressed'), 'true');
  for (const by of ['pole', 'lcp']) { await fr.click(`[data-by="${by}"]`); const m = await fr.evaluate(() => { const f = document.getElementById('fib'); return { over: f.scrollWidth - f.clientWidth, page: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('#fibBar button,#fibBar input,.ostop button,.olcp .orow')].filter((b) => b.offsetHeight < 44).map((b) => b.className || b.id), cut: [...document.querySelectorAll('.osw .e,.orow .tx')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }; }); assert.deepEqual(m, { over: 0, page: 0, small: [], cut: 0 }, by); }
  assert.deepEqual(errors, []); await ctx.close();
});
