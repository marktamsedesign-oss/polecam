/* (beta 7.21, fast edits) The owner (1 Dec, on beta 7.20): "edit on drawings: is there a much better way that the editing simply works fast enough without
   recalculation or redrawing the plan so much and eating time?"; asked, "Yes, keep everything in place". Node tests of the plan builder (dxftpl.js) and its
   display list (dxfpdf.js), as the app's worker runs them. Run: node --test tests/drawing-fast.test.cjs.
   - The lock's invariant: a plan built with the places taken from a build (job.lock = its report.lock) is that build: the DXF byte for byte, the report
     but how the grid was chosen, and the places it gives back are the places it was given; on made-up plans, Standard and Tidy, a riser detail on the
     plan, items placed and styled by hand, a large one (600 poles).
   - With the lock an edit moves only what it edits: random items moved by hand (pins), each plan's entities compared item by item with the plan before:
     only the moved item (and what it carries: a Tidy block's number and photo) differ; a point moved (its record): only its own items, its spans' and
     the cable.
   - Moves drawn on the preview's display list (planMove) are the display list of a fresh build: random moves, each drawn at once and compared item by
     item (places within 1 cm) with planList of the plan built with the same pins; the ones it cannot draw exactly say why (the app makes the plan then).
   - The preview's extras (job.prevEd: report.looks, leads, ed) leave its display list the export's; a project never edited (no job.lock): no change
     but report.lock (drawing-preview.spec.cjs and drawing-labels.spec.cjs check the DXF's SHA-256 as before).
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
const JOBS = [['made-up 12', () => G.madeUpJob()], ['made-up 12 Tidy', () => ({ ...G.madeUpJob(), labels: 'tidy' })], ['120 poles', () => bigJob(120)], ['120 poles Tidy', () => bigJob(120, { labels: 'tidy' })],
  ['120 poles, by hand', () => toolsJob(120)], ['80 poles in a line, a riser detail', () => longJob(80)], ['80 in a line, Tidy', () => longJob(80, { labels: 'tidy' })]];

const repOf = (r) => JSON.stringify(r, function (k, v) { if (k === 'lock') return undefined; if ((k === 'kept' && this && this.cell != null) || ((k === 'mode' || k === 'tried') && this && this.n != null && this.cell != null)) return undefined; return v; });
/** a plan's model-space entities by the item that draws them, without their handles (two plans compared item by item) */
function byItem(text, report) {
  const L = text.split(/\r?\n/), E = []; let i = 0; for (; i < L.length - 1; i += 2) if (L[i].trim() === '2' && L[i + 1].trim() === 'ENTITIES') break;
  let cur = null; for (i += 2; i < L.length - 1; i += 2) { const c = +L[i].trim(), v = L[i + 1].trim(); if (c === 0) { if (cur) E.push(cur); if (v === 'ENDSEC') break; cur = { t: v, h: null, g: [], sp: 0 }; continue; } if (!cur) continue; if (c === 5) { cur.h = v; continue; } if (c === 102) { cur.sp = v.startsWith('{') ? 1 : 0; continue; } if (cur.sp || c === 330 || c === 340 || c === 360) continue; cur.g.push(`${c}=${v}`); }
  const own = new Map(); (report.movable || []).forEach((m) => (m.handles || []).forEach((h) => own.set(h, m.id))); const M = new Map(); let ins = null;
  for (const e of E) { let id = own.get(e.h); if (e.t === 'INSERT') ins = id; else if ((e.t === 'ATTRIB' || e.t === 'SEQEND') && id == null) id = ins; else ins = null; const k = id == null ? '-' : id; (M.get(k) || M.set(k, []).get(k)).push(`${e.t}|${e.g.join('|')}`); }
  for (const v of M.values()) v.sort(); return M;
}
const diffItems = (a, ra, b, rb) => { const A = byItem(a, ra), B = byItem(b, rb), out = []; for (const k of new Set([...A.keys(), ...B.keys()])) { const x = A.get(k) || [], y = B.get(k) || []; if (x.length !== y.length || x.some((s, i) => s !== y[i])) out.push(k); } return out; };
let rs = 5; const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };

