/* REGRESSION TEST (moved here from tests/project-folders.test.cjs in 7.57). What the user asked for (the 7.57 prompts of 13 Dec and 2026-12-14, part 5):
   projects in folders; the folders survive a reload, a backup and its restore; deleting a folder never deletes a project; a search finds projects
   inside folders, closed ones too. Added in 7.57 / 2.45.58.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
/* (beta 7.57, project folders) The owner (13 Dec): "Let users organize projects in folders (new, rename, delete). Folders can hold folders. Users can
   move one or several projects or folders into a folder by dragging … Add Cut and Paste … Deleting a folder asks first and moves its projects up one
   level; it never deletes projects. … Search finds projects inside folders (closed too) and shows where each one is. … Don't change project names or
   records." The parts with no screen: modules/projfold/projfold.js.
   Run: node --test tests/regression/project-folders.test.cjs. The screen: tests/regression/project-folders.spec.cjs.
   - the list made safe: a folder with no id or the id of another left out, a folder in one that is not there or inside itself put at the top;
   - which folder a project is in: none, '' and an id that is no longer there are the top of the list;
   - the tree: folders in folders, each folder's way from the top, what is under it;
   - new and rename: a name on one line, never empty, never the name of another folder at the same place;
   - a move: one project, several rows at once (a project inside a picked folder goes with it), into a folder, between two folders (before, after),
     to the top; never a folder into itself or into one of its own; the projects' names and everything else of them left as they were;
   - a folder deleted: its folders take its place and its projects go up one level; none is deleted;
   - the counts: each folder's projects, the ones in its folders too;
   - the rows: folders first, a closed folder shows nothing of what it holds, the filters; a search finds a project in a closed folder inside a closed
     folder and lists the folders on the way (their own open or closed not changed); a folder found by its name is listed with all it holds;
   - Cut and Paste: what is cut moves when it is pasted, a row deleted meanwhile is left out, a cut folder never into itself;
   - a backup: the folders of a project go with it and are made again on a phone that has none of them.
   Every name is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const PF = require(path.join(__dirname, '..', '..', 'app', 'modules', 'projfold', 'projfold.js'));

const F = (id, name, parent, open) => ({ id, name, parent: parent || '', open: open !== false });
/** A made-up phone: North (Zone 1 (Block A), Zone 2), South, Empty; eight projects. */
function phone() {
  const folders = [F('n', 'North'), F('z1', 'Zone 1', 'n'), F('ba', 'Block A', 'z1', false), F('z2', 'Zone 2', 'n', false), F('s', 'South'), F('e', 'Empty')];
  const meta = {
    'ALPHA-01': { mode: 'survey', folder: 'n' }, 'ALPHA-02': { mode: 'survey', folder: 'z1', notes: 'kept' }, 'BRAVO-07': { mode: 'acceptance', folder: 'ba' },
    'BRAVO-08': { mode: 'survey', folder: 'z2' }, 'CHARLIE-3': { mode: 'survey', folder: 's' }, 'DELTA-10': { mode: 'survey' }, 'DELTA-2': { mode: 'survey', folder: '' },
    'ECHO-5': { mode: 'survey', folder: 'gone-folder' },
  };
  return { folders, meta, names: Object.keys(meta) };
}
const keysOf = (rows) => rows.map((r) => `${'  '.repeat(r.depth)}${r.kind === 'f' ? `[${r.name}${r.open ? '' : ' +'}]` : r.name}`);
const order = (folders, parent) => PF.kids(folders, parent || '').map((f) => f.id).join(',');

