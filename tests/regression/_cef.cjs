/* (beta 7.57, CEF plan regression) Helpers shared by the CEF plan's regression tests (tests/regression/cef-*.test.cjs): not a test file.
   The CEF plan's engine (modules/cef 20_isokit.js, 30_core.js, 40_iso.js, 50_export.js) in a context of its own, as the editor's page loads it, with
   a fixed clock and made-up random numbers (as tests/cef-template.test.cjs runs it); the plan builder's DXF reader (dxftpl.js) and the app's DXF printer
   (dxfpdf.js) for a plan on a template; the app's generic CEF template and the made-up client template of tests/fixtures; the texts a PDF prints.
   Every name, number and place is made up. */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const GENERIC = fs.readFileSync(path.join(root, 'modules', 'cef', 'cef-template-generic.dxf'), 'utf8');
const SEED = fs.readFileSync(path.join(root, '..', 'tests', 'fixtures', 'cef-seed-made-up.dxf'), 'utf8');
const FOOT = 'EXPORTED BY DEMO USER - DEMO CONTRACTOR - G-eSAA TEST';

const FIXED = Date.UTC(2026, 10, 25, 4, 0, 0);
class FDate extends Date { constructor(...a) { if (a.length) super(...a); else super(FIXED); } static now() { return FIXED; } }
/** The engine in a context of its own (ui.js too when ui is true: only its pure parts can be called). */
function engine() {
  const ctx = vm.createContext({ console, Date: FDate, Math: Object.create(Math), TextEncoder, TextDecoder, Uint8Array, setTimeout, clearTimeout, Promise, atob, btoa });
  ctx.self = ctx; ctx.window = ctx;
  let seed = 7; ctx.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'pdf-lib', 'pdf-lib.min.js'), 'utf8'), ctx, { filename: 'pdf-lib.min.js' });
  for (const f of ['20_isokit.js', '30_core.js', '40_iso.js', '50_export.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), ctx, { filename: f });
  ctx.T = T;
  return ctx;
}
/** Code run in the engine with ARG set (as plain data of this context: JSON there and back). */
const run = (E, code, arg) => { E.ARG = arg === undefined ? null : JSON.parse(JSON.stringify(arg)); return JSON.parse(vm.runInContext(`JSON.stringify((() => { return ${code}; })())`, E)); };
/** A made-up named CEF plan: the engine's sample site, not marked as the sample, with made-up names (over: Object.assign on its site). */
function named(E, over) {
  return run(E, `(() => { const b = sampleSite(); b.sample = false; Object.assign(b.site, { link: 'DEMO PROJECT', serial: 'OWO-0000-001', org: 'DEMO CONTRACTOR', by: 'Juan Dela Cruz', chk: 'Maria Santos', apr: 'Pedro Reyes' }, ARG || {}); return b; })()`, over || null);
}
/** The sheets of the app's own frame (as the editor's Sheets view lays them out): [{ name, texts: [{ s, tid, t0, rk, p, h, lay }] }] */
const frameTexts = (E, sk, opt) => run(E, `buildSheets(ARG, ${JSON.stringify(opt || { details: false, photos: false })}).map((s) => ({ name: s.name, texts: s.prims.filter((p) => p.k === 'tx').map((p) => ({ s: p.s, tid: p.tid || null, t0: p.t0 || null, rk: p.rk || null, p: p.p, h: p.h, lay: p.lay, b: !!p.b })) }))`, sk);
/** The plan sk on a template (its DXF text): { text (the DXF), last (CefTpl.write.last), sheets: [{ name, tb }] } */
function onTpl(E, tpl, sk, o) {
  o = o || {}; E.ARG = { tpl, sk: JSON.parse(JSON.stringify(sk)), opt: o.opt || {}, foot: FOOT, dims: o.dims || {}, logos: o.logos || null };
  return JSON.parse(vm.runInContext(`JSON.stringify((() => { const A = ARG, sd = CefTpl.seed(A.tpl, T, null, { name: 'DEMO TEMPLATE', foot: A.foot }), sheets = tplSheets(A.sk, sd, A.opt);
    const text = CefTpl.write(sheets, sd, T, { dims: A.dims, logos: A.logos, fields: (tb) => cefFields(A.sk, tb, { foot: A.foot }) });
    return { text, last: CefTpl.write.last, sheets: sheets.map((s) => ({ name: s.name, tb: s.prims.tb || null })) }; })())`, E));
}
/** The PDF of a DXF on a template, as the app prints it (dxfpdf.js). */
const tplPdf = async (text) => Buffer.from(await PDF.toPdf(text, { images: {} }));
/** The PDF of the app's own frame (the fallback: 50_export.js toPDF). */
const framePdf = async (E, sk, opt) => { E.ARG = JSON.parse(JSON.stringify(sk)); return Buffer.from(await vm.runInContext(`toPDF(buildSheets(ARG, ${JSON.stringify(opt || { details: false, photos: false })}), {}, ARG)`, E)); };
/** Every text a PDF prints, as one string per page: pdftotext -raw where the machine has it (in the order drawn: a slanted text is not lost); else
    (and with own) its strings ((…) and <hex> in Tj and TJ, read as Windows-1252, as the standard fonts write them), one string per content stream. */
const W1252 = { 0x80: 0x20AC, 0x82: 0x201A, 0x83: 0x0192, 0x84: 0x201E, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x02C6, 0x89: 0x2030, 0x8A: 0x0160, 0x8B: 0x2039, 0x8C: 0x0152, 0x8E: 0x017D,
  0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201C, 0x94: 0x201D, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x02DC, 0x99: 0x2122, 0x9A: 0x0161, 0x9B: 0x203A, 0x9C: 0x0153, 0x9E: 0x017E, 0x9F: 0x0178 };
const cp1252 = (bin) => Array.from(bin, (c) => String.fromCharCode(W1252[c.charCodeAt(0)] || c.charCodeAt(0))).join('');
function pdfPages(bytes, own) {
  if (!own && !spawnSync('pdftotext', ['-v']).error) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-reg-')), f = path.join(dir, 'a.pdf'); fs.writeFileSync(f, Buffer.from(bytes));
    try { return String(spawnSync('pdftotext', ['-raw', f, '-']).stdout).split('\f'); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  const s = Buffer.from(bytes).toString('latin1'), out = []; let m; const RE = /(?<!end)stream\r?\n/g;
  while ((m = RE.exec(s))) {
    const end = s.indexOf('endstream', m.index), raw = Buffer.from(s.slice(m.index + m[0].length, end), 'latin1'); let body;
    try { body = zlib.inflateSync(raw).toString('latin1'); } catch (e) { body = raw.toString('latin1'); }
    const t = []; let q; const TJ = /\(((?:\\[\s\S]|[^\\()])*)\)\s*Tj|<([0-9A-Fa-f\s]*)>\s*Tj|\[((?:\((?:\\[\s\S]|[^\\()])*\)|<[0-9A-Fa-f\s]*>|[^\]])*)\]\s*TJ/g;
    const lit = (x) => x.replace(/\\(\d{3})/g, (a, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\([()\\])/g, '$1');
    const hex = (x) => Buffer.from(x.replace(/\s+/g, '') + (x.replace(/\s+/g, '').length % 2 ? '0' : ''), 'hex').toString('latin1');
    while ((q = TJ.exec(body))) t.push(q[1] != null ? lit(q[1]) : q[2] != null ? hex(q[2]) : (q[3].match(/\((?:\\[\s\S]|[^\\()])*\)|<[0-9A-Fa-f\s]*>/g) || []).map((x) => (x[0] === '<' ? hex(x.slice(1, -1)) : lit(x.slice(1, -1)))).join(''));
    if (t.length) out.push(cp1252(t.join('\n')));
  }
  return out;
}
/** The DXF's texts: [{ type, s (group 1 and 3 joined), style, layer, h, x, y, c (62), tc (420), handle, owner }] */
function dxfTexts(text) {
  const L = String(text).split(/\r?\n/), out = []; let cur = null;
  for (let i = 0; i + 1 < L.length; i += 2) {
    const c = parseInt(L[i], 10), v = L[i + 1];
    if (c === 0) { if (cur) out.push(cur); cur = /^(TEXT|MTEXT|ATTRIB)$/.test(v.trim()) ? { type: v.trim(), s: '', s3: '', style: '', layer: '', h: 0, x: 0, y: 0, c: null, tc: null, handle: '', owner: '' } : null; continue; }
    if (!cur) continue;
    if (c === 1) cur.s = v; else if (c === 3) cur.s3 += v; else if (c === 7) cur.style = v.trim(); else if (c === 8) cur.layer = v.trim(); else if (c === 40) cur.h = +v; else if (c === 10) cur.x = +v; else if (c === 20) cur.y = +v; else if (c === 62) cur.c = +v; else if (c === 420) cur.tc = +v; else if (c === 5) cur.handle = v.trim(); else if (c === 330 && !cur.owner) cur.owner = v.trim();
  }
  if (cur) out.push(cur);
  return out.map((t) => Object.assign(t, { s: t.s3 + t.s }));
}
/** A text style's record of the DXF: { name, font (group 3), flags (1071) } */
function dxfStyle(text, name) {
  const L = String(text).split(/\r?\n/); let cur = null;
  for (let i = 0; i + 1 < L.length; i += 2) {
    const c = parseInt(L[i], 10), v = L[i + 1].trim();
    if (c === 0) { if (cur && cur.name.toUpperCase() === String(name).toUpperCase()) return cur; cur = v === 'STYLE' ? { name: '', font: '', flags: 0 } : null; continue; }
    if (!cur) continue; if (c === 2) cur.name = v; else if (c === 3) cur.font = v; else if (c === 1071) cur.flags = +v;
  }
  return cur && cur.name.toUpperCase() === String(name).toUpperCase() ? cur : null;
}
const isBoldStyle = (st) => !!st && (((st.flags & 0x2000000) !== 0) || /bd|bold/i.test(st.font));
/** (E9) Each text a PDF draws with the font it is drawn in: [{ s, font (the font's BaseFont name) }], from its content streams (inflated where packed):
    "/F2 1 Tf ... (TEXT) Tj", the font resource's object and its /BaseFont. Literal strings only (a font of part 6 drawn as glyph ids is not read here). */
function pdfTextFonts(bytes) {
  const s = Buffer.from(bytes).toString('latin1'), res = {}, base = {}, out = []; let m;
  const OBJ = /(\d+) 0 obj\s*<<([\s\S]*?)>>/g; while ((m = OBJ.exec(s))) { const b = /\/BaseFont\s*\/([A-Za-z0-9+_.,-]+)/.exec(m[2]); if (b) base[m[1]] = b[1]; }
  const RF = /\/(F\d+)\s+(\d+)\s+0\s+R/g; while ((m = RF.exec(s))) if (!(m[1] in res)) res[m[1]] = m[2];
  const lit = (x) => x.replace(/\\(\d{3})/g, (a, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\([()\\])/g, '$1');
  const RE = /(?<!end)stream\r?\n/g;
  while ((m = RE.exec(s))) {
    const end = s.indexOf('endstream', m.index), raw = Buffer.from(s.slice(m.index + m[0].length, end), 'latin1'); let body;
    try { body = zlib.inflateSync(raw).toString('latin1'); } catch (e) { body = raw.toString('latin1'); }
    let f = null, q; const T = /\/(F\d+)\s+[-\d.]+\s+Tf|\(((?:\\[\s\S]|[^\\()])*)\)\s*Tj/g;
    while ((q = T.exec(body))) { if (q[1]) f = q[1]; else out.push({ s: lit(q[2]), font: f ? base[res[f]] || f : null }); }
  }
  return out;
}

module.exports = { root, T, PDF, GENERIC, SEED, FOOT, engine, run, named, frameTexts, onTpl, tplPdf, framePdf, pdfPages, pdfTextFonts, dxfTexts, dxfStyle, isBoldStyle };
