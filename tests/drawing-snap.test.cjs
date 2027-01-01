/* (beta 7.12, Drawing edit) the plan builder (dxftpl.js, in Node) for the owner's "Closure and loop does not follow cable orientation. Cable is where that loop
   and closure should snap in to. Loop cannot be selected and do some editing.. double check every plan element and ensure that it can be edit, delete or
   update(text, colors and etc) as user requires". Run: node --test tests/drawing-snap.test.cjs (or python3 tests/run_all.py --only drawing-snap).
   - A closure (clo:<pid>) and a loop's symbol (loopsym:<pid>) sit on the cable: report.movable gives each its path (the cable through its pole as drawn)
     and along (its place on it, metres from the pole); job.pins[id].along (or a pin's at, taken to the nearest point of the path) slides it along the
     cable, turned as the cable runs there; its label (a closure's) or length (a loop's) goes with it; a closure taken off the pole joins the cable there.
   - (stage 37, item 143) report.junctions: where the cables drawn meet at each point (two or three cables' ends; a cable's end on a cable passing; a lone
     end; a box's sides), each on the lines drawn; a closure pinned there (end: 1, or its along on its cable's path) is drawn exactly there.
   - (stage 38, item 144; the owner: "all nap box should be working the same way") every box the plan draws as a NAP on its pole's cable (each kind; a pole's
     two boxes; a NAP pin on its pole): its item on its pole, the same meeting points there as without it; pinned onto one (its at), drawn exactly there.
   Every name, number and place is made up; tests/fixtures/plan-seed-made-up-blocks.dxf is the made-up template with plain made-up symbols. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app');
const FX = path.join(__dirname, 'fixtures');
const SEED_BL = fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const { withBlocks, withText, NAP_BLOCKS } = require('./seed-blocks.cjs');

/** 12 made-up poles 36 m apart along a made-up street that turns a corner at s6 (an L), each with a photo and a number. */
function madeUpJob(over) {
  const E0 = 787300, N0 = 786100, P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** the made-up route with a proposed closure and a loop at s2 (on a straight), at the corner pole s6, and an existing closure and its loop at s8 */
function snapJob(over) {
  const j = madeUpJob(over), set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o);
  set('s2', { closure: true, closureId: 'CL-01', mloop: true, mloopM: 15 }); set('s6', { closure: true, closureId: 'CL-06', mloop: true, mloopM: 20 }); set('s8', { closure: true, closureOld: true, closureId: 'CL-08', mloop: true, mloopM: 10 });
  return j;
}
const near = (x, y, eps, msg) => assert.ok(Math.abs(x - y) <= eps, `${msg}: ${x} vs ${y}`);
const by = (M, id) => M.find((m) => m.id === id);
const angle = (a) => { let x = ((a % 360) + 360) % 360; if (x > 180) x -= 360; return x; };
const readable = (d) => { let x = ((d % 360) + 360) % 360; if (x > 90 && x <= 270) x -= 180; return x; };
function entsOf(text) {
  const R = text.split(/\r?\n/), out = new Map(); let cur = null, inE = false;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = +R[i].trim(), v = R[i + 1]; if (c === 0 && v.trim() === 'SECTION') inE = (R[i + 3] || '').trim() === 'ENTITIES'; if (!inE) continue;
    if (c === 0) { cur = v.trim() === 'ENDSEC' ? null : { type: v.trim(), g: [] }; continue; } if (!cur) continue; cur.g.push([c, v]); if (c === 5 && !cur.h) { cur.h = v.trim(); out.set(cur.h, cur); } else if (c === 8 && cur.layer == null) cur.layer = v; else if (c === 1 && cur.text == null) cur.text = v; }
  return out;
}
const g1 = (e, c) => { const q = e.g.find((x) => x[0] === c); return q ? q[1] : null; }, gAll = (e, c) => e.g.filter((x) => x[0] === c).map((x) => x[1]);
/** a path's length to its point nearest q, and how far q is from it */
const onPath = (P, q) => { let b = null, s = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], e = P[i], dx = e[0] - a[0], dy = e[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-9) continue; const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (L * L))), d = Math.hypot(a[0] + t * dx - q[0], a[1] + t * dy - q[1]); if (!b || d < b.d) b = { d, s: s + t * L, u: [dx / L, dy / L] }; s += L; } return b; };
/** a closure's point: its block's insertion, or its outline's middle */
const cloAt = (E, m) => { const es = m.handles.map((h) => E.get(h)), ins = es.find((e) => e.type === 'INSERT'); if (ins) return [+g1(ins, 10), +g1(ins, 20), +(g1(ins, 50) || 0)]; const pl = es.find((e) => e.type === 'LWPOLYLINE' && (+g1(e, 70) & 1)), X = gAll(pl, 10).map(Number), Y = gAll(pl, 20).map(Number); return [X.reduce((t, x) => t + x, 0) / X.length, Y.reduce((t, y) => t + y, 0) / Y.length, null]; };

