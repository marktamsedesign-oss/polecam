/* (beta 7.24, houses and reference) The owner (beta 7.22): "is it possible that using the road packs on the app, we can also draw boxes for the houses?
   optional (this is for the FTTH build). also add a way wherein portions of kmz reference (pin, polygon, lines be selectable as needed to be part if the
   plan)." Run: node --test tests/houses-reference.test.cjs (or python3 tests/run_all.py --only houses-reference.test).
   - the road pack maker (tools/osm-pack/make_road_packs.py) on a made-up OpenStreetMap extract (tests/fixtures/mkosm.py): its packs hold the houses
     (header v 2, hcell, htiles; each house's outer ring in the tile of its middle, its hole left out, a round one simplified; one out of the region in
     no pack); the roads and places as before; --no-houses: a pack as before (v 1, no htiles) with the same roads; the app's readers (core.js:
     housePackTiles, housesFromPack) read them; an older pack (v 1, tests/regression/v235) still reads, with no houses;
   - OpenStreetMap online (Overpass): the houses of an answer (ways and multipolygons tagged building, the closing point left out), the query;
   - the plan (dxftpl.js build): job.houses drawn first (under the roads), thin closed outlines on the kit's layer PLAN HOUSE (added with the kit's look:
     grey, Continuous, 0.09 mm; a template's own PLAN HOUSE taken as it is), only on the plan's sheets and 60 m round them: the sheets do not grow; not on
     the key map; job.refs: picked pins (a map pin in their colour, or their icon's picture), lines and areas (cut to the sheets; an area's holes) on
     PLAN REFERENCE with their names in capitals, what is not on a sheet counted; (beta 7.24, H4) a line whose bends are all off the sheets but which
     crosses one, and an area round the whole plan, drawn and named; the kit lists both layers and the text style PLAN REFERENCE (withKit adds them, the STYLE KEY shows them);
   - neither houses nor reference: the plans as beta 7.22 made them, byte for byte (their SHA-256).
   - (beta 7.26, grid and reference items) the owner (on beta 7.25): "Allow the Placement of the ff to be editable and just like any other elements of the
     drawing. ... 2. kmz reference added to the plan. for example a polygon or area is added, allow the user to change color, change polygon width increase or
     decrease and same with text edit under darwing." Each picked pin, line and area an item of the Drawing's (refpin: / refline: / refarea:<its key>), its name
     another (reftx:<key>, its part): a pin sized and coloured (its white dot kept; an icon's picture sized only), a line's or area's colour and weight, a name
     moved, sized, coloured, turned, its text edited, each hidden; only its own entities change; Automatic Off draws each at once as the plan made with it
     (dxfpdf.js planEdit); picked and never edited: the plans as beta 7.25 made them (their SHA-256).
   Every name, number and place is made up. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..', 'app'), FX = path.join(__dirname, 'fixtures');
const C = require(path.join(root, 'core.js')), T = require(path.join(root, 'dxftpl.js')), G = require(path.join(root, 'modules', 'synth', 'dxfsynth.js'));
const seedOf = (f) => fs.readFileSync(path.join(FX, f), 'utf8');
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const g = (r, c, d) => { const p = r.find((q, i) => i > 0 && q[0] === c); return p ? p[1] : d; };
const typ = (r) => r[0][1];

/** a road pack file read as the app reads it: { h: its header, chunk([off, len]) → the decoded JSON } */
function readPack(file) {
  const b = fs.readFileSync(file); assert.equal(b.slice(0, 8).toString(), C.RP_MAGIC);
  const n = b.readUInt32LE(8), h = JSON.parse(b.slice(12, 12 + n).toString('utf8')), base = 12 + n;
  return { h, chunk: ([o, l]) => JSON.parse(zlib.gunzipSync(b.slice(base + o, base + o + l)).toString('utf8')) };
}
function run(cmd, args) { const r = spawnSync(cmd, args, { encoding: 'utf8' }); assert.equal(r.status, 0, `${cmd} ${args.join(' ')}: ${r.stdout}${r.stderr}`); return r.stdout; }

