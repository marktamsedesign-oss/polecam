/* (beta 7.23, fixes) The owner (1 Dec, on beta 7.22): "for the pole latlong, can you allow user to select. Lat over long or Lat, Long ? also editable on the
   drawing but i want the user to select a default format". Node tests of the plan builder (dxftpl.js) and its display list (dxfpdf.js), as the app's worker runs
   them. Run: node --test tests/latlong-format.test.cjs (or python3 tests/run_all.py --only latlong-format).
   - Byte for byte: with none of it (no job.llForm, no item's ll), and with Lat over long chosen (job.llForm 'over', an item's ll 'over'), the plan is beta
     7.22's (the SHA-256 of its DXF as 7.22 made it: Standard, Tidy, crowded places, the lat / long's own size).
   - Plan style › Lat / long: Lat, Long (job.llForm 'one'): every lat / long on the plan on one line (7.123456°, 125.123456°): each pole's details (Standard and
     Tidy), each lat / long of a point that is not a pole (ll:<id>: a handhole's, a manhole's, a service box's, a NAP's, a closure's, the ODC's, an ODF's, an
     OLT's), the tower's in its group; one line high and wider, still right under its ID; the display list made.
   - On the Drawing, one item the other way: job.style['lbl:<poleId>'].ll (a pole's details) or job.style['ll:<pointId>'].ll (another point's lat / long),
     'one' or 'over', over Plan style's; All like it: job.styleKind.details / .latlong.
   Every name, number and place is made up (the made-up template with the plan's blocks, tests/fixtures; the made-up route of tests/drawing-parts.test.cjs). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const SEED_BL = fs.readFileSync(path.join(__dirname, 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8');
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
const by = (M, id) => M.find((m) => m.id === id);
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
/** the plan's lat / long MTEXTs: [its text] (the ones with degrees) */
const llTexts = (text) => { const R = text.split(/\r?\n/), out = []; for (let i = 0; i + 1 < R.length; i += 2) if (+R[i].trim() === 1 && /%%D/.test(R[i + 1])) out.push(R[i + 1]); return out; };
const D = (v) => `${(+v).toFixed(6)}°`;
/** the points with a lat / long on the plan, each kind: [its point, its lat / long's item] (a pole's: its details) */
const ITEMS = [['s3', 'lbl:s3'], ['s9', 'lbl:s9'], ['h1', 'll:h1'], ['m1', 'll:m1'], ['b1', 'll:b1'], ['n1', 'll:n1'], ['c1', 'll:c1'], ['o1', 'll:o1'], ['f1', 'll:f1'], ['l1', 'll:l1'], ['t1', 'll:t1']];
const V = { std: {}, tidy: { labels: 'tidy' }, crowd: { crowd: { move: 15, min: 0.75 } } };

/** (stage 40, item 157) every NAP box drawn as before (the template's block itself, its texts in it): the checks that a plan is an older version's byte for byte */
const NAP0 = { napBox: { lw: 'block' } };
test('byte for byte: no lat / long format set, or Lat over long chosen, the plan as beta 7.22 made it', () => {
  const WANT = { std: 'e3ff8b7c288b4991', tidy: 'b35289b0866142a2', crowd: '25d97ea6a2147ce1', llh: '17974c63c8cabe07' }; // (51fee76's)
  const all = { ...V, llh: { poleStyle: { llH: 2, llColor: 3 } } };
  for (const [k, v] of Object.entries(all)) {
    assert.equal(sha(T.build(SEED_BL, zoo({ ...v, ...NAP0 })).text), WANT[k], `${k}: as 7.22`);
    assert.equal(sha(T.build(SEED_BL, zoo({ ...v, llForm: 'over', ...NAP0 })).text), WANT[k], `${k}: Lat over long chosen`);
    assert.equal(sha(T.build(SEED_BL, zoo({ ...v, style: { 'lbl:s3': { ll: 'over' }, 'll:h1': { ll: 'over' } }, styleKind: { latlong: { ll: 'over' } }, ...NAP0 })).text), WANT[k], `${k}: items Lat over long`);
  }
});

