/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: in the splicing details, what was edited by hand on one item went to another item, or was lost, when a closure was
     hidden or added or a route changed (the edits were kept by an item's place in a list), and a One PDF did not always print what the page
     showed.
   A catch-all (part E): every kind of part the splicing editor lets the user edit (its own list: UIcore.partInfo over what each drawing
     draws, UIcore.out(view).boxes and their groups; a text box added so that kind is there too) is edited, one part of each kind, on the
     items the changes touch where it can be. Then CL-0712 is hidden, a closure is added on TP-0705 (on the cable CL-0712 ends), and the
     route of the cable from CL-0720 to CL-0820 changes, each in a new session. Each time, before the splicing page is opened: the One PDF;
     then the page. Every edit is kept; it is drawn only on its own item (never on another); where its item is still drawn it shows; and the
     page's export and the One PDF print the same. A new kind the editor offers is in the list by itself.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, items E2, E15, E16, E19; this check: part E's catch-all (b)).
   Run: node --test tests/regression/splice-every-edit-kind-survives.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/** The kinds the editor offers and one part of each (a piece and a group told apart), with its edit: a colour of its own where it can be
    coloured (PDF: '0.784 <g> 0.302'), else a move. Preferred: a part of the items the changes touch (CL-0712, the cable it ends, the cable
    from CL-0720 to CL-0820); a group from another point than the pieces chosen, so no edit covers another. */
async function pickParts(fr) {
  return fr.evaluate(() => {
    const C = window.UIcore, out = [], hex = (n) => n.toString(16).padStart(2, '0');
    const pref = (k, grp) => (grp ? ['d7tp20', 'd7f2~', 'd7tn20'] : ['d7tp12', 'd7f1~d7site01~d7tp12', 'd7f2~d7tn20~d7tp20', 'd7tp20']).findIndex((s) => k.indexOf(s) >= 0);
    ['sld', 'det'].forEach((v) => {
      const keys = [...C.out(v).boxes.keys()], grps = new Set(); keys.forEach((k) => { const g = C.grpOf(k, v); if (g && g !== k) grps.add(g); });
      const by = new Map();
      keys.map((k) => [k, false]).concat([...grps].map((g) => [g, true])).forEach(([k, grp]) => {
        const i = C.partInfo(k, v), pc = i.kind === 'lbl' && !grp ? (/:(n|r|x|pn|[cu].*)$/.exec(k.slice(4)) || [, ''])[1] : ''; /* (a label's piece: its name, its details, a line, ...) */
        const shape = v + ' ' + i.kind + (grp ? ' (group)' : '') + (i.kind === 'lbl' && !grp ? ' ' + pc.replace(/^([cu]).*$/, '$1') : ''); /* (a connection's line c…, a future cable's note u…: one kind each) */
        const p = pref(k, grp), s = p < 0 ? 99 : p, cur = by.get(shape); if (!cur || s < cur.s) by.set(shape, { v, k, shape, s, can: i.can });
      });
      by.forEach((x) => out.push(x));
    });
    out.sort((a, b) => (a.shape < b.shape ? -1 : 1));
    return out.map((x, n) => { const col = '#c8' + hex(n + 16) + '4d'; return { v: x.v, k: x.k, shape: x.shape, col: x.can.color ? col : null, edit: x.can.color ? { col: { rgb: col, aci: 6 } } : x.can.move ? { dx: 1 } : { hide: false } }; });
  });
}
const pdfCol = (rgb) => { const v = parseInt(rgb.slice(1), 16), n = (x) => (Math.round(x * 1000) / 1000).toString(); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255].map(n).join(' '); };
const count = (bytes, rgb) => bytes.split(pdfCol(rgb) + ' rg').length - 1 + bytes.split(pdfCol(rgb) + ' RG').length - 1;
const pages = (bytes) => (bytes.match(/\/Type \/Page\b/g) || []).length;
/** its edit kept: its colour, or a sheet's move as made (a place the page keeps by itself, kp, may follow the drawing: not the user's edit) */
const keptOk = (kept, x) => !!kept && (x.col ? JSON.stringify(kept.col) === JSON.stringify(x.edit.col) : kept.dx === x.want.dx && kept.dy === x.want.dy);

