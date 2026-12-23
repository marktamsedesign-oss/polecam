/* REGRESSION TEST. Found: 2026-12-23 (the owner, with a picture of a project folder's menu: "allow the user to edit project details"). Fixed in: Beta 7.68 / 2.45.69.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up. Run: node --test tests/regression/edit-project-details.spec.cjs
   What it guards: a project folder's menu has "Edit project details…" (Territory, Project Name, Serial Number, PLA ID, Site name). Save writes what
   was changed on every task of the project, and only that; the folder's name and territory follow (a folder the user named keeps its name); the
   projects' own names and records are not touched; other projects are not touched; Undo brings all of it back; Cancel, Esc and a Save with nothing
   changed do nothing; details another project has already are said. A phone too. Browser test (Playwright), local server on a free port. */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const P = require('./_pane.cjs');
let env; before(async () => { env = await P.start(); }); after(async () => { if (env) await env.stop(); });

const open = async (dev) => { const o = await env.open({ dev, projects: P.projects(), project: P.NAME.AP, settings: { territories: ['T3', 'T5'], ...(dev === P.COMPUTER ? { pane: { open: true, show: {} } } : {}) } }); await o.page.evaluate(() => { const b = document.getElementById('pfMoveOk'); if (b && b.offsetParent) b.click(); }); await o.page.waitForTimeout(300); return o; };
const state = (page) => page.evaluate(() => { const S = window.__polecam.S, F = new Map(S.projFolders.map((f) => [f.id, f])), D = {};
  for (const n of S.projects) { const m = S.meta[n] || {}, f = F.get(m.folder); D[n] = { d: (m.siteFields || []).map((x) => x[1]), s: [m.serial, m.plaId, m.siteName], t: m.territory || '', f: f ? f.name : '', up: f && F.get(f.parent) ? F.get(f.parent).name : '' }; }
  return { D, recs: window.__polecam.points.map((p) => [p.id, p.project, p.updated]).sort() }; });
const start = async (page, key) => { await P.rightClick(page, key); await P.pick(page, 'Edit project details…'); };
const field = (page, i, v) => page.fill(`#pfEditFields input >> nth=${i}`, v);
const shut = (page) => page.evaluate(() => document.getElementById('pfEdit').hidden);

test('a computer: the details changed on every task of the project, the folder and its territory follow, nothing else; Undo brings it back', async () => {
  const { ctx, page, errors } = await open(P.COMPUTER), A = P.fname('A'), was = await state(page);
  await start(page, A);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#pfEditFields input')].map((x) => x.value)), P.DET.A.slice(0, 4), 'what it has now');
  assert.equal(await page.getAttribute('#pfEditTerr .chip[data-t="T3"]', 'aria-pressed'), 'true');
  assert.match(await page.textContent('#pfEditFor'), /^Saved on all 2 of its tasks: /);
  await field(page, 1, 'SN-0009'); await field(page, 3, 'ALPHA EAST'); await page.click('#pfEditTerr .chip[data-t="T7"]');
  const nf = 'DEMO FIBER BUILD 2026_SN-0009_DEMO101_ALPHA EAST'; assert.equal(await page.textContent('#pfEditName'), nf, 'the new name of the folder, as it is typed');
  await page.click('#pfEditSave'); await page.waitForTimeout(400); assert.equal(await shut(page), true);
  let now = await state(page);
  for (const n of [P.NAME.AP, P.NAME.AB]) assert.deepEqual(now.D[n], { d: ['DEMO FIBER BUILD 2026', 'SN-0009', 'DEMO101', 'ALPHA EAST'], s: ['SN-0009', 'DEMO101', 'ALPHA EAST'], t: 'T7', f: nf, up: 'Territory T7' }, n);
  for (const n of [P.NAME.BP, P.NAME.CP]) assert.deepEqual(now.D[n], was.D[n], `${n}: another project, not touched`);
  assert.deepEqual(now.recs, was.recs, 'no record touched');
  await page.click('#ppUndoBtn'); await page.waitForTimeout(400); now = await state(page); assert.deepEqual(now, was, 'Undo: all of it as it was');
  // kept after the app is opened again
  await start(page, A); await field(page, 2, 'DEMO777'); await page.click('#pfEditSave'); await page.waitForTimeout(400);
  await page.reload(); await page.waitForFunction(() => window.__gesaaUp && window.__polecam.points.length > 0); await page.waitForTimeout(800);
  now = await state(page); assert.equal(now.D[P.NAME.AB].s[1], 'DEMO777'); assert.equal(now.D[P.NAME.AB].f, 'DEMO FIBER BUILD 2026_SN-0001_DEMO777_ALPHA HILLS');
  assert.deepEqual(errors, []); await ctx.close();
});

