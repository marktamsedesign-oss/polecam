/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, CEF catch-all: characters, with E1; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a CEF plan's letters that are not English (PARAÑAQUE, é, a curly quote, a dash, the euro sign, …, •, ™, ·) printed in the PDF
   as "?" or as a code ("\U+00D1"), and the exporter's line under every sheet lost them ("PE-A" for PEÑA).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, the catch-all on characters; with E1, E20).
   Run: node --test tests/regression/cef-characters-on-template-pdf.test.cjs
   The same letters typed in every kind of place the user writes in (the site's name, an item's name, a text of a sheet retyped, the company) are
   printed as typed (in capitals where the sheets write capitals) in the CEF PDF on the CEF template (the generic one and a client's, printed by
   dxfpdf.js); never "?", never "\U+". The app's own frame: tests/regression/cef-characters-in-pdf.test.cjs. The plan and its names are made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_cef.cjs');

const ODD = 'Ñ É … • € ™ ’ — ·';      /* (as the sheets write them: capitals) */
const E = H.engine();
/** the made-up plan: the letters in the site's name, the company, the GENSET's name and the NOTES heading of the LEGEND sheet retyped */
function plan() {
  const sk = H.named(E, { name: 'PARAÑAQUE ñ é … • € ™ ’ — ·', id: 'DEMO-PQ-09', org: 'DEMO CONTRACTOR ñ é … • € ™ ’ — ·' });
  const gen = sk.els.find((e) => H.run(E, `elLabel(ARG.S, ARG.S.els.find((q) => q.id === ARG.id))`, { S: sk, id: e.id }) === 'GENSET');
  assert.ok(gen, 'the plan has a GENSET'); gen.name = 'GS-ñé…•€™’—·';      /* (no space: a name is wrapped at its spaces) */
  const notes = H.frameTexts(E, sk).find((s) => s.name === 'LEGEND').texts.find((t) => t.s === 'NOTES');
  assert.ok(notes && notes.tid, 'the NOTES heading of the LEGEND sheet');
  sk.site.stx = Object.assign({}, sk.site.stx, { [notes.tid]: { t: 'NOTES ' + ODD } });
  return sk;
}
const WANT = ['PARAÑAQUE ' + ODD, 'DEMO CONTRACTOR ' + ODD, 'GS-ÑÉ…•€™’—·', 'NOTES ' + ODD];
function check(all, where) {
  assert.ok(!all.includes('\\U+'), `${where}: no \\U+ code`);
  for (const w of WANT) assert.ok(all.includes(w), `${where}: "${w}" printed as typed`);
  assert.ok(!/PARA\?AQUE|GS-\?|NOTES \?|CONTRACTOR \?/.test(all), `${where}: no "?" for a letter`);
}

for (const [name, tpl] of [['the generic CEF template', 'GENERIC'], ['a client\'s CEF template (made up)', 'SEED']]) {
  test(`on ${name}: every letter printed as typed`, async () => {
    const r = H.onTpl(E, H[tpl], plan());
    check(H.pdfPages(await H.tplPdf(r.text)).join('\n'), name);
  });
}

