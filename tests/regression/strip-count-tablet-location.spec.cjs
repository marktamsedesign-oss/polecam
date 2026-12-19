/* What the user saw (beta 7.64, the owner's five answers of 19 Dec 2026): the number of captures showed only on the phone's round gallery
   button, not on a computer's strip; a tablet held sideways lost the strip's words like a phone; folding the map tools hid My location too;
   a computer still had its own Photos button beside Records › Photos.
   The owner: "count on the computer's strip: yes", "count includes coworkers' records: yes", "tablet in landscape keeps the strip like a
   computer: yes", "My location stays on screen when map tools are folded: yes", "computer drops its separate Photos button: yes".
   Found: 2026-12-19 (the owner's answers). Fixed in: Beta 7.65 / 2.45.66.
   The rule it guards: the strip's Records (#sumRecords) carries the number of captures (#sumRecN: every record of the project, a coworker's
   shared ones too, as the round button's #sumCount; none at 0) and says it (aria-label). A tablet in landscape (body.tabland: not a computer,
   landscape, 600 px high or more) shows the strip with its words, its step and Records as a computer does (no round button, no Next block in
   Records); turned upright it is a phone's again (the round button); a phone on its side stays a phone's. Folded map tools (.mapbtns.shut)
   leave My location (#locateBtn) on screen with the fold button. A computer has no Photos button (#photosBtn stays in the page, never shown).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/strip-count-tablet-location.spec.cjs (or python3 tests/run_all.py --only strip-count-tablet-location). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, open, poles, closeAll, COMPUTER, MARIA } = require('./_app.cjs');

const N = 'DEMO STRIP COUNT';
const recs = poles(N, 3, { tag: 'scnt', first: 9501 }); recs[2].by = MARIA.name; // (CC-9503: a coworker's record, shared)
const PROJECTS = { [N]: { recs, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } } };
const TABLET = { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true }; // (a tablet on its side)

let env;
before(async () => { env = await start(); });
after(async () => { if (env) await env.stop(); });

const look = (pg) => pg.evaluate(() => {
  const $ = (id) => document.getElementById(id), on = (e) => !!e && e.getClientRects().length > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }), b = document.body;
  return { desk: b.classList.contains('deskpane'), tab: b.classList.contains('tabland'), words: on($('sumTitle')), rec: on($('sumRecords')), recN: on($('sumRecN')) ? $('sumRecN').textContent : null,
    recLabel: $('sumRecords').getAttribute('aria-label'), icon: on($('sumIcon')), count: on($('sumCount')) ? $('sumCount').textContent : null, photos: on($('photosBtn')), photosInPage: !!$('photosBtn'),
    fold: on($('mapToolsBtn')), shown: [...document.querySelectorAll('.mapbtns > button')].filter(on).map((x) => x.id) };
});

test('1. a computer: the strip\'s Records carries the number of captures (a coworker\'s record counted too); no Photos button', async () => {
  const D = await open(env, { projects: PROJECTS, project: N, dev: { ...COMPUTER, viewport: { width: 1280, height: 800 } } });
  try {
    const pg = D.page; await pg.click('#captureBtn'); await pg.waitForTimeout(500);
    const s = await look(pg);
    assert.equal(s.desk, true); assert.equal(s.tab, false);
    assert.equal(s.rec, true, 'Records on the strip'); assert.equal(s.recN, '3', 'three captures: two of mine, one a coworker\'s');
    assert.equal(s.recLabel, 'Open the records of this project: 3 captured');
    assert.equal(s.photos, false, 'no Photos button on a computer'); assert.equal(s.photosInPage, true, 'kept in the page');
    await pg.click('#sumRecords'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.click('#listViewPhotos'); await pg.waitForTimeout(300);
    assert.equal(await pg.evaluate(() => document.getElementById('list').dataset.view), 'photos', 'Records › Photos instead');
    await pg.click('#listViewList'); await closeAll(pg);
    assert.deepEqual(D.errors, [], 'no page errors');
  } finally { await D.ctx.close(); }
});

test('2. a tablet on its side keeps the strip as a computer (its words, Records with the count, no round button); upright, a phone\'s again', async () => {
  const D = await open(env, { projects: PROJECTS, project: N, dev: TABLET });
  try {
    const pg = D.page; let s = await look(pg);
    assert.equal(s.desk, false, 'not a computer'); assert.equal(s.tab, true, 'a tablet on its side');
    assert.equal(s.words, true, 'the strip\'s words'); assert.equal(s.rec, true, 'Records on the strip'); assert.equal(s.recN, '3', 'with the count');
    assert.equal(s.icon, false, 'no round gallery button'); assert.equal(s.fold, true, 'the map tools fold as on a phone');
    await pg.click('#sumRecords'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
    assert.equal(await pg.evaluate(() => { const L = document.getElementById('listNext'); return L.getClientRects().length > 0; }), false, 'no Next block in Records (the strip shows the step)');
    await closeAll(pg);
    await pg.setViewportSize({ width: 820, height: 1180 }); await pg.waitForTimeout(500);
    s = await look(pg); assert.equal(s.tab, false, 'upright: not tabland'); assert.equal(s.icon, true, 'the round button'); assert.equal(s.count, '3'); assert.equal(s.words, false, 'no words over the map');
    await pg.setViewportSize({ width: 1180, height: 820 }); await pg.waitForTimeout(500);
    s = await look(pg); assert.equal(s.tab, true, 'on its side again'); assert.equal(s.words, true);
    assert.deepEqual(D.errors, [], 'no page errors');
  } finally { await D.ctx.close(); }
});

test('3. a phone on its side stays a phone\'s (the round button); folded map tools leave My location on screen', async () => {
  const D = await open(env, { projects: PROJECTS, project: N });
  try {
    const pg = D.page; let s = await look(pg);
    assert.equal(s.tab, false); assert.equal(s.icon, true); assert.equal(s.count, '3');
    await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
    s = await look(pg); assert.deepEqual(s.shown, ['locateBtn', 'mapToolsBtn'], 'folded: My location and the fold button');
    await pg.setViewportSize({ width: 844, height: 390 }); await pg.waitForTimeout(500);
    s = await look(pg); assert.equal(s.tab, false, 'a phone on its side: not tabland'); assert.equal(s.icon, true, 'the round button');
    assert.deepEqual(s.shown, ['locateBtn', 'mapToolsBtn'], 'still folded with My location');
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
    assert.deepEqual(D.errors, [], 'no page errors');
  } finally { await D.ctx.close(); }
});
