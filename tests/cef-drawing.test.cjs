/* beta 7.16 (CEF drawing): the owner's items on the CEF plan's drawing, in Node: the CEF plan's engine (modules/cef 30_core.js, 40_iso.js,
   50_export.js, as the editor's page runs it). Run: node --test tests/cef-drawing.test.cjs (or python3 tests/run_all.py --only cef-drawing).
   - (2) "Exit Conduit: extend conduits only without concrete scenarios": an exit conduit with its conduits only (el.conc false): no concrete block
     in the top view, the isometric and its detail, the two pipes from the ground up; named ", NO CONCRETE"; a row of its own in the CEF table and
     a note of its own, with no concrete; the DXF valid (ezdxf's audit, when Python has ezdxf: GESAA_PY, else python3).
   - (3) "Existing Pole will be use to create a riser pipe/conduits. (conduits, U-Guard and concrete encasement must be proposed on plan drawing.":
     a riser pole marked existing, and an existing pole, that the UG cable goes up: the concrete encasement at its foot drawn proposed (red, and
     dashed red below the ground) in the top view, the isometric and the riser pole detail, named PROPOSED CONCRETE ENCASEMENT, the pole itself
     existing; the CEF table counts the pole as existing and its new encasement (a riser pole marked existing no longer counts as PROP. RISER
     POLE); one with no cable up it stays existing, all of it; a pedestal box in place of the encasement: none, as before.
   - (4) "Exit Conduits to porthole: FOC not using the conduit holes.": the UG fiber goes up inside the exit conduit to the mouth of its pipe (0.07 m
     above the block, or above the item's height; before, it left at 0.4 m whatever the height, out of the side of a taller one) and runs level from
     there; it goes through the porthole by a hole of its own (the bottom row first, the one in line with where it comes from), level through the
     wall at the hole's height, and the inside (its detail too) starts there; two cables through one porthole take two holes.
   - (6) "CEF plan requires 2 cabin interconnection with multiple portholes, ladder and conduits involve ... Riser > Conduit > Exit Conduit > Porthole >
     Ladder > porthole > Ladder > porthole > ladder > rack > ODF": a made-up plan of two cabins, the UG fiber as tapped through the chain: up the riser,
     along the trench, up the exit conduit, into cabin A through a hole of its porthole, along A's ladder, out through a hole of A's other porthole,
     along the ladder between the cabins, into cabin B the same way, along B's ladder and down to the ODF in its rack; no new conduit made up, nothing to
     check; each piece keeps the number of its leg; the inside of each cabin (its detail, the editor's) drawn from the hole it goes in by (and out by).
     The same from fewer taps (riser pole and ODF; with the exit conduit; with the portholes), as the app lays it; an interconnection from an ODF in A
     to one in B; without a riser (from a hand hole); one cabin as before. The laid line loses a spur that goes out and straight back to nothing, and
     takes in the porthole it goes through the wall by.
   - Without the new choice and away from what the fixes change, every output (the DXF with its layout tabs and of the older kind, the sheets,
     the PDF, the KML, the table and its notes) byte for byte as beta 7.15 (6e2bd49) made them: SHA-256 of that engine's output on the same plans.
   - (beta 7.22, entrance post) the owner (1 Dec): "Concrete service entrance post … a replacement to our standard Riser pole that is usually provided by the
     building owner … with built-in Entrance conduits or … without" ("G.I. Pipe only. allow the user to put multiple pipe side by side as per actual"): a riser
     pole as a post (el.post 'C' built-in conduits, 'G' G.I. pipes; el.pipes how many): square in the top view with its pipes side by side (or its conduits),
     square in the isometric with the model's postKit, no concrete encasement, no U-guard, no G.I. riser pipe; named CONCRETE SERVICE ENTRANCE POST; the table
     counts it (ENTRANCE POST, proposed or existing) and its G.I. pipes apart from the riser poles; a note says what it is; no riser pole detail for it; its DXF valid.
   - (beta 7.40, CEF view size) the owner (8 Dec): the isometric and the top view closer or farther on their sheets (site.vz): Auto the sheets as before; Fill the
     largest whole 1:N that fits the view's room (the sample: 1:129 along axes, 1:90), in the same room as Auto, above the title block and left of the CEF table;
     a scale asked for printed in the view's title and the title block; moved to the edges of its room and no further; the part
     details placed at Fill, and in their column when there is no room at the edges; the DXF and the PDF at the chosen scale.
   - (beta 7.40, CEF view size past Fill) the owner (8 Dec), on Closer stopping at Fill: "Allow more closer, adjust the tower label to fit inside.": closer than
     Fill by the same steps, down to four times Fill (the sample: 1:40 along axes, 1:25), cut to its room: nothing of the view outside its room (every primitive
     checked), its scale true in the title and the title block; moved, the room always full of it; the site label inside the room at Fill, one and two steps past
     it and moved, at its size (A+ too); the name of an item that is wholly cut off left out, of one in view kept; the part details in the column, clear of the
     room; the DXF and the PDF at that scale; the plan as saved and opened again the same sheets.
   - (beta 7.41, stage 34, item 113) a name highlighted (S.lab[key].hl): a fill the size of its label box, over the lines and under the texts, in the SVG, the
     PDF and the DXF (true colour 420 and the nearest AutoCAD colour 62); none: the sheets as before. (item 114) a name moved on a sheet: the same offset the
     isometric keeps (S.lab[key][view]); a sheet's own text (site.stx) moved, retyped, sized, highlighted or left out, in the DXF and the PDF.
   - (stage 36, item 134) a UG leg through something on the site: the editor's warning kept (routeGeom's warn), no CHECK: UG LEG n CROSSES … line on any
     sheet, in the DXF of either kind or the PDF.
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', 'app');
const sha = (x) => crypto.createHash('sha256').update(typeof x === 'string' ? x : Buffer.from(x)).digest('hex').slice(0, 16);
/* the engine as the editor's page loads it, in a context of its own: a fixed clock and made-up random numbers, so its output can be compared */
const FIXED = Date.UTC(2026, 10, 25, 4, 0, 0);
class FDate extends Date { constructor(...a) { if (a.length) super(...a); else super(FIXED); } static now() { return FIXED; } }
function engine() {
  const ctx = vm.createContext({ console, Date: FDate, Math: Object.create(Math), TextEncoder, TextDecoder, Uint8Array, setTimeout, clearTimeout, Promise, atob, btoa });
  ctx.self = ctx; ctx.window = ctx;
  let seed = 7; ctx.Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  vm.runInContext(fs.readFileSync(path.join(root, 'vendor', 'pdf-lib', 'pdf-lib.min.js'), 'utf8'), ctx, { filename: 'pdf-lib.min.js' });
  for (const f of ['20_isokit.js', '30_core.js', '40_iso.js', '50_export.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), ctx, { filename: f });
  vm.runInContext(SKETCHES, ctx, { filename: 'sketches' });
  return ctx;
}
/* the made-up CEF plans (built with the engine's own functions) */
const SKETCHES = String.raw`var MK = {};
(function () {
  const fix = S => { let n = 0; const ren = o => { o.id = 'k' + (++n); }; for (const e of S.els) { ren(e); if (e.inside) { for (const q of e.inside.els) ren(q); for (const r of e.inside.runs) ren(r); } } for (const r of S.runs) ren(r); return JSON.parse(JSON.stringify(S)); };
  const add = (S, t, x, y, o) => { const e = Object.assign(newEl(t, x, y), o || {}); S.els.push(e); return e; };
  const named = S => { S.sample = false; Object.assign(S.site, { name: 'DEMO SITE', id: 'DEMO-0001', link: 'DEMO PROJECT', serial: 'OWO-0000-001', org: 'DEMO CONTRACTOR', by: 'Juan Dela Cruz', chk: 'Maria Santos', apr: 'Pedro Reyes' }); return S; };
  const pts = P => P.map(p => ({ x: Math.round(p[0] * 100) / 100, y: Math.round(p[1] * 100) / 100 }));
  const ug = (S, P) => { S.route.ug.pts = pts(P); S.route.ug.legs = S.route.ug.pts.slice(1).map(() => ({ type: 'auto' })); };
  /* the engine's sample site, named; its exit conduits taken away (the cable comes out of the ground where the trench ends) */
  MK.named = () => fix(named(sampleSite()));
  MK.noexit = () => { const S = MK.named(); S.els = S.els.filter(e => e.t !== 'exit'); return S; };
  MK.noexitPed = () => { const S = MK.noexit(); S.els.find(e => e.t === 'rpole').ped = 'P'; return S; };
  MK.empty = () => { const d = blank(); Object.assign(d.site, { name: 'DEMO EMPTY', id: 'DEMO-0001', lat: 7.07, lon: 125.6 }); return d; };
  /* an existing pole on the site that no cable goes up */
  MK.epoleIdle = () => { const S = MK.noexit(); add(S, 'epole', 17, 14, { st: 'E' }); return fix(S); };
  /* a cabin whose inside has its own cable, from the porthole to the ODF; the site's cable ends on the porthole (as plans before 2.45.1 / beta 6.9 did) */
  MK.cabinOld = () => {
    const S = blank(); named(S); Object.assign(S.site, { L: 20, W: 16, lat: 7.071, lon: 125.611, bearing: 10 });
    add(S, 't3', 15, 11, { w: 5, th: 40 });
    const c = add(S, 'cabin', 6, 8, { w: 3, d: 4, h: 2.8 }), I = c.inside = newRoom(c), port = I.els.find(q => q.t === 'port'); port.x = 0; port.y = 0.5; port.rot = 90;
    const rk = newEl('rack2', 2.2, 3.2); I.els.push(rk); const od = Object.assign(newEl('odf', rk.x, rk.y), { st: 'P' }); I.els.push(od);
    I.runs.push(Object.assign(newRun('ladder', [[0.15, 0.5], [0.15, 3.2], [2.2, 3.2]]), { z: 2.2 }));
    I.route.ug.pts = pts([[0, 0.5], [0.15, 0.5], [0.15, 3.2], [2.2, 3.2], [od.x, od.y]]); I.route.ug.legs = I.route.ug.pts.slice(1).map(() => ({ type: 'auto' }));
    add(S, 'rpole', 2, 1.5); S.runs.push(newRun('trench', [[2, 1.5], [2, 6.5], [4.5, 6.5]]));
    S.route.ae.pts = [{ x: -6, y: 1.5, loop: 0 }, { x: 2, y: 1.5, loop: 15 }];
    ug(S, [[2, 1.5], [2, 6.5], cabinPorts(c)[0].at]);
    return fix(S);
  };
  /* the UG fiber from the riser pole along the trench to the exit conduit at the cabin wall, up to the porthole, along the ladder inside, to the ODF in the rack */
  MK.cabin1 = () => {
    const S = blank(); named(S); Object.assign(S.site, { L: 20, W: 16, lat: 7.071, lon: 125.611, bearing: 10 });
    add(S, 't3', 15, 11, { w: 5, th: 40 });
    const c = add(S, 'cabin', 6, 8, { w: 3, d: 4, h: 2.8 }), I = c.inside = newRoom(c), port = I.els.find(q => q.t === 'port'); port.x = 0; port.y = 0.5; port.rot = 90;
    const rk = newEl('rack2', 2.2, 3.2); I.els.push(rk); const od = Object.assign(newEl('odf', rk.x, rk.y), { st: 'P' }); I.els.push(od);
    I.runs.push(Object.assign(newRun('ladder', [[0.15, 0.5], [0.15, 3.2], [2.2, 3.2]]), { z: 2.2 }));
    add(S, 'rpole', 2, 1.5); add(S, 'exit', 4.3, 6.5, { st: 'P' }); S.runs.push(newRun('trench', [[2, 1.5], [2, 6.5], [4.3, 6.5]]));
    S.route.ae.pts = [{ x: -6, y: 1.5, loop: 0 }, { x: 2, y: 1.5, loop: 15 }];
    ug(S, [[2, 1.5], [2, 6.5], [4.3, 6.5], cabinPorts(c)[0].at, fromRoom(c, [0.15, 3.2]), fromRoom(c, [2.2, 3.2]), fromRoom(c, [od.x, od.y])]);
    return fix(S);
  };
  /* two cabins: riser pole > trench > exit conduit > porthole of cabin A > ladder in A > A's porthole on its other wall > ladder between the cabins > porthole of cabin B > ladder in B > 2-post rack > ODF */
  MK.cabin2 = () => {
    const S = blank(); named(S); Object.assign(S.site, { L: 24, W: 18, lat: 7.072, lon: 125.612, bearing: 0 });
    add(S, 't3', 19, 14, { w: 5, th: 40 });
    const A = add(S, 'cabin', 7, 9, { w: 3, d: 4, h: 2.8 }), IA = A.inside = newRoom(A), pa = IA.els.find(q => q.t === 'port'); pa.x = 0; pa.y = 0.6; pa.rot = 90;
    IA.els.push(Object.assign(newEl('port', 3, 3.4), { z: 2.3, rot: 90 }));
    IA.runs.push(Object.assign(newRun('ladder', [[0.15, 0.6], [0.15, 3.4], [2.85, 3.4]]), { z: 2.2 }));
    const B = add(S, 'cabin', 12, 9, { w: 3, d: 4, h: 2.8 }), IB = B.inside = newRoom(B), pb = IB.els.find(q => q.t === 'port'); pb.x = 0; pb.y = 3.4; pb.rot = 90;
    const rk = newEl('rack2', 2, 1.6); IB.els.push(rk); const od = Object.assign(newEl('odf', rk.x, rk.y), { st: 'P' }); IB.els.push(od);
    IB.runs.push(Object.assign(newRun('ladder', [[0.15, 3.4], [2, 3.4], [2, 1.6]]), { z: 2.2 }));
    add(S, 'rpole', 2, 1.5); add(S, 'exit', 5.3, 7.6, { st: 'P' }); S.runs.push(newRun('trench', [[2, 1.5], [2, 7.6], [5.3, 7.6]]));
    const PA2 = fromRoom(A, [3, 3.4]), PB1 = fromRoom(B, [0, 3.4]); S.runs.push(Object.assign(newRun('ladder', [PA2, PB1]), { z: 2.2 }));
    S.route.ae.pts = [{ x: -6, y: 1.5, loop: 0 }, { x: 2, y: 1.5, loop: 15 }];
    ug(S, [[2, 1.5], [2, 7.6], [5.3, 7.6], fromRoom(A, [0, 0.6]), fromRoom(A, [0.15, 3.4]), fromRoom(A, [2.85, 3.4]), PA2, PB1, fromRoom(B, [2, 3.4]), fromRoom(B, [od.x, od.y])]);
    return fix(S);
  };
  /* an interconnection: from the ODF in cabin A's rack, along A's ladder, out by its porthole, along the ladder between the cabins, into B, to the ODF in B's rack */
  MK.cabin2link = () => { const S = MK.cabin2(), A = S.els.find(e => e.t === 'cabin'), B = S.els.filter(e => e.t === 'cabin')[1], IA = A.inside, rk = newEl('rack2', 2.4, 2.4); rk.id = 'kra'; IA.els.push(rk); const od = Object.assign(newEl('odf', rk.x, rk.y), { st: 'P', id: 'koa' }); IA.els.push(od);
    const odB = B.inside.els.find(e => e.t === 'odf'); S.route.ae.pts = []; S.route.ug.pts = [fromRoom(A, [od.x, od.y]), fromRoom(B, [odB.x, odB.y])].map(p => ({ x: Math.round(p[0] * 100) / 100, y: Math.round(p[1] * 100) / 100 })); S.route.ug.legs = [{ type: 'auto' }];
    const L = layFoc(S, S.route.ug.pts.map(p => [p.x, p.y]), 'ug'); S.route.ug.pts = L.ug.map(p => ({ x: p[0], y: p[1] })); S.route.ug.legs = L.ug.slice(1).map(() => ({ type: 'auto' })); return S; };
  /* (2) the exit conduits with their conduits only, no concrete */
  MK.namedBare = () => { const S = MK.named(); for (const e of S.els) if (e.t === 'exit') e.conc = false; return S; };
  MK.cabin1Bare = () => { const S = MK.cabin1(); S.els.find(e => e.t === 'exit').conc = false; return S; };
  /* (3) the riser pole marked existing (the pole is there, its riser is new); an existing pole that takes the riser; one with no cable up it */
  /* (beta 7.22, entrance post) the sample's riser pole a post: proposed with 2 G.I. pipes on its face; existing with its conduits built in */
  MK.postG = () => { const S = MK.noexit(); Object.assign(S.els.find(e => e.t === 'rpole'), { post: 'G', pipes: 2 }); return S; };
  MK.postC = () => { const S = MK.noexit(); Object.assign(S.els.find(e => e.t === 'rpole'), { post: 'C', pipes: 2, st: 'E' }); return S; };
  MK.rpoleE = () => { const S = MK.noexit(); S.els.find(e => e.t === 'rpole').st = 'E'; return S; };
  MK.epoleR = () => { const S = MK.noexit(); const p = S.els.find(e => e.t === 'rpole'); p.t = 'epole'; p.st = 'E'; return S; };
  MK.rpoleEidle = () => { const S = MK.rpoleE(); S.route.ug.pts = []; S.route.ug.legs = []; S.route.ae.pts = []; return S; };
})();
`;
const E = engine();
const mk = (nm) => vm.runInContext(`MK.${nm}()`, E);
const run = (code, sk) => { E.SK = sk; const v = vm.runInContext(code, E); return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; };      /* (out of the engine's realm) */
/** the prims of one item of the plan in a drawing (its block), by the item's kind and number among its kind: 'EXIT_2' */
const own = (prims, blk) => prims.filter((p) => p.g && p.g.split('|')[0] === blk);
const box2 = (P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) for (const q of p.pts || [p.c]) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } return [x0, y0, x1, y1]; };
function audit(text) {      /* ezdxf's audit, with a Python that has ezdxf (GESAA_PY, else python3; none: null) */
  for (const py of [process.env.GESAA_PY, 'python3'].filter(Boolean)) {
    if (spawnSync(py, ['-c', 'import ezdxf'], { encoding: 'utf8' }).status !== 0) continue;
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-cefdraw-')), f = path.join(d, 'cef.dxf'); fs.writeFileSync(f, text);
    const r = spawnSync(py, ['-I', '-c', 'import sys, ezdxf\nfrom ezdxf import recover\ndoc, a = recover.readfile(sys.argv[1])\nb = doc.audit()\nprint(len(a.errors), len(b.errors), len(b.fixes))\nfor e in b.errors[:5]: print(e.message)', f], { encoding: 'utf8' });
    fs.rmSync(d, { recursive: true, force: true }); return (r.stdout || '') + (r.stderr || '');
  }
  return null;
}

