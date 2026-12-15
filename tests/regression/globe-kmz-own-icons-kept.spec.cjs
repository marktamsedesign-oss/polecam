/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a KMZ whose pins have icons of their own (pictures in the KMZ, named by its styles' <Icon><href>files/…</href>) came
   into the Globe with every such pin drawn as the Globe's red pin; Export KMZ then wrote the Globe's pin in their place.
   A pin's own icon is now kept as the photos are (a picture inside the KMZ only, the same 8 MB limit, a picture by its first bytes), drawn
   on the map in its place (on its middle, as Google Earth puts an icon with no hotSpot), shown in the Layers and the editor, kept after a
   reload, and written back into files/ on export. What cannot be kept (over the limit, not a picture, not in the file, an icon on the
   internet: never fetched) is counted and said, and that pin is the Globe's own pin as before. Picking one of the Globe's icons in the
   editor puts it in the own icon's place (and the kept picture goes once nothing uses it).
   The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 7).
   Run: node --test tests/regression/globe-kmz-own-icons-kept.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const style = (id, href, scale) => `<Style id="${id}"><IconStyle>${scale ? `<scale>${scale}</scale>` : ''}<Icon><href>${href}</href></Icon></IconStyle></Style>`;
/** The Globe's canvas at a place: its colour there ([r, g, b, a]). */
const px = (page, lat, lon) => page.evaluate(([la, lo]) => { const g = window.__polecam.globe, m = window.__polecam.map, lp = m.containerPointToLayerPoint(m.latLngToContainerPoint([la, lo])), cv = g.CV, k = cv.el.width / cv.w;
  return [...cv.g.getImageData(Math.round((lp.x - cv.min.x) * k), Math.round((lp.y - cv.min.y) * k), 1, 1).data]; }, [lat, lon]);
const near = (c, rgb) => Math.abs(c[0] - rgb[0]) < 30 && Math.abs(c[1] - rgb[1]) < 30 && Math.abs(c[2] - rgb[2]) < 30 && c[3] > 200;

