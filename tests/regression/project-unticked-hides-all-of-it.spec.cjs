/* Regression test (the owner, 1 Jan 2027, with a photo of a computer: an ODN project unticked in the Projects pane, its NAP boxes, a closure and its areas still on the map).
   What the owner said: "disabling or hiding the project layers does hide the NAP Boxes. please fix." (its NAP boxes stayed)
   What was wrong: the styles had a list of the map's layers to hide, and the newer ones were not in it: the boxes (NAP, LCP, Dummy NAP, closure, with their IDs), the areas, the highlighted link, a proposed design.
   Found: 2027-01-01. Fixed in: Beta 8.4 / 2.46.4.
   The rule (app/css/app.css, body.pp-nowork): the project you work on unticked, every layer of the map is hidden but the ones that are not of it: the map itself, the other projects ticked, the Globe's plan, the GPS dot, a popup. The list is of what stays, so a layer added later is hidden too. Nothing hidden can be tapped. Ticked again, all
   of it is back. On every network type.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name and place is made up.
   Run: node --test tests/regression/project-unticked-hides-all-of-it.spec.cjs */
'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), R = require('./_app.cjs'), W = require('./_odnnet.cjs'), P = require('./_splice-app.cjs'), H = P.H, SHOT = process.env.SHOT || '';
const STAYS = ['tilePane', 'otherPane', 'ggPane', 'gpsPane', 'popupPane'].map((n) => n.replace(/Pane$/, ''));
/** Each layer: how much is in it and how much of that is seen, and what a tap would meet. */
const layers = (page) => page.evaluate(() => { const m = window.__polecam.map, B = m.getContainer().getBoundingClientRect(), out = {}; for (const [n, el] of Object.entries(m.getPanes())) { if (n === 'mapPane') continue; const E = [...el.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return !/^(svg|g|defs)$/i.test(e.tagName) && r.width + r.height > 0 && r.left < B.right && r.right > B.left && r.top < B.bottom && r.bottom > B.top; }); out[n.replace(/Pane$/, '')] = { n: E.length, seen: E.filter((e) => getComputedStyle(e).visibility !== 'hidden').length, tap: [el, ...E].filter((e) => getComputedStyle(e).pointerEvents !== 'none').length }; } return out; });
const tick = async (page, N) => { await page.click(`#ppRows .pp-row[data-name="${N}"] input`); await page.waitForTimeout(300); };
for (const net of ['ODN', 'ACCESS', 'CORE']) test(`${net}: the project you work on unticked: nothing of it is left on the map; ticked again it is all back`, { timeout: 100000 }, async (t) => {
  const env = await R.start(); t.after(() => env.stop()); const N = `DEMO TICK ${net}`, O = 'DEMO OTHER'; let recs, meta, lit;
  if (net === 'ODN') { const L = W.toApp(N); recs = L.recs; meta = L.meta; lit = { nap: `${L.id('a2')}:2` }; }
  else { const b = H.F.build(); recs = b.recs.map((r) => ({ ...r, project: N })); meta = { ...b.meta, net }; lit = { pt: 'd7tp12' }; }
  const c = recs.find((r) => r.lat != null), other = R.poles(O, 2, { tag: 'tkoth', la: c.lat + 0.0002, lo: c.lon + 0.0002 }), { page, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: N, projects: { [N]: { recs, meta }, [O]: { recs: other, meta: { mode: 'survey', purpose: 'As-plan' } } } });
  await page.evaluate((r) => { const L = window.L, m = window.__polecam.map, b = L.latLngBounds(r); m.fitBounds(b, { padding: [60, 60], maxZoom: 18, animate: false }); }, recs.filter((r) => r.lat != null).map((r) => [r.lat, r.lon])); await page.waitForTimeout(700);
  await page.evaluate((q) => window.__polecam.lit.set(q), lit); await page.waitForTimeout(400);
  const a = await layers(page); assert.ok(a.nap && a.nap.n > 3, `boxes on the map: ${JSON.stringify(a.nap)}`); assert.ok(a.overlay.n + (a.route ? a.route.n : 0) > 5); assert.ok(a.lk && a.lk.seen > 0, 'the highlighted link'); if (SHOT) await page.screenshot({ path: `${SHOT}tick_${net}_on.png` });
  await tick(page, N); const b = await layers(page); if (SHOT) await page.screenshot({ path: `${SHOT}tick_${net}_off.png` }); assert.equal(await page.evaluate(() => document.body.classList.contains('pp-nowork')), true);
  for (const [n, v] of Object.entries(b)) if (!STAYS.includes(n)) assert.deepEqual([n, v.seen, v.tap], [n, 0, 0], `the layer ${n} is hidden and takes no tap`); 
  await page.evaluate(() => { const m = window.__polecam.map; m.createPane('demoNewPane').innerHTML = '<div style="width:40px;height:40px;background:red"></div>'; }); const d = (await layers(page)).demoNew; assert.deepEqual([d.seen, d.tap], [0, 0], 'a layer added later too'); await page.evaluate(() => { window.__polecam.map.getPane('demoNewPane').innerHTML = ''; });
  /* the other project ticked: it is on the map while this one is not */
  await tick(page, O); const e = await layers(page); assert.ok(e.other.seen > 0, 'the other project'); assert.equal(e.nap.seen, 0); await tick(page, O);
  await tick(page, N); const z = await layers(page); for (const n of Object.keys(a)) if (!STAYS.includes(n)) assert.deepEqual([n, z[n].n, z[n].seen], [n, a[n].n, a[n].seen], `the layer ${n} is back`); assert.deepEqual(errors, []);
});
