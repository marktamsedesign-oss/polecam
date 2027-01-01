/* (beta 7.57, plan builder regression) Helpers shared by the plan builder's regression tests (tests/regression/*.test.cjs): not a test file.
   The plan builder (dxftpl.js) and the PDF's own drawing code (dxfpdf.js) in Node, as the app's worker and export run them; the made-up
   templates of tests/fixtures; a made-up route (as tests/drawing-tools.test.cjs's, copied so that a later change there does not change these
   tests); readers of what the DXF, the display list (the Drawing's and the PDF's) and the PDF itself draw. Every name, number and place is made up. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..', 'app');
const FX = path.join(root, '..', 'tests', 'fixtures');
const SEED = fs.readFileSync(path.join(FX, 'plan-seed-made-up.dxf'), 'utf8');
const SEED_SQ = fs.readFileSync(path.join(FX, 'plan-seed-made-up-square.dxf'), 'utf8');
const SEED_BL = fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8'); // (the made-up template with plain made-up symbols under the template's block names)
const T = require(path.join(root, 'dxftpl.js')), PDF = require(path.join(root, 'dxfpdf.js'));
const E0 = 787300, N0 = 786100;

/** 12 made-up poles 36 m apart along a made-up street (an L: six east, then six north), each with a photo and a number, its cable's label. */
function madeUpJob(over) {
  const P = []; for (let i = 0; i < 12; i++) P.push(i < 6 ? [E0 + i * 36, N0] : [E0 + 5 * 36, N0 + (i - 5) * 36]);
  const pts = P.map(([E, N], i) => ({ id: `s${i + 1}`, poleId: `CC-${9001 + i}`, el: 'Pole', status: 'Proposed', mat: 'CC', tag: `CC-${9001 + i}`, label1: `PROP.POLE CC-${9001 + i}`, clamp: '8-10', E, N, lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 }));
  const photos = {}; pts.forEach((p, i) => { photos[p.id] = { file: `${p.poleId}.jpg`, px: i % 4 === 3 ? 800 : 600, py: i % 4 === 3 ? 600 : 800 }; });
  return { pts, spans: P.slice(1).map((b, i) => ({ ia: `s${i + 1}`, ib: `s${i + 2}`, a: P[i], b, len: 36, lenW: 36, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] })), runs: [{ cable: 'F12', label: 'PROPOSED 12C FIGURE 8 FOC', pts: P }],
    roads: [{ cls: 'minor', hw: 'residential', name: 'MADE-UP ST', pts: [[E0 - 40, N0 - 7], [E0 + 5 * 36 + 7, N0 - 7], [E0 + 5 * 36 + 7, N0 + 7 * 36]] }],
    photos, marks: pts.map((p) => p.id), seqOf: Object.fromEntries(pts.map((p, i) => [p.id, i + 1])), markMode: 'both', cabLabels: true, cabPer: 3, cell: 440, viewH: 440, date: new Date('2026-11-20T08:00:00Z'), ...over };
}
/** The made-up route with its attachments: a tower at its start, a proposed closure and its loop, guys, groundings, a NAP, a telco arm, an arm, an existing
 *  closure and its loop, an existing pole, an ODC at its end, an OLT beside it, a landmark with a made-up icon, two named streets. */
