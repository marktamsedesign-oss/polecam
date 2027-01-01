/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E20; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the CEF plan's PDF on the app's own frame (the fallback when no template can be used) printed ’ — € ™ … • as "?", and a
   photo whose picture was not on the phone or could not be read was left out of the PDF without a word.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E20).
   Run: node --test tests/regression/cef-own-frame-pdf-characters-and-pictures.test.cjs
   The engine's toPDF (modules/cef/50_export.js) on a made-up plan: every letter of Windows-1252 is printed as typed (pdftotext where the machine has
   it, and the PDF's own strings in any case); toPDF.last.missing names each picture that is not in the PDF, which the editor says in its note
   (tests/regression/cef-export-says-missing-pictures.spec.cjs). */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const H = require('./_cef.cjs');

const ODD = '’ ‘ “ ” — – … • € ™ · É Ñ Š Œ';
const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const HAVE_PDFTOTEXT = !spawnSync('pdftotext', ['-v']).error;

/** The PDF of the plan sk on the app's own frame (its photo pages too) with the pictures IMG: { bytes, missing } */
async function ownPdf(E, sk, IMG) {
  E.ARG = JSON.parse(JSON.stringify(sk)); E.IMG = IMG || {};
  const bytes = Buffer.from(await vm.runInContext('toPDF(buildSheets(ARG, { details: false, photos: true }), IMG, ARG)', E));
  return { bytes, missing: JSON.parse(vm.runInContext('JSON.stringify((toPDF.last && toPDF.last.missing) || null)', E)) };
}

test('E20: the own-frame PDF prints ’ — € ™ … • and the other Windows-1252 letters as typed, not "?"', async () => {
  const E = H.engine();
  const sk = H.named(E, { name: 'DEMO’S SITE — PARAÑAQUE', id: 'DEMO-PQ-02', org: 'DEMO CONTRACTOR™ € … •' });
  const ii = H.frameTexts(E, sk).find((s) => s.name === 'ISOMETRIC').texts.find((t) => t.rk === 'f:PREPARED_BY');
  assert.ok(ii && ii.tid, 'the PREPARED BY field can be edited on the Sheets');
  sk.site.stx = { [ii.tid]: { t: 'DEMO ' + ODD } };
  const { bytes } = await ownPdf(E, sk, {});
  for (const own of HAVE_PDFTOTEXT ? [false, true] : [true]) {
    const all = H.pdfPages(bytes, own).join('\n');
    for (const w of ['DEMO’S SITE — PARAÑAQUE', 'DEMO CONTRACTOR™ € … •', 'DEMO ' + ODD]) assert.ok(all.includes(w), `${own ? 'the PDF\'s strings' : 'pdftotext'}: ${w}`);
    assert.ok(!/DEMO\?S|CONTRACTOR\?|\? PARA/.test(all), 'no "?" in their place');
  }
});

test('E20: only a letter the PDF\'s fonts have none for is "?", and a text of them does not stop the PDF', async () => {
  const E = H.engine();
  const sk = H.named(E, { name: 'DEMO 測試 ≥ 𝄞 SITE', id: 'DEMO-PQ-03' });
  const { bytes } = await ownPdf(E, sk, {});
  const all = H.pdfPages(bytes, true).join('\n');
  assert.ok(all.includes('DEMO ?? ? ? SITE'), 'one "?" for each letter it cannot print (one for a pair of UTF-16 halves too)');
});

test('E20: a photo whose picture is not on the phone or cannot be read is named in toPDF.last.missing; one printed is not', async () => {
  const E = H.engine();
  const sk = H.named(E, { name: 'DEMO SITE', id: 'DEMO-PQ-04' });
  sk.photos = [{ id: 'cefpdemo1', title: 'GATE', cap: 'DEMO GATE' }, { id: 'cefpdemo2', title: 'RACK', cap: 'DEMO RACK' }, { id: 'cefpdemo3', title: 'FDT', cap: 'DEMO FDT' }];
  const { bytes, missing } = await ownPdf(E, sk, { cefpdemo2: 'data:image/jpeg;base64,AAAAAAAA', cefpdemo3: PNG1 });
  assert.ok(bytes.length > 1000, 'the PDF is made');
  assert.deepEqual(missing, ['photo_01.jpg', 'photo_02.jpg'], 'the photo with no picture and the one that cannot be read');
  const again = await ownPdf(E, sk, { cefpdemo1: PNG1, cefpdemo2: PNG1, cefpdemo3: PNG1 });
  assert.deepEqual(again.missing, [], 'every picture there: nothing said (the list is the last PDF\'s, not kept from before)');
});
