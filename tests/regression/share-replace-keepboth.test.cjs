/* REGRESSION TEST (moved here from tests/share-replace.test.cjs in 7.57). What the user saw (2026-12-14, the 7.57 prompt, part 1; the owner on 13 Dec:
   "two users' edits are never merged"): a project shared to a phone that already had it was put together with the copy there, record by record and
   edit by edit, so neither user's work printed as it was made. Fixed in 7.57 / 2.45.58: Replace, Keep both or Cancel; a changes-only file is refused;
   a file made with a newer G-eSAA (a later Beta too) is refused; the plan template and logo travel once by hash; the file says what it holds first;
   no function that puts two copies together is left (the CEF plans and the splicing details of a file are taken as it holds them).
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. */
/* (beta 7.57, no merge) A shared project is replaced, kept beside or left: the part with no screen. Run: node --test tests/regression/share-replace-keepboth.test.cjs
   The owner (13 Dec): "two users' edits are never merged". The pure part of app.js (between its two markers) runs here on its own:
   - fileApp: the app that made a file, as it is said ("2.45.58 · Beta 7.57").
   - bothNameOf: the name a project from a file opens under beside the one already here: "<name> (from <who>)", then "(from <who> 2)".
   - idsSwap: Keep both gives the file's records and photos ids of their own, wherever the file names them (a record, a photo, the route, a Drawing
     edit's key, splicing details, a CEF plan), and nowhere else (a number, a short word, the roads, the KMZ reference, the template).
   - idsOldName: a photo is still read from the file under the name it has there.
   And what the app's source must keep: Share offers the whole project only, a file never carries this phone's folder or the template another phone
   sent, the version lock's words, the three buttons in their order. Every name and id here is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', '..', 'app', 'app.js'), 'utf8');
const A = '/* (beta 7.57, no merge) the pure part (tests/regression/share-replace-keepboth.test.cjs runs it on its own) */', Z = '/* (beta 7.57, no merge) the end of the pure part */';
const i0 = SRC.indexOf(A), i1 = SRC.indexOf(Z);
assert.ok(i0 > 0 && i1 > i0, 'the pure part is marked in app.js');
const P = vm.runInNewContext(`(() => { ${SRC.slice(i0, i1)}\n return { fileApp, bothNameOf, idsSwap, idsOldName }; })()`, {});
const plain = (v) => JSON.parse(JSON.stringify(v));

test('the app that made a file', () => {
  assert.equal(P.fileApp({ app: 'G-eSAA 2.45.58', beta: '7.57' }), '2.45.58 · Beta 7.57');
  assert.equal(P.fileApp({ app: 'G-eSAA 2.45.58' }), '2.45.58');
  assert.equal(P.fileApp({ app: '2.40.1' }), '2.40.1');
  assert.equal(P.fileApp({}), ''); assert.equal(P.fileApp(null), '');
});

test('Keep both: the name the file’s project opens under', () => {
  const have = new Set(['DEMO A']);
  const taken = (n) => have.has(n);
  assert.equal(P.bothNameOf('DEMO A', 'Juan', taken), 'DEMO A (from Juan)');
  have.add('DEMO A (from Juan)'); assert.equal(P.bothNameOf('DEMO A', 'Juan', taken), 'DEMO A (from Juan 2)');
  have.add('DEMO A (from Juan 2)'); assert.equal(P.bothNameOf('DEMO A', 'Juan', taken), 'DEMO A (from Juan 3)');
  assert.equal(P.bothNameOf('DEMO A', 'Maria', taken), 'DEMO A (from Maria)', 'another sender: its own name');
  assert.equal(P.bothNameOf('DEMO A', 'your backup', taken), 'DEMO A (from your backup)');
  assert.equal(P.bothNameOf('DEMO A', '', taken), 'DEMO A (from a colleague)', 'a file that names no sender');
  assert.equal(P.bothNameOf('DEMO A (from Juan)', 'Juan', taken), 'DEMO A (from Juan) (from Juan)', 'a copy shared back: still a name of its own');
});

