/* ODN session 10 (D18, D19) in the app: Link like a planner and Auto design show a dashed proposal, write nothing before Accept, and one Undo takes all of it back (the spans, the RUNs, the boxes,
   the closures and the IDs). A pole tapped is left out; what it can't reach is listed. CORE and ACCESS have neither command. A made-up town.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73.
   Changed on purpose in Beta 8.3 / 2.46.3 (the owner, 1 Jan 2027: "can you propose the lowest cost by design?"): this town's lowest cost has no main feeder and no closure, each sub-feeder from the ODF.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odntown.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { await env.stop(); });
const NAPS = ['s1_2', 's1_4', 's1_6', 's1_8', 's2_2', 's2_4', 's2_6', 's3_2', 's3_4'];
async function open(P, I, o) {
  const L = W.toApp(I, P), V = await env.open({ dev: (o && o.dev) || R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: { ...L.meta, ...((o && o.meta) || {}) } } } }); let asked = 0;
  await V.page.route('**/api/interpreter', (r) => { asked++; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(W.osm(I)) }); }); await N.synced(V.page); return { ...V, id: L.id, asked: () => asked };
}
const state = (page) => page.evaluate(async () => { const p = window.__polecam, m = p.S.meta[p.S.project], r = p.points.filter((x) => x.project === p.S.project).map((x) => { const { updated, updatedBy, ...y } = x; return y; }); return JSON.stringify({ r: r.sort((a, b) => (a.id < b.id ? -1 : 1)), l: m.links, f: (m.fibers || []).map((f) => [f.n, f.cab, f.path]) }); });
const design = (page) => page.evaluate(() => window.__polecam.odn.design()), shown = async (page) => { await page.waitForFunction(() => window.__polecam.odn.design() && !document.getElementById('odlCard').hidden, null, { timeout: 20000 }); await page.waitForTimeout(300); return design(page); };
const go = async (page, how) => { await page.evaluate(() => window.__polecam.odn.open()); await page.click(`[data-odl="${how}"]`); return shown(page); };

