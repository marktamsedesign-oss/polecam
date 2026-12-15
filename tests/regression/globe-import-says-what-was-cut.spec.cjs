/* Regression test (found 2026-12-14 in the 7.57 prompt, part A; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the Globe's Import cut what was too long without a word: a name over 200 characters, a description over 16,000, more
   than 200 fields of extended data, a field name over 200 or a value over 2,000 characters were cut, and pictures that are not files of
   the KMZ (on the internet, or written into the file's text) were not shown; the Import box and its last message said nothing of it.
   The Import box now counts and names (the first few items) each kind of cut, before Import is pressed, for a KMZ, a KML and a CSV; the
   last message says what was cut; the app log has the counts only. Nothing is fetched.
   The Globe is a computer's: tried at 1366 × 768.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part A, item 9; the scan's C14).
   Run: node --test tests/regression/globe-import-says-what-was-cut.spec.cjs */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const T = require('./_globe.cjs');

before(async () => { await T.start(); });
after(async () => { await T.stop(); });

const lines = (page) => page.evaluate(() => [...document.querySelectorAll('#ggImpMore > div')].map((d) => d.textContent));
const LONG = 'DEMO LONG NAME '.repeat(18).trim(); // (269 characters)

test('a KMZ: names, descriptions, extended data and fields cut, and pictures not in the file, each counted and named in the box and said after the import; kept as cut; the log has counts only', async () => {
  const { ctx, page, errors, out } = await T.open();
  const rows = Array.from({ length: 230 }, (_, i) => `<Data name="DEMO F${i + 1}"><value>v${i + 1}</value></Data>`).join('');
  const kml = T.kmlOf('DEMO CUTS', [
    { name: LONG, lat: 7.1010, lon: 125.6010, desc: 'A long name' },
    { name: 'DEMO WORDY', lat: 7.1012, lon: 125.6012, desc: 'DEMO words '.repeat(1600) },
    { name: 'DEMO MANY FIELDS', lat: 7.1014, lon: 125.6014, more: `<ExtendedData>${rows}</ExtendedData>` },
    { name: 'DEMO BIG FIELD', lat: 7.1016, lon: 125.6016, more: `<ExtendedData><Data name="${'K'.repeat(230)}"><value>short</value></Data><Data name="Notes"><value>${'x'.repeat(2500)}</value></Data></ExtendedData>` },
    { name: 'DEMO OUTSIDE', lat: 7.1018, lon: 125.6018, desc: '<img src="https://p.example/a.jpg"/><img src="http://p.example/b.jpg"/><img src="data:image/png;base64,AAAA"/><img src="file:///C:/x.jpg"/>Existing' },
    { name: 'DEMO PLAIN', lat: 7.1020, lon: 125.6020, desc: 'Nothing cut' },
  ]);
  await page.click('#ggBtn'); await T.give(page, 'DEMO cuts.kmz', T.kmz(kml, []));
  const L = await lines(page);
  assert.deepEqual(L, [
    '2 pictures on the internet: not loaded (nothing is fetched); each shows as a link.',
    '2 pictures that are not files of this KMZ (written into its text, or on a computer\u2019s disk): each shows as [picture].',
    `1 name cut to 200 characters (${LONG.slice(0, 57)}…).`,
    '1 description cut at 16,000 characters (DEMO WORDY).',
    '1 item with more than 200 fields of extended data: the first 200 kept (DEMO MANY FIELDS).',
    '1 item with a field name over 200 or a value over 2,000 characters: cut there (DEMO BIG FIELD).',
  ]);
  await T.toasts(page); await T.importNow(page);
  const said = (await T.toasts(page)).join(' | ');
  assert.match(said, /6 items imported into “DEMO CUTS”\. Cut: 1 name, 1 description, 1 item's extended data, 1 item's fields\. Not shown: 4 pictures not in the file\./, said);
  const it = await T.G(page), by = (n) => it.find((x) => x.name === n);
  assert.equal(it.find((x) => x.name.startsWith('DEMO LONG')).name.length, 200); assert.equal(by('DEMO WORDY').desc.length, 16000); assert.equal(by('DEMO MANY FIELDS').data.length, 200);
  assert.deepEqual(by('DEMO BIG FIELD').data.map((r) => [r.k.length, r.v.length]), [[200, 5], [5, 2000]]); assert.equal(by('DEMO PLAIN').desc, 'Nothing cut');
  assert.deepEqual(out.filter((u) => /p\.example/.test(u)), [], 'nothing fetched');
  await page.waitForTimeout(1700); const logged = await page.evaluate(() => localStorage.getItem('polecam.log') || '');
  assert.match(logged, /globe\.import/); assert.match(logged, /cutName/); assert.ok(!/DEMO (LONG|WORDY|MANY|BIG|OUTSIDE|CUTS)/.test(logged), 'no name in the log');
  assert.deepEqual(errors, []); await ctx.close();
});

test('a CSV and a KML alone: what they cut is said too; a file with nothing cut says nothing of it', async () => {
  const { ctx, page, errors } = await T.open({ viewport: T.SMALL });
  const cols = Array.from({ length: 210 }, (_, i) => `c${i + 1}`), csv = `name,lat,long,${cols.join(',')}\n${LONG},7.101,125.601,${cols.map((c) => `${c}v`).join(',')}\nDEMO ROW 2,7.102,125.602,${cols.map(() => '').join(',')}\n`;
  await page.click('#ggBtn'); await T.give(page, 'DEMO cuts.csv', csv, 'text/csv');
  const L = await lines(page);
  assert.ok(L.includes(`1 name cut to 200 characters (${LONG.slice(0, 57)}…).`), L.join(' / ')); assert.ok(L.includes(`1 item with more than 200 fields of extended data: the first 200 kept (${LONG.slice(0, 57)}…).`), L.join(' / '));
  await T.importNow(page); assert.equal((await T.G(page)).find((x) => x.name.startsWith('DEMO LONG')).data.length, 200);
  await T.give(page, 'DEMO cuts.kml', T.kmlOf('DEMO K', [{ name: 'DEMO KW', lat: 7.103, lon: 125.603, desc: 'DEMO words '.repeat(1600) }]), 'application/vnd.google-earth.kml+xml');
  assert.deepEqual(await lines(page), ['1 description cut at 16,000 characters (DEMO KW).']); await page.click('#ggImpNo');
  await T.give(page, 'DEMO fine.kml', T.kmlOf('DEMO FINE', [{ name: 'DEMO OK', lat: 7.104, lon: 125.604, desc: 'Short' }]), 'application/vnd.google-earth.kml+xml');
  assert.deepEqual(await lines(page), []); await page.click('#ggImpNo');
  assert.deepEqual(errors, []); await ctx.close();
});
