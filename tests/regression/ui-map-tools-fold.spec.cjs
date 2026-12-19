/* What the user saw: on a phone up to eight round map buttons stood in a column over the right side of the map all the time, and Records was a
   word on the strip.
   Found: 2026-12-17 (third interface demo). Fixed in: Beta 7.64 / 2.45.65.
   The rule it guards: on a phone or a tablet (no body.deskpane) one navy button at the foot of the map buttons (#mapToolsBtn, the last of
   ".mapbtns > button") folds every map button but itself (.mapbtns.shut) and brings them back, in the same order ((beta 7.65, changed on
   purpose: the owner's answer "My location stays on screen when map tools are folded: yes") My location (#locateBtn) stays when folded); it says which by
   aria-expanded (aria-controls: the column) and its label. The tools start open and the phone remembers (S.mapTools). Folding closes the
   Reference KMZ menu. Route editing shows the column open and folds it back after. The existing-cable bar moves and hides the column as
   before. The round gallery button (#sumIcon) is the lowest on the right; #photosBtn never shows on a phone. A computer has every map button
   and no fold ((beta 7.65, changed on purpose: "computer drops its separate Photos button: yes") but #photosBtn: Records › Photos instead).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/ui-map-tools-fold.spec.cjs (or python3 tests/run_all.py --only ui-map-tools-fold). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, open, openProject, closeAll, COMPUTER, T0 } = require('./_app.cjs');

const N = 'DEMO TOOLS PLAN', LA0 = 7.10465, LO0 = 125.6010, DD = 0.00036;
const sv = (id, el, poleId, k, extra) => ({ id, project: N, element: el, poleId, poleType: el === 'Pole' ? 'Concrete' : undefined, status: 'Existing', lat: LA0, lon: LO0 + k * DD,
  created: `2026-11-01T08:0${Math.min(9, Math.max(0, k + 1))}:00.000Z`, updated: T0, takenAt: T0, by: 'Juan Demo', boq: el === 'Pole' ? { owner: 'Electric', clamp: '8-10' } : undefined, ...(extra || {}) });
const RECS = [sv('mts1', 'Site', 'DEMO SITE 7', -1, { siteKind: 'Tower' }), sv('mtp1', 'Pole', 'CC-9601', 0), sv('mtp2', 'Pole', 'CC-9602', 1), sv('mtp3', 'Pole', 'CC-9603', 2),
  sv('mtf1', 'ODF', 'ODF-0007', 3), sv('mtc1', 'Closure', 'CL-0007', 1, { lat: LA0 + 0.00001 })];
const PROJECTS = { [N]: { recs: RECS, meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } } };

let env, A;
before(async () => { env = await start(); A = await open(env, { projects: PROJECTS, project: N }); });
after(async () => { if (env) await env.stop(); });

/** The column as shown: the buttons on screen in order (top to bottom), the fold button's state, the menu, and where things sit. */
const col = (pg) => pg.evaluate(() => {
  const $ = (id) => document.getElementById(id), on = (e) => !!e && e.getClientRects().length > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
  const mb = document.querySelector('.mapbtns'), btns = [...mb.querySelectorAll(':scope > button')], b = $('mapToolsBtn'), R = (e) => e.getBoundingClientRect();
  const shown = btns.filter(on);
  return { ids: shown.map((x) => x.id), all: btns.map((x) => x.id), last: btns[btns.length - 1].id, low: shown.length ? shown.reduce((m, x) => (R(x).bottom > R(m).bottom ? x : m)).id : null,
    btn: on(b), exp: b.getAttribute('aria-expanded'), ctl: b.getAttribute('aria-controls'), colId: mb.id, label: b.getAttribute('aria-label'), title: b.title, icon: b.querySelector('use').getAttribute('href'),
    text: [...b.childNodes].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && n.nodeName.toLowerCase() !== 'svg')).map((n) => n.textContent).join('').trim(),
    shut: mb.classList.contains('shut'), menu: on($('refMenu')), photos: on($('photosBtn')), mbBottom: Math.round(R(mb).bottom), gal: on($('sumIcon')) ? R($('sumIcon')) : null,
    galLowest: on($('sumIcon')) && shown.every((x) => R(x).bottom <= R($('sumIcon')).top + 1), bg: getComputedStyle(b).backgroundColor,
    routing: document.body.classList.contains('routing'), xcbar: document.body.classList.contains('xcbar'), kept: (JSON.parse(localStorage.getItem('polecam.settings')) || {}).mapTools || null };
});
const reload = async (pg) => { await pg.reload(); await pg.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); }); };

