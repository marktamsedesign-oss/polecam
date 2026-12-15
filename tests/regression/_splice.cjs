/* Shared by the splicing regression tests (Beta 7.57, part E): the made-up project of tests/splice-fixture.cjs answered, its saved work
   recomputed as the app does for the One PDF (SplicePipe.recompute), and its two drawings as the page, the page export and the One PDF
   draw them (Splice.build). Every name, ID, place and number is made up. A helper, not a test (the tests beside it require it). */
'use strict';
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const F = require(path.join(ROOT, 'tests', 'splice-fixture.cjs'));
const V = path.join(ROOT, 'vendor', 'splice');
require(path.join(V, 'splice.js')); require(path.join(V, 'ask.js'));
const PIPE = require(path.join(V, 'pipe.js'));
const AK = globalThis.Ask, SP = globalThis.Splice;
const clone = (o) => JSON.parse(JSON.stringify(o));

const proj = () => AK.fromApp(F.hostData());
/** The made-up project answered: the small cell (a dummy NAP) to PINEWOOD EXCHANGE, 2 fibers, the live ports and the buffers in use. */
function answered(more) {
  const A = AK.freshAnswers(proj());
  return Object.assign(A, { start: 'd7pp20', started: true, to: ['d7site01'], toDone: true, count: 2, countDone: true, live: { d7site01: '1-12,25-30', d7site02: '1-8' }, tubes: { d7f1: [1, 3] } }, more || {});
}
/** Saved work as the app keeps it (meta.splice2): o.A more answers, o.E the drawings' edits, o.set the settings, o.title */
const saved = (o) => { o = o || {}; return { v: 2, A: answered(o.A), D: {}, E: clone(o.E || { sld: {}, det: {} }), title: o.title || {}, set: Object.assign({ tube: 'lowest' }, o.set) }; };
/** Recomputed as the app does before the One PDF (o.stage 'built': As-Built) */
const open = (sv, o) => PIPE.recompute(proj(), sv, Object.assign({ stage: 'plan' }, o));
/** What a recompute leaves to save again: the same work with its edits and settings as they are now */
const again = (sv, r) => Object.assign({}, sv, { A: r.A, D: r.D, E: clone(r.E), title: r.title, set: clone(r.set) });
/** A drawing's parts in model space ('sld' the single line, 'det' the detailed), the edits applied */
const prims = (r, view) => SP.build(Object.assign({}, r.model, { modelSpace: true }), [view === 'det' ? 'detailed' : 'sld']).sheets[0].prims;

/** An edit that is easy to find on a drawing: a colour of its own */
const MARK = { col: { rgb: '#ff00ff', aci: 6 } };
const isMarked = (q) => !!(q.col && q.col.rgb === MARK.col.rgb);
const marked = (P) => P.filter(isMarked);
const words = (P) => P.filter((q) => q.k === 'tx').map((q) => String(q.s));
const ptsOf = (q) => q.pts || (q.c ? [[q.c[0] - q.r, q.c[1] - q.r], [q.c[0] + q.r, q.c[1] + q.r]] : q.p ? [q.p] : []);
const boxOf = (P) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; P.forEach((q) => ptsOf(q).forEach((p) => { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); })); return b; };
/** A point's symbol on a drawing: its box (its key, sym:<id>, never changed) */
const symBox = (P, id) => boxOf(P.filter((q) => q.part === 'sym:' + id));
const dist = (b, p) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));
const inside = (b, p, pad) => dist(b, p) <= (pad || 0);

module.exports = { ROOT, F, V, PIPE, AK, SP, clone, proj, answered, saved, open, again, prims, MARK, isMarked, marked, words, ptsOf, boxOf, symBox, dist, inside };