test('the list made safe: ids, names, a folder that is not there, a folder inside itself', () => {
  const raw = [F('a', '  North   area  '), { id: '', name: 'no id' }, null, 'text', F('a', 'twice'), F('b', '', 'nowhere'), F('c', 'C', 'c'), F('d', 'D', 'e2'), F('e2', 'E', 'd'), { id: 7, name: 'x'.repeat(90), parent: 'a' }];
  const { list, changed } = PF.clean(raw);
  assert.equal(changed, true);
  assert.deepEqual(list.map((f) => f.id), ['a', 'b', 'c', 'd', 'e2', '7']);
  assert.equal(list[0].name, 'North area'); assert.equal(list[1].name, 'Folder'); assert.equal(list[1].parent, '', 'a folder in one that is not there: the top');
  assert.equal(list[2].parent, '', 'a folder in itself: the top');
  assert.ok(list[3].parent === '' || list[4].parent === '', 'two folders in each other: one goes to the top');
  assert.equal(PF.path(list, 'd').length <= 2, true); assert.equal(PF.path(list, 'e2').length <= 2, true);
  assert.equal(list[5].name.length, 60); assert.equal(list[5].parent, 'a'); assert.equal(list[5].open, true);
  const again = PF.clean(list); assert.equal(again.changed, false, 'a safe list is left as it is'); assert.deepEqual(again.list, list);
  assert.deepEqual(PF.clean(undefined), { list: [], changed: true }); assert.deepEqual(PF.clean([]), { list: [], changed: false });
});

test('which folder a project is in: none, empty or no longer there is the top', () => {
  const { folders, meta } = phone();
  assert.equal(PF.folderOf(folders, meta, 'ALPHA-01'), 'n'); assert.equal(PF.folderOf(folders, meta, 'BRAVO-07'), 'ba');
  assert.equal(PF.folderOf(folders, meta, 'DELTA-10'), ''); assert.equal(PF.folderOf(folders, meta, 'DELTA-2'), '');
  assert.equal(PF.folderOf(folders, meta, 'ECHO-5'), '', 'an id that is no longer there');
  assert.equal(PF.folderOf(folders, meta, 'NOT-A-PROJECT'), ''); assert.equal(PF.folderOf(folders, null, 'ALPHA-01'), ''); assert.equal(PF.folderOf([], meta, 'ALPHA-01'), '');
});

test('the tree: folders in folders, the way from the top, what is under a folder', () => {
  const { folders } = phone();
  assert.equal(order(folders, ''), 'n,s,e'); assert.equal(order(folders, 'n'), 'z1,z2'); assert.equal(order(folders, 'z1'), 'ba');
  assert.equal(PF.pathText(folders, 'ba'), 'North › Zone 1 › Block A'); assert.equal(PF.pathText(folders, ''), ''); assert.equal(PF.pathText(folders, 'nope'), '');
  assert.deepEqual([...PF.under(folders, 'n')].sort(), ['ba', 'n', 'z1', 'z2']); assert.deepEqual([...PF.under(folders, 'e')], ['e']); assert.equal(PF.under(folders, 'nope').size, 0);
});

test('new and rename: one line, never empty, never the name of another folder at the same place', () => {
  const { folders } = phone();
  const a = PF.add(folders, '  West \n side ', ''); assert.equal(a.ok, true); assert.equal(folders.find((f) => f.id === a.id).name, 'West side'); assert.equal(folders.find((f) => f.id === a.id).open, true);
  assert.deepEqual(PF.add(folders, '   ', ''), { ok: false, error: 'name' });
  assert.deepEqual(PF.add(folders, 'north', ''), { ok: false, error: 'taken' }, 'the same name at the same place, capitals or not');
  const b = PF.add(folders, 'North', 'n'); assert.equal(b.ok, true, 'the same name in another folder is another folder'); assert.equal(folders.find((f) => f.id === b.id).parent, 'n');
  const c = PF.add(folders, 'Loose', 'not-there'); assert.equal(folders.find((f) => f.id === c.id).parent, '', 'in a folder that is not there: at the top');
  assert.notEqual(a.id, b.id); assert.notEqual(b.id, c.id);
  assert.deepEqual(PF.rename(folders, 's', 'North'), { ok: false, error: 'taken' }); assert.deepEqual(PF.rename(folders, 's', ''), { ok: false, error: 'name' });
  assert.deepEqual(PF.rename(folders, 'nope', 'X'), { ok: false, error: 'gone' });
  assert.deepEqual(PF.rename(folders, 's', 'south'), { ok: true }, 'its own name in other capitals'); assert.equal(folders.find((f) => f.id === 's').name, 'south');
  assert.equal(PF.setOpen(folders, 's', false), true); assert.equal(PF.setOpen(folders, 's', false), false); assert.equal(folders.find((f) => f.id === 's').open, false);
});

