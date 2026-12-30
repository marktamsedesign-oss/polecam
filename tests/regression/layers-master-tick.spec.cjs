/* REGRESSION TEST. Found: 2026-12-19 (New project form and Projects demo). Fixed in: Beta 7.66 / 2.45.67.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Every name, email and place is made up.
   Run: node --test tests/regression/layers-master-tick.spec.cjs
   What the owner asked for (B13; MarkT: "Tick will show all ticked layers and unticked will hide all of it but after the user ticked the layer again
   it will retain previous ticked layers. These layers may overlap the new project details"): a tick on the Globe's Layers heading (#ggLayAll,
   before "Layers"). Unticked: nothing of the Layers is drawn, the rows are dimmed, and each layer keeps its own tick (no item's vis changes);
   the count says "all hidden". Ticked again: exactly the layers ticked before. A layer ticked while all are hidden turns the heading's tick on.
   The count says "<n> of <m> shown" when some are unticked. A reload keeps it; the Globe's backup carries it and its restore puts it back.
   Import, + Folder, Copy and Paste still work. The Globe is a computer's: tried at 1366 × 768. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const PINS = [['DEMO L-1', 7.1002, 125.6002], ['DEMO L-2', 7.1004, 125.6004], ['DEMO L-3', 7.1006, 125.6006], ['DEMO L-4', 7.1008, 125.6008]];
const kml = () => T.kmlOf('DEMO LAYERS', PINS.map(([name, lat, lon]) => ({ name, lat, lon, desc: 'Made up' })));
const layMenu = async (page) => { await page.click('#ggLayT', { button: 'right' }); await page.waitForTimeout(100); };
const head = (page) => page.evaluate(() => ({ on: document.getElementById('ggLayAll').checked, n: document.getElementById('ggLayN').textContent, dim: document.getElementById('ggRows').classList.contains('alloff'), label: document.getElementById('ggLayAll').getAttribute('aria-label') }));
const ticks = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#ggRows .gg-lrow')].map((r) => [r.querySelector('.nm').textContent, r.querySelector('input[data-a="vis"]').checked])));
const drawn = async (page) => { await page.evaluate(() => window.__polecam.map.fire('moveend')); await page.waitForTimeout(400); return page.evaluate(() => window.__polecam.globe.G.drawn.pins); };
const tickRow = async (page, name, on) => { await page.evaluate(([n, o]) => { const r = [...document.querySelectorAll('#ggRows .gg-lrow')].find((x) => x.querySelector('.nm').textContent === n); const c = r.querySelector('input[data-a="vis"]'); if (c.checked !== o) c.click(); }, [name, on]); await page.waitForTimeout(250); };
const heading = async (page, on) => { await page.evaluate((o) => { const c = document.getElementById('ggLayAll'); if (c.checked !== o) c.click(); }, on); await page.waitForTimeout(300); };
const visOf = (page) => page.evaluate(() => Object.fromEntries(window.__polecam.globe.G.items.filter((x) => x.type !== 'folder').map((x) => [x.name, x.vis !== false])));

test('the Layers heading\'s tick hides every layer and brings back the same ones; a layer ticked turns it on; kept after a reload, in a backup and its restore; Import, + Folder, Copy and Paste still work', async () => {
  const one = await T.open(); let page = one.page;
  await page.click('#ggBtn'); await T.give(page, 'DEMO layers.kml', Buffer.from(kml()), 'application/vnd.google-earth.kml+xml'); await T.importNow(page);
  await page.evaluate(() => { const m = window.__polecam.map; m.setView([7.1005, 125.6005], 17, { animate: false }); }); await page.waitForTimeout(500);
  let h = await head(page);
  assert.deepEqual([h.on, h.n, h.dim, h.label], [true, '4', false, 'Show the ticked layers, or hide them all for now'], 'the heading\'s tick, on; the count');
  const box = await page.evaluate(() => { const r = document.getElementById('ggLayAll').getBoundingClientRect(), t = document.getElementById('ggLayT').getBoundingClientRect(); return r.right <= t.left + 1 && r.width >= 16; });
  assert.equal(box, true, 'before "Layers"');
  // three of four ticked
  await tickRow(page, 'DEMO L-4', false);
  h = await head(page); assert.equal(h.n, '3 of 4 shown'); assert.equal(await drawn(page), 3);
  const before4 = await visOf(page);
  // untick the heading: nothing drawn, each row keeps its tick, no item's vis changed
  await heading(page, false);
  h = await head(page); assert.deepEqual([h.on, h.n, h.dim], [false, 'all hidden', true]);
  assert.equal(await drawn(page), 0, 'nothing of the Layers drawn');
  assert.deepEqual(await ticks(page), { 'DEMO LAYERS': true, 'DEMO L-1': true, 'DEMO L-2': true, 'DEMO L-3': true, 'DEMO L-4': false }, 'each row keeps its tick');
  assert.deepEqual(await visOf(page), before4, 'no item\'s own tick changed');
  // tick it again: the same three back
  await heading(page, true);
  h = await head(page); assert.deepEqual([h.on, h.n, h.dim], [true, '3 of 4 shown', false]); assert.equal(await drawn(page), 3, 'the same three');
  // hidden again; a fourth ticked meanwhile: the heading on, the four shown
  await heading(page, false); await tickRow(page, 'DEMO L-4', true);
  h = await head(page); assert.deepEqual([h.on, h.n], [true, '4'], 'a layer ticked while all hidden: the heading on'); assert.equal(await drawn(page), 4);
  // hidden; a reload keeps it
  await tickRow(page, 'DEMO L-2', false); await heading(page, false);
  await page.evaluate(() => window.__polecam.globe.saveNow());
  await page.reload(); await T.boot(page); await page.click('#ggBtn').catch(() => {}); await page.waitForTimeout(400);
  h = await head(page); assert.deepEqual([h.on, h.n], [false, 'all hidden'], 'kept after a reload');
  assert.deepEqual(await ticks(page), { 'DEMO LAYERS': true, 'DEMO L-1': true, 'DEMO L-2': false, 'DEMO L-3': true, 'DEMO L-4': true });
  // the backup carries it; restored on another computer
  await layMenu(page); const [dl] = await Promise.all([page.waitForEvent('download'), T.pick(page, 'Back up the Globe')]);
  const BAK = fs.readFileSync(await dl.path()), dir = await T.GC.zipDir(new Uint8Array(BAK)), hd = JSON.parse(Buffer.from(await T.GC.zipRead(new Uint8Array(BAK), dir.find((e) => e.name === 'globe/globe.json'))).toString());
  assert.equal(hd.off, true, 'the backup says every layer is hidden');
  // + Folder, Copy and Paste still work while hidden
  const n0 = (await T.G(page)).length;
  await page.click('#ggBar [data-g="folder"]'); /* ((beta 7.80, interface fix 21, changed on purpose) in the top bar only) */ await page.waitForTimeout(300);
  assert.equal((await T.G(page)).length, n0 + 1, '+ Folder');
  await T.rowMenu(page, 'DEMO L-1'); await T.pick(page, 'Copy'); await T.rowMenu(page, 'DEMO LAYERS'); await T.pick(page, 'Paste');
  assert.equal((await T.G(page)).filter((x) => x.name === 'DEMO L-1').length, 2, 'Copy and Paste');
  assert.deepEqual(one.errors, []); await one.ctx.close();
  const two = await T.open(); page = two.page; await page.click('#ggBtn');
  await layMenu(page); const [fc] = await Promise.all([page.waitForEvent('filechooser'), T.pick(page, 'Restore the Globe from a backup…')]);
  await fc.setFiles({ name: 'Globe_BACKUP.zip', mimeType: 'application/zip', buffer: BAK }); await page.waitForTimeout(400);
  await page.click('#askBox .row button:text-is("Restore")'); await T.until(page, () => !window.GeGlobe.busy() && document.getElementById('ggImp').hidden, null, 60); await page.waitForTimeout(400);
  h = await head(page); assert.deepEqual([h.on, h.n], [false, 'all hidden'], 'the restore puts it back');
  assert.equal((await visOf(page))['DEMO L-2'], false, 'and each layer\'s own tick');
  // Import while hidden still adds; the heading on again shows the ticked ones
  await T.give(page, 'DEMO more.kml', Buffer.from(T.kmlOf('DEMO MORE', [{ name: 'DEMO M-1', lat: 7.1010, lon: 125.6010, desc: 'Made up' }])), 'application/vnd.google-earth.kml+xml'); await T.importNow(page);
  assert.ok((await T.G(page)).some((x) => x.name === 'DEMO M-1'), 'Import');
  await heading(page, true); await page.evaluate(() => { const m = window.__polecam.map; m.setView([7.1006, 125.6006], 17, { animate: false }); }); await page.waitForTimeout(300);
  assert.equal(await drawn(page), 4, 'the ticked ones: L-1, L-3, L-4 and the new M-1');
  assert.deepEqual(two.errors, []); await two.ctx.close();
});
