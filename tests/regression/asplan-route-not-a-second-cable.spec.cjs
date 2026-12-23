/* REGRESSION TEST. What the owner saw (with a picture and the project's file): "i did a new task of asbuilt from asplan, the plan as 2 cables passing thru a
   pole during as plan, when i moved the poles pins". The As-Built had one cable there and its data was right: the second, dashed line was the As-Plan it was
   started from (its KMZ reference since 7.62), drawn in nearly the colour of a cable, under it until the pole was moved.
   Found: 2026-12-23. Fixed in: Beta 7.68 / 2.45.69.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up. Run: node --test tests/regression/asplan-route-not-a-second-cable.spec.cjs
   What it guards: with a pole of such an As-Built moved, no line is drawn through the pole's old place, only the cable through its new one; the As-Plan is
   still kept and compared (the reference and its elements); the Reference button shows it thin, grey and dotted with no pole numbers, and hides it again;
   an As-Built made before 7.68 (its As-Plan drawn) is put right once when the app opens, and a choice made after that is kept; a KMZ loaded by hand is
   drawn as before. Browser test (Playwright), local server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');
let env; before(async () => { env = await P.start(); }); after(async () => { if (env) await env.stop(); });

const data = () => { const d = P.proj('A', 'As-plan'), recs = P.poles(d.name, 5, { tag: 'aspln' }); return { [d.name]: { recs, meta: { ...d.meta, links: require('./_app.cjs').row(recs, 'F48') } } }; };
const up = async (page) => { await page.waitForFunction(() => window.__gesaaUp && window.__polecam.points.length > 0); await page.waitForTimeout(1000); };
/** Every line on the map that passes a place (0.5 m), with its look; and the dots there. */
const linesAt = (page, at) => page.evaluate(([la, lo]) => { const o = { lines: [], dots: 0 }, near = (c) => Math.hypot(c.lat - la, c.lng - lo) < 0.000005;
  window.__polecam.map.eachLayer((l) => { if (l instanceof L.CircleMarker) { if (near(l.getLatLng()) && l.options.pane === 'refPane') o.dots++; } else if (l instanceof L.Polyline && l.getLatLngs().flat(3).some(near)) o.lines.push([l.options.color, l.options.dashArray || '', l.options.weight, l.options.pane || '']); }); return o; }, at);
const button = async (page) => { await page.evaluate(() => document.getElementById('rmRef').click()); await page.waitForTimeout(500); };
const labels = (page) => page.evaluate(() => [...document.querySelectorAll('#map .leaflet-tooltip')].filter((x) => /ref/i.test(x.className)).length);
/** The As-Built made from the As-Plan with Add a task, then its third pole moved: { ab, old, now }. */
async function moved(page) {
  await page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  await P.rightClick(page, P.fname('A')); await P.pick(page, 'Add a task…'); await page.click('#addTaskTiles button:has-text("As-Built")'); await page.waitForTimeout(250);
  await page.evaluate(() => { const c = document.querySelector('#addTaskFrom button'); if (c && c.getAttribute('aria-pressed') !== 'true') c.click(); }); await page.click('#addTaskGo');
  await page.waitForFunction((n) => window.__polecam.S.project !== n && window.__polecam.points.some((x) => x.project === window.__polecam.S.project), P.NAME.AP); await page.waitForTimeout(800); await P.closeAll(page);
  const r = await page.evaluate(() => { const V = window.__polecam, p = V.points.find((x) => x.project === V.S.project && x.poleId === 'CC-9103'), old = [p.lat, p.lon]; V.map.setView(old, 19, { animate: false }); p.lat += 0.0001; p.lon += 0.00005; p.adjusted = true; V.renderPoles(); V.persist(); return { ab: V.S.project, old, now: [p.lat, p.lon], id: p.id }; });
  await page.waitForTimeout(800); return r;
}

test('an As-Built started from its As-Plan, a pole moved: one cable, through the new place only; the As-Plan kept; the Reference button shows it in thin grey dots', async () => {
  const { ctx, page, errors } = await env.open({ dev: P.COMPUTER, projects: data(), settings: { pane: { open: true, show: {} } } });
  const m = await moved(page);
  assert.deepEqual(await linesAt(page, m.old), { lines: [], dots: 0 }, 'nothing drawn at the pole\'s old place');
  assert.ok((await linesAt(page, m.now)).lines.length >= 1, 'the cable at its new place');
  const ref = await page.evaluate((n) => { const S = window.__polecam.S; return [S.refs[n].name, S.refs[n].n.plan, S.refHidden[n]]; }, m.ab); assert.deepEqual(ref, [`${P.NAME.AP} (As-Plan)`, 5, true], 'the As-Plan is kept for the BOQ');
  await button(page); const on = await linesAt(page, m.old);
  assert.ok(on.lines.length >= 1 && on.dots === 1, JSON.stringify(on)); for (const l of on.lines) assert.deepEqual(l, ['#6c757d', '2 6', 2, 'refPane'], 'thin, grey, dotted: never as a cable'); assert.equal(await labels(page), 0, 'no pole numbers of the old plan');
  await button(page); assert.deepEqual(await linesAt(page, m.old), { lines: [], dots: 0 }, 'pressed again: gone');
  assert.deepEqual(errors, []); await ctx.close();
});

test('made before 7.68, its As-Plan drawn: put right once as the app opens; shown again by the user, it stays shown; a KMZ loaded by hand is drawn as before', async () => {
  const { ctx, page, errors } = await env.open({ dev: P.COMPUTER, projects: data(), settings: { pane: { open: true, show: {} } } });
  const m = await moved(page), hidden = () => page.evaluate((n) => !!window.__polecam.S.refHidden[n], m.ab);
  await page.evaluate((n) => { const S = window.__polecam.S; S.refHidden[n] = false; delete S.refAspHid; window.__polecam.persist(); }, m.ab); await page.reload(); await up(page);
  assert.equal(await hidden(), true, 'as 7.67 left it: not drawn from now on');
  await page.evaluate((a) => window.__polecam.map.setView(a, 19, { animate: false }), m.old); await page.waitForTimeout(500); assert.deepEqual((await linesAt(page, m.old)).lines.filter((l) => l[3] === 'refPane'), [], 'no line of the As-Plan'); // (the pole is back at its place: it was moved for this test, not saved)
  await button(page); assert.equal(await hidden(), false); await page.reload(); await up(page); assert.equal(await hidden(), false, 'the user\'s own choice is kept');
  const kml = '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>by hand</name><Placemark><name>way</name><LineString><coordinates>' + [[125.6, 7.1], [m.old[1], m.old[0]], [125.61, 7.11]].map((c) => `${c[0]},${c[1]},0`).join(' ') + '</coordinates></LineString></Placemark></Document></kml>';
  await page.setInputFiles('#refInput', { name: 'by hand.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(kml) }); await page.waitForTimeout(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('dialog[open] button')].find((x) => /replace|load|use/i.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(1200); await P.closeAll(page);
  const h = await linesAt(page, m.old); assert.equal(await page.evaluate((n) => window.__polecam.S.refs[n].name, m.ab), 'by hand.kml'); assert.ok(h.lines.some((l) => l[1] === '8 6' && l[0] !== '#6c757d'), `as before: ${JSON.stringify(h)}`);
  assert.deepEqual(errors, []); await ctx.close();
});
