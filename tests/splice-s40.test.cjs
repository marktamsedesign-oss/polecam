/* (stage 40) The NAP boxes on the splicing details, headless (modules/splice: ask.js, pipe.js, splice.js), on the made-up project
   (tests/splice-fixture.cjs: every name, ID, place and number is made up).
   Run: node --test tests/splice-s40.test.cjs
   - Item 153 (a): each NAP box (and a dummy NAP) on the single line is drawn as the plan draws that kind (the symbol the app hands over:
     napSyms, '<type>|new' / '|ex', from GeDxfTpl.napShape: its lines as thick as Plan style says), in the legend too, one row per kind;
     without it (an old app, no company template, a kind the template has no block for) the plan's look
     (an LCP's rounded box with L4 / L8 / L16, a NAP 1x16's wedge with N 16, a dummy NAP's DN). The PDF and the DXF carry the same lines.
   - Item 153 (b): on the detailed drawing a box is drawn as the owner's reference: each splitter a black wedge with its ratio in white,
     its input fiber named at its point, dots and thin lines joining it to its fibers, the cable's fibers through the box dashed (the
     DXF's lines DASHED, the wedge a SOLID). An LCP feeds the NAP boxes after it on the cable (the app's choice: the nearest LCP before
     a box with an output free, in order from the homing): its leg from the LCP's output (S1 OUT 1), the FTP, the CONNECTIONS and the BOQ
     follow; A.napFrom changes it ('home': its own fiber of the main again).
   - Item 154: a NAP box's words on the drawings are only its ID and its pole (no kind, no SPLITTER / IN / OUT line).
   (The page: tests/splice-s40.spec.cjs.) */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./splice-fixture.cjs');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const SP = globalThis.Splice, AK = globalThis.Ask;

/** The made-up project with NAP boxes on RUN 2 (the new 24C): an LCP 1x4 on TP-0805, a NAP 1x8 on TP-0810 (after it), a Double LCP 2x1:8 on
    CL-0820's pole and a NAP 1x16 pin on PP-0010 (after that); o.syms: the symbols the app's Drawing would hand over. */
function proj(o) {
  o = o || {};
  const b = F.build(), r = (id) => b.recs.find((x) => x.id === id);
  const box = (id, napId, type) => { Object.assign(r(id), { nap: true, napId }); Object.assign(r(id).boq, { napType: type, napSt: 'New' }); };
  box('d7tn05', 'LCP-0001', 'LCP 1x4'); box('d7tn10', 'NAP-0010', 'NAP 1x8'); box('d7tn20', 'DLCP-0003', 'Double LCP 2x1:8');
  const q = r('d7pp10'); b.recs.push(Object.assign(JSON.parse(JSON.stringify(q)), { id: 'd7nap02', element: 'NAP', poleId: 'NAP-0002', napId: 'NAP-0002', status: 'New', poleType: '', lat: q.lat + 0.00003, created: q.created.replace('Z', '1Z'), boq: { napType: 'NAP 1x16', napSt: 'New' } }));
  const d = F.hostData(b); if (o.syms) d.napSyms = o.syms;
  return AK.fromApp(d);
}
const answered = (P, more) => Object.assign(AK.freshAnswers(P), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 3, countDone: true }, more || {});
const run = (P, more) => PIPE.recompute(P, { v: 2, A: answered(P, more), set: { tube: 'lowest' } }, { stage: 'plan' });
const sheet = (r, v) => SP.build(Object.assign({}, r.model, { grid: false }), [v]).sheets[0];
const words = (sh) => sh.prims.filter((p) => p.k === 'tx').map((p) => String(p.s));
const near = (sh, id) => sh.prims.filter((p) => [p.ref, p.u, p.ow, p.pt].some((v) => v && String(v).indexOf(id) >= 0));
/** A made-up symbol as the app hands it: a rounded green box, a green wedge and red text, upright, about its middle (metres). */
const SYM = { w: 4.8, h: 2, prims: [{ k: 'pl', pts: [[-2.4, -1], [2.4, -1], [2.4, 1], [-2.4, 1]], close: true, col: '#00ff00', lw: 0.1 }, { k: 'pl', pts: [[-2, 0], [-1, 0.6], [-1, -0.6]], close: true, col: '#00ff00', lw: 0.05, dash: true },
  { k: 'fl', pts: [[1.6, -0.3], [2, -0.3], [2, 0.3]], col: '#ff0000' }, { k: 'tx', p: [-0.4, -0.4], s: 'Q8', h: 0.8, rot: 0, col: '#ff0000', bold: true }] };

