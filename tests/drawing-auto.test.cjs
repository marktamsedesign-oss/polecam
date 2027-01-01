/* (beta 7.22, automatic) Automatic Off: every edit of the plan's items drawn at once on the preview's display list (dxfpdf.js planEdit) as the plan made with it
   draws it (dxftpl.js). Run: node --test tests/drawing-auto.test.cjs. The owner (1 Dec, on beta 7.21): "allow also to put automatic/recalculation On or
   Off. allowing user to edit with great detail and freedom as they want it to be"; asked, "No rebuild at all while the user edit … off is pointing to
   editing of elements and its placement". On made-up plans (those of tests/drawing-fast.test.cjs, with notes of the user's too; Standard and Tidy; both
   made-up templates), with the places kept (job.lock):
   - Random edits, each from the plan made: an item moved (a label, a number, a photo, a pole's details or a Tidy block, a note), sized (a label's texts,
     a symbol, a note), turned, coloured, a messenger's line weight, the draw order: each drawn at once is the display list of the plan built with it,
     item by item (places within 1 cm: the PDF's rounding), its draw order too (an order step); those it cannot draw exactly say why (the app makes the
     plan then) and are few.
   - Sessions: edits one after another on the same plan made (as the Drawing keeps them with Automatic Off: every edit since the plan was made, drawn
     from it each time): after each, the same as the plan built with all of them.
   - A note deleted: left off (planDrop). The preview's display list without the edits is the export's (tests/drawing-fast.test.cjs).
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js')), G = require(path.join(root, 'modules/synth/dxfsynth.js'));
const FX = path.join(__dirname, 'fixtures'), seed = (n) => fs.readFileSync(path.join(FX, n), 'utf8');
const SEEDS = { square: seed('plan-seed-made-up-square.dxf'), kit: seed('plan-seed-made-up-kit.dxf') };
const E0 = 787300, N0 = 786100, ll = (E, N) => ({ lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 });

/** n made-up poles, 25 a street, the streets 300 m apart (zigzag); closures, loops, NAPs, photos on every third pole; a made-up site at the start. */
function bigJob(n, over) {
  const P = [], gap = 36, per = 25; for (let i = 0; i < n; i++) { const s = Math.floor(i / per), k = i % per; P.push([E0 + (s % 2 ? per - 1 - k : k) * gap, N0 + s * 300]); }
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: i % 7 === 3 ? 'Existing' : 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: i % 7 === 3 ? '' : `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, ...ll(E, N), ...(i % 40 === 5 ? { closure: true, closureId: `CL-${i}`, mloop: true, mloopM: 15 } : {}), ...(i % 30 === 12 ? { nap: true, napId: `NAP-${i}` } : {}) }));
  const site = { id: 't1', poleId: 'DEMO SITE DAVAO', siteName: 'DEMO SITE DAVAO', el: 'Site', status: 'Existing', E: E0 - 60, N: N0, ...ll(E0 - 60, N0) }; pts.unshift(site);
  const photos = {}; pts.forEach((p, i) => { if (p.el === 'Pole' && i % 3 === 0) photos[p.id] = { file: `${p.poleId}.jpg`, px: 600, py: 800 }; });
  const spans = [{ ia: 't1', ib: 's1', a: [site.E, site.N], b: P[0], len: 60, lenW: 60, cable: 'F48', runLbls: ['PROPOSED 48C FIG-8 AE'] }, ...P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: Math.hypot(b[0] - P[i][0], b[1] - P[i][1]), lenW: Math.round(Math.hypot(b[0] - P[i][0], b[1] - P[i][1])), cable: 'F48', runLbls: ['PROPOSED 48C FIG-8 AE'] }))];
  const roads = []; const ns = Math.ceil(n / per); for (let s = 0; s < ns; s++) roads.push({ cls: 'minor', hw: 'residential', name: `MADE-UP ST ${s + 1}`, pts: [[E0 - 80, N0 + s * 300 - 7], [E0 + per * gap + 40, N0 + s * 300 - 7]] });
  roads.push({ cls: 'major', hw: 'secondary', name: 'MADE-UP AVE', pts: [[E0 + per * gap + 20, N0 - 50], [E0 + per * gap + 20, N0 + ns * 300]] });
  return { pts, spans, runs: [{ cable: 'F48', label: 'PROPOSED 48C FIGURE 8 FOC', pts: [[site.E, site.N], ...P] }], roads, photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** a long made-up route along one street with a riser pole whose detail is drawn on the plan (the owner's 10 km shape, shorter) */
function longJob(n, over) {
  const j = bigJob(n, over);
  j.pts.forEach((p, i) => { if (p.el !== 'Pole') return; p.E = E0 + (i - 1) * 36; p.N = N0 + Math.sin((i - 1) / 9) * 6; Object.assign(p, ll(p.E, p.N)); });
  const at = (id) => j.pts.find((p) => p.id === id); j.spans.forEach((s) => { const a = at(s.ia), b = at(s.ib); s.a = [a.E, a.N]; s.b = [b.E, b.N]; s.len = Math.hypot(b.E - a.E, b.N - a.N); s.lenW = Math.round(s.len); });
  j.runs = [{ cable: 'F48', label: 'PROPOSED 48C FIGURE 8 FOC', pts: j.pts.map((p) => [p.E, p.N]) }]; j.roads = [{ cls: 'minor', hw: 'residential', name: 'MADE-UP LONG RD', pts: [[E0 - 80, N0 - 7], [E0 + n * 36 + 40, N0 - 7]] }];
  Object.assign(at('s40'), { riser: true, status: 'Existing', label1: '', riserDet: { show: 'plan' } }); const s41 = j.spans.find((s) => s.ia === 's40'); if (s41) { s41.cable = 'U144'; s41.ug = { m: 'hdd', cd: '114.3', cr: 2 }; }
  return j;
}
/** items placed, turned, styled, written and hidden by hand on a made-up plan */
function toolsJob(n, o) { const j = bigJob(n, o), ids = j.pts.filter((p) => p.el === 'Pole').slice(0, 12).map((p) => p.id);
  return { ...j, pins: { [`lbl:${ids[1]}`]: { at: [6, 9], rot: 20 }, [`num:${ids[2]}`]: { at: [-5, 4] } }, style: { [`lbl:${ids[3]}`]: { color: 1, h: 1.4, bold: true } }, text: { [`lbl:${ids[4]}`]: ['DEMO A', 'DEMO B'] }, hide: [`lbl:${ids[5]}`, `num:${ids[6]}`, 'sitelbl:t1'], order: [{ id: `lbl:${ids[7]}`, op: 'back' }] }; }
/** notes of the user's on a made-up plan: two lines, one with its line to a point, a photo, one bold, coloured and turned */
const notesJob = (o) => ({ ...bigJob(120, o), notes: [{ id: 'n1', kind: 'text', at: [E0 + 100, N0 + 40], lines: ['DEMO NOTE', 'SECOND LINE'], h: 1 }, { id: 'n2', kind: 'text', at: [E0 + 300, N0 + 60], lines: ['DEMO LEAD'], lead: [E0 + 36 * 8, N0] },
  { id: 'n3', kind: 'photo', at: [E0 + 500, N0 + 50], photo: { file: 'NOTE_n3.jpg', px: 800, py: 600 }, size: 12 }, { id: 'n4', kind: 'text', at: [E0 + 200, N0 + 150], lines: ['DEMO BOLD'], bold: true, color: 3, rot: 20 }] });
const JOBS = [['made-up 12', () => G.madeUpJob()], ['made-up 12 Tidy', () => ({ ...G.madeUpJob(), labels: 'tidy' })], ['120 poles', () => bigJob(120)], ['120 poles Tidy', () => bigJob(120, { labels: 'tidy' })],
  ['120 poles, by hand', () => toolsJob(120)], ['80 poles in a line, a riser detail', () => longJob(80)], ['80 in a line, Tidy', () => longJob(80, { labels: 'tidy' })], ['120 poles, notes', () => notesJob()], ['120 poles, notes, Tidy', () => notesJob({ labels: 'tidy' })]];

/** a display list's items by the item that draws them (each drawn thing: its look and points, a text's words, font, colour and matrix, a picture's) */
const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
  for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
    if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
    else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
    if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue; // (the roads' credit: written where the plan finds room for it, no item's; an edit can change where)
    (out.get(id) || out.set(id, []).get(id)).push(x); }
  return out; };
const near = (a, b) => Math.abs(a - b) <= 0.011, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => near(q[0], y.subs[i].pts[j][0]) && near(q[1], y.subs[i].pts[j][1])));
  return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
/** the items drawn otherwise in two lists ('' when none); with ord, their order too */
function differ(A, MA, B, MB, ord) {
  const a = items(A, MA), b = items(B, MB);
  for (const id of new Set([...a.keys(), ...b.keys()])) { const x = a.get(id) || [], y = b.get(id) || []; if (x.length !== y.length || x.some((q, k) => !same(q, y[k]))) return id; }
  if (ord) { const oa = Array.from(A.own, (o) => (o >= 0 ? MA[o].id : '-')).join(), ob = Array.from(B.own, (o) => (o >= 0 ? MB[o].id : '-')).join(); if (oa !== ob) return 'the draw order'; }
  return '';
}
let rs = 17; const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
const CLW = [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], lwSnap = (v) => CLW.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) ? w : b), CLW[0]);
const SCALEK = new Set(['pole', 'site', 'nap', 'closure', 'guy', 'ground', 'arm', 'landmark', 'loopsym']);
/** one random edit of the kind asked on the plan (M: its report.movable; base: its job; j1: the job as edited so far): { e (planEdit's item), order, job } or null */
function edit(kind, M, base, j1, K) {
  const pins = JSON.parse(JSON.stringify(j1.pins || {})), style = JSON.parse(JSON.stringify(j1.style || {})), C = M.map((m, i) => [m, i]).filter(([m]) => !m.hidden && !m.empty);
  const pick = (f) => { const D = C.filter(([m]) => f(m)); return D.length ? D[Math.floor(rnd() * D.length)] : null; }, h5 = () => [0.6, 0.8, 1.25, 1.5, 2][Math.floor(rnd() * 5)];
  if (kind === 'size') { const P = pick((m) => m.can && m.can.text && m.kind !== 'photo' && m.kind !== 'note'); if (!P) return null; const [m, i] = P, v = h5(), h0 = ((base.style || {})[m.id] || {}).h || 1; style[m.id] = { ...(style[m.id] || {}), h: v }; return { e: { i, h: v / h0 }, job: { style } }; }
  if (kind === 'symbol') { const P = pick((m) => SCALEK.has(m.kind)); if (!P) return null; const [m, i] = P, v = h5(); style[m.id] = { ...(style[m.id] || {}), scale: v }; return { e: { i, sc: v }, job: { style } }; }
  if (kind === 'colour') { const P = pick((m) => m.can && m.can.color && m.kind !== 'photo' && m.kind !== 'cableline'); if (!P) return null; const [m, i] = P, c = [1, 3, 5, 6, 30, 140][Math.floor(rnd() * 6)]; style[m.id] = { ...(style[m.id] || {}), color: c }; return { e: { i, col: PDF.peColor(c) }, job: { style } }; }
  if (kind === 'weight') { const P = pick((m) => m.kind === 'messenger'); if (!P) return null; const [m, i] = P, w = [13, 35, 50, 70][Math.floor(rnd() * 4)]; style[m.id] = { ...(style[m.id] || {}), lw: w }; return { e: { i, lw: PDF.peLw(lwSnap(w), K) }, job: { style } }; }
  if (kind === 'turn') { const P = pick((m) => m.can && m.can.rotate && !['cableline', 'riserdet', 'riserlbl', 'cable', 'photo', 'note', 'notephoto'].includes(m.kind) && !(m.ed && m.ed.bub)); if (!P) return null; const [m, i] = P, r = +((m.box[4] || 0) + [15, -30, 45, 90, -60][Math.floor(rnd() * 5)]).toFixed(1);
    if (m.kind === 'details') { const at = [+(m.box[0] - m.anchor[0]).toFixed(3), +(m.box[1] - m.anchor[1]).toFixed(3)]; pins[m.id] = { ...(pins[m.id] || {}), at, rot: r }; return { e: { i, at, rot: r }, job: { pins } }; }
    pins[m.id] = { ...(pins[m.id] || {}), rot: r }; return { e: { i, rot: r, ...(pins[m.id].at ? { at: pins[m.id].at } : {}) }, job: { pins } }; }
  if (kind === 'move') { const P = pick((m) => m.can && m.can.move !== false && !['cableline', 'pole', 'site', 'riserdet', 'riserlbl', 'cable', 'closure', 'loopsym', 'note', 'notephoto'].includes(m.kind) && !(m.ed && m.ed.bub)); if (!P) return null; const [m, i] = P, r = rnd() < 0.5 ? 3 : 10, at = [+((m.box[0] + (rnd() - 0.5) * 2 * r - m.anchor[0]).toFixed(2)), +((m.box[1] + (rnd() - 0.5) * 2 * r - m.anchor[1]).toFixed(2))];
    pins[m.id] = { ...(pins[m.id] || {}), at, ...(m.kind === 'details' ? { rot: +(+m.box[4] || 0).toFixed(3) } : {}) }; return { e: { i, at, ...(m.kind === 'details' ? { rot: pins[m.id].rot } : {}) }, job: { pins } }; }
  if (kind === 'note') { const NT = (j1.notes || []).map((x) => ({ ...x })); if (!NT.length) return null; const n = NT[Math.floor(rnd() * NT.length)], i = M.findIndex((x) => x.id === `note:${n.id}`); if (i < 0) return null; const w = Math.floor(rnd() * 4), n0 = { ...((base.notes || []).find((x) => x.id === n.id) || n) }; let e;
    if (w === 0) { n.at = [n.at[0] + (rnd() - 0.5) * 20, n.at[1] + (rnd() - 0.5) * 20].map((v) => +v.toFixed(2)); e = { i, at: [n.at[0] - n0.at[0], n.at[1] - n0.at[1]] }; }
    else if (w === 1) { n.rot = +((+n.rot || 0) + 25).toFixed(1); e = { i, rot: n.rot }; }
    else if (w === 2) { if (n.kind === 'photo') { n.size = 18; e = { i, sc: 18 / n0.size }; } else { n.h = 1.6; e = { i, h: 1.6 / (n0.h || 1) }; } }
    else { if (n.kind === 'photo') return null; n.color = 5; e = { i, col: PDF.peColor(5) }; }
    return { e, job: { notes: NT } }; }
  if (kind === 'order') { const P = pick((m) => m.kind !== 'cableline'); if (!P) return null; const [m, i] = P, op = ['front', 'back', 'forward', 'backward'][Math.floor(rnd() * 4)]; return { order: [{ i, op }], job: { order: [...(j1.order || []), { id: m.id, op }] } }; }
  return null;
}
const KINDS = ['move', 'size', 'symbol', 'turn', 'colour', 'weight', 'order', 'note'];

test('each edit drawn at once (planEdit) is the plan built with it, item by item; those it cannot draw say why', () => {
  const stat = { exact: 0, why: {} };
  for (const [nm, mk] of JOBS) for (const sn of ['square', 'kit']) {
    const S = SEEDS[sn], lock = T.build(S, mk()).report.lock, base = mk(), R0 = T.build(S, { ...base, lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box);
    for (let s = 0; s < 10; s++) {
      const kind = KINDS[Math.floor(rnd() * KINDS.length)], r = edit(kind, M, base, mk(), pl.K); if (!r) continue;
      const res = PDF.planEdit(pl, M, { items: r.e ? [r.e] : [], order: r.order || [] }, { sheets });
      if (res.why) { const k = `${kind} ${r.e ? M[r.e.i].kind : ''}: ${res.why}`; stat.why[k] = (stat.why[k] || 0) + 1; continue; }
      const R1 = T.build(S, { ...mk(), ...r.job, lock, prevEd: true }), pn = PDF.planList(R1.text, R1.report);
      assert.equal(differ(res.L, M, pn, R1.report.movable, !!r.order), '', `${nm} / ${sn}: ${kind} ${r.e ? M[r.e.i].id : M[r.order[0].i].id}: drawn at once as the plan draws it`);
      stat.exact++;
    }
  }
  const made = Object.values(stat.why).reduce((a, v) => a + v, 0);
  console.log(`  ${stat.exact} edits drawn at once, each the plan's; ${made} made (${Object.entries(stat.why).map(([k, v]) => `${k} ${v}`).join('; ')})`);
  assert.ok(stat.exact > 8 * made, 'nearly every edit drawn at once');
});