test('the road pack maker packs the houses; the app reads them; --no-houses and older packs as before', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'houses-')), src = path.join(tmp, 'osm'), out = path.join(tmp, 'packs'), out0 = path.join(tmp, 'packs0');
  run('python3', ['-I', path.join(FX, 'mkosm.py'), src]);
  const log = run('python3', ['-I', path.join(root, '..', 'tools', 'osm-pack', 'make_road_packs.py'), src, '--out', out, '--date', '2026-11-30']);
  assert.match(log, /3 roads, 1 landmarks, 1 provinces, 1 cities\/municipalities, 2 barangays, 19 houses/);
  run('python3', ['-I', path.join(root, '..', 'tools', 'osm-pack', 'make_road_packs.py'), src, '--out', out0, '--date', '2026-11-30', '--no-houses']);
  const fn = 'G-eSAA roads - Demo Region - 2026-11-30.roadpack', P = readPack(path.join(out, fn)), P0 = readPack(path.join(out0, fn));
  assert.equal(P.h.v, 2); assert.equal(P.h.hcell, 0.01); assert.equal(P.h.counts.houses, 19); assert.ok(Object.keys(P.h.htiles).length >= 2);
  assert.equal(P0.h.v, 1); assert.equal(P0.h.htiles, undefined); assert.equal(P0.h.counts.houses, undefined, 'without the houses: the header as before');
  // the roads and places: the same in both
  const bb = [7.09, 125.59, 7.12, 125.62], F = C.roadPackFeatures(C.roadPackTiles(P.h, bb).map(P.chunk), bb), F0 = C.roadPackFeatures(C.roadPackTiles(P0.h, bb).map(P0.chunk), bb);
  assert.deepEqual(F, F0); assert.deepEqual(F.roads.map((r) => r.name).sort(), ['Demo Bridge Road', 'Made-up Street', 'Sample Avenue']); assert.equal(F.pois.length, 1);
  assert.deepEqual(P.h.tiles, P0.h.tiles, 'the road tiles where they were: a phone before beta 7.24 reads the pack as before');
  // the houses as the app reads them
  const H = C.housesFromPack(C.housePackTiles(P.h, bb).map(P.chunk), bb);
  assert.equal(H.length, 19);
  const near = (a, b) => Math.abs(a[0] - b[0]) < 2e-6 && Math.abs(a[1] - b[1]) < 2e-6;
  const first = H.find((r) => near(r[0], [7.09984, 125.6005])); assert.ok(first, 'a house along the street'); assert.deepEqual(first.length, 4, 'its closing point left out');
  assert.ok(near(first[2], [7.09992, 125.6006]));
  const school = H.find((r) => r.some((q) => near(q, [7.1020, 125.6080]))); assert.equal(school.length, 4, 'the courtyard (a hole) left out');
  assert.equal(H.filter((r) => r.some((q) => near(q, [7.1021, 125.6081]))).length, 0);
  const tank = H.find((r) => r.length > 4); assert.ok(tank.length >= 8 && tank.length < 40, `a round one simplified (${tank.length} corners of 40)`);
  assert.ok(H.some((r) => r.some((q) => near(q, [7.1040, 125.6110]))), 'one drawn the other way round kept');
  assert.deepEqual(C.housesFromPack(C.housePackTiles(P.h, [7.0, 125.0, 7.01, 125.01]).map(P.chunk), [7.0, 125.0, 7.01, 125.01]), [], 'none far from them');
  // a small area: only the houses touching it (the tiles round it read too: a house is in the tile of its middle)
  const sb = [7.10008, 125.6005, 7.10010, 125.60052], Hs = C.housesFromPack(C.housePackTiles(P.h, sb).map(P.chunk), sb); assert.equal(Hs.length, 1);
  // two packs of the same houses (a project on two regions' border): each house once
  assert.equal(C.housesFromPack([...C.housePackTiles(P.h, bb).map(P.chunk), ...C.housePackTiles(P.h, bb).map(P.chunk)], bb).length, 19);
  // no houses in a pack without them, nor in the older pack of beta 7.17's tests
  assert.deepEqual(C.housePackTiles(P0.h, bb), []);
  const old = readPack(path.join(__dirname, 'regression', 'v235', 'synth', 'out', 'G-eSAA roads - Test Region - 2026-08-19.roadpack')), ob = [7.05, 125.55, 7.15, 125.65];
  assert.equal(old.h.v, 1); assert.deepEqual(C.housePackTiles(old.h, ob), []); assert.ok(C.roadPackFeatures(C.roadPackTiles(old.h, ob).map(old.chunk), ob).roads.length > 0, 'its roads read as before');
  // the work folder of a run before the houses (no 'houses' in its state): the packs made again, with the houses
  const st = path.join(out0, '_work', 'state.json'), S0 = JSON.parse(fs.readFileSync(st, 'utf8')); delete S0.houses; fs.writeFileSync(st, JSON.stringify(S0));
  run('python3', ['-I', path.join(root, '..', 'tools', 'osm-pack', 'make_road_packs.py'), src, '--out', out0, '--date', '2026-11-30']);
  assert.equal(readPack(path.join(out0, fn)).h.counts.houses, 19);
});

