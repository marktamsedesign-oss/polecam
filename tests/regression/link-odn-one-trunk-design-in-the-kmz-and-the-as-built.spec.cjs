/* Regression test (data link 54; the owner, 27 Dec 2026: "Feeder will always be the main trunk of the desing and the subfeeder is the branches while the fruits will be the LCP and its NAP"). A design with one trunk says of
   each cable that it is part of it and which cable it leaves, and of an LCP on a pole with two cables which one it is on; without that the network reads otherwise: another branch, other numbers, other splices.
   Found: 2026-12-27. Fixed in: Beta 7.82 / 2.45.84.
   The rule: the design's marks go with it: into the app's own KMZ and back into an empty project, into a shared copy of the project, and into the As-Built started from it. The names of the cables, the LCPs, the NAPs, their
   fibers and their notes are the same there, and the closures have their IDs. A file of before, and a design of before, read as they did.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const H = require('./_odnroads.cjs'), G = require('./_odnkml.cjs'), { R, N, W } = H; let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** NAPs on the road and on its side streets, so that sub-feeders pass poles with an LCP of another. */
const town = () => W.nap(W.town({ nx: 4, ny: 2 }), ['m2', 'm6', 'm7', 'm12', 's1_2', 's1_5', 's2_1', 's2_4', 's2_6', 's3_2', 's3_3', 's3_7', 's4_1', 's4_4', 's4_6']);
const marks = (page) => page.evaluate(() => { const V = window.__polecam, F = V.fibers(), n = new Map(F.map((f) => [f.fid, f.n])); return F.map((f) => [f.tk || 0, f.of ? n.get(f.of) || '?' : '']); });

for (const ver of [2, 1]) test(`Version ${ver}: the KMZ taken into an empty project, and the As-Built: the same network`, { timeout: 240000 }, async () => {
  const P = `DEMO TRUNK ${ver}`, A = await H.open(env, P, { I: town(), ver }); let kml, was, m0, clo; try {
    await H.design(A.page); was = await H.net(A.page); clo = await H.clos(A.page); m0 = await marks(A.page); assert.ok(m0.length >= 4 && m0.every((x) => x[0] === 1), JSON.stringify(m0)); assert.deepEqual(was.notes, []); assert.ok(was.cables.some((c) => /BRANCH/.test(c)), was.cables.join()); kml = await A.page.evaluate(() => window.__polecam.xc.kmz()); assert.match(kml, /name="dsg"/);
    await N.newProject(A.page, { name: `DEMO TRUNK BUILT ${ver}`, purpose: 'As-built', from: P }); await N.synced(A.page); const B = await H.net(A.page); assert.deepEqual([B.cables, B.lcps, B.naps, B.notes], [was.cables, was.lcps, was.naps, []], 'the As-Built'); assert.ok(!(await marks(A.page)).some((x) => x[1] === '?'), 'each branch knows its cable'); assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
  const E = `DEMO TRUNK EMPTY ${ver}`, V = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: E, projects: { [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver, nap: 16 } } } } }); try {
    await G.load(V.page, kml, 'DEMO TRUNK.kml'); await G.go(V.page); const a = await G.asks(V.page); await G.press(V.page, a.b[0]); await G.press(V.page, 'Existing: they stand there'); await G.done(V.page); await N.synced(V.page); const n = await H.net(V.page); assert.deepEqual(n.cables, was.cables, 'the cables, each off the same one'); assert.deepEqual(n.lcps, was.lcps); assert.deepEqual(n.naps, was.naps); assert.deepEqual(n.notes, []); assert.deepEqual(await H.clos(V.page), clo, 'the closures with their IDs, on their poles'); assert.deepEqual(V.errors, []);
  } finally { await V.ctx.close(); }
});
test('a file of before (no marks) and a design of before read as they did', { timeout: 200000 }, async () => {
  const P = 'DEMO TRUNK OLD', A = await H.open(env, P, { I: town() }); let kml; try { await H.design(A.page); kml = (await A.page.evaluate(() => window.__polecam.xc.kmz())).replace(/<Data name="dsg[^"]*">.*?<\/Data>/g, ''); assert.doesNotMatch(kml, /name="dsg/); } finally { await A.ctx.close(); }
  const E = 'DEMO TRUNK OLD IN', V = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: E, projects: { [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver: 2, nap: 16 } } } } }); try { await G.load(V.page, kml, 'DEMO OLD.kml'); await G.go(V.page); const a = await G.asks(V.page); await G.press(V.page, a.b[0]); await G.press(V.page, 'Existing: they stand there'); await G.done(V.page); await N.synced(V.page); assert.ok((await marks(V.page)).every((x) => !x[0]), 'nothing made up'); assert.ok((await H.net(V.page)).naps.length === 15); assert.deepEqual(V.errors, []); } finally { await V.ctx.close(); }
});