test('a session of edits (Automatic Off: every edit since the plan was made, drawn from it each time): after each, the plan built with all of them', () => {
  let n = 0, stopped = 0;
  for (const [nm, mk] of JOBS) for (const sn of ['square', 'kit']) {
    const S = SEEDS[sn], lock = T.build(S, mk()).report.lock, base = mk(), R0 = T.build(S, { ...base, lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box);
    let job = mk(); const E = new Map(), order = [];
    for (let s = 0; s < 8; s++) {
      const kind = KINDS[Math.floor(rnd() * KINDS.length)], r = edit(kind, M, base, job, pl.K); if (!r) continue;
      const job2 = { ...job, ...r.job }, E2 = new Map(E); if (r.e) E2.set(r.e.i, { ...(E2.get(r.e.i) || { i: r.e.i }), ...r.e }); const order2 = [...order, ...(r.order || [])];
      const res = PDF.planEdit(pl, M, { items: [...E2.values()], order: order2 }, { sheets }); if (res.why) { stopped++; continue; } // (made: the plan, as with Automatic On)
      const R1 = T.build(S, { ...job2, lock, prevEd: true }), pn = PDF.planList(R1.text, R1.report);
      assert.equal(differ(res.L, M, pn, R1.report.movable, !!r.order), '', `${nm} / ${sn}: step ${s + 1} (${kind}): the plan built with every edit so far`);
      job = job2; E.clear(); for (const [k, v] of E2) E.set(k, v); order.length = 0; order.push(...order2); n++;
    }
  }
  console.log(`  ${n} steps, each the plan built with every edit so far (${stopped} edits left to a plan made)`);
});

test('a note deleted: left off the display list (planDrop), as the plan leaves it out', () => {
  const S = SEEDS.square, lock = T.build(S, notesJob()).report.lock, R0 = T.build(S, { ...notesJob(), lock, prevEd: true }), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report);
  const i = M.findIndex((m) => m.id === 'note:n2'), L = PDF.planDrop(pl, new Set([i])), j = notesJob(); j.notes = j.notes.filter((x) => x.id !== 'n2');
  const R1 = T.build(S, { ...j, lock, prevEd: true }), pn = PDF.planList(R1.text, R1.report);
  assert.ok(Array.from(L.own).every((o) => o !== i), 'nothing of it drawn');
  const a = items(L, M), b = items(pn, R1.report.movable); a.delete('note:n2'); for (const id of new Set([...a.keys(), ...b.keys()])) { const x = a.get(id) || [], y = b.get(id) || []; assert.ok(x.length === y.length && x.every((q, k) => same(q, y[k])), `${id} as the plan draws it`); }
});