test('a closure and a loop on the cable: their path and place; slid along it (along, or a pin\'s at), turned as the cable runs, their label and length with them', () => {
  for (const v of [{}, { labels: 'tidy' }]) {
    const r0 = T.build(SEED_BL, snapJob(v)), M0 = r0.report.movable, E0 = entsOf(r0.text);
    for (const pid of ['s2', 's6', 's8']) for (const k of ['clo', 'loopsym']) {
      const m = by(M0, `${k}:${pid}`); assert.ok(m, `${JSON.stringify(v)} ${k}:${pid}: an item`); assert.equal(m.kind, k === 'clo' ? 'closure' : 'loopsym');
      assert.ok(Array.isArray(m.path) && m.path.length >= 3 && Number.isFinite(m.along), `${k}:${pid}: its path and along`); assert.equal(m.pole, pid);
      const sp = onPath(m.path, r0.report.drawnAt[pid]); assert.ok(sp.d < 8, `${k}:${pid}: its path by its pole`);
    }
    assert.ok(by(M0, 'pole:s6').with.includes('loopsym:s6'), 'a pole carries its loop\'s symbol'); near(by(M0, 'clo:s2').along, 0, 1e-6, 'a closure on the cable at its pole: along 0');
    for (const [pins, want] of [[{ 'clo:s6': { along: -8 }, 'loopsym:s6': { along: 9 } }, { 'clo:s6': -8, 'loopsym:s6': 9 }], [{ 'clo:s6': { along: 12 }, 'loopsym:s6': { along: -10 }, 'clo:s2': { at: [-8, 5] }, 'clo:s8': { along: 6 } }, { 'clo:s6': 12, 'loopsym:s6': -10, 'clo:s8': 6 }]]) {
      const r = T.build(SEED_BL, snapJob({ ...v, pins })), M = r.report.movable, E = entsOf(r.text);
      for (const [id, a] of Object.entries(want)) {
        const m = by(M, id), m0 = by(M0, id); near(m.along, a, 1e-6, `${JSON.stringify(v)} ${id}: along`); assert.equal(m.how, 'by hand'); assert.deepEqual(m.path, m0.path, 'the same path');
        if (id.startsWith('clo:')) { const c = cloAt(E, m), o = onPath(m.path, c); assert.ok(o.d < 1e-4, `${id}: on its cable (${o.d})`); const c0 = cloAt(E0, m0), o0 = onPath(m0.path, c0); near(o.s - o0.s, a - m0.along, 1e-4, `${id}: as far along as asked`);
          if (c[2] != null) near(angle(c[2] - readable(Math.atan2(o.u[1], o.u[0]) * 180 / Math.PI)), 0, 1e-3, `${id}: turned as the cable runs there`);
          const lb = by(M, `clolbl:${id.split(':')[1]}`), lb0 = by(M0, `clolbl:${id.split(':')[1]}`); near(lb.box[0] - lb0.box[0], c[0] - c0[0], 1e-4, `${id}: its label with it (E)`); near(lb.box[1] - lb0.box[1], c[1] - c0[1], 1e-4, `${id}: its label with it (N)`); near(lb.anchor[0] - lb0.anchor[0], c[0] - c0[0], 1e-4, 'its label measured from where the closure now is (E)'); near(lb.anchor[1] - lb0.anchor[1], c[1] - c0[1], 1e-4, '(N)');
        } else { const ins = m.handles.map((h) => E.get(h)).find((e) => e.type === 'INSERT');
          const o = onPath(m.path, [m.box[0], m.box[1]]), o0 = onPath(m0.path, [m0.box[0], m0.box[1]]); near(o.d, o0.d, 0.05, `${id}: its circle as far from the cable`); assert.ok(o.d > 0.1, 'beside the cable');
          const cr = (mm, oo) => { const P = mm.path; let best = null; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((mm.box[0] - A[0]) * dx + (mm.box[1] - A[1]) * dy) / L2)), d = Math.hypot(A[0] + t * dx - mm.box[0], A[1] + t * dy - mm.box[1]); if (!best || d < best.d) best = { d, c: dx * (mm.box[1] - A[1]) - dy * (mm.box[0] - A[0]) }; } return Math.sign(best.c); };
          assert.equal(cr(m), cr(m0), `${id}: its circle on the same side of the cable`); near(angle(+(g1(ins, 50) || 0) - Math.atan2(o.u[1], o.u[0]) * 180 / Math.PI) % 180, 0, 1e-3, `${id}: its line along the cable`);
          const lt = by(M, `loop:${id.split(':')[1]}`), lt0 = by(M0, `loop:${id.split(':')[1]}`); near(lt.box[0] - lt0.box[0], m.box[0] - m0.box[0], 0.6, `${id}: its length with it (E)`); near(lt.box[1] - lt0.box[1], m.box[1] - m0.box[1], 0.6, `${id}: its length with it (N)`);
        }
      }
      // the closure taken off its pole: the cable joined there (a cable line through where it was)
      const at6 = cloAt(E0, by(M0, 'clo:s6')), cab = [...E.values()].filter((e) => e.type === 'LWPOLYLINE' && g1(e, 6) === 'DASHED');
      const dMin = Math.min(...cab.map((e) => { const X = gAll(e, 10).map(Number), Y = gAll(e, 20).map(Number); return Math.min(...X.map((x, i) => Math.hypot(x - at6[0], Y[i] - at6[1]))); })); assert.ok(dMin < 0.05, `the cable joined at the pole (${dMin})`);
      const cab0 = [...E0.values()].filter((e) => e.type === 'LWPOLYLINE' && g1(e, 6) === 'DASHED'), d0 = Math.min(...cab0.map((e) => { const X = gAll(e, 10).map(Number), Y = gAll(e, 20).map(Number); return Math.min(...X.map((x, i) => Math.hypot(x - at6[0], Y[i] - at6[1]))); })); assert.ok(d0 > 0.5, 'not slid: broken round the closure, as before');
      // the PDF's display list draws it
      assert.ok(PDF.planList(r.text, r.report).items.length > 0);
    }
    // a pin's at on the clo kinds: taken to the nearest point of the path; a pin's rot still turns it on top
    const r2 = T.build(SEED_BL, snapJob({ ...v, pins: { 'clo:s2': { at: [-8, 15] } } })), m2 = by(r2.report.movable, 'clo:s2'), c2 = cloAt(entsOf(r2.text), m2); assert.ok(onPath(m2.path, c2).d < 1e-4, 'snapped onto its cable'); near(m2.along, -8, 0.05, 'the nearest point: 8 m back along its straight cable');
  }
});

/* (stage 37, item 143; the owner: "allow the closure, if the user wants, that it will snap on the end of the cables on a pole") a closure snapped on the Drawing to
   a cable's end at its pole, or to the pole itself: job.pins[id] { at, end: 1 } puts it exactly there (anchor + at), turned as its cable runs at the nearest point,
   its label with it, the cable joined where it sat on it; the PDF draws it there */
test('a closure placed exactly at a point by its pole (a pin\'s at with end: 1, as the Drawing keeps a snap off its cable\'s path: the pole, a span\'s end, 3 m off): exactly there, turned as its cable, its label with it, the cable joined', () => {
  for (const v of [{}, { labels: 'tidy' }]) {
    const r0 = T.build(SEED_BL, snapJob(v)), M0 = r0.report.movable, E0 = entsOf(r0.text);
    for (const pid of ['s6', 's2', 's8']) {
      const m0 = by(M0, `clo:${pid}`), pole = by(M0, `pole:${pid}`), c0 = cloAt(E0, m0), lb0 = by(M0, `clolbl:${pid}`);
      const cab = by(M0, `cableline:${pid}|s${+pid.slice(1) + 1}`) || by(M0, `cableline:s${+pid.slice(1) - 1}|${pid}`), ends = [cab.path[0], cab.path[cab.path.length - 1]], cend = ends.sort((a, b) => Math.hypot(a[0] - c0[0], a[1] - c0[1]) - Math.hypot(b[0] - c0[0], b[1] - c0[1]))[0];
      for (const [what, X] of [['the pole', [pole.box[0], pole.box[1]]], ['a cable end', cend], ['off its cable, 3 m out', [c0[0] + 3, c0[1] + 3]]]) {
        const at = [X[0] - m0.anchor[0], X[1] - m0.anchor[1]], r = T.build(SEED_BL, snapJob({ ...v, pins: { [`clo:${pid}`]: { at, end: 1 } } })), M = r.report.movable, E = entsOf(r.text), m = by(M, `clo:${pid}`), c = cloAt(E, m);
        near(c[0], X[0], 1e-3, `${JSON.stringify(v)} ${pid} ${what}: E`); near(c[1], X[1], 1e-3, `${pid} ${what}: N`); assert.equal(m.how, 'by hand');
        if (c[2] != null) { // (turned as its cable runs at its nearest point; at a corner of the cable, as either side of it or half way between)
          const P = m.path, dirs = []; let dB = Infinity; for (let i = 1; i < P.length; i++) { const d = onPath([P[i - 1], P[i]], X).d; if (d < dB - 1e-6) { dB = d; dirs.length = 0; } if (Math.abs(d - dB) <= 1e-6) dirs.push(Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]) * 180 / Math.PI); }
          if (dirs.length === 2) dirs.push((dirs[0] + dirs[1]) / 2); assert.ok(dirs.some((a) => Math.abs(angle(c[2] - readable(a))) < 1e-3), `${pid} ${what}: turned as its cable runs by it (${c[2]} vs ${dirs})`); }
        const lb = by(M, `clolbl:${pid}`); if (lb && lb0) { near(lb.box[0] - lb0.box[0], c[0] - c0[0], 1e-3, `${pid} ${what}: its label with it (E)`); near(lb.box[1] - lb0.box[1], c[1] - c0[1], 1e-3, `${pid} ${what}: its label with it (N)`); }
        assert.ok(PDF.planList(r.text, r.report).items.length > 0, 'the PDF draws it');
      }
    }
    // s6's closure sat on the cable at its pole: taken onto the pole, the cable joined there
    const m6 = by(M0, 'clo:s6'), p6 = by(M0, 'pole:s6'), r = T.build(SEED_BL, snapJob({ ...v, pins: { 'clo:s6': { at: [p6.box[0] - m6.anchor[0], p6.box[1] - m6.anchor[1]], end: 1 } } })), at6 = cloAt(E0, m6);
    const cab = [...entsOf(r.text).values()].filter((e) => e.type === 'LWPOLYLINE' && g1(e, 6) === 'DASHED'), dMin = Math.min(...cab.map((e) => { const X = gAll(e, 10).map(Number), Y = gAll(e, 20).map(Number); return Math.min(...X.map((x, i) => Math.hypot(x - at6[0], Y[i] - at6[1]))); }));
    assert.ok(dMin < 0.05, `${JSON.stringify(v)}: the cable joined where it sat (${dMin})`);
  }
});