test('a move: one project, into a folder, to the top; its name and the rest of it left as they were', () => {
  const { folders, meta } = phone(), before = JSON.stringify(meta['ALPHA-02']);
  assert.deepEqual(PF.move(folders, meta, ['p:DELTA-10'], { parent: 'z2' }), { ok: true, folders: 0, projects: 1, parent: 'z2' });
  assert.equal(meta['DELTA-10'].folder, 'z2'); assert.equal(meta['DELTA-10'].mode, 'survey');
  PF.move(folders, meta, ['p:ALPHA-02'], { parent: '' }); assert.equal('folder' in meta['ALPHA-02'], false, 'at the top: no folder kept');
  assert.deepEqual({ ...meta['ALPHA-02'], folder: 'z1' }, JSON.parse(before), 'nothing else of the project changed');
  assert.deepEqual(Object.keys(meta).sort(), phone().names.sort(), 'no project renamed, added or lost');
  PF.move(folders, meta, ['p:NEW-ONE'], { parent: 's' }); assert.deepEqual(meta['NEW-ONE'], { folder: 's' }, 'a project with no details yet');
  assert.deepEqual(PF.move(folders, meta, ['p:DELTA-2'], { parent: 'not-there' }), { ok: false, error: 'parent' });
  assert.deepEqual(PF.move(folders, meta, [], { parent: 's' }), { ok: false, error: 'none' });
});

test('a move: several rows at once; what is inside a picked folder goes with it', () => {
  const { folders, meta } = phone();
  const keys = ['p:DELTA-10', 'f:z1', 'p:ALPHA-02', 'f:ba', 'p:CHARLIE-3', 'p:DELTA-10'];
  assert.deepEqual(PF.tops(folders, meta, keys), ['p:DELTA-10', 'f:z1', 'p:CHARLIE-3'], 'ALPHA-02 and Block A are in Zone 1: they go with it');
  assert.deepEqual(PF.move(folders, meta, keys, { parent: 'e' }), { ok: true, folders: 1, projects: 2, parent: 'e' });
  assert.equal(folders.find((f) => f.id === 'z1').parent, 'e'); assert.equal(folders.find((f) => f.id === 'ba').parent, 'z1', 'Block A is still in Zone 1');
  assert.equal(meta['ALPHA-02'].folder, 'z1'); assert.equal(meta['BRAVO-07'].folder, 'ba'); assert.equal(meta['DELTA-10'].folder, 'e'); assert.equal(meta['CHARLIE-3'].folder, 'e');
  assert.equal(PF.pathText(folders, 'ba'), 'Empty › Zone 1 › Block A');
  assert.equal(PF.counts(folders, meta, Object.keys(meta)).by.get('e'), 4);
});

test('a move: between two folders (before, after), their order kept', () => {
  const { folders, meta } = phone();
  PF.move(folders, meta, ['f:e'], { parent: '', before: 'n' }); assert.equal(order(folders), 'e,n,s');
  PF.move(folders, meta, ['f:e'], PF.dropTo(folders, meta, 'f:n', 'after')); assert.equal(order(folders), 'n,e,s');
  PF.move(folders, meta, ['f:e'], PF.dropTo(folders, meta, 'f:s', 'after')); assert.equal(order(folders), 'n,s,e');
  PF.move(folders, meta, ['f:s', 'f:e'], PF.dropTo(folders, meta, 'f:n', 'before')); assert.equal(order(folders), 's,e,n', 'two at once, in their order');
  PF.move(folders, meta, ['f:s', 'f:e'], PF.dropTo(folders, meta, 'f:e', 'before')); assert.equal(order(folders), 's,e,n', 'put before one of themselves: nothing moves');
  PF.move(folders, meta, ['f:s'], PF.dropTo(folders, meta, 'f:z2', 'before')); assert.equal(order(folders, 'n'), 'z1,s,z2'); assert.equal(order(folders), 'e,n');
  PF.move(folders, meta, ['f:s'], PF.dropTo(folders, meta, 'f:n', 'into')); assert.equal(order(folders, 'n'), 'z1,z2,s', 'into the folder it is in: after the last');
  PF.move(folders, meta, ['f:s'], PF.dropTo(folders, meta, '', 'after')); assert.equal(order(folders), 'e,n,s', 'the empty part under the list: the top, last');
  assert.deepEqual(PF.dropTo(folders, meta, 'p:BRAVO-07', 'before'), { parent: 'ba', before: null }, 'between two projects: the folder they are in');
  assert.deepEqual(PF.dropTo(folders, meta, 'p:DELTA-10', 'after'), { parent: '', before: null });
  assert.deepEqual(PF.dropTo(folders, meta, 'f:z1', 'after'), { parent: 'n', before: 'z2' }); assert.deepEqual(PF.dropTo(folders, meta, 'f:z2', 'after'), { parent: 'n', before: null });
  assert.equal(PF.clean(folders).changed, false, 'the list is still safe');
});

