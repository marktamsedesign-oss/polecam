/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E3; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: on the CEF plan's Sheets the user retyped PREPARED BY, the date, DWG. No., the cover's site line (and moved, sized, coloured
     them); the panel said the PDF and the DXF print them so, but the exported PDF and DXF (on the client's, the company's or the generic CEF
     template) printed the template's own values: 131 of 321 such edits were lost.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E3).
   Run: node --test tests/regression/cef-title-block-edits.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_cef.cjs');

const E = H.engine();
const pick = (F, sheet, rk) => F.find((s) => s.name === sheet).texts.find((t) => t.rk === rk);

test('E3: the preparer name, the date, DWG. No. and the cover site line as retyped on the Sheets are in the template DXF and PDF', async () => {
  const sk = H.named(E, { name: 'Parañaque Site' }), F = H.frameTexts(E, sk, {});
  const by = pick(F, 'ISOMETRIC', 'f:PREPARED_BY'), dt = pick(F, 'ISOMETRIC', 'f:DATE'), dw = pick(F, 'ISOMETRIC', 'cap:DWG_NO'), st = pick(F, 'COVER', 'f:SITE');
  assert.ok(by && dt && dw && st, 'the Sheets offer the four texts');
  assert.equal(st.s, 'MIN0000 - PARAÑAQUE SITE');
  sk.site.stx = { [by.tid]: { t: 'Engr. Juan Dela Cruz' }, [dt.tid]: { t: '2026-12-01' }, [dw.tid]: { t: 'DWG. No. CEF-DEMO-001' }, [st.tid]: { t: 'MIN0000 - PARAÑAQUE CEF SITE' } };
  for (const [nm, tpl] of [['the generic CEF template', H.GENERIC], ['a client\'s template', H.SEED]]) {
    const r = H.onTpl(E, tpl, sk), tx = H.dxfTexts(r.text), has = (w) => tx.some((t) => t.s.includes(w));
    assert.deepEqual(r.last.lost, [], `${nm}: nothing without a place`);
    assert.ok(has('ENGR. JUAN DELA CRUZ'), `${nm}: the preparer's name as retyped`);
    assert.ok(has('2026-12-01'), `${nm}: the date as retyped`);
    assert.ok(has('DWG. NO. CEF-DEMO-001'), `${nm}: DWG. No. as retyped`);
    assert.ok(has('MIN0000 - PARA\\U+00D1AQUE CEF SITE'), `${nm}: the cover's site line as retyped`);
    const isoTb = tx.filter((t) => t.s === 'JUAN DELA CRUZ').length, all = tx.filter((t) => /JUAN DELA CRUZ$/.test(t.s)).length;
    assert.equal(all - isoTb, 1, `${nm}: only the isometric's sheet changed (an edit is for its sheet)`);
    const pg = H.pdfPages(await H.tplPdf(r.text)), on = (w) => pg.filter((p) => p.includes(w)).length;
    assert.equal(on('ENGR. JUAN DELA CRUZ'), 1, `${nm}: the PDF prints the name as retyped`);
    assert.ok(on('2026-12-01') >= 1, `${nm}: the PDF prints the date as retyped`);
    assert.equal(on('DWG. NO. CEF-DEMO-001'), 1, `${nm}: the PDF prints DWG. No. as retyped`);
    if (tpl === H.GENERIC) assert.equal(on('MIN0000 - PARAÑAQUE CEF SITE'), 1, `${nm}: the PDF prints the cover's site line as retyped`);      /* (a client's cover the app draws is a TEXT: its letters are part E1's, tests/regression/cef-pdf-characters.test.cjs) */
  }
});