test('(2) an exit conduit with its conduits only: no concrete block in any view, its two pipes from the ground up, named and counted so, with no concrete', async () => {
  const S = mk('namedBare'), S0 = mk('named');
  assert.deepEqual(run(`SK.els.filter((e) => e.t === 'exit').map((e) => elLabel(SK, e))`, S), ['EXIT CONDUIT, NO CONCRETE', 'PROPOSED EXIT CONDUIT, NO CONCRETE'], 'its name says so');
  assert.deepEqual(run(`SK.els.filter((e) => e.t === 'exit').map((e) => elLabel(SK, e))`, S0), ['EXIT CONDUIT', 'PROPOSED EXIT CONDUIT'], 'with its concrete block: as before');
  /* the top view: the block (a closed outline 0.42 m square) only with concrete; the two 114.3 mm pipes side by side, the spare with the cross of its plug */
  const top = (sk) => { const P = run(`buildTop(SK, { labels: true }).prims`, sk); return ['EXIT_1', 'EXIT_2'].map((b) => own(P, b)); };
  for (const q of top(S)) { assert.ok(!q.some((p) => p.k === 'pl' && p.close), 'no block outline'); assert.equal(q.filter((p) => p.k === 'ci' && Math.abs(p.r - 0.05715) < 1e-6).length, 2, 'its two pipes'); assert.equal(q.filter((p) => p.k === 'pl' && !p.close).length, 2, 'the cross of the blank duct plug on the spare'); }
  for (const q of top(S0)) assert.equal(q.filter((p) => p.k === 'pl' && p.close).length, 1, 'with concrete: the block');
  /* the isometric: without the block an exit conduit is as wide as its two pipes (above the ground: what is below is dashed, its bend) */
  const iso = (sk) => { const P = run(`buildIso(SK, { labels: false }).prims`, sk); return ['EXIT_1', 'EXIT_2'].map((b) => { const B = box2(own(P, b).filter((p) => p.lay !== 'hp' && p.lay !== 'hd')); return +(B[2] - B[0]).toFixed(3); }); };
  for (const w of iso(S)) assert.ok(w > 0.15 && w < 0.42, `the two pipes only (${w} wide)`);
  for (const w of iso(S0)) assert.ok(w > 0.6, `the block (${w} wide)`);
  /* the CEF table: a row of its own, with no concrete; the notes say how it is built */
  const tb = run(`JSON.stringify([cefTable(SK), stdNote(SK)])`, S), [rows, note] = JSON.parse(tb);
  assert.deepEqual(rows.find((r) => r[0] === 'EXIT CONDUIT'), ['EXIT CONDUIT', '', '', ''], 'no exit conduit with concrete');
  assert.deepEqual(rows.find((r) => r[0] === 'EXIT CONDUIT, NO CONCRETE'), ['EXIT CONDUIT, NO CONCRETE', '2-114.3mm PVC', '2', '']);
  assert.doesNotMatch(note, /IN A CONCRETE BLOCK/); assert.match(note, /EXIT CONDUIT, NO CONCRETE: THE 2 RUNS OF 114\.3 mm PVC CONDUIT COME UP OUT OF THE GROUND/);
  const both = mk('named'); both.els.find((e) => e.t === 'exit').conc = false;
  const [rows2, note2] = JSON.parse(run(`JSON.stringify([cefTable(SK), stdNote(SK)])`, both));
  assert.deepEqual(rows2.filter((r) => /^EXIT CONDUIT/.test(r[0])), [['EXIT CONDUIT', '114.3mm', '1', ''], ['EXIT CONDUIT, NO CONCRETE', '2-114.3mm PVC', '1', '']], 'one of each');
  assert.match(note2, /IN A CONCRETE BLOCK/); assert.match(note2, /NO CONCRETE/);
  assert.ok(!rows.some((r) => r[0] === 'EXIT CONDUIT, NO CONCRETE' && /CONCRETE ENCASEMENT/.test(r[1])));
  /* its detail on the isometric sheet: the two conduits out of the ground, no concrete block */
  const det = run(`(() => { SK.site.pd = { exit: true }; return partDetails(SK, routeGeom(SK)).filter((d) => d.key === 'exit').map((d) => { const G = new Gfx(); d.draw(G); return G.p.filter((p) => p.k === 'tx').map((p) => p.s); }); })()`, mk('cabin1Bare'));
  assert.equal(det.length, 1); assert.ok(det[0].includes('EXIT CONDUIT DETAIL') && det[0].includes('NO CONCRETE') && !det[0].includes('CONCRETE ENCASEMENT'), det[0].join(' / '));
  /* the sheets, the DXF and the KML: named so; the DXF valid */
  const sheets = run(`JSON.stringify(buildSheets(SK, {}))`, S); assert.match(sheets, /EXIT CONDUIT, NO/);
  const dxf = run(`sheetsDXF(buildSheets(SK, {}), { dims: {} })`, S), dxf12 = run(`sheetsDXF(buildSheets(SK, { details: false, photos: false }), { old: true })`, S);
  assert.match(dxf, /\r\n1\r\n(PROPOSED )?(EXIT )?CONDUIT, NO( CONCRETE)?\r\n/, 'its name, as the sheets write it (a long name on two lines)');
  assert.match(run(`toKML(SK, geo(SK))`, S), /<name>PROPOSED EXIT CONDUIT, NO CONCRETE<\/name>/);
  for (const t of [dxf, dxf12]) { const a = audit(t); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`); }
});

test('(3) an existing pole with a new riser: the riser, the U-guard and the concrete encasement at its foot proposed (red, named so), the pole existing, in every view and the table', () => {
  const rows = (sk) => JSON.parse(run(`JSON.stringify(cefTable(SK))`, sk)).filter((r) => /RISER POLE|ENCASEMENT/.test(r[0])).map((r) => [r[0], r[2]]);
  const sq = (P, lay) => P.filter((p) => p.k === 'pl' && p.close && p.pts.length === 4 && p.lay === lay && Math.abs(Math.hypot(p.pts[1][0] - p.pts[0][0], p.pts[1][1] - p.pts[0][1]) - 0.47) < 0.01).length;
  const texts = (P) => P.filter((p) => p.k === 'tx').map((p) => p.s).join(' ');      /* (a long name is written line by line)*/
  for (const [nm, blk, pl] of [['rpoleE', 'RPOLE_1', 'eq'], ['epoleR', 'EPOLE_1', 'ex']]) {
    const S = mk(nm), top = run(`buildTop(SK, { labels: true }).prims`, S), iso = run(`buildIso(SK, { labels: true }).prims`, S), pole = own(top, blk), pi = own(iso, blk);
    assert.equal(sq(pole, 'pp'), 1, `${nm}: the top view, its encasement proposed`); assert.ok(pole.some((p) => p.k === 'ci' && p.lay === pl), `${nm}: the pole itself existing`);
    assert.ok(pi.some((p) => p.lay === 'pp') && pi.some((p) => p.lay === 'hp'), `${nm}: the isometric, its encasement proposed, above and below the ground`); assert.ok(pi.some((p) => p.lay === pl), `${nm}: the pole existing`);
    assert.ok(!pi.some((p) => p.lay === 'hd' && p.pts.length > 4), `${nm}: no existing encasement below the ground`);
    for (const P of [top, iso]) assert.match(texts(P.filter((p) => p.lay === 'tp')), /PROPOSED CONCRETE ENCASEMENT/, `${nm}: named, in red`);
    assert.match(texts(iso), /PROPOSED G\.I\. RISER PIPE/); assert.ok(run(`routeGeom(SK).risers.length`, S) === 1);
    const det = run(`(() => { SK.site.pd = { riser: true }; const d = partDetails(SK, routeGeom(SK)).find((q) => q.key === 'riser'), G = new Gfx(); d.draw(G); return G.p; })()`, S);
    assert.ok(det.filter((p) => p.k === 'pl' && p.lay === 'pp' && p.close).length >= 1 && det.some((p) => p.lay === 'ex'), `${nm}: the riser pole detail, the pole existing and its encasement proposed`);
  }
  assert.deepEqual(rows(mk('rpoleE')), [['RISER POLE (EXISTING)', '1'], ['PROP. RISER POLE', ''], ['CONCRETE ENCASEMENT', '1']], 'a riser pole marked existing: an existing pole, its new encasement');
  assert.deepEqual(rows(mk('epoleR')), [['RISER POLE (EXISTING)', '1'], ['PROP. RISER POLE', ''], ['CONCRETE ENCASEMENT', '1']], 'an existing pole with a new riser: its new encasement counted');
  assert.deepEqual(rows(mk('rpoleEidle')), [['RISER POLE (EXISTING)', '1'], ['PROP. RISER POLE', ''], ['CONCRETE ENCASEMENT', '']], 'a riser pole marked existing, no cable up it: its riser and encasement are there already');
  assert.deepEqual(rows(mk('noexit')), [['RISER POLE (EXISTING)', ''], ['PROP. RISER POLE', '1'], ['CONCRETE ENCASEMENT', '1']], 'a proposed riser pole: as before');
  /* an existing riser pole with no cable up it yet: all of it existing, as before */
  const I = run(`buildIso(SK, { labels: true }).prims`, mk('rpoleEidle')), P = own(I, 'RPOLE_1');
  assert.ok(!P.some((p) => p.lay === 'pp' || p.lay === 'hp'), 'nothing of it proposed'); assert.doesNotMatch(texts(I), /ENCASEMENT/);
  /* with a pedestal box at the foot of an existing pole, no encasement (as before) */
  const ped = mk('epoleR'); ped.els.find((e) => e.t === 'epole').ped = 'P';
  assert.equal(sq(own(run(`buildTop(SK, { labels: true }).prims`, ped), 'EPOLE_1'), 'pp'), 0); assert.deepEqual(rows(ped)[2], ['CONCRETE ENCASEMENT', '']);
});

/** the route of a plan: its pieces, upright pieces and sums, and each porthole's holes on the site (W on the wall line, O on its outer face, z above the ground) */
const ROUTE = `(() => { const g = routeGeom(SK), r3 = (v) => Math.round(v * 1000) / 1000, P = (p) => [r3(p[0]), r3(p[1])];
  const holes = []; for (const c of SK.els) if (c.t === 'cabin') cabinPorts(c).forEach((q, k) => portHoles(c, q).forEach((h, i) => { const H = holeAt(c, q, h); holes.push({ c: c.id, k, i, W: P(H.W), O: P(H.O), z: r3(baseZ(SK, c) + H.z) }); }));
  return { legs: g.legs.map((l) => ({ f: l.f, i: l.i, cn: l.cn || 0, type: l.type, a: P(l.a), b: P(l.b), za: r3(l.za), zb: r3(l.zb), cab: l.cab || '' })), verts: g.verts.map((v) => ({ kind: v.kind, at: P(v.at), z0: r3(v.z0), z1: r3(v.z1), cab: v.cab || '', cn: v.cn || 0 })), sum: g.sum, parts: g.parts.map((p) => p.sum), exits: g.exits.map((x) => ({ at: P(x.at), g: x.g, h: x.h })), holes, via: g.parts.map((p) => p.via || null), notes: g.notes }; })()`;
const near = (p, q, t = 0.006) => Math.hypot(p[0] - q[0], p[1] - q[1]) < t;
/** the hole a cable goes through: the piece through the wall, level, from the outer face to the wall line, at a hole of the porthole */
function through(R, cn, c) { const l = R.legs.find((q) => q.cn === cn && q.cab === c && q.type === 'open' && R.holes.some((h) => near(q.a, h.O) && near(q.b, h.W))); return l ? Object.assign({ l }, R.holes.find((h) => near(l.a, h.O) && near(l.b, h.W))) : null; }
test('(4) the UG fiber goes up inside the exit conduit and leaves it at its mouth, and goes through the porthole by a hole of its own, level through the wall', () => {
  /* one cable: up the exit conduit to the mouth of its pipe (the block 0.4 m, the pipe 0.07 m above it), level to the wall, up to the bottom middle hole, through it */
  const R = run(ROUTE, mk('cabin1')), c = 'k2', ex = R.verts.find((v) => v.kind === 'exit'), up = R.verts.find((v) => v.kind === 'drop' && !v.cab);
  assert.equal(ex.z1, 0.47, 'up to the mouth'); const lv = R.legs.find((l) => l.type === 'open' && !l.cab); assert.equal(lv.za, 0.47); assert.equal(lv.zb, 0.47); assert.ok(near(lv.a, R.exits[0].at), 'from the pipe the cable is in');
  const h = through(R, 0, c); assert.ok(h, 'through a hole'); assert.equal(h.i, 1, 'the bottom row, the one in line with where it comes from'); assert.equal(h.l.za, h.z); assert.equal(h.l.zb, h.z, 'level through the wall'); assert.equal(h.z, 2.22);
  assert.ok(near(up.at, h.O) && up.z0 === 0.47 && up.z1 === h.z, 'up the wall to the hole, on its outer face');
  assert.ok(near(lv.b, h.O), 'from the mouth to below the hole');
  /* the inside of the cabin, as its detail draws it: from the same hole */
  const V = run(`viaRoute(SK, SK.els.find((e) => e.t === 'cabin'))`, mk('cabin1'));
  assert.ok(Math.abs(V.startZ - h.z) < 1e-6, 'the inside starts at the height of the hole'); assert.ok(near([V.ug.pts[0].x, V.ug.pts[0].y], run(`(() => { const c = SK.els.find((e) => e.t === 'cabin'), q = cabinPorts(c)[0]; return holeAt(c, q, portHoles(c, q)[1]).o; })()`, mk('cabin1'))), 'and its point');
  /* a taller exit conduit (1.2 m up the wall): the cable goes up inside it to its mouth, not out of its side at 0.4 m */
  const T = run(ROUTE, (() => { const S = mk('cabin1'); S.els.find((e) => e.t === 'exit').h = 1.2; return S; })());
  assert.equal(T.verts.find((v) => v.kind === 'exit').z1, 1.27); assert.ok(T.legs.filter((l) => l.type === 'open' && !l.cab).every((l) => l.za === 1.27 && l.zb === 1.27), 'level from the mouth');
  /* with its conduits only: the same mouth */
  assert.equal(run(ROUTE, mk('cabin1Bare')).verts.find((v) => v.kind === 'exit').z1, 0.47);
  /* two cables through one porthole: a hole each, both level through the wall */
  const two = mk('cabin1'); two.more = [{ id: 'c2', ae: { pts: [], cable: '24C FIG. 8' }, ug: { pts: JSON.parse(JSON.stringify(two.route.ug.pts)), legs: JSON.parse(JSON.stringify(two.route.ug.legs)), cable: '24C DUCT' }, note: '' }];
  const R2 = run(ROUTE, two), h0 = through(R2, 0, c), h1 = through(R2, 1, c);
  assert.ok(h0 && h1 && h0.i !== h1.i, `a hole each (${h0 && h0.i}, ${h1 && h1.i})`); assert.equal(h1.z, 2.22, 'the bottom row first');
  /* the sample site: the cable leaves its exit conduit at the mouth; its length as before */
  const N = run(ROUTE, mk('named')); assert.deepEqual(N.verts.filter((v) => v.kind === 'exit').map((v) => v.z1), [0.47]); assert.equal(N.sum.ugt, 31.2);
});

/** the two-cabin plan and its points: the porthole of cabin A from the exit conduit (A1), A's other one (A2), B's (B1), the ODF in B, a point on A's ladder */
const CH = `(() => { const S = MK.cabin2(), [A, B] = S.els.filter((e) => e.t === 'cabin'), od = B.inside.els.find((e) => e.t === 'odf'), r2 = (p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  return { A: A.id, B: B.id, A1: r2(cabinPorts(A)[0].at), A2: r2(cabinPorts(A)[1].at), B1: r2(cabinPorts(B)[0].at), ODF: r2(fromRoom(B, [od.x, od.y])), LA: r2(fromRoom(A, [1.5, 3.4])), EX: [5.3, 7.6], POLE: [2, 1.5],
    inA: (p) => inCabin(A, p, 0.03), inB: (p) => inCabin(B, p, 0.03) }; })()`;
const chain = (R, P) => {      /* what the route of the chain must be: up the riser, the trench to the exit conduit, into A through a hole of A1, along A's ladder, out through a hole of A2, along the ladder between the cabins, into B through a hole of B1, along B's ladder, down to the ODF */
  const inA = R.legs.filter((l) => l.cab === P.A), inB = R.legs.filter((l) => l.cab === P.B), site = R.legs.filter((l) => l.f === 'ug' && !l.cab);
  assert.deepEqual(R.via.map((v) => v && [v.cab, (v.thru || []).map((w) => w.cab)]), [[P.B, [P.A]]], 'into cabin B, through cabin A');
  assert.ok(inA.some((l) => l.type === 'ladder') && inB.some((l) => l.type === 'ladder'), 'along the ladders inside both cabins');
  const hA1 = through(R, 0, P.A), hB1 = through(R, 0, P.B); assert.ok(hA1 && hB1, 'into A and into B through a hole');
  const outA = R.legs.find((l) => l.cab === P.A && l.type === 'open' && R.holes.some((h) => h.c === P.A && h.k === 1 && near(l.a, h.W) && near(l.b, h.O)));
  assert.ok(outA && outA.za === outA.zb, 'out of A through a hole of A2, level through the wall');
  const between = site.find((l) => l.type === 'ladder'); assert.ok(between && near(between.a, outA.b) && R.holes.some((h) => h.c === P.B && near(between.b, h.O)), 'along the ladder between the cabins, from the hole of A2 to the hole of B1');
  assert.ok(!site.some((l) => P.inA(l.a) || P.inA(l.b) || P.inB(l.a) || P.inB(l.b)), 'nothing of the site\'s pieces in a cabin');
  assert.deepEqual(R.notes, [], 'nothing to check'); assert.equal(R.sum.ug, 9.4, 'no new conduit but the trench drawn'); assert.equal(R.sum.ladder, 1.7, 'the ladder between the cabins');
  assert.ok(R.verts.some((v) => v.kind === 'exit' && v.z1 === 0.47) && R.verts.some((v) => v.kind === 'riser'), 'up the riser, up the exit conduit to its mouth');
  const last = R.verts.filter((v) => v.cab === P.B).pop(); assert.ok(last && last.z0 < last.z1 && last.z0 > 1.5 && last.z0 < 2.1, 'down to the ODF at its rack units');
};
test('(6) the UG fiber through two cabins: Riser > Conduit > Exit Conduit > Porthole > Ladder > Porthole > Ladder > Porthole > Ladder > Rack > ODF', () => {
  const P = run(CH, null), S = mk('cabin2'); P.inA = (p) => run(`inCabin(SK.els.find((e) => e.t === 'cabin'), ${JSON.stringify(p)}, 0.03)`, S); P.inB = (p) => run(`inCabin(SK.els.filter((e) => e.t === 'cabin')[1], ${JSON.stringify(p)}, 0.03)`, S);
  /* as tapped, each element of the chain */
  const R = run(ROUTE, S); chain(R, P);
  assert.deepEqual([...new Set(R.legs.filter((l) => l.f === 'ug' && !l.cab && l.type === 'ladder').map((l) => l.i))], [6], 'the piece between the cabins keeps the number of its leg as drawn');
  /* the inside of each cabin as its detail and the editor draw it: from the hole it goes in by; cabin A to the hole it goes out by */
  const VA = run(`viaRoute(SK, SK.els.find((e) => e.t === 'cabin'))`, S), VB = run(`viaRoute(SK, SK.els.filter((e) => e.t === 'cabin')[1])`, S);
  assert.ok(Math.abs(VA.startZ - 2.22) < 1e-6 && Math.abs(VA.endZ - 2.22) < 1e-6 && VA.ug.pts.length > 4, 'cabin A: in through a hole, out through another');
  assert.ok(Math.abs(VB.startZ - 2.22) < 1e-6 && VB.endZ == null, 'cabin B: in through a hole, to the ODF');
  const det = run(`buildSheets(SK, {}).find((q) => /DETAILS/.test(q.name)).prims.filter((p) => p.lay === 'ug').length`, S); assert.ok(det > 4, 'the details sheet draws the cable inside both cabins');
  /* laid by the app from fewer taps, or from the inside of A: the same way */
  for (const taps of [['POLE', 'ODF'], ['POLE', 'EX', 'ODF'], ['POLE', 'EX', 'A1', 'A2', 'B1', 'ODF']]) {
    const L = run(`(() => { const L = layFoc(SK, ${JSON.stringify(taps.map((k) => P[k]))}, 'ug'); SK.route.ae.pts = []; SK.route.ug.pts = L.ug.map((p) => ({ x: p[0], y: p[1] })); SK.route.ug.legs = L.ug.slice(1).map(() => ({ type: 'auto' })); return SK; })()`, mk('cabin2'));
    assert.ok(L.route.ug.pts.some((p) => P.inA([p.x, p.y])), `${taps.join(' > ')}: laid through cabin A`);
    const R2 = run(ROUTE, L); chain(R2, P);
  }
  /* an interconnection, from the ODF in A's rack to the ODF in B's: out of A by its porthole, along the ladder between, into B */
  const R3 = run(ROUTE, mk('cabin2link')); assert.deepEqual(R3.via.map((v) => v && [v.cab, (v.thru || []).map((w) => w.cab)]), [[P.B, [P.A]]]); assert.deepEqual(R3.notes, []);
  assert.ok(R3.legs.some((l) => l.f === 'ug' && !l.cab && l.type === 'ladder') && R3.sum.ug === 0, 'only the ladder between them on the site');
  /* without a riser: from a hand hole on the trench */
  const hh = mk('cabin2'); const rp = hh.els.find((e) => e.t === 'rpole'); rp.t = 'hh'; Object.assign(rp, { w: 0.8, d: 0.8, h: 0.05, dp: 1.5, st: 'E' }); hh.route.ae.pts = [];
  const R4 = run(ROUTE, hh); assert.ok(!R4.verts.some((v) => v.kind === 'riser')); assert.deepEqual(R4.via.map((v) => v && (v.thru || []).length), [1]); assert.deepEqual(R4.notes, []);
  /* one cabin, as before: the fiber ends in it */
  const R5 = run(ROUTE, mk('cabin1')); assert.deepEqual(R5.via.map((v) => v && [v.cab, v.thru || null]), [['k2', null]]);
  /* the line laid: a spur out and straight back to a point on nothing is taken off; a line through a cabin's wall by its porthole takes the porthole in */
  assert.deepEqual(run(`layFoc(SK, [[2, 1.5], [2, 9.5], [2, 7.6], [5.3, 7.6]], 'ug').ug`, S), [[2, 1.5], [2, 7.6], [5.3, 7.6]]);
  const V2 = run(`viaItems(SK, [[4.5, 7.6], [6.2, 7.6]], 0.5)`, S); assert.ok(V2.some((p) => near(p, P.A1)), 'the porthole the line goes through');
});

test('without the new choices, and away from what the fixes change, the CEF plan\'s files are byte for byte as beta 7.15 (6e2bd49) made them', async () => {
  // [plan, file, SHA-256 (first 16) of what beta 7.15 (6e2bd49: modules/cef 30_core.js, 40_iso.js, 50_export.js) made of it in this same context: each plan's sheets made
  // twice (every page; no details or photo pages), its DXFs, sheets and PDF made of them, its KML, and its CEF table with the length formula and the notes]
  // (stage 35, item 119) re-pinned: the red lines under the CEF table and under the FOC UG table are gone (how each UG cable's length is made up, the AE
  // note, TRENCH CONDUIT: 1.5 m DEEP) and the trench row says its depth (OPEN TRENCH CONDUIT (1.5m DEEP)); checked text by text against beta 7.41 (d424657):
  // nothing else on these sheets changed. The KML, the table and its notes, and the empty plan are as before.
  // (stage 36, item 133) the table's hashes re-pinned: the length formula (focFormula) is gone with the editor's breakdown under its CEF table; the table
  // and its notes alone, the same hashes on beta 7.42 (4bf8e8b) and now; every sheet, DXF, PDF and KML as before.
  const WANT = [
    ['noexit', 'dxf all', 'f373deb1e80bd29a'], ['noexit', 'dxf no det/ph', 'bda75b30c61d403c'], ['noexit', 'dxf R12', 'b27ef0fb443cf9a7'], ['noexit', 'sheets json', '2296a0e4a9477c00'], ['noexit', 'pdf', '243b498a134f2e47'], ['noexit', 'kml', 'a4b90c1189444284'], ['noexit', 'table', '62fc79d9eb7284ab'],
    ['noexitPed', 'dxf all', '59f3aa562a41f77a'], ['noexitPed', 'dxf no det/ph', '446aeef395130fc6'], ['noexitPed', 'dxf R12', 'b17233d6b675ba42'], ['noexitPed', 'sheets json', '050d2e369625a915'], ['noexitPed', 'pdf', 'cc29972e15f097df'], ['noexitPed', 'kml', 'a4b90c1189444284'], ['noexitPed', 'table', '0eb8c22249f03cc0'],
    ['empty', 'dxf all', 'e011696164a4dc5e'], ['empty', 'dxf no det/ph', 'e011696164a4dc5e'], ['empty', 'dxf R12', '061d7de859da70ee'], ['empty', 'sheets json', '35347a7093137c6e'], ['empty', 'pdf', '876026df87dd4c8b'], ['empty', 'kml', '079675d22df2e5f4'], ['empty', 'table', '83740f861a38bc59'],
    ['epoleIdle', 'dxf all', 'f9b237e5ccd6bf3f'], ['epoleIdle', 'dxf no det/ph', 'c91bc19e8928372e'], ['epoleIdle', 'dxf R12', '4b91e5007fa040cb'], ['epoleIdle', 'sheets json', '62fa4553dc34c90b'], ['epoleIdle', 'pdf', '30dafd2bad9159c2'], ['epoleIdle', 'kml', '76bce7d7f8a6d381'], ['epoleIdle', 'table', '8e09582e070528e0'],
    ['cabinOld', 'dxf all', 'b805fb08b5093a0b'], ['cabinOld', 'dxf no det/ph', '99ffee5ada841993'], ['cabinOld', 'dxf R12', 'b35f4c83741828a5'], ['cabinOld', 'sheets json', 'dcab9b30eb4d8eef'], ['cabinOld', 'pdf', '3f1fa2b4fbebffb7'], ['cabinOld', 'kml', '842ea6f1ef122a55'], ['cabinOld', 'table', '38fbc70f53804ede']];
  const X = engine(), JOBS = { 'dxf all': `(S1 = buildSheets(SK, {}), S2 = buildSheets(SK, { details: false, photos: false }), sheetsDXF(S1, { dims: {} }))`, 'dxf no det/ph': `sheetsDXF(S2, { dims: {} })`, 'dxf R12': `sheetsDXF(S2, { old: true })`, 'sheets json': `JSON.stringify(S1)`, pdf: `toPDF(S1, {}, SK)`, kml: `(() => { const g = geo(SK); return g ? toKML(SK, g) : '-'; })()`, table: `JSON.stringify([cefTable(SK), stdNote(SK)])` };
  const got = []; vm.runInContext('var S1, S2;', X);
  for (const [pn, what] of WANT) { if (what === 'dxf all') X.SK = vm.runInContext(`MK.${pn}()`, X); got.push([pn, what, sha(await vm.runInContext(JOBS[what], X))]); }
  assert.deepEqual(got, WANT, 'as beta 7.15 made them');
});

test('(beta 7.22) a riser on a concrete service entrance post: built-in conduits or G.I. pipes side by side; square in every view, no encasement or U-guard, named and counted as itself', () => {
  const G = mk('postG'), C = mk('postC'), N = mk('noexit');
  assert.deepEqual(run(`SK.els.filter((e) => postOf(e)).map((e) => [e.t, e.post, elLabel(SK, e)])`, G), [['rpole', 'G', 'PROPOSED CONCRETE SERVICE ENTRANCE POST']], 'its name');
  assert.deepEqual(run(`SK.els.filter((e) => postOf(e)).map((e) => [e.t, e.post, elLabel(SK, e)])`, C), [['rpole', 'C', 'CONCRETE SERVICE ENTRANCE POST']], 'existing: as an existing item is named');
  /* the top view: its square (0.3 m), its two G.I. pipes side by side (50 mm), or its two built-in conduits inside it; no encasement round it, no riser pipe */
  const side = (p) => Math.hypot(p.pts[1][0] - p.pts[0][0], p.pts[1][1] - p.pts[0][1]), top = (sk) => own(run(`buildTop(SK, { labels: true }).prims`, sk), 'RPOLE_1');
  for (const [sk, r] of [[G, 0.025], [C, 0.03]]) { const P = top(sk), sq = P.filter((p) => p.k === 'pl' && p.close && p.pts.length === 4);
    assert.deepEqual(sq.map((p) => +side(p).toFixed(3)), [0.3], 'its square, no encasement'); assert.equal(P.filter((p) => p.k === 'ci' && Math.abs(p.r - r) < 1e-6).length, 2, 'its two pipes or conduits'); }
  assert.equal(top(N).filter((p) => p.k === 'pl' && p.close && Math.abs(side(p) - 0.47) < 0.01).length, 1, 'a riser pole: its encasement, as before');
  /* the isometric: drawn with the model's postKit (its kind, how many); named; no encasement, U-guard or riser pipe */
  const W = (() => { const ctx = vm.createContext({ console, Date: FDate, Math: Object.create(Math), TextEncoder, TextDecoder, Uint8Array, setTimeout, clearTimeout, Promise, atob, btoa }); ctx.self = ctx; ctx.window = ctx;      /* (the engine, the model's postKit watched) */
    vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', '20_isokit.js'), 'utf8'), ctx); vm.runInContext('var POSTCALLS = []; { const k0 = GeCefIso.postKit; GeCefIso.postKit = function (...a) { POSTCALLS.push([a[4].kind, a[4].n, !!a[4].bare]); return k0.apply(this, a); }; }', ctx);
    for (const f of ['30_core.js', '40_iso.js']) vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', f), 'utf8'), ctx, { filename: f }); return ctx; })();
  const iso = (sk) => { W.SK = sk; return JSON.parse(vm.runInContext(`(() => { POSTCALLS.length = 0; const R = buildIso(SK, { labels: true }); return JSON.stringify({ calls: POSTCALLS.slice(), tx: R.prims.filter((p) => p.k === 'tx').map((p) => p.s).join(' | ') }); })()`, W)); };
  const iG = iso(G), iC = iso(C);
  assert.deepEqual([iG.calls, iC.calls], [[['pipe', 2, true]], [['conduit', 2, true]]], 'the post (square, drawn with it), its pipes (or its conduits\' mouths) with the new riser');
  assert.match(iG.tx, /ENTRANCE POST/); assert.match(iG.tx, /PIPE ON POST/); assert.doesNotMatch(iG.tx, /U-GUARD|RISER PIPE|CONCRETE ENCASEMENT/); assert.doesNotMatch(iC.tx, /U-GUARD|RISER PIPE|PIPE ON POST|CONCRETE ENCASEMENT/);
  assert.match(iso(N).tx, /U-GUARD/, 'a riser pole: its U-guard, as before');
  /* the table: the post (proposed / existing) and its G.I. pipes, not a riser pole; no encasement, riser pipe or U-guard for it; the note */
  const T = (sk) => JSON.parse(run(`JSON.stringify([cefTable(SK), stdNote(SK)])`, sk)), [rG, nG] = T(G), [rC, nC] = T(C), row = (R, k) => (R.find((r) => r[0] === k) || null);
  const per = run(`(() => { const r = routeGeom(SK).risers[0]; return postParts(r.g, r.z1 - CLOZ, r.pole).giTop - r.g; })()`, G);
  assert.deepEqual([row(rG, 'ENTRANCE POST'), row(rG, 'G.I. PIPE ON POST')], [['ENTRANCE POST', 'CONCRETE', '1', ''], ['G.I. PIPE ON POST', '50mm', '2', (Math.round(2 * per * 10) / 10).toFixed(1) + 'm']]);
  for (const k of ['PROP. RISER POLE', 'CONCRETE ENCASEMENT', 'G.I. RISER PIPE', 'U-GUARD', 'RISER POLE (EXISTING)']) assert.deepEqual(row(rG, k).slice(1), ['', '', ''], `${k}: none`);
  assert.deepEqual([row(rC, 'ENTRANCE POST (EXISTING)'), row(rC, 'ENTRANCE POST'), row(rC, 'G.I. PIPE ON POST'), row(rC, 'RISER POLE (EXISTING)')[2]], [['ENTRANCE POST (EXISTING)', 'CONCRETE', '1', ''], null, null, '']);
  assert.match(nG, /CONCRETE SERVICE ENTRANCE POST WITHOUT BUILT-IN CONDUITS/); assert.match(nC, /CONCRETE SERVICE ENTRANCE POST WITH BUILT-IN ENTRANCE CONDUITS/);
  assert.ok(!T(N)[0].some((r) => /ENTRANCE POST|ON POST/.test(r[0])) && !/ENTRANCE POST/.test(T(N)[1]), 'none without a post');
  /* its isometric sheet: no riser pole detail for a post; the DXF valid */
  assert.deepEqual(run(`(() => { SK.site.pd = { riser: true }; return partDetails(SK, routeGeom(SK)).map((d) => d.key); })()`, G), [], 'no riser pole detail of it');
  for (const sk of [G, C]) { const dxf = run(`sheetsDXF(buildSheets(SK, {}), { dims: {} })`, sk); assert.match(dxf, /ENTRANCE POST/); const a = audit(dxf); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`); }
});

