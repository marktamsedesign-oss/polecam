/* What the owner saw (23 Dec 2026, a picture of the splicing's single line): "can you fix this one? why it is happening?": a NAP changed to 1:16 drew two
   long lines straight up through the sheets.
   Found: 2026-12-23. Fixed in: Beta 7.70 / 2.45.71.
   The rule it guards: the NAP box as the splicing draws it (GeDxfTpl.napShape, then Splice's point.sym):
   1. a side of the template's box that curves slightly the other way (a negative bulge) stays a slight curve: its points were mirrored through the
      curve's centre, and the straighter the side, the further away they were (a bulge of -0.007 on a side 3.4 long: about 240 away);
   2. its words where the template has them: an MTEXT by its corner, a TEXT by its own alignment and turn, and the changed-to-1:16 box, which the plan
      inserts turned half round, turned here too;
   3. on the drawing nothing of a symbol leaves its own small box, whatever its shape says, and the box holds its words too, white behind them, so its
      cable does not run through the 16.
   Do not delete or weaken; if behaviour must change, update this test on purpose and say so in the README. Everything is made up.
   Run: node --test tests/regression/nap-symbol-lines-stay-in-its-box.test.cjs */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..', 'app');
const T = require(path.join(root, 'dxftpl.js')), SP = (require(path.join(root, 'modules', 'splice', 'splice.js')), globalThis.Splice);
const { withBlocks, NAP_BLOCKS } = require('../seed-blocks.cjs');
const BASE = withBlocks(fs.readFileSync(path.join(root, '..', 'tests', 'fixtures', 'plan-seed-made-up-blocks.dxf'), 'utf8'), 'proposed NAP', NAP_BLOCKS);

/** the made-up template with block's drawing replaced by ents ([[code, value]…] each, its handle and owner put in) */
function withDrawing(seed, block, ents) {
  const nl = /\r\n/.test(seed) ? '\r\n' : '\n', R = seed.split(/\r?\n/), P = []; for (let i = 0; i + 1 < R.length; i += 2) P.push([R[i].trim(), R[i + 1]]);
  let i = P.findIndex((p, k) => p[0] === '0' && p[1] === 'BLOCK' && P.slice(k + 1, k + 14).some((q) => q[0] === '2' && q[1] === block)); assert.ok(i >= 0, 'the block ' + block);
  const br = P.slice(i).find((p) => p[0] === '330')[1]; i++; while (P[i][0] !== '0') i++; let j = i; while (!(P[j][0] === '0' && P[j][1] === 'ENDBLK')) j++;
  let h = 0xB100; const body = []; for (const e of ents) { body.push(['0', e.t], ['5', (h++).toString(16).toUpperCase()], ['330', br], ['100', 'AcDbEntity'], ['8', '0'], ...e.g.map(([c, v]) => [String(c), String(v)])); }
  P.splice(i, j - i, ...body); return P.map((p) => p.join(nl)).join(nl) + nl;
}
const poly = (V, closed) => ({ t: 'LWPOLYLINE', g: [[100, 'AcDbPolyline'], [90, V.length], [70, closed ? 1 : 0]].concat(...V.map(([x, y, b]) => [[10, x], [20, y]].concat(b ? [[42, b]] : []))) });
const mtext = (x, y, h, s, at) => ({ t: 'MTEXT', g: [[100, 'AcDbMText'], [10, x], [20, y], [30, 0], [40, h], [71, at], [1, s]] });
const text = (x, y, h, s, rot) => ({ t: 'TEXT', g: [[100, 'AcDbText'], [10, x], [20, y], [30, 0], [40, h], [1, s], [50, rot || 0], [100, 'AcDbText']] });
const reach = (s) => Math.max(...s.lines.flatMap((l) => l.pts.map(([x, y]) => Math.max(Math.abs(x) / (s.w / 2), Math.abs(y) / (s.h / 2)))));