test('E3: every text the Sheets let the user change reaches the template DXF and PDF, or the export names it', async () => {
  const sk = H.named(E), F = H.frameTexts(E, sk, {}), ids = [];
  for (const s of F) for (const t of s.texts) if (t.tid && !ids.some((q) => q.tid === t.tid)) ids.push({ tid: t.tid, s: t.s, sheet: s.name });
  assert.ok(ids.length > 300, `every text of every sheet can be picked (${ids.length})`);
  sk.site.stx = {}; ids.forEach((q, i) => { sk.site.stx[q.tid] = { t: 'ZQ' + i + 'X' }; });
  for (const [nm, tpl] of [['the generic CEF template', H.GENERIC], ['a client\'s template', H.SEED]]) {
    const r = H.onTpl(E, tpl, sk), dxf = H.dxfTexts(r.text).map((t) => t.s).join('\n'), lost = r.last.lost;
    const miss = ids.filter((q, i) => !new RegExp('\\bZQ' + i + 'X\\b').test(dxf) && !lost.includes(String(q.s).slice(0, 60) + ' (' + q.sheet.replace(/^(DETAILS|PHOTOS) \d+$/, '$1') + ')'));
    assert.deepEqual(miss.map((q) => q.tid), [], `${nm}: each retyped text is in the DXF, or named in the export's note`);
    if (tpl === H.GENERIC) {
      assert.deepEqual(lost, ['N (ISOMETRIC)', 'N (TOP VIEW)'], `${nm}: only the N of its own north arrow has no place`);
      const pdf = H.pdfPages(await H.tplPdf(r.text)).join('\n'), notPdf = ids.filter((q, i) => new RegExp('\\bZQ' + i + 'X\\b').test(dxf) && !new RegExp('ZQ' + i + 'X').test(pdf));
      assert.deepEqual(notPdf.map((q) => q.tid), [], `${nm}: the PDF prints every one the DXF has`);
    } else assert.ok(lost.length > 0 && lost.every((w) => / \((CONTENTS|LEGEND|ISOMETRIC|TOP VIEW|DETAILS|PHOTOS|COVER)\)$/.test(w)), `${nm}: its missing captions named (${lost.length})`);
  }
});

test('E3: a title block text\'s size, place, colour, font, bold, italic, underline, highlight, shadow and delete reach the template DXF', () => {
  const sk = H.named(E), F = H.frameTexts(E, sk, { details: false, photos: false }), T = (rk) => pick(F, 'ISOMETRIC', rk).tid;
  sk.site.stx = { [T('f:PREPARED_BY')]: { k: 1.5, d: [3, 2] }, [T('f:CHECKED_BY')]: { c: '#1F5FD6' }, [T('f:APPROVED_BY')]: { b: false, it: true }, [T('f:COORDINATES')]: { u: true },
    [T('f:SCALE')]: { hl: '#FFFF00' }, [T('f:LINK')]: { sh: '#7A8691' }, [T('f:SERIAL')]: { off: 1 }, [T('cap:CHECKED_BY')]: { fnt: 'times', b: true } };
  for (const [nm, tpl] of [['the generic CEF template', H.GENERIC], ['a client\'s template', H.SEED]]) {
    const none = H.dxfTexts(H.onTpl(E, tpl, H.named(E), { opt: { details: false, photos: false } }).text), r = H.onTpl(E, tpl, sk, { opt: { details: false, photos: false } }), tx = H.dxfTexts(r.text);
    assert.deepEqual(r.last.lost, [], `${nm}: each has its place`);
    const odd = (w) => { const A = tx.filter((t) => t.s.replace(/%%u|\\L|\\l/g, '') === w), B = none.filter((t) => t.s === w); return A.filter((a) => !B.some((b) => b.style === a.style && b.c === a.c && Math.abs(b.h - a.h) < 1e-3 && Math.abs(b.x - a.x) < 1e-3 && Math.abs(b.y - a.y) < 1e-3 && b.s === a.s)); };
    const by = odd('JUAN DELA CRUZ'); assert.equal(by.length, 1, `${nm}: one preparer name changed`); assert.ok(by[0].h > 1.4 * none.find((t) => t.s === 'JUAN DELA CRUZ').h - 1e-6, `${nm}: larger`);
    const mv = by[0], was = none.find((t) => t.s === 'JUAN DELA CRUZ' && t.type === mv.type); assert.ok(Math.abs(mv.x - was.x - 3) < 0.05 && Math.abs(mv.y - was.y - 2) < 0.05, `${nm}: moved 3 mm right, 2 mm up`);
    const ch = odd('MARIA SANTOS'); assert.ok(ch.length === 1 && ch[0].c === 5 && ch[0].tc === 0x1F5FD6, `${nm}: CHECKED BY's name in blue`);
    const ap = odd('PEDRO REYES'); assert.ok(ap.length === 1 && /ITALIC/.test(ap[0].style) && !H.isBoldStyle(H.dxfStyle(r.text, ap[0].style)), `${nm}: APPROVED BY's name italic, not bold (${ap[0] && ap[0].style})`);
    assert.ok(tx.some((t) => /^(%%u|\\L)7%%d06/.test(t.s)), `${nm}: the coordinates underlined`);
    const cap = tx.filter((t) => t.s === 'CHECKED BY' && /TIMES/.test(t.style)); assert.equal(cap.length, 1, `${nm}: the caption CHECKED BY in Times bold`); assert.ok(H.isBoldStyle(H.dxfStyle(r.text, cap[0].style)), `${nm}: bold`);
    const sol = (s) => (s.match(/\n *0\r?\nSOLID\r?\n/g) || []).length; assert.equal(sol(r.text) - sol(H.onTpl(E, tpl, H.named(E), { opt: { details: false, photos: false } }).text), 1, `${nm}: the scale's highlight: one fill`);
    assert.equal(tx.filter((t) => /DEMO PROJECT$/.test(t.s)).length - none.filter((t) => /DEMO PROJECT$/.test(t.s)).length, tx.filter((t) => /DEMO PROJECT$/.test(t.s) && t.tc === 0x7A8691).length, `${nm}: the project's shadow: a copy in its colour`);
    assert.ok(tx.some((t) => /DEMO PROJECT$/.test(t.s) && t.tc === 0x7A8691), `${nm}: the project's shadow`);
    assert.equal(tx.filter((t) => t.s === 'OWO-0000-001').length, none.filter((t) => t.s === 'OWO-0000-001').length - 1, `${nm}: the serial deleted on that sheet`);
  }
});

