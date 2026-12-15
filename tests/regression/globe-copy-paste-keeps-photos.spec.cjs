/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw (asked for with the photos of a KMZ, 14 Dec): Copy, Cut and Paste of pins and folders (2.45.56) must keep their photos.
   A pasted pin names the same kept photos as the one it was copied from (the Globe's own key in its description), so its balloon shows them
   and Export KMZ writes them; a cut and pasted one keeps them where it goes; a copy still shows them when the original was deleted before the
   paste; a description made longer than 16,000 characters by the keys of its photos is pasted and kept whole.
   The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 6; no change of its own: the keys travel in the description, and the
   clean-up of item 5 counts a copy not yet pasted as using its photos). It fails on Beta 7.56 (no photo kept at all).
   Run: node --test tests/regression/globe-copy-paste-keeps-photos.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const pics = async (page, name, nth) => { const q = await page.evaluate(([n, k]) => { const g = window.__polecam.globe, it = g.G.items.filter((x) => x.name === n)[k || 0]; return it ? it.id : null; }, [name, nth]); assert.ok(q, name);
  await page.evaluate((id) => window.__polecam.globe.show(id), q); await page.waitForTimeout(700); const b = await T.ball(page); return b ? b.pics.filter((p) => p.ok).length : -1; };

test('Copy, Cut and Paste keep the photos: a pasted folder\'s pins show them and export them; a cut pin keeps them where it goes; a copy shows them after the original is deleted; a long description is kept whole', async () => {
  const { ctx, page, errors } = await T.open();
  const A = await T.jpeg(page, 64, 48, '#c92a2a', 'ONE'), B = await T.jpeg(page, 64, 48, '#1864ab', 'TWO'), C = await T.jpeg(page, 64, 48, '#2b8a3e', 'THREE');
  const many = Array.from({ length: 300 }, () => '<img src="f/c.jpg"/>').join('') + 'DEMO long notes '.repeat(500); // (read: 16,000 characters at most; with the keys written in: longer)
  const kmz = T.kmz(T.kmlOf('DEMO SITES', [
    { name: 'DEMO P-1', lat: 7.1010, lon: 125.6010, desc: '<img src="files/a.jpg" width="320"/><br/><img src="files/b.jpg" width="320"/><br/>Existing' },
    { name: 'DEMO P-2', lat: 7.1012, lon: 125.6014, desc: '<img src="files/b.jpg" width="320"/>Its photo' },
    { name: 'DEMO LONG', lat: 7.1014, lon: 125.6018, desc: many.slice(0, 16000) },
  ]), [{ name: 'files/a.jpg', data: A }, { name: 'files/b.jpg', data: B }, { name: 'f/c.jpg', data: C }]);
  await page.click('#ggBtn'); await T.give(page, 'DEMO sites.kmz', kmz); await T.importNow(page);
  await T.give(page, 'DEMO other.kml', T.kmlOf('DEMO OTHER', [{ name: 'DEMO O-1', lat: 7.1030, lon: 125.6030, desc: 'No photo' }]), 'application/vnd.google-earth.kml+xml'); await T.importNow(page); // (another folder, to paste into)
  const desc0 = Object.fromEntries((await T.G(page)).filter((x) => x.type === 'pin').map((x) => [x.name, x.desc]));
  assert.ok(desc0['DEMO LONG'].length > 16000, `the long one is longer than 16,000 with its keys (${desc0['DEMO LONG'].length})`);
  // 1. the folder copied and pasted: the same keys, the photos shown
  await T.rowMenu(page, 'DEMO SITES'); await T.pick(page, 'Copy'); await page.evaluate(() => window.__polecam.globe.paste(null)); await page.waitForTimeout(200);
  const it = await T.G(page), copies = it.filter((x) => x.type === 'pin' && x.name !== 'DEMO O-1'); assert.equal(copies.length, 6);
  for (const n of ['DEMO P-1', 'DEMO P-2', 'DEMO LONG']) { const two = copies.filter((x) => x.name === n); assert.equal(two.length, 2, n); assert.equal(two[1].desc, desc0[n], `${n}: the pasted one names the same photos`); assert.notEqual(two[1].id, two[0].id); }
  await T.view(page, 7.1013, 125.6015, 17); await page.waitForTimeout(300);
  assert.equal(await pics(page, 'DEMO P-1', 1), 2, 'the pasted DEMO P-1 shows its two photos'); assert.equal(await pics(page, 'DEMO P-2', 1), 1);
  // 2. the pasted folder exported alone: its photos in files/
  const top = it.filter((x) => x.type === 'folder' && x.name === 'DEMO SITES'); assert.equal(top.length, 2);
  await page.evaluate(() => { const b = document.querySelector('.leaflet-popup.gg-pop .leaflet-popup-close-button'); if (b) b.click(); });
  await page.evaluate((id) => { const g = window.__polecam.globe; g.G.sel = id; }, top[1].id);
  const rows = await page.$$(`${T.rowSel('DEMO SITES')} .nm`); assert.equal(rows.length, 2); await rows[1].click({ button: 'right' }); await page.waitForTimeout(100); await T.pick(page, 'Export this folder as KMZ');
  await T.until(page, () => !document.getElementById('ggKmz').hidden); assert.match(await page.textContent('#ggKmzSum'), / 3 photos of the descriptions go into the KMZ \(files\/\)\./);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); const z = await T.readKmz(new Uint8Array(fs.readFileSync(await dl.path())));
  assert.deepEqual(z.names.filter((n) => /\.jpg$/.test(n)).sort(), ['files/a.jpg', 'files/b.jpg', 'files/c.jpg']); assert.ok(z.files['files/a.jpg'].equals(A) && z.files['files/c.jpg'].equals(C)); assert.ok(!z.kml.includes('gimg:'));
  await page.click('#ggKmzClose');
  // 3. a pin cut and pasted into another folder: the same keys there, the photo shown
  const p2 = (await T.G(page)).filter((x) => x.name === 'DEMO P-2')[0];
  await page.evaluate((id) => { const g = window.__polecam.globe; g.copy([id], true); }, p2.id); await page.evaluate((id) => window.__polecam.globe.paste(id), (await T.G(page)).find((x) => x.type === 'folder' && x.name === 'DEMO OTHER').id);
  const moved = (await T.G(page)).find((x) => x.id === p2.id); assert.notEqual(moved.parent, p2.parent, 'it went into the other folder'); assert.equal(moved.desc, desc0['DEMO P-2']); assert.equal(await pics(page, 'DEMO P-2', 0), 1);
  // 4. copied, the original deleted (all of its folder), then pasted: the photos still show
  const p1 = (await T.G(page)).filter((x) => x.name === 'DEMO P-1')[0];
  await page.evaluate((id) => window.__polecam.globe.copy([id], false), p1.id);
  await T.rowMenu(page, 'DEMO SITES'); await T.pick(page, 'Delete'); await T.until(page, () => !document.getElementById('askBox').hidden); await page.click('#askBox .row button:has-text("Delete")'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__polecam.globe.paste(null)); await page.waitForTimeout(200);
  assert.equal(await pics(page, 'DEMO P-1', 1), 2, 'the copy pasted after its original was deleted still shows both photos');
  // 5. kept after a reload: the long description whole, the keys as they were
  await page.reload(); await T.boot(page); await page.click('#ggBtn');
  const after2 = await T.G(page); for (const x of after2.filter((y) => y.type === 'pin')) assert.equal(x.desc, desc0[x.name], `${x.name} after a reload`);
  assert.equal(after2.filter((x) => x.name === 'DEMO LONG').length, 1); assert.equal((await T.kept(page)).length, 3);
  assert.deepEqual(errors, []); await ctx.close();
});
