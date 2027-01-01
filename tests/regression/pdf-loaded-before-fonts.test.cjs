/* Regression test (found 2026-12-14 in the 7.57 prompt, part 6, found while making it; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: with the template's fonts in (beta 7.57), dxfpdf.js stopped at its first line on a page that had loaded it before the font map
     (modules/fonts/gefonts.js): GeDxfPdf was never made, so nothing could print the plan PDF there ("Cannot read properties of undefined (reading
     'toPdf')"). The app loads the map first; a page, a tool or a test that loads dxfpdf.js on its own did not.
   Now: dxfpdf.js loaded alone reads the font map and its fonts' measures from beside it as it loads (a worker: importScripts), so it can be called
     at once (planList, as the Drawing's hash; toPdf): the PDF comes out with the bundled fonts embedded, as when the app loads it.
   Found: 2026-12-15. Fixed in: Beta 7.57 / 2.45.58 (part 6, the template's text styles: the PDF).
   Run: node --test tests/regression/pdf-loaded-before-fonts.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js')); // (PDF: where the map is loaded first, as in the app)
const FX = require('../plan-fonts-fixture.cjs');
const SEED = FX.withStyles(fs.readFileSync(path.join(root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'));
const BASE = 'http://made-up.test/';

/** A page in a box: a window with a document (a script of its own text is run as it is put in), an XMLHttpRequest and a fetch that read the
 *  repository's files; asked: the files read. */
function page() {
  const asked = [], file = (u) => path.join(root, decodeURIComponent(new URL(u, BASE).pathname));
  const doc = { currentScript: null, fonts: null, head: { appendChild(s) { if (s.text) run(null, s.text, s); } }, createElement: () => ({}) };
  class XMLHttpRequest { open(m, u, async) { this.u = u; this.sync = async === false; } send() { asked.push(new URL(this.u, BASE).pathname.slice(1)); try { this.responseText = fs.readFileSync(file(this.u), 'utf8'); this.status = 200; } catch (e) { this.status = 404; this.responseText = ''; } } }
  const win = { document: doc, location: { href: BASE + 'index.html' }, XMLHttpRequest, URL, TextEncoder, TextDecoder, setTimeout, clearTimeout, console,
    fetch: async (u) => { try { const b = fs.readFileSync(file(u)); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } catch (e) { return { ok: false, status: 404 }; } } };
  win.self = win; win.window = win;
  const ctx = vm.createContext(win);
  const run = (src, text, el) => { const was = doc.currentScript; doc.currentScript = el || { src }; try { vm.runInContext(text != null ? text : fs.readFileSync(file(src), 'utf8'), ctx, { filename: src || 'inline' }); } finally { doc.currentScript = was; } };
  return { win, asked, run: (src) => run(src) };
}

test('dxfpdf.js loaded before the font map: it reads the map from beside it as it loads, can be called at once, and prints the PDF with the bundled fonts', async () => {
  const P = page();
  P.run(BASE + 'reports.js'); P.run(BASE + 'dxftpl.js');
  assert.equal(P.win.GeFonts, undefined, 'the page has no font map yet');
  P.run(BASE + 'dxfpdf.js');
  assert.equal(typeof (P.win.GeDxfPdf && P.win.GeDxfPdf.toPdf), 'function', 'dxfpdf.js is made');
  assert.equal(typeof P.win.GeFonts, 'object', 'the font map is there as soon as dxfpdf.js is');
  assert.deepEqual(P.asked, ['modules/fonts/fontdata.js', 'modules/fonts/gefonts.js'], 'it read the map and its measures, from beside itself, in that order');
  const style = { 'lbl:s2': { font: 'DEMO TIMES' }, 'lbl:s3': { font: 'DEMO COURIER' }, 'lbl:s7': { font: 'DEMO ROMANS' } };
  const r = T.build(SEED, FX.madeUpJob({ style }));
  // called at once (the Drawing's hash of a plan: its display list): the same list as where the map was loaded first
  const L = P.win.GeDxfPdf.planList(r.text, r.report), L0 = PDF.planList(r.text, r.report);
  assert.ok(L && L.texts.length > 20, 'the display list made at once'); assert.equal(JSON.stringify(L.texts.map((t) => [t.s, t.f, t.ff || 0, t.w])), JSON.stringify(L0.texts.map((t) => [t.s, t.f, t.ff || 0, t.w])), 'its texts, fonts and widths as with the map loaded first');
  const pdf = await P.win.GeDxfPdf.toPdf(r.text, { title: 'MADE-UP PLAN' }), s = Buffer.from(pdf).toString('latin1');
  assert.match(s.slice(0, 5), /^%PDF-/, 'a PDF');
  assert.equal(JSON.stringify(pdf.report.fontFail), '[]', 'every font it uses is in it'); // (the page's own arrays: compared as text)
  assert.ok((s.match(/\/FontFile2 /g) || []).length >= 2, 'the bundled fonts are embedded');
  assert.match(s, /\/BaseFont \/[A-Z]{6}\+GeSAASerif-Regular/, 'Times New Roman printed in its bundled font (Liberation Serif)');
});
