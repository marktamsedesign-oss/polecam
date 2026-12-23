/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the photos of an imported KMZ were kept and shown in the Globe, but Export KMZ left them out: the KMZ made from the
   plan had no files/ for them, and its descriptions named them by the Globe's own key (gimg:…), which means nothing in Google Earth.
   Export KMZ now writes each kept photo into files/ of the KMZ, once however many pins show it, under the name its file had (a second
   photo of the same name: name_2.jpg), stored as it is kept, and writes the descriptions' src back to files/<its name>. A picture that is
   not kept on this computer is said in the box and left out. Imported again (another computer), the KMZ gives the same photos back.
   The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 4).
   Run: node --test tests/regression/globe-export-writes-photos-back.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

/** Export KMZ pressed in the box that is open: the file saved, its bytes. */
async function save(page) { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); return { name: dl.suggestedFilename(), u8: new Uint8Array(fs.readFileSync(await dl.path())) }; }

test('Export KMZ: the kept photos go into files/ of the KMZ, each once, byte for byte, under their own names; the descriptions point at them; imported again, the same photos come back', async () => {
  const { ctx, page, errors } = await T.open();
  const A = await T.jpeg(page, 64, 48, '#c92a2a', 'ONE'), B = await T.jpeg(page, 64, 48, '#1864ab', 'TWO'), C = await T.jpeg(page, 64, 48, '#2b8a3e', 'OTHER');
  const hA = await T.GC.picHash(new Uint8Array(A)), hB = await T.GC.picHash(new Uint8Array(B)), hC = await T.GC.picHash(new Uint8Array(C));
  // two KMZ files: the second has another photo under the same name as one of the first
  const k1 = T.kmz(T.kmlOf('DEMO ONE', [
    { name: 'DEMO GT-1001', lat: 7.1010, lon: 125.6010, desc: '<img src="files/DEMO-1001.jpg" width="320"/><br/><img src="files/DEMO%20SITE%202.jpg" width="320"/><br/><img src="files/NOT-THERE.jpg"/><br/>Existing' },
    { name: 'DEMO GT-1002', lat: 7.1012, lon: 125.6014, desc: '<img src="files/DEMO-1001.jpg" width="320"/>The same photo again' },
  ]), [{ name: 'files/DEMO-1001.jpg', data: A }, { name: 'files/DEMO SITE 2.jpg', data: B }]);
  const k2 = T.kmz(T.kmlOf('DEMO TWO', [{ name: 'DEMO GT-2001', lat: 7.1020, lon: 125.6020, desc: '<img src="files/DEMO-1001.jpg" width="320"/>Another place' }]), [{ name: 'files/DEMO-1001.jpg', data: C }]);
  await page.click('#ggBtn');
  await T.give(page, 'DEMO one.kmz', k1); await T.importNow(page); await T.give(page, 'DEMO two.kmz', k2); await T.importNow(page);
  assert.deepEqual((await T.kept(page)).map((k) => k.h).sort(), [hA, hB, hC].sort());
  // the box says what goes in
  await page.click('#ggBar [data-g="kmz"]'); await T.until(page, () => !document.getElementById('ggKmz').hidden);
  assert.match(await page.textContent('#ggKmzSum'), / 3 photos of the descriptions go into the KMZ \(files\/\)\./);
  assert.ok(!(await page.inputValue('#ggKmzText')).includes('gimg:'), 'the KML shown has no key of the Globe in it');
  await T.toasts(page); const all = await save(page);
  assert.match(await page.textContent('#ggKmzSay'), /\.kmz saved \(.*, with 3 photos\)\. Open it in Google Earth\./);
  // the zip: doc.kml, the pins' icons, and each photo once, stored, byte for byte, under the name its file had (the second of a name: _2)
  const z = await T.readKmz(all.u8), dir = await T.GC.zipDir(all.u8), photos = z.names.filter((n) => /\.jpg$/.test(n)).sort();
  assert.deepEqual(photos, ['files/DEMO SITE 2.jpg', 'files/DEMO-1001.jpg', 'files/DEMO-1001_2.jpg']);
  assert.ok(dir.filter((e) => /\.jpg$/.test(e.name)).every((e) => e.method === 0), 'a photo is stored as it is (it is packed already)');
  const byHash = {}; for (const n of photos) byHash[await T.GC.picHash(new Uint8Array(z.files[n]))] = n;
  assert.deepEqual(byHash, { [hA]: 'files/DEMO-1001.jpg', [hB]: 'files/DEMO SITE 2.jpg', [hC]: 'files/DEMO-1001_2.jpg' }, 'each photo is the one it was, byte for byte');
  assert.ok(z.files['files/DEMO-1001.jpg'].equals(A) && z.files['files/DEMO SITE 2.jpg'].equals(B) && z.files['files/DEMO-1001_2.jpg'].equals(C));
  // the descriptions: each key written as the file it is now; the one not kept as it was written; no key of the Globe anywhere
  assert.ok(!z.kml.includes('gimg:'), 'no key of the Globe in the KMZ');
  const d = (n) => z.read.items.find((x) => x.name === n).desc;
  assert.equal(d('DEMO GT-1001'), '<img src="files/DEMO-1001.jpg" width="320"/><br/><img src="files/DEMO%20SITE%202.jpg" width="320"/><br/><img src="files/NOT-THERE.jpg"/><br/>Existing');
  assert.equal(d('DEMO GT-1002'), '<img src="files/DEMO-1001.jpg" width="320"/>The same photo again'); assert.equal(d('DEMO GT-2001'), '<img src="files/DEMO-1001_2.jpg" width="320"/>Another place');
  // the log: how many, no name
  await page.waitForTimeout(1700); const logged = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.match(logged, /globe\.export/); assert.ok(!/DEMO-1001|DEMO SITE|DEMO GT|DEMO ONE|DEMO TWO/.test(logged), 'no name of a photo, a pin or a file in the log');
  await page.click('#ggKmzClose');
  // one element exported alone carries only its photos (and the name is free again for it)
  await T.rowMenu(page, 'DEMO GT-2001'); await T.pick(page, 'Export this pin as KMZ'); await T.until(page, () => !document.getElementById('ggKmz').hidden);
  assert.match(await page.textContent('#ggKmzSum'), / 1 photo of the descriptions goes into the KMZ \(files\/\)\./);
  const one = await T.readKmz((await save(page)).u8); assert.deepEqual(one.names.filter((n) => /\.jpg$/.test(n)), ['files/DEMO-1001.jpg']); assert.ok(one.files['files/DEMO-1001.jpg'].equals(C));
  assert.equal(one.read.items.find((x) => x.name === 'DEMO GT-2001').desc, '<img src="files/DEMO-1001.jpg" width="320"/>Another place');
  await page.click('#ggKmzClose');
  // a photo no longer kept on this computer: said, and left out (its src stays as the plan has it)
  await page.evaluate((h) => window.__polecam.globe.picDel([h]), hB);
  await page.click('#ggBar [data-g="kmz"]'); await T.until(page, () => !document.getElementById('ggKmz').hidden);
  assert.match(await page.textContent('#ggKmzSum'), / 2 photos of the descriptions go into the KMZ \(files\/\)\. 1 picture is not kept on this computer: left out\./);
  const less = await T.readKmz((await save(page)).u8); assert.deepEqual(less.names.filter((n) => /\.jpg$/.test(n)).sort(), ['files/DEMO-1001.jpg', 'files/DEMO-1001_2.jpg']);
  await page.click('#ggKmzClose');
  assert.deepEqual(errors, []); await ctx.close();
  // the first KMZ imported again on another computer (a new profile): the same photos, shown in the balloon
  const o2 = await T.open(); await o2.page.click('#ggBtn'); await T.give(o2.page, 'DEMO back.kmz', all.u8);
  assert.match(await o2.page.textContent('#ggImpMore'), /3 pictures of this file are kept with the plan/); assert.doesNotMatch(await o2.page.textContent('#ggImpMore'), /not in this file \(.*DEMO/);
  await T.importNow(o2.page);
  assert.deepEqual((await T.kept(o2.page)).map((k) => k.h).sort(), [hA, hB, hC].sort(), 'the same photos, by their bytes');
  const it2 = await T.G(o2.page); assert.equal(it2.find((x) => x.name === 'DEMO GT-1001').desc, `<img src="gimg:${hA}" width="320"/><br/><img src="gimg:${hB}" width="320"/><br/><img src="files/NOT-THERE.jpg"/><br/>Existing`);
  await T.view(o2.page, 7.1015, 125.6015, 17); await o2.page.waitForTimeout(300); await T.clickItem(o2.page, 'DEMO GT-1001');
  const b = await T.ball(o2.page); assert.equal(b.pics.length, 2); assert.ok(b.pics.every((p) => p.ok && p.src === 'blob')); assert.match(b.text, /\[picture\]Existing/);
  assert.deepEqual(o2.errors, []); await o2.ctx.close();
});
