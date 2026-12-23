/* Regression test (found 2026-12-14 in the Dec 14 app scan, item C7; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the Globe's plan lived only in that browser (its own database on the computer), in no backup: a browser cleared or a
   computer changed, and the plan was gone, with its photos and icons. Now the Layers' menu (a right-click on their empty part) has Back up
   the Globe (one ZIP: the items as they are, and each photo and icon kept with the plan, once) and Restore the Globe from a backup…; and the
   project's own backup made on a computer holds the Globe too, offered again when that backup is restored on a computer. Onto an empty
   Globe it is put back as it was; onto a plan it asks Keep both, Replace or Cancel; the same plan asks nothing. A phone's backups, an older
   backup and a project's share are as before. Nothing of it in the app log but counts.
   Changed on purpose in 7.57 (no merge, part 1 of the prompt): a backup of a project already on this computer asks "… is already on this
   phone" (Cancel, Keep both, Replace) before anything else; the test answers Replace, then the Globe's own question follows.
   The Globe is a computer's: tried at 1366 × 768 (and a phone's screen, where nothing of it is).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (the scan's C7, with part A).
   Run: node --test tests/regression/globe-backup-and-restore.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

/** A made-up plan: a pin with a photo, a pin with its own icon, a polygon with a hole, in a folder of its own (the KMZ's). */
async function plan(page) {
  const PH = await T.jpeg(page, 64, 48, '#c92a2a', 'BAK'), IC = T.png(24, 24, [200, 40, 40]);
  const poly = '<Placemark><name>DEMO B-POLY</name><Polygon><outerBoundaryIs><LinearRing><coordinates>125.6000,7.1000,0 125.6040,7.1000,0 125.6040,7.1040,0 125.6000,7.1040,0 125.6000,7.1000,0</coordinates></LinearRing></outerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>125.6010,7.1010,0 125.6020,7.1010,0 125.6020,7.1020,0 125.6010,7.1010,0</coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>';
  const kml = T.kmlOf('DEMO BAK', [
    { name: 'DEMO B-1', lat: 7.1012, lon: 125.6012, desc: '<img src="files/bak.jpg" width="200"/><br/>Existing pole' },
    { name: 'DEMO B-2', lat: 7.1014, lon: 125.6014, more: '<Style><IconStyle><Icon><href>files/ic.png</href></Icon></IconStyle></Style>' },
  ]).replace('</Document>', `${poly}</Document>`);
  return { kmz: T.kmz(kml, [{ name: 'files/bak.jpg', data: PH }, { name: 'files/ic.png', data: IC }]), PH, IC, hP: await T.GC.picHash(new Uint8Array(PH)), hI: await T.GC.picHash(new Uint8Array(IC)) };
}
const layMenu = async (page) => { await page.click('#ggLayT', { button: 'right' }); await page.waitForTimeout(100); };
const menu = (page) => page.evaluate(() => [...document.querySelectorAll('#ggCtx button')].map((b) => b.textContent.trim()));
const zipOf = async (u8) => { const dir = await T.GC.zipDir(u8), files = {}; for (const e of dir) files[e.name] = Buffer.from(await T.GC.zipRead(u8, e)); return { names: dir.map((e) => e.name), files }; };
const asked = (page) => page.evaluate(() => (document.getElementById('askBox').hidden ? null : { title: document.getElementById('askTitle').textContent, text: document.getElementById('askText').textContent, btns: [...document.querySelectorAll('#askBox .row button')].map((b) => b.textContent.trim()) }));
const answer = async (page, label) => { await page.click(`#askBox .row button:text-is("${label}")`); };
const quiet = (page) => T.until(page, () => !window.GeGlobe.busy() && document.getElementById('ggImp').hidden, null, 60);
/** Restore the Globe from a backup…, from the Layers' menu, with a file. */
async function restore(page, name, buf) {
  await layMenu(page); const [fc] = await Promise.all([page.waitForEvent('filechooser'), T.pick(page, 'Restore the Globe from a backup…')]);
  await fc.setFiles({ name, mimeType: 'application/zip', buffer: Buffer.from(buf) }); await page.waitForTimeout(400);
}
const plain = (L) => JSON.parse(JSON.stringify(L));

