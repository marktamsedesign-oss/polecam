/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in the splicing details, edits kept by a cable's place in a list (len:3, cab:3, fib:3:12, spl:<point>:3:12,
     fib:3:<point>:k1, lbl:<point>:ck1, an As-Built tag by its place) went to another cable, or were lost, when a closure was hidden, added
     or brought back, or a route changed. A catch-all: no key the page saves (a part's, a group's, a label's leader, a place kept for a
     label) may be made from a place in a list. Every key of both drawings, on several made-up projects, must read as what it belongs to:
     a point of the project, a cable's own key, a fiber or port number, a text box's own id, a fixed word, a sheet's slot on the paper,
     a twin's number. A new kind of key fails here until it is added to the grammar below, on purpose.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, items E2 and E19; this check: part E's catch-all).
   Run: node --test tests/regression/splice-no-key-from-a-list-position.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_splice.cjs');
const { F, AK, SP, PIPE } = H;

const pcKey = (id) => String(id == null ? '' : id).replace(/[^A-Za-z0-9_.~-]/g, '_');
const TWIN = /^(.*?)(~[2-9]\d*)?$/; /* (a second run toward the same point: <point>~2; the first has no number) */

/** The made-up project (tests/splice-fixture.cjs) as the app gives it, made richer: o.split RUN 2 drawn as two RUNs meeting at CL-0820's
    pole; o.riser RIVERSIDE's UG cable to TP-0731 with RUN 1 cut there; o.add a closure added on TP-0705; o.rev every list the other way
    round (the records, the RUNs, each RUN's own order kept) */
function data(o) {
  o = o || {}; const d = F.hostData();
  if (o.split) { const R2 = d.runs.find((r) => r.fid === 'd7f2'), p = R2.path, i = p.indexOf('d7tn20'); R2.path = p.slice(0, i + 1); d.runs.push(Object.assign({}, R2, { fid: 'd7f3', n: 3, path: p.slice(i) })); }
  if (o.riser) { const R1 = d.runs.find((r) => r.fid === 'd7f1'), k = R1.path.indexOf('d7tp31'); R1.path = R1.path.slice(0, k + 1);
    d.runs.push({ fid: 'd7ug', n: 4, ex: false, size: 72, cab: '', fam: '', notSet: false, fpt: 12, cid: '', meth: 'UG', len: 36.9, dec: true, path: ['d7site02', 'd7tp31'], sizes: [72] }); }
  if (o.add) { const q = d.records.find((r) => r.id === 'd7tp05'); q.closure = true; q.closureId = 'CL-0705'; q.boq = Object.assign({}, q.boq, { clo: '72C', cloSt: 'New' }); }
  if (o.rev) { d.records.reverse(); d.runs.reverse(); }
  return d;
}
const pst = { 13: 'reserve', 14: 'reserve', 20: 'broken' }, pn = { 13: { site: 'Demo Site', siteId: 'PLA-0000', project: 'Demo Project', date: '2026-12-08' }, 14: { site: 'Demo Site', project: 'Demo Project' }, 20: { m: 900, rem: 'Demo break' } };
/** The answers: both exchanges, three fibers, a reserve and a broken port, two text boxes; o.hide CL-0712 hidden; o.later RIVERSIDE later */
function answers(P, o) {
  o = o || {};
  return Object.assign(AK.freshAnswers(P), { start: 'd7pp20', started: true, to: o.later ? ['d7site01'] : ['d7site01', 'd7site02'], later: o.later ? ['d7site02'] : [], toDone: true, count: 3, countDone: true,
    live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] }, term: { d7site01: { pst, pn } }, texts: [{ id: 't1', s: 'DEMO NOTE ONE' }, { id: 't2', s: 'DEMO NOTE TWO' }],
    hide: o.hide ? { d7tp12: true } : {} });
}
const CASES = [
  ['the made-up project', {}, {}], ['As-Built', {}, {}, 'built'], ['CL-0712 hidden', {}, { hide: true }], ['a closure added on TP-0705', { add: true }, {}],
  ['RUN 2 in two RUNs', { split: true }, {}], ['a riser and a UG cable', { riser: true }, {}], ['RIVERSIDE later', {}, { later: true }], ['As-Built, CL-0712 hidden, a riser', { riser: true }, { hide: true }, 'built']];
