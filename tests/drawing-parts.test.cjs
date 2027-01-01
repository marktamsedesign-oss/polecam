/* (beta 7.22, parts) The owner (1 Dec, on beta 7.21, with a picture of a handhole on the plan: its circle symbol "HH" at the end of a UG cable, "HH-0003 /
   7.103414° / 125.618081°" beside it): "can the HH block and Label be click separately enabling it to be edit independently? do this to all elements as well";
   "is there a way that closure label bubble allow user to move the text separately vs the circle bubble? same with HH and MH and SB, check other element as
   well.. i want a free to edit all parts, labels and element of the drawing". Node tests of the plan builder (dxftpl.js) and its display list (dxfpdf.js), as
   the app's worker runs them. Run: node --test tests/drawing-parts.test.cjs (or python3 tests/run_all.py --only drawing-parts).
   - Every element's parts are items of their own (report.movable): a handhole's, a NAP's (on its own; each box's on a pole), a pull-off's and a cross-over's
     ID or name (idt:), every lat / long of a point that is not a pole (ll:: a handhole's, a NAP's, a closure's, a tower's, an OLT's, the ODC's, an ODF's), a
     closure's bubble circle and pointer (clobub:, its lines clolbl:), a guy's code (gtx:), an arm's name (atx:), a landmark's name (lmtx:); each with its
     element (par), its own entities, its element listing it (with); the symbol has no text left.
   - Byte for byte: a plan never edited is beta 7.21's (the SHA-256 of its DXF as 7.21 made it: Standard, Tidy, crowded places, the bubble callouts, a
     pull-off's name in a bubble, the lat / long's own size; the made-up templates and a made-up client look).
   - Each part edited on its own (moved, sized, coloured, turned, its text, hidden): only its own entities change.
   - A part with no place of its own goes where its element is moved (a NAP and a landmark moved on the plan, a guy turned, a symbol made larger); one
     placed by hand stays where it was put. A closure's bubble: its circle moved, sized, hidden on its own, its lines inside it or out of it, its pointer
     turned to face them; a 7.21 project's bubble size (its label's scale) still sizes the circle.
   - The places kept (job.lock): a plan built with the lock of a build with parts edited is that build. Moves drawn at once on the display list (planMove):
     a part, and an element with its parts, as the fresh build draws them. Automatic Off (planEdit): an edit of each part and of each element with parts
     (colour, size, turn, place) drawn at once as the plan made with it draws it (every item's drawn things and box), or left to a plan with a why.
   Every name, number and place is made up (the made-up templates in tests/fixtures; a made-up look put in one as tests/template-look.test.cjs does). */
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

/** 12 made-up poles along a made-up street (an L), photos and numbers. */
function base(over) {
  const P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, ...ll(E, N) }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** Every element kind the plan draws: a tower, an OLT, the ODC, an ODF, a NAP and a closure on their own, NAPs on poles (one pole with two boxes), closures on
 *  poles (proposed, existing), handholes, a manhole and a service box (their lat / long where the template has no block), a pull-off, a cross-over, guys,
 *  groundings, a telco arm, arms, loops, landmarks with and without an icon. */
