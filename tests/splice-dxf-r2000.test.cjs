/* (beta 7.59) The splicing details' DXF as AutoCAD 2000 (AC1015) and the Company logo in their title block, headless (modules/splice: ask.js,
   pipe.js, splice.js), on the made-up project (tests/splice-fixture.cjs: every name, ID, place and number is made up) and a made-up logo
   (tests/regression/_splice.cjs: LOGO_PNG, a blue and an orange block; the JPEG below, the same kind of picture, made for this test).
   Run: node --test tests/splice-dxf-r2000.test.cjs (GESAA_PY: a Python with ezdxf for the DXF's audit; else python3)
   The owner (16 Dec): "can you add a Vendor or Contractor Logo to splicing details on the PDF and dxf lower left? make this logo be viewed, upload
   and replace on the settings?"; which logo: "Same Company logo"; the DXF: "Picture file next to DXF".
   - With no logo: the DXF is AutoCAD 2000's (R12 until 7.59, which cannot hold a picture), its layers, colours, DASHED, text styles and their
     fonts, the sheets side by side (1 unit = 1 mm) as before; the company's name in each title block; ezdxf reads it and its audit finds nothing.
   - With the logo (model.logo, as the app gives it): a picture in the left cell of each title block (its shape kept, in the middle, clear of
     the lines), the name not printed; the PDF holds its JPEG once and draws it on every sheet (the FTP's too); the DXF an IMAGE on each sheet
     linked to COMPANY_LOGO.png, the file that goes next to it (dxfFiles); the screen's <image> gets its picture by setAttribute only.
   - A JPEG logo is the PDF's picture itself and the DXF's COMPANY_LOGO.jpg; a picture that is not a PNG or a JPEG (by its own bytes), or a
     PNG with no JPEG for the PDF: no logo, the name prints. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./regression/_splice.cjs');
const { SP } = H;

/* a made-up JPEG, 24 x 10 pixels (a blue and an orange block on white), made for this test with Pillow */
const JPG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAKABgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDqPin8Q/FGh+PNT07S9T8izh8ry4/s8TYzEjHllJ6k962/CPjTX9Q+Hkup3d/5l8NUNsJPJjH7vyVbbgLjqSc4zXs1FdWOrwxOD+rU4KErJcy3067J6+pjhacqGI9tOXNH+V7fr+R5r4P8TavqHiK0tby78yCTfuXy0GcIxHIGeoFFelUV5OBw1TDU3CpUc3e93+W7PQxdeFealCCirbL/AIZH/9k=', 'base64');
const LOGO = { type: 'image/png', data: H.LOGO_PNG.toString('base64'), px: 60, py: 24, jpg: JPG.toString('base64') };
const NAME = 'DEMO CONTRACTOR'; /* (the made-up project's company: its title block's name) */

