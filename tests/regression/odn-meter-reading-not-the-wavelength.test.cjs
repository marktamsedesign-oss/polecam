/* Which number of a power meter's screen is the reading (the owner, 26 Dec 2026: "reader accuracy is not so much, it is confuse and treat 1310, 1490 or 1550 as the reading. it does not detect the number OPM reading and if
   it is in db or dbm"; "PON meter, several rows"). The words of the screen as the reader finds them, with their places, in; the reading, its unit and its wavelength out. No picture is read here.
   Before: 1310, 1490 or 1550 could be taken as -13.10, 14.90, 15.50.
   Found: 2026-12-26. Fixed in: Beta 7.81 / 2.45.83.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Every screen is made up. */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), M = require(path.join(__dirname, '..', '..', 'app', 'modules/odn/meternet.js'));
/** [word, its middle x, y, width, height] */
const say = (L, nm, c) => { const r = M.reading(L.map(([t, x, y, w, h]) => ({ t, c: c || 0.9, cx: x, cy: y, w, h, a: 0 })), nm || 1490); return r && [r.v, r.u, r.nm, r.rows.map((x) => [x.nm, x.low ? 'low' : x.v])]; };
const turn = (L, deg) => { const a = deg * Math.PI / 180; return L.map(([t, x, y, w, h]) => ({ t, c: 0.9, cx: x * Math.cos(a) - y * Math.sin(a), cy: x * Math.sin(a) + y * Math.cos(a), w, h, a })); };
test('a wavelength is never the reading, however large it is; alone, nothing is read', () => {
  for (const w of [850, 1300, 1310, 1490, 1550, 1577, 1625, 1650]) { assert.deepEqual(say([[`${w}`, 120, 40, 200, 80], ['nm', 250, 60, 40, 24], ['-19.05', 120, 150, 160, 60], ['dBm', 230, 165, 40, 24]]), [-19.05, 'dBm', w, []]); assert.equal(say([[`${w}`, 120, 40, 200, 80], ['nm', 250, 60, 40, 24]]), null); assert.equal(say([[`${w}nm`, 120, 40, 240, 80]]), null); assert.equal(say([[`${w}`, 120, 40, 200, 80]]), null, 'without its nm too'); }
  assert.deepEqual(say([['1310', 100, 30, 100, 30], ['nm', 170, 34, 30, 20], ['175.2', 150, 80, 120, 40], ['uW', 240, 80, 30, 20], ['-07.56', 150, 150, 240, 70], ['dBm', 300, 170, 40, 25]]), [-7.56, 'dBm', 1310, []], 'the watts are not it either');
});
test('its unit: after it, over it, once for the whole screen; dB and dBm apart; none seen: none said', () => {
  assert.deepEqual(say([['1550', 60, 30, 200, 80], ['-3.20', 90, 130, 100, 30], ['dB', 160, 134, 30, 14]]), [-3.2, 'dB', 1550, []]); assert.deepEqual(say([['-18.52dBm', 120, 60, 240, 50]]), [-18.52, 'dBm', 0, []]); assert.deepEqual(say([['dBm', 40, 10, 40, 18], ['-18.52', 120, 80, 200, 60]]), [-18.52, 'dBm', 0, []]); assert.deepEqual(say([['-18.52', 120, 80, 200, 60]]), [-18.52, '', 0, []]);
  assert.deepEqual(say([['-', 10, 80, 14, 8], ['18.52', 130, 80, 200, 60], ['dB', 260, 90, 30, 24]]), [-18.52, 'dB', 0, []], 'its minus apart from it');
});
test('the reference (REF) and other numbers of the screen are left out', () => {
  assert.deepEqual(say([['REF', 30, 130, 40, 20], ['-3.20', 90, 130, 100, 30], ['dBm', 160, 134, 30, 14], ['12.44', 90, 60, 200, 60], ['dB', 220, 66, 40, 20]]), [12.44, 'dB', 0, []]); assert.deepEqual(say([['14:32', 300, 10, 60, 16], ['82%', 360, 10, 40, 16], ['270Hz', 60, 10, 60, 16], ['-24.10', 120, 80, 220, 60], ['dBm', 260, 90, 40, 24]]), [-24.1, 'dBm', 0, []]);
});
const PON = [['1310nm', 60, 30, 100, 20], ['-21.02', 200, 30, 100, 30], ['dBm', 290, 34, 40, 16], ['1490nm', 60, 80, 100, 20], ['-18.52', 200, 80, 100, 30], ['dBm', 290, 84, 40, 16], ['1550nm', 60, 130, 100, 20], ['-9.87', 200, 130, 90, 30], ['dBm', 290, 134, 40, 16]];
test('a PON meter: a reading for each wavelength, the one asked for first; also under its wavelength, with "Low", one unit for all, the photo turned', () => {
  const all = [[1310, -21.02], [1490, -18.52], [1550, -9.87]]; assert.deepEqual(say(PON), [-18.52, 'dBm', 1490, all]); assert.deepEqual(say(PON, 1550), [-9.87, 'dBm', 1550, all]); assert.deepEqual(say(PON, 1577), [-21.02, 'dBm', 1310, all], 'not on the meter: its first one');
  const L = PON.map((x) => x.slice()); L[7][0] = 'Low'; assert.deepEqual(say(L), [-18.52, 'dBm', 1490, [[1310, -21.02], [1490, -18.52], [1550, 'low']]]); assert.deepEqual(say(L, 1550), [null, '', 1550, [[1310, -21.02], [1490, -18.52], [1550, 'low']]], 'no light at the one asked for: said, not another one in its place');
  assert.deepEqual(say(PON.filter((x, i) => x[0] !== 'dBm' || i === 2)), [-18.52, 'dBm', 1490, all], 'its unit once'); assert.deepEqual(say([['1310nm', 60, 20, 90, 14], ['-21.02', 160, 48, 120, 30], ['1490nm', 60, 90, 90, 14], ['-18.52', 160, 118, 120, 30], ['1550nm', 60, 160, 90, 14], ['-9.87', 160, 188, 110, 30], ['dBm', 280, 120, 40, 16]]), [-18.52, 'dBm', 1490, all], 'under it');
  for (const d of [-14, 14]) { const r = M.reading(turn(PON, d), 1490); assert.deepEqual([r.v, r.nm, r.rows.length], [-18.52, 1490, 3], `${d}°`); }
});
test('a row whose wavelength was not read: its number is not given to the wavelength over it; a row whose number was not read: another one\'s is not called sure', () => {
  const at = (L, nm) => M.reading(L.map(([t, x, y, w, h]) => ({ t, c: 0.95, cx: x, cy: y, w, h, a: 0 })), nm), L = PON.map((x) => x.slice()); L[6][0] = '1LO0Unm'; L[4][0] = '-6.78'; L[7][0] = '-26.44'; const r = at(L, 1490); assert.deepEqual([r.v, r.nm, r.sure, r.odd, r.rows.map((x) => [x.nm, x.v])], [-6.78, 1490, true, true, [[1310, -21.02], [1490, -6.78]]]);
  const q = at(PON.filter((x, i) => i !== 4), 1490); assert.deepEqual([q.nm, q.sure, q.odd], [1310, false, true]); const o = at(PON, 1577); assert.deepEqual([o.nm, o.sure, o.odd], [1310, true, undefined], 'one the meter does not have');
  const w = PON.map((x) => x.slice()); w[1][0] = 'Lo'; w[4][0] = '-6.78'; w[6][0] = '1LO0Unm'; w[7][0] = '-26.44'; const k = at(w, 1490); assert.deepEqual([k.v, k.nm], [-6.78, 1490], 'the one on its own row, not the largest');
  const u = PON.map((x) => x.slice()); u[2][0] = 'dB'; assert.deepEqual(at(u, 1310).rows.map((x) => x.u), ['dBm', 'dBm', 'dBm'], 'a meter shows its rows in one unit'); const c = PON.map((x) => x.slice()); c[3][0] = '1450nm'; assert.deepEqual([at(c, 1490).v, at(c, 1490).nm], [-18.52, 1490], 'no PON meter has a row of 1450');
});
test('a number that is what the watts under it say is in dBm, also where the m of its unit is cut off; a loss in dB stays in dB', () => {
  assert.deepEqual(say([['1310', 100, 30, 100, 30], ['nm', 170, 34, 30, 20], ['175.2', 150, 80, 120, 40], ['uW', 240, 80, 30, 20], ['-07.56', 150, 150, 240, 70], ['dB', 300, 170, 30, 25]]), [-7.56, 'dBm', 1310, []]); assert.deepEqual(say([['175.2', 150, 80, 120, 40], ['uW', 240, 80, 30, 20], ['-3.20', 150, 150, 240, 70], ['dB', 300, 170, 30, 25]]), [-3.2, 'dB', 0, []]);
});
test('letters mistaken for digits in a number are put right, and it is not called sure; a number with no point is not either', () => {
  const r = M.reading([{ t: '-1B.52', c: 0.9, cx: 100, cy: 50, w: 200, h: 60, a: 0 }, { t: 'dBm', c: 0.9, cx: 230, cy: 60, w: 40, h: 24, a: 0 }]); assert.deepEqual([r.v, r.sure], [-18.52, false]); const q = M.reading([{ t: '-1852', c: 0.9, cx: 100, cy: 50, w: 200, h: 60, a: 0 }, { t: 'dBm', c: 0.9, cx: 230, cy: 60, w: 40, h: 24, a: 0 }]); assert.deepEqual([q.v, q.sure], [-18.52, false]);
  const s = M.reading([{ t: '175.2uW', c: 0.9, cx: 100, cy: 20, w: 100, h: 24, a: 0 }, { t: '-7.56', c: 0.4, cx: 100, cy: 80, w: 200, h: 60, a: 0 }]); assert.deepEqual([s.v, s.u, s.sure], [-7.56, 'dBm', true], 'the same power in watts under it: sure, and in dBm');
});
test('the reader gives the same on a device without the fast steps (WebAssembly SIMD), both readers; the second one\'s files are whole, with their license', () => {
  const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), dir = path.join(__dirname, '../../app/modules/odn/'), src = fs.readFileSync(path.join(dir, 'meternet.js'), 'utf8'); assert.equal(M.fast, true);
  const box = { module: { exports: {} }, atob, performance }; box.globalThis = box; vm.createContext(box); vm.runInContext('var WebAssembly = undefined, self = undefined;', box); vm.runInContext(src, box); const S = box.module.exports; assert.equal(S.fast, false);
  const W = 200, H = 120, g = new Uint8Array(W * H).fill(190), bar = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * W + i] = 40; }, SEG = { 0: 'abcdef', 1: 'bc', 8: 'abcdefg', 5: 'afgcd', 2: 'abged' }; const dig = (c, x) => [...SEG[c]].forEach((s) => ({ a: () => bar(x + 3, 30, 16, 4), b: () => bar(x + 18, 33, 4, 22), c: () => bar(x + 18, 58, 4, 22), d: () => bar(x + 3, 79, 16, 4), e: () => bar(x, 58, 4, 22), f: () => bar(x, 33, 4, 22), g: () => bar(x + 3, 55, 16, 4) })[s]());
  bar(14, 55, 14, 4); dig(1, 28); dig(8, 60); bar(88, 78, 5, 5); dig(5, 100); dig(2, 132); for (const m of [M, S]) { const b = fs.readFileSync(path.join(dir, 'ppocr/en-rec.bin')); m.load(JSON.parse(fs.readFileSync(path.join(dir, 'ppocr/en-rec.json'), 'utf8')), b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
  const cut = { cx: 84, cy: 56, w: 142, h: 56, a: 0 }, a = M.letters(M.cut(g, W, H, cut, 0.13)), z = S.letters(S.cut(g, W, H, cut, 0.13)); assert.equal(a.t, '-18.52'); assert.equal(z.t, a.t); assert.ok(Math.abs(z.c - a.c) < 1e-3); const n = 144, d = new Float32Array(3 * 48 * n); for (let y = 0; y < 48; y++) for (let x = 0; x < n; x++) { const v = g[Math.min(H - 1, 20 + Math.round(y * 72 / 48)) * W + Math.min(W - 1, 6 + x)] / 127.5 - 1; for (let k = 0; k < 3; k++) d[k * 48 * n + y * n + x] = v; }
  const p = M.second({ s: [1, 3, 48, n], d }), q = S.second({ s: [1, 3, 48, n], d }); assert.equal(q.t, p.t); assert.ok(Math.abs(p.c - q.c) < 1e-3); assert.match(p.t, /18[.]?52/); assert.match(fs.readFileSync(path.join(dir, 'ppocr/LICENSE-paddleocr.txt'), 'utf8'), /Apache License/);
});
