/* (beta 7.24, RTA strategy) The two plans and the three BOQs, without the app (core.js PoleCore.rta; the builder, dxftpl.js). The owner: "Planning
   Scenario: Hard to acquire RTA Strategy: Apply RTA (electical or other Telco) + Propose pole on each side of their poles (ELectrical + other Telco if
   user specified) … Separate BOQ per planned attachments and BOQ accounting all items." Run: node --test tests/rta-strategy.test.cjs (or python3
   tests/run_all.py --only rta-strategy).
   - C.rta.planB: from one survey (records, links, RUNs), the proposed poles plan: each target left off, a proposed pole d metres beside it along the
     cable (from the pole before it to the pole after it on its RUN, else its spans; an end pole toward its only neighbour; back: the other way; at most
     0.45 of the span it moves into), its links and RUNs (an existing cable's too) through the proposed pole, a pull-off's poles and a pole-to-pole guy
     pointing at it; nothing given changed; the route of both plans (C.analyzeRoute): the same spans, each beside a proposed pole longer or shorter by d.
   - The builder runs the same code for both plans: the made-up plan's survey (the synthesizer's made-up job) with two electric poles, each plan's job
     made the same way from its records, both drawn on the made-up template, each title block saying which plan.
   - (the merged plan) C.rta.planM: the records as they are and each target's proposed pole after it (placed as planB places it), the links and
     RUNs as they are (the cable once, on their poles); drawn by the builder with MERGED PLAN in its title block.
   - C.rta.all: the BOQ of all items: each item at the larger of the two plans' quantities, A's order then B's new items, a text as A's.
   Every name, number and drawing is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app');
const C = require(path.join(root, 'core.js')), T = require(path.join(root, 'dxftpl.js')), G = require(path.join(root, 'modules', 'synth', 'dxfsynth.js'));
const SEED = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8').replace(/@@PROJECT@@/g, '@@PROJECT_TYPE@@'); // (its project field: the project type, where the plan's name goes)
const R0 = 6371008.8, rad = Math.PI / 180;
/** Metres east and north of a from b (small distances). */
const en = (a, b) => [(b.lon - a.lon) * rad * R0 * Math.cos(a.lat * rad), (b.lat - a.lat) * rad * R0];
/** A made-up street of poles 36 m apart going east, then north (lat, lon about Davao). */
const STREET = () => {
  const o = { lat: 7.1, lon: 125.6 }, at = (e, n) => ({ lat: o.lat + n / R0 / rad, lon: o.lon + e / (R0 * Math.cos(o.lat * rad)) / rad });
  const P = [[0, 0], [36, 0], [72, 0], [108, 0], [108, 36], [108, 72], [108, 72.8]]; // (the last one 0.8 m from the one before: a short span)
  const recs = P.map(([e, n], i) => ({ id: `q${i + 1}`, project: 'DEMO', element: 'Pole', poleId: `CC-${9501 + i}`, status: i === 0 ? 'Proposed' : 'Existing', ...at(e, n), created: `2026-11-01T08:0${i}:00Z`, boq: i ? { owner: 'Electric', clamp: '8-10' } : { clamp: '8-10' } }));
  recs.push({ id: 'j1', project: 'DEMO', element: 'Pull-off', ...at(110, 37), att: ['q5', 'q4', 'q6'], created: '2026-11-01T08:09:00Z' });
  recs[0].boq.p2p = 'q2'; recs[0].boq.guy = 'Pole-to-pole guy';
  const links = P.slice(1).map((_, i) => [`q${i + 1}`, `q${i + 2}`, 'F12', ...(i === 1 ? [['F24'], { m: 2 }] : [])]);
  const fibers = [{ n: 1, cab: 'F12', path: P.map((_, i) => `q${i + 1}`) }, { n: 2, cab: 'F48', ex: true, path: ['q2', 'q3'] }];
  return { recs, links, fibers };
};

