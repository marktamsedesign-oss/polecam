/* Regression test. What the owner saw (Found: 2026-12-16): Splicing details: an 8.5 km new 12C cable from an existing closure with no hybrid closure
   or dummy NAP box placed along it; the app only recommended them in Route. The splicing page said nothing of a new cable in one piece (no
   enclosure along it at all), however long.
   Fixed in: Beta 7.59 / 2.45.60: one rule places the boxes (C.along.clo, as the PMI counts the cable: its spans with their allowance, and its
   loops): no more than 2 km of light cable between dummy NAP boxes, no more than 4 km of any other new cable between hybrid closures; the app asks
   to add them (Plan style › Automatic closures, On to start with) and writes them only when the user says Add them (the screens: the .spec.cjs
   of this name). The splicing page's straight splice rule (modules/splice/pipe.js strRule) returns early only for an existing cable: a new cable in
   one piece longer than its distance is said ("A long main uncut"; with Automatic closures On, only where no box could be placed).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every name, number and place is made up.
   Run: node --test tests/regression/auto-closures-on-the-plan.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..', 'app');
const C = require(path.join(root, 'core.js'));
const V = path.join(root, 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const AK = globalThis.Ask;

/** A made-up cable as the app hands it to C.along.clo: a site, then poles every 100 m (110 m in the PMI with its 10 % allowance), a loop of `loop` m
    every `every` poles, the new box's own loop `add` m. Returns the places and each stretch between the boxes. */
function along(km, cab, o) {
  o = o || {}; const n = Math.round(km * 10), ids = ['s0'], seg = [], loop = [0];
  for (let j = 1; j <= n; j++) { ids.push(`p${j}`); seg.push(o.span == null ? 110 : o.span); loop.push(o.every && j % o.every === 0 && j < n ? o.loop : 0); }
  const lim = C.CABLES[cab].drum, A = C.along.clo([{ ids, seg, loop, lim, joint: () => false, ok: (id) => id !== 's0' && !(o.no || []).includes(id), add: o.add || 0 }]);
  const L = (s, k) => { let t = 0; for (let i = s; i < k; i++) t += seg[i]; for (let i = s === 0 ? 0 : s + 1; i <= k; i++) t += loop[i] + (A.at.some((x) => x.i === i) && !loop[i] ? o.add || 0 : 0); return t; };
  const cuts = [0, ...A.at.map((x) => x.i), ids.length - 1];
  return { lim, at: A.at.map((x) => x.id), over: A.over, stretches: cuts.slice(1).map((k, i) => L(cuts[i], k)) };
}

test('the limits the rule uses: a light cable 2 km, any other new cable 4 km (its drum)', () => {
  assert.equal(C.CABLES.L12.drum, 2000); assert.equal(C.CABLES.F12.drum, 4000);
  for (const [k, c] of Object.entries(C.CABLES)) if (c.drum) assert.ok(c.drum === 2000 || c.drum === 4000, `${k}: ${c.drum}`);
});

test('8.5 km of light cable (L12): dummy NAP boxes so that no stretch is over 2 km as the PMI counts it', () => {
  const r = along(8.5, 'L12', { every: 5, loop: 10, add: 20 });
  assert.ok(r.at.length >= 4, `at least four for 9.35 km of cable in the PMI: ${r.at}`);
  assert.ok(r.stretches.every((m) => m <= 2000), `every stretch within 2 km: ${r.stretches}`);
  assert.deepEqual(r.over, []);
});

test('8.5 km of 12C figure 8 (F12): hybrid closures so that no stretch is over 4 km as the PMI counts it', () => {
  const r = along(8.5, 'F12', { every: 5, loop: 10, add: 20 });
  assert.equal(r.at.length, 2, `two for 9.35 km of cable in the PMI: ${r.at}`);
  assert.ok(r.stretches.every((m) => m <= 4000), `every stretch within 4 km: ${r.stretches}`);
});

