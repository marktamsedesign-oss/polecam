/* (stage 40, items 157 and 158) the plan builder (dxftpl.js, in Node) and the PDF's drawing code (dxfpdf.js) for the owner's (Beta 7.47) "increase the
   thickness of the NAP box model for all (dummy NAP, 1:4, 1:8, 1:16) and if possible its label parallel to the orientation of its model by default. allow the
   user to adjust it as needed" and "setting a move command on the drawing labels generates a line pointing it to its pole. but i turned it off already and it
   still pop up after the move". Run: node --test tests/nap-box.test.cjs (or python3 tests/run_all.py --only nap-box).
   - Every NAP box kind (NAP, NAP 1x8 / 1x16, changed to 1:16, Dummy, Double, LCP 1x4 / 1x8 / 1x16, Double LCP; new and existing; a pole's two boxes; a NAP
     pin): drawn from its block's copy 'G-ESAA <block>' (its lines BYBLOCK, no text in it), its INSERT 0.50 mm (370 50, about twice the 0.25 mm it drew with);
     Plan style's weight (job.napBox.lw 35, 70) or Thin ('G-ESAA <block> THIN', its lines as the template draws them); the box's own (style lw) and all of them
     (styleKind nap lw); a box left off the plan (job.hide): no label.
   - Its texts (L4, L8, NAP…) its label, napt:<pid>[:n] (naptext, a part of its box): along the box's long side, reading upright (the box turned any way);
     Level (Plan style job.napBox.ta, its own, its box's, all like it; its own Along over all like it); turned by hand: as turned; the PDF writes it.
   - GeDxfTpl.napShape (for a page that draws the box itself, the splicing): the same box as lines and texts, its weight.
   - (158) The Drawing's preview (job.prevEd): an item whose line to its pole is off (Plan style job.leaders, its own Line) says so (ed.nolead), and a move
     drawn at once (planMove) then draws none; with the lines on, one.
   Every name, number and place is made up; tests/fixtures/plan-seed-made-up-blocks.dxf is the made-up template with plain made-up symbols. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app');
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const { withBlocks, withText, NAP_BLOCKS } = require('./seed-blocks.cjs');

/** the made-up template with a made-up block for every NAP kind (the made-up NAP's; an LCP's written L4, as the company's LCP writes its 1:4 splitter) */
const SEED = (() => { let s = withBlocks(withBlocks(SEED_BL, 'proposed NAP', NAP_BLOCKS), 'existing NAP', ['existing LCP', 'existing Double NAP']); s = withText(s, 'proposed LCP', 'NAP', 'L4'); return withText(s, 'existing LCP', 'NAP', 'L4'); })();
/** 12 made-up poles 36 m apart along a made-up street that turns a corner at s6 (an L), each with a photo and a number (as drawing-snap.test.cjs's). */
function madeUpJob(over) {
  const E0 = 787300, N0 = 786100, P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110574 }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** the made-up route with NAP boxes: on s3 (the street running east) and s9 (running north), each of kind k (o: more of its record) */