/** (stage 37, item 143) made-up cables that meet: RUN 1 s1 → s5 along a street; RUN 2 branches off at s3 (north, to b2), RUN 3 and RUN 4 start at s5 (north to
 *  c1, south to d1), so three cables' ends meet at s5 and RUN 2's end meets RUN 1 passing at s3. lanes: RUN 2 runs beside RUN 1 from s1 instead (two lanes) on
 *  to s4, RUN 1 ending at s3 and RUN 3 starting there to s4 in its lane: their ends meet at s3, beside RUN 2 passing. */
function jxJob(o) {
  o = o || {}; const E0 = 787300, N0 = 786100, P = { s1: [E0, N0], s2: [E0 + 36, N0], s3: [E0 + 72, N0], s4: [E0 + 108, N0], s5: [E0 + 144, N0], b1: [E0 + 72, N0 + 36], b2: [E0 + 72, N0 + 72], c1: [E0 + 144, N0 + 36], d1: [E0 + 144, N0 - 36] };
  const pts = Object.entries(P).map(([id, [E, N]], i) => ({ id, poleId: `CC-${9101 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400, ...((o.set || {})[id] || {}) }));
  const sp = (a, b) => ({ ia: a, ib: b, a: P[a], b: P[b], len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] }), st = (a, b, k, n) => ({ a: a < b ? a : b, b: a < b ? b : a, k: k || 0, n: n || 1 });
  const fib = (n, path, S) => ({ n, cab: 'F12', ex: false, path, steps: S || path.slice(1).map((b, i) => st(path[i], b)) });
  const fibs = o.lanes ? [fib(1, ['s1', 's2', 's3'], [st('s1', 's2', 0, 2), st('s2', 's3', 0, 2)]), fib(2, ['s1', 's2', 's3', 's4'], [st('s1', 's2', 1, 2), st('s2', 's3', 1, 2), st('s3', 's4', 1, 2)]), fib(3, ['s3', 's4'], [st('s3', 's4', 0, 2)])]
    : [fib(1, ['s1', 's2', 's3', 's4', 's5']), fib(2, ['s3', 'b1', 'b2']), fib(3, ['s5', 'c1']), ...(o.two ? [] : [fib(4, ['s5', 'd1'])])];
  const used = new Set(fibs.flatMap((f) => f.steps.map((x) => `${x.a}|${x.b}`))), spans = [['s1', 's2'], ['s2', 's3'], ['s3', 's4'], ['s4', 's5'], ['s3', 'b1'], ['b1', 'b2'], ['s5', 'c1'], ['s5', 'd1']].filter(([a, b]) => used.has(`${a}|${b}`) || used.has(`${b}|${a}`)).map(([a, b]) => sp(a, b));
  const ids = new Set(spans.flatMap((x) => [x.ia, x.ib]));
  return { pts: pts.filter((p) => ids.has(p.id)), spans, fibs, runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: Object.values(P) }], cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...(o.job || {}) };
}
/** the cable lines drawn (the aerial cable's dashed polylines): each one's points */
const LANE = 2.6; // (the plan's lanes' gap at this scale)
const cableLines = (text) => [...entsOf(text).values()].filter((e) => e.type === 'LWPOLYLINE' && g1(e, 6) === 'DASHED').map((e) => { const X = gAll(e, 10).map(Number), Y = gAll(e, 20).map(Number); return X.map((x, i) => [x, Y[i]]); });
test('where the cables meet (report.junctions): two or three cables\' ends at a pole, a cable\'s end on a cable passing, a lone end, a box\'s sides; a closure snapped there drawn exactly there', () => {
  for (const v of [{}, { labels: 'tidy' }]) {
    const at = (r, id) => r.report.junctions[id] || [], kinds = (r, id) => at(r, id).map((x) => x.kind).sort().join(',');
    const ends = (L, q) => L.filter((l) => [l[0], l[l.length - 1]].some((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.05)).length, passes = (L, q) => L.filter((l) => { const d = onPath(l, q); return d && d.d < 0.05 && [l[0], l[l.length - 1]].every((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) > 1); }).length;
    // three cables' ends at s5 (two without RUN 4); RUN 2's end on RUN 1 at s3; RUN 2's, 3's and 4's lone ends; s2, s4 and b1 only passed
    for (const two of [false, true]) {
      const r = T.build(SEED_BL, jxJob({ two, job: v })), L = cableLines(r.text), J5 = at(r, 's5'), J3 = at(r, 's3');
      assert.equal(kinds(r, 's5'), 'ends', `${JSON.stringify(v)} two ${two}: s5 where the cables' ends meet (${JSON.stringify(J5)})`); assert.equal(J5[0].n, two ? 2 : 3);
      assert.ok(ends(L, J5[0].q) >= (two ? 2 : 3), `s5: ${two ? 2 : 3} cable lines drawn end there (${ends(L, J5[0].q)})`);
      assert.equal(kinds(r, 's3'), 'tee', `s3: RUN 2's end on RUN 1 (${JSON.stringify(J3)})`); assert.ok(ends(L, J3[0].q) >= 1 && passes(L, J3[0].q) >= 1, 's3: a line drawn ends there, on a line drawn passing it');
      for (const id of ['b2', 'c1', ...(two ? [] : ['d1']), 's1']) { assert.equal(kinds(r, id), 'end', `${id}: a cable's lone end`); assert.ok(ends(L, at(r, id)[0].q) >= 1, `${id}: a line drawn ends there`); }
      for (const id of ['s2', 's4', 'b1']) assert.equal(at(r, id).length, 0, `${id}: cables only pass it`);
    }
    // in lanes: RUN 1's end and RUN 3's start at s3 (where they meet) and on RUN 2 passing beside them (a lane over); RUN 1's and 2's starts at s1, RUN 2's and 3's ends at s4
    const rl = T.build(SEED_BL, jxJob({ lanes: true, job: v })), Ll = cableLines(rl.text), J3 = at(rl, 's3');
    for (const id of ['s1', 's4']) { assert.equal(kinds(rl, id), 'ends', `lanes: ${id}`); assert.equal(at(rl, id)[0].n, 2); }
    assert.equal(kinds(rl, 's3'), 'ends,tee', `lanes: s3 (${JSON.stringify(J3)})`); const tee = J3.find((x) => x.kind === 'tee'), me = J3.find((x) => x.kind === 'ends');
    assert.ok(ends(Ll, me.q) >= 2, `lanes: s3, RUN 1's and 3's lines drawn end there (${JSON.stringify(me)})`); assert.ok(passes(Ll, tee.q) >= 1, `lanes: s3's tee on RUN 2's line as drawn (${JSON.stringify(tee)})`);
    near(Math.hypot(tee.q[0] - me.q[0], tee.q[1] - me.q[1]), LANE, 0.05, 'a lane over');
    // a closure at s3 snapped onto that tee, and onto where the ends meet: exactly there
    const rc0 = T.build(SEED_BL, jxJob({ lanes: true, set: { s3: { closure: true, closureId: 'CL-03' } }, job: v })), m0 = by(rc0.report.movable, 'clo:s3');
    assert.equal(kinds(rc0, 's3'), 'ends,tee', 'with the closure on the cable there: the same meeting points (as drawn without it)');
    for (const x of at(rc0, 's3')) { const r = T.build(SEED_BL, jxJob({ lanes: true, set: { s3: { closure: true, closureId: 'CL-03' } }, job: { ...v, pins: { 'clo:s3': { at: [x.q[0] - m0.anchor[0], x.q[1] - m0.anchor[1]], end: 1 } } } })), c = cloAt(entsOf(r.text), by(r.report.movable, 'clo:s3'));
      near(c[0], x.q[0], 1e-3, `closure onto ${x.kind}: E`); near(c[1], x.q[1], 1e-3, `closure onto ${x.kind}: N`); }
    // a handhole at s3 with its closure (drawn beside it): where each cable meets the box's side; the closure snapped onto one, along its cable
    const set = { s3: { el: 'Handhole', poleId: 'HH-9001', boxClo: 'New' } }, rb = T.build(SEED_BL, jxJob({ set, job: v })), Lb = cableLines(rb.text), Jb = at(rb, 's3'), mb = by(rb.report.movable, 'clo:s3');
    assert.ok(Jb.length >= 2 && Jb.every((x) => x.kind === 'box'), `the box: its sides (${JSON.stringify(Jb)})`); for (const x of Jb) assert.ok(ends(Lb, x.q) >= 1, `a line drawn ends at the box's side ${x.q}`);
    for (const x of Jb) { const n = onPath(mb.path, x.q), pin = n.d < 0.02 ? { along: +(n.s - onPath(mb.path, [mb.box[0], mb.box[1]]).s + (+mb.along || 0)).toFixed(2) } : { at: [x.q[0] - mb.anchor[0], x.q[1] - mb.anchor[1]], end: 1 }; // (as the Drawing keeps it: on its cable's path, its along; else there)
      const rb2 = T.build(SEED_BL, jxJob({ set, job: { ...v, pins: { 'clo:s3': pin } } })), cb = cloAt(entsOf(rb2.text), by(rb2.report.movable, 'clo:s3'));
      near(cb[0], x.q[0], 0.01, `the box's closure onto its cable at the box's side ${x.q}: E`); near(cb[1], x.q[1], 0.01, 'N'); }
  }
});

