/* Run with: node --test tests/share-merge.test.cjs
   (stage 40, item 159) Every user's changes kept when a project is shared back and forth. The share merge's pure part of app.js, run on its own (from
   `const shObj` to "the end of the share merge's pure part"): a copy's parts (shFlat, shBuild), their dates at a save (shStamp, shDate) and two copies put
   together part by part (shMerge, shJoin), as the splicing details (meta.splice2, shSplGo) and each CEF plan (meta.cef, shCefGo) are at a Share, a backup
   or the team mailbox. Also: spliceClean2 keeps a copy's dates (T, G) when it has them, and only then. The two users and their project are made up. The
   browser side (two phones, the Drawing, the splicing page, the CEF plan) is tests/share-edits.spec.cjs. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const run = (from, to, names, ctx0) => {
  const a = source.indexOf(from), b = source.indexOf(to);
  assert.ok(a > 0 && b > a, `the pure part is in app.js (${from.trim()})`);
  const ctx = { ...(ctx0 || {}) }; vm.createContext(ctx);
  vm.runInContext(`${source.slice(a, b)}\nthis.out = { ${names.join(', ')} };`, ctx);
  return ctx.out;
};
const lib = run('  const shObj = ', "  /* (stage 40, item 159) the end of the share merge's pure part */", ['shFlat', 'shBuild', 'shStamp', 'shMerge', 'shDate', 'shJoin', 'shTrim', 'shSplGo', 'shCefGo', 'shCapG']);
const spl = run('  const splObj = ', '  /* (stage 26) the end of the pure part */', ['spliceClean2'], { SPL_MAX: +((source.match(/SPL_MAX = (\d+)/) || [])[1] || 0) });
const J = (x) => JSON.parse(JSON.stringify(x)); // (out of the vm's realm, for deepEqual)
const t = (h) => `2026-12-0${Math.floor(h / 24) + 1}T${String(h % 24).padStart(2, '0')}:00:00.000Z`;

/** A save of a copy (parts) at time h, from the copy before it (old, or null): { parts, T, G, at } as kept. */
const save = (old, parts, h, go) => ({ parts: J(parts), ...J(lib.shDate(old, J(parts), go || lib.shSplGo, t(h))), at: t(h) });
/** Two copies put together (this phone's, the one that came): { parts, T, G, at, took, gone, kept } (plain). */
const join = (cur, inc, go) => J(lib.shJoin(cur, inc, go || lib.shSplGo));
const kept = (j) => ({ parts: j.parts, T: j.T, G: j.G, at: j.at });

/** A made-up project's splicing details: answers per item, the canvas's elements (id; cables: fid), data changes, drawing changes, title, settings. */
const SPL0 = {
  A: { started: true, start: 'site-1', spl: { 'run-1|p1|p4': { tubes: [1, 2] }, 'run-2|p4|p9': { tubes: [3] } }, encType: { p4: 'closure' },
    canvas: { recs: [{ id: 'c1', x: 10, y: 20 }], runs: [{ fid: 'f1', path: [[0, 0], [5, 5]] }], ins: [] } },
  D: { rec: { p4: { poleId: 'DEMO-P4' } }, odf: {} },
  E: { sld: { 'lbl:p4': { dx: 1, dy: 2 }, '@pin': { s: 1, px: 0, py: 0 } }, detailed: {} },
  title: { project: 'DEMO NORTH' },
  set: { tube: 'lowest' },
};

test('shFlat and shBuild: a copy into its parts and back, as it was (the splicing details, a CEF plan, a depth)', () => {
  const { shFlat, shBuild, shSplGo, shCefGo } = lib;
  for (const [v, go] of [[SPL0, shSplGo], [{ v: 2, site: { id: 'DEMO SITE', h: 30 }, gates: [[1, 2]], els: [{ id: 'e1', k: 'odf' }, { id: 'e2', k: 'rru' }], lab: { 'e1:name': { t: 'ODF 1' } }, more: [] }, shCefGo], [{ a: { b: { c: 1 } }, d: [1, 2], e: {} }, 2]]) {
    const M = shFlat(J(v), go); assert.deepEqual(J(shBuild(M)), J(v));
  }
  const M = shFlat(J(SPL0), shSplGo), keys = [...M.keys()];
  for (const p of [['A', 'spl', 'run-1|p1|p4'], ['A', 'canvas', 'recs', ['c1']], ['A', 'canvas', 'runs', ['f1']], ['D', 'rec', 'p4'], ['E', 'sld', 'lbl:p4', 'dx'], ['E', 'sld', '@pin', 's'], ['E', 'detailed'], ['title', 'project'], ['set', 'tube']]) {
    assert.ok(keys.includes(JSON.stringify(p)), `a part of its own: ${JSON.stringify(p)} (in ${keys.join(' ')})`);
  }
  assert.ok(!keys.some((k) => k.startsWith('["A","spl","run-1|p1|p4",')), 'an answer is one part (its tubes are not split)');
  const C = [...shFlat({ site: { id: 'S', h: 30 }, els: [{ id: 'e1' }], gates: [[1, 2]], lab: { a: { t: 'x' } } }, shCefGo).keys()];
  assert.deepEqual(C, ['["site","id"]', '["site","h"]', '["els",["e1"]]', '["gates"]', '["lab","a"]'], 'a CEF plan: each site field, each element, the gates whole, each label');
});

