/* (stage 11, riser detail) the owner (27 Nov): "a detailed drawing of Riser pole (not CEF) using an existing pole but the Uguard, concrete encase+conduit are
   all proposed(Red). this is usually going to site, HH/MH/SB. this may be a detailed isometric view being added on the plan as attachent (more like photo that
   is to be put to the plan or another page specific to this one as part of asplan if drawn in asplan." Decided: the user chooses per riser.
   Run: node --test tests/riser-detail.test.cjs (or python3 tests/run_all.py --only riser-detail).
   - The sizes are the CEF editor's own for a riser on an existing pole (modules/cef 30_core.js riserParts, STD, PVC_MM, run as the editor's page runs it):
     the G.I. riser pipe 114.3 mm, 2.7 m; the U-guard 1.9 m; the encasement 0.47 x 0.47 x 1.73 m; the conduit 2 x 114.3 mm (GeDxfTpl.riserStd, and the
     app's form shows the same).
   - Byte for byte: a plan with no riser pole, with a proposed riser pole (its default: none), or with every detail set to none is what beta 7.17 made
     (SHA-256 of beta 7.17's builder on the same made-up plans and templates).
   - (beta 7.52) Nothing set: on the plan for an existing riser pole (the owner, 11 Dec: "Yes" to "should the default for a riser pole become On the plan
     instead of Own sheet?"; before: its own sheet), none for a proposed one.
   - Its own sheet ('page'): RISER DETAIL sheets made from the GEO sheet's frame and title block (its map taken off), after
     the GEO sheets, numbered within their kind (1 OF 2), NOT TO SCALE in the scale field, several details to a sheet in route order; the detail: the pole
     existing, the riser pipe, U-guard, encasement and conduit proposed, the end point with its own symbol, every part named with a leader, the title and
     NOT TO SCALE; nothing else of the plan changes (each sheet's entities, handles left out; the PDF's other pages the same).
   - On the plan ('plan'): in a frame near its pole like a photo, inside its GEO sheet, covering no label, symbol or photo, its thin line to the pole; the
     plan's other sheets the same, its model space the same but for the detail (and a text placed after it kept clear of it); not on the key map.
   - The sizes typed for a riser (each one), the conduit's from its span (size, runs, the plan's length) unless typed; the ends: handhole, manhole, service
     box, site, pole, none.
   - The kit: PLAN DETAIL (text style), PLAN DETAIL / PLAN DETAIL PROPOSED / PLAN DETAIL EXISTING (layers): withKit adds them (the STYLE KEY lists them); the
     detail's lines BYLAYER on them and its texts in the style; a drafter's change restyles it (a layer's colour, the style's height in printed mm); a
     template without them: the layers added with the kit's look, only when a detail is drawn.
   (beta 7.19, riser detail) the owner (27 Nov, on 7.18): "Can you use the riser cable model of the CEF? it much more ok than this.. also check other model of the
   CEF that can be reuse on this riser detail. allow also if added on plan to be moved and filled white background covering the details below. it should also be
   resizable as needed by the user."
   - Drawn with the CEF editor's own isometric model (modules/cef/20_isokit.js, the same module the CEF's isometric uses): its scene, the riser kit with the heights
     of the detail's sizes (G.I. pipe 2.7 m, U-guard to 4.6 m; their straps where the standard puts them; typed sizes taken in), the bend under the riser, the pit
     of a handhole / manhole, the closure when the pole has one; what is below the ground dashed (the template's line type, with its scale).
   - On the plan: its frame filled white (a WIPEOUT, its class; first of the detail's entities, the detail's entities after every other entity of the model
     space; printed white, before the detail, in the PDF); listed for the Drawing (report.movable riser:<pointId>, kind riserdet: moved, sized); placed by hand
     (job.pins at, from its pole as drawn) and sized (job.style scale): kept so in the DXF and the report, inside its sheet (a place off it: brought back in).
   (beta 7.20, riser detail) the owner (1 Dec): "Riser details, allow it to be edited as well the information inside as if it is a part of the plan drawing. and
   allow also to add a detail Existing Riser (all component is existing) the fiber is the only new going inside and a closure inside the HH/MH/SB. RIser model
   Closure has no Loop, it should have a loop whether or not there is a closure. Scenarion 1: … on the Riser above the pole (As today), Scenario 2: … on the HH
   below. Scenarion 3: … both … closure is either existing or new"
   - The riser existing (riserDet.kind): its kit, encasement, bend and conduit existing (drawn and named), the new fiber named; closures from the records (a pin
     beside the pit is the pit's; a box's own closure, job boxClo) or as set (cloUp, cloDn), the one below with the CEF's dome closure in the pit; the loop always.
   - On the plan each label an item of the Drawing (rdl:<pointId>:<key>, kind riserlbl): its words (job.text), place (job.pins: from the detail's middle, its leader
     drawn again to its part), size and colour (job.style), hidden (job.hide); carried with the detail; the same words, sizes, colours and hides on its own sheet.
   (beta 7.22, entrance post) the owner (1 Dec): "Concrete service entrance post for the CEF plan or AsPlan/Asbuilt as per actual requires. this is a replacement to our
   standard Riser pole that is usually provided by the building owner … Scenario 1: Concrete service entrance post with built-in Entrance conduits or Concrete service
   entrance post without"; without: "G.I. Pipe only. allow the user to put multiple pipe side by side as per actual"
   - A riser on a post (riserDet.post 'conduit' | 'pipe', pipes, postW, postH): the detail draws the post with the model's postKit (its built-in conduits; or its G.I.
     pipes side by side, as many as set), no riser kit, U-guard or encasement; its words (the post existing or proposed as its record; its pipes or conduits as the
     riser); on the plan its own square symbol (G-ESAA ENTRANCE POST) and words, its symbol and details the Drawing's items as a pole's; the form's post sizes the
     builder's (postStd); a plan with no post: as before (the tests above).
   Every name, number and place is made up (the made-up templates of tests/fixtures; the synthesizer's made-up plan). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '..', 'app'), FX = path.join(__dirname, 'fixtures');
const T = require(path.join(root, 'dxftpl.js')), P = require(path.join(root, 'dxfpdf.js')), G = require(path.join(root, 'modules', 'synth', 'dxfsynth.js'));
const SEED = fs.readFileSync(path.join(FX, 'plan-seed-made-up-blocks.dxf'), 'utf8'), KS = fs.readFileSync(path.join(FX, 'plan-seed-made-up-kit.dxf'), 'utf8');
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const g = (r, c, d) => { const p = r.find((q, i) => i > 0 && q[0] === c); return p ? p[1] : d; };
const typ = (r) => r[0][1];
const E0 = 787300, N0 = 786100, ll = (E, N) => ({ lat: 7.1 + (N - N0) / 110574, lon: 125.6 + (E - E0) / 110400 });

/** the synthesizer's made-up plan with two existing riser poles: CC-9012 (to the handhole HH-01, 2 runs of 114.3 mm, 21 m as the plan writes it) and
    CC-9009 (to an existing manhole MH-0003, 1 run, 31 m); o.det { pointId: riserDet }, o.job: more of the job.
    (beta 7.52) A riser pole with nothing set is now drawn on the plan (before: on its own sheet). These tests are about a detail on its own sheet
    unless they say otherwise, so each riser pole here is set to 'page' where its riserDet does not say; o.bare: nothing set, as a new record. */
const ownSheet = (j, ids) => { for (const id of ids) { const p = j.pts.find((q) => q.id === id), d = p.riserDet; if (!d || !d.show) p.riserDet = { show: 'page', ...(d || {}) }; } };
function riserJob(o) {
  o = o || {}; const j = G.madeUpJob();
  const s12 = j.pts.find((p) => p.id === 's12'), s9 = j.pts.find((p) => p.id === 's9'), h1 = j.pts.find((p) => p.id === 'h1');
  Object.assign(s12, { status: 'Existing', label1: '', telco: false });
  j.spans.push({ ia: 's12', ib: 'h1', a: [s12.E, s12.N], b: [h1.E, h1.N], len: 20.1, lenW: 21, lenC: 21, cable: 'U144', ug: { m: 'hdd', cd: '114.3', cr: 2 } });
  const m1 = { id: 'm1', poleId: 'MH-0003', el: 'Manhole', status: 'Existing', E: s9.E + 30, N: s9.N - 4, ...ll(s9.E + 30, s9.N - 4) }; j.pts.push(m1);
  j.spans.push({ ia: 's9', ib: 'm1', a: [s9.E, s9.N], b: [m1.E, m1.N], len: 30.3, lenW: 31, lenC: 31, cable: 'U144', ug: { m: 'open', cd: '114.3', cr: 1 } });
  j.runs.push({ cable: 'U144', label: 'PROPOSED 144C UG FOC', pts: [[s12.E, s12.N], [h1.E, h1.N]] }, { cable: 'U144', label: 'PROPOSED 144C UG FOC', pts: [[s9.E, s9.N], [m1.E, m1.N]] });
  for (const [id, v] of Object.entries(o.det || {})) j.pts.find((p) => p.id === id).riserDet = v;
  if (!o.bare) ownSheet(j, ['s12', 's9']);
  return { ...j, pmiItems: { spans: [], points: [] }, ...(o.job || {}) };
}
/** more risers: CC-9002 to a proposed service box, CC-9004 to an existing pole CC-9099, CC-9006 to the site, CC-9010 a riser by hand with no
    underground span (each existing), with CC-9009 and CC-9012: six details */
