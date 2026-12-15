/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a pin of an imported KMZ has two photos (G-eSAA's own KMZ writes <img src="files/…" width="320"/> in the description
   and puts the photos in files/ of the KMZ); clicked in the Globe, its balloon showed the word "[picture]" twice and no photo.
   The balloon shows them now: each from what the Globe keeps (never from an address of the file), as wide as the file says and never
   wider than the balloon, larger at a click, and its address given back when the balloon closes. A photo that is not kept stays the word
   [picture]; an http or https picture stays a link; a data: or javascript: one stays [picture]; nothing is asked of anywhere else.
   The Globe is a computer's: tried at 1366 × 768 and at the smallest window in which it still shows (1180 × 600).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 3).
   Run: node --test tests/regression/globe-balloon-shows-kept-photos.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

async function plan(page) {
  const A = await T.jpeg(page, 640, 480, '#c92a2a', 'ONE'), B = await T.jpeg(page, 200, 150, '#1864ab', 'TWO'), BIG = await T.jpeg(page, 400, 300, '#2b8a3e', 'BIG', true);
  assert.ok(A.length < 20000 && B.length < 20000 && BIG.length > 20000, `made-up photos: ${A.length}, ${B.length}, ${BIG.length} bytes`);
  const kml = T.kmlOf('DEMO PHOTOS', [
    { name: 'DEMO GT-1001', lat: 7.1010, lon: 125.6010, desc: '<img src="files/DEMO-1001.jpg" width="320"/><br/><img src="files/DEMO-1001_2.jpg" width="320"/><br/>Existing<br/>Size: Owner DEMO · Clamp 2A' },
    { name: 'DEMO GT-1002', lat: 7.1010, lon: 125.6060, desc: '<img src="files/DEMO-1001.jpg" width="5000" alt="Front" style="position:fixed;width:9999px" onload="window.__bad=1" onerror="window.__bad=2" class="x" id="ggBtn"/><br/><img src="files/NOT-THERE.jpg" width="320"/><br/><img src="files/DEMO BIG.jpg"/><br/><img src="https://p.example/outside.jpg"/><br/><img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" onload="window.__bad=3"/><img src="javascript:window.__bad=4"/><img src="files/DEMO-1001_2.jpg"/>New' },
  ]);
  return { A, B, kmz: T.kmz(kml, [{ name: 'files/DEMO-1001.jpg', data: A }, { name: 'files/DEMO-1001_2.jpg', data: B }, { name: 'files/DEMO BIG.jpg', data: BIG }]) };
}