test('no allowance: 1.9 km of light cable needs none, 2.1 km one; a pole marked No closure is never taken (the pole before)', () => {
  assert.deepEqual(along(1.9, 'L12', { span: 100 }).at, [], '1.9 km: none');
  const r = along(2.1, 'L12', { span: 100 }); assert.deepEqual(r.at, ['p20'], '2.1 km: one, at the last pole within 2 km');
  assert.deepEqual(along(2.1, 'L12', { span: 100, no: ['p20'] }).at, ['p19'], 'No closure on it: the pole before');
});

test('a span longer than the limit: placed at the first pole after it, and said (what can\'t be met)', () => {
  const ids = ['s0', 'p1', 'p2', 'p3'], seg = [500, 2600, 300], A = C.along.clo([{ ids, seg, loop: [0, 0, 0, 0], lim: 2000, joint: () => false, ok: (id) => id !== 's0', add: 0 }]);
  assert.equal(A.over.length, 1); assert.equal(A.over[0].m, 2600, `${JSON.stringify(A.over)}`);
});

/* ---- the splicing page: a new cable in one piece (no enclosure along it), as the app hands it to the page ---- */
const LAT0 = 12.4, LON0 = 122.3, M = 6371000 * Math.PI / 180;
function line(L, cab, size, ex) {
  const recs = [], ids = [];
  const rec = (id, element, poleId, n) => { recs.push({ id, element, poleId, status: element === 'Site' ? 'New' : 'Proposed', siteKind: element === 'Site' ? 'Tower' : '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '',
    lat: LAT0 + n / M, lon: LON0, boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' } }); ids.push(id); };
  rec('s0', 'Site', 'DEMO SITE / DMO971', 0);
  const xs = []; for (let x = 50; x < L; x += 100) xs.push(x); xs.push(L); xs.forEach((x) => rec(`e${x}`, 'Pole', `PP-${9000 + Math.round(x / 50)}`, x));
  return { id: 'DEMO ONE PIECE', name: 'DEMO ONE PIECE', site: 'DEMO SITE', refNames: [], records: recs,
    title: { company: 'DEMO CONTRACTOR', project: 'DEMO ONE PIECE', planId: '', site: 'DEMO SITE', exchange: '', dwgNo: '', date: '2026-12-01', note: '', sign: [] },
    runs: [{ fid: 'r1', n: 1, ex: !!ex, size, cab, fam: '', notSet: false, fpt: 12, cid: '', len: L, path: ids, sizes: [12, 24, 48, 72, 96, 144] }] };
}
const notes = (host) => { const r = PIPE.recompute(AK.fromApp(host), null, { stage: 'plan' }); return r.ctx.J.strOver.map((o) => `${o.len} ${o.k}/${o.every / 1000}`); };

test('the splicing page: a new cable in one piece longer than its distance is said (before: nothing); an existing one never', () => {
  const l = notes(line(8550, 'L12', 12)), f = notes(line(8550, 'F12', 12));
  assert.equal(l.length, 1, `a light cable: one note: ${l}`); assert.match(l[0], / dnap\/2$/);
  assert.equal(f.length, 1, `a 12C figure 8: one note: ${f}`); assert.match(f[0], / closure\/4$/);
  assert.deepEqual(notes(line(1900, 'L12', 12)), [], '1.9 km: none');
  assert.deepEqual(notes(line(8550, 'F12', 12, true)), [], 'an existing cable: none');
});

test('Plan style › Automatic closures: On to start with, and a style saved before it reads On', () => {
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.match(src, /aclo: \{ auto: true \}/, 'PL_DEF: On');
  assert.match(src, /aclo: \{ auto: Ac\.auto !== false \}/, 'plStyle(): only an Off saved by the user is Off');
  assert.match(src, /svPurpose\(\) === 'As-plan' && !isAcc\(\)/, 'an As-Plan only (not As-Built, not PAT/FAT)');
});