test('a KMZ\'s own icons: kept, drawn, shown in the Layers and the editor, kept after a reload, written back on export; what cannot be kept is said; nothing is fetched', async () => {
  const { ctx, page, errors, out } = await T.open();
  const RED = T.png(24, 24, [200, 40, 40]), BLUE = T.png(32, 16, [40, 60, 200]), BIG = await T.jpeg(page, 240, 180, '#2b8a3e', 'BIG', true);
  const hR = await T.GC.picHash(new Uint8Array(RED)), hB = await T.GC.picHash(new Uint8Array(BLUE));
  const styles = style('own1', 'files/icon-red.png', 1.2) + style('big', 'files/big.jpg') + style('gone', 'files/missing.png') + style('odd', 'files/notes.txt') + style('ge', 'http://maps.google.com/mapfiles/kml/pushpin/ylw-pushpin.png') + style('web', 'https://icons.example/x.png');
  const kml = T.kmlOf('DEMO ICONS', [
    { name: 'DEMO I-RED', lat: 7.1010, lon: 125.6010, more: '<styleUrl>#own1</styleUrl>' },
    { name: 'DEMO I-RED 2', lat: 7.1010, lon: 125.6030, more: '<styleUrl>#own1</styleUrl>' },
    { name: 'DEMO I-BLUE', lat: 7.1020, lon: 125.6010, more: '<Style><IconStyle><Icon><href>./Files/Blue.PNG</href></Icon></IconStyle></Style>' },
    { name: 'DEMO I-BIG', lat: 7.1020, lon: 125.6030, more: '<styleUrl>#big</styleUrl>' },
    { name: 'DEMO I-GONE', lat: 7.1030, lon: 125.6010, more: '<styleUrl>#gone</styleUrl>' },
    { name: 'DEMO I-ODD', lat: 7.1030, lon: 125.6030, more: '<styleUrl>#odd</styleUrl>' },
    { name: 'DEMO I-GE', lat: 7.1040, lon: 125.6010, more: '<styleUrl>#ge</styleUrl>' },
    { name: 'DEMO I-WEB', lat: 7.1040, lon: 125.6030, more: '<styleUrl>#web</styleUrl>' },
  ], styles);
  const kmz = T.kmz(kml, [{ name: 'files/icon-red.png', data: RED }, { name: 'files/blue.png', data: BLUE }, { name: 'files/big.jpg', data: BIG }, { name: 'files/notes.txt', data: Buffer.from('DEMO notes') }]);
  await page.click('#ggBtn'); await page.evaluate(() => { window.__polecam.globe.PIC.max = 5000; });
  await T.give(page, 'DEMO icons.kmz', kmz);
  const more = await page.evaluate(() => [...document.querySelectorAll('#ggImpMore > div')].map((d) => d.textContent));
  assert.deepEqual(more, ['2 icons of this file are kept with the plan (the pins’ own).', '1 icon left out: larger than 5 KB (big.jpg). The Globe’s own pin is drawn instead.',
    '1 icon left out: not a JPEG, PNG, GIF or WebP picture (notes.txt). The Globe’s own pin is drawn instead.', '1 icon not in this file (missing.png). The Globe’s own pin is drawn instead.',
    '1 pin with an icon on the internet: not loaded (nothing is fetched). The Globe’s own pin is drawn instead.']);
  await T.importNow(page);
  const it = await T.G(page), by = (n) => it.find((x) => x.name === n);
  assert.equal(by('DEMO I-RED').ic, hR); assert.equal(by('DEMO I-RED 2').ic, hR); assert.equal(by('DEMO I-BLUE').ic, hB, 'found whatever the case of its letters, from ./');
  for (const n of ['DEMO I-BIG', 'DEMO I-GONE', 'DEMO I-ODD', 'DEMO I-GE', 'DEMO I-WEB']) assert.equal('ic' in by(n), false, n);
  assert.equal(by('DEMO I-GE').color, '#f2b705', 'Google Earth\'s own pushpin: the Globe\'s pin in its colour, as before'); assert.equal(by('DEMO I-RED').size, 1.2);
  assert.deepEqual((await T.kept(page)).map((k) => k.h).sort(), [hR, hB].sort(), 'each icon kept once');
  // on the map: the pin drawn with its own icon, on its middle
  await T.view(page, 7.1025, 125.6020, 17); await page.waitForTimeout(600);
  assert.ok(near(await px(page, 7.1010, 125.6010), [200, 40, 40]), `DEMO I-RED is its red icon: ${await px(page, 7.1010, 125.6010)}`);
  assert.ok(near(await px(page, 7.1020, 125.6010), [40, 60, 200]), `DEMO I-BLUE is its blue icon: ${await px(page, 7.1020, 125.6010)}`);
  assert.equal(await page.evaluate(() => { const g = window.__polecam.globe, m = window.__polecam.map, it2 = g.G.items.find((x) => x.name === 'DEMO I-RED'), p = m.latLngToContainerPoint([it2.lat, it2.lon]); return g.hit(p.x, p.y) === it2.id; }), true, 'a click on it finds it');
  // the Layers: its icon in its row
  const sw = await page.evaluate(() => [...document.querySelectorAll('#ggRows .gg-lrow')].filter((r) => /DEMO I-(RED|RED 2|BLUE)$/.test(r.querySelector('.nm').textContent)).map((r) => { const im = r.querySelector('.sw img.gg-own'); return im ? im.src.slice(0, 22) : ''; }));
  assert.deepEqual(sw, ['data:image/png;base64,', 'data:image/png;base64,', 'data:image/png;base64,']);
  assert.deepEqual(out.filter((u) => /icons\.example|maps\.google/.test(u)), [], 'no icon was asked of the internet');
  // Export KMZ: the own icons in files/, the pins' IconStyle pointing at them; no Globe picture made for those pins
  await page.click('#ggBar [data-g="kmz"]'); await T.until(page, () => !document.getElementById('ggKmz').hidden);
  assert.match(await page.textContent('#ggKmzSum'), / 2 icons of the pins' own go into the KMZ \(files\/\)\./);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ggKmzSave')]); const exp = new Uint8Array(fs.readFileSync(await dl.path())), z = await T.readKmz(exp);
  assert.match(await page.textContent('#ggKmzSay'), /, with 2 icons of the pins' own\)/);
  assert.ok(z.files['files/icon-red.png'].equals(RED) && z.files['files/blue.png'].equals(BLUE), 'each icon byte for byte, under the name it had');
  const pm = (n) => z.kml.slice(z.kml.indexOf(`<name>${n}</name>`)).split('</Placemark>')[0];
  assert.match(pm('DEMO I-RED'), /<Icon><href>files\/icon-red\.png<\/href><\/Icon><hotSpot x="0\.5" y="0\.5"/); assert.match(pm('DEMO I-BLUE'), /<href>files\/blue\.png<\/href>/);
  assert.match(pm('DEMO I-GE'), /<href>files\/pin_f2b705\.png<\/href>/, 'a pin without its own icon: the Globe\'s, as before');
  assert.deepEqual(z.names.filter((n) => /\.png$/.test(n)).sort(), ['files/blue.png', 'files/icon-red.png', 'files/pin_e03131.png', 'files/pin_f2b705.png'], 'the Globe\'s pictures only for the pins without their own');
  await page.click('#ggKmzClose');
  // kept after a reload, and drawn again
  await page.reload(); await T.boot(page); await page.click('#ggBtn'); await T.view(page, 7.1025, 125.6020, 17); await page.waitForTimeout(800);
  assert.equal((await T.G(page)).find((x) => x.name === 'DEMO I-RED').ic, hR); assert.ok(near(await px(page, 7.1010, 125.6010), [200, 40, 40]), 'drawn with it after a reload');
  // the editor: its own icon shown first and pressed; one of the Globe's picked takes its place; the red icon goes once nothing uses it
  for (const n of ['DEMO I-RED', 'DEMO I-RED 2']) {
    await T.rowMenu(page, n); await T.pick(page, 'Edit'); await page.click('#ggEdTab_icon'); await page.waitForTimeout(200);
    assert.deepEqual(await page.evaluate(() => { const b = document.querySelector('.gg-icons button'); return [b.getAttribute('aria-label'), b.getAttribute('aria-pressed'), !!b.querySelector('img.gg-own'), document.querySelectorAll('.gg-icons button[aria-pressed=true]').length]; }), ['Its own icon', 'true', true, 1]);
    await page.click('.gg-icons button[data-v="tower"]'); await page.click('#ggEdDone'); await page.waitForTimeout(300);
  }
  const after2 = await T.G(page); assert.equal('ic' in after2.find((x) => x.name === 'DEMO I-RED'), false); assert.equal(after2.find((x) => x.name === 'DEMO I-RED').icon, 'tower');
  for (let i = 0; i < 40 && (await T.kept(page)).length > 1; i++) await page.waitForTimeout(100);
  assert.deepEqual((await T.kept(page)).map((k) => k.h), [hB], 'the red icon went with its last pin');
  assert.deepEqual(errors, []); await ctx.close();
  // the exported KMZ on another computer: the same icons come back
  const o2 = await T.open(); await o2.page.click('#ggBtn'); await T.give(o2.page, 'DEMO back.kmz', exp); assert.match(await o2.page.textContent('#ggImpMore'), /2 icons of this file are kept with the plan/); await T.importNow(o2.page);
  const back = await T.G(o2.page); assert.equal(back.find((x) => x.name === 'DEMO I-RED').ic, hR); assert.equal(back.find((x) => x.name === 'DEMO I-BLUE').ic, hB);
  assert.deepEqual(o2.errors, []); await o2.ctx.close();
});