test('never a folder into itself or into one of its own', () => {
  const { folders, meta } = phone(), was = JSON.stringify(folders);
  assert.equal(PF.canMove(folders, ['f:n'], 'n'), false); assert.equal(PF.canMove(folders, ['f:n'], 'ba'), false); assert.equal(PF.canMove(folders, ['f:z1'], 'ba'), false);
  assert.equal(PF.canMove(folders, ['f:z1'], 'z2'), true); assert.equal(PF.canMove(folders, ['f:z1'], ''), true); assert.equal(PF.canMove(folders, ['p:ALPHA-01', 'f:s'], 'ba'), true);
  assert.equal(PF.canMove(folders, ['p:ALPHA-01'], 'not-there'), false);
  assert.deepEqual(PF.move(folders, meta, ['f:n'], { parent: 'ba' }), { ok: false, error: 'self' });
  assert.deepEqual(PF.move(folders, meta, ['p:DELTA-10', 'f:z1'], { parent: 'ba' }), { ok: false, error: 'self' }, 'several at once: none moves');
  assert.equal(JSON.stringify(folders), was); assert.equal('folder' in meta['DELTA-10'], false);
  assert.deepEqual(PF.targets(folders, ['f:z1']).map((t) => `${t.depth}${t.name}${t.no ? ' no' : ''}`), ['0North', '1Zone 1 no', '2Block A no', '1Zone 2', '0South', '0Empty']);
  assert.equal(PF.targets(folders, ['p:ALPHA-01']).some((t) => t.no), false);
});

test('a folder deleted: its folders and its projects move up; nothing else is deleted', () => {
  const { folders, meta, names } = phone();
  assert.deepEqual(PF.holds(folders, meta, names, 'z1'), { folders: 1, projects: 1 });
  assert.deepEqual(PF.remove(folders, meta, 'z1'), { ok: true, folders: 1, projects: 1, parent: 'n' });
  assert.equal(order(folders, 'n'), 'ba,z2', 'Block A where Zone 1 was'); assert.equal(meta['ALPHA-02'].folder, 'n'); assert.equal(meta['BRAVO-07'].folder, 'ba');
  assert.deepEqual(PF.remove(folders, meta, 'n'), { ok: true, folders: 2, projects: 2, parent: '' });
  assert.equal(order(folders), 'ba,z2,s,e', 'its folders where it was, at the top'); assert.equal('folder' in meta['ALPHA-01'], false); assert.equal('folder' in meta['ALPHA-02'], false);
  assert.deepEqual(Object.keys(meta).sort(), names.sort(), 'every project is still there'); assert.equal(meta['ALPHA-02'].notes, 'kept');
  assert.deepEqual(PF.remove(folders, meta, 'n'), { ok: false, error: 'gone' }); assert.equal(folders.length, 4); assert.equal(PF.clean(folders).changed, false);
});

test('the counts: the projects of a folder, the ones in its folders too', () => {
  const { folders, meta, names } = phone(), C = PF.counts(folders, meta, names);
  assert.deepEqual([...C.by].sort(), [['ba', 1], ['e', 0], ['n', 4], ['s', 1], ['z1', 2], ['z2', 1]]);
  assert.deepEqual([...C.own].sort(), [['ba', 1], ['e', 0], ['n', 1], ['s', 1], ['z1', 1], ['z2', 1]]);
  assert.equal(C.top, 3, 'no folder, an empty one, one that is no longer there');
  assert.equal(PF.counts(folders, meta, ['ALPHA-01']).by.get('n'), 1, 'only the projects given are counted');
  assert.equal(PF.counts([], meta, names).top, 8);
});

