/* (beta 7.30, text highlight) The owner (3 Dec, on beta 7.29): "on the drawing, can you add a color fill background or highlight text color that can be user
   by the user on certain scenarios?". Node tests of the plan builder (dxftpl.js), its display list and its PDF (dxfpdf.js), as the app's worker runs them.
   Run: node --test tests/text-highlight.test.cjs (or python3 tests/run_all.py --only text-highlight).
   - An item's style hl ('#RRGGBB'; a note's own hl): a SOLID just behind its first text (a block's attribute: just behind its block), on that text's layer, in the
     colour (420) and the nearest of AutoCAD's colours (62), a box a little larger than its texts as they are drawn, turned with them; the item's other entities,
     its box and every other item as without it; report.movable hl { c, h } and can.hl (an item with texts).
   - Byte for byte: a plan without a highlight (none, '' over a kind's, a colour not of the form #RRGGBB, one on an item without texts) is beta 7.29's (the
     SHA-256 of its DXF as 7.29 made it).
   - The display list: the fill owned by its item, flagged (et 2), in its colour, just before its texts, its box round theirs; the PDF fills it in that colour.
   - Automatic Off (planEdit): a highlight added, recoloured, taken off, and a highlighted item moved, turned, sized, coloured, drawn at once exactly as the plan
     made with it draws it (every item's drawn things and box), or left to a plan with a why.
   Every name, number and place is made up (the made-up templates in tests/fixtures). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const FX = path.join(__dirname, 'fixtures'), seed = (n) => fs.readFileSync(path.join(FX, n), 'utf8');
const SEED_BL = seed('plan-seed-made-up-blocks.dxf'), SEED_KIT = seed('plan-seed-made-up-kit.dxf');
const E0 = 787300, N0 = 786100, ll = (E, N) => ({ lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 });

/** 12 made-up poles along a made-up street (an L), photos and numbers; a closure, a NAP, a handhole, a tower, a landmark; two notes of the user's. */
function job(over) {
  const P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, ...ll(E, N) }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  const j = { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z') };
  const set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o);
  set('s2', { closure: true, closureId: 'CL-01', mloop: true, mloopM: 15 }); set('s4', { nap: true, napId: 'NAP-01', napType: 'NAP 1x8' }); set('s9', { status: 'Existing', label1: '' });
  const site = { id: 't1', poleId: 'DEMO-TWR', el: 'Site', status: 'Existing', siteName: 'DEMOSITE MIN9001', plaId: 'PLA-9001', E: E0 - 60, N: N0 + 30, ...ll(E0 - 60, N0 + 30) }; j.pts.unshift(site);
  j.spans.unshift({ ia: 't1', ib: 's1', a: [site.E, site.N], b: [E0, N0], len: 67, lenW: 67, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] }); j.runs[0].pts = [[site.E, site.N], ...j.runs[0].pts];
  const hh = { id: 'h1', poleId: 'HH-0003', el: 'Handhole', status: 'Proposed', E: E0 + 72, N: N0 - 40, ...ll(E0 + 72, N0 - 40) }; j.pts.push(hh); j.spans.push({ ia: 's3', ib: 'h1', a: P[2], b: [hh.E, hh.N], len: 40, lenW: 40, cable: 'U144', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.pois = [{ name: 'MADE-UP CHAPEL', E: E0 + 100, N: N0 + 100, kind: 'place_of_worship' }];
  j.notes = [{ id: 'n1', kind: 'text', at: [E0 + 100, N0 + 40], lines: ['DEMO NOTE', 'SECOND LINE'] }, { id: 'n2', kind: 'text', at: [E0 + 220, N0 + 120], lines: ['DEMO TURNED'], rot: 30, color: 1 }];
  return { ...j, ...over };
}
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
const by = (M, id) => M.find((m) => m.id === id);
/** The DXF's entities in order: type, handle, layer, codes. */
function ents(text) {
  const R = text.split(/\r?\n/), out = []; let cur = null, on = false;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1].trim(); if (c === 0 && v === 'SECTION') { on = (R[i + 3] || '').trim() === 'ENTITIES'; continue; } if (!on) continue;
    if (c === 0) { if (v === 'ENDSEC') { on = false; cur = null; continue; } cur = { type: v, g: [] }; out.push(cur); continue; } if (!cur) continue; cur.g.push([c, v]); if (c === 5 && !cur.h) cur.h = v; else if (c === 8 && cur.layer == null) cur.layer = v; }
  return out;
}
const g1 = (e, c) => { const q = e.g.find((x) => x[0] === c); return q ? q[1] : null; };
/** a plan's model-space entities by the item that draws them, without their handles (two plans compared item by item) */
function byItem(text, report) {
  const E = ents(text), own = new Map(); (report.movable || []).forEach((m) => (m.handles || []).forEach((h) => own.set(h, m.id))); const M = new Map(); let ins = null;
  for (const e of E) { let id = own.get(e.h); if (e.type === 'INSERT') ins = id; else if ((e.type === 'ATTRIB' || e.type === 'SEQEND') && id == null) id = ins; else ins = null;
    const k = id == null ? '-' : id; (M.get(k) || M.set(k, []).get(k)).push(`${e.type}|${e.g.filter((q) => ![5, 330, 340, 360, 102].includes(q[0])).map((q) => q.join('=')).join('|')}`); }
  for (const v of M.values()) v.sort(); return M;
}
const diffItems = (a, ra, b, rb) => { const A = byItem(a, ra), B = byItem(b, rb), out = []; for (const k of new Set([...A.keys(), ...B.keys()])) { const x = A.get(k) || [], y = B.get(k) || []; if (x.length !== y.length || x.some((s, i) => s !== y[i])) out.push(k); } return out.sort(); };
/** every item that takes a highlight (can.hl), each with its own colour (cycled), as a job's style and notes */
const HLS = ['#FFFF00', '#C8F7C5', '#CDE8FF', '#FFD1E8', '#FFD8A8', '#FFFFFF', '#FFF3A0'];
function allLit(M, j) { const style = {}, notes = j.notes.map((n) => ({ ...n })), want = new Map(); let k = 0;
  for (const m of M) { if (!m.can || !m.can.hl || m.hidden) continue; const c = HLS[k++ % HLS.length]; want.set(m.id, c); if (/^note:/.test(m.id)) notes.find((n) => `note:${n.id}` === m.id).hl = c.toLowerCase(); else style[m.id] = { hl: c }; }
  return { style, notes, want }; }

