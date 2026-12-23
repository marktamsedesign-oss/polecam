/* Regression: the NAP boundaries and clusters of an ODN project go with it: a share (Replace, Keep both) and its As-Built, each boundary still its NAP's.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner (D21): "As-Built and sharing carry the ODN data".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with a made-up project shared from one person to another and an As-Built made from it: Keep both and the As-Built give the records new ids. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const P = 'DEMO ODN AREAS SENT', L = W.toApp(P), sq = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => { const q = N.at(x, y); return [+q.lat.toFixed(7), +q.lon.toFixed(7)]; });
const AREAS = [{ id: 'ar1', k: 'nap', name: 'L901_N02', nap: `${L.id('a3')}:1`, pts: sq(95, 160, 145, 200), at: N.T0 }, { id: 'ar2', k: 'cluster', name: 'cluster1 - 40L', nap: '', pts: sq(60, 130, 180, 230), at: N.T0 }], odn = { ver: 2, nap: 16, areas: AREAS, draw: { cluster: { color: '#e8590c' } } };
/** The areas of a project: each with the project and pole of its NAP's record. */
const seen = (page, name) => page.evaluate((n) => { const P = window.__polecam, o = P.S.meta[n].odn; return { a: (o.areas || []).map((a) => { const p = P.points.find((x) => String(x.id) === String(a.nap || '').split(':')[0]); return [a.k, a.name, a.pts.length, p ? `${p.project} ${p.poleId}` : '']; }), draw: o.draw }; }, name);
const want = (name) => ({ a: [['nap', 'L901_N02', 4, `${name} DP-A3`], ['cluster', 'cluster1 - 40L', 4, '']], draw: odn.draw });

test('shared: Replace and Keep both', async () => {
  const X = await R.shareRound(env, P, { recs: L.recs, metaA: { ...L.meta, odn }, metaB: { ...L.meta } });
  try { assert.deepEqual(await seen(X.B.page, P), want(P), 'Replace'); assert.deepEqual(await seen(X.B.page, X.bothName), want(X.bothName), 'Keep both'); } finally { await X.close(); }
});
test('an As-Built made from the As-Plan', async () => {
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: { recs: L.recs, meta: { ...L.meta, odn } } } });
  try { await N.synced(page); await N.newProject(page, { name: 'DEMO ODN AREAS BUILT', purpose: 'As-built', from: P }); await N.synced(page); assert.deepEqual(await seen(page, 'DEMO ODN AREAS BUILT'), want('DEMO ODN AREAS BUILT')); assert.deepEqual(await seen(page, P), want(P), 'the As-Plan as it was'); assert.deepEqual(errors, []); } finally { await ctx.close(); }
});