function zoo(over) {
  const j = base(over), set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o);
  const add = (p, to, cab) => { j.pts.push({ ...p, ...ll(p.E, p.N) }); const q = j.pts.find((x) => x.id === to), L = Math.round(Math.hypot(p.E - q.E, p.N - q.N)); j.spans.push({ ia: to, ib: p.id, a: [q.E, q.N], b: [p.E, p.N], len: L, lenW: L, cable: cab || 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] }); };
  set('s2', { closure: true, closureId: 'CL-01', mloop: true, mloopM: 15 });
  set('s3', { guy: 'side guy', ground: true });
  set('s4', { nap: true, napId: 'NAP-01', napType: 'NAP 1x8' });
  set('s5', { telcoArm: true, armText: 'TELCO ARM', guy: 'head guy' });
  set('s6', { armType: 'single arm', guy: 'side guy + head guy' });
  set('s7', { nap: true, napId: 'LCP-07', napType: 'NAP 1x8', nap2: true, nap2Id: 'NAP-07', nap2Type: 'NAP 1x8' });
  set('s8', { closure: true, closureOld: true, closureId: 'CL-02', mloop: true, mloopM: 10 });
  // (beta 7.52) s9 is a riser pole by its cables (the service box's underground cable) with nothing chosen: such a pole's detail is now drawn on the plan.
  // These plans are compared with older builds, where it had its own sheet: said here.
  set('s9', { status: 'Existing', label1: '', riserDet: { show: 'page' } });
  set('s10', { ground: true });
  const site = { id: 't1', poleId: 'DEMO-TWR', el: 'Site', status: 'Existing', siteName: 'DEMOSITE MIN9001', plaId: 'PLA-9001', E: E0 - 60, N: N0 + 30, ...ll(E0 - 60, N0 + 30) };
  const odc = { id: 'o1', poleId: 'ODC-DEMO', el: 'ODC', status: 'Proposed', E: E0 + 5 * 36 + 2, N: N0 + 7 * 36 + 30, ...ll(E0 + 5 * 36 + 2, N0 + 7 * 36 + 30) };
  const olt = { id: 'l1', poleId: 'DEMO-OLT', el: 'Site', siteKind: 'OLT', status: 'Existing', siteName: 'DEMO OLT MIN9002', E: E0 + 120, N: N0 + 150, ...ll(E0 + 120, N0 + 150) };
  j.pts.unshift(site); j.pts.push(odc, olt);
  j.spans.unshift({ ia: 't1', ib: 's1', a: [site.E, site.N], b: [E0, N0], len: 67, lenW: 67, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.spans.push({ ia: 's12', ib: 'o1', a: [E0 + 5 * 36, N0 + 6 * 36], b: [odc.E, odc.N], len: 66, lenW: 66, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.runs[0].pts = [[site.E, site.N], ...j.runs[0].pts, [odc.E, odc.N]];
  add({ id: 'h1', poleId: 'HH-0003', el: 'Handhole', status: 'Proposed', E: E0 + 72, N: N0 - 40 }, 's3', 'U144');
  add({ id: 'h2', poleId: 'HH-0006', el: 'Handhole', status: 'Proposed', E: E0 + 300, N: N0 + 200 }, 's11', 'U144');
  add({ id: 'm1', poleId: 'MH-0004', el: 'Manhole', status: 'Existing', E: E0 + 230, N: N0 + 60 }, 's6', 'U144');
  add({ id: 'b1', poleId: 'SB-0005', el: 'Service box', status: 'Proposed', E: E0 + 230, N: N0 + 150 }, 's9', 'U144');
  add({ id: 'n1', poleId: 'NAP-PIN', el: 'NAP', status: 'Proposed', E: E0 + 120, N: N0 + 60 }, 's4');
  add({ id: 'c1', poleId: 'CL-PIN', el: 'Closure', status: 'Proposed', E: E0 + 260, N: N0 + 220 }, 's11');
  add({ id: 'f1', poleId: 'ODF-DEMO', el: 'ODF', status: 'Proposed', odfSz: '48C', E: E0 - 110, N: N0 + 90 }, 't1');
  j.pts.push({ id: 'j1', poleId: 'PO-1', el: 'Pull-off', status: 'Proposed', E: E0 + 90, N: N0 + 40, att: ['s3', 's4'], ...ll(E0 + 90, N0 + 40) });
  j.pts.push({ id: 'x1', poleId: 'CO-1', el: 'Cross-over', status: 'Proposed', E: E0 + 150, N: N0 + 40, att: ['s5', 's6'], ...ll(E0 + 150, N0 + 40) });
  j.roads.push({ cls: 'minor', hw: 'residential', name: 'SAMPLE AVE', pts: [[E0 + 2 * 36 + 18, N0 - 120], [E0 + 2 * 36 + 18, N0 + 200]] });
  j.pois = [{ name: 'MADE-UP CHAPEL', E: E0 + 100, N: N0 + 100, kind: 'place_of_worship', icon: 0 }, { name: 'DEMO SCHOOL', E: E0 + 40, N: N0 + 120, kind: 'school' }];
  j.lmBlocks = [{ w: 10, h: 10, f: [{ c: '#2050C0', l: [[0, 0, 10, 0, 10, 10, 0, 10]] }, { c: '#FFFFFF', l: [[4, 2, 6, 2, 6, 8, 4, 8]] }] }]; j.lmRefs = ['m:demo-place'];
  j.marks = j.pts.filter((p) => p.el === 'Pole').map((p) => p.id);
  return j;
}
const LM = 'MADE-UP CHAPEL@787400,786200';
/** the made-up template with a made-up client look put in (as tests/template-look.test.cjs's lookSeed: its text style romans.shx at 0.8, line weights by class) */
function lookSeed() {
  const look = { v: 1, name: 'DEMO LOOK', made: '2026-11-20T08:00:00.000Z', from: 'demo-client.dxf', text: { style: 'G-ESAA TEXT', bold: 'G-ESAA TEXT BOLD', scale: 0.8, font: 'romans.shx' }, lw: { cable: 50, cableExisting: 35, pole: 30, symbol: 25, leader: 13, road: 9 },
    layers: { 'PROPOSED FOC AERIAL 6 CORE': 'CL-FIBRE', 'Proposed foc aerial': 'CL-FIBRE', 'P-GPOLE': 'CL-POLE', 'p-pole': 'CL-POLE', 'Distance Data': 'CL-ANNO', LATLONG: 'CL-ANNO', 'P-JOINT': 'CL-SYMBOL' }, sheet: { name: 'GEO', unit: 'mm', mm: 1, paper: [420, 297], side: 260, cell: 286, scale: 1100 } };
  const d = new T.Doc(SEED_BL), Tb = d.sec('TABLES').recs, O = d.sec('OBJECTS').recs, I = (v) => String(v).padStart(6), get = (r, c) => (r.find((q, i) => i > 0 && q[0] === c) || [])[1];
  const table = (n) => Tb.find((r) => r[0][1] === 'TABLE' && get(r, 2) === n), last = (t) => Tb.reduce((k, r, i) => (r[0][1] === t ? i : k), -1), bump = (tb) => { const q = tb.find((x, i) => i > 0 && x[0] === 70); q[1] = I(+q[1] + 1); };
  const style = (name, file) => { const s0 = Tb.find((r) => r[0][1] === 'STYLE' && get(r, 2) === 'Standard'), r = s0.map(([c, v]) => [c, c === 5 ? d.newHandle() : c === 2 ? name : c === 3 ? file : v]); Tb.splice(last('STYLE') + 1, 0, r); bump(table('STYLE')); };
  const layer = (name, color, lw) => { const l0 = Tb.find((r) => r[0][1] === 'LAYER' && get(r, 2) === '0'), r = l0.map(([c, v]) => [c, c === 5 ? d.newHandle() : c === 2 ? name : c === 62 ? I(color) : c === 370 ? I(lw) : v]); if (!r.some((q) => q[0] === 370)) r.splice(r.findIndex((q) => q[0] === 62) + 1, 0, [370, I(lw)]); Tb.splice(last('LAYER') + 1, 0, r); bump(table('LAYER')); };
  style('G-ESAA TEXT', 'romans.shx'); style('G-ESAA TEXT BOLD', 'romand.shx'); for (const [n, c, w] of [['CL-FIBRE', 1, 50], ['CL-POLE', 3, 30], ['CL-ANNO', 4, 13], ['CL-ROAD', 8, 9], ['CL-SYMBOL', 5, 25]]) layer(n, c, w);
  for (const n of Object.keys(look.layers)) if (!Tb.some((r) => r[0][1] === 'LAYER' && get(r, 2) === n)) layer(n, 7, -3);
  const rt = O.find((r) => r[0][1] === 'DICTIONARY'), rh = get(rt, 5), h = d.newHandle(), js = JSON.stringify(look), ch = []; for (let i = 0; i < js.length; i += 250) ch.push(js.slice(i, i + 250));
  rt.push([3, 'G-ESAA_LOOK'], [350, h]); O.splice(O.indexOf(rt) + 1, 0, [[0, 'XRECORD'], [5, h], [102, '{ACAD_REACTORS'], [330, rh], [102, '}'], [330, rh], [100, 'AcDbXrecord'], [280, I(1)], ...ch.map((c) => [1, c])]);
  d.index(); return d.text();
}
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);
const by = (M, id) => M.find((m) => m.id === id);
/** The records of a DXF's ENTITIES by handle: [code, value] pairs, type, layer, text. */
function entsOf(text) {
  const R = text.split(/\r?\n/), out = new Map(); let cur = null, inE = false;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1]; if (c === 0 && v.trim() === 'SECTION') inE = (R[i + 3] || '').trim() === 'ENTITIES'; if (!inE) continue;
    if (c === 0) { cur = v.trim() === 'ENDSEC' ? null : { type: v.trim(), g: [] }; continue; } if (!cur) continue; cur.g.push([c, v]); if (c === 5 && !cur.h) { cur.h = v.trim(); out.set(cur.h, cur); } else if (c === 8 && cur.layer == null) cur.layer = v; else if (c === 1 && cur.text == null) cur.text = v; }
  return out;
}
const g1 = (e, c) => { const q = e.g.find((x) => x[0] === c); return q ? q[1].trim() : null; }, gAll = (e, c) => e.g.filter((x) => x[0] === c).map((x) => +x[1]);
/** a plan's model-space entities by the item that draws them, without their handles (two plans compared item by item; as tests/drawing-fast.test.cjs) */
function byItem(text, report) {
  const L = text.split(/\r?\n/), E = []; let i = 0; for (; i < L.length - 1; i += 2) if (L[i].trim() === '2' && L[i + 1].trim() === 'ENTITIES') break;
  let cur = null; for (i += 2; i < L.length - 1; i += 2) { const c = +L[i].trim(), v = L[i + 1].trim(); if (c === 0) { if (cur) E.push(cur); if (v === 'ENDSEC') break; cur = { t: v, h: null, g: [], sp: 0 }; continue; } if (!cur) continue; if (c === 5) { cur.h = v; continue; } if (c === 102) { cur.sp = v.startsWith('{') ? 1 : 0; continue; } if (cur.sp || c === 330 || c === 340 || c === 360) continue; cur.g.push(`${c}=${v}`); }
  const own = new Map(); (report.movable || []).forEach((m) => (m.handles || []).forEach((h) => own.set(h, m.id))); const M = new Map(); let ins = null;
  for (const e of E) { let id = own.get(e.h); if (e.t === 'INSERT') ins = id; else if ((e.t === 'ATTRIB' || e.t === 'SEQEND') && id == null) id = ins; else ins = null; const k = id == null ? '-' : id; (M.get(k) || M.set(k, []).get(k)).push(`${e.t}|${e.g.join('|')}`); }
  for (const v of M.values()) v.sort(); return M;
}
const diffItems = (a, ra, b, rb) => { const A = byItem(a, ra), B = byItem(b, rb), out = []; for (const k of new Set([...A.keys(), ...B.keys()])) { const x = A.get(k) || [], y = B.get(k) || []; if (x.length !== y.length || x.some((s, i) => s !== y[i])) out.push(k); } return out.sort(); };
/** an item's entities in a built plan */
const entsFor = (r, id) => { const E = entsOf(r.text), m = by(r.report.movable, id); return m ? m.handles.map((h) => E.get(h)).filter(Boolean) : []; };
/** the place of an entity (its first point) */
const at0 = (e) => [+g1(e, 10), +g1(e, 20)];