test('the proposed poles plan from the survey: each target off, its proposed pole d metres beside it along the cable; the cable, a pull-off and a guy through it; nothing given changed', () => {
  const S = STREET(), copy = JSON.parse(JSON.stringify(S));
  const B = C.rta.planB(S.recs, S.links, S.fibers, new Map([['q2', { d: 1 }], ['q4', { d: 2 }], ['q5', { d: 1.5, back: true }], ['q7', {}], ['nope', { d: 1 }]]));
  assert.deepEqual(S, copy, 'the survey as it was');
  assert.deepEqual(B.recs.map((r) => r.id), ['q1', 'q2~PP', 'q3', 'q4~PP', 'q5~PP', 'q6', 'q7~PP', 'j1'], 'each target\'s place taken by its proposed pole; an unknown id: nothing');
  const by = Object.fromEntries(S.recs.map((r) => [r.id, r])), nb = Object.fromEntries(B.recs.map((r) => [r.id, r]));
  for (const r of B.recs.filter((x) => x.rtaOf)) { assert.equal(r.status, 'Proposed'); assert.equal(r.rtaOf, r.id.replace('~PP', '')); }
  const off = (k) => en(by[k], nb[`${k}~PP`]), near = (a, b, t) => Math.abs(a - b) <= (t || 0.005);
  // along the street (east): q2 ahead toward q3, 1 m; the corner pole q4: along the chord q3 → q5 (north-east), 2 m
  let o = off('q2'); assert.ok(near(o[0], 1) && near(o[1], 0), `q2: 1 m east, on the cable's line (${o})`);
  o = off('q4'); assert.ok(near(Math.hypot(o[0], o[1]), 2) && near(o[0], o[1]), `q4: 2 m along the chord from q3 to q5 (${o})`);
  o = off('q5'); assert.ok(near(o[0], 0) && near(o[1], -1.5), `q5, back: 1.5 m south, toward the pole before it (${o})`);
  // the end pole: toward its only neighbour, at most 0.45 of its 0.8 m span
  o = off('q7'); assert.ok(near(o[0], 0) && near(o[1], -0.36), `q7: toward q6, 0.36 m (${o})`);
  assert.deepEqual(B.pairs.map((x) => [x.of, x.id, +x.d.toFixed(3), x.back, x.short]), [['q2', 'q2~PP', 1, false, false], ['q4', 'q4~PP', 2, false, false], ['q5', 'q5~PP', 1.5, true, false], ['q7', 'q7~PP', 0.36, false, true]]);
  for (const x of B.pairs) assert.ok(near(C.distM(by[x.of], x), x.d, 0.002), `${x.of}: ${x.d} m from its pole (haversine)`);
  // the cable through the proposed poles (each link's runs and allowance kept), the RUNs (an existing cable's too), the pull-off's poles, the guy
  assert.deepEqual(B.links, [['q1', 'q2~PP', 'F12'], ['q2~PP', 'q3', 'F12', ['F24'], { m: 2 }], ['q3', 'q4~PP', 'F12'], ['q4~PP', 'q5~PP', 'F12'], ['q5~PP', 'q6', 'F12'], ['q6', 'q7~PP', 'F12']]);
  assert.deepEqual(B.fibers.map((f) => f.path), [['q1', 'q2~PP', 'q3', 'q4~PP', 'q5~PP', 'q6', 'q7~PP'], ['q2~PP', 'q3']]);
  assert.deepEqual(nb.j1.att, ['q5~PP', 'q4~PP', 'q6']); assert.equal(nb.q1.boq.p2p, 'q2~PP');
  assert.deepEqual(B.made.map((r) => r.id).sort(), ['j1', 'q1', 'q2~PP', 'q4~PP', 'q5~PP', 'q7~PP'], 'the records made or copied');
  // the route of both plans: the same spans; beside a proposed pole longer or shorter by its distance
  const RA = C.analyzeRoute(S.recs, S.links, { maxSpan: 200, angleDeg: 15 }), RB = C.analyzeRoute(B.recs, B.links, { maxSpan: 200, angleDeg: 15 });
  assert.equal(RA.spans.length, 6); assert.equal(RB.spans.length, 6);
  assert.ok(near(RB.spans[0].len - RA.spans[0].len, 1, 0.01) && near(RA.spans[1].len - RB.spans[1].len, 1, 0.01), 'q1–q2: 1 m longer, q2–q3: 1 m shorter');
  assert.deepEqual(RB.spans[1].runs, ['F12', 'F24']); assert.deepEqual(RB.spans[1].al, { m: 2 });
  // o.make: the app's own proposed pole; o.idOf: its id
  const M = C.rta.planB(S.recs, S.links, S.fibers, { q3: { d: 1 } }, { idOf: (p) => `pp-${p.id}`, make: (p, at) => ({ id: at.id, project: p.project, element: 'Pole', status: 'Proposed', lat: at.lat, lon: at.lon, rtaOf: p.id, boq: {} }) });
  assert.deepEqual(M.recs[2], { id: 'pp-q3', project: 'DEMO', element: 'Pole', status: 'Proposed', lat: M.pairs[0].lat, lon: M.pairs[0].lon, rtaOf: 'q3', boq: {} });
  assert.deepEqual(M.fibers[1].path, ['q2', 'pp-q3']);
  // (beta 7.26, RTA plans editable) placed by hand on the Drawing (at): there, its distance from its pole as it is
  const H = C.rta.planB(S.recs, S.links, S.fibers, new Map([['q3', { d: 1, at: [by.q3.lat + 2 / R0 / rad, by.q3.lon] }]])), h = H.pairs[0];
  assert.ok(near(h.d, 2, 0.002) && h.at === true && h.short === false, `placed by hand 2 m north: ${JSON.stringify(h)}`); assert.equal(H.recs[2].lat, by.q3.lat + 2 / R0 / rad);
  // (beta 7.27, proposed pole drag) the app's own proposed pole told it was placed by hand (at: true; the app draws it exactly there); not when at its distance
  const seen = []; C.rta.planB(S.recs, S.links, S.fibers, new Map([['q3', { d: 1, at: [by.q3.lat + 2 / R0 / rad, by.q3.lon] }], ['q4', { d: 1 }]]), { make: (p, at) => { seen.push([p.id, at.at === true]); return { id: at.id, lat: at.lat, lon: at.lon, status: 'Proposed', rtaOf: p.id }; } });
  assert.deepEqual(seen.filter(([id]) => id === 'q3' || id === 'q4'), [['q3', true], ['q4', false]]);
  // no target: the same records, links and RUNs
  const N = C.rta.planB(S.recs, S.links, S.fibers, new Map());
  assert.ok(N.recs.every((r, i) => r === S.recs[i]) && N.links.every((l, i) => l === S.links[i]) && N.fibers.every((f, i) => f === S.fibers[i]));
});

