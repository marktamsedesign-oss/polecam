/* Regression test (the owner, 1 Jan 2027).
   What the owner saw: the line where a change is typed shows "F13-24 → P25-36, off F37-72" and only the first part was done. The owner: "Do every order, but this time have a helper for the user to execute it properly. arrow is difficult to find on a keyboard."
   Found: 2026-12-31. Fixed in: Beta 8.2 / 2.46.2.
   The rules (modules/splice/page/odfview.js, one file for CORE, ACCESS and the ODN): every order of a line is read whole; a list of numbers or of fibers stays with its order; "to", ">", "->", "=>" and "=" are the arrow; "13-24 to 25-36" is fibers to ports at an ODF, fibers to fibers in a closure. What the page does with them: odf-cable-entry-and-typed-orders.spec.cjs.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README.
   Run: node --test tests/regression/typed-orders-every-one-done.test.cjs */
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), U = require('../../app/modules/splice/page/odfview.js');
const at = (side, L) => { for (const [s, want] of L) assert.deepEqual(U.orders(s, side), want, s); };
test('at an ODF: each order whole, however the arrow is written', () => at('P', [
  ['F13-24 → P25-36, off F37-72', ['F13-24 to P25-36', 'off F37-72']], ['F13-24 to P25-36, off F37-72', ['F13-24 to P25-36', 'off F37-72']], ['f13-24 -> p25-36; off f37-72', ['f13-24 to p25-36', 'off f37-72']], ['13-24 > 25-36', ['F13-24 to P25-36']], ['F2=P14, F14=P2', ['F2 to P14', 'F14 to P2']],
  ['F1-12 on P1-12 and F20 on P20', ['F1-12 to P1-12', 'F20 to P20']], ['F1-12, F20 to P1-13', ['F1-12, 20 to P1-13']], ['F1,3,5 to P2,4,6', ['F1, 3, 5 to P2, 4, 6']], ['off P5, P7', ['off P5, 7']], ['off F1-3, F5', ['off F1-3, 5']], ['off F1-3, F5 to P6', ['off F1-3', 'F5 to P6']], ['F1-12, off F37-72', ['F1-12', 'off F37-72']],
  ['A: F1-12 to P13-24, B: F1-12 to P25-36', ['A: F1-12 to P13-24', 'B: F1-12 to P25-36']], ['reserve P25-36, live P1-12, vacant P5', ['reserve P25-36', 'live P1-12', 'vacant P5']], ['P25-36 broken, P5 broken', ['P25-36 broken', 'P5 broken']], ['reserve P1-4, P9', ['reserve P1-4, 9']], ['not broken P27', ['not broken P27']], ['', []], ['  ', []],
]));
test('in a closure, or two cables in an ODF: fibers to fibers', () => at('F', [
  ['F13-24 → F13-24 of B, cut F25-36, through F1-12', ['F13-24 to F13-24 of B', 'cut F25-36', 'through F1-12']], ['13-24 to 1-12', ['F13-24 to F1-12']], ['F1-12 of A to F1-12 of C, F13 to F20 of B', ['F1-12 of A to F1-12 of C', 'F13 to F20 of B']], ['F1-12 on 2', ['F1-12 on 2']], ['unsplice F1-12 of A, F5 broken', ['unsplice F1-12 of A', 'F5 broken']], ['F13-24 to F1-12, F30 to F40, off F5', ['F13-24 to F1-12', 'F30 to F40', 'off F5']],
]));
test('the helper\'s keys write what an order needs, with its spaces, where the cursor is', () => {
  const el = { value: '', selectionStart: 0, selectionEnd: 0, setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; }, dispatchEvent() {} }; global.Event = global.Event || class {}; const type = (s) => { el.value = el.value.slice(0, el.selectionStart) + s + el.value.slice(el.selectionEnd); el.setSelectionRange(el.selectionStart + s.length, el.selectionStart + s.length); };
  U.key(el, 'F'); type('13-24'); U.key(el, 'to'); U.key(el, 'P'); type('25-36'); U.key(el, ','); U.key(el, 'off'); U.key(el, 'F'); type('37-72'); assert.equal(el.value, 'F13-24 to P25-36, off F37-72'); assert.deepEqual(U.orders(el.value), ['F13-24 to P25-36', 'off F37-72']);
});
