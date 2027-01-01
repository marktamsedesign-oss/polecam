/* Shared by the ODN splicing tests (beta 7.72). Not a test itself (its name starts with "_"). The made-up network of _odnnet.cjs, spliced by modules/odn/spl.js and
   drawn by modules/odn/spldraw.js through the splicing engine. Every name, number and place is made up. */
'use strict';
const path = require('node:path'), root = path.join(__dirname, '..', '..', 'app'), W = require('./_odnnet.cjs'), X = require(path.join(root, 'modules/odn/spl.js'));
/** The network with 40 m on each stretch, as the app sends it: { records, runs, title }. */
const project = (o) => { const G = o && o.G ? o.G : W.net(o); return { records: G.records, runs: G.runs.map((r) => ({ ...r, segW: r.path.slice(1).map(() => 40), loopW: r.path.map(() => 0) })), title: { company: 'DEMO CONTRACTOR', project: 'DEMO FTTH', site: 'DEMO AREA', date: '2026-12-23', sign: [] } }; };
const run = (o, meta, A) => X.recompute(project(o), { odn: { ver: 2, ...(meta || {}) } }, { A: A || {} }), plan = (o, meta, A) => run(o, meta, A).plan;
/** An LCP's outputs in words: 'N02 F1 r2, N03 F2 r4, cap, N01' (the cable at the NAP). */
const outs = (B, key) => [1, 2, 3, 4].map((n) => { const x = B.lcp[key].outs[n], w = x.path[x.path.length - 1]; return x.cap ? 'cap' : B.nap[x.to].id.replace(/^.*_/, '') + (x.f ? ` F${x.f} ${w.fid}` : ''); }).join(', ');
const bad = (B) => B.issues.filter((x) => x.bad).map((x) => x.k);
function draw(o, views, meta, A) { require(path.join(root, 'modules/splice/splice.js')); const SP = globalThis.Splice, r = run(o, meta, A); return { SP, r, B: r.plan, sheets: SP.build(r.model, views).sheets }; }
/** A sheet's own words (not its title block's), and what is where. */
const texts = (s) => s.prims.filter((p) => p.k === 'tx' && p.part !== 'title').map((p) => p.s), near = (s, w) => s.prims.filter((p) => p.k === 'tx' && p.part !== 'title' && (w instanceof RegExp ? w.test(p.s) : p.s === w)).map((p) => p.p);
module.exports = { X, W, root, project, run, plan, outs, bad, draw, texts, near };
