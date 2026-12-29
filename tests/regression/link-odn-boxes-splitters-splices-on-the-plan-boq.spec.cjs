/* Regression: the Bill of Quantities of an ODN's plan, the whole project's and each grid's, says how many NAP boxes, 1:4, 1:8 and 1:16 splitters and splices it has.
   Found: 2026-12-24. Fixed in: Beta 7.77 / 2.45.79. The owner: "can you put on this BOQ and Grid BOQ the number of NAP Box, how many 1:4 and how many 1:8 or 1:16 and how many splicings being used?
   all splicing done to connect fibers and splitters".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked with the made-up networks of both versions, from the app's own plan to its DXF: the numbers against the network and its splicing counted here; every grid's rows added up are the project's; a
   box is counted on the grid its pole is on; an LCP or NAP that exists is not bought; ACCESS has none of these rows. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_plan.cjs'), R = require('./_app.cjs'), N = require('./_odn.cjs'), V2 = require('./_odnnet.cjs'), V1 = require('./_odnv1.cjs'), LK = require('./_link.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const LBL = { PMI_NAP_BOX: 'PROPOSED NAP BOX', PMI_SPL_4: 'PROPOSED 1:4 SPLITTER', PMI_SPL_8: 'PROPOSED 1:8 SPLITTER', PMI_SPL_16: 'PROPOSED 1:16 SPLITTER', PMI_SPLICES: 'FIBER SPLICING' };
const JOINED = { V1: 6, V2: 3 }; // (_odnv1.cjs: CL-01 four, CL-02 one, BRANCH 2 at A5 one; _odnnet.cjs: the feeder's three fibers to the sub-feeders)
/** The made-up template with a small bill of quantities of its own, as a company's template has (its texts and lines in the model). */
function withTable(seed) {
  const nl = /\r\n/.test(seed) ? '\r\n' : '\n', L = seed.split(/\r?\n/), at = L.findIndex((x) => /^\*Model_Space$/i.test(x)), r0 = L.lastIndexOf('BLOCK_RECORD', at), H = L[r0 + 2], E = L.indexOf('ENTITIES'), end = L.indexOf('ENDSEC', E); assert.ok(at > 0 && H && E > 0 && end > E, 'its model space');
  let h = 0xFA000; const out = [], put = (t, sub, g) => out.push('  0', t, '  5', (h++).toString(16).toUpperCase(), '330', H, '100', 'AcDbEntity', '  8', '0', '100', sub, ...g);
  const tx = (x, y, s) => put('TEXT', 'AcDbText', [' 10', String(x), ' 20', String(y), ' 30', '0', ' 40', '3', '  1', s, '100', 'AcDbText']), ln = (x0, y0, x1, y1) => put('LINE', 'AcDbLine', [' 10', String(x0), ' 20', String(y0), ' 30', '0', ' 11', String(x1), ' 21', String(y1), ' 31', '0']);
  const X = 5000, rows = [['BILL OF QUANTITIES', 'QUANTITY'], ['TOTAL CABLE LENGTH', '0'], ['AERIAL CABLE LENGTH', '0'], ['FIBER TERMINATION', '0'], ['PROPOSED HYBRID CLOSURE', '0']];
  rows.forEach(([a, b], i) => { tx(X + 3, 5000 - i * 8, a); tx(X + 90, 5000 - i * 8, b); ln(X, 5005 - i * 8, X + 120, 5005 - i * 8); }); const y0 = 5005 - rows.length * 8; ln(X, y0, X + 120, y0); [0, 85, 120].forEach((dx) => ln(X + dx, 5005, X + dx, y0));
  return [...L.slice(0, end - 1), ...out, ...L.slice(end - 1)].join(nl);
}
async function jobOf(page) { await N.synced(page); await N.drawing(page); await page.waitForTimeout(900); return JSON.parse(await page.evaluate(async () => JSON.stringify(await window.__polecam.planJobNow()))); }