/** (stage 38, item 144) every kind of box the plan draws as a NAP on its pole's cable (dxftpl.js, NAPK), a pole's two boxes, a NAP pin on its pole */
const NAPS = [['a NAP (no kind)', { napType: '' }], ['NAP 1x8', { napType: 'NAP 1x8' }], ['an existing NAP 1x8', { napType: 'NAP 1x8', napOld: true }], ['NAP 1x16', { napType: 'NAP 1x16' }],
  ['Dummy NAP', { napType: 'Dummy NAP' }], ['NAP changed to 1:16', { napType: 'NAP changed to 1:16' }], ['Double NAP', { napType: 'Double NAP' }], ['LCP 1x4', { napType: 'LCP 1x4' }],
  ['LCP 1x8', { napType: 'LCP 1x8' }], ['LCP 1x16', { napType: 'LCP 1x16' }], ['an existing LCP 1x16', { napType: 'LCP 1x16', napOld: true }], // ((stage 39, item 148)
  ['Double LCP 2x1:8', { napType: 'Double LCP 2x1:8' }], ['two boxes, a NAP 1x16 and an LCP 1x4', { napType: 'NAP 1x16', nap2: true, nap2Id: 'LCP-9002', nap2Type: 'LCP 1x4' }], ['a NAP pin', null]];
test('every NAP box on its pole (each kind, a pole\'s two boxes, a NAP pin on its pole): its item on its pole; where the cables meet there as without it; pinned onto each meeting point, drawn exactly there, its ID with it', () => {
  const SEED_N = withBlocks(SEED_BL, 'proposed NAP', NAP_BLOCKS), byIds = (M, pid) => M.filter((m) => m.id === `idt:${pid}` || m.id.startsWith(`idt:${pid}:`));
  /** the made-up cables (three ends meet at s5; a branch's end on a cable passing at s3) with the NAP o at pid (null: a NAP pin of its own 2 m off it), pinned (pins) */
  const napJob = (pid, o, v, pins) => { const j = jxJob({ set: o ? { [pid]: { nap: true, napId: `NAP-${pid}`, ...o } } : {}, job: { ...v, ...(pins ? { pins } : {}) } }), p = j.pts.find((x) => x.id === pid);
    if (!o) j.pts.push({ id: `n${pid}`, poleId: `NAP-${pid}`, el: 'NAP', status: 'Proposed', napType: 'NAP 1x8', E: p.E + 2, N: p.N + 1, lat: p.lat, lon: p.lon }); return j; };
  for (const v of [{}, { labels: 'tidy' }]) {
    const J0 = T.build(SEED_N, jxJob({ job: v })).report.junctions;
    for (const [what, o] of NAPS) for (const pid of ['s5', 's3']) {
      const r = T.build(SEED_N, napJob(pid, o, v)), M = r.report.movable, m = by(M, `nap:${pid}`), ids = byIds(M, pid), tag = `${JSON.stringify(v)} ${what} at ${pid}`;
      assert.ok(m && m.kind === 'nap' && m.handles.length > 0, `${tag}: drawn, an item`); assert.equal(m.pole, pid, `${tag}: on its pole`);
      assert.equal(ids.length, o && o.nap2 ? 2 : 1, `${tag}: its ID (each box's)`); for (const x of ids) assert.ok(m.with.includes(x.id), `${tag}: ${x.id} with it`);
      const J = r.report.junctions[pid] || []; assert.deepEqual(J.map((x) => `${x.kind}${x.n || ''}`), J0[pid].map((x) => `${x.kind}${x.n || ''}`), `${tag}: where the cables meet, as without it`); assert.ok(J.length >= 1);
      J.forEach((x, i) => assert.ok(Math.hypot(x.q[0] - J0[pid][i].q[0], x.q[1] - J0[pid][i].q[1]) < 1.5, `${tag}: ${x.kind} where its cables are drawn, by where they meet without it (${x.q} vs ${J0[pid][i].q})`)); // (a pole's two boxes take more of the cable: drawn a little nearer its pole)
      for (const [k, X] of J.flatMap((x) => [[x.kind, x.q], [`5 m off ${x.kind}`, [x.q[0] + 5, x.q[1] + 4]]])) { // (onto it; and placed away from it, as the Drawing keeps either: its pin's at)
        const rp = T.build(SEED_N, napJob(pid, o, v, { [`nap:${pid}`]: { at: [X[0] - m.anchor[0], X[1] - m.anchor[1]] } })), M1 = rp.report.movable, m1 = by(M1, `nap:${pid}`);
        assert.equal(m1.how, 'by hand'); near(m1.box[0], X[0], 1e-3, `${tag} onto ${k}: E`); near(m1.box[1], X[1], 1e-3, `${tag} onto ${k}: N`);
        for (const i0 of ids) { const i1 = by(M1, i0.id); near(i1.box[0] - i0.box[0], m1.box[0] - m.box[0], 1e-3, `${tag}: ${i0.id} with it (E)`); near(i1.box[1] - i0.box[1], m1.box[1] - m.box[1], 1e-3, `${tag}: ${i0.id} with it (N)`); }
        assert.ok(PDF.planList(rp.text, rp.report).items.length > 0, 'the PDF draws it');
      }
    }
  }
});

/** (stage 39, item 148; the owner: "i cannot see 1:8 or 1:16") the made-up template with an LCP's model (the made-up NAP's, its NAP written L4, as the company's
 *  LCP writes its 1:4 splitter), new and existing */
