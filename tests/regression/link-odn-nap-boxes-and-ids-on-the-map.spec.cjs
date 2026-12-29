/* Regression (beta 7.77; the owner: "under MAP view, can you add the NAP box with NAP ID beside the pole it is attaching to?"). On an ODN project's Map:
   - every NAP box and LCP of the network stands beside its own pole with its ID (Version 1: the LCP over its NAP), none covering a pole or another box; a dummy NAP has none;
   - zoomed out there are none; hidden with the pins, or with the map button's own NAP boxes;
   - a tap opens its menu (its record, its link, the splicing, its boundary); in Route it is its pole that is tapped;
   - an ACCESS project's Map has its boxes with their IDs too (beta 7.84, on purpose: the owner, 29 Dec 2026, finalized them for Core and Access; until 7.83 it had none), and none of the NAP boundaries.
   Found: 2026-12-25. Fixed in: Beta 7.77 / 2.45.79.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V1 = require('./_odnv1.cjs'), V2 = require('./_odnnet.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
const at = async (page, id, z) => { await page.evaluate(([i, zz]) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === i); V.map.setView([p.lat, p.lon], zz, { animate: false }); }, [String(id), z]); await page.waitForTimeout(350); };
/* the boxes on the screen: whose, its text, where, and how far from its pole */
const seen = (page) => page.evaluate(() => { const V = window.__polecam, c = V.map.getContainer().getBoundingClientRect(); return [...document.querySelectorAll('.nb')].map((e) => { const r = e.getBoundingClientRect(), b = e.querySelector('i').getBoundingClientRect(), t = e.querySelector('em'), k = e.dataset.k, p = V.points.find((x) => String(x.id) === k.replace(/:\d$/, '')), q = V.map.latLngToContainerPoint([p.lat, p.lon]), x = q.x + c.left, y = q.y + c.top;
  return { k, lcp: e.classList.contains('lcp'), t: t && t.getClientRects().length ? t.textContent : '', r: [r.left, r.top, r.right, r.bottom], d: Math.hypot((b.left + b.right) / 2 - x, (b.top + b.bottom) / 2 - y), pole: [x, y], in: r.left > c.left && r.right < c.right && r.top > c.top + 60 && r.bottom < c.bottom }; }); });
const over = (a, b) => a[0] < b[2] - 1 && a[2] > b[0] + 1 && a[1] < b[3] - 1 && a[3] > b[1] + 1;

