/* What the user saw: in Records › Photos a tap on a photo did not show the photo: it closed the records and went to the photo's pin (its record
   opening). The owner (19 Dec 2026, a screen recording): "if i click i do not see the photo opened but the click go to the pin of that photo.. how
   about if click a photo it goes to view the photo and while view a photo a button to enable the user to go to the map or drawing or back".
   Found: 2026-12-19 (the owner's video, then the photo-tap flow drawn for them). Fixed in: Beta 7.65 / 2.45.66.
   The rule it guards (app.js pvStart / pvShowAt / pvRetSync): a tap on a photo of Records › Photos shows it full size (#photoView), the records
   still open under it: ‹ Photos (#pvBack) and its place in the grid (#pvNum, 3 / 12), its record's name and label (#pvCap), what it is, its status
   and its date (#pvSub). A swipe, ‹ › (#pvPrev, #pvNext) or the arrow keys: the next or the previous photo in the grid's order (the search applies);
   a swipe is not a tap to zoom; a tap still zooms. Map (#pvMap): the records close, the pin is ringed (its chip), its record does not open, and
   ‹ Photo (#pvRetMap) goes back to the same photo. Drawing (#pvDraw, only where the app has a Drawing: As-Plan, As-Built): the Drawing on that
   record, ringed, with ‹ Photo (#drawPvBack). Record (#pvRec): its record, with ‹ Photo (#edPvBack); the record closed any way (×, ‹ Photo)
   goes back to the same photo. ‹ Photos and Back close the photo, the records as they were.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, email and place is made up.
   Run: node --test tests/regression/photo-view-from-records.spec.cjs (or python3 tests/run_all.py --only photo-view-from-records). */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { start, open, poles, openProject, closeAll, T0 } = require('./_app.cjs');

const P = { sv: 'DEMO PHOTO VIEW SURVEY', fat: 'DEMO PHOTO VIEW FAT' };
const [A1, B1] = poles(P.sv, 2, { tag: 'pvw', first: 9401 }); // CC-9401 (older), CC-9402 (newer)
A1.photos = [{ pid: 'pvw-a-1', label: 'Photo' }, { pid: 'pvw-a-2', label: 'Photo' }];
B1.photos = [{ pid: 'pvw-b-1', label: 'Photo' }, { pid: 'pvw-b-2', label: 'Photo' }];
const DEF = { id: 'd-pvw-1', cat: 'Pole', item: 'Leaning pole', sev: 'Minor', notes: '', pid: 'pvw-d-1', afterPid: 'pvw-d-2', status: 'Rectified', stage: 'PAT', foundAt: T0, foundBy: 'Juan Demo', remarks: '',
  fixedAt: T0, fixedBy: 'DEMO CREW', fixedStage: 'Cleanup' };
const ACC = { id: 'pvw-acc-1', project: P.fat, kind: 'acceptance', element: 'Pole', poleId: 'CC-9411', poleType: 'Concrete', lat: 7.10665, lon: 125.6010, created: T0, updated: T0, takenAt: T0, by: 'Juan Demo', photos: [], details: [], defs: [DEF] };
const PROJECTS = { [P.sv]: { recs: [A1, B1], meta: { mode: 'survey', purpose: 'As-plan', contractor: 'DEMO CONTRACTOR', links: [] } },
  [P.fat]: { recs: [ACC], meta: { mode: 'acceptance', stage: 'FAT', contractor: 'DEMO CONTRACTOR', site: 'DEMO SITE', fromPat: 'DEMO PHOTO VIEW PAT', fromStage: 'Cleanup' } } };
const PIDS = ['pvw-a-1', 'pvw-a-2', 'pvw-b-1', 'pvw-b-2', 'pvw-d-1', 'pvw-d-2'];

let env, A;
before(async () => { env = await start(); A = await open(env, { projects: PROJECTS, project: P.sv, photos: PIDS }); });
after(async () => { if (env) await env.stop(); });

const vis = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }); }, sel);
const pv = (pg) => pg.evaluate(() => window.__polecam.pv());
const until = async (pg, fn, arg, what) => { for (let i = 0; i < 80; i++) { if (await pg.evaluate(fn, arg)) return; await pg.waitForTimeout(100); } assert.fail(`not in time: ${what}`); };
/** Records › Photos open (the round gallery button). */
async function photos(pg, q) {
  await closeAll(pg); await pg.click('#sumIcon'); await pg.waitForSelector('#list:not([hidden])', { timeout: 8000 });
  if (q != null) await pg.fill('#listSearch', q); await pg.waitForTimeout(500);
}
/** A photo of the grid tapped (its record's name and label; the first such): the photo full size. */
async function tap(pg, name, label) {
  await pg.evaluate(([n, l]) => { const b = [...document.querySelectorAll('#listPhotoGrid .ppxi')].find((x) => x.querySelector('b').textContent === n && x.querySelector('small').textContent === l); if (!b) throw new Error(`no tile ${n} ${l}`); b.click(); }, [name, label]);
  await until(pg, () => { const s = window.__polecam.pv(); return s.open && s.img; }, null, 'the photo shown');
}
const at = async (pg, num, cap) => { await until(pg, ([n, c]) => { const s = window.__polecam.pv(); return s.num === n && s.cap === c && s.img; }, [num, cap], `${num} ${cap}`); };