function sixJob(o) {
  const j = riserJob(o), add = (id, el, st, E, N, x) => { const q = { id, el, status: st, E, N, ...ll(E, N), ...x }; j.pts.push(q); return q; }, at = (id) => j.pts.find((p) => p.id === id);
  const ug = (a, b) => { const A = at(a), B = at(b), L = Math.hypot(A.E - B.E, A.N - B.N); j.spans.push({ ia: a, ib: b, a: [A.E, A.N], b: [B.E, B.N], len: L, lenW: Math.round(L) + 1, lenC: Math.round(L) + 1, cable: 'U144', ug: { m: 'hdd', cd: '50', cr: 1 } }); };
  for (const id of ['s2', 's4', 's6', 's10']) Object.assign(at(id), { status: 'Existing', label1: '' });
  add('sb1', 'Service box', 'Proposed', at('s2').E, at('s2').N - 25, { poleId: 'SB-0007' }); ug('s2', 'sb1');
  add('p99', 'Pole', 'Existing', at('s4').E + 3, at('s4').N - 40, { poleId: 'CC-9099', mat: 'CC' }); ug('s4', 'p99');
  ug('s6', 't1'); at('s10').riser = true;
  if (!(o || {}).bare) ownSheet(j, ['s2', 's4', 's6', 's10']);
  return j;
}
/** the made-up template with its fields as the company's seed names them: the sheet's number (SHEET_NO) and scale (SCALE) */
const SEED_F = SEED.replace(/@@SHEET@@/g, '@@SHEET_NO@@').replace(/@@DRAWN@@/g, '@@SCALE@@');
/** a built plan read: its sheets in tab order, each sheet's entities (its block's, or the active sheet's in ENTITIES), the model space, the tables */
function read(text) {
  const d = new T.Doc(text), S = T.structure(d), TB = d.sec('TABLES').recs;
  const entsOf = (L) => { const bn = g(S.br.get(L.brh), 2); return L.name === 'Model' ? d.sec('ENTITIES').recs.filter((r) => g(r, 330) === S.modelH && String(g(r, 67, '0')).trim() !== '1') : bn === '*Paper_Space' ? d.sec('ENTITIES').recs.filter((r) => String(g(r, 67, '0')).trim() === '1') : ((S.blocks.get(bn) || {}).ents || []); };
  const sheets = S.layouts.filter((L) => L.name !== 'Model').sort((a, b) => +g(a.rec, 71, 0) - +g(b.rec, 71, 0)).map((L) => L.name);
  return { d, S, sheets, ents: (nm) => entsOf(S.layouts.find((L) => L.name === nm)), layer: (nm) => TB.find((r) => typ(r) === 'LAYER' && g(r, 2) === nm), style: (nm) => TB.find((r) => typ(r) === 'STYLE' && String(g(r, 2)).toUpperCase() === nm.toUpperCase()) };
}
const HC = (c) => c === 5 || c === 105 || (c >= 320 && c <= 369) || c === 390 || c === 102;
const key = (r) => r.filter((p) => !HC(p[0])).map((p) => `${p[0]}=${p[1]}`).join('|');
/** what is in b and not in a, sheet by sheet (each entity as written, handles and owners left out): { sheet: { a, b, gone, added: [keys] } } */
function diff(a, b) {
  const A = read(a), B = read(b), out = {};
  for (const nm of new Set(['Model', ...A.sheets, ...B.sheets])) {
    const x = A.sheets.includes(nm) || nm === 'Model' ? A.ents(nm).map(key) : [], y = B.sheets.includes(nm) || nm === 'Model' ? B.ents(nm).map(key) : [], n = new Map();
    x.forEach((k) => n.set(k, (n.get(k) || 0) + 1)); const added = []; for (const k of y) { if (n.get(k) > 0) n.set(k, n.get(k) - 1); else added.push(k); }
    out[nm] = { a: x.length, b: y.length, gone: [...n.values()].reduce((t, v) => t + v, 0), added };
  }
  return out;
}
const texts = (ents) => ents.filter((r) => typ(r) === 'TEXT').map((r) => String(g(r, 1, '')));
/** (beta 7.19, riser detail) the CEF's isometric model as the builder uses it (the same module), its functions watched while fn runs: { calls: { name: [args…] }, out } */
const ISO = require(path.join(root, 'modules', 'cef', '20_isokit.js'));
function watchIso(fn) {
  const calls = { riserKit: [], elbow2: [], domeClosure: [], postKit: [], pit: [], render: 0 }, keep = { riserKit: ISO.riserKit, elbow2: ISO.elbow2, domeClosure: ISO.domeClosure, postKit: ISO.postKit }, pit = ISO.Scene.prototype.pit, render = ISO.Scene.prototype.render; // ((beta 7.22) postKit)
  for (const k of Object.keys(keep)) ISO[k] = function (...a) { calls[k].push(a); return keep[k].apply(this, a); };
  ISO.Scene.prototype.pit = function (...a) { calls.pit.push(a); return pit.apply(this, a); }; ISO.Scene.prototype.render = function () { calls.render++; return render.call(this); };
  try { return { calls, out: fn() }; } finally { Object.assign(ISO, keep); ISO.Scene.prototype.pit = pit; ISO.Scene.prototype.render = render; }
}

