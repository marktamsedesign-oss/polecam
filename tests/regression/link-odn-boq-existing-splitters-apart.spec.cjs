/* Regression test (data links 37 and 40; the owner's gap 29, 25 Dec 2026). What the user saw: a plan with some boxes that stand on their poles already. The BOQ file added the splitters inside them to the new
   ones and nothing on the row said so ("Splitter, 1:4, LCP: 3"), while the BOQ table on the plan counted the new ones alone (2): someone buys too many splitters.
   Found: 2026-12-25. Fixed in: Beta 7.78 / 2.45.80.
   The rule (the owner's choice): the splitter of an existing box is on a row of its own, "LCP, existing" or "NAP, existing". The rows of the new ones keep their words, and each says the plan's number.
   In an As-Built, planned and built count both kinds alike. No existing box: no such row.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs, _odnv1.cjs).
   Run: node --test tests/regression/link-odn-boq-existing-splitters-apart.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), K = require('./_link.cjs'), NET = { 2: require('./_odnnet.cjs'), 1: require('./_odnv1.cjs') };
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/* the LCP and the NAP on DP-B2 and the NAP on DP-B3 stand there already */
const EX = { b2: { boq: { napType: 'LCP 1x4', napSt: 'Existing', nap2Type: 'NAP 1x16', nap2St: 'Existing' } }, b3: { boq: { napType: 'NAP 1x16', napSt: 'Existing' } } };
const ROWS = { 2: { '1:4 | LCP': 2, '1:4 | LCP, existing': 1, '1:16 | NAP': 7, '1:16 | NAP, existing': 2 }, 1: { '1:4 | LCP': 4, '1:4 | LCP, existing': 1, '1:8 | NAP': 14, '1:8 | NAP, existing': 4 } };
const only = (f, i) => Object.fromEntries(f.rows.filter((r) => r[0] === 'Splitter').map((r) => [`${r[1]} | ${r[2]}`, r[i]])), other = (f) => f.rows.filter((r) => /^(LCP|NAP|Lines)$/.test(r[0])).map((r) => r.join(' | '));
const plans = (page) => page.evaluate(async () => { const v = (await window.__polecam.planJobNow()).values; return { '1:4': +v.PMI_SPL_4 || 0, '1:8': +v.PMI_SPL_8 || 0, '1:16': +v.PMI_SPL_16 || 0 }; });

for (const ver of [2, 1]) test(`Version ${ver}: the splitters of the existing boxes on their own row; the new ones as the plan counts them; planned as built`, { timeout: 300000 }, async () => {
  const P = `DEMO EXIST ${ver}`, B = `${P} BUILT`, L = NET[ver].toApp(P, { box: (id) => EX[id] || null }), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, seed: N.SEED, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const f = await K.boqFile(page), got = only(f, 3), v = await plans(page); assert.deepEqual(got, ROWS[ver]);
    for (const [k, n] of Object.entries(got)) if (!/existing/.test(k)) assert.equal(n, v[k.split(' | ')[0]], `${k}: as the plan’s own table`); assert.equal(Object.keys(got).filter((k) => !/existing/.test(k)).length, Object.values(v).filter(Boolean).length, 'the plan has no other splitter');
    const T = f.rows.map((r) => r[0]), i0 = T.indexOf('Splitter'); assert.deepEqual(T.slice(i0, i0 + 4), Array(4).fill('Splitter'), 'together'); assert.ok(other(f).some((r) => /^LCP \| .*Existing/.test(r)), `the boxes’ own rows say it as before: ${other(f).join('; ')}`);
    await N.newProject(page, { name: B, purpose: 'As-built', from: P }); await N.synced(page); const b = await K.boqFile(page); assert.deepEqual(only(b, 3), ROWS[ver], 'planned'); assert.deepEqual(only(b, 4), ROWS[ver], 'built'); assert.deepEqual(Object.values(only(b, 5)), [0, 0, 0, 0], 'no difference'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('no existing box: no row says existing; one changed on a phone: its splitter alone goes to its own row', { timeout: 300000 }, async () => {
  const P = 'DEMO EXIST NONE', L = NET[2].toApp(P), { page, ctx, errors } = await env.open({ dev: R.PHONE, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); assert.deepEqual(only(await K.boqFile(page), 3), { '1:4 | LCP': 3, '1:16 | NAP': 9 });
    await page.evaluate(async () => { const V = window.__polecam, p = V.points.find((x) => x.poleId === 'DP-A5'); p.boq = { ...p.boq, napSt: 'Existing' }; await V.renderPoles(); }); assert.deepEqual(only(await K.boqFile(page), 3), { '1:4 | LCP': 2, '1:4 | LCP, existing': 1, '1:16 | NAP': 9 }); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
