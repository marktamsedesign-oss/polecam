/* What the data link guard compares (tests/regression/link-core-access-as-built-unchanged.spec.cjs): an As-Built started in the app from the guard's made-up As-Plan (odn-guard-fixture.cjs)
   and what it makes. A helper, not a test. Every name, ID, place and number is made up.
   Its records' ids are made anew each time: here each is said by its As-Plan record's id; dates are left out. */
'use strict';
const G = require('./odn-guard-fixture.cjs'), BUILT = 'GUARD TEST MAPLE HILL BUILT';
/** o with the ids of map (new → old) put back and the dates, the sign-in times and the app's version left out. */
const plain = (o, map) => { let t = JSON.stringify(o); for (const [a, b] of map) t = t.split(a).join(b); return JSON.parse(t.replace(/20\d\d-\d\d-\d\d([ T]\d\d:\d\d(:\d\d(\.\d+)?Z?)?)?/g, 'DATE').replace(/\b[A-Z][a-z]{2} \d{1,2}, 20\d\d\b|\b\d{1,2} [A-Z][a-z]{2} 20\d\d\b/g, 'DATE').replace(/G-eSAA (Beta )?[\d.]+/g, 'G-eSAA')); };
/** The guard's As-Plan as net, its splicing answered and kept (MAPLE HILL to CEDAR POINT, two fibers), so that its BOQ has splices, terminations and patch cords. */
function plan(net) {
  const b = G.build(net); require('./regression/_splice.cjs'); const AK = globalThis.Ask, I = JSON.parse(JSON.stringify(require('./fixtures/odn-guard-inputs.json')));
  const A = Object.assign(AK.freshAnswers(AK.fromApp(I.data)), { start: 'cfsite01', started: true, to: ['cfsite02'], toDone: true, count: 2, countDone: true });
  b.meta.splice2 = { v: 2, A, D: {}, E: { sld: {}, det: {} }, title: {}, set: { tube: 'lowest', detRows: 2, sldRows: 2, ek: 2 }, at: '2026-12-10T02:00:00.000Z', by: 'DEMO SURVEYOR', o: 'demo-phone', made: '2026-12-10T01:00:00.000Z' }; return b;
}
/** net 'core' | 'access': { errors, out: { boqRows, boqFile (Export › BOQ: planned, built, difference), qty, cabNames, kmz, planLabels, splice } }. more(page): run in the As-Built before it closes, its result as `more`. */
async function asBuilt(R, env, net, more) {
  const N = require('./regression/_odn.cjs'), b = plan(net), { ctx, page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: b.name, seed: [require('./regression/_plan.cjs').SEED_BL, 'made-up-template.dxf'], projects: { [b.name]: { recs: b.recs, meta: b.meta } } });
  try {
    await page.evaluate(async () => { const V = window.__polecam; await V.cabLoad(); V.cef.odfSync(); }); await R.settled(page); await N.newProject(page, { name: BUILT, purpose: 'As-built', from: b.name }); await R.settled(page);
    const map = await page.evaluate((n) => window.__polecam.points.filter((p) => p.project === n && p.fromPlan).map((p) => [String(p.id), String(p.fromPlan)]), BUILT); if (map.length !== b.recs.length) throw new Error(`${map.length} records of ${b.recs.length}`);
    const o = await page.evaluate(async () => { const V = window.__polecam; await V.cabLoad(); const J = await V.planJobNow(); return { boqRows: await V.splice.boq(), qty: V.qtySheetRows(), cabNames: V.cabNames(), kml: await V.xc.kmz(), data: await V.splice.data(), job: J }; }), J = o.job, F = await require('./regression/_link.cjs').boqFile(page);
    const out = plain({ boqRows: o.boqRows.map((r) => r.slice(0, 4)), boqFile: { head: F.head, rows: F.rows, notes: F.notes }, qty: o.qty, cabNames: o.cabNames, kmz: G.kmlTree(o.kml), splice: { ...o.data, title: { ...o.data.title, date: 'DATE' } },
      planLabels: { points: J.pts.map((p) => [p.poleId, p.el, p.label1 || '', p.napType || '', p.napId || '', p.closureId || '']), cables: (J.spans || []).concat(J.exSpans || []).map((s) => [s.ia, s.ib, s.lenW, ...(s.cabLbl || []).map((c) => c.t)]), runs: (J.runs || []).map((r) => r.label) } }, map);
    return { errors, out, more: more ? await more(page, b) : null };
  } finally { await ctx.close(); }
}
module.exports = { BUILT, plan, asBuilt };
