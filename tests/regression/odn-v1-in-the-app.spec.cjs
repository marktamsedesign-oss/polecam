/* What the owner asked (24 Dec 2026, with a Version 1 plan, KMZ and splicing details as references): "using this samples, can you create a sample that this app compatible?" and
   "i do not see any Network type selection, version and nap size? please check". A project on ODN Version 1, from New project to its papers:
   - Version 1 is chosen in New project; a new NAP box then starts with two 1:8s (beta 7.77: every box has 16 ports; 2 × 1:8, 1 × 1:16, or 1 × 1:8 with 8 active); the 6C drop cable is not offered in Route any more;
   - a Version 1 KMZ (S1, S1B1, CLOSURE and BTS pins) is taken in; the network page, the splicing page (its rules too), the BOQ and the KMZ follow Version 1;
   - what was chosen on Version 2 stays when the version is changed there and back.
   Found: 2026-12-24. Fixed in: Beta 7.73 / 2.45.74.
   Changed on purpose in beta 7.75: the owner: "there is no 6C fiber right now. 12C light cable is the smallest as of now". A leg's cable is 12C; its ODF ports stay six.
   Changed on purpose in beta 7.83, the owner (29 Dec 2026): a NAP 1x16 is one 1:16 in Version 1 too, so that is what a new box starts with; the network of the second test is one set on two 1:8s, and says so.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, number and place is made up. */
'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const R = require('./_app.cjs'), N = require('./_odn.cjs'), V = require('./_odnv1.cjs'), W = require('./_odntown.cjs'), Q = require('./_odnpage.cjs');
let env; before(async () => { env = await R.start(); }); after(async () => { if (env) await env.stop(); });
/** Is the 6C drop cable among Route's cables? */
const six = async (page) => { await R.closeAll(page); if (!await page.evaluate(() => document.body.classList.contains('routing'))) await page.evaluate(() => document.getElementById('routeBtn').click()); await page.waitForTimeout(500); const o = await page.evaluate(() => [...document.querySelectorAll('#rbCable option')].map((x) => x.value)); assert.ok(o.length > 5, 'Route\'s cables'); return o.includes('L6'); };

