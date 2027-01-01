/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, CEF catch-all: characters; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a CEF plan's letters that are not English (PARAÑAQUE, é, a curly quote, a dash, the euro sign, …, •, ™, ·) printed in the PDF
   as "?" or as a code ("\U+00D1"), and the exporter's line under every sheet lost them ("PE-A" for PEÑA).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, the catch-all on characters; with E1, E20).
   Run: node --test tests/regression/cef-characters-in-pdf.test.cjs
   The same letters typed in every kind of place the user writes in (the site's name, an item's name, a text of a sheet retyped, the company) are
   printed as typed (in capitals where the sheets write capitals) in the CEF PDF on the app's own frame (the fallback, 50_export.js); never "?",
   never "\U+". The same on the CEF template (printed by dxfpdf.js, whose TEXT \U+ codes are read by part E, item E1):
   tests/regression/cef-characters-on-template-pdf.test.cjs. The plan and its names are made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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

test('on the app\'s own frame (the fallback): every letter printed as typed', async () => {
  const pdf = await H.framePdf(E, plan());
  check(H.pdfPages(pdf).join('\n'), 'own frame (pdftotext)');
  check(H.pdfPages(pdf, true).join('\n'), 'own frame (the PDF\'s strings)');
});

test('the exporter\'s line under every sheet keeps its letters (it was cut to plain English letters)', () => {
  const src = fs.readFileSync(path.join(H.root, 'modules', 'cef', 'ui.js'), 'utf8'), line = (src.match(/^const footLine = .*$/m) || [])[0];
  assert.ok(line, 'footLine in the editor');
  assert.equal((src.match(/APP\.footer \|\| APP\.ver/g) || []).length, 1, 'the one place the line is made');
  const ctx = vm.createContext({ APP: { footer: 'EXPORTED BY JUAN PEÑA ’ — € · DEMO CONTRACTOR\tG-eSAA' } });
  vm.runInContext(line + '\nthis.out = footLine();', ctx);
  assert.equal(ctx.out, 'EXPORTED BY JUAN PEÑA ’ — € · DEMO CONTRACTOR G-eSAA');
});
