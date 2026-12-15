/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E9; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a name on a CEF plan made Bold with Edit text printed plain in the PDF and the DXF on the CEF template: the template's style for
   names (CEF LABEL) won over the user's bold; a bold heading made plain stayed bold.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E9).
   Also the owner's check before pushing: a CEF PDF for a site named PARAÑAQUE, with title-block edits and a bold label, prints all of them.
   Run: node --test tests/regression/cef-bold-label-on-template.test.cjs. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_cef.cjs');

const E = H.engine();
/** the made-up plan: its GENSET's name made bold (Edit text on the name), the LEGEND sheet's NOTES heading made plain (Edit text on a sheet's text) */
function plan(over) {
  const sk = H.named(E, over || null);
  const key = H.run(E, '(() => { const S = ARG, e = S.els.find((q) => elLabel(S, q) === "GENSET"); return e ? e.id : null; })()', sk);
  assert.ok(key, 'the plan has a GENSET');
  sk.lab = Object.assign({}, sk.lab, { [key]: { b: true } });
  const notes = H.frameTexts(E, sk).find((s) => s.name === 'LEGEND').texts.find((t) => t.s === 'NOTES');
  assert.ok(notes && notes.tid && notes.b, 'the NOTES heading of the LEGEND sheet, bold to start with');
  sk.site.stx = Object.assign({}, sk.site.stx || {}, { [notes.tid]: { b: false } });
  return sk;
}
const styleOf = (dxf, t) => H.dxfStyle(dxf, t.style);
/** a bold style of the DXF: its font is bold (TrueType), or, a client's SHX style, the template's own bold one by its name */
const bold = (st) => H.isBoldStyle(st) || /bold/i.test((st && st.name) || '');

for (const [name, tpl, ttf] of [['the generic CEF template', 'GENERIC', true], ['a client\'s CEF template (made up, SHX fonts)', 'SEED', false]]) {
  test(`E9: on ${name}, a name made bold prints bold, a heading made plain prints plain (DXF${ttf ? ' and PDF' : ''})`, async () => {
    const sk = plan(), r = H.onTpl(E, H[tpl], sk), T = H.dxfTexts(r.text);
    const gen = T.filter((t) => t.s === 'GENSET'), notes = T.filter((t) => t.s === 'NOTES' && t.type === 'TEXT');
    assert.ok(gen.length >= 1, 'the GENSET\'s name is in the DXF');
    for (const t of gen) assert.ok(bold(styleOf(r.text, t)), `GENSET written in a bold style (${t.style})`);
    assert.ok(notes.length >= 1, 'the NOTES heading is in the DXF');
    assert.ok(notes.some((t) => !bold(styleOf(r.text, t))), `a NOTES heading made plain: in a plain style (${notes.map((t) => t.style).join(', ')})`);
    if (!ttf) return;      /* (an SHX font has no bold face in the PDF: it is drawn as the template's SHX style is) */
    const F = H.pdfTextFonts(await H.tplPdf(r.text)), pg = F.filter((t) => t.s === 'GENSET'), pn = F.filter((t) => t.s === 'NOTES');
    assert.ok(pg.length >= 1 && pg.every((t) => /bold/i.test(t.font || '')), `the PDF: GENSET in a bold face (${pg.map((t) => t.font).join(', ')})`);
    assert.ok(pn.some((t) => !/bold/i.test(t.font || '')), `the PDF: a NOTES in a plain face (${pn.map((t) => t.font).join(', ')})`);
  });
}

test('E9 and the owner\'s check: site PARAÑAQUE, title-block edits and a bold name all print in the CEF PDF on the template', async () => {
  const sk = plan({ name: 'PARAÑAQUE', id: 'DEMO-PQ-01' });
  const S0 = H.frameTexts(E, sk).find((s) => s.name === 'ISOMETRIC'), by = (role) => S0.texts.find((t) => t.rk === role);
  const prep = by('f:PREPARED_BY'), dwg = by('cap:DWG_NO');
  assert.ok(prep && dwg, 'the preparer\'s name and the DWG No. caption of the title block');
  sk.site.stx = Object.assign({}, sk.site.stx, { [prep.tid]: { t: 'DEMO CHECKER PQ' }, [dwg.tid]: { t: 'DWG NO. PQ' } });
  const r = H.onTpl(E, H.GENERIC, sk), T = H.dxfTexts(r.text);
  assert.deepEqual(r.last.lost, [], 'nothing without a place on the template');
  const pages = H.pdfPages(await H.tplPdf(r.text)), all = pages.join('\n');
  assert.ok(/DEMO-PQ-01 -? ?PARAÑAQUE/.test(all), 'the site\'s name with its Ñ in the PDF\'s title blocks and cover');
  assert.ok(!/PARA\?AQUE/.test(all), 'no ? for the Ñ');      /* (a TEXT's \U+00D1, the site's label on the views: tests/regression/cef-characters-on-template-pdf.test.cjs) */
  const iso = pages.find((p) => p.includes('ISOMETRIC DETAIL') && p.includes('GENSET'));
  assert.ok(iso, 'the isometric sheet in the PDF');
  for (const w of ['DEMO CHECKER PQ', 'DWG NO. PQ']) assert.ok(iso.includes(w), `${w}: printed on the isometric sheet`);
  assert.ok(T.some((t) => t.s.includes('DEMO CHECKER PQ')) && T.some((t) => t.s.includes('DWG NO. PQ')), 'and in the DXF');
  const F = H.pdfTextFonts(await H.tplPdf(r.text)).filter((t) => t.s === 'GENSET');
  assert.ok(F.length && F.every((t) => /bold/i.test(t.font || '')), 'the bold name in a bold face');
});