const lcpSeed = () => { let s = withBlocks(withBlocks(SEED_BL, 'proposed NAP', ['proposed LCP', '1_16NAP']), 'existing NAP', ['existing LCP']); s = withText(s, 'proposed LCP', 'NAP', 'L4'); return withText(s, 'existing LCP', 'NAP', 'L4'); };
/** the made-up route with an LCP of each kind: s2 1:4, s3 1:8, s4 1:16 (two boxes: a NAP 1x16 and an LCP 1x8 on s5), an existing LCP 1x8 at s8, an LCP 1x16 pin by s10 */
function lcpJob(over, kinds) {
  const j = madeUpJob(over), set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o), K = kinds || ['LCP 1x4', 'LCP 1x8', 'LCP 1x16'];
  K.forEach((t, i) => set(`s${i + 2}`, { nap: true, napId: `LCP-${i + 2}`, napType: t }));
  if (!kinds) { set('s5', { nap: true, napId: 'NAP-5', napType: 'NAP 1x16', nap2: true, nap2Id: 'LCP-5', nap2Type: 'LCP 1x8' }); set('s8', { nap: true, napId: 'LCP-8', napType: 'LCP 1x8', napOld: true });
    const p = j.pts.find((x) => x.id === 's10'); j.pts.push({ id: 'l10', poleId: 'LCP-10', el: 'NAP', status: 'Proposed', napType: 'LCP 1x16', E: p.E + 2, N: p.N + 1, lat: p.lat, lon: p.lon }); }
  return j;
}
/** a block's entities in the DXF text: [type, text, width factor] */
function blockTexts(text, name) {
  const R = text.split(/\r?\n/), out = []; let inB = false, cur = null;
  for (let i = 0; i + 1 < R.length; i += 2) { const c = R[i].trim(), v = R[i + 1].trim();
    if (c === '0') { if (cur) out.push(cur); cur = null; if (v === 'BLOCK') inB = null; else if (v === 'ENDBLK') inB = false; else if (inB) cur = [v, null, 1]; continue; }
    if (inB === null && c === '2') inB = v === name; else if (cur && c === '1' && cur[1] == null) cur[1] = v; else if (cur && c === '41') cur[2] = +v; }
  return out;
}
test('(stage 39, item 148) an LCP 1x8 and 1x16: the LCP\'s model with L8 or L16 in place of L4 (new and existing, a second box, a pin on its pole); the LCP 1x4 as before; a template\'s own block of that name used', () => {
  const SEED_L = lcpSeed();
  for (const v of [{}, { labels: 'tidy' }]) {
    const r = T.build(SEED_L, lcpJob(v)), M = r.report.movable, tag = JSON.stringify(v);
    const insOf = (pid) => { const m = by(M, `nap:${pid}`); assert.ok(m, `${tag}: nap:${pid} drawn`); return m.handles.map((h) => entsOf(r.text).get(h)).filter((e) => e.type === 'INSERT').map((e) => g1(e, 2).trim()); };
    // ((stage 40, item 157) each box drawn from its block's copy, G-ESAA <block> (its lines thick), its texts its label, napt:<pid>[:n])
    const G = (L) => L.map((b) => `G-ESAA ${b}`), lab = (id) => { const m = by(M, id); assert.ok(m, `${tag}: ${id} its label`); return m.handles.map((h) => entsOf(r.text).get(h)).filter((e) => e.type === 'TEXT').map((e) => e.text); };
    assert.deepEqual(insOf('s2'), G(['proposed LCP']), `${tag}: the LCP 1x4 as before`); assert.deepEqual(insOf('s3'), G(['proposed LCP 1x8'])); assert.deepEqual(insOf('s4'), G(['proposed LCP 1x16']));
    assert.deepEqual(insOf('s5'), G(['1_16NAP', 'proposed LCP 1x8']), `${tag}: a pole's second box, an LCP 1x8`);
    assert.deepEqual(insOf('s8'), G(['existing LCP 1x8']), `${tag}: an existing one`); assert.deepEqual(insOf('s10'), G(['proposed LCP 1x16']), `${tag}: an LCP 1x16 pin, on its pole`);
    assert.deepEqual(lab('napt:s2'), ['L4']); assert.deepEqual(lab('napt:s3'), ['L8']); assert.deepEqual(lab('napt:s4'), ['L16']); assert.deepEqual(lab('napt:s5:2'), ['L8']); assert.deepEqual(lab('napt:s8'), ['L8']); assert.deepEqual(lab('napt:s10'), ['L16']);
    for (const b of ['proposed LCP', 'proposed LCP 1x8', 'proposed LCP 1x16']) assert.ok(!blockTexts(r.text, `G-ESAA ${b}`).some((x) => x[0] === 'TEXT'), `${tag}: ${b}'s copy: no text in it`);
    const tx = (b) => blockTexts(r.text, b).filter((x) => x[0] === 'TEXT');
    assert.deepEqual(tx('proposed LCP').map((x) => x[1]), ['L4']); assert.deepEqual(tx('proposed LCP 1x8').map((x) => x[1]), ['L8']); assert.deepEqual(tx('existing LCP 1x8').map((x) => x[1]), ['L8']);
    assert.deepEqual(tx('proposed LCP 1x16').map((x) => x[1]), ['L16']); assert.ok(tx('proposed LCP 1x16')[0][2] < tx('proposed LCP')[0][2], 'L16 a little narrower');
    assert.equal(blockTexts(r.text, 'proposed LCP 1x8').length, blockTexts(r.text, 'proposed LCP').length, 'the LCP\'s model, all of it');
    for (const [pid, id] of [['s3', 'LCP-3'], ['s4', 'LCP-4'], ['s10', 'LCP-10']]) assert.ok(M.some((m) => m.id === `idt:${pid}` && entsOf(r.text).get(m.handles[0]).text === id), `${tag}: ${id} below it`);
    const pl = PDF.planList(r.text, r.report), said = pl.texts.map((t) => t.s); for (const x of ['L4', 'L8', 'L16']) assert.ok(said.includes(x), `${tag}: the PDF writes ${x}`);
    assert.equal(said.filter((x) => x === 'L8').length, 3, `${tag}: L8 on s3, s5's second box, s8`); assert.equal(said.filter((x) => x === 'L16').length, 2, `${tag}: L16 on s4 and the pin's pole s10`);
  }
  // an old project's LCP 1x4 only: no new block, the same plan as built from the template as it is
  const r4 = T.build(SEED_L, lcpJob({}, ['LCP 1x4'])); assert.ok(!/proposed LCP 1x|existing LCP 1x/.test(r4.text), 'no LCP 1x8 or 1x16 block made');
  // a template with its own LCP 1:8 block: used as it is (its texts its own)
  const SEED_O = withBlocks(SEED_L, 'proposed NAP', ['proposed LCP 1x8']), r8 = T.build(SEED_O, lcpJob({}, ['LCP 1x8']));
  assert.deepEqual(blockTexts(r8.text, 'proposed LCP 1x8').filter((x) => x[0] === 'TEXT').map((x) => x[1]), ['NAP'], 'the template\'s own block');
  assert.deepEqual(by(r8.report.movable, 'napt:s2').handles.map((h) => entsOf(r8.text).get(h).text), ['NAP'], 'its text its label ((stage 40))');
  // a template whose LCP writes no L4: its model as it is
  const r0 = T.build(withBlocks(SEED_BL, 'proposed NAP', ['proposed LCP']), lcpJob({}, ['LCP 1x16'])), M0 = r0.report.movable;
  assert.deepEqual(by(M0, 'nap:s2').handles.map((h) => entsOf(r0.text).get(h)).filter((e) => e.type === 'INSERT').map((e) => g1(e, 2).trim()), ['G-ESAA proposed LCP']);
});

/** (stage 39, item 150) a made-up 144C conventional aerial cable through s1 … s6 (40 m spans), a maintenance loop at s3; o: an LCP 1x4 pin by s3 ('pin'), the
 *  pole's own LCP ('own', its type t), a closure pin ('clo'); over: the job's other fields */
function lcpDelJob(o, over, t) {
  const E0 = 787300, N0 = 786100, P = []; for (let i = 0; i < 6; i++) P.push([E0 + i * 40, N0]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9201 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 }));
  Object.assign(pts[2], { mloop: true, mloopM: 20 }, o === 'own' ? { nap: true, napId: 'LCP-9203', napType: t || 'LCP 1x4' } : {});
  if (o === 'pin') pts.push({ id: 'l3', poleId: 'LCP-9203', el: 'NAP', status: 'Proposed', napType: 'LCP 1x4', E: P[2][0] + 2, N: P[2][1] + 1, lat: pts[2].lat, lon: pts[2].lon });
  if (o === 'clo') pts.push({ id: 'c3', poleId: 'CL-9203', el: 'Closure', status: 'Proposed', E: P[2][0] + 2, N: P[2][1] + 1, lat: pts[2].lat, lon: pts[2].lon });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 40, lenW: 40, cable: 'CA144', runLbls: ['PROPOSED 144C CONV AE'] })), runs: [{ cable: 'CA144', label: 'PROPOSED 144C CONV FOC AE', pts: P }],
    cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** the parts of the cable from s2 through s3 to s4 (its lines' points, as drawn: report.movable's cableline paths) no line of the cable's layer covers, in metres */
