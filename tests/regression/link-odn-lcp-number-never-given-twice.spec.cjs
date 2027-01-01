/* Regression test (data links 24, 28 and 49; the owner's list of 29 Dec 2026, gap 39). What the user saw: on the splicing page L901 was put on ODF port 4 and became L903, as it should; an LCP added later at the end of
   the same sub-feeder was named L903 too, and its NAP L903_N01: two boxes in the field with one number, both given by the app. On an As-Built the same after two LCPs had changed places.
   Found: 2026-12-26. Fixed in: Beta 7.83 / 2.45.85.
   The rule: an LCP with no number of its own never gets one that another LCP already has from a port changed by hand or from an earlier issue, on any leg. It takes the next fiber, with that fiber's port and number; when
   only such fibers are left, one of them and a number of its leg that nobody has. A number typed by the user moves no other LCP (both stay, and it is said). Nothing changed by hand: every number as before.
   (Beta 8.1 / 2.46.1: an LCP keeps its ID on another port at the ODF until it is named by it: put() in _odnids.cjs names it, as a step of its own; the rule is the same.)
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and number is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-lcp-number-never-given-twice.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const I = require('./_odnids.cjs'), H = require('./_odnspl.cjs'), O = require('../../app/modules/odn/odn.js'), { R, N, Q } = I; let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const LN = { nap: true, nap2: true, boq: { napType: 'LCP 1x4', napSt: 'New', nap2Type: 'NAP 1x16', nap2St: 'New' } };
/** pole: number, fiber on its leg, ODF port, of the made-up network with an LCP and a NAP put on more poles. */
const nums = (B) => Object.fromEntries(B.lcps.map((l) => [l.pole, [l.id, l.f, l.feed.ok ? l.feed.port : 0]]));
const more = (L) => ({ box: (id) => (L.includes(id) ? LN : null) });

test('1. the plan: an LCP added after another one was put on its port takes the next number, on the records, the page and the KMZ', { timeout: 200000 }, async () => {
  const P = 'DEMO NO TWICE', { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: I.project(P) }); try {
    await N.synced(page); const fr = await Q.openSplicing(page); await I.put(page, fr, P, 2, 4); await I.closed(page, fr); assert.equal((await I.ids(page))['DP-A2'], 'L903/L903_N01', 'moved to port 4');
    await I.boxes(page, 'DP-A7', 'LCP 1x4', 'NAP 1x16'); const now = await I.ids(page), T = await I.tree(page); assert.equal(now['DP-A7'], 'L904/L904_N01'); assert.equal(now['DP-A2'], 'L903/L903_N01'); assert.equal(T.l['DP-A7'], 'L904 F5'); assert.equal(T.l['DP-A5'], 'L902 F3');
    assert.deepEqual(T.notes.filter((t) => /^Two LCPs/.test(t)), [], 'nothing about two of one number'); const kml = await page.evaluate(() => window.__polecam.xc.kmz()); assert.equal((kml.match(/<Placemark><name>L903_N01<\/name><styleUrl>#odn_(?:nap|lcp)</g) || []).length, 1, 'one pin L903_N01');
    const W = await I.K.networkPage(page); assert.ok(!/Two LCPs are/.test(W.words)); const f2 = await Q.openSplicing(page); assert.ok((await f2.evaluate(() => window.AskPage.state.B.issues.map((x) => x.t))).includes('L904 has no feed: F5 of SUB-FEEDER 1 is not spliced at CL-01.'), 'its feed: not spliced by itself after hand work there'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('2. the As-Built: one not built, a new one on site: a number nobody has', { timeout: 200000 }, async () => {
  const P = 'DEMO TWICE PLAN', B = 'DEMO TWICE BUILT', { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: I.project(P) }); try {
    await N.synced(page); const fr = await Q.openSplicing(page); await I.put(page, fr, P, 2, 14); await I.closed(page, fr); let now = await I.ids(page); assert.deepEqual([now['DP-A2'], now['DP-B2']], ['L906/L906_N01', 'L901/L901_N01'], 'they changed places');
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); await I.K.takeBoxes(page, 'DP-A2'); await I.boxes(page, 'DP-A4', 'LCP 1x4', 'NAP 1x16'); now = await I.ids(page); const T = await I.tree(page);
    assert.equal(T.l['DP-A4'], 'L903 F4'); assert.match(now['DP-A4'], /^L903\/L903_N0\d$/); assert.equal(now['DP-B2'], 'L901/L901_N01', 'the same'); assert.deepEqual(T.notes.filter((t) => /^Two LCPs/.test(t)), []); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('3. three LCPs added after the move: each its own number, the fifth of the leg too', () => {
  const B0 = H.plan(), A = H.X.follow(B0, H.X.setPort(B0, 'a2:1', 4)), B = H.plan(more(['a3', 'a4', 'a7']), null, A), n = nums(B), P = ['a2', 'a3', 'a4', 'a5', 'a7'];
  assert.deepEqual(P.map((k) => n[k][0]), ['L903', 'L902', 'L904', 'L905', 'L901']); assert.deepEqual(P.map((k) => n[k][1]), [2, 3, 5, 6, 4]);
});

test('4. a number typed by hand moves no other LCP: both stay, and it is said', () => {
  const B = H.plan(null, { lcp: { 'a5:1': { no: 906 } } }), n = nums(B); assert.deepEqual([n.a5.slice(0, 2), n.b2.slice(0, 2)], [['L906', 3], ['L906', 2]]); assert.ok(B.issues.concat(B.notes || []).some((x) => /Two LCPs are L906/.test(x.t)) || O.tree(H.project(), { odn: { ver: 2, lcp: { 'a5:1': { no: 906 } } } }).notes.some((x) => x.k === 'dup'));
});

test('5. nothing by hand: every number, fiber and port as before', () => { const n = nums(H.plan(more(['a7']))); assert.deepEqual(['a2', 'a5', 'a7', 'b2'].map((k) => [n[k][0], n[k][2]]), [['L901', 2], ['L902', 3], ['L903', 4], ['L906', 14]]); });
