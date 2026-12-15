/* (beta 7.57, the template's fonts) What the fonts' tests share: a made-up plan template with made-up text styles of every kind of font (Arial, Times New
   Roman, Courier New, Arial Narrow, a TrueType font that is not bundled, romans.shx and txt.shx, each with a width factor and an oblique angle), made from
   tests/fixtures/plan-seed-made-up-blocks.dxf, and made-up texts in those styles put in a plan made on it. Not a test file: tests/plan-fonts.test.cjs,
   tests/plan-fonts.spec.cjs and tests/regression/ require it. Every name, font and word in it is made up ("DemoGrotesk.ttf" is no font). */
'use strict';

/** The made-up text styles: name, font file (DXF 3), big font (4), TrueType family and flags (the ACAD xdata: 1000, 1071), width factor (41), oblique angle (50),
 *  fixed height (40). as: the bundled font each prints with; miss: not bundled (said once). */
const STYLES = [
  { name: 'DEMO ARIAL', file: 'arial.ttf', family: 'Arial', flags: 34, wf: 0.9, obl: 10, as: 'Liberation Sans', face: 0 },
  { name: 'DEMO TIMES', file: 'times.ttf', family: 'Times New Roman', flags: 18, wf: 1.1, obl: 15, as: 'Liberation Serif', face: 4 },
  { name: 'DEMO COURIER', file: 'courbd.ttf', family: 'Courier New', flags: 0x2000031, wf: 0.8, obl: 5, as: 'Liberation Mono', face: 9 },
  { name: 'DEMO NARROW', file: 'ARIALN.TTF', family: 'Arial Narrow', flags: 34, wf: 1.2, obl: 8, as: 'Liberation Sans narrowed', face: 0, miss: true },
  { name: 'DEMO MISSING', file: 'DemoGrotesk.ttf', family: 'Demo Grotesk', flags: 34, wf: 0.85, obl: 12, as: 'Liberation Sans', face: 0, miss: true },
  { name: 'DEMO ROMANS', file: 'romans.shx', wf: 0.9, obl: 15, as: 'Hershey simplex', shx: true },
  { name: 'DEMO TXT', file: 'txt.shx', big: 'demobig.shx', wf: 1.25, obl: 20, h: 3.5, as: 'Hershey simplex', shx: true },
];
const pairs = (text) => { const R = text.split(/\r?\n/), P = []; for (let i = 0; i + 1 < R.length; i += 2) P.push([R[i], R[i + 1]]); return { P, nl: /\r\n/.test(text) ? '\r\n' : '\n', tail: R.length % 2 ? R[R.length - 1] : null }; };
const join = (D, P) => P.map((p) => `${p[0]}${D.nl}${p[1]}`).join(D.nl) + (D.tail != null ? D.nl + D.tail : '');
const code = (p) => p[0].trim(), val = (p) => p[1].trim();

/** The template text (a DXF) with the styles added to its STYLE table (their own handles, from B000) */
function withStyles(seed, styles) {
  const D = pairs(seed), P = D.P, out = []; let inStyle = false, done = false, tabH = '5', h = 0xB000;
  for (let i = 0; i < P.length; i++) {
    const p = P[i];
    if (code(p) === '0' && val(p) === 'TABLE' && P[i + 1] && code(P[i + 1]) === '2' && val(P[i + 1]) === 'STYLE') { inStyle = true; for (let k = i + 2; k < P.length && code(P[k]) !== '0'; k++) if (code(P[k]) === '5') tabH = val(P[k]); }
    if (inStyle && code(p) === '0' && val(p) === 'ENDTAB') {
      for (const s of styles || STYLES) {
        out.push(['  0', 'STYLE'], ['  5', (h++).toString(16).toUpperCase()], ['330', tabH], ['100', 'AcDbSymbolTableRecord'], ['100', 'AcDbTextStyleTableRecord'], ['  2', s.name], [' 70', '0'], [' 40', String(s.h || 0)],
          [' 41', String(s.wf)], [' 50', String(s.obl)], [' 71', '0'], [' 42', '2.5'], ['  3', s.file], ['  4', s.big || '']);
        if (s.family) out.push(['1001', 'ACAD'], ['1000', s.family], ['1071', String(s.flags || 0)]);
      }
      inStyle = false; done = true;
    }
    out.push(p);
  }
  if (!done) throw new Error('no STYLE table in the template');
  return join(D, out);
}