/* (beta 7.40, CEF view size) the owner (8 Dec): "Add cef isometric and topviews to be adjust based on user preference a close it is to the drawing or how far ...
   there are greater unused space on the printed pdf". The isometric and the top view of a plan (vz: its site.vz; pd: its site.pd) on their sheets: each one's
   scale, what the editor is told of it (s.vz: the scale, Fill or not, its room, where it landed), its scale texts (where they stand) and the part details on it;
   json: the sheets, as SHA-256, each block's running number left out (it counts every view the engine has made, so it grows with the tries of a Fill). */
function views(sk, vz, pd, X) {
  const C = X || E; C.ARG = { vz: vz || null, pd: pd || null }; C.SK = sk;
  return JSON.parse(vm.runInContext(`(() => { const X = JSON.parse(JSON.stringify(SK)); if (ARG.vz) X.site.vz = ARG.vz; if (ARG.pd) X.site.pd = ARG.pd; const sh = buildSheets(X, {});
    return JSON.stringify({ json: JSON.stringify(sh).replace(/("g":"[^"|]*\\|)\\d+"/g, '$1#"'), keys: [...new Set(sh.flatMap(s => Object.keys(s)))], room: [AREA.x0, AREA.y0 + AREA.tz, AREA.x1, AREA.y1], pan: PAN.x, strip: [FR.sx0, FR.sx1], v: sh.filter(s => s.vz).map(s => ({ name: s.name, N: s.N, vz: s.vz,
      sc: s.prims.filter(p => p.k === 'tx' && /^1:\\d/.test(p.s)).map(p => [p.s, p.p[0]]), det: [...new Set(s.prims.filter(p => p.g && /_DETAIL\\|d$/.test(p.g)).map(p => p.g.split('|')[0]))].sort() })) }); })()`, C), (k, v) => (k === 'json' ? sha(v) : v));
}
test('(beta 7.40, CEF view size) the isometric and the top view closer or farther: Auto as before; Fill the largest scale that fits its room; a scale asked for in the view\'s title and the title block; closer than Fill down to four times Fill; moved, never out of its room; the part details placed; the DXF and the PDF at that scale', async () => {
  const SM = run('sampleSite()'), A = views(SM), V = (r, n) => r.v.find((q) => q.name === n), scl = (n, N) => '1:' + N + (n === 'ISOMETRIC' ? ' ALONG AXES' : '');
  const inside = (q) => q.vz.at[0] >= q.vz.box[0] - 1e-6 && q.vz.at[1] >= q.vz.box[1] - 1e-6 && q.vz.at[2] <= q.vz.box[2] + 1e-6 && q.vz.at[3] <= q.vz.box[3] + 1e-6;
  /* the scale twice, as it is asked for: in the title block (the strip on the right) and under the view, its title */
  const both = (q, n) => { assert.deepEqual(q.sc.map((t) => t[0]), [scl(n, q.N), scl(n, q.N)], `${n}: its scale texts`); assert.deepEqual(q.sc.map((t) => t[1] >= A.strip[0] && t[1] <= A.strip[1]).sort(), [false, true], `${n}: in the title block and in the view's title`); };
  /* Auto: as before (the sheets byte for byte as a plan that never chose: the test above pins those to beta 7.15's), 1:150 along axes and 1:100 for the sample */
  assert.deepEqual(A.v.map((q) => [q.name, q.N, q.vz.want, q.vz.fill]), [['ISOMETRIC', 150, 0, false], ['TOP VIEW', 100, 0, false]]);
  for (const q of A.v) both(q, q.name);
  assert.equal(views(SM, { iso: {}, top: { n: 0, x: 0, y: 0 } }).json, A.json, 'Auto in so many words: the sheets as before');
  assert.deepEqual(A.keys, ['name', 's', 'N', 'prims', 'images'], 'nothing new in the sheets themselves (what the editor is told is out of sight of JSON)');
  /* the room: above the title block, left of the CEF table, inside the frame */
  for (const q of A.v) { const b = q.vz.box; assert.ok(b[0] >= A.room[0] && b[1] >= A.room[1] && b[2] <= A.room[2] && b[3] <= A.room[3] && b[2] < A.pan, `${q.name}: its room ${b} inside the drawing area ${A.room}, left of the tables (${A.pan})`); assert.ok(inside(q)); }
  /* Fill: a larger true scale than Auto (a whole 1:N, not a standard one), in the same room, the drawing inside it */
  const F = views(SM, { iso: { n: 'fill' }, top: { n: 'fill' } });
  assert.deepEqual(F.v.map((q) => [q.name, q.N, q.vz.fill, q.vz.over, q.vz.fn, q.vz.min]), [['ISOMETRIC', 129, true, false, 129, 40], ['TOP VIEW', 90, true, false, 90, 25]]);
  for (const q of F.v) { const a = V(A, q.name); assert.ok(q.N < a.N, `${q.name}: Fill 1:${q.N} closer than Auto 1:${a.N}`); assert.deepEqual(q.vz.box, a.vz.box, `${q.name}: the same room`); assert.ok(inside(q), `${q.name}: inside its room (${q.vz.at} in ${q.vz.box})`); both(q, q.name);
    assert.ok((q.vz.at[2] - q.vz.at[0]) / (q.vz.box[2] - q.vz.box[0]) > 0.97 || (q.vz.at[3] - q.vz.at[1]) / (q.vz.box[3] - q.vz.box[1]) > 0.97, `${q.name}: it fills its room across or up`); }
  /* (the owner, 8 Dec: "Allow more closer") closer than Fill: kept (cut to its room, see the next test); the closest step there is: four times Fill (1:129 / 4, 1:90 / 4: the steps 1:40 and 1:25) */
  for (const [vz, want] of [[{ iso: { n: 128 }, top: { n: 89 } }, [[128, 129, 40], [89, 90, 25]]], [{ iso: { n: 20 }, top: { n: 20 } }, [[40, 129, 40], [25, 90, 25]]]]) {
    const C = views(SM, vz); assert.deepEqual(C.v.map((q) => [q.N, q.vz.fn, q.vz.min]), want, JSON.stringify(vz)); assert.ok(C.v.every((q) => q.vz.over && !q.vz.fill), 'past Fill'); for (const q of C.v) both(q, q.name); }
  /* a scale asked for that fits: printed at it, in both places; farther than Auto too */
  const S1 = views(SM, { iso: { n: 140 }, top: { n: 125 } });
  assert.deepEqual(S1.v.map((q) => [q.name, q.N, q.vz.want, q.vz.fill]), [['ISOMETRIC', 140, 140, false], ['TOP VIEW', 125, 125, false]]);
  for (const q of S1.v) { both(q, q.name); assert.ok(inside(q)); }
  /* moved: to the edges of its room and no further (a value past them is taken as the edge); in the middle at Auto */
  const M = views(SM, { iso: { n: 200, x: 1, y: -1 }, top: { n: 150, x: -1, y: 1 } }), M2 = views(SM, { iso: { n: 200, x: 5, y: -9 } }), mi = V(M, 'ISOMETRIC'), mt = V(M, 'TOP VIEW'), near = (a, b) => Math.abs(a - b) < 1e-6;
  assert.ok(near(mi.vz.at[2], mi.vz.box[2]) && near(mi.vz.at[1], mi.vz.box[1]) && inside(mi), `the isometric to the right and down: ${mi.vz.at} in ${mi.vz.box}`);
  assert.ok(near(mt.vz.at[0], mt.vz.box[0]) && near(mt.vz.at[3], mt.vz.box[3]) && inside(mt), `the top view to the left and up: ${mt.vz.at} in ${mt.vz.box}`);
  assert.deepEqual(V(M2, 'ISOMETRIC').vz.at, mi.vz.at, 'past the edge: at the edge');
  for (const q of A.v) { const c = [(q.vz.at[0] + q.vz.at[2]) / 2 - (q.vz.box[0] + q.vz.box[2]) / 2, (q.vz.at[1] + q.vz.at[3]) / 2 - (q.vz.box[1] + q.vz.box[3]) / 2]; assert.ok(Math.abs(c[0]) < 0.5 && Math.abs(c[1]) < 0.5, `${q.name} at Auto: in the middle (${c})`); }
  /* the part details (the riser pole and the riser pipe): still placed in the room the isometric leaves at Fill */
  const PD = { riser: true, exit: true }, DA = V(views(SM, null, PD), 'ISOMETRIC'), DF = V(views(SM, { iso: { n: 'fill' } }, PD), 'ISOMETRIC');
  assert.deepEqual([DA.det, DF.det], [['RISER_PIPE_DETAIL', 'RISER_POLE_DETAIL'], ['RISER_PIPE_DETAIL', 'RISER_POLE_DETAIL']], 'the two details at Auto and at Fill');
  assert.ok(DF.N === 129 && DF.vz.fill && inside(DF));
  /* no room for them at the edges (placeDetails made to find none): the column on the left; Fill then fits the room left beside it */
  const X = engine(); vm.runInContext('placeDetails = (G, P, D) => D.slice();', X);
  const CA = V(views(SM, null, PD, X), 'ISOMETRIC'), CF = V(views(SM, { iso: { n: 'fill' } }, PD, X), 'ISOMETRIC'), CS = V(views(SM, { iso: { n: 20 } }, PD, X), 'ISOMETRIC');
  assert.ok(CA.vz.box[0] > A.room[0] + 20 && CF.vz.box[0] === CA.vz.box[0], `the column: the room starts at ${CA.vz.box[0]} mm`);
  assert.deepEqual([CA.det, CF.det], [['RISER_PIPE_DETAIL', 'RISER_POLE_DETAIL'], ['RISER_PIPE_DETAIL', 'RISER_POLE_DETAIL']]);
  assert.ok(CF.vz.fill && CF.N <= CA.N && CF.N >= 129 && inside(CF), `the column: Fill 1:${CF.N} (Auto 1:${CA.N}), inside its narrower room`); both(CF, 'ISOMETRIC');
  assert.ok(CS.vz.over && CS.vz.fn === CF.N && CS.N === CS.vz.min && CS.vz.box[0] === CF.vz.box[0], `the column: the closest, 1:${CS.N}, four times its Fill 1:${CF.N}, in the same room`);
  /* the DXF (its layout tabs) and the PDF print the chosen scale; the DXF valid */
  E.ARG = { vz: { iso: { n: 'fill' }, top: { n: 125 } } };
  const dxf = run('(() => { const X = JSON.parse(JSON.stringify(SK)); X.site.vz = ARG.vz; return sheetsDXF(buildSheets(X, {}), { dims: {} }); })()', SM);
  assert.ok(dxf.includes('\n1:129 ALONG AXES\r\n') && dxf.includes('\n1:125\r\n') && !dxf.includes('1:150 ALONG AXES'), 'the DXF: 1:129 along axes and 1:125');
  const a = audit(dxf); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`);
  if (!spawnSync('pdftotext', ['-v']).error) {
    E.ARG = { vz: { iso: { n: 'fill' }, top: { n: 125 } } };
    const pdf = await vm.runInContext('(() => { const X = JSON.parse(JSON.stringify(SK)); X.site.vz = ARG.vz; return toPDF(buildSheets(X, {}), {}, X); })()', E), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-vz-')), f = path.join(dir, 'vz.pdf');
    fs.writeFileSync(f, Buffer.from(pdf)); const page = (n) => String(spawnSync('pdftotext', ['-f', String(n), '-l', String(n), f, '-']).stdout).replace(/\s+/g, ' ');
    assert.equal((page(4).match(/1:129 ALONG AXES/g) || []).length, 2, 'the PDF\'s isometric page: 1:129 along axes, twice'); assert.equal((page(5).match(/1:125(?!\d)/g) || []).length, 2, 'the PDF\'s top view page: 1:125, twice');
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* (beta 7.40, CEF view size past Fill) the owner (8 Dec), on Closer stopping at Fill: "Allow more closer, adjust the tower label to fit inside." The isometric and
   the top view of a plan (vz, pd, lab: its site.vz, site.pd and lab) as the sheets print them: each one's scale and what the editor is told (vz); out: every
   primitive of the view that is not wholly inside its room (the frame, the tables and the title block are what the same plan's sheets at Auto have; the part
   details and the lines that tie them to their items are looked at apart); tid: the lines of the site label as printed (text, height, box); tx: the texts of the
   view; det, detX: the part details on the sheet and their extent across; els (the top view): each item inside its room, outside it or partly. */
function cutViews(sk, vz, pd, lab) {
  E.ARG = { vz: vz || null, pd: pd || null, lab: lab || null }; E.SK = sk;
  return JSON.parse(vm.runInContext(`(() => { const mk = (v) => { const X = JSON.parse(JSON.stringify(SK)); if (v) X.site.vz = v; if (ARG.pd) X.site.pd = ARG.pd; if (ARG.lab) X.lab = Object.assign({}, X.lab, ARG.lab); return X; };
    const X = mk(ARG.vz), A = buildSheets(mk(null), {}), L = titleLines(X), e = 1e-6, inB = (b, B) => b[0] >= B[0] - e && b[1] >= B[1] - e && b[2] <= B[2] + e && b[3] <= B[3] + e;
    return JSON.stringify(buildSheets(X, {}).filter(s => s.vz).map(s => { const B = s.vz.box, fr = new Set(A.find(a => a.name === s.name).prims.map(p => JSON.stringify(p))), own = s.prims.filter(p => !fr.has(JSON.stringify(p)) && !(p.k === 'tx' && /^1:\\d/.test(p.s))), det = own.filter(p => p.g && /_DETAIL\\|d$/.test(p.g)), view = own.filter(p => !(p.g && /_DETAIL\\|d$/.test(p.g)) && p.lay !== 'lot');
      const bx = p => p.k === 'sym' ? [p.p[0], p.p[1], p.p[0], p.p[1]] : primBox([p]), r1 = v => +v.toFixed(2), I = s.vz;
      return { name: s.name, N: s.N, vz: I, sc: s.prims.filter(p => p.k === 'tx' && /^1:\\d/.test(p.s)).map(p => p.s), n: view.length, out: view.filter(p => !inB(bx(p), B)).slice(0, 5).map(p => [p.k, p.lay, p.s || '', bx(p).map(r1)]),
        tid: L.map(t => view.filter(p => p.k === 'tx' && p.b && p.s === t).map(p => [p.s, r1(p.h), bx(p).map(r1)])[0] || [t, 0, null]), tx: view.filter(p => p.k === 'tx').map(p => p.s),
        det: [...new Set(det.map(p => p.g.split('|')[0]))].sort(), detX: det.length ? [Math.min(...det.map(p => bx(p)[0])), Math.max(...det.map(p => bx(p)[2]))].map(r1) : null, frame: [AREA.x0, AREA.x1],
        els: s.name === 'TOP VIEW' ? X.els.map(el => { const b = polyBox(elPoly(el).map(q => [I.t[0] + q[0] * I.s, I.t[1] + q[1] * I.s])); return [el.t, inB(b, B) ? 'in' : b[2] < B[0] || b[0] > B[2] || b[3] < B[1] || b[1] > B[3] ? 'out' : 'part']; }) : null }; })); })()`, E));
}
test('(beta 7.40, CEF view size past Fill) closer than Fill: cut to its room, nothing outside it, its scale true; moved, the room full; the site label inside the room at its size; the names of items cut off left out; the part details in the column; the DXF and the PDF; saved and opened again', async () => {
  const SM = run('sampleSite()'); SM.site.prj = { pla: 'PLA-0000', ser: 'SN-0000-TEST' };      /* made up: the site label of four lines (item 104) */
  const LINES = ['SAMPLE SITE', 'PLA-0000', 'SN-0000-TEST', 'MIN0000'], V = (r, n) => r.find((q) => q.name === n), scl = (q) => '1:' + q.N + (q.name === 'ISOMETRIC' ? ' ALONG AXES' : '');
  const tidIn = (q, what) => { assert.deepEqual(q.tid.map((t) => t[0]), LINES); for (const t of q.tid) { const b = t[2], B = q.vz.box; assert.ok(b && b[0] >= B[0] && b[1] >= B[1] && b[2] <= B[2] && b[3] <= B[3], `${what}, ${q.name}: the site label's line ${t[0]} ${b} inside the room ${B}`); } };
  const clean = (q, what) => { assert.deepEqual(q.out, [], `${what}, ${q.name}: nothing of the view outside its room`); assert.ok(q.n > 30, `${what}, ${q.name}: the view is drawn (${q.n})`); assert.deepEqual(q.sc, [scl(q), scl(q)], `${what}, ${q.name}: the scale in the view's title and the title block`); };
  /* at Fill: the label inside, at its size */
  const F = cutViews(SM, { iso: { n: 'fill' }, top: { n: 'fill' } }), hF = {};
  for (const q of F) { assert.ok(q.vz.fill && !q.vz.over); clean(q, 'Fill'); tidIn(q, 'Fill'); hF[q.name] = q.tid[0][1]; }
  assert.deepEqual(F.map((q) => [q.name, q.N, q.vz.min]), [['ISOMETRIC', 129, 40], ['TOP VIEW', 90, 25]]);
  /* one and two steps past Fill (the steps of Closer: 1:125, 1:120 along axes; 1:80, 1:75), in the middle and moved to the corners, and the closest there is moved part way */
  const CASES = [['1 step', { iso: { n: 125 }, top: { n: 80 } }], ['2 steps', { iso: { n: 120 }, top: { n: 75 } }], ['2 steps, moved right and down', { iso: { n: 120, x: 1, y: -1 }, top: { n: 75, x: 1, y: -1 } }],
    ['2 steps, moved left and up', { iso: { n: 120, x: -1, y: 1 }, top: { n: 75, x: -1, y: 1 } }], ['the closest, moved', { iso: { n: 40, x: 0.6, y: -0.4 }, top: { n: 25, x: -0.5, y: 0.75 } }]], R = {};
  for (const [what, vz] of CASES) {
    const C = R[what] = cutViews(SM, vz);
    for (const q of C) {
      const w = vz[q.name === 'ISOMETRIC' ? 'iso' : 'top'], B = q.vz.box, at = q.vz.at, e = 1e-6; assert.ok(q.vz.over && !q.vz.fill && q.N === w.n && q.vz.want === w.n, `${what}, ${q.name}: 1:${q.N} past Fill`); clean(q, what); tidIn(q, what);
      assert.ok(at[0] <= B[0] + e && at[2] >= B[2] - e, `${what}, ${q.name}: wider than its room, and the room full of it across (${at} over ${B})`);
      if (at[3] - at[1] > B[3] - B[1]) assert.ok(at[1] <= B[1] + e && at[3] >= B[3] - e, `${what}, ${q.name}: the room full of it up and down`);
      if (what !== 'the closest, moved') assert.equal(q.tid[0][1], hF[q.name], `${what}, ${q.name}: the site label at its size, as at Fill`); else assert.ok(q.tid[0][1] <= hF[q.name] && q.tid[0][1] > 0);
    }
  }
  for (const n of ['ISOMETRIC', 'TOP VIEW']) { const a = V(R['2 steps, moved right and down'], n).vz, b = V(R['2 steps, moved left and up'], n).vz; assert.ok(a.at[0] > b.at[0] && a.at[1] < b.at[1], `${n}: moved, another part shows`); assert.ok(Math.abs(a.at[0] - a.box[0]) < 1e-6 && Math.abs(b.at[2] - b.box[2]) < 1e-6, `${n}: at the corners its edge on the room's`); }
  /* A+ on the site label: past Fill it keeps that size */
  const K = cutViews(SM, { iso: { n: 120 }, top: { n: 75 } }, null, { tid: { k: 1.3 } });
  for (const q of K) { tidIn(q, 'A+'); clean(q, 'A+'); assert.ok(Math.abs(q.tid[0][1] / hF[q.name] - 1.3) < 0.02, `A+, ${q.name}: the site label 1.3 times as large (${q.tid[0][1]} mm)`); }
  /* the name of an item wholly cut off is left out; of one in view, kept (the top view at 1:50: moved left, the genset is cut off and the hand hole shows; moved right, the other way round) */
  for (const [x, gone, kept] of [[-1, ['gen', 'GENSET'], ['hh', 'HH']], [1, ['hh', 'HH'], ['gen', 'GENSET']]]) {
    const q = V(cutViews(SM, { top: { n: 50, x } }), 'TOP VIEW'), st = (t) => q.els.find((el) => el[0] === t)[1];
    assert.deepEqual([st(gone[0]), q.tx.includes(gone[1]), st(kept[0]), q.tx.includes(kept[1])], ['out', false, 'in', true], `1:50 moved ${x < 0 ? 'left' : 'right'}: ${gone[1]} cut off and left out, ${kept[1]} shown and named`); clean(q, '1:50'); tidIn(q, '1:50');
    assert.ok(V(F, 'TOP VIEW').tx.includes(gone[1]), `${gone[1]} is named at Fill`);
  }
  /* the part details: in the column on the left, inside the frame and clear of the room the view is cut to */
  const PD = { riser: true, exit: true }, DQ = V(cutViews(SM, { iso: { n: 110 } }, PD), 'ISOMETRIC');
  assert.ok(DQ.vz.over && DQ.N === 110, 'past Fill with the details'); assert.deepEqual(DQ.det, ['RISER_PIPE_DETAIL', 'RISER_POLE_DETAIL']); clean(DQ, 'the details'); tidIn(DQ, 'the details');
  assert.ok(DQ.detX[0] >= DQ.frame[0] && DQ.detX[1] <= DQ.vz.box[0], `the details ${DQ.detX} inside the frame (${DQ.frame[0]}) and left of the view's room (${DQ.vz.box[0]})`);
  /* the DXF and the PDF at the scale past Fill */
  E.ARG = { vz: { iso: { n: 120, x: 0.5 }, top: { n: 75, y: -0.5 } } };
  const dxf = run('(() => { const X = JSON.parse(JSON.stringify(SK)); X.site.vz = ARG.vz; return sheetsDXF(buildSheets(X, {}), { dims: {} }); })()', SM);
  assert.ok(dxf.includes('\n1:120 ALONG AXES\r\n') && dxf.includes('\n1:75\r\n'), 'the DXF: 1:120 along axes and 1:75');
  const a = audit(dxf); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`);
  if (!spawnSync('pdftotext', ['-v']).error) {
    const pdf = await vm.runInContext('(() => { const X = JSON.parse(JSON.stringify(SK)); X.site.vz = ARG.vz; return toPDF(buildSheets(X, {}), {}, X); })()', E), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-vz2-')), f = path.join(dir, 'vz.pdf');
    fs.writeFileSync(f, Buffer.from(pdf)); const page = (n) => String(spawnSync('pdftotext', ['-f', String(n), '-l', String(n), f, '-']).stdout).replace(/\s+/g, ' ');
    assert.equal((page(4).match(/1:120 ALONG AXES/g) || []).length, 2, 'the PDF\'s isometric page: 1:120 along axes, twice'); assert.equal((page(5).match(/1:75(?!\d)/g) || []).length, 2, 'the PDF\'s top view page: 1:75, twice');
    for (const n of [4, 5]) assert.ok(LINES.every((t) => page(n).includes(t)), `the PDF's page ${n}: the site label`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  /* saved and opened again (the plan as JSON): the same setting, the same sheets */
  const vz = { iso: { n: 120, x: 1, y: -1 }, top: { n: 75, x: -1, y: 1 } }, P0 = JSON.parse(JSON.stringify(SM)); P0.site.vz = vz; const P1 = JSON.parse(JSON.stringify(P0));
  assert.deepEqual(P1.site.vz, vz); assert.equal(views(P1).json, views(SM, vz).json, 'saved and opened again: the same sheets');
});