test('every element\'s parts are items of their own: its symbol, its ID or name, its lat / long, a bubble\'s circle, a guy\'s code, an arm\'s name, a landmark\'s name', () => {
  for (const v of [{}, { labels: 'tidy' }, { crowd: { move: 15, min: 0.75 } }, { cloStyle: 'bubble' }, { jnName: 'bubble' }]) {
    const r = T.build(SEED_BL, zoo(v)), M = r.report.movable, tag = JSON.stringify(v);
    const want = { // part → its element
      'idt:h1': 'pole:h1', 'idt:h2': 'pole:h2', 'idt:n1': 'nap:n1', 'idt:s4': 'nap:s4', 'idt:s7': 'nap:s7', 'idt:s7:2': 'nap:s7', 'idt:j1': 'pole:j1', 'idt:x1': 'pole:x1',
      'll:h1': 'pole:h1', 'll:h2': 'pole:h2', 'll:n1': 'nap:n1', 'll:t1': 'site:t1', 'll:l1': 'site:l1', 'll:o1': 'site:o1', 'll:f1': 'site:f1', 'll:m1': 'pole:m1', 'll:b1': 'pole:b1',
      'gtx:s3': 'guy:s3', 'gtx:s6:2': 'guy:s6:2', 'atx:s5': 'arm:s5', ...(v.labels ? {} : { [`lmtx:${LM}`]: `lm:${LM}`, 'lmtx:DEMO SCHOOL@787340,786220': 'lm:DEMO SCHOOL@787340,786220' }), // (Tidy: no room for the landmarks' names here, their icons only)
      ...(v.cloStyle ? { 'clobub:s2': 'clo:s2', 'clobub:s8': 'clo:s8', 'clobub:c1': 'clo:c1' } : { 'll:c1': 'clo:c1' }) };
    Object.assign(want, { 'napt:n1': 'nap:n1', 'napt:s4': 'nap:s4', 'napt:s7': 'nap:s7', 'napt:s7:2': 'nap:s7' }); // ((stage 40, item 157) each NAP box's label (L4, NAP, DN…)
    const KIND = { idt: 'idtext', ll: 'latlong', clobub: 'bubble', gtx: 'guytext', atx: 'armtext', lmtx: 'lmname', napt: 'naptext' }, seen = new Map();
    for (const m of M) for (const h of m.handles) { assert.ok(!seen.has(h), `${tag}: ${h} of ${m.id} and ${seen.get(h)}`); seen.set(h, m.id); } // (each entity one item's)
    for (const [id, par] of Object.entries(want)) {
      const m = by(M, id); assert.ok(m, `${tag}: ${id} an item of its own`); assert.equal(m.kind, KIND[id.split(':')[0]], `${tag}: ${id}'s kind`); assert.equal(m.par, par, `${tag}: ${id}'s element`);
      assert.ok(m.handles.length > 0, `${tag}: ${id} drawn`); assert.ok(m.can && m.can.move !== false && m.can.color, `${tag}: ${id} moved and coloured on its own`);
      if (m.kind !== 'bubble') { assert.ok(m.can.text && m.can.rotate && !m.can.scale, `${tag}: ${id}: its text, turned, its text's size`); assert.ok(m.text && m.text.length, `${tag}: ${id}'s lines`); } else assert.ok(m.can.scale && !m.can.text && !m.can.rotate, `${tag}: ${id}: sized`);
      const P = by(M, par); if (P) { assert.ok((P.with || []).includes(id), `${tag}: ${par} carries ${id} (with)`); if (m.kind !== 'bubble') assert.deepEqual(m.anchor, P.anchor, `${tag}: ${id} measured from where its element is`); }
    }
    // the symbols: no text left in them; the texts read as the plan wrote them
    for (const id of ['pole:h1', 'nap:n1', 'nap:s7', 'pole:j1', 'guy:s3', 'arm:s5', `lm:${LM}`].filter((x) => by(M, x))) assert.ok(!(by(M, id).text && by(M, id).text.length), `${tag}: ${id}: its symbol only`);
    assert.deepEqual(by(M, 'idt:h1').text, ['HH-0003']); assert.deepEqual(by(M, 'idt:s7').text, ['LCP-07']); assert.deepEqual(by(M, 'idt:s7:2').text, ['NAP-07']); assert.deepEqual(by(M, 'gtx:s3').text, ['SG']); assert.deepEqual(by(M, 'atx:s5').text, ['TELCO ARM']);
    assert.deepEqual(by(M, 'll:h1').text, [`${(+ll(E0 + 72, N0 - 40).lat).toFixed(6)}°`, `${(+ll(E0 + 72, N0 - 40).lon).toFixed(6)}°`]); assert.deepEqual(by(M, 'sitelbl:t1').text, ['DEMOSITE MIN9001', 'PLA-9001'], `${tag}: the tower's details, its lat / long apart`);
    assert.deepEqual(by(M, 'idt:h1').src, [{ point: 'h1', field: 'poleId' }], 'its ID: its record\'s'); assert.deepEqual(by(M, 'idt:s7:2').src, [{ point: 's7', field: 'nap2Id' }]); assert.deepEqual(by(M, 'll:h1').src, [null, null]);
    assert.equal(by(M, 'idt:j1').text[0], 'PULL-OFF'); assert.equal(by(M, 'idt:s4').pole, 's4', 'a NAP\'s ID on its pole'); assert.ok(by(M, 'pole:s4').with.includes('idt:s4'), 'carried with its pole');
    if (v.cloStyle) { const C = entsFor(r, 'clobub:s2'), L = entsFor(r, 'clolbl:s2'); assert.equal(C.filter((e) => e.type === 'CIRCLE').length, 2, 'the circle (its dark edge and its colour)'); assert.equal(C.filter((e) => e.type === 'SOLID').length, 8, 'the pointer'); assert.ok(L.every((e) => e.type === 'TEXT'), 'its lines: texts only'); assert.ok(by(M, 'clobub:s2').with.includes('clolbl:s2'), 'its lines go with it'); }
  }
});

/** (stage 40, item 157) every NAP box drawn as before (the template's block itself, its texts in it): the checks that a plan is an older version's byte for byte */
const NAP0 = { napBox: { lw: 'block' } };
test('byte for byte: a plan never edited is beta 7.21\'s (its SHA-256 as 7.21 made it): Standard, Tidy, crowded places, bubbles, a pull-off\'s bubble, the lat / long\'s size; two made-up templates and a made-up client look', () => {
  const WANT = { 'std blocks': 'e3ff8b7c288b4991', 'std kit': '9c0f0aa348ca338b', 'std look': 'a22b498448f05d2a', 'tidy blocks': 'b35289b0866142a2', 'crowd blocks': '25d97ea6a2147ce1', 'crowd kit': '33eb8cb7aca2de33', 'crowd look': 'b749397bd7d73dac',
    'bubble blocks': '33dbc4ef1ac6e882', 'bubble kit': '4c268c4e45f45326', 'bubble look': '75ae1543f7063b6d', 'jnbub blocks': '30228812660d9c43', 'jnbub kit': '05a9aece93ae38ad', 'jnbub look': 'e70167d059c1339a', 'll blocks': '17974c63c8cabe07', 'll kit': 'f7d2a6a5ec913897', 'll look': 'e1ead33cda726c5e', 'tidy bubble blocks': '8f03949269cd4438' };
  const V = { std: {}, tidy: { labels: 'tidy' }, crowd: { crowd: { move: 15, min: 0.75 } }, bubble: { cloStyle: 'bubble' }, jnbub: { jnName: 'bubble', idStyle: { bold: true } }, ll: { poleStyle: { llH: 2, llColor: 3 } }, 'tidy bubble': { labels: 'tidy', cloStyle: 'bubble' } };
  const SEEDS = { blocks: SEED_BL, kit: SEED_KIT, look: lookSeed() }, got = {};
  for (const k of Object.keys(WANT)) { const i = k.lastIndexOf(' '), v = k.slice(0, i), sn = k.slice(i + 1); got[k] = sha(T.build(SEEDS[sn], zoo({ ...V[v], ...NAP0 })).text); }
  assert.deepEqual(got, WANT);
});

test('each part edited on its own: moved, sized, coloured, turned, its text, hidden: only its own entities change', () => {
  for (const v of [{}, { labels: 'tidy' }, { cloStyle: 'bubble' }]) {
    const j0 = zoo(v), r0 = T.build(SEED_BL, j0), M0 = r0.report.movable, tag = JSON.stringify(v), L = r0.report.lock, lk = (o) => ({ ...zoo(v), lock: JSON.parse(JSON.stringify(L)), ...o });
    const rL = T.build(SEED_BL, lk({})); assert.equal(rL.text, r0.text, `${tag}: with its places kept`);
    const cases = [
      ['idt:h1', { pins: { 'idt:h1': { at: [by(M0, 'idt:h1').box[0] - by(M0, 'idt:h1').anchor[0] + 6, by(M0, 'idt:h1').box[1] - by(M0, 'idt:h1').anchor[1] - 5] } } }],
      ['ll:h1', { style: { 'll:h1': { color: 1, h: 1.5 } } }],
      ['ll:t1', { pins: { 'll:t1': { rot: 30 } } }],
      ['idt:s7:2', { text: { 'idt:s7:2': ['NAP-07 EDITED'] } }],
      ['idt:j1', { hide: ['idt:j1'] }],
      ['gtx:s3', { pins: { 'gtx:s3': { at: [4, 14] } }, style: { 'gtx:s3': { bold: true } } }],
      ...(v.labels ? [] : [[`lmtx:${LM}`, { pins: { [`lmtx:${LM}`]: { at: [0, -12] } } }]]),
      ['sitelbl:t1', { pins: { 'sitelbl:t1': { at: [-20, -10] } } }],
      ...(v.cloStyle ? [['clobub:c1', { style: { 'clobub:c1': { color: 3 } } }]] : [])];
    for (const [id, o] of cases) {
      const r = T.build(SEED_BL, lk(o)), d = diffItems(r0.text, r0.report, r.text, r.report).filter((x) => x !== '-');
      assert.deepEqual(d, [id], `${tag}: ${JSON.stringify(o)}: only ${id} changes`);
    }
    // its ID moved: its symbol and its lat / long where they were; its text edited and hidden (the record's ID untouched)
    const r1 = T.build(SEED_BL, lk({ pins: { 'idt:h1': { at: [10, 8] } } })), m1 = by(r1.report.movable, 'idt:h1');
    near(m1.box[0], m1.anchor[0] + 10, 1e-3, `${tag}: its ID where it was put (E)`); near(m1.box[1], m1.anchor[1] + 8, 1e-3, 'N'); assert.equal(m1.how, 'by hand'); assert.equal(m1.placed, true);
    const r2 = T.build(SEED_BL, lk({ text: { 'idt:s7:2': ['NAP-07 EDITED'] }, hide: ['ll:h1'] })); assert.ok(r2.text.includes('NAP-07 EDITED')); assert.equal(by(r2.report.movable, 'll:h1').hidden, true); assert.equal(by(r2.report.movable, 'll:h1').handles.length, 0); assert.ok(by(r2.report.movable, 'pole:h1').handles.length > 0, 'its symbol drawn');
  }
});

