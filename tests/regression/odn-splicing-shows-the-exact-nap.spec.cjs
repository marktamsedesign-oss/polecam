/* Regression: "Go to splicing" of a NAP shows that NAP, and the NAP picked goes with the user through the splicing page's tabs: marked in Fibers (By LCP, By pole, Loss), ringed, near and in the middle on
   the Single line and the Detailed. ✕, Esc or its chip lets go of it.
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79. The owner: "when a NAP is right clicked and choose go to splicing, the view goes to details but it did not show the exact NAP"; "can you allow also that
   a user can go thru each tab using selected NAP? this will be helpful for the user."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   (The Drawing's right-click asks for the exact NAP: odn-drawing-right-click-splicing-and-cable-space.) Checked on a computer and a phone with the made-up networks of both versions. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** What is marked in Fibers (its words), if it is in view, and the chip. */
const fib = (fr) => fr.evaluate(() => { const L = [...document.querySelectorAll('#fib .at')], v = document.querySelector('#fib').getBoundingClientRect(), r = L[0] && L[0].getBoundingClientRect(), c = document.querySelector('#fibAt'); return { n: L.length, t: L.map((e) => e.textContent).join(' | '), seen: !!r && r.top < v.bottom && r.bottom > v.top, chip: !c || c.hidden ? '' : c.textContent }; });
/** The ring on the drawing: how far its middle is from the middle of the screen (parts of it), how wide it is, and what is picked. */
const ring = (fr) => fr.evaluate(() => { const e = document.querySelector('.oring:not(.go)'), b = document.querySelector('#sheets').getBoundingClientRect(), r = e && e.getBoundingClientRect(); return { on: !!e, in: !!r && r.left > b.left - 2 && r.right < b.right + 2 && r.top > b.top - 2 && r.bottom < b.bottom + 2, w: r ? r.width / b.width : 0, ref: (window.AskPage.state.sel || {}).ref || '', bar: document.querySelector('#oPick').textContent, way: document.querySelectorAll('.otr').length }; });
const tab = async (fr, v) => { await fr.click(`[data-view="${v}"]`); await fr.waitForTimeout(150); };

for (const [ver, D, id] of [[1, V, 'L903_N02'], [2, W, 'L902_N03']]) for (const [dn, dev, phone] of [['computer', R.COMPUTER, false], ['phone', R.PHONE, true]]) test(`Version ${ver}, ${dn}: the NAP asked for, then through every tab and back; let go of`, async () => {
  const P = `DEMO PICKED V${ver}`, L = D.toApp(P), { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    let fr = await Q.openSplicing(page); const key = await fr.evaluate((i) => window.AskPage.compute().naps.find((z) => z.id === i).key, id); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    fr = await Q.openSplicing(page, P, { focus: `nap:${key}` }); await fr.waitForTimeout(200);
    let f = await fib(fr); assert.ok(f.n >= 1 && f.t.split(' | ').every((t) => t.includes(id)), f.t.slice(0, 200)); assert.ok(f.seen, 'its row is in view'); assert.match(f.chip, new RegExp(id));
    for (const v of ['sld', 'det', 'sld']) { await tab(fr, v); const r = await ring(fr); assert.ok(r.on && r.in, `${v}: ringed, on the screen ${JSON.stringify(r).slice(0, 200)}`); assert.equal(r.ref, `nap:${key}`); assert.match(r.bar, new RegExp(id)); assert.ok(r.w > (phone ? 0.25 : 0.1), `${v}: near enough to read (${r.w})`); assert.ok(r.way > 0, `${v}: its way lit`); }
    /* back in Fibers: still marked, by LCP, by pole and in the loss budgets */
    await tab(fr, 'fib'); for (const by of ['lcp', 'pole', 'loss']) { await fr.click(`[data-by="${by}"]`); await fr.waitForTimeout(100); f = await fib(fr); assert.ok(f.n >= 1 && f.t.includes(id), `${by}: marked`); }
    /* picked on a drawing: kept as well */
    await tab(fr, 'det'); const other = await fr.evaluate((k) => { const B = window.AskPage.compute(), z = B.naps.find((q) => q.key !== k), S = window.AskPage; S.pick(`nap:${z.key}`, 0); return z.id; }, key); await tab(fr, 'fib'); assert.match((await fib(fr)).chip, new RegExp(other));
    /* let go of: its chip, ✕ on the drawing, Esc */
    await fr.click('#fibAt'); f = await fib(fr); assert.deepEqual([f.n, f.chip], [0, '']); await tab(fr, 'sld'); assert.equal((await ring(fr)).on, false, 'nothing comes back');
    await fr.evaluate((k) => window.AskPage.show(`nap:${k}`), key); assert.ok((await ring(fr)).on); await fr.click('#oPick [data-act="unpick"]'); await tab(fr, 'det'); assert.equal((await ring(fr)).on, false);
    await fr.evaluate((k) => window.AskPage.show(`nap:${k}`), key); assert.ok((await ring(fr)).on); await fr.focus('[data-view="det"]'); await page.keyboard.press('Escape'); assert.equal((await ring(fr)).on, false, 'Esc'); await tab(fr, 'fib'); assert.equal((await fib(fr)).chip, '');
    /* a NAP tapped in Fibers is the one the drawings show */
    await fr.click('[data-by="lcp"]'); const b = fr.locator('#fib .orow[data-out]:has-text("' + id + '")').first(); await b.click(); await fr.click('.ovl .x'); await tab(fr, 'sld'); assert.equal((await ring(fr)).ref, `nap:${key}`);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