test('the rows: folders first, a closed folder shows nothing of what it holds, the filters', () => {
  const { folders, meta, names } = phone();
  assert.deepEqual(keysOf(PF.rows(folders, meta, names)), ['[North]', '  [Zone 1]', '    [Block A +]', '    ALPHA-02', '  [Zone 2 +]', '  ALPHA-01', '[South]', '  CHARLIE-3', '[Empty]', 'DELTA-2', 'DELTA-10', 'ECHO-5']);
  const R = PF.rows(folders, meta, names), n = R.find((r) => r.id === 'n'), z2 = R.find((r) => r.id === 'z2');
  assert.equal(n.n, 4); assert.equal(n.shown, 4); assert.equal(z2.n, 1); assert.equal(z2.open, false); assert.equal(z2.kept, false);
  assert.equal(R.find((r) => r.name === 'ALPHA-02').folder, 'z1'); assert.equal(R.find((r) => r.name === 'ECHO-5').folder, '');
  const byZ = PF.rows(folders, meta, names, { sort: (a, b) => (a < b ? 1 : -1) }).filter((r) => r.kind === 'p' && !r.depth).map((r) => r.name);
  assert.deepEqual(byZ, ['ECHO-5', 'DELTA-2', 'DELTA-10'], 'the projects in the order the list asks for');
  const some = PF.rows(folders, meta, names, { keep: (x) => /^(ALPHA|DELTA)/.test(x) });
  assert.deepEqual(keysOf(some), ['[North]', '  [Zone 1]', '    [Block A +]', '    ALPHA-02', '  [Zone 2 +]', '  ALPHA-01', '[South]', '[Empty]', 'DELTA-2', 'DELTA-10'], 'a filter: the folders stay, to put things in');
  assert.equal(some.find((r) => r.id === 'n').shown, 2); assert.equal(some.find((r) => r.id === 'n').n, 4); assert.equal(some.find((r) => r.id === 's').shown, 0);
  assert.deepEqual(keysOf(PF.rows(folders, meta, names, { reveal: 'BRAVO-07' })).slice(0, 4), ['[North]', '  [Zone 1]', '    [Block A]', '      BRAVO-07'], 'a project shown: its folders open this once');
  assert.equal(folders.find((f) => f.id === 'ba').open, false, 'the folder itself is still closed');
  assert.deepEqual(keysOf(PF.rows([], meta, names)), ['ALPHA-01', 'ALPHA-02', 'BRAVO-07', 'BRAVO-08', 'CHARLIE-3', 'DELTA-2', 'DELTA-10', 'ECHO-5'], 'no folder: the list as before');
});

test('a search: a project in a closed folder inside a closed folder, with the folders on the way', () => {
  const { folders, meta, names } = phone(); folders.find((f) => f.id === 'n').open = false; const was = JSON.stringify(folders);
  const find = (q) => PF.rows(folders, meta, names, { search: true, hit: (x) => x.toLowerCase().includes(q), hitFolder: (f) => f.name.toLowerCase().includes(q) });
  assert.deepEqual(keysOf(find('bravo')), ['[North]', '  [Zone 1]', '    [Block A]', '      BRAVO-07', '  [Zone 2]', '    BRAVO-08']);
  assert.equal(find('bravo').find((r) => r.id === 'n').shown, 2); assert.equal(find('bravo').find((r) => r.id === 'n').n, 4); assert.equal(find('bravo').find((r) => r.id === 'n').kept, false);
  assert.deepEqual(keysOf(find('delta')), ['DELTA-2', 'DELTA-10'], 'no folder that holds none of what was found');
  assert.deepEqual(keysOf(find('zone 1')), ['[North]', '  [Zone 1]', '    [Block A]', '      BRAVO-07', '    ALPHA-02'], 'a folder found by its name: with all it holds');
  assert.deepEqual(keysOf(find('empty')), ['[Empty]'], 'an empty folder found by its name');
  assert.deepEqual(find('nothing-like-this'), []);
  const both = PF.rows(folders, meta, names, { search: true, hit: (x) => x.includes('A'), keep: (x) => x !== 'ALPHA-02' }).filter((r) => r.kind === 'p').map((r) => r.name);
  assert.deepEqual(both, ['BRAVO-07', 'BRAVO-08', 'ALPHA-01', 'CHARLIE-3', 'DELTA-2', 'DELTA-10'], 'the filters and the search together');
  assert.equal(JSON.stringify(folders), was, 'a search opens no folder for good');
});