test('OpenStreetMap online: the houses of an Overpass answer, and the query', () => {
  const geom = (pts) => pts.map(([lat, lon]) => ({ lat, lon }));
  const js = { elements: [
    { type: 'way', id: 1, tags: { building: 'house' }, geometry: geom([[7.1, 125.6], [7.1, 125.6001], [7.1001, 125.6001], [7.1001, 125.6], [7.1, 125.6]]) },
    { type: 'way', id: 2, tags: { building: 'yes', name: 'DEMO STORE' }, center: { lat: 7.1, lon: 125.6 } }, // (a named building as a place: no outline)
    { type: 'way', id: 3, tags: { highway: 'residential', name: 'DEMO ST' }, geometry: geom([[7.1, 125.6], [7.11, 125.6]]) },
    { type: 'way', id: 4, tags: { building: 'no' }, geometry: geom([[7.1, 125.6], [7.1, 125.6001], [7.1001, 125.6001]]) },
    { type: 'relation', id: 5, tags: { building: 'yes', type: 'multipolygon' }, members: [{ type: 'way', role: 'outer', geometry: geom([[7.2, 125.6], [7.2, 125.6002], [7.2002, 125.6002], [7.2, 125.6]]) }, { type: 'way', role: 'inner', geometry: geom([[7.2001, 125.6001], [7.2001, 125.60015], [7.20015, 125.6001]]) }] },
  ] };
  const H = C.housesFromOverpass(js);
  assert.deepEqual(H, [[[7.1, 125.6], [7.1, 125.6001], [7.1001, 125.6001], [7.1001, 125.6]], [[7.2, 125.6], [7.2, 125.6002], [7.2002, 125.6002]]]);
  assert.equal(C.roadsFromOverpass(js).length, 1, 'the roads read as before');
  assert.equal(C.housesQuery([7.1, 125.6, 7.11, 125.61]), '[out:json][timeout:90];(way["building"](7.100000,125.600000,7.110000,125.610000);relation["building"]["type"="multipolygon"](7.100000,125.600000,7.110000,125.610000););out geom;');
});

const E0 = 787300, N0 = 786100;
/** made-up houses along the made-up plan's street (both sides) and its second leg, and one 5 km away */
function houses() {
  const H = [];
  for (let i = -3; i < 12; i++) for (const side of [-1, 1]) { const x = E0 + i * 18, y = side < 0 ? N0 - 22 : N0 + 9; H.push([[x, y], [x + 10, y], [x + 10, y + 8], [x, y + 8]]); }
  for (let k = 0; k < 10; k++) H.push([[E0 + 198, N0 + k * 30], [E0 + 210, N0 + k * 30], [E0 + 210, N0 + k * 30 + 9], [E0 + 198, N0 + k * 30 + 9]]);
  H.push([[E0 + 5000, N0], [E0 + 5010, N0], [E0 + 5010, N0 + 10]]);
  return H;
}
const REFS = [{ kind: 'pin', name: 'Demo FDT-01', pts: [[E0 + 100, N0 + 30]] }, { kind: 'line', name: 'Demo HLD route', pts: [[E0 - 2000, N0 + 60], [E0 + 3000, N0 + 60]] },
  { kind: 'area', name: 'Demo serving area', pts: [[E0 - 30, N0 - 40], [E0 + 230, N0 - 40], [E0 + 230, N0 + 120], [E0 - 30, N0 + 120]] }, { kind: 'pin', name: 'Demo far pin', pts: [[E0 + 9000, N0]] }];
/** a built plan read: its model space in order, its layer records, its sheets' viewports */
function read(built) {
  const d = new T.Doc(built.text), S = T.structure(d), TB = d.sec('TABLES').recs;
  const model = d.sec('ENTITIES').recs.filter((r) => g(r, 330) === S.modelH && String(g(r, 67, '0')).trim() !== '1');
  const layer = (nm) => TB.find((r) => typ(r) === 'LAYER' && g(r, 2) === nm);
  const vps = (name) => { const L = S.layouts.find((x) => x.name === name); return ['ENTITIES', 'BLOCKS'].flatMap((sec) => d.sec(sec).recs).filter((r) => typ(r) === 'VIEWPORT' && L && g(r, 330) === L.brh); }; // (a sheet's viewports: owned by its block record)
  return { d, S, model, layer, vps };
}