test('1. a side of any slight or deep curve, either way, stays on its own circle beside the box (it drew lines hundreds of units away)', () => {
  for (const b of [-1, -0.5, -0.1, -0.02, -0.0073, -0.001, 0.001, 0.0073, 0.02, 0.1, 0.5, 1]) {
    const s = T.napShape(withDrawing(BASE, 'proposed NAP', [poly([[0, 0], [10, 0], [10, 4, b], [0, 4]], true)]), 'NAP 1x8', false, { lw: 50 }); assert.ok(s && s.lines.length === 1, 'bulge ' + b);
    /* the side from (10, 4) to (0, 4): its middle is b × half its length off the straight line, to the right of it when b is above 0 */
    const P = s.lines[0].pts, c0 = P[0], top = P.slice(2).map(([x, y]) => [x - c0[0], y - c0[1]]), mid = top.reduce((a, q) => (Math.abs(q[0] - 5) < Math.abs(a[0] - 5) ? q : a));
    top.forEach(([x, y]) => assert.ok(x > -5.01 && x < 15.01 && y > -1.01 && y < 9.01, `bulge ${b}: a point at ${x.toFixed(1)}, ${y.toFixed(1)}`));
    const way = mid[1] - 4; assert.ok(Math.abs(way) <= Math.abs(b) * 5 + 0.01 && (Math.abs(b) < 0.01 || Math.sign(way) === Math.sign(b)), `bulge ${b}: its middle ${way.toFixed(3)} off the straight line (${(b * 5).toFixed(3)})`);
  }
});

/* a box as a company's changed-to-1:16 model is drawn: turned half round in its block, one side nearly straight the other way, its words turned with it */
const AUG = [poly([[0, 0], [3.35, 0], [3.37, 0, 1], [3.35, 2.6, -0.0073], [0, 2.6, 1]], true), poly([[3.35, 2.6], [0, 2.6]], false), text(1.0, 1.9, 1.2, '16', 180), text(2.4, 1.9, 1.2, 'N', 180)];
const N16 = [{ t: 'LINE', g: [[100, 'AcDbLine'], [10, 0], [20, 5], [30, 0], [11, 11], [21, 10], [31, 0]] }, { t: 'LINE', g: [[100, 'AcDbLine'], [10, 0], [20, 5], [30, 0], [11, 11], [21, 0], [31, 0]] }, { t: 'LINE', g: [[100, 'AcDbLine'], [10, 11], [20, 0], [30, 0], [11, 11], [21, 10], [31, 0]] }, mtext(6.5, 7, 4, 'N', 1), mtext(12, 7.6, 5.2, '16', 1)];

test('2. every kind\'s lines beside its box; the words where the template has them (an MTEXT\'s corner, a text turned half round)', () => {
  const seed = withDrawing(withDrawing(BASE, 'AUGMENT NAP 1X16', AUG), '1_16NAP', N16);
  for (const k of ['', 'NAP 1x8', 'NAP 1x16', 'Dummy NAP', 'NAP changed to 1:16', 'Double NAP', 'LCP 1x4', 'LCP 1x8', 'LCP 1x16', 'Double LCP 2x1:8']) for (const ex of [false, true]) {
    const s = T.napShape(seed, k, ex, { lw: 50 }); if (!s) continue; assert.ok(reach(s) <= 2.2, `${k || 'NAP'}${ex ? ' existing' : ''}: a line ${reach(s).toFixed(1)} times its box away`);
  }
  const a = T.napShape(seed, 'NAP changed to 1:16', false, { lw: 50 }), at = (s, t) => s.texts.find((x) => x.s === t);
  assert.ok(at(a, 'N').x < at(a, '16').x, `N then 16, left to right: ${at(a, 'N').x} ${at(a, '16').x}`); for (const t of ['N', '16']) assert.ok(Math.abs(at(a, t).y) < 0.25 * a.h, `${t} in the middle of its box: ${at(a, t).y} of ${a.h}`);
  const n = T.napShape(seed, 'NAP 1x16', false, { lw: 50 }); for (const t of ['N', '16']) assert.ok(Math.abs(at(n, t).y) < 0.05 * n.h, `NAP 1x16's ${t} at the middle of its height (one text height too high before): ${at(n, t).y} of ${n.h}`);
  assert.ok(at(n, '16').x > n.w / 2, 'its 16 beside the triangle');
});