test('1. phone: the computer\'s Photos button is not on screen, the tools open or folded; the round gallery button is the lowest on the right', async () => {
  const pg = A.page; await openProject(pg, N);
  let c = await col(pg); assert.equal(c.photos, false, 'open: no Photos button'); assert.ok(c.galLowest, `the round gallery button is the lowest: ${JSON.stringify(c)}`);
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
  c = await col(pg); assert.equal(c.photos, false, 'folded: no Photos button'); assert.ok(c.galLowest, 'still the lowest');
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
});

test('2. a phone that never had the setting: the tools open; the navy fold button is the lowest of the column, aria-expanded true, an icon with a label and a title', async () => {
  const pg = A.page; await openProject(pg, N); await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('polecam.settings')); delete s.mapTools; localStorage.setItem('polecam.settings', JSON.stringify(s)); }); await reload(pg);
  const c = await col(pg);
  assert.equal(c.kept, null, 'no setting kept yet'); assert.equal(c.shut, false, 'the tools start open');
  assert.ok(c.ids.includes('routeBtn') && c.ids.includes('layerBtn') && c.ids.includes('locateBtn'), `the map buttons show: ${c.ids}`);
  assert.equal(c.last, 'mapToolsBtn', 'the last of ".mapbtns > button"'); assert.equal(c.low, 'mapToolsBtn', 'the lowest of the column');
  assert.deepEqual([c.exp, c.ctl, c.colId], ['true', 'mapbtns', 'mapbtns']); assert.deepEqual([c.label, c.title], ['Hide the map tools', 'Hide the map tools']);
  assert.equal(c.text, '', 'no words on it'); assert.equal(c.icon, '#i-chev', 'open: the chevron');
  assert.equal(c.bg, 'rgb(15, 37, 71)', 'navy, as the top bar');
});

test('3. it folds them (only it shows, aria-expanded false, the menu closed) and brings every one back in the same order; remembered over a reload both ways', async () => {
  const pg = A.page; await openProject(pg, N);
  const before = await col(pg);
  await pg.evaluate(() => { document.getElementById('refMenu').hidden = false; }); // (the Reference KMZ menu open, as after a tap on its button with a KMZ loaded)
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
  let c = await col(pg);
  assert.deepEqual(c.ids, ['locateBtn', 'mapToolsBtn'], 'folded: only My location and the fold button'); assert.deepEqual([c.exp, c.label, c.title, c.icon], ['false', 'Show the map tools', 'Map tools', '#i-tools']);
  assert.equal(await pg.evaluate(() => document.getElementById('refMenu').hidden), true, 'the Reference KMZ menu closed'); assert.equal(c.menu, false);
  assert.equal(c.kept, 'shut'); assert.deepEqual(c.all, before.all, 'the buttons stay where they are, direct children of the column');
  await reload(pg); c = await col(pg); assert.deepEqual([c.ids, c.exp], [['locateBtn', 'mapToolsBtn'], 'false'], 'folded after a reload');
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(400);
  c = await col(pg); assert.deepEqual(c.ids, before.ids, 'every button back, in the same order'); assert.equal(c.exp, 'true'); assert.equal(c.kept, 'open');
  await reload(pg); c = await col(pg); assert.deepEqual(c.ids, before.ids, 'open after a reload');
});

