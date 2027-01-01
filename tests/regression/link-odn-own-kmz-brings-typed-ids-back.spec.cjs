/* Regression test (data link 22; the owner, 25 Dec 2026: "Another round of fixing", gap 22). What the user saw: the app's own KMZ taken into another project lost the NAP whose ID was typed ("TYPED-07"),
   and the LCP it was the first NAP of; an LCP with a typed ID came back with the app's number, and one alone on its pole on the pole of its first NAP. The pins left out were counted, not named.
   Found: 2026-12-25. Fixed in: Beta 7.76.1 / 2.45.78.
   The rule: each pin of the network's folders says in its data that it is a NAP or an LCP, with the app's own number beside the name shown, written plain (902-02: modules/odn/kmz.js folders), and what is taken goes by that first
   (take): the number gives the order and the LCP, the typed ID goes on the record. These data are the pin's own (geo point .odn), never .x, which marks an element of an As-Plan (planRecsOf). A KMZ of
   another program is read as before.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up (_odnnet.cjs).
   Run: node --test tests/regression/link-odn-own-kmz-brings-typed-ids-back.spec.cjs */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), W = require('./_odnnet.cjs'), Q = require('./_odnpage.cjs'), K = require('./_link.cjs'), G = require('./_odnkml.cjs');
let env = null; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** Every box by the name on its record: { 'L901_N02': ['NAP', 'DP-A3', the app's number], … } (an LCP: 'LCP'). */
const boxes = (page) => page.evaluate(() => { const V = window.__polecam, T = V.odn.tree(), by = new Map(V.points.map((p) => [String(p.id), p])), at = (x) => by.get(String(x.pole)).poleId; return Object.fromEntries(T.lcps.map((l) => [l.name, ['LCP', at(l), l.id]]).concat(T.naps.map((z) => [z.name, ['NAP', at(z), z.id]])).sort((a, b) => (a[0] < b[0] ? -1 : 1))); });
const left = (page) => page.evaluate(() => [...document.querySelectorAll('.odkleft .odnline')].map((e) => e.textContent)), said = (page) => page.evaluate(() => (document.querySelector('.odksaid') || {}).textContent || '');
/** The demo network with DP-A6's NAP typed TYPED-07, DP-B2's LCP typed LCP-DEMO, and DP-A5's NAP off: its LCP alone on the pole. ver: 1 or 2. */
const demo = (P, ver) => { const L = W.toApp(P, { box: (id, r) => (id === 'a6' ? { napId: 'TYPED-07' } : id === 'b2' ? { napId: 'LCP-DEMO' } : id === 'a5' ? { nap2: false, boq: { napType: 'LCP 1x4', napSt: 'New' } } : null) });
  L.recs.forEach((r) => { if (r.poleId === 'DP-A6') r.napId = 'TYPED-07'; if (r.poleId === 'DP-B2') r.napId = 'LCP-DEMO'; if (r.poleId === 'DP-A5') { r.nap2 = false; r.nap2Id = ''; delete r.boq.nap2Type; delete r.boq.nap2St; } }); if (ver === 1) L.meta.odn = { ver: 1, nap: 16 }; return L; };
const SHOP = `<Folder><name>OTHERS</name><Placemark><name>DEMO SHOP</name><Point><coordinates>${G.I0.records[0].lon + 0.0009},${G.I0.records[0].lat + 0.0021},0</coordinates></Point></Placemark></Folder></Document>`;
const same = (a, b, t) => assert.deepEqual(a, b, t);

for (const [dn, dev, ver] of [['computer, Version 2', R.COMPUTER, 2], ['phone, Version 2', R.PHONE, 2], ['computer, Version 1', R.COMPUTER, 1]]) test(`${dn}: 8 NAPs and 3 LCPs come back, each on its own pole with its own name; a second time nothing new; a pin that is none of them is named`, { timeout: 300000 }, async () => {
  const P = `DEMO OWN KMZ ${ver}`, E = `DEMO OWN EMPTY ${ver}`, L = demo(P, ver), e = { recs: [], meta: { ...G.project(E).meta, odn: ver === 1 ? { ver: 1, nap: 16 } : { ver: 2, nap: 16 } } }; let kml = '', was = null;
  { const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta } } });
    try {
      await N.synced(page); was = await boxes(page); assert.equal(Object.values(was).filter((x) => x[0] === 'NAP').length, 8); assert.equal(Object.values(was).filter((x) => x[0] === 'LCP').length, 3); assert.equal(was['TYPED-07'][1], 'DP-A6'); assert.deepEqual(was['LCP-DEMO'], ['LCP', 'DP-B2', 'L906']); assert.equal(was.L902[1], 'DP-A5');
      kml = (await page.evaluate(() => window.__polecam.xc.kmz())).replace('</Document>', SHOP); assert.match(kml, /DEMO SHOP/); assert.deepEqual(errors, []);
    } finally { await ctx.close(); } }
  const { page, ctx, errors } = await env.open({ dev, user: R.JUAN, project: E, seed: N.SEED, projects: { [E]: e } });
  try {
    await G.load(page, kml, 'DEMO OWN.kml'); await G.go(page); const a = await G.asks(page); assert.match(a.text, /^It has 8 NAPs, 3 LCPs, /); assert.match(a.text, /\b\d+ (?:is|are) left out/, 'how many are left out, before anything is taken'); await G.press(page, a.b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page);
    same(await boxes(page), was, 'every box on its own pole, with its own name and number'); assert.deepEqual(await page.evaluate(() => window.__polecam.points.flatMap((p) => [[p.poleId, p.napId, p.boq.napOdn || ''], [p.poleId, p.nap2Id, p.boq.nap2Odn || '']]).filter((x) => ['TYPED-07', 'LCP-DEMO'].includes(x[1])).sort()), [['DP-A6', 'TYPED-07', ''], ['DP-B2', 'LCP-DEMO', '']], 'typed IDs, as if a person typed them here');
    await page.evaluate(() => window.__polecam.odn.open()); const out = (await left(page)).join('\n'); assert.match(out, /DEMO SHOP/, 'left out, by name'); assert.doesNotMatch(out, /TYPED-07|LCP-DEMO|L902/); await R.closeAll(page);
    /* the names in every place: the ODN network page, the splicing, a KMZ written again */
    const net = await K.networkPage(page), names = K.sorted(Object.fromEntries(Object.entries(was).map(([n, x]) => [`${x[1]} ${x[0]}`, n]))); if (ver === 2) assert.deepEqual(net.names, names, 'the ODN network page'); else for (const n of Object.keys(was)) assert.ok(net.words.includes(n), `the ODN network page: ${n}`);
    const fr = await Q.openSplicing(page), sp = await fr.evaluate(() => { const B = window.AskPage.state.B; return { l: B.lcps.map((x) => x.name || x.id), n: Object.values(B.nap).map((x) => x.id || x.name) }; }); assert.deepEqual(sp.l.concat(sp.n).sort(), Object.keys(was).sort(), 'the splicing'); await fr.click('#doneBtn'); await page.waitForTimeout(400);
    const again = await page.evaluate(() => window.__polecam.xc.kmz()), pins = (k) => [...k.matchAll(/<Placemark><name>([^<]*)<\/name><styleUrl>#odn_(?:nap|lcp)</g)].map((m) => m[1]).sort(); assert.deepEqual(pins(again), pins(kml), 'a KMZ written again');
    /* never an element of an As-Plan */
    const geo = await page.evaluate(async () => { const g = await window.__polecam.refGeo(); return g.points.filter((p) => p.odn).map((p) => [p.n, p.odn.el]); }); assert.ok(geo.length >= 8); assert.ok(geo.every((x) => !x[1]), 'its data are not an As-Plan element\'s');
    /* a second time */
    const n0 = await page.evaluate(() => window.__polecam.points.length); await G.go(page); assert.equal(await G.asks(page), null, 'nothing to ask'); assert.match(await said(page), /^Nothing new/); same(await boxes(page), was); assert.equal(await page.evaluate(() => window.__polecam.points.length), n0); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
test('the project that has them already, under the typed ID or the number: nothing new; a KMZ written before this fix: a NAP with that ID, numbered by the route', { timeout: 300000 }, async () => {
  const P = 'DEMO OWN BACK', E = 'DEMO OWN OLD', L = demo(P, 2), { page, ctx, errors } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, seed: N.SEED, projects: { [P]: { recs: L.recs, meta: L.meta }, [E]: { recs: [], meta: { ...G.project(E).meta, odn: { ver: 2, nap: 16 } } } } });
  try {
    await N.synced(page); const was = await boxes(page), kml = await page.evaluate(() => window.__polecam.xc.kmz()); await G.load(page, kml, 'DEMO OWN.kml'); await G.go(page); assert.equal(await G.asks(page), null); assert.match(await said(page), /^Nothing new/); same(await boxes(page), was);
    /* the ID typed after the file was written: known by its number */
    await K.edit(page, 'DP-A3', () => { const e = document.getElementById('napId'); e.value = 'TYPED-02'; e.dispatchEvent(new Event('input', { bubbles: true })); }); await G.go(page); assert.equal(await G.asks(page), null); assert.match(await said(page), /^Nothing new/); assert.equal((await boxes(page))['TYPED-02'][1], 'DP-A3');
    /* as beta 7.76 wrote it: no number, no word NAP or LCP, in a pin's data */
    const old = kml.replace(/<Data name="(?:box|id|lcp_id|lcp_pole|lcp_at)"><value>[^<]*<\/value><\/Data>/g, ''); assert.notEqual(old, kml); await R.openProject(page, E); await G.load(page, old, 'DEMO OLD.kml'); await G.go(page); const a = await G.asks(page); assert.match(a.text, /^It has 8 NAPs, /); await G.press(page, a.b[0]); await G.press(page, 'Existing: they stand there'); await G.done(page); await N.synced(page);
    const now = await boxes(page); assert.equal(Object.values(now).filter((x) => x[0] === 'NAP').length, 8); assert.deepEqual(now['TYPED-07'].slice(0, 2), ['NAP', 'DP-A6']); assert.match(now['TYPED-07'][2], /^L\d+_N\d\d$/, 'numbered by the route'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
