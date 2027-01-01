/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, CEF catch-all: every text edit; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a change made to a CEF plan's text on the Sheets or with Edit text (bold, a title-block field, ...) did not reach the DXF and
   the PDF made on the CEF template: the template's own style or text won, without a word. And a name given Wrap with a long text of its own
   stopped the drawing ("Cannot read properties of undefined (reading 'T')"): no isometric, no export.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, the catch-all on sheet texts; E3 and E9 were the ones that did not reach).
   Run: node --test tests/regression/cef-every-text-edit-on-template.test.cjs
   Every kind of change the editor offers, read from the editor's own lists (Edit text's fields: GeTxt.KEYS in modules/cmd/txtedit.js as the CEF
   editor keeps them, TXTF in modules/cef/ui.js; the fields a sheet's text takes, stxEdit's "only"; and what the Sheets view does to a text: retype,
   move, size, highlight, delete), made to a name of the plan and to a text of a sheet (a CEF table's cell), reaches the DXF and the PDF on the
   generic CEF template and on a client's (made up). A new kind of change in those lists fails this test until its check is added here. Title-block
   texts: tests/regression/cef-title-block-edits.test.cjs. The plan and its names are made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const H = require('./_cef.cjs');

/* the editor's own lists */
const UI = fs.readFileSync(path.join(H.root, 'modules', 'cef', 'ui.js'), 'utf8');
const GT = vm.createContext({}); vm.runInContext(fs.readFileSync(path.join(H.root, 'modules', 'cmd', 'txtedit.js'), 'utf8'), GT);
const KEYS = Array.from(GT.GeTxt.KEYS);
const TXTF = vm.runInNewContext('(' + (UI.match(/^const TXTF = (\{[^}]*\});/m) || [])[1] + ')');
const ONLY = vm.runInNewContext((UI.match(/function stxEdit\(\)[\s\S]*?only: (\[[^\]]*\])/) || [])[1]);
const SHEETS = ['t', 'move', 'k', 'hl', 'off'];      /* the Sheets view: retype (its form), drag, Size of this text, Highlight, Delete (the label's eye too) */
const LAB_F = [...new Set(KEYS.map((k) => TXTF[k]).concat(SHEETS))], STX_F = [...new Set(ONLY.map((k) => TXTF[k]).concat(SHEETS))];

const E = H.engine();
const RED = 0xE03131, YEL = 0xFFFF00, GREY = 0x9E9E9E;
/** the made-up plan, its ids given; gen: the GENSET (an item whose name is drawn on the isometric and the top view); loop: a loop's name; cell: the ODF row's
    LIST OF ACTIVITY cell of the CEF table (on the ISOMETRIC sheet) */
