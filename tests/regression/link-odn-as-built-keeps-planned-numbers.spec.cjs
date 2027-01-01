/* Regression test (data link 40; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: an As-Built whose first planned LCP was not built counted its LCPs again: the
   records and the plan still said L902 on ODF port 3, its splicing, fiber table and loss form said L901 on port 2.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: an As-Built keeps the numbers and the ODF ports its As-Plan had, exported or not. What was not built keeps its number: a box added on site takes a free one. The As-Plan is not
   changed, and the As-Built's splicing stays open to change. An As-Built made before this takes them from its As-Plan, or, without it, from the IDs on its own records.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, _odnv1.cjs).
   Run: node --test tests/regression/link-odn-as-built-keeps-planned-numbers.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), V = require('./_odnv1.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** A project as it is kept, word for word. */
const whole = (page, n) => page.evaluate((p) => { const X = window.__polecam; return JSON.stringify([X.points.filter((x) => x.project === p).sort((a, b) => (a.id < b.id ? -1 : 1)), X.S.meta[p]]); }, n);
/** An LCP put on a pole in its form. */
const addLcp = (page, pole) => K.edit(page, pole, () => { const c = document.getElementById('atNap'), t = document.getElementById('napTypeSel'); if (!c.checked) c.click(); t.value = 'LCP 1x4'; if (t.value !== 'LCP 1x4') throw new Error('no LCP 1x4 in the list'); t.dispatchEvent(new Event('change', { bubbles: true })); });
const without = (o, pole) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(`${pole} `)));