test('a part with no place of its own goes where its element is moved, turned or sized on the plan; one placed by hand stays where it was put', () => {
  const r0 = T.build(SEED_BL, zoo({})), M0 = r0.report.movable, L = r0.report.lock, lk = (o) => ({ ...zoo({}), lock: JSON.parse(JSON.stringify(L)), ...o });
  const ctr = (r, id) => { const m = by(r.report.movable, id); return [m.box[0], m.box[1]]; }, mv = (a, b) => [b[0] - a[0], b[1] - a[1]];
  // a NAP on its own moved (its symbol, on the plan): its ID and its lat / long with it, as far
  const n0 = by(M0, 'nap:n1'), dN = [7, -9], r1 = T.build(SEED_BL, lk({ pins: { 'nap:n1': { at: [n0.box[0] - n0.anchor[0] + dN[0], n0.box[1] - n0.anchor[1] + dN[1]] } } }));
  for (const id of ['nap:n1', 'idt:n1', 'll:n1']) { const d = mv(ctr(r0, id), ctr(r1, id)); near(d[0], dN[0], 1e-3, `${id} with it (E)`); near(d[1], dN[1], 1e-3, `${id} (N)`); }
  assert.deepEqual(diffItems(r0.text, r0.report, r1.text, r1.report).filter((x) => x !== '-'), ['idt:n1', 'll:n1', 'nap:n1', 'napt:n1'], 'nothing else ((stage 40) its box\'s label with it)');
  // its ID placed by hand: it stays where it was put when the NAP moves
  const i0 = by(M0, 'idt:n1'), atI = [i0.box[0] - i0.anchor[0] - 15, i0.box[1] - i0.anchor[1] + 4], r2 = T.build(SEED_BL, lk({ pins: { 'idt:n1': { at: atI } } })), r3 = T.build(SEED_BL, lk({ pins: { 'idt:n1': { at: atI }, 'nap:n1': { at: [n0.box[0] - n0.anchor[0] + dN[0], n0.box[1] - n0.anchor[1] + dN[1]] } } }));
  assert.deepEqual(ctr(r3, 'idt:n1'), ctr(r2, 'idt:n1'), 'placed by hand: where it was put'); const dl = mv(ctr(r2, 'll:n1'), ctr(r3, 'll:n1')); near(dl[0], dN[0], 1e-3, 'its lat / long (by the plan) with it');
  assert.equal(by(r3.report.movable, 'idt:n1').placed, true); assert.ok(!by(r3.report.movable, 'll:n1').placed);
  // a landmark's icon moved: its name with it
  const l0 = by(M0, `lm:${LM}`), r4 = T.build(SEED_BL, lk({ pins: { [`lm:${LM}`]: { at: [l0.box[0] - l0.anchor[0] - 8, l0.box[1] - l0.anchor[1] + 5] } } })), dm = mv(ctr(r0, `lmtx:${LM}`), ctr(r4, `lmtx:${LM}`)); near(dm[0], -8, 1e-3, 'its name with it'); near(dm[1], 5, 1e-3, 'N');
  // a guy turned round its pole: its code with it, at the same distance from the pole
  const g0 = by(M0, 'guy:s3'), c0 = g0.can.about, r5 = T.build(SEED_BL, lk({ pins: { 'guy:s3': { rot: g0.box[4] + 60 } } })), q0 = ctr(r0, 'gtx:s3'), q1 = ctr(r5, 'gtx:s3');
  near(Math.hypot(q1[0] - c0[0], q1[1] - c0[1]), Math.hypot(q0[0] - c0[0], q0[1] - c0[1]), 1e-3, 'its code as far from its pole'); near(((Math.atan2(q1[1] - c0[1], q1[0] - c0[0]) - Math.atan2(q0[1] - c0[1], q0[0] - c0[0])) * 180 / Math.PI + 540) % 360 - 180, 60, 1e-3, 'turned as far');
  const r6 = T.build(SEED_BL, lk({ pins: { 'guy:s3': { rot: g0.box[4] + 60 }, 'gtx:s3': { at: [3, 12] } } })); near(ctr(r6, 'gtx:s3')[0], by(r6.report.movable, 'gtx:s3').anchor[0] + 3, 1e-3, 'its code placed by hand: there');
  // a symbol made larger: its texts out as far with it, at their size
  const r7 = T.build(SEED_BL, lk({ style: { 'pole:h1': { scale: 2 } } })), s0 = ctr(r0, 'pole:h1'), a0 = ctr(r0, 'idt:h1'), a1 = ctr(r7, 'idt:h1');
  near(a1[0] - s0[0], 2 * (a0[0] - s0[0]), 1e-3, 'its ID twice as far from its middle (E)'); near(a1[1] - s0[1], 2 * (a0[1] - s0[1]), 1e-3, '(N)');
  const t0 = entsFor(r0, 'idt:h1').find((e) => e.type === 'TEXT'), t1 = entsFor(r7, 'idt:h1').find((e) => e.type === 'TEXT'); assert.equal(g1(t1, 40), g1(t0, 40), 'its size');
});

test('a closure\'s bubble: its circle moved, sized and hidden on its own; its lines inside it or out of it, the pointer facing them; a 7.21 project\'s bubble size', () => {
  for (const v of [{ cloStyle: 'bubble' }, { cloStyle: 'bubble', labels: 'tidy' }]) {
    const r0 = T.build(SEED_BL, zoo(v)), M0 = r0.report.movable, L = r0.report.lock, lk = (o) => ({ ...zoo(v), lock: JSON.parse(JSON.stringify(L)), ...o }), tag = JSON.stringify(v);
    const circ = (r, id) => entsFor(r, id).filter((e) => e.type === 'CIRCLE'), tip = (r, id) => at0(entsFor(r, id).find((e) => e.type === 'SOLID')), txt = (r) => entsFor(r, 'clolbl:s2').filter((e) => e.type === 'TEXT');
    const B0 = by(M0, 'clobub:s2'), C0 = at0(circ(r0, 'clobub:s2')[0]), R0 = +g1(circ(r0, 'clobub:s2')[0], 40);
    // the circle moved: its lines (placed by the plan) with it; the pointer as it was on the circle
    const d = [9, 6], r1 = T.build(SEED_BL, lk({ pins: { 'clobub:s2': { at: [B0.box[0] - B0.anchor[0] + d[0], B0.box[1] - B0.anchor[1] + d[1]] } } })), C1 = at0(circ(r1, 'clobub:s2')[0]);
    near(C1[0] - C0[0], d[0], 1e-3, `${tag}: its circle moved (E)`); near(C1[1] - C0[1], d[1], 1e-3, 'N'); const T0 = at0(txt(r0)[0]), T1 = at0(txt(r1)[0]); near(T1[0] - T0[0], d[0], 1e-3, 'its lines with it'); near(T1[1] - T0[1], d[1], 1e-3, 'N');
    const p0 = tip(r0, 'clobub:s2'), p1 = tip(r1, 'clobub:s2'); near(p1[0] - p0[0], d[0], 1e-3, 'its pointer with it'); assert.deepEqual(by(r1.report.movable, 'clo:s2').box, by(M0, 'clo:s2').box, 'the closure where it is');
    // its lines moved into the circle: the circle stays; the pointer turned to face them
    const Lb = by(M0, 'clolbl:s2'), r2 = T.build(SEED_BL, lk({ pins: { 'clolbl:s2': { at: [C0[0] - Lb.anchor[0], C0[1] - Lb.anchor[1] - R0 * 0.3] } } })), m2 = by(r2.report.movable, 'clolbl:s2');
    assert.deepEqual(at0(circ(r2, 'clobub:s2')[0]), C0, `${tag}: the circle where it was`); near(Math.hypot(m2.box[0] - C0[0], m2.box[1] - C0[1]), R0 * 0.3, 1e-3, 'its lines inside it');
    const p2 = tip(r2, 'clobub:s2'), w = [m2.box[0] - C0[0], m2.box[1] - C0[1]], u = [p2[0] - C0[0], p2[1] - C0[1]]; assert.ok((w[0] * u[0] + w[1] * u[1]) / Math.hypot(...w) / Math.hypot(...u) > 0.999, 'its pointer facing them');
    // sized on its own (its lines' size as they were); a 7.21 project's bubble size (its label's scale): the same
    const r3 = T.build(SEED_BL, lk({ style: { 'clobub:s2': { scale: 1.5 } } })), r4 = T.build(SEED_BL, lk({ style: { 'clolbl:s2': { scale: 1.5 } } }));
    near(+g1(circ(r3, 'clobub:s2')[0], 40), R0 * 1.5, 1e-3, `${tag}: its circle 1.5 times as large`); assert.equal(g1(txt(r3)[0], 40), g1(txt(r0)[0], 40), 'its lines\' size'); assert.equal(r4.text, r3.text, '7.21\'s label scale: the same bubble');
    // hidden on its own: its lines stay; its lines hidden: its circle stays
    const r5 = T.build(SEED_BL, lk({ hide: ['clobub:s2'] })); assert.equal(circ(r5, 'clobub:s2').length, 0); assert.equal(by(r5.report.movable, 'clobub:s2').hidden, true); assert.equal(txt(r5).length, txt(r0).length, 'its lines stay');
    const r6 = T.build(SEED_BL, lk({ hide: ['clolbl:s2'] })); assert.equal(circ(r6, 'clobub:s2').length, 2, 'the circle stays'); assert.equal(by(r6.report.movable, 'clolbl:s2').handles.length, 0);
    // the closure slid along its cable: its bubble and its lines with it
    const cl = by(M0, 'clo:s2'), r7 = T.build(SEED_BL, lk({ pins: { 'clo:s2': { along: (+cl.along || 0) + 6 } } })), C7 = at0(circ(r7, 'clobub:s2')[0]), T7 = at0(txt(r7)[0]);
    near(Math.hypot(C7[0] - C0[0], C7[1] - C0[1]), 6, 0.05, `${tag}: its circle with the closure`); near(T7[0] - T0[0], C7[0] - C0[0], 1e-3, 'its lines too'); near(T7[1] - T0[1], C7[1] - C0[1], 1e-3, 'N');
  }
});

