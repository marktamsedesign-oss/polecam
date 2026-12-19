/* What the user saw: on a phone there was no way to see every photo of the project in one place (the computer's Photos panel is computer
   only), and the demo drew a separate Photos button beside Records.
   Found: 2026-12-19 (third interface demo: one button for the records and the photos). Fixed in: Beta 7.64 / 2.45.65.
   The rule it guards: the records sheet (#list) has two views, List (#listViewList: the list as before) and Photos (#listViewPhotos, with the
   photo count): every photo of the project as thumbnails (#listPhotos), the same photos and labels as the computer's Photos panel (ppxList),
   each with its record's name and the photo's label, in the list's order; (beta 7.65, changed on purpose: the owner's photo flow) a tap shows
   the photo full size, the records still open under it (photo-view-from-records.spec.cjs: the rest of it). The search filters both. The phone
   remembers the last view (List the first time); the round gallery button (#sumIcon) opens Photos. No map button opens photos on a phone, with
   the map tools open or folded (#mapToolsBtn); (beta 7.65, changed on purpose: the owner's answer "computer drops its separate Photos button:
   yes") nor on a computer: Records › Photos has the same photos as its old panel.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/ui-records-photos.spec.cjs (or python3 tests/run_all.py --only ui-records-photos). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, open, poles, openProject, closeAll, COMPUTER, T0 } = require('./_app.cjs');

const P = { sv: 'DEMO PHOTOS SURVEY', fat: 'DEMO PHOTOS FAT' };
const [A1, B1] = poles(P.sv, 2, { tag: 'rph', first: 9301 }); // CC-9301 (older), CC-9302 (newer)
A1.photos = [{ pid: 'rph-a-1', label: 'Photo' }, { pid: 'rph-a-2', label: 'Photo' }];
B1.photos = [{ pid: 'rph-b-1', label: 'Photo' }, { pid: 'rph-b-2', label: 'Photo' }];
const DEF = { id: 'd-rph-1', cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: 'rph-d-1', afterPid: 'rph-d-2', verifyPid: 'rph-d-3', status: 'Verified', stage: 'PAT', foundAt: T0, foundBy: 'Juan Demo', remarks: '',
  fixedAt: T0, fixedBy: 'DEMO CREW', fixedStage: 'Cleanup', verifiedAt: T0, verifiedBy: 'Juan Demo', verifyStage: 'FAT' };
const ACC = { id: 'rph-acc-1', project: P.fat, kind: 'acceptance', element: 'Pole', poleId: 'CC-9311', poleType: 'Concrete', lat: 7.10665, lon: 125.6010, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo', photos: [], details: [], defs: [DEF] };
const PROJECTS = { [P.sv]: { recs: [A1, B1], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
  [P.fat]: { recs: [ACC], meta: { mode: 'acceptance', stage: 'FAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', fromPat: 'DEMO PHOTOS PAT', fromStage: 'Cleanup' } } };
const PIDS = ['rph-a-1', 'rph-a-2', 'rph-b-1', 'rph-b-2', 'rph-d-1', 'rph-d-2', 'rph-d-3'];
/** Every photo of a project, counted from the made-up records as the computer's Photos panel lists them (the newest record first). */
const EXPECT = { [P.sv]: [['CC-9302', 'Overview'], ['CC-9302', 'Photo'], ['CC-9301', 'Overview'], ['CC-9301', 'Photo']], [P.fat]: [['CC-9311', 'As found'], ['CC-9311', 'After the fix'], ['CC-9311', 'Verified']] };

let env, A;
before(async () => { env = await start(); A = await open(env, { projects: PROJECTS, project: P.sv, photos: PIDS }); });
after(async () => { if (env) await env.stop(); });

const vis = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); }, sel);
/** The records sheet as shown: its view, the two tabs, the cards and the photo tiles (name, label, picture loaded). */
const sheet = (pg) => pg.evaluate(() => { const $ = (id) => document.getElementById(id), on = (e) => !!e && e.getClientRects().length > 0;
  return { open: !$('list').hidden, view: $('list').dataset.view, list: $('listViewList').getAttribute('aria-selected'), photos: $('listViewPhotos').getAttribute('aria-selected'),
    n: $('listViewPhotos').querySelector('.n').textContent, cards: [...$('listItems').querySelectorAll('.card')].filter(on).length, items: on($('listItems')), grid: on($('listPhotos')),
    tiles: [...$('listPhotoGrid').querySelectorAll('.ppxi')].filter(on).map((b) => [b.querySelector('b').textContent, b.querySelector('small').textContent]),
    loaded: [...$('listPhotoGrid').querySelectorAll('.ppxi img')].filter((i) => /^blob:/.test(i.src)).length, hint: $('listPhotosHint').textContent,
    tabs: ['listViewList', 'listViewPhotos'].map((id) => { const r = $(id).getBoundingClientRect(); return { id, role: $(id).getAttribute('role'), h: r.height, text: $(id).textContent }; }) }; });