function run(d, o, stage) { const P = AK.fromApp(d); return PIPE.recompute(P, { v: 2, A: answers(P, o), set: { tube: 'lowest', ek: 2 } }, { stage: stage || 'plan' }); }

/** Every key the page can save, of both drawings: each part's, group's and leader's key, each label's owner, each place kept for a label */
function keysOf(r) {
  const out = [];
  for (const v of ['sld', 'det']) {
    const b = SP.build(Object.assign({}, r.model, { modelSpace: true }), [v === 'det' ? 'detailed' : 'sld']);
    b.sheets[0].prims.forEach((q) => { for (const f of ['part', 'grp', 'ldr', 'ow']) if (q[f]) out.push({ v, f, k: String(q[f]) }); });
    Object.keys(((b.plan || {}).lblPick || {})[v] || {}).forEach((k) => out.push({ v, f: '@lh', k }));
  }
  return out;
}
/** What a key reads as; a string: why it is not allowed */
function check(x, r) {
  const ids = new Set(r.model.points.map((p) => String(p.id))), pcs = new Set([...ids].map(pcKey)), cabs = new Set(Object.values(r.ctx.kmap || {}).map(String));
  const texts = new Set(((r.A || {}).texts || []).map((t) => String(t.id)));
  const pt = (s) => ids.has(s), cab = (s) => cabs.has(s), num = (s) => /^[1-9]\d*$/.test(s), far = (s) => { const m = TWIN.exec(s); return pcs.has(m[1]); };
  let k = x.k;
  /* (a place kept for a label, @lh: <its owner>#n, n the owner's nth label as the layout places them, in the code's own order: a hint of
     where it was put last, never an edit; a hint that names nothing now is not used) */
  if (x.f === '@lh') { const m = /^(.*)#\d+$/.exec(k); if (!m) return 'a kept place with no number'; k = m[1]; }
  if (x.f === 'ow' || x.f === '@lh') {
    let m;
    if ((m = /^n:(.*)$/.exec(k))) return pt(m[1]) || 'n: not a point';
    if ((m = /^c:(.*)$/.exec(k))) return cab(m[1]) || 'c: not a cable\'s own key';
    if ((m = /^e:(.*)\|([^|]*)$/.exec(k))) return (cab(m[1]) && pt(m[2])) || 'e: not a cable and a point';
    if ((m = /^cab:(.*)$/.exec(k))) return cab(m[1]) || 'cab: not a cable\'s own key';
    if ((m = /^pt:(.*)$/.exec(k))) return pt(m[1]) || 'pt: not a point';
    if ((m = /^leg:g-(.*)$/.exec(k)) && x.f === '@lh') return pt(m[1]) || 'leg: not a leg to a point'; /* (a leg by the point it goes to, A.legs['g-' + point]) */
    return 'an owner of an unknown kind';
  }
  const i = k.indexOf(':'), kind = i < 0 ? k : k.slice(0, i), rest = i < 0 ? '' : k.slice(i + 1), a = rest.split('|');
  switch (kind) {
    case 'legend': case 'conn': case 'title': return rest === '' || 'a fixed word with more after it';
    case 'frm': return num(rest) || rest === '0' || 'frm: not a sheet\'s slot'; /* (a sheet's slot on the paper: frame 0 and the frames @sheets adds, on purpose) */
    case 'sym': return pt(rest) || 'sym: not a point';
    case 'note': return texts.has(rest) || 'note: not a text box\'s own id';
    case 'cab': case 'clbl': case 'len': return cab(rest) || kind + ': not a cable\'s own key';
    case 'spl': return (a.length === 3 && pt(a[0]) && cab(a[1]) && num(a[2])) || 'spl: not <point>|<cable>|<fiber>';
    case 'port': { const j = rest.lastIndexOf(':'); return (j > 0 && pt(rest.slice(0, j)) && num(rest.slice(j + 1))) || 'port: not <point>:<port>'; }
    case 'tag': return (a.length === 2 && pt(a[0]) && pt(a[1])) || 'tag: not <point>|<the leg\'s other end>';
    case 'fib':
      if (x.v === 'det') return (a.length === 2 && cab(a[0]) && num(a[1])) || 'fib (detailed): not <cable>|<fiber>';
      return (cab(a[0]) && pt(a[1]) && (a.length === 2 || (a.length === 3 && (a[2] === 'x' || far(a[2]))))) || 'fib (single line): not <cable>|<point>[|<where it goes>]';
    case 'lbl': { /* (read here, not with the engine's partParse: lbl:<point>, lbl:<point>:<piece>) */
      const j = rest.lastIndexOf(':'), pc0 = j < 0 ? '' : rest.slice(j + 1), parsed = j >= 0 && /^(n|r|x|pn|[cu].*)$/.test(pc0) && rest.slice(0, j) !== 'off' ? { id: rest.slice(0, j), pc: pc0 } : { id: rest };
      if (parsed.pc == null) return pt(parsed.id) || 'lbl: not a point';
      if (!pt(parsed.id)) return 'lbl: not a point';
      if (/^(n|r|x|pn)$/.test(parsed.pc)) return true;
      if (/^[cu]\./.test(parsed.pc)) return far(parsed.pc.slice(2)) || 'lbl: a line not named by where it goes';
      return 'lbl: an unknown piece ' + parsed.pc; }
    default: return 'an unknown kind of key';
  }
}

test('every key of both drawings, on eight made-up projects, names what it belongs to: never a place in a list', () => {
  const kinds = new Set();
  for (const [say, dO, aO, stage] of CASES) {
    const r = run(data(dO), aO, stage), K = keysOf(r); assert.ok(K.length > 50, say + ': drawn');
    for (const x of K) { const ok = check(x, r); assert.equal(ok, true, say + ': ' + x.v + ' ' + x.f + ' ' + x.k + ': ' + ok); kinds.add(x.v + ' ' + x.f + ' ' + x.k.split(':')[0]); }
  }
  /* the grammar was met by each kind the drawings make (so a case that stopped making one is seen) */
  for (const k of ['sld part sym', 'sld part lbl', 'sld part cab', 'sld part clbl', 'sld part len', 'sld part fib', 'sld part note', 'sld part tag', 'sld part legend', 'sld part conn', 'sld part frm', 'sld part title', 'sld grp lbl', 'sld grp fib',
    'det part sym', 'det part lbl', 'det part cab', 'det part clbl', 'det part fib', 'det part spl', 'det part port', 'det part legend', 'det part frm', 'det grp lbl', 'det ldr clbl', 'sld ow n', 'sld ow e', 'det ow c', 'sld @lh pt', 'sld @lh e', 'sld @lh cab', 'sld @lh leg', 'det @lh cab', 'det @lh n'])
    assert.ok(kinds.has(k), 'checked: ' + k + ' (' + [...kinds].sort().join(', ') + ')');
  assert.ok([...kinds].some((k) => /lbl/.test(k)), 'labels');
});

/* (the places kept for labels (@lh, which of a label's candidate places it took) and the sheets' slots (frm:) follow the layout, which may
   take another way with another order: they are left out here; their grammar is checked above) */
test('the same project with its records and RUNs in another order gives the same keys', () => {
  const ks = (r) => keysOf(r).filter((x) => x.f !== '@lh' && !/^frm:/.test(x.k)).map((x) => x.v + ' ' + x.f + ' ' + x.k);
  for (const [say, dO, aO, stage] of CASES) {
    const a = ks(run(data(dO), aO, stage)), b = ks(run(data(Object.assign({ rev: true }, dO)), aO, stage));
    assert.deepEqual([...new Set(b)].sort(), [...new Set(a)].sort(), say + ': the same keys');
  }
});

test('a key made from a place in a list fails the grammar (the check itself)', () => {
  const r = run(data(), {});
  for (const [v, f, k] of [['sld', 'part', 'len:3'], ['det', 'part', 'cab:3'], ['det', 'part', 'fib:3:12'], ['det', 'part', 'spl:d7tp20:3:12'], ['sld', 'part', 'fib:3:d7tp20:k1'], ['sld', 'part', 'lbl:d7site01:ck1'],
    ['sld', 'part', 'tag:d7site01:0'], ['sld', 'part', 'lbl:d7site01:c.k1'], ['sld', 'ow', 'e:3:d7tp20'], ['det', '@lh', 'cab:3#0'], ['sld', '@lh', 'leg:k1#0'], ['sld', 'part', 'fib:d7f2~d7tn20~d7tp20|d7tp20|k1'], ['sld', 'part', 'note:0'], ['sld', 'part', 'lane:3|1']])
    assert.notEqual(check({ v, f, k }, r), true, v + ' ' + f + ' ' + k + ' must fail');
});