for (const [dn, dev] of [['computer', R.COMPUTER], ['phone', R.PHONE]]) test(`${dn}: Version 1 chosen in New project; its NAP sizes by their ports; there and back keeps each version's own rules`, async () => {
  const { page, errors, ctx } = await env.open({ dev, user: R.JUAN });
  try {
    const seen = await N.newProject(page, { name: 'DEMO V1 NEW', net: 'odn', see: async (p) => { await p.click('#npOdnVer [data-v="1"]'); await p.waitForTimeout(150); return { ver: await N.chips(p, 'npOdnVer'), nap: await N.chips(p, 'npOdnNap'), tall: await p.evaluate(() => [...document.querySelectorAll('#npOdnRows button')].every((b) => !b.getClientRects().length || b.getBoundingClientRect().height >= 43.5)) }; } });
    assert.deepEqual(seen, { ver: ['Version 2', 'Version 1*'], nap: ['1 × 1:16*', '2 × 1:8', '1 × 1:8'], tall: true }); const m = await R.metaOf(page, 'DEMO V1 NEW'); assert.equal(m.net, 'odn'); assert.equal(m.odn.ver, 1); assert.equal(m.odn.nap, 16);
    await N.openDetails(page); assert.deepEqual(await N.chips(page, 'curOdnVer'), ['Version 2', 'Version 1*']); assert.deepEqual(await N.chips(page, 'curOdnNap'), ['1 × 1:16*', '2 × 1:8', '1 × 1:8']); await page.click('#curOdnVer [data-v="2"]'); await page.waitForTimeout(300); assert.deepEqual(await N.chips(page, 'curOdnNap'), ['1 × 1:16*', '2 × 1:8', '1 × 1:8']); await page.click('#curOdnVer [data-v="1"]'); await page.waitForTimeout(300); assert.equal((await R.metaOf(page, 'DEMO V1 NEW')).odn.ver, 1);
    await N.openStyle(page); await page.evaluate(() => { document.getElementById('stOdn').open = true; }); assert.match(await page.textContent('#stOdn .secsum'), /Version 1 · NAP 1 × 1:16/); assert.equal(await page.isVisible('#psOdnBlkRow'), false, 'the NAP block of Version 2: not offered on Version 1'); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a Version 1 project: its network page, its splicing page with its own rules, its BOQ and its KMZ', async () => {
  const P = 'DEMO V1 NET', L = V.toApp(P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: L.recs, meta: L.meta } } });
  try {
    await N.synced(page); await page.evaluate(() => window.__polecam.odn.open()); await page.waitForSelector('#odnNetB .odnleg'); const t = await page.textContent('#odnNetB'); assert.match(t, /SUB-FEEDER 1 · 12C/); assert.match(t, /Leg 1 · ODF fibers F1 to F6/); assert.match(t, /L901_N01 · 2 × 1:8 · at DP-A2/); assert.match(t, /L904_N02 · 1:8/); assert.match(t, /on SUB-FEEDER 1 BRANCH 1/); assert.match(t, /one for every 2 NAPs/); assert.equal(/1:16/.test(t), false);
    let fr = await Q.openSplicing(page); const B = await fr.evaluate(() => { const b = window.AskPage.compute(); return { lcps: b.T.lcps.map((l) => `${l.id} F${l.f}`), bad: b.issues.filter((x) => x.bad).map((x) => x.t) }; }); assert.deepEqual(B, { lcps: ['L901 F2', 'L902 F3', 'L903 F4', 'L904 F5', 'L906 F2'], bad: [] });
    for (const v of ['sld', 'det']) { await fr.click(`[data-view="${v}"]`); await fr.waitForSelector('.osh svg'); assert.ok(await fr.evaluate(() => window.AskPage.state.sheets[window.AskPage.state.view].length > 0)); }
    /* (beta 7.75) the single line has each pole's number, the plan's own */
    const num = await page.evaluate(() => { const N = window.__polecam.poleNums(); return Object.fromEntries(window.__polecam.splice.data().records.map((r) => [r.poleId, N[r.id]])); }), said = await fr.evaluate(() => window.AskPage.state.sheets.sld.flatMap((s) => s.prims.filter((p) => p.k === 'tx').map((p) => p.s)).filter((w) => /^\(\d+\) - /.test(w))); assert.ok(said.length >= 9, `${said.length} poles`); assert.ok(said.includes(`(${num['DP-A2']}) - DP-A2`) && said.includes(`(${num['DP-C2']}) - DP-C2`), said.join(', '));
    const rows = await fr.evaluate(() => { document.getElementById('rulesBtn').click(); const o = document.getElementById('ovl'); return o && !o.hidden ? o.textContent : ''; }); assert.match(rows, /N02/); assert.match(rows, /1:8/); assert.equal(/1:16/.test(rows), false, 'its rules are Version 1\'s'); await fr.evaluate(() => { while (window.AskPage.back()); }); await R.closeAll(page);
    const q = JSON.stringify(await page.evaluate(() => window.__polecam.boqRows())); assert.match(q, /16 ports \(2 × 1:8\)/); assert.match(q, /16 ports \(1 × 1:8, 8 active\)/); assert.match(q, /NAP 2 × 1:8, 16 each/);
    const F = [...(await page.evaluate(() => window.__polecam.xc.kmz())).matchAll(/<Folder><name>([^<]*)</g)].map((m) => m[1]); assert.deepEqual(F.slice(0, 5), ['MAIN 1', 'SUB-FEEDER 1 *8', 'NAP', 'LCP', 'CABLE']);
    /* the 6C drop cable: on no version */
    assert.equal(await six(page), false); await N.openDetails(page); await page.click('#curOdnVer [data-v="2"]'); await page.waitForTimeout(400); assert.equal(await six(page), false); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('a Version 1 KMZ taken into an empty project: the BTS is the site, the closures stand on their poles, S1 and S1B1 are 12C; one Undo', async () => {
  const I = W.town({ nx: 2, ny: 2 }); I.records.push(W.rec('x1', 195, 165), W.rec('x2', 235, 165)); const at = (id) => { const p = W.pole(I, id); return [p.lat, p.lon]; }, S = (s, a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`s${s}_${a + i}`)), M = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => at(`m${a + i}`)), c = (q) => `${q[1]},${q[0]},0`;
  const pin = (n, id) => `<Placemark><name>${n}</name><Point><coordinates>${c(at(id))}</coordinates></Point></Placemark>`, line = (n, L) => `<Placemark><name>${n}</name><LineString><coordinates>${L.map(c).join(' ')}</coordinates></LineString></Placemark>`, area = (n, id) => { const p = W.pole(I, id); return `<Placemark><name>${n}</name><Polygon><outerBoundaryIs><LinearRing><coordinates>${[[-9, -9], [9, -9], [9, 9], [-9, 9], [-9, -9]].map(([x, y]) => c(W.ll(p.x + x, p.y + y))).join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`; }, fold = (n, L) => `<Folder><name>${n}</name>${L.join('')}</Folder>`;
  const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO V1</name>${pin('DEMO123_BTS', 'olt')}${fold('MAIN 1', [line('MAIN FEEDER 1', [at('olt'), ...M(1, 8)]), pin('CLOSURE 1', 'm4'), pin('CLOSURE 2', 'm8'), fold('SUB-FEEDER 1 *4', [fold('NAP BOUNDARY', [area('L001_N01', 's1_1')]), fold('NAP', [pin('L901_N01', 's1_1'), pin('L901_N02', 's1_3'), pin('L902_N01', 'x1'), pin('L902_N02', 'x2')]), fold('LCP', [pin('L901', 's1_1'), pin('L902', 'x1')]), fold('CABLE', [line('S1', [at('m4'), ...S(1, 1, 7)]), line('S1B1', [at('s1_4'), at('x1'), at('x2')])])]), fold('SUB-FEEDER 2 *2', [fold('NAP', [pin('L906_N01', 's2_1'), pin('L906_N02', 's2_3')]), fold('LCP', [pin('L906', 's2_1')]), fold('CABLE', [line('S2', [at('m8'), ...S(2, 1, 3)])])])])}</Document></kml>`;
  const P = 'DEMO V1 TAKE', e0 = W.toApp({ ...I, records: [] }, P), { page, errors, ctx } = await env.open({ dev: R.COMPUTER, user: R.JUAN, project: P, projects: { [P]: { recs: [], meta: { ...e0.meta, odn: { ver: 1, nap: 16 } } } } });
  const press = async (t) => { await page.waitForSelector('#askBox:not([hidden])'); await page.locator('#askBox .row button', { hasText: t }).first().click(); await page.waitForTimeout(300); };
  try {
    await page.setInputFiles('#refInput', { name: 'DEMO.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(KML) }); await page.waitForTimeout(1500); await R.closeAll(page); await page.evaluate(() => window.__polecam.odn.open()); await page.click('[data-odl="kmz"]'); await page.waitForSelector('#askBox:not([hidden])'); assert.match(await page.textContent('#askText'), /6 NAPs, 3 LCPs, the OLT, 2 closures, 4 cables/);
    await press('New poles there'); await press('Proposed'); await page.waitForSelector('#cloBar [data-clo="odlundo"]', { timeout: 15000 }); await page.waitForTimeout(500);
    const X = await page.evaluate(() => { const p = window.__polecam, T = p.odn.tree(); return { notes: T.notes.map((n) => n.t), cables: T.cables.map((x) => `${x.name} ${x.cores}C`), naps: T.naps.map((z) => [z.typed, z.id]), clos: p.points.filter((q) => q.closure).length, areas: p.odn.areas().map((a) => [a.k, a.name, a.nap === T.naps[0].key]), cab: p.fibers().map((f) => f.cab).sort() }; });
    assert.deepEqual(X.notes, ['Cables are spliced at P-0016 and it has no closure: add one (its largest cable is 12C).'], '(Beta 7.76, changed on purpose, data links 24 and 29) the reference has its two closures; S1B1 leaves S1 at a pole with none: said');  assert.deepEqual(X.cables, ['MAIN FEEDER 1 72C', 'SUB-FEEDER 1 12C', 'SUB-FEEDER 1 BRANCH 1 12C', 'SUB-FEEDER 2 12C']); assert.ok(X.naps.every(([a, b]) => a === b) && X.naps.length === 6, JSON.stringify(X.naps)); assert.equal(X.clos, 2); assert.deepEqual(X.areas, [['nap', 'L001_N01', true]]); assert.equal(X.cab.filter((k) => k === 'L12').length, 3);
    await page.click('#cloBar [data-clo="odlundo"]'); await page.waitForFunction(() => window.__polecam.points.length === 0 && !window.__polecam.fibers().length, null, { timeout: 10000 }); assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});
