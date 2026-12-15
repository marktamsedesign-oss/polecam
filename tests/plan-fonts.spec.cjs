/* (beta 7.57, the template's fonts) The Drawing shows the plan's texts in the fonts the plan PDF prints them in. Run: node --test tests/plan-fonts.spec.cjs (the
   PDF and the display list: tests/plan-fonts.test.cjs). The owner: "The template is the reference: the on-screen Drawing and the exported plan PDF must show
   text the way the template DXF's text styles define it." and "Drawing: load the same bundled fonts with the FontFace API before drawing, render SHX text with
   the same stroke font, and drop the 'stretch to Helvetica's width' step, because the real font now gives the real width."
   The app (a computer, 1280 x 900), a made-up As-Plan project (seven poles) on the made-up template with made-up text styles of every kind of font
   (tests/plan-fonts-fixture.cjs: Arial, Times New Roman, Courier New bold, Arial Narrow, a TrueType font that is not bundled, romans.shx and txt.shx, each with
   a width factor and an oblique angle); each pole's details in one of those styles (Text format's font, kept as the Drawing keeps it):
   - the faces the plan's texts are in are loaded for the canvas (the FontFace API, from vendor/fonts/f1), and each TrueType text is drawn in the bundled font
     the PDF embeds for it, at its own width: not stretched, and as wide for its height as the same words in the PDF (the export's DXF, made a PDF on the page);
   - an SHX text is not a font's text on the canvas: it is drawn as strokes;
   - Text format: a font picked shows in the text box in the bundled font it prints with.
   Uses an isolated browser profile and a local HTTP server; every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { editOn } = require('./drawing-edit.cjs');
const FX = require('./plan-fonts-fixture.cjs');
const A = require('./regression/_fonts-drawing.cjs'); // (the app, the made-up project and template, the canvas' texts recorded)
const { open, drawing, shown, fills, fontsNow, exportDxf, pdfOf, faceOf, FONT_OF, SHOTS } = A;

A.useApp();
const hyp = (a, b) => Math.hypot(a, b);
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);

test('the Drawing draws each text in the font the PDF prints it in (the bundled fonts, loaded with FontFace), at the PDF\'s widths; an SHX text as strokes; Text format\'s box in that font', async () => {
  const { ctx, page, errors } = await open();
  await drawing(page); await shown(page);
  // the faces the texts are in: loaded for the canvas (FontFace), the Drawing drawn again with them
  const F = await fontsNow(page);
  assert.ok(F.texts && F.texts.length > 20, `the plan's texts: ${F.texts && F.texts.length}`);
  const TT = F.texts.filter((t) => !t.hx), SX = F.texts.filter((t) => t.hx);
  for (const file of ['GeSans-Regular.ttf', 'GeSerif-Regular.ttf', 'GeMono-Bold.ttf']) assert.ok(F.loaded.includes(file), `${file}: loaded for the canvas (${F.loaded.join(', ')})`);
  assert.ok(await page.evaluate(() => document.fonts.check('64px "GeSAA Serif"') && document.fonts.check('bold 64px "GeSAA Mono"')), 'the bundled families registered with the page (FontFace)');
  assert.ok(F.drawn.own > 0 && F.drawn.near === 0, `every TrueType text drawn in its bundled font, none in the device's nearest: ${JSON.stringify(F.drawn)}`);
  assert.ok(F.drawn.shx > 0 && SX.length > 0, `SHX texts drawn as strokes: ${JSON.stringify(F.drawn)}`);
  // each style's details: in the bundled font of its style (the same face the PDF embeds)
  const lab = (id) => F.texts.filter((t) => t.s.includes(`CC-${9000 + +id.slice(1)}`));
  for (const [id, want] of [['s1', 0], ['s2', 4], ['s3', 9], ['s4', 0], ['s5', 0]]) { const L = lab(id); assert.ok(L.length >= 1 && L.every((t) => !t.hx && faceOf(t) === want), `${FONT_OF[id]}: face ${want} (${JSON.stringify(L.map((t) => [t.s, faceOf(t), t.hx]))})`); }
  for (const id of ['s6', 's7']) { const L = lab(id); assert.ok(L.length >= 1 && L.every((t) => t.hx === 1), `${FONT_OF[id]}: the Hershey simplex's strokes`); }
  // what the canvas fills: each TrueType text in its face's bundled family, not stretched, its own width the list's (the PDF's)
  const FT = await fills(page); assert.ok(FT.length > 0, 'texts filled');
  const shxWords = new Set(SX.map((t) => t.s)); for (const x of FT) assert.ok(!shxWords.has(x.s) || TT.some((t) => t.s === x.s), `${x.s}: an SHX text is strokes, not a font's text`);
  const seen = new Set(); // (the faces compared)
  for (const x of FT) {
    const L = TT.filter((t) => t.s === x.s); if (!L.length) continue; const ix = faceOf(L[0]); if (L.some((t) => faceOf(t) !== ix || Math.abs(t.w - L[0].w) > 1e-9)) continue; const t = L[0], css = F.css[ix]; // (the same words in more than one face: left out)
    assert.equal(x.font.replace(/\s+/g, ' '), css.replace(/\s+/g, ' '), `${t.s}: drawn in ${css}`); assert.match(x.font, /GeSAA (Sans|Serif|Mono)/);
    const k = L.map((q) => (hyp(x.m[0], x.m[1]) / hyp(x.m[2], x.m[3])) * (hyp(q.m[2], q.m[3]) / hyp(q.m[0], q.m[1]))); assert.ok(k.some((v) => Math.abs(v - 1) < 1e-6), `${t.s}: not stretched (${k.join(', ')})`);
    near(x.w / 64, t.w, t.w * 0.004 + 0.01, `${t.s}: its width on the canvas, the font's own (em) = the plan's (the PDF's)`); seen.add(ix);
  }
  for (const ix of [0, 4, 8, 9]) assert.ok(seen.has(ix), `face ${ix} drawn and compared (${[...seen].join(', ')})`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'fonts-drawing.png') });
  // the PDF of the export: the same words as wide for their height as on the Drawing (the font, its width factor, narrowed, slanted alike)
  const ex = await exportDxf(page);
  const R = await pdfOf(page, ex.text), geo = R.pages[R.pages.length - 1], P = FX.pdfTexts(geo.ops).filter((p) => !p.hidden);
  const both = new Set(); // (the faces compared with the PDF)
  for (const id of ['s1', 's2', 's3', 's4', 's5']) for (const t of lab(id)) {
    const p = P.filter((q) => q.s === t.s); if (p.length !== 1) continue; const fn = geo.fonts[p[0].font]; let w = 0; for (const ch of p[0].s) w += fn.widths[ch.charCodeAt(0) - fn.first];
    const rPdf = (w / 1000) * hyp(p[0].m[0], p[0].m[1]) / hyp(p[0].m[2], p[0].m[3]), x = FT.find((q) => q.s === t.s); if (!x) continue;
    const rDrw = (x.w / 64) * hyp(x.m[0], x.m[1]) / (hyp(x.m[2], x.m[3]));
    near(rDrw, rPdf, rPdf * 0.005, `${FONT_OF[id]} "${t.s}": as wide for its height on the Drawing as in the PDF`); assert.match(fn.base, new RegExp(`\\+${['GeSAASans-Regular', 'GeSAASerif-Regular', 'GeSAAMono-Bold'][[0, 4, 9].indexOf(faceOf(t))]}$`), `${t.s}: the PDF embeds the same font`); both.add(faceOf(t));
  }
  for (const ix of [0, 4, 9]) assert.ok(both.has(ix), `face ${ix}: the Drawing's texts found in the PDF and compared (${[...both].join(', ')})`);
  // Text format: the box in the bundled font of the font picked, as the PDF prints it
  await drawing(page); await shown(page); await editOn(page);
  await page.evaluate(() => { window.__polecam.drwTest.sel(['lbl:s1']); window.__polecam.drwTest.act('text'); }); await page.waitForTimeout(500);
  let X = await page.evaluate(() => window.__polecam.drwTxt()); assert.ok(X.open && X.fmt && X.fmt.shown, 'the text editor and its format bar');
  for (const [font, fam] of [['DEMO TIMES', 'GeSAA Serif'], ['DEMO COURIER', 'GeSAA Mono'], ['DEMO MISSING', 'GeSAA Sans'], ['DEMO ROMANS', 'GeSAA Sans']]) {
    await page.selectOption('#drawTxtFont', font); X = await page.evaluate(() => window.__polecam.drwTxt()); assert.match(X.fmt.look.family, new RegExp(`^"?${fam}"?,`), `${font}: the box in ${fam}`);
  }
  await page.selectOption('#drawTxtFont', 'DEMO NARROW'); X = await page.evaluate(() => window.__polecam.drwTxt()); assert.match(X.fmt.look.family, /GeSAA Sans/, 'Arial Narrow: Liberation Sans (narrowed as near as a box can)');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  assert.deepEqual(errors, []);
  await ctx.close();
});