/** A DXF (a plan made, or a template) with texts added to its model space: list: [{ type: 'TEXT' | 'MTEXT', at: [x, y], h, text, style, wf, obl, width (an MTEXT's box), layer,
 *  rot (degrees), ha (a TEXT's 72: 1 centred, 2 right) }], their own handles from C000. A TEXT has no width factor or slant of its own unless given. */
function withTexts(dxf, list) {
  const D = pairs(dxf), P = D.P, out = []; let at = -1, own = null, h = 0xC000;
  for (let i = 0; i < P.length; i++) if (code(P[i]) === '2' && val(P[i]) === 'ENTITIES' && i > 0 && val(P[i - 1]) === 'SECTION') { at = i; break; }
  if (at < 0) throw new Error('no ENTITIES section');
  let end = at + 1; while (end < P.length && !(code(P[end]) === '0' && val(P[end]) === 'ENDSEC')) end++;
  for (let k = at + 1; k < end && !own; k++) if (code(P[k]) === '330') own = val(P[k]);
  if (!own) for (let k = 0; k + 1 < P.length && !own; k++) if (code(P[k]) === '0' && val(P[k]) === 'BLOCK_RECORD') { let hd = null; for (let j = k + 1; j < P.length && code(P[j]) !== '0'; j++) { if (code(P[j]) === '5') hd = val(P[j]); else if (code(P[j]) === '2' && /^\*model_space$/i.test(val(P[j]))) own = hd; } } // (a template with nothing in model space: its *Model_Space record)
  if (!own) throw new Error('no entity in model space to read its owner from');
  for (const t of list) {
    const H = (h++).toString(16).toUpperCase(), lay = t.layer || '0';
    if (t.type === 'MTEXT') out.push(['  0', 'MTEXT'], ['  5', H], ['330', own], ['100', 'AcDbEntity'], ['  8', lay], ['100', 'AcDbMText'], [' 10', String(t.at[0])], [' 20', String(t.at[1])], [' 30', '0'], [' 40', String(t.h)], [' 41', String(t.width || 0)], [' 71', String(t.att || 1)], [' 72', '1'], ['  1', t.text], ['  7', t.style], ...(t.rot ? [[' 50', String(t.rot * Math.PI / 180)]] : []));
    else out.push(['  0', 'TEXT'], ['  5', H], ['330', own], ['100', 'AcDbEntity'], ['  8', lay], ['100', 'AcDbText'], [' 10', String(t.at[0])], [' 20', String(t.at[1])], [' 30', '0'], ...(t.h != null ? [[' 40', String(t.h)]] : []), ['  1', t.text], ...(t.rot ? [[' 50', String(t.rot)]] : []), ...(t.wf != null ? [[' 41', String(t.wf)]] : []), ...(t.obl != null ? [[' 51', String(t.obl)]] : []), ['  7', t.style],
      ...(t.ha ? [[' 72', String(t.ha)], [' 11', String(t.at[0])], [' 21', String(t.at[1])], [' 31', '0']] : []), ['100', 'AcDbText']);
  }
  return join(D, [...P.slice(0, end), ...out, ...P.slice(end)]);
}

/** A PDF (its bytes) read as far as the fonts' tests need: its objects ({ n: { dict, stream (inflated) } }), each page's fonts ({ F1: { base, sub, widths,
 *  first, file (the embedded font's bytes, inflated), unicode (its ToUnicode map's text) } }) and contents (the operators' text). */