/** The made-up plan's survey as records (two of its poles existing electric ones), and a plan's job made from records and links as the app makes it (the same for both plans). */
const Z = 51, J0 = G.madeUpJob();
const SURVEY = () => {
  const recs = J0.pts.map((p, i) => { const [lat, lon] = C.utmInverse(p.E, p.N, Z, false), ex = p.id === 's3' || p.id === 's5';
    return { id: p.id, element: p.el, poleId: p.poleId, status: ex ? 'Existing' : p.status, lat, lon, created: `2026-11-01T08:${String(10 + i).padStart(2, '0')}:00Z`, boq: ex ? { owner: 'Electric' } : {} }; });
  return { recs, links: J0.spans.map((s) => [s.ia, s.ib, 'F12']) };
};
function jobOf(recs, links, word) {
  const R = C.analyzeRoute(recs, links, { maxSpan: 200, angleDeg: 15 }), U = (r) => { const u = C.utmForward(r.lat, r.lon, Z, false); return [u.E, u.N]; }, row0 = Object.fromEntries(J0.pts.map((p) => [p.id, p]));
  const pts = recs.map((r) => { const o = row0[r.rtaOf || r.id], [E, N] = U(r), nw = r.status === 'Proposed';
    return { ...o, id: r.id, status: r.status, E, N, lat: r.lat, lon: r.lon, ...(o.el === 'Pole' ? { label1: nw ? (r.rtaOf ? 'PROP.POLE' : o.label1) : '', mat: nw ? 'CC' : 'CC', tag: r.rtaOf ? 'NPT' : o.tag, poleId: r.rtaOf ? '' : o.poleId } : {}) }; });
  const spans = R.spans.map((s) => ({ ia: s.ia, ib: s.ib, a: U(s.a), b: U(s.b), len: s.len, lenW: Math.round(s.len), cable: 'F12' }));
  const runs = C.routeChains(R.spans).map((ch) => ({ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: ch.pts.map(U) }));
  const poles = pts.filter((p) => p.el === 'Pole');
  return { ...J0, pts, spans, runs, marks: poles.map((p) => p.id), seqOf: Object.fromEntries(poles.map((p, i) => [p.id, i + 1])), pmiItems: { spans: [], points: [] }, values: { ...J0.values, PROJECT_TYPE: word } };
}