test('a highlight on every item with texts: a SOLID just behind its first text on its layer, in its colour, round its texts, turned with them; nothing else changes', () => {
  for (const [sn, S, v] of [['blocks', SEED_BL, {}], ['kit, Tidy', SEED_KIT, { labels: 'tidy' }]]) {
    const j = job(v), r0 = T.build(S, j), M0 = r0.report.movable, { style, notes, want } = allLit(M0, j);
    assert.ok(want.size > 20, `${sn}: many items take one (${want.size})`); for (const id of ['lbl:s3', 'note:n1', 'note:n2']) assert.ok(want.has(id), `${sn}: ${id} takes one`);
    for (const m of M0) if (m.can && m.can.hl) assert.ok(m.can.text, `${sn}: ${m.id}: an item with texts`); assert.ok(M0.every((m) => !m.hl), 'none without');
    const r1 = T.build(S, { ...j, style, notes }), M1 = r1.report.movable, E = ents(r1.text), ix = new Map(E.map((e, k) => [e.h, k]));
    assert.deepEqual(diffItems(r0.text, r0.report, r1.text, r1.report), [...want.keys()].sort(), `${sn}: only the items highlighted change`);
    for (const m0 of M0) { const m1 = by(M1, m0.id); assert.deepEqual(m1.box, m0.box, `${sn}: ${m0.id}'s box as without`); assert.equal(!!m1.hidden, !!m0.hidden); }
    for (const [id, c] of want) {
      const m = by(M1, id), m0 = by(M0, id); assert.ok(m.hl && m.hl.c === c && m.hl.h, `${sn}: ${id}: reported ${JSON.stringify(m.hl)}`);
      const E0 = ents(r0.text), att0 = E0.filter((e) => m0.handles.includes(e.h) && e.type === 'ATTRIB' && !(+g1(e, 70) & 1)), cps = m.handles.filter((h) => !m0.handles.includes(h) && h !== m.hl.h);
      assert.deepEqual(m.handles, [...m0.handles, ...cps, m.hl.h], `${sn}: ${id}: its fill one of its own (and its attributes' copies)`); assert.equal(cps.length, att0.length, `${sn}: ${id}: a copy of each of its attributes`);
      const k = ix.get(m.hl.h), s = E[k]; assert.equal(s.type, 'SOLID', `${sn}: ${id}: a SOLID`); assert.equal(+g1(s, 420), parseInt(c.slice(1), 16), `${sn}: ${id}: its colour`);
      const aci = +g1(s, 62); assert.ok(aci >= 1 && aci <= 255, `${sn}: ${id}: and AutoCAD's nearest (${aci})`);
      // ((beta 7.32, highlight order) an attribute drawn as a TEXT of its own (the attribute kept, invisible), just as the attribute was drawn
      for (const a of att0) { const a1 = E.find((e) => e.h === a.h), cp = E.find((e) => cps.includes(e.h) && g1(e, 1) === g1(a, 1) && g1(e, 10) === g1(a, 10) && g1(e, 20) === g1(a, 20));
        assert.ok(+g1(a1, 70) & 1, `${sn}: ${id}: its attribute ${g1(a, 2)} kept, invisible`); assert.ok(cp && cp.type === 'TEXT', `${sn}: ${id}: ${g1(a, 2)} drawn as a TEXT`);
        for (const q of [40, 7, 50, 41, 72, 11, 21]) assert.equal(g1(cp, q), g1(a, q), `${sn}: ${id}: ${g1(a, 2)}'s copy: its ${q}`); assert.equal(g1(cp, 73), g1(a, 74), `${sn}: ${id}: its vertical alignment`); }
      // ((beta 7.32) just under its texts (they come after it; between: its own, or what is highlighted over the same element), on its first text's layer, over its block
      const mine = new Set(m.handles), TX = E.map((e, q) => [e, q]).filter(([e]) => mine.has(e.h) && (e.type === 'TEXT' || e.type === 'MTEXT')).map(([, q]) => q), t0 = Math.min(...TX);
      const fam = new Set(M1.filter((x) => m.hl.over && x.hl && x.hl.over === m.hl.over).flatMap((x) => x.handles)); assert.ok(TX.length && t0 > k, `${sn}: ${id}: its texts after its fill`);
      for (let q = k + 1; q < t0; q++) assert.ok(mine.has(E[q].h) || fam.has(E[q].h), `${sn}: ${id}: nothing else between its fill and its texts (${E[q].type} ${E[q].h})`);
      assert.equal(s.layer, E[t0].layer, `${sn}: ${id}: on its text's layer`);
      if (m.hl.over) { const X = by(M1, m.hl.over), xs = X.handles.map((h) => ix.get(h)).filter((q) => q != null); assert.ok(k > Math.max(...xs), `${sn}: ${id}: over ${m.hl.over}, its block`); }
      if (att0.length) { const ins = E.findIndex((e) => e.h === g1(att0[0], 330)); let end = ins; while (E[end + 1] && (E[end + 1].type === 'ATTRIB' || E[end + 1].type === 'SEQEND')) end++; assert.ok(k > end, `${sn}: ${id}: over its block (after its INSERT, its attributes and end)`); }
    }
    // the box: round its texts as drawn (the display list's), a margin of its own all round; turned with them
    let worst = Infinity; const L = PDF.planList(r1.text, r1.report), byOwn = new Map(); for (let k = 0; k < L.items.length / 4; k++) (byOwn.get(L.own[k]) || byOwn.set(L.own[k], []).get(L.own[k])).push(k);
    for (const [id] of want) { const i = M1.findIndex((x) => x.id === id), K = byOwn.get(i) || [], F = K.filter((k) => L.et[k] === 2), TX = K.filter((k) => L.items[4 * k] === 3);
      assert.equal(F.length, 1, `${sn}: ${id}: one fill in the display list`); const f = F[0], st = L.styles[L.items[4 * f + 1]];
      assert.equal(String(st.c).toUpperCase(), want.get(id), `${sn}: ${id}: the list's fill in its colour`); assert.equal(L.items[4 * f], 2, `${sn}: ${id}: a fill`);
      assert.ok(TX.length && f < Math.min(...TX), `${sn}: ${id}: under its texts`);
      // its texts as the Drawing draws them (each one's matrix, its width in ems, the capitals' height 0.718) inside it, apart from its sides
      const fb = [...L.boxes.subarray(4 * f, 4 * f + 4)]; let gap = Infinity; for (const t of TX) { const x = L.texts[L.items[4 * t + 1]], q = x.m; for (const [u, v] of [[0, 0], [x.w, 0], [x.w, 0.718], [0, 0.718]]) { const X = q[0] * u + q[2] * v + q[4], Y = q[1] * u + q[3] * v + q[5]; gap = Math.min(gap, X - fb[0], Y - fb[1], fb[2] - X, fb[3] - Y); } }
      worst = Math.min(worst, gap); assert.ok(gap > -0.05, `${sn}: ${id}: its texts inside its fill (${gap.toFixed(3)} m)`);
      // its corners: a box turned as its texts are (the item's angle), each side apart from its texts
      const s = E[ix.get(by(M1, id).hl.h)], Q = [10, 11, 12, 13].map((c) => [+g1(s, c), +g1(s, c + 10)]), ang = Math.atan2(Q[1][1] - Q[0][1], Q[1][0] - Q[0][0]) * 180 / Math.PI, a0 = by(M1, id).box[4] || 0;
      const dA = Math.abs((((ang - a0) % 180) + 270) % 180 - 90); assert.ok(dA < 0.5 || Math.abs(dA - 90) < 0.5, `${sn}: ${id}: turned with it (${ang.toFixed(2)} vs ${a0})`);
      assert.ok(Math.hypot(Q[0][0] + Q[3][0] - Q[1][0] - Q[2][0], Q[0][1] + Q[3][1] - Q[1][1] - Q[2][1]) < 1e-3, `${sn}: ${id}: a box (a SOLID's corners 1, 2, 4, 3: its diagonals meet)`);
    }
    console.log(`  ${sn}: ${want.size} items highlighted; their texts at least ${worst.toFixed(3)} m inside their fills`);
  }
});