test('Keep both: the file’s ids become its own, wherever it names them', () => {
  const R1 = 'dm26rec0000001', R2 = 'dm26rec0000002', PH = 'dm26pho0000001', N1 = 'nw26rec0000001', N2 = 'nw26rec0000002', NP = 'nw26pho0000001';
  const map = new Map([[R1, N1], [R2, N2], [PH, NP], ['splpDEMO0000001', 'splpNEW00000001'], ['77', 'nw26rec0000077']]);
  const meta = { app: 'PoleCam', version: 2, project: 'DEMO A', exported: '2026-11-01T08:00:00.000Z',
    meta: { links: [[R1, R2, 'F12']], mvPin: { [`lbl:${R1}`]: { dx: 12, dy: -6 }, [`${R1}|${R2}`]: { dx: 1 } }, lsrc: { [`${R1}_${R2}`]: 'me' }, mvHide: { [`num:${R2}`]: 1 }, note: `see ${R1}, then ${R2}.`, word: 'dm26rec', n: 12345678901234,
      splice2: { A: { start: R1, photos: { p1: [{ id: 'splpDEMO0000001' }] } } }, cef: { plans: [{ pin: R2 }] } },
    points: [{ id: R1, project: 'DEMO A', photos: [{ pid: R1 }, { pid: PH }], near: R2, accuracy: 4.2 }, { id: R2, project: 'DEMO A' }, { id: 77, project: 'DEMO A', ref: '77' }, { id: 'other00000001', project: 'DEMO A' }],
    drawing: { kind: 'drawing', stores: { cabPin: { [`${R1}>${R2}`]: [1, 2] } }, rta: { items: { [R1]: { t: R2 } } }, roads: { ways: [[`${R1}`, 1, 2]] }, ref: { name: `${R2}.kmz` } },
    tpl: { name: `${R1}.dxf`, hash: '1:a:b' } };
  const keep = plain(meta), out = plain(P.idsSwap(meta, map));
  assert.deepEqual(plain(meta), keep, 'the file as read is not changed');
  assert.deepEqual(out.points.map((p) => p.id), [N1, N2, 'nw26rec0000077', 'other00000001'], 'each record: its new id (a number’s too); one that needs none keeps its own');
  assert.deepEqual(out.points[0].photos, [{ pid: N1 }, { pid: NP }]); assert.equal(out.points[0].near, N2); assert.equal(out.points[0].accuracy, 4.2);
  assert.equal(out.points[2].ref, 'nw26rec0000077', 'a short id only as a whole text');
  assert.deepEqual(out.meta.links, [[N1, N2, 'F12']]);
  assert.deepEqual(Object.keys(out.meta.mvPin), [`lbl:${N1}`, `${N1}|${N2}`], 'the keys of the Drawing edits'); assert.deepEqual(out.meta.lsrc, { [`${N1}_${N2}`]: 'me' }); assert.deepEqual(out.meta.mvHide, { [`num:${N2}`]: 1 });
  assert.equal(out.meta.note, `see ${N1}, then ${N2}.`); assert.equal(out.meta.word, 'dm26rec', 'a part of an id is not an id'); assert.equal(out.meta.n, 12345678901234, 'a number is left');
  assert.equal(out.meta.splice2.A.start, N1); assert.equal(out.meta.splice2.A.photos.p1[0].id, 'splpNEW00000001'); assert.equal(out.meta.cef.plans[0].pin, N2);
  assert.deepEqual(out.drawing.stores.cabPin, { [`${N1}>${N2}`]: [1, 2] }); assert.deepEqual(out.drawing.rta.items, { [N1]: { t: N2 } });
  assert.deepEqual(out.drawing.roads, keep.drawing.roads, 'the roads as they are'); assert.deepEqual(out.drawing.ref, keep.drawing.ref, 'the KMZ reference too'); assert.deepEqual(out.tpl, keep.tpl, 'and the template');
  assert.equal(out.project, 'DEMO A'); assert.equal(out.exported, keep.exported);
  const bare = plain(P.idsSwap({ project: 'X', meta: {}, points: [{ id: R1 }] }, map)); assert.equal(bare.drawing, undefined); assert.equal(bare.tpl, undefined, 'nothing is added to a file without them');
});

test('Keep both: a photo is read from the file under its name there', () => {
  const back = new Map([['nw26rec0000001', 'dm26rec0000001'], ['nw26pho0000001', 'dm26pho0000001'], ['nw26rec0000077', '77']]);
  assert.equal(P.idsOldName('photos/nw26rec0000001.jpg', back), 'photos/dm26rec0000001.jpg');
  assert.equal(P.idsOldName('p1/thumbs/nw26pho0000001.jpg', back), 'p1/thumbs/dm26pho0000001.jpg');
  assert.equal(P.idsOldName('photos/nw26rec0000077.jpg', back), 'photos/77.jpg', 'a short id as a whole');
  assert.equal(P.idsOldName('photos/nw26rec0000001_2.jpg', back), 'photos/dm26rec0000001_2.jpg', 'an id inside a name');
  assert.equal(P.idsOldName('photos/other00000001.jpg', back), 'photos/other00000001.jpg');
  assert.equal(P.idsOldName('points.json', back), 'points.json');
});

