/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the photos kept from a KMZ stayed on the computer for ever: deleting the pins (or the folder) that showed them, or
   taking the picture out of a description, left every photo in the Globe's database, taking room for nothing.
   A kept photo is now deleted once no item names it any more: after a delete, after the editor closes on a description that no longer
   shows it, after a copy that held it is let go, and at start for what was left behind (an import cut short, a tab closed before it saved).
   Never while another item, or a copy not yet pasted, still shows it; never a photo kept in the last 10 minutes at start (another tab may be
   importing it); never when the kept plan could not be read whole. The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 5).
   Run: node --test tests/regression/globe-photo-deleted-with-its-last-pin.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const hashes = async (page) => (await T.kept(page)).map((k) => k.h).sort();
const del = async (page, name) => { await T.rowMenu(page, name); await T.pick(page, 'Delete'); await T.until(page, () => !document.getElementById('askBox').hidden); await page.click('#askBox .row button:has-text("Delete")'); await page.waitForTimeout(150); };
/** Until the pictures kept are these (the clean-up runs a moment after the change, once the list is kept). */
const keptIs = async (page, want, what) => { const w = [...want].sort(); for (let i = 0; i < 60; i++) { if (JSON.stringify(await hashes(page)) === JSON.stringify(w)) return; await page.waitForTimeout(100); } assert.deepEqual(await hashes(page), w, what); };

test('a photo goes with the last pin that shows it; a pin that still shows it, or a copy not yet pasted, keeps it; a description emptied in the editor lets its photo go', async () => {
  const { ctx, page, errors } = await T.open();
  const A = await T.jpeg(page, 64, 48, '#c92a2a', 'ONE'), B = await T.jpeg(page, 64, 48, '#1864ab', 'TWO'), C = await T.jpeg(page, 64, 48, '#2b8a3e', 'THREE');
  const [hA, hB, hC] = [await T.GC.picHash(new Uint8Array(A)), await T.GC.picHash(new Uint8Array(B)), await T.GC.picHash(new Uint8Array(C))];
  const kmz = T.kmz(T.kmlOf('DEMO CLEAN', [
    { name: 'DEMO P-1', lat: 7.1010, lon: 125.6010, desc: '<img src="files/a.jpg" width="320"/><img src="files/b.jpg" width="320"/>Existing' },
    { name: 'DEMO P-2', lat: 7.1012, lon: 125.6014, desc: '<img src="files/a.jpg" width="320"/>The same photo' },
    { name: 'DEMO P-3', lat: 7.1014, lon: 125.6018, desc: '<img src="files/c.jpg" width="320"/>Its own photo' },
    { name: 'DEMO P-4', lat: 7.1016, lon: 125.6022, desc: 'No photo' },
  ]), [{ name: 'files/a.jpg', data: A }, { name: 'files/b.jpg', data: B }, { name: 'files/c.jpg', data: C }]);
  await page.click('#ggBtn'); await T.give(page, 'DEMO clean.kmz', kmz); await T.importNow(page);
  assert.deepEqual(await hashes(page), [hA, hB, hC].sort());
  // 1. a pin deleted: its own photo goes, the one another pin still shows stays
  await del(page, 'DEMO P-1'); await keptIs(page, [hA, hC], 'B went with DEMO P-1; A stays for DEMO P-2');
  // 2. copied, then the original deleted: the copy holds the photo; pasted, it shows it
  await T.rowMenu(page, 'DEMO P-2'); await T.pick(page, 'Copy'); await del(page, 'DEMO P-2'); await page.waitForTimeout(900);
  assert.deepEqual(await hashes(page), [hA, hC].sort(), 'a copy not yet pasted still uses A');
  await T.rowMenu(page, 'DEMO P-4'); await T.pick(page, 'Paste');
  const pasted = (await T.G(page)).filter((x) => x.name === 'DEMO P-2'); assert.equal(pasted.length, 1); assert.equal(pasted[0].desc, `<img src="gimg:${hA}" width="320"/>The same photo`);
  await T.view(page, 7.1013, 125.6016, 17); await page.waitForTimeout(300); await T.clickItem(page, 'DEMO P-2');
  const b = await T.ball(page); assert.equal(b.pics.length, 1); assert.ok(b.pics[0].ok, 'the pasted pin shows the photo');
  // 3. another copy made (the first let go): A is still the pasted pin's; deleted, A goes
  await T.rowMenu(page, 'DEMO P-4'); await T.pick(page, 'Copy'); await page.waitForTimeout(900); assert.deepEqual(await hashes(page), [hA, hC].sort());
  await del(page, 'DEMO P-2'); await keptIs(page, [hC], 'A went with the last pin that showed it');
  // 4. the editor: the description emptied, the editor closed: its photo goes; while it is open, nothing goes
  await T.rowMenu(page, 'DEMO P-3'); await T.pick(page, 'Edit'); await page.fill('#ggEdDesc', 'The photo was taken out'); await page.waitForTimeout(1200);
  assert.deepEqual(await hashes(page), [hC], 'not while the editor is open (the words can still be put back)');
  await page.click('#ggEdDone'); await keptIs(page, [], 'C went once the editor closed');
  // kept so after a reload
  await page.reload(); await T.boot(page); assert.deepEqual(await hashes(page), []);
  assert.equal((await T.G(page)).find((x) => x.name === 'DEMO P-3').desc, 'The photo was taken out');
  // the log: how many, no name
  await page.waitForTimeout(1700); const logged = await page.evaluate(() => localStorage.getItem('polecam.log') || ''); assert.match(logged, /globe\.picsGone/); assert.ok(!/DEMO P-|DEMO CLEAN|a\.jpg/.test(logged));
  assert.deepEqual(errors, []); await ctx.close();
});

