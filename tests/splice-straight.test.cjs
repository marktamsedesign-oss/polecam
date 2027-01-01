/* (stage 36, item 136) The splicing page's straight splices by the cable's type (modules/splice/pipe.js: UIjoinCore's straight splice rule), headless,
   as the page and the app's One PDF compute them. The owner: "double check also on the automatic closure creation is set to not exceed 2km for light
   cables and 4km for the non light cables. closure type for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures".
   Made-up lines (every name, ID and place made up): a new site, then proposed poles 100 m apart along one new cable, an enclosure every 500 m (at
   450 m, 950 m …), the cable 1.9, 2.1, 4.2 or 8.5 km long:
   - a light cable (L12) with dummy NAPs: straight spliced at the last dummy NAP before 2 km of it uncut (none on 1.9 km); a 72C figure 8 (F72)
     with hybrid closures: at the last one before 4 km (none on 1.9 and 2.1 km); every stretch uncut within its distance;
   - a light cable with hybrid closures only: at one every 2 km too (before: 4 km); a 24C figure 8 with dummy NAPs only: none (a dummy NAP is not
     its closure), a note that it runs 4.2 km uncut (a hybrid closure every 4 km); a light cable with nowhere before 2 km: the first one after,
     the note (a dummy NAP every 2 km);
   - the lengths as the page measures them: its pieces' (the spans as the plan writes them, with their allowance, and the loops);
   - the user's switch kept either way; the project setting (Straight splice the main every … km) the distances: dummy NAP for a light cable,
     hybrid closure for any other; a cable with no type (drawn on the page) as before; with the app's cable list (PoleCore) the same.
   Run: node --test tests/splice-straight.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const V = path.resolve(__dirname, '..', 'app', 'modules', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const AK = globalThis.Ask;
const LAT0 = 12.4, LON0 = 122.3, M = 6371000 * Math.PI / 180; // (a made-up spot; north along a meridian: n metres apart as the page measures them)

/** A made-up line as the app hands it to the page: a new site, poles at 50, 150 … m and the end at L; kindAt(x): 'dnap' | 'closure' | '' at x m. */
function line(L, cab, size, kindAt, o) {
  o = o || {}; const recs = [], ids = [];
  const rec = (id, element, poleId, n, kw) => { const r = { id, element, poleId, status: element === 'Site' ? 'New' : 'Proposed', siteKind: element === 'Site' ? 'Tower' : '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '',
    lat: LAT0 + n / M, lon: LON0, boq: { odf: '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' }, ...(kw || {}) }; recs.push(r); ids.push(id); return r; };
  rec('s0', 'Site', 'DEMO SITE / DMO970', 0);
  const xs = []; for (let x = 50; x < L; x += 100) xs.push(x); xs.push(L);
  xs.forEach((x) => { const k = kindAt(x), r = rec(`e${x}`, 'Pole', `PP-${9000 + x / 50}`, x, k === 'closure' ? { closure: true, closureId: `CL-${9000 + x / 50}` } : k === 'dnap' ? { nap: true, napId: `DNP-${9000 + x / 50}` } : {});
    if (k === 'closure') Object.assign(r.boq, { clo: '72C', cloSt: 'New' }); if (k === 'dnap') Object.assign(r.boq, { napType: 'Dummy NAP', napSt: 'New' }); });
  return { id: 'DEMO STRAIGHT', name: 'DEMO STRAIGHT', site: 'DEMO SITE', refNames: [], records: recs,
    title: { company: 'DEMO CONTRACTOR', project: 'DEMO STRAIGHT', planId: '', site: 'DEMO SITE', exchange: '', dwgNo: '', date: '2026-12-01', note: '', sign: [] },
    runs: [{ fid: 'r1', n: 1, ex: false, size, cab, fam: '', notSet: false, fpt: 12, cid: '', len: L, path: ids, sizes: [12, 24, 48, 72, 96, 144], ...(o.run || {}) }] };
}
const every500 = (k) => (x) => (x % 500 === 450 ? k : '');
const only = (k, at) => (x) => (at.includes(x) ? k : '');
/** The rule's answer: the enclosures straight spliced (at x m: dnap | closure, its distance, the user's or the app's), the notes. */
function rule(host, A) {
  const P = AK.fromApp(host), r = PIPE.recompute(P, A ? { v: 2, A: Object.assign(AK.freshAnswers(P), A) } : null, { stage: 'plan' }), J = r.ctx.J;
  const on = [...J.strS].filter(([, v]) => v.on).map(([id, v]) => (v.user ? `${id.slice(1)} user` : `${id.slice(1)} ${v.k}/${v.every / 1000}${v.late ? ' late' : ''}${v.light ? ' light' : ''}`)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  return { on, off: [...J.strS].filter(([, v]) => !v.on).map(([id, v]) => `${id.slice(1)}${v.user ? ' user' : ''}`), over: J.strOver.map((o) => `${o.len} ${o.k}/${o.every / 1000}`), J };
}
/** Each stretch uncut along the line (m): from the start to each straight splice, between them, to the end. */
const stretches = (L, on) => { const c = [0, ...on.map((s) => parseInt(s, 10)), L]; return c.slice(1).map((x, i) => x - c[i]); };

test('a light cable (L12) with dummy NAPs: straight spliced at the last one before 2 km uncut; 1.9 / 2.1 / 4.2 / 8.5 km', () => {
  const want = { 1900: [], 2100: ['1950 dnap/2 light'], 4200: ['1950 dnap/2 light', '3950 dnap/2 light'], 8500: ['1950 dnap/2 light', '3950 dnap/2 light', '5950 dnap/2 light', '7950 dnap/2 light'] };
  for (const L of [1900, 2100, 4200, 8500]) {
    const r = rule(line(L, 'L12', 12, every500('dnap')));
    assert.deepEqual(r.on, want[L], `${L / 1000} km`); assert.deepEqual(r.over, [], `${L / 1000} km: no note`);
    assert.ok(stretches(L, r.on).every((m) => m <= 2000), `${L / 1000} km: every stretch within 2 km: ${stretches(L, r.on)}`);
  }
});

test('a 72C figure 8 (F72) with hybrid closures: straight spliced at the last one before 4 km uncut; 1.9 / 2.1 / 4.2 / 8.5 km', () => {
  const want = { 1900: [], 2100: [], 4200: ['3950 closure/4'], 8500: ['3950 closure/4', '7950 closure/4'] };
  for (const L of [1900, 2100, 4200, 8500]) {
    const r = rule(line(L, 'F72', 72, every500('closure')));
    assert.deepEqual(r.on, want[L], `${L / 1000} km`); assert.deepEqual(r.over, [], `${L / 1000} km: no note`);
    assert.ok(stretches(L, r.on).every((m) => m <= 4000), `${L / 1000} km: every stretch within 4 km: ${stretches(L, r.on)}`);
  }
});

test('by the cable, not the enclosure: a light cable with hybrid closures only every 2 km; a 24C figure 8 with dummy NAPs only none, its note', () => {
  let r = rule(line(4200, 'L12', 12, every500('closure')));
  assert.deepEqual(r.on, ['1950 closure/2 light', '3950 closure/2 light'], 'a light cable: within 2 km at its closures (before: 4 km, 3950 only)');
  r = rule(line(8500, 'L12', 12, every500('closure')));
  assert.ok(stretches(8500, r.on).every((m) => m <= 2000), `8.5 km of light cable, closures only: within 2 km (${r.on})`);
  r = rule(line(4200, 'F24', 24, every500('dnap')));
  assert.deepEqual(r.on, [], 'a 24C figure 8: not at its dummy NAPs (before: 1950 and 3950)');
  assert.deepEqual(r.over, ['4200 closure/4'], 'said: 4.2 km uncut, a hybrid closure every 4 km');
  r = rule(line(2100, 'F24', 24, every500('dnap')));
  assert.deepEqual([r.on, r.over], [[], []], '2.1 km of a 24C figure 8: within its 4 km');
});

test('a light cable with nowhere before 2 km: the first one after it, and the note (a dummy NAP every 2 km)', () => {
  const r = rule(line(4200, 'L12', 12, only('dnap', [450, 3950])));
  assert.deepEqual(r.on, ['450 dnap/2 light', '3950 dnap/2 late light'], 'the last before 2 km, then the first after it');
  assert.deepEqual(r.over, ['3500 dnap/2'], 'the 3.5 km between them said, with a light cable\'s distance');
});

test('the lengths: the page\'s pieces (the spans as the plan writes them, with their allowance, and the loops), not the straight distance', () => {
  // 1.9 km of light cable on the ground, 2.11 km as the PMI counts it (10 % allowance, a 20 m loop at 950 m): straight spliced, at 1450 m (1.615 km counted)
  const L = 1900, h = line(L, 'L12', 12, every500('dnap')), ids = h.runs[0].path;
  const segW = ids.slice(1).map((id, i) => Math.round((parseInt(id.slice(1), 10) - (i ? parseInt(ids[i].slice(1), 10) : 0)) * 1.1)), loopW = ids.map((id) => (id === 'e950' ? 20 : 0));
  assert.deepEqual(rule(h).on, [], 'measured straight: 1.9 km, none');
  const r = rule(line(L, 'L12', 12, every500('dnap'), { run: { segW, loopW } }));
  assert.deepEqual(r.on, ['1450 dnap/2 light'], 'as the PMI counts it: more than 2 km, straight spliced');
  const v = r.J.strS.get('e1450'); assert.equal(v.len, 1615, 'its stretch: 1450 m × 1.1 + the 20 m loop');
});

test('the user\'s switch kept either way; the project setting gives the distances, a dummy NAP\'s for a light cable, a hybrid closure\'s for the others', () => {
  let r = rule(line(4200, 'L12', 12, every500('dnap')), { str: { e950: true, e2950: false } });
  assert.deepEqual(r.on, ['950 user', '2450 dnap/2 light'], 'on at 950 m (the user\'s), then the last before 2 km after it, not 2950 m (the user\'s off)');
  assert.ok(r.off.includes('2950 user'), 'off at 2950 m, as the user set it');
  r = rule(line(4200, 'L12', 12, every500('dnap')), { strKm: { dnap: 1.2, clo: 3.2 } });
  assert.deepEqual(r.on, ['950 dnap/1.2 light', '1950 dnap/1.2 light', '2950 dnap/1.2 light', '3950 dnap/1.2 light'], 'a light cable: every 1.2 km (the dummy NAP\'s setting)');
  r = rule(line(8500, 'F72', 72, every500('closure')), { strKm: { dnap: 1.2, clo: 3.2 } });
  assert.deepEqual(r.on, ['2950 closure/3.2', '5950 closure/3.2'], 'a 72C: every 3.2 km (the hybrid closure\'s setting)');
});

test('a cable with no type (drawn on the page, a made-up demo) as before: a dummy NAP within 2 km or a hybrid closure within 4 km', () => {
  assert.deepEqual(rule(line(4200, '', 12, every500('dnap'))).on, ['1950 dnap/2', '3950 dnap/2']);
  assert.deepEqual(rule(line(4200, '', 12, every500('closure'))).on, ['3950 closure/4']);
});

test('with the app\'s cable list loaded (the app\'s own window: PoleCore\'s CABLES, a light cable by its family) the same', () => {
  const want = [['L12', 12, 'dnap', 8500], ['L12', 12, 'closure', 4200], ['F72', 72, 'closure', 8500], ['F24', 24, 'dnap', 4200]].map(([c, s, k, L]) => rule(line(L, c, s, every500(k))));
  const had = globalThis.PoleCore; globalThis.PoleCore = require('../app/core.js');
  try {
    assert.equal(globalThis.PoleCore.CABLES.L12.fam, 'light');
    const got = [['L12', 12, 'dnap', 8500], ['L12', 12, 'closure', 4200], ['F72', 72, 'closure', 8500], ['F24', 24, 'dnap', 4200]].map(([c, s, k, L]) => rule(line(L, c, s, every500(k))));
    assert.deepEqual(got.map((r) => [r.on, r.over]), want.map((r) => [r.on, r.over]));
  } finally { if (had === undefined) delete globalThis.PoleCore; else globalThis.PoleCore = had; }
});