/** Records as a phone opens them without the round button: Find, then All records. */
async function viaFind(pg) { await closeAll(pg); await pg.click('#findBtn'); await pg.waitForSelector('#find:not([hidden])', { timeout: 8000 }); await pg.click('#findAll'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(400); }
async function viaIcon(pg) { await closeAll(pg); await pg.click('#sumIcon'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(600); }

test('1. phone 390 x 844: no map button opens photos; the computer\'s Photos button is not on screen, the map tools open or folded', async () => {
  const pg = A.page; await openProject(pg, P.sv);
  const shut = () => pg.evaluate(() => document.getElementById('mapbtns').classList.contains('shut'));
  assert.equal(await shut(), false, 'the map tools start open');
  for (const how of ['open', 'folded']) {
    if (how === 'folded') { await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300); assert.equal(await shut(), true, 'the map tools button folds them'); }
    const B = await pg.evaluate(() => [...document.querySelectorAll('.mapbtns > button')].filter((b) => b.getClientRects().length > 0).map((b) => `${b.id} ${b.getAttribute('aria-label') || ''} ${b.title || ''}`));
    assert.deepEqual(B.filter((t) => /photo/i.test(t)), [], `tools ${how}: no map button for photos: ${B.join(' | ')}`);
    assert.equal(await vis(pg, '#photosBtn'), false, `tools ${how}: #photosBtn is not on screen`);
  }
  await pg.click('#mapToolsBtn'); await pg.waitForTimeout(300); assert.equal(await shut(), false, 'open again for the other cases');
});

test('2. Find › All records opens the records on List (the cards as before, List selected, the photo count on Photos); the round button opens them on Photos', async () => {
  const pg = A.page; await openProject(pg, P.sv);
  await viaFind(pg);
  let s = await sheet(pg);
  assert.deepEqual([s.view, s.list, s.photos], ['list', 'true', 'false'], `List the first time: ${JSON.stringify(s)}`);
  assert.equal(s.cards, 2, 'the two cards'); assert.ok(s.items && !s.grid, 'the list shows, not the photos');
  assert.equal(s.n, '4', 'the photo count on Photos'); assert.match(s.tabs[1].text, /^Photos\s*4$/);
  for (const t of s.tabs) { assert.equal(t.role, 'tab'); assert.ok(t.h >= 44, `${t.id} 44 px or more: ${t.h}`); }
  assert.equal(s.tabs[0].text, 'List');
  await viaIcon(pg); s = await sheet(pg);
  assert.deepEqual([s.view, s.list, s.photos], ['photos', 'false', 'true'], 'the round button: Photos'); assert.ok(s.grid && !s.items);
  await closeAll(pg);
});

test('3. Photos: every photo of the project, as the computer\'s panel lists them, each with its record\'s name and label, in the list\'s order; thumbnails load', async () => {
  const pg = A.page;
  for (const n of [P.sv, P.fat]) {
    await openProject(pg, n); await viaIcon(pg);
    const s = await sheet(pg);
    assert.deepEqual(s.tiles, EXPECT[n], `${n}: every photo, newest record first`);
    assert.equal(s.n, String(EXPECT[n].length)); assert.match(s.hint, new RegExp(`^${EXPECT[n].length} photos\\.`));
    assert.equal(s.loaded, EXPECT[n].length, `${n}: the thumbnails on screen loaded`);
    const cols = await pg.evaluate(() => { const t = [...document.querySelectorAll('#listPhotoGrid .ppxi')].slice(0, 3).map((b) => Math.round(b.getBoundingClientRect().top)); return new Set(t).size; });
    if (EXPECT[n].length >= 3) assert.equal(cols, 1, `${n}: three across on a phone`);
    await closeAll(pg);
  }
});

test('4. a tap on a photo (beta 7.65, changed on purpose): the photo full size, the records still open under it; its record does not open', async () => {
  const pg = A.page; await openProject(pg, P.sv); await viaIcon(pg);
  await pg.evaluate(() => [...document.querySelectorAll('#listPhotoGrid .ppxi')].find((b) => b.querySelector('b').textContent === 'CC-9301').click());
  await pg.waitForSelector('#photoView:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
  const v = await pg.evaluate(() => window.__polecam.pv());
  assert.equal(v.cap, 'CC-9301 · Overview', 'that photo, with its record\'s name and label'); assert.equal(v.num, '3 / 4', 'its place in the grid');
  assert.equal(await pg.evaluate(() => !document.getElementById('list').hidden && document.getElementById('editor').hidden && document.getElementById('hlChip').hidden), true, 'the records still open; no record opened; no pin found');
  await closeAll(pg);
});

test('5. the search filters the Photos view to the matching records', async () => {
  const pg = A.page; await openProject(pg, P.sv); await viaIcon(pg);
  await pg.fill('#listSearch', 'CC-9302'); await pg.waitForTimeout(400);
  let s = await sheet(pg); assert.deepEqual(s.tiles, [['CC-9302', 'Overview'], ['CC-9302', 'Photo']], 'only CC-9302\'s photos'); assert.equal(s.n, '2');
  await pg.fill('#listSearch', 'NO SUCH POLE'); await pg.waitForTimeout(400);
  s = await sheet(pg); assert.deepEqual(s.tiles, []); assert.equal(s.hint, 'Nothing matches.');
  await pg.fill('#listSearch', ''); await pg.waitForTimeout(300); await closeAll(pg);
});

test('6. the last view is kept: closed and reopened, and after a reload, Photos; List tapped, List', async () => {
  const pg = A.page; await openProject(pg, P.sv);
  await viaIcon(pg); await closeAll(pg);
  await viaFind(pg); assert.equal((await sheet(pg)).view, 'photos', 'reopened: Photos'); await closeAll(pg);
  await pg.reload(); await pg.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await viaFind(pg); assert.equal((await sheet(pg)).view, 'photos', 'after a reload: Photos');
  await pg.click('#listViewList'); await pg.waitForTimeout(300); let s = await sheet(pg); assert.deepEqual([s.view, s.list, s.cards], ['list', 'true', 2]); await closeAll(pg);
  await viaFind(pg); s = await sheet(pg); assert.equal(s.view, 'list', 'List tapped: it stays List'); await closeAll(pg);
  await pg.reload(); await pg.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
  await viaFind(pg); assert.equal((await sheet(pg)).view, 'list', 'after a reload: List'); await closeAll(pg);
});

test('7. a computer (1280 x 800) (beta 7.65, changed on purpose): no Photos button; Records › Photos has every photo its old panel had', async () => {
  const D = await open(env, { projects: PROJECTS, project: P.sv, photos: PIDS, dev: { ...COMPUTER, viewport: { width: 1280, height: 800 } } });
  try {
    const pg = D.page; assert.ok(await pg.evaluate(() => document.body.classList.contains('deskpane')));
    await pg.click('#captureBtn'); await pg.waitForTimeout(400); // (the Capture view: the strip and the map buttons)
    assert.equal(await vis(pg, '#photosBtn'), false, 'no Photos button on a computer');
    assert.equal(await pg.evaluate(() => !!document.getElementById('photosBtn')), true, 'kept in the page (never shown)');
    const pane = { tiles: await pg.evaluate(() => window.__polecam.ppxN()) }; assert.equal(pane.tiles, 4, 'the photos its old panel listed (ppxList)');
    await pg.click('#sumRecords'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(300);
    assert.equal((await sheet(pg)).view, 'list', 'the records open on List');
    await pg.click('#listViewPhotos'); await pg.waitForTimeout(500);
    const s = await sheet(pg); assert.equal(s.tiles.length, pane.tiles, 'the same photos as the panel'); assert.deepEqual(s.tiles, EXPECT[P.sv]);
    assert.equal(await pg.evaluate(() => { const L = document.getElementById('listNext'); return !L.hidden && L.getClientRects().length > 0; }), false, 'no Next block on a computer');
    await closeAll(pg); assert.deepEqual(D.errors, [], 'no page errors on the computer');
  } finally { await D.ctx.close(); }
});

test('8. keyboard: Tab reaches both tabs, Enter switches, aria-selected follows; no page errors', async () => {
  const pg = A.page; await openProject(pg, P.sv); await viaFind(pg);
  await pg.focus('#list [data-close]');
  const reach = async (id) => { for (let i = 0; i < 20; i++) { if (await pg.evaluate(() => document.activeElement && document.activeElement.id) === id) return true; await pg.keyboard.press('Tab'); } return false; };
  assert.ok(await reach('listViewList'), 'Tab reaches List'); await pg.keyboard.press('Tab');
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'listViewPhotos', 'then Photos');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  let s = await sheet(pg); assert.deepEqual([s.view, s.list, s.photos], ['photos', 'false', 'true']); assert.equal(await pg.evaluate(() => document.activeElement.id), 'listViewPhotos', 'the focus stays');
  await pg.keyboard.press('Shift+Tab'); assert.equal(await pg.evaluate(() => document.activeElement.id), 'listViewList');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  s = await sheet(pg); assert.deepEqual([s.view, s.list, s.photos], ['list', 'true', 'false']);
  await closeAll(pg);
  assert.deepEqual(A.errors, [], 'no page errors');
});