test('a folder deleted takes the photos of what was in it; at start, what no item names is deleted, but not a photo kept in the last 10 minutes, and nothing when the kept plan could not be read', async () => {
  const { ctx, page, errors } = await T.open({ viewport: T.SMALL });
  const A = await T.jpeg(page, 64, 48, '#c92a2a', 'ONE'), B = await T.jpeg(page, 64, 48, '#1864ab', 'TWO');
  const kmz = T.kmz(T.kmlOf('DEMO FOLDER', [{ name: 'DEMO F-1', lat: 7.1010, lon: 125.6010, desc: '<img src="files/a.jpg"/>One' }, { name: 'DEMO F-2', lat: 7.1012, lon: 125.6014, desc: '<img src="files/b.jpg"/>Two' }]), [{ name: 'files/a.jpg', data: A }, { name: 'files/b.jpg', data: B }]);
  await page.click('#ggBtn'); await T.give(page, 'DEMO folder.kmz', kmz); await T.importNow(page); assert.equal((await T.kept(page)).length, 2);
  await del(page, 'DEMO FOLDER'); await keptIs(page, [], 'the photos of what was in the folder');
  // left behind: two pictures no item names, one kept long ago and one a moment ago (another tab importing it)
  const put = (h, at) => page.evaluate(([hh, a]) => new Promise((res, rej) => { const rq = indexedDB.open('polecam-globe'); rq.onsuccess = () => { const d = rq.result, tx = d.transaction('img', 'readwrite'); tx.objectStore('img').put({ b: new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])], { type: 'image/jpeg' }), t: 'image/jpeg', n: 'DEMO left.jpg', s: 12, c: 0, ...(a ? { at: a } : {}) }, hh); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); }; rq.onerror = () => rej(rq.error); }), [h, at]);
  const OLD = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', NEW = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', NONE = 'cccccccccccccccccccccccccccccccc';
  await put(OLD, Date.now() - 3600000); await put(NONE, 0); await put(NEW, Date.now());
  await page.reload(); await T.boot(page); await keptIs(page, [NEW], 'at start: the two left behind long ago go; the one of a moment ago stays');
  // a kept plan that cannot be read whole (an item this version does not take): nothing is deleted at start
  await put(OLD, Date.now() - 3600000);
  await page.evaluate(() => new Promise((res) => { const rq = indexedDB.open('polecam-globe'); rq.onsuccess = () => { const d = rq.result, tx = d.transaction('kv', 'readwrite'); tx.objectStore('kv').put([{ id: 'x1', type: 'pin', name: 'DEMO ODD', lat: 7.1, lon: 125.6 }], 'c0'); tx.objectStore('kv').put({ v: 2, seq: 1, n: {}, last: {}, ord: false, count: 1 }, 'layers2'); tx.oncomplete = () => { d.close(); res(); }; }; }));
  await page.reload(); await T.boot(page); await page.waitForTimeout(3500);
  assert.deepEqual(await hashes(page), [OLD, NEW].sort(), 'nothing deleted: the plan was not read whole');
  assert.deepEqual(errors, []); await ctx.close();
});