test('the builder runs the same code for both plans: the made-up plan\'s survey, its two electric poles; each plan drawn on the made-up template, its title block saying which plan', () => {
  const S = SURVEY(), B = C.rta.planB(S.recs, S.links, [], new Map([['s3', { d: 1 }], ['s5', { d: 1 }]]));
  const a = T.build(SEED, jobOf(S.recs, S.links, 'RTA PLAN')), b = T.build(SEED, jobOf(B.recs, B.links, 'PROPOSED POLES PLAN'));
  assert.ok(a.text.includes('RTA PLAN') && !a.text.includes('PROPOSED POLES PLAN'), 'the RTA plan\'s title blocks');
  assert.ok(b.text.includes('PROPOSED POLES PLAN'), 'the proposed poles plan\'s title blocks');
  assert.deepEqual(b.report.sheets, a.report.sheets, 'the same sheets');
  const n = (t) => (t.match(/PROP\.POLE/g) || []).length;
  assert.equal(n(b.text) - n(a.text), 2, 'two proposed poles more, in place of the electric poles');
  assert.equal(b.report.blanks.join(), a.report.blanks.join(), 'the same fields left blank');
});

test('(the merged plan) C.rta.planM: their poles as they are, each one\'s proposed pole after it, the cable once on their poles; drawn on the made-up template with MERGED PLAN', () => {
  const S = STREET(), copy = JSON.parse(JSON.stringify(S));
  const M = C.rta.planM(S.recs, S.links, S.fibers, new Map([['q2', { d: 1 }], ['q5', { d: 1.5, back: true }]]));
  assert.deepEqual(S, copy, 'the survey as it was');
  assert.deepEqual(M.recs.map((r) => r.id), ['q1', 'q2', 'q2~PP', 'q3', 'q4', 'q5', 'q5~PP', 'q6', 'q7', 'j1']);
  assert.ok(M.recs.filter((r) => !/~PP$/.test(r.id)).every((r) => S.recs.includes(r)), 'their poles, the pull-off and the guy the same records');
  assert.equal(M.links, S.links); assert.equal(M.fibers, S.fibers);
  assert.deepEqual(M.made.map((r) => [r.id, r.status, r.rtaOf]), [['q2~PP', 'Proposed', 'q2'], ['q5~PP', 'Proposed', 'q5']]);
  const B = C.rta.planB(S.recs, S.links, S.fibers, new Map([['q2', { d: 1 }], ['q5', { d: 1.5, back: true }]]));
  assert.deepEqual(M.pairs, B.pairs, 'placed as in the proposed poles plan');
  // the made-up plan's survey: the merged plan's job from its records and links, as each plan's
  const V = SURVEY(), MM = C.rta.planM(V.recs, V.links, [], new Map([['s3', { d: 1 }], ['s5', { d: 1 }]]));
  const a = T.build(SEED, jobOf(V.recs, V.links, 'RTA PLAN')), m = T.build(SEED, jobOf(MM.recs, MM.links, 'MERGED PLAN'));
  assert.ok(m.text.includes('MERGED PLAN') && !m.text.includes('RTA PLAN'), 'its title blocks');
  const n = (x) => (x.match(/PROP\.POLE/g) || []).length; assert.equal(n(m.text) - n(a.text), 2, 'the two proposed poles beside their poles');
  assert.deepEqual(m.report.sheets, a.report.sheets);
});

test('the BOQ of all items: each item at the larger of its two plans\' quantities; A\'s order, then B\'s new items; a text as A\'s', () => {
  const A = [['Attachment (RTA) · LOCAL COOP', 2], ['New Globe pole · 9.14m 7A', 2], ['Pole clamp · 8-10', 6], ['REGION', 'XI']];
  const B = [['New Globe pole · 9.14m 7A', 4], ['Pole clamp · 8-10', 6], ['Pole clamp type · 2A 8-10', 3], ['REGION', 'XI (B)']];
  assert.deepEqual(C.rta.all(A, B), [['Attachment (RTA) · LOCAL COOP', 2, 0, 2], ['New Globe pole · 9.14m 7A', 2, 4, 4], ['Pole clamp · 8-10', 6, 6, 6], ['REGION', 'XI', 'XI (B)', 'XI'], ['Pole clamp type · 2A 8-10', 0, 3, 3]]);
  assert.deepEqual(C.rta.all([], B).map((r) => r[3]), [4, 6, 3, 'XI (B)'], 'an item of B only: B\'s');
  assert.deepEqual(C.rta.all([['x', 1], ['x', 5]], []), [['x', 1, 0, 1]], 'an item twice: its first');
  assert.equal(C.rta.PP, '~PP');
});