for (const [ver, D] of [[1, V1], [2, V2]]) for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`Version ${ver}, ${dn}: each box beside its pole with its ID, its menu`, async () => {
  const P = `DEMO BOXES V${ver}`, L = D.toApp(P), phone = dn === 'phone', { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); const want = await page.evaluate(() => window.__polecam.points.flatMap((p) => { const b = p.boq || {}, o = []; if (p.nap || p.napId) o.push([`${p.id}:1`, p.napId, b.napType]); if (p.nap2 || p.nap2Id) o.push([`${p.id}:2`, p.nap2Id, b.nap2Type]); return o; }).filter((x) => !/dummy/i.test(x[2] || ''))); assert.ok(want.length > 5);
    const got = new Map(); for (const [k, id, t] of want) { if (got.has(k)) continue; await at(page, k.replace(/:\d$/, ''), 19); const S = await seen(page), here = S.filter((x) => x.in);
      for (const x of here) { got.set(x.k, x); assert.ok(x.d < 46, `${x.k}: ${x.d.toFixed(0)} px from its pole`); assert.ok(!over([x.pole[0] - 6, x.pole[1] - 6, x.pole[0] + 6, x.pole[1] + 6], x.r), `${x.t} covers its pole`); }
      for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) assert.ok(!over(here[i].r, here[j].r), `${here[i].t} over ${here[j].t}`); assert.ok(got.has(k), `${id} (${t}) beside its pole`); }
    for (const [k, id, t] of want) { const g = got.get(k); assert.equal(g.t, String(id)); assert.equal(g.lcp, /lcp/i.test(t || ''), `${id}: ${t}`); } assert.equal(got.size, want.length);
    /* two on a pole: the LCP over its NAP */
    const two = want.find((x) => /lcp/i.test(x[2] || '') && want.some((y) => y[0] !== x[0] && y[0].replace(/:\d$/, '') === x[0].replace(/:\d$/, ''))); if (two) { const n = want.find((y) => y[0] !== two[0] && y[0].replace(/:\d$/, '') === two[0].replace(/:\d$/, '')); assert.ok(got.get(two[0]).r[1] < got.get(n[0]).r[1], 'the LCP over its NAP'); }
    /* its menu, and its record from it */
    const nap = want.find((x) => !/lcp/i.test(x[2] || '')), rec = nap[0].replace(/:\d$/, ''); await at(page, rec, 19); const box = page.locator(`.nb[data-k="${nap[0]}"] i`); if (phone) await box.tap(); else await box.click({ button: 'right' }); await page.waitForTimeout(150);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#mapCtx button')].map((b) => b.dataset.a)), ['rec', phone ? 'lkoff' : 'lk', 'gospl', 'draw', 'opm', 'bound', 'ord'] /* (beta 7.84, on purpose: Show on the Drawing, as the owner finalized for the boxes of Access; beta 7.78, on purpose: Power meter test; beta 7.80: Names and order; beta 7.83, on purpose: a tap lights its link, so its menu takes it off) */); if (phone) assert.ok(await page.evaluate(() => [...document.querySelectorAll('#mapCtx button')].every((b) => b.getBoundingClientRect().height >= 43.5)), 'a finger’s height');
    await page.keyboard.press('Escape'); assert.equal(await page.locator('#mapCtx').isHidden(), true, 'Esc puts it away'); await page.waitForTimeout(600); /* (two taps at once: a double tap, the map zooms) */ if (phone) await box.tap(); else await box.click(); await page.click('#mapCtx [data-a="rec"]'); await page.waitForSelector('#sheet:not([hidden]), #editor:not([hidden]), body.edopen', { timeout: 8000, state: 'attached' }); await page.waitForTimeout(300); assert.ok(await page.evaluate((i) => { const V = window.__polecam; return !V.edNow || String((V.edNow() || {}).id) === i; }, rec)); await R.closeAll(page);
    /* zoomed out: none; hidden and shown again */
    await at(page, rec, 15); assert.equal((await seen(page)).length, 0); await at(page, rec, 19); const n0 = (await seen(page)).length; assert.ok(n0); const press = (id) => page.evaluate((i) => document.getElementById(i).click(), id);
    await press('rmNaps'); await page.waitForTimeout(150); assert.equal((await seen(page)).length, 0, 'NAP boxes off'); assert.equal(await page.getAttribute('#rmNaps', 'aria-pressed'), 'false'); await press('rmNaps'); await page.waitForTimeout(150); assert.equal((await seen(page)).length, n0); await press('rmPins'); await page.waitForTimeout(150); assert.equal((await seen(page)).length, 0, 'with the pins'); await press('rmPins');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('computer: a dummy NAP has no box, a box with no ID shows without one; ACCESS has its boxes too (beta 7.84)', async () => {
  const P = 'DEMO BOXES D', L = V2.toApp(P); const i = L.recs.findIndex((r) => r.nap && !/lcp/i.test((r.boq || {}).napType || '')), j = L.recs.findIndex((r, k) => k > i && r.nap && !r.nap2 && !/lcp/i.test((r.boq || {}).napType || '')); L.recs[i] = { ...L.recs[i], napId: 'DN1', boq: { ...L.recs[i].boq, napType: 'Dummy NAP' } }; const A = JSON.parse(JSON.stringify(L.recs)).map((r) => ({ ...r, id: `x${r.id}`, project: 'DEMO ACCESS' }));
  const { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta }, 'DEMO ACCESS': { recs: A, meta: { purpose: 'As-plan' } } } });
  try {
    await N.synced(page); await at(page, L.recs[i].id, 19); const S = await seen(page); assert.ok(!S.some((x) => x.k === `${L.recs[i].id}:1`), 'no box for a dummy NAP'); assert.ok(S.length); assert.ok(j > 0);
    await page.evaluate(([k]) => { const V = window.__polecam, p = V.points.find((x) => String(x.id) === k); p.napId = ''; V.map.setView([p.lat, p.lon], 18, { animate: false }); }, [String(L.recs[j].id)]); await page.waitForTimeout(300); const e = (await seen(page)).find((x) => x.k === `${L.recs[j].id}:1`); assert.ok(e && e.t === '', 'its box, with no text');
    await R.openProject(page, 'DEMO ACCESS'); await page.waitForTimeout(400); await at(page, A[i].id, 19); { const Z = await seen(page); assert.ok(Z.length && Z.every((x) => String(x.k).startsWith('x')), 'its own boxes'); assert.ok(await page.evaluate(() => /\bDN1\b/.test(window.__polecam.map.getContainer().innerText)), 'its Dummy NAP, with its ID (the others have none on their records)'); } assert.equal(await page.locator('#areaBtn').isHidden(), true); assert.equal(await page.evaluate(() => document.getElementById('rmNaps').hidden), false, 'and the button that hides them'); /* (beta 7.84, on purpose: the owner finalized the boxes on the map for Core and Access; it had none) */ assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