test('the sizes are the CEF editor\'s own for a riser on an existing pole (its engine, as its page runs it), and the app\'s form shows the same', () => {
  const ctx = vm.createContext({ console, Math, Date }); ctx.self = ctx; ctx.window = ctx;
  vm.runInContext(fs.readFileSync(path.join(root, 'modules', 'cef', '20_isokit.js'), 'utf8'), ctx, { filename: '20_isokit.js' }); // ((beta 7.19, riser detail) the isometric model, shared: first, as the editor's page loads it)
  vm.runInContext(`${fs.readFileSync(path.join(root, 'modules', 'cef', '30_core.js'), 'utf8')};this.__R = { riserParts, STD, CLOZ, PVC_MM, encName };`, ctx, { filename: '30_core.js' });
  const R = ctx.__R, K = R.riserParts(0, R.STD.msg - R.CLOZ), s = T.riserStd(), f1 = (v) => +(+v).toFixed(1);
  assert.equal(s.pipeL, f1(K.giTop), 'the G.I. riser pipe: from the ground to its top'); assert.equal(s.guardL, f1(K.ugTop - K.giTop), 'the U-guard: from there to its top');
  assert.deepEqual([s.pipeL, s.guardL, s.encW, s.encH, s.pipeD, s.cdD, s.cdR], [2.7, 1.9, 0.47, 1.73, '114.3', '114.3', 2]);
  assert.equal(s.encW, R.STD.encW); assert.equal(s.encH, +(R.STD.encUp + R.STD.encDn).toFixed(2)); assert.equal(s.pipeD, R.PVC_MM); assert.equal(s.cdD, R.PVC_MM); assert.equal(R.encName, 'PROPOSED CONCRETE ENCASEMENT');
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), line = /const RISER_SZ = (\[[^\n]*?\]\]);/.exec(app); assert.ok(line, 'the form\'s sizes');
  const SZ = Object.fromEntries(JSON.parse(line[1].replace(/'/g, '"').replace(/\\u00d8/g, 'Ø')).map(([k, , v]) => [k, v]));
  for (const k of ['pipeD', 'pipeL', 'guardL', 'encW', 'encH']) assert.equal(String(SZ[k]), String(s[k]), `the form's ${k}`);
});

/** (stage 40, item 157) every NAP box drawn as before (the template's block itself, its texts in it): the checks that a plan is an older version's byte for byte */
const NAP0 = { napBox: { lw: 'block' } };
test('byte for byte: no riser pole, a proposed riser pole (none by default), every detail set to none: the plan as beta 7.17 made it', () => {
  const W = { // (SHA-256 of beta 7.17's builder (d801b5f) on the same made-up plans and templates)
    'blocks.none': '5fc69b531332b0e06ec4f77c0b4f52141a3cab1344c94686d259510dd3096ffe', 'blocks.none.tidy': 'd045285bf63ee2cdd0cffe17bcf50b4e3e374736ca8d9a784fd6abc77ac6c41d',
    'blocks.proposed': 'cc7e5be6acd8488c4eb50229a35b70d46bb7c1a8496d469ad19881d46c756751', 'blocks.proposed.tidy': 'a54bab2fd80549e6503b406c43c1952d7668ec6e94153353620ef42879dad16a',
    'blocks.noRiser': '16b8f55baeee004fc2eea61b6820d25b0ca2c72ec55405657223fa7c07ee7df7', 'kit.none': 'aa05906377e13d7b0410cc316182990ecfce77646ff74dbba8a4946887fdc921',
    'kit.proposed': '6f0f752db9acc76083cb3f6c2fe186a3962476e49fa1d9c45a34f2420587c811', 'kit.noRiser': '5b069c0c4df9a4c84922da99739ab1f620e06723a783c9c84ebbf1357269e087',
  };
  const jobs = { none: () => riserJob({ det: { s9: { show: 'none' }, s12: { show: 'none', pipeL: 3 } } }), proposed: () => { const j = riserJob({ bare: true, det: { s9: { show: 'none' } } }); Object.assign(j.pts.find((q) => q.id === 's12'), { status: 'Proposed', label1: 'PROP.POLE CC-9012' }); return j; }, noRiser: () => G.madeUpJob() };
  for (const [k, want] of Object.entries(W)) {
    const [sn, jn, tidy] = k.split('.'), j = { ...jobs[jn](), ...NAP0 }; if (tidy) j.labels = 'tidy';
    const r = T.build(sn === 'kit' ? KS : SEED, j); assert.equal(sha(r.text), want, k);
    if (jn !== 'noRiser') assert.ok(r.report.riserDetails.every((x) => x.show === 'none'), `${k}: listed, none drawn`); else assert.equal(r.report.riserDetails, undefined, `${k}: no riser, nothing in the report`);
  }
});

test('its own sheet: RISER DETAIL from the GEO sheet\'s frame and title block, after the GEO sheets, numbered within its kind, NOT TO SCALE; the detail drawn and named; nothing else changes', async () => {
  const none = T.build(SEED_F, riserJob({ det: { s9: { show: 'none' }, s12: { show: 'none' } } })), W1 = watchIso(() => T.build(SEED_F, riserJob())), one = W1.out;
  const A = read(none.text), B = read(one.text);
  assert.deepEqual(B.sheets, [...A.sheets.filter((n) => n !== 'KEYMAP'), 'RISER DETAIL', 'KEYMAP'].filter((n, i, L) => L.indexOf(n) === i).sort((x, y) => B.sheets.indexOf(x) - B.sheets.indexOf(y)));
  assert.ok(B.sheets.indexOf('RISER DETAIL') === B.sheets.indexOf('GEO') + 1, `after the GEO sheet: ${B.sheets}`);
  const pg = B.ents('RISER DETAIL'), T1 = texts(pg), geo = B.ents('GEO');
  assert.equal(pg.filter((r) => typ(r) === 'VIEWPORT').length, 1, 'the map\'s viewport taken off (the sheet\'s own kept)');
  assert.equal(geo.filter((r) => typ(r) === 'LWPOLYLINE' && g(r, 8) === '0').length, pg.filter((r) => typ(r) === 'LWPOLYLINE' && g(r, 8) === '0').length, 'the GEO sheet\'s frame');
  assert.ok(T1.includes('1 OF 1') && T1.includes('NOT TO SCALE') && T1.includes('NOVEMBER 20, 2026'), `its number within its kind, NOT TO SCALE, the date: ${T1.filter((t) => /OF|SCALE|2026/.test(t))}`);
  assert.ok(texts(geo).includes('1 OF 1') && !texts(geo).includes('NOT TO SCALE'), 'the GEO sheet as before');
  for (const want of ['%%uRISER DETAIL – POLE CC-9009', '%%uRISER DETAIL – POLE CC-9012', 'EXISTING POLE CC-9012', 'PROPOSED U-GUARD, 1.9m', 'PROPOSED CONCRETE', 'EXISTING MANHOLE', 'PROPOSED HANDHOLE', 'GROUND LINE'])
    assert.ok(T1.includes(want), `${want}: ${T1.join(' / ')}`);
  const all = T1.join(' ');
  for (const want of ['PROPOSED %%c114.3mm G.I. RISER PIPE, 2.7m', 'ENCASEMENT, 0.47 x 0.47 x 1.73m', 'PROPOSED 2 x %%c114.3mm PVC CONDUIT, 21m TO HH-01', 'PROPOSED %%c114.3mm PVC CONDUIT, 31m TO MH-0003']) assert.ok(all.includes(want.split(' ').slice(0, 3).join(' ')) && all.replace(/\s+/g, ' ').includes(want.replace(/\s+/g, ' ').slice(-12)), `${want}: ${all}`);
  assert.equal(T1.filter((t) => t === 'NOT TO SCALE').length, 3, 'under each title, and in the scale field');
  // the parts: the pole existing (its layer), the riser's parts proposed (red), the end point its own symbol, the leaders' arrows
  const lay = (k) => pg.filter((r) => g(r, 8) === k), L = B.layer('PLAN DETAIL PROPOSED'), LE = B.layer('PLAN DETAIL EXISTING'), LD = B.layer('PLAN DETAIL');
  assert.deepEqual([g(L, 62), g(L, 370), g(LE, 62), g(LD, 62)].map((v) => +v), [1, 35, 5, 7], 'the kit\'s look: proposed red, existing blue');
  assert.ok(lay('PLAN DETAIL PROPOSED').length > 30 && lay('PLAN DETAIL EXISTING').length >= 8 && lay('PLAN DETAIL').filter((r) => typ(r) === 'SOLID').length >= 12, 'drawn on its layers, its leaders with arrows');
  assert.ok(pg.filter((r) => [...['PLAN DETAIL', 'PLAN DETAIL PROPOSED', 'PLAN DETAIL EXISTING']].includes(g(r, 8))).every((r) => g(r, 62) == null), 'BYLAYER');
  assert.ok(pg.some((r) => typ(r) === 'INSERT' && g(r, 2) === 'proposed Handhole'), 'the handhole\'s own symbol beside its name');
  // ((beta 7.19, riser detail) the CEF's model: its scene rendered for each detail, its riser kit with the detail's heights (the standard's straps), the bend under it,
  // the manhole's and the handhole's pits; below the ground dashed in the template's line type)
  const CC = W1.calls, r3 = (v) => +(+v).toFixed(3);
  assert.equal(CC.render, 2, 'the CEF scene: one each'); assert.equal(CC.riserKit.length, 2); assert.equal(CC.elbow2.length, 2, 'the bend under each riser'); assert.equal(CC.pit.length, 2, 'the pits: the manhole, the handhole');
  for (const a of CC.riserKit) { const K = a[7]; assert.deepEqual([K.giTop, K.ugTop, K.gi.map(r3), K.ug.map(r3)].map((v) => (Array.isArray(v) ? v : r3(v))), [2.7, 4.6, [0.991, 1.829, 2.667], [3.3, 3.9, 4.5]], 'its heights: the sizes, the standard\'s straps'); }
  assert.deepEqual(CC.elbow2.map((a) => [a[3], a[4], a[8]]), [[1.5, 1, true], [1.5, 1, false]], 'the bend: 1.5 m deep, 1 m round; one run (MH-0003), two runs (HH-01)');
  const DSH = pg.filter((r) => typ(r) === 'LWPOLYLINE' && g(r, 6)); assert.ok(DSH.length >= 20 && DSH.every((r) => /^(HIDDEN|DASHED2?)$/.test(g(r, 6)) && +g(r, 48) > 0), `below the ground dashed: ${DSH.length}`);
  assert.ok(DSH.some((r) => g(r, 8) === 'PLAN DETAIL EXISTING') && DSH.some((r) => g(r, 8) === 'PLAN DETAIL PROPOSED'), 'the manhole\'s pit (existing), the conduit and the encasement (proposed)');
  // nothing else changes: each sheet and the model space entity by entity; the tables but for the three layers
  const D = diff(none.text, one.text);
  for (const [nm, x] of Object.entries(D)) if (nm !== 'RISER DETAIL') assert.deepEqual([x.gone, x.added.length, x.a], [0, 0, x.b], `${nm}: the same`);
  assert.equal(D['RISER DETAIL'].a, 0); assert.ok(D['RISER DETAIL'].b > 150);
  const lays = (t) => read(t).d.sec('TABLES').recs.filter((r) => typ(r) === 'LAYER').map((r) => g(r, 2));
  assert.deepEqual(lays(one.text).filter((n) => !lays(none.text).includes(n)), ['PLAN DETAIL', 'PLAN DETAIL PROPOSED', 'PLAN DETAIL EXISTING']);
  // the PDF: the detail's page after the GEO sheet's, the others as before
  const pa = P.layoutPages(none.text).pages, pb = P.layoutPages(one.text).pages, ops = (p) => p.ops.join('\n');
  assert.deepEqual(pb.map((p) => p.name), ['KEYMAP', 'GEO', 'RISER DETAIL']); for (const p of pa) assert.equal(ops(pb.find((q) => q.name === p.name)), ops(p), `${p.name}: the same page`);
  const pd = ops(pb[2]); assert.ok(pd.includes('RISER DETAIL') && pd.includes('NOT TO SCALE') && /1 0 0 RG/.test(pd), 'printed: its texts, its red lines');
  assert.match(one.report.notes.join(' / '), /Riser details: 2 on a sheet of their own \(RISER DETAIL\)/);
  assert.deepEqual(one.report.riserDetails.map((x) => [x.pole, x.show, x.sheet, x.to.id, x.sizes.cdL, x.sizes.cdFrom, x.model]), [['CC-9009', 'page', 'RISER DETAIL', 'MH-0003', 31, 'plan', 'CEF'], ['CC-9012', 'page', 'RISER DETAIL', 'HH-01', 21, 'plan', 'CEF']]);
  // six of them: two sheets (four to a sheet, in route order), each numbered in its kind
  const six = T.build(SEED_F, sixJob()), C = read(six.text);
  assert.deepEqual(C.sheets.filter((n) => /RISER/.test(n)), ['RISER DETAIL', 'RISER DETAIL (2)']);
  assert.deepEqual(six.report.riserDetails.map((x) => `${x.pole} ${x.sheet}`), ['CC-9002 RISER DETAIL', 'CC-9004 RISER DETAIL', 'CC-9006 RISER DETAIL', 'CC-9009 RISER DETAIL', 'CC-9010 RISER DETAIL (2)', 'CC-9012 RISER DETAIL (2)']);
  assert.ok(texts(C.ents('RISER DETAIL')).includes('1 OF 2') && texts(C.ents('RISER DETAIL (2)')).includes('2 OF 2'), 'numbered within their kind');
  assert.equal(texts(C.ents('RISER DETAIL')).filter((t) => /^%%uRISER DETAIL/.test(t)).length, 4);
});

test('on the plan: in a frame near its pole like a photo, inside its GEO sheet, covering nothing, with its line; the other sheets as before; not on the key map', () => {
  const none = T.build(SEED, riserJob({ det: { s9: { show: 'none' }, s12: { show: 'none' } } })), on = T.build(SEED, riserJob({ det: { s9: { show: 'plan' }, s12: { show: 'none' } } }));
  const x = on.report.riserDetails.find((q) => q.id === 's9'); assert.equal(x.show, 'plan'); assert.ok(x.plan && x.plan.free && x.plan.line, JSON.stringify(x.plan));
  const s9 = riserJob().pts.find((p) => p.id === 's9'), cell = on.report.grid.cell, gx = on.report.grid.geo;
  const ci = (E) => Math.floor((E - gx[0]) / cell), cj = (N) => Math.floor((N - gx[1]) / cell);
  assert.ok(Math.hypot(x.plan.at[0] - s9.E, x.plan.at[1] - s9.N) < x.plan.w + 40, 'near its pole');
  for (const [sx, sy] of [[-1, -1], [1, 1]]) assert.deepEqual([ci(x.plan.at[0] + sx * x.plan.w / 2), cj(x.plan.at[1] + sy * x.plan.h / 2)], [ci(s9.E), cj(s9.N)], 'inside its pole\'s GEO sheet');
  assert.ok(x.plan.w > 90 && x.plan.w < 130, `printed at 0.65 of its page size (65 mm): ${x.plan.w} m`);
  const D = diff(none.text, on.text);
  for (const nm of ['GEO', 'KEYMAP']) assert.deepEqual([D[nm].gone, D[nm].added.length], [0, 0], `${nm}: its paper the same`);
  const mine = D.Model.added.filter((k) => /\|8=PLAN DETAIL/.test(k));
  assert.ok(mine.length > 90, `the detail in the model space: ${mine.length}`); assert.ok(D.Model.gone <= 2 && D.Model.added.length - mine.length <= D.Model.gone + 1, `the plan's own as before, a text placed after it kept clear of it: ${D.Model.gone}`);
  assert.ok(D.Model.added.some((k) => /^0=TEXT\|.*\|1=%%uRISER DETAIL – POLE CC-9009\|/.test(k)), 'its title');
  // the PDF: printed on the GEO sheet, not on the key map
  const pg = P.layoutPages(on.text).pages, ops = (n) => pg.find((p) => p.name === n).ops.join('\n');
  assert.ok(ops('GEO').includes('RISER DETAIL') && !ops('KEYMAP').includes('RISER DETAIL'), 'on the GEO sheet only');
  assert.equal(read(on.text).sheets.includes('RISER DETAIL'), false, 'no sheet of its own');
  // Tidy (a finer grid): the same printed size, so fewer metres
  const tj = riserJob({ det: { s9: { show: 'plan' }, s12: { show: 'none' } }, job: { labels: 'tidy', _grid: 2 } }), td = T.build(SEED, tj).report.riserDetails.find((q) => q.id === 's9');
  assert.ok(Math.abs(td.plan.w * 2 - x.plan.w) < 0.5, `Tidy 1/2: half the metres (${td.plan.w} m)`);
  // ((beta 7.19, riser detail) its frame filled white: a WIPEOUT (its class), the first of its entities, all of them after the plan's own; listed for the Drawing
  const R = read(on.text), M0 = R.ents('Model'), mvx = on.report.movable.find((m) => m.id === 'riser:s9'), LBI = on.report.movable.filter((m) => (mvx.with || []).includes(m.id)), H = new Set([...mvx.handles, ...LBI.flatMap((m) => m.handles)]), wo = M0.filter((r) => typ(r) === 'WIPEOUT'); // ((beta 7.20) its labels items of their own, carried with it
  assert.ok(R.d.sec('CLASSES').raw.some(([c, v]) => c === 1 && v === 'WIPEOUT'), 'the WIPEOUT class');
  assert.equal(wo.length, 1); assert.equal(g(wo[0], 8), 'PLAN DETAIL'); const at0 = M0.indexOf(wo[0]);
  assert.deepEqual([mvx.kind, mvx.how, mvx.point, mvx.can.move, mvx.can.scale, mvx.can.rotate, H.has(g(wo[0], 5))], ['riserdet', 'auto', 's9', true, true, false, true], 'listed: moved, sized; its mask its own');
  assert.ok(M0.slice(at0).every((r) => H.has(g(r, 5))) && M0.slice(0, at0).every((r) => !H.has(g(r, 5))) && H.size === M0.length - at0, 'the mask first, then the detail: after everything it covers');
  const wb = [+g(wo[0], 10), +g(wo[0], 20), +g(wo[0], 10) + +g(wo[0], 11), +g(wo[0], 20) + +g(wo[0], 22)], fr = mvx.box; assert.ok(Math.abs((wb[0] + wb[2]) / 2 - fr[0]) < 0.01 && Math.abs(wb[2] - wb[0] - fr[2]) < 0.01 && Math.abs(wb[3] - wb[1] - fr[3]) < 0.01, `the mask over its frame: ${wb} / ${fr}`);
  const gops = ops('GEO'), iw = gops.indexOf('q 1 1 1 rg'); assert.ok(iw > 0 && gops.indexOf('RISER DETAIL') > iw, 'the PDF: filled white, then the detail over it');
  { const L = P.planList(on.text, on.report), mi = on.report.movable.indexOf(mvx), MI = new Set([mi, ...LBI.map((m) => on.report.movable.indexOf(m))]), n = L.items.length / 4, own = [...L.own], f = own.indexOf(mi); // (the Drawing's preview: the same)
    assert.ok(f > 0 && own.slice(f).every((v) => MI.has(v)) && L.items[f * 4] === 1 && L.styles[L.items[f * 4 + 1]].c === '#ffffff' && n - f > 50, 'the Drawing\'s preview: its white fill first, its drawing over it, after the plan'); }
  // placed by hand (its middle from its pole as drawn) and sized: kept so (the report, the DXF), the leader to its pole; off its sheet: brought back inside it
  const pj = (o2) => riserJob({ det: { s9: { show: 'plan' }, s12: { show: 'none' } }, job: o2 }), dp = mvx.anchor;
  const b1 = T.build(SEED, pj({ pins: { 'riser:s9': { at: [-45, -40] } }, style: { 'riser:s9': { scale: 1.25 } } })), m1 = b1.report.movable.find((m) => m.id === 'riser:s9'), p1 = b1.report.riserDetails.find((q) => q.id === 's9').plan;
  assert.deepEqual([m1.how, +(m1.box[0] - dp[0]).toFixed(2), +(m1.box[1] - dp[1]).toFixed(2), p1.how, p1.scale], ['by hand', -45, -40, 'by hand', 1.25], 'where it was put, its size');
  assert.ok(Math.abs(m1.box[2] / fr[2] - 1.25) < 1e-6 && Math.abs(m1.box[3] / fr[3] - 1.25) < 1e-6, 'its frame 1.25 times as large');
  const w1 = read(b1.text).ents('Model').find((r) => typ(r) === 'WIPEOUT'); assert.ok(Math.abs(+g(w1, 11) - m1.box[2]) < 0.01 && Math.abs(+g(w1, 10) + +g(w1, 11) / 2 - m1.box[0]) < 0.01, 'its mask with it');
  const ttl = (t) => read(t).ents('Model').find((r) => typ(r) === 'TEXT' && /^%%uRISER DETAIL/.test(g(r, 1, ''))); assert.ok(Math.abs(+g(ttl(b1.text), 40) / +g(ttl(on.text), 40) - 1.25) < 1e-6, 'its texts with it');
  const again = T.build(SEED, pj({ pins: { 'riser:s9': { at: [-45, -40] } }, style: { 'riser:s9': { scale: 1.25 } } })); assert.equal(sha(again.text), sha(b1.text), 'made again: the same');
  const b2 = T.build(SEED, pj({ pins: { 'riser:s9': { at: [900, -40] } } })), m2 = b2.report.movable.find((m) => m.id === 'riser:s9'), ce = on.report.grid.cell, g0 = on.report.grid.geo;
  const ci2 = (v, o2) => Math.floor((v - o2) / ce); assert.deepEqual([ci2(m2.box[0] - m2.box[2] / 2, g0[0]), ci2(m2.box[0] + m2.box[2] / 2, g0[0]), ci2(m2.box[1] - m2.box[3] / 2, g0[1]), ci2(m2.box[1] + m2.box[3] / 2, g0[1])], [ci(s9.E), ci(s9.E), cj(s9.N), cj(s9.N)], 'off its sheet: inside it');
  assert.equal(b2.report.riserDetails.find((q) => q.id === 's9').plan.kept, 'inside its sheet');
});

test('the sizes typed for a riser, the conduit\'s from its span unless typed; the ends: a service box, a pole, the site, none', () => {
  const t = T.build(SEED, riserJob({ det: { s12: { show: 'page', pipeD: 100, pipeL: 3, guardL: 2.4, encW: 0.5, encH: 1.8, cdD: 50, cdR: 1, cdL: 18.5 } } })), x = t.report.riserDetails.find((q) => q.id === 's12');
  assert.deepEqual(x.sizes, { pipeD: '100', pipeL: 3, guardL: 2.4, encW: 0.5, encH: 1.8, cdD: '50', cdR: 1, cdL: 18.5, cdFrom: 'typed' });
  assert.deepEqual([x.texts.pipe, x.texts.guard, x.texts.enc, x.texts.cd], ['PROPOSED %%c100mm G.I. RISER PIPE, 3m', 'PROPOSED U-GUARD, 2.4m', 'PROPOSED CONCRETE ENCASEMENT, 0.5 x 0.5 x 1.8m', 'PROPOSED %%c50mm PVC CONDUIT, 18.5m TO HH-01']);
  const bad = T.build(SEED, riserJob({ det: { s12: { pipeL: -1, guardL: 'x', cdR: 9 } } })).report.riserDetails.find((q) => q.id === 's12');
  assert.deepEqual([bad.show, bad.sizes.pipeL, bad.sizes.guardL, bad.sizes.cdR], ['page', 2.7, 1.9, 2], 'not a size: the standard\'s (the span\'s runs)');
  const six = T.build(SEED, sixJob()).report.riserDetails, by = Object.fromEntries(six.map((q) => [q.pole, q]));
  assert.deepEqual([by['CC-9002'].to.kind, by['CC-9002'].texts.to, by['CC-9002'].texts.cd], ['sb', 'PROPOSED SERVICE BOX SB-0007', 'PROPOSED %%c50mm PVC CONDUIT, 26m TO SB-0007']);
  assert.deepEqual([by['CC-9004'].to.kind, by['CC-9004'].texts.to], ['pole', 'EXISTING POLE CC-9099']);
  assert.deepEqual([by['CC-9006'].to.kind, by['CC-9006'].texts.to], ['site', 'EXISTING SITE DEMOSITE MIN9001']);
  assert.deepEqual([by['CC-9010'].to, by['CC-9010'].texts.cd, by['CC-9010'].sizes.cdL], [null, 'PROPOSED 2 x %%c114.3mm PVC CONDUIT', null], 'a riser by hand with no underground span: its conduit with no end');
  assert.equal(by['CC-9012'].texts.title, 'RISER DETAIL – POLE CC-9012');
  assert.deepEqual([by['CC-9002'].texts.clo, by['CC-9012'].texts.clo], ['PROPOSED CLOSURE', undefined], '(beta 7.19) a closure on the riser pole: drawn (the CEF\'s dome closure) and named');
  const W6 = watchIso(() => T.build(SEED, sixJob())); assert.equal(W6.calls.domeClosure.length, 1, 'the closure: on CC-9002 only'); assert.equal(W6.calls.pit.length, 3, 'the pits: the service box, the manhole, the handhole');
});

test('(beta 7.20) the riser proposed or existing; its closures on the riser above, in the pit below, both or none (the records\' or as set), each new or existing; its loop always', () => {
  // the records: a closure pin beside HH-01 (nearer it than CC-9012: the pit's, not the pole's); MH-0003 with a closure of its own, existing; CC-9009's loop on the plan 15 m
  const j0 = () => { const j = riserJob(), h1 = j.pts.find((p) => p.id === 'h1'); j.pts.push({ id: 'c7', el: 'Closure', status: 'Proposed', E: h1.E + 1.5, N: h1.N + 1, ...ll(h1.E + 1.5, h1.N + 1) });
    j.pts.find((p) => p.id === 'm1').boxClo = 'Existing'; Object.assign(j.pts.find((p) => p.id === 's9'), { mloop: true, mloopM: 15 }); return j; };
  const W1 = watchIso(() => T.build(SEED_F, j0())), r1 = W1.out.report.riserDetails, by = Object.fromEntries(r1.map((x) => [x.pole, x]));
  assert.deepEqual([by['CC-9009'].kind, by['CC-9009'].closures, by['CC-9012'].closures], ['proposed', { up: 'none', dn: 'existing', rec: { up: 'none', dn: 'existing' } }, { up: 'none', dn: 'new', rec: { up: 'none', dn: 'new' } }], 'from the records');
  assert.deepEqual([by['CC-9009'].texts.cloDn, by['CC-9009'].texts.loopDn, by['CC-9009'].texts.loop, by['CC-9012'].texts.cloDn, by['CC-9012'].texts.loop, by['CC-9012'].texts.clo], ['EXISTING CLOSURE INSIDE MH-0003', 'PROPOSED 20m LOOP', 'PROPOSED 15m LOOP', 'PROPOSED CLOSURE INSIDE HH-01', 'PROPOSED LOOP', undefined], 'named; the loop as the plan writes it (none there: no length)');
  assert.equal(W1.calls.domeClosure.length, 2, 'the CEF\'s dome closure in each pit'); assert.equal(W1.calls.pit.length, 2);
  const pg1 = read(W1.out.text).ents('RISER DETAIL'), T1 = texts(pg1).join(' ');
  for (const w of ['EXISTING CLOSURE INSIDE', 'PROPOSED 20m LOOP', 'PROPOSED 15m LOOP', 'PROPOSED LOOP']) assert.ok(T1.includes(w), `${w}: ${T1}`);
  // as set: CC-9009 an existing riser, a new closure above, none below (scenario 1 on an existing riser); CC-9012 both, existing above and below (scenario 3)
  const j2 = j0(); j2.pts.find((p) => p.id === 's9').riserDet = { show: 'page', kind: 'existing', cloUp: 'new', cloDn: 'none' }; j2.pts.find((p) => p.id === 's12').riserDet = { show: 'page', cloUp: 'existing', cloDn: 'existing' };
  const W2 = watchIso(() => T.build(SEED_F, j2)), b2 = Object.fromEntries(W2.out.report.riserDetails.map((x) => [x.pole, x]));
  assert.deepEqual([b2['CC-9009'].kind, b2['CC-9009'].closures.up, b2['CC-9009'].closures.dn, b2['CC-9012'].closures.up, b2['CC-9012'].closures.dn], ['existing', 'new', 'none', 'existing', 'existing']);
  assert.deepEqual(['guard', 'pipe', 'enc', 'cd', 'fib', 'clo'].map((k) => b2['CC-9009'].texts[k]), ['EXISTING U-GUARD, 1.9m', 'EXISTING %%c114.3mm G.I. RISER PIPE, 2.7m', 'EXISTING CONCRETE ENCASEMENT, 0.47 x 0.47 x 1.73m', 'EXISTING %%c114.3mm PVC CONDUIT, 31m TO MH-0003', 'PROPOSED 144C FOC INSIDE EXISTING RISER AND CONDUIT', 'PROPOSED CLOSURE'], 'an existing riser: all of it existing, the fiber the only new');
  assert.deepEqual([b2['CC-9012'].texts.clo, b2['CC-9012'].texts.cloDn, b2['CC-9012'].texts.fib], ['EXISTING CLOSURE', 'EXISTING CLOSURE INSIDE HH-01', undefined]);
  assert.equal(W2.calls.domeClosure.length, 3, 'CC-9009 above; CC-9012 above and below');
  assert.deepEqual(W2.calls.domeClosure.map((a) => a[3]).sort(), ['ex', 'ex', 'pp'], 'new red, existing as existing');
  assert.deepEqual(W2.calls.riserKit.map((a) => a[6]), ['ex', 'pp'], 'the riser kit: existing (CC-9009), proposed (CC-9012)'); assert.deepEqual(W2.calls.elbow2.map((a) => a[6]), ['hd', 'hp'], 'its bend below the ground: existing, proposed');
  // drawn: an existing riser's parts on the existing layer; its new fiber, loop and new closure red
  const pg2 = read(W2.out.text).ents('RISER DETAIL'), ly = (k) => pg2.filter((r) => g(r, 8) === k).length, pr1 = pg1.filter((r) => g(r, 8) === 'PLAN DETAIL PROPOSED').length;
  assert.ok(ly('PLAN DETAIL EXISTING') > pg1.filter((r) => g(r, 8) === 'PLAN DETAIL EXISTING').length + 15 && ly('PLAN DETAIL PROPOSED') < pr1, `existing: ${ly('PLAN DETAIL EXISTING')}, proposed ${ly('PLAN DETAIL PROPOSED')} (was ${pr1})`);
  // none set and none recorded: no closure; the loop still there (the owner: "it should have a loop whether or not there is a closure")
  const j3 = riserJob({ det: { s9: { cloUp: 'none', cloDn: 'none' } } }), W3 = watchIso(() => T.build(SEED_F, j3)), c3 = W3.out.report.riserDetails.find((x) => x.pole === 'CC-9009');
  assert.deepEqual([c3.closures.up, c3.closures.dn, c3.texts.loop, c3.texts.clo, c3.texts.cloDn], ['none', 'none', 'PROPOSED LOOP', undefined, undefined]); assert.equal(W3.calls.domeClosure.length, 0);
  assert.ok(texts(read(W3.out.text).ents('RISER DETAIL')).filter((t) => t === 'PROPOSED LOOP').length === 2, 'each detail its loop');
  // a riser to no pit: no closure below whatever is set
  const six = T.build(SEED, sixJob({ det: { s4: { cloDn: 'new' } } })).report.riserDetails.find((x) => x.pole === 'CC-9004'); assert.deepEqual([six.closures.dn, six.texts.cloDn], [null, undefined]);
});

test('(beta 7.20) its labels: on the plan each one an item of the Drawing (its words, place, size, colour, hidden), with the detail where it goes; the same words on its own sheet', () => {
  const pj = (o2, sh) => riserJob({ det: { s9: { show: sh || 'plan' }, s12: { show: 'none' } }, job: o2 }), it = (b, id) => b.report.movable.find((m) => m.id === id);
  const b0 = T.build(SEED, pj()), det = it(b0, 'riser:s9'), L0 = b0.report.movable.filter((m) => m.kind === 'riserlbl'), ids = L0.map((m) => m.id);
  for (const k of ['title', 'nts', 'gl', 'pole', 'guard', 'pipe', 'enc', 'cd', 'to', 'loop']) assert.ok(ids.includes(`rdl:s9:${k}`), `rdl:s9:${k}: ${ids}`);
  assert.deepEqual(det.with, ids, 'carried with the detail'); assert.ok(L0.every((m) => m.handles.every((h) => !det.handles.includes(h))), 'each entity one item\'s only');
  for (const m of L0) { assert.deepEqual([m.point, m.anchor, m.can.move, m.can.text, m.can.color, m.del.how, m.src.every((x) => x === null)], ['s9', [det.box[0], det.box[1]], true, true, true, 'hide', true], `${m.id}: from the detail's middle, edited on the plan only`); }
  assert.deepEqual(it(b0, 'rdl:s9:pole').text, ['EXISTING POLE CC-9009']); assert.deepEqual(b0.report.riserDetails.find((x) => x.id === 's9').labels, ids.map((x) => x.split(':')[2]).sort((a, b) => ['title', 'nts', 'gl', 'pole', 'guard', 'pipe', 'enc', 'cd', 'to', 'clo', 'cloDn', 'loop', 'loopDn', 'fib'].indexOf(a) - ['title', 'nts', 'gl', 'pole', 'guard', 'pipe', 'enc', 'cd', 'to', 'clo', 'cloDn', 'loop', 'loopDn', 'fib'].indexOf(b)));
  // edited on the Drawing (job.text, pins, style, hide, as the Drawing keeps its items' edits)
  const lp = it(b0, 'rdl:s9:loop'), at = [lp.box[0] - lp.anchor[0] - 25, lp.box[1] - lp.anchor[1] + 12], gd0 = it(b0, 'rdl:s9:guard');
  const job = { text: { 'rdl:s9:pole': ['EXISTING CONCRETE POLE', 'CC-9009'] }, pins: { 'rdl:s9:loop': { at } }, style: { 'rdl:s9:guard': { h: 1.5, color: 3 } }, hide: ['rdl:s9:nts'] };
  const b1 = T.build(SEED, pj(job)), M1 = read(b1.text).ents('Model'), byH = new Map(M1.map((r) => [g(r, 5), r])), ents = (m) => m.handles.map((h) => byH.get(h)).filter(Boolean);
  assert.deepEqual(it(b1, 'rdl:s9:pole').text, ['EXISTING CONCRETE POLE', 'CC-9009'], 'its words'); assert.ok(texts(M1).includes('EXISTING CONCRETE POLE') && !texts(M1).includes('EXISTING POLE CC-9009'));
  const lp1 = it(b1, 'rdl:s9:loop'); assert.deepEqual([lp1.how, +(lp1.box[0] - lp1.anchor[0]).toFixed(2), +(lp1.box[1] - lp1.anchor[1]).toFixed(2)], ['by hand', +at[0].toFixed(2), +at[1].toFixed(2)], 'where it was put');
  const tipOf = (b, m) => { const sd = read(b.text).ents('Model').find((r) => typ(r) === 'SOLID' && m.handles.includes(g(r, 5))); return [+g(sd, 10), +g(sd, 20)]; };
  { const t0 = tipOf(b0, lp), t1 = tipOf(b1, lp1), ln = ents(lp1).find((r) => typ(r) === 'LWPOLYLINE'), X = ln.filter((q) => q[0] === 10).map((q) => +q[1]), Y = ln.filter((q) => q[0] === 20).map((q) => +q[1]);
    assert.ok(Math.hypot(t0[0] - t1[0], t0[1] - t1[1]) < 1e-3, 'its arrow still at its part'); assert.equal(X.length, 2, 'its leader drawn again, straight');
    assert.ok(Math.abs(X[1] - lp1.box[0]) <= lp1.box[2] / 2 + 1.5 && Math.abs(Y[1] - lp1.box[1]) <= lp1.box[3] / 2 + 1.5, 'from its texts\' edge'); }
  const gd1 = it(b1, 'rdl:s9:guard'); assert.ok(Math.abs(gd1.box[2] / gd0.box[2] - 1.5) < 0.02, `1.5 times as large: ${gd0.box[2]} → ${gd1.box[2]}`); assert.ok(ents(gd1).filter((r) => typ(r) === 'TEXT').every((r) => +g(r, 62) === 3), 'its colour');
  const nt = it(b1, 'rdl:s9:nts'); assert.deepEqual([nt.hidden, nt.handles.length], [true, 0], 'hidden: listed, nothing drawn'); assert.ok(!texts(M1).includes('NOT TO SCALE'));
  // the detail moved (its pin): its labels with it, the one placed by hand too
  const b2 = T.build(SEED, pj({ ...job, pins: { ...job.pins, 'riser:s9': { at: [-45, -40] } } })), d1 = it(b1, 'riser:s9'), d2 = it(b2, 'riser:s9'), dv = [d2.box[0] - d1.box[0], d2.box[1] - d1.box[1]];
  for (const id of ['rdl:s9:pole', 'rdl:s9:loop', 'rdl:s9:title']) { const a = it(b1, id), b = it(b2, id); assert.ok(Math.abs(b.box[0] - a.box[0] - dv[0]) < 1e-6 && Math.abs(b.box[1] - a.box[1] - dv[1]) < 1e-6, `${id}: with it`); }
  assert.equal(sha(T.build(SEED, pj(job)).text), sha(b1.text), 'made again: the same');
  // on its own sheet: its words, its size and colour, the hidden one left out (where it goes: as laid out)
  const p0 = read(T.build(SEED_F, pj(null, 'page')).text).ents('RISER DETAIL'), p1 = read(T.build(SEED_F, pj(job, 'page')).text).ents('RISER DETAIL'), T0 = texts(p0), T1 = texts(p1);
  assert.ok(T1.includes('EXISTING CONCRETE POLE') && T1.includes('CC-9009') && !T1.includes('EXISTING POLE CC-9009'), 'its words');
  assert.deepEqual([T0.filter((t) => t === 'NOT TO SCALE').length, T1.filter((t) => t === 'NOT TO SCALE').length], [2, 1], 'NOT TO SCALE hidden under its title (the sheet\'s scale field keeps its own)');
  const gt = p1.filter((r) => typ(r) === 'TEXT' && /U-GUARD/.test(g(r, 1, ''))), gt0 = p0.find((r) => typ(r) === 'TEXT' && /U-GUARD/.test(g(r, 1, '')));
  assert.ok(gt.length && gt.every((r) => +g(r, 62) === 3) && Math.abs(+g(gt[0], 40) / +g(gt0, 40) - 1.5) < 1e-6, 'its colour and size');
  // a long line typed (the pole's form): broken to the column's width, as the plan's own
  const b4 = T.build(SEED, pj({ text: { 'rdl:s9:enc': ['EXISTING CONCRETE ENCASEMENT OF THE POLE, 0.47 x 0.47 x 1.73m'] } })); assert.ok(it(b4, 'rdl:s9:enc').text.length >= 2, JSON.stringify(it(b4, 'rdl:s9:enc').text));
});

test('the kit: PLAN DETAIL and its layers in the starting kit and the STYLE KEY; the detail drawn in them; a drafter\'s change restyles it', () => {
  const KIT = T.withKit(KS), k = T.kitOf(KIT), kt = k.text.find((x) => x.name === 'PLAN DETAIL');
  assert.ok(kt && kt.has && kt.font === 'arial.ttf' && kt.annotative, JSON.stringify(kt));
  assert.deepEqual(k.layers.filter((x) => /^PLAN DETAIL/.test(x.name)).map((x) => [x.name, x.has, x.color, x.lw]), [['PLAN DETAIL', true, 7, 18], ['PLAN DETAIL PROPOSED', true, 1, 35], ['PLAN DETAIL EXISTING', true, 5, 25]]);
  const KEY = read(KIT).ents('STYLE KEY'); for (const n of ['PLAN DETAIL', 'PLAN DETAIL PROPOSED', 'PLAN DETAIL EXISTING', 'RISER DETAIL']) assert.ok(texts(KEY).includes(n), `the STYLE KEY: ${n}`);
  const pl = read(T.build(KIT, riserJob()).text), pg = pl.ents('RISER DETAIL');
  assert.ok(pg.filter((r) => typ(r) === 'TEXT' && /RISER DETAIL|PROPOSED|EXISTING|GROUND/.test(g(r, 1, ''))).every((r) => g(r, 7) === 'PLAN DETAIL'), 'its texts in PLAN DETAIL');
  // a drafter's kit: the proposed parts magenta, the texts 4 mm printed (annotative: the title that high, the labels in proportion)
  const d = new T.Doc(KIT), TB = d.sec('TABLES').recs, set = (r, c, v) => { const i = r.findIndex((q, j) => j > 0 && q[0] === c); if (i > 0) r[i][1] = String(v); };
  set(TB.find((r) => typ(r) === 'LAYER' && g(r, 2) === 'PLAN DETAIL PROPOSED'), 62, '     6'); set(TB.find((r) => typ(r) === 'STYLE' && g(r, 2) === 'PLAN DETAIL'), 40, '4.0');
  const B2 = T.build(d.text(), riserJob()), p2 = read(B2.text), pg2 = p2.ents('RISER DETAIL'), title = (E) => E.find((r) => typ(r) === 'TEXT' && /^%%uRISER DETAIL/.test(g(r, 1, ''))), lbl = (E) => E.find((r) => typ(r) === 'TEXT' && g(r, 1) === 'GROUND LINE');
  assert.equal(+g(p2.layer('PLAN DETAIL PROPOSED'), 62), 6); assert.ok(pg2.filter((r) => g(r, 8) === 'PLAN DETAIL PROPOSED').every((r) => g(r, 62) == null), 'BYLAYER: magenta');
  const r0 = +g(title(pg), 40) / +g(lbl(pg), 40), r1 = +g(title(pg2), 40) / +g(lbl(pg2), 40);
  assert.ok(Math.abs(r0 - r1) < 1e-5, 'the other texts in proportion'); assert.ok(+g(title(pg2), 40) > +g(title(pg), 40) * 1.12, `the title larger: ${g(title(pg), 40)} → ${g(title(pg2), 40)}`);
  assert.ok(texts(pg2).includes('PROPOSED U-GUARD,') && texts(pg2).includes('1.9m'), 'a label wider than its room: on two lines');
  // without the kit (the made-up template): its layers added with the kit's look, only when a detail is drawn
  const t0 = read(T.build(SEED, riserJob({ det: { s9: { show: 'none' }, s12: { show: 'none' } } })).text);
  assert.equal(t0.layer('PLAN DETAIL'), undefined, 'none drawn: no layer added');
});

test('(beta 7.22) a riser on a concrete service entrance post: built-in conduits or G.I. pipes side by side, existing or proposed; its detail, its words, its square on the plan', () => {
  // CC-9009 (existing record) on a post with 2 G.I. pipes, a new closure; CC-9012 (made proposed) on a post with its conduits built in
  const job = (o) => { const j = riserJob({ det: { s9: { post: 'pipe', pipes: 2, cloUp: 'new', ...((o || {}).s9 || {}) }, s12: { post: 'conduit', show: 'page', ...((o || {}).s12 || {}) } } }); Object.assign(j.pts.find((p) => p.id === 's12'), { status: 'Proposed' }); return j; };
  const W = watchIso(() => T.build(SEED_F, job())), R = W.out.report.riserDetails, d9 = R.find((x) => x.pole === 'CC-9009'), d12 = R.find((x) => x.pole === 'CC-9012');
  assert.deepEqual([d9.post, d12.post], [{ kind: 'pipe', n: 2, w: 0.3, h: 6, existing: true }, { kind: 'conduit', n: 2, w: 0.3, h: 6, existing: false }], 'the post as recorded (built-in: as many conduits as the conduit\'s runs)');
  assert.deepEqual(['title', 'pole', 'pipe', 'cd', 'clo'].map((k) => d9.texts[k]), ['RISER DETAIL – ENTRANCE POST CC-9009', 'EXISTING CONCRETE SERVICE ENTRANCE POST', 'PROPOSED 2 x %%c50mm G.I. PIPE ON POST, 3.0m, W/ WEATHERHEAD', 'PROPOSED %%c114.3mm PVC CONDUIT, 31m TO MH-0003', 'PROPOSED CLOSURE']);
  assert.deepEqual(['pole', 'pipe', 'cd'].map((k) => d12.texts[k]), ['PROPOSED CONCRETE SERVICE ENTRANCE POST', 'PROPOSED 2 x %%c114.3mm BUILT-IN ENTRANCE CONDUITS', 'PROPOSED 2 x %%c114.3mm PVC CONDUIT, 21m TO HH-01']);
  for (const d of [d9, d12]) { assert.ok(!('guard' in d.texts) && !('enc' in d.texts), 'no U-guard, no encasement'); assert.ok(!d.labels.includes('guard') && !d.labels.includes('enc') && d.labels.includes('pipe') && d.labels.includes('pole'), d.labels.join(',')); }
  assert.deepEqual([d9.sizes.pipeD, d9.sizes.pipeL], ['50', 3], 'a post\'s G.I. pipe: 50 mm, 3 m unless typed');
  // the model: the post's kit (its kind, how many, its pipes 3 m, drawn at least 80 mm to read), no riser kit; the bend under it
  assert.equal(W.calls.riserKit.length, 0, 'no riser kit on a post'); assert.equal(W.calls.elbow2.length, 2);
  const pk = W.calls.postKit.map((a) => ({ kind: a[4].kind, n: a[4].n, top: a[4].top, r: +a[4].r.toFixed(3), bare: a[4].bare, lay: a[5], kl: a[6] }));
  assert.deepEqual(pk, [{ kind: 'pipe', n: 2, top: 3, r: 0.04, bare: true, lay: 'ex', kl: 'pp' }, { kind: 'conduit', n: 2, top: 6, r: 0.057, bare: true, lay: 'pp', kl: 'pp' }], 'CC-9009 (route order first): the existing post, its new pipes; CC-9012: the proposed post');
  // drawn on its sheet: the post's lines, its built-in conduits dashed inside it; its words
  const pg = read(W.out.text).ents('RISER DETAIL'), tx = texts(pg).join(' ');
  for (const w of ['ENTRANCE POST CC-9009', 'G.I. PIPE ON POST', 'BUILT-IN ENTRANCE', 'CONCRETE SERVICE']) assert.ok(tx.includes(w), `${w}: ${tx}`);
  assert.ok(!/U-GUARD|ENCASEMENT|RISER PIPE/.test(tx), 'no riser pipe, U-guard or encasement words');
  // existing riser (set): its pipes existing, the new fiber in them; built-in conduits of an existing post: existing unless set
  const W2 = watchIso(() => T.build(SEED_F, job({ s9: { kind: 'existing', pipes: 3, pipeD: 80, pipeL: 2.4 } }))), R2 = W2.out.report.riserDetails, e9 = R2.find((x) => x.pole === 'CC-9009');
  assert.deepEqual([e9.kind, e9.texts.pipe, e9.texts.fib], ['existing', 'EXISTING 3 x %%c80mm G.I. PIPE ON POST, 2.4m, W/ WEATHERHEAD', 'PROPOSED 144C FOC INSIDE EXISTING G.I. PIPE AND CONDUIT']);
  assert.deepEqual(W2.calls.postKit.map((a) => [a[4].n, a[6]]), [[3, 'ex'], [2, 'pp']]);
  const j3 = job(); Object.assign(j3.pts.find((p) => p.id === 's12'), { status: 'Existing' }); const e12 = T.build(SEED_F, j3).report.riserDetails.find((x) => x.pole === 'CC-9012');
  assert.deepEqual([e12.kind, e12.post.existing, e12.texts.pipe], ['existing', true, 'EXISTING 2 x %%c114.3mm BUILT-IN ENTRANCE CONDUITS'], 'an existing post\'s built-in conduits: existing');
  // on the plan: its own square symbol, the post's words in its details; its symbol and details the Drawing's items as a pole's; with its detail on the plan, its labels items too
  const B = T.build(SEED, job({ s9: { show: 'plan' }, s12: { show: 'none' } })), M = read(B.text).ents('Model'), ins = M.filter((r) => typ(r) === 'INSERT' && g(r, 2) === 'G-ESAA ENTRANCE POST');
  assert.equal(ins.length, 2, 'a square for each post'); assert.ok(read(B.text).S.blocks.has('G-ESAA ENTRANCE POST'));
  const mv = (id) => B.report.movable.find((m) => m.id === id);
  assert.deepEqual([mv('pole:s9').kind, mv('pole:s9').handles.length, mv('pole:s12').kind], ['pole', 1, 'pole'], 'its symbol an item of the Drawing, as a pole\'s');
  assert.deepEqual([mv('lbl:s9').text.slice(0, 2), mv('lbl:s12').text.slice(0, 2)], [['EX. ENTRANCE POST', 'CC-9009'], ['PROP. ENTRANCE POST', 'CC-9012']], 'its words');
  assert.ok(['rdl:s9:pole', 'rdl:s9:pipe', 'rdl:s9:title'].every((id) => mv(id)) && !mv('rdl:s9:guard') && !mv('rdl:s9:enc'), 'its detail\'s labels: items of the Drawing');
  assert.deepEqual(mv('rdl:s9:pole').text, ['EXISTING CONCRETE', 'SERVICE ENTRANCE POST']);
  assert.ok(!texts(M).some((t) => /^PROP\.POLE CC-9012/.test(t)), 'not a proposed pole');
  // Tidy: the post's words first
  const jt = job({ s9: { show: 'none' }, s12: { show: 'none' } }); jt.labels = 'tidy'; assert.deepEqual(T.build(SEED, jt).report.movable.find((m) => m.id === 'lbl:s9').text.slice(0, 2), ['EX. ENTRANCE POST', 'CC-9009']);
  // the post's sizes as the form shows them (app.js POST_SZ and the post's pipe hints) are the builder's
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), line = /const POST_SZ = (\[[^\n]*?\]\]);/.exec(app), PS = T.postStd(); assert.ok(line, 'the form\'s post sizes');
  const SZ = Object.fromEntries(JSON.parse(line[1].replace(/'/g, '"')).map(([k, , v]) => [k, v])); assert.deepEqual([+SZ.postW, +SZ.postH], [PS.postW, PS.postH]);
  assert.ok(app.includes(`onNow === 'pipe' ? '${PS.pipeD}' : ''`) && app.includes(`[['pipeL', 'G.I. pipe, m', '${PS.pipeL}']]`), 'the G.I. pipe\'s hints');
  assert.deepEqual([ISO.POST.w, ISO.POST.h, ISO.POST.pipe, ISO.POST.pipeL], [PS.postW, PS.postH, PS.pipeD, PS.pipeL], 'the model\'s usual post');
  // ezdxf: the plan with the posts' symbols and the detail sheet valid (when Python has ezdxf)
  const { spawnSync } = require('node:child_process'), os = require('node:os');
  for (const py of [process.env.GESAA_PY, 'python3'].filter(Boolean)) {
    if (spawnSync(py, ['-c', 'import ezdxf'], { encoding: 'utf8' }).status !== 0) continue;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gesaa-post-')); try { for (const [nm, t] of [['plan', B.text], ['sheet', W.out.text]]) { const f = path.join(dir, `${nm}.dxf`); fs.writeFileSync(f, t);
      const r = spawnSync(py, ['-I', '-c', 'import sys, ezdxf\nfrom ezdxf import recover\ndoc, a = recover.readfile(sys.argv[1])\nb = doc.audit()\nprint(len(b.errors))', f], { encoding: 'utf8' }); assert.equal((r.stdout || '').trim(), '0', `ezdxf audit ${nm}: ${r.stdout}${r.stderr}`); } } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    break;
  }
});