test('the plan: houses under everything, on PLAN HOUSE, only on the plan\'s sheets; picked reference items on PLAN REFERENCE with their names', () => {
  const seed = seedOf('plan-seed-made-up-square.dxf'), b0 = T.build(seed, G.madeUpJob()), b = T.build(seed, { ...G.madeUpJob(), houses: houses(), refs: REFS });
  const P = read(b), on = (nm) => P.model.filter((r) => g(r, 8) === nm);
  // the houses
  const HS = on('PLAN HOUSE'); assert.equal(HS.length, 40, 'the 40 houses along the plan, not the one 5 km away'); assert.deepEqual(b.report.houses, { drawn: 40, layer: 'PLAN HOUSE' });
  assert.ok(HS.every((r) => typ(r) === 'LWPOLYLINE' && (+g(r, 70) & 1) === 1 && g(r, 62) == null && g(r, 370) == null), 'closed outlines, BYLAYER');
  const L = P.layer('PLAN HOUSE'); assert.deepEqual([+g(L, 62), g(L, 6), +g(L, 370)], [8, 'Continuous', 9], 'thin grey, as the kit has it');
  const gridH = new Set(b.report.grid.ents), before = P.model.slice(0, P.model.indexOf(HS[0]));
  assert.ok(before.length > 0 && before.every((r) => gridH.has(g(r, 5))), 'under everything of the plan: drawn first, after the sheets\' grid (their frames and names)');
  assert.deepEqual(b.report.sheets, b0.report.sheets, 'the sheets do not grow for houses'); assert.deepEqual(b.report.grid.geo, b0.report.grid.geo);
  const H = g(P.layer('PLAN HOUSE'), 5), fz = (vp) => vp.filter((p) => p[0] === 331 || p[0] === 341).map((p) => p[1]);
  assert.ok(P.vps('KEYMAP').some((vp) => fz(vp).includes(H)), 'not on the key map'); assert.ok(P.vps('GEO').length && P.vps('GEO').every((vp) => !fz(vp).includes(H)), 'on the GEO sheet');
  assert.ok(P.vps('KEYMAP').every((vp) => !fz(vp).includes(g(P.layer('PLAN REFERENCE'), 5))), 'the reference on the key map too');
  // the reference's picks
  const RF = on('PLAN REFERENCE');
  assert.deepEqual(RF.map(typ).sort(), ['INSERT', 'LWPOLYLINE', 'LWPOLYLINE', 'TEXT', 'TEXT', 'TEXT']); // ((beta 7.24, H4) the pin: a map pin, the reference's purple)
  assert.equal(g(RF.find((r) => typ(r) === 'INSERT'), 2), 'G-ESAA REF PIN 7048E8');
  assert.deepEqual(RF.filter((r) => typ(r) === 'TEXT').map((r) => g(r, 1)).sort(), ['DEMO FDT-01', 'DEMO HLD ROUTE', 'DEMO SERVING AREA'], 'their names, in capitals');
  assert.deepEqual(b.report.refs, { pins: 1, lines: 1, areas: 1, outside: 1, names: 3, layer: 'PLAN REFERENCE' }, 'the pin far away: not on a sheet, counted');
  const LR = P.layer('PLAN REFERENCE'); assert.deepEqual([+g(LR, 62), g(LR, 6), +g(LR, 370)], [190, 'Continuous', 18]);
  const area = RF.find((r) => typ(r) === 'LWPOLYLINE' && (+g(r, 70) & 1) === 1); assert.ok(area, 'the area closed');
  const line = RF.find((r) => typ(r) === 'LWPOLYLINE' && !(+g(r, 70) & 1)), xs = line.filter((p) => p[0] === 10).map((p) => +p[1]);
  const cells = b.report.sheets.length && b.report.grid, x0 = Math.min(...b.report.grid.sheets.map((q) => q.box[0])), x1 = Math.max(...b.report.grid.sheets.map((q) => q.box[2]));
  assert.ok(cells && Math.abs(Math.min(...xs) - (x0 - 60)) < 1e-6 && Math.abs(Math.max(...xs) - (x1 + 60)) < 1e-6, `the line cut to the plan's sheets and 60 m round them (${Math.min(...xs)}…${Math.max(...xs)}; ${x0}…${x1})`);
  // the same plan, picks only: no house layer
  const b2 = T.build(seed, { ...G.madeUpJob(), refs: REFS.slice(0, 1) }); assert.equal(b2.report.houses, undefined); assert.ok(!read(b2).layer('PLAN HOUSE'));
});

