/* Regression test (ODN session 2, D2). What it guards: the cable ID's letter follows the project's network type (C for CORE, A for ACCESS; ODN's D ready
   but not filled in yet), and an ID typed by the owner's template (capacity, letter, territory, Y + year, the year's number, leg) is checked and a
   fix suggested. The ID stays free text for every type: nothing is ever blocked, and a name of the user's own is not said anything about.
   Found: 2026-12-23. Fixed in: Beta 7.72 / 2.45.73 (new with it).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every ID is made up.
   Run: node --test tests/regression/cable-id-letter-and-checker.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const K = require('../../app/modules/cableid/cableid.js');
const kinds = (id, o) => K.check(id, o).L.map((x) => x.k);

test('the letter: CORE C, ACCESS A (and a project with no type); ODN has D ready, not filled in', () => {
  assert.deepEqual(K.letter('core'), { letter: 'C', fill: true }); assert.deepEqual(K.letter('access'), { letter: 'A', fill: true }); assert.deepEqual(K.letter(undefined), { letter: 'A', fill: true });
  assert.deepEqual(K.letter('odn'), { letter: 'D', fill: false }); assert.equal(K.FLAGS.odnLetter, false);
  assert.equal(K.suggest({ size: 72, net: 'core', terr: 'T7', year: 2026, no: 12 }), '72C7Y26-00012'); assert.equal(K.suggest({ size: 24, net: 'access', terr: 3, year: 26, no: 1, leg: 'L2' }), '24A3Y26-00001L2');
  assert.equal(K.suggest({ size: 12, net: 'odn', terr: 7, year: 26, no: 5 }), '127Y26-00005', 'ODN: no letter yet');
  K.FLAGS.odnLetter = true; try { assert.equal(K.suggest({ size: 12, net: 'odn', terr: 7, year: 26, no: 5 }), '12D7Y26-00005', 'the code is ready for D'); } finally { K.FLAGS.odnLetter = false; }
});
test('an ID that fits the template: nothing said', () => {
  assert.deepEqual(K.check('72A7Y25-00001L1', { size: 72, net: 'access' }), { shape: true, L: [], fix: '' });
  assert.deepEqual(K.check('144C3Y26-00120L12', { size: 144, net: 'core' }), { shape: true, L: [], fix: '' });
  assert.deepEqual(K.check('24A7Y26-00001', { size: 24, net: 'access', appLeg: true }), { shape: true, L: [], fix: '' }, 'where the app writes the leg after it');
});
test('each part that does not fit is said, with the ID put right', () => {
  const one = (id, o, k, fix) => { const r = K.check(id, o); assert.deepEqual(r.L.map((x) => x.k), [k], id); assert.ok(r.L[0].say.length > 10); assert.equal(r.fix, fix, id); };
  one('48A7Y25-00001L1', { size: 72, net: 'access' }, 'cap', '72A7Y25-00001L1'); one('72A7Y25-00001L1', { size: 72, net: 'core' }, 'letter', '72C7Y25-00001L1');
  one('72A7Y2025-00001L1', { size: 72, net: 'access' }, 'year', '72A7Y25-00001L1'); one('72A7Y25-001L1', { size: 72, net: 'access' }, 'no', '72A7Y25-00001L1');
  one('72A7Y25-00001', { size: 72, net: 'access' }, 'leg', '72A7Y25-00001L1'); one('72A7Y25-00001L', { size: 72, net: 'access' }, 'leg', '72A7Y25-00001L1');
  one('72A7Y25-00001L1', { size: 72, net: 'access', appLeg: true }, 'leg', '72A7Y25-00001');
  assert.deepEqual(kinds('48C7Y2025-12', { size: 72, net: 'access' }), ['cap', 'letter', 'year', 'no', 'leg']); assert.equal(K.check('48C7Y2025-12', { size: 72, net: 'access' }).fix, '72A7Y25-00012L1', 'all of them at once');
});
test('what cannot be told is said with no fix made up', () => {
  for (const id of ['72A7Y5-00001L1', '72A7Y25-1234567L1', '72AY25-00001L1', '72A7Y25L1']) { const r = K.check(id, { size: 72, net: 'access' }); assert.ok(r.L.length, id); assert.equal(r.fix, '', id); }
});
test('ODN: the letter is not asked for yet; free text of any type is never said anything about', () => {
  assert.deepEqual(kinds('12A7Y26-00001L1', { size: 12, net: 'odn' }), []); assert.deepEqual(kinds('12D7Y26-00001L1', { size: 12, net: 'odn' }), []);
  for (const id of ['', 'FEEDER 1', 'LMR-0002', '72E-0901', 'MADE-UP CABLE 3', '72E-0701-L2']) for (const net of ['core', 'access', 'odn']) assert.deepEqual(K.check(id, { size: 72, net }), { shape: false, L: [], fix: '' }, id);
});