test('shStamp / shDate: each part changed dated with its save; taken away: in G; the rest keeps its date', () => {
  const s1 = save(null, SPL0, 1);
  assert.deepEqual(s1.T, {}, 'a first save: every part of the copy’s own time (no date of its own)');
  assert.deepEqual(s1.G, {});
  const p2 = J(SPL0); p2.A.spl['run-1|p1|p4'] = { tubes: [1] }; delete p2.A.encType.p4; p2.E.sld['lbl:p4'].dx = 7;
  const s2 = save(s1, p2, 2);
  assert.deepEqual(s2.T[JSON.stringify(['A', 'spl', 'run-2|p4|p9'])], t(1), 'unchanged: its first date');
  assert.equal(s2.T[JSON.stringify(['A', 'spl', 'run-1|p1|p4'])], undefined, 'changed: the copy’s own time (t2)');
  assert.equal(s2.T[JSON.stringify(['E', 'sld', 'lbl:p4', 'dy'])], t(1), 'only the field changed: dx; dy keeps its date');
  assert.deepEqual(s2.G, { [JSON.stringify(['A', 'encType', 'p4'])]: t(2) }, 'taken away: its time');
  const s3 = save(s2, p2, 3);
  assert.equal(s3.T[JSON.stringify(['A', 'spl', 'run-1|p1|p4'])], t(2), 'saved again unchanged: its date stays');
  const r = J(lib.shStamp({ a: 1 }, { a: 1, b: 2 }, t(5), 1, null, null, t(4)));
  assert.deepEqual(r, { T: { '["a"]': t(4), '["b"]': t(5) }, G: {} }, 'a copy saved by an app before this one (no dates): its parts of the time it was saved');
});

test('shJoin: two users’ changes put together, each part’s later change kept; the same both ways; the same file twice changes nothing', () => {
  const base = save(null, SPL0, 1);
  // user 1 (Juan): an answer changed, a text moved, the title; user 2 (Maria): another answer, the same text's size, a canvas element added
  const a = J(SPL0); a.A.spl['run-1|p1|p4'] = { tubes: [1, 2, 4] }; a.E.sld['lbl:p4'].dx = 9; a.title.project = 'DEMO NORTH 2';
  const b = J(SPL0); b.A.spl['run-2|p4|p9'] = { tubes: [3, 5] }; b.E.sld['lbl:p4'].size = 3.5; b.A.canvas.recs.push({ id: 'c2', x: 40, y: 50 });
  const A1 = save(base, a, 2), B1 = save(base, b, 3);
  const onA = join(A1, B1), onB = join(B1, A1);
  for (const [j, who] of [[onA, 'Juan’s phone'], [onB, 'Maria’s phone']]) {
    const P = j.parts;
    assert.deepEqual(P.A.spl, { 'run-1|p1|p4': { tubes: [1, 2, 4] }, 'run-2|p4|p9': { tubes: [3, 5] } }, `${who}: both answers`);
    assert.deepEqual(P.E.sld['lbl:p4'], { dx: 9, dy: 2, size: 3.5 }, `${who}: the move and the text format of one text, both`);
    assert.equal(P.title.project, 'DEMO NORTH 2', `${who}: the title`);
    assert.deepEqual(P.A.canvas.recs.map((x) => x.id), ['c1', 'c2'], `${who}: the element added`);
    assert.equal(j.at, t(3), `${who}: the later of the two`);
  }
  assert.equal(onA.took, 3, 'Juan takes Maria’s three changes'); assert.equal(onB.took, 3, 'Maria takes Juan’s three');
  assert.deepEqual(onA.parts, J(lib.shBuild(lib.shFlat(onB.parts, lib.shSplGo))), 'both phones end with the same');
  const again = join(kept(onA), B1);
  assert.equal(again.took + again.gone, 0, 'the same file again: nothing taken'); assert.deepEqual(again.parts, onA.parts, 'and nothing changed');
  const back = join(kept(onA), kept(onB));
  assert.equal(back.took + back.gone, 0, 'Maria’s merged copy back on Juan’s phone: nothing new'); assert.deepEqual(back.parts, onA.parts);
});

