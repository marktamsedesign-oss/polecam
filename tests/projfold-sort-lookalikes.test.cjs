/* The order of the folders and the look-alike projects (modules/projfold/projfold.js), with no screen. Beta 7.67 / 2.45.68.
   Every name is made up. Run: node --test tests/projfold-sort-lookalikes.test.cjs */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const PF = require('../app/modules/projfold/projfold.js');

const f = (id, auto) => ({ id, name: id, parent: '', ...(auto ? { auto } : {}) });
test('folderSort: the one just made first, the user\'s own in their order, the project folders by the value, the territories last; no value last', () => {
  const L = [f('T1', 'terr'), f('p1', 'proj'), f('own2'), f('p2', 'proj'), f('own1'), f('p3', 'proj'), f('T2', 'terr')], V = { p1: '2026-11-02', p2: '2026-11-05', T1: '2026-11-01', T2: '2026-11-09' }, val = (x) => V[x.id] || '';
  const go = (o) => L.slice().sort(PF.folderSort(o)).map((x) => x.id);
  assert.deepEqual(go({ val, dir: -1 }), ['own2', 'own1', 'p2', 'p1', 'p3', 'T1', 'T2'], 'newest first; the territories as they are kept');
  assert.deepEqual(go({ val, dir: 1 }), ['own2', 'own1', 'p1', 'p2', 'p3', 'T1', 'T2'], 'oldest first; p3 has none: still last');
  assert.deepEqual(go({ val, dir: -1, terr: true }).slice(-2), ['T2', 'T1'], 'the territories by it too');
  assert.deepEqual(go({ val, dir: -1, topIds: new Set(['p3', 'T2']) }).slice(0, 2), ['p3', 'T2'], 'the project just made');
  assert.deepEqual(L.slice().sort(PF.folderSort({ val: (x) => ({ p1: 'Site 10', p2: 'site 9', p3: 'Alpha' })[x.id] || '', dir: 1, text: true })).map((x) => x.id).slice(2, 5), ['p3', 'p2', 'p1'], 'names: 9 before 10, capitals or not');
});
test('lookAlikes: the same key; two of Serial, PLA and Site; one with none different; the Serial with one other different; the folder\'s name; never the Project Name alone', () => {
  const g = (d, name) => ({ key: PF.keyOf(d, '', name || 'n'), name: name || PF.folderName(d), d }), G = [g({ proj: 'DEMO', serial: 'SN-1', pla: 'DEMO-164', site: 'ALPHA HILL' })], is = (d, name) => PF.lookAlikes(d, G, PF.keyOf(d, '', 'x'), name || PF.folderName(d)).map((x) => [x.exact, x.same.join(',')]);
  assert.deepEqual(is({ proj: 'DEMO', serial: 'SN-1', pla: 'DEMO-164', site: 'ALPHA HILL' }), [[true, 'Serial Number,PLA ID,Site name']]);
  assert.deepEqual(is({ serial: 'sn 1', pla: 'demo164', site: 'ALPHA' }), [[false, 'Serial Number,PLA ID']]);
  assert.deepEqual(is({ pla: 'demo 164' }), [[false, 'PLA ID']], 'one, nothing different');
  assert.deepEqual(is({ serial: 'SN1', site: 'BRAVO' }), [[false, 'Serial Number']]);
  assert.deepEqual(is({ pla: 'DEMO164', site: 'BRAVO' }), [], 'a PLA ID with another site: two projects');
  assert.deepEqual(is({ serial: 'SN1', pla: 'DEMO999', site: 'BRAVO' }), [], 'the Serial with two different');
  assert.deepEqual(is({ proj: 'DEMO' }), [], 'the Project Name alone'); assert.deepEqual(is({ proj: 'DEMO', serial: 'SN-2', pla: 'DEMO-165', site: 'BRAVO' }), []);
  assert.deepEqual(is({ proj: 'X' }, 'demo sn-1 demo 164 alpha hill'), [[false, 'name']]); assert.deepEqual(is({}), []);
});