/* (beta 7.41, stage 34) on the engine's sample site (made up). ng: a drawing's block names without the number each drawing made gets (GSEQ) */
const ng = (t) => String(t).replace(/("g":"[^"]*\|)\d+(?=")/g, '$1#');
test('(beta 7.41, item 113) a name highlighted (S.lab[key].hl): its fill, the label box, just before its text, over the lines and under the texts in the SVG, the PDF and the DXF (its true colour and nearest AutoCAD colour, before the texts); nothing else changes; none: as before', async () => {
  const SM = run('sampleSite()');
  const K = run('(() => { const i = buildIso(SK, { th: 0.5 }).labs.map((b) => b.key), t = buildTop(SK, { th: 0.5, labels: true }).labs.map((b) => b.key); return i.filter((k) => k !== \'tid\' && t.includes(k)); })()', SM);
  assert.ok(K.length >= 3, 'names on both views'); const key = K[0], H = JSON.parse(JSON.stringify(SM)); H.lab[key] = { hl: '#FFFF00' }; H.lab.tid = { hl: '#FFD1E8' };
  for (const [n, code] of [['isometric', 'buildIso(SK, { th: 0.5 })'], ['top view', 'buildTop(SK, { th: 0.5, labels: true })']]) {
    const A = run(`(() => { const r = ${code}; return { P: r.prims, L: r.labs }; })()`, SM), B = run(`(() => { const r = ${code}; return { P: r.prims, L: r.labs }; })()`, H);
    const F = B.P.map((p, i) => [p, i]).filter(([p]) => p.hl);
    assert.deepEqual(F.map(([p]) => p.hl).sort(), ['#FFD1E8', '#FFFF00'], `${n}: one fill for each name highlighted (the site label's too)`);
    for (const [p, i] of F) { const k = p.hl === '#FFFF00' ? key : 'tid', b = B.L.find((q) => q.key === k); assert.equal(p.k, 'fl'); assert.deepEqual(p.pts, b.poly, `${n}: the fill is the label box of ${k}`); assert.equal(B.P[i + 1].k, 'tx', `${n}: just before its text`); }
    assert.equal(ng(JSON.stringify(B.P.filter((p) => !p.hl))), ng(JSON.stringify(A.P)), `${n}: nothing else changes`);
    const svg = run('svgPrims(SK)', B.P), at = svg.indexOf('class="hlf"');
    assert.ok(at > svg.lastIndexOf('class="L-') && at > svg.lastIndexOf('class="F-') && at < svg.indexOf('<text'), `${n}: the SVG draws it over the lines, under the texts`);
  }
  /* the sheets, the DXF (both kinds) and the PDF */
  E.ARG = H; const S1 = run('buildSheets(ARG, { details: false, photos: false })', SM), pg = (nm) => S1.find((q) => q.name === nm);
  assert.deepEqual(pg('ISOMETRIC').prims.filter((p) => p.hl).map((p) => p.hl).sort(), ['#FFD1E8', '#FFFF00']); assert.deepEqual(pg('TOP VIEW').prims.filter((p) => p.hl).map((p) => p.hl).sort(), ['#FFD1E8', '#FFFF00']);
  const dx = run('sheetsDXF(buildSheets(ARG, { details: false, photos: false }), { dims: {} })', SM).split('\r\n'), at = dx.findIndex((v, i) => v.trim() === '420' && dx[i + 1].trim() === String(0xFFFF00));
  assert.ok(at > 0 && dx[at - 2].trim() === '62' && dx[at - 1].trim() === '2', 'DXF: the SOLID in its true colour (420) and AutoCAD\'s yellow (62 2)');
  const ent = dx.indexOf('ENTITIES'), solid = dx.lastIndexOf('SOLID', at), firstTx = dx.indexOf('TEXT', ent);
  assert.ok(solid > ent && dx.slice(solid, at).every((v) => v !== 'TEXT'), 'a SOLID'); assert.ok(dx.indexOf('TEXT', at) > at && firstTx > 0, 'texts after it');
  const r12 = run('sheetsDXF(buildSheets(ARG, { details: false, photos: false }), { old: true })', SM); assert.match(r12, /\r\n {2}0\r\nSOLID\r\n {2}8\r\n[^\r]+\r\n 62\r\n2\r\n/, 'the older DXF: the SOLID in yellow (62 2)');
  const a = audit(dx.join('\r\n')); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`);
  const pb = Buffer.from(await vm.runInContext('toPDF(buildSheets(ARG, { details: false, photos: false }), {}, ARG)', E)), pl = pb.toString('latin1'), pdf = [];      /* (its page contents, inflated) */
  for (const m of pl.matchAll(/stream\r?\n/g)) { const i = m.index + m[0].length, j = pl.indexOf('endstream', i); try { pdf.push(require('node:zlib').inflateSync(pb.subarray(i, j)).toString('latin1')); } catch (e) { pdf.push(pl.slice(i, j)); } }
  const page = pdf.find((t) => /\b1 1 0 rg\b/.test(t)) || '';
  assert.ok(page, 'the PDF fills yellow'); assert.ok(/1 0\.8196\d* 0\.9098\d* rg/.test(page), 'and pink');
  assert.ok(page.lastIndexOf(' S\n') < page.indexOf('1 1 0 rg') && page.indexOf('1 1 0 rg') < page.indexOf('BT'), 'the PDF: after the lines, before the texts');
  /* none, or not a colour: nothing drawn; saved and opened again: the same */
  const N = JSON.parse(JSON.stringify(SM)); N.lab[key] = { hl: 'yellow' }; E.ARG = N; assert.equal(ng(run('JSON.stringify(buildSheets(ARG, { details: false, photos: false }))', SM)), ng(run('JSON.stringify(buildSheets(SK, { details: false, photos: false }))', SM)), 'not a colour: as before');
  E.ARG = JSON.parse(JSON.stringify(H)); assert.equal(ng(run('JSON.stringify(buildSheets(ARG, { details: false, photos: false }))', SM)), ng(JSON.stringify(S1)), 'saved and opened again');
});
test('(beta 7.41, item 114) the sheets: a name of the isometric or the top view moved there is kept as the views\' own offset from its item (the sheet\'s mm over its scale); any other text kept by its sheet: moved, retyped, sized, highlighted, left out; the DXF and the PDF follow; none: as before', async () => {
  const SM = run('sampleSite()'), LS = (sk) => run('buildSheets(SK, { details: false, photos: false }).filter((s) => s.labs).map((s) => ({ name: s.name, labs: s.labs }))', sk);
  const L0 = LS(SM); assert.deepEqual(L0.map((q) => q.name), ['ISOMETRIC', 'TOP VIEW']);
  /* a name moved by d mm on each view's sheet: its offset from its item (the view's units) is off + d / s; the editor's views keep the same offset */
  const M = JSON.parse(JSON.stringify(SM)), want = {};
  for (const q of L0) { const b = q.labs.find((x) => x.key !== 'tid' && !(q.name === 'TOP VIEW' && want[x.key])), d = q.name === 'ISOMETRIC' ? [6, -4] : [-5, 3]; M.lab[b.key] = Object.assign(M.lab[b.key] || {}, { [b.v]: [b.off[0] + d[0] / b.s, b.off[1] + d[1] / b.s] }); want[b.key] = { q: q.name, v: b.v, d, c: b.c, ap: b.ap }; }
  const L1 = LS(M);
  for (const [k, w] of Object.entries(want)) {
    const b = L1.find((q) => q.name === w.q).labs.find((x) => x.key === k), mv = [(b.c[0] - b.ap[0]) - (w.c[0] - w.ap[0]), (b.c[1] - b.ap[1]) - (w.c[1] - w.ap[1])];
    assert.ok(Math.abs(mv[0] - w.d[0]) < 1e-6 && Math.abs(mv[1] - w.d[1]) < 1e-6, `${w.q}: ${k} moved ${mv} mm from its item, as asked ${w.d}`);
    const ed = run(`(() => { const r = ${w.v === 'p' ? 'buildTop(SK, { th: 0.3, labels: true })' : 'buildIso(SK, { th: 0.3 })'}, b = r.labs.find((x) => x.key === ${JSON.stringify(k)}); return [b.c[0] - b.ap[0], b.c[1] - b.ap[1]]; })()`, M);
    assert.ok(Math.abs(ed[0] - M.lab[k][w.v][0]) < 1e-9 && Math.abs(ed[1] - M.lab[k][w.v][1]) < 1e-9, `${w.q}: the editor's view keeps ${k} at the same offset`);
  }
  /* any other text: by its sheet, its text and which one of that text it is ((beta 7.57, CEF sheet texts) a text of the title block and the view's title by what
     it is: its role; the ids of before are changed once when a plan is opened: tests/regression/cef-title-block-edits.test.cjs) */
  const T = run('buildSheets(SK, { details: false, photos: false }).map((s) => ({ name: s.name, t: s.prims.filter((p) => p.k === \'tx\' && p.tid).map((p) => [p.tid, p.s, p.p, p.h, p.rk || \'\']) }))', SM);
  for (const s of T) assert.equal(new Set(s.t.map((q) => q[0])).size, s.t.length, `${s.name}: each text its own id`);
  const iso = T.find((s) => s.name === 'ISOMETRIC').t, ttl = iso.find((q) => q[4] === 'f:SHEET_TITLE' && q[1] === 'ISOMETRIC DETAIL'), tb = iso.find((q) => q[4] === 'v:TITLE' && q[1] === 'ISOMETRIC DETAIL'), lg = T.find((s) => s.name === 'LEGEND').t.find((q) => /^1\. ALL DIMENSIONS/.test(q[1]));
  assert.ok(ttl && tb && lg, 'the view\'s title, the title block\'s, a note of the legend');
  const X = JSON.parse(JSON.stringify(SM)); X.site.stx = { [ttl[0]]: { d: [5, 2], t: 'sample iso title', k: 1.2, hl: '#CDE8FF' }, [tb[0]]: { off: 1 }, [lg[0]]: { d: [0, -3] }, 'ISOMETRIC|NOT ON THE SHEET|1': { t: 'X' }, bad: 3 };
  E.ARG = X; const S2 = run('buildSheets(ARG, { details: false, photos: false })', SM), P = S2.find((q) => q.name === 'ISOMETRIC').prims, i = P.findIndex((p) => p.k === 'tx' && p.s === 'SAMPLE ISO TITLE');
  assert.ok(i > 0, 'retyped (as the sheets write: capitals)'); assert.deepEqual(P[i].p, [ttl[2][0] + 5, ttl[2][1] + 2], 'moved 5 mm right and 2 mm up'); assert.ok(Math.abs(P[i].h - ttl[3] * 1.2) < 1e-9, '120 %');
  assert.equal(P[i - 1].hl, '#CDE8FF', 'its highlight just before it'); assert.equal(P.filter((p) => p.k === 'tx' && p.s === 'ISOMETRIC DETAIL').length, 0, 'the title block\'s one left out');
  assert.deepEqual(S2.find((q) => q.name === 'LEGEND').prims.find((p) => p.k === 'tx' && p.s === lg[1]).p, [lg[2][0], lg[2][1] - 3], 'a note of the legend moved down 3 mm');
  const dxf = run('sheetsDXF(buildSheets(ARG, { details: false, photos: false }), { dims: {} })', SM); assert.ok(dxf.includes('\nSAMPLE ISO TITLE\r\n'), 'the DXF writes it');
  const a = audit(dxf); if (a != null) assert.match(a, /^0 0 \d+/, `ezdxf: ${a}`);
  if (!spawnSync('pdftotext', ['-v']).error) { const pdf = await vm.runInContext('toPDF(buildSheets(ARG, { details: false, photos: false }), {}, ARG)', E), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-stx-')), f = path.join(dir, 's.pdf'); fs.writeFileSync(f, Buffer.from(pdf));
    assert.match(String(spawnSync('pdftotext', ['-f', '4', '-l', '4', f, '-']).stdout), /SAMPLE ISO TITLE/, 'the PDF writes it'); fs.rmSync(dir, { recursive: true, force: true }); }
  /* none: the sheets as before; saved and opened again: the same */
  E.ARG = JSON.parse(JSON.stringify(SM)); assert.equal(ng(run('JSON.stringify(buildSheets(ARG, {}))', SM)), ng(run('JSON.stringify(buildSheets(SK, {}))', SM)), 'none: as before');
  E.ARG = JSON.parse(JSON.stringify(X)); assert.equal(ng(run('JSON.stringify(buildSheets(ARG, { details: false, photos: false }))', SM)), ng(JSON.stringify(S2)), 'saved and opened again');
});
test('(stage 35, item 119) no red lines under the sheets\' CEF table and FOC UG table (how each UG length is made up, the AE fiber counted in the As-Plan, the trench depth); the rows as before, the trench row with its depth; old texts kept for those lines: no error', async () => {
  const NOTE = /UG FOC = |UP AND DOWN|SPAN LENGTH ALLOWANCE|COUNTED IN THE AS-PLAN|^TRENCH CONDUIT: /;
  /* one cable (the trench in a cabin plan, the sample); three cables on the sample (the rows lower, the lines once fitted under them) */
  const many = (S) => { const c = (o) => JSON.parse(JSON.stringify(o)); S.more = [2, 3].map((i) => { const a = c(S.route.ae); a.pts = a.pts.map((p, k) => (k ? p : { x: p.x, y: p.y + (i - 1) * 2.5, loop: p.loop })); return { id: 'c' + i, ae: a, ug: c(S.route.ug), note: '' }; }); return S; };
  for (const [nm, S] of [['cabin1', mk('cabin1')], ['named', mk('named')], ['three cables', many(mk('named'))]]) {
    E.ARG = S; const SH = run('buildSheets(ARG, { details: false, photos: false })', S), tx = (n) => SH.find((q) => q.name === n).prims.filter((p) => p.k === 'tx').map((p) => p.s);
    for (const q of SH) assert.deepEqual(q.prims.filter((p) => p.k === 'tx' && NOTE.test(p.s)).map((p) => p.s), [], `${nm}, ${q.name}: none of those lines`);
    const T = run('cefTable(ARG)', S), iso = tx('ISOMETRIC');
    for (const r of T) for (const c of r.filter(Boolean)) assert.ok(iso.includes(c), `${nm}: the CEF table writes ${c}`);
    if (S.runs.some((r) => r.kind === 'trench')) assert.ok(iso.includes('OPEN TRENCH CONDUIT (1.5m DEEP)'), `${nm}: the trench row with its depth`);
    const U = run('(() => { const rg = routeGeom(ARG); return rg.parts.filter((p) => p.sum.ugt > 0.05).map((p) => f1(p.sum.ugt) + \'m\'); })()', S), top = tx('TOP VIEW');
    assert.ok(U.length && U.every((v) => top.includes(v)), `${nm}: the FOC UG table's lengths ${U}`);
    if (/three/.test(nm)) assert.equal(U.length, 3, 'three rows');
    const dxf = run('sheetsDXF(buildSheets(ARG, { details: false, photos: false }), { dims: {} })', S); assert.ok(!/UG FOC = |UP AND DOWN|COUNTED IN THE AS-PLAN|\nTRENCH CONDUIT: /.test(dxf), `${nm}: nor in the DXF`);
    if (!spawnSync('pdftotext', ['-v']).error) { const pdf = await vm.runInContext('toPDF(buildSheets(ARG, { details: false, photos: false }), {}, ARG)', E), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-119-')), f = path.join(dir, 's.pdf'); fs.writeFileSync(f, Buffer.from(pdf));
      const t = String(spawnSync('pdftotext', [f, '-']).stdout); fs.rmSync(dir, { recursive: true, force: true });
      assert.ok(!/UG FOC = |UP AND DOWN|COUNTED IN THE AS-PLAN|TRENCH CONDUIT: /.test(t), `${nm}: nor in the PDF`); assert.match(t, /PROPOSED/, `${nm}: the PDF read`); }
    /* a plan saved before, with texts of those lines moved, retyped, highlighted or left out on the sheets: opens, the sheets as without them */
    const O = JSON.parse(JSON.stringify(S)); O.site.stx = { 'ISOMETRIC|TRENCH CONDUIT: 1.5 m DEEP|1': { d: [3, 2], t: 'DEPTH' }, 'ISOMETRIC|UG FOC = 20.0 m RUN + 7.0 m UP AND DOWN|1': { hl: '#FFFF00', k: 1.2 }, 'TOP VIEW|FOC AE: COUNTED IN THE AS-PLAN, NOT IN THIS TABLE.|1': { off: 1 } };
    E.ARG = O; assert.equal(ng(run('JSON.stringify(buildSheets(ARG, { details: false, photos: false }))', S)), ng(JSON.stringify(SH)), `${nm}: an old plan with texts kept for those lines: the same sheets`);
  }
});
/* (stage 36, item 134) the owner, on the red CHECK: UG LEG n CROSSES ... lines: "warnings must not be included to the print". A made-up plan whose UG leg runs
   through a fuel tank: the editor's warning is kept (routeGeom's warn: the Route tab, the button of what to check, Check and export), and no sheet writes it:
   the legend and the top view (under its FOC UG table) as the app draws them, the DXF (with its layout tabs, and of the older kind), the PDF. */