test('the places kept with parts edited: a plan built with the lock of a build is that build; moves drawn at once on the display list (planMove) are the fresh build\'s', () => {
  const edits = { pins: { 'idt:h1': { at: [12, 6] }, 'll:t1': { at: [-30, -14], rot: 15 }, 'clobub:s2': { at: [4, 3] }, 'gtx:s3': { at: [2, 16] }, 'nap:n1': { at: [5, -6] } }, style: { 'll:h2': { color: 5, h: 1.3 }, 'clobub:s8': { scale: 1.3 } }, hide: ['idt:j1'] };
  for (const v of [{ cloStyle: 'bubble' }, { cloStyle: 'bubble', labels: 'tidy' }]) {
    const r0 = T.build(SEED_BL, { ...zoo(v), ...edits }), r1 = T.build(SEED_BL, { ...zoo(v), ...edits, lock: JSON.parse(JSON.stringify(r0.report.lock)) });
    assert.equal(r1.text, r0.text, `${JSON.stringify(v)}: the same plan with its places kept`);
  }
  // planMove: a part moved, an element moved with its parts (a NAP, a landmark), each drawn at once as the fresh build draws it (places within 1 cm)
  const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  for (const v of [{}, { crowd: { move: 15, min: 0.75 } }]) {
    const L = T.build(SEED_BL, zoo(v)).report.lock, pins = {};
    let R = T.build(SEED_BL, { ...zoo(v), lock: L, prevEd: true }), M = R.report.movable.map((m) => ({ ...m })), pl = PDF.planList(R.text, R.report); const sheets = R.report.grid.sheets.map((x) => x.box);
    let n = 0;
    for (const [id, dd] of [['idt:h1', [4, -3]], ['ll:h1', [-5, 6]], ['nap:n1', [6, 4]], ['idt:n1', [-4, 5]], ['nap:n1', [-3, -2]], [`lm:${LM}`, [5, 5]], ['ll:t1', [3, -8]], ['idt:s7:2', [2, 6]], ['gtx:s3', [-3, 2]], ['atx:s5', [4, 2]]]) {
      const i = M.findIndex((m) => m.id === id), m = M[i], at = [+(m.box[0] + dd[0] - m.anchor[0]).toFixed(2), +(m.box[1] + dd[1] - m.anchor[1]).toFixed(2)]; pins[id] = { ...(pins[id] || {}), at };
      const res = PDF.planMove(pl, M, [{ i, at }], { sheets }), Rn = T.build(SEED_BL, { ...zoo(v), lock: L, prevEd: true, pins: JSON.parse(JSON.stringify(pins)) }), pn = PDF.planList(Rn.text, Rn.report);
      assert.ok(!res.why, `${JSON.stringify(v)}: ${id} drawn at once (${res.why})`); n++;
      const M2 = M.map((x, j) => (res.mv[j] ? { ...x, ...res.mv[j] } : x)), A = items(res.L, M2), B = items(pn, Rn.report.movable);
      for (const k of new Set([...A.keys(), ...B.keys()])) { const a = A.get(k) || [], b = B.get(k) || []; assert.ok(a.length === b.length && a.every((x, q) => same(x, b[q])), `${JSON.stringify(v)}: ${id} moved at once: ${k} as the plan draws it`); }
      for (const x of Rn.report.movable) { const y = M2.find((z) => z.id === x.id); if (y && !x.hidden) assert.ok(Math.hypot(x.box[0] - y.box[0], x.box[1] - y.box[1]) < 0.02, `${id} moved: ${x.id}'s box`); }
      pl = res.L; M = M2;
    }
    assert.equal(n, 10);
    // a bubble's circle: made behind (its pointer turned to its lines)
    const R2 = T.build(SEED_BL, { ...zoo({ cloStyle: 'bubble' }), prevEd: true }), M3 = R2.report.movable, i3 = M3.findIndex((m) => m.id === 'clobub:s2');
    assert.ok(PDF.planMove(PDF.planList(R2.text, R2.report), M3, [{ i: i3, at: [1, 1] }], { sheets: R2.report.grid.sheets.map((x) => x.box) }).why, 'a bubble\'s circle: made behind');
  }
});