/** On the page: for each part, its edit as kept, the owners of what its colour is drawn on, whether it is a part of the drawing now */
async function onPage(fr, parts) {
  return fr.evaluate((L) => {
    const C = window.UIcore, ST = window.AskPage.state, own = (q) => q.part || q.grp || q.ldr || q.ref || q.k; /* (a label's leader: its ldr) */
    const b = window.Splice.toPDF(C.sheetsAll()); let exp = ''; for (let i = 0; i < b.length; i++) exp += String.fromCharCode(b[i]);
    const S = C.out('sld'), sit = { cl0705: S.boxes.has('sym:d7tp05'), len: S.prims.filter((q) => q.k === 'tx' && /^len:/.test(q.part || '')).map((q) => q.s).sort().join(' ') }; /* (that each change was made) */
    return { exp, sit, parts: L.map((x) => { const P = C.out(x.v).prims, keys = [...C.out(x.v).boxes.keys()];
      return { k: x.k, kept: JSON.parse(JSON.stringify((ST.E[x.v] || {})[x.k] || null)), owners: x.col ? [...new Set(P.filter((q) => q.col && q.col.rgb === x.col).map(own))].sort() : [],
        here: keys.indexOf(x.k) >= 0 || keys.some((k) => C.grpOf(k, x.v) === x.k) }; }) };
  }, parts);
}

