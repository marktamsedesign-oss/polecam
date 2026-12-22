/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/photos-shared-between-tasks.spec.cjs. SHOTS_DIR=folder keeps screenshots.
   What the owner asked for (B6.2, B8): the tasks of a project share their photos, each kept once on the phone. An As-Built started from its As-Plan
   shows the As-Plan's photos (each record's own photo a link to the As-Plan record's; its other photos the As-Plan's, by their ids), tagged
   "As-Plan" on the record. Copy on write: any change to a shared photo (marks on the main photo or another one, a photo retaken) writes a new photo
   for that task; the other task's stays as it was. Deleting a task removes only photos nothing else uses (a photo another task shows by a link is
   given its own copy first). Shares and backups carry every photo, a link's too. The project's details card: "<n> kept once, <MB>; <k> reused
   between tasks saves <MB>"; each task's row: its photos and how many it shares with which task.
   No page errors. Uses an isolated browser profile and a local HTTP server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fsp = require('node:fs/promises');
const path = require('node:path');
const A = require('./_app.cjs');

const SHOTS = process.env.SHOTS_DIR || '';
let env;
before(async () => { env = await A.start(); });
after(async () => { if (env) await env.stop(); });

const F = 'DEMOSHR_S21_PLA21_ECHO';
const SF = [['Project Name', 'DEMOSHR'], ['Serial Number', 'S21'], ['PLA ID', 'PLA21'], ['Site name', 'ECHO']];
const PLAN = `${F}_ASPLAN`, BUILT = `${F}_ASBUILT`, OTHER = 'DEMO OTHER SURVEY';
const XP = 'shxph000000001';
async function open() {
  const plan = A.poles(PLAN, 2, { tag: 'shpln' }).map((r, i) => ({ ...r, boq: { ...r.boq, mloop: 'No' }, photos: [{ pid: r.id, label: 'Overview' }, ...(i === 0 ? [{ pid: XP, label: 'Pole tag' }] : [])] }));
  const P = { [PLAN]: { recs: plan, meta: { mode: 'survey', purpose: 'As-plan', siteFields: SF, territory: 'T3' } }, [OTHER]: { recs: A.poles(OTHER, 1, { tag: 'shoth' }), meta: { mode: 'survey', purpose: 'As-plan' } } };
  const o = await env.open({ projects: P, project: OTHER, dev: { viewport: { width: 1280, height: 900 } } });
  // plain pictures, 800 x 600, one colour each (a mark is red)
  await o.page.evaluate(async (ids) => { const C = ['#a5d8ff', '#b2f2bb', '#ffec99']; for (let i = 0; i < ids.length; i++) { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const g = c.getContext('2d'); g.fillStyle = C[i]; g.fillRect(0, 0, 800, 600); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); await window.__polecam.cef.keep(ids[i], b); } }, [...plan.map((r) => r.id), XP]);
  await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); });
  return { ...o, plan };
}
const shot = async (page, name) => { if (SHOTS) { await fsp.mkdir(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
async function until(page, fn, arg, s) { for (let i = 0; i < (s || 20) * 5; i++) { if (await page.evaluate(fn, arg)) return; await page.waitForTimeout(200); } throw new Error(`not so after ${s || 20} s: ${fn}`); }
const fid = (page, name) => page.evaluate((n) => (window.__polecam.pfold.list().find((f) => f.name === n) || {}).id || '', name);
/** The As-Built, made with Add a task from the As-Plan. */
async function addBuilt(page) {
  assert.equal(await page.evaluate((f) => window.__polecam.pfAuto.add(f, { kind: 'As-built' }), await fid(page, F)), true);
  await page.click('#addTaskGo'); await until(page, (n) => window.__polecam.S.project === n, BUILT, 30); await page.waitForTimeout(500);
  return page.evaluate((n) => JSON.parse(JSON.stringify(window.__polecam.points.filter((p) => p.project === n).sort((a, b) => (a.fromPlan < b.fromPlan ? -1 : 1)))), BUILT);
}
const store = (page) => page.evaluate(async () => {
  const d = await new Promise((res, rej) => { const r = indexedDB.open('polecam'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const L = await new Promise((res) => { const q = d.transaction('photos').objectStore('photos').getAll(); q.onsuccess = () => res(q.result); q.onerror = () => res([]); }); d.close();
  return Object.fromEntries(L.map((x) => [x.id, { pic: !!(x.clean || x.thumb), link: x.link || '' }]));
});
const pics = (S) => Object.values(S).filter((x) => x.pic).length;
const recOf = (page, id) => page.evaluate((x) => JSON.parse(JSON.stringify(window.__polecam.points.find((p) => p.id === x) || null)), id);
/** How red a stored photo is (read as the app reads it: a link through to its photo). */
const redOf = (page, pid) => page.evaluate(async (id) => {
  const ok = await window.__polecam.cef.has(id); if (!ok) return null;
  const url = await window.__polecam.pfAuto.photoUrl(id); if (!url) return null;
  const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < D.length; i += 4) if (D[i] > 170 && D[i + 1] < 110 && D[i + 2] < 110) n++; return n / (D.length / 4);
}, pid);
async function editor(page, id) {
  await page.evaluate((x) => window.__polecam.openEditorFor(x), id); await page.waitForSelector('#editor:not([hidden])'); await page.waitForTimeout(900);
  await page.evaluate(() => { window.__polecam.edShow('#accPhotos'); const g = document.getElementById('accPhotos'); if (g) g.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(300);
}
const tags = (page) => page.evaluate(() => [...document.querySelectorAll('#accPhotos > div.ph')].map((c) => (c.querySelector('.phfrom') || {}).textContent || ''));
async function photo(page, k) { await page.click(`#accPhotos > div.ph:nth-of-type(${k}) .phwrap img`); await page.waitForSelector('#photoView:not([hidden])'); await page.waitForTimeout(250); }
async function markIt(page, boxes) {
  await page.click('#pvBox'); await page.waitForSelector('#boxer:not([hidden])'); await page.waitForTimeout(400);
  const cb = await page.locator('#boxCanvas').boundingBox();
  for (const [x0, y0, x1, y1] of boxes) {
    await page.mouse.move(cb.x + cb.width * x0, cb.y + cb.height * y0); await page.mouse.down();
    for (let t = 1; t <= 8; t++) await page.mouse.move(cb.x + cb.width * (x0 + (x1 - x0) * t / 8), cb.y + cb.height * (y0 + (y1 - y0) * t / 8));
    await page.mouse.up(); await page.waitForTimeout(150);
  }
  await page.click('#boxDone'); await page.waitForSelector('#boxer', { state: 'hidden' }); await page.waitForTimeout(500);
}
async function save(page) { await page.click('#edSave'); try { await page.waitForSelector('#editor', { state: 'hidden', timeout: 30000 }); } catch (e) { throw new Error(`not saved: ${JSON.stringify(await page.evaluate(() => ({ said: window.__said.slice(-4), ask: document.getElementById('askBox').hidden ? '' : document.getElementById('askBox').innerText.slice(0, 300) })))}`); } await page.waitForTimeout(800); }

test('an As-Built shows its As-Plan\'s photos, kept once and tagged "As-Plan"; marks on them make new photos of the As-Built, the As-Plan\'s stay as they were; the counts', async () => {
  const { ctx, page, errors, plan } = await open();
  try {
    const pics0 = pics(await store(page));
    const built = await addBuilt(page);
    assert.equal(pics(await store(page)), pics0, 'no photo stored twice');
    assert.deepEqual(built[0].photos.map((x) => x.pid), [built[0].id, XP]);
    // the counts: the details card and each task's row
    await page.evaluate((f) => window.__polecam.pfAuto.open(f), await fid(page, F));
    await until(page, () => !/Counting/.test(document.getElementById('pfInfoPh').textContent), null, 10);
    assert.match(await page.evaluate(() => document.getElementById('pfInfoPh').textContent), /^3 kept once, [\d.]+ MB; 3 reused between tasks saves [\d.]+ MB$/);
    await page.keyboard.press('Escape');
    await A.closeAll(page); await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700);
    const lines = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#taskList .taskcard')].map((c) => [c.dataset.name, (c.querySelector('.pf-ph') || {}).textContent || ''])));
    assert.equal(lines[PLAN], '3 photos · shared: 3 with As-Built'); assert.equal(await page.evaluate(() => document.getElementById('curPh').textContent), '3 photos · shared: 3 with As-Plan', 'the open task\'s card too');
    await shot(page, 'shared-rows');
    await A.closeAll(page);
    // the record: both photos tagged "As-Plan"
    await editor(page, built[0].id);
    assert.deepEqual(await tags(page), ['As-Plan', 'As-Plan'], 'each photo the As-Plan\'s, tagged');
    await shot(page, 'shared-record');
    // marks on photo 2 (the As-Plan's Pole tag): a new photo of the As-Built; the As-Plan's as it was, its unmarked one
    await photo(page, 2); await markIt(page, [[0.2, 0.2, 0.6, 0.6]]);
    // marks on photo 1 (its own photo, a link to the As-Plan record's)
    await photo(page, 1); await markIt(page, [[0.3, 0.3, 0.7, 0.7]]);
    await save(page);
    const b0 = await recOf(page, built[0].id), p0 = await recOf(page, plan[0].id), L = await page.evaluate(() => window.__polecam.pfAuto.links()), S = await store(page);
    assert.notEqual(b0.photos[1].pid, XP, 'photo 2: a new photo of the As-Built'); assert.equal(b0.photos[1].origPid, XP, 'its unmarked one: the As-Plan\'s, not copied'); assert.equal(b0.photos[1].marks.length, 1);
    assert.deepEqual(p0.photos.map((x) => x.pid), [plan[0].id, XP], 'the As-Plan record as it was');
    assert.equal(L[built[0].id], undefined, 'photo 1 written: no longer a link'); assert.equal(S[built[0].id].pic, true); assert.equal(b0.origPid, plan[0].id, 'its unmarked one: the As-Plan record\'s photo');
    assert.equal(L[built[1].id], plan[1].id, 'the other record: still a link');
    assert.equal(await redOf(page, XP), 0, 'the As-Plan\'s photo 2: unmarked'); assert.equal(await redOf(page, plan[0].id), 0, 'the As-Plan\'s photo 1: unmarked');
    assert.ok((await redOf(page, b0.photos[1].pid)) > 0.004, 'the As-Built\'s photo 2: marked'); assert.ok((await redOf(page, built[0].id)) > 0.004, 'the As-Built\'s photo 1: marked');
    await editor(page, built[0].id); assert.deepEqual(await tags(page), ['', ''], 'its own photos now: no tag');
    await page.goBack(); await page.waitForTimeout(500);
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
});

test('deleting the As-Built leaves every photo of the As-Plan; deleting the As-Plan keeps every photo the As-Built shows (a link given its own copy first); a backup carries every photo, its links\' too', async () => {
  let o = await open();
  try {
    const built = await addBuilt(o.page);
    const names = await o.page.evaluate((n) => window.__polecam.backupNames(n), BUILT);
    for (const id of [...built.map((r) => r.id), XP]) assert.ok(names.includes(`photos/${id}.jpg`), `the backup: ${id}`);
    const done = o.page.evaluate((n) => window.__polecam.pfAuto.del(n), BUILT); assert.ok(await A.asked(o.page, 8000), 'Delete asks first'); await A.press(o.page, 'Delete'); await done; await o.page.waitForTimeout(800);
    assert.equal(await o.page.evaluate((n) => window.__polecam.S.projects.includes(n), BUILT), false, 'the As-Built is gone (Recently deleted)');
    const S = await store(o.page);
    for (const r of o.plan) assert.equal(S[r.id] && S[r.id].pic, true, `the As-Plan's ${r.id}: kept`);
    assert.equal(S[XP] && S[XP].pic, true, 'the As-Plan\'s photo 2: kept');
    for (const r of built) assert.equal(S[r.id], undefined, `the As-Built's link ${r.id}: gone`);
    assert.deepEqual(await o.page.evaluate(() => window.__polecam.pfAuto.links()), {}, 'no link left');
    assert.deepEqual(o.errors, []);
  } finally { await o.ctx.close(); }
  o = await open();
  try {
    const built = await addBuilt(o.page), S0 = await store(o.page);
    const done = o.page.evaluate((n) => window.__polecam.pfAuto.del(n), PLAN); assert.ok(await A.asked(o.page, 8000), 'Delete asks first'); await A.press(o.page, 'Delete'); await done; await o.page.waitForTimeout(800);
    assert.equal(await o.page.evaluate((n) => window.__polecam.S.projects.includes(n), PLAN), false, 'the As-Plan is gone (Recently deleted)');
    const S = await store(o.page), L = await o.page.evaluate(() => window.__polecam.pfAuto.links());
    for (const r of built) { assert.deepEqual(S[r.id], { pic: true, link: '' }, `${r.id}: its own copy now`); assert.equal(L[r.id], undefined); }
    for (const r of o.plan) assert.equal(S[r.id], undefined, `the As-Plan's ${r.id}: let go (nothing shows it now)`);
    assert.equal(S[XP] && S[XP].pic, true, 'the As-Plan\'s photo 2: kept (the As-Built shows it)');
    for (const r of built) assert.equal(await o.page.evaluate((id) => window.__polecam.cef.has(id), r.id), true, 'each As-Built record shows its photo');
    assert.equal(pics(S), pics(S0), 'as many pictures kept as before');
    assert.deepEqual(o.errors, []);
  } finally { await o.ctx.close(); }
});