test('what the app keeps: the whole project only, no merge when a file is opened, the words asked', () => {
  const fn = (name) => { const i = SRC.indexOf(`function ${name}(`); assert.ok(i > 0, name); return SRC.slice(i, SRC.indexOf('\n  }\n', i)); };
  const sc = fn('shareChoice');
  assert.doesNotMatch(sc, /Only the changes/, 'Share no longer offers only the changes'); assert.match(sc, /label: 'The whole project'/); assert.match(sc, /full: true/); assert.doesNotMatch(sc, /full: false/);
  const sm = SRC.slice(SRC.indexOf('function shareMeta('), SRC.indexOf('\n', SRC.indexOf('function shareMeta(')));
  for (const k of ['folder', 'tplUse', 'logoUse']) assert.match(sm, new RegExp(`delete m\\.${k};`), `a file never carries ${k}`);
  const ob = fn('openBundle');
  assert.match(ob, /if \(await fileLocked\(from\)\) return;/, 'a newer app’s file is refused before anything is read');
  assert.match(ob, /mode, who: first/, 'each project is opened the way it was answered'); assert.doesNotMatch(ob, /mode: 'merge'/);
  assert.match(ob, /if \(!pick\) return;/, 'Cancel changes nothing');
  const oa = fn('openAsk');
  assert.match(oa, /\[\{ label: 'Cancel', value: '', row: true \}, \{ label: 'Keep both', value: 'both', primary: true \}, \{ label: 'Replace', value: 'replace' \}\]/, 'Cancel | Keep both | Replace');
  // ((beta 7.68, changed on purpose) DEV: phone, tablet or computer, the device's own word)
  assert.match(oa, /is already on this \$\{DEV\}/); assert.match(oa, /Changes made on this \$\{DEV\} that were never shared are lost\./);
  const fl = fn('fileLocked');
  assert.match(fl, /This file was made with G-eSAA \$\{x\}\. Update G-eSAA on this \$\{DEV\} to \$\{x\} or newer to open it\./); assert.match(fl, /label: 'Close'/); assert.match(fl, /label: 'Update'/);
  const rz = fn('restoreZip');
  assert.match(rz, /fileLocked\(/, 'a backup of a newer app too'); assert.match(rz, /openAsk\(/, 'and a backup asks the same question');
  assert.match(SRC, /restoreZip\(f, \{ backup: true \}\)/, 'Export › Restore backup');
  assert.match(SRC, /if \(fileNewer\(b\.exportedBy\)\)/, 'the team mailbox: a newer app’s file is not opened');
});

test('no path merges: no function that puts two copies together is left; a file\'s CEF plans and splicing details are taken as it holds them', () => {
  const fn = (name) => { const i = SRC.indexOf(`function ${name}(`); assert.ok(i > 0, name); return SRC.slice(i, SRC.indexOf('\n  }\n', i)); };
  for (const n of ['shJoin', 'shMerge', 'shStamp', 'shFlat', 'cefJoin', 'cefMerge', 'cefIncoming', 'cefDate', 'spliceMerge', 'splJoin', 'spliceIncoming', 'splMergeWhich', 'drwMerge', 'routeMerge', 'xcMerge', 'drwStepsRebase'])
    assert.doesNotMatch(SRC, new RegExp(`function ${n}\\(`), `${n} is gone`);
  assert.doesNotMatch(SRC, /mode: 'merge'|mode === 'merge'/, 'no way of opening a file is called merge');
  assert.match(SRC, /cefHooks\.take = cefTake;/); assert.match(SRC, /splHooks\.take = spliceTake;/);
  assert.match(SRC, /if \(cefHooks\.take\) await cefHooks\.take\(z, pre, proj, meta\.meta, o\);/, 'a file\'s CEF plans: taken'); assert.match(SRC, /if \(splHooks\.take\) await splHooks\.take\(z, pre, proj, meta\.meta, o\);/, 'its splicing details: taken');
  const ct = fn('cefTake'); assert.doesNotMatch(ct, /cefOf\(/, 'this phone\'s CEF plans are not read: nothing is put together with them'); assert.match(ct, /const G = \{ plans: \[\], gone: \{ \.\.\.inc\.gone \} \}/);
  const st = fn('spliceTake'); assert.doesNotMatch(st, /spliceOf|splOf|splicePut/, 'the splicing details as the file holds them');
});