/* (beta 7.51, riser detail) the owner (11 Dec, on a sheet with two risers whose conduit had no length and no end): "the details must include what was drawn on the
   plan.. it should have a riser pole+conduits+HH/MH/SB and other details". A riser ticked by hand with no underground cable of its own: its end the handhole,
   manhole or service box a cable at the pole goes to (whatever the cable), else the nearest of those within 30 m (the length the pins' distance; said in the
   report); nothing near: no end, and the report says what to draw. A riser found from its cables: as before (the tests above). */
test('(beta 7.51) a riser by hand with no underground cable: its conduit to the pit its cable goes to, else to the nearest pit within 30 m; none: said', () => {
  const j = riserJob(), at = (id) => j.pts.find((p) => p.id === id), add = (id, el, E, N, x) => { const q = { id, el, status: 'Proposed', E, N, ...ll(E, N), ...x }; j.pts.push(q); return q; };
  for (const id of ['s2', 's4', 's10']) Object.assign(at(id), { status: 'Existing', label1: '', riser: true });
  const h2 = add('h2', 'Handhole', at('s10').E + 8, at('s10').N + 3, { poleId: 'HH-0042' }); // (a cable recorded as an aerial one goes down to it)
  j.spans.push({ ia: 's10', ib: 'h2', a: [at('s10').E, at('s10').N], b: [h2.E, h2.N], len: 8.5, lenW: 9, cable: 'F12' });
  add('m2', 'Manhole', at('s4').E + 12, at('s4').N, { poleId: 'MH-0050', status: 'Existing', boxClo: 'New' }); // (12 m from CC-9004, no cable between them)
  add('sb2', 'Service box', at('s2').E, at('s2').N - 45, { poleId: 'SB-0090' }); // (45 m from CC-9002: too far to be its own)
  const t = T.build(SEED, j), by = Object.fromEntries(t.report.riserDetails.map((q) => [q.pole, q]));
  assert.deepEqual([by['CC-9010'].to.kind, by['CC-9010'].to.point, by['CC-9010'].texts.cd, by['CC-9010'].texts.to, by['CC-9010'].sizes.cdFrom], ['hh', 'h2', 'PROPOSED 2 x %%c114.3mm PVC CONDUIT, 9m TO HH-0042', 'PROPOSED HANDHOLE HH-0042', 'plan'], 'the pit its cable goes to, the plan\'s length for that span');
  assert.deepEqual([by['CC-9004'].to.kind, by['CC-9004'].to.point, by['CC-9004'].texts.cd, by['CC-9004'].texts.to, by['CC-9004'].sizes.cdFrom], ['mh', 'm2', 'PROPOSED 2 x %%c114.3mm PVC CONDUIT, 12m TO MH-0050', 'EXISTING MANHOLE MH-0050', 'near'], 'the nearest pit within 30 m, the pins\' distance');
  assert.deepEqual([by['CC-9004'].closures.dn, by['CC-9004'].texts.cloDn], ['new', 'PROPOSED CLOSURE INSIDE MH-0050'], 'and the closure recorded in that pit');
  assert.deepEqual([by['CC-9002'].to, by['CC-9002'].texts.cd, by['CC-9002'].sizes.cdL], [null, 'PROPOSED 2 x %%c114.3mm PVC CONDUIT', null], 'a pit 45 m away is not its own');
  const N = t.report.notes.filter((s) => /^Riser details? with/.test(s));
  assert.deepEqual(N, ['Riser detail with the conduit to the nearest handhole, manhole or service box (no cable is drawn between them; the length is the distance between the two pins): CC-9004 to MH-0050',
    'Riser detail with no conduit length or end point (nothing underground is linked to the pole): CC-9002: draw the cable from the pole to its handhole, manhole, service box or site, or type the conduit\'s length in the pole\'s form']);
  assert.deepEqual([by['CC-9012'].to.kind, by['CC-9012'].sizes.cdFrom, by['CC-9009'].texts.cd], ['hh', 'plan', 'PROPOSED %%c114.3mm PVC CONDUIT, 31m TO MH-0003'], 'a riser with its own underground cable: as before');
  const typed = riserJob(); Object.assign(typed.pts.find((p) => p.id === 's10'), { status: 'Existing', label1: '', riser: true, riserDet: { cdL: 14 } });
  assert.ok(!T.build(SEED, typed).report.notes.some((s) => /no conduit length or end point/.test(s)), 'its length typed: nothing more to say');
  assert.ok(!T.build(SEED, riserJob()).report.notes.some((s) => /^Riser details? with/.test(s)), 'every riser with its own underground cable: no such note');
});

