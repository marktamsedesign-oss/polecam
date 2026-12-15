/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C12): with a KMZ reference whose file name was over 120 characters, the items picked from it
   for the plan were not on a teammate's plan. Projects › KMZ kept the name whole, where it travelled it was cut to 120 characters, so the pick
   (the reference's name and time) no longer matched on the other phone.
   Fixed in Beta 7.57 / 2.45.58: the name is cut to 120 characters when the KMZ is loaded too, a pick is matched by the name as far as 120
   characters, and the names and picks kept before are brought in line once at the start.
   Run: node --test tests/regression/kmz-reference-long-name-loses-picks.spec.cjs   (made-up users, names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO SITE LONG REFERENCE';
const LONG = `DEMO_AS_PLAN_${'NORTH_DISTRICT_FEEDER_'.repeat(7)}FINAL`; // 13 + 154 + 5 = 172 characters
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO AS-PLAN</name>
<Placemark><name>DEMO-P1</name><Point><coordinates>125.6010,7.1046,0</coordinates></Point></Placemark>
<Placemark><name>DEMO-P2</name><Point><coordinates>125.6020,7.1047,0</coordinates></Point></Placemark>
<Placemark><name>DEMO CABLE</name><LineString><coordinates>125.6010,7.1046,0 125.6020,7.1047,0</coordinates></LineString></Placemark>
</Document></kml>`;
const refs = (page) => page.evaluate(() => window.__polecam.team.mbx.refs());
const pickOf = (page, n) => page.evaluate((x) => window.__polecam.shareOpen.refPick(x), n);

test('Juan’s reference has a 172-character file name and all of it is picked for the plan; on Maria’s phone the pick holds after Replace and Keep both', { timeout: 300000 }, async () => {
  assert.ok(`${LONG}.kml`.length > 170);
  const X = await R.shareRound(env, NAME, { editA: async (page) => {
    const f = env.tmp(`${LONG}.kml`); fs.writeFileSync(f, KML);
    await R.closeAll(page); await page.setInputFiles('#refInput', f);
    for (let i = 0; i < 80 && !(await refs(page))[NAME]; i++) await page.waitForTimeout(150);
    await R.settled(page); const r = (await refs(page))[NAME]; assert.ok(r, 'loaded');
    assert.equal(r.name.length, 120, 'the name is cut to 120 characters when it is loaded'); assert.equal(r.name, `${LONG}.kml`.slice(0, 120));
    await R.metaEdit(page, NAME, { refPick: { ref: `${r.name}|${r.at}`, all: true } }); // (as Plan items › All does: refPickSet)
    assert.ok(await pickOf(page, NAME), 'Juan’s plan draws the picked items');
  } });
  try {
    assert.ok(await pickOf(X.B.page, NAME), 'Replace: Maria’s plan draws them too');
    assert.ok(await pickOf(X.B.page, X.bothName), 'Keep both: and the copy kept beside');
    assert.deepEqual(X.A.errors, []); assert.deepEqual(X.B.errors, []);
  } finally { await X.close(); }
});

test('kept before beta 7.57: a reference with the whole long name and its pick, and a pick with the whole name over a reference cut where it came: both picks hold', { timeout: 300000 }, async () => {
  const N2 = `${NAME} 2`, at = '2026-11-02T08:00:00.000Z', full = `${LONG}.kml`;
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: {
    [NAME]: { recs: R.poles(NAME, 2), meta: { mode: 'survey', purpose: 'As-plan', refPick: { ref: `${full}|${at}`, all: true } } },
    [N2]: { recs: R.poles(N2, 2, { tag: 'rg26two' }), meta: { mode: 'survey', purpose: 'As-plan', refPick: { ref: `${full}|${at}`, k: ['p0'] } } } },
    settings: { refs: { [NAME]: { id: 'demoref1', name: full, at, n: { pins: 2, lines: 1, areas: 0 } }, [N2]: { id: 'demoref2', name: full.slice(0, 120), at, n: { pins: 2, lines: 1, areas: 0 } } } } });
  try {
    const r = await refs(A.page);
    assert.equal(r[NAME].name, full.slice(0, 120), 'the whole name kept before is cut once at the start');
    assert.ok(await pickOf(A.page, NAME), 'its pick holds');
    assert.ok(await pickOf(A.page, N2), 'a pick with the whole name over a reference that came cut holds');
    assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
});