test('(H4) the reference on the plan: a pin with its icon\'s picture or a map pin in its colour (tip on its place), a line crossing a sheet with its bends off it, an area round the plan, an area\'s holes', () => {
  const seed = seedOf('plan-seed-made-up-square.dxf'), b0 = T.build(seed, G.madeUpJob());
  const refs = [{ kind: 'pin', name: 'Demo FDT-01', col: '#ff0000', pts: [[E0 + 100, N0 + 30]] }, { kind: 'pin', name: 'Demo icon pin', icon: { file: 'REF_ICON_1.png', px: 64, py: 48 }, pts: [[E0 + 60, N0 + 90]] },
    { kind: 'pin', name: 'Demo pin', pts: [[E0 + 150, N0 + 150]] }, { kind: 'pin', name: 'Demo far pin', col: '#00ff00', pts: [[E0 + 9000, N0]] },
    { kind: 'line', name: 'Demo long line', pts: [[E0 - 3000, N0 - 2950], [E0 + 3000, N0 + 3050]] }, // (a straight line from far to far: its two points off every sheet)
    { kind: 'area', name: 'Demo whole area', pts: [[E0 - 3000, N0 - 3000], [E0 + 3000, N0 - 3000], [E0 + 3000, N0 + 3000], [E0 - 3000, N0 + 3000]], h: [[[E0 + 20, N0 + 20], [E0 + 40, N0 + 20], [E0 + 40, N0 + 40]]] }];
  const b = T.build(seed, { ...G.madeUpJob(), refs }), P = read(b), RF = P.model.filter((r) => g(r, 8) === 'PLAN REFERENCE');
  assert.deepEqual(b.report.refs, { pins: 3, lines: 1, areas: 1, outside: 1, icons: 1, names: 5, layer: 'PLAN REFERENCE' });
  assert.deepEqual(b.report.sheets, b0.report.sheets, 'the sheets do not grow for picks');
  // the icon: the KMZ's picture beside the DXF, 3.6 m wide at most, centred on the pin
  const im = RF.find((r) => typ(r) === 'IMAGE'); assert.ok(im, 'an IMAGE'); const def = P.d.sec('OBJECTS').recs.find((r) => typ(r) === 'IMAGEDEF' && /REF_ICON_1\.png$/.test(g(r, 1) || ''));
  assert.ok(def, 'its picture REF_ICON_1.png'); const ux = +g(im, 11) * 64, vy = +g(im, 22) * 48; assert.ok(Math.abs(ux - 3.6) < 1e-6 && Math.abs(vy - 2.7) < 1e-6, `its size (${ux} x ${vy})`);
  assert.ok(Math.abs(+g(im, 10) + ux / 2 - (E0 + 60)) < 1e-6 && Math.abs(+g(im, 20) + vy / 2 - (N0 + 90)) < 1e-6, 'centred on the pin');
  // the map pins: one block of fills per colour, its tip on the pin
  const ins = RF.filter((r) => typ(r) === 'INSERT'); assert.deepEqual(ins.map((r) => g(r, 2)).sort(), ['G-ESAA REF PIN 7048E8', 'G-ESAA REF PIN FF0000']);
  const red = ins.find((r) => g(r, 2) === 'G-ESAA REF PIN FF0000'); assert.ok(Math.abs(+g(red, 10) - (E0 + 100)) < 1e-6 && Math.abs(+g(red, 20) - 4 / 2 - (N0 + 30)) < 1e-6 && Math.abs(+g(red, 41) - 4) < 1e-6, 'its tip on its place, 4 m tall');
  const blk = P.S.blocks.get('G-ESAA REF PIN FF0000'); assert.ok(blk && blk.ents.some((e) => typ(e) === 'HATCH' && +g(e, 420) === 0xff0000) && blk.ents.some((e) => typ(e) === 'HATCH' && +g(e, 420) === 0xffffff), 'red with a white dot');
  // the long line and the area round the plan: drawn and named; the area's hole
  const T2 = RF.filter((r) => typ(r) === 'TEXT').map((r) => g(r, 1)).sort(); assert.deepEqual(T2, ['DEMO FDT-01', 'DEMO ICON PIN', 'DEMO LONG LINE', 'DEMO PIN', 'DEMO WHOLE AREA']);
  const closed = RF.filter((r) => typ(r) === 'LWPOLYLINE' && (+g(r, 70) & 1) === 1); assert.equal(closed.length, 2, 'the area and its hole'); assert.ok(closed.some((r) => +g(r, 90) === 3), 'the hole (3 corners)');
  assert.equal(RF.filter((r) => typ(r) === 'LWPOLYLINE' && !(+g(r, 70) & 1)).length, 1, 'the line');
  // byte for byte without picks (as before)
  assert.equal(T.build(seed, G.madeUpJob()).text, b0.text);
});

test('the kit: PLAN HOUSE, PLAN REFERENCE (layers) and PLAN REFERENCE (text style); a template\'s own taken as it is', () => {
  const K = T.PLAN_KIT;
  assert.deepEqual(K.layers.slice(-2).map((x) => [x.name, x.color, x.lt, x.lw]), [['PLAN HOUSE', 8, 'Continuous', 9], ['PLAN REFERENCE', 190, 'Continuous', 18]]);
  assert.equal(K.text[K.text.length - 1].name, 'PLAN REFERENCE');
  const seed = seedOf('plan-seed-made-up-kit.dxf'), W = T.withKit(seed), k1 = T.kitOf(W);
  assert.ok(k1.layers.find((x) => x.name === 'PLAN HOUSE').has && k1.layers.find((x) => x.name === 'PLAN REFERENCE').has && k1.text.find((x) => x.name === 'PLAN REFERENCE').has);
  // the drafter's own: houses magenta and heavier, the reference names 3 mm printed
  const d = new T.Doc(W), TB = d.sec('TABLES').recs, lay = TB.find((r) => typ(r) === 'LAYER' && g(r, 2) === 'PLAN HOUSE');
  lay.find((p, i) => i > 0 && p[0] === 62)[1] = '6'; lay.find((p, i) => i > 0 && p[0] === 370)[1] = '25';
  const b = T.build(d.text(), { ...G.madeUpJob(), houses: houses(), refs: REFS }), P = read(b);
  assert.deepEqual([+g(P.layer('PLAN HOUSE'), 62), +g(P.layer('PLAN HOUSE'), 370)], [6, 25], 'the template\'s layer as it is');
  assert.ok(P.model.filter((r) => g(r, 8) === 'PLAN HOUSE').every((r) => g(r, 62) == null && g(r, 370) == null), 'its houses BYLAYER');
  assert.ok(P.model.filter((r) => g(r, 8) === 'PLAN REFERENCE' && typ(r) === 'TEXT').every((r) => g(r, 7) === 'PLAN REFERENCE'), 'the names in the kit\'s text style');
});

