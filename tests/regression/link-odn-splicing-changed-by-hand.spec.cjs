/* Regression test (data link 55). What is changed by hand on an ODN's splicing drawings (Edit, beta 7.84) is the project's: it is on the splicing page, in its export, in the app's One PDF, in a copy of the project and in the As-Built
   started from it, on the same boxes.
   Found: 2026-12-29 (the One PDF drew the ODN's splicing without it). Fixed in: Beta 7.84 / 2.45.86.
   The rules: the words written, the colour and the text box are in the One PDF; the project saved, closed and opened has them; the As-Built has them on its own records (its NAPs have new keys, the same IDs); a photo put on a NAP's panel stays
   with its NAP there; Give every fiber again by the rules does not take the photo off.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up (_odnroads.cjs, _odntown.cjs).
   Run: node --test tests/regression/link-odn-splicing-changed-by-hand.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), H = require('./_odnroads.cjs'), { Q } = require('./_odnids.cjs'), { R, N } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const words = (f) => f.evaluate(() => window.UIcore.out().prims.filter((p) => p.k === 'tx').map((p) => p.s)), MAGENTA = /\b1 0 1 (RG|rg)\b/;
/** The changes by the NAP's ID, not its key: { 'L901_N02 its box': {…} }. */
const byId = (f) => f.evaluate(() => { const S = window.AskPage.state, o = {}; Object.keys(S.E.sld).forEach((k) => { if (k[0] === '@') { o[k] = S.E.sld[k].map((t) => [t.sh, t.s]); return; } const i = window.UIcore.partInfo(k); o[`${i.name} ${i.sub}`] = S.E.sld[k]; }); return JSON.parse(JSON.stringify(o)); });
const photos = (f) => f.evaluate(() => { const P = window.AskPage.state.A.photos || {}; return Object.keys(P).map((k) => [window.UIph.nameOf(k), P[k].map((x) => x.id)]); });
test('moved, coloured, written: the One PDF, the project opened again, the As-Built', { timeout: 280000 }, async () => {
  const P = 'DEMO HAND LINK', { page, ctx, errors } = await H.open(env, P, { seed: N.SEED, with: (L) => { L.meta.plaId = 'MIN123'; } }); try {
    await H.design(page); await R.closeAll(page); const f = await Q.openSplicing(page); await f.click('[data-view="sld"]'); await f.waitForSelector('.osh svg');
    await f.evaluate(() => { const K = [...window.UIcore.out().boxes.keys()], box = K.filter((k) => /^sym:nap=/.test(k))[1], id = K.filter((k) => /^lbl:nap=.*:r$/.test(k))[2], cab = K.filter((k) => /^clbl:.*\|n$/.test(k))[0]; window.UIcore.change('test', () => { const S = window.UIcore.ST; Object.assign(S.E.sld, { [box]: { dx: 3, dy: -6 }, [id]: { col: { rgb: '#ff00ff', aci: 6 } }, [cab]: { text: ['DEMO WORDS HERE'] } }); S.A.texts = [{ id: 't1', v: 'sld', sh: 0, x: 200, y: 80, s: 'DEMO TEXT BOX' }]; S.A.photos = { [`pt:${box.slice(4)}`]: [{ id: 'splpDEMO0001', at: '2026-12-29T08:00:00.000Z', w: 4, h: 3 }] }; }, {}); });
    await Q.saved(page, f); const was = await byId(f), ph = await photos(f); assert.equal(Object.keys(was).length, 4, JSON.stringify(was)); assert.equal(ph.length, 1); assert.deepEqual(['DEMO WORDS HERE', 'DEMO TEXT BOX'].map((w) => Object.values(was).some((x) => JSON.stringify(x).includes(w))), [true, true]);
    /* the app's One PDF draws the same sheets */
    const pdf = Buffer.from(await page.evaluate(async () => (await window.__polecam.splice.pdf()).b64), 'base64').toString('latin1'); assert.ok(pdf.includes('DEMO WORDS HERE') && pdf.includes('DEMO TEXT BOX'), 'in the One PDF'); assert.match(pdf, MAGENTA);
    /* the fibers given again by the rules: the photo stays */
    await f.evaluate(() => { const S = window.AskPage.state; if (!Object.keys(S.A.photos || {}).length) throw new Error('no photo'); }); assert.deepEqual(await f.evaluate(() => Object.keys(window.GeOdnSpl.afresh(window.AskPage.state.A).photos).length), 1);
    await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(400); const g = await Q.openSplicing(page); await g.click('[data-view="sld"]'); await g.waitForSelector('.osh svg'); assert.deepEqual(await byId(g), was, 'opened again'); assert.deepEqual(await photos(g), ph); await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(300);
    /* the As-Built */
    await N.newProject(page, { name: 'DEMO HAND LINK BUILT', purpose: 'As-built', from: P }); await N.synced(page); const b = await Q.openSplicing(page); await b.click('[data-view="sld"]'); await b.waitForSelector('.osh svg'); assert.deepEqual(await byId(b), was, 'the As-Built'); assert.deepEqual((await photos(b)).map((x) => x[0]), ph.map((x) => x[0])); const W = await words(b); assert.ok(W.includes('DEMO WORDS HERE') && W.includes('DEMO TEXT BOX')); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