test('the lock\'s invariant: a plan built with the places taken from a build is that build (Standard, Tidy, a riser detail, items by hand; two made-up templates; 600 poles)', () => {
  const rows = [];
  for (const [nm, mk] of [...JOBS, ['600 poles', () => bigJob(600)]]) for (const [sn, S] of Object.entries(SEEDS)) {
    if (nm === '600 poles' && sn !== 'square') continue;
    let t = Date.now(); const r0 = T.build(S, mk()); const ta = Date.now() - t; const L = r0.report.lock; assert.ok(L && L.at && Object.keys(L.at).length > 5, `${nm}: report.lock`);
    t = Date.now(); const r1 = T.build(S, { ...mk(), lock: JSON.parse(JSON.stringify(L)) }); const tb = Date.now() - t;
    assert.equal(r1.text, r0.text, `${nm} / ${sn}: the DXF built with its own places`);
    assert.equal(repOf(r1.report), repOf(r0.report), `${nm} / ${sn}: the report`);
    assert.equal(JSON.stringify(r1.report.lock), JSON.stringify(L), `${nm} / ${sn}: the places given back`);
    rows.push(`${nm} / ${sn}: ${ta} ms, with its places ${tb} ms`);
  }
  for (const r of rows) console.log(`  ${r}`);
});