test('(stage 36, item 134) a UG leg through something on the site: the warning kept for the editor, on no sheet, in neither DXF nor the PDF', async () => {
  const S = run('(() => { const S = JSON.parse(JSON.stringify(SK)); S.els.push(newEl(\'tank\', 2.0, 9.1)); return S; })()', mk('named')), CK = /CHECK:|CROSSES/;
  assert.deepEqual(run('routeGeom(SK).warn.map((w) => [w.leg, w.names])', S), [[0, ['Fuel tank']]], 'the UG leg through the tank: the editor\'s warning');
  E.ARG = S; const SH = run('buildSheets(ARG, {})', S);
  for (const q of SH) assert.deepEqual(q.prims.filter((p) => p.k === 'tx' && CK.test(p.s)).map((p) => p.s), [], `${q.name}: no CHECK line`);
  const top = SH.find((q) => q.name === 'TOP VIEW').prims.filter((p) => p.k === 'tx').map((p) => p.s), U = run('routeGeom(ARG).parts.filter((p) => p.sum.ugt > 0.05).map((p) => f1(p.sum.ugt) + \'m\')', S);
  assert.ok(U.length && U.every((v) => top.includes(v)), `the FOC UG table as before: ${U}`);
  for (const [nm, o] of [['the DXF', '{ dims: {} }'], ['the older DXF', '{ old: true }']]) assert.ok(!CK.test(run(`sheetsDXF(buildSheets(ARG, {}), ${o})`, S)), `${nm}: no CHECK line`);
  if (!spawnSync('pdftotext', ['-v']).error) { const pdf = await vm.runInContext('toPDF(buildSheets(ARG, { details: false, photos: false }), {}, ARG)', E), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cef-134-')), f = path.join(dir, 's.pdf'); fs.writeFileSync(f, Buffer.from(pdf));
    const t = String(spawnSync('pdftotext', [f, '-']).stdout); fs.rmSync(dir, { recursive: true, force: true });
    assert.ok(!CK.test(t), 'the PDF: no CHECK line'); assert.match(t, /FUEL TANK/, 'the PDF read (the tank named)'); }
});
/* (stage 35, item 118) the owner: "some labels has duplicates and these duplicates cannot be selected.. check and rectify". On made-up plans: the sample, and
   the sample with two more cables along the same way (each cable its own closure, loop, riser pipe and U-guard, the same words as the first's). */
