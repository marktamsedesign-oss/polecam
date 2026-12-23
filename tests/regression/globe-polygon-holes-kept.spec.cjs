/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a polygon of a KMZ with holes (a lot with a building left out, an area round a pond: KML's innerBoundaryIs) came into
   the Globe whole: the holes were filled in, a click in a hole opened the polygon's balloon, its area counted the holes, and Export KMZ
   wrote it back without them. Only the outer boundary was read.
   Its holes are now read (each innerBoundaryIs ring), kept, drawn empty (filled even-odd), not clicked through, taken off its area, kept by
   copy and paste and after a reload, and written back on export.
   The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 8).
   Run: node --test tests/regression/globe-polygon-holes-kept.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const r7 = (v) => +v.toFixed(7), ring = (lat0, lon0, d) => [[lat0, lon0], [lat0, r7(lon0 + d)], [r7(lat0 + d), r7(lon0 + d)], [r7(lat0 + d), lon0]]; // (to 7 decimals, as a KMZ writes them)
const kmlRing = (r) => [...r, r[0]].map((p) => `${p[1]},${p[0]},0`).join(' ');
const OUT = ring(7.1000, 125.6000, 0.0030), H1 = ring(7.1005, 125.6005, 0.0008), H2 = ring(7.1018, 125.6018, 0.0006);
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO HOLES</name>
<Placemark><name>DEMO LOT 7</name><Style><PolyStyle><color>ff2f9e44</color></PolyStyle></Style><Polygon><outerBoundaryIs><LinearRing><coordinates>${kmlRing(OUT)}</coordinates></LinearRing></outerBoundaryIs>
<innerBoundaryIs><LinearRing><coordinates>${kmlRing(H1)}</coordinates></LinearRing></innerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>${kmlRing(H2)}</coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>
</Document></kml>`;
/** On the map: the Globe's canvas at a place (how solid it is drawn there, 0 to 255), and what a click there gives. */
const at = (page, lat, lon) => page.evaluate(([la, lo]) => { const g = window.__polecam.globe, m = window.__polecam.map, cp = m.latLngToContainerPoint([la, lo]), lp = m.containerPointToLayerPoint(cp), cv = g.CV, k = cv.el.width / cv.w;
  const px = cv.g.getImageData(Math.round((lp.x - cv.min.x) * k), Math.round((lp.y - cv.min.y) * k), 1, 1).data; return { a: px[3], hit: g.hit(cp.x, cp.y) }; }, [lat, lon]);

test('a polygon with two holes: read, drawn with its holes empty, a click in a hole goes through, its area without them; kept after a reload, by copy and paste, and written back on export', async () => {
  const { ctx, page, errors } = await T.open();
  await page.click('#ggBtn'); await T.give(page, 'DEMO holes.kml', KML, 'application/vnd.google-earth.kml+xml'); await T.importNow(page);
  let it = (await T.G(page)).find((x) => x.name === 'DEMO LOT 7');
  assert.deepEqual(it.pts, OUT); assert.deepEqual(it.holes, [H1, H2], 'both holes, each as it was written');
  // on the map: filled round the holes, empty in them; a click in a hole is not on the polygon
  await T.view(page, 7.1015, 125.6015, 17); await page.waitForTimeout(400);
  const fill = await at(page, 7.1002, 125.6002), hole1 = await at(page, 7.1009, 125.6009), hole2 = await at(page, 7.1021, 125.6021);
  assert.ok(fill.a > 40, `filled where there is no hole (${fill.a})`); assert.equal(fill.hit, it.id);
  assert.equal(hole1.a, 0, 'the first hole is empty'); assert.equal(hole2.a, 0, 'the second hole is empty');
  assert.equal(hole1.hit, null, 'a click in a hole is not on the polygon'); assert.equal(hole2.hit, null);
  assert.equal((await at(page, 7.1005, 125.6009)).hit, it.id, 'on a hole\'s edge it is');
  // its area: the holes taken off
  const area = T.GC.fmtArea(T.GC.areaLL(OUT, [H1, H2])), whole = T.GC.fmtArea(T.GC.areaLL(OUT)); assert.notEqual(area, whole);
  await T.clickItem(page, 'DEMO LOT 7'); assert.match((await T.ball(page)) ? await page.textContent('.leaflet-popup.gg-pop .k') : '', new RegExp(`Area ${area.replace('.', '\\.')} ·`));
  // kept after a reload
  await page.reload(); await T.boot(page); it = (await T.G(page)).find((x) => x.name === 'DEMO LOT 7'); assert.deepEqual(it.holes, [H1, H2]);
  // copy and paste: the copy has the holes
  await page.click('#ggBtn'); await T.rowMenu(page, 'DEMO LOT 7'); await T.pick(page, 'Copy'); await T.rowMenu(page, 'DEMO HOLES'); await T.pick(page, 'Paste');
  const two = (await T.G(page)).filter((x) => x.name === 'DEMO LOT 7'); assert.equal(two.length, 2); assert.deepEqual(two[1].holes, [H1, H2]);
  // written back on export, read back the same
  await page.click('#ggBar [data-g="kmz"]'); await T.until(page, () => !document.getElementById('ggKmz').hidden);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); const z = await T.readKmz(new Uint8Array(fs.readFileSync(await dl.path())));
  assert.equal((z.kml.match(/<innerBoundaryIs>/g) || []).length, 4, 'two holes for each of the two polygons');
  const back = z.read.items.filter((x) => x.type === 'poly'); assert.equal(back.length, 2); for (const b of back) { assert.deepEqual(b.pts, OUT); assert.deepEqual(b.holes, [H1, H2]); }
  assert.deepEqual(errors, []); await ctx.close();
});
