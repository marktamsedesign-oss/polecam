/* Regression test (data links 35, 38; the owner, 24 Dec 2026: "the regression test it needs to check on every updates"). What the user would see if it broke: a BOQ that counts other boxes,
   lines, splices or terminations than the plan and the splicing show.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77 (locked in: it was right before).
   The rule: the BOQ is the network and the splicing counted: its ODF, closures, LCPs and NAPs as on the records, the lines of its clusters, the splices and terminations of its splicing.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-boq-counts-match-the-plan.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (pts) => pts.map(([x, y]) => { const q = N.at(x, y); return [q.lat, q.lon]; });

test('the BOQ equals the network, its cluster and its splicing', async () => {
  const P = 'DEMO LINK BOQ', L = W.toApp(P, { meta: { odn: { ver: 2, nap: 16, areas: [{ id: 'cl1', k: 'cluster', name: 'cluster1 - 40L', lines: 40, pts: ll([[-20, 40], [270, 40], [270, 440], [-20, 440]]) }] } } });
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const net = await K.networkPage(page); assert.match(net.words, /cluster1 - 40L/); const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr);
    const S = await fr.evaluate(() => { const B = window.AskPage.state.R.boq; return { n: B.splices.reduce((t, x) => t + x.n, 0), t: B.terminations.reduce((t, x) => t + x.n, 0), lcp: window.AskPage.state.B.lcps.length, nap: window.AskPage.state.B.naps.length }; }); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    const B = Object.fromEntries((await page.evaluate(() => window.__polecam.splice.boq())).map((r) => [`${r[0]} | ${r[1]}`, r[3]])), of = (re) => Object.entries(B).filter(([k]) => re.test(k)).map(([, n]) => n);
    assert.deepEqual({ odf: of(/^ODF \| 144F/), clo: of(/^Closure \| 72C/), lcp: of(/^LCP \| 1x4/), nap: of(/^NAP \| 16 ports \(1 × 1:16\)/) /* (beta 7.77, on purpose: a NAP box is named by its 16 ports and its splitter) */, spl16: of(/^Splitter \| 1:16/), lines: of(/^Lines \| NAP 1:16/), cl: of(/^Lines \| In clusters/), spl: of(/^Fiber splice/), term: of(/^Fiber termination/) }, { odf: [1], clo: [2], lcp: [3], nap: [9], spl16: [9], lines: [144], cl: [40], spl: [21], term: [24] }, JSON.stringify(B));
    assert.deepEqual([S.n, S.t, S.lcp, S.nap], [21, 24, 3, 9], 'as the splicing counts them'); assert.equal(Object.keys(K.naps(await K.onRecords(page))).length, 9, 'as the records have them'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