test('Auto design: dashed first and nothing written; Accept writes real records and cables; one Undo takes it all back', async () => {
  const { page, ctx, errors, id, asked } = await open('DEMO TOWN A', W.nap(W.town({ nx: 3, ny: 2 }), NAPS.filter((x) => x !== 's1_8')));
  try {
    const was = await state(page), d = await go(page, 'auto'); assert.equal(asked(), 1, 'the roads asked for once'); assert.equal(d.roads, 6); assert.equal(await state(page), was, 'nothing written yet');
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.odlline')].filter((e) => e.getAttribute('stroke-dasharray')).length) >= d.runs.length, 'dashed'); assert.match(await page.textContent('#odlB .odlsay'), /^Proposed: 2 sub-feeders, .*\b3 LCPs \u00b7 /);
    /* Cancel: gone, nothing changed */
    await page.click('#odlNo'); assert.equal(await design(page), null); assert.equal(await page.evaluate(() => document.querySelectorAll('.odlline').length), 0); assert.equal(await state(page), was);
    await go(page, 'auto'); assert.equal(asked(), 1, 'the roads are kept'); await page.click('#odlOk'); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 });
    const T = await page.evaluate(() => { const T = window.__polecam.odn.tree(); return { notes: T.notes.map((x) => x.t), lcps: T.lcps.map((l) => l.id), naps: T.naps.map((z) => z.id), fed: T.naps.every((z) => z.lcp), names: T.cables.map((c) => c.name) }; }); assert.deepEqual(T.notes, []); assert.ok(T.fed); assert.equal(T.naps.length, 8); assert.equal(T.lcps[0], 'L901'); assert.equal(T.names[0], 'SUB-FEEDER 1'); assert.ok(!T.names.some((x) => /^FEEDER/.test(x)));
    const recs = await page.evaluate(() => window.__polecam.points.map((p) => ({ id: p.id, napId: p.napId || '', nap2Id: p.nap2Id || '', t: (p.boq || {}).napType || '', t2: (p.boq || {}).nap2Type || '', clo: !!p.closure, app: (p.boq || {}).odnApp || '', by: p.updatedBy || '' }))); const l = recs.filter((r) => r.t2 === 'LCP 1x4' || r.t === 'LCP 1x4'); assert.equal(l.length, T.lcps.length, 'an LCP 1x4 on each'); assert.ok(l.every((r) => r.app.length && [r.napId, r.nap2Id].some((x) => T.lcps.includes(x))), 'numbered, with the app\'s mark'); assert.equal(recs.filter((r) => r.clo).length, 0, 'no closure: none is needed');
    assert.ok(recs.find((r) => r.id === id('s1_2')).napId, 'the NAP by hand has its ID'); assert.ok(await page.evaluate(() => { const p = window.__polecam, F = p.fibers(), K = new Set(p.S.meta[p.S.project].links.map((l) => [l[0], l[1]].sort().join())); return F.length > 1 && F.every((f) => f.path.slice(1).every((b, i) => K.has([f.path[i], b].sort().join()))); }), 'each cable has its spans');
    await page.click('#cloBar [data-clo="odlundo"]'); await page.waitForFunction(() => !window.__polecam.fibers().length, null, { timeout: 10000 }); await page.waitForTimeout(500);
    const back = JSON.parse(await state(page)), first = JSON.parse(was); assert.deepEqual([back.l, back.f], [[], []]); assert.deepEqual(back.r, first.r, 'every record as it was'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('Link like a planner from Route: a pole tapped is left out, what it can\'t reach is listed; Route\'s Undo takes it back', async () => {
  const I = W.nap(W.town({ nx: 2, ny: 1 }), ['s1_2', 's2_2']); I.records.push(W.rec('far', 900, 700, { nap: true, boq: { napType: 'NAP 1x16', napSt: 'New' } })); const { page, ctx, errors, id } = await open('DEMO TOWN B', I);
  try {
    await page.click('#routeBtn'); await page.waitForTimeout(500); await page.click('#rtNewCab'); await page.waitForSelector('#rtPop input[name="rtHow"]'); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rtPop input[name="rtHow"]')].map((e) => e.value)), ['draw', 'cap', 'way', 'link', 'auto'] /* ('way', beta 7.84, on purpose: the owner finalized Link along the roads for every network type) */);
    await page.check('#rtPop input[value="link"]'); await page.click('#rtSheetStart'); let d = await shown(page); assert.equal(d.how, 'link'); assert.deepEqual(d.boxes, [], 'the cables only'); assert.deepEqual(d.away.map((x) => x.id), [id('far')]); assert.match(await page.textContent('#odlB .odlaway'), /1 pole it can't reach.*DP-FAR: no road or path of the map leads to it from the OLT/s /* (changed on purpose in beta 7.82: cables follow the roads, so that is the reason) */);
    /* a pole tapped is left out; tapped again it is back */
    const tap = (x) => page.evaluate((k) => { const p = window.__polecam.points.find((q) => q.id === k), m = window.__polecam.map; const c = m.latLngToContainerPoint([p.lat, p.lon]), r = m.getContainer().getBoundingClientRect(); return [r.left + c.x, r.top + c.y]; }, id(x)).then(([x0, y0]) => page.mouse.click(x0, y0)); const uses = (D, x) => D.runs.some((r) => r.path.includes(id(x)));
    assert.ok(uses(d, 'm2')); await page.evaluate((k) => { const p = window.__polecam.points.find((q) => q.id === k); window.__polecam.map.setView([p.lat, p.lon], 19, { animate: false }); }, id('m2')); await page.waitForTimeout(400); await tap('m2'); d = await design(page); assert.deepEqual(d.out, [id('m2')]); assert.equal(uses(d, 'm2'), false); await tap('m2'); d = await design(page); assert.deepEqual(d.out, []); assert.ok(uses(d, 'm2'));
    /* a shorter longest span: worked out again */
    await page.fill('#odlMax', '35'); await page.press('#odlMax', 'Tab'); d = await design(page); assert.equal(d.max, 35); assert.ok(d.away.length > 1); await page.fill('#odlMax', '200'); await page.press('#odlMax', 'Tab');
    await page.click('#odlOk'); await page.waitForFunction(() => window.__polecam.fibers().length > 0, null, { timeout: 10000 }); await page.waitForTimeout(600); await page.evaluate(() => { const b = document.getElementById('rbUndo'); b.disabled = false; b.click(); }); await page.waitForFunction(() => !window.__polecam.fibers().length, null, { timeout: 10000 }); assert.equal(await page.evaluate(() => window.__polecam.S.meta[window.__polecam.S.project].links.length), 0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('from the clusters\' lines on a phone: the NAPs too; the card and its buttons fit; a CORE project has neither command', async () => {
  const I = W.town({ nx: 1, ny: 3 }); I.areas = [{ id: 'c1', k: 'cluster', name: 'cluster1 - 40L', pts: [[100, 30], [200, 30], [200, 490], [100, 490]].map(([x, y]) => W.ll(x, y)) }]; const { page, ctx, errors } = await open('DEMO TOWN C', I, { dev: R.PHONE });
  try {
    const d = await go(page, 'auto'); assert.equal(d.n.naps, 3); const b = await page.evaluate(() => { const c = document.getElementById('odlCard').getBoundingClientRect(), o = document.getElementById('odlOk').getBoundingClientRect(), n = document.getElementById('odlNo').getBoundingClientRect(); return { in: c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight, top: c.top / innerHeight, row: Math.abs(o.top - n.top) < 3, h: Math.min(o.height, n.height), over: o.right <= c.right }; }); assert.ok(b.in && b.over && b.row && b.h >= 40 && b.top > 0.5, JSON.stringify(b));
    await page.click('#odlOk'); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); assert.deepEqual(await page.evaluate(() => window.__polecam.odn.tree().naps.map((z) => z.id)), ['L901_N01', 'L901_N02', 'L901_N03']); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
  const c = await open('DEMO CORE', W.nap(W.town({ nx: 1, ny: 1 }), ['s1_1']), { meta: { net: 'core' } });
  try { await c.page.evaluate(() => window.__polecam.odn.designStart('auto')); assert.equal(await design(c.page), null); await c.page.click('#routeBtn'); await c.page.waitForTimeout(500); await c.page.click('#rtNewCab'); await c.page.waitForSelector('#rtPop input[name="rtHow"]'); assert.deepEqual(await c.page.evaluate(() => [...document.querySelectorAll('#rtPop input[name="rtHow"]')].map((e) => e.value)), ['draw', 'cap', 'way']); assert.equal(c.asked(), 0); } finally { await c.ctx.close(); }
});
