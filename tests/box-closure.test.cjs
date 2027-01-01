/* (stage 37, item 142) A closure in a handhole, manhole or service box on the plan. The owner: "a closure on a HH or MH or SB is not reflecting on the plan".
   A box's closure is its record's Closure (the survey form, the route's closure question, the splicing page all set it; job boxClo: 'New' or 'Existing'). The
   plan builder (dxftpl.js, in Node, as the app's worker runs it), on the synthesizer's made-up plan with a proposed handhole HH-01, an existing manhole MH-0003
   and a proposed service box SB-0007 on underground spans from its poles:
   - none with a closure: no closure drawn at a box (the plan as before);
   - each with its closure: the closure symbol beside its box (proposed: the red P-Joint, PROPOSED and its ID; existing: the blue outline and its ID), never over
     the box's symbol, its ID or its lat / long; counted (report.counts.boxClosures, closuresAway); in Standard and Tidy labels;
   - on the Drawing (report.movable): the closure an item of its own; its status the closure's own (closureOld: the record's closure status), not the box's;
     deleting it turns the box's Closure off (the box stays).
   Run: node --test tests/box-closure.test.cjs (or python3 tests/run_all.py --only box-closure). Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', 'app'), FX = path.join(__dirname, 'fixtures');
const T = require(path.join(root, 'dxftpl.js')), G = require(path.join(root, 'modules', 'synth', 'dxfsynth.js'));
const SEED = fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8'), KIT = T.withKit(fs.readFileSync(path.join(FX, 'plan-seed-made-up-kit.dxf'), 'utf8'));
const E0 = 787300, N0 = 786100, ll = (E, N) => ({ lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 });

/** The made-up plan with three boxes on underground spans: HH-01 (proposed, from CC-9012), MH-0003 (existing, from CC-9009), SB-0007 (proposed, from CC-9002);
    clo: { pointId: 'New' | 'Existing' } their closures (job boxClo, as the app writes it). */