test('Cut and Paste: what is cut moves when it is pasted', () => {
  const { folders, meta, names } = phone(), alive = (n) => names.includes(n);
  const clip = PF.cut(folders, meta, ['p:ALPHA-01', 'f:z2', 'p:BRAVO-08']);
  assert.deepEqual(clip.keys, ['p:ALPHA-01', 'f:z2'], 'BRAVO-08 is in Zone 2: it goes with it');
  assert.equal(meta['ALPHA-01'].folder, 'n', 'a cut moves nothing yet'); assert.equal(folders.find((f) => f.id === 'z2').parent, 'n');
  assert.deepEqual(PF.paste(folders, meta, clip, 's', alive), { ok: true, folders: 1, projects: 1, parent: 's' });
  assert.equal(meta['ALPHA-01'].folder, 's'); assert.equal(folders.find((f) => f.id === 'z2').parent, 's'); assert.equal(meta['BRAVO-08'].folder, 'z2');
  assert.deepEqual(PF.paste(folders, meta, clip, '', alive), { ok: true, folders: 1, projects: 1, parent: '' }, 'pasted at the top');
  assert.equal(order(folders), 'n,s,e,z2'); assert.equal('folder' in meta['ALPHA-01'], false);
  const c2 = PF.cut(folders, meta, ['f:n', 'p:DELTA-10']);
  assert.deepEqual(PF.paste(folders, meta, c2, 'ba', alive), { ok: false, error: 'self' }, 'a cut folder never into itself');
  PF.remove(folders, meta, 'n'); names.splice(names.indexOf('DELTA-10'), 1);
  assert.deepEqual(PF.paste(folders, meta, c2, 's', alive), { ok: false, error: 'none' }, 'what was cut was deleted meanwhile: nothing to paste');
  const c3 = PF.cut(folders, meta, ['p:DELTA-2', 'p:GONE-NOW']);
  assert.deepEqual(PF.paste(folders, meta, c3, 'e', alive), { ok: true, folders: 0, projects: 1, parent: 'e' }, 'a project deleted meanwhile is left out');
  assert.equal('GONE-NOW' in meta, false);
});

test('a backup: the folders of a project go with it and are made again', () => {
  const { folders, meta } = phone();
  assert.deepEqual(PF.pathOut(folders, meta, 'BRAVO-07'), [{ id: 'n', name: 'North', parent: '' }, { id: 'z1', name: 'Zone 1', parent: 'n' }, { id: 'ba', name: 'Block A', parent: 'z1' }]);
  assert.equal(PF.pathOut(folders, meta, 'DELTA-10'), null); assert.equal(PF.pathOut(folders, meta, 'ECHO-5'), null);
  // a new phone: no folder at all
  const L = [], m1 = { mode: 'acceptance', folder: 'ba', pfPath: PF.pathOut(folders, meta, 'BRAVO-07') };
  assert.equal(PF.adopt(L, m1), true); assert.equal('pfPath' in m1, false); assert.equal(m1.folder, 'ba'); assert.equal(PF.pathText(L, 'ba'), 'North › Zone 1 › Block A');
  const m2 = { mode: 'survey', folder: 'z1', pfPath: PF.pathOut(folders, meta, 'ALPHA-02') };
  PF.adopt(L, m2); assert.equal(L.length, 3, 'the same folders, not made twice'); assert.equal(m2.folder, 'z1');
  // this phone renamed and moved a folder since: it stays as it is now
  L.find((f) => f.id === 'z1').name = 'Zone one'; const m3 = { folder: 'z1', pfPath: PF.pathOut(folders, meta, 'ALPHA-02') };
  PF.adopt(L, m3); assert.equal(L.find((f) => f.id === 'z1').name, 'Zone one'); assert.equal(L.length, 3);
  // a phone that already has a folder of that name there: the project goes in it
  const L2 = [F('x1', 'north')], m4 = { folder: 'n', pfPath: [{ id: 'n', name: 'North', parent: '' }] };
  PF.adopt(L2, m4); assert.equal(L2.length, 1); assert.equal(m4.folder, 'x1');
  // a file with no folders, or a broken list: the top
  const m5 = { folder: 'whatever', pfPath: null }; assert.equal(PF.adopt(L, m5), true); assert.equal('folder' in m5, false);
  const m6 = { pfPath: [{ name: 'no id' }, { id: 'q', name: 'Q' }] }; PF.adopt(L, m6); assert.equal('folder' in m6, false); assert.equal(L.some((f) => f.id === 'q'), false);
  assert.equal(PF.adopt(L, { mode: 'survey' }), false, 'nothing carried: nothing changes'); assert.equal(PF.adopt(L, null), false);
  assert.equal(PF.clean(L).changed, false);
});