const work = () => H.open(H.saved({ A: { to: ['d7site01', 'd7site02'], count: 3 }, set: { ek: 2 } }));
const sheets = (logo, views, more) => { const r = work(); return SP.build(Object.assign({}, r.model, logo !== undefined ? { logo } : {}, more), views || ['sld', 'detailed']).sheets; };
/** a DXF's group pairs: [[code, value]] */
const pairs = (d) => { const L = d.split('\r\n'), o = []; for (let i = 0; i + 1 < L.length; i += 2) o.push([+L[i].trim(), L[i + 1]]); return o; };
/** its entities of a kind in a section: [{ code: [values] }] */
function ents(d, type, sec) {
  const P = pairs(d), out = []; let inSec = !sec, cur = null;
  for (let i = 0; i < P.length; i++) {
    const [c, v] = P[i];
    if (c === 2 && P[i - 1] && P[i - 1][1] === 'SECTION') { inSec = !sec || v === sec; continue; }
    if (c === 0) { cur = inSec && v === type ? {} : null; if (cur) out.push(cur); continue; }
    if (cur) (cur[c] = cur[c] || []).push(v);
  }
  return out;
}
const pdfS = (u) => Buffer.from(u).toString('latin1');
const pages = (pdf) => (pdf.match(/\/Type \/Page \//g) || []).length;
/* the title block's left cell (sheet mm): x 10 to 66, y 16 to 46 */
const CELL = [10, 16, 66, 46];

test('with no logo: the DXF is AutoCAD 2000\'s (AC1015), its layers, line types, text styles and places as the R12 file had them; the company\'s name in each title block; ezdxf reads it clean', () => {
  const sh = sheets(), d = SP.toDXF(sh), N = sh.length;
  assert.ok(N >= 2, 'several sheets: ' + N);
  assert.match(d, /\r\n {2}9\r\n\$ACADVER\r\n {2}1\r\nAC1015\r\n/, 'AutoCAD 2000');
  assert.match(d, /\r\n {2}9\r\n\$INSUNITS\r\n 70\r\n4\r\n/, 'millimetres');
  assert.ok(!/\r\n {2}0\r\n(IMAGE|IMAGEDEF|IMAGEDEF_REACTOR|RASTERVARIABLES|POLYLINE|VERTEX|SEQEND)\r\n/.test(d) && !/ACAD_IMAGE_DICT/.test(d), 'no picture; LWPOLYLINE in place of R12\'s POLYLINE');
  assert.ok(ents(d, 'LWPOLYLINE', 'ENTITIES').length > 0 && ents(d, 'SOLID', 'ENTITIES').length > 0 && ents(d, 'TEXT', 'ENTITIES').length > 0);
  /* the tables: DASHED as before, every layer SPL_<name> with its colour, the two text styles with their TrueType fonts */
  const lt = ents(d, 'LTYPE', 'TABLES').find((e) => e[2][0] === 'DASHED'); assert.deepEqual([lt[40][0], lt[49]], ['3.9', ['2.6', '-1.3']], 'DASHED 2.6 / 1.3');
  const lay = ents(d, 'LAYER', 'TABLES'), L = Object.fromEntries(lay.map((e) => [e[2][0], e]));
  for (const k of ['FRAME', 'TITLE', 'NOTE', 'TEXT']) { assert.ok(L['SPL_' + k], 'layer SPL_' + k); assert.equal(+L['SPL_' + k][62][0], SP.LAYERS[k][0], 'its colour'); assert.equal(L['SPL_' + k][6][0], SP.LAYERS[k][3] ? 'DASHED' : 'Continuous'); }
  const st = Object.fromEntries(ents(d, 'STYLE', 'TABLES').map((e) => [e[2][0], e[3][0]])); assert.equal(st.STANDARD, 'arial.ttf'); assert.equal(st.BOLD, 'arialbd.ttf');
  /* the sheets side by side, 1 unit = 1 mm: each frame 400 x 277 at x = 10 + 450 per sheet */
  const fr = ents(d, 'LWPOLYLINE', 'ENTITIES').filter((e) => e[8][0] === 'SPL_FRAME' && e[90][0] === '4');
  const at = fr.map((e) => [+e[10][0], +e[20][0], +e[10][2], +e[20][2]].join(' '));
  sh.forEach((_, i) => assert.ok(at.includes([10 + 450 * i, 10, 410 + 450 * i, 287].join(' ')), 'sheet ' + (i + 1) + '\'s frame, side by side'));
  /* the company's name in each title block */
  assert.equal(ents(d, 'TEXT', 'ENTITIES').filter((e) => e[1][0] === NAME).length, N, 'the name on every sheet');
  /* every handle once; every entity owned by the model */
  const hs = pairs(d).filter(([c]) => c === 5 || c === 105).map(([, v]) => v); assert.equal(new Set(hs).size, hs.length, 'handles unique');
  assert.ok(ents(d, 'TEXT', 'ENTITIES').every((e) => e[330][0] === '17' && e[100][0] === 'AcDbEntity'));
  assert.deepEqual(SP.dxfFiles(sh, 'SPL-001').map((f) => f.name), ['SPL-001.dxf'], 'the DXF alone');
  const a = H.dxfAudit(d); if (a != null) assert.match(a, /^0 0 AC1015 *$/m, 'ezdxf: ' + a);
});

test('with the Company logo: a picture in the left cell of every title block (shape kept, centred), the name not printed; the PDF\'s JPEG once, on every sheet (the FTP\'s too); the DXF an IMAGE on each sheet linked to COMPANY_LOGO.png, the file beside it; ezdxf reads it clean', () => {
  const lg = SP.logo(LOGO); assert.ok(lg, 'read'); assert.deepEqual([lg.ext, lg.px, lg.py, lg.jw, lg.jh, lg.jnc], ['png', 60, 24, 24, 10, 3], 'its size from its own bytes');
  const sh = sheets(LOGO), N = sh.length;
  /* the title blocks */
  for (const s of sh) {
    const im = s.prims.filter((p) => p.k === 'im'); assert.equal(im.length, 1, s.name + ': one picture');
    const b = im[0].box, w = b[2] - b[0], h = b[3] - b[1];
    assert.ok(b[0] >= CELL[0] + 1.99 && b[1] >= CELL[1] + 1.99 && b[2] <= CELL[2] - 1.99 && b[3] <= CELL[3] - 1.99, 'in the cell, clear of its lines: ' + b);
    assert.ok(Math.abs(w / h - 60 / 24) < 1e-9, 'its shape kept'); assert.ok(Math.abs((b[0] + b[2]) / 2 - 38) < 1e-9 && Math.abs((b[1] + b[3]) / 2 - 31) < 1e-9, 'in the middle');
    assert.ok(Math.abs(w - 52) < 1e-9 || Math.abs(h - 26) < 1e-9, 'as large as the cell takes');
    assert.equal(im[0].lay, 'TITLE'); assert.equal(im[0].part, 'title', 'a part of the title block');
    assert.ok(!s.prims.some((p) => p.k === 'tx' && (p.s === NAME || p.s === '[COMPANY LOGO]')), 'the name not printed');
  }
  /* the PDF: its JPEG once (as given), drawn in the box on every page */
  const pdf = pdfS(SP.toPDF(sh)), io = pdf.indexOf('/Subtype /Image');
  assert.equal((pdf.match(/\/Subtype \/Image/g) || []).length, 1, 'one picture in the file');
  assert.match(pdf, /\/Subtype \/Image \/Width 24 \/Height 10 \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode \/Length 788 >>\nstream\n/);
  const at = pdf.indexOf('stream\n', io) + 7; assert.ok(Buffer.from(pdf.slice(at, at + JPG.length), 'latin1').equals(JPG), 'the JPEG as it is');
  assert.equal(pages(pdf), N); assert.equal((pdf.match(/\/XObject << \/Im1 \d+ 0 R >>/g) || []).length, N, 'every page has it');
  const b0 = sh[0].prims.find((p) => p.k === 'im').box; assert.equal((pdf.match(new RegExp(`q ${+(b0[2] - b0[0]).toFixed(3)} 0 0 ${+(b0[3] - b0[1]).toFixed(3)} ${+b0[0].toFixed(3)} ${+b0[1].toFixed(3)} cm /Im1 Do Q`, 'g')) || []).length, N, 'drawn in its box on every page');
  /* the FTP (fiber termination plan) as PDF: its sheets have it too */
  const fs = sheets(LOGO, ['ftp']); assert.ok(fs.length >= 1, 'FTP sheets'); const fp = pdfS(SP.toPDF(fs));
  assert.equal((fp.match(/\/Im1 Do/g) || []).length, fs.length, 'the FTP\'s sheets: the logo on each');
  /* the DXF: an IMAGE on each sheet, on SPL_TITLE, in the box; its definition the file COMPANY_LOGO.png (60 x 24), with a reactor for each */
  const d = SP.toDXF(sh), im = ents(d, 'IMAGE', 'ENTITIES'), def = ents(d, 'IMAGEDEF', 'OBJECTS'), re = ents(d, 'IMAGEDEF_REACTOR', 'OBJECTS');
  assert.equal(im.length, N, 'an IMAGE on each sheet'); assert.equal(def.length, 1, 'one definition'); assert.equal(re.length, N);
  assert.deepEqual([def[0][1][0], def[0][10][0], def[0][20][0]], ['COMPANY_LOGO.png', '60', '24'], 'the bare file name, its size in pixels');
  im.forEach((e, i) => { assert.equal(e[8][0], 'SPL_TITLE'); assert.equal(e[340][0], def[0][5][0], 'its definition');
    assert.deepEqual([+e[10][0], +e[20][0]], [+(b0[0] + 450 * i).toFixed(4), +b0[1].toFixed(4)], 'its corner, sheet ' + (i + 1));
    assert.ok(Math.abs(+e[11][0] * 60 - (b0[2] - b0[0])) < 1e-6 && Math.abs(+e[22][0] * 24 - (b0[3] - b0[1])) < 1e-6, 'its size: a pixel\'s width and height');
    assert.ok(re.some((r) => r[330][0] === e[5][0]) && def[0][330].includes(e[360][0]), 'its reactor'); });
  assert.match(d, /ACAD_IMAGE_DICT/); assert.equal(ents(d, 'RASTERVARIABLES', 'OBJECTS').length, 1);
  assert.equal(ents(d, 'TEXT', 'ENTITIES').filter((e) => e[1][0] === NAME).length, 0, 'the name not in the DXF');
  const files = SP.dxfFiles(sh, 'SPL-001'); assert.deepEqual(files.map((f) => f.name), ['SPL-001.dxf', 'COMPANY_LOGO.png'], 'the DXF and its picture file');
  assert.ok(Buffer.from(files[1].data).equals(H.LOGO_PNG), 'the picture file as it is'); assert.equal(files[0].data, d);
  const a = H.dxfAudit(d); if (a != null) assert.match(a, new RegExp('^0 0 AC1015 ' + Array(N).fill('COMPANY_LOGO\\.png').join('\\|') + '$', 'm'), 'ezdxf: ' + a);
  /* the screen: an <image> in the box with no address in the SVG's text; logoInto gives it its picture by setAttribute */
  const svg = SP.toSVG(sh[0]); assert.match(svg, /<image data-im="0" x="12" y="[\d.]+" width="52" height="20\.8" preserveAspectRatio="xMidYMid meet"\/>/); assert.ok(!/href|base64/.test(svg), 'no address in the markup');
  const set = {}, node = { getAttribute: (k) => (k === 'data-im' ? '0' : null), setAttribute: (k, v) => { set[k] = v; }, setAttributeNS: (ns, k, v) => { set[k] = v; } };
  assert.equal(SP.logoInto({ querySelectorAll: (q) => (q === 'image[data-im]' ? [node] : []) }, sh[0]), 1); assert.equal(set.href, 'data:image/png;base64,' + LOGO.data); assert.equal(set['xlink:href'], set.href);
  /* a colour given to the title block leaves the picture where it is */
  const r = work(), E = { sld: { title: { col: { rgb: '#cc0000', aci: 1 } } }, det: {} }, s2 = SP.build(Object.assign({}, r.model, { logo: LOGO, edits: E }), ['sld']).sheets[0];
  const bx = s2.prims.find((p) => p.k === 'im').box; bx.forEach((v, i) => assert.ok(Math.abs(v - b0[i]) < 1e-9, 'the picture where it was: ' + bx));
});

test('a JPEG logo: the PDF\'s picture itself and the DXF\'s COMPANY_LOGO.jpg; not a PNG or a JPEG (by its own bytes), or a PNG with no JPEG for the PDF: no logo, the name prints', () => {
  const J = { type: 'image/jpeg', data: JPG.toString('base64') }, lg = SP.logo(J);
  assert.deepEqual([lg.ext, lg.px, lg.py], ['jpg', 24, 10]);
  const sh = sheets(J); assert.deepEqual(SP.dxfFiles(sh, 'X').map((f) => f.name), ['X.dxf', 'COMPANY_LOGO.jpg']); assert.match(SP.toDXF(sh), /\r\n {2}1\r\nCOMPANY_LOGO\.jpg\r\n/);
  assert.match(pdfS(SP.toPDF(sh)), /\/Width 24 \/Height 10 .*\/Filter \/DCTDecode \/Length 788 >>/);
  const bad = [{ ...LOGO, type: 'image/gif' }, { ...LOGO, type: 'image/svg+xml' }, { type: 'image/png', data: JPG.toString('base64'), jpg: JPG.toString('base64') }, { type: 'image/jpeg', data: LOGO.data },
    { ...LOGO, jpg: null }, { ...LOGO, jpg: LOGO.data }, { ...LOGO, data: 'not base64!' }, { ...LOGO, data: '"><script>x</script>' }, { type: 'image/png' }, 'COMPANY_LOGO.png', null];
  for (const b of bad) {
    assert.equal(SP.logo(b), null, 'no logo: ' + JSON.stringify(b).slice(0, 60));
    const s = sheets(b, ['sld'])[0]; assert.ok(!s.prims.some((p) => p.k === 'im') && s.prims.some((p) => p.k === 'tx' && p.s === NAME), 'the name prints');
  }
  /* no company either: the placeholder, as before */
  const r = work(), s0 = SP.build(Object.assign({}, r.model, { title: Object.assign({}, r.model.title, { company: '' }) }), ['sld']).sheets[0];
  assert.ok(s0.prims.some((p) => p.k === 'tx' && p.s === '[COMPANY LOGO]'));
});