test('item 154: a NAP box\'s words are its ID and its pole only, on the single line and the detailed drawing', () => {
  const r = run(proj());
  for (const v of ['sld', 'detailed']) {
    const sh = sheet(r, v), T = words(sh);
    for (const w of ['LCP-0001', 'POLE: TP-0805', 'DLCP-0003', 'POLE: TP-0820', 'NAP-0010', 'POLE: TP-0810', 'NAP-0002', 'POLE: PP-0010']) assert.ok(T.includes(w), v + ': ' + w);
    const nap = ['d7tn05~nap', 'd7tn10~nap', 'd7tn20~nap', 'd7pp10~nap'].flatMap((id) => near(sh, id).filter((p) => p.k === 'tx').map((p) => String(p.s)));
    assert.deepEqual(nap.filter((w) => /SPLITTER|\(LCP|\(NAP|\(DOUBLE|LCP 1:|NAP 1:| IN\b| OUT\b|→/.test(w)), [], v + ': no kind, splitter, in or out words on a box: ' + nap.join(' / '));
  }
});

test('item 153 (b): an LCP feeds the NAP boxes after it (S1 OUT 1 → NAP S1 IN), the FTP, CONNECTIONS and BOQ follow; A.napFrom changes it, the detailed drawing shows the splitters as the reference', () => {
  const P = proj(), r = run(P), ctx = PIPE.compute ? null : null; void ctx;
  const ftp = r.ftp.filter((x) => /~nap$/.test(x.at)).map((x) => x.fdu + ' ' + x.port + ' F' + x.fiber + ' > ' + x.far.replace(/ \((PORT TBF)\)$/, ''));
  assert.deepEqual(ftp, ['LCP-0001 1 F7 > RIVERSIDE EXCH.', 'LCP-0001 2 F10 > NAP-0010 S1 IN', 'NAP-0010 1 F10 > LCP-0001 S1 OUT 1', 'DLCP-0003 1 F8 > RIVERSIDE EXCH.', 'DLCP-0003 2 F9 > RIVERSIDE EXCH.', 'DLCP-0003 3 F11 > NAP-0002 S1 IN', 'NAP-0002 1 F11 > DLCP-0003 S1 OUT 1'],
    'each LCP its own fiber of the main; the NAP 1x8 after LCP-0001 and the NAP 1x16 after DLCP-0003 each an output of the LCP before it: ' + ftp.join(' / '));
  const sld = words(sheet(r, 'sld'));
  for (const w of ['LCP-0001 S1 OUT 1', 'NAP-0010 S1 IN', 'DLCP-0003 S1 OUT 1', 'NAP-0002 S1 IN']) assert.ok(sld.includes(w), 'the CONNECTIONS: ' + w);
  const spl = Object.fromEntries(r.boq.splices.map((s) => [s.name, s.n]));
  assert.equal(spl['LCP-0001'], 2, 'the BOQ: the LCP\'s input and its output to the NAP spliced'); assert.equal(spl['NAP-0010'], 1); assert.equal(spl['DLCP-0003'], 3);
  /* its own fiber of the main again (A.napFrom): from the homing, as before stage 40 */
  const r2 = run(P, { napFrom: { 'd7tn10~nap': 'home' } }), f2 = r2.ftp.filter((x) => x.at === 'd7tn10~nap').map((x) => x.far);
  assert.ok(f2.length === 1 && /^RIVERSIDE/.test(f2[0]), 'NAP-0010 fed from the homing: ' + f2.join(' / '));
  assert.ok(!r2.ftp.some((x) => x.at === 'd7tn05~nap' && x.port === 2), 'LCP-0001: no output used');
  /* an LCP after it is not offered: DLCP-0003 is after NAP-0010, so asked for it, the app's choice stays */
  const r3 = run(P, { napFrom: { 'd7tn10~nap': 'd7tn20~nap' } });
  assert.ok(r3.ftp.some((x) => x.at === 'd7tn10~nap' && /RIVERSIDE/.test(x.far)), 'an LCP after it cannot feed it: its own fiber');
  /* the detailed drawing: each splitter a black wedge with its ratio (white), its input fiber named at its point, dots, the fibers through it dashed */
  const det = sheet(r, 'detailed');
  for (const [id, n, ratio] of [['d7tn05~nap', 1, '1:4'], ['d7tn20~nap', 2, '1:8'], ['d7pp10~nap', 1, '1:16'], ['d7tn10~nap', 1, '1:8']]) {
    const B = near(det, id), W = det.prims.filter((p) => p.k === 'fl' && p.lay === 'SPLITTER' && String(p.pt || '').indexOf('port:' + id + ':') === 0);
    assert.equal(W.length, n, id + ': a wedge for each splitter');
    assert.equal(det.prims.filter((p) => p.k === 'tx' && p.s === ratio && p.wt && String(p.pt || '').indexOf('port:' + id + ':') === 0).length, n, id + ': its ratio in white on it');
    assert.ok(det.prims.some((p) => p.k === 'ci' && p.lay === 'SPLITTER' && p.fill && String(p.pt || '').indexOf('port:' + id + ':') === 0), id + ': dots at the joins');
    assert.ok(B.some((p) => p.k === 'pl' && p.dash === true), id + ': the cable\'s fibers through it dashed');
  }
  assert.ok(det.prims.some((p) => p.k === 'tx' && p.s === 'F7' && String(p.pt || '') === 'port:d7tn05~nap:1'), 'LCP-0001: its input fiber F7 named at its wedge');
  assert.ok(det.prims.some((p) => p.k === 'pl' && p.lay === 'SPLITTER' && String(p.pt || '') === 'port:d7tn05~nap:2' && p.pts.length === 4), 'LCP-0001: its output joined to its wedge\'s foot');
  assert.ok(!words(det).some((w) => /^(LCP|NAP) \d|^S\d+ (IN|OUT)/.test(w)), 'no LCP 1:4 / S1 IN words on the boxes');
  /* the writers: SVG keeps the white ratio and the dashes; the PDF the white text; the DXF the dashed lines and the wedge */
  const svg = SP.toSVG(det); assert.ok(/fill="#ffffff"[^>]*>1:4</.test(svg), 'SVG: the ratio white'); assert.ok(/stroke-dasharray="2\.6 1\.3"/.test(svg));
  const pdf = Buffer.from(SP.toPDF([det])).toString('latin1'); assert.ok(/1 1 1 rg [^\n]*\(1:4\) Tj/.test(pdf), 'PDF: the ratio white');
  const dxf = SP.toDXF([det]); assert.ok(/\n  6\r\nDASHED\r\n/.test(dxf), 'DXF: a dashed line of its own'); assert.ok(/SOLID\r\n  5\r\n[0-9A-F]+\r\n330\r\n17\r\n100\r\nAcDbEntity\r\n  8\r\nSPL_SPLITTER/.test(dxf), 'DXF: the wedge'); /* ((beta 7.59) the DXF is AutoCAD 2000's: a SOLID's handle, owner and AcDbEntity before its layer) */
});

test('item 153 (a): each box drawn as the app\'s Drawing draws its kind (napSyms), the legend one row per kind; else the plan\'s look', () => {
  /* none handed over: the plan's look */
  let r = run(proj()), sh = sheet(r, 'sld'), T = words(sh);
  for (const w of ['L4', 'L8', '16', 'DN']) assert.ok(T.includes(w), 'the plan\'s look: ' + w);
  for (const w of ['PROPOSED LCP 1X4', 'PROPOSED NAP 1X8', 'PROPOSED DOUBLE LCP 2X1:8', 'PROPOSED NAP 1X16', 'PROPOSED DUMMY NAP']) assert.ok(T.includes(w), 'the legend: ' + w);
  assert.ok(!T.includes('NAP BOX (SPLITTER)') && !T.includes('1:8'), 'not the red box with the green wedge');
  /* the NAP 1x8's symbol handed over: drawn from it (its lines, its colours, its words), fitted; the others as before */
  const P = proj({ syms: { 'NAP 1x8|new': SYM } }); r = run(P); sh = sheet(r, 'sld');
  assert.ok(P.napSyms && P.napSyms['NAP 1x8|new'], 'kept from the app\'s data');
  const mine = [...new Set(near(sh, 'n:d7tn10~nap').concat(near(sh, 'pt:d7tn10~nap')))];
  assert.ok(mine.some((p) => p.k === 'tx' && p.s === 'Q8' && p.col && p.col.rgb === '#ff0000'), 'its words in their colour');
  const box = mine.filter((p) => p.k === 'pl' && p.col && p.col.rgb === '#00ff00');
  assert.equal(box.length, 2, 'its two lines'); assert.ok(box.some((p) => p.dash === true), 'a dashed line stays dashed');
  const bb = (pts) => [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[1]))];
  const b0 = bb(box[0].pts); assert.ok(b0[1] - b0[0] > 8 && b0[1] - b0[0] <= 13.01 && Math.abs((b0[1] - b0[0]) / (b0[3] - b0[2]) - 2.4) < 0.02, 'fitted (13 mm wide before the sheet\'s scale), its own shape: ' + b0);
  assert.ok(mine.some((p) => p.k === 'fl' && p.col && p.col.rgb === '#ffffff'), 'filled white under it');
  const leg = sh.prims.filter((p) => p.pt === 'leg:nb' && p.k === 'tx' && p.s === 'Q8'); assert.equal(leg.length, 1, 'the legend draws it too');
  assert.ok(words(sh).includes('L4'), 'a kind not handed over: the plan\'s look');
  /* the DXF: its lines in their nearest colours */
  const dxf = SP.toDXF([sh]); assert.ok(/\n 62\r\n3\r\n/.test(dxf), 'DXF: green (3)');
});

/* (stage 40, item 153 with item 157) the symbol as the app now hands it: GeDxfTpl.napShape on the made-up company template (the plan's own NAP box), mapped
   as app.js spliceNapSyms maps it: its lines at Plan style's weight (lw, mm), its words along the box or level, a TEXT's alignment kept */
test('item 153 (a): the plan\'s NAP box (GeDxfTpl.napShape, made-up template): its lines as thick as Plan style says, its words where the block has them', () => {
  const T = require(path.resolve(__dirname, '..', 'app', 'dxftpl.js')), seed = require('node:fs').readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
  const symOf = (type, lw, ta) => { const s = T.napShape(seed, type, false, { lw }); if (!s) return null; const prims = [];
    s.lines.forEach((l) => prims.push(l.fill ? { k: 'fl', pts: l.pts } : { k: 'pl', pts: l.pts, close: !!l.closed }));
    s.texts.forEach((t) => prims.push({ k: 'tx', p: [t.x, t.y], s: t.s, h: t.h, rot: ta === 'level' ? 0 : t.a, ha: t.ha, va: t.va }));
    return { w: s.w, h: s.h, lw: s.lw == null ? 0.25 : s.lw / 100, block: s.block, prims }; };
  assert.equal(symOf('LCP 1x4', 50), null, 'no block for an LCP in this template: none (the plan\'s look)');
  for (const [lw, mm] of [[50, 0.5], [70, 0.7], ['thin', 0.25]]) {
    const sym = symOf('NAP 1x8', lw); assert.ok(sym && sym.w > sym.h, 'the NAP 1x8\'s block: ' + JSON.stringify(sym && { w: sym.w, h: sym.h }));
    const r = run(proj({ syms: { 'NAP 1x8|new': sym } })), sh = sheet(r, 'sld'), mine = [...new Set(near(sh, 'n:d7tn10~nap').concat(near(sh, 'pt:d7tn10~nap')))];
    const ln = mine.filter((p) => p.k === 'pl' && !(p.col && p.col.rgb === '#ffffff'));
    assert.ok(ln.length >= 1 && ln.every((p) => Math.abs(p.lw - mm) < 1e-9), lw + ': its lines at ' + mm + ' mm: ' + ln.map((p) => p.lw).join(', '));
    assert.ok(mine.some((p) => p.k === 'tx' && p.s === 'NAP'), lw + ': its words');
  }
  /* a TEXT's alignment (centred, middle) and turned along a tall box: kept */
  const S2 = { w: 4, h: 10, lw: 0.5, prims: [{ k: 'pl', pts: [[-2, -5], [2, -5], [2, 5], [-2, 5]], close: true }, { k: 'tx', p: [0, 0], s: 'Q9', h: 1.5, rot: 90, ha: 1, va: 2 }] };
  const sh2 = sheet(run(proj({ syms: { 'NAP 1x8|new': S2 } })), 'sld'), t2 = near(sh2, 'n:d7tn10~nap').concat(near(sh2, 'pt:d7tn10~nap')).find((p) => p.k === 'tx' && p.s === 'Q9');
  assert.ok(t2 && t2.al === 'c' && t2.rot === 90, 'centred, along the box: ' + JSON.stringify(t2 && { al: t2.al, rot: t2.rot }));
});