for (const ver of ['V1', 'V2']) test(`Version ${ver[1]}: the project’s and each grid’s`, async () => {
  const name = `DEMO ODN QTY ${ver}`, L = (ver === 'V1' ? V1 : V2).toApp(name), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: name, projects: { [name]: { recs: L.recs, meta: L.meta } } });
  try {
    const J = await jobOf(page), row = Object.fromEntries((J.pmiOdnRows || []).map(([l, k]) => [k, l])), val = (k) => +J.values[k];
    const boxes = await page.evaluate((v1) => { const V = window.__polecam, out = []; V.points.filter((p) => p.project === V.S.project).forEach((p) => { [[p.nap, (p.boq || {}).napType], [p.nap2, (p.boq || {}).nap2Type]].forEach(([on, t]) => { if (on) out.push({ own: [(p.boq || {}).napType, (p.boq || {}).nap2Type].some((x) => /LCP/.test(x || '')), lcp: /LCP/.test(t || ''), n: /LCP|1x8/.test(t || '') || !v1 ? 1 : 2 }); }); }); return out; }, ver === 'V1'); /* (Version 1: two 1:8 in a NAP box of 16 ports, one where 8 of them are for a later upgrade; Version 2: one 1:16) */
    const naps = boxes.filter((b) => !b.lcp), lcps = boxes.filter((b) => b.lcp); assert.ok(naps.length > 3 && lcps.length > 1);
    assert.equal(val('PMI_NAP_BOX'), naps.length); assert.equal(val('PMI_SPL_4'), lcps.length);
    if (ver === 'V1') { assert.equal(val('PMI_SPL_8'), naps.reduce((t, b) => t + b.n, 0)); assert.equal(row.PMI_SPL_16, undefined, 'no 1:16: no row for it'); } else { assert.equal(val('PMI_SPL_16'), naps.length); assert.equal(row.PMI_SPL_8, undefined); }
    /* each LCP: its fiber in; each 1:8 or 1:16: at the LCP's own pole one splice (the LCP's output to it), elsewhere two (the output to the cable, the cable to it); the fibers joined at the closures and branches */
    const own = (F) => boxes.filter((b) => !b.lcp && b.own === F).reduce((t, b) => t + b.n, 0); assert.equal(val('PMI_SPLICES'), lcps.length + own(true) + 2 * own(false) + JOINED[ver], 'every splice to a fiber or a splitter');
    Object.keys(row).forEach((k) => assert.equal(row[k], LBL[k]));
    /* on the DXF */ J.date = new Date('2026-11-20T08:00:00Z'); J.photos = {}; Object.assign(J, { cell: 110, viewH: 110 }); const r = P.T.build(withTable(P.SEED_BL), J), G = (r.rep || r.report).boqGrid, S = Object.values(G.sheets); assert.ok(S.length > 3, `${S.length} grids`);
    for (const k of Object.keys(row)) { const c = G.check.find((x) => x.row === LBL[k]); assert.ok(c && c.ok, `${k}: ${JSON.stringify(c)}`); assert.equal(+c.pmi, val(k)); assert.equal(S.reduce((t, s) => t + (+s[k] || 0), 0), val(k), `${k}: the grids together are the project`); }
    assert.ok(S.some((s) => +s.PMI_NAP_BOX > 0 && +s.PMI_NAP_BOX < naps.length), 'spread over the grids'); assert.ok(!G.lost.length, JSON.stringify(G.lost));
    const W = r.text.split(/\r?\n/), n = (w) => W.filter((x) => x === w).length; for (const k of Object.keys(row)) assert.equal(n(LBL[k]), S.length + 1, `${LBL[k]}: on each grid’s table and on the project’s own`);
    assert.deepEqual((r.rep || r.report).pmiRowsAdded.rows.slice(-Object.keys(row).length), Object.keys(row).map((k) => LBL[k]), 'the last rows of the project’s table');
    /* the project's table: each number beside its name */ const M = P.entsOf(r.text), T = [...M.values()].filter((e) => e.type === 'TEXT'); for (const k of Object.keys(row)) { const l = T.find((e) => e.text === LBL[k]), y = l && +P.g1(l, 20), v = l && T.find((e) => e !== l && Math.abs(+P.g1(e, 20) - y) < 0.5); assert.ok(v && v.text === String(val(k)), `${LBL[k]} ${v && v.text}`); }
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('an existing NAP is not counted; ACCESS has none of these rows', async () => {
  const name = 'DEMO ODN QTY EX', L = V2.toApp(name, { box: (id) => (id === 'a7' ? { boq: { napSt: 'Existing' } } : null) }), A = V2.toApp('DEMO ACC QTY', { meta: { net: 'access', odn: undefined } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: name, projects: { [name]: { recs: L.recs, meta: L.meta }, 'DEMO ACC QTY': { recs: A.recs, meta: A.meta } } });
  try {
    await N.synced(page); const T = (await LK.boqFile(page)).rows.map((r) => r[0]).filter((x, i, A) => A.indexOf(x) === i), at = ['LCP', 'NAP', 'Splitter', 'Lines'].map((x) => T.indexOf(x)); assert.ok(at[0] > 0 && at.every((x, i) => !i || x === at[i - 1] + 1), `the BOQ file: LCP, NAP, their splitters, the lines, after the poles’ items: ${T}`); await R.closeAll(page);
    const J = await jobOf(page); assert.equal(+J.values.PMI_NAP_BOX, 8); assert.equal(+J.values.PMI_SPL_16, 8);
    await R.closeAll(page); await R.openProject(page, 'DEMO ACC QTY'); await N.drawing(page); await page.waitForTimeout(900); const K = JSON.parse(await page.evaluate(async () => JSON.stringify(await window.__polecam.planJobNow()))); assert.equal(K.pmiOdnRows, undefined); assert.ok(!Object.keys(K.values).some((k) => /PMI_(NAP_BOX|SPL)/.test(k))); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

/* (beta 7.85 / 2.45.87. The owner, 29 Dec 2026, on a grid of 18 NAPs of 1:16 and three Dummy NAPs whose table said PROPOSED NAP BOX 18: "so the total NAP boxes count should be 21 , (5pcs with 1:4 and then 18pcs with 1:16 + Dummy)") */
test('Dummy NAPs are NAP boxes in the table of each grid and of the project; the splitters stay as they are', async () => {
  const name = 'DEMO ODN QTY DN', L = V2.toApp(name), free = L.recs.filter((r) => r.element === 'Pole' && !r.nap && !r.closure).slice(0, 3); assert.equal(free.length, 3); free.forEach((r, i) => { Object.assign(r, { nap: true, napId: `MIN123_C01_D0${i + 1}`, boq: { ...(r.boq || {}), napType: 'Dummy NAP', napSz: '12C', napSt: i === 2 ? 'Existing' : 'New' } }); });
  const plain = V2.toApp('DEMO ODN QTY PL'), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: name, projects: { [name]: { recs: L.recs, meta: L.meta }, 'DEMO ODN QTY PL': { recs: plain.recs, meta: plain.meta } } });
  try {
    const J = await jobOf(page), G = (() => { J.date = new Date('2026-11-20T08:00:00Z'); J.photos = {}; Object.assign(J, { cell: 110, viewH: 110 }); const r = P.T.build(withTable(P.SEED_BL), J); return (r.rep || r.report).boqGrid; })(), S = Object.values(G.sheets), sum = (k) => S.reduce((t, s) => t + (+s[k] || 0), 0);
    await R.closeAll(page); await R.openProject(page, 'DEMO ODN QTY PL'); const K = await jobOf(page); assert.equal(+J.values.PMI_NAP_BOX, +K.values.PMI_NAP_BOX + 2, 'the two new ones; the existing one is not proposed'); for (const k of ['PMI_SPL_4', 'PMI_SPL_16']) assert.equal(J.values[k], K.values[k], k);
    assert.equal(sum('PMI_NAP_BOX'), +J.values.PMI_NAP_BOX, 'the grids together are the project'); assert.ok(!G.lost.length); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
