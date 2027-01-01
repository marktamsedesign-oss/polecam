/* Regression test. The owner, 30 Dec 2026: "On the Access ODF, allow also to add a OPM and OTDR Test on either ODF ports of both ends since it is connected, then we can assume that the result is the same so the app just copy the input from one end to the another with note
   where it came from. add also budget loss for access and core."
   Before: a connection's readings were typed on the connection's page only, and no loss budget was there on ACCESS and CORE.
   Found: 2026-12-30. Fixed in: Beta 7.86 / 2.45.88.
   The rules (modules/splice/linktest.js; the termination plan: splice.js ftpRows): a reading typed at a port is on the port at the other end too, with where it was typed; a port's own reading is never written over; taken off at its source, the copy goes; a copy whose
   other end is another port now is not read. The budget: the cable, a splice at each closure, a connector at each ODF (two more for each patch cord), the termination; the length read by OTDR in place of the route's; dB is the loss, dBm less the light source's level.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every number and name is made up.
   Run: node --test tests/regression/access-otdr-and-power-meter-at-both-ends.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), root = path.join(__dirname, '..', '..', 'app'), LT = require(path.join(root, 'modules/splice/linktest.js')), H = require('./_splice.cjs'), PIPE = require(path.join(root, 'modules/splice/pipe.js'));
const A = 'site1|5', B = 'site2|9', r = (o, p, d) => ({ otdr: o || '', opm: p || '', date: d || '2026-12-30' });
test('typed at one end: on both, with where it was typed; its own reading there is kept', () => {
  const put = (R, k, o, p, d) => LT.put(R, k, { o, p, date: d || '2026-12-30' }, 1), see = (R, k, far) => { const x = LT.at(R, k, far); return x && [x.otdr, x.opm, x.from, x.fo, x.fp]; }; let R = put({}, A, '1.25 km', '0.42 dB'); assert.deepEqual(R, { [A]: { ...r('1.25 km', '0.42 dB'), e: 1 } }, 'kept once'); assert.deepEqual(see(R, A, B), ['1.25 km', '0.42 dB', '', false, false]); assert.deepEqual(see(R, B, A), ['1.25 km', '0.42 dB', A, true, true]);
  /* typed again at the first: the other follows; one value typed at the other: that one is its own, the first keeps its own */
  R = put(R, A, null, '0.50 dB'); assert.deepEqual(see(R, B, A), ['1.25 km', '0.50 dB', A, true, true]); R = put(R, B, null, '0.61 dB'); assert.deepEqual([see(R, A, B), see(R, B, A)], [['1.25 km', '0.50 dB', '', false, false], ['1.25 km', '0.61 dB', A, true, false]]);
  /* the length typed at one end, the loss at the other: both have both */
  const M = put(put({}, A, '1 km', null), B, null, '0.4 dB'); assert.deepEqual([see(M, A, B), see(M, B, A)], [['1 km', '0.4 dB', B, false, true], ['1 km', '0.4 dB', A, true, false]]);
  /* taken off where it was typed: gone at both; the ports joined otherwise now: read from the port there now */
  assert.deepEqual(put(put({}, A, '1 km', null), A, '', null), {}); assert.equal(see(R, B, 'site3|1')[0], ''); assert.equal(LT.at({}, A, B), null); assert.deepEqual(see({ [A]: r('', '0.4 dB') }, B, A), ['', '0.4 dB', A, false, true], 'kept before beta 7.86'); const R0 = {}; put(R0, A, '1 km'); assert.deepEqual(R0, {}, 'what it is given stays');
});
test('the loss budget and what a reading says', () => {
  const R = LT.rates(null), b = LT.budget({ km: 2.4, splices: 3, patches: 0 }, R); assert.deepEqual([R.wl, b.rows.map((x) => [x.k, x.n, x.rate])], [1310, [['att', 2.4, 0.35], ['splice', 3, 0.15], ['coup', 2, 0.25], ['term', 1, 0.6]]]); assert.equal(b.db, -(2.4 * 0.35 + 0.45 + 0.5 + 0.6)); assert.equal(LT.budget({ km: 2.4, splices: 3, patches: 1 }, R).db, b.db - 0.5, 'a patch cord: two connectors more');
  const o = LT.budget({ km: 2.4, splices: 3, patches: 0 }, R, LT.kmOf('2600 m')); assert.deepEqual([o.km, o.kmBy, o.db], [2.6, 'otdr', -2.46]); const n = LT.budget({ km: null, splices: 1 }, R); assert.deepEqual([n.ok, n.db], [false, null]); assert.match(n.why, /no length/); assert.equal(LT.budget({ km: null, splices: 1 }, R, 1).ok, true);
  assert.deepEqual(LT.ratesOwn(LT.rates({ wl: 1550, splice: '0,1', coup: 0.25 })), { wl: 1550, splice: 0.1 }); assert.equal(LT.ratesOwn(LT.rates({})), null); assert.equal(LT.budget({ km: 1, splices: 0 }, LT.rates({ wl: 1550 })).rows[0].rate, 0.25);
  assert.deepEqual(LT.loss('0.42 dB', R), { v: -0.42, un: 1, la: -0.42, need: false }); assert.equal(LT.loss('-0.42', R).la, -0.42); assert.equal(LT.loss('18.2 dBm', R).need, true); assert.equal(LT.loss('-18.2 dBm', LT.rates({ ref: -15 })).la, -3.2); assert.equal(LT.loss('', R), null); assert.deepEqual([LT.over(-3, -2.5), LT.over(-2.5, -2.5), LT.over(null, -2)], [true, false, false]); assert.equal(LT.dB(-3.2), '−3.20 dB');
  assert.deepEqual(LT.sum([r('1.2 km', '0.4 dB', '2026-12-01'), null, r('1250 m', '0.7 dB', '2026-12-30')]), { date: '2026-12-30', loss: 0.7, otdr: '1250 m', opm: '0.7 dB' }); assert.equal(LT.sum([null]), null);
});
test('the termination plan and its file: on both ends, the copy says where it was read; one copied from another port now: not there', () => {
  const b = H.F.build(); b.meta.net = 'ACCESS'; const pr = H.AK.fromApp(H.F.hostData(b)), An = Object.assign(H.AK.freshAnswers(pr), { start: 'd7pp20', started: true, to: ['d7site01', 'd7site02'], toDone: true, count: 3, countDone: true }), run = (read) => PIPE.recompute(pr, { A: { ...An, read } }, { stage: 'built' });
  const r0 = run({}), f0 = r0.ftp.find((x) => x.far && x.port != null && /P\d+$/.test(x.far)), cn = r0.ctx.J.conns.find((c) => (c.leg.portsA || []).length && (c.leg.portsB || []).length), ka = `${cn.start}|${cn.leg.portsA[0]}`, kb = `${cn.end}|${cn.leg.portsB[0]}`; assert.ok(f0 && cn); assert.ok(r0.ftp.every((x) => !x.breakRem));
  const f = run(LT.put({}, kb, { o: '1.25 km', p: '0.42 dB', date: '2026-12-30' }, 1)).ftp, at = (k) => f.find((x) => `${x.at}|${x.port}` === k); assert.deepEqual([at(ka).otdr, at(ka).opm, at(kb).otdr, at(kb).opm, at(ka).date], ['1.25 km', '0.42 dB', '1.25 km', '0.42 dB', '2026-12-30']); assert.equal(at(kb).breakRem, '', 'read there itself'); assert.match(at(ka).breakRem, new RegExp(`^READ AT .+ P${cn.leg.portsB[0]}$`)); assert.ok(PIPE.ftpCsv(f).includes(at(ka).breakRem));
  const f3 = run({ [ka]: r('1 km', '1 dB') }).ftp; assert.equal(f3.find((x) => `${x.at}|${x.port}` === ka).opm, '1 dB'); assert.ok(f3.every((x) => !x.breakRem), 'as before 7.86: typed on the connection');
});
test('the workbook: a row for each port, from its start to its end', () => {
  const S = LT.sheets([{ no: 1, name: 'Conn 1', a: 'DEMO NORTH', b: 'DEMO SOUTH', w: { km: 2.4, splices: 3, patches: 0 }, rows: [{ pa: 1, pb: 9, f: 1, r: r('', '0.42 dB'), at: 'DEMO SOUTH P9' }, { pa: 2, pb: 10, f: 2, r: r('', '4 dB'), at: 'DEMO NORTH P2' }, { pa: 3, pb: 11, f: 3, r: null, at: '' }] }], null, { name: 'DEMO SITE', built: true })[0], v = (i) => S.rows[i].map((c) => c.v);
  assert.equal(v(3).length, 17); assert.deepEqual([v(4)[1], v(4)[2], v(4)[4], v(4)[10], v(4)[13], v(4)[14], v(4)[16]], ['DEMO NORTH', 'P1', 'P9', -2.39, -0.42, 'Within the budget', 'DEMO SOUTH P9']); assert.equal(v(5)[14], 'Over the budget'); assert.equal(v(6)[14], 'Not read yet');
});