function richJob(over) {
  const j = madeUpJob(over);
  const set = (id, o) => Object.assign(j.pts.find((p) => p.id === id), o);
  set('s2', { closure: true, closureId: 'CL-01', mloop: true, mloopM: 15 });
  set('s3', { guy: 'side guy', ground: true });
  set('s4', { nap: true, napId: 'NAP-01', napType: 'NAP 1x8' });
  set('s5', { telcoArm: true, armText: 'TELCO ARM', guy: 'head guy' });
  set('s6', { armType: 'single arm', guy: 'side guy + head guy' });
  set('s8', { closure: true, closureOld: true, closureId: 'CL-02', mloop: true, mloopM: 10 });
  set('s9', { status: 'Existing', label1: '' });
  set('s10', { ground: true });
  const site = { id: 't1', poleId: 'DEMO-TWR', el: 'Site', status: 'Existing', siteName: 'DEMOSITE MIN9001', plaId: 'PLA-9001', E: E0 - 60, N: N0 + 30, lat: 7.1 + 30 / 110574, lon: 125.6 - 60 / 110400 };
  const odc = { id: 'o1', poleId: 'ODC-DEMO', el: 'ODC', status: 'Proposed', E: E0 + 5 * 36 + 2, N: N0 + 7 * 36 + 30, lat: 7.1 + (7 * 36 + 30) / 110574, lon: 125.6 + (5 * 36 + 2) / 110400 };
  const olt = { id: 'l1', poleId: 'DEMO-OLT', el: 'Site', siteKind: 'OLT', status: 'Existing', siteName: 'DEMO OLT MIN9002', E: E0 + 120, N: N0 + 150, lat: 7.1 + 150 / 110574, lon: 125.6 + 120 / 110400 };
  j.pts.unshift(site); j.pts.push(odc, olt);
  j.spans.unshift({ ia: 't1', ib: 's1', a: [site.E, site.N], b: [E0, N0], len: 67, lenW: 67, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.spans.push({ ia: 's12', ib: 'o1', a: [E0 + 5 * 36, N0 + 6 * 36], b: [odc.E, odc.N], len: 66, lenW: 66, cable: 'F12', runLbls: ['PROPOSED 12C FIG-8 AE'] });
  j.runs[0].pts = [[site.E, site.N], ...j.runs[0].pts, [odc.E, odc.N]];
  j.roads.push({ cls: 'minor', hw: 'residential', name: 'SAMPLE AVE', pts: [[E0 + 2 * 36 + 18, N0 - 120], [E0 + 2 * 36 + 18, N0 + 200]] });
  j.pois = [{ name: 'MADE-UP CHAPEL', E: E0 + 100, N: N0 + 60, kind: 'place_of_worship', icon: 0 }];
  j.lmBlocks = [{ w: 10, h: 10, f: [{ c: '#2050C0', l: [[0, 0, 10, 0, 10, 10, 0, 10]] }, { c: '#FFFFFF', l: [[4, 2, 6, 2, 6, 8, 4, 8]] }] }]; j.lmRefs = ['m:demo-place'];
  j.marks = j.pts.filter((p) => p.el === 'Pole').map((p) => p.id);
  return j;
}
/** The whole job turned deg degrees about the route's first pole (its poles, spans, cable and streets): a street that is not level. */
function tilted(j, deg) {
  const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), R = (q) => [E0 + (q[0] - E0) * c - (q[1] - N0) * s, N0 + (q[0] - E0) * s + (q[1] - N0) * c];
  for (const p of j.pts) { const q = R([p.E, p.N]); p.E = q[0]; p.N = q[1]; }
  for (const sp of j.spans) { sp.a = R(sp.a); sp.b = R(sp.b); }
  for (const r of j.runs) r.pts = r.pts.map(R);
  for (const r of j.roads) r.pts = r.pts.map(R);
  return j;
}
/** An angle in degrees, in (-180, 180]. */
const angle = (a) => { let x = ((a % 360) + 360) % 360; if (x > 180) x -= 360; return x; };
/** Two angles apart (degrees, 0 to 180). */
const apart = (a, b) => Math.abs(angle(a - b));
/** The angle a text reads at upright (as the builder's readable: in (-90, 90]). */
const upright = (a) => { let d = ((a % 360) + 360) % 360; if (d > 90 && d <= 270) d -= 180; return d > 180 ? d - 360 : d; };
/** The records of a DXF's ENTITIES by handle: [code, value] pairs, type, layer, text. */
function entsOf(text) {
  const R = text.split(/\r?\n/), out = new Map(); let cur = null, inE = false;
  for (let i = 0; i + 1 < R.length; i += 2) {
    const c = +R[i].trim(), v = R[i + 1]; if (c === 0 && v.trim() === 'SECTION') inE = (R[i + 3] || '').trim() === 'ENTITIES'; if (!inE) continue;
    if (c === 0) { cur = { type: v.trim(), g: [] }; continue; } if (!cur) continue; cur.g.push([c, v]);
    if (c === 5 && !cur.h) { cur.h = v.trim(); out.set(cur.h, cur); } else if (c === 8 && cur.layer == null) cur.layer = v; else if (c === 1 && cur.text == null) cur.text = v;
  }
  return out;
}
const g1 = (e, c) => { const q = e.g.find((x) => x[0] === c); return q ? q[1] : null; }, gAll = (e, c) => e.g.filter((x) => x[0] === c).map((x) => x[1]);
/** A DXF text's (TEXT, MTEXT, ATTRIB) or block's (INSERT) angle, degrees: its rotation (50), an MTEXT's direction (11, 21). */
const entAngle = (e) => (e.type === 'MTEXT' && g1(e, 11) != null ? Math.atan2(+g1(e, 21), +g1(e, 11)) * 180 / Math.PI : +(g1(e, 50) || 0));
/** The texts the DXF writes for item m (report.movable): [{ s, a }] (its words, MTEXT codes left in; its angle). */
const dxfTexts = (text, m) => { const E = entsOf(text); return m.handles.map((h) => E.get(h)).filter((e) => e && /^(TEXT|MTEXT)$/.test(e.type)).map((e) => ({ s: e.text, a: entAngle(e) })); };
/** The texts the display list (dxfpdf.js planList: the Drawing's plan and the PDF's drawing) draws for item i of report.movable: [{ s, a }]. */
const listTexts = (L, i) => { const out = []; for (let k = 0; k < L.own.length; k++) if (L.own[k] === i && L.items[4 * k] === 3) { const t = L.texts[L.items[4 * k + 1]]; out.push({ s: t.s, a: Math.atan2(t.m[1], t.m[0]) * 180 / Math.PI }); } return out; };
/** Every text the PDF prints (its bytes, latin1): [{ s, a }], a: its angle on the page (its text matrix, a b c d e f Tm). */
function pdfTexts(bytes) {
  const s = Buffer.from(bytes).toString('latin1'), RE = /(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) Tm \(((?:\\[\s\S]|[^\\()])*)\) Tj/g, out = []; let m;
  while ((m = RE.exec(s))) out.push({ s: m[7].replace(/\\([()\\])/g, '$1'), a: Math.atan2(+m[2], +m[1]) * 180 / Math.PI });
  return out;
}
const by = (M, id) => M.find((m) => m.id === id);
const ix = (M, id) => M.findIndex((m) => m.id === id);

module.exports = { root, T, PDF, SEED, SEED_SQ, SEED_BL, E0, N0, madeUpJob, richJob, tilted, angle, apart, upright, entsOf, g1, gAll, entAngle, dxfTexts, listTexts, pdfTexts, by, ix };