test('(beta 7.52) nothing set: an existing riser pole\'s detail on the plan (before: on its own sheet), a proposed one none; set to its own sheet: its sheet; the app\'s form and the plan agree', () => {
  // nothing set (a new record): on the plan, no sheet of its own; the very plan made with each one set to 'plan'
  const r = T.build(SEED_F, riserJob({ bare: true }));
  assert.deepEqual(r.report.riserDetails.map((x) => [x.pole, x.show, x.sheet || null]), [['CC-9009', 'plan', null], ['CC-9012', 'plan', null]]);
  assert.deepEqual(read(r.text).sheets.filter((n) => /^RISER DETAIL/.test(n)), [], 'no RISER DETAIL sheet');
  assert.ok(r.report.notes.some((n) => /^Riser details: 2 on the plan beside their poles/.test(n)), r.report.notes.filter((n) => /Riser/.test(n)).join(' | '));
  assert.equal(sha(r.text), sha(T.build(SEED_F, riserJob({ det: { s9: { show: 'plan' }, s12: { show: 'plan' } } })).text), 'as each one set to On the plan');
  // sizes typed and nothing else: still on the plan
  assert.deepEqual(T.build(SEED_F, riserJob({ bare: true, det: { s12: { pipeL: 3 } } })).report.riserDetails.map((x) => [x.pole, x.show]), [['CC-9009', 'plan'], ['CC-9012', 'plan']]);
  // a proposed riser pole: none, as before
  const j = riserJob({ bare: true }); Object.assign(j.pts.find((q) => q.id === 's12'), { status: 'Proposed', label1: 'PROP.POLE CC-9012' });
  assert.deepEqual(T.build(SEED_F, j).report.riserDetails.map((x) => [x.pole, x.show]), [['CC-9009', 'plan'], ['CC-9012', 'none']]);
  // one set to its own sheet: its sheet, the other still on the plan
  const q = T.build(SEED_F, riserJob({ bare: true, det: { s9: { show: 'page' } } }));
  assert.deepEqual(q.report.riserDetails.map((x) => [x.pole, x.show, x.sheet || null]), [['CC-9009', 'page', 'RISER DETAIL'], ['CC-9012', 'plan', null]]);
  assert.deepEqual(read(q.text).sheets.filter((n) => /^RISER DETAIL/.test(n)), ['RISER DETAIL']);
  // the app (the pole's form and the Drawing's tools show the default as chosen): the same rule as the plan's
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), m = /const riserShow = \(p, rd\) => \{[^\n]*?\['Proposed', 'New'\]\.includes\(p\.status\) \? '(\w+)' : '(\w+)'; \}/.exec(app);
  assert.deepEqual(m && [m[1], m[2]], ['none', 'plan'], 'app.js riserShow: none for a proposed pole, on the plan for an existing one');
});