test('shJoin: the same part changed on both: the later wins; a part taken away stays away unless changed later; a part with no word stays', () => {
  const base = save(null, SPL0, 1);
  const a = J(SPL0); a.A.spl['run-1|p1|p4'] = { tubes: [9] }; delete a.D.rec.p4; // Juan at t2: an answer, a rename taken back
  const b = J(SPL0); b.A.spl['run-1|p1|p4'] = { tubes: [8] }; b.A.encType.p9 = 'dummy'; // Maria at t3: the same answer, a new enclosure
  const A1 = save(base, a, 2), B1 = save(base, b, 3), onA = join(A1, B1);
  assert.deepEqual(onA.parts.A.spl['run-1|p1|p4'], { tubes: [8] }, 'Maria’s later answer');
  assert.equal(onA.parts.D.rec && onA.parts.D.rec.p4, undefined, 'Juan’s rename taken back: away (Maria never changed it)');
  assert.equal(onA.parts.A.encType.p9, 'dummy', 'Maria’s new one');
  const onB = join(B1, A1);
  assert.deepEqual(onB.parts.A.spl['run-1|p1|p4'], { tubes: [8] }, 'on Maria’s phone: hers, the later'); assert.equal(onB.kept, 1, 'kept: one of hers over Juan’s');
  assert.equal(onB.parts.D.rec && onB.parts.D.rec.p4, undefined, 'and the rename away there too'); assert.equal(onB.gone, 1);
  // Maria changes the rename again after Juan took it away: hers stays
  const c = J(b); c.D.rec.p4 = { poleId: 'DEMO-P4-B' }; const B2 = save(B1, c, 4), onA2 = join(kept(onA), B2);
  assert.deepEqual(onA2.parts.D.rec.p4, { poleId: 'DEMO-P4-B' }, 'changed after it was taken away: back, as changed');
  // a copy that does not have a part at all (no date for it): the part stays
  const d = J(SPL0); delete d.A.encType; const D1 = { parts: d, T: {}, G: {}, at: t(9) }, onA3 = join(kept(onA), D1);
  assert.equal(onA3.parts.A.encType.p9, 'dummy', 'no word of it: kept');
});

test('shJoin: a copy with no dates (an app before this one): none (the old rule, whole, is the caller’s); a copy kept here with no dates: its time', () => {
  const base = save(null, SPL0, 1), old = { parts: J(SPL0), at: t(5) };
  assert.equal(lib.shJoin(base, old, lib.shSplGo), null);
  assert.equal(lib.shJoin(base, { ...old, T: 'x' }, lib.shSplGo), null);
  const a = J(SPL0); a.title.project = 'DEMO LATER'; const A1 = save(base, a, 6);
  const j = join({ parts: J(SPL0), at: t(2) }, A1);
  assert.equal(j.parts.title.project, 'DEMO LATER'); assert.equal(j.took, 1);
});

test('shMerge: a part made a value on one phone and gone into on the other: the later of the two', () => {
  const { shMerge, shFlat, shBuild } = lib;
  const mine = { M: shFlat({ els: [{ id: 'e1' }, { id: 'e2' }] }, 2), T: {}, G: {}, t0: t(2) };
  const theirs = { M: shFlat({ els: [] }, 2), T: {}, G: { '["els",["e1"]]': t(1) }, t0: t(1) };
  assert.deepEqual(J(shBuild(shMerge(mine, theirs, false).M)), { els: [{ id: 'e1' }, { id: 'e2' }] }, 'mine later: the list as mine (theirs emptied it before)');
  const theirs2 = { ...theirs, t0: t(3), G: { '["els",["e1"]]': t(3), '["els",["e2"]]': t(3) } };
  assert.deepEqual(J(shBuild(shMerge(mine, theirs2, false).M)), { els: [] }, 'theirs later: all taken away, the list empty');
});

test('shCapG: at most so many deletions kept, the latest', () => {
  const G = {}; for (let i = 0; i < 10; i++) G[`p${i}`] = t(i);
  assert.deepEqual(Object.keys(J(lib.shCapG(G, 3))).sort(), ['p7', 'p8', 'p9']);
});

test('spliceClean2: a copy’s dates (T, G) kept when it has them, and only then (an older copy as before)', () => {
  const s0 = { v: 2, A: { started: true }, D: {}, E: {}, title: {}, set: {}, at: t(1), by: 'Juan Demo', o: 'juan', made: t(1) };
  assert.ok(!('T' in J(spl.spliceClean2(s0))) && !('G' in J(spl.spliceClean2(s0))), 'no dates: none added');
  const c = J(spl.spliceClean2({ ...s0, T: { '["title","project"]': t(0), bad: 5 }, G: 'x' }));
  assert.deepEqual(c.T, { '["title","project"]': t(0) }, 'dates: texts only'); assert.deepEqual(c.G, {}, 'G: none readable, none');
});
