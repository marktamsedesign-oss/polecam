/* Regression test (data links 20 and 40; the owner, 25 Dec 2026, asked which figures an As-Built is planned with: "Kept from the start (as set)"). What the user saw: the As-Plan was edited after its As-Built
   had started, and the planned lines in clusters, splices and terminations of the As-Built's BOQ changed with it, while the planned NAPs, poles and the rest stayed as they were at the start: one column, two days.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule: an As-Built keeps its As-Plan's figures from the day it started (meta.fromPlan.boq). They hold when the As-Plan is edited or no longer on the device, with a note "as of" that day. Where
   the As-Plan says otherwise now, the note and the check before an export say which rows, planned and now; Take the As-Plan as it is now asks, then renews the figures and the reference made at the
   start together (a reference loaded by hand is never replaced: the figures alone), and one Undo puts both back. An As-Built that has none kept goes on with the As-Plan as it is today, and says so;
   nothing is kept for it but by that button. An As-Plan that says the same: no note, no check (the guard's file, link-core-access-as-built-unchanged, stays as it is).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, ../odn-guard-fixture.cjs).
   Run: node --test tests/regression/link-as-built-planned-figures-kept-from-the-start.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), X = require('./_odnkml.cjs'), A = require('../link-guard-as-built.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const ll = (pts) => pts.map(([x, y]) => { const q = N.at(x, y); return [q.lat, q.lon]; }), TAKE = 'Take the As-Plan as it is now', day = (page) => page.evaluate(() => new Date().toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }));
const at = (rows, i) => Object.fromEntries(rows.filter((r) => /^(Lines \| In clusters|Fiber splice|Fiber termination|NAP \||Splitter \| 1:16)/.test(`${r[0]} | ${r[1]}`)).map((r) => [`${r[0]} | ${r[1]}`, r[i]]));
const NAP = 'NAP | 16 ports (1 × 1:16)' /* (beta 7.77, on purpose: a NAP box is named by its 16 ports and its splitter, which has a row of its own) */, PLANNED = { [NAP]: 9, 'Splitter | 1:16': 9, 'Lines | In clusters': 40, 'Fiber splice | Fusion': 21, 'Fiber termination | Port': 24 }, asOf = (f) => f.notes.filter((t) => /as of /.test(t)), today = (f) => f.notes.filter((t) => /as it is today/.test(t));
const from = (page) => page.evaluate(() => { const V = window.__polecam, n = V.S.project, i = V.S.refs[n]; return { boq: V.S.meta[n].fromPlan.boq || null, ref: i && [i.id, i.name, i.n], hid: V.S.refHidden[n], pick: V.S.meta[n].refPick || null }; });
/** The check before an export with that button, pressed; its words. */
const check = async (page, label) => { await R.closeAll(page); await page.evaluate(() => document.getElementById('exportBtn').click()); await page.waitForFunction((l) => [...document.querySelectorAll('#xChecks .xchk')].some((e) => (e.querySelector('button') || {}).textContent === l), label, { timeout: 15000 });
  const E = await page.evaluateHandle((l) => [...document.querySelectorAll('#xChecks .xchk')].find((e) => (e.querySelector('button') || {}).textContent === l), label), t = await E.evaluate((e) => e.querySelector('span').textContent); return { t, b: await E.$('button') }; };
const none = async (page) => { await page.waitForTimeout(1500); const L = await K.exportChecks(page); assert.ok(!L.some((x) => /As-Plan/.test(x.t)), `no check: ${JSON.stringify(L)}`); };
async function start(dev, P, B) {
  const L = W.toApp(P, { meta: { odn: { ver: 2, nap: 16, areas: [{ id: 'cl1', k: 'cluster', name: 'cluster1 - 40L', lines: 40, pts: ll([[-20, 40], [270, 40], [270, 440], [-20, 440]]) }] } } }), o = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } }), { page } = o;
  await N.synced(page); const fr = await Q.openSplicing(page); await K.exported(page, fr, 'ftp'); await Q.saved(page, fr); await fr.click('#doneBtn'); await page.waitForTimeout(500); await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); return o;
}
/** The As-Plan edited: its cluster's name (and so its lines), DP-A7's NAP taken off; then the As-Built open again. */
const editPlan = async (page, P, B) => { await R.openProject(page, P); await N.synced(page); await page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n]; V.S.meta[n] = { ...m, odn: { ...m.odn, areas: m.odn.areas.map((a) => (a.k === 'cluster' ? { ...a, name: 'cluster1 - 60L', lines: 60 } : a)) } }; V.persist(); }, P); await K.takeBoxes(page, 'DP-A7'); await R.openProject(page, B); await N.synced(page); };

