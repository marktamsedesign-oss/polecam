/* Regression test (found 2026-12-14 in the 7.57 prompt, part E, splicing; fixed in Beta 7.57 / 2.45.58). Do not delete or weaken; if behaviour must change,
   update this test on purpose and say so in the README ("What changed").
   What the user saw: words typed and colours given on one cable of the splicing details were printed on another cable in the One PDF
     after a closure before that cable was hidden (the edits were kept by the cable's place in the list).
   The check before pushing 7.57 (part E, "E)"): a splicing One PDF after hiding a closure that comes before an edited cable, made without
     opening the splicing page first in that session: every edit prints where it was made, as the page shows and exports it.
   Found: 2026-12-14. Fixed in: Beta 7.57 / 2.45.58 (part E, item E2; this check: part E's "E)").
   Run: node --test tests/regression/splice-one-pdf-after-hiding-a-closure.spec.cjs */
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const X = require('./_splice-app.cjs');

let env;
before(async () => { env = await X.start(); });
after(async () => { if (env) await env.stop(); });

/** A PDF's words with their colour and place: [{ col: 'r g b', x, y, s }] (Windows-1252 bytes as a latin1 string) */
const texts = (bytes) => { const out = []; bytes.replace(/([-\d.]+ [-\d.]+ [-\d.]+) rg (?:[-\d.]+ ){4}([-\d.]+) ([-\d.]+) Tm \(((?:\\.|[^\\()])*)\) Tj/g, (m, col, x, y, s) => { out.push({ col, x: +x, y: +y, s: s.replace(/\\([\\()])/g, '$1') }); return m; }); return out; };
const MARKS = (bytes) => (bytes.match(/\b1 0 1 (RG|rg)\b/g) || []).length;
const LEN = 'DEMO LENGTH EDIT', WORDS = 'DEMO CABLE WORDS';
const mine = (T) => T.filter((t) => t.s === LEN || t.s === WORDS).map((t) => `${t.s} @ ${t.x.toFixed(1)},${t.y.toFixed(1)} ${t.col}`).sort();

/** On the page: each edit on the cable from CL-0720 to CL-0820 (read from where it is drawn, between those two closures), none elsewhere */
async function onItsCable(fr, keys, say) {
  const r = await fr.evaluate(([L, W]) => {
    const C = window.UIcore, box = (P, k) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; P.filter((q) => q.part === k).forEach((q) => (q.pts || (q.p ? [q.p] : q.c ? [q.c] : [])).forEach((p) => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); })); return b; };
    const mid = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const S = C.out('sld').prims, D = C.out('det').prims, l = S.filter((q) => q.k === 'tx' && q.s === L), w = D.filter((q) => q.k === 'tx' && q.s === W);
    const a = mid(box(S, 'sym:d7tp20')), b = mid(box(S, 'sym:d7tn20')), c = mid(box(S, 'sym:d7pp20')), m1 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], m2 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    const da = box(D, 'sym:d7tp20'), db = box(D, 'sym:d7tn20');
    return { l: l.length, lNear: l.every((q) => d(q.p, m1) < d(q.p, m2)), w: w.length, wIn: w.every((q) => q.p[0] >= Math.min(da[0], db[0]) - 3 && q.p[0] <= Math.max(da[2], db[2]) + 3),
      marked: [...new Set(S.concat(D).filter((q) => q.col && q.col.rgb === '#ff00ff').map((q) => q.part || q.ldr || q.k))].sort(), words: S.concat(D).filter((q) => q.k === 'tx' && q.col && q.col.rgb === '#ff00ff').map((q) => q.s).sort() };
  }, [LEN, WORDS]);
  assert.deepEqual(r, { l: 1, lNear: true, w: 1, wIn: true, marked: [keys.len, keys.clbl].sort(), words: [LEN, WORDS].sort() }, say); /* (its words and their leader: only these two parts coloured) */
}

test('the One PDF after a closure before an edited cable was hidden, the splicing page not opened first: every edit prints where it was made, as the page shows and exports it', async () => {
  const { ctx, page, errors } = await X.openApp(env, { splice2: X.kept() });
  let fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page');
  await fr.evaluate(() => { window.UI.setMode('edit'); window.UI.setView('sld'); window.UI.render(); }); await page.waitForTimeout(300);
  /* the edits, on the cable from CL-0720 to CL-0820 (1,177 m; the next one, to the small cell, is 1,162 m): its length words on the single
     line and its words on the detailed drawing typed anew and coloured; the parts found by what they show, as the user finds them */
  const keys = await fr.evaluate(() => { const C = window.UIcore, f = (v, re, kind) => (C.out(v).prims.find((q) => q.k === 'tx' && re.test(String(q.s)) && String(q.part || '').indexOf(kind + ':') === 0) || {}).part;
    return { len: f('sld', /^1,177m$/, 'len'), clbl: f('det', /1,177m/, 'clbl') }; });
  assert.ok(keys.len && keys.clbl, 'found: ' + JSON.stringify(keys));
  await fr.evaluate(([k, L, W]) => window.UIcore.change('demo edits', () => { const ST = window.AskPage.state, col = { rgb: '#ff00ff', aci: 6 };
    ST.E.sld = Object.assign({}, ST.E.sld, { [k.len]: { text: [L], col } }); ST.E.det = Object.assign({}, ST.E.det, { [k.clbl]: { text: [W], col } }); }), [keys, LEN, WORDS]);
  await page.waitForTimeout(500); await onItsCable(fr, keys, 'as made');
  /* CL-0712 (before that cable on the line from PINEWOOD) hidden from the splicing details, on the page */
  await fr.evaluate(() => window.UIcore.change('CL-0712 hidden', () => { const ST = window.AskPage.state; ST.A.hide = Object.assign({}, ST.A.hide, { d7tp12: true }); }));
  await page.waitForTimeout(600); await onItsCable(fr, keys, 'CL-0712 hidden');
  const pageOut = await fr.evaluate(() => { const b = window.Splice.toPDF(window.UIcore.sheetsAll()); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return s; });
  await page.evaluate(() => window.__spliceHost.close()); await page.waitForTimeout(800);
  /* the app opened again: the One PDF, the splicing page not opened in this session */
  await page.reload(); await page.waitForFunction(() => !!window.__polecam && window.__polecam.points.length > 0, null, { timeout: 60000 }); await page.waitForTimeout(800);
  assert.equal(await page.evaluate(() => !!window.SplicePipe || !!document.querySelector('iframe[src*="splice.html"]')), false, 'the splicing not opened (nor its engine loaded) yet');
  const one = await X.onePdf(page); assert.equal(one.pipe, true);
  assert.deepEqual(mine(texts(one.bytes)), mine(texts(pageOut)), 'the One PDF: the words typed, where the page exports them');
  assert.equal(mine(texts(one.bytes)).length, 2, 'each once'); assert.ok(mine(texts(one.bytes)).every((s) => / 1 0 1$/.test(s)), 'in their colour');
  assert.equal(MARKS(one.bytes), MARKS(pageOut), 'as many coloured as the page exports');
  /* and the page, opened now, shows them there */
  fr = await X.openSplicing(page); assert.ok(fr, 'the splicing page again');
  await onItsCable(fr, keys, 'opened again after the One PDF');
  assert.deepEqual(errors, []); await ctx.close();
});