/* (beta 7.32, highlight order) The owner (4 Dec, 7.31): "text highlight covers the text it highlighted. Scenario: i just highlighted the site details, bringing in to
   front, the text was put to front but the highlight covers the text and only the site name. if i do click the tower block and sent it to back, the same problem
   occurs." A tower site's name is an attribute of its block; its lat / long a part of it (report par). */
/** the display list in its order: each drawn thing's item, kind, fill flag and text */
const seqOf = (L, M) => { const out = []; for (let k = 0; k < L.items.length / 4; k++) { const kind = L.items[4 * k], ow = L.own[k]; out.push({ id: ow >= 0 && M[ow] ? M[ow].id : '-', kind, et: L.et ? L.et[k] : 0, s: kind === 3 ? L.texts[L.items[4 * k + 1]].s : '' }); } return out; };
const seqKey = (q) => `${q.id}|${q.kind}|${q.et}|${q.s}`;
/** item id's fill just under its texts in a plan (its texts after its fill; between them only its own entities or those highlighted over the same element) */
function underIts(E, M, id, tag) {
  const m = by(M, id), ix = new Map(E.map((e, q) => [e.h, q])), k = ix.get(m.hl.h), mine = new Set(m.handles), fam = new Set(M.filter((x) => m.hl.over && x.hl && x.hl.over === m.hl.over).flatMap((x) => x.handles));
  const TX = E.map((e, q) => [e, q]).filter(([e]) => mine.has(e.h) && (e.type === 'TEXT' || e.type === 'MTEXT')).map(([, q]) => q);
  assert.ok(TX.length && Math.min(...TX) > k, `${tag}: ${id}: its texts after its fill`);
  for (let q = k + 1; q < Math.max(...TX); q++) assert.ok(mine.has(E[q].h) || fam.has(E[q].h), `${tag}: ${id}: nothing else between its fill and its texts (${E[q].type} ${E[q].h})`);
  return { k, TX };
}

