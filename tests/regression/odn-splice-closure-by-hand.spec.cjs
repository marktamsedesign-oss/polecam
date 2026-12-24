/* Regression: an ODN closure can be spliced by hand, per feeder and sub-feeder: tap a fiber, then the one it is spliced to; the same two again: taken apart; the spares too;
   back to the rules. What no longer has a feed is said, on the page and by the Splicing dot.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D9, D12): "the user can splice by hand, as on ACCESS, per feeder or sub-feeder."
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone with the made-up network. Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: CL-01 by hand: F2 taken apart, F5 onto F2, the spares, back to the rules`, async () => {
  const P = 'DEMO ODN HAND CLO', L = W.toApp(P), { page, errors, ctx } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    const fr = await Q.openSplicing(page), fid = L.id('r2'), k = L.id('a2') + ':1', tap = async (s) => { await fr.click(s); await page.waitForTimeout(120); }, fb = (s, f) => tap(`#ovl .ofb.${s}[data-f="${f}"]`), /* (since beta 7.74 the feed's row draws the way in: the port, then each cable with its fiber) */ feed = () => fr.evaluate((q) => { const b = document.querySelector(`[data-act="feed"][data-lcp="${q}"]`), p = b.querySelector('.port'), h = b.querySelector('.hop'); return p.classList.contains('none') ? b.querySelector('small').textContent : `${p.textContent} · F${h.querySelector('.fd').textContent} of ${h.lastElementChild.textContent}`; }, k);
    assert.equal(await feed(), 'ODF port 2 · F2 of FEEDER 1'); await tap(`[data-act="clo"][data-fid="${fid}"]`); assert.equal(await fr.textContent('#ovl h2'), 'CL-01'); assert.equal(await fr.evaluate(() => document.querySelectorAll('#oclo path').length), 2, 'a line per splice'); const near = await fr.evaluate(() => [...document.querySelectorAll('#ovl .ofb')].filter((b) => b.getBoundingClientRect().height < 40).length); assert.equal(near, 0);
    await fb('a', 2); await fb('b', 2); assert.equal(await feed(), 'No feed: F2 of SUB-FEEDER 1 is not spliced at CL-01'); assert.match(await fr.textContent('#oBad'), /L901 has no feed/); await fb('b', 2); await fb('a', 5); assert.equal(await feed(), 'ODF port 5 · F5 of FEEDER 1', 'either side first'); await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).A.joins, { [fid]: [[5, 2], [3, 3]] });
    await tap('#ovl [data-act="spares"]'); assert.equal(await fr.evaluate(() => document.querySelectorAll('#oclo path').length), 11, 'the spares too; F2 and F5 are taken'); await tap('#ovl [data-act="joinrules"]'); await Q.saved(page, fr); assert.equal((await Q.kept(page, P)).A.joins, undefined); assert.equal(await feed(), 'ODF port 2 · F2 of FEEDER 1');
    await tap('#ovl [data-act="tube"][data-t="1"]'); assert.equal(await fr.evaluate(() => document.querySelector('#ovl .ofb.a').getAttribute('data-f')), '13', 'the next twelve of the feeder'); await tap('#ovl .btnrow [data-act="close"]'); for (let i = 0; i < 4; i++) await tap('#undoBtn'); await Q.saved(page, fr); assert.deepEqual((await Q.kept(page, P)).A, {}, 'every step undone'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('spliced by hand travels: Replace and Keep both, onto their own copies of the records', async () => {
  const P = 'DEMO ODN CLO SENT', L = W.toApp(P), fid = L.id('r2'), A = { started: true, joins: { [fid]: [[5, 2], [3, 3]] }, outs: { [L.id('a5') + ':1']: { 1: { to: L.id('a6') + ':1', f: 9 } } } }, sp = { v: 2, A, D: {}, E: {}, title: {}, set: { tube: 'lowest' }, at: '2026-12-01T00:00:00.000Z', by: R.JUAN.name };
  const see = (page, n) => page.evaluate(async (q) => { const r = await window.__polecam.splice.run(q); return r && r.plan ? r.plan.lcps.map((l) => [l.id, l.feed.port, l.outs[1].f]) : null; }, n), want = [['L901', 5, 1], ['L902', 3, 9], ['L906', 14, 1]];
  const X = await R.shareRound(env, P, { recs: L.recs, metaA: { ...L.meta, splice2: sp }, metaB: { ...L.meta } }); try { await R.openProject(X.B.page, P); assert.deepEqual(await see(X.B.page, P), want, 'Replace'); await R.openProject(X.B.page, X.bothName); assert.deepEqual(await see(X.B.page, X.bothName), want, 'Keep both: its own copies of the records'); } finally { await X.close(); }
});
test('an As-Built made from the As-Plan: the same splices and the same IDs, on its own records; not locked, the As-Plan untouched', async () => {
  const P = 'DEMO ODN AP', Q2 = 'DEMO ODN AB', L = W.toApp(P), fid = L.id('r2'), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  const see = (n) => page.evaluate(async (q) => { const r = await window.__polecam.splice.run(q), B = r.plan; return { feeds: B.lcps.map((l) => [l.id, l.feed.port]), outs: B.lcps.map((l) => [1, 2, 3, 4].map((o) => { const x = l.outs[o]; return x.cap ? 'cap' : `${B.nap[x.to].id} F${x.f}`; }).join(', ')), pairs: B.joints.map((j) => j.pairs), bad: B.bad }; }, n);
  try {
    const fr = await Q.openSplicing(page), tap = async (s) => { await fr.click(s); await page.waitForTimeout(120); }; await tap(`[data-act="clo"][data-fid="${fid}"]`); await tap('#ovl .ofb.a[data-f="2"]'); await tap('#ovl .ofb.b[data-f="2"]'); await tap('#ovl .ofb.a[data-f="7"]'); await tap('#ovl .ofb.b[data-f="2"]'); await tap('#ovl .btnrow [data-act="close"]');
    await tap(`[data-act="out"][data-lcp="${L.id('a2')}:1"][data-out="1"]`); await tap(`#ovl [data-nap="${L.id('d1')}:1"]`); await tap('#ovl .btnrow [data-act="close"]'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const was = await see(P), K = await Q.kept(page, P); assert.deepEqual(was.feeds[0], ['L901', 7]); assert.match(was.outs[0], /^L901_N03 F2, L901_N02 F1/);
    await R.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForSelector('#projects:not([hidden])'); await page.click('#newProjBtn'); await page.waitForSelector('#newProj:not([hidden])'); await page.waitForTimeout(300);
    await page.fill('#npName', Q2); await page.click('#npCatCards [data-cat="survey"]'); await page.waitForTimeout(200); await page.click('#npPurposeChips .chip[data-p="As-built"]'); await page.waitForTimeout(200); await page.selectOption('#npFromPlan', P); await page.click('#npCreate');
    for (let i = 0; i < 120; i++) { await page.waitForTimeout(150); if (await page.evaluate((n) => window.__polecam.S.project === n && document.getElementById('busy').hidden && document.getElementById('newProj').hidden, Q2)) break; } await R.settled(page); await R.closeAll(page);
    const now = await see(Q2), k = await Q.kept(page, Q2); assert.deepEqual(now, was); assert.ok(!k.A.locked); assert.ok(!JSON.stringify(k).includes(L.id('a2')), 'on its own records'); assert.deepEqual(await Q.kept(page, P), K); const f2 = await Q.openSplicing(page); assert.match(await f2.textContent('body'), /AS-BUILT/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