async function run(purpose) {
  const tag = purpose === 'As-built' ? 'As-Built: ' : '';
  const edit0 = (b) => { if (purpose) b.meta.purpose = purpose; };
  /* the edits, made on the page (a text box added first: its kind is then on the drawing too) */
  let { ctx, page, errors } = await X.openApp(env, { splice2: X.kept(), edit: edit0 });
  let fr = await X.openSplicing(page); assert.ok(fr, tag + 'the splicing page');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); });
  await fr.evaluate(() => window.UIcore.change('a text box', () => { const ST = window.AskPage.state; ST.A.texts = (ST.A.texts || []).concat([{ id: 't1', s: 'DEMO NOTE' }]); })); await page.waitForTimeout(400);
  const parts = await pickParts(fr);
  const shapes = parts.map((x) => x.shape);
  for (const s of ['sld sym', 'sld cab', 'sld clbl', 'sld len', 'sld fib', 'sld fib (group)', 'sld lbl n', 'sld lbl r', 'sld lbl c', 'sld lbl (group)', 'sld note', 'sld legend', 'sld conn', 'sld frm',
    'det sym', 'det cab', 'det clbl', 'det fib', 'det spl', 'det port', 'det lbl n', 'det legend', 'det frm'].concat(purpose === 'As-built' ? ['sld tag'] : []))
    assert.ok(shapes.includes(s), tag + 'the editor offers ' + s + ' (' + shapes.join(', ') + ')');
  /* (one change, as the bar's: a sheet's frame moved, the frames as they are written down first, frmBake; a move added to where it is) */
  await fr.evaluate((L) => window.UIcore.change('every kind edited', () => { const C = window.UIcore, ST = window.AskPage.state;
    ['sld', 'det'].forEach((v) => { if (L.some((x) => x.v === v && /^frm:/.test(x.k))) C.frmBake(v); });
    L.forEach((x) => { const e0 = (ST.E[x.v] || {})[x.k] || {}, e = Object.assign({}, e0, x.edit); if (x.edit.dx) e.dx = +((+e0.dx || 0) + x.edit.dx).toFixed(3); ST.E[x.v] = Object.assign({}, ST.E[x.v], { [x.k]: e }); }); }), parts);
  await page.waitForTimeout(600);
  const base = await onPage(fr, parts), owners0 = new Map(base.parts.map((p) => [p.k, p.owners]));
  base.parts.forEach((p, i) => { const x = parts[i]; x.want = p.kept; assert.ok(p.kept && Object.keys(x.edit).every((f) => f === 'dx' ? p.kept.dx != null : JSON.stringify(p.kept[f]) === JSON.stringify(x.edit[f])), tag + x.shape + ' ' + x.k + ': kept ' + JSON.stringify(p.kept)); if (x.col) assert.ok(p.owners.length, tag + x.shape + ' ' + x.k + ': drawn in its colour'); });
  await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(800);
  const saved = await page.evaluate(() => window.__polecam.splice.of2());
  assert.deepEqual(errors, [], tag + 'no page error'); await ctx.close();
  /* the changes, each in a new session; the One PDF before the splicing page is opened */
  const CH = [
    ['as saved', (b) => edit0(b), null],
    ['CL-0712 hidden', (b) => edit0(b), (A) => Object.assign({}, A, { hide: Object.assign({}, A.hide, { d7tp12: true }) })],
    ['a closure added on TP-0705', (b) => { edit0(b); const r = b.recs.find((q) => q.id === 'd7tp05'); r.closure = true; r.closureId = 'CL-0705'; r.boq = Object.assign({}, r.boq, { clo: '72C', cloSt: 'New' }); }, null],
    ['the route from CL-0720 to CL-0820 changed', (b) => { edit0(b); const f = b.meta.fibers.find((q) => q.fid === 'd7f2'); f.path = f.path.filter((id) => id !== 'd7tn05' && id !== 'd7tn06'); b.meta.links = f.path.slice(1).map((q, i) => [f.path[i], q, 'F24']);
      const r = b.recs.find((q) => q.id === 'd7tn10'); r.lon += 0.0012; }, null]]; /* (two poles left out of it, one moved about 130 m: its length changes) */
  let sit0 = null;
  for (const [say, edit, A] of CH) {
    ({ ctx, page, errors } = await X.openApp(env, { splice2: Object.assign({}, saved, A ? { A: A(saved.A) } : {}), edit }));
    const one = await X.onePdf(page); assert.equal(one.pipe, true, tag + say + ': the One PDF');
    fr = await X.openSplicing(page); assert.ok(fr, tag + say + ': the splicing page');
    const now = await onPage(fr, parts);
    if (say === 'as saved') sit0 = now.sit;
    if (/closure added/.test(say)) assert.ok(now.sit.cl0705 && !sit0.cl0705, tag + say + ': CL-0705 drawn');
    if (/route/.test(say)) assert.notEqual(now.sit.len, sit0.len, tag + say + ': its length changed');
    let drawn = 0;
    now.parts.forEach((p, i) => { const x = parts[i], w = tag + say + ': ' + x.shape + ' ' + x.k;
      assert.ok(keptOk(p.kept, x), w + ': its edit kept (' + JSON.stringify(p.kept) + ', as made ' + JSON.stringify(x.want) + ')');
      p.owners.forEach((o) => assert.ok(owners0.get(x.k).includes(o), w + ': drawn on ' + o + ', not its own (' + owners0.get(x.k).join(', ') + ')'));
      if (x.col && p.here) { assert.ok(p.owners.length, w + ': its item is drawn, so is its edit'); drawn++; }
      if (x.col) { assert.equal(count(one.bytes, x.col), count(now.exp, x.col), w + ': the One PDF prints it as the page exports it'); if (p.owners.length) assert.ok(count(now.exp, x.col) > 0, w + ': in the page\'s export'); }
    });
    assert.equal(pages(one.bytes), pages(now.exp), tag + say + ': as many sheets');
    if (say === 'as saved') assert.equal(drawn, parts.filter((x) => x.col).length, tag + 'as saved: every edit drawn');
    if (say === 'CL-0712 hidden') { /* brought back on the page: every edit drawn again, each on its own item */
      await fr.evaluate(() => window.UIcore.change('CL-0712 back', () => { const ST = window.AskPage.state; ST.A.hide = Object.assign({}, ST.A.hide); delete ST.A.hide.d7tp12; })); await page.waitForTimeout(600);
      const back = await onPage(fr, parts);
      back.parts.forEach((p, i) => { const x = parts[i], w = tag + 'CL-0712 brought back: ' + x.shape + ' ' + x.k;
        assert.ok(keptOk(p.kept, x), w + ': its edit kept (' + JSON.stringify(p.kept) + ')');
        if (x.col) { assert.ok(p.here && p.owners.length && p.owners.every((o) => owners0.get(x.k).includes(o)), w + ': drawn again on its own item (' + p.owners.join(', ') + ')'); assert.ok(count(back.exp, x.col) > 0, w + ': in the page\'s export'); } });
    }
    assert.deepEqual(errors, [], tag + say + ': no page error'); await ctx.close();
  }
}

test('every kind of part the splicing editor offers, edited: kept, never on another item, drawn where its item is, the same in the page\'s export and the One PDF, after a closure is hidden, a closure added and a route changed', async () => { await run(''); });

test('the same on an As-Built project (its As-Built tags too)', async () => { await run('As-built'); });
