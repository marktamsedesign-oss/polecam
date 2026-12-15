/* REGRESSION: do not delete or weaken. If the behaviour must change, update this test on purpose and say so in the README's "What changed".
   What the user saw: with the template's fonts in (beta 7.57), dxfpdf.js stopped at its first line on a page that had loaded it before the font map
     (vendor/fonts/gefonts.js): GeDxfPdf was never made, so nothing could print the plan PDF there ("Cannot read properties of undefined (reading
     'toPdf')"). The app loads the map first; a page, a tool or a test that loads dxfpdf.js on its own did not.
   Now: dxfpdf.js loaded alone is made at once, fetches the font map and its fonts' measures from beside it, and its toPdf waits for them: the PDF
     comes out with the bundled fonts embedded, as when the app loads it.
   Found: 2026-12-15. Fixed in: Beta 7.57 / 2.45.58 (part 6, the template's text styles: the PDF).
   Run: node --test tests/regression/pdf-loaded-before-fonts.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', '..');
const T = require(path.join(root, 'dxftpl.js'));
const FX = require('../plan-fonts-fixture.cjs');
const SEED = FX.withStyles(fs.readFileSync(path.join(root, 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'));
const BASE = 'http://made-up.test/';

/** A page in a box: a window with a document whose scripts are read from the repository, and a fetch that reads its files. */
function page() {
  const asked = [], file = (u) => path.join(root, decodeURIComponent(new URL(u).pathname));
  const doc = { currentScript: null, fonts: null, head: { appendChild(s) { asked.push(new URL(s.src).pathname.slice(1)); setImmediate(() => { run(s.src); s.onload && s.onload(); }); } }, createElement: () => ({}) };
  const win = { document: doc, URL, TextEncoder, TextDecoder, setTimeout, clearTimeout, console,
    fetch: async (u) => { try { const b = fs.readFileSync(file(new URL(u, BASE).href)); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; } catch (e) { return { ok: false, status: 404 }; } } };
  win.self = win; win.window = win;
  const ctx = vm.createContext(win);
  const run = (src) => { doc.currentScript = { src }; try { vm.runInContext(fs.readFileSync(file(src), 'utf8'), ctx, { filename: src }); } finally { doc.currentScript = null; } };
  return { win, asked, run };
}

test('dxfpdf.js loaded before the font map: made at once, it fetches the map from beside it and prints the PDF with the bundled fonts', async () => {
  const P = page();
  P.run(BASE + 'reports.js'); P.run(BASE + 'dxftpl.js');
  assert.equal(P.win.GeFonts, undefined, 'the page has no font map yet');
  P.run(BASE + 'dxfpdf.js');
  assert.equal(typeof (P.win.GeDxfPdf && P.win.GeDxfPdf.toPdf), 'function', 'dxfpdf.js is made though the font map is not there yet');
  assert.deepEqual(P.asked, ['vendor/fonts/fontdata.js', 'vendor/fonts/gefonts.js'], 'it fetches the map and its measures, from beside itself, in that order');
  const style = { 'lbl:s2': { font: 'DEMO TIMES' }, 'lbl:s3': { font: 'DEMO COURIER' }, 'lbl:s7': { font: 'DEMO ROMANS' } };
  const r = T.build(SEED, FX.madeUpJob({ style }));
  const pdf = await P.win.GeDxfPdf.toPdf(r.text, { title: 'MADE-UP PLAN' }), s = Buffer.from(pdf).toString('latin1');
  assert.equal(typeof P.win.GeFonts, 'object', 'the font map came');
  assert.match(s.slice(0, 5), /^%PDF-/, 'a PDF');
  assert.equal(JSON.stringify(pdf.report.fontFail), '[]', 'every font it uses is in it'); // (the page's own arrays: compared as text)
  assert.ok((s.match(/\/FontFile2 /g) || []).length >= 2, 'the bundled fonts are embedded');
  assert.match(s, /\/BaseFont \/[A-Z]{6}\+GeSAASerif-Regular/, 'Times New Roman printed in its bundled font (Liberation Serif)');
});