test('ODN: the As-Plan edited after the start: planned as at the start, said; taken as it is now, and Undo; none kept: as today, said; the As-Plan deleted: the kept figures', { timeout: 420000 }, async () => {
  const P = 'DEMO LINK KEPT', B = `${P} BUILT`, { page, ctx, errors } = await start(R.COMPUTER, P, B);
  try {
    const s0 = await from(page), f0 = await K.boqFile(page); assert.deepEqual(at(f0.rows, 3), PLANNED); assert.ok(s0.boq && s0.boq.spl, 'kept at the start'); assert.deepEqual([...asOf(f0), ...today(f0)], [], 'nothing changed: nothing to say'); await none(page);
    await editPlan(page, P, B); const f1 = await K.boqFile(page), d = await day(page); assert.deepEqual(at(f1.rows, 3), PLANNED, 'planned: as at the start'); assert.deepEqual(f1.rows, f0.rows, 'the whole table as before'); assert.equal(asOf(f1).length, 1, `${f1.notes}`);
    const said = asOf(f1)[0]; for (const w of [P, `as of ${d}`, /lines in clusters 40, now 60/i, /fiber splices? 21, now 19/i, /NAP 16 ports \(1 × 1:16\).* 9, now 8/]) assert.match(said, w instanceof RegExp ? w : new RegExp(w)); assert.deepEqual(await from(page), s0, 'nothing renewed by itself');
    const c = await check(page, TAKE); assert.match(c.t, /changed since/); for (const w of [/40, now 60/, /21, now 19/, /9, now 8/]) assert.match(c.t, w); await c.b.click(); const q = await R.asked(page); assert.match(q.x, /40, now 60/); await R.press(page, 'Cancel'); assert.deepEqual(await from(page), s0, 'Cancel: as it was');
    await (await check(page, TAKE)).b.click(); await R.asked(page); await R.press(page, 'Take it'); await R.settled(page); const f2 = await K.boqFile(page); assert.deepEqual(at(f2.rows, 3), { [NAP]: 8, 'Splitter | 1:16': 8, 'Lines | In clusters': 60, 'Fiber splice | Fusion': 19, 'Fiber termination | Port': at(f2.rows, 3)['Fiber termination | Port'] }, 'planned: the As-Plan as it is now, every row');
    await R.openProject(page, P); const own = await page.evaluate(() => window.__polecam.splice.boq()); assert.deepEqual(at(f2.rows, 3), at(own, 3), 'as the As-Plan’s own BOQ says'); await R.openProject(page, B); assert.deepEqual(f2.rows.map((r) => r[4]), f2.rows.map((r) => (f0.rows.find((x) => x[0] === r[0] && x[1] === r[1] && x[2] === r[2]) || { 4: 0 })[4]), 'built: as it was'); assert.deepEqual([...asOf(f2), ...today(f2)], []);
    const s2 = await from(page); assert.notEqual(s2.ref[0], s0.ref[0]); assert.equal(s2.ref[1], s0.ref[1]); assert.equal(s2.hid, s0.hid, 'hidden or shown as it was');
    await (await check(page, 'Undo')).b.click(); await R.settled(page); assert.deepEqual(await from(page), s0, 'Undo: the figures and the reference'); const f3 = await K.boqFile(page); assert.deepEqual(f3.rows, f0.rows); assert.equal(asOf(f3).length, 1);
    /* one that has none kept: the As-Plan as it is today, and said; only the button keeps them */
    await page.evaluate((n) => { const V = window.__polecam, m = V.S.meta[n], F = { ...m.fromPlan }; delete F.boq; V.S.meta[n] = { ...m, fromPlan: F }; V.persist(); }, B); const f4 = await K.boqFile(page); assert.deepEqual(at(f4.rows, 3), { ...PLANNED, 'Lines | In clusters': 60, 'Fiber splice | Fusion': 19, 'Fiber termination | Port': at(own, 3)['Fiber termination | Port'] }, 'as Beta 7.76 made it'); assert.equal(today(f4).length, 1, `${f4.notes}`); assert.ok(today(f4)[0].includes(d));
    const c4 = await check(page, TAKE); assert.match(c4.t, /not kept/); assert.equal((await from(page)).boq, null, 'not kept by itself'); await c4.b.click(); await R.asked(page); await R.press(page, 'Take it'); await R.settled(page); assert.deepEqual(at((await K.boqFile(page)).rows, 3), at(own, 3)); await (await check(page, 'Undo')).b.click(); await R.settled(page); assert.deepEqual(await from(page), { ...s0, boq: null }, 'Undo: none kept, as it was');
    await page.evaluate(([n, b]) => { const V = window.__polecam, m = V.S.meta[n]; V.S.meta[n] = { ...m, fromPlan: { ...m.fromPlan, boq: b } }; V.persist(); }, [B, s0.boq]);
    await R.openProject(page, P); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(600); await page.click(`button.tmtool.del[aria-label="Delete ${P}"]`); await R.asked(page); await R.press(page, 'Delete'); for (let i = 0; i < 40 && await page.evaluate((n) => window.__polecam.S.projects.includes(n), P); i++) await page.waitForTimeout(150); await R.openProject(page, B);
    const f5 = await K.boqFile(page); assert.deepEqual(f5.rows, f0.rows, 'the As-Plan deleted: the kept figures'); assert.equal(asOf(f5).length, 1); assert.match(asOf(f5)[0], /not on this computer/); await none(page); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('phone: the check and its button fit the screen; a reference loaded by hand stays, the figures alone are renewed, the note gives their day; Undo', { timeout: 300000 }, async () => {
  const P = 'DEMO LINK KEPT PHONE', B = `${P} BUILT`, { page, ctx, errors } = await start(R.PHONE, P, B);
  try {
    await editPlan(page, P, B); const s0 = await from(page), c0 = await check(page, TAKE), box = await c0.b.boundingBox(), W0 = page.viewportSize().width, sp = await c0.b.evaluate((b) => b.parentElement.querySelector('span').getBoundingClientRect().width); assert.ok(box.x >= 0 && box.x + box.width <= W0 && box.height >= 40, JSON.stringify(box)); assert.ok(sp > W0 * 0.55, `its words have room: ${sp}`);
    const kml = await page.evaluate(() => { const V = window.__polecam; return V.xc.kmz(); }); await X.load(page, kml, 'DEMO BY HAND.kml'); const s1 = await from(page); assert.equal(s1.ref[1], 'DEMO BY HAND.kml'); assert.deepEqual(s1.boq, s0.boq);
    const c = await check(page, TAKE); assert.doesNotMatch(c.t, /NAP (1:16|16 ports)/, 'its other planned rows are the loaded KMZ’s'); await c.b.click(); const q = await R.asked(page); assert.match(q.x, /DEMO BY HAND\.kml.*(stays|not replaced)/); await R.press(page, 'Take it'); await R.settled(page);
    const s2 = await from(page); assert.deepEqual([s2.ref, s2.hid, s2.pick], [s1.ref, s1.hid, s1.pick], 'the loaded one is never replaced'); assert.equal(s2.boq.rows.find((r) => r[0] === 'Lines')[3], 60); await (await check(page, 'Undo')).b.click(); await R.settled(page); assert.deepEqual(await from(page), s1); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('items of the reference drawn on the As-Built’s plan stay as they are when it is renewed, though the As-Plan has other poles now; Undo: all as before', { timeout: 300000 }, async () => {
  const P = 'DEMO LINK KEPT ITEMS', B = `${P} BUILT`, { page, ctx, errors } = await start(R.COMPUTER, P, B);
  try {
    const names = (k) => page.evaluate(async (k) => { const V = window.__polecam, G = await V.refGeo(); return (k || V.S.meta[V.S.project].refPick.k).filter((x) => /^p\d/.test(x)).map((x) => G.points[+x.slice(1)].n); }, k || null);
    await page.evaluate(async (n) => { const V = window.__polecam, i = V.S.refs[n], G = await V.refGeo(), k = (x) => G.points.findIndex((p) => p.n.includes(x)), a = `p${k('DP-A2')}`, b = `p${k('DP-B2')}`; V.S.meta[n] = { ...V.S.meta[n], refPick: { ref: `${i.name}|${i.at}`, k: [a, b] }, mvPin: { [`refpin:${a}`]: [3, 4], [`refpin:${b}`]: [5, 6] } }; V.persist(); }, B);
    const mv = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__polecam.S.meta[window.__polecam.S.project].mvPin))), s0 = await from(page), m0 = await mv(), n0 = await names(); assert.equal(n0.length, 2);
    await R.openProject(page, P); await page.evaluate((n) => { const V = window.__polecam, i = V.points.findIndex((p) => p.project === n && p.poleId === 'DP-A2'); V.points.splice(i, 1); }, P); await R.openProject(page, B); await N.synced(page);
    await (await check(page, TAKE)).b.click(); await R.asked(page); await R.press(page, 'Take it'); await R.settled(page); const s1 = await from(page), m1 = await mv(); assert.notDeepEqual(s1.pick.k, s0.pick.k); assert.deepEqual((await names()).sort(), n0.slice().sort(), 'the same items picked'); const at = async (m) => { const o = {}; for (const [k, v] of Object.entries(m)) o[(await names([k.slice(7)]))[0]] = v; return o; };
    assert.deepEqual(await at(m1), { [n0[0]]: [3, 4], [n0[1]]: [5, 6] }, 'each where it was put'); await (await check(page, 'Undo')).b.click(); await R.settled(page); assert.deepEqual(await from(page), s0); assert.deepEqual(await mv(), m0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
for (const net of ['access', 'core']) test(`the guard's As-Plan as ${net.toUpperCase()}, a NAP with its splice taken off it after the start: planned as at the start, said`, { timeout: 300000 }, async () => {
  const { errors, more } = await A.asBuilt(R, env, net, async (page, b) => { const B = await page.evaluate(() => window.__polecam.S.project), f = await K.boqFile(page), L0 = await K.exportChecks(page), s = await from(page);
    await R.openProject(page, b.name); await K.takeBoxes(page, 'GP-2003'); const own = await page.evaluate(() => window.__polecam.splice.boq()); await R.openProject(page, B);
    return { f, L0, s, own, f1: await K.boqFile(page), c: (await check(page, TAKE)).t, d: await day(page) }; });
  assert.deepEqual(errors, []); const n0 = at(more.f.rows, 3)['Fiber splice | Fusion'], n1 = at(more.own, 3)['Fiber splice | Fusion']; assert.ok(n0 > 0 && n1 > 0 && n0 !== n1, `${n0} ${n1}`); assert.ok(more.s.boq && more.s.boq.spl); assert.deepEqual(more.f1.rows, more.f.rows, 'the whole table as before'); assert.deepEqual(asOf(more.f), []); assert.ok(!more.L0.some((x) => /As-Plan/.test(x.t)));
  assert.equal(asOf(more.f1).length, 1); assert.match(asOf(more.f1)[0], new RegExp(`as of ${more.d}.*${n0}, now ${n1}`)); assert.match(more.c, new RegExp(`${n0}, now ${n1}`));
});
test('the kept figures travel: Replace and Keep both', { timeout: 200000 }, async () => {
  const P = 'DEMO LINK KEPT SENT', L = W.toApp(P), F = { name: 'DEMO PLAN AWAY', at: N.T0, records: L.recs.length, boq: { at: N.T0, spl: true, rows: [['Lines', 'In clusters', 'Clusters', 40], ['Fiber splice', 'Fusion', 'Closure / dummy NAP', 21]] } };
  const Y = await R.shareRound(env, P, { recs: L.recs, metaA: { ...L.meta, purpose: 'As-built', fromPlan: F }, metaB: { ...L.meta, purpose: 'As-built' } }); try { assert.deepEqual(Y.replaced.fromPlan.boq, F.boq, 'Replace'); assert.deepEqual(Y.both.fromPlan.boq, F.boq, 'Keep both'); } finally { await Y.close(); }
});
test('the kept figures come back with a backup, on another computer', { timeout: 200000 }, async () => {
  const P = 'DEMO LINK KEPT BACKUP', L = W.toApp(P), F = { name: 'DEMO PLAN AWAY', at: N.T0, records: L.recs.length, boq: { at: N.T0, spl: 1, rows: [['Lines', 'In clusters', 'Clusters', 40]] } };
  let o = await env.open({ user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, purpose: 'As-built', fromPlan: F } } } }), { page } = o; await N.synced(page); await page.evaluate(() => document.getElementById('doBackup').click()); await page.waitForFunction(() => /_BACKUP\.zip/.test(document.getElementById('resultName').textContent), null, { timeout: 20000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('resSave').click())]), B = require('node:fs').readFileSync(await dl.path()); assert.deepEqual(o.errors, []); await o.ctx.close();
  o = await env.open({ user: R.JUAN, project: 'DEMO OTHER', projects: { 'DEMO OTHER': { recs: [], meta: { mode: 'survey', purpose: 'As-plan' } } } }); page = o.page; await page.setInputFiles('#restoreInput', { name: 'DEMO_BACKUP.zip', mimeType: 'application/zip', buffer: B });
  await page.waitForFunction(() => !document.getElementById('askBox').hidden, null, { timeout: 20000 }); await R.press(page, 'Open');
  await page.waitForFunction((n) => !!(window.__polecam.S.meta[n] || {}).fromPlan, P, { timeout: 30000 }); assert.deepEqual(await page.evaluate((n) => window.__polecam.S.meta[n].fromPlan, P), F); assert.deepEqual(o.errors, []); await o.ctx.close();
});
