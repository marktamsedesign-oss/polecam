/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C4): a project's KMZ reference (the As-Plan KMZ loaded in Projects › KMZ) went with a
   share or a backup only when items of it had been picked for the plan, and through the team mailbox only apart from the project. The other
   phone then had no reference, or its own older one: the reference lines on the map and the As-Plan sizes for the BOQ differed.
   Fixed in Beta 7.57 / 2.45.58: the project's Drawing pack carries its reference whenever it has one (a share, the team mailbox, a backup),
   and opening it (Open, Replace, Keep both) keeps it as that project's reference.
   Run: node --test tests/regression/kmz-reference-left-behind-in-share.spec.cjs   (made-up users, names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO SITE REFERENCE';
const KML = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>DEMO AS-PLAN</name>
<Placemark><name>DEMO-P1</name><Point><coordinates>125.6010,7.1046,0</coordinates></Point></Placemark>
<Placemark><name>DEMO-P2</name><Point><coordinates>125.6020,7.1047,0</coordinates></Point></Placemark>
<Placemark><name>DEMO-P3</name><Point><coordinates>125.6030,7.1048,0</coordinates></Point></Placemark>
<Placemark><name>DEMO CABLE</name><LineString><coordinates>125.6010,7.1046,0 125.6020,7.1047,0 125.6030,7.1048,0</coordinates></LineString></Placemark>
</Document></kml>`;
const refs = (page) => page.evaluate(() => window.__polecam.team.mbx.refs());
async function loadRef(page) {
  const f = env.tmp('DEMO_AS_PLAN.kml'); fs.writeFileSync(f, KML);
  await R.closeAll(page); await page.setInputFiles('#refInput', f);
  for (let i = 0; i < 80 && !(await refs(page))[NAME]; i++) await page.waitForTimeout(150);
  await R.settled(page); const r = (await refs(page))[NAME]; assert.ok(r, 'the reference is loaded'); return r;
}

test('Juan loads a KMZ reference and picks nothing of it; Maria, who had the project without it, has it after Replace and in the copy kept beside', { timeout: 300000 }, async () => {
  let mineRef = null;
  const X = await R.shareRound(env, NAME, { editA: async (page) => { mineRef = await loadRef(page); assert.equal((await R.metaOf(page, NAME)).refPick, undefined, 'nothing of it picked for the plan'); } });
  try {
    assert.equal((await refs(X.B.page))[`${NAME} (from Juan)`] !== undefined, true, 'the copy kept beside has one');
    const D = X.file.points[0].drawing;
    assert.ok(D && D.ref && D.ref.geo && D.ref.geo.points.length === 3 && D.ref.geo.lines.length === 1, `the file carries the reference (${JSON.stringify(D && D.ref && D.ref.n)})`);
    assert.equal(D.ref.name, mineRef.name); assert.equal(D.ref.at, mineRef.at);
    const RB = await refs(X.B.page), r1 = RB[NAME], r2 = RB[X.bothName];
    assert.ok(r1, 'Replace: Maria’s copy has the reference'); assert.equal(r1.name, mineRef.name); assert.equal(r1.at, mineRef.at); assert.deepEqual(r1.n, mineRef.n, 'the same pins, lines and areas');
    assert.ok(r2, 'Keep both: the copy has it too'); assert.equal(r2.name, mineRef.name); assert.notEqual(r2.id, r1.id, 'each project its own stored copy');
    assert.deepEqual(X.A.errors, []); assert.deepEqual(X.B.errors, []);
  } finally { await X.close(); }
});

test('the backup and the team mailbox carry it the same way (the project’s Drawing pack: one place for all three)', { timeout: 300000 }, async () => {
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs: R.poles(NAME, 3) } } });
  try {
    const r = await loadRef(A.page);
    const pack = await A.page.evaluate((n) => window.__polecam.drwShare.pack(n), NAME); // (Share, Send through the team mailbox and Back up all make it with drwPack)
    assert.ok(pack && pack.ref && pack.ref.name === r.name && pack.ref.geo.points.length === 3, 'the pack carries the reference with nothing picked');
    const app = R.src('app.js');
    assert.equal((app.match(/await drwPack\(name, null\)/g) || []).length >= 1 && /const D = isAcc\(name\) \? null : await drwPack\(name, U\)/.test(app), true, 'a backup and a share both pack the Drawing with drwPack');
    assert.deepEqual(A.errors, []);
  } finally { await A.ctx.close(); }
});