function napJob(k, o, over) { const j = madeUpJob(over); for (const id of ['s3', 's9']) Object.assign(j.pts.find((p) => p.id === id), { nap: true, napId: `NAP-${id}`, napType: k, ...o }); return j; }
/** A DXF's entities by handle ({ type, g: code → its values, blk: the block it is in }) and its blocks (name → their entities). */
function dxfOf(text) {
  const R = text.split(/\r?\n/), L = []; let cur = null;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1].trim(); if (c === 0) { cur = { type: v, g: {} }; L.push(cur); continue; } if (cur) (cur.g[c] || (cur.g[c] = [])).push(v); }
  const ents = new Map(), blocks = new Map(); let B = null;
  for (const e of L) { if (e.g[5]) ents.set(e.g[5][0], e); if (e.type === 'BLOCK') { B = []; blocks.set((e.g[2] || [''])[0], B); continue; } if (e.type === 'ENDBLK') { B = null; continue; } if (B) B.push(e); }
  return { ents, blocks };
}
const g1 = (e, c) => (e.g[c] ? e.g[c][0] : undefined);
const LINES = new Set(['LINE', 'LWPOLYLINE', 'POLYLINE', 'CIRCLE', 'ARC', 'ELLIPSE', 'SPLINE']);
const by = (M, id) => M.find((m) => m.id === id);
const up = (a) => { const u = ((+a % 360) + 360) % 360; return u <= 90 + 1e-6 || u > 270 + 1e-6; }; // (reading upright: not upside down)
const angD = (a, b) => Math.abs(((a - b + 540) % 360) - 180), alongOf = (a, b) => Math.min(angD(a, b), angD(a, b + 180)); // (along: the same line either way)
/** a built plan's NAP box at pid: its INSERT(s), its label's texts and their angles */
function napOf(r, pid) {
  const D = dxfOf(r.text), M = r.report.movable, m = by(M, `nap:${pid}`); assert.ok(m, `nap:${pid} drawn`);
  const ins = m.handles.map((h) => D.ents.get(h)).filter((e) => e && e.type === 'INSERT'), lab = M.filter((x) => x.kind === 'naptext' && (x.id === `napt:${pid}` || x.id.startsWith(`napt:${pid}:`)));
  const tx = lab.flatMap((x) => x.handles.map((h) => D.ents.get(h)).filter((e) => e && /TEXT$/.test(e.type)));
  return { D, m, ins, lab, tx };
}

const KINDS = ['', 'NAP 1x8', 'NAP 1x16', 'Dummy NAP', 'NAP changed to 1:16', 'Double NAP', 'LCP 1x4', 'LCP 1x8', 'LCP 1x16', 'Double LCP 2x1:8'];
test('(item 157) every NAP box kind (new and existing): its block\'s copy, its lines thick (0.50 mm), its label along the box reading upright; the PDF the same', () => {
  let n = 0;
  for (const k of KINDS) for (const old of [false, true]) for (const v of [{}, { labels: 'tidy' }]) {
    const r = T.build(SEED, napJob(k, old ? { napOld: true } : {}, v)), tag = `${k || 'a NAP'}${old ? ' (existing)' : ''} ${JSON.stringify(v)}`;
    for (const pid of ['s3', 's9']) {
      const { D, m, ins, lab, tx } = napOf(r, pid), t2 = `${tag} at ${pid}`;
      assert.ok(ins.length >= 1, `${t2}: its INSERT`);
      for (const I of ins) {
        const b = g1(I, 2); assert.ok(/^G-ESAA /.test(b) && !/ THIN$/.test(b), `${t2}: its block's copy (${b})`); assert.equal(g1(I, 370), '50', `${t2}: 0.50 mm`);
        const E = D.blocks.get(b) || []; assert.ok(E.some((e) => LINES.has(e.type)), `${t2}: ${b} has its lines`);
        assert.ok(E.filter((e) => LINES.has(e.type)).every((e) => g1(e, 370) === '-2'), `${t2}: ${b}'s lines BYBLOCK (the INSERT's weight)`); assert.ok(!E.some((e) => /TEXT$/.test(e.type)), `${t2}: no text in ${b}`);
      }
      assert.ok(lab.length >= 1 && tx.length >= 1, `${t2}: its label (${lab.map((x) => x.id)})`);
      for (const x of lab) { assert.equal(x.par, `nap:${pid}`, `${t2}: ${x.id} a part of its box`); assert.equal(x.ta, 'along'); assert.ok(x.can && x.can.ta && x.can.text, `${t2}: ${x.id} can`); }
      assert.ok(m.can && m.can.lw && m.can.ta, `${t2}: the box: its Line and its label's angle`);
      const ia = +(g1(ins[0], 50) || 0); for (const e of tx) { const a = +(g1(e, 50) || 0); assert.ok(alongOf(a, ia) < 1e-3, `${t2}: ${g1(e, 1)} along the box (${a} vs ${ia})`); assert.ok(up(a), `${t2}: ${g1(e, 1)} reading upright (${a})`); }
      n++;
    }
    const said = PDF.planList(r.text, r.report).texts.map((t) => t.s); assert.ok(r.report.movable.filter((x) => x.kind === 'naptext').every((x) => x.handles.every((h) => said.includes(g1(dxfOf(r.text).ents.get(h), 1)))), `${tag}: the PDF writes its label`);
  }
  // the labels: L4, L8, L16 (the LCPs), NAP (the made-up NAP's)
  const lb = (k) => napOf(T.build(SEED, napJob(k)), 's3').tx.map((e) => g1(e, 1));
  assert.deepEqual(lb('LCP 1x4'), ['L4']); assert.deepEqual(lb('LCP 1x8'), ['L8']); assert.deepEqual(lb('LCP 1x16'), ['L16']); assert.deepEqual(lb('NAP 1x8'), ['NAP']);
  console.log(`  ${n} NAP boxes: each thick, its label along it`);
});