/* (beta 7.66, B5: Projects as Territory › project folder › tasks) The app's own folders are 7.57 folders with a mark ({ auto: 'terr' | 'proj', key }):
   filed by the project's key (its details, then its sheet row, then its name), each project folder in its territory's; a project in a folder the
   user made stays there; only the projects asked for are filed (a task moved by hand stays where it was put); never an empty app folder; "Put them
   back" takes away only the app's folders; Set territory moves a project folder; a backup's pfPath carries the mark; an older phone's clean() keeps
   them as plain folders. */
test('(beta 7.66) the app\'s folders: filed by key and territory, the user\'s folders untouched, only, pruned, put back, Set territory, pfPath', () => {
  const L = [{ id: 'h1', name: 'Mine', parent: '', open: true }], meta = { A: {}, B: { folder: 'h1' }, C: {}, D: {}, E: {} };
  const INFO = { A: { terr: 'T3', key: 'd:X', name: 'DEMO_X' }, B: { terr: 'T3', key: 'd:Y', name: 'DEMO_Y' }, C: { terr: 'T1', key: 'd:X', name: 'DEMO_X' }, D: { terr: '', key: 'n:D', name: 'D' }, E: { terr: 'T2', key: 't:DT-1', name: 'E' } };
  const info = (n) => INFO[n];
  const r = PF.autoFile(L, meta, ['A', 'B', 'C', 'D'], info);
  assert.deepEqual(r, { changed: true, projects: 3, folders: 2 }, 'B stays in the user\'s folder');
  assert.equal(meta.B.folder, 'h1');
  const tree = () => PF.rows(L, meta, Object.keys(meta)).map((x) => `${'  '.repeat(x.depth)}${x.kind === 'f' ? `[${x.name}]` : x.name}`);
  assert.deepEqual(tree(), ['[Mine]', '  B', '[Territory T3]', '  [DEMO_X]', '    A', '    C', '[No territory]', '  [D]', '    D', 'E'], 'the user\'s folder first, then T3 and No territory; one folder per key');
  assert.ok(L.filter(PF.isAuto).every((f) => f.open), 'opened');
  assert.equal(PF.clean(L).changed, false, 'the mark is kept by clean()');
  // only: E filed; A moved by hand to the top stays there
  PF.move(L, meta, ['p:A'], { parent: '' });
  PF.autoFile(L, meta, Object.keys(meta), info, (n) => n === 'E');
  assert.deepEqual(tree(), ['[Mine]', '  B', '[Territory T2]', '  [E]', '    E', '[Territory T3]', '  [DEMO_X]', '    C', '[No territory]', '  [D]', '    D', 'A'], 'T1 … T8 in order; A where it was put');
  // never an empty app folder
  assert.equal(PF.autoPrune(L, meta, ['A', 'B', 'C', 'E']), 2, 'D deleted: its folder and No territory go');
  assert.ok(!L.some((f) => f.name === 'No territory'));
  // Set territory
  const x = L.find((f) => f.key === 'd:X'); assert.equal(PF.autoTerr(L, x.id, 'T2').ok, true);
  assert.deepEqual(tree().slice(0, 7), ['[Mine]', '  B', '[Territory T2]', '  [DEMO_X]', '    C', '  [E]', '    E']);
  PF.autoPrune(L, meta, ['A', 'B', 'C', 'E']); assert.ok(!L.some((f) => f.name === 'Territory T3'), 'T3 empty: gone');
  // a long name kept to 100 for an app folder, 60 for the user's
  const long = 'D'.repeat(120); PF.autoFile(L, meta, ['F'], () => ({ terr: 'T2', key: 'd:LONG', name: long })); assert.equal(L.find((f) => f.key === 'd:LONG').name.length, 100);
  assert.equal(PF.rename(L, L.find((f) => f.key === 'd:LONG').id, long).ok, true); assert.equal(L.find((f) => f.key === 'd:LONG').name.length, 100);
  // pfPath carries the mark; adopt finds the app folder of that key here, or makes it again with its mark
  const P = PF.pathOut(L, meta, 'C'); assert.deepEqual(P.map((f) => [f.name, f.auto, f.key]), [['Territory T2', 'terr', 'T2'], ['DEMO_X', 'proj', 'd:X']]);
  const L2 = [], m2 = { pfPath: P }; PF.adopt(L2, m2); assert.deepEqual(L2.map((f) => [f.name, f.auto, f.key]), [['Territory T2', 'terr', 'T2'], ['DEMO_X', 'proj', 'd:X']]); assert.equal(m2.folder, L2[1].id);
  const m3 = { pfPath: P.map((f) => ({ ...f, id: `${f.id}-other` })) }; PF.adopt(L2, m3); assert.equal(m3.folder, L2[1].id, 'the same project folder (by its key), whatever its id'); assert.equal(L2.length, 2);
  // an older phone (7.57 to 7.65): the mark is not read, the folders are plain folders and nothing fails
  const old = L.map(({ auto, key, ...f }) => f); assert.equal(PF.clean(old).list.length, L.length);
  // Put them back: only the app's folders go; the user's folder and what is in it stay; the projects of the app's folders at the top
  const n = PF.autoUndo(L, meta); assert.ok(n >= 3);
  assert.deepEqual(L.map((f) => f.name), ['Mine']); assert.equal(meta.B.folder, 'h1'); assert.ok(['A', 'C', 'E', 'F'].every((k) => !meta[k].folder));
  assert.deepEqual(tree(), ['[Mine]', '  B', 'A', 'C', 'D', 'E', 'F'].filter((t) => t !== 'D' || 'D' in meta), 'the list as before');
});
test('(beta 7.66) an app folder\'s id comes from its key: the same on another phone, and again after it went and came back (a task restored)', () => {
  const info = (n) => ({ terr: n === 'B' ? '' : 'T4', key: n === 'B' ? 'n:B' : 'd:S9_P9_ZETA', name: n === 'B' ? 'B' : 'DEMO_S9_P9_ZETA' });
  const one = [], m1 = { A1: {}, A2: {}, B: {} }, two = [], m2 = { A2: {} };
  PF.autoFile(one, m1, Object.keys(m1), info); PF.autoFile(two, m2, Object.keys(m2), info);
  assert.equal(m1.A1.folder, m2.A2.folder, 'the same project folder id on both phones'); assert.equal(m1.A1.folder, m1.A2.folder);
  assert.equal(one.find((f) => f.key === 'T4').id, two.find((f) => f.key === 'T4').id, 'the same territory folder id');
  assert.notEqual(m1.B.folder, m1.A1.folder); assert.match(m1.A1.folder, /^pfa/); assert.match(one.find((f) => f.auto === 'terr').id, /^pft/);
  const id = m1.A1.folder; delete m1.A1; delete m1.A2; PF.autoPrune(one, m1, Object.keys(m1)); assert.ok(!one.some((f) => f.id === id), 'gone with its tasks');
  m1.A1 = { folder: id }; PF.autoFile(one, m1, Object.keys(m1), info, (n) => n === 'A1'); assert.equal(m1.A1.folder, id, 'filed again: the same id, so its details read as before');
  const L = [{ id: PF.autoId([], 'proj', 'd:OTHER'), name: 'A user\'s folder', parent: '', open: true }]; const m3 = { Q: {} };
  PF.autoFile(L, m3, ['Q'], () => ({ terr: '', key: 'd:OTHER', name: 'OTHER' })); assert.notEqual(m3.Q.folder, L[0].id, 'an id already taken: another'); assert.equal(L.length, 3);
});