function cableGaps(r) {
  const M = r.report.movable, a = by(M, 'cableline:s2|s3').path[0], b = by(M, 'cableline:s3|s4').path.slice(-1)[0], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], iv = [];
  for (const e of entsOf(r.text).values()) { if (!/foc aerial/i.test(e.layer || '') || !['LWPOLYLINE', 'LINE'].includes(e.type)) continue;
    const X = e.type === 'LINE' ? [+g1(e, 10), +g1(e, 11)] : gAll(e, 10).map(Number), Y = e.type === 'LINE' ? [+g1(e, 20), +g1(e, 21)] : gAll(e, 20).map(Number);
    for (let i = 1; i < X.length; i++) { const pr = (x, y) => [(x - a[0]) * u[0] + (y - a[1]) * u[1], Math.abs(-(x - a[0]) * u[1] + (y - a[1]) * u[0])], P0 = pr(X[i - 1], Y[i - 1]), P1 = pr(X[i], Y[i]); if (P0[1] < 1 && P1[1] < 1) iv.push([Math.min(P0[0], P1[0]), Math.max(P0[0], P1[0])]); } }
  iv.sort((x, y) => x[0] - y[0]); const G = []; let at = 0; for (const [s0, e0] of iv) { if (s0 > at + 0.05) G.push([at, s0]); at = Math.max(at, e0); } if (at < L - 0.05) G.push([at, L]); return G;
}
test('(stage 39, item 150) an LCP pin on its pole deleted: the cable whole through the pole and the loop as before it was added (a box pinned by hand, the layout kept); its Delete deletes the pin; left off the plan, no box, no ID, no gap; a pole\'s own LCP off or changed', () => {
  const SEED_L = lcpSeed();
  for (const v of [{}, { labels: 'tidy' }]) {
    const tag = JSON.stringify(v), r0 = T.build(SEED_L, lcpDelJob(null, v)), r1 = T.build(SEED_L, lcpDelJob('pin', v)), M1 = r1.report.movable, lo0 = by(r0.report.movable, 'loopsym:s3');
    assert.deepEqual(cableGaps(r0), [], `${tag}: the cable whole through s3 without the LCP`); assert.ok(lo0, 'its loop');
    const g1x = cableGaps(r1); assert.equal(g1x.length, 1, `${tag}: with the LCP, the cable meets its two sides`); assert.ok(g1x[0][1] - g1x[0][0] > 5);
    assert.deepEqual(by(M1, 'nap:s3').del, { how: 'field', point: 's3', field: 'nap', off: false, also: { napId: '', nap2: false, nap2Id: '' }, pins: ['l3'] }, `${tag}: its Delete: the pin's record (pins)`);
    // deleted (its record gone): as before it was added, also with its box pinned by hand (snapped) and the layout kept from the plan with it
    for (const [what, over] of [['deleted', {}], ['pinned by hand first', { pins: { 'nap:s3': { at: [4, 0] }, 'idt:s3': { at: [4, -3] } } }], ['the layout kept', { lock: r1.report.lock }]]) {
      const r = T.build(SEED_L, lcpDelJob(null, { ...v, ...over })), M = r.report.movable, lo = by(M, 'loopsym:s3');
      assert.deepEqual(cableGaps(r), [], `${tag} ${what}: the cable whole through s3`); assert.ok(!by(M, 'nap:s3') && !by(M, 'idt:s3'), `${tag} ${what}: no box, no ID`);
      assert.ok(lo && lo.box.every((x, i) => Math.abs(x - lo0.box[i]) < 1e-6), `${tag} ${what}: the loop where it was before the LCP (${lo && lo.box} vs ${lo0.box})`);
      assert.ok(PDF.planList(r.text, r.report).items.length > 0, 'the PDF draws it');
    }
    // left off the plan (the Drawing's Delete before: a second Delete hid the box, its ID and the cable's gap left behind): the box's item hidden (so
    // Show brings it back), no ID, no gap, the loop as before it; the Drawing's preview (hideKeep) keeps the box drawn, faded, still off the cable
    for (const keep of [false, true]) {
      const rh = T.build(SEED_L, lcpDelJob('pin', { ...v, hide: ['nap:s3'], ...(keep ? { hideKeep: true } : {}) })), Mh = rh.report.movable, loh = by(Mh, 'loopsym:s3'), nh = by(Mh, 'nap:s3'), w = `${tag} hidden${keep ? ' (hideKeep)' : ''}`;
      assert.deepEqual(cableGaps(rh), [], `${w}: the cable whole`); assert.ok(nh && nh.hidden && (keep ? nh.handles.length > 0 : nh.handles.length === 0), `${w}: the box's item hidden ${JSON.stringify(nh && { hidden: nh.hidden, n: nh.handles.length })}`);
      assert.ok(!by(Mh, 'idt:s3'), `${w}: no ID`); assert.ok(!rh.text.includes('\nLCP-9203\n'), `${w}: its ID not written`);
      const lcpIns = [...entsOf(rh.text).values()].filter((e) => e.type === 'INSERT' && /LCP/.test(g1(e, 2))).length; assert.equal(lcpIns, keep ? 1 : 0, `${w}: its block ${keep ? 'kept (faded)' : 'left out'}`);
      assert.ok(loh.box.every((x, i) => Math.abs(x - lo0.box[i]) < 1e-6), `${w}: the loop as before`);
    }
    // a pole's own LCP: off (its NAP answer No), its type changed
    assert.equal(cableGaps(T.build(SEED_L, lcpDelJob('own', v))).length, 1); assert.deepEqual(cableGaps(T.build(SEED_L, lcpDelJob('own', v, 'NAP 1x16'))).length, SEED_L.includes('\n1_16NAP\n') ? 1 : 0, `${tag}: changed`);
    const r8 = T.build(SEED_L, lcpDelJob('own', v, 'LCP 1x8')), i8 = by(r8.report.movable, 'nap:s3'); assert.equal(cableGaps(r8).length, 1, `${tag}: an LCP 1x8 on the cable`); assert.equal(i8.del.pins, undefined, 'its own: no pins');
    // a closure pin on its pole: its Delete deletes the pin too
    assert.deepEqual(by(T.build(SEED_L, lcpDelJob('clo', v)).report.movable, 'clo:s3').del.pins, ['c3']);
  }
});

/** the route with every kind of thing the plan can draw: clamp tags with a callout, a pull-off and a cross-over with their messenger arms (with and
 *  without the FOC), the cable's name along its run (no cable labels) */