test('1. a tap on a photo shows it full size, the records still open under it: ‹ Photos, its place, its name and label, what it is; Map, Drawing, Record', async () => {
  const pg = A.page; await openProject(pg, P.sv); await photos(pg);
  await tap(pg, 'CC-9402', 'Overview');
  const s = await pv(pg);
  assert.equal(s.browse, true); assert.equal(s.num, '1 / 4'); assert.equal(s.cap, 'CC-9402 · Overview');
  assert.match(s.sub, /^Pole · Proposed · \w{3} \d{1,2}, 2026$/, `what it is, its status and its date: "${s.sub}"`);
  assert.equal(s.hint, 'Tap to zoom · swipe for the next photo');
  for (const id of ['#pvBack', '#pvNum', '#pvMap', '#pvDraw', '#pvRec', '#pvNext', '#pvCap', '#pvSub']) assert.equal(await vis(pg, id), true, `${id} shows`);
  assert.equal(await vis(pg, '#pvPrev'), false, 'the first photo: no ‹');
  assert.equal(await pg.evaluate(() => document.getElementById('pvBack').textContent), '‹ Photos');
  assert.equal(await pg.evaluate(() => !document.getElementById('list').hidden && document.getElementById('editor').hidden && document.getElementById('hlChip').hidden), true, 'the records still open; no record opened; no pin found');
  for (const id of ['#pvBack', '#pvMap', '#pvDraw', '#pvRec']) { const h = await pg.evaluate((q) => document.querySelector(q).getBoundingClientRect().height, id); assert.ok(h >= 44, `${id} 44 px or more: ${h}`); }
});