test('(stage 35, item 118) each name drawn once, and every name a view writes can be picked: one put at the edge of the drawing is a name (picked, hidden, highlighted, moved); a length on a piece cables share written once; on the sheets too', () => {
  const c = (o) => JSON.parse(JSON.stringify(o)), inPoly = vm.runInContext('inPoly', E);
  const three = (n) => { const S = run('(() => { const S = sampleSite(); S.sample = false; Object.assign(S.site, { name: \'DEMO SITE\', id: \'DEMO-0001\' }); return S; })()'); S.more = Array.from({ length: (n || 3) - 1 }, (x, j) => j + 2).map((i) => { const a = c(S.route.ae); a.pts = a.pts.map((p, k) => (k ? p : { x: p.x, y: p.y + (i - 1) * 2.5, loop: p.loop })); return { id: 'c' + i, ae: a, ug: c(S.route.ug), note: '' }; }); return S; };
  const VIEW = { iso: 'buildIso(SK, { th: 0.25, labels: true, screen: 1, box: [40, 30] })', top: 'buildTop(SK, { th: 0.3, labels: true, dims: true, north: true, photos: true, inside: true })' };
  const got = (sk, n) => run(`(() => { const r = ${VIEW[n]}; return { T: r.prims.filter((p) => p.k === 'tx' && String(p.s).trim()).map((p) => ({ s: p.s, p: p.p, lay: p.lay })), L: r.labs, P: r.prims, v: r.sc ? 'i' + r.sc.k : 'p' }; })()`, sk);
  const named = (t) => t.lay !== 'dm' && t.lay !== 'ph' && t.s !== 'N';      /* (not the overall dimensions, the photos' numbers, the north arrow) */
  const check = (nm, n, R) => {
    assert.equal(new Set(R.L.map((b) => b.key)).size, R.L.length, `${nm}, ${n}: each name kept once`);
    const T = R.T.filter(named), lost = T.filter((t) => !R.L.some((b) => inPoly(t.p, b.poly)));
    assert.deepEqual(lost.map((t) => t.s), [], `${nm}, ${n}: every name written can be picked`);
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) assert.ok(T[i].s !== T[j].s || Math.hypot(T[i].p[0] - T[j].p[0], T[i].p[1] - T[j].p[1]) > 0.01, `${nm}, ${n}: ${T[i].s} written twice at one place`);
    const LN = R.L.filter((b) => /^len/.test(b.key)); for (let i = 0; i < LN.length; i++) for (let j = i + 1; j < LN.length; j++) assert.ok(Math.hypot(LN[i].ap[0] - LN[j].ap[0], LN[i].ap[1] - LN[j].ap[1]) > 0.05, `${nm}, ${n}: one length on a piece (${LN[i].key}, ${LN[j].key})`);
  };
  const S3 = three(), R = {};
  for (const [nm, S] of [['the sample', run('sampleSite()')], ['three cables', S3]]) for (const n of ['iso', 'top']) { R[nm + n] = got(S, n); check(nm, n, R[nm + n]); }
  /* the three cables: names at the edge of the isometric, kept as names */
  const I = R['three cablesiso'], ed = I.L.filter((b) => b.edge); assert.ok(ed.length >= 3, 'names at the edge of the isometric');
  const T3 = I.T.filter((t) => t.s === 'PROPOSED CLOSURE'); assert.equal(T3.length, 3, 'a closure for each cable'); assert.ok(T3.every((t) => I.L.some((b) => inPoly(t.p, b.poly))), 'each one picked as its own name');
  const k = ed[0].key, txt = I.T.filter((t) => inPoly(t.p, ed[0].poly)).map((t) => t.s);
  { const H = c(S3); H.lab[k] = { off: 1 }; const r = got(H, 'iso'); assert.ok(!r.L.some((b) => b.key === k), 'hidden: no name'); assert.ok(r.T.filter((t) => txt.includes(t.s)).length < I.T.filter((t) => txt.includes(t.s)).length, 'hidden: its text gone'); }
  { const H = c(S3); H.lab[k] = { hl: '#FFFF00' }; const r = got(H, 'iso'), i = r.P.findIndex((p) => p.hl), b = r.L.find((q) => q.key === k);
    assert.ok(i >= 0 && r.P[i + 1].k === 'tx', 'highlighted: a fill just before its text'); assert.deepEqual(r.P[i].pts, b.poly, 'the fill is the name\'s box'); }
  { const H = c(S3), b = ed[0], off = [b.c[0] - b.ap[0] + 1.5, b.c[1] - b.ap[1] - 1]; H.lab[k] = { [I.v]: off }; const r = got(H, 'iso'), q = r.L.find((x) => x.key === k);
    assert.ok(q && !q.edge && Math.abs(q.c[0] - q.ap[0] - off[0]) < 1e-6 && Math.abs(q.c[1] - q.ap[1] - off[1]) < 1e-6, 'moved: written where it was put'); }
  /* a length the cables share: hidden, none of the other cables' copies shows instead */
  { const ln = I.L.find((b) => /^len/.test(b.key)), H = c(S3); H.lab[ln.key] = { off: 1 }; const r = got(H, 'iso'); assert.ok(!r.L.some((b) => /^len/.test(b.key) && Math.hypot(b.ap[0] - ln.ap[0], b.ap[1] - ln.ap[1]) < 0.05), 'a shared length hidden: gone'); }
  /* the sheets (five cables: names at the edge of the isometric sheet too): every text of the isometric and the top view sheet can be picked, a name as a name (each once), any other as a text of the sheet */
  const S5 = three(5); E.ARG = S5; const SH = run('buildSheets(ARG, { details: false, photos: false }).filter((s) => s.labs).map((s) => ({ name: s.name, L: s.labs, T: s.prims.filter((p) => p.k === \'tx\' && String(p.s).trim()).map((p) => ({ s: p.s, p: p.p, tid: p.tid || null })) }))', S5);
  for (const s of SH) {
    assert.equal(new Set(s.L.map((b) => b.key)).size, s.L.length, `${s.name}: each name once`);
    assert.deepEqual(s.T.filter((t) => !t.tid && !s.L.some((b) => inPoly(t.p, b.poly))).map((t) => t.s), [], `${s.name}: every text can be picked`);
    assert.deepEqual(s.T.filter((t) => t.tid && s.L.some((b) => inPoly(t.p, b.poly))).map((t) => t.s), [], `${s.name}: a name is not a text of the sheet too`);
  }
  assert.ok(SH.find((s) => s.name === 'ISOMETRIC').L.filter((b) => b.edge).length >= 3, 'the isometric sheet: its names at the edge are names');
});