function fullJob(over) {
  const j = snapJob({ clampStyle: { place: 'callout' }, cabLabels: false, ...over }), E0 = 787300, N0 = 786100, ll = (E, N) => ({ lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 });
  j.pts.push({ id: 'j1', poleId: 'PO-1', el: 'Pull-off', status: 'Proposed', E: E0 + 90, N: N0 - 40, att: ['s3', 's4'], ...ll(E0 + 90, N0 - 40) });
  j.spans.push({ ia: 'j1', ib: 's3', a: [E0 + 90, N0 - 40], b: [E0 + 72, N0], len: 44, lenW: 44, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.pts.push({ id: 'x1', poleId: 'CO-1', el: 'Cross-over', status: 'Proposed', E: E0 + 150, N: N0 + 40, att: ['s5', 's6'], ...ll(E0 + 150, N0 + 40) });
  j.pts.unshift({ id: 't1', poleId: 'DEMO-TWR', el: 'Site', status: 'Existing', siteName: 'DEMOSITE MIN9001', plaId: 'PLA-9001', E: E0 - 60, N: N0 + 30, ...ll(E0 - 60, N0 + 30) }); // (a tower, its name and PLA ID its block's attributes)
  j.spans.unshift({ ia: 't1', ib: 's1', a: [E0 - 60, N0 + 30], b: [E0, N0], len: 67, lenW: 67, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] }); j.runs[0].pts = [[E0 - 60, N0 + 30], ...j.runs[0].pts];
  return j;
}
/** the model space's entities no item has (in its handles or, a span's cable, its lines), but the grid's: [type | layer | text] */
function leftover(out) {
  const E = [...entsOf(out.text).values()], own = new Set(out.report.movable.flatMap((m) => [...m.handles, ...(m.lines || [])])), grid = new Set(out.report.grid.ents || []), ow = new Map();
  for (const e of E) { const o2 = (g1(e, 330) || '').trim(); ow.set(o2, (ow.get(o2) || 0) + 1); } const modelH = [...ow.entries()].sort((a, b) => b[1] - a[1])[0][0];
  return E.filter((e) => !own.has(e.h) && !grid.has(e.h) && (g1(e, 330) || '').trim() === modelH && (g1(e, 67) || '0').trim() !== '1').map((e) => `${e.type}|${e.layer}|${e.text || ''}`);
}

test('every element of the plan selectable: the loop\'s symbol, clamp tags, messenger arms and their EXTENDED MESSENGER, the cable\'s name, each span\'s cable; nothing left but roads and the vicinity map', () => {
  for (const v of [{}, { labels: 'tidy' }]) {
    const r = T.build(SEED_BL, fullJob(v)), M = r.report.movable, E = entsOf(r.text), kinds = new Set(M.map((m) => m.kind));
    for (const k of ['loopsym', 'messenger', 'msgtext', 'cablename', 'cableline', ...(v.labels ? [] : ['clamp'])]) assert.ok(kinds.has(k), `${JSON.stringify(v)}: a ${k}`);
    for (const id of ['loopsym:s2', 'msg:j1:s3', 'msg:j1:s4', 'msgtext:j1:s4', 'cableline:s1|s2', 'cableline:j1|s3', ...(v.labels ? [] : ['clamp:s3'])]) assert.ok(by(M, id), `${JSON.stringify(v)}: ${id}`);
    assert.ok(M.some((m) => /^cabname:.+#1$/.test(m.id)), 'the cable\'s name along its run');
    const seen = new Map(); for (const m of M) for (const h of m.handles) { assert.ok(!seen.has(h), `${h}: ${m.id} and ${seen.get(h)}`); seen.set(h, m.id); } // (each entity one item's only)
    for (const sp of r.report.movable.filter((m) => m.kind === 'cableline')) { assert.ok(sp.handles.length + sp.lines.length > 0, `${sp.id}: drawn`); assert.deepEqual(sp.can, { move: false, rotate: false, scale: false, text: false, color: true, lw: true }); assert.ok(sp.path.length >= 2); }
    assert.equal(M.filter((m) => m.kind === 'cableline').length, fullJob(v).spans.length, 'one for each span');
    if (!v.labels) { const c = by(M, 'clamp:s3'), es = c.handles.map((h) => E.get(h)); assert.ok(es.some((e) => e.type === 'TEXT' && e.text === '8-10') && es.filter((e) => e.type === 'LWPOLYLINE').length === 2, 'the tag: its text, box and callout line'); assert.equal(c.pole, 's3'); assert.ok(by(M, 'pole:s3').with.includes('clamp:s3')); }
    assert.equal(E.get(by(M, 'msgtext:j1:s4').handles[0]).text, 'EXTENDED MESSENGER');
    // what no item has: the roads (and their source's line), the vicinity map's own
    const left = leftover(r).filter((x) => !/^(LWPOLYLINE\|(0|ROAD PAVEMENT)\||TEXT\|0\|ROADS: )/.test(x) && !/VICINITY/.test(x)); assert.deepEqual(left, [], `${JSON.stringify(v)}: owned by no item`);
  }
  // a span's cable in its own colour and line weight: its run's line cut at its poles, the rest as it was
  for (const v of [{}, { labels: 'tidy' }]) {
    const r0 = T.build(SEED_BL, fullJob(v)), r = T.build(SEED_BL, fullJob({ ...v, style: { 'cableline:s4|s5': { color: 3, lw: 100 } }, styleKind: { messenger: { color: 4, lw: 35 } } })), M = r.report.movable, E = entsOf(r.text);
    const m0 = by(r0.report.movable, 'cableline:s4|s5'), m = by(M, 'cableline:s4|s5'); assert.ok(m0.lines.length > 0 && !m0.handles.length, 'drawn with its run'); assert.equal(m.handles.length, 1, 'now its own line');
    const e = E.get(m.handles[0]); assert.equal(+g1(e, 62), 3); assert.equal(+g1(e, 370), 100); const X = gAll(e, 10).map(Number), Y = gAll(e, 20).map(Number);
    const A = r.report.drawnAt.s4, B = r.report.drawnAt.s5; assert.ok(Math.abs(X[0] - X[X.length - 1]) > 20 && Math.abs(X[0] - X[X.length - 1]) < 40, 'from pole to pole'); assert.ok(Math.min(...X) >= Math.min(A[0], B[0]) - 6 && Math.max(...X) <= Math.max(A[0], B[0]) + 6);
    const len = (out) => [...entsOf(out.text).values()].filter((x) => x.type === 'LWPOLYLINE' && g1(x, 6) === 'DASHED').reduce((t, x) => { const P = gAll(x, 10).map(Number), Q = gAll(x, 20).map(Number); let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i] - P[i - 1], Q[i] - Q[i - 1]); return t + s; }, 0);
    near(len(r), len(r0), 1e-3, 'the cable as long as before'); const t1 = by(M, 'cableline:s3|s4'); assert.ok([...t1.handles, ...t1.lines].every((h) => +g1(E.get(h), 62) !== 3), 'the rest of its run as it was');
    for (const id of ['msg:j1:s3', 'msg:x1:s5']) { const x = E.get(by(M, id).handles[0]); assert.equal(+g1(x, 62), 4); assert.equal(+g1(x, 370), 35); }
  }
});

test('delete: report.movable[i].del for each kind (a field of its pole\'s record, the record, a note, left off the plan); job.hide leaves items off, still listed', () => {
  const r = T.build(SEED_BL, fullJob({})), M = r.report.movable, D = (id) => by(M, id).del;
  assert.deepEqual(D('clo:s2'), { how: 'field', point: 's2', field: 'closure', off: false, also: { closureId: '' } });
  assert.deepEqual(D('loopsym:s2'), { how: 'field', point: 's2', field: 'mloop', off: false });
  assert.deepEqual(D('pole:s1'), { how: 'point', point: 's1' }); assert.deepEqual(D('pole:j1'), { how: 'point', point: 'j1' });
  assert.deepEqual(D('msg:j1:s3'), { how: 'field', point: 'j1', field: 'att', off: ['s4'] });
  for (const id of ['lbl:s3', 'num:s3', 'ph:s3', 'span:s3|s4', 'clolbl:s2', 'loop:s2', 'clamp:s3', 'msgtext:j1:s4', M.find((m) => /^road:MADE-UP ST@/.test(m.id)).id]) assert.deepEqual(D(id), { how: 'hide' }, id); // ((beta 7.57, street names) a street's name: the street and its sheet's place)
  assert.equal(D('cableline:s1|s2'), undefined, 'a span\'s cable: not deleted here');
  // guys, groundings, arms, NAPs (the made-up route with its attachments)
  const j = fullJob({}), set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o); set('s3', { guy: 'side guy + head guy', ground: true }); set('s4', { nap: true, napId: 'NAP-01', napType: 'NAP 1x8' }); set('s5', { telcoArm: true, armText: 'TELCO ARM' }); set('s7', { armType: 'single arm' });
  const r2 = T.build(SEED_BL, j), D2 = (id) => by(r2.report.movable, id).del;
  assert.deepEqual(D2('guy:s3'), { how: 'field', point: 's3', field: 'guy', off: 'head guy' }); assert.deepEqual(D2('guy:s3:2'), { how: 'field', point: 's3', field: 'guy', off: 'side guy' });
  assert.deepEqual(D2('gnd:s3'), { how: 'field', point: 's3', field: 'ground', off: false }); assert.equal(D2('nap:s4').field, 'nap');
  assert.deepEqual(D2('arm:s5'), { how: 'field', point: 's5', field: 'telcoArm', off: false }); assert.deepEqual(D2('arm:s7'), { how: 'field', point: 's7', field: 'armType', off: '' });
  // job.hide: left off (their lines and arrows too), still listed, hidden, their box kept; a block's attribute hidden in it; a span's cable stays
  for (const v of [{}, { labels: 'tidy' }]) {
    const ids = ['lbl:s3', 'clolbl:s2', 'loopsym:s2', 'pole:s1', 'ph:s5', 'span:s4|s5', 'msg:j1:s3', 'cableline:s2|s3'], r0 = T.build(SEED_BL, fullJob(v)), r1 = T.build(SEED_BL, fullJob({ ...v, hide: ids })), E = entsOf(r1.text);
    for (const id of ids) { const m = by(r1.report.movable, id), m0 = by(r0.report.movable, id); assert.deepEqual(m.box, m0.box, `${id}: its box kept`);
      if (id.startsWith('cableline:')) { assert.ok(!m.hidden && m.handles.length + m.lines.length > 0, 'a span\'s cable stays'); continue; }
      assert.equal(m.hidden, true, id); assert.deepEqual(m.handles, [], `${id}: nothing of it drawn`); assert.equal(m.z, null); for (const h of m0.handles) assert.ok(!E.has(h), `${id}: ${h} left off`); }
    assert.equal(r1.report.photoAt.s5.hidden, true); const all = [...E.values()]; all.forEach((e, i) => { if (e.type === 'ATTRIB' || e.type === 'SEQEND') assert.ok(['INSERT', 'ATTRIB'].includes(all[i - 1].type)); });
    const r2b = T.build(SEED_BL, fullJob({ ...v, hide: ['sitelbl:t1'] })), t = by(r2b.report.movable, 'sitelbl:t1'), E2 = entsOf(r2b.text); assert.equal(t.hidden, true); assert.ok(t.handles.map((h) => E2.get(h)).every((e) => e.type === 'ATTRIB' && (+g1(e, 70) & 1)), 'the tower\'s attributes hidden in its block');
    assert.ok(by(r2b.report.movable, 'site:t1').handles.length > 0, 'the tower stays');
    // ((beta 7.20, Drawing) job.hideKeep, the Drawing's preview only: the same items listed hidden, all their entities kept (the Drawing leaves them off itself, shows
    // them faded and brings one back at once); the other items as the plan leaves them (the same DXF but for those entities); the attributes not hidden)
    const r3 = T.build(SEED_BL, fullJob({ ...v, hide: [...ids, 'sitelbl:t1'], hideKeep: true })), E3 = entsOf(r3.text), r1b = T.build(SEED_BL, fullJob({ ...v, hide: [...ids, 'sitelbl:t1'] }));
    for (const id of [...ids, 'sitelbl:t1']) { const m = by(r3.report.movable, id), m0 = by(r0.report.movable, id); if (id.startsWith('cableline:')) continue;
      assert.equal(m.hidden, true, `${id}: listed hidden`); assert.deepEqual(m.box, m0.box); assert.deepEqual(m.handles, m0.handles, `${id}: its entities kept`); for (const h of m.handles) assert.ok(E3.has(h), `${id}: ${h} in the drawing`); }
    assert.ok(by(r3.report.movable, 'sitelbl:t1').handles.map((h) => E3.get(h)).every((e) => !(+g1(e, 70) & 1)), 'the tower\'s attributes shown');
    assert.equal(r3.report.photoAt.s5.hidden, true); assert.deepEqual(r3.report.photoAt.s5.line, r0.report.photoAt.s5.line, 'the photo\'s line kept');
    const kept = new Set([...ids, 'sitelbl:t1'].flatMap((id) => by(r3.report.movable, id).handles)), E1 = entsOf(r1b.text);
    for (const [h, e] of E3) if (!kept.has(h) && e.type !== 'SEQEND') assert.ok(E1.has(h), `${h} (${e.type}): the plan's other entities as the export has them`);
    for (const m of r1b.report.movable) if (!m.hidden) assert.deepEqual(by(r3.report.movable, m.id).box, m.box, `${m.id}: placed as the export places it`);
  }
});