test('(item 157) a pole\'s two boxes, a NAP pin, a box left off the plan', () => {
  const j = napJob('NAP 1x16', { nap2: true, nap2Id: 'LCP-92', nap2Type: 'LCP 1x8' }), p = j.pts.find((x) => x.id === 's11');
  j.pts.push({ id: 'n11', poleId: 'NAP-11', el: 'NAP', status: 'Proposed', napType: 'LCP 1x4', E: p.E + 2, N: p.N + 1, lat: p.lat, lon: p.lon });
  const r = T.build(SEED, j), two = napOf(r, 's3');
  assert.equal(two.ins.length, 2, 'two boxes'); assert.ok(two.ins.every((I) => g1(I, 370) === '50'), 'both thick'); assert.deepEqual(two.lab.map((x) => x.id).sort(), ['napt:s3', 'napt:s3:2'], 'a label each');
  assert.deepEqual(two.tx.map((e) => g1(e, 1)).sort(), ['L8', 'NAP']);
  const pin = napOf(r, 's11'); assert.equal(g1(pin.ins[0], 370), '50', 'a NAP pin: thick'); assert.deepEqual(pin.tx.map((e) => g1(e, 1)), ['L4'], 'its label');
  const rh = T.build(SEED, { ...napJob('LCP 1x4'), hide: ['nap:s3'] }), M = rh.report.movable;
  assert.ok(!M.some((x) => x.id === 'napt:s3'), 'a box left off the plan: no label'); assert.ok(M.some((x) => x.id === 'napt:s9'), 'the other box\'s label');
});

test('(item 157) its lines: Plan style (job.napBox.lw: a weight, Thin), the box\'s own (style lw), all of them (styleKind nap lw); old jobs the new default', () => {
  const lwOf = (job, pid) => { const r = T.build(SEED, job), o = napOf(r, pid || 's3'), I = o.ins[0]; return { b: g1(I, 2), w: g1(I, 370), lines: (o.D.blocks.get(g1(I, 2)) || []).filter((e) => LINES.has(e.type)).map((e) => g1(e, 370)) }; };
  const src = (dxfOf(SEED).blocks.get('proposed LCP') || []).filter((e) => LINES.has(e.type)).map((e) => g1(e, 370));
  assert.deepEqual(lwOf(napJob('LCP 1x4')), { b: 'G-ESAA proposed LCP', w: '50', lines: src.map(() => '-2') }, 'the default: 0.50 mm');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { napBox: { lw: 70 } })).w, '70', 'Plan style: Extra thick'); assert.equal(lwOf(napJob('LCP 1x4', {}, { napBox: { lw: 35 } })).w, '35', 'Medium');
  assert.deepEqual(lwOf(napJob('LCP 1x4', {}, { napBox: { lw: 'thin' } })), { b: 'G-ESAA proposed LCP THIN', w: undefined, lines: src }, 'Thin: its lines as the template draws them');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { style: { 'nap:s3': { lw: 100 } } })).w, '100', 'its own'); assert.equal(lwOf(napJob('LCP 1x4', {}, { style: { 'nap:s3': { lw: 100 } } }), 's9').w, '50', 'the other as it was');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { styleKind: { nap: { lw: 25 } } }), 's9').w, '25', 'all like it');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { styleKind: { nap: { lw: 25 } }, style: { 'nap:s3': { lw: 140 } } })).w, '140', 'its own over all like it');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { napBox: { lw: 'thin' }, style: { 'nap:s3': { lw: 70 } } })).w, '70', 'Thin for all, thicker for this one');
  assert.equal(lwOf(napJob('LCP 1x4', {}, { napBox: { lw: 'nonsense' } })).w, '50', 'a wrong value: the default');
  // an old project (a job with no napBox, style or kind for it): the new default; a template's own LCP 1:8 block thickened the same way
  const r8 = T.build(withBlocks(SEED, 'proposed NAP', ['proposed LCP 1x8']), napJob('LCP 1x8')), o8 = napOf(r8, 's3');
  assert.equal(g1(o8.ins[0], 2), 'G-ESAA proposed LCP 1x8'); assert.equal(g1(o8.ins[0], 370), '50'); assert.deepEqual(o8.tx.map((e) => g1(e, 1)), ['NAP'], 'the template\'s own block: its own text');
});