test('Automatic Off (planEdit): an edit of each part, and of each element with parts, drawn at once exactly as the plan made with it draws it, or left to a plan with a why', () => {
  // (the comparison of tests/drawing-auto.test.cjs: each item's drawn things, places within 0.011 m, a text's matrix within 2e-3; every item's box within 0.02 m)
  const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue;
      (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.011, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
  const stat = { exact: 0, why: {} };
  for (const [sn, S] of [['blocks', SEED_BL], ['kit', SEED_KIT], ['look', lookSeed()]]) for (const v of [{}, { cloStyle: 'bubble', crowd: { move: 15, min: 0.75 } }]) {
    const lock = T.build(S, zoo(v)).report.lock, R0 = T.build(S, { ...zoo(v), lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box);
    const parents = new Set(M.filter((m) => m.par).map((m) => m.par)), pick = M.map((m, i) => [m, i]).filter(([m]) => !m.hidden && (m.par || parents.has(m.id)));
    for (const [m, i] of pick) for (const kind of ['colour', 'size', 'turn', 'move']) {
      const c = m.can || {}, style = {}, pins = {}; let e = null;
      if (kind === 'colour' && c.color) { style[m.id] = { color: 3 }; e = { i, col: PDF.peColor(3) }; }
      if (kind === 'size' && c.scale) { style[m.id] = { scale: 1.5 }; e = { i, sc: 1.5 }; } else if (kind === 'size' && c.text) { style[m.id] = { h: 1.5 }; e = { i, h: 1.5 }; }
      if (kind === 'turn' && c.rotate) { const r = +((m.box[4] || 0) + 30).toFixed(1); pins[m.id] = { rot: r }; e = { i, rot: r }; }
      if (kind === 'move' && c.move !== false && !['pole', 'site', 'closure'].includes(m.kind)) { const at = [+(m.box[0] + 4 - m.anchor[0]).toFixed(2), +(m.box[1] - 3 - m.anchor[1]).toFixed(2)]; pins[m.id] = { at }; e = { i, at }; }
      if (!e) continue;
      const res = PDF.planEdit(pl, M, { items: [e], order: [] }, { sheets }), tag = `${sn} ${JSON.stringify(v)} ${kind} ${m.id}`;
      if (res.why) { const k = `${kind} ${m.kind}: ${res.why}`; stat.why[k] = (stat.why[k] || 0) + 1; continue; }
      const R1 = T.build(S, { ...zoo(v), lock, prevEd: true, style, pins }), pn = PDF.planList(R1.text, R1.report), M1 = R1.report.movable, A = items(res.L, M), B = items(pn, M1);
      for (const id of new Set([...A.keys(), ...B.keys()])) { const x = A.get(id) || [], y = B.get(id) || []; assert.ok(x.length === y.length && x.every((q, k) => same(q, y[k])), `${tag}: drawn at once: ${id} as the plan draws it`); }
      for (const x of M1) { const j = M.findIndex((q) => q.id === x.id), b = res.mv[j] ? { ...M[j], ...res.mv[j] }.box : M[j].box; if (!x.hidden) assert.ok(Math.hypot(x.box[0] - b[0], x.box[1] - b[1]) < 0.02, `${tag}: ${x.id}'s box`); }
      stat.exact++;
    }
  }
  const made = Object.values(stat.why).reduce((a, x) => a + x, 0);
  console.log(`  ${stat.exact} edits of parts and their elements drawn at once, each the plan's; ${made} made (${Object.entries(stat.why).map(([k, x]) => `${k} ${x}`).join('; ')})`);
  assert.ok(stat.exact > 3 * made, 'nearly every one drawn at once');
});

/* (beta 7.25, tower arrow) The owner (on beta 7.24, a tower's curved planning arrow over the labels): "add a way to allow user to edit this arrow as well. sometimes it
   blocks data and cannot be edit..". A tower drawn away from its point (made-up places): its arrow (job.towerArrow) or its thin line an item of its own, tarr:<siteId>. */
const twr = (v, at) => { const j = zoo(v), t = j.pts.find((p) => p.id === 't1'), q = at || [E0 + 100, N0 - 4]; Object.assign(t, { E: q[0], N: q[1], ...ll(q[0], q[1]) }); j.spans[0].a = q; j.runs[0].pts[0] = q; return j; };
const solids = (r, id) => entsFor(r, id).filter((e) => e.type === 'SOLID'), pts4 = (e) => [10, 11, 12, 13].map((c) => [+g1(e, c), +g1(e, c + 10)]);

test('a tower\'s arrow (beta 7.25): an item of its own, the part of its tower; a plan never edited is beta 7.24\'s byte for byte (its SHA-256 as 7.24 made it)', () => {
  const WANT = { 'arrow blocks': 'b622be840b2cfbeb', 'arrow kit': 'f489c49d5cb37ef8', 'arrow look': '75dd4908d47c0225', 'arrow 2 blocks': 'ce05e907d804a636', 'line blocks': '3b3c3da5cc189868', 'line kit': '1c025f5b6840a726', 'arrow on blocks': 'b9581b17d241b58a', 'arrow on look': '9e3eb834b2d8f936' };
  const V = { arrow: [{ towerArrow: true }], 'arrow 2': [{ towerArrow: true }, [E0 + 50, N0 + 6]], line: [{}], 'arrow on': [{ towerArrow: true, siteName: 'on', towerArrowColor: 0 }] }, SEEDS = { blocks: SEED_BL, kit: SEED_KIT, look: lookSeed() }, got = {};
  for (const k of Object.keys(WANT)) { const i = k.lastIndexOf(' '), [v, at] = V[k.slice(0, i)]; got[k] = sha(T.build(SEEDS[k.slice(i + 1)], twr({ ...v, ...NAP0 }, at)).text); }
  assert.deepEqual(got, WANT);
  for (const [v, line] of [[{ towerArrow: true }, false], [{}, true]]) {
    const r = T.build(SEED_BL, twr(v)), M = r.report.movable, a = by(M, 'tarr:t1'), s = by(M, 'site:t1'), tag = line ? 'its line' : 'its arrow';
    assert.ok(a, `${tag}: an item of its own`); assert.equal(a.kind, 'towerarrow'); assert.equal(a.par, 'site:t1', 'the part of its tower'); assert.ok(!(s.with || []).includes('tarr:t1'), 'not carried with it: drawn again from where it goes');
    assert.deepEqual(a.anchor, s.anchor); assert.deepEqual(a.can, { move: false, rotate: false, scale: !line, text: false, color: true, lw: line, arrow: true }, `${tag}: what it can do`);
    const E = entsFor(r, 'tarr:t1'); assert.equal(E.length, line ? 1 : 25, `${tag}: its entities`); assert.ok(E.every((e) => e.type === (line ? 'LWPOLYLINE' : 'SOLID')));
    assert.ok(!entsFor(r, 'site:t1').some((e) => e.type === 'SOLID' || e.type === 'LWPOLYLINE'), 'none left in its tower (its mark at the point stays the tower\'s)');
    const A = a.arrow; assert.deepEqual(A.pt, [E0 + 100, N0 - 4]); assert.deepEqual(A.to, A.pt, 'its tip at its point'); assert.deepEqual(A.from, A.auto.from); assert.deepEqual(A.set, { from: false, to: false, bend: false });
    if (!line) { assert.equal(Math.abs(A.bend), 0.5, 'bent as the plan bends it'); const f0 = r.report.towerArrows[0].from; near(Math.hypot(f0[0] - A.from[0], f0[1] - A.from[1]), 0, 0.006, 'its tail where the plan starts it'); }
    else assert.deepEqual(A.path[1], A.from, 'a line: from its point to its tail');
  }
});

test('a tower\'s arrow edited (beta 7.25): its tail, tip and bend dragged, its width, colour, weight; hidden; only its own entities change; it follows its tower unless placed', () => {
  for (const v of [{ towerArrow: true }, {}]) {
    const line = !v.towerArrow, j0 = twr(v), r0 = T.build(SEED_BL, j0), L = r0.report.lock, lk = (o) => ({ ...twr(v), lock: JSON.parse(JSON.stringify(L)), ...o }), a0 = by(r0.report.movable, 'tarr:t1').arrow, tag = line ? 'its line' : 'its arrow';
    const cases = [{ pins: { 'tarr:t1': { from: [15, -25] } } }, { pins: { 'tarr:t1': { to: [4, -2] } } }, { style: { 'tarr:t1': { color: 3 } } }, { hide: ['tarr:t1'] }, ...(line ? [{ style: { 'tarr:t1': { lw: 50 } } }] : [{ pins: { 'tarr:t1': { bend: -1.2 } } }, { style: { 'tarr:t1': { scale: 0.5 } } }, { styleKind: { towerarrow: { scale: 0.5 } } }])];
    for (const o of cases) { const r = T.build(SEED_BL, lk(o)); assert.deepEqual(diffItems(r0.text, r0.report, r.text, r.report).filter((x) => x !== '-'), ['tarr:t1'], `${tag}: ${JSON.stringify(o)}: only it changes`); }
    const pt = a0.pt, r1 = T.build(SEED_BL, lk({ pins: { 'tarr:t1': { from: [15, -25], to: [4, -2], ...(line ? {} : { bend: -1.2 }) } } })), a1 = by(r1.report.movable, 'tarr:t1').arrow;
    assert.deepEqual(a1.from, [pt[0] + 15, pt[1] - 25], `${tag}: its tail where it was put`); assert.deepEqual(a1.to, [pt[0] + 4, pt[1] - 2], 'its tip where it was put'); assert.deepEqual(a1.set, { from: true, to: true, bend: !line });
    if (line) { const p = gAll(entsFor(r1, 'tarr:t1')[0], 10), q = gAll(entsFor(r1, 'tarr:t1')[0], 20); near(p[1], pt[0] + 15, 1e-6, 'its tail'); near(Math.hypot(p[0] - pt[0] - 4, q[0] - pt[1] + 2), 0.9, 1e-6, 'from 0.9 m out of its tip'); }
    else {
      assert.equal(a1.bend, -1.2); const S = solids(r1, 'tarr:t1'), first = pts4(S[0]), head = pts4(S[24]), tail = [(first[0][0] + first[1][0]) / 2, (first[0][1] + first[1][1]) / 2];
      near(Math.hypot(tail[0] - pt[0] - 15, tail[1] - pt[1] + 25), 0, 1e-4, 'its shaft from its tail'); const d = Math.hypot(head[0][0] - pt[0] - 4, head[0][1] - pt[1] + 2); assert.ok(d > 0.9 && d < 1.2, `its head's tip 1.1 m (along its curve) short of its tip: ${d}`);
      const C = [(a1.from[0] + a1.to[0]) / 2 + (a1.to[1] - a1.from[1]) * 1.2, (a1.from[1] + a1.to[1]) / 2 - (a1.to[0] - a1.from[0]) * 1.2], mid = a1.path[10]; // (bend −1.2: C to the right of its tail → tip)
      near(mid[0], 0.25 * a1.from[0] + 0.5 * C[0] + 0.25 * a1.to[0], 2e-3, 'its curve through C (E)'); near(mid[1], 0.25 * a1.from[1] + 0.5 * C[1] + 0.25 * a1.to[1], 2e-3, '(N)');
      const w = (r) => { const q = pts4(solids(r, 'tarr:t1')[0]); return Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); }, rW = T.build(SEED_BL, lk({ style: { 'tarr:t1': { scale: 0.5 } } }));
      near(w(r0), 0.3, 1e-6, 'its tail 0.3 m wide'); near(w(rW), 0.15, 1e-6, 'thinner: half as wide'); assert.deepEqual(by(rW.report.movable, 'tarr:t1').arrow.from, a0.from, 'where it was');
    }
    // coloured; hidden on its own, or with its tower; its tower's colour as 7.24 drew it, unless its own
    const col = (r) => solids(r, 'tarr:t1').concat(entsFor(r, 'tarr:t1').filter((e) => e.type === 'LWPOLYLINE')).map((e) => g1(e, 62)), r2 = T.build(SEED_BL, lk({ style: { 'tarr:t1': { color: 3 } } })); assert.ok(col(r2).every((c) => c === '3'), `${tag}: its colour`);
    const r3 = T.build(SEED_BL, lk({ style: { 'site:t1': { color: 1 } } })), r4 = T.build(SEED_BL, lk({ style: { 'site:t1': { color: 1 }, 'tarr:t1': { color: 3 } } })); assert.ok(col(r3).every((c) => c === '1'), 'its tower\'s colour'); assert.ok(col(r4).every((c) => c === '3'), 'its own');
    const r5 = T.build(SEED_BL, lk({ hide: ['tarr:t1'] })), r6 = T.build(SEED_BL, lk({ hide: ['site:t1'] })); for (const r of [r5, r6]) { const m = by(r.report.movable, 'tarr:t1'); assert.equal(m.hidden, true); assert.equal(m.handles.length, 0); }
    assert.ok(by(r5.report.movable, 'site:t1').handles.length > 0, 'its tower stays'); if (line) { const r7 = T.build(SEED_BL, lk({ style: { 'tarr:t1': { lw: 50 } } })); assert.equal(g1(entsFor(r7, 'tarr:t1')[0], 370), '50', 'its weight'); }
    // Back to automatic (its pins and styles gone): as the plan draws it
    assert.equal(T.build(SEED_BL, lk({ pins: {}, style: {} })).text, T.build(SEED_BL, lk({})).text);
    // its tower moved by hand: its tail by the tower (where the plan starts it), its tip at its point; its tail placed by hand stays where it was put
    const mvT = { 'site:t1': { at: [10, -70] } }, r8 = T.build(SEED_BL, lk({ pins: mvT })), a8 = by(r8.report.movable, 'tarr:t1').arrow;
    assert.notDeepEqual(a8.from, a0.from, `${tag}: its tail with its tower`); assert.deepEqual(a8.from, a8.auto.from); assert.deepEqual(a8.to, pt, 'its tip at its point');
    const r9 = T.build(SEED_BL, lk({ pins: { ...mvT, 'tarr:t1': { from: [15, -25] } } })); assert.deepEqual(by(r9.report.movable, 'tarr:t1').arrow.from, [pt[0] + 15, pt[1] - 25], 'placed by hand: where it was put');
    // the places kept (job.lock): a plan built with the lock of a build with its arrow edited is that build
    const o = { pins: { 'tarr:t1': { from: [15, -25], ...(line ? {} : { bend: 0.9 }) } }, style: { 'tarr:t1': { color: 2, ...(line ? { lw: 35 } : { scale: 0.6 }) } } }, rA = T.build(SEED_BL, { ...twr(v), ...o }), rB = T.build(SEED_BL, { ...twr(v), ...o, lock: rA.report.lock });
    assert.equal(rB.text, rA.text, `${tag}: kept`);
  }
});

test('a tower\'s arrow with Automatic Off (planEdit, beta 7.25): its tail, tip, bend, width, colour, weight, its tower\'s colour, size and turn drawn at once exactly as the plan made with them draws them', () => {
  const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue; (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.011, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
  const CLW = [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], lwSnap = (v) => CLW.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) ? w : b), CLW[0]);
  let exact = 0; const why = {};
  for (const [sn, S] of [['blocks', SEED_BL], ['kit', SEED_KIT]]) for (const v of [{ towerArrow: true }, {}, { towerArrow: true, siteName: 'on' }]) for (const pre of [{}, { from: [12, -30], bend: -0.4 }, { to: [2, 3] }]) {
    const line = !v.towerArrow, bp = Object.keys(pre).length ? { 'tarr:t1': pre } : null, jb = () => ({ ...twr(v), ...(bp ? { pins: JSON.parse(JSON.stringify(bp)) } : {}) }), lock = T.build(S, jb()).report.lock;
    const R0 = T.build(S, { ...jb(), lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box), ia = M.findIndex((m) => m.id === 'tarr:t1'), is = M.findIndex((m) => m.id === 'site:t1');
    const P = (o) => ({ 'tarr:t1': { ...pre, ...o } }), A = (o) => ({ arw: { from: pre.from || null, to: pre.to || null, bend: pre.bend != null ? pre.bend : null, ...o } });
    const E = [[[{ i: ia, ...A({ from: [15, -25] }) }], { pins: P({ from: [15, -25] }) }], [[{ i: ia, ...A({ to: [4, -2] }) }], { pins: P({ to: [4, -2] }) }], [[{ i: ia, arw: { from: null, to: null, bend: null } }], { pins: {} }],
      [[{ i: ia, col: PDF.peColor(3) }], { style: { 'tarr:t1': { color: 3 } } }], [[{ i: is, col: PDF.peColor(1) }], { style: { 'site:t1': { color: 1 } } }], [[{ i: is, sc: 1.5 }], { style: { 'site:t1': { scale: 1.5 } } }], [[{ i: is, rot: 30 }], { pins: { ...(bp || {}), 'site:t1': { rot: 30 } } }],
      ...(line ? [[[{ i: ia, lw: PDF.peLw(lwSnap(50), pl.K || 1) }], { style: { 'tarr:t1': { lw: 50 } } }], [[{ i: ia, ...A({ to: [4, -2] }) }, { i: is, rot: 30 }], { pins: { ...P({ to: [4, -2] }), 'site:t1': { rot: 30 } } }]]
        : [[[{ i: ia, ...A({ bend: 1.2 }) }], { pins: P({ bend: 1.2 }) }], [[{ i: ia, ...A({ bend: -0.5 }) }], { pins: P({ bend: -0.5 }) }], [[{ i: ia, sc: 0.5 }], { style: { 'tarr:t1': { scale: 0.5 } } }], [[{ i: ia, ...A({ from: [8, -40], bend: 0 }), sc: 0.6, col: PDF.peColor(5) }], { pins: P({ from: [8, -40], bend: 0 }), style: { 'tarr:t1': { scale: 0.6, color: 5 } } }]])];
    for (const [es, ch] of E) {
      const res = PDF.planEdit(pl, M, { items: es, order: [] }, { sheets }), tag = `${sn} ${JSON.stringify(v)} ${JSON.stringify(pre)} ${JSON.stringify(es.map((e) => ({ ...e, i: M[e.i].id })))}`;
      if (res.why) { why[res.why] = (why[res.why] || 0) + 1; continue; }
      const pins = ch.pins ? ch.pins : bp || undefined, R1 = T.build(S, { ...twr(v), lock, prevEd: true, ...(pins && Object.keys(pins).length ? { pins } : {}), ...(ch.style ? { style: ch.style } : {}) }), pn = PDF.planList(R1.text, R1.report), M1 = R1.report.movable, X = items(res.L, M), Y = items(pn, M1);
      for (const id of new Set([...X.keys(), ...Y.keys()])) { const x = X.get(id) || [], y = Y.get(id) || []; assert.ok(x.length === y.length && x.every((q, k) => same(q, y[k])), `${tag}: drawn at once: ${id} as the plan draws it`); }
      for (const x of M1) { const j = M.findIndex((q) => q.id === x.id), b = res.mv[j] ? { ...M[j], ...res.mv[j] }.box : M[j].box; if (!x.hidden) assert.ok(Math.hypot(x.box[0] - b[0], x.box[1] - b[1]) < 0.02, `${tag}: ${x.id}'s box`); }
      const a1 = by(M1, 'tarr:t1').arrow, a2 = { ...M[ia], ...(res.mv[ia] || {}) }.arrow; for (const k of ['from', 'to']) near(Math.hypot(a1[k][0] - a2[k][0], a1[k][1] - a2[k][1]), 0, 0.011, `${tag}: its ${k}`); assert.deepEqual(a2.set, a1.set, `${tag}: what is placed`); near(a2.bend, a1.bend, 1e-4, `${tag}: its bend`);
      exact++;
    }
  }
  console.log(`  ${exact} edits of a tower's arrow drawn at once, each the plan's; made: ${JSON.stringify(why)}`);
  assert.ok(exact >= 100 && Object.values(why).reduce((a, x) => a + x, 0) <= 4, 'nearly every one drawn at once');
});