function job(clo, o) {
  const j = G.madeUpJob(), at = (id) => j.pts.find((p) => p.id === id);
  const ug = (a, b) => { const A = at(a), B = at(b), L = Math.hypot(A.E - B.E, A.N - B.N); j.spans.push({ ia: a, ib: b, a: [A.E, A.N], b: [B.E, B.N], len: L, lenW: Math.round(L) + 1, lenC: Math.round(L) + 1, cable: 'U144', ug: { m: 'hdd', cd: '50', cr: 1 } });
    j.runs.push({ cable: 'U144', label: 'PROPOSED 144C UG FOC', pts: [[A.E, A.N], [B.E, B.N]] }); };
  const s9 = at('s9'), s2 = at('s2');
  j.pts.push({ id: 'm1', poleId: 'MH-0003', el: 'Manhole', status: 'Existing', E: s9.E + 30, N: s9.N - 4, ...ll(s9.E + 30, s9.N - 4) });
  j.pts.push({ id: 'sb1', poleId: 'SB-0007', el: 'Service box', status: 'Proposed', E: s2.E, N: s2.N - 25, ...ll(s2.E, s2.N - 25) });
  ug('s12', 'h1'); ug('s9', 'm1'); ug('s2', 'sb1');
  for (const [id, v] of Object.entries(clo || {})) at(id).boxClo = v;
  return { ...j, pmiItems: { spans: [], points: [] }, ...(o || {}) };
}
const ALL = { h1: 'New', m1: 'Existing', sb1: 'New' };
const ents = (text) => { const L = text.split(/\r?\n/), out = []; for (let i = 0; i < L.length - 1; i += 2) { if (L[i].trim() !== '0') continue; const r = { t: L[i + 1].trim(), g: [] }; for (let k = i + 2; k < L.length - 1 && L[k].trim() !== '0'; k += 2) r.g.push([+L[k].trim(), L[k + 1].trim()]); out.push(r); } return out; };
const gv = (r, c) => { const p = r.g.find((q) => q[0] === c); return p ? p[1] : undefined; };
/** A movable item's box [cx, cy, w, h, deg] as the rectangle that holds it, level. */
const aabb = (b) => { const a = (b[4] || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = b[2] * c + b[3] * s, h = b[2] * s + b[3] * c; return [b[0] - w / 2, b[1] - h / 2, b[0] + w / 2, b[1] + h / 2]; };
const over = (A, B) => Math.min(A[2], B[2]) - Math.max(A[0], B[0]) > 0.05 && Math.min(A[3], B[3]) - Math.max(A[1], B[1]) > 0.05;

test('no box with a closure: no closure drawn at a box (the plan as before)', () => {
  for (const lab of [undefined, 'tidy']) {
    const B = T.build(SEED, job({}, { labels: lab })), M = B.report.movable;
    assert.ok(!M.some((m) => /^clo(lbl)?:(h1|m1|sb1)$/.test(m.id)), `${lab || 'standard'}: no closure at a box`); assert.equal(B.report.counts.boxClosures, undefined);
  }
});

test('each box\'s closure beside its box: proposed red with PROPOSED and its ID, existing blue; never over the box, its ID or its lat / long; counted', () => {
  for (const [lab, seed] of [[undefined, SEED], ['tidy', SEED], [undefined, KIT], ['tidy', KIT]]) {
    const tag = `${lab || 'standard'}${seed === KIT ? ' (kit)' : ''}`, none = T.build(seed, job({}, { labels: lab })), B = T.build(seed, job(ALL, { labels: lab })), R = B.report, M = R.movable, mv = (id) => M.find((m) => m.id === id);
    assert.equal(R.counts.boxClosures, 3, `${tag}: three closures at boxes`); assert.equal((R.counts.closuresAway || 0) - (none.report.counts.closuresAway || 0), 3, `${tag}: drawn away from the cable point (${JSON.stringify(R.counts)})`);
    for (const id of ['h1', 'm1', 'sb1']) {
      const c = mv(`clo:${id}`), own = M.filter((m) => m.point === id && ['pole', 'idtext', 'latlong'].includes(m.kind) && !m.hidden);
      assert.ok(c && c.handles.length, `${tag}: ${id}'s closure drawn`); if (id === 'h1') assert.ok(own.some((m) => m.kind === 'pole') && own.some((m) => m.kind === 'idtext'), `${tag}: ${id}'s symbol and ID`); // (the made-up templates draw the handhole's block only: the manhole and service box have their lat / long)
      const d = Math.hypot(c.box[0] - c.anchor[0], c.box[1] - c.anchor[1]); assert.ok(d < 30, `${tag}: ${id}'s closure near its box (${d.toFixed(1)} m)`);
      for (const m of own) assert.ok(!over(aabb(c.box), aabb(m.box)), `${tag}: ${id}'s closure not over its ${m.kind} (${JSON.stringify(c.box)} / ${JSON.stringify(m.box)})`);
      const L = mv(`clolbl:${id}`); if (L) for (const m of own) assert.ok(!over(aabb(L.box), aabb(m.box)), `${tag}: ${id}'s closure label not over its ${m.kind}`);
      // (the Drawing) its status the closure's own, not the box's; deleting it turns the box's Closure off, the box stays
      const st = { now: ALL[id] === 'Existing' ? 'existing' : 'proposed', field: 'closureOld', point: id }; // (Tidy: an existing one's status on its label, as at a pole)
      if (c.can.status || !(lab && ALL[id] === 'Existing')) assert.deepEqual(c.can.status, st, `${tag}: ${id}'s closure status`);
      assert.ok(L, `${tag}: ${id}'s closure label`); assert.deepEqual(L.can.status, st, `${tag}: its label's status`);
      assert.deepEqual(c.del, { how: 'field', point: id, field: 'closure', off: false, also: { closureId: '' } }, `${tag}: ${id}: deleting it turns its Closure off`);
    }
    const E = ents(B.text), pj = E.filter((r) => r.t === 'INSERT' && gv(r, 2) === 'P-Joint'), pj0 = ents(none.text).filter((r) => r.t === 'INSERT' && gv(r, 2) === 'P-Joint');
    assert.equal(pj.length - pj0.length, 2, `${tag}: the two proposed ones the red P-Joint`);
    if (!lab) { const tx = E.filter((r) => ['TEXT', 'MTEXT', 'ATTRIB'].includes(r.t)).map((r) => gv(r, 1) || ''); assert.ok(tx.filter((t) => /^PROPOSED( CLOSURE)?$/.test(t)).length >= 2, `${tag}: PROPOSED written: ${tx.filter((t) => /PROPOSED/.test(t))}`); }
  }
});

test('the KMZ: a box\'s closure said in its balloon, with its ID or without one', () => {
  const C = require(path.join(root, 'core.js')), base = { project: 'DEMO BOX CLOSURE', element: 'Manhole', status: 'Proposed', lat: 7.1, lon: 125.6, accuracy: 4, takenAt: '2026-11-01T08:00:00.000Z', boq: {} };
  const K = C.buildKml([{ ...base, id: 'm1', poleId: 'MH-9001', closure: true }, { ...base, id: 'm2', poleId: 'MH-9002', closure: true, closureId: 'CL-9002' }, { ...base, id: 'm3', poleId: 'MH-9003' }], { project: 'DEMO BOX CLOSURE' });
  const bal = (pid) => (new RegExp(`<name>${pid}</name>[\\s\\S]*?<description><!\\[CDATA\\[([\\s\\S]*?)\\]\\]>`).exec(K) || [])[1] || '';
  assert.match(bal('MH-9001'), /Manhole · Proposed · closure(<|$)/); assert.match(bal('MH-9002'), /Manhole · Proposed · closure CL-9002/); assert.doesNotMatch(bal('MH-9003'), /closure/);
});