test('Lat, Long: every lat / long on the plan on one line (each pole\'s details, every other point\'s, the tower\'s), Standard, Tidy and crowded places; the display list made', () => {
  for (const [k, v] of Object.entries(V)) {
    const j = zoo({ ...v, llForm: 'one' }), r = T.build(SEED_BL, j), M = r.report.movable, L = llTexts(r.text);
    assert.ok(L.length >= ITEMS.length, `${k}: its lat / longs (${L.length})`);
    assert.deepEqual(L.filter((t) => /\\P/.test(t)), [], `${k}: none over two lines`);
    for (const [pid, id] of ITEMS) {
      const p = j.pts.find((x) => x.id === pid), m = by(M, id), one = `${D(p.lat)}, ${D(p.lon)}`; assert.ok(m, `${k} ${id}: on the plan`);
      assert.ok(m.text.includes(one) && !m.text.includes(D(p.lon)), `${k} ${id}: its lat, long one line: ${JSON.stringify(m.text)}`);
      assert.ok(L.some((t) => t.includes(`${(+p.lat).toFixed(6)}%%D, ${(+p.lon).toFixed(6)}%%D`)), `${k} ${id}: written so`);
    }
    assert.ok(PDF.planList(r.text, r.report), `${k}: the display list made`);
  }
});

test('Lat, Long: one line high and wider, right under its ID (a handhole\'s, a NAP\'s); a pole\'s details a line shorter', () => {
  for (const [k, v] of Object.entries({ std: V.std, tidy: V.tidy })) {
    const M2 = T.build(SEED_BL, zoo(v)).report.movable, M1 = T.build(SEED_BL, zoo({ ...v, llForm: 'one' })).report.movable;
    for (const id of ['ll:h1', 'll:n1']) {
      const a = by(M2, id).box, b = by(M1, id).box, i2 = by(M2, id.replace('ll:', 'idt:')).box, i1 = by(M1, id.replace('ll:', 'idt:')).box; // ([cx, cy, w, h, deg])
      assert.ok(b[3] < a[3] * 0.75 && b[2] > a[2] * 1.4, `${k} ${id}: one line high, wider (${a.slice(2, 4)} → ${b.slice(2, 4)})`);
      const under = (L, I) => { const t = (I[4] || 0) * Math.PI / 180, u = [Math.cos(t), Math.sin(t)], dn = [u[1], -u[0]], d = [L[0] - I[0], L[1] - I[1]], along = d[0] * u[0] + d[1] * u[1], down = d[0] * dn[0] + d[1] * dn[1]; return down > 0 && down < I[3] + L[3] && Math.abs(along) < Math.max(L[2], I[2]) / 2 + 1; }; // (in the ID's own frame: below it, not beside it) assert.ok(under(b, i1), `${k} ${id}: under its ID ${JSON.stringify([b, i1])}`); assert.ok(under(a, i2), `${k} ${id}: as before`);
    }
    if (k === 'std') { const a = by(M2, 'lbl:s3'), b = by(M1, 'lbl:s3'); assert.equal(b.text.length, a.text.length - 1, 'a pole\'s details: a line fewer'); }
  }
});

test('on the Drawing: one item the other way (its style ll), over Plan style\'s; All like it (styleKind)', () => {
  const lines = (j) => { const r = T.build(SEED_BL, j), M = r.report.movable; return Object.fromEntries(ITEMS.map(([pid, id]) => { const p = j.pts.find((x) => x.id === pid); return [id, by(M, id).text.includes(`${D(p.lat)}, ${D(p.lon)}`) ? 'one' : by(M, id).text.includes(D(p.lon)) ? 'over' : '?']; })); };
  const only = (L, ids, w) => ITEMS.forEach(([, id]) => assert.equal(L[id], ids.includes(id) ? w : (w === 'one' ? 'over' : 'one'), `${id}: ${JSON.stringify(L)}`));
  only(lines(zoo({ style: { 'lbl:s3': { ll: 'one' }, 'll:h1': { ll: 'one' }, 'll:t1': { ll: 'one' } } })), ['lbl:s3', 'll:h1', 'll:t1'], 'one');
  only(lines(zoo({ llForm: 'one', style: { 'lbl:s9': { ll: 'over' }, 'll:n1': { ll: 'over' } } })), ['lbl:s9', 'll:n1'], 'over');
  only(lines(zoo({ styleKind: { details: { ll: 'one' } } })), ['lbl:s3', 'lbl:s9'], 'one');
  only(lines(zoo({ styleKind: { latlong: { ll: 'one' } }, style: { 'll:c1': { ll: 'over' } } })), ITEMS.map(([, id]) => id).filter((id) => /^ll:/.test(id) && id !== 'll:c1'), 'one');
  only(lines(zoo({ labels: 'tidy', style: { 'lbl:s3': { ll: 'one' }, 'll:o1': { ll: 'one' } } })), ['lbl:s3', 'll:o1'], 'one');
});