test('(item 157) its label: along the box reading upright (turned any way), Level (Plan style, its own, its box\'s, all like it), turned by hand', () => {
  const at = (job, id) => { const r = T.build(SEED, job), o = napOf(r, (id || 'napt:s3').replace(/^napt:/, '').split(':')[0]); const x = by(r.report.movable, id || 'napt:s3'); return { a: +(g1(o.tx[0], 50) || 0), ia: +(g1(o.ins[0], 50) || 0), ta: x.ta, box: x.box[4] }; };
  for (const rot of [0, 30, 90, 100, 179, 180, 200, 269, 271, 300]) { // (the box turned by hand: its label still along it, never upside down)
    const x = at(napJob('NAP 1x8', {}, { pins: { 'nap:s3': { rot } } }));
    assert.ok(alongOf(x.a, rot) < 1e-3 && up(x.a), `the box at ${rot}°: its label at ${x.a}`); assert.equal(x.ta, 'along');
  }
  const s9 = at(napJob('LCP 1x8'), 'napt:s9'); assert.ok(alongOf(s9.a, s9.ia) < 1e-3 && up(s9.a), `the street running north: along it (${s9.a}, the box ${s9.ia})`);
  const lev = (over, id) => at(napJob('LCP 1x8', {}, over), id);
  for (const [what, over] of [['Plan style', { napBox: { ta: 'level' } }], ['its own', { style: { 'napt:s9': { ta: 'level' } } }], ['its box\'s', { style: { 'nap:s9': { ta: 'level' } } }],
    ['all like it', { styleKind: { naptext: { ta: 'level' } } }], ['all the boxes\'', { styleKind: { nap: { ta: 'level' } } }]]) {
    const x = lev(over, 'napt:s9'); assert.ok(angD(x.a, 0) < 1e-3, `${what}: level (${x.a})`); assert.equal(x.ta, 'level', what);
  }
  assert.ok(angD(lev({ style: { 'napt:s3': { ta: 'level' } } }, 'napt:s9').a, 0) > 80, 'its own: the other one (the street running north) along its box');
  const own = lev({ styleKind: { naptext: { ta: 'level' } }, style: { 'napt:s9': { ta: 'along' } } }, 'napt:s9'); assert.ok(alongOf(own.a, own.ia) < 1e-3, 'its own Along over all like it'); assert.equal(own.ta, 'along');
  const h = lev({ napBox: { ta: 'level' }, pins: { 'napt:s9': { rot: 33 } } }, 'napt:s9'); assert.ok(angD(h.a, 33) < 1e-3, `turned by hand: as turned (${h.a})`); assert.equal(h.ta, 'hand');
});

