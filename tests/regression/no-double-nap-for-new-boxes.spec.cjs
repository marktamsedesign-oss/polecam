/* Regression: no Double NAP and no Double LCP for a new box, whatever list names them; an LCP is offered as 1x4 only.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73. The owner: "remove Double NAP", "there is no Double LCP", LCP "Always 1x4".
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Checked on a computer and a phone, on an ACCESS and an ODN project: the kinds a pole's form offers for its box and its second box; the ones a NAP pin's form
   offers; Add Pin has one LCP and no Double NAP; a company list that still names them is filtered the same way, and Administration › Dropdown lists says so once.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const KINDS = ['NAP 1x8', 'NAP 1x16', 'Dummy NAP', 'NAP changed to 1:16', 'LCP 1x4'];
const opts = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(`${s} option`)].map((o) => o.value).filter(Boolean), sel);

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) for (const net of ['access', 'odn']) test(`${dn}, ${net.toUpperCase()}: a pole's form, a NAP pin's form and Add Pin offer no Double NAP and no Double LCP, an LCP as 1x4 only`, async () => {
  const P = `DEMO BOX ${net}`, L = N.lineProject(P, 'CA24', 0.6, { net }), k = 'demobox' + net;
  L.recs.push({ ...N.pole(P, `${k}n1`, 'NAP-0001', 250, 3), element: 'NAP', poleType: undefined, boq: { napType: 'NAP 1x8' } });
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN, projects: { [P]: L } });
  try {
    await page.evaluate((id) => window.__polecam.openEditorFor(id), `${k}p2`); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
    await page.evaluate(() => { document.getElementById('atNap').click(); document.getElementById('nap2Add').click(); }); await page.waitForTimeout(300);
    assert.deepEqual(await opts(page, '#napTypeSel'), KINDS, 'the pole\'s box'); assert.deepEqual(await opts(page, '#nap2TypeSel'), KINDS, 'its second box');
    assert.equal(await N.shown(page, 'napOldHint'), false, 'nothing said for a kind still offered');
    await R.closeAll(page); await page.evaluate((id) => window.__polecam.openEditorFor(id), `${k}n1`); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(500);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#editor select[data-k="napType"] option,#editor .boqrow[data-k="napType"] .chip')].map((o) => o.value || o.textContent).filter((v) => !/none/.test(v))), KINDS, 'a NAP pin');
    await R.closeAll(page); await page.evaluate(() => document.getElementById('pinAddBtn').click()); await page.waitForTimeout(500);
    const T = await page.evaluate(() => [...document.querySelectorAll('#askBox .ptile')].map((t) => `${t.dataset.kind}: ${t.textContent.trim()}`));
    assert.equal(T.filter((x) => /^lcp/.test(x)).length, 1, 'one LCP'); assert.ok(!T.some((x) => /double|1:8|1:16/i.test(x)), T.join(' | ')); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a company list that still names Double NAP, Double LCP or an LCP 1x16: not offered; Administration › Dropdown lists says so once', async () => {
  const P = 'DEMO BOX LIST', k = 'demoboxlist', L = N.lineProject(P, 'CA24', 0.6);
  L.recs.push({ ...N.pole(P, `${k}n1`, 'NAP-0001', 250, 3), element: 'NAP', poleType: undefined, boq: { napType: 'NAP 1x8' } });
  const { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [P]: L } });
  try {
    const seen = await page.evaluate(() => { const B = window.__polecam.boxKinds; return { some: B.filter('napType', ['NAP 1x8', 'Double NAP', 'NAP 1x32', 'LCP 1:16', 'Double LCP 2x1:8', 'LCP 1x4']), none: B.filter('napType', ['Double NAP']), other: B.filter('clo', ['12C', 'Double NAP']) }; });
    assert.deepEqual(seen.some, ['NAP 1x8', 'NAP 1x32', 'LCP 1x4'], 'the list\'s own other kinds stay'); assert.deepEqual(seen.none, KINDS, 'a list of nothing else: the built-in one'); assert.deepEqual(seen.other, ['12C', 'Double NAP'], 'another list is not touched');
    const say = await page.evaluate(() => { const S = window.__polecam.S, B = window.__polecam.boxKinds; S.team = { ...(S.team || {}), pol: { ...((S.team || {}).pol || {}), boqLists: { napType: ['NAP 1x8', 'Double NAP', 'Double LCP 2x1:8', 'LCP 1x4'] } } }; B.admin(); return { list: B.list(), warn: [...document.querySelectorAll('#admListsBad .warnline')].map((p) => p.textContent) }; });
    assert.deepEqual(say.list, ['NAP 1x8', 'LCP 1x4'], 'what is offered'); assert.equal(say.warn.filter((t) => /Double NAP/.test(t)).length, 1, say.warn.join(' | ')); assert.match(say.warn.find((t) => /Double NAP/.test(t)), /no longer offered for a new box/); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