test('2. a swipe, ‹ › and the arrow keys: the next and the previous photo in the grid\'s order; a swipe does not zoom, a tap does', async () => {
  const pg = A.page;
  const box = await pg.evaluate(() => { const r = document.getElementById('pvImg').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await pg.mouse.move(box.x + 80, box.y); await pg.mouse.down(); await pg.mouse.move(box.x - 20, box.y + 4, { steps: 4 }); await pg.mouse.move(box.x - 90, box.y + 6, { steps: 4 }); await pg.mouse.up();
  await at(pg, '2 / 4', 'CC-9402 · Photo');
  assert.equal(await pg.evaluate(() => document.getElementById('photoView').classList.contains('zoomed')), false, 'the swipe did not zoom');
  await pg.keyboard.press('ArrowRight'); await at(pg, '3 / 4', 'CC-9401 · Overview');
  await pg.click('#pvNext'); await at(pg, '4 / 4', 'CC-9401 · Photo');
  assert.equal(await vis(pg, '#pvNext'), false, 'the last photo: no ›'); assert.equal(await vis(pg, '#pvPrev'), true);
  await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(300); assert.equal((await pv(pg)).num, '4 / 4', 'past the last: it stays');
  await pg.mouse.move(box.x - 80, box.y); await pg.mouse.down(); await pg.mouse.move(box.x + 90, box.y, { steps: 6 }); await pg.mouse.up();
  await at(pg, '3 / 4', 'CC-9401 · Overview');
  await pg.keyboard.press('ArrowLeft'); await at(pg, '2 / 4', 'CC-9402 · Photo');
  await pg.click('#pvPrev'); await at(pg, '1 / 4', 'CC-9402 · Overview');
  await pg.waitForTimeout(400); await pg.click('#pvImg'); await pg.waitForTimeout(200);
  assert.equal(await pg.evaluate(() => document.getElementById('photoView').classList.contains('zoomed')), true, 'a tap zooms');
  await pg.evaluate(() => document.getElementById('pvImg').click()); await pg.waitForTimeout(200);
  assert.equal(await pg.evaluate(() => document.getElementById('photoView').classList.contains('zoomed')), false, 'a tap again: zoomed out');
});

test('3. ‹ Photos (and Back) close the photo: the records on Photos as they were', async () => {
  const pg = A.page;
  await pg.click('#pvBack'); await until(pg, () => document.getElementById('photoView').hidden, null, 'the photo closed');
  assert.equal(await pg.evaluate(() => !document.getElementById('list').hidden && document.getElementById('list').dataset.view === 'photos'), true, 'the records on Photos');
  await tap(pg, 'CC-9401', 'Photo'); assert.equal((await pv(pg)).num, '4 / 4');
  await pg.goBack(); await until(pg, () => document.getElementById('photoView').hidden, null, 'Back closed the photo');
  assert.equal(await pg.evaluate(() => !document.getElementById('list').hidden), true, 'Back: the records still open');
});

test('4. Map: the records close, the pin is ringed (its record does not open); ‹ Photo goes back to the same photo', async () => {
  const pg = A.page; await photos(pg); await tap(pg, 'CC-9401', 'Overview'); await at(pg, '3 / 4', 'CC-9401 · Overview');
  await pg.click('#pvMap');
  await until(pg, () => document.getElementById('list').hidden && document.getElementById('photoView').hidden && !document.getElementById('hlChip').hidden, null, 'the map, the pin found');
  await pg.waitForTimeout(600);
  assert.ok(await pg.evaluate(() => document.getElementById('hlChipId').textContent.includes('CC-9401')), 'its pin ringed (its chip)');
  assert.equal(await pg.evaluate(() => document.getElementById('editor').hidden), true, 'its record does not open');
  assert.equal(await vis(pg, '#pvRetMap'), true, '‹ Photo on the map'); assert.equal(await pg.evaluate(() => document.getElementById('pvRetMap').textContent), '‹ Photo');
  await pg.click('#pvRetMap');
  await at(pg, '3 / 4', 'CC-9401 · Overview');
  assert.equal(await pg.evaluate(() => !document.getElementById('list').hidden && document.getElementById('list').dataset.view === 'photos'), true, 'Records › Photos under it');
  assert.equal(await vis(pg, '#pvRetMap'), false, '‹ Photo gone');
});

test('5. Record: its record opens with ‹ Photo; × and ‹ Photo both go back to the same photo', async () => {
  const pg = A.page; await at(pg, '3 / 4', 'CC-9401 · Overview');
  for (const how of ['#edClose', '#edPvBack']) {
    await pg.click('#pvRec');
    await pg.waitForSelector('#editor:not([hidden])', { timeout: 8000 }); await pg.waitForTimeout(400);
    assert.match(await pg.inputValue('#poleId'), /(^|-)9401$/, 'its record');
    assert.equal(await pg.evaluate(() => document.getElementById('photoView').hidden), true, 'the photo closed while the record is open');
    assert.equal(await vis(pg, '#edPvBack'), true, '‹ Photo on the record');
    await pg.click(how);
    await at(pg, '3 / 4', 'CC-9401 · Overview');
    assert.equal(await pg.evaluate(() => document.getElementById('editor').hidden), true, `${how}: the record closed`);
  }
});

test('6. Drawing (As-Plan): the Drawing on that record, ringed, with ‹ Photo back to the same photo', async () => {
  const pg = A.page; await at(pg, '3 / 4', 'CC-9401 · Overview');
  await pg.click('#pvDraw');
  await pg.waitForSelector('#drawing:not([hidden])', { timeout: 15000 });
  await until(pg, () => !!window.__polecam.drwFound(), null, 'the record found on the Drawing');
  const f = await pg.evaluate(() => window.__polecam.drwFound());
  assert.equal(f.id, A1.id, 'CC-9401 ringed on the Drawing');
  assert.equal(await vis(pg, '#drawPvBack'), true, '‹ Photo on the Drawing');
  await pg.click('#drawPvBack');
  await at(pg, '3 / 4', 'CC-9401 · Overview');
  assert.equal(await pg.evaluate(() => document.getElementById('drawing').hidden), true, 'the Drawing closed');
  await closeAll(pg);
});

test('7. the search applies: only the photos that match, gone through in their order', async () => {
  const pg = A.page; await photos(pg, 'CC-9401');
  await tap(pg, 'CC-9401', 'Overview'); await at(pg, '1 / 2', 'CC-9401 · Overview');
  await pg.keyboard.press('ArrowRight'); await at(pg, '2 / 2', 'CC-9401 · Photo');
  await pg.click('#pvMap'); await until(pg, () => !document.getElementById('pvRetMap').hidden, null, '‹ Photo');
  await pg.click('#pvRetMap'); await at(pg, '2 / 2', 'CC-9401 · Photo');
  assert.equal(await pg.inputValue('#listSearch'), 'CC-9401', 'the search as it was');
  await closeAll(pg);
});

test('8. a FAT project (no Drawing): Map and Record, no Drawing button; a photo shown elsewhere (the record\'s own) has none of these', async () => {
  const pg = A.page; await openProject(pg, P.fat); await photos(pg, '');
  await tap(pg, 'CC-9411', 'As found');
  const s = await pv(pg); assert.equal(s.num, '1 / 2'); assert.equal(s.cap, 'CC-9411 · As found');
  assert.equal(await vis(pg, '#pvDraw'), false, 'no Drawing in a FAT project'); assert.equal(await vis(pg, '#pvMap'), true); assert.equal(await vis(pg, '#pvRec'), true);
  await closeAll(pg);
  await openProject(pg, P.sv); await pg.evaluate(() => document.getElementById('hlX').click()).catch(() => {});
  assert.deepEqual(A.errors, [], 'no page errors');
});
