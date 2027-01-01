/* Regression test (the owner, 25 Dec 2026: "flag if the result is in dbm instead of dB"; "Accept both, by the unit read"). What the user had: every reading was taken as dBm.
   Found: 2026-12-25. Fixed in: Beta 7.79 / 2.45.81.
   The rule: a trial in dBm: loss = the average less the reference level; in dB: the average itself, no reference needed; one of each at a port: no loss, flagged; the Excel form says the same with its formulas, and a test
   all in dBm gives the form it always gave. The reader (modules/odn/meter.js): segment digits of made-up screens; the unit from its letters and their shape; two text readings must agree; where the readers do not
   agree nothing is said.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every number is made up.
   Run: node --test tests/regression/odn-power-meter-in-dbm-and-db.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..', 'app'), L = require(path.join(root, 'modules/odn/loss.js')), M = require(path.join(root, 'modules/odn/meter.js'));
const row = (r, p) => { const q = r.rows[p - 1]; return [q.avg, q.la, q.mix, q.over]; };

test('the loss in both units, and a port that mixes them', () => {
  const r = L.read({ ref: 3, t: { 1: [-19, -19.2], 2: [-16.2, null], 3: [-19, -16.1], 4: [-25, null] }, u: { 2: [1, null], 3: [0, 1] } }, 16, -20);
  assert.deepEqual([1, 2, 3, 4].map((p) => row(r, p)), [[-19.1, -22.1, false, true], [-16.2, -16.2, false, false], [null, null, true, false], [-25, -28, false, true]]); assert.deepEqual([r.n, r.mix, r.over, r.need, r.dB], [4, [3], [1, 4], false, false]);
  const d = L.read({ un: 1, t: { 1: [-16, -16.2], 2: [-19, null] }, u: { 2: [0, null] } }, 16, -20); assert.deepEqual([row(d, 1), row(d, 2)], [[-16.1, -16.1, false, false], [-19, null, false, false]]); assert.deepEqual([d.need, d.dB], [true, false], 'the one in dBm still needs the reference'); assert.equal(L.read({ un: 1, t: { 1: [-16, null] } }, 16, -20).need, false);
  assert.deepEqual(L.readings(r.rows[2]), ['-19.00 dBm', '-16.10 dB']); assert.deepEqual(L.readings(r.rows[0]), ['-19.00', '-19.20 dBm']);
});

test('the numbers and units a text reader’s words give', () => {
  const p = (...t) => { const r = M.parse(t.map((x) => (typeof x === 'string' ? { text: x, conf: 90, h: 40 } : x))); return r && [r.v, r.u]; };
  assert.deepEqual(p('1490 nm', '-19.05 dBm'), [-19.05, 'dBm']); assert.deepEqual(p('−16,23 dB'), [-16.23, 'dB']); assert.deepEqual(p('-29 .97 d8m'), [-29.97, 'dBm']); assert.deepEqual([p('-29.544B'), p('-29.544Bm'), p('-9.124 dB')], [[-29.54, 'dB'], [-29.54, 'dBm'], [-9.124, 'dB']], 'the d of the unit taken for a 4'); assert.equal(p('-29.544'), null, 'a third decimal with no unit after it: not taken'); assert.deepEqual(p({ text: '-21.77 dB', conf: 90, h: 60 }, { text: 'REF -3.00 dBm', conf: 95, h: 20 }), [-21.77, 'dB'], 'not the reference'); assert.equal(p('REF -3.00 dBm'), null); assert.equal(p('OPTICAL POWER METER', '1310 nm', '100 %'), null); assert.equal(p('99.50 dBm'), null, 'no power meter shows that');
  assert.deepEqual(['dBm', 'dB', 'd8m', 'dBrn', '0B', 'CW', 'nm', 'HOLD', 'ADB'].map(M.unitOf), ['dBm', 'dB', 'dBm', 'dBm', 'dB', '', '', '', '']);
  const w = (t, n, wide) => M.unitWord({ n, wide }, t); assert.deepEqual([w('dBm', 3, 2.6), w('dB', 2, 1.5), w('dB', 3, 2.6), w('dBm', 2, 1.4), w('3.00 dBm', 9, 6), w('dBm/dB', 6, 5)], ['dBm', 'dB', '', '', '', ''], 'the letters read and their shape must agree');
});

test('the two readers: alike: sure; not alike: nothing; one text reading alone: nothing', () => {
  const s = (v, bars, sure) => ({ v, bars, sure, dot: true }), t = (v, conf) => ({ v, conf, by: '' }); assert.deepEqual(M.join(s(-19.05, true, 0.9), t(-19.05, 90), 'dBm'), { v: -19.05, u: 'dBm', sure: true }); assert.equal(M.join(s(-19.05, true, 0.8), t(-19.65, 90), 'dBm'), null); assert.deepEqual(M.join(s(-36, false, 1), t(-16, 90), 'dB'), { v: -16, u: 'dB', sure: false }, 'printed digits: the text reader'); assert.equal(M.join(null, null, ''), null);
  const q = (v, by) => ({ v, u: by || '', by: by || '', conf: 90 }); assert.equal(M.agree([q(-19.05)]), null); assert.equal(M.agree([q(-19.05), q(-19.65)]), null); assert.deepEqual([M.agree([q(-19.05, 'dBm'), q(-19.05, 'dBm'), null]).v, M.agree([q(-19.05, 'dBm'), q(-19.05, 'dBm')]).by], [-19.05, 'dBm']);
  assert.deepEqual(['19.05', '-9.8', '1905', '-7.123', '196.05', '19', '1.2.3'].map((x) => (M.value(x) || {}).v), [19.05, -9.8, 19.05, -7.123, undefined, undefined, undefined]);
});

test('(beta 7.80) a photo for each trial: which is missing, what each says beside its own trial, in the Excel summary', () => {
  const h = { ref: 3, t: { 1: [-19.05, -19.12], 2: [-18.05, null], 4: [-20, -20.1] }, ph: { 1: 'opmpa1', '1.1': 'opmpa2', 2: 'opmpa3', 4: 'opmpa4', 5: 'opmpa5' }, pr: { 1: [-19.05, 'dBm'], '1.1': [-19.05, 'dBm'], 2: [-28.95, 'dBm'], 4: [-20.1, 'dBm'], 5: [-21, 'dB'] } }, r = L.read(h, 16, -22.9), x = { h, r }, say = (p, i) => { const q = L.photoOf(h, r.rows[p - 1], i); return q && q.k; };
  assert.deepEqual([say(1, 0), say(1, 1), say(2, 0), say(2, 1), say(4, 0), say(5, 0), say(3, 0)], ['same', 'other', 'other', null, 'same', 'new', null], 'a port with one photo: it is of either trial, as before'); assert.equal(L.photoOf({ ...h, pr: { 2: [-18.05, 'dB'] } }, r.rows[1], 0).k, 'unit'); assert.equal(L.photoOf({ ...h, pr: { 2: 0 } }, r.rows[1], 0), null, 'Keep mine');
  const m = L.noPhoto(x); assert.deepEqual(m, [{ p: 4, i: 1 }]); assert.equal(L.trialSay(x, m), 'port 4, trial 2'); assert.equal(L.trialSay(x, [{ p: 1, i: 0 }, { p: 1, i: 1 }, { p: 2, i: 0 }, { p: 4, i: 0 }]), 'port 1, 2; port 4, trial 1'); assert.deepEqual(L.phKeys(h, 16), ['1', '1.1', '2', '4', '5']); assert.deepEqual(L.phKeys(h, 1), ['1', '1.1']);
});