function readPdf(bytes) {
  const zlib = require('node:zlib'), s = Buffer.from(bytes).toString('latin1'), objs = new Map(), re = /(\d+) 0 obj\n/g; let m;
  while ((m = re.exec(s))) { const n = +m[1], a = m.index + m[0].length, st = s.indexOf('stream\n', a), eo = s.indexOf('\nendobj', a);
    if (st >= 0 && st < eo) { const dict = s.slice(a, st), len = +(/\/Length (\d+)/.exec(dict) || [0, 0])[1], raw = Buffer.from(s.slice(st + 7, st + 7 + len), 'latin1'); objs.set(n, { dict, stream: /FlateDecode/.test(dict) ? zlib.inflateSync(raw) : raw }); re.lastIndex = st + 7 + len; }
    else objs.set(n, { dict: s.slice(a, eo), stream: null }); }
  const ref = (d, key) => { const x = new RegExp(`/${key} (\\d+) 0 R`).exec(d); return x ? objs.get(+x[1]) : null; }, pages = [];
  for (const [, o] of objs) { if (!/\/Type \/Page\b/.test(o.dict)) continue;
    const fr = /\/Font << ([^>]*) >>/.exec(o.dict), fonts = {};
    for (const f of (fr ? fr[1] : '').matchAll(/\/(\w+) (\d+) 0 R/g)) { const d = objs.get(+f[2]).dict, desc = ref(d, 'FontDescriptor'), file = desc ? ref(desc.dict, 'FontFile2') : null, tu = ref(d, 'ToUnicode');
      fonts[f[1]] = { base: (/\/BaseFont \/(\S+)/.exec(d) || [])[1], sub: (/\/Subtype \/(\w+)/.exec(d) || [])[1], first: +(/\/FirstChar (\d+)/.exec(d) || [0, 0])[1], widths: (/\/Widths \[([^\]]*)\]/.exec(d) || [0, ''])[1].trim().split(/\s+/).filter(Boolean).map(Number), desc: desc ? desc.dict : '', file: file ? new Uint8Array(file.stream) : null, unicode: tu ? tu.stream.toString('latin1') : '' }; }
    pages.push({ dict: o.dict, fonts, ops: ref(o.dict, 'Contents').stream.toString('latin1') }); }
  return { text: s, objs, pages };
}
/** A page's texts as written: [{ font (F1…), m: [a, b, c, d, e, f], s (the string as written: Windows-1252 codes), hidden (3 Tr: no ink) }] */
function pdfTexts(ops) {
  const out = [], re = /BT ((?:(?!ET)[\s\S])*?)\/(\w+) 1 Tf (\S+) (\S+) (\S+) (\S+) (\S+) (\S+) Tm \(((?:\\[\s\S]|[^\\()])*)\) Tj ET/g; let m;
  while ((m = re.exec(ops))) out.push({ font: m[2], m: m.slice(3, 9).map(Number), s: m[9].replace(/\\([\s\S])/g, '$1'), hidden: /\b3 Tr\b/.test(m[1]) });
  return out;
}
/** A made-up job for the plan builder: 12 made-up poles 36 m apart along a made-up street that turns a corner (as tests/text-format.test.cjs's), a note */
function madeUpJob(over) {
  const E0 = 787300, N0 = 786100, P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    notes: [{ id: 'n1', kind: 'text', at: [E0 + 50, N0 + 80], lines: ['DEMO NOTE OF THE FONTS', 'SECOND LINE'] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** Made-up texts in each made-up style, for withTexts: every word starts with "Zq" (so a test finds them among the plan's own). Each style: a TEXT with the
 *  style's width factor and slant, and an MTEXT in a box 46 wide (it wraps: the style's own width factor and slant); a TEXT with no height (the style's
 *  fixed one); an MTEXT whose codes change the font, the width and the slant part way; an underlined TEXT. at: [E, N] of the first one. */
function demoTexts(at) {
  const out = []; let y = at[1];
  for (const s of STYLES) {
    const w = s.name.split(' ')[1];
    out.push({ type: 'TEXT', at: [at[0], y], h: 3, text: `Zq${w} ZqText Zq123`, style: s.name, wf: s.wf, obl: s.obl }); y -= 6;
    out.push({ type: 'MTEXT', at: [at[0], y], h: 2.5, width: 46, text: `Zq${w} Zqwrapped Zqwords Zqthat Zqgo Zqover Zqmore Zqthan Zqone Zqline Zqof Zqthe Zqbox`, style: s.name }); y -= 22;
  }
  out.push({ type: 'TEXT', at: [at[0] + 80, at[1]], text: 'ZqFIXED ZqHEIGHT', style: 'DEMO TXT' });
  out.push({ type: 'MTEXT', at: [at[0] + 80, at[1] - 10], h: 3, width: 0, text: 'ZqPlain {\\fCourier New|b1|i1|c0|p49;ZqBoldItalic} {\\W1.4;ZqWide} {\\Q20;ZqSlanted} {\\Fromand.shx;ZqDuplex} {\\LZqUnder\\l}', style: 'DEMO ARIAL' });
  out.push({ type: 'TEXT', at: [at[0] + 80, at[1] - 20], h: 3, text: '%%uZqUNDERLINED%%u ZqNOT', style: 'DEMO TIMES', wf: 1.1, obl: 15 });
  out.push({ type: 'TEXT', at: [at[0] + 80, at[1] - 30], h: 3, text: 'ZqRIGHT ZqEND', style: 'DEMO ROMANS', wf: 0.9, obl: 15, ha: 2 });
  return out;
}
module.exports = { STYLES, withStyles, withTexts, readPdf, pdfTexts, madeUpJob, demoTexts };