/** (stage 40, item 157) every NAP box drawn as before (the template's block itself, its texts in it): the checks that a plan is an older version's byte for byte */
const NAP0 = { napBox: { lw: 'block' } };
test('neither houses nor reference: the plans as beta 7.22 made them, byte for byte', () => {
  const want = { 'plan-seed-made-up.dxf': '93f435ff1a9f60de2cd8316eb95bd993b1250cca179d52bef85c77132fe4c166', 'plan-seed-made-up.dxf tidy': '86609b1f824d679cae4f7d4b0b1479d598699ad0fd8fd7eda786696d72e283e5',
    'plan-seed-made-up-square.dxf': '5ee5636e7405e1ffbca4970715eb6afd126101dd67b4e7d34e95a55db5d29a40', 'plan-seed-made-up-kit.dxf': '5b069c0c4df9a4c84922da99739ab1f620e06723a783c9c84ebbf1357269e087' };
  for (const [k, h] of Object.entries(want)) {
    const [f, tidy] = k.split(' '), job = { ...G.madeUpJob(), ...(tidy ? { labels: 'tidy' } : {}), ...NAP0 };
    assert.equal(sha(T.build(seedOf(f), job).text), h, k);
    assert.equal(sha(T.build(seedOf(f), { ...job, houses: [], refs: [] }).text), h, `${k}: none of them`);
  }
});

