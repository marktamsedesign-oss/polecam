/* (beta 7.22, command line) The command line's parts that need no page (modules/cmd/cmdline.js: GeCmd.match, parsePoint, parseNum, pickOpt), in Node.
   Run: node --test tests/command-line.test.cjs (or python3 tests/run_all.py --only command-line). The owner: "typing 'cop' allow the user to select "Copy"
   command as first o the list or the other below".
   - the list's order: a name or alias exactly first, then a name starting with it, an alias, a word of its caption, a name or caption holding it, then the
     others like it (sharing its first letters, or its letters in order); one letter: only what starts with it; among equals the host's order;
   - a point typed as CAD's dynamic input takes it: "x,y" from the point before (else the plan's own), "@x,y", "#x,y", "d<a", a distance towards the pointer;
   - a number ("1.5", "150%"), an option by its first letters or its key. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ctx = vm.createContext({ Math, JSON, console }); ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app', 'modules', 'cmd', 'cmdline.js'), 'utf8'), ctx, { filename: 'cmdline.js' });
const G = ctx.GeCmd;
/* the Drawing's commands in its order (names, aliases, captions as there) */
const CMDS = [['COPY', ['CO', 'CP'], 'Copy: a label as a text of yours'], ['MOVE', ['M'], 'Move'], ['ROTATE', ['RO'], 'Rotate (turn)'], ['SCALE', ['SC'], 'Scale (size)'],
  ['ERASE', ['E', 'DELETE', 'DEL'], 'Erase (delete)'], ['HIDE', ['HI'], 'Hide'], ['SHOW', ['UNHIDE', 'SH'], 'Show what is hidden'], ['TEXT', ['T', 'DTEXT', 'MTEXT'], 'Text'],
  ['COLOR', ['COL', 'COLOUR'], 'Colour'], ['DRAWORDER', ['DR'], 'Draw order: front or back'], ['MATCHPROP', ['MA'], 'Match properties'], ['SELECTSIMILAR', ['SELSIM', 'SIMILAR', 'ALLLIKE'], 'Select all like it'],
  ['RESET', ['BACK'], 'Back to automatic'], ['UNDO', ['U'], 'Undo'], ['REDO', [], 'Redo'], ['ZOOM', ['Z'], 'Zoom'], ['PAN', ['P'], 'Pan: move the view'], ['DIST', ['DI'], 'Distance: measure in metres'], ['ID', [], 'ID point'],
  ['REGEN', ['RE', 'UPDATE'], 'Update now'], ['AUTOMATIC', ['AUTO'], 'Automatic'], ['REARRANGE', ['RA'], 'Re-arrange automatically'], ['EXPORT', ['EXP'], 'Export the plan'], ['PLANSTYLE', ['PS', 'STYLE'], 'Plan style']]
  .map(([name, alias, words]) => ({ name, alias, words }));
const names = (q) => [...G.match(CMDS, q)].map((c) => c.name);
const near = (p, q) => { assert.ok(p && Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9, `${JSON.stringify(p)} vs ${JSON.stringify(q)}`); };

test('the list: "cop" COPY first, the others like it below; an alias exactly first; one letter: what starts with it; nothing typed: all, in the host\'s order; nothing like it: none', () => {
  const L = names('cop'); assert.equal(L[0], 'COPY'); assert.ok(L.length > 1 && L.includes('COLOR'), `the others below: ${L}`);
  assert.deepEqual(names('co').slice(0, 2), ['COPY', 'COLOR'], 'CO: COPY\'s alias, then COLOR');
  assert.equal(names('e')[0], 'ERASE', 'E: ERASE (its alias)'); assert.ok(names('e').includes('EXPORT') && !names('e').includes('MOVE') && !names('e').includes('DELETE'), `one letter: what starts with it: ${names('e')}`);
  assert.equal(names('m')[0], 'MOVE'); assert.equal(names('re')[0], 'REGEN', 'RE: REGEN (CAD\'s alias)'); assert.equal(names('red')[0], 'REDO'); assert.equal(names('sc')[0], 'SCALE'); assert.equal(names('ro')[0], 'ROTATE');
  assert.equal(names('MA')[0], 'MATCHPROP'); assert.equal(names('di')[0], 'DIST'); assert.equal(names('z')[0], 'ZOOM'); assert.equal(names('u')[0], 'UNDO'); assert.equal(names('t')[0], 'TEXT');
  assert.equal(names('similar')[0], 'SELECTSIMILAR'); assert.equal(names('measure')[0], 'DIST', 'a word of its caption');
  assert.deepEqual(names(''), CMDS.map((c) => c.name)); assert.deepEqual(names('qqq'), []);
});

test('a point typed: from the point before (x,y, @x,y), the plan\'s own (#x,y; no point before), polar (d<a), a distance towards the pointer', () => {
  const b = [100, 200];
  near(G.parsePoint('5,3', { base: b }), [105, 203]); near(G.parsePoint('@5,-3', { base: b }), [105, 197]); near(G.parsePoint('#5,3', { base: b }), [5, 3]); near(G.parsePoint('5,3', {}), [5, 3]);
  near(G.parsePoint(' 2.5 , .5 ', { base: b }), [102.5, 200.5]);
  const p = G.parsePoint('10<90', { base: b }); assert.ok(Math.abs(p[0] - 100) < 1e-9 && Math.abs(p[1] - 210) < 1e-9);
  near(G.parsePoint('5', { base: b, cursor: [100, 150] }), [100, 195]); near(G.parsePoint('5', { base: b }), [105, 200]);
  assert.equal(G.parsePoint('5', {}), null, 'a distance needs a point before'); assert.equal(G.parsePoint('abc', { base: b }), null); assert.equal(G.parsePoint('', { base: b }), null);
});

test('a number, a factor in %, an option by its first letters or its key', () => {
  assert.equal(G.parseNum('1.5'), 1.5); assert.equal(G.parseNum('150%'), 1.5); assert.equal(G.parseNum('-30'), -30); assert.equal(G.parseNum('.5'), 0.5); assert.equal(G.parseNum('x'), null);
  const O = [{ name: 'Front', v: 'front' }, { name: 'Back', v: 'back' }, { name: 'Forward', v: 'forward' }, { name: 'Backward', key: 'W', v: 'backward' }];
  assert.equal(G.pickOpt(O, 'f').v, 'front'); assert.equal(G.pickOpt(O, 'FO').v, 'forward'); assert.equal(G.pickOpt(O, 'back').v, 'back'); assert.equal(G.pickOpt(O, 'w').v, 'backward'); assert.equal(G.pickOpt(O, 'z'), null);
  assert.equal(G.pickOpt(['Displacement'], 'd'), 'Displacement');
});