test('4. folded, then route editing (from the next step): the column shows open with its route buttons; leaving route editing folds it again', async () => {
  const pg = A.page; await openProject(pg, N);
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300); assert.deepEqual((await col(pg)).ids, ['locateBtn', 'mapToolsBtn']);
  await pg.click('#sumIcon'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
  assert.equal(await pg.textContent('#listNextTitle'), 'Next: Link the route'); await pg.click('#listNextStep'); await pg.waitForTimeout(800);
  let c = await col(pg); assert.ok(c.routing, 'route editing'); assert.ok(c.ids.includes('routeBtn'), `the route button shows: ${c.ids}`); assert.equal(c.btn, false, 'no fold button while routing');
  await pg.click('#routeBtn'); await pg.waitForTimeout(700);
  c = await col(pg); assert.ok(!c.routing); assert.deepEqual(c.ids, ['locateBtn', 'mapToolsBtn'], 'folded again after route editing'); assert.equal(c.kept, 'shut');
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
});

test('5. the existing-cable bar moves and hides the column as before, folded or open', async () => {
  const pg = A.page; await openProject(pg, N);
  const run = async () => { await pg.evaluate(() => window.__polecam.xc.start()); await pg.waitForTimeout(700); const c = await col(pg);
    await pg.evaluate(() => document.querySelector('#xcBar [data-xc="cancel"]').click()); await pg.waitForTimeout(500);
    if (await pg.evaluate(() => document.body.classList.contains('routing'))) { await pg.click('#routeBtn'); await pg.waitForTimeout(600); } return c; };
  const open0 = await col(pg), openX = await run();
  assert.ok(openX.xcbar, 'the existing-cable bar'); assert.ok(openX.mbBottom < open0.mbBottom, `the column moved up above the bar: ${open0.mbBottom} → ${openX.mbBottom}`);
  for (const id of ['pinAddBtn', 'routeBtn', 'routeFitBtn']) assert.ok(!openX.ids.includes(id), `${id} hidden while drawing, as before`);
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300);
  const shut0 = await col(pg), shutX = await run();
  assert.ok(shutX.xcbar); assert.equal(shutX.mbBottom, openX.mbBottom, 'folded: the column sits where it did open'); assert.equal(shut0.mbBottom, open0.mbBottom);
  assert.deepEqual(shutX.ids, ['locateBtn', 'mapToolsBtn'], 'folded: only My location and the fold button');
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300); assert.equal((await col(pg)).shut, false);
});

test('6. a computer (1280 x 800): every map button shows and no fold button, even with the tools folded on that browser', async () => {
  const D = await open(env, { projects: PROJECTS, project: N, dev: { ...COMPUTER, viewport: { width: 1280, height: 800 } }, settings: { mapTools: 'shut' } });
  try {
    const pg = D.page; assert.ok(await pg.evaluate(() => document.body.classList.contains('deskpane')));
    await pg.click('#captureBtn'); await pg.waitForTimeout(400); // (the Capture view)
    const c = await col(pg);
    assert.equal(c.btn, false, 'no fold button'); for (const id of ['routeBtn', 'layerBtn', 'locateBtn', 'refBtn']) assert.ok(c.ids.includes(id), `${id} shows: ${c.ids}`);
    assert.ok(!c.ids.includes('photosBtn'), `(beta 7.65, changed on purpose) no Photos button: ${c.ids}`);
    assert.deepEqual(D.errors, [], 'no page errors on the computer');
  } finally { await D.ctx.close(); }
});

test('7. keyboard: Tab reaches the fold button, Enter folds and opens, the focus stays on it; no page errors', async () => {
  const pg = A.page; await openProject(pg, N);
  await pg.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); });
  let at = ''; for (let i = 0; i < 120 && at !== 'mapToolsBtn'; i++) { await pg.keyboard.press('Tab'); at = await pg.evaluate(() => document.activeElement && document.activeElement.id); }
  assert.equal(at, 'mapToolsBtn', 'Tab reaches it');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  let c = await col(pg); assert.deepEqual([c.ids, c.exp], [['locateBtn', 'mapToolsBtn'], 'false']); assert.equal(await pg.evaluate(() => document.activeElement.id), 'mapToolsBtn', 'the focus stays');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  c = await col(pg); assert.equal(c.exp, 'true'); assert.ok(c.ids.length > 3); assert.equal(await pg.evaluate(() => document.activeElement.id), 'mapToolsBtn', 'the focus stays');
  await closeAll(pg); assert.deepEqual(A.errors, [], 'no page errors');
});