for (const [ver, D, ports] of [[2, W, { 'DP-A5': 3, 'DP-B2': 14 }], [1, V, { 'DP-A4': 3, 'DP-B2': 8 }]]) test(`Version ${ver}, never exported: the first LCP not built; every other keeps its number and its port in the splicing, the fiber table and the loss form; an LCP added takes a free number`, { timeout: 180000 }, async () => {
  const P = `DEMO LINK PLAN V${ver}`, B = `DEMO LINK BUILT V${ver}`, L = D.toApp(P), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const was = await K.onRecords(page), plan0 = await whole(page, P); assert.equal(was['DP-A2 LCP'], 'L901'); await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); assert.deepEqual(await K.onRecords(page), was, 'as planned');
    await K.takeBoxes(page, 'DP-A2'); const rec = await K.onRecords(page); assert.deepEqual(rec, without(was, 'DP-A2'), 'the records: no ID changed');
    let fr = await Q.openSplicing(page), s = await K.onSplicing(fr); assert.deepEqual(Object.fromEntries(Object.keys(ports).map((p) => [p, [s.names[`${p} LCP`], s.ports[p]]])), Object.fromEntries(Object.entries(ports).map(([p, n]) => [p, [rec[`${p} LCP`], n]])), 'the fiber table: the number on the record, on its port');
    for (const [k, v] of Object.entries(s.names)) assert.equal(v, rec[k], `${k} in the splicing`); assert.ok(Object.keys(s.names).length >= 6, JSON.stringify(s.names)); for (const w of ['sld', 'det']) assert.ok(s.draw[w].some((t) => t.includes(rec[`${Object.keys(ports)[0]} LCP`])) && !s.draw[w].some((t) => /\bL901\b/.test(t) && !/L901_N/.test(t)), `the ${w} drawing`);
    const F = await K.lossForm(page, fr); for (const [k, v] of Object.entries(F.names)) assert.equal(v, rec[k], `${k} in the loss form`); assert.equal(!!((await Q.kept(page, B)).A || {}).locked, false, 'the splicing stays open to change'); await fr.click('#doneBtn'); await page.waitForTimeout(500);
    /* an LCP added on site */
    await addLcp(page, 'DP-A1'); const now = await K.onRecords(page), no = now['DP-A1 LCP']; assert.match(no, /^L9\d\d$/); assert.ok(!Object.values(was).includes(no), `${no}: free, never the number of the LCP that was not built`); assert.deepEqual(without(now, 'DP-A1'), rec, 'nothing else changed');
    fr = await Q.openSplicing(page); s = await K.onSplicing(fr); assert.equal(s.names['DP-A1 LCP'], no); for (const [p, n] of Object.entries(ports)) assert.deepEqual([s.names[`${p} LCP`], s.ports[p]], [rec[`${p} LCP`], n]); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    assert.equal(await whole(page, P), plan0, 'the As-Plan: byte for byte as before'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an As-Built made before this one, with no numbers kept: from its As-Plan on this device, else from the IDs on its own records; no ID changes', { timeout: 180000 }, async () => {
  const P = 'DEMO LINK OLD PLAN', B1 = 'DEMO LINK OLD BUILT', B2 = 'DEMO LINK OLD ALONE', L = W.toApp(P), ID = K.DEMO;
  const built = (name, from) => { const X = W.toApp(name), off = (r) => r.poleId === 'DP-A2'; const recs = X.recs.map((r, i) => { const o = { ...r, status: r.status === 'Proposed' ? 'New' : r.status, ...(from ? { fromPlan: L.recs[i].id } : {}), boq: { ...r.boq } }; if (off(r)) { o.nap = o.nap2 = false; ['napType', 'napSt', 'nap2Type', 'nap2St'].forEach((k) => delete o.boq[k]); }
    if (o.nap) { o.napId = ID[`${r.poleId} ${/LCP/.test(o.boq.napType) ? 'LCP' : 'NAP'}`]; o.boq.napOdn = o.napId; } if (o.nap2) { o.nap2Id = ID[`${r.poleId} NAP`]; o.boq.nap2Odn = o.nap2Id; } return o; }); return { recs, meta: { ...X.meta, purpose: 'As-built', ...(from ? { fromPlan: { name: from, at: N.T0, records: recs.length } } : {}) } }; };
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: B1, projects: { [P]: { recs: L.recs, meta: L.meta }, [B1]: built(B1, P), [B2]: built(B2, '') } });
  try {
    for (const B of [B1, B2]) { await R.closeAll(page); await R.openProject(page, B); await N.synced(page); const rec = await K.onRecords(page); assert.deepEqual(rec, without(ID, 'DP-A2'), `${B}: the records as they were`); const fr = await Q.openSplicing(page), s = await K.onSplicing(fr); for (const [k, v] of Object.entries(rec)) if (s.names[k]) assert.equal(s.names[k], v, `${B}: ${k}`); assert.deepEqual([s.ports['DP-A5'], s.ports['DP-B2'], s.names['DP-A5 LCP'], s.names['DP-A6 NAP']], [3, 14, 'L902', 'L902_N02'], B); await fr.click('#doneBtn'); await page.waitForTimeout(400); await addLcp(page, 'DP-A1'); assert.equal((await K.onRecords(page))['DP-A1 LCP'], 'L903', `${B}: an LCP added`); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the numbers alone: a leg\'s cable drawn again keeps its leg; a full leg gives no planned number away, and says so; a NAP added takes a free N first; back to an As-Plan', () => {
  const O = require('../../app/modules/odn/odn.js'), PM = { odn: { ver: 2 } }, T0 = O.tree(W.net(), PM), lock = O.builtOf(O.lockOf(T0, 2), { built: 1 }), at = (o, lk, k) => { const T = O.tree(W.net(o), { odn: { ver: 2, lock: lk || lock } }); return { T, l: Object.fromEntries(T.lcps.map((x) => [x.pole, [x.id, x.odf]])), n: Object.fromEntries(T.naps.map((x) => [x.pole, x.id])), t: T.notes.map((x) => x.t) }; }, off = (id) => (r) => (r === id ? { nap: false, nap2: false, boq: {} } : null), lcp = { nap: true, boq: { napType: 'LCP 1x4', napSt: 'New' } }, nap = { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } }, both = (...L) => (r) => L.map((f) => f(r)).find(Boolean) || null, put = (id, b) => (r) => (r === id ? b : null);
  /* nothing changed: the same numbers, nothing said */
  assert.deepEqual(at({}).l, { a2: ['L901', 2], a5: ['L902', 3], b2: ['L906', 14] });
  /* SUB-FEEDER 2's cable taken off and drawn again (another RUN), the first leg not built at all: still leg 2, port 14, SUB-FEEDER 2 */
  const R2 = { no: ['r2', 'r3', 'r4'], runs: [{ fid: 'r9', n: 9, size: 12, ex: false, cid: '', path: ['f4', 'b1', 'b2', 'b3'] }] }, a = at(R2); assert.deepEqual(a.l, { b2: ['L906', 14] }); assert.equal(a.T.cables.find((c) => c.fid === 'r9').name, 'SUB-FEEDER 2'); assert.equal(a.n.b3, 'L906_N02');
  /* a leg of its own added there: never leg 1's */
  const nw = at({ no: ['r2', 'r4'], runs: [{ fid: 'r8', n: 8, size: 12, ex: false, cid: '', path: ['f2', 'a1', 'a2'] }], box: both(put('a1', lcp), off('a2')) }); assert.deepEqual([+nw.l.a1[0].slice(1) - 900, nw.l.a1[1]], [11, 26], 'the third leg: five numbers to a leg, so its first is the 11th; port 26');
  /* five planned, one not built: an LCP added has no number, and it is said; a count by the rules gave it L901 */
  const five = { box: both(put('a3', lcp), put('a4', lcp), put('a6', lcp)) }, l5 = O.builtOf(O.lockOf(O.tree(W.net(five), PM), 2), { built: 1 }), F = at({ box: both(off('a2'), put('a1', lcp), five.box) }, l5); assert.equal(F.l.a1[0], ''); assert.equal(F.l.a5[0], O.tree(W.net(five), PM).lcps.find((x) => x.pole === 'a5').id); assert.ok(F.t.some((t) => /no number is free for the LCP added \(DP-A1\)/.test(t)), F.t.join('\n'));
  /* L902's N02 not built, one added on A4's far side: N04, not N02 */
  const N1 = at({ box: off('a6'), pts: [['a8', 120, 480, nap]], no: ['r2'], runs: [{ fid: 'r7', n: 2, size: 12, ex: false, cid: '', path: ['f2', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'] }] }); assert.equal(N1.n.a7, 'L902_N03'); assert.equal(N1.n.a8, 'L902_N04');
  /* an export of the As-Built keeps what was planned and is not there */
  const K = O.lockOf(at({ box: off('a2') }).T, 2, lock); assert.equal(K.built, 1); assert.deepEqual(K.lcps['a2:1'], [2, 901]); assert.deepEqual(K.lcps['a5:1'], [3, 902]);
  /* the same change on an As-Plan (nothing kept): counted again, as before */
  assert.deepEqual(at({ box: off('a2') }, {}).l, { a5: ['L901', 2], b2: ['L906', 14] });
});
