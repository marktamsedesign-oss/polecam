/* Regression test (found 2026-12-14 in the 7.57 prompt, part D, "Characters"; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: letters that are not English printed as a code or as "?" in the PDFs: the CEF plan's "PARAÑAQUE" as "PARA\U+00D1AQUE" on the CEF
     template, ’ — € ™ … • as "?" on the CEF plan's own frame and in the splicing PDF, the middle dot · as "-", the exporter's line "PE-A" for PEÑA.
   Now: one made-up project, DEMO PARAÑAQUE, with Ñ ñ é … • € ™ ’ — · in its names, printed through the plan PDF, the CEF PDF (on the CEF template, the
     generic one and a client's, and on the app's own frame, the fallback) and the splicing PDF: each letter as itself, no "\U+", no "?".
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, items E1, E12, E20 and the CEF catch-all on characters; part D, "Characters").
   Run: node --test tests/regression/characters-print-in-every-pdf.test.cjs
   The project and every name in it are made up. The same letters each part prints on its own: plan-pdf-non-english-letters.test.cjs,
   cef-characters-on-template-pdf.test.cjs, cef-characters-in-pdf.test.cjs, splice-pdf-prints-every-character.test.cjs. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const P = require('./_plan.cjs');
const C = require('./_cef.cjs');
const SPL = require('./_splice.cjs');
const FX = require('../plan-fonts-fixture.cjs');

/* the one made-up project */
const ALL = 'Ñ ñ é … • € ™ ’ — ·', CAPS = 'Ñ Ñ É … • € ™ ’ — ·';      /* (CAPS: as the sheets that write capitals print them) */
const PROJECT = 'DEMO PARAÑAQUE', SITE = 'PARAÑAQUE ' + ALL, CLOSURE = 'CL-PEÑA…', STREET = 'CALLE PEÑA ’—·', ORG = 'DEMO CONTRACTOR';
/* Windows-1252, as the PDFs write these letters: each one's byte */
const W = { 'Ñ': 0xD1, 'ñ': 0xF1, 'é': 0xE9, 'É': 0xC9, '…': 0x85, '•': 0x95, '€': 0x80, '™': 0x99, '’': 0x92, '—': 0x97, '·': 0xB7 };
const win = (s) => [...s].map((ch) => String.fromCharCode(W[ch] != null ? W[ch] : ch.charCodeAt(0))).join('');
const noCode = (s, where) => { assert.ok(!/\\U\+[0-9A-Fa-f]{4}/.test(s), `${where}: no "\\U+" code`); };

test('the plan PDF: the site\'s name, a closure\'s ID and a street\'s name of DEMO PARAÑAQUE print each letter as itself (and so on the Drawing)', async () => {
  const j = P.richJob({});
  j.pts.find((p) => p.el === 'Site').siteName = SITE; j.pts.find((p) => p.closureId === 'CL-01').closureId = CLOSURE; j.roads[0].name = STREET;
  const r = P.T.build(FX.withStyles(P.SEED_BL), j);
  const pdf = await P.PDF.toPdf(r.text, { title: PROJECT, deflate: async (b) => new Uint8Array(zlib.deflateSync(Buffer.from(b))) });
  const R = FX.readPdf(pdf), tx = R.pages.flatMap((g) => FX.pdfTexts(g.ops)).map((t) => t.s);
  for (const g of R.pages) noCode(g.ops, 'the plan PDF');
  for (const [what, s] of [['the site\'s name', SITE], ['the closure\'s ID', CLOSURE], ['the street\'s name', STREET]]) {
    const hit = tx.filter((t) => t.includes(win(s)));
    assert.ok(hit.length, `${what}: "${s}" printed as typed: ${tx.filter((t) => /PARA|PE.A|CALLE/.test(t)).map((t) => Buffer.from(t, 'latin1').toString('hex')).join(' | ')}`);
    for (const t of hit) assert.ok(!t.includes('?'), `${what}: no "?"`);
  }
  const L = P.PDF.planList(r.text, r.report).texts.map((t) => t.s);
  for (const s of [SITE, STREET]) assert.ok(L.some((t) => t.includes(s)), `on the Drawing too: ${s}`);
});

/* the CEF plan of DEMO PARAÑAQUE: its site's name and its company carry the letters */
const E = C.engine();
const cefPlan = () => C.named(E, { name: SITE, id: 'DEMO-PQ-09', org: `${ORG} ${ALL}` });
function cefCheck(all, where) {
  noCode(all, where);
  for (const w of ['PARAÑAQUE ' + CAPS, `${ORG} ${CAPS}`]) assert.ok(all.includes(w), `${where}: "${w}" printed as typed`);
  assert.ok(!/PARA\?AQUE|CONTRACTOR \?/.test(all), `${where}: no "?" for a letter`);
}

for (const [name, tpl] of [['the generic CEF template', 'GENERIC'], ['a client\'s CEF template (made up)', 'SEED']]) {
  test(`the CEF PDF on ${name}: DEMO PARAÑAQUE's letters print as typed`, async () => {
    const r = C.onTpl(E, C[tpl], cefPlan());
    cefCheck(C.pdfPages(await C.tplPdf(r.text)).join('\n'), `the CEF PDF on ${name}`);
  });
}

test('the CEF PDF on the app\'s own frame (the fallback): DEMO PARAÑAQUE\'s letters print as typed', async () => {
  const pdf = await C.framePdf(E, cefPlan());
  cefCheck(C.pdfPages(pdf).join('\n'), 'the own frame');
  cefCheck(C.pdfPages(pdf, true).join('\n'), 'the own frame (the PDF\'s strings)');
});

test('the splicing PDF: DEMO PARAÑAQUE in the title block, a text box and a closure\'s ID print each letter as its own byte', () => {
  const words = `${PROJECT} — café … • € ™ O’NEIL ·`;
  const sv = SPL.saved({ A: { texts: [{ id: 't1', s: words }] }, set: { ek: 2 }, title: { project: `${PROJECT} · ${ALL}` } });
  sv.D = { rec: { d7tp20: { closureId: CLOSURE } } };
  const r = SPL.open(sv), pdf = SPL.SP.toPDF(SPL.SP.build(r.model, ['sld', 'detailed']).sheets, { title: 'DEMO_SPLICING', creator: 'G-eSAA' });
  const t = Buffer.from(pdf).toString('latin1'), T = []; t.replace(/\(((?:\\.|[^\\()])*)\) Tj/g, (m, s) => { T.push(s.replace(/\\([\\()])/g, '$1')); return m; });
  noCode(t, 'the splicing PDF');
  for (const [what, s] of [['the title block', `${PROJECT} · ${CAPS}`], ['the text box (in capitals)', words.toUpperCase()], ['the closure\'s ID', CLOSURE]])
    assert.ok(T.some((x) => x.includes(win(s))), `${what}: "${s}" printed as typed: ${T.filter((x) => /PARA|CAF|CL-/.test(x)).map((x) => Buffer.from(x, 'latin1').toString('hex')).join(' | ')}`);
  T.filter((x) => /PARA|CAF|CL-PE/.test(x)).forEach((x) => assert.ok(!x.includes('?'), `no "?": ${x}`));
  assert.ok(!T.some((x) => x.includes(`${win('PARAÑAQUE')} - `)), 'the middle dot is not a dash');
});