test('Back up the Globe: one ZIP with the plan as it is and each picture once; restored as it was on another computer, kept after a reload; the same backup asks nothing; Keep both; Replace (the pictures of the plan that went are deleted); a file that is no backup is said', async () => {
  const one = await T.open(); let page = one.page;
  const P = await plan(page); await page.click('#ggBtn'); await T.give(page, 'DEMO bak.kmz', P.kmz); await T.importNow(page);
  const G1 = plain(await T.G(page)); assert.equal(G1.length, 4); assert.equal(G1.find((x) => x.name === 'DEMO B-2').ic, P.hI); assert.equal(G1.find((x) => x.name === 'DEMO B-POLY').holes.length, 1);
  await layMenu(page); assert.deepEqual((await menu(page)).slice(-2), ['Back up the Globe', 'Restore the Globe from a backup…']);
  await T.toasts(page); const [dl] = await Promise.all([page.waitForEvent('download'), T.pick(page, 'Back up the Globe')]);
  assert.match(dl.suggestedFilename(), /^Globe_BACKUP_\d{4}-\d{2}-\d{2}\.zip$/);
  const BAK = fs.readFileSync(await dl.path()), Z = await zipOf(new Uint8Array(BAK));
  assert.deepEqual(Z.names, ['globe/globe.json', 'globe/items/0.json', ...[[P.hP, 'jpg'], [P.hI, 'png']].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([h, e]) => `globe/img/${h}.${e}`)]);
  const head = JSON.parse(Z.files['globe/globe.json']); assert.deepEqual([head.kind, head.v, head.n, head.pics.map((p) => p.h).sort()], ['globe', 1, 4, [P.hP, P.hI].sort()]);
  assert.deepEqual(JSON.parse(Z.files['globe/items/0.json']), G1, 'the items as they are'); assert.ok(Z.files[`globe/img/${P.hP}.jpg`].equals(P.PH)); assert.ok(Z.files[`globe/img/${P.hI}.png`].equals(P.IC), 'each picture byte for byte');
  assert.ok((await T.toasts(page)).some((t) => /^Globe backup saved: 4 items, 2 pictures \(\d+ KB\)\.$/.test(t)));
  await page.waitForTimeout(1700); const log1 = await page.evaluate(() => localStorage.getItem('polecam.log') || ''); assert.match(log1, /globe\.backup/); assert.ok(!/DEMO B/.test(log1), 'no name in the log');
  assert.deepEqual(one.errors, []); await one.ctx.close();

  // another computer: an empty Globe; the plan put back as it was, its pictures with it, kept after a reload
  const two = await T.open(); page = two.page; await page.click('#ggBtn'); assert.equal((await T.G(page)).length, 0);
  await restore(page, 'Globe_BACKUP.zip', BAK);
  const q = await asked(page); assert.equal(q.title, 'Restore the Globe?'); assert.deepEqual(q.btns, ['Cancel', 'Restore']); assert.match(q.text, /holds a Globe plan of 4 items and 2 pictures \(photos and icons\)\. The Globe is empty/);
  await T.toasts(page); await answer(page, 'Restore'); await quiet(page); await page.evaluate(() => window.__polecam.globe.saveNow());
  assert.deepEqual(plain(await T.G(page)), G1, 'as it was: ids, folders, order, looks, the photo, the icon, the hole');
  assert.deepEqual((await T.kept(page)).map((k) => k.h).sort(), [P.hP, P.hI].sort()); assert.ok((await T.toasts(page)).includes('The Globe’s plan was restored: 4 items, 2 pictures.'));
  await T.boot(page); assert.deepEqual(plain(await T.G(page)), G1, 'kept after a reload');
  // the same backup again (through Import): nothing to restore, nothing asked
  await page.click('#ggBtn'); await T.toasts(page); await page.setInputFiles('#ggFile', { name: 'Globe_BACKUP.zip', mimeType: 'application/zip', buffer: BAK }); await page.waitForTimeout(600);
  assert.equal(await asked(page), null); assert.ok((await T.toasts(page)).includes('The Globe’s plan is the same as in this backup: nothing to restore.'));
  // a plan that differs: Keep both puts the backup's in a folder of its own, at the end
  const O = await T.jpeg(page, 64, 48, '#1864ab', 'OTHER'), hO = await T.GC.picHash(new Uint8Array(O)), OK = T.kmz(T.kmlOf('DEMO OTHER', [{ name: 'DEMO O-1', lat: 7.2, lon: 125.7, desc: '<img src="files/o.jpg"/>Other' }]), [{ name: 'files/o.jpg', data: O }]);
  await T.give(page, 'DEMO other.kmz', OK); await T.importNow(page); const n2 = (await T.G(page)).length; assert.equal(n2, 6);
  await restore(page, 'Globe_BACKUP.zip', BAK); const q2 = await asked(page); assert.deepEqual(q2.btns, ['Keep both', 'Replace', 'Cancel']); assert.match(q2.text, /The Globe has a plan of 6 items now/);
  await answer(page, 'Cancel'); await page.waitForTimeout(300); assert.equal((await T.G(page)).length, 6, 'Cancel: nothing changed');
  await restore(page, 'Globe_BACKUP.zip', BAK); await answer(page, 'Keep both'); await quiet(page);
  const G3 = await T.G(page), top = G3[6]; assert.equal(G3.length, 6 + 1 + 4); assert.match(top.name, /^Globe backup of \d{4}-\d{2}-\d{2}$/); assert.equal(top.parent, null);
  const under = G3.slice(7); assert.deepEqual(under.map((x) => x.name), G1.map((x) => x.name)); assert.ok(under.every((x) => !G1.some((y) => y.id === x.id)), 'new ids');
  assert.equal(under.find((x) => x.name === 'DEMO BAK').parent, top.id); assert.equal(under.find((x) => x.name === 'DEMO B-2').ic, P.hI);
  // Replace: the backup's plan in place of this one; the photo only the plan that went used is deleted
  await restore(page, 'Globe_BACKUP.zip', BAK); await answer(page, 'Replace'); await quiet(page); await page.evaluate(() => window.__polecam.globe.saveNow()); await page.waitForTimeout(2200);
  assert.deepEqual(plain(await T.G(page)), G1); assert.deepEqual((await T.kept(page)).map((k) => k.h).sort(), [P.hP, P.hI].sort(), `the photo of DEMO O-1 (${hO.slice(0, 6)}) deleted, the others kept`);
  // a file that is no backup: said, nothing changed
  await T.toasts(page); await restore(page, 'DEMO other.kmz', OK); assert.equal(await asked(page), null);
  assert.ok((await T.toasts(page)).some((t) => /^This file is not a backup of the Globe\./.test(t))); assert.equal((await T.G(page)).length, 4);
  await layMenu(page); const [fc] = await Promise.all([page.waitForEvent('filechooser'), T.pick(page, 'Restore the Globe from a backup…')]);
  await fc.setFiles({ name: 'DEMO plain.kml', mimeType: 'application/vnd.google-earth.kml+xml', buffer: Buffer.from(T.kmlOf('DEMO K', [{ name: 'DEMO K1', lat: 7.1, lon: 125.6 }])) });
  await T.until(page, () => !document.getElementById('ggImp').hidden && document.getElementById('ggImpNo').textContent === 'Close');
  assert.match(await page.textContent('#ggImpSum'), /^This file is not a backup of the Globe\./); await page.click('#ggImpNo'); assert.equal((await T.G(page)).length, 4);
  await page.waitForTimeout(1700); const log2 = await page.evaluate(() => localStorage.getItem('polecam.log') || ''); assert.match(log2, /globe\.restore/); assert.ok(!/DEMO (B|O|BAK|OTHER)/.test(log2), 'no name in the log');
  assert.deepEqual(two.errors, []); await two.ctx.close();
});