test('E3: the ids of before (by words and which one) are changed once when a plan is opened; the edit stays on its text', () => {
  const sk = H.named(E);
  sk.site.stx = { 'ISOMETRIC|JUAN DELA CRUZ|1': { t: 'ENGR. JUAN' }, 'ISOMETRIC|2026-11-25|1': { c: '#E03131' }, 'COVER|MIN0000 - SAMPLE SITE|1': { k: 1.2 }, 'ISOMETRIC|ISOMETRIC DETAIL|1': { t: 'ISO SHEET' }, 'ISOMETRIC|ISOMETRIC DETAIL|2': { t: 'ISO VIEW' },
    'ISOMETRIC|DWG. No.|1': { t: 'DWG. NO. 7' }, 'ISOMETRIC|DATE|2': { off: 1 }, 'LEGEND|1. ALL DIMENSIONS AND LENGTHS ARE IN METERS.|1': { d: [0, -3] }, 'CONTENTS|TABLE OF CONTENTS|3': { t: 'CONTENTS TABLE' }, 'ISOMETRIC|N|1': { c: '#E03131' },
    'ISOMETRIC|A TEXT NO SHEET WRITES|1': { t: 'X' } };
  const M = H.run(E, '(() => { const X = ARG, M = stxMigrate(X), n = stxMoved(X.site, M); return { M, n, stx: X.site.stx, again: stxMigrate(X) }; })()', sk);
  assert.equal(M.again, null, 'once: nothing of before is left');
  assert.deepEqual(M.M.gone, ['ISOMETRIC|A TEXT NO SHEET WRITES|1'], 'a text no sheet writes: dropped (it did nothing)');
  assert.deepEqual(Object.keys(M.stx).filter((k) => k.charAt(0) !== '@'), [], 'every id is of today');
  const S2 = H.frameTexts(E, Object.assign(sk, { site: Object.assign(sk.site, { stx: M.stx }) }), {}), on = (sheet, w) => S2.find((s) => s.name === sheet).texts.filter((t) => t.s === w);
  assert.equal(on('ISOMETRIC', 'ENGR. JUAN').length, 1); assert.equal(on('ISOMETRIC', 'ENGR. JUAN')[0].rk, 'f:PREPARED_BY', 'the preparer\'s name');
  assert.equal(on('ISOMETRIC', 'ISO SHEET')[0].rk, 'f:SHEET_TITLE', 'the title block\'s sheet title'); assert.equal(on('ISOMETRIC', 'ISO VIEW')[0].rk, 'v:TITLE', 'the view\'s title');
  assert.equal(on('ISOMETRIC', 'DWG. NO. 7')[0].rk, 'cap:DWG_NO'); assert.equal(on('ISOMETRIC', 'DATE').length, 1, 'the revisions\' DATE left out, the title block\'s kept');
  assert.equal(on('CONTENTS', 'CONTENTS TABLE').length, 1, 'a text with no role: still its own');
  assert.ok(Object.keys(M.stx).some((k) => /^@ISOMETRIC\|north\|N$/.test(k)), 'the N of the north arrow by what it is');
  assert.equal(Object.keys(M.stx).length, 10, 'ten edits kept');
});