test('the owner\'s scenario (beta 7.32): a tower site\'s name (its block\'s attribute) and lat / long highlighted, To front, the tower To back and To front: their texts over the fills, the tower\'s lines under them, in the DXF, the display list, the PDF and Automatic Off', async () => {
  const ST = { 'sitelbl:t1': { hl: '#FFFFFF' }, 'll:t1': { hl: '#FFFFFF' } }, F = (id, op) => ({ id, op }), D = [F('sitelbl:t1', 'front'), F('ll:t1', 'front')];
  const SC = { highlighted: [], 'the details To front': D, 'the details To front, the other way round': [F('ll:t1', 'front'), F('sitelbl:t1', 'front')], 'the details To front, then the tower To back': [...D, F('site:t1', 'back')],
    'the details To front, the tower To back, then To front': [...D, F('site:t1', 'back'), F('site:t1', 'front')], 'the tower To back': [F('site:t1', 'back')], 'the tower To front': [F('site:t1', 'front')],
    'the tower Forward': [F('site:t1', 'forward')], 'the tower Backward': [F('site:t1', 'backward')], 'the name Forward': [F('sitelbl:t1', 'forward')], 'the name To back (asked: under the tower)': [F('sitelbl:t1', 'back')], 'the lat / long Backward (asked)': [F('ll:t1', 'backward')] };
  for (const [sn, S, v] of [['blocks', SEED_BL, {}], ['kit, Tidy', SEED_KIT, { labels: 'tidy' }]]) {
    const j0 = () => { const j = job({ ...v, style: JSON.parse(JSON.stringify(ST)) }); j.pts[0].siteKind = 'Tower'; return j; }, lock = T.build(S, j0()).report.lock;
    const B0 = T.build(S, { ...j0(), lock, prevEd: true }), pl0 = PDF.planList(B0.text, B0.report), M0 = B0.report.movable, sheets = B0.report.grid.sheets.map((x) => x.box);
    assert.equal(by(M0, 'sitelbl:t1').hl.over, 'site:t1', `${sn}: the name drawn over its tower`); assert.equal(by(M0, 'll:t1').hl.over, 'site:t1', `${sn}: the lat / long too`);
    for (const [nm, order] of Object.entries(SC)) {
      const tag = `${sn}, ${nm}`, r = T.build(S, { ...j0(), lock, prevEd: true, order }), M = r.report.movable, E = ents(r.text), ix = new Map(E.map((e, q) => [e.h, q]));
      const asked = /asked/.test(nm), sl = underIts(E, M, 'sitelbl:t1', tag), lt = underIts(E, M, 'll:t1', tag);
      // the DXF: the name a TEXT (its attribute kept, invisible); the fills before the texts of both; the tower's block (INSERT, attributes, end) under the fills
      const att = E.filter((e) => e.type === 'ATTRIB' && g1(e, 2) === 'BTS_NAME'); assert.equal(att.length, 1, `${tag}: one name attribute`); assert.ok(+g1(att[0], 70) & 1, `${tag}: kept, invisible`);
      assert.equal(E.filter((e) => e.type === 'TEXT' && g1(e, 1) === 'DEMOSITE MIN9001').length, 1, `${tag}: the name drawn once, a TEXT`);
      if (!asked) { assert.ok(Math.max(sl.k, lt.k) < Math.min(...sl.TX, ...lt.TX), `${tag}: both fills under both texts`);
        const ins = E.findIndex((e) => e.type === 'INSERT' && e.h === g1(att[0], 330)); let end = ins; while (E[end + 1] && (E[end + 1].type === 'ATTRIB' || E[end + 1].type === 'SEQEND')) end++;
        assert.ok(end < Math.min(sl.k, lt.k), `${tag}: the tower's lines (its INSERT ${ins}…${end}) under the fills (${sl.k}, ${lt.k})`); }
      // the display list (the Drawing): the same order; the name once
      const L = PDF.planList(r.text, r.report), Q = seqOf(L, M), at = (id, f) => Q.map((q, k) => [q, k]).filter(([q]) => q.id === id && f(q)).map(([, k]) => k);
      const fS = at('sitelbl:t1', (q) => q.et === 2), fL = at('ll:t1', (q) => q.et === 2), tS = at('sitelbl:t1', (q) => q.kind === 3), tL = at('ll:t1', (q) => q.kind === 3), tw = at('site:t1', () => true);
      assert.equal(fS.length, 1); assert.equal(fL.length, 1); assert.ok(Math.min(...tS) > fS[0] && Math.min(...tL) > fL[0], `${tag}: the list: each text over its fill`);
      assert.equal(Q.filter((q) => q.kind === 3 && q.s === 'DEMOSITE MIN9001').length, 1, `${tag}: the list: the name drawn once`);
      if (!asked) { assert.ok(Math.max(fS[0], fL[0]) < Math.min(...tS, ...tL), `${tag}: the list: both fills under both texts`); assert.ok(Math.max(...tw) < Math.min(fS[0], fL[0]), `${tag}: the list: the tower under the fills`); }
      // Automatic Off: the draw order steps on the plan shown (dxfpdf.js planEdit) give the plan's own list
      if (order.length) { const ixM = new Map(M0.map((x, i) => [x.id, i])), res = PDF.planEdit(pl0, M0, { items: [], order: order.map((o) => ({ i: ixM.get(o.id), op: o.op })) }, { sheets });
        assert.ok(!res.why, `${tag}: drawn at once (${res.why})`); assert.deepEqual(seqOf(res.L, M0).map(seqKey), Q.map(seqKey), `${tag}: Automatic Off: the plan's order`); }
      // the PDF: the name on each sheet it is on (an attribute is written on every page, even off it; its copy, a TEXT, only where it is), each after a white fill on its page
      if (nm === 'the details To front' || nm === 'the tower To back') { const pdfOf = async (st) => { const j = j0(); if (!st) delete j.style; return Buffer.from(await PDF.toPdf(T.build(S, { ...j, order }).text, { images: {} })).toString('latin1'); };
        const pdf = await pdfOf(true), x0 = await pdfOf(false), at0 = [], at1 = []; for (const [x, A] of [[x0, at0], [pdf, at1]]) { let n = -1; while ((n = x.indexOf('(DEMOSITE MIN9001)', n + 1)) >= 0) A.push(n); }
        const onPg = (x, n) => { const q = /([-\d.]+) ([-\d.]+) Tm \(DEMOSITE/.exec(x.slice(n - 40, n + 12)); return q && +q[1] >= 0 && +q[2] >= 0; };
        assert.ok(at1.length >= 1 && at1.filter((n) => onPg(pdf, n)).length === at1.length && at1.length === at0.filter((n) => onPg(x0, n)).length, `${tag}: the PDF: the name where it was (${at1.length}, ${at0.length})`);
        for (const n of at1) assert.ok(pdf.lastIndexOf('1 1 1 rg', n) > pdf.lastIndexOf('stream', n), `${tag}: the PDF: the name after a white fill on its page`); }
    }
  }
});

test('every kind of text highlighted (beta 7.32): To front, Forward, Backward, To back move its fill with its texts (just under them); Automatic Off draws each as the plan', () => {
  const stat = { n: 0 };
  for (const [sn, S, v] of [['blocks', SEED_BL, {}], ['kit, Tidy', SEED_KIT, { labels: 'tidy' }]]) {
    const jb = job(v); jb.pts[0].siteKind = 'Tower'; const M00 = T.build(S, jb).report.movable, { style, notes, want } = allLit(M00, jb);
    const j0 = () => { const j = job({ ...v, style: JSON.parse(JSON.stringify(style)), notes: JSON.parse(JSON.stringify(notes)) }); j.pts[0].siteKind = 'Tower'; return j; }, lock = T.build(S, j0()).report.lock;
    const B0 = T.build(S, { ...j0(), lock, prevEd: true }), pl0 = PDF.planList(B0.text, B0.report), M0 = B0.report.movable, sheets = B0.report.grid.sheets.map((x) => x.box), ixM = new Map(M0.map((x, i) => [x.id, i])), seen = new Set();
    for (const id of want.keys()) { const kd = by(M0, id).kind; if (seen.has(kd) && !/t1$/.test(id)) continue; seen.add(kd);
      for (const op of ['front', 'forward', 'backward', 'back']) { const tag = `${sn}: ${id} ${op}`, order = [{ id, op }], r = T.build(S, { ...j0(), lock, prevEd: true, order }), M = r.report.movable, E = ents(r.text);
        for (const x of M) if (x.hl) underIts(E, M, x.id, tag);
        const res = PDF.planEdit(pl0, M0, { items: [], order: [{ i: ixM.get(id), op }] }, { sheets }); assert.ok(!res.why, `${tag}: drawn at once (${res.why})`);
        assert.deepEqual(seqOf(res.L, M0).map(seqKey), seqOf(PDF.planList(r.text, r.report), M).map(seqKey), `${tag}: Automatic Off: the plan's order`); stat.n++; } }
  }
  console.log(`  ${stat.n} draw-order steps on highlighted items: each fill just under its texts, each drawn at once as the plan`);
});

/** (stage 40, item 157) every NAP box drawn as before (the template's block itself, its texts in it): the checks that a plan is an older version's byte for byte */
const NAP0 = { napBox: { lw: 'block' } };
test('byte for byte: a plan without a highlight is beta 7.29\'s (its SHA-256 as 7.29 made it); none, \'\' over a kind\'s, a colour not #RRGGBB, one on an item without texts, one left off the plan', () => {
  const W = { 'blocks std': '9a3fa7ef253d1d6a', 'kit tidy': 'd86254de9f3024d1', 'blocks bubble': '5ff672f4bb9d76a8' };
  const B = { 'blocks std': [SEED_BL, {}], 'kit tidy': [SEED_KIT, { labels: 'tidy' }], 'blocks bubble': [SEED_BL, { cloStyle: 'bubble', crowd: { move: 15, min: 0.75 } }] };
  for (const [nm, [S, v]] of Object.entries(B)) {
    assert.equal(sha(T.build(S, job({ ...v, ...NAP0 })).text), W[nm], `${nm}: as 7.29`);
    const j = job(v), notes = j.notes.map((n, k) => ({ ...n, ...(k ? { hl: 'yellow' } : { hl: '' }) }));
    const style = { 'lbl:s3': { hl: '' }, 'lbl:s4': { hl: '#FFF' }, 'lbl:s5': { hl: 'FFFF00' }, 'pole:s6': { hl: '#FFFF00' }, 'lbl:s7': { hl: null } };
    assert.equal(sha(T.build(S, { ...j, notes, style }).text), sha(T.build(S, { ...j, style: Object.fromEntries(Object.keys(style).map((k) => [k, {}])) }).text), `${nm}: none drawn for them`);
    const H = ['lbl:s3', 'note:n1'], lit = { style: { 'lbl:s3': { hl: '#FFFF00' } }, notes: j.notes.map((n) => (n.id === 'n1' ? { ...n, hl: '#FFFF00' } : n)) };
    assert.equal(sha(T.build(S, { ...j, ...lit, hide: H }).text), sha(T.build(S, { ...j, hide: H }).text), `${nm}: one left off the plan: as without`);
    const r = T.build(S, { ...j, styleKind: { details: { hl: '#FFFF00' } }, style: { 'lbl:s3': { hl: '' } } }); assert.ok(!by(r.report.movable, 'lbl:s3').hl && by(r.report.movable, 'lbl:s4').hl, `${nm}: '' over its kind's: none for it`);
  }
});

test('the PDF: the fill in its colour (its truecolour), under the item\'s text', async () => {
  const j = job(), r0 = T.build(SEED_BL, j), r1 = T.build(SEED_BL, { ...j, style: { 'lbl:s3': { hl: '#C8F7C5' } }, notes: j.notes.map((n) => (n.id === 'n1' ? { ...n, hl: '#ffd1e8' } : n)) });
  const fills = (pdf) => { const s = Buffer.from(pdf).toString('latin1'), out = []; const re = /q ([\d.]+) ([\d.]+) ([\d.]+) rg ([-\d. ml]+?) h f\* Q/g; let x; while ((x = re.exec(s))) out.push({ c: [+x[1], +x[2], +x[3]], at: x.index }); return { s, out }; };
  const [p0, p1] = [await PDF.toPdf(r0.text, { images: {} }), await PDF.toPdf(r1.text, { images: {} })], F0 = fills(p0), F1 = fills(p1);
  const is = (c, hex) => [1, 3, 5].every((k, i) => Math.abs(c[i] - parseInt(hex.slice(k, k + 2), 16) / 255) < 0.002);
  for (const hex of ['#C8F7C5', '#FFD1E8']) { assert.equal(F0.out.filter((f) => is(f.c, hex)).length, 0, `none in ${hex} without`); assert.ok(F1.out.filter((f) => is(f.c, hex)).length >= 1, `the PDF fills it in ${hex}`); }
  { const f = F1.out.find((x) => is(x.c, '#FFD1E8')), t = F1.s.indexOf('(DEMO NOTE)', f.at); assert.ok(t > f.at, 'the note\'s text drawn after (over) its fill'); }
});

test('Automatic Off (planEdit): a highlight added, recoloured, taken off, and a highlighted item moved, turned, sized, coloured: drawn at once exactly as the plan made with it, or left to a plan with a why', () => {
  const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs, et: pl.et ? pl.et[k] : 0 }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue; (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.011, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.et === y.et && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
  const stat = { exact: 0, why: {} }, S = SEED_BL;
  for (const pre of [{}, { 'lbl:s3': { hl: '#FFFF00' }, 'span:s3|s4': { hl: '#C8F7C5' }, 'num:s5': { hl: '#FFFFFF' } }, { 'sitelbl:t1': { hl: '#FFFFFF' }, 'll:t1': { hl: '#FFFF00' } }]) { // ((beta 7.32) and a site's name and lat / long, drawn over its block
    const j0 = () => ({ ...job(), ...(Object.keys(pre).length ? { style: JSON.parse(JSON.stringify(pre)) } : {}) }), lock = T.build(S, j0()).report.lock;
    const R0 = T.build(S, { ...j0(), lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box), seen = new Set();
    for (const [m, i] of M.map((m, i) => [m, i]).filter(([m]) => m.can && m.can.hl && !m.hidden)) { const kk = `${m.kind}|${!!pre[m.id]}`; if (seen.has(kk) && !pre[m.id]) continue; seen.add(kk); // (each kind once, each one lit before)
      for (const kind of ['add', 'off', 'recolour', 'move', 'turn', 'size', 'colour']) {
        const has = !!(pre[m.id] || {}).hl, note = /^note:/.test(m.id); if ((kind === 'add') === has) continue; if (note && kind !== 'add') continue;
        const style = JSON.parse(JSON.stringify(pre)), pins = {}, notes = job().notes; let e = null;
        if (kind === 'add') { if (note) notes.find((n) => `note:${n.id}` === m.id).hl = '#FFD8A8'; else style[m.id] = { hl: '#FFD8A8' }; e = { i, hl: '#FFD8A8' }; }
        if (kind === 'recolour') { style[m.id] = { ...style[m.id], hl: '#CDE8FF' }; e = { i, hl: '#CDE8FF' }; }
        if (kind === 'off') { style[m.id] = { ...style[m.id] }; delete style[m.id].hl; e = { i, hl: null }; }
        if (kind === 'move' && m.can.move !== false && m.kind !== 'details') { const at = [+(m.box[0] + 4 - m.anchor[0]).toFixed(2), +(m.box[1] - 3 - m.anchor[1]).toFixed(2)]; pins[m.id] = { at }; e = { i, at }; }
        if (kind === 'turn' && m.can.rotate && m.kind !== 'details') { const r = +((m.box[4] || 0) + 30).toFixed(1); pins[m.id] = { rot: r }; e = { i, rot: r }; }
        if (kind === 'size' && m.can.text) { style[m.id] = { ...style[m.id], h: 1.5 }; e = { i, h: 1.5 }; }
        if (kind === 'colour' && m.can.color) { style[m.id] = { ...style[m.id], color: 5 }; e = { i, col: PDF.peColor(5) }; }
        if (!e) continue; const tag = `${JSON.stringify(pre)} ${kind} ${m.id}`;
        const res = PDF.planEdit(pl, M, { items: [e], order: [] }, { sheets }); if (res.why) { const k = `${kind} ${m.kind}: ${res.why}`; stat.why[k] = (stat.why[k] || 0) + 1; continue; }
        const R1 = T.build(S, { ...j0(), lock, prevEd: true, notes, style, pins }), M1 = R1.report.movable, A = items(res.L, M), B = items(PDF.planList(R1.text, R1.report), M1);
        for (const id of new Set([...A.keys(), ...B.keys()])) { const x = A.get(id) || [], y = B.get(id) || []; assert.ok(x.length === y.length && x.every((q, k) => same(q, y[k])), `${tag}: drawn at once: ${id} as the plan draws it`); }
        for (const x of M1) { const jx = M.findIndex((q) => q.id === x.id), b = res.mv[jx] ? { ...M[jx], ...res.mv[jx] }.box : M[jx].box; if (!x.hidden) assert.ok(Math.hypot(x.box[0] - b[0], x.box[1] - b[1]) < 0.02, `${tag}: ${x.id}'s box`); }
        { const x = by(M1, m.id), mv = res.mv[i] || {}, now = 'hl' in mv ? mv.hl : M[i].hl; assert.equal(now ? now.c : null, x.hl ? x.hl.c : null, `${tag}: its highlight as the plan reports it`); }
        stat.exact++;
      }
    }
  }
  const made = Object.values(stat.why).reduce((a, x) => a + x, 0);
  console.log(`  ${stat.exact} highlight edits drawn at once, each the plan's; ${made} made (${Object.entries(stat.why).map(([k, x]) => `${k} ${x}`).join('; ')})`);
  assert.ok(stat.exact >= 40 && stat.exact > 3 * made, 'nearly every one drawn at once');
});