/** one site, a cable, a NAP with symbol sym, on the single line: what is drawn for the NAP's box */
function drawn(sym) {
  const m = { title: 'MADE UP', points: [{ id: 's', type: 'site', name: 'DEMO SITE', status: 'existing' }, { id: 'n', type: 'dnap', name: 'NAP-9001', status: 'new', sym, look: 'nap16' }, { id: 'c', type: 'closure', name: 'CL-1', status: 'new' }],
    cables: [{ key: 'k1', from: 's', to: 'n', cores: 24, status: 'new', lenM: 500 }, { key: 'k2', from: 'n', to: 'c', cores: 24, status: 'new', lenM: 400 }] };
  const r = SP.build(m, ['sld']), L = r.sheets.flatMap((sh) => sh.prims).filter((p) => ['u', 'pt', 'ow'].some((f) => /^(n|pt):n$/.test(String(p[f] || '')))); L.s = r.place.sld.s; return L; // (s: the drawing's scale on its sheet)
}
const box = (L) => { const q = L.flatMap((p) => p.pts || []); return [Math.min(...q.map((x) => x[0])), Math.min(...q.map((x) => x[1])), Math.max(...q.map((x) => x[0])), Math.max(...q.map((x) => x[1]))]; };

test('3. on the drawing: no line of a NAP\'s symbol leaves its small box, whatever its shape says; its 16 inside the white behind it', () => {
  const symOf = (seed, k) => { const s = T.napShape(seed, k, false, { lw: 50 }); return { w: s.w, h: s.h, lw: 0.5, prims: s.lines.map((l) => ({ k: 'pl', pts: l.pts, close: !!l.closed })).concat(s.texts.map((t) => ({ k: 'tx', p: [t.x, t.y], s: t.s, h: t.h, rot: t.a, ha: t.ha, va: t.va }))) }; };
  const seed = withDrawing(withDrawing(BASE, 'AUGMENT NAP 1X16', AUG), '1_16NAP', N16);
  /* a symbol handed over with two points thrown far away (as an older copy of the app's data would): still inside */
  const far = symOf(seed, 'NAP changed to 1:16'); far.prims.push({ k: 'pl', pts: [[-1, 0.5], [-1.1, 460], [1.1, 460], [1, 0.5]], close: false });
  for (const [t, sym] of [['changed to 1:16', symOf(seed, 'NAP changed to 1:16')], ['1x16', symOf(seed, 'NAP 1x16')], ['points thrown far away', far]]) {
    const D = drawn(sym), L = D.filter((p) => p.k === 'pl' || p.k === 'fl'); assert.ok(L.length >= 3, `${t}: its lines ${L.length}`);
    const b = box(L.filter((p) => p.lw === 0.5 || p.k === 'fl')), w = (b[2] - b[0]) / D.s, h = (b[3] - b[1]) / D.s; assert.ok(w <= 13.1 && h <= 7.1 && w > 5, `${t}: within 13 × 7 mm: ${w.toFixed(1)} × ${h.toFixed(1)}`);
  }
  const P = drawn(symOf(seed, 'NAP 1x16')), w = box(P.filter((p) => p.k === 'fl' && p.col && p.col.rgb === '#ffffff')), tx = P.find((p) => p.k === 'tx' && p.s === '16'); assert.ok(tx, 'its 16');
  assert.ok(tx.p[0] - SP.textW('16', tx.h) / 2 > w[0] - 0.05 && tx.p[0] + SP.textW('16', tx.h) / 2 < w[2] + 0.35, `the 16 inside the white: ${tx.p[0]} ${JSON.stringify(w)}`);
});