test('a computer: Cancel, Esc and a Save with nothing changed do nothing; the same details as another project are said; a folder the user named keeps its name', async () => {
  const { ctx, page, errors } = await open(P.COMPUTER), A = P.fname('A'), was = await state(page);
  await start(page, A); await field(page, 3, 'SOMEWHERE ELSE'); await page.click('#pfEditCancel'); assert.equal(await shut(page), true);
  await start(page, A); await field(page, 3, 'SOMEWHERE ELSE'); await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.equal(await shut(page), true, 'Esc closes it');
  await start(page, A); await page.click('#pfEditSave'); await page.waitForTimeout(200); assert.equal(await shut(page), true);
  assert.deepEqual(await state(page), was, 'nothing changed');
  await start(page, A); assert.equal(await page.isVisible('#pfEditSame'), false);
  await field(page, 1, 'SN-0002'); await field(page, 2, 'DEMO102'); await field(page, 3, 'BRAVO CREEK'); assert.equal(await page.isVisible('#pfEditSame'), true, 'another project has these details');
  assert.ok((await page.textContent('#pfEditSame')).includes(P.fname('B'))); await page.click('#pfEditCancel');
  await page.evaluate((n) => { const S = window.__polecam.S; S.projFolders.find((x) => x.name === n).name = 'My own folder'; window.__polecam.persist(); }, A); await page.reload(); await page.waitForFunction(() => window.__gesaaUp && window.__polecam.points.length > 0); await page.waitForTimeout(800);
  await start(page, 'My own folder'); assert.equal(await page.isVisible('#pfEditOwn'), true); await field(page, 3, 'ALPHA WEST'); await page.click('#pfEditSave'); await page.waitForTimeout(400);
  const now = await state(page); assert.deepEqual([now.D[P.NAME.AP].f, now.D[P.NAME.AP].s[2], now.D[P.NAME.AB].s[2]], ['My own folder', 'ALPHA WEST', 'ALPHA WEST']);
  assert.deepEqual(errors, []); await ctx.close();
});

test('a phone: from the folder\'s details card; the form fits, its buttons 40 px or more; saved', async () => {
  const { ctx, page, errors } = await open(P.PHONE);
  await page.evaluate(() => document.getElementById('projectBtn').click()); await page.waitForTimeout(700);
  await page.evaluate((n) => [...document.querySelectorAll('#taskList .pf-fold')].find((r) => r.querySelector('.pf-nm').textContent === n).querySelector('.pf-nm').click(), P.fname('B')); await page.waitForTimeout(300);
  await page.click('#pfInfoEdit'); await page.waitForTimeout(300);
  const box = await page.evaluate(() => { const d = document.getElementById('pfEdit'), b = d.getBoundingClientRect(), s = document.getElementById('pfEditSave').getBoundingClientRect(); return { l: b.left, r: b.right, wide: d.scrollWidth - d.clientWidth, h: s.height, w: innerWidth }; });
  assert.ok(box.l >= 0 && box.r <= box.w && box.wide <= 0 && box.h >= 40, JSON.stringify(box));
  await field(page, 3, 'BRAVO NORTH'); await page.evaluate(() => document.getElementById('pfEditSave').click()); await page.waitForTimeout(400);
  const now = await state(page); assert.deepEqual([now.D[P.NAME.BP].s[2], now.D[P.NAME.BP].f], ['BRAVO NORTH', 'DEMO FIBER BUILD 2026_SN-0002_DEMO102_BRAVO NORTH']);
  assert.deepEqual(errors, []); await ctx.close();
});