test('with the lock an edit moves only what it edits: random items placed by hand; a point moved (its record): its own items, its spans\' and the cable', () => {
  const S = SEEDS.square; let n = 0;
  for (const [nm, mk] of JOBS) {
    const r0 = T.build(S, mk()), L = r0.report.lock, M = r0.report.movable.filter((m) => !m.hidden && m.can && m.can.move && !['cableline', 'pole', 'site', 'guy', 'ground', 'arm', 'closure', 'loopsym', 'riserdet', 'riserlbl'].includes(m.kind));
    for (let e = 0; e < 6; e++) {
      const m = M[Math.floor(rnd() * M.length)], an = m.anchor || [m.box[0], m.box[1]], j1 = mk(), d = [(rnd() - 0.5) * 12, (rnd() - 0.5) * 12];
      const pins = { ...(j1.pins || {}), [m.id]: { ...((j1.pins || {})[m.id] || {}), at: [m.box[0] - an[0] + d[0], m.box[1] - an[1] + d[1]] } }, r1 = T.build(S, { ...j1, lock: L, pins });
      const tied = new Set([m.id, ...(m.with || [])]); for (const x of r0.report.movable) if ((x.with || []).includes(m.id)) { tied.add(x.id); (x.with || []).forEach((w) => tied.add(w)); }
      const other = diffItems(r0.text, r0.report, r1.text, r1.report).filter((id) => !tied.has(id)).filter((id) => !/^road:|^cabname:/.test(id) || r1.report.grid.sheets.length === r0.report.grid.sheets.length); // (a sheet added under an item placed off the sheets: its streets named there)
      assert.deepEqual(other, [], `${nm}: ${m.id} moved by ${d.map((v) => v.toFixed(1))}: nothing else`); n++;
    }
    for (let e = 0; e < 3; e++) {
      const j = mk(), P = j.pts.filter((p) => p.el === 'Pole'), p = P[1 + Math.floor(rnd() * (P.length - 2))], d = [(rnd() - 0.5) * 8, (rnd() - 0.5) * 8], o = [p.E, p.N];
      p.E += d[0]; p.N += d[1]; Object.assign(p, ll(p.E, p.N)); j.spans.forEach((s) => { if (s.ia === p.id) s.a = [p.E, p.N]; if (s.ib === p.id) s.b = [p.E, p.N]; });
      (j.runs || []).forEach((r) => { r.pts = r.pts.map((q) => (q[0] === o[0] && q[1] === o[1] ? [p.E, p.N] : q)); });
      const r1 = T.build(S, { ...j, lock: L }), mine = (id) => id === '-' || id.includes(`:${p.id}`) || id.split(/[:|#]/).includes(p.id) || /^cableline:/.test(id) || /^span:/.test(id) || /^cab:/.test(id);
      assert.deepEqual(diffItems(r0.text, r0.report, r1.text, r1.report).filter((id) => !mine(id)), [], `${nm}: ${p.id} moved (its record): nothing else`); n++;
    }
  }
  console.log(`  ${n} edits: each moved only what it edited`);
});

test('moves drawn on the preview\'s display list (planMove) are the display list of a fresh build with the same pins (places within 1 cm)', () => {
  const items = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(6) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const near = (a, b) => Math.abs(a - b) <= 0.01, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => near(q[0], y.subs[i].pts[j][0]) && near(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 1e-3 : 0.01)); };
  const stat = { exact: 0, made: 0, why: {} };
  for (const [nm, mk] of JOBS) for (const sn of ['square', 'kit']) {
    const S = SEEDS[sn], L = T.build(S, mk()).report.lock, pins = JSON.parse(JSON.stringify(mk().pins || {}));
    let R = T.build(S, { ...mk(), lock: L, prevEd: true }), M = R.report.movable.map((m) => ({ ...m })), pl = PDF.planList(R.text, R.report); const sheets = R.report.grid.sheets.map((x) => x.box);
    for (let s = 0; s < 14; s++) {
      const C = M.map((m, i) => [m, i]).filter(([m]) => !m.hidden && m.can && m.can.move !== false && !['cableline', 'pole', 'site'].includes(m.kind)), [m, i] = C[Math.floor(rnd() * C.length)], r = rnd() < 0.5 ? 3 : 12;
      const at = [+((m.box[0] + (rnd() - 0.5) * 2 * r - m.anchor[0]).toFixed(2)), +((m.box[1] + (rnd() - 0.5) * 2 * r - m.anchor[1]).toFixed(2))], rot = m.kind === 'details' ? +(+m.box[4] || 0).toFixed(3) : undefined;
      pins[m.id] = { ...(pins[m.id] || {}), at, ...(rot != null ? { rot } : {}) };
      const res = PDF.planMove(pl, M, [{ i, at, rot }], { sheets }), Rn = T.build(S, { ...mk(), lock: L, prevEd: true, pins: JSON.parse(JSON.stringify(pins)) }), pn = PDF.planList(Rn.text, Rn.report);
      if (res.why) { stat.made++; stat.why[`${m.kind}: ${res.why}`] = (stat.why[`${m.kind}: ${res.why}`] || 0) + 1; R = Rn; M = Rn.report.movable.map((x) => ({ ...x })); pl = pn; continue; }
      const M2 = M.map((x, j) => (res.mv[j] ? { ...x, ...res.mv[j] } : x)), A = items(res.L, M2), B = items(pn, Rn.report.movable);
      for (const id of new Set([...A.keys(), ...B.keys()])) { const a = A.get(id) || [], b = B.get(id) || []; assert.ok(a.length === b.length && a.every((x, k) => same(x, b[k])), `${nm} / ${sn}: ${m.id} (${m.kind}) moved at once: ${id} as the plan draws it`); }
      const mf = Rn.report.movable.find((x) => x.id === m.id); assert.ok(Math.hypot(mf.box[0] - M2[i].box[0], mf.box[1] - M2[i].box[1]) < 0.02, `${m.id}: its box`);
      stat.exact++; pl = res.L; M = M2;
    }
  }
  console.log(`  ${stat.exact} moves drawn at once, each the fresh plan's; ${stat.made} made behind (${Object.entries(stat.why).map(([k, v]) => `${k} ${v}`).join('; ')})`);
  assert.ok(stat.exact > stat.made * 2, 'most moves drawn at once'); // (a point dragged moves its record: the plan is made, see the spec)
});

test('the preview\'s extras (job.prevEd) leave its display list the export\'s; without job.lock nothing changes but report.lock', () => {
  const key = (pl) => JSON.stringify([Array.from(pl.pts), Array.from(pl.subs), Array.from(pl.items), Array.from(pl.own), pl.texts.map((t) => [t.s, t.f, t.c, t.m]), pl.images, pl.styles]);
  for (const [nm, mk] of JOBS) for (const [sn, S] of Object.entries(SEEDS)) {
    const a = T.build(S, mk()), b = T.build(S, { ...mk(), prevEd: true }), pa = PDF.planList(a.text, a.report), pb = PDF.planList(b.text, b.report);
    assert.equal(key(pb), key(pa), `${nm} / ${sn}: the preview's list is the export's`); assert.ok(pb.looks && Object.keys(pb.looks).length >= 3, `${nm}: the lines' looks`);
    assert.ok(!a.report.looks && !(a.report.movable || []).some((m) => m.ed || m.leads), `${nm}: an export's report as before`);
  }
});