/* (beta 7.26, grid and reference items) The owner (on beta 7.25): "Allow the Placement of the ff to be editable and just like any other elements of the drawing.
   1. Grid Name 2. kmz reference added to the plan. ..." Each printed sheet's name in its corner (grid:<its name>, kind gridname) an item of its own. */
const peItems = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
  for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
    if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
    else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
    if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue; (out.get(id) || out.set(id, []).get(id)).push(x); }
  return out; };
const peNr = (a, b) => Math.abs(a - b) <= 0.011, peSame = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => peNr(q[0], y.subs[i].pts[j][0]) && peNr(q[1], y.subs[i].pts[j][1])));
  return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
/** the items drawn otherwise in two display lists */
/** (beta 7.26) an item's texts as the Drawing draws them (the display list's: its matrix, its width in ems, the capitals' height 0.718), in its box's frame:
    [their middle's offset from its box's middle along it, across it, their width, their height] */
const drawnOf = (L, M, i) => { const m = M[i], a = (m.box[4] || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), O = L.origin; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let k = 0; k < L.items.length / 4; k++) { if (L.own[k] !== i || L.items[4 * k] !== 3) continue; const t = L.texts[L.items[4 * k + 1]], q = t.m;
    for (const [x, y] of [[0, 0], [t.w, 0], [t.w, 0.718], [0, 0.718]]) { const dx = q[0] * x + q[2] * y + q[4] + O[0] - m.box[0], dy = q[1] * x + q[3] * y + q[5] + O[1] - m.box[1], u = dx * c + dy * s, v = -dx * s + dy * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } }
  return [(u0 + u1) / 2, (v0 + v1) / 2, u1 - u0, v1 - v0]; };
const peDiff = (A, MA, B, MB) => { const a = peItems(A, MA), b = peItems(B, MB), out = []; for (const id of new Set([...a.keys(), ...b.keys()])) { const x = a.get(id) || [], y = b.get(id) || []; if (!(x.length === y.length && x.every((q, k) => peSame(q, y[k])))) out.push(id); } return out.sort(); };