test('the project\'s backup made on a computer holds the Globe and gives it back with the project on another computer; a share, an older backup and a phone are as before', async () => {
  const one = await T.open(); let page = one.page;
  const P = await plan(page); await page.click('#ggBtn'); await T.give(page, 'DEMO bak.kmz', P.kmz); await T.importNow(page); const G1 = plain(await T.G(page));
  await page.evaluate(() => document.getElementById('doBackup').click()); await T.until(page, () => /_BACKUP\.zip/.test(document.getElementById('resultName').textContent), null, 60);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.evaluate(() => document.getElementById('resSave').click())]);
  const BAK = fs.readFileSync(await dl.path()), Z = await zipOf(new Uint8Array(BAK));
  assert.ok(Z.names.includes('points.json') && Z.names.includes('globe/globe.json') && Z.names.includes('globe/items/0.json') && Z.names.includes(`globe/img/${P.hP}.jpg`) && Z.names.includes(`globe/img/${P.hI}.png`), Z.names.join(' '));
  const pj = JSON.parse(Z.files['points.json']); assert.equal(pj.project, T.A); assert.equal(pj.points.length, 4);
  // a share and the backup as tests ask for it (projectZip) carry nothing of the Globe
  assert.ok(!(await page.evaluate(() => window.__polecam.backupNames())).some((n) => n.startsWith('globe/')), 'the project\'s file for others: no Globe');
  const OLD = Buffer.from(await page.evaluate(() => window.__polecam.drwShare.backup()), 'base64'); assert.ok(!(await zipOf(new Uint8Array(OLD))).names.some((n) => n.startsWith('globe/')));
  assert.deepEqual(one.errors, []); await one.ctx.close();

  // another computer: Restore a backup… of the project: the project as before, then the Globe, asked
  const two = await T.open(); page = two.page; await page.click('#ggBtn');
  await page.setInputFiles('#restoreInput', { name: 'DEMO_PLAN_A_BACKUP.zip', mimeType: 'application/zip', buffer: BAK });
  // (7.57, no merge) the project is on this computer already: the backup asks first, like any backup of a project already here
  await T.until(page, () => !document.getElementById('askBox').hidden, null, 60);
  const q0 = await asked(page); assert.equal(q0.title, `${T.A} is already on this computer`); assert.deepEqual(q0.btns, ['Cancel', 'Keep both', 'Replace']);
  await answer(page, 'Replace'); await T.until(page, () => !document.getElementById('askBox').hidden && /Globe/.test(document.getElementById('askTitle').textContent), null, 60);
  const q = await asked(page); assert.equal(q.title, 'This backup holds the Globe too'); assert.deepEqual(q.btns, ['Cancel', 'Restore']);
  await answer(page, 'Restore'); await quiet(page); await page.evaluate(() => window.__polecam.globe.saveNow());
  assert.deepEqual(plain(await T.G(page)), G1); assert.deepEqual((await T.kept(page)).map((k) => k.h).sort(), [P.hP, P.hI].sort());
  // an older backup (no Globe in it): restored as before, nothing asked, the Globe as it is
  await page.setInputFiles('#restoreInput', { name: 'DEMO_OLD_BACKUP.zip', mimeType: 'application/zip', buffer: OLD });
  await T.until(page, () => !document.getElementById('askBox').hidden, null, 60); assert.equal((await asked(page)).title, `${T.A} is already on this computer`);
  await answer(page, 'Replace'); await page.waitForTimeout(2500);
  assert.equal(await asked(page), null, 'nothing of the Globe asked'); assert.deepEqual(plain(await T.G(page)), G1);
  assert.deepEqual(two.errors, []); await two.ctx.close();

  // a phone: its backup holds no Globe, and the computer's backup restores the project only
  const ph = await T.open({ phone: true }); page = ph.page;
  assert.deepEqual(await page.evaluate(async () => [await window.GeGlobe.backupWith([{ name: 'points.json', data: '{}' }]), await window.GeGlobe.restoreKind(new File([new Uint8Array(0)], 'x.zip'))]), [null, '']);
  await page.evaluate(() => { window.__toasts = []; }); await page.setInputFiles('#restoreInput', { name: 'DEMO_PLAN_A_BACKUP.zip', mimeType: 'application/zip', buffer: BAK });
  await T.until(page, () => !document.getElementById('askBox').hidden, null, 60); assert.equal((await asked(page)).title, `${T.A} is already on this phone`);
  await answer(page, 'Replace'); await page.waitForTimeout(2500);
  assert.equal(await asked(page), null, 'nothing of the Globe asked'); assert.equal((await T.G(page)).length, 0, 'nothing of the Globe on a phone');
  assert.deepEqual(ph.errors, []); await ph.ctx.close();
});