test('(beta 7.26) the reference on the plan as Drawing items: each pin, line and area an item of its own, its name its part; edited on its own; Automatic Off at once; never edited: beta 7.25\'s bytes', () => {
  const PDF = require(path.join(root, 'dxfpdf.js'));
  const R7 = [{ kind: 'pin', name: 'Demo FDT-01', col: '#ff0000', pts: [[E0 + 100, N0 + 30]], k: 'p0' }, { kind: 'pin', name: 'Demo icon pin', icon: { file: 'REF_ICON_1.png', px: 64, py: 48 }, pts: [[E0 + 60, N0 + 90]], k: 'p1' },
    { kind: 'line', name: 'Demo HLD route', pts: [[E0 - 2000, N0 + 60], [E0 + 3000, N0 + 60]], k: 'l0' }, { kind: 'area', name: 'Demo serving area', pts: [[E0 - 30, N0 - 40], [E0 + 230, N0 - 40], [E0 + 230, N0 + 120], [E0 - 30, N0 + 120]], h: [[[E0 + 20, N0 + 20], [E0 + 40, N0 + 20], [E0 + 40, N0 + 40]]], k: 'a0' }];
  const SQ = seedOf('plan-seed-made-up-square.dxf'), KIT = seedOf('plan-seed-made-up-kit.dxf'), job = (o) => ({ ...G.madeUpJob(), refs: JSON.parse(JSON.stringify(R7)), ...o });
  // never edited: as beta 7.25 drew them
  const WANT = { square: '9597718782e01e1b', kit: 'fd44a69da1ecbedb', 'tidy square': '3438f6efd74318cb' };
  assert.deepEqual({ square: sha(T.build(SQ, job(NAP0)).text).slice(0, 16), kit: sha(T.build(KIT, job(NAP0)).text).slice(0, 16), 'tidy square': sha(T.build(SQ, job({ labels: 'tidy', ...NAP0 })).text).slice(0, 16) }, WANT);
  // the items
  const r0 = T.build(SQ, job({})), M0 = r0.report.movable, by = (M, id) => M.find((m) => m.id === id), L = r0.report.lock, lk = (o) => ({ ...job({}), lock: JSON.parse(JSON.stringify(L)), ...o });
  const KIND = { 'refpin:p0': 'refpin', 'refpin:p1': 'refpin', 'refline:l0': 'refline', 'refarea:a0': 'refarea' };
  for (const [id, k] of Object.entries(KIND)) { const m = by(M0, id), t = by(M0, `reftx:${id.split(':')[1]}`); assert.ok(m && m.kind === k && m.handles.length > 0, `${id}: an item of its own`); assert.ok(t && t.kind === 'refname' && t.par === id, `${id}: its name its part`);
    assert.equal(t.can.text && t.can.move && t.can.color && t.can.rotate, true, `${id}: its name moved, edited, coloured, turned`); }
  assert.deepEqual(by(M0, 'refpin:p0').can, { move: false, rotate: false, scale: true, text: false, color: true }); assert.equal(by(M0, 'refpin:p1').can.color, false, 'an icon\'s picture: sized only');
  assert.deepEqual(by(M0, 'refarea:a0').can, { move: false, rotate: false, scale: false, text: false, color: true, lw: true }); assert.equal(by(M0, 'refarea:a0').paths.length, 2, 'an area: its outline and its hole'); assert.equal(by(M0, 'refline:l0').paths.length, 1);
  assert.equal(by(M0, 'refarea:a0').name, 'DEMO SERVING AREA'); assert.deepEqual(by(M0, 'reftx:a0').text, ['DEMO SERVING AREA']);
  const ents = (r, id) => { const P = read(r), H = new Set(by(r.report.movable, id).handles); return P.model.filter((x) => H.has(g(x, 5))); };
  // each edited on its own: only its own entities change (a pin sized: its name out with it)
  const D = (o) => { const a = read(r0), r = T.build(SQ, lk(o)), b = read(r), key = (M) => { const h = new Map(); M.forEach((m) => m.handles.forEach((x) => h.set(x, m.id))); return h; }, ha = key(r0.report.movable), hb = key(r.report.movable);
    const grp = (P, h) => { const out = new Map(); for (const x of P.model) { const id = h.get(g(x, 5)) || '-'; (out.get(id) || out.set(id, []).get(id)).push(x.filter((q) => q[0] !== 5 && q[0] !== 330).map((q) => q.join(':')).join('|')); } return out; };
    const A = grp(a, ha), B = grp(b, hb); return [...new Set([...A.keys(), ...B.keys()])].filter((id) => JSON.stringify(A.get(id)) !== JSON.stringify(B.get(id))).filter((x) => x !== '-').sort(); };
  assert.deepEqual(D({ style: { 'refarea:a0': { color: 3, lw: 50 } } }), ['refarea:a0'], 'an area\'s colour and weight'); assert.deepEqual(D({ style: { 'refline:l0': { color: 5 } } }), ['refline:l0']);
  assert.deepEqual(D({ style: { 'refpin:p0': { color: 5 } } }), ['refpin:p0'], 'a pin coloured'); assert.deepEqual(D({ style: { 'refpin:p1': { scale: 1.5 } } }), ['refpin:p1', 'reftx:p1'], 'an icon pin sized: its name out with it');
  assert.deepEqual(D({ pins: { 'reftx:a0': { at: [0, 6], rot: 15 } }, style: { 'reftx:a0': { h: 1.5, color: 2 } }, text: { 'reftx:a0': ['DEMO EDITED AREA'] } }), ['reftx:a0'], 'its name moved, turned, sized, coloured, edited'); assert.deepEqual(D({ hide: ['refarea:a0'] }), ['refarea:a0']);
  { const r = T.build(SQ, lk({ style: { 'refarea:a0': { color: 3, lw: 50 } } })), E = ents(r, 'refarea:a0'); assert.ok(E.length === 2 && E.every((x) => g(x, 62) === '     3' || +g(x, 62) === 3), 'its colour'); assert.ok(E.every((x) => +g(x, 370) === 50), 'its weight (Width)'); }
  { const r = T.build(SQ, lk({ style: { 'refpin:p0': { color: 5 } } })), P = read(r), ins = ents(r, 'refpin:p0')[0], B = T.structure(P.d).blocks.get(g(ins, 2));
    assert.match(g(ins, 2), /^G-ESAA REF PIN FF0000 P5$/, 'a copy of its block'); const cols = B.ents.map((x) => (g(x, 420) != null ? `t${+g(x, 420)}` : `c${+g(x, 62)}`)); assert.ok(cols.includes('c5') && cols.includes(`t${0xFFFFFF}`) && !cols.includes(`t${0xFF0000}`), `in its colour, its white dot kept: ${cols}`); }
  { const r = T.build(SQ, lk({ text: { 'reftx:a0': ['DEMO EDITED AREA'] }, hide: ['reftx:l0'] })); assert.ok(r.text.includes('DEMO EDITED AREA') && !r.text.includes('DEMO HLD ROUTE'), 'its name edited; another hidden'); assert.equal(by(r.report.movable, 'reftx:l0').hidden, true); }
  assert.equal(T.build(SQ, lk({ style: {}, pins: {} })).text, T.build(SQ, lk({})).text, 'Back to automatic');
  // Automatic Off: each drawn at once as the plan made with it draws it
  const peItems = (pl, M) => { const out = new Map(), IT = pl.items, SB = pl.subs, P = pl.pts;
    for (let k = 0; k < IT.length / 4; k++) { const kind = IT[4 * k], ix = IT[4 * k + 1], ow = pl.own[k], id = ow >= 0 && M[ow] ? M[ow].id : '-'; let x;
      if (kind <= 2) { const st = pl.styles[ix], subs = []; for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const pts = []; for (let m = 0; m < SB[3 * q + 1]; m++) pts.push([P[2 * (SB[3 * q] + m)], P[2 * (SB[3 * q] + m) + 1]]); subs.push({ pts, cl: SB[3 * q + 2] }); } x = { kind, st: [st.c, st.w != null ? +st.w.toFixed(5) : null, st.cap, st.join, JSON.stringify(st.dash)], subs }; }
      else if (kind === 3) { const t = pl.texts[ix]; x = { kind, s: t.s, f: t.f, c: t.c, m: t.m }; } else { const im = pl.images[ix]; x = { kind, s: im.name, m: im.m }; }
      if (id === '-' && kind === 3 && /^ROADS: /.test(x.s)) continue; (out.get(id) || out.set(id, []).get(id)).push(x); }
    return out; };
  const nr = (a, b) => Math.abs(a - b) <= 0.011, same = (x, y) => { if (x.kind !== y.kind) return false; if (x.kind <= 2) return JSON.stringify(x.st) === JSON.stringify(y.st) && x.subs.length === y.subs.length && x.subs.every((s, i) => s.cl === y.subs[i].cl && s.pts.length === y.subs[i].pts.length && s.pts.every((q, j) => nr(q[0], y.subs[i].pts[j][0]) && nr(q[1], y.subs[i].pts[j][1])));
    return x.s === y.s && (x.kind === 4 || (x.f === y.f && x.c === y.c)) && x.m.every((v, i) => Math.abs(v - y.m[i]) <= (i < 4 ? 2e-3 : 0.011)); };
  const CLW = [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], lwSnap = (v) => CLW.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) ? w : b), CLW[0]);
  let exact = 0;
  for (const S of [SQ, KIT]) {
    const lock = T.build(S, job({})).report.lock, R0 = T.build(S, job({ lock, prevEd: true })), M = R0.report.movable, pl = PDF.planList(R0.text, R0.report), sheets = R0.report.grid.sheets.map((x) => x.box);
    for (const [m, i] of M.map((m, i) => [m, i]).filter(([m]) => m.kind === 'refname')) { // (its box: the whole of its name, as the Drawing draws it: an SHX font's or a TrueType one's)
      const a = (m.box[4] || 0) * Math.PI / 180, c = Math.cos(a), s2 = Math.sin(a), O = pl.origin; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let k = 0; k < pl.items.length / 4; k++) { if (pl.own[k] !== i || pl.items[4 * k] !== 3) continue; const t = pl.texts[pl.items[4 * k + 1]], q = t.m;
        for (const [x, y] of [[0, 0], [t.w, 0], [t.w, 0.718], [0, 0.718]]) { const dx = q[0] * x + q[2] * y + q[4] + O[0] - m.box[0], dy = q[1] * x + q[3] * y + q[5] + O[1] - m.box[1], u = dx * c + dy * s2, v = -dx * s2 + dy * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } }
      assert.ok(Math.abs((u0 + u1) / 2) < 0.02 && Math.abs((v0 + v1) / 2) < 0.02 && Math.abs(u1 - u0 - m.box[2]) < 0.02 && Math.abs(v1 - v0 - m.box[3]) < 0.02, `${m.id}: its box as drawn (${(u1 - u0).toFixed(2)} vs ${m.box[2].toFixed(2)})`); }
    for (const [m, i] of M.map((m, i) => [m, i]).filter(([m]) => /^ref/.test(m.kind) && !m.hidden)) for (const kind of ['colour', 'size', 'lw', 'turn', 'move']) {
      const c = m.can, st = {}, pins = {}; let e = null;
      if (kind === 'colour' && c.color) { st[m.id] = { color: 5 }; e = { i, col: PDF.peColor(5) }; }
      if (kind === 'size' && c.scale) { st[m.id] = { scale: 1.5 }; e = { i, sc: 1.5 }; } else if (kind === 'size' && c.text) { st[m.id] = { h: 1.5 }; e = { i, h: 1.5 }; }
      if (kind === 'lw' && c.lw) { st[m.id] = { lw: 50 }; e = { i, lw: PDF.peLw(lwSnap(50), pl.K || 1) }; }
      if (kind === 'turn' && c.rotate) { pins[m.id] = { rot: 20 }; e = { i, rot: 20 }; }
      if (kind === 'move' && c.move !== false) { const at = [+(m.box[0] + 4 - m.anchor[0]).toFixed(2), +(m.box[1] - 3 - m.anchor[1]).toFixed(2)]; pins[m.id] = { at }; e = { i, at }; }
      if (!e) continue; const tag = `${kind} ${m.id}`;
      const res = PDF.planEdit(pl, M, { items: [e], order: [] }, { sheets }); assert.ok(!res.why, `${tag}: drawn at once (${res.why})`);
      const R1 = T.build(S, job({ lock, prevEd: true, style: st, pins })), M1 = R1.report.movable, A = peItems(res.L, M), B = peItems(PDF.planList(R1.text, R1.report), M1);
      for (const id of new Set([...A.keys(), ...B.keys()])) { const x = A.get(id) || [], y = B.get(id) || []; assert.ok(x.length === y.length && x.every((q, k) => same(q, y[k])), `${tag}: ${id} as the plan draws it`); }
      for (const x of M1) { const j = M.findIndex((q) => q.id === x.id), b = res.mv[j] ? { ...M[j], ...res.mv[j] }.box : M[j].box; if (!x.hidden) assert.ok(Math.hypot(x.box[0] - b[0], x.box[1] - b[1]) < 0.02, `${tag}: ${x.id}'s box`); }
      exact++;
    }
  }
  assert.ok(exact >= 30, `${exact} drawn at once`);
});