test('a sheet\'s name (beta 7.26): an item of its own, moved, sized, coloured, turned, its text edited, hidden on its own; no sheet added for it; a plan never edited is beta 7.25\'s', () => {
  const WANT = { 'grid bl blocks': '7be14ea8fb8e62cd', 'grid bl kit': '456648f1e1448474', 'grid tl tidy blocks': '2e08b338dfc5b621' }, V = { 'grid bl': { gridStyle: { pos: 'bl', h: 4, color: 3 } }, 'grid tl tidy': { labels: 'tidy', gridStyle: { pos: 'tl' } } }, got = {};
  for (const k of Object.keys(WANT)) { const i = k.lastIndexOf(' '); got[k] = sha(T.build(k.slice(i + 1) === 'kit' ? SEED_KIT : SEED_BL, { ...zoo({}), ...V[k.slice(0, i)], ...NAP0 }).text); }
  assert.deepEqual(got, WANT, 'the grid\'s styles: as beta 7.25');
  for (const v of [{}, { labels: 'tidy' }, { gridStyle: { pos: 'bl', h: 4, color: 3 } }]) {
    const r0 = T.build(SEED_BL, zoo(v)), M0 = r0.report.movable, L = r0.report.lock, lk = (o) => ({ ...zoo(v), lock: JSON.parse(JSON.stringify(L)), ...o }), tag = JSON.stringify(v), sheets = r0.report.grid.sheets.map((x) => x.name);
    for (const nm of sheets) { const m = by(M0, `grid:${nm}`); assert.ok(m, `${tag}: ${nm}: an item of its own`); assert.equal(m.kind, 'gridname'); assert.deepEqual(m.text, [nm]); assert.equal(m.name, nm);
      assert.deepEqual(m.can, { move: true, rotate: true, scale: false, text: true, color: true, hl: true }, `${tag}: what it can do`); /* ((beta 7.30) and a highlight */ assert.ok(entsFor(r0, m.id).every((e) => e.type === 'MTEXT') && m.handles.length === 1, 'its name only'); }
    const id = `grid:${sheets[0]}`, m0 = by(M0, id), cases = [{ pins: { [id]: { at: [m0.box[0] - m0.anchor[0] - 30, m0.box[1] - m0.anchor[1] - 20] } } }, { style: { [id]: { h: 0.6, color: 5 } } }, { pins: { [id]: { rot: 30 } } }, { text: { [id]: ['DEMO SHEET'] } }, { hide: [id] }];
    for (const o of cases) { const r = T.build(SEED_BL, lk(o)); assert.deepEqual(diffItems(r0.text, r0.report, r.text, r.report).filter((x) => x !== '-'), [id], `${tag}: ${JSON.stringify(o)}: only it changes`); assert.deepEqual(r.report.grid.sheets.map((x) => x.name), sheets, `${tag}: ${JSON.stringify(o)}: the same sheets`); }
    const r1 = T.build(SEED_BL, lk(cases[0])), m1 = by(r1.report.movable, id); near(m1.box[0], m0.box[0] - 30, 1e-3, `${tag}: moved (E)`); near(m1.box[1], m0.box[1] - 20, 1e-3, '(N)'); assert.equal(m1.how, 'by hand');
    const r2 = T.build(SEED_BL, lk({ pins: { [id]: { at: [m0.box[0] - m0.anchor[0] + 300, m0.box[1] - m0.anchor[1]] } } })); assert.deepEqual(r2.report.grid.sheets.map((x) => x.name), sheets, `${tag}: put off its sheet: no sheet added for it`);
    assert.ok(r2.text.length > 0 && T.build(SEED_BL, lk({ text: { [id]: ['DEMO SHEET'] } })).text.includes('DEMO SHEET'), 'its text edited');
    assert.equal(T.build(SEED_BL, lk({ pins: {}, style: {} })).text, T.build(SEED_BL, lk({})).text, 'Back to automatic: as the plan draws it');
  }
  // Automatic Off: drawn at once exactly as the plan made with the edit draws it (its corner, its colour, its size from its corner, turned)
  let exact = 0; for (const [S, v] of [[SEED_BL, {}], [SEED_KIT, { gridStyle: { pos: 'bl', h: 4, color: 3 } }], [SEED_BL, { labels: 'tidy' }]]) {
    const lock = T.build(S, zoo(v)).report.lock, R0 = T.build(S, { ...zoo(v), lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box);
    for (const [m, i] of M.map((m, i) => [m, i]).filter(([m]) => m.kind === 'gridname')) {
      assert.ok(peItems(pl, M).get(m.id), `${m.id}: drawn on the Drawing's plan (no longer left to the Drawing's own sheets)`);
      { const q = drawnOf(pl, M, i); assert.ok(Math.abs(q[0]) < 0.02 && Math.abs(q[1]) < 0.02 && Math.abs(q[2] - m.box[2]) < 0.02 && Math.abs(q[3] - m.box[3]) < 0.02, `${m.id}: its box holds the whole of it, as drawn (${q.map((v) => v.toFixed(2))} vs ${m.box.slice(2, 4).map((v) => v.toFixed(2))})`); }
      for (const [e, o] of [[{ i, col: PDF.peColor(1) }, { style: { [m.id]: { color: 1 } } }], [{ i, h: 0.6 }, { style: { [m.id]: { h: 0.6 } } }], [{ i, rot: 30 }, { pins: { [m.id]: { rot: 30 } } }], [{ i, at: [m.box[0] - m.anchor[0] - 30, m.box[1] - m.anchor[1] - 20] }, { pins: { [m.id]: { at: [m.box[0] - m.anchor[0] - 30, m.box[1] - m.anchor[1] - 20] } } }]]) {
        const res = PDF.planEdit(pl, M, { items: [e], order: [] }, { sheets }); assert.ok(!res.why, `${m.id} ${JSON.stringify(o)}: drawn at once (${res.why})`);
        const R1 = T.build(S, { ...zoo(v), lock, prevEd: true, ...o }), M1 = R1.report.movable; assert.deepEqual(peDiff(res.L, M, PDF.planList(R1.text, R1.report), M1), [], `${m.id} ${JSON.stringify(o)}: as the plan draws it`);
        const b = { ...M[i], ...(res.mv[i] || {}) }.box, b1 = by(M1, m.id).box; assert.ok(Math.hypot(b[0] - b1[0], b[1] - b1[1]) < 0.02, `${m.id} ${JSON.stringify(o)}: its box`); exact++; }
    }
  }
  assert.ok(exact >= 12, `${exact} drawn at once`);
});

/* (beta 7.29, grid moved) The owner (3 Dec, on beta 7.28): "allow also the grid to be moved by the user, the grids will adjust if one box is moved". job.gridOff
   [dE, dN]: the whole grid of the map sheets moved that far (within one cell) from where the plan puts it; the sheets made again on it. */
test('the map sheets\' grid moved (beta 7.29): one offset for the whole grid, the sheets and their names made again on it; the lock keeps the grid as the plan puts it; none: as before', () => {
  for (const [S, v] of [[SEED_BL, {}], [SEED_KIT, { labels: 'tidy' }]]) {
    const tag = JSON.stringify(v), r0 = T.build(S, zoo(v)), G0 = r0.report.grid, cell = G0.cell;
    assert.equal(T.build(S, { ...zoo(v), gridOff: [0, 0] }).text, r0.text, `${tag}: no move: as before`); assert.equal(G0.base, undefined);
    const off = [cell * 0.3, -cell * 0.2], r1 = T.build(S, { ...zoo(v), gridOff: off }), G1 = r1.report.grid;
    assert.deepEqual(G1.base.map((x) => +x.toFixed(6)), G0.geo.map((x) => +x.toFixed(6)), `${tag}: the grid as the plan puts it (kept)`); near(G1.geo[0] - G0.geo[0], off[0], 1e-6, `${tag}: moved east`); near(G1.geo[1] - G0.geo[1], off[1], 1e-6, 'north');
    assert.deepEqual(G1.off, off.map((x) => +x.toFixed(3)));
    for (const s of G1.sheets) { near((s.box[0] - G1.geo[0]) / cell - Math.round((s.box[0] - G1.geo[0]) / cell), 0, 1e-6, `${s.name}: on the moved grid (E)`); near((s.box[1] - G1.geo[1]) / cell - Math.round((s.box[1] - G1.geo[1]) / cell), 0, 1e-6, '(N)'); near(s.box[2] - s.box[0], cell, 1e-6, 'its size'); }
    assert.notDeepEqual(G1.sheets.map((s) => s.box), G0.sheets.map((s) => s.box), `${tag}: the sheets made again`);
    assert.deepEqual(r1.report.sheets.length, G1.sheets.length, `${tag}: as many GEO sheets`);
    const names = G1.sheets.map((s) => s.name); for (const n of names) assert.ok(by(r1.report.movable, `grid:${n}`), `${tag}: ${n}'s name drawn on its sheet`);
    // the places kept (job.lock) keep the grid as the plan puts it: the move added once; a whole cell more is the same grid
    assert.deepEqual(r1.report.lock.grid.origin.map((x) => +x.toFixed(6)), G0.geo.map((x) => +x.toFixed(6)), `${tag}: the lock's grid: the plan's`);
    assert.equal(T.build(S, { ...zoo(v), gridOff: off, lock: r1.report.lock }).text, r1.text, `${tag}: with its lock: the same plan`);
    assert.equal(T.build(S, { ...zoo(v), gridOff: [off[0] + cell, off[1] - 2 * cell] }).text, r1.text, `${tag}: a whole cell more: the same grid`);
    assert.equal(T.build(S, { ...zoo(v), gridOff: off, gridKeep: { origin: G0.geo, n: G0.n } }).text, r1.text, `${tag}: with the grid kept: the same plan`);
  }
  // a photo placed where no sheet prints: a sheet added, the grid as moved (the move not added twice)
  const r0 = T.build(SEED_BL, zoo({})), cell = r0.report.grid.cell, off = [cell * 0.25, cell * 0.1], s1 = zoo({}).pts.find((p) => p.id === 's1');
  const r2 = T.build(SEED_BL, { ...zoo({}), gridOff: off, phPin: { s1: [-cell * 1.2, 0] } }); near(r2.report.grid.geo[0] - r0.report.grid.geo[0], off[0], 1e-6, 'a sheet added for a photo: the grid as moved'); assert.deepEqual(r2.report.grid.base.map((x) => +x.toFixed(6)), r0.report.grid.geo.map((x) => +x.toFixed(6)));
  assert.ok(r2.report.grid.sheets.some((s) => s.forPhoto && s1.E - cell * 1.2 >= s.box[0] - 10 && s1.E - cell * 1.2 <= s.box[2] + 10), 'its sheet added on the moved grid');
});