test('text to record: report.movable[i].src per text line ({ point, field } and how the line is written from the value; a span\'s; null)', () => {
  for (const v of [{}, { labels: 'tidy' }]) {
    const j = fullJob({ ...v, cloStyle: 'bubble' }); Object.assign(j.pts.find((p) => p.id === 's9'), { status: 'Existing', label1: '' }); Object.assign(j.pts.find((p) => p.id === 's4'), { nap: true, napId: 'NAP-01' }); j.pts.find((p) => p.id === 's2').cloSize = '72C';
    const r = T.build(SEED_BL, j), M = r.report.movable, S = (id) => by(M, id).src, X = (id) => by(M, id).text;
    for (const m of M) if (m.text) { assert.ok(Array.isArray(m.src) && m.src.length === m.text.length, `${m.id}: one for each line`); }
    assert.deepEqual(S('lbl:s3')[0], { point: 's3', field: 'label1' }, 'a proposed pole\'s first line');
    const t9 = X('lbl:s9'), s9 = S('lbl:s9'); assert.deepEqual(s9[t9.indexOf('9009')], { point: 's9', field: 'tag', value: 'CC-{v}' }, 'an existing pole\'s tag without its material'); assert.deepEqual(s9[t9.indexOf('CC')], { point: 's9', field: 'mat' });
    assert.ok(t9.filter((x) => /°$/.test(x)).every((x) => s9[t9.indexOf(x)] === null), 'its lat / long: none');
    assert.deepEqual(S('loop:s2'), [{ point: 's2', field: 'mloopM', line: '{v}m LOOP' }]); assert.deepEqual(S('span:s1|s2'), [{ span: ['s1', 's2'], field: 'lenW', line: '{v}m' }]);
    assert.deepEqual(S('sitelbl:t1').slice(0, 2), [{ point: 't1', field: 'siteName' }, { point: 't1', field: 'plaId' }]); assert.deepEqual(S('idt:s4'), [{ point: 's4', field: 'napId' }], '((beta 7.22, parts) the NAP\'s ID an item of its own: its line its record\'s field, as when it was in nap:s4'); assert.equal(by(M, 'nap:s4').src, undefined, 'its NAP: no text of its own');
    const b = S('clolbl:s2'); assert.deepEqual(b[0], { point: 's2', field: 'cloSize', line: 'PROPOSE {v}' }); assert.equal(b[1], null); assert.match(X('clolbl:s2')[2], /^FACING /);
    assert.deepEqual(b[2], { point: 's2', field: 'cloFacing', line: 'FACING {v}' }, '(beta 7.20, Drawing) its FACING line: the closure\'s own, never the site\'s name it shows'); assert.equal(b[3], null);
    for (const m of M) for (const x of m.src || []) if (x && x.point != null) assert.equal(x.point, String(m.point), `${m.id}: a line names a field of its own point only (${JSON.stringify(x)})`); // ((beta 7.20, Drawing) no line written into another point's record)
    assert.deepEqual(S('num:s3'), [null], 'a number: not a record field');
    if (!v.labels) assert.deepEqual(S('clamp:s3'), [{ point: 's3', field: 'clamp' }]);
  }
  // a cable label: its span's runLbls
  const r2 = T.build(SEED_BL, snapJob({})), cab = r2.report.movable.find((m) => m.kind === 'cable'); assert.ok(cab, 'a cable label'); assert.deepEqual(cab.src, [{ span: cab.span.map(String), field: 'runLbls', i: 0 }]);
});
