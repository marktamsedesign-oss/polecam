/* Regression test (data link 21; the owner, 24 Dec 2026: "process these new data link fixes"). What the user saw: the network type or the ODN version changed with one tap in Project details, also on
   a project approved on site: the numbers and ODF ports moved (L906 from port 14 to 8) and the approval stayed.
   Found: 2026-12-24. Fixed in: Beta 7.76 / 2.45.77.
   The rule: with an LCP or a NAP on a pole, or an on-site approval, the change is asked first and the question says what changes; Cancel leaves everything as it was, yes changes it and cancels the
   approval as any other change does. An empty project is not asked. Work a coordinator accepted (done, view only) is closed. A CEF edit after an approval stays allowed (the owner's rule:
   cef-odf-copy-keeps-onsite-approval), and the app's own calls never ask.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, ../odn-guard-fixture.cjs).
   Run: node --test tests/regression/link-odn-type-or-version-change-asks.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), A = require('../link-guard-as-built.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const APPR = { at: '2026-12-15T02:00:00.000Z', by: 'DEMO INSPECTOR', name: 'DEMO INSPECTOR' };
const now = (page) => page.evaluate(() => { const V = window.__polecam, m = V.S.meta[V.S.project], T = V.odn.tree(V.S.project); return { net: m.net || '', ver: (m.odn || {}).ver, approved: !!m.approval, ports: T ? Object.fromEntries(T.lcps.map((l) => [l.name, l.odf])) : null, sel: document.getElementById('curNet').value, chip: [...document.querySelectorAll('#curOdnVer .chip')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent).join() }; });
const q = async (page) => { await page.waitForTimeout(500); return page.evaluate(() => (document.getElementById('askBox').hidden ? '' : document.getElementById('askBox').innerText)); };
const ver = (page, v) => page.click(`#curOdnVer .chip[data-v="${v}"]`), type = (page, v) => page.selectOption('#curNet', v);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: the demo network approved on site: Version 2 to 1 and ODN to ACCESS are asked; Cancel leaves it, yes changes it and cancels the approval`, { timeout: 180000 }, async () => {
  const mk = (P) => { const L = W.toApp(P, { meta: { approval: APPR } }); return { recs: L.recs, meta: L.meta }; }, { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: 'DEMO TYPE A', projects: { 'DEMO TYPE A': mk('DEMO TYPE A'), 'DEMO TYPE B': mk('DEMO TYPE B') } });
  try {
    await N.openDetails(page); const was = await now(page); assert.deepEqual([was.net, was.ver, was.approved, was.ports.L906, was.sel, was.chip], ['odn', 2, true, 14, 'odn', 'Version 2']);
    await ver(page, 1); let t = await q(page); assert.match(t, /Version 1\?/); assert.match(t, /L906/); assert.match(t, /ODF port 8/); assert.match(t, /now 14/); assert.match(t, /approval by DEMO INSPECTOR is cancelled/); await R.press(page, 'Cancel'); assert.deepEqual(await now(page), was, 'Cancel: as before');
    await type(page, 'access'); t = await q(page); assert.match(t, /ACCESS\?/); assert.match(t, /approval by DEMO INSPECTOR is cancelled/); await R.press(page, 'Cancel'); assert.deepEqual(await now(page), was, 'Cancel: as before, the choice too');
    await ver(page, 1); await q(page); await R.press(page, 'Change to Version 1'); await page.waitForTimeout(400); const v1 = await now(page); assert.deepEqual([v1.ver, v1.approved, v1.ports.L906, v1.chip], [1, false, 8, 'Version 1']);
    await R.openProject(page, 'DEMO TYPE B'); await N.openDetails(page); await type(page, 'access'); await q(page); await R.press(page, 'Change to ACCESS'); await page.waitForTimeout(400); const a = await now(page); assert.deepEqual([a.net, a.approved, a.sel], ['access', false, 'access']); await type(page, 'odn'); assert.match(await q(page), /ODN\?/, 'its boxes are there: asked, with no approval any more'); await R.press(page, 'Change to ODN'); await page.waitForTimeout(400); assert.deepEqual((await now(page)).ports, was.ports, 'ODN again: its numbers and ports back'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('Plan style asks the same; an empty project is not asked; accepted work is closed; the app\'s own call never asks', { timeout: 180000 }, async () => {
  const L = W.toApp('DEMO TYPE C'), D = W.toApp('DEMO TYPE D'), E = W.toApp('DEMO TYPE E'), seen = { team: { role: 'fp', accepted: { by: 'coordinator@example.invalid', byName: 'DEMO COORDINATOR', at: '2026-12-10T01:00:00.000Z' } } };
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: 'DEMO TYPE C', projects: { 'DEMO TYPE C': { recs: L.recs, meta: L.meta }, 'DEMO TYPE D': { recs: D.recs, meta: { ...D.meta, ...seen } }, 'DEMO TYPE E': { recs: E.recs.filter((r) => !r.nap).slice(0, 4), meta: { ...E.meta, links: [], fibers: [] } } } });
  try {
    await N.openStyle(page); await page.evaluate(() => document.querySelector('#psOdnVer .chip[data-v="1"]').click()); assert.match(await q(page), /Version 1\?/, 'in Plan style'); await R.press(page, 'Cancel'); assert.equal((await now(page)).ver, 2); await page.evaluate(() => window.__polecam.odn.put({ ver: 1 })); assert.equal(await q(page), '', 'the app\'s own call'); assert.equal((await now(page)).ver, 1);
    await R.openProject(page, 'DEMO TYPE D'); await N.openDetails(page); const w = await now(page); for (const f of [() => ver(page, 1), () => type(page, 'core')]) { await page.evaluate(() => { window.__said = []; }); await f(); assert.equal(await q(page), '', 'no question'); assert.match(await page.evaluate(() => [...(window.__said || []), document.body.innerText].join(' ')), /was accepted by DEMO COORDINATOR/, 'said, as the other edits'); assert.deepEqual(await now(page), w, 'closed'); }
    await R.openProject(page, 'DEMO TYPE E'); await N.openDetails(page); await ver(page, 1); assert.equal(await q(page), ''); assert.equal((await now(page)).ver, 1); await type(page, 'core'); assert.equal(await q(page), ''); assert.equal((await now(page)).net, 'core'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('a CEF plan edited after the approval: the approval kept; the type of that project (ACCESS) is asked', { timeout: 180000 }, async () => {
  const b = A.plan('access'), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: b.name, projects: { [b.name]: { recs: b.recs, meta: { ...b.meta, approval: APPR } } } });
  try {
    const r = await page.evaluate(async () => { const V = window.__polecam, m = V.S.meta[V.S.project], p = m.cef.plans.find((x) => x.id === 'cefcdr02'), f = (els) => { for (const e of els) { if (e.t === 'odf') return e; if (e.inside) { const q = f(e.inside.els); if (q) return q; } } return null; }; f(p.sk.els).size = '144F'; await V.cabLoad(); V.cef.odfSync(); await new Promise((ok) => setTimeout(ok, 3500)); return { odf: V.points.filter((x) => x.project === V.S.project && x.element === 'ODF').map((x) => x.boq.odf), approved: !!V.S.meta[V.S.project].approval }; });
    assert.deepEqual(r, { odf: ['144F'], approved: true }, 'the ODF follows its CEF plan, and the approval stays'); await N.openDetails(page); await type(page, 'core'); const t = await q(page); assert.match(t, /CORE\?/); assert.match(t, /is cancelled/); await R.press(page, 'Cancel'); assert.equal((await now(page)).approved, true); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
