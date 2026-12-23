/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in the Globe, a KMZ exported by G-eSAA (doc.kml and its photos in files/) was imported, and the pins' photos were gone:
   only the .kml inside the zip was read, the files/*.jpg were skipped and never kept. They are now taken out of the KMZ as it is imported:
   the ones a description points at by a path inside the zip (files/x.jpg, ./Files/X.JPG, %20 read), each a picture by its first bytes and
   not only by its name, none over the limit (8 MB; a small one is set here), each kept once under a hash of its bytes in the Globe's own
   database, and the description's src written as the Globe's own key. What the zip does not hold stays as it was written ([picture]); what
   is left out is counted and said. A plan kept before this (version 1 of the database) is still there after the update.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 1).
   Run: node --test tests/regression/globe-kmz-photos-kept.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

test('a KMZ with photos: the two photos its descriptions show are kept, each once; a missing one, one over the limit and what is no picture are left out and said; nothing is asked of anywhere else', async () => {
  const { ctx, page, errors, out } = await T.open();
  const A = await T.jpeg(page, 64, 48, '#c92a2a', 'ONE'), B = await T.jpeg(page, 64, 48, '#1864ab', 'TWO'), BIG = await T.jpeg(page, 240, 180, '#2b8a3e', 'BIG', true);
  assert.ok(A.length < 4000 && B.length < 4000 && BIG.length > 6000 && !A.equals(B), `made-up photos: ${A.length}, ${B.length}, ${BIG.length} bytes`);
  const hashA = await T.GC.picHash(new Uint8Array(A)), hashB = await T.GC.picHash(new Uint8Array(B));
  const kml = T.kmlOf('DEMO PHOTOS', [
    { name: 'DEMO GT-1001', lat: 7.1010, lon: 125.6010, desc: '<img src="files/DEMO-1001.jpg" width="320"/><br/><img src="files/DEMO-1001_2.jpg" width="320"/><br/>Existing<br/>Size: Owner DEMO · Clamp 2A' },
    { name: 'DEMO GT-1002', lat: 7.1012, lon: 125.6014, desc: '<img src="./Files/DEMO-1001.JPG" width="320"/><br/><img src="files/NOT-THERE.jpg" width="320"/><br/><img src="files/DEMO%20BIG.jpg"/><br/><img src="https://p.example/outside.jpg"/><img src="data:image/png;base64,iVBORw0KGgo="/><img src="javascript:alert(1)"/>Existing' },
    { name: 'DEMO GT-1003', lat: 7.1014, lon: 125.6018, desc: '<img src="files/COPY-OF-1001.jpg"/><img src="files/FAKE.jpg"/><img src="files/notes.txt"/><img src="files/drawing.svg"/><img src="../outside-the-zip.jpg"/>New' },
    { name: 'DEMO GT-1004', lat: 7.1016, lon: 125.6022, desc: `<img src="gimg:${hashA}" width="320"/>A key written by the file itself` },
  ]);
  const kmz = T.kmz(kml, [{ name: 'files/DEMO-1001.jpg', data: A }, { name: 'files/DEMO-1001_2.jpg', data: B }, { name: 'files/COPY-OF-1001.jpg', data: A }, { name: 'files/DEMO BIG.jpg', data: BIG },
    { name: 'files/FAKE.jpg', data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="window.__bad=1"><script>window.__bad=2</script></svg>, named as a photo') }, { name: 'files/notes.txt', data: Buffer.from('DEMO notes') }, { name: 'files/drawing.svg', data: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="window.__bad=3"/>') }]);
  await page.click('#ggBtn');
  await page.evaluate(() => { window.__polecam.globe.PIC.max = 5000; }); // (the limit of one picture: 8 MB in the app, small here so that no large file is needed)
  assert.equal(await page.evaluate(() => window.GeGlobeCore.PIC_MAX), 8 * 1048576, 'the app\'s own limit is 8 MB a picture');
  await T.give(page, 'DEMO photos.kmz', kmz, 'application/vnd.google-earth.kmz');
  // the box, before Import is pressed: what is kept, what is left out and why
  assert.equal(await page.textContent('#ggImpSum'), '4 pins.');
  const more = await page.evaluate(() => [...document.querySelectorAll('#ggImpMore > div')].map((d) => d.textContent));
  assert.deepEqual(more, ['4 pictures of this file are kept with the plan (the photos the descriptions show).', '1 picture left out: larger than 5 KB (DEMO BIG.jpg).', '2 files left out: not a JPEG, PNG, GIF or WebP picture (notes.txt, drawing.svg).', '1 picture not in this file (NOT-THERE.jpg): it shows as [picture].',
    // (changed on purpose for part A item 9: the pictures that are no file of the KMZ are said too: the address, and data:, javascript:, the path out of the zip, the key the file wrote)
    '1 picture on the internet: not loaded (nothing is fetched); it shows as a link.', '4 pictures that are not files of this KMZ (written into its text, or on a computer\u2019s disk): each shows as [picture].']);
  assert.deepEqual(await T.kept(page), [], 'nothing is kept before Import is pressed');
  await T.toasts(page); await T.importNow(page);
  // kept: the two photos, once each (the same bytes under two names, and the same file asked for by two pins: one record)
  const K = await T.kept(page);
  assert.deepEqual(K.map((k) => [k.h, k.t, k.type, k.n, k.s, k.size]), [[hashA, 'image/jpeg', 'image/jpeg', 'DEMO-1001.jpg', A.length, A.length], [hashB, 'image/jpeg', 'image/jpeg', 'DEMO-1001_2.jpg', B.length, B.length]]);
  assert.equal(K[0].c, T.crc(A)); assert.match(hashA, /^[0-9a-f]{32}$/);
  const bytes = await page.evaluate(async (h) => { const r = await window.__polecam.globe.picGet(h); return [...new Uint8Array(await r.b.arrayBuffer())]; }, hashA); assert.ok(Buffer.from(bytes).equals(A), 'the photo itself, byte for byte');
  // the descriptions: the Globe's key where the photo is kept; as written where it is not
  const it = await T.G(page), by = (n) => it.find((x) => x.name === n).desc;
  assert.equal(by('DEMO GT-1001'), `<img src="gimg:${hashA}" width="320"/><br/><img src="gimg:${hashB}" width="320"/><br/>Existing<br/>Size: Owner DEMO · Clamp 2A`);
  assert.equal(by('DEMO GT-1002'), `<img src="gimg:${hashA}" width="320"/><br/><img src="files/NOT-THERE.jpg" width="320"/><br/><img src="files/DEMO%20BIG.jpg"/><br/><img src="https://p.example/outside.jpg"/><img src="data:image/png;base64,iVBORw0KGgo="/><img src="javascript:alert(1)"/>Existing`);
  assert.equal(by('DEMO GT-1003'), `<img src="gimg:${hashA}"/><img src="files/FAKE.jpg"/><img src="files/notes.txt"/><img src="files/drawing.svg"/><img src="../outside-the-zip.jpg"/>New`);
  assert.equal(by('DEMO GT-1004'), `<img src="x-gimg:${hashA}" width="320"/>A key written by the file itself`, 'a key the file wrote itself is not a key');
  const said = (await T.toasts(page)).join(' | ');
  assert.match(said, /4 items imported into “DEMO PHOTOS”, with 2 pictures\. Left out: 1 file not a picture by its first bytes\./, said);
  // nothing was asked of anywhere else, and nothing of the file ran
  assert.deepEqual(out.filter((u) => /p\.example|outside|alert/.test(u)), [], 'no address of the file was asked for'); assert.equal(await page.evaluate(() => window.__bad), undefined);
  // the app log: the step and how many, no name of the file, of a picture or of a pin
  await page.waitForTimeout(1700); const logged = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.ok(/globe\.import/.test(logged), 'the log has the import'); assert.ok(!/DEMO-1001|NOT-THERE|DEMO GT|DEMO BIG|DEMO PHOTOS|FAKE|notes\.txt|7\.10\d|125\.6\d/.test(logged), 'and no name of a picture, of a pin or of the file, no place');
  // kept after a reload
  await page.reload(); await T.boot(page);
  assert.equal((await T.G(page)).find((x) => x.name === 'DEMO GT-1001').desc, by('DEMO GT-1001')); assert.equal((await T.kept(page)).length, 2);
  assert.deepEqual(errors, []); await ctx.close();
});

test('Cancel while the pictures are being kept: nothing is imported and nothing stays behind; the same KMZ imported twice keeps each photo once', async () => {
  const { ctx, page, errors } = await T.open({ viewport: T.SMALL });
  const pics = []; for (let i = 0; i < 6; i++) pics.push(await T.jpeg(page, 48, 36, `hsl(${i * 50},70%,40%)`, `P${i}`));
  const kml = T.kmlOf('DEMO SIX', pics.map((_, i) => ({ name: `DEMO P-${i}`, lat: 7.101 + i * 0.0002, lon: 125.601, desc: `<img src="files/p${i}.jpg" width="320"/>Existing` })));
  const kmz = T.kmz(kml, pics.map((d, i) => ({ name: `files/p${i}.jpg`, data: d })));
  await page.click('#ggBtn');
  await T.give(page, 'DEMO six.kmz', kmz); assert.match(await page.textContent('#ggImpMore'), /6 pictures of this file are kept with the plan/);
  // Cancel pressed as the first picture is kept (the store's first write is held back until then)
  await page.evaluate(() => { const g = window.__polecam.globe, put = IDBObjectStore.prototype.put; let n = 0; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'img' && ++n === 2) document.getElementById('ggImpNo').click(); return put.apply(this, a); }; window.__unhook = () => { IDBObjectStore.prototype.put = put; }; void g; });
  await page.click('#ggImpYes'); await T.until(page, () => document.getElementById('ggImp').hidden && !window.GeGlobe.busy(), null, 30); await page.waitForTimeout(400); await page.evaluate(() => window.__unhook());
  assert.deepEqual((await T.G(page)).map((x) => x.name), [], 'nothing was imported'); assert.deepEqual(await T.kept(page), [], 'and no picture stays behind');
  // imported, then imported again: 12 pins, still 6 pictures
  await T.give(page, 'DEMO six.kmz', kmz); await T.importNow(page); await T.give(page, 'DEMO six.kmz', kmz); await T.importNow(page);
  assert.equal((await T.G(page)).filter((x) => x.type === 'pin').length, 12); assert.equal((await T.kept(page)).length, 6);
  // a KML alone holds no pictures: said, and its paths stay as they were written
  await T.give(page, 'DEMO alone.kml', T.kmlOf('DEMO ALONE', [{ name: 'DEMO K-1', lat: 7.102, lon: 125.602, desc: '<img src="files/p0.jpg"/>Existing' }]), 'application/vnd.google-earth.kml+xml');
  assert.match(await page.textContent('#ggImpMore'), /1 picture not shown: a KML alone holds no pictures \(they are in the KMZ it came from\)\. It shows as \[picture\]\./);
  await T.importNow(page); assert.equal((await T.G(page)).find((x) => x.name === 'DEMO K-1').desc, '<img src="files/p0.jpg"/>Existing'); assert.equal((await T.kept(page)).length, 6);
  assert.deepEqual(errors, []); await ctx.close();
});

test('a plan kept before this update (version 1 of the Globe\'s database, with no store for pictures) is still there after it, and is kept on', async () => {
  const OLD = [{ id: 'g1', type: 'folder', name: 'DEMO OLD SITES', parent: null, vis: true, desc: '', data: [], open: true },
    { id: 'g2', type: 'pin', name: 'DEMO OLD 1', parent: 'g1', vis: true, desc: 'kept since 7.56', data: [{ k: 'Owner', v: 'DEMO' }], lat: 7.101, lon: 125.601, icon: 'tower', color: '#1c7ed6', size: 1.2, op: 1, label: true, lcol: null },
    { id: 'g3', type: 'line', name: 'DEMO OLD ROUTE', parent: null, vis: false, desc: '', data: [], pts: [[7.102, 125.601], [7.102, 125.603]], color: '#e8590c', width: 4, op: 1, label: false, lcol: null }];
  const { ctx, page, errors } = await T.open({ before: (pg) => pg.evaluate((items) => new Promise((res, rej) => { // the database as Beta 7.53 to 7.56 made it: version 1, one store
    const rq = indexedDB.open('polecam-globe', 1); rq.onupgradeneeded = () => { rq.result.createObjectStore('kv'); };
    rq.onsuccess = () => { const d = rq.result, tx = d.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); st.put(items, 'c0'); st.put({ v: 2, seq: 3, n: { folder: 1, pin: 1, line: 1, poly: 0 }, last: {}, ord: false, count: 3 }, 'layers2'); tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); };
    rq.onerror = () => rej(rq.error); }), OLD) });
  const db = () => page.evaluate(() => new Promise((res, rej) => { const rq = indexedDB.open('polecam-globe'); rq.onsuccess = () => { const d = rq.result, out = { v: d.version, stores: [...d.objectStoreNames].sort() }; const tx = d.transaction('kv'); tx.objectStore('kv').getAllKeys().onsuccess = (e) => { out.keys = e.target.result; }; tx.oncomplete = () => { d.close(); res(out); }; }; rq.onerror = () => rej(rq.error); }));
  let it = await T.G(page); assert.deepEqual(it.map((x) => `${x.type}:${x.name}:${x.parent}`), ['folder:DEMO OLD SITES:null', 'pin:DEMO OLD 1:g1', 'line:DEMO OLD ROUTE:null']);
  assert.equal(it[1].desc, 'kept since 7.56'); assert.deepEqual(it[1].data, [{ k: 'Owner', v: 'DEMO' }]); assert.equal(it[1].icon, 'tower'); assert.equal(it[2].vis, false);
  assert.deepEqual(await db(), { v: 2, stores: ['img', 'kv'], keys: ['c0', 'layers2'] });
  // it is kept on: a KMZ with a photo imported beside it, and all of it there after a reload
  const P = await T.jpeg(page, 48, 36, '#5f3dc4', 'NEW');
  await page.click('#ggBtn'); await T.give(page, 'DEMO new.kmz', T.kmz(T.kmlOf('DEMO NEW', [{ name: 'DEMO NEW 1', lat: 7.103, lon: 125.602, desc: '<img src="files/new.jpg"/>New' }]), [{ name: 'files/new.jpg', data: P }])); await T.importNow(page);
  await page.reload(); await T.boot(page); it = await T.G(page);
  assert.deepEqual(it.map((x) => x.name), ['DEMO OLD SITES', 'DEMO OLD 1', 'DEMO OLD ROUTE', 'DEMO NEW', 'DEMO NEW 1']); assert.equal(it[1].desc, 'kept since 7.56');
  assert.match(it[4].desc, /^<img src="gimg:[0-9a-f]{32}"\/>New$/); assert.equal((await T.kept(page)).length, 1);
  assert.deepEqual(errors, []); await ctx.close();
});