for (const [what, viewport] of [['a computer\'s window (1366 × 768)', T.DESK], ['the smallest window with the Globe (1180 × 600)', T.SMALL]]) {
  test(`${what}: a pin with two photos shows both in its balloon; a missing one and one over the limit are the word [picture]; an address stays a link; nothing is asked of anywhere else`, async () => {
    const { ctx, page, errors, out } = await T.open({ viewport });
    const { kmz } = await plan(page);
    await page.click('#ggBtn'); await page.evaluate(() => { window.__polecam.globe.PIC.max = 20000; });
    await T.give(page, 'DEMO photos.kmz', kmz); assert.match(await page.textContent('#ggImpMore'), /2 pictures of this file are kept.*1 picture left out: larger than 20 KB \(DEMO BIG\.jpg\).*1 picture not in this file \(NOT-THERE\.jpg\)/);
    await T.importNow(page); assert.equal((await T.kept(page)).length, 2);
    await T.view(page, 7.1010, 125.6035, 16); await page.waitForTimeout(300);
    const where = () => page.evaluate(() => { const m = window.__polecam.map, c = m.getCenter(); return `${c.lat.toFixed(7)},${c.lng.toFixed(7)},${m.getZoom()}`; }), w0 = await where();
    // 1. the pin with two photos
    await T.clickItem(page, 'DEMO GT-1001'); let b = await T.ball(page);
    assert.equal(b.name, 'DEMO GT-1001'); assert.equal(b.pics.length, 2, 'both photos'); assert.equal(b.text, 'ExistingSize: Owner DEMO · Clamp 2A', 'and no [picture] word');
    for (const p of b.pics) { assert.equal(p.src, 'blob', 'from what the Globe keeps'); assert.ok(p.ok, 'it shows'); assert.equal(p.w, 320, 'as wide as the file says'); assert.equal(p.h, 240); assert.ok(p.fits, 'inside the balloon'); assert.equal(p.attrs, 'alt class draggable src style', 'nothing of the file\'s own tag'); }
    assert.deepEqual(b.pics.map((p) => p.nw), [640, 200], 'the first photo, then the second'); assert.ok(b.inMap, `the balloon is inside the map: ${JSON.stringify(b)}`); assert.equal(await where(), w0, 'the map is where it was');
    assert.equal(b.tags, 'br button img', 'made of the Globe\'s own elements only');
    const urls = b.pics.map((p) => p.url); assert.deepEqual([await T.alive(page, urls[0]), await T.alive(page, urls[1])], [true, true]);
    // 2. a click on a photo: larger, over the screen; Esc closes it and the balloon is still there
    await page.click('.gg-ball .gg-picb >> nth=0'); await T.until(page, () => { const v = document.getElementById('ggView'), im = v.querySelector('img'); return !v.hidden && im.complete && im.naturalWidth > 0; });
    const big = await page.evaluate(() => { const im = document.querySelector('#ggView img'), r = im.getBoundingClientRect(); return { src: im.src.split(':')[0], url: im.src, w: Math.round(r.width), nw: im.naturalWidth, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, busy: window.GeGlobe.busy() }; });
    assert.equal(big.src, 'blob'); assert.equal(big.nw, 640); assert.ok(big.w > 320 && big.in, `larger, and whole on the screen: ${JSON.stringify(big)}`); assert.equal(big.busy, true, 'an open screen: the app does not load again under it');
    await page.keyboard.press('Escape'); assert.equal(await T.vis(page, '#ggView'), false); assert.equal(await T.alive(page, big.url), false, 'its address is given back'); assert.equal((await T.ball(page)).pics.length, 2, 'the balloon is still open');
    await page.click('.gg-ball .gg-picb >> nth=1'); await T.until(page, () => !document.getElementById('ggView').hidden); await page.mouse.click(40, 40); assert.equal(await T.vis(page, '#ggView'), false, 'a click anywhere closes it');
    // 3. the balloon closed: the addresses made for its photos are given back
    await page.click('.leaflet-popup.gg-pop .leaflet-popup-close-button'); await page.waitForTimeout(300); assert.equal(await T.ball(page), null);
    assert.deepEqual([await T.alive(page, urls[0]), await T.alive(page, urls[1])], [false, false]);
    // 4. the other pin: what is kept shows; the rest is words or a link, and nothing of the file's own tag is on the page
    await T.clickItem(page, 'DEMO GT-1002'); b = await T.ball(page);
    assert.equal(b.pics.length, 2, 'the two photos the Globe keeps'); assert.deepEqual(b.pics.map((p) => [p.src, p.ok, p.nw, p.alt]), [['blob', true, 640, 'Front'], ['blob', true, 200, 'Photo']]);
    assert.ok(b.pics.every((p) => p.fits && p.attrs.split(' ').every((k) => ['alt', 'class', 'draggable', 'src', 'style'].includes(k))), JSON.stringify(b.pics)); assert.ok(b.pics[0].w <= 440 && b.pics[0].w >= 150, `a width of 5,000 is the balloon's width at most: ${b.pics[0].w}`);
    assert.equal(b.text, '[picture][picture]Picture[picture][picture]New'); assert.deepEqual(b.links, [['https://p.example/outside.jpg', 'Picture']]); assert.ok(b.inMap, JSON.stringify(b));
    assert.equal(await page.evaluate(() => window.__bad), undefined, 'nothing of the file ran'); assert.equal(await page.evaluate(() => document.querySelectorAll('[id="ggBtn"]').length), 1);
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('img')].filter((im) => /^(https?:\/\/p\.example|data:image\/gif|javascript:)/.test(im.getAttribute('src') || '')).length), 0, 'no picture of the page comes from the file\'s addresses');
    assert.deepEqual(out.filter((u) => /p\.example/.test(u)), [], 'the address was never asked for');
    // 5. a photo that is no longer kept (a plan without its pictures): the word, and the other photo still shows
    const h1 = (await T.kept(page)).find((k) => k.n === 'DEMO-1001.jpg').h; await page.evaluate((h) => window.__polecam.globe.picDel([h]), h1);
    await T.clickItem(page, 'DEMO GT-1001'); b = await T.ball(page); assert.equal(b.pics.length, 1); assert.equal(b.pics[0].nw, 200); assert.equal(b.text, '[picture]ExistingSize: Owner DEMO · Clamp 2A');
    // 6. after a reload the photo is still shown (kept on the computer), and another item clicked at once shows its own balloon only
    await page.reload(); await T.boot(page); await T.view(page, 7.1010, 125.6035, 16); await page.waitForTimeout(300);
    await T.clickItem(page, 'DEMO GT-1002'); b = await T.ball(page); assert.equal(b.name, 'DEMO GT-1002'); assert.deepEqual(b.pics.map((p) => p.nw), [200], 'the one still kept');
    await page.evaluate(() => { const g = window.__polecam.globe, a = g.G.items.find((x) => x.name === 'DEMO GT-1002'), c = g.G.items.find((x) => x.name === 'DEMO GT-1001'); g.show(a.id); g.show(c.id); }); await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => document.querySelectorAll('.leaflet-popup.gg-pop').length), 1); assert.equal((await T.ball(page)).name, 'DEMO GT-1001');
    assert.deepEqual(errors, []); await ctx.close();
  });
}