const sk0 = H.named(E);
const IDS = H.run(E, `(() => { const S = ARG; ptIds(S); const e = S.els.find((q) => elLabel(S, q) === 'GENSET'), lp = buildIso(S, { th: 0.5 }).labs.find((q) => /^loop\\./.test(q.key)); return { S, gen: e && e.id, loop: lp && lp.key }; })()`, sk0);
const SK = IDS.S, CELL = H.frameTexts(E, SK).find((s) => s.name === 'ISOMETRIC').texts.find((t) => t.rk === 't:CEF:ODF:LIST OF ACTIVITY');
/** the change of each kind: to a name (lab: S.lab[key], or the item's own name), to a sheet's text (stx: S.site.stx[id]) */
const CASE = {
  t: { lab: (S) => { S.els.find((e) => e.id === IDS.gen).name = 'ZQ GENSET'; S.lab[IDS.loop] = { t: 'ZQ LOOP' }; }, stx: { t: 'ZQ CELL' }, w: { lab: 'ZQ GENSET', stx: 'ZQ CELL' } },
  fnt: { lab: { fnt: 'times' }, stx: { fnt: 'times' } }, b: { lab: { b: true }, stx: { b: true } }, it: { lab: { it: true }, stx: { it: true } },
  u: { lab: { u: true }, stx: { u: true } }, k: { lab: { k: 2 }, stx: { k: 2 } }, c: { lab: { c: '#E03131' }, stx: { c: '#E03131' } },
  hl: { lab: { hl: '#FFFF00' }, stx: { hl: '#FFFF00' } }, sh: { lab: { sh: '#9E9E9E' }, stx: { sh: '#9E9E9E' } }, off: { lab: { off: 1 }, stx: { off: 1 } },
  move: { lab: { p: [3, 2], i0: [3, 2], i1: [3, 2], i2: [3, 2], i3: [3, 2] }, stx: { d: [10, 5] } },
  al: { lab: { al: 'r' } }, wr: { lab: { wr: 6, t: 'ZQ ONE TWO THREE FOUR' }, loop: 1, w: { lab: 'ZQ' } }, sp: { lab: { sp: 2, t: 'ZQ ONE\nZQ TWO' }, loop: 1, w: { lab: 'ZQ ONE' } },
};
const ents = (text) => { const L = String(text).split(/\r?\n/), out = []; let cur = null; for (let i = 0; i + 1 < L.length; i += 2) { const c = parseInt(L[i], 10), v = L[i + 1]; if (c === 0) { if (cur) out.push(cur); cur = { type: v.trim(), g: [] }; continue; } if (cur) cur.g.push([c, v]); } if (cur) out.push(cur); return out; };
const gv = (e, c) => { const q = e.g.find((x) => x[0] === c); return q ? q[1].trim() : undefined; };
const words = (e) => (gv(e, 3) || '') + (gv(e, 1) || '');
const zlib = require('node:zlib');
const streams = (bytes) => { const s = Buffer.from(bytes).toString('latin1'), out = []; let m; const RE = /stream\r?\n/g; while ((m = RE.exec(s))) { const end = s.indexOf('endstream', m.index), raw = Buffer.from(s.slice(m.index + m[0].length, end), 'latin1'); try { out.push(zlib.inflateSync(raw).toString('latin1')); } catch (e) { out.push(raw.toString('latin1')); } } return out.join('\n'); };
const rgOf = (hex) => { const f = (v) => String(+(v / 255).toFixed(3)).replace(/0+$/, '').replace(/\.$/, ''); return [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(f); };
const fills = (body, hex) => { const [r, g, b] = rgOf(hex), num = (x) => x.replace('.', '\\.') + '\\d*'; return (body.match(new RegExp(`(^|\\s)${num(r)} ${num(g)} ${num(b)} (rg|RG)`, 'g')) || []).length; }; // ((7.57, with part 6's fonts) an SHX text is drawn in strokes: its colour is the stroke's, RG)
const bold = (st) => H.isBoldStyle(st) || /bold/i.test((st && st.name) || '');

/** a plan with the change of kind f made to who ('lab' or 'stx'), on the template: its DXF's texts and SOLIDs, and its PDF */
async function made(tpl, f, who, over) {
  const S = JSON.parse(JSON.stringify(SK)); S.lab = S.lab || {}; S.site.stx = S.site.stx || {};
  const C = f && CASE[f];
  if (C && who === 'lab') { if (typeof C.lab === 'function') C.lab(S); else S.lab[C.loop ? IDS.loop : IDS.gen] = over || C.lab; }
  if (C && who === 'stx') S.site.stx[CELL.tid] = C.stx;
  const r = H.onTpl(E, tpl, S), A = ents(r.text), pdf = await H.tplPdf(r.text);
  return { dxf: r.text, A, T: A.filter((e) => e.type === 'TEXT' || e.type === 'MTEXT'), pdf, pages: H.pdfPages(pdf).join('\n'), lits: H.pdfTextFonts(pdf), body: streams(pdf), lost: r.last.lost };
}
const target = (f, who) => (CASE[f] && CASE[f].w && CASE[f].w[who]) || (who === 'lab' ? 'GENSET' : CELL.s);
const hits = (m, w) => m.T.filter((e) => words(e).replace(/^%%u/, '') === w);
const lit = (m, w) => m.lits.filter((t) => t.s.replace(/^%%u/, '') === w);

test('the test knows every kind of change the editor offers (a new one: add its check here)', () => {
  assert.ok(KEYS.length >= 11 && ONLY.length >= 8, `the editor's lists read: ${KEYS} / ${ONLY}`);
  for (const f of LAB_F.concat(STX_F)) assert.ok(CASE[f], `a check for the change "${f}"`);
  for (const f of STX_F) assert.ok(CASE[f].stx, `"${f}" on a sheet's text`);
  assert.ok(CELL && CELL.tid && IDS.gen && IDS.loop, 'the name, the loop\'s name and the table cell');
});

for (const [tname, tkey, ttf] of [['the generic CEF template', 'GENERIC', true], ['a client\'s CEF template (made up, SHX fonts)', 'SEED', false]]) {
  for (const who of ['lab', 'stx']) {
    test(`on ${tname}: every change to ${who === 'lab' ? 'a name of the plan' : 'a text of a sheet (a table\'s cell)'} reaches the DXF and the PDF`, async () => {
      const tpl = H[tkey], base = await made(tpl, null, who), list = who === 'lab' ? LAB_F : STX_F;
      for (const f of list) {
        const m = await made(tpl, f, who), w = target(f, who), at = `${f}`, b = hits(base, target(null, who)), h = hits(m, w);
        assert.deepEqual(m.lost, [], `${at}: nothing without a place`);
        if (f === 'off') {
          assert.ok(h.length < b.length, `${at}: the text is left out of the DXF (${b.length} -> ${h.length})`);
          assert.ok(lit(m, w).length < lit(base, w).length, `${at}: and out of the PDF`);
          continue;
        }
        assert.ok(h.length >= 1, `${at}: "${w}" is in the DXF`);
        assert.ok(m.pages.includes(w), `${at}: "${w}" is printed in the PDF`);
        if (f === 'fnt') { assert.ok(h.every((e) => /times/i.test((H.dxfStyle(m.dxf, gv(e, 7)) || {}).font || '')), `${at}: DXF in Times`); assert.ok(lit(m, w).every((t) => /Times|GeSAASerif/.test(t.font || '')), `${at}: PDF in Times (with the template's fonts, 7.57 part 6: the bundled Times New Roman of the same widths, GeSAASerif)`); }
        if (f === 'b') { assert.ok(h.every((e) => bold(H.dxfStyle(m.dxf, gv(e, 7)))), `${at}: DXF bold`); if (ttf) assert.ok(lit(m, w).every((t) => /Bold/.test(t.font || '')), `${at}: PDF bold`); }
        if (f === 'it') { assert.ok(h.every((e) => { const st = H.dxfStyle(m.dxf, gv(e, 7)) || {}; return /italic/i.test(st.name || '') || /i\.ttf$/i.test(st.font || ''); }), `${at}: DXF italic`); assert.ok(lit(m, w).every((t) => /Oblique|Italic/.test(t.font || '')), `${at}: PDF italic`); }
        if (f === 'u') { assert.ok(h.every((e) => /^%%u/.test(words(e))), `${at}: DXF underlined (%%u)`); assert.ok(!m.pages.includes('%%u'), `${at}: the PDF draws the line, not "%%u"`); }
        if (f === 'k') assert.ok(h.every((e, i) => { const q = +gv(e, 40) / +gv(b[i], 40); return who === 'stx' ? Math.abs(q - 2) < 0.02 : q > 1.3; }), `${at}: larger in the DXF (a sheet's text: twice; a name: twice, in a view fitted again)`);
        if (f === 'c') { assert.ok(h.every((e) => +gv(e, 420) === RED), `${at}: DXF in its colour`); assert.ok(fills(m.body, RED) > fills(base.body, RED), `${at}: PDF in its colour`); }
        if (f === 'hl') { assert.ok(m.A.filter((e) => e.type === 'SOLID' && +gv(e, 420) === YEL).length > base.A.filter((e) => e.type === 'SOLID' && +gv(e, 420) === YEL).length, `${at}: DXF: its highlight`); assert.ok(fills(m.body, YEL) > fills(base.body, YEL), `${at}: PDF: its highlight`); }
        if (f === 'sh') { assert.equal(h.length, 2 * b.length, `${at}: DXF: its shadow, a copy`); assert.ok(h.some((e) => +gv(e, 420) === GREY)); assert.equal(lit(m, w).length, 2 * lit(base, w).length, `${at}: PDF: its shadow`); }
        if (f === 'move') assert.ok(h.every((e, i) => Math.hypot(+gv(e, 10) - +gv(b[i], 10), +gv(e, 20) - +gv(b[i], 20)) > 0.05), `${at}: moved in the DXF`);
        if (f === 'al') assert.ok(h.some((e, i) => gv(e, 72) !== gv(b[i], 72)), `${at}: aligned in the DXF`);
        if (f === 'wr') { assert.ok(!m.T.some((e) => words(e).includes('ZQ ONE')) && m.T.some((e) => words(e) === 'FOUR'), `${at}: wrapped in the DXF`); assert.ok(m.pages.includes('FOUR'), `${at}: and printed`); }
        if (f === 'sp') { const gap = (q) => { const a = hits(q, 'ZQ ONE')[0], c = hits(q, 'ZQ TWO')[0]; return a && c ? Math.hypot(+gv(a, 10) - +gv(c, 10), +gv(a, 20) - +gv(c, 20)) : 0; }, one = await made(tpl, 'sp', who, { t: 'ZQ ONE\nZQ TWO' });
          assert.ok(gap(one) > 0 && gap(m) > 1.5 * gap(one), `${at}: its lines further apart in the DXF (${gap(one)} -> ${gap(m)})`); }
        if (['fnt', 'b', 'it'].includes(f)) assert.ok(lit(m, w).length >= 1, `${at}: its words in the PDF's strings`);
      }
    });
  }
}
