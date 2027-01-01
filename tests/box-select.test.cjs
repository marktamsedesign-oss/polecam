/* (stage 32, item 91, box selection) The shapes' part of the window / crossing box (modules/cmd/boxsel.js, GeBox), shared by the Drawing and the CEF editor, in
   Node: which box a drag makes (left to right: a window; right to left: a crossing), what is wholly inside a box and what it touches, the selection after a
   box (Shift: added, and what was selected taken away), whether two shapes overlap, and the free room nearest a place for copies (the owner: "copies must never
   land on top of other details"). Run: node --test tests/box-select.test.cjs. The pages themselves: tests/box-select.spec.cjs. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ctx = vm.createContext({ Math, Number, Array, Set, JSON });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'modules', 'cmd', 'boxsel.js'), 'utf8'), ctx, { filename: 'boxsel.js' });
const G = ctx.GeBox;
const sq = (id, x, y, w, h) => ({ id, pts: [[x, y], [x + w, y], [x + w, y + (h || w)], [x, y + (h || w)]], closed: true });

test('a drag from left to right is a window, from right to left a crossing', () => {
  assert.equal(G.modeOf(10, 50), 'w'); assert.equal(G.modeOf(50, 10), 'c'); assert.equal(G.modeOf(10, 10), 'w');
  assert.deepEqual(JSON.parse(JSON.stringify(G.rect([5, 9], [1, 2]))), [1, 2, 5, 9]);
});

test('a window takes only what is wholly inside; a crossing what is inside or touched (an outline, a line, an area round the box)', () => {
  const S = [sq('a', 1, 1, 2), sq('b', 4, 4, 4), { id: 'l', pts: [[0, 5], [20, 5]] }, sq('big', -10, -10, 40), { id: 'far', pts: [[30, 30], [31, 31]] }];
  assert.deepEqual([...G.pick(S, [0, 0], [6, 6], 'w')], ['a'], 'the window: only a');
  assert.deepEqual([...G.pick(S, [0, 0], [6, 6], 'c')], ['a', 'b', 'l', 'big'], 'the crossing: a, b (crossed), the line through it, the area round it');
  assert.deepEqual([...G.pick(S, [6, 6], [0, 0], 'w')], ['a'], 'the corners either way round');
  assert.equal(G.inside(G.rect([0, 0], [3, 3]), sq('x', 1, 1, 2)), true); assert.equal(G.touches(G.rect([0, 0], [1.5, 1.5]), sq('x', 1, 1, 2)), true); assert.equal(G.touches(G.rect([0, 0], [0.5, 0.5]), sq('x', 1, 1, 2)), false);
});

test('the selection after a box: what it took; Shift: added, and what was already selected taken away', () => {
  assert.deepEqual([...G.merge(['a', 'b'], ['c', 'c'], false)], ['c']);
  assert.deepEqual([...G.merge(['a', 'b'], ['b', 'c'], true)], ['a', 'c']);
  assert.deepEqual([...G.merge([], ['x'], true)], ['x']);
});

test('copies: whether two shapes overlap, and the nearest free room (never on top of other details)', () => {
  assert.equal(G.overlap(sq('', 0, 0, 2), sq('', 1, 1, 2)), true, 'crossing outlines');
  assert.equal(G.overlap(sq('', 0, 0, 10), sq('', 4, 4, 1)), true, 'one inside the other');
  assert.equal(G.overlap(sq('', 0, 0, 2), sq('', 5, 5, 1)), false, 'apart');
  assert.equal(G.overlap({ pts: [[-1, 1], [9, 1]] }, sq('', 0, 0, 2)), true, 'a line through an area');
  const others = [sq('', 0, 0, 2), sq('', 3, 0, 2)];
  const r = G.free([sq('', 0, 0, 2)], others, [3, 0], { step: 1, grid: 0.1 });
  assert.equal(r.moved, true, 'asked for a place taken: moved'); assert.ok(!others.some((o) => G.overlap({ pts: sq('', 0, 0, 2).pts.map((p) => [p[0] + r.d[0], p[1] + r.d[1]]), closed: true }, o)), `on nothing: ${r.d}`);
  assert.ok(Math.hypot(r.d[0] - 3, r.d[1]) <= 4, 'near where it was asked');
  const ok = G.free([sq('', 0, 0, 2)], others, [10, 10]); assert.equal(ok.moved, false); assert.deepEqual([...ok.d], [10, 10], 'a free place: as asked');
});