test('(item 157) GeDxfTpl.napShape: the box as the plan draws it (lines, texts, weight), for a page that draws it itself', () => {
  for (const k of KINDS) {
    const s = T.napShape(SEED, k, false); assert.ok(s && /^G-ESAA /.test(s.block), `${k || 'a NAP'}: its box`); assert.ok(s.lines.length > 0 && s.w > 0 && s.h > 0, `${k}: its lines`); assert.equal(s.lw, 50, `${k}: thick`);
    assert.ok(s.texts.length >= 1 && s.texts.every((t) => up(t.a) && t.h > 0), `${k}: its texts, upright`);
  }
  assert.deepEqual(T.napShape(SEED, 'LCP 1x16', false).texts.map((t) => t.s), ['L16']); assert.deepEqual(T.napShape(SEED, 'LCP 1x4', true).texts.map((t) => t.s), ['L4'], 'an existing LCP');
  assert.equal(T.napShape(SEED, 'LCP 1x4', false, { lw: 'thin' }).lw, null, 'Thin'); assert.equal(T.napShape(SEED, 'LCP 1x4', false, { lw: 70 }).lw, 70);
  assert.equal(T.napShape(SEED_BL.replace(/proposed NAP/g, 'other block'), 'NAP 1x8', false), null, 'no block for it: null');
});

test('(item 158) a label moved with its line to the pole off (Plan style, its own Line): no line drawn at once (planMove) or by the plan; on: a line', () => {
  /** two-point lines the display list draws for item i */
  const twoPt = (pl, i) => { let n = 0; for (let k = 0; k < pl.items.length / 4; k++) { if (pl.own[k] !== i || pl.items[4 * k] !== 0) continue; for (let q = pl.items[4 * k + 2]; q < pl.items[4 * k + 2] + pl.items[4 * k + 3]; q++) if (pl.subs[3 * q + 1] === 2) n++; } return n; };
  const OFF = { leaders: { photo: false, details: false, number: false } }, ids = ['lbl:s3', 'num:s4', 'ph:s5'];
  const res = {};
  for (const [what, over, want] of [['Plan style off', OFF, false], ['on', {}, true], ['its own Line off', { style: Object.fromEntries(ids.map((id) => [id, { lead: false }])) }, false], ['Plan style off, its own on', { ...OFF, style: Object.fromEntries(ids.map((id) => [id, { lead: true }])) }, true]]) {
    for (const v of [{}, { labels: 'tidy' }]) {
      const job = () => ({ ...napJob('NAP 1x8', {}, { ...v, ...JSON.parse(JSON.stringify(over)) }) }), L = T.build(SEED, job()).report.lock, R = T.build(SEED, { ...job(), lock: L, prevEd: true }), M = R.report.movable.map((m) => ({ ...m })), pl = PDF.planList(R.text, R.report), sheets = R.report.grid.sheets.map((x) => x.box);
      for (const id of ids) {
        const i = M.findIndex((m) => m.id === id), m = M[i], tag = `${what} ${JSON.stringify(v)} ${id}`; if (!m) continue; // (tidy: a pole's number in its details)
        assert.equal(!!(m.ed && m.ed.nolead), !want, `${tag}: ed.nolead`);
        const at = [+(m.box[0] + 30 - m.anchor[0]).toFixed(2), +(m.box[1] + 24 - m.anchor[1]).toFixed(2)], rot = m.kind === 'details' ? +(+m.box[4] || 0).toFixed(3) : undefined;
        const mv = PDF.planMove(pl, M, [{ i, at, rot }], { sheets }), Rn = T.build(SEED, { ...job(), lock: L, prevEd: true, pins: { ...(job().pins || {}), [id]: { at, ...(rot != null ? { rot } : {}) } } });
        const fresh = twoPt(PDF.planList(Rn.text, Rn.report), Rn.report.movable.findIndex((x) => x.id === id));
        assert.equal(fresh > 0, want, `${tag}: the plan made again: ${want ? 'its line' : 'no line'} (${fresh})`);
        if (mv.why) { res[`made: ${mv.why}`] = (res[`made: ${mv.why}`] || 0) + 1; continue; }
        const now = twoPt(mv.L, i); assert.equal(now > 0, want, `${tag}: moved at once: ${want ? 'its line' : 'no line'} (${now})`); res[`at once ${want ? 'on' : 'off'}`] = (res[`at once ${want ? 'on' : 'off'}`] || 0) + 1;
      }
    }
  }
  console.log(`  ${JSON.stringify(res)}`); assert.ok(res['at once off'] >= 4 && res['at once on'] >= 4, 'moves drawn at once, both ways');
});
