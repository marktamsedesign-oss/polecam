/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, item E5; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: a cell of a CEF plan's table (the CEF table, the runs' table, ...) or a text of a photo page, changed on the Sheets, jumped to
   another row when an item was added or taken away above it, or vanished: an edit was kept by the sheet, its words and which one of those words on
   the sheet it was ('ISOMETRIC|1|3': the third "1" of the sheet).
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E5).
   A text of a table is now known by its table, its row (the row's item: a run's id, the CEF table's row name, a cable, a rack and its item) and its
   column; a text of a detail by its item, of a photo page by its photo; the site's two sizes by which they are; any other text by its sheet and its
   words. Never by a place in a list: an edit stays on its row, or, where its words changed, does nothing. No id holds a list position.
   Run: node --test tests/regression/cef-sheet-edits-stay-on-their-row.test.cjs. Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const H = require('./_cef.cjs');

const E = H.engine();
const ALL = {};      /* every page: the details and the photo pages too */
const clone = (o) => JSON.parse(JSON.stringify(o));
const sheet = (sk, name) => H.frameTexts(E, sk, ALL).find((s) => s.name === name);
const byRole = (sh, role) => sh.texts.find((t) => t.rk === role);
/** the texts of a sheet on the same row of a table as the text t (the same height on the sheet) */
const sameRow = (sh, t) => sh.texts.filter((q) => Math.abs(q.p[1] - t.p[1]) < 0.6);
const withStx = (sk, stx) => { const s = clone(sk); s.site.stx = Object.assign({}, s.site.stx || {}, stx); return s; };
const count = (sh, s) => sh.texts.filter((t) => t.s === s).length;

test('E5: a cell of the runs\' table stays on its run when a run above it is taken away or added; its number, changed, does nothing', () => {
  const sk = H.named(E), [A, B] = sk.runs;
  assert.ok(sk.runs.length >= 3, 'the made-up plan has three runs');
  const L0 = sheet(sk, 'LEGEND'), name = byRole(L0, 't:RUNS:' + B.id + ':DRAWN RUN'), no = byRole(L0, 't:RUNS:' + B.id + ':NO.');
  assert.ok(name && no, 'the cells of the second run');
  const ed = withStx(sk, { [name.tid]: { t: 'ZQ RUN B' }, [no.tid]: { t: 'ZQ NO B' } });
  let L = sheet(ed, 'LEGEND');
  assert.equal(count(L, 'ZQ RUN B'), 1); assert.equal(count(L, 'ZQ NO B'), 1, 'both edits print');

  /* the first run taken away: the second run is the first row now */
  const less = clone(ed); less.runs = less.runs.filter((r) => r.id !== A.id);
  L = sheet(less, 'LEGEND');
  const len = byRole(L, 't:RUNS:' + B.id + ':LENGTH');
  assert.equal(count(L, 'ZQ RUN B'), 1, 'the run\'s name: printed once');
  assert.ok(sameRow(L, len).some((t) => t.s === 'ZQ RUN B'), 'on its own run\'s row');
  assert.equal(count(L, 'ZQ NO B'), 0, 'its number is 1 now: the edit made on "2" does nothing, and is not put on the run that is number 2 now');
  assert.equal(count(L, '2'), 1, 'the run numbered 2 now prints its own number');

  /* a run added before the others: still on its run */
  const more = clone(ed); more.runs.unshift(Object.assign(clone(sk.runs[2]), { id: 'edemo01' }));
  L = sheet(more, 'LEGEND');
  assert.equal(count(L, 'ZQ RUN B'), 1);
  assert.ok(sameRow(L, byRole(L, 't:RUNS:' + B.id + ':LENGTH')).some((t) => t.s === 'ZQ RUN B'), 'on its own run\'s row');
  assert.equal(count(L, 'ZQ NO B'), 0, 'its number is 3 now: the edit does nothing');
});

test('E5: a cell of the CEF table stays on its row when a row is added above it; a cell whose words changed does nothing', () => {
  const sk = H.named(E), I0 = sheet(sk, 'ISOMETRIC');
  const qty = byRole(I0, 't:CEF:CLOSURE:QTY'), typ = byRole(I0, 't:CEF:CLOSURE:TYPE'), len = byRole(I0, 't:CEF:TRENCH:LENGTH');
  assert.ok(qty && typ && len, 'the CLOSURE row and the trench\'s length');
  assert.equal(qty.s, '1', 'one closure: its QTY is "1", as other rows\' QTY');
  const ed = withStx(sk, { [qty.tid]: { t: 'ZQ QTY' }, [typ.tid]: { t: 'ZQ HYBRID' }, [len.tid]: { t: 'ZQ LEN' } });
  let I = sheet(ed, 'ISOMETRIC');
  for (const s of ['ZQ QTY', 'ZQ HYBRID', 'ZQ LEN']) assert.equal(count(I, s), 1, s + ' prints');

  /* a dummy NAP added: its row comes before the CLOSURE row, with a QTY of "1" too */
  const nap = H.run(E, '(() => { const S = ARG; S.els.push(newEl("dnap", 3, 3)); return S; })()', ed);
  I = sheet(nap, 'ISOMETRIC');
  const napRow = byRole(I, 't:CEF:DUMMY NAP:LIST OF ACTIVITY'), clo = byRole(I, 't:CEF:CLOSURE:LIST OF ACTIVITY');
  assert.ok(napRow && clo, 'the DUMMY NAP row and the CLOSURE row');
  assert.ok(napRow.p[1] > clo.p[1], 'the DUMMY NAP row is above the CLOSURE row');
  assert.equal(count(I, 'ZQ QTY'), 1, 'the QTY edit printed once');
  assert.ok(sameRow(I, clo).some((t) => t.s === 'ZQ QTY'), 'on the CLOSURE row');
  assert.ok(!sameRow(I, napRow).some((t) => /^ZQ/.test(t.s)), 'nothing of it on the DUMMY NAP row');
  assert.ok(sameRow(I, clo).some((t) => t.s === 'ZQ HYBRID'), 'the TYPE edit on the CLOSURE row');

  /* the trench made longer: its length's words changed, the edit does nothing (it is not put on another cell) */
  const longer = clone(ed), tr = longer.runs.find((r) => r.kind === 'trench'); tr.pts[tr.pts.length - 1][0] += 2;
  I = sheet(longer, 'ISOMETRIC');
  assert.notEqual(byRole(I, 't:CEF:TRENCH:LENGTH').s, len.s, 'the trench\'s length changed');
  assert.equal(count(I, 'ZQ LEN'), 0, 'the edit made on the old length does nothing');
});

test('E5: a photo\'s caption stays on its photo when a photo before it is taken away', () => {
  const ph = (id, title) => ({ id, title, cap: 'THE SAME DEMO CAPTION', w: 4, h: 3 });
  const sk = H.named(E, null); sk.photos = [ph('phdemoA0001', 'DEMO A'), ph('phdemoB0001', 'DEMO B'), ph('phdemoC0001', 'DEMO C')];
  const P0 = sheet(sk, 'PHOTOS 1'), capB = P0.texts.find((t) => t.rk === 'ph:phdemoB0001' && t.s === 'THE SAME DEMO CAPTION');
  assert.ok(capB, 'photo B\'s caption');
  const ed = withStx(sk, { [capB.tid]: { t: 'ZQ CAPTION B' } });
  let P = sheet(ed, 'PHOTOS 1');
  assert.equal(count(P, 'ZQ CAPTION B'), 1);
  const less = clone(ed); less.photos.shift();
  P = sheet(less, 'PHOTOS 1');
  const tB = P.texts.find((t) => t.s === 'DEMO B'), tC = P.texts.find((t) => t.s === 'DEMO C'), z = P.texts.find((t) => t.s === 'ZQ CAPTION B');
  assert.ok(tB && tC && z, 'the two photos left, and the edit');
  assert.equal(count(P, 'ZQ CAPTION B'), 1, 'printed once');
  assert.ok(Math.abs(z.p[0] - tB.p[0]) < 0.6, 'under photo B (its first place now), not under photo C (in the place B had)');
  assert.equal(count(P, 'THE SAME DEMO CAPTION'), 1, 'photo C keeps its own caption');
});

test('E5: no id of a sheet\'s text holds a list position: each is its sheet, its role and its words, and a role names items by their ids', () => {
  const sk = H.named(E); sk.photos = [{ id: 'phdemoA0001', title: 'DEMO A', cap: 'A DEMO CAPTION', w: 4, h: 3 }];
  const ids = new Set(sk.runs.map((r) => r.id)), els = new Set(); const walk = (L) => { for (const e of L || []) { els.add(e.id); if (e.inside) walk(e.inside.els); } }; walk(sk.els);
  let n = 0;
  for (const sh of H.frameTexts(E, sk, ALL)) for (const t of sh.texts) {
    if (!t.tid) continue; n++;
    const pg = sh.name.replace(/^(DETAILS|PHOTOS) \d+$/, '$1');
    assert.equal(t.tid, H.run(E, 'stxKey(ARG[0], ARG[1], ARG[2])', [pg, t.rk || '', t.s]), `${t.tid}: made of its sheet, its role and its words alone (no count of which one)`);
    for (const part of String(t.rk || '').split(':')) assert.ok(!/^\d+$/.test(part), `${t.tid}: no part of its role is a number`);
    const m = /^t:RUNS:([^:]+):/.exec(t.rk || ''); if (m && m[1] !== 'HEAD' && m[1] !== 'TITLE') assert.ok(ids.has(m[1]), `${t.tid}: a run's id`);
    const d = /^det:([^.:]+)/.exec(t.rk || ''); if (d) assert.ok(els.has(d[1]), `${t.tid}: an item's id`);
    const p = /^ph:([^:]+)/.exec(t.rk || ''); if (p) assert.equal(p[1], 'phdemoA0001', `${t.tid}: the photo's id`);
  }
  assert.ok(n > 300, `every text of every page checked (${n})`);
});

test('E5: an edit saved before beta 7.57 on a cell of the CEF table is moved, once, to that cell', () => {
  const sk = H.named(E), I0 = sheet(sk, 'ISOMETRIC'), qty = byRole(I0, 't:CEF:CLOSURE:QTY');
  const old = H.run(E, 'buildSheets(ARG, {}).find((s) => s.name === "ISOMETRIC").prims.filter((p) => p.k === "tx" && p.rk === "t:CEF:CLOSURE:QTY").map((p) => p.tid0)', sk)[0];
  assert.match(old, /^ISOMETRIC\|1\|\d+$/, 'its id of before: the sheet, "1" and which "1" of the sheet it was');
  const ed = withStx(sk, { [old]: { t: 'ZQ OLD QTY' } });
  const r = H.run(E, '(() => { const S = ARG, M = stxMigrate(S), n = stxMoved(S.site, M); return { n, stx: S.site.stx, again: stxMigrate(S) }; })()', ed);
  assert.equal(r.n, 1); assert.deepEqual(Object.keys(r.stx), [qty.tid], 'moved to the cell\'s id of today'); assert.equal(r.again, null, 'once');
  const moved = clone(ed); moved.site.stx = r.stx;
  const I = sheet(H.run(E, '(() => { const S = ARG; S.els.push(newEl("dnap", 3, 3)); return S; })()', moved), 'ISOMETRIC');
  assert.ok(sameRow(I, byRole(I, 't:CEF:CLOSURE:LIST OF ACTIVITY')).some((t) => t.s === 'ZQ OLD QTY'), 'and stays on the CLOSURE row when a row is added above it');
});
