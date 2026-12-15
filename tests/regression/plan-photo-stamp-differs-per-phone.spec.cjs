/* REGRESSION TEST. Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   What the user saw (the app scan of 2026-12-14, item C8): the photos on the plan get the geotag band only with Export › Stamp on AND “Same stamp
   on the plan’s photos” on. The second travelled with the project's Plan style; the first was each phone's own setting. One project then printed
   its photos with the band on the sender's phone and without it on a teammate's.
   Fixed in Beta 7.57 / 2.45.58: Stamp is part of the Plan style that travels with a project (LOOK_EXP), used while that project is open. A Plan
   style from an older app has none: the phone's own stays, as before.
   Run: node --test tests/regression/plan-photo-stamp-differs-per-phone.spec.cjs   (made-up users, names and places) */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const R = require('./_app.cjs');

let env;
before(async () => { env = await R.start(); });
after(async () => { if (env) await env.stop(); });

const NAME = 'DEMO PHOTO STAMP', OWN = 'DEMO MARIA OWN';
const geo = (page) => page.evaluate(() => window.__polecam.shareOpen.geo());
const openProject = R.openProject;

test('Stamp is part of the Plan style that travels', () => {
  const LOOK_EXP = R.listOf(R.src('app.js'), 'LOOK_EXP');
  assert.ok(LOOK_EXP.includes('stamp'), 'stamp is in LOOK_EXP'); assert.ok(LOOK_EXP.includes('stampOnPlan')); assert.ok(LOOK_EXP.includes('stampFields'));
});

test('Juan prints the plan’s photos with the geotag band; Maria, whose own Stamp is off, prints his project the same way, and her own project her way', { timeout: 300000 }, async () => {
  const recs = R.poles(NAME, 4), own = R.poles(OWN, 2, { tag: 'rg26own', first: 9901, by: R.MARIA.name });
  const A = await env.open({ dev: R.COMPUTER, user: R.JUAN, projects: { [NAME]: { recs } }, exp: { stamp: true, stampOnPlan: true } });
  const B = await env.open({ dev: R.PHONE, user: R.MARIA, projects: { [OWN]: { recs: own }, [NAME]: { recs } }, project: OWN, exp: { stamp: false, stampOnPlan: true } });
  try {
    assert.equal(await geo(A.page), true, 'Juan: the band'); assert.equal(await geo(B.page), false, 'Maria, her own project: none (her Stamp is off)');
    const f = await R.share(env, A.page, NAME, 'stamp.zip'), F = R.fileRead(f), look = F.points[0].meta.look || (F.points[0].drawing.stores || {}).look;
    assert.ok(look && look.exp, 'the file carries Juan’s Plan style'); assert.equal(look.exp.stamp, true, 'with Stamp'); assert.equal(look.exp.stampOnPlan, true);
    await R.openWith(B.page, f, 'Replace'); await openProject(B.page, NAME);
    assert.equal(await geo(B.page), true, 'Juan’s project on Maria’s phone: the band, as on Juan’s');
    await openProject(B.page, OWN);
    assert.equal(await geo(B.page), false, 'her own project again: her own setting is back'); assert.equal(await B.page.evaluate(() => window.__polecam.S.exp.stamp), false);
    // a Plan style from an app before 7.57 has no Stamp in it: the phone's own stays
    const old = R.fileWith(env, f, 'stamp-old.zip', null, (m) => { if (m.meta.look) delete m.meta.look.exp.stamp; if (m.drawing && m.drawing.stores && m.drawing.stores.look) delete m.drawing.stores.look.exp.stamp; });
    await R.openWith(B.page, old, 'Replace'); await openProject(B.page, NAME);
    assert.equal(await geo(B.page), false, 'an older file: Maria’s own Stamp (off) decides, as before');
    assert.deepEqual(A.errors, []); assert.deepEqual(B.errors, []);
  } finally { await A.ctx.close(); await B.ctx.close(); }
});
