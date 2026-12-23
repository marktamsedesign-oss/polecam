/* Regression test (found 2026-12-14 in the 7.57 prompt, part 6, the template's fonts; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: the Drawing did not show the template's fonts. Every text of the plan was drawn in the phone's Helvetica, Arial, Times New Roman or
     Courier New, stretched to the width the PDF gives it, and a text in an SHX font (romans, txt …) as Helvetica thickened, not as strokes. The owner: "The
     template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles define it."
   Now: the Drawing loads the open fonts bundled with the app that the plan's texts are in (the FontFace API) and draws each text in the one the PDF embeds for
     it, at its own width (no stretching), as wide for its height as in the PDF; an SHX text as the strokes of its Hershey font.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part 6, the template's text styles: the Drawing).
   Run: node --test tests/regression/drawing-template-fonts.spec.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const FX = require('../plan-fonts-fixture.cjs');
const A = require('./_fonts-drawing.cjs'); // (the app, the made-up project and template with made-up styles of every kind of font, the canvas' texts recorded)

A.useApp();
const hyp = (a, b) => Math.hypot(a, b);

test('the Drawing draws the template\'s fonts: the bundled font the PDF embeds, at its own width (as wide as in the PDF); an SHX text as strokes', async () => {
  const { ctx, page, errors } = await A.open();
  await A.drawing(page); await A.shown(page);
  const F = await A.fontsNow(page), TT = F.texts.filter((t) => !t.hx), SX = F.texts.filter((t) => t.hx);
  assert.ok(F.drawn && F.drawn.own > 0 && F.drawn.near === 0, `the TrueType texts in their bundled fonts, none in the device's nearest: ${JSON.stringify(F.drawn)}`);
  assert.ok(SX.length > 0 && F.drawn.shx > 0, `the SHX texts drawn as strokes: ${JSON.stringify(F.drawn)}`);
  const FT = await A.fills(page), faces = new Set();
  for (const x of FT) {
    assert.ok(!SX.some((t) => t.s === x.s) || TT.some((t) => t.s === x.s), `${x.s}: an SHX text is strokes, not a font's text`);
    const L = TT.filter((t) => t.s === x.s); if (!L.length || L.some((t) => A.faceOf(t) !== A.faceOf(L[0]))) continue; const t = L[0];
    assert.match(x.font, /^(italic )?(bold )?64px "GeSAA (Sans|Serif|Mono)"/, `${t.s}: in a bundled font, not the device's (${x.font})`);
    assert.ok(L.some((q) => Math.abs((hyp(x.m[0], x.m[1]) / hyp(x.m[2], x.m[3])) * (hyp(q.m[2], q.m[3]) / hyp(q.m[0], q.m[1])) - 1) < 1e-6), `${t.s}: not stretched`);
    assert.ok(Math.abs(x.w / 64 - t.w) <= t.w * 0.004 + 0.01, `${t.s}: its own width on the canvas (${x.w / 64} em) is the PDF's (${t.w} em)`); faces.add(A.faceOf(t));
  }
  for (const [ix, nm] of [[0, 'Liberation Sans (Arial)'], [4, 'Liberation Serif (Times New Roman)'], [9, 'Liberation Mono Bold (Courier New bold)']]) assert.ok(faces.has(ix), `${nm} drawn`);
  // the export's PDF: the same words as wide for their height as on the Drawing
  const ex = await A.exportDxf(page), R = await A.pdfOf(page, ex.text), geo = R.pages[R.pages.length - 1], P = FX.pdfTexts(geo.ops).filter((p) => !p.hidden); let n = 0;
  for (const x of FT) { const p = P.filter((q) => q.s === x.s); if (p.length !== 1 || !TT.some((t) => t.s === x.s)) continue; const fn = geo.fonts[p[0].font]; let w = 0; for (const ch of p[0].s) w += fn.widths[ch.charCodeAt(0) - fn.first];
    const rPdf = (w / 1000) * hyp(p[0].m[0], p[0].m[1]) / hyp(p[0].m[2], p[0].m[3]), rDrw = (x.w / 64) * hyp(x.m[0], x.m[1]) / hyp(x.m[2], x.m[3]);
    assert.ok(Math.abs(rDrw - rPdf) <= rPdf * 0.005, `"${x.s}": as wide for its height on the Drawing (${rDrw}) as in the PDF (${rPdf})`); n++; }
  assert.ok(n >= 4, `texts compared with the PDF: ${n}`);
  assert.deepEqual(errors, []);
  await ctx.close();
});
