'use strict';
/* ---------- basics ---------- */
const { D2R, C30, clamp, num, STD, LOOPZ, CLOZ, bendR, PED, riserParts, rot2, rectAt, sqr, polyBox, hull, poleR: poleR0, GIR, POST } = GeCefIso;
/* (beta 7.22, entrance post) how far a pole's side is from its middle at a height (the model's poleR: it tapers); a concrete service entrance post's: half its width, all
   the way up (what is fastened to it, its closure, loop holder and bands, lies against it) */
const poleR = (pole, dz) => postOf(pole) ? postW(pole) / 2 : poleR0(pole, dz);      /* (beta 7.19, riser detail) the basics, the standard and the plan geometry the isometric model uses: in 20_isokit.js, shared with the As-plan's riser detail */
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const r1w = v => Math.round((+v || 0) * 10) / 10;      /* beta 6.6 (the owner: "yes always same with the CEF"): a length as the plan writes it, to 0.1 m */
const f0 = v => String(Math.round(v));
/* 2.45.1 / beta 6.9 (the owner: "Span Length allowances editable by user and default is 10%"; "the CEF must follow the same rules as the plan"):
   the span length allowance of the app's Plan style › Cables (APP.focPct, set by ui.js at start; 10 % unless the app says), on each UG cable's
   length as the CEF writes it (0.1 m): its run, up and down and inside, the loops apart; the allowance to 0.1 m, rounded (half up). Not on a
   cabin's inside sketch (its cable is part of the site's UG cable, which has it once), nor on the AE fiber (counted in the As-Plan). */
let ALLOW_PCT = 10;
function setAllowPct(v) { const n = v == null || v === '' ? NaN : +v; ALLOW_PCT = Number.isFinite(n) ? Math.max(0, Math.min(50, Math.round(n))) : 10; return ALLOW_PCT; }
/* beta 7.2 / 2.45.3 (the owner: "add loop to closure with holder"): the loop of the AE cable at a closure on a pole, coiled on its loop holder. Its
   length is the point's loop where the user chose one; else the app's standard loop at a closure, as the As-Plan has it (a pole with a hybrid closure
   has its own loop: the admin's pole loop length, 15 m unless set; 10 m on a light cable). LOOP_M is set by ui.js from the app (APP.mloopLen). */
let LOOP_M = 15;
function setLoopM(v) { const n = v == null || v === '' ? NaN : +v; LOOP_M = Number.isFinite(n) && n > 0 ? Math.min(100, n) : 15; return LOOP_M; }
const cloLoopLen = R => /LIGHT/i.test(String(((R || {}).ae || {}).cable || '')) ? 10 : LOOP_M;
const loopName = len => 'PROPOSED ' + f2(len) + 'm LOOP ON LOOP HOLDER', LOOPBAND = 'SS BAND & BUCKLE (2)';      /* (beta 7.2: PROPOSED 15m LOOP W/ HOLDER; before: LOOP HOLDER W/ 15m LOOP) beta 7.3 / 2.45.5: the loop holder is a snowshoe, strapped with two stainless steel bands */
const allowOf = L => Math.round(Math.round((+L || 0) * 10) * ALLOW_PCT / 100) / 10;      /* (in tenths, whole numbers: 28.5 m at 10 % is 2.9 m) */
const snap = v => Math.round(v * 10) / 10;
const uid = () => 'e' + Math.random().toString(36).slice(2, 8);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const f2 = v => String(Math.round(v * 100) / 100);
const r3 = v => Math.round(v * 1000) / 1000;
const HELV = [278,278,355,556,556,889,667,222,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,222,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
const CAP = 0.718;
/* (beta 7.15, CEF template) the client's text size factor (its template's look, text.scale) while the sheets are laid out on its sheet
   (50_export.js, tplSheets): every text is drawn that much larger and measured so, so that a text fitted to its room still fits. 1 otherwise. */
let TXK = 1;
/* width of a text whose capital letters are h high */
function textW(s, h) { let w = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); w += (c >= 32 && c <= 126) ? HELV[c - 32] : 600; } return TXK === 1 ? w / 1000 * h / CAP : w / 1000 * h / CAP * TXK; }
function wrap(s, n) { const out = []; for (const para of String(s).split('\n')) { let cur = ''; for (const w of para.split(' ')) { if (cur && (cur + ' ' + w).length > n) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } out.push(cur); } return out; }
/* (stage 37, item 138, Edit text) a name's format, as the As-Plan's Text format and the splicing details' Edit text: its font (fnt: '' Helvetica, Arial in
   CAD; 'narrow' Helvetica at 0.82 of its width, Arial Narrow; 'times' Times; 'courier' Courier), bold, italic, underline, colour, shadow, alignment, wrap width
   and line spacing. Widths: the PDF fonts' AFM widths (ASCII 32-126, of 1000); h is the capitals' height in every font. Italic is as wide as upright. */
const TIMESW = [250,333,408,500,500,833,778,180,333,333,500,564,250,333,250,278,500,500,500,500,500,500,500,500,500,500,278,278,564,564,564,444,921,722,667,667,722,611,556,722,722,333,389,722,611,889,722,722,556,722,667,556,611,722,722,944,722,722,611,333,278,333,469,500,333,444,500,444,500,444,333,500,500,278,278,500,278,778,500,500,500,500,333,389,278,500,500,722,500,500,444,480,200,480,541];
const TIMESBW = [250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,556,556,444,389,333,556,500,722,500,500,444,394,220,394,520];
const FCAP = f => f === 'times' ? 0.662 : f === 'courier' ? 0.571 : CAP;
/** the width of a text in its format F (null: as before, Helvetica; bold 6 % wider) */
function fmtW(s, h, bold, F) {
  const f = F && F.fnt; if (!f || f === 'narrow') return textW(s, h) * (bold ? 1.06 : 1) * (f === 'narrow' ? 0.82 : 1);
  const T = f === 'times' ? (bold ? TIMESBW : TIMESW) : null; let w = 0; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); w += T && c >= 32 && c <= 126 ? T[c - 32] : 600; } return w / 1000 * h / FCAP(f) * TXK;
}
/** lines broken where the text has its own line breaks, and (wd > 0) at spaces where a line is wider than wd (in capitals' heights) */
function wrapW(lines, wd, bold, F) {
  const out = []; for (const s0 of lines) for (const s of String(s0).split('\n')) {
    if (!(wd > 0)) { out.push(s); continue; } let cur = '';
    for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && fmtW(t, 1, bold, F) / TXK > wd) { out.push(cur); cur = w; } else cur = t; }
    out.push(cur);
  }
  return out;
}

/* ---------- layers: [DXF name, AutoCAD colour, dashed, screen colour variable, PDF rgb, line weight mm] ---------- */
const LAYERS = {
  dt: ['CEF-DETAIL', 9, 0, '--d-dim', [0.55, 0.59, 0.65], 0.10],
  bl: ['BLDG_LAYOUT', 7, 0, '--d-ink', [0.10, 0.13, 0.17], 0.30],
  tw: ['CEF-TOWER', 8, 0, '--d-tower', [0.25, 0.29, 0.36], 0.18],
  eq: ['ODC', 161, 0, '--d-exis', [0.14, 0.40, 0.78], 0.30],
  ex: ['CEF-EXISTING', 5, 0, '--d-exis', [0.14, 0.40, 0.78], 0.30],
  ld: ['LADDER', 3, 0, '--d-ladder', [0.13, 0.52, 0.34], 0.18],
  pp: ['CEF-PROPOSED', 1, 0, '--d-prop', [0.82, 0.19, 0.16], 0.35],
  pt: ['CEF-PROPOSED-DETAIL', 1, 0, '--d-prop', [0.82, 0.19, 0.16], 0.13],      /* beta 7.3 / 2.45.5: the fine line work of a proposed fitting (the loop holder and its loop), as a detail drawing has it */
  ug: ['P-UG_FOC', 12, 0, '--d-prop', [0.82, 0.19, 0.16], 0.60],
  ae: ['P-AERIAL_FOC', 12, 1, '--d-prop', [0.82, 0.19, 0.16], 0.50],
  tx: ['CEF-TEXT', 7, 0, '--d-ink', [0.10, 0.13, 0.17], 0.15],
  tp: ['CEF-TEXT-PROPOSED', 1, 0, '--d-prop', [0.82, 0.19, 0.16], 0.15],
  dm: ['CEF-DIM', 8, 0, '--d-dim', [0.42, 0.46, 0.53], 0.13],
  ln: ['CEF-LENGTH', 1, 0, '--d-prop', [0.82, 0.19, 0.16], 0.15],          /* the length of a piece of a proposed cable, conduit or trench: in red, as all that is proposed (beta 4.2; green before) */
  ph: ['CEF-PHOTO', 6, 0, '--d-photo', [0.48, 0.27, 0.84], 0.25],
  fr: ['CEF-FRAME', 7, 0, '--d-ink', [0.10, 0.13, 0.17], 0.35],
  lot: ['CEF-LOT', 8, 1, '--d-dim', [0.42, 0.46, 0.53], 0.18],
  hd: ['CEF-BELOW-GROUND', 5, 1, '--d-exis', [0.14, 0.40, 0.78], 0.13],
  hp: ['CEF-BELOW-GROUND-PROP', 1, 1, '--d-prop', [0.82, 0.19, 0.16], 0.13],
  fh: ['P-FOC-BEHIND', 12, 1, '--d-prop', [0.82, 0.19, 0.16], 0.25],
  nd: ['CEF-INSIDE', 5, 1, '--d-exis', [0.14, 0.40, 0.78], 0.18],             /* inside a cabin, seen through its walls */
  np: ['CEF-INSIDE-PROP', 1, 1, '--d-prop', [0.82, 0.19, 0.16], 0.18]
};

/* drawn on the screen only, never exported: what is outside a cabin while its inside is sketched, and what is inside it on the site sketch */
const SLAY = { gh: ['', 8, 1, '--d-ghost', [0.6, 0.65, 0.71], 0.16] };

/* ---------- what can be placed ---------- */
const UGD = 1.5, EXH = 0.4;                    /* the usual depth of anything buried; how far an exit conduit stands out of the ground */
/* service boxes of the standard: the frame as it shows at ground level, how deep the box goes, its inside size in mm, and how deep its conduit comes in */
const SBOX = { A1: { w: 0.8, d: 0.8, dp: 0.85, inn: '500x500x700', cd: 0.1 }, A2: { w: 0.8, d: 0.8, dp: 0.85, inn: '500x500x700', cd: 0.2 }, B1: { w: 1, d: 0.75, dp: 0.65, inn: '700x500x500', cd: 0.1 }, B2: { w: 1, d: 0.75, dp: 0.65, inn: '700x500x500', cd: 0.2 } };
const TYPES = {
  t3: { n: '3-legged tower', s: 'Tower', g: 'tower', w: 5, d: 5, th: 45 },
  t4: { n: '4-legged tower', s: 'Tower', g: 'tower', w: 6, d: 6, th: 50 },
  guy: { n: 'Guyed mast', s: 'Guyed mast', g: 'tower', w: 0.7, d: 0.7, th: 60, ar: 8 },
  mono: { n: 'Monopole', s: 'Monopole', g: 'tower', w: 1.2, d: 1.2, th: 30, rd: 1 },
  tad: { n: 'Tadpole', s: 'Tadpole', g: 'tower', w: 0.5, d: 0.5, th: 15, rd: 1 },      /* beta 4.2 (22:24): asked for as a kind of monopole. No drawing of one was to be found: it is drawn as its name says, a slim pole with a wider head for the antennas */
  palm: { n: 'Palm-tree tower', s: 'Palm tower', g: 'tower', w: 0.9, d: 0.9, th: 25, rd: 1 },
  ezm: { n: 'Easy macro pole', s: 'Easy macro', g: 'tower', w: 0.3, d: 0.3, th: 10, rd: 1 },
  rtp: { n: 'Rooftop pole', s: 'Rooftop pole', g: 'tower', w: 0.2, d: 0.2, th: 6, rd: 1 },
  rtt: { n: 'Rooftop mini tower', s: 'Mini tower', g: 'tower', w: 1.5, d: 1.5, th: 9 },
  cow: { n: 'Cell on wheels', s: 'COW', g: 'tower', w: 2.4, d: 6, th: 15 },
  pad: { n: 'Base pad', s: 'Base pad', g: 'equip', w: 4, d: 2.5, h: 0.3 },
  odc: { n: 'Outdoor cabinet', s: 'ODC', g: 'equip', w: 0.8, d: 0.8, h: 1.9, cn: 'ODC', num: 1 },
  cabin: { n: 'Cabin', s: 'Cabin', g: 'equip', w: 3, d: 4, h: 2.8, num: 1 },
  troom: { n: 'Telco room', s: 'Telco room', g: 'equip', w: 3, d: 3, h: 3, num: 1, cn: 'TELCO ROOM', as: 'cabin', set: { tr: 1 } },      /* (fix 47) the room of an in-building solution (IBS): a cabin in all but its name (el.tr), with no aircon unit on its wall to start with */
  gen: { n: 'Genset', s: 'Genset', g: 'equip', w: 2.4, d: 1.1, h: 1.4 },
  tank: { n: 'Fuel tank', s: 'Fuel tank', g: 'equip', w: 2.2, d: 1, h: 1.6 },
  box: { n: 'Other structure', s: 'Structure', g: 'equip', w: 1, d: 1, h: 1, cn: 'STRUCTURE' },
  epole: { n: 'Existing pole', s: 'Pole', g: 'equip', w: 0.27, d: 0.27, h: STD.poleUp, rd: 1, cn: 'POLE' },
  hh: { n: 'Hand hole', s: 'Hand hole', g: 'equip', w: 1, d: 1, h: 0.05, dp: UGD, cn: 'HH' },
  rpole: { n: 'Riser pole', s: 'Riser pole', g: 'foc', w: 0.27, d: 0.27, h: STD.poleUp, rd: 1, st: 'P' },
  odf: { n: 'ODF', s: 'ODF', g: 'foc', w: 0.5, d: 0.4, h: 0.4, st: 'P', size: '48F', ru: 2 },
  clo: { n: 'Hybrid closure', s: 'Closure', g: 'foc', w: 0.5, d: 0.3, h: 0.3, st: 'P', z: 0 },
  dnap: { n: 'Dummy NAP', s: 'Dummy NAP', g: 'foc', w: 0.3, d: 0.15, h: 0.4, st: 'P', z: 3, cn: 'DUMMY NAP' },      /* (14 Nov 17:00) the ODF of a small cell or an easy macro, on its pole. Its size and height are a start: the real ones are typed */
  sbox: { n: 'Service box', s: 'Service box', g: 'foc', w: 0.6, d: 0.6, h: 0.1, dp: UGD, st: 'P' },
  exit: { n: 'Exit conduit', s: 'Exit conduit', g: 'foc', w: STD.exitW, d: STD.exitW, h: EXH, st: 'P', cn: 'EXIT CONDUIT' },
  enc: { n: 'Concrete encasement', s: 'Encasement', g: 'foc', w: 0.6, d: 0.6, h: 0.6, st: 'P' },
  /* inside a cabin */
  rack: { n: 'Equipment rack', s: 'Rack', g: 'room', w: 0.6, d: 0.6, h: 2.05, num: 1 },
  orack: { n: 'Open rack (4-post)', s: 'Open rack', g: 'room', w: 0.6, d: 0.6, h: 2.05, num: 1, as: 'rack', set: { open: 1 } },      /* (fix 47) a rack with no walls and no doors: an open frame, posts only (el.open) */
  rack2: { n: '2-post rack', s: '2-post rack', cn: '2-POST OPEN RACK', g: 'room', w: 0.52, d: 0.38, h: 2.13, num: 1, as: 'rack', set: { open: 2 } },      /* (fix 48) a 2-post open relay rack (el.open 2): two posts on floor feet, a bar at the top and one at the foot, the equipment bolted between the posts. 19-inch: 0.52 m across, feet 0.38 m deep, 2.13 m (7 ft) tall */
  runit: { n: 'Rack equipment', s: 'Equipment', g: 'room', w: 0.48, d: 0.4, h: 0.09, ru: 2 },
  port: { n: 'Porthole', s: 'Porthole', g: 'room', w: 0.5, d: 0.1, h: 0.36, z: 2.35 },
  ac: { n: 'Aircon unit', s: 'Aircon', g: 'room', w: 0.8, d: 0.3, h: 0.6, z: 1.7, cn: 'AIRCON' }          /* the outdoor unit, on the outside of a cabin wall; z: its bottom above the floor */
};
/* how a piece of fiber runs. The AE fiber is always aerial. The UG fiber takes its run from what is drawn under it, or from what is set by hand. */
const LEG = {
  aerial: { n: 'Aerial (AE)', lay: 'ae' },
  ug: { n: 'Underground, new conduit (open trench)', lay: 'ug' },
  xug: { n: 'Underground, existing conduit', lay: 'ug' },
  ladder: { n: 'On cable ladder', lay: 'ug' },
  open: { n: 'In the open, nothing carries it', lay: 'ug' },
  liquid: { n: 'Liquid-tight flexible conduit', lay: 'ug' },
  wall: { n: 'On wall, with wall strap', lay: 'ug' }
};
/* lines the surveyor draws: z = usual height above ground, w = usual width or pipe size, dp = usual depth when buried */
const RUNS = {
  ladder: { n: 'Cable ladder', cap: 'CABLE LADDER', z: 2.2, w: 0.4 },
  conduit: { n: 'Conduit pipe', cap: 'CONDUIT', z: 0, w: STD.hdpe, dp: UGD },
  encase: { n: 'Concrete-encased conduit', cap: 'ENCASED CONDUIT', z: 0, w: 0.4, dp: UGD },
  trench: { n: 'Open trench', cap: 'OPEN TRENCH', z: 0, w: 0.4, dp: UGD },
  part: { n: 'Partition wall', cap: 'PARTITION', z: 0, w: 0.1, room: 1 }          /* inside a cabin only: a wall from floor to ceiling that divides the room. It carries no cable. */
};
const runLayer = r => r.kind === 'part' ? 'bl' : r.st === 'P' ? 'pp' : r.kind === 'ladder' ? 'ld' : 'ex';
function runLen(r) { let s = 0; for (let i = 0; i + 1 < r.pts.length; i++) s += Math.hypot(r.pts[i + 1][0] - r.pts[i][0], r.pts[i + 1][1] - r.pts[i][1]); return s; }
/* a trench is always below ground; a conduit is buried unless it is given a height above ground */
const buried = r => r.kind === 'trench' || (r.kind !== 'ladder' && r.kind !== 'part' && num(r.z, 0) < 0.01);
const runDepth = r => buried(r) ? Math.max(0.1, num(r.dp, UGD)) : 0;
/* The hand-made plans draw what is buried at ground level: a narrow strip for the conduit with the cable in it, a flat box for a service box, no depth. The isometric does the same unless the site asks for depth.
   The model keeps the real depth, and so do the lengths and the tables: only the drawing is flat. While FLAT is set, what is buried is drawn just under the ground line: 0.3 m, which is still deep enough for the route to tell where a cable comes out of the ground. */
const LONGNAME = 28;                             /* a name longer than this is written in a few lines in clear space, with a leader */
let FLAT = false;
const FLATD = 0.3, flatD = d => FLAT ? Math.min(d, FLATD) : d, runDepthD = r => flatD(runDepth(r)), flatOn = S => !S.room && (S.site || {}).below === 'flat';      /* (beta 4.2: with its depth unless the plan says at ground level) */
const PVC_MM = '114.3', SHALLOW = 1;      /* a trench less than 1 m deep is a shallow trench */
/* beta 4.2 (19:25): r.n = 1 or 2 runs (2 unless said), r.dia = 32, 50 or 114.3 mm (114.3 unless said), r.conc === false = no concrete round the conduit */
const runN = r => num(r.n, 2) === 1 ? 1 : 2, runMM = r => { const d = num(r.dia, 114.3); return Math.abs(d - 32) < 0.5 ? '32' : Math.abs(d - 50) < 0.5 ? '50' : PVC_MM; }, runConc = r => r.conc !== false, runShallow = r => r.kind === 'trench' && runDepth(r) < SHALLOW - 1e-6;
/* labels say as little as possible: the name, and a depth only when it is not the usual one */
const deepNote = d => Math.abs(d - UGD) > 0.04 ? ' ' + f1(d) + ' m DEEP' : '';
const runCap = r => r.name ? String(r.name).toUpperCase() : r.kind === 'trench' ? (runShallow(r) ? 'SHALLOW TRENCH' : 'OPEN TRENCH') + deepNote(runDepth(r)) : (r.kind === 'conduit' || r.kind === 'encase') && (r.n != null || r.dia != null) ? runN(r) + ' RUN ' + RUNS[r.kind].cap + ' ' + runMM(r) + 'mm' : isWallLad(r) ? RUNS.ladder.cap + ' (WALL MOUNTED)' : (RUNS[r.kind] || RUNS.ladder).cap;      /* 2.45.1 / beta 6.9: a ladder fixed on a wall says so */
/* on the drawing a proposed run says so, and a proposed trench is named as on the hand-made plans */
const runLabel = r => r.name || r.st !== 'P' || r.kind === 'part' ? runCap(r) : r.kind === 'trench' ? 'PROPOSED ' + (runShallow(r) ? 'SHALLOW' : 'OPEN') + ' TRENCH' + (runConc(r) ? ', CONCRETE ENCASED' : '') + deepNote(runDepth(r)) : 'PROPOSED ' + runCap(r);
/* Several proposed trenches carry the same conduit: only the longest is named, so that the long name of the hand-made plans is written once. One with a depth of its own still says so. */
function runName(S, r) { if (r.name || r.kind !== 'trench' || r.st !== 'P') return runLabel(r); let best = null; for (const q of S.runs) if (q.kind === 'trench' && q.st === 'P' && !q.name && q.pts.length > 1 && (!best || runLen(q) > runLen(best) + 1e-6)) best = q; return best === r || !best ? runLabel(r) : deepNote(runDepth(r)) ? runCap(r) : ''; }
function newRun(kind, pts) { const K = RUNS[kind] || RUNS.ladder, r = { id: uid(), kind, pts, z: K.z, w: K.w, st: kind === 'trench' ? 'P' : 'E', name: '' }; if (K.dp) r.dp = K.dp; return r; }
const CABLES = ['12C LIGHT', '24C FIG. 8', '48C FIG. 8', '72C FIG. 8', '144C FIG. 8', '12C DUCT', '24C DUCT', '48C DUCT', '72C DUCT', '144C DUCT'];

function blank() {
  return {
    v: 2, sample: false,
    site: { name: '', id: '', lat: '', lon: '', anchor: 'tower', bearing: 0, kind: 'fenced', L: 20, W: 16, fence: 'chb', fh: 2.4, post: 3, wire: 1, bh: 12, by: '', link: '', towerShow: '' },
    gates: [], els: [], runs: [], photos: [], iso: 0, lab: {},
    /* two fibers on one plan: AE on poles, UG in the ground and on the ladder. They meet in the closure on the riser pole. */
    route: { ae: { pts: [], cable: '72C FIG. 8' }, ug: { pts: [], legs: [], cable: '72C DUCT' }, aerialH: STD.msg, endRise: 1, note: '<<< TO INSERTION POINT OF PRIMARY & PROTECTION' }
  };
}
function newEl(t, x, y) {
  const T = TYPES[t], e = { id: uid(), t: T.as || t, x: snap(x), y: snap(y), w: T.w, d: T.d, h: T.h || 0, rot: 0, st: T.st || 'E', name: '' };
  if (T.set) Object.assign(e, T.set);      /* (fix 47) a telco room is a cabin, an open rack a rack */
  if (T.th) e.th = T.th; if (T.ar) e.ar = T.ar; if (T.size) e.size = T.size; if (T.z != null) e.z = T.z; if (T.dp) e.dp = T.dp; if (T.ru) e.ru = T.ru;
  return e;
}
/* (fix 47) a telco room: a cabin (t 'cabin') with el.tr. Everything a cabin does it does; only its name differs. tyOf: the type an item is shown as. */
const isTR = e => !!e && e.t === 'cabin' && !!e.tr;
const tyOf = e => isTR(e) ? TYPES.troom : is2P(e) ? TYPES.rack2 : e && e.t === 'rack' && e.open ? TYPES.orack : TYPES[e.t];
/* (fix 48) a 2-post open rack: a rack with el.open 2 (an open rack of beta 4.7 has el.open 1, a closed cabinet none). TP: the parts of one, in metres (each kept within a rack typed smaller):
   pw, pd: a post across and front to back; fw, ft: a foot across and its thickness (the foot runs the whole depth el.d); tb, bb: the height of the bar at the top and of the one at the foot.
   twoPost(el): the same for this rack, with px the middle of a post from the middle of the rack and yf the front of the posts, where the equipment is bolted. The posts stand at the outer ends of the feet, so that 19-inch equipment fits between them. */
const is2P = e => !!e && e.t === 'rack' && +e.open === 2;
const TP = { pw: 0.035, pd: 0.08, fw: 0.09, ft: 0.015, tb: 0.06, bb: 0.08 };
function twoPost(el) { const w = Math.max(0.2, num(el.w, 0.52)), d = Math.max(0.1, num(el.d, 0.38)), pw = Math.min(TP.pw, w / 8), fw = Math.max(pw, Math.min(TP.fw, w / 4)), pd = Math.min(TP.pd, d); return { w, d, pw, pd, fw, ft: TP.ft, tb: TP.tb, bb: TP.bb, px: w / 2 - pw / 2, yf: -pd / 2 }; }
/* its parts seen from above, in site coordinates: the two feet, the two posts, and the bar at the top between the posts */
function twoPostTop(el) { const K = twoPost(el), lp = (x, y) => loc(el, x, y), r = el.rot || 0, o = { feet: [], posts: [], bar: rectAt(lp(0, 0), 2 * (K.px - K.pw / 2), K.pd, r) };
  for (const sx of [-1, 1]) { o.feet.push(rectAt(lp(sx * (K.w / 2 - K.fw / 2), 0), K.fw, K.d, r)); o.posts.push(rectAt(lp(sx * K.px, 0), K.pw, K.pd, r)); } return o; }
/* how deep an item mounted in a rack is behind its front plate (on a 2-post rack: from the front of the posts, no further back than its feet); and the room it takes there,
   seen from above, as wide as its front plate */
const itemDp = e => e.t === 'odf' ? 0.25 : 0.38;
const dp2P = (h, e) => { const K = twoPost(h); return Math.max(0.06, Math.min(itemDp(e), K.d / 2 - K.yf - 0.01)); };
function odf2P(h, e) { const K = twoPost(h), hw = rackOf(h).hw, dp = dp2P(h, e); return rectAt(loc(h, 0, K.yf + dp / 2), 2 * hw, dp, h.rot); }
const roomWord = e => isTR(e) ? 'telco room' : 'cabin';
/* (fix 47) the ground pedestal box at the foot of a pole, where the UG cable comes up, in place of the G.I. riser pipe: el.ped 'P' (proposed) or 'E' (existing) on the pole.
   PED: its size (w along the side of the pole, d out from it, h above the ground). It stands on the side of the riser, against the pole (against its concrete encasement on a riser pole). */
const pedOf = pole => !!pole && (pole.t === 'rpole' || pole.t === 'epole') && (pole.ped === 'P' || pole.ped === 'E') ? pole.ped : null;
const pedName = st => (st === 'E' ? 'EXISTING' : 'PROPOSED') + ' PEDESTAL BOX';
/* (beta 7.22, entrance post) The owner (1 Dec): "Concrete service entrance post for the CEF plan or AsPlan/Asbuilt as per actual requires. this is a replacement to
   our standard Riser pole that is usually provided by the building owner. Allow this option to be part of CEF and other plans. Scenario 1: Concrete service entrance
   post with built-in Entrance conduits or Concrete service entrance post without"; without: "G.I. Pipe only. allow the user to put multiple pipe side by side as per
   actual". A riser pole (or an existing pole the cable goes up) can be a concrete service entrance post: el.post 'C' (its entrance conduits built in: the cable goes
   up inside it and comes out at its top) or 'G' (el.pipes G.I. pipes, 50 mm, side by side up its face on the riser's side, a weatherhead at the top; el.pl their
   length, else to 0.3 m under where the cable's closure sits); proposed or existing as the pole (el.st). Its own width and height (the pole's left as they were: the
   post's 0.3 m, 6 m). No concrete encasement and no U-guard; drawn square in every view; counted as itself in the table. Drawn with the model's postKit. */
const postOf = pole => !!pole && (pole.t === 'rpole' || pole.t === 'epole') && (pole.post === 'C' || pole.post === 'G') ? pole.post : null;
const postName = st => (st === 'E' ? '' : 'PROPOSED ') + 'CONCRETE SERVICE ENTRANCE POST';
const postN = pole => Math.max(1, Math.min(6, Math.round(num(pole.pipes, 1)) || 1));
const postW = pole => Math.abs(num(pole.w, 0.27) - 0.27) < 1e-6 ? POST.w : Math.max(0.15, num(pole.w, POST.w));
const postH = pole => Math.abs(num(pole.h, STD.poleUp) - STD.poleUp) < 1e-6 ? POST.h : Math.max(1.5, num(pole.h, POST.h));
const PGR = 0.025;      /* (beta 7.22, entrance post) half a 50 mm G.I. pipe */
/* (beta 7.22, entrance post) how far from the middle of a pole the cable goes up it: against the pole, in its G.I. riser pipe (as before); on a post, in its first
   G.I. pipe on its face, or up its middle (built-in conduits) */
const riserOff = (pole, dz) => { const k = postOf(pole); return !k ? poleR(pole, dz) + GIR : k === 'C' ? 0 : postW(pole) / 2 + PGR + 0.002; };
/* (beta 7.22, entrance post) a post's riser as riserParts gives a pole's: its G.I. pipes from the ground to their weatherheads (none: built-in conduits, to the top) */
function postParts(g, zc, pole) { const L = num(pole && pole.pl, 0), top = L > 0.3 ? g + L : Math.max(g + 0.6, zc - 0.3); return { e: g, giTop: top, ugTop: top, gi: [], ug: [], post: 1 }; }
function pedAt(pole, u) { const off = (pole.t === 'rpole' ? Math.max(STD.encW, pole.w + 0.16) / 2 : Math.max(pole.w / 2, 0.1)) + 0.03 + PED.d / 2, c = [pole.x + u[0] * off, pole.y + u[1] * off]; return { c, rot: Math.atan2(u[1], u[0]) / D2R + 90, poly: rectAt(c, PED.w, PED.d, Math.atan2(u[1], u[0]) / D2R + 90), u }; }
function sampleSite() {
  const S = blank(); S.sample = true;
  Object.assign(S.site, { name: 'SAMPLE SITE', id: 'MIN0000', lat: 7.11, lon: 124.83, bearing: 24, by: 'Sample surveyor' });
  S.gates.push({ side: 'S', off: 13, w: 4 });
  const add = (t, x, y, o) => { const e = Object.assign(newEl(t, x, y), o || {}); S.els.push(e); return e; };
  add('t3', 13.2, 9.6, { w: 5, th: 45 });
  add('pad', 5.5, 3.6, { w: 5, d: 2.4 });
  add('odc', 4.3, 3.6); add('odc', 6, 3.6);
  add('odf', 6, 3.6);
  add('pad', 4.3, 11.6, { w: 3.6, d: 2.2, h: 0.2 });
  add('gen', 4.3, 11.6);
  add('rpole', 1.4, 14.6);
  add('hh', 16.5, 2.2, { w: 0.8, d: 0.8 });
  add('exit', 8.6, 2.2, { st: 'E' });
  add('exit', 2.6, 3.6, { st: 'P' });      /* (19:25: the app no longer makes up a riser pipe where the cable comes out of the trench; the sample has its exit conduit drawn) */
  S.runs.push(Object.assign(newRun('ladder', [[3.4, 3.6], [12, 3.6], [12, 8.5]]), { z: 2.5 }));
  S.runs.push(newRun('conduit', [[16.5, 2.2], [8.6, 2.2]]));
  S.runs.push(newRun('trench', [[1.4, 14.6], [1.4, 3.6], [2.6, 3.6]]));
  S.route.ae.pts = [{ x: -6, y: 14.6, loop: 0 }, { x: 1.4, y: 14.6, loop: 15 }];
  S.route.ug.pts = [{ x: 1.4, y: 14.6 }, { x: 2.6, y: 3.6 }, { x: 3.4, y: 3.6 }, { x: 6, y: 3.6 }];
  S.route.ug.legs = [{ type: 'auto' }, { type: 'auto' }, { type: 'auto' }];
  return S;
}

/* ---------- plan geometry ---------- */
function loc(el, lx, ly) { const q = rot2(lx, ly, el.rot || 0); return [el.x + q[0], el.y + q[1]]; }
function elPoly(el) {
  const hull = towerHull(el); if (hull && hull.length === 3) return hull;   /* three-legged footprints are triangles */
  if (TYPES[el.t].rd) { const r = Math.max(el.w / 2, 0.12), o = []; for (let i = 0; i < 16; i++) { const a = i * 22.5 * D2R; o.push([el.x + r * Math.cos(a), el.y + r * Math.sin(a)]); } return o; }
  return rectAt([el.x, el.y], el.w, el.d, el.rot);
}
function inPoly(p, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function segSeg(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)); }
function segPoly(a, b, P) { if (inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P)) return true; for (let i = 0; i < P.length; i++) if (segSeg(a, b, P[i], P[(i + 1) % P.length])) return true; return false; }
function distSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; const t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }

function sideG(S, side) { const L = S.site.L, W = S.site.W; return { S: { a: [0, 0], u: [1, 0], n: [0, -1], len: L }, N: { a: [0, W], u: [1, 0], n: [0, 1], len: L }, W: { a: [0, 0], u: [0, 1], n: [-1, 0], len: W }, E: { a: [L, 0], u: [0, 1], n: [1, 0], len: W } }[side]; }
function sideSpans(S, side) {
  const g = sideG(S, side);
  const gs = S.gates.filter(q => q.side === side).map(q => [clamp(num(q.off, 0), 0, g.len), clamp(num(q.off, 0) + num(q.w, 0), 0, g.len), q.id || '']).filter(q => q[1] > q[0] + 0.05).sort((a, b) => a[0] - b[0]);      /* ((beta 7.57, CEF names) [from, to, its gate's id]) */
  const spans = []; let c = 0;
  for (const q of gs) { if (q[0] > c + 1e-6) spans.push([c, q[0]]); c = Math.max(c, q[1]); }
  if (c < g.len - 1e-6) spans.push([c, g.len]);
  return { g, spans, gates: gs };
}
function roofZ(S) { return S.site.kind === 'rooftop' ? Math.max(0, num(S.site.bh, 0)) : 0; }
function inSite(S, p) { return p[0] >= -1e-6 && p[0] <= S.site.L + 1e-6 && p[1] >= -1e-6 && p[1] <= S.site.W + 1e-6; }
function groundZ(S, p) { return S.site.kind === 'rooftop' && inSite(S, p) ? roofZ(S) : 0; }
function baseZ(S, el) {
  let z = groundZ(S, [el.x, el.y]);
  if (el.t !== 'pad') for (const q of S.els) if (q.t === 'pad' && q !== el && inPoly([el.x, el.y], elPoly(q))) { z += q.h; break; }
  return z;
}
/* beta 4.2 (19:25): a cable ladder stands on what it runs over. Its height (r.z) is measured from the top of the base pad it passes over (the highest, when it
   passes over several) and from the ground when it passes over none; the whole ladder is at one level. The user changes r.z as before. */
function padTop(S, p) { let h = 0; for (const q of S.els) if (q.t === 'pad' && inPoly(p, elPoly(q))) h = Math.max(h, Math.max(0, num(q.h, 0))); return h; }
function ladBase(S, r) {
  if (!r || r.kind !== 'ladder' || !S || S.room || !r.pts || r.pts.length < 2 || !S.els.some(e => e.t === 'pad')) return 0; let b = 0;
  for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], c = r.pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 0.2)); for (let k = 0; k <= n; k++) b = Math.max(b, padTop(S, [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n])); }
  return b;
}
/* (14 Nov 17:00) a base pad with its exit pipe built in (el.xp: how many 114.3 mm pipes are in it, 1 or 2; the second is the spare). Where the UG cable comes
   up on such a pad it comes up in that pipe: no riser pipe (exit conduit) is drawn or asked for there. */
function padX(S, p) { for (const q of S.els) if (q.t === 'pad' && num(q.xp, 0) > 0 && inPoly(p, elPoly(q))) return q; return null; }
const padxName = x => (x.st === 'P' ? 'PROPOSED ' : '') + 'EXIT PIPE IN BASE PAD';
/* what the route keeps for itself on a piece or a bend (the piece a bend is on, the pad a piece goes into): not written out with the plan or the route */
const nonEnum = (o, k, v) => { Object.defineProperty(o, k, { value: v, enumerable: false, writable: true, configurable: true }); return o; };
function hostOf(S, p, skip) { for (const q of S.els) if (q !== skip && (q.t === 'odc' || q.t === 'cabin' || q.t === 'rack') && inPoly(p, elPoly(q))) return q; return null; }
/* ---------- racks: an outdoor cabinet, or a rack in a cabin, holds rack-mounted items, each at its own rack units ---------- */
/* beta 4.2: the usual sizes of an outdoor cabinet: key, name, width, depth, height (m). A start: the real cabinet is typed in. */
const ODC_SIZES = [['S', 'Small', 0.6, 0.55, 1.05], ['M', 'Medium', 0.7, 0.7, 1.5], ['L', 'Large', 0.8, 0.8, 1.9]];
/* (14 Nov 17:00) an outdoor cabinet with 1, 2 or 3 racks side by side (el.bays), each an equal part of its width; an item in it is in rack el.bay (0, 1, 2) */
const bayN = h => h && h.t === 'odc' ? clamp(Math.round(num(h.bays, 1)), 1, 3) : 1;
const bayOf = (h, e) => clamp(Math.round(num(e && e.bay, 0)), 0, bayN(h) - 1);
const odcSize = e => { const q = ODC_SIZES.find(k => Math.abs(num(e.w, 0) / bayN(e) - k[2]) < 0.006 && Math.abs(num(e.d, 0) - k[3]) < 0.006 && Math.abs(num(e.h, 0) - k[4]) < 0.006); return q ? q[0] : ''; };
const RU = 0.04445;                                   /* one rack unit, in metres */
const inRack = e => e.t === 'odf' || e.t === 'runit';
/* beta 4.2 (22:24): an ODF is as tall as its fibre count needs: one rack unit for every 24 fibres (24F 1U, 48F 2U, 72F 3U, 96F 4U, 144F 6U), read from its size.
   A height that was typed (e.ruSet, or one that is not the usual 2 in an older plan) stays. */
const odfRu = e => { const m = /(\d+)/.exec(String(e.size == null ? '' : e.size)), f = m ? +m[1] : 0; return f > 0 ? clamp(Math.ceil(f / 24), 1, 12) : 2; };
const ruTyped = e => !!e.ruSet || (e.ru != null && e.ru !== '' && Math.round(num(e.ru, 2)) !== 2);
const units = e => clamp(Math.round(e.t === 'odf' && !ruTyped(e) ? odfRu(e) : num(e.ru, TYPES[e.t].ru || 2)), 1, 30);
/* the rack space of a host: zb = bottom of unit 1 above the base of the host, n = how many units it has, hw = half the width between the rails */
function rackOf(host, bay) {      /* (14 Nov 17:00) bay: which rack of a cabinet with more than one; cx: the middle of that rack, across from the middle of the cabinet */
  const nb = bayN(host), h = Math.max(0.3, num(host.h, 2)), w = Math.max(0.2, num(host.w, 0.6)) / nb, k = bay == null ? 0 : clamp(bay | 0, 0, nb - 1);
  const zb = host.t === 'odc' ? Math.min(0.1, h * 0.1) + 0.07 : 0.09, zu = host.t === 'odc' ? h - Math.min(0.07, h * 0.08) - 0.06 : h - 0.06;
  return { zb, n: Math.max(1, Math.floor((zu - zb) / RU)), hw: Math.max(0.08, Math.min(0.2413, is2P(host) ? w / 2 - twoPost(host).pw / 2 : w / 2 - 0.07)), cx: (k - (nb - 1) / 2) * w, nb };      /* (fix 48) on a 2-post rack the equipment is bolted to the front of the posts */
}
function rackHost(S, e) { if (!inRack(e)) return null; for (const q of S.els) if (q !== e && (q.t === 'odc' || q.t === 'rack') && inPoly([e.x, e.y], elPoly(q))) return q; return null; }
function rackItems(S, host, bay) { return S.els.filter(e => inRack(e) && rackHost(S, e) === host && (bay == null || bayOf(host, e) === bay)); }
/* every item of a rack with the unit it starts at, counted from the bottom: no two share a unit. One whose place was never set sits near the top, under what is already there. */
function rackSlots(S, host, bay) {
  const nb = bayN(host); if (bay == null && nb > 1) { let o = []; for (let k = 0; k < nb; k++) o = o.concat(rackSlots(S, host, k)); return o; }      /* (14 Nov 17:00) rack by rack; each counts its own units */
  const bk = bay == null ? 0 : bay, R = rackOf(host, bk), its = rackItems(S, host, nb > 1 ? bk : null), out = [], taken = [], set = e => e.u != null && e.u !== '' && isFinite(+e.u);
  const free = (u, ru) => u >= 1 && u + ru - 1 <= R.n && !taken.some(t => u <= t[1] && u + ru - 1 >= t[0]);
  const seat = (e, want) => { const ru = Math.min(units(e), R.n), max = R.n - ru + 1; want = clamp(Math.round(want) || 1, 1, max); let u = want; for (let d = 0; d <= R.n; d++) { if (free(want - d, ru)) { u = want - d; break; } if (free(want + d, ru)) { u = want + d; break; } } taken.push([u, u + ru - 1]); out.push({ e, u, ru, bay: bk }); };
  for (const e of its) if (set(e)) seat(e, +e.u);
  for (const e of its) if (!set(e)) seat(e, R.n - units(e) - 1);
  return out;
}
function uOf(S, host, e) { const q = rackSlots(S, host).find(k => k.e === e); return q ? q.u : 1; }
/* the free place for an item nearest to the unit asked for; null when every place is taken */
function slotFor(S, host, e, want) {
  const bk = bayOf(host, e), R = rackOf(host, bk), ru = Math.min(units(e), R.n), max = R.n - ru + 1, taken = rackSlots(S, host, bayN(host) > 1 ? bk : null).filter(q => q.e !== e).map(q => [q.u, q.u + q.ru - 1]);
  const free = u => u >= 1 && u <= max && !taken.some(t => u <= t[1] && u + ru - 1 >= t[0]);
  want = clamp(Math.round(want) || 1, 1, max);
  for (let d = 0; d <= R.n; d++) { if (free(want - d)) return want - d; if (free(want + d)) return want + d; }
  return null;
}
/* write down the place of every rack item, so that it stays where it is when others come and go */
function seatItems(S) { for (const h of S.els) if (h.t === 'odc' || h.t === 'rack') for (const q of rackSlots(S, h)) q.e.u = q.u; }
const uText = q => 'U' + q.u + (q.ru > 1 ? '-' + (q.u + q.ru - 1) : '');
/* ---------- the porthole: where cables go through the wall of a cabin ---------- */
/* the wall of a w x d room a point is nearest to, and the point on that wall. face and u: the same place as the cabin's faces count it */
function wallOf(w, d, x, y) {
  const c = [[x, 'W'], [w - x, 'E'], [y, 'S'], [d - y, 'N']].sort((p, q) => p[0] - q[0])[0][1], m = Math.min(0.3, w / 2, d / 2);
  const px = c === 'W' ? 0 : c === 'E' ? w : clamp(x, m, w - m), py = c === 'S' ? 0 : c === 'N' ? d : clamp(y, m, d - m), lx = px - w / 2, ly = py - d / 2;
  return { side: c, x: px, y: py, n: c === 'W' ? [-1, 0] : c === 'E' ? [1, 0] : c === 'S' ? [0, -1] : [0, 1], face: c === 'S' ? 'F' : c === 'N' ? 'B' : c === 'E' ? 'R' : 'L', u: c === 'S' ? lx : c === 'N' ? -lx : c === 'E' ? ly : -ly };
}
/* a cabin's aircon units, as wall points of the inside sketch (x, y on a wall, with that wall's side, n and face), their size, the height of their bottom, and where they stand on the site (at: the middle of the unit, outside the wall). With no inside sketch: one on the right wall, as before. */
function cabinAcs(el) {
  const w = el.w, d = el.d, h = Math.max(1, num(el.h, 2.8)), I = el.inside;
  const list = I && I.acInit && Array.isArray(I.els) ? I.els.filter(e => e.t === 'ac') : h > 1.6 && !el.tr ? [{ x: w, y: d * 0.7, z: h - 1.1, st: el.st }] : [];
  return list.map(e => { const k = wallOf(w, d, e.x, e.y), aw = num(e.w, 0.8), ad = num(e.d, 0.3), ah = num(e.h, 0.6), o = 0.02 + ad / 2, lc = [k.x - w / 2 + k.n[0] * o, k.y - d / 2 + k.n[1] * o];
    return Object.assign(k, { w: aw, d: ad, h: ah, z: clamp(num(e.z, h - 1.1), 0, Math.max(0, h - ah)), st: e.st || el.st || 'E', id: e.id || null, hz: k.side === 'S' || k.side === 'N', at: loc(el, lc[0], lc[1]), wall: loc(el, k.x - w / 2, k.y - d / 2) }); });
}
/* a cabin's portholes: taken from the sketch of its inside when there is one, else one near the front end of its right wall, which the usual isometric shows */
function cabinPorts(el) {
  const w = el.w, d = el.d, h = Math.max(1, num(el.h, 2.8)), ins = el.inside, P = ins && Array.isArray(ins.els) ? ins.els.filter(e => e.t === 'port') : null;
  const list = P ? P.map(e => ({ x: e.x, y: e.y, z: num(e.z, h - 0.45), st: e.st, id: e.id || '' })) : [{ x: w, y: Math.min(0.4, d / 2), z: h - 0.45, st: el.st, id: '' }];      /* ((beta 7.57, CEF names) id: the porthole's own) */
  return list.map(q => { const k = wallOf(w, d, q.x, q.y); return Object.assign(k, { z: clamp(q.z, 0.3, Math.max(0.3, h - 0.2)), st: q.st || 'E', at: loc(el, k.x - w / 2, k.y - d / 2), id: q.id }); });
}
/* a point of the site sketch as the sketch of the inside of a cabin has it, and back */
/* What stands inside a cabin, for the drawings of the site: its racks, the ODF at its rack units, and the cable from the porthole. All in site coordinates, heights above the datum. */
function cabinInside(S, el) {
  const I = el.inside; if (!I || !I.site || !Array.isArray(I.els)) return null;
  const F = p => fromRoom(el, p), zf = baseZ(S, el), out = { racks: [], odfs: [], legs: [], walls: [], fh: Math.max(1.5, num(el.h, 2.8)) };
  for (const r of I.runs || []) if (r.kind === 'part' && r.pts && r.pts.length > 1) { const hw = Math.max(0.03, num(r.w, RUNS.part.w)) / 2; out.walls.push({ pts: r.pts.map(F), sides: [offsetPath(r.pts, hw).map(F), offsetPath(r.pts, -hw).map(F)], z0: zf, z1: zf + out.fh }); }
  for (const q of I.els) {
    if (is2P(q)) { const T2 = twoPostTop(q), z1 = zf + Math.max(0.3, num(q.h, 2)), K2 = twoPost(q); out.racks.push({ key: 'in' + q.id, s: elLabel(I, q), st: q.st, two: 1, feet: T2.feet.map(p => p.map(F)), posts: T2.posts.map(p => p.map(F)), bar: T2.bar.map(F), z0: zf, z1, ztb: z1 - Math.min(K2.tb, (z1 - zf) / 10) }); continue; }      /* (fix 48) a 2-post rack: its feet, its two posts and the bar at the top */
    if (q.t === 'rack') out.racks.push({ key: 'in' + q.id, s: elLabel(I, q), st: q.st, poly: elPoly(q).map(F), front: [loc(q, -q.w / 2, -q.d / 2 + 0.08), loc(q, q.w / 2, -q.d / 2 + 0.08)].map(F), z0: zf, z1: zf + Math.max(0.3, num(q.h, 2)), posts: q.open ? [-1, 1].reduce((o, sx) => o.concat([-1, 1].map(sy => { const t = Math.min(0.05, q.w / 8, q.d / 8); return rectAt(loc(q, sx * (q.w / 2 - t / 2), sy * (q.d / 2 - t / 2)), t, t, q.rot).map(F); })), []) : null });      /* (fix 47) an open rack: its corner posts too */
    if (q.t === 'odf') {
      const h = rackHost(I, q), K = h ? rackOf(h) : null, zb = h ? zf + K.zb + (uOf(I, h, q) - 1) * RU : zf, base = h ? (is2P(h) ? odf2P(h, q) : rectAt([h.x, h.y], Math.min(h.w - 0.04, 2 * K.hw + 0.04), Math.max(0.1, h.d - 0.12), h.rot)) : elPoly(q);      /* (fix 48) on a 2-post rack: from the front of the posts back */
      out.odfs.push({ key: 'in' + q.id, s: elLabel(I, q), st: q.st, poly: base.map(F), z0: zb, z1: zb + (h ? units(q) * RU : Math.max(0.05, num(q.h, 0.4))) });
    }
  }
  const g = viaIn(S, el) ? { legs: [], verts: [] } : routeGeom(I);      /* (2.45.1 / beta 6.9: the site's UG fiber that goes in is drawn with the site's) */
  for (const l of g.legs) { const d = l.plan || 1, ux = (l.b[0] - l.a[0]) / d, uy = (l.b[1] - l.a[1]) / d; if (l.plan - l.ta - l.tb < 0.02) continue; const a = F([l.a[0] + ux * l.ta, l.a[1] + uy * l.ta]), b = F([l.b[0] - ux * l.tb, l.b[1] - uy * l.tb]); out.legs.push({ a: [a[0], a[1], zf + l.za], b: [b[0], b[1], zf + l.zb] }); }
  for (const v of g.verts) { const p = F(v.at); out.legs.push({ a: [p[0], p[1], zf + v.z0], b: [p[0], p[1], zf + v.z1] }); }
  /* 2.45.1 / beta 6.9: the cable ladders, at their height (beta 7.2 / 2.45.3: one on the wall flat on it, ladShape) */
  out.lads = []; const IR = cabRoom(el);
  for (const r of I.runs || []) if (r.kind === 'ladder' && r.pts && r.pts.length > 1 && !r.hid) { const z = zf + Math.max(0, num(r.z, RUNS.ladder.z)), sh = ladShape(IR, r, z, F); out.lads.push({ key: 'in' + r.id, s: runLabel(r), st: r.st, wall: isWallLad(r), z, iso: sh.iso, top: sh.top, mid: sh.mid, line: sh.line }); }
  return out;
}
/* the pieces of a path that lie outside every hand hole and service box: an open trench stops at the wall of the box and starts again behind it */
function outsidePits(S, P) {
  const pits = S.els.filter(e => e.t === 'hh' || e.t === 'sbox').map(elPoly); if (!pits.length || !P || P.length < 2) return [P];
  const out = []; let cur = []; const flush = () => { if (cur.length > 1) out.push(cur); cur = []; };
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], cuts = [], add = (t0, t1) => { const p0 = [a[0] + dx * t0, a[1] + dy * t0], p1 = [a[0] + dx * t1, a[1] + dy * t1]; if (!cur.length) cur.push(p0); cur.push(p1); };
    if (Math.abs(dx) + Math.abs(dy) < 1e-9) continue;
    for (const q of pits) { const c = clipConvex(a, dx, dy, q); if (c && c[1] - c[0] > 1e-6) cuts.push(c); }
    cuts.sort((p, q) => p[0] - q[0]); let t = 0;
    for (const c of cuts) { if (c[0] > t + 1e-6) add(t, c[0]); flush(); t = Math.max(t, c[1]); }
    if (t < 1 - 1e-6) add(t, 1);
  }
  flush();
  return out.filter(q => { let l = 0; for (let i = 0; i + 1 < q.length; i++) l += Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]); return l > 0.05; });
}
/* the buried pieces of the UG cable that have no conduit drawn under them (a trench only, or nothing): the app takes a conduit there, and draws it */
function ownConduit(rg) { return rg.legs.filter(l => l.f === 'ug' && (l.type === 'ug' || l.type === 'xug') && (!l.run || l.run.kind === 'trench') && l.za < l.g - 0.2 && l.plan - l.ta - l.tb > 0.02).map(l => { const d = l.plan || 1, ux = (l.b[0] - l.a[0]) / d, uy = (l.b[1] - l.a[1]) / d; return { l, a: [l.a[0] + ux * l.ta, l.a[1] + uy * l.ta], b: [l.b[0] - ux * l.tb, l.b[1] - uy * l.tb], open: !!l.run, st: l.type === 'xug' ? 'E' : 'P' }; }); }
function toRoom(el, p) { const q = rot2(p[0] - el.x, p[1] - el.y, -(el.rot || 0)); return [q[0] + el.w / 2, q[1] + el.d / 2]; }
function fromRoom(el, p) { return loc(el, p[0] - el.w / 2, p[1] - el.d / 2); }
/* is a point of the site sketch inside a cabin, further in than mg from its walls? */
function inCabin(el, p, mg) { const q = toRoom(el, p); return q[0] > mg && q[0] < el.w - mg && q[1] > mg && q[1] < el.d - mg; }
/* the part of the piece a to b that lies in a box [x0, y0, x1, y1]: where it starts and ends along the piece (0 to 1), or null */
function clipT(a, b, B) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - B[0]], [dx, B[2] - a[0]], [-dy, a[1] - B[1]], [dy, B[3] - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; } const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } }
  return t1 - t0 > -1e-12 ? [t0, t1] : null;
}
/* What stands and runs outside a cabin, for the sketch of its inside: the drawn runs, the fibers and the outlines of what is near, all in the cabin's own directions.
   lines: on the floor plan, out to mg metres from the walls. lines3: ladders and fibers with their height above the cabin floor, for the inside isometric.
   marks: where a cable ladder or the UG fiber of the site meets a wall of the cabin. That is where a porthole belongs. */
function outsideOf(SITE, el, mg) {
  const w = el.w, d = el.d, B = [-mg, -mg, w + mg, d + mg], B3 = [-1.2, -1.2, w + 1.2, d + 1.2], z0 = baseZ(SITE, el), T = p => toRoom(el, p), lines = [], lines3 = [], marks = [];
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const add = (P, kind) => { for (let i = 0; i + 1 < P.length; i++) { const c = clipT(P[i], P[i + 1], B); if (c && c[1] - c[0] > 1e-9) lines.push({ a: at(P[i], P[i + 1], c[0]), b: at(P[i], P[i + 1], c[1]), kind }); } };
  const add3 = (a, b, za, zb, kind) => { const c = clipT(a, b, B3); if (c) { const p = at(a, b, c[0]), q = at(a, b, c[1]); lines3.push({ a: [p[0], p[1], za + (zb - za) * c[0] - z0], b: [q[0], q[1], za + (zb - za) * c[1] - z0], kind }); } };
  const put = (x, y, z, kind) => { const k = wallOf(w, d, x, y); if (!marks.some(m => Math.hypot(m.x - k.x, m.y - k.y) < 0.08)) marks.push({ x: k.x, y: k.y, side: k.side, kind, z }); };
  /* where a line meets the walls: each place it goes through one, and an end that stops at one */
  const meet = (P, kind, zf) => {
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], c = clipT(a, b, [0, 0, w, d]); if (!c) continue; if (c[0] > 1e-6) { const p = at(a, b, c[0]); put(p[0], p[1], zf(i, c[0]), kind); } if (c[1] < 1 - 1e-6) { const p = at(a, b, c[1]); put(p[0], p[1], zf(i, c[1]), kind); } }
    for (const [p, i, t] of [[P[0], 0, 0], [P[P.length - 1], P.length - 2, 1]]) { const k = wallOf(w, d, p[0], p[1]), out = p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > d; if (Math.hypot(k.x - p[0], k.y - p[1]) < (out ? 0.6 : 0.15)) put(p[0], p[1], zf(i, t), kind); }
  };
  for (const r of SITE.runs) {
    if (!r.pts || r.pts.length < 2) continue; const hw = (r.kind === 'ladder' ? ladPW(r) : Math.max(0.05, num(r.w, (RUNS[r.kind] || RUNS.ladder).w))) / 2;
    if (r.kind === 'ladder') {
      const ST = ladPath(r), lb = ladBase(SITE, r), zs = ST.map(q => groundZ(SITE, q.p) + lb + num(r.z, RUNS.ladder.z));
      for (const sg of [-1, 1]) { const R = ST.map(q => T([q.p[0] + q.n[0] * q.k * hw * sg, q.p[1] + q.n[1] * q.k * hw * sg])); add(R, 'ladder'); for (let i = 0; i + 1 < R.length; i++) add3(R[i], R[i + 1], zs[i], zs[i + 1], 'ladder'); }
      if (ST.length > 1) meet(ST.map(q => T(q.p)), 'ladder', (i, t) => zs[i] + (zs[i + 1] - zs[i]) * t - z0);
    }
    else { add(offsetPath(r.pts, hw).map(T), r.kind); add(offsetPath(r.pts, -hw).map(T), r.kind); }
  }
  const g = routeGeom(SITE), U = g.legs.filter(l => l.f === 'ug');
  for (const l of g.legs) { if (l.cab === el.id) continue; const a = T(l.a), b = T(l.b); add([a, b], 'foc'); add3(a, b, l.za, l.zb, 'foc'); }      /* (2.45.1 / beta 6.9: the part inside is the cable of the inside, drawn as its own) */
  for (const v of g.verts) { if (v.cab === el.id) continue; const p = T(v.at); add3(p, p, v.z0, v.z1, 'foc'); }
  if (U.length) meet([T(U[0].a)].concat(U.map(l => T(l.b))), 'foc', (i, t) => U[i].za + (U[i].zb - U[i].za) * t - z0);
  for (const e of SITE.els) { if (e === el || e.t === 'odf' || e.t === 'runit' || e.t === 'clo') continue; const H = TYPES[e.t].g === 'tower' ? towerHull(e) : null, P = (H && H.length > 2 ? H : elPoly(e)).map(T); add(P.concat([P[0]]), 'el'); }
  { const si = SITE.site; add([[0, 0], [si.L, 0], [si.L, si.W], [0, si.W], [0, 0]].map(T), 'site'); }
  return { lines, lines3, marks };
}
/* a cabin's doors: where the sketch of its inside has them, else one in the middle of the front */
function cabinDoors(el) {
  const I = el.inside; if (!I || !Array.isArray(I.gates)) return [{ face: 'F', u: 0, w: Math.min(0.9, el.w) }];      /* the inside sketch holds the doors; it may have none */
  return I.gates.map(q => { const hz = q.side === 'S' || q.side === 'N', len = hz ? el.w : el.d, w = clamp(num(q.w, 0.9), 0.3, len), c = clamp(num(q.off, 0), 0, len - w) + w / 2 - len / 2; return { face: { S: 'F', N: 'B', E: 'R', W: 'L' }[q.side] || 'F', u: q.side === 'S' || q.side === 'E' ? c : -c, w }; });
}
/* beta 4.2: the stairs of a raised base pad. el.steps: [{ side: 'S', 'N', 'E' or 'W' (of the pad before it is turned), off: metres from the left or bottom end
   of that side, w: width }]. Each as { face, u (its middle, along the face), w, n (steps below the top of the pad), rise, tread }. A pad lower than 0.25 m has none. */
const STEP_MIN = 0.25;
function padSteps(el) {
  const h = Math.max(0, num(el.h, 0)); if (el.t !== 'pad' || h < STEP_MIN || !Array.isArray(el.steps)) return [];
  const nr = Math.max(2, Math.round(h / 0.18)), rise = h / nr, tread = 0.28;
  return el.steps.map(q => { const hz = q.side === 'S' || q.side === 'N', len = hz ? el.w : el.d, w = clamp(num(q.w, 1), 0.4, len), c = clamp(num(q.off, 0), 0, len - w) + w / 2 - len / 2; return { face: { S: 'F', N: 'B', E: 'R', W: 'L' }[q.side] || 'F', u: q.side === 'S' || q.side === 'E' ? c : -c, w, n: nr - 1, rise, tread }; });
}
/* a point on the plan at a side of a box-shaped element: u along the side, inset towards the middle */
function faceXY(el, side, u, inset) { return side === 'F' ? loc(el, u, -el.d / 2 + inset) : side === 'B' ? loc(el, -u, el.d / 2 - inset) : side === 'R' ? loc(el, el.w / 2 - inset, u) : loc(el, -el.w / 2 + inset, -u); }
/* the porthole of a cabin that a point of the site sketch sits on */
function portAt(S, p, tol) { for (const e of S.els) if (e.t === 'cabin') for (const q of cabinPorts(e)) if (Math.hypot(q.at[0] - p[0], q.at[1] - p[1]) < (tol || 0.4)) return { cabin: e, port: q, z: baseZ(S, e) + q.z }; return null; }
/* ---------- the inside of a cabin is a sketch of its own: the floor from above, in the cabin's own directions, door at the bottom ---------- */
function syncRoom(R, el) {
  R.room = true; const si = R.site; si.kind = 'room'; si.L = el.w; si.W = el.d; si.fh = Math.max(1.5, num(el.h, 2.8));
  /* A new inside gets one door and one aircon unit, as a cabin has them. After that they are the user's to add, move and remove, down to none. */
  if (!R.doorInit) { if (!Array.isArray(R.gates) || !R.gates.length) R.gates = [{ side: 'S', off: Math.max(0, el.w / 2 - 0.45), w: Math.min(0.9, el.w) }]; R.doorInit = true; }
  if (!R.acInit) { if (si.fh > 1.6 && !el.tr && !R.els.some(e => e.t === 'ac')) R.els.push(Object.assign(newEl('ac', si.L, si.W * 0.7), { x: si.L, y: Math.round(si.W * 0.7 * 100) / 100, z: Math.round((si.fh - 1.1) * 10) / 10, rot: 90, st: el.st || 'E' })); R.acInit = true; }
  return R;
}
function newRoom(el) { const R = blank(); R.route.note = ''; R.els.push(Object.assign(newEl('port', el.w, Math.min(0.4, el.d / 2)), { z: Math.round((Math.max(1.5, num(el.h, 2.8)) - 0.45) * 10) / 10, rot: 90 })); return syncRoom(R, el); }
/* the detail drawings a plan has: the inside of each cabin that has something in it, and each outdoor cabinet that holds rack items */
function details(S) {
  const out = [];
  for (const e of S.els) {
    if (e.hid) continue;      /* (14 Nov) hidden: no detail of it either */
    const I = e.t === 'cabin' ? e.inside : null;
    if (I && I.site && ((I.els || []).some(q => q.t !== 'port' && q.t !== 'ac') || (I.runs || []).length || (((I.route || {}).ug || {}).pts || []).length > 1)) out.push({ k: 'cabin', el: e, title: 'INSIDE OF ' + elLabel(S, e) });
    if (e.t === 'odc' && rackItems(S, e).length) out.push({ k: 'odc', el: e, title: elLabel(S, e) + ', DOOR OPEN' });
  }
  return out;
}
/* how much of a tower the isometric shows: all of a low one, the lower half of a tall one, or up to the height set for the site */
function towerShown(S, el) { const hr = Math.max(1, num(el.th, 10)), want = num(S.site.towerShow, 0); if (['ezm', 'rtp', 'rtt', 'cow'].indexOf(el.t) >= 0) return hr; return Math.min(hr, want > 0 ? Math.max(3, want) : hr <= 15 ? hr : Math.max(15, hr / 2)); }
/* The ladder on a lattice tower. There is one, and it is the tower's own: a cable ladder that reaches the tower joins it, the app does not draw a second one.
   el.lad: 'auto' = it stands where a cable ladder comes through a side of the tower (else in the middle of side 1), a side number, or 'none'. el.ladT: where along that side, 0 to 1. */
const hasLad = el => el.t === 't3' || el.t === 't4';
function towerLad(S, el) {
  if (!hasLad(el) || el.lad === 'none') return null;
  const H = towerHull(el), n = H.length, side = (i, t) => { const a = H[i], b = H[(i + 1) % n]; return { i, t, foot: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }; };
  if (el.lad != null && el.lad !== 'auto' && el.lad !== '' && isFinite(+el.lad)) return side(((+el.lad | 0) % n + n) % n, clamp(num(el.ladT, 0.5), 0.12, 0.88));
  let best = null;
  for (const r of S.runs) {
    if (r.kind !== 'ladder' || r.pts.length < 2) continue;
    for (const [e, p] of [[r.pts[r.pts.length - 1], r.pts[r.pts.length - 2]], [r.pts[0], r.pts[1]]]) {
      const ins = inPoly(e, H);
      for (let i = 0; i < n; i++) {
        const a = H[i], b = H[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], rx = e[0] - p[0], ry = e[1] - p[1], den = rx * dy - ry * dx;
        if (ins && Math.abs(den) > 1e-9) {                 /* the piece that ends inside the tower comes through this side */
          const t = ((a[0] - p[0]) * dy - (a[1] - p[1]) * dx) / den, u = ((a[0] - p[0]) * ry - (a[1] - p[1]) * rx) / den;
          if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && (!best || best.d > 0)) best = { d: 0, i, t: u };
        }
        const u = clamp(((e[0] - a[0]) * dx + (e[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(e[0] - a[0] - dx * u, e[1] - a[1] - dy * u) + 0.01;
        if ((ins || d < 1) && (!best || d < best.d)) best = { d, i, t: u };      /* or it ends close to this side */
      }
    }
  }
  return best ? Object.assign(side(best.i, clamp(best.t, 0.12, 0.88)), { auto: 1, joined: 1 }) : Object.assign(side(0, 0.5), { auto: 1 });
}
/* sand: dots scattered over the opening of an excavation, the same ones every time it is drawn. put(point) gets each dot; a, b, c, d are the corners in order */
function sandDots(a, b, c, d, put) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), wd = Math.hypot(d[0] - a[0], d[1] - a[1]), N = Math.min(1500, Math.round(len * wd * 46));
  let s = (Math.abs(Math.round((a[0] * 131 + a[1] * 71 + b[0] * 37 + b[1] * 17) * 10)) % 2147483000) + 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < N; k++) { const u = rnd(), v = 0.06 + rnd() * 0.88, p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], q = [d[0] + (c[0] - d[0]) * u, d[1] + (c[1] - d[1]) * u]; put([p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]); }
}
const SAND_R = 0.012;
const isPole = e => e.t === 'rpole' || e.t === 'epole';
/* (beta 7.16, CEF drawing) the owner: "Existing Pole will be use to create a riser pipe/conduits. (conduits, U-Guard and concrete encasement must be
   proposed on plan drawing." The concrete encasement at the foot of a pole: 'P' proposed, drawn and counted in red with the riser it belongs to,
   'E' existing, or '' none. A riser pole has one; it is new with a new riser (the UG cable goes up the pole) even where the pole is existing. An
   existing pole that takes a new riser gets one too (as the riser pole detail always drew it), unless a pedestal box stands there in its place. */
function encOf(rg, el) {
  if (!el || !isPole(el) || postOf(el)) return ''; const nr = !!rg && rg.risers.some(q => q.pole === el);      /* ((beta 7.22, entrance post) a post: none) */
  return el.t === 'rpole' ? (el.st !== 'E' || nr ? 'P' : 'E') : nr && !pedOf(el) ? 'P' : '';
}
const encName = 'PROPOSED CONCRETE ENCASEMENT';
/* Names on the drawings of the site. A CEF plan is about the fiber, so the names of what belongs to the tower site are left out unless the user turns them on.
   [key, what the Site tab calls it, written by default] */
const NAMES = [['tid', 'Site label on the tower', 1], ['th', 'Tower height', 0], ['cabin', 'Cabin', 0], ['troom', 'Telco room', 1], ['ladder', 'Cable ladder', 0], ['port', 'Porthole', 0], ['gate', 'Gate', 0], ['site', 'Genset, base pad, tank, structure', 1], ['dim', 'Length of each leg: FOC, conduit, trench', 1], ['shade', 'Outline on a base pad under a raised ladder', 1]];
function nameOn(S, k) { if (S.room) return k !== 'tid'; const n = S.site && S.site.names, d = NAMES.find(q => q[0] === k); return n && n[k] != null ? !!n[k] : !d || !!d[2]; }
/* The site name and ID, written as a title beside the top of the tower: bold, capitals, larger than the other names. '' when it is turned off or there is no name.
   (beta 7.40, CEF site label) the owner (8 Dec): "on the site details can you put on the site label the details from project details like, Serial Number, PLA ID
   and sitename ... Let the user adjust accordingly to its preferences". Its lines, one under the other in the order the user set (site.tl: the keys of the
   lines that show; none set: TL_DEF), each left out when it has no value and written once: the site name (the CEF's, Site details: the project's unless typed
   there), the project's PLA ID and Serial Number (site.prj: Project details, kept with the plan by the editor when it is opened from its project; the cover and
   the title block still print the CEF's own Serial / reference only) and the CEF's site ID. A plan from before prints its site name and ID as it did. Its size:
   the size of that one name (lab.tid.k); a text the user typed for it (lab.tid.t) stays until they take the project's details again. */
const TL = [['name', 'Site name'], ['pla', 'PLA ID'], ['ser', 'Serial No.'], ['id', 'Site ID']], TL_DEF = ['name', 'pla', 'ser', 'id'];
function tlKeys(S) { const t = S && S.site && S.site.tl; return Array.isArray(t) ? t.filter((k, i) => TL.some(q => q[0] === k) && t.indexOf(k) === i) : TL_DEF.slice(); }
/* (stage 36, item 129) the owner: "if there is an added details on SITE NAME / ID, that would be treated as site name of that tower or site". A site named by
   its own (a site name or ID typed in Site details, site.own; or its survey record's SITE NAME / ID, when the app gives no site.prj) does not take the project's
   PLA ID and serial number: they belong to the project's own site. Its label: its own name and ID. */
const siteNamed = S => { const w = S && S.site && S.site.own; return !!(w && typeof w === 'object' && (w.name || w.id)); };
function tlVal(S, k) { const si = (S && S.site) || {}, p = si.prj && typeof si.prj === 'object' ? si.prj : {}, t = v => String(v == null ? '' : v).trim().toUpperCase(); return k === 'name' ? t(si.name) || t(p.name) : k === 'pla' ? (siteNamed(S) ? '' : t(p.pla)) : k === 'ser' ? (siteNamed(S) ? '' : t(p.ser)) : k === 'id' ? t(si.id) : ''; }
function titleAuto(S) { const out = []; for (const k of tlKeys(S)) { const v = tlVal(S, k); if (v && !out.includes(v)) out.push(v); } return out; }
function siteTitle(S) { if (S.room || !nameOn(S, 'tid')) return ''; return labText(S, 'tid', titleAuto(S).join('\n')); }
const titleLines = S => siteTitle(S).split('\n').filter(Boolean);            /* the site name on one line, the ID on the next ((beta 7.40, CEF site label) each line of the label on its own line) */
const titleTower = S => siteTitle(S) ? S.els.find(q => TYPES[q.t] && TYPES[q.t].g === 'tower') || null : null;
const TITLE_K = [1.5, 1.3, 1.15, 1];
const nameGrp = el => el.t === 'cabin' ? (el.tr ? 'troom' : 'cabin') : el.t === 'gen' || el.t === 'tank' || el.t === 'pad' || el.t === 'box' ? 'site' : null;
/* the size of the names: 'auto' (a name that finds no room is written smaller, down to what is still easy to read, before it gets a leader), or a percentage that the user set */
const txAuto = S => !(S.site && S.site.txt != null && S.site.txt !== '' && S.site.txt !== 'auto');
const txK = S => txAuto(S) ? 1 : clamp(num(S.site.txt, 100), 50, 250) / 100;
const TXS = [1, 0.91, 0.83];                       /* the steps a name is tried at when the size is automatic: 2.2, 2.0 and 1.8 mm on the sheet. 1.8 mm is the usual least height of text on a drawing. */
/* (beta 7.76, the owner: "similar elements or text labels must have a similar size on first creation of drawing. this is all true for CEF") a plan begun from here on
   (site.txt1; ui.js start, and Auto pressed in Text): every name in one size, the standard one; a name with no room there gets its arrow, never smaller letters. One made before keeps its look. */
const tx1 = S => !!(S && S.site && S.site.txt1) && txAuto(S);
const txHS = (S, h) => txAuto(S) && !tx1(S) ? TXS.map(k => h * k) : [h];
/* the side of a pole that takes the loop holder and the closure: square to the aerial cable, and the riser's side when the pole has a riser */
function poleSide(rg, pole, u) { let n = [-u[1], u[0]]; const r = pole ? rg.risers.find(q => q.pole === pole) : null, rs = r ? r.s || r.u : null; if (rs && n[0] * rs[0] + n[1] * rs[1] < -0.01) n = [-n[0], -n[1]]; return n; }
/* (beta 7.16, CEF drawing) the owner: "Exit Conduit: extend conduits only without concrete scenarios". An exit conduit is the concrete block with the two
   114.3 mm pipes in it (as before), or, with el.conc false, the two conduits only: they come up out of the ground, up the wall as high as the item is
   (its height), with no concrete round them. Drawn so in every view, named so (", NO CONCRETE"), and counted apart in the table, with no concrete for it.
   EXMOUTH: how far the pipe the cable is in stands above the block (or above the item's height): the cable leaves the conduit there, through its mouth. */
const exitBare = e => !!e && e.t === 'exit' && e.conc === false, EXMOUTH = 0.07;
/* (beta 7.16, CEF drawing) where the cable that comes up out of the ground at p leaves it: at the mouth of the pipe of the exit conduit there (it ran up
   inside it), whatever its height; with none drawn there, EXH above the ground, as before */
function exitTop(S, p) { const ex = S.els.find(e => e.t === 'exit' && Math.hypot(e.x - p[0], e.y - p[1]) < 0.5); return ex ? baseZ(S, ex) + Math.max(0.1, num(ex.h, EXH)) + EXMOUTH : groundZ(S, p) + EXH; }
/* the buried conduit that ends at an exit conduit which no cable uses yet: the way it runs from there, and how deep its lower pipe lies */
function exitRun(S, el) {
  let b = null;
  for (const r of S.runs) if (r.kind !== 'ladder' && r.kind !== 'trench' && buried(r)) for (const e of [0, 1]) {
    const P = r.pts, E = e ? P[P.length - 1] : P[0], N = e ? P[P.length - 2] : P[1], d = Math.hypot(E[0] - el.x, E[1] - el.y), len = Math.hypot(N[0] - E[0], N[1] - E[1]);
    if (d < 0.5 && len > 0.1 && (!b || d < b.d)) b = { d, u: [(N[0] - E[0]) / len, (N[1] - E[1]) / len], dp: runDepthD(r) - STD.hdpe / 2 };
  }
  return b;
}
function poleAt(S, p, r) { for (const e of S.els) if (isPole(e) && Math.hypot(e.x - p[0], e.y - p[1]) < (r || 0.45)) return e; return null; }
/* the aerial cable that meets a point: which way it leaves, and how high it is there */
/* (14 Nov) an item the user has hidden in the list: it is not drawn and not named, on the screen and on the sheets. It still counts: the cable keeps to a
   hidden trench, a cabinet keeps standing on a hidden pad, the table keeps its number. An ODF or rack equipment is hidden with its cabinet or rack. */
function hidEl(S, el) { if (!el) return false; if (el.hid) return true; if (inRack(el)) { const h = rackHost(S, el); if (h && h.hid) return true; } return false; }
function hidCount(S) { return S.els.filter(e => e.hid).length + S.runs.filter(r => r.hid).length; }
/* (14 Nov) The side of a riser pole its G.I. pipe stands on, as a direction on the plan. Where the user put it (el.ps, degrees from the right, turning to the
   left) it stays. Else it is the side where the trench, conduit or duct meets the pole: towards the run when the run ends beside the pole, along the run when
   it ends on the pole. With nothing drawn at the pole, the way the pole is turned. (A cable that goes up the pole puts the pipe on its own side: routeGeom.) */
function pipeSet(el) { return !!el && el.ps != null && el.ps !== '' && isFinite(+el.ps); }
function pipeSide(S, el) {
  if (pipeSet(el)) return [Math.cos(+el.ps * D2R), Math.sin(+el.ps * D2R)];
  let best = null; const c = [el.x, el.y];
  for (const r of S.runs || []) { if (r.kind === 'ladder' || r.kind === 'part' || !r.pts || r.pts.length < 2) continue;
    for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L2)), n = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(n[0] - c[0], n[1] - c[1]); if (d > 0.9 || (best && d >= best.d)) continue;
      const far = Math.hypot(a[0] - c[0], a[1] - c[1]) >= Math.hypot(b[0] - c[0], b[1] - c[1]) ? a : b; best = { d, v: d > 0.12 ? [n[0] - c[0], n[1] - c[1]] : [far[0] - c[0], far[1] - c[1]] }; } }
  if (best) { const l = Math.hypot(best.v[0], best.v[1]); if (l > 0.05) return [best.v[0] / l, best.v[1] / l]; }
  return rot2(1, 0, el.rot || 0);
}
function aerialAt(rg, p) { for (const l of rg.legs) if (l.type === 'aerial' && l.plan > 0.05) { const da = Math.hypot(l.a[0] - p[0], l.a[1] - p[1]), db = Math.hypot(l.b[0] - p[0], l.b[1] - p[1]); if (Math.min(da, db) < 0.45) { const s = da < db ? 1 : -1; return { u: [(l.b[0] - l.a[0]) / l.plan * s, (l.b[1] - l.a[1]) / l.plan * s], z: da < db ? l.za : l.zb }; } } return null; }
/* a closure put on a pole stands upright on its side, above the loop: its bottom, where the cables go in, is z */
function cloMount(S, rg, el) {
  const pole = poleAt(S, [el.x, el.y], 0.6); if (!pole) return null;
  const ae = aerialAt(rg, [pole.x, pole.y]), u = ae ? ae.u : rot2(1, 0, el.rot || 0), zc = ae ? ae.z : baseZ(S, pole) + (num(el.z, 0) > 0.5 ? num(el.z, 0) : Math.max(0.5, num(S.route.aerialH, STD.msg))), n = poleSide(rg, pole, u), off = poleR(pole, zc + CLOZ - baseZ(S, pole)) + STD.cloR + 0.005;
  return { pole, u, n, z: zc + CLOZ, c: [pole.x + n[0] * off, pole.y + n[1] * off] };
}
/* (14 Nov 17:00) a Dummy NAP stands on the side of its pole: the nearest pole or slim tower within 0.7 m. el.z: its bottom above the ground.
   napAt: the Dummy NAP that a point of a fiber ends at (on the NAP itself, or on its pole). */
const NAP_ON = ['rpole', 'epole', 'ezm', 'mono', 'tad', 'rtp'];
function napPole(S, e) { let b = null; for (const q of S.els) if (q !== e && NAP_ON.indexOf(q.t) >= 0) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < 0.7 && (!b || d < b.d)) b = { q, d }; } return b ? b.q : null; }
function napAt(S, p) { for (const e of S.els) if (e.t === 'dnap') { const h = napPole(S, e); if (Math.hypot(e.x - p[0], e.y - p[1]) < 0.3 || (h && Math.hypot(h.x - p[0], h.y - p[1]) < 0.45)) return e; } return null; }
const napZ = (S, e) => baseZ(S, e) + Math.max(0, num(e.z, 3));
/* where a Dummy NAP goes on pole q, on the side towards the point 'to': its middle, and its turn so that its front faces out */
function napSpot(q, to, e) { let v = [to[0] - q.x, to[1] - q.y]; const l = Math.hypot(v[0], v[1]); v = l > 0.02 ? [v[0] / l, v[1] / l] : rot2(1, 0, q.rot || 0); const off = Math.max(q.w / 2, 0.1) + num(e.d, 0.15) / 2 + 0.01; return { p: [Math.round((q.x + v[0] * off) * 1000) / 1000, Math.round((q.y + v[1] * off) * 1000) / 1000], rot: Math.round(((Math.atan2(v[0], -v[1]) / D2R) % 360 + 360) % 360 * 10) / 10 }; }
function elLayer(el) { const T = TYPES[el.t]; return el.st === 'P' ? 'pp' : T.g === 'tower' ? 'tw' : (el.t === 'epole' || el.t === 'hh') ? 'ex' : 'eq'; }
/* the hand hole or service box a point lies in */
function pitAt(S, p, skip) { for (const e of S.els) if (e !== skip && (e.t === 'hh' || e.t === 'sbox') && Math.hypot(e.x - p[0], e.y - p[1]) < Math.max(e.w, e.d) / 2 + 0.1) return e; return null; }
/* how deep the buried run at a point lies, or the usual depth where none is drawn */
function depthAt(S, p) { let d = 0; for (const r of S.runs) if (buried(r) && onRun(r, p, 0.3)) d = Math.max(d, runDepthD(r)); return d || flatD(UGD); }
/* ---------- label text: the name only. What the user typed replaces it. ---------- */
/* the name of a cable on the drawing: what it is and how long, as on the hand-made plans ("Proposed Duct Single Mode FOC, 72 Fibers: 50.0m") */
function focName(S, rg, f, k) { const R = cables(S)[k || 0] || S.route, P = rg.parts && rg.parts[k || 0], sm = P ? P.sum : rg.sum, c = String((R[f] || {}).cable || '').trim(), L = f === 'ae' ? sm.ae : sm.ugt; return 'PROPOSED ' + (c ? c + ' ' : '') + 'FOC ' + f.toUpperCase() + cabIdTxt(f, k) + (f !== 'ae' && L > 0.05 ? ': ' + f1(L) + 'm' : ''); }      /* (14 Nov) the aerial cable says no length: how far it is drawn inside the site says nothing about the cable */
/* (beta 7.65, F-b, the owner: "... the cable lables on the plan will be "PROPOSED 24C FIG-8 FOC AE · C-1234-L1". includes the CEF also") the cable's name as
   the splicing details give it, after its kind: the aerial cable the RUN's (its ID and leg), the UG cable its own (the next leg); the app gives them (APP.cabIds,
   one per cable of the plan); none given: nothing, as before */
function cabIdTxt(f, k) { const L = typeof APP !== 'undefined' && APP && Array.isArray(APP.cabIds) ? APP.cabIds[k || 0] : null, id = L ? String(L[f === 'ae' ? 'ae' : 'ug'] || '').trim() : ''; return id ? ' \u00b7 ' + id : ''; }
function elLabel(S, el) {
  const s = elLabel0(S, el), T = tyOf(el); if (el.name || el.st !== 'P' || !T || T.g === 'tower') return s;      /* a proposed item says so, as on the hand-made plans */
  if (el.t === 'dnap') return 'PROPOSED ' + (String(el.size || '').trim() ? String(el.size).trim().toUpperCase() + ' ' : '') + 'DUMMY NAP';      /* (14 Nov 17:00) */
  if (el.t === 'odf') { const h = hostOf(S, [el.x, el.y], el); return 'PROPOSED ' + (el.size ? el.size + ' ' : '') + 'ODF' + (el.fdu ? ' ' + String(el.fdu).toUpperCase() : '') + (h && h.st !== 'P' && h.t !== 'cabin' ? ' @EXISTING ' + elLabel0(S, h) : ''); }      /* (stage 36, item 130) its FDU ID when the splicing details gave it one (el.fdu) */
  return 'PROPOSED ' + s;
}
function elLabel0(S, el) {
  const T = tyOf(el); if (el.name) return String(el.name).toUpperCase(); if (el.t === 'odf' && el.fdu) return 'ODF ' + String(el.fdu).toUpperCase();      /* (stage 36, item 130) an existing ODF: its FDU ID as the splicing details gave it */
  if (postOf(el)) return 'CONCRETE SERVICE ENTRANCE POST';      /* (beta 7.22, entrance post) (PROPOSED in front of it when proposed, as every item) */
  const nm = (T.cn || T.s).toUpperCase();
  if (T.g === 'tower') return nm + (nameOn(S, 'th') ? ' ' + f2(Math.round(num(el.th, 0) * 10) / 10) + ' m' : '');      /* its height only when the user asks for it */
  if (el.t === 'sbox' && SBOX[el.ty]) return nm + ' ' + el.ty;                 /* a box of the standard: its type says its size and depth */
  if (el.t === 'hh' || el.t === 'sbox') return nm + deepNote(num(el.dp, UGD));
  if (T.num) { const same = S.els.filter(q => q.t === el.t && (el.t !== 'cabin' || isTR(q) === isTR(el))), i = same.findIndex(q => q.id === el.id); if (same.length > 1 && i >= 0) return nm + ' ' + (i + 1); }      /* (fix 47: cabins and telco rooms are counted apart; open and closed racks together) */       /* ODC 1, ODC 2: so that a detail can say which one it shows */
  if (exitBare(el)) return nm + ', NO CONCRETE';      /* (beta 7.16, CEF drawing) the exit conduit with its conduits only */
  return nm;
}
const labRec = (S, key) => (S.lab && S.lab[key]) || null;
/* (stage 37, item 138, Edit text) "All like it": S.labF[kind] holds a format (and size, highlight) for every name of one kind (labKind: the kind of item it
   names, or what it says: every closure, every length, every porthole). A name's own value (S.lab[key]) comes first, even one set back to the plain look
   (false, 0, 1): so "This one" can undo for one name what "All like it" did. labGet: a name's value of field f, its own or its kind's. */
function labKind(S, key) {
  key = String(key || ''); const e = (S.els || []).find(q => q.id === key); if (e) return 'el:' + (e.t === 'cabin' && typeof isTR === 'function' && isTR(e) ? 'troom' : e.t);
  const r = (S.runs || []).find(q => q.id === key); if (r) return 'run:' + r.kind;
  const m = /^[a-z]+/i.exec(key.replace(/~.*$/, '')), w = m ? m[0] : key; return /^len/.test(w) ? 'len' : w;
}
const labFk = (S, f) => !!S.labF && typeof S.labF === 'object' && Object.keys(S.labF).some(k => S.labF[k] && S.labF[k][f] !== undefined);
function labGet(S, key, f) { const r = labRec(S, key); if (r && r[f] !== undefined) return r[f]; const K = S.labF && typeof S.labF === 'object' ? S.labF[labKind(S, key)] : null; return K && typeof K === 'object' ? K[f] : undefined; }
const LFMT = ['al', 'wr', 'sp', 'fnt', 'b', 'it', 'u', 'c', 'sh'];
/** a name's format, its own or its kind's (null: none, as before): { al 'l'|'c'|'r', wr (wrap width, mm on a sheet for a name of the usual 2.4 mm), sp (line
 *  spacing, of the usual), fnt, b (bold or not, where it was set), it, u, c (its colour '#RRGGBB'), sh (its shadow's colour) } */
function labFmt(S, key) {
  const F = {}; let any = false; const g = f => labGet(S, key, f), set = (f, v) => { F[f] = v; any = true; };
  const al = g('al'), wr = +g('wr'), sp = +g('sp'), fnt = g('fnt'), b = g('b'), c = g('c'), sh = g('sh');
  if (al === 'l' || al === 'c' || al === 'r') set('al', al); if (wr > 0) set('wr', clamp(wr, 0.5, 999)); if (sp > 0 && sp !== 1) set('sp', clamp(sp, 0.5, 3));
  if (fnt === 'narrow' || fnt === 'times' || fnt === 'courier') set('fnt', fnt); if (typeof b === 'boolean') set('b', b); if (g('it') === true) set('it', true); if (g('u') === true) set('u', true);
  if (typeof c === 'string' && HL_HEX.test(c)) set('c', c.toUpperCase()); if (typeof sh === 'string' && HL_HEX.test(sh)) set('sh', sh.toUpperCase());
  return any ? F : null;
}
const labFmts = S => (!!S.lab && Object.keys(S.lab).some(k => S.lab[k] && LFMT.some(f => S.lab[k][f] !== undefined))) || LFMT.some(f => labFk(S, f));
/* (fix 47) the size the user gave this one name: a part of the size of the names of the plan (S.lab[key].k), 1 when none */
const LABK = [0.7, 0.85, 1, 1.2, 1.4, 1.7, 2];
function labK(S, key) { const k = +labGet(S, key, 'k'); return k > 0 ? clamp(k, 0.5, 3) : 1; }
const labKs = S => (!!S.lab && Object.keys(S.lab).some(k => S.lab[k] && +S.lab[k].k > 0 && +S.lab[k].k !== 1)) || labFk(S, 'k');
/* (beta 7.41, stage 34, item 113, CEF text highlight) the owner: "text highlight is not found on the CEF, please put it here and on the splicng as well". A name
   of the plan (S.lab[key].hl '#RRGGBB', as the Drawing's highlight of beta 7.30) gets a fill of that colour behind its text: its label box (the text and about a
   quarter of its letter height all round, 0.6 mm at the sheets' 2.4 mm names, the splicing drawings' margin), over the lines of the drawing, under the texts. The
   text keeps its colour. None: nothing drawn, as before. */
const HL_HEX = /^#[0-9a-f]{6}$/i;
function labHl(S, key) { const v = labGet(S, key, 'hl'); return typeof v === 'string' && HL_HEX.test(v) ? v.toUpperCase() : null; }
const labHls = S => (!!S.lab && Object.keys(S.lab).some(k => labHl(S, k))) || labFk(S, 'hl');
function labText(S, key, def) { const r = labRec(S, key); return r && r.t ? String(r.t).toUpperCase() : def; }
/* (beta 7.62, the owner's leftover list, L4) the closure the CEF adds on its own on a riser pole (no closure drawn there): its ID, typed on the splicing
   page or on the pole record, kept in the plan (S.cloIds: the riser pole's id → the ID) and named on the sheet as a drawn closure's ID is (in place of
   PROPOSED CLOSURE); none: as before */
function autoCloName(S, j) { const v = S && S.cloIds && typeof S.cloIds === 'object' && j && j.pole ? S.cloIds[j.pole.id] : ''; return typeof v === 'string' && v.trim() ? v.trim().toUpperCase() : 'PROPOSED CLOSURE'; }
/* where the user dragged a label to, measured from its item. v: 'p' on the plan, 'i0' to 'i3' in the isometric, one for each way it can be turned */
function labOff(S, key, v) { const r = labRec(S, key); return r && Array.isArray(r[v]) && isFinite(r[v][0]) && isFinite(r[v][1]) ? r[v] : null; }
/* (beta 7.86, the owner, 30 Dec 2026, photo 3: "allow the user to point the labels arrow where it should be based on user preference. allow also the user to hide the labels arrow (this is applicable to all labels on the plan and CEF)") S.lab[key].na 1: this name's
   arrow is not drawn, on any view or sheet; S.lab[key].t_<v> [dx, dy]: where its arrow points on that view (v as labOff's), measured from its item as its place is. Gives { na, d } or null. */
function labArw(S, key, v) { const r = labRec(S, key), d = labOff(S, key, 't_' + v); return r && (r.na || d) ? { na: r.na ? 1 : 0, d } : null; }
const labArws = S => !!S.lab && Object.keys(S.lab).some(k => S.lab[k] && (S.lab[k].na || Object.keys(S.lab[k]).some(f => f.slice(0, 2) === 't_')));

/* ---------- FOC route: legs, the vertical parts the app adds, loops, lengths, clashes ---------- */
function edgeCross(S, a, b) {
  const L = S.site.L, W = S.site.W, ts = [], E = [[[0, 0], [L, 0]], [[L, 0], [L, W]], [[L, W], [0, W]], [[0, W], [0, 0]]];
  for (const [c, d] of E) {
    const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) continue;
    const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
    if (t > 1e-6 && t < 1 - 1e-6 && u >= 0 && u <= 1) ts.push(t);
  }
  return ts.sort((x, y) => x - y);
}
/* The line a cable ladder follows: its drawn points, with each corner turned into a bend, the way a ladder is built.
   Each station has its point p, the direction n square to the ladder (to the left of the way it runs), k: how far the rails stand from p along n as a factor of half the width
   (1 on a straight and in a bend, more at a corner too tight to bend, which is mitred), and c: 1 at the middle of a corner. */
const LADC = new WeakMap();
function ladPath(r) {
  const key = JSON.stringify(r.pts) + '|' + r.w + '|' + (r.mount || ''), hit = LADC.get(r); if (hit && hit.key === key) return hit.st;
  const Q = [], st = []; for (const p of r.pts || []) if (!Q.length || Math.hypot(p[0] - Q[Q.length - 1][0], p[1] - Q[Q.length - 1][1]) > 0.02) Q.push([p[0], p[1]]);
  const hw = ladPW(r) / 2, n = Q.length, dir = i => { const dx = Q[i + 1][0] - Q[i][0], dy = Q[i + 1][1] - Q[i][1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; };
  if (n > 1) {
    const d0 = dir(0); st.push({ p: Q[0], n: [-d0[1], d0[0]], k: 1 });
    for (let i = 1; i < n - 1; i++) {
      const a = dir(i - 1), b = dir(i), turn = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]), half = Math.abs(turn) / 2;      /* turn: to the left is positive */
      if (half < 0.015) { st.push({ p: Q[i], n: [-a[1], a[0]], k: 1 }); continue; }
      /* the radius of the middle line: 0.28 m at the inside rail, but the bend never leaves the drawn corner by more than 0.2 m, and never takes more than 0.45 of a side */
      const rc = Math.min(isWallLad(r) ? hw + 0.06 : hw + 0.28, 0.2 / (1 / Math.cos(half) - 1), 0.45 * Math.min(a[2], b[2]) / Math.tan(half));      /* (beta 7.2 / 2.45.3: one flat on the wall takes the corner of the room tight, along both walls) */
      if (rc < hw + 0.05 || half > 1.4) { const bx = -a[1] - b[1], by = a[0] + b[0], bl = Math.hypot(bx, by) || 1; st.push({ p: Q[i], n: [bx / bl, by / bl], k: Math.min(3, 1 / Math.max(0.2, Math.cos(half))), c: 1 }); continue; }
      const T = rc * Math.tan(half), sg = turn > 0 ? 1 : -1, t0 = [Q[i][0] - a[0] * T, Q[i][1] - a[1] * T], C = [t0[0] - a[1] * sg * rc, t0[1] + a[0] * sg * rc];
      const m = Math.max(2, Math.ceil(Math.abs(turn) / (Math.PI / 12))), a0 = Math.atan2(t0[1] - C[1], t0[0] - C[0]);
      for (let j = 0; j <= m; j++) { const an = a0 + turn * j / m, rx = Math.cos(an), ry = Math.sin(an); st.push({ p: [C[0] + rx * rc, C[1] + ry * rc], n: [-rx * sg, -ry * sg], k: 1, c: j === Math.round(m / 2) ? 1 : 0 }); }
    }
    const dl = dir(n - 2); st.push({ p: Q[n - 1], n: [-dl[1], dl[0]], k: 1 });
  }
  LADC.set(r, { key, st }); return st;
}
/* along a ladder path: its length, and the place at a distance s from its start: the point p, and v from p to the left rail */
function ladWalk(ST, hw) {
  const D = [0]; for (let i = 1; i < ST.length; i++) D.push(D[i - 1] + Math.hypot(ST[i].p[0] - ST[i - 1].p[0], ST[i].p[1] - ST[i - 1].p[1]));
  const tot = D[D.length - 1] || 0;
  return { D, tot, at: q => { let i = 1; while (i < ST.length - 1 && D[i] < q) i++; const a = ST[i - 1], b = ST[i], t = clamp((q - D[i - 1]) / Math.max(1e-9, D[i] - D[i - 1]), 0, 1), L = (u, v) => u + (v - u) * t; return { p: [L(a.p[0], b.p[0]), L(a.p[1], b.p[1])], v: [L(a.n[0] * a.k, b.n[0] * b.k) * hw, L(a.n[1] * a.k, b.n[1] * b.k) * hw], i: i - 1, t }; } };
}
/* the line a fiber follows on a run: a ladder with its bends, anything else as it was drawn */
const runLine = r => r.kind === 'ladder' ? ladPath(r).map(q => q.p) : r.pts;
/* where a point lies on a drawn run: how far along it, on which piece, and the point itself */
function onRun(r, p, tol) {
  let best = null, acc = 0; const RP = runLine(r);
  for (let i = 0; i + 1 < RP.length; i++) {
    const a = RP[i], b = RP[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 1e-6) continue;
    const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l), 0, 1), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d <= tol && (!best || d < best.d - 1e-9)) best = { d, s: acc + t * l, i, q };
    acc += l;
  }
  return best;
}
/* the way from a to b along a run that both lie on, corners and all */
function pathOn(r, a, b, tol) {
  const A = onRun(r, a, tol), B = onRun(r, b, tol); if (!A || !B || Math.abs(A.s - B.s) < 0.05) return null;
  const fw = A.s < B.s, lo = fw ? A : B, hi = fw ? B : A, P = [lo.q], RP = runLine(r);
  for (let i = lo.i + 1; i <= hi.i; i++) P.push(RP[i]);
  P.push(hi.q);
  const out = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.02);
  if (!fw) out.reverse();
  return out.length > 1 ? out : null;
}
/* what carries a piece of fiber between two points: a ladder first, then a new trench, a new conduit, an existing conduit */
function carrier(S, a, b, want) {
  let best = null; const skip = r => r.kind === 'part' || (want === 'ladder' ? r.kind !== 'ladder' : want ? r.kind === 'ladder' : false), rank = r => r.kind === 'ladder' ? 4 : r.kind === 'trench' ? 3 : r.st === 'P' ? 2 : 1;
  for (const r of S.runs) {
    if (skip(r)) continue;
    const P = pathOn(r, a, b, 0.3); if (!P) continue;
    const k = rank(r);
    if (!best || k > best.k) best = { r, P, k };
  }
  if (best) return best;
  /* no single run carries it: the two points may be on two runs that meet, end to end or in the same hand hole or service box. The cable then runs through both. */
  const R = S.runs.filter(r => !skip(r) && r.pts && r.pts.length > 1), ends = r => [r.pts[0], r.pts[r.pts.length - 1]], near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const meet = (p, q) => { if (near(p, q) < 0.35) return true; const x = pitAt(S, p), y = pitAt(S, q); return !!x && x === y; };
  for (const r1 of R) { if (!onRun(r1, a, 0.3)) continue; for (const r2 of R) { if (r2 === r1 || !onRun(r2, b, 0.3)) continue;
    for (const e1 of ends(r1)) for (const e2 of ends(r2)) if (meet(e1, e2)) {
      const P1 = near(a, e1) < 0.06 ? null : pathOn(r1, a, e1, 0.3), P2 = near(e2, b) < 0.06 ? null : pathOn(r2, e2, b, 0.3); if (!P1 && !P2) continue;
      const parts = []; if (P1) parts.push({ r: r1, P: P1 }); if (near(e1, e2) > 0.05) parts.push({ r: P1 ? r1 : r2, P: [e1, e2] }); if (P2) parts.push({ r: r2, P: P2 });
      let len = 0; for (const k of parts) for (let i = 0; i + 1 < k.P.length; i++) len += near(k.P[i], k.P[i + 1]);
      if (!best || len < best.len) best = { parts, len, r: parts[0].r, P: parts[0].P };
    } } }
  return best;
}
/* beta 4.2: the way of the UG cable from a to b along what is drawn: trenches, conduits and cable ladders, from one to the next where they meet or come
   close. The points to give the fiber: a, where it comes onto each run and where it leaves it, b. null when nothing drawn leads there (it then goes straight). */
function followRuns(S, a, b, at) {      /* 2.45.1 / beta 6.9: at, how far an end of the cable may be from a run (1.2 m unless said) */
  const R = (S.runs || []).filter(r => r.kind !== 'part' && r.pts && r.pts.length > 1), d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); if (!R.length || d2(a, b) < 0.1) return null;
  const JT = 1.5, AT = at || 1.2, N = [{ p: a, r: -1, s: 0 }, { p: b, r: -1, s: 0 }], E = [], on = R.map(() => []);      /* JT: a step from one run to another; AT: from an end of the cable onto a run */
  const proj = (r, p) => { let best = null, s0 = 0; for (let i = 0; i + 1 < r.pts.length; i++) { const u = r.pts[i], v = r.pts[i + 1], L = d2(u, v); if (L < 1e-6) continue; const t = clamp(((p[0] - u[0]) * (v[0] - u[0]) + (p[1] - u[1]) * (v[1] - u[1])) / (L * L), 0, 1), q = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t], d = d2(p, q); if (!best || d < best.d) best = { d, q, s: s0 + t * L }; s0 += L; } return best; };
  const node = (ri, q, s) => { const k = on[ri].find(i => Math.abs(N[i].s - s) < 0.02); if (k != null) return k; N.push({ p: [q[0], q[1]], r: ri, s }); on[ri].push(N.length - 1); return N.length - 1; };
  const edge = (i, j, w) => { if (i !== j) E.push([i, j, w]); };
  const len = R.map(r => { let L = 0; for (let i = 0; i + 1 < r.pts.length; i++) L += d2(r.pts[i], r.pts[i + 1]); return L; }), ends = R.map((r, ri) => [node(ri, r.pts[0], 0), node(ri, r.pts[r.pts.length - 1], len[ri])]);
  R.forEach((r, ri) => {
    for (const k of [0, 1]) { const q = proj(r, N[k].p); if (q && q.d < AT) edge(k, node(ri, q.q, q.s), q.d * 1.5 + 0.05); }      /* the two ends of the cable, onto this run */
    R.forEach((r2, rj) => { if (rj === ri) return; for (const e of ends[rj]) { const q = proj(r, N[e].p); if (!q) continue; const same = pitAt(S, N[e].p) && pitAt(S, N[e].p) === pitAt(S, q.q); if (q.d < JT || same) edge(e, node(ri, q.q, q.s), q.d < 0.06 || same ? q.d + 0.01 : q.d * 3 + 0.3); } });      /* an end of another run that comes close to this one; in the same hand hole or service box they are joined */
  });
  on.forEach(L => { L.sort((i, j) => N[i].s - N[j].s); for (let i = 0; i + 1 < L.length; i++) edge(L[i], L[i + 1], N[L[i + 1]].s - N[L[i]].s); });      /* along each run */
  edge(0, 1, 2.5 * d2(a, b) + 1);
  const D = N.map(() => 1e18), prev = N.map(() => -1), done = N.map(() => false), adj = N.map(() => []); for (const [i, j, w] of E) { adj[i].push([j, w]); adj[j].push([i, w]); }
  D[0] = 0;
  for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || D[u] > 1e17 || u === 1) break; done[u] = true; for (const [v, w] of adj[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; prev[v] = u; } }
  if (prev[1] < 0 || prev[1] === 0) return null;
  const path = []; for (let u = 1; u >= 0; u = prev[u]) path.unshift(u);
  const out = [], r2 = v => Math.round(v * 100) / 100;
  path.forEach((u, i) => { const pv = path[i - 1], nx = path[i + 1]; if (pv != null && nx != null && N[u].r >= 0 && N[pv].r === N[u].r && N[nx].r === N[u].r) return;      /* a point in the middle of a stretch along one run is left out: the run carries the cable */
    const p = u < 2 ? N[u].p : [r2(N[u].p[0]), r2(N[u].p[1])], l = out[out.length - 1]; if (!l || d2(l, p) > 0.05) out.push(p); else if (u === 1) out[out.length - 1] = p; });
  return out.length > 2 ? out : null;
}
/* a line drawn for the whole FOC route, in its order: its points on poles are at the poles. The last pole on the way is the riser pole: up to it the cable is
   aerial (AE), from it on it is underground (UG) and follows what is drawn. With no pole on the way all of it is UG; ending on a pole all of it is AE. */
function layFoc(S, pts, how) {
  /* beta 4.2 (19:25). how: 'ae' all of it aerial; 'ug' all of it underground, following what is drawn; else the app decides, by the user's rule:
     a piece that runs along a trench, a conduit or a cable ladder (or starts in a hand hole, a service box or an exit conduit) is underground, and so is
     all that follows it to the ODF; what comes before is aerial. The cable goes underground at the riser pole: the last pole before what carries it.
     Nothing drawn carries it: aerial all the way. A line drawn from the ODF outwards is read the other way round. Points closer than 12 cm are one point. */
  const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), P = [];
  for (const p of pts) { const e = poleAt(S, p), q = e ? [e.x, e.y] : [p[0], p[1]], l = P[P.length - 1]; if (!l || d2(l, q) > 0.12) P.push(q); else if (e || !poleAt(S, l)) P[P.length - 1] = q; }
  const lay = U => { const out = []; for (let i = 0; i + 1 < U.length; i++) { const C = cabPath(S, U[i], U[i + 1]), F = C || (carrier(S, U[i], U[i + 1]) ? null : followRuns(S, U[i], U[i + 1])); (F || [U[i], U[i + 1]]).forEach((q, k) => { if (i > 0 && k === 0) return; const l = out[out.length - 1]; if (!l || d2(l, q) > 0.12) out.push(q); else if (out.length > 1 && !poleAt(S, l)) out[out.length - 1] = q; }); } spurs(out); return out.length > 1 ? out : []; };
  /* (beta 7.16, CEF drawing) where the line laid goes out to a point and straight back (a rough stroke that went past the corner of the trench, or round a
     cabin's ladder), that spur is taken off, unless its tip is an item the cable goes to: a pole, a pit, an exit conduit, a porthole, an ODF, a closure */
  const spurs = Q => { const item = p => !!poleAt(S, p) || !!pitAt(S, p) || S.els.some(e => ['exit', 'odf', 'clo', 'dnap'].indexOf(e.t) >= 0 && d2([e.x, e.y], p) < 0.3) || !!portAt(S, p, 0.15) || !!odfInCabin(S, p, 0.3);
    const back = k => { const u = [Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]], v = [Q[k + 1][0] - Q[k][0], Q[k + 1][1] - Q[k][1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]); return lu > 1e-6 && lv > 1e-6 && (u[0] * v[0] + u[1] * v[1]) / (lu * lv) < -0.995; };      /* it turns straight back along its line */
    for (let k = 1; k + 1 < Q.length;) { if (item(Q[k])) { k++; continue; } if (d2(Q[k - 1], Q[k + 1]) < 0.15) Q.splice(k, 2); else if (back(k)) Q.splice(k, 1); else { k++; continue; } k = Math.max(1, k - 1); } return Q; };
  if (how === 'ae') return { ae: P.length > 1 ? P : [], ug: [], how: 'ae' };
  if (how === 'ug') return { ae: [], ug: lay(P), how: 'ug' };
  const atOdf = p => { const h = hostOf(S, p); return !!(h && h.t === 'cabin') || S.els.some(e => e.t === 'odf' && (d2([e.x, e.y], p) < 0.45 || (h && inPoly([e.x, e.y], elPoly(h))))); };
  if (P.length > 1 && atOdf(P[0]) && !atOdf(P[P.length - 1])) P.reverse();
  const under = p => !!pitAt(S, p) || S.els.some(e => e.t === 'exit' && d2([e.x, e.y], p) < 0.5);
  const inCab = p => !!cabinOf(S, p) || !!portAt(S, p, 0.3);      /* 2.45.1 / beta 6.9: a piece that goes into a cabin, or to its porthole, is underground: it comes up the exit conduit at the wall */
  let k = -1; for (let i = 0; i + 1 < P.length; i++) if (under(P[i]) || inCab(P[i + 1]) || carrier(S, P[i], P[i + 1]) || followRuns(S, P[i], P[i + 1])) { k = i; break; }
  if (k < 0) return { ae: P.length > 1 ? P : [], ug: [], how: 'none' };
  let r = k; for (let i = k; i >= 0; i--) if (poleAt(S, P[i])) { r = i; break; }
  const ae = P.slice(0, r + 1);
  return { ae: ae.length > 1 ? ae : [], ug: lay(P.slice(r)), how: 'auto' };
}
/* the poles, hand holes, service boxes and exit conduits that a drawn line passes close to become points of it, in the order it passes them (beta 7.16, CEF drawing:
   and the porthole of a cabin where it goes through the cabin's wall near one) */
function viaItems(S, P, reach) {
  const out = [], T = ['rpole', 'epole', 'hh', 'sbox', 'exit'], r = reach || 0.5;
  for (let i = 0; i < P.length; i++) { out.push(P[i]); if (i + 1 >= P.length) break; const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const hit = [];
    for (const e of S.els) { if (T.indexOf(e.t) < 0) continue; const t = ((e.x - a[0]) * (b[0] - a[0]) + (e.y - a[1]) * (b[1] - a[1])) / (L * L); if (t <= 0.02 || t >= 0.98) continue; const d = Math.hypot(a[0] + (b[0] - a[0]) * t - e.x, a[1] + (b[1] - a[1]) * t - e.y); if (d < r && Math.hypot(e.x - a[0], e.y - a[1]) > 0.1 && Math.hypot(e.x - b[0], e.y - b[1]) > 0.1) hit.push({ t, p: [e.x, e.y] }); }
    if (!S.room) for (const c of S.els) if (c.t === 'cabin' && inCabin(c, a, 0.03) !== inCabin(c, b, 0.03)) for (const q of cabinPorts(c)) { const t = ((q.at[0] - a[0]) * (b[0] - a[0]) + (q.at[1] - a[1]) * (b[1] - a[1])) / (L * L); if (t <= 0.02 || t >= 0.98) continue; if (Math.hypot(a[0] + (b[0] - a[0]) * t - q.at[0], a[1] + (b[1] - a[1]) * t - q.at[1]) < r) hit.push({ t, p: [Math.round(q.at[0] * 100) / 100, Math.round(q.at[1] * 100) / 100] }); }      /* (beta 7.16, CEF drawing) the line goes through the wall of a cabin by a porthole: that porthole is a point of it */
    hit.sort((p, q) => p.t - q.t).forEach(h => out.push(h.p)); }
  return out;
}
/* a closure that lies in a hand hole or a service box, or on the ground: its two ends, where the cables go in, and the height of its middle */
function cloLie(S, el) {
  const r = Math.max(0.06, Math.min(el.d, Math.max(0.02, num(el.h, 0.3))) / 2), pit = pitAt(S, [el.x, el.y]);
  return { r, pit, zc: pit ? baseZ(S, pit) - flatD(Math.max(0.1, num(pit.dp, UGD))) + r + 0.05 : baseZ(S, el) + Math.max(0, num(el.z, 0)) + r, ends: [loc(el, -el.w / 2 - 0.05, 0), loc(el, el.w / 2 + 0.05, 0)] };
}
/* an ODF that stands inside a cabin (in the sketch of its inside), near a point of the site: where it is and how high */
function odfInCabin(S, p, tol) {
  if (S.room) return null; let b = null;
  for (const c of S.els) if (c.t === 'cabin' && c.inside && Array.isArray(c.inside.els)) for (const q of c.inside.els) if (q.t === 'odf') {
    const at = fromRoom(c, [q.x, q.y]), d = Math.hypot(at[0] - p[0], at[1] - p[1]); if (d > (tol || 0.4) || (b && d >= b.d)) continue;
    const h = rackHost(c.inside, q), K = h ? rackOf(h) : null; b = { d, at, cabin: c, z: baseZ(S, c) + (h ? K.zb + (uOf(c.inside, h, q) - 1 + units(q) / 2) * RU : num(q.h, 0.4) / 2) };
  }
  return b;
}
/* beta 4.2 (19:25): where the cable goes into an outdoor cabinet, and where on that face. One rule for the plan, the isometric, the details and the lengths.
   el.cab.in: 'T' through the roof, 'B' through the base, 'L' 'R' 'K' through the left, the right or the back wall (as seen from the door). Anything else: the app
   chooses by how the cable arrives: at the height of the roof or above it (a ladder over the cabinet) it comes down through the roof; from lower it goes down
   the outside and in through the base. el.cab.iu, iv, iz: where on that face (across, front to back, height above the foot); not set: nearest to where the
   cable arrives. arr: { a: [x, y], z }, where the plan's cable comes from; null when none arrives. */
function odcPort(S, el, arr) {
  const cb = el.cab || {}, w = el.w, d = el.d, h = Math.max(0.02, num(el.h, 0.02)), z0 = baseZ(S, el) + (el.z != null ? Math.max(0, num(el.z, 0)) : 0), has = v => v != null && v !== '' && isFinite(+v);
  const q = arr ? rot2(arr.a[0] - el.x, arr.a[1] - el.y, -(el.rot || 0)) : null, zr = arr ? arr.z - z0 : null, man = typeof cb.in === 'string' && cb.in.length === 1 && 'TBLRK'.indexOf(cb.in) >= 0;
  const f = man ? cb.in : arr && zr >= h - 0.05 ? 'T' : 'B', cx = v => clamp(v, -w / 2 + 0.05, w / 2 - 0.05), cy = v => clamp(v, -d / 2 + 0.05, d / 2 - 0.05);
  const sd = cb.side === 'R' ? 1 : -1, col = sd * (w / 2 - 0.05 - clamp(num(cb.off, 0.03), 0.01, Math.max(0.01, w / 2 - 0.07)));
  let lx = man && has(cb.iu) ? +cb.iu : null, ly = man && has(cb.iv) ? +cb.iv : null, iz = man && has(cb.iz) ? +cb.iz : arr ? zr : 0.3;
  if (f === 'T') { lx = cx(lx != null ? lx : q ? clamp(q[0], -w / 2 + 0.12, w / 2 - 0.12) : col); ly = cy(ly != null ? ly : q ? clamp(q[1], -d / 2 + 0.12, d / 2 - 0.12) : 0); }
  else if (f === 'B') { const tx = lx != null ? lx : q ? q[0] : col, ty = ly != null ? ly : q ? q[1] : -d / 2; let b = null, bd = 1e9; for (const k of cabHoles(el)) { const dd = Math.hypot(k.x - tx, k.y - ty); if (dd < bd) { bd = dd; b = k; } } lx = b ? b.x : cx(tx); ly = b ? b.y : cy(ty); }      /* through the base it is one of the holes in the floor */
  else if (f === 'K') { lx = cx(lx != null ? lx : q ? q[0] : 0); ly = cy(ly != null ? ly : 0); }
  else { ly = cy(ly != null ? ly : q ? q[1] : 0); lx = cx(lx != null ? lx : 0); }
  iz = clamp(iz, Math.min(0.15, h / 2), Math.max(0.15, h - 0.2));
  const t = f === 'L' ? loc(el, -w / 2, ly) : f === 'R' ? loc(el, w / 2, ly) : f === 'K' ? loc(el, lx, d / 2) : loc(el, lx, ly);
  return { f, lx, ly, iz, auto: !man, col, z0, h, p: [t[0], t[1], f === 'T' ? z0 + h : f === 'B' ? z0 : z0 + iz], X: arr ? { p: [arr.a[0], arr.a[1], arr.z], lay: 'ug' } : null };
}
/* ---------- 2.45.1 / beta 6.9: the UG fiber into a cabin: up the exit conduit at the wall, through the porthole, along the cable ladder, to the rack and into the ODF ----------
   What stands inside a cabin is in the sketch of its inside (el.inside): the porthole, the cable ladder, the racks and the ODF. A UG fiber of the site that goes on
   inside a cabin (a point of it on the ladder, on the rack or on the ODF in it) is worked out on what that sketch holds, at its heights. A cabin whose inside was
   never sketched has the porthole cabinPorts gives it, and nothing else. */
const WALLO = 0.13;      /* the outer face of a cabin wall, out from the line of the plan (the wall, 0.1 m, lies outside the room): where the cable goes up the wall to the porthole */
function cabinOf(S, p, mg) { if (!S || S.room || !p) return null; for (const e of S.els) if (e.t === 'cabin' && inCabin(e, p, mg == null ? 0.03 : mg)) return e; return null; }
/* the sketch of the inside of a cabin, or a stand-in for one never sketched (made here, never kept) */
const ROOMC = new WeakMap();
function cabRoom(el) { const I = el.inside; if (I && I.site && Array.isArray(I.els)) return I.room ? I : Object.assign({}, I, { room: true }); const k = [el.w, el.d, el.h, el.tr ? 1 : 0].join('|'), c = ROOMC.get(el); if (c && c.k === k) return c.R; const R = newRoom(el); ROOMC.set(el, { k, R }); return R; }
/* the porthole of cabin c the cable from 'from' (outside) comes in by: the one nearest to it. With none drawn, a place on the wall nearest to it, at porthole height (made: 1) */
function cabPortFor(c, from) {
  let b = null; for (const q of cabinPorts(c)) { const d = Math.hypot(q.at[0] - from[0], q.at[1] - from[1]); if (!b || d < b.d) b = { d, q }; } if (b) return b.q;
  const r = toRoom(c, from), w = c.w, d = c.d, cx = clamp(r[0], 0, w), cy = clamp(r[1], 0, d), h = Math.max(1, num(c.h, 2.8));      /* the point of the walls nearest to it, from outside as from inside */
  const k = r[0] > 0 && r[0] < w && r[1] > 0 && r[1] < d ? wallOf(w, d, r[0], r[1]) : wallOf(w, d, cx === 0 ? 0 : cx === w ? w : cx, cy === 0 ? 0 : cy === d ? d : cy);
  return Object.assign(k, { z: clamp(h - 0.45, 0.3, h - 0.2), st: 'P', at: loc(c, k.x - w / 2, k.y - d / 2), made: 1 });
}
const portOut = (c, q) => { const n = rot2(q.n[0], q.n[1], c.rot || 0); return [q.at[0] + n[0] * WALLO, q.at[1] + n[1] * WALLO]; };
/* (beta 7.16, CEF drawing) the owner: "Exit Conduits to porthole: FOC not using the conduit holes". A porthole is a plate in the wall with six holes, two
   rows of three, as it is drawn (portPlate): each cable that goes through it takes a hole of its own and goes through the wall there, level, from its
   outer face to the inside, the bottom row first, the hole nearest to where the cable comes from along the wall first. portHoles: the holes of porthole q
   of cabin c, du along the wall (as q.u counts it) and dz up, from the middle of the porthole; holeAt: a hole in the sketch of the inside (w on the wall
   line, o on the outer face, WALLO out), the same on the site (W, O), and its height above the cabin's floor; pickHole: the hole a cable takes, holes
   keeping the ones already taken (cable by cable, in their order: routeGeom and viaRoute go the same way). */
const PHOLE = { dz: 0.08, k: 0.6 };
function portHoles(c, q) {
  const len = q.face === 'F' || q.face === 'B' ? c.w : c.d, hw = Math.max(0.05, Math.min(0.25, len / 2 - 0.02)), u0 = clamp(q.u, -len / 2 + hw + 0.02, len / 2 - hw - 0.02) - q.u, o = [];
  for (const dz of [-PHOLE.dz, PHOLE.dz]) for (const i of [-1, 0, 1]) o.push({ du: u0 + i * hw * PHOLE.k, dz });
  return o;
}
function holeAt(c, q, h) { const t = [-q.n[1], q.n[0]], w = [q.x + t[0] * h.du, q.y + t[1] * h.du], o = [w[0] + q.n[0] * WALLO, w[1] + q.n[1] * WALLO]; return { w, o, W: fromRoom(c, w), O: fromRoom(c, o), z: q.z + h.dz }; }
function pickHole(c, q, from, holes) {
  const H = portHoles(c, q), t = [-q.n[1], q.n[0]], key = c.id + ':' + q.side + ':' + Math.round(q.x * 100) + ':' + Math.round(q.y * 100), used = (holes && holes.get(key)) || new Set();
  const f = from ? toRoom(c, from) : null, uf = f ? (f[0] - q.x) * t[0] + (f[1] - q.y) * t[1] : 0;
  const order = H.map((h, i) => ({ h, i, s: (h.dz > 0 ? 100 : 0) + Math.abs(h.du - uf) + i * 1e-6 })).sort((a, b) => a.s - b.s), pk = order.find(o => !used.has(o.i)) || order[used.size % order.length];
  used.add(pk.i); if (holes) holes.set(key, used);
  return Object.assign({ i: pk.i }, pk.h);
}
const plen = P => { let s = 0; for (let i = 0; i + 1 < P.length; i++) s += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); return s; };
/* inside a cabin, the way from a to b (points of the site): along the cable ladders of the sketch of its inside, which the cable goes to from up to 2.5 m away */
function roomPath(c, a, b) {
  const I = cabRoom(c), A = toRoom(c, a), B = toRoom(c, b); if (carrier(I, A, B)) return [a, b];
  const F = followRuns(I, A, B, 2.5); return F ? F.map((p, i) => i === 0 ? a : i === F.length - 1 ? b : fromRoom(c, p).map(v => Math.round(v * 100) / 100)) : null;
}
/* The way of the UG cable from a point outside a cabin to one inside it (points of the site): along the trench or conduit to the exit conduit nearest the
   porthole, up to the porthole, then inside along the ladder. Out of a cabin, the same way back. null when neither point is in a cabin (or they are in two). */
function cabPath(S, a, b) {
  const ca = cabinOf(S, a), cb = cabinOf(S, b); if (!ca && !cb) return portPair(S, a, b);      /* (beta 7.16, CEF drawing: from one porthole of a cabin to another of it: through it) */
  if (ca && cb && ca === cb) return roomPath(ca, a, b) || [a, b];
  if (ca && !cb) { const P = cabPath(S, b, a); return P ? P.slice().reverse() : null; }
  return cabChain(S, a, b);      /* (beta 7.16, CEF drawing: into a cabin from outside or from another cabin, through the cabins on the way) */
}
/* (beta 7.16, CEF drawing) The way of the UG cable from a to b when b is inside a cabin and a is not in that cabin (outside, or in another one): in by one of its
   portholes, through other cabins on the way when that is the way (in by a porthole, along the ladder inside, out by another), as the owner's plan of two
   cabins has it: Riser > Conduit > Exit Conduit > Porthole > Ladder > Porthole > Ladder > Porthole > Ladder > Rack > ODF. Before, a piece from outside to
   a cabin went to its porthole whatever stood between, and a piece from one cabin to another went straight through the walls. The cheapest way on what is
   drawn: outside, along the trenches, conduits and ladders (into a porthole from the ground by the exit conduit near it, as before); inside, along the
   ladders of the sketch of the inside; a piece with nothing drawn under it costs more (2.5 times its length, and 1 m), so the way goes through a cabin only
   where something drawn leads through it. The points given back go into each cabin it passes and out of it by the portholes (a point just inside each). */
function cabChain(S, a, b) {
  const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), ca = cabinOf(S, a), cb = cabinOf(S, b), N = [{ p: a, c: ca }, { p: b, c: cb }], ground = !ca && !portAt(S, a, 0.3);
  for (const c of S.els) if (c.t === 'cabin') for (const q of cabinPorts(c)) N.push({ p: q.at, c, q });
  if (!cabinPorts(cb).length) for (const q of [cabPortFor(cb, a)].concat(S.els.filter(x => x.t === 'exit' && !inCabin(cb, [x.x, x.y], 0) && inCabin(cb, [x.x, x.y], -3.5)).map(x => cabPortFor(cb, [x.x, x.y])))) N.push({ p: q.at, c: cb, q });      /* no porthole drawn: through the wall nearest to where it comes from, or to an exit conduit by the cabin (as before) */
  const thru = (p, q) => S.els.some(c => c.t === 'cabin' && segPoly(p, q, rectAt([c.x, c.y], Math.max(0.1, c.w - 0.2), Math.max(0.1, c.d - 0.2), c.rot)));      /* straight through a cabin */
  const outWay = (p, q) => { if (d2(p, q) < 0.1) return { P: [p], c: 0 }; if (carrier(S, p, q)) return { P: [p, q], c: d2(p, q) }; const F = followRuns(S, p, q); return F ? { P: F, c: plen(F) } : { P: [p, q], c: 2.5 * d2(p, q) + 1 + (thru(p, q) ? 1000 : 0) }; };
  const inPt = (c, q) => fromRoom(c, [q.x - q.n[0] * 0.15, q.y - q.n[1] * 0.15]);      /* just inside a porthole */
  const edge = (i, j) => {
    const u = N[i], v = N[j];
    if (u.c && v.c === u.c && (u.q || i === 0) && (v.q || j === 1) && !(u.q && v.q && u.q === v.q)) {      /* inside one cabin */
      if (u.q && v.q) { const pu = inPt(u.c, u.q), pv = inPt(u.c, v.q), R = roomPath(u.c, pu, pv), P = [u.p].concat(R || [pu, pv], [v.p]); return { P, c: R ? plen(P) : 2.5 * plen(P) + 1 }; }      /* through it: in by one porthole, out by another */
      const R = roomPath(u.c, u.p, v.p) || [u.p, v.p]; return { P: R, c: plen(R) };
    }
    if ((u.q || (i === 0 && !ca)) && (v.q || (j === 1 && !cb))) {      /* outside */
      if (i === 0 && v.q && d2(a, v.p) < 0.3) return { P: [a], c: 0 };      /* it starts on that porthole */
      if (i === 0 && ground && v.q) { let o = null; for (const x of S.els) { if (x.t !== 'exit' || d2([x.x, x.y], v.p) > 3.5 || inCabin(v.c, [x.x, x.y], 0)) continue; const w = outWay(a, [x.x, x.y]), k = { P: w.P.concat(d2([x.x, x.y], v.p) > 0.05 ? [v.p] : []), c: w.c + 1.2 * d2([x.x, x.y], v.p) }; if (!o || k.c < o.c) o = k; } if (o) return o; }      /* the exit conduit near the porthole that is easiest to reach */
      const w = outWay(u.p, v.p); return { P: d2(w.P[w.P.length - 1], v.p) > 0.05 ? w.P.concat([v.p]) : w.P, c: w.c };
    }
    return null;
  };
  const D = N.map(() => 1e18), prev = N.map(() => -1), via = N.map(() => null), done = N.map(() => false); D[0] = 0;
  for (;;) { let u = -1; for (let i = 0; i < N.length; i++) if (!done[i] && (u < 0 || D[i] < D[u])) u = i; if (u < 0 || D[u] > 1e17 || u === 1) break; done[u] = true;
    for (let v = 1; v < N.length; v++) { if (done[v] || v === u) continue; const e = edge(u, v); if (e && D[u] + e.c < D[v] - 1e-9) { D[v] = D[u] + e.c; prev[v] = u; via[v] = e.P; } } }
  if (prev[1] < 0) return null;
  const path = []; for (let v = 1; v > 0; v = prev[v]) path.unshift(via[v]);
  const out = []; for (const P of path) for (const q of P) { const l = out[out.length - 1]; if (!l || d2(l, q) > 0.02) out.push(q); }
  return out.length > 1 ? out : null;      /* (a piece into a cabin is never left to what is drawn on the site: the trench that ends at the wall would lead it out again) */
}
/* (beta 7.16, CEF drawing) a piece from one porthole of a cabin to another of the same cabin goes through it, along its ladder, with a point just inside each */
function portPair(S, a, b) {
  const pa = portAt(S, a, 0.3), pb = portAt(S, b, 0.3); if (!pa || !pb || pa.cabin !== pb.cabin || (pa.port.x === pb.port.x && pa.port.y === pb.port.y)) return null;
  const c = pa.cabin, ip = q => fromRoom(c, [q.x - q.n[0] * 0.15, q.y - q.n[1] * 0.15]), u = ip(pa.port), v = ip(pb.port);
  return [a].concat(roomPath(c, u, v) || [u, v], [b]);
}
/* Where the UG fiber U (points of the site) goes into a cabin (2.45.1 / beta 6.9): the first point inside it, the porthole it comes in by, the part on the site
   (which ends on the porthole) and the part inside (in the cabin's own directions: from the outer face of the wall, through it, on along the ladder), each
   piece with the leg of U it is part of. Until beta 7.16 the rest of U had to stay in that cabin.
   (beta 7.16, CEF drawing) the owner: "CEF plan requires 2 cabin interconnection with multiple portholes, ladder and conduits involve. issue: the UG FOC
   cannot be drawn to follow the plan that will snap on the usual elements used for FOC laying. in this case from Riser > Conduit > Exit Conduit > Porthole >
   Ladder > porthole > Ladder > porthole > ladder > rack > ODF". Before, a fiber that went into a cabin had to end in it: one that went on out of it (through
   another porthole, along the ladder between two cabins, into the next) was not taken into any cabin at all, and was drawn as new conduit buried under the
   floor of the first. Now the fiber may go into a cabin and out again as often as it is drawn: cabPasses gives each pass through a cabin c, from the
   first point inside it (j) to the last (last); the porthole it goes in by (qi, through the hole hi; atI: the point before is on that porthole) and, when it
   goes on, the porthole it goes out by (qo, through the hole ho; atO: a point of U is on that porthole, the site again from there, next), the one tapped,
   else the one nearest to where it goes. Each hole is taken in that order (in, out; pass by pass), so routeGeom and viaRoute give each cable the same. */
function cabPasses(S, U, holes) {
  if (!S || S.room || !U || U.length < 2) return [];
  const n = U.length - 1, out = [], d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), portOf = (c, p) => { const pa = p ? portAt(S, p, 0.3) : null; return pa && pa.cabin === c ? pa.port : null; };
  const goOut = (P, e) => {      /* the porthole it goes out by, the one tapped, else the one nearest to where it goes */
    let m = -1; for (let k = e; k > P.j; k--) if (!cabinOf(S, U[k]) && portOf(P.c, U[k])) { m = k; break; }
    if (m > 0) Object.assign(P, { qo: portOf(P.c, U[m]), last: m - 1, next: m, atO: true });
    else { const qo = portOf(P.c, U[e + 1]) || cabPortFor(P.c, U[e + 1]); Object.assign(P, { qo, last: e, next: e + 1, atO: false }); }
  };
  let i = 1; const c0 = cabinOf(S, U[0]);
  if (c0) {      /* it starts inside a cabin (a cable from an ODF in one cabin to one in another): a pass from its start, only when it goes out of that cabin; all of it in one cabin: as before */
    let e = 0; while (e < n && inCabin(c0, U[e + 1], -0.2)) e++; if (e === n) return [];
    const P = { c: c0, j: 0, last: n, qi: null, atI: false, hi: null, qo: null, atO: false, next: -1 }; goOut(P, e);
    P.ho = holeAt(c0, P.qo, pickHole(c0, P.qo, P.atO ? U[P.next + 1] || U[P.next] : U[P.next], holes)); out.push(P); i = P.next;
  }
  for (; i <= n;) {
    const c = cabinOf(S, U[i]); if (!c) { i++; continue; }
    const j = i; let e = j; while (e < n && inCabin(c, U[e + 1], -0.2)) e++;
    const qi = portOf(c, U[j - 1]) || cabPortFor(c, U[j - 1]), atI = d2(U[j - 1], qi.at) < 0.3, P = { c, j, last: n, qi, atI, qo: null, atO: false, next: -1 };
    if (e < n) goOut(P, e);
    P.hi = holeAt(c, qi, pickHole(c, qi, (atI && j > 1 ? U[j - 2] : null) || U[j - 1], holes));
    if (P.qo) P.ho = holeAt(c, P.qo, pickHole(c, P.qo, P.atO ? U[P.next + 1] || U[P.next] : U[P.next], holes));
    out.push(P); i = P.qo ? P.next : n + 1;
  }
  return out;
}
/* the part of U inside the cabin of pass P, in the cabin's own directions (pin): in through its hole, along the ladder (a point close to it is on it, as a tap
   there snaps onto it; a piece with no ladder under it takes the ladder that leads there), to the end, or out through the hole it goes out by; map: the leg of
   U each piece is part of */
function passPin(U, P, I) {
  const c = P.c, n = U.length - 1, endIt = p => I.els.some(e => (e.t === 'odf' || e.t === 'rack') && Math.hypot(e.x - p[0], e.y - p[1]) < 0.6);
  const pin0 = (P.qi ? [P.hi.o, P.hi.w] : []).concat(U.slice(P.j, P.last + 1).map((p, k) => { const r = toRoom(c, p); return (P.j + k === n || P.j + k === 0) && endIt(r) ? r : ladOn(I, r, 0.6) || r; })), map0 = P.qi ? [P.j - 1, P.j - 1] : []; for (let i = P.j + 1; i <= P.last; i++) map0.push(i - 1);      /* (beta 7.16, CEF drawing: from its start inside the cabin, at the ODF) */
  if (P.qo) { pin0.push(P.ho.w, P.ho.o); map0.push(P.last, P.last); }      /* (beta 7.16, CEF drawing) and out through its hole */
  const pin = [pin0[0]], map = [], k1 = P.qo ? pin0.length - 2 : -1;
  for (let k = 0; k + 1 < pin0.length; k++) { const a = pin0[k], b = pin0[k + 1], F = (k || !P.qi) && k !== k1 && !carrier(I, a, b) ? followRuns(I, a, b, 2.5) : null; for (const p of F ? F.slice(1) : [b]) { pin.push(p); map.push(map0[k]); } }
  return { pin, map };
}
/* a pass as what cabInPart works on: its cabin and inside sketch, the porthole and hole it goes in by (q, H), the one it goes out by (qo, Ho), the inside part */
function passVia(U, P) { const c = P.c, I = cabRoom(c), Q = passPin(U, P, I); return { c, j: P.j, q: P.qi, H: P.hi, qo: P.qo, Ho: P.ho || null, out: P.hi ? P.hi.O : null, atP: P.atI, I, Uo: U.slice(0, P.j).concat(P.qi && !P.atI ? [P.qi.at] : []), pin: Q.pin, map: Q.map }; }
/* the nearest point on the line of a cable ladder of a sketch, within tol */
function ladOn(S, p, tol) { let b = null; for (const r of S.runs || []) if (r.kind === 'ladder' && r.pts && r.pts.length > 1) { const P = ladPath(r).map(q => q.p); for (let i = 0; i + 1 < P.length; i++) { const a = P[i], c = P[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0, 1), q = [a[0] + dx * t, a[1] + dy * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < tol && (!b || d < b.d)) b = { d, q }; } } return b ? b.q : null; }
/* the UG fiber of a cabin's inside that the site's UG fiber makes (a route of the inside sketch, in its own directions), for the drawings of that inside; null when none goes in */
function viaRoute(S, el) {
  if (!S || S.room) return null; const holes = new Map();      /* (beta 7.16, CEF drawing) the pass through this cabin, of the first cable that goes through it: in through its hole, out through another */
  for (const R of cables(S)) {
    const U = (R.ug.pts || []).map(p => [p.x, p.y]), P = cabPasses(S, U, holes).find(q => q.c === el); if (!P) continue; const v = passVia(U, P);
    const o = { ae: { pts: [], cable: R.ae.cable }, ug: { pts: v.pin.map(p => ({ x: Math.round(p[0] * 1000) / 1000, y: Math.round(p[1] * 1000) / 1000 })), legs: v.pin.slice(1).map(() => ({ type: 'auto' })), cable: R.ug.cable }, aerialH: S.route.aerialH, endRise: S.route.endRise, note: '', via: 1, startZ: v.H ? v.H.z : null, floor: (v.I.runs || []).some(r => r.kind === 'ladder' && r.pts && r.pts.length > 1) ? 0 : 1 };      /* (from the outer face of the wall, as the site counts it) */
    if (v.Ho) o.endZ = v.Ho.z; return o;
  }
  return null;
}
const viaIn = (S, el) => !S.room && cables(S).some(R => cabPasses(S, (R.ug.pts || []).map(p => [p.x, p.y])).some(P => P.c === el));      /* the site's UG fiber goes on inside this cabin (and is counted so) (beta 7.16, CEF drawing: or through it) */
const viaHas = (v, id) => !!v && (v.cab === id || (v.thru || []).some(w => w.cab === id));      /* (beta 7.16, CEF drawing) a fiber's way into a cabin (out.via), and the cabins it went through on the way (thru) */
/* ---------- 2.45.1 / beta 6.9: a cable ladder on the wall (r.mount 'wall'). Not set: it stands, as before (on posts outside, hung from the ceiling inside).
   It runs along a wall of the room (inside a cabin or a telco room) or of a cabin or structure (on the site), at its height (r.z) from the floor.
   beta 7.2 / 2.45.3 (the owner: "it is the same how cable ladder works or draw horizontally, it's just attached to the wall of cabin or telco room
   vertically"): it is the same ladder turned flat onto the wall: its plane upright, its two rails one above the other (at r.z and r.z + its width),
   its rungs upright between them, held by small clips at each end, at each corner and no further apart than 1.5 m (no brackets out from the wall).
   The middle of its rails is LADWALL.off from the wall, the rails LADWALL.d deep: its outer face 0.08 m off the wall. ---------- */
const isWallLad = r => !!r && r.kind === 'ladder' && r.mount === 'wall';
const LADWALL = { off: 0.05, d: 0.06 }, LADGAP = LADWALL.off - LADWALL.d / 2;
const ladPW = r => isWallLad(r) ? LADWALL.d : Math.max(0.05, num(r.w, RUNS.ladder.w));      /* beta 7.2 / 2.45.3: how wide a ladder is seen from above (one on the wall: its rails' depth) */
/* the walls a ladder can be fixed to: [a, b, n], n the side of the wall the ladder is on (into the room; out of a cabin or structure) */
function wallSegs(S) {
  if (S.room) { const L = S.site.L, W = S.site.W; return [[[0, 0], [L, 0], [0, 1]], [[L, 0], [L, W], [-1, 0]], [[L, W], [0, W], [0, -1]], [[0, W], [0, 0], [1, 0]]]; }
  const o = []; for (const e of S.els) if (e.t === 'cabin' || e.t === 'box') { const P = elPoly(e); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; o.push([a, b, [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]]); } }
  return o;
}
/* the wall nearest to p within reach, on its side (both: or behind it, as a point tapped on the wall line or just inside a cabin): the point on it and the way from it to p */
function wallNear(W, p, reach, both) {
  let b = null; for (const [a, c, n] of W) { const dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy || 1, t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2; if (t < -0.02 || t > 1.02) continue;
    const sd = (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]; if (sd < (both ? -Math.min(reach, 0.6) : -0.05) || sd > reach) continue; if (!b || Math.abs(sd) < Math.abs(b.d)) b = { d: sd, q: [a[0] + dx * clamp(t, 0, 1), a[1] + dy * clamp(t, 0, 1)], n }; }
  return b;
}
/* a point put onto the wall it is near, where the middle of a ladder on the wall runs: LADWALL.off from the nearest wall (and from the second at a corner); null with no wall near */
function wallPt(W, p, reach) {
  const off = LADWALL.off, k1 = wallNear(W, p, reach || 1.2, true); if (!k1) return null; let q = [p[0] + k1.n[0] * (off - k1.d), p[1] + k1.n[1] * (off - k1.d)];
  const k2 = wallNear(W.filter(s => Math.abs(s[2][0] * k1.n[0] + s[2][1] * k1.n[1]) < 0.3), q, off + 0.3, true); if (k2) q = [q[0] + k2.n[0] * (off - k2.d), q[1] + k2.n[1] * (off - k2.d)];      /* a corner: off both walls */
  return [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100];
}
/* puts a ladder on the walls it is near (wallPt for each point of its line); where two points in a row went onto two walls that meet square, the
   corner goes in between, so that the ladder runs along both walls round it. How many points went onto a wall. (beta 7.2 / 2.45.3: one saved by
   beta 7.0, its line out where its brackets held it, comes onto the wall so) */
function wallFit(S, r) {
  const W = wallSegs(S), off = LADWALL.off; let n = 0; if (!W.length || !r.pts) return 0;
  const P = r.pts.map(p => { const k = wallNear(W, p, 1.2, true), q = k ? wallPt(W, p) : null; if (q) n++; return { p: q || [p[0], p[1]], k }; }), out = [];
  const onLine = (p, k) => Math.abs((p[0] - k.q[0]) * k.n[0] + (p[1] - k.q[1]) * k.n[1] - off) < 0.011;
  P.forEach((A, i) => { out.push(A.p); const B = P[i + 1]; if (!B || !A.k || !B.k || Math.abs(A.k.n[0] * B.k.n[0] + A.k.n[1] * B.k.n[1]) > 0.3 || onLine(A.p, B.k) || onLine(B.p, A.k)) return;
    const a1 = A.k.n, b1 = B.k.n, c1 = off + A.k.q[0] * a1[0] + A.k.q[1] * a1[1], c2 = off + B.k.q[0] * b1[0] + B.k.q[1] * b1[1], det = a1[0] * b1[1] - a1[1] * b1[0]; if (Math.abs(det) < 1e-6) return;
    const C = [(c1 * b1[1] - a1[1] * c2) / det, (a1[0] * c2 - c1 * b1[0]) / det]; if (Math.hypot(C[0] - A.p[0], C[1] - A.p[1]) + Math.hypot(C[0] - B.p[0], C[1] - B.p[1]) > 1.6 * Math.hypot(A.p[0] - B.p[0], A.p[1] - B.p[1]) + 0.05) return;
    out.push([Math.round(C[0] * 100) / 100, Math.round(C[1] * 100) / 100]); });
  r.pts = out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 0.02); return n;
}
/* beta 7.2 / 2.45.3: the clips of a ladder on the wall: at each, the place on the ladder line (p), the point on the wall (w), the way from the wall (n), the length along (s) */
function ladFix(S, r) {
  if (!isWallLad(r) || !r.pts || r.pts.length < 2) return []; const ST = ladPath(r), Wk = ladWalk(ST, LADWALL.d / 2), W = wallSegs(S), B = [0], o = [];
  ST.forEach((q, i) => { if (q.c) B.push(Wk.D[i]); }); B.push(Wk.tot);
  for (let j = 0; j + 1 < B.length; j++) { const span = B[j + 1] - B[j], m = Math.max(1, Math.ceil(span / 1.5 - 1e-6)); for (let k = j ? 1 : 0; k <= m; k++) { const s = B[j] + span * k / m, q = Wk.at(s), w = wallNear(W, q.p, LADWALL.off + 0.3, true); if (w) o.push({ p: q.p, w: [q.p[0] - w.n[0] * w.d, q.p[1] - w.n[1] * w.d], n: w.n, s }); } }
  return o;
}
/* beta 7.2 / 2.45.3: a ladder as lines, its bottom at z: iso (in space) and top (from above), F from its sketch to where it is drawn. Standing: its two rails and the rungs
   across. On the wall: the edges of its two rails one above the other, the rungs upright, the clips to the wall; from above, a thin band along the wall with the clips. */
function ladShape(S, r, z, F) {
  F = F || (p => p); const ST = ladPath(r), w = Math.max(0.05, num(r.w, RUNS.ladder.w)), hw = ladPW(r) / 2, Wk = ladWalk(ST, hw), P3 = (p, zz) => { const q = F(p); return [q[0], q[1], zz]; }, iso = [], top = [];
  const edge = sg => ST.map(q => [q.p[0] + q.n[0] * q.k * hw * sg, q.p[1] + q.n[1] * q.k * hw * sg]);
  if (isWallLad(r)) {
    for (const sg of [-1, 1]) { const E = edge(sg); top.push(E.map(p => F(p))); for (const zz of [z, z + w]) iso.push(E.map(p => P3(p, zz))); }
    const nr = Math.max(1, Math.round(Wk.tot / 0.3)); for (let k = 0; k <= nr; k++) { const q = Wk.at(k * Wk.tot / nr); iso.push([P3(q.p, z), P3(q.p, z + w)]); }
    for (const k of ladFix(S, r)) { const o = [k.p[0] + k.n[0] * hw, k.p[1] + k.n[1] * hw]; top.push([F(k.w), F(o)]); for (const zz of [z + 0.04, z + w - 0.04]) iso.push([P3(k.w, zz), P3(o, zz)]); }
  } else {
    for (const sg of [-1, 1]) { const E = edge(sg); top.push(E.map(p => F(p))); iso.push(E.map(p => P3(p, z))); }
    const nr = Math.max(1, Math.round(Wk.tot / 0.5)); for (let k = 0; k <= nr; k++) { const q = Wk.at(k * Wk.tot / nr), a = [q.p[0] + q.v[0], q.p[1] + q.v[1]], b = [q.p[0] - q.v[0], q.p[1] - q.v[1]]; top.push([F(a), F(b)]); iso.push([P3(a, z), P3(b, z)]); }
  }
  const m = Wk.at(Wk.tot / 2); return { iso, top, mid: P3(m.p, isWallLad(r) ? z + w / 2 : z), line: ST.map(q => F(q.p)) };
}
/* Both fibers as pieces in space.
   legs: straight pieces { f: 'ae' | 'ug', i: leg number, a, b, type, za, zb, ta, tb (how much is cut off at each end for a bend) }
   verts: upright pieces { at, z0, z1, kind: 'riser' on a pole, 'exit' out of the ground, 'drop' anything else, R and u: the bend at its foot }
   exits, risers: what the app draws for them. join: where AE and UG meet. loops: on the AE fiber only. */
function routeGeom1(S, R, cno, holes) {
  const out = { legs: [], verts: [], loops: [], exits: [], bare: [], padx: [], drops: [], risers: [], links: [], warn: [], notes: [], ports: {}, join: null, sum: { aerial: 0, ug: 0, xug: 0, ladder: 0, open: 0, liquid: 0, wall: 0, vert: 0, loop: 0, nloop: 0, ae: 0, ugt: 0, total: 0, inside: 0 } };
  const un2 = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const onPole = p => { const e = poleAt(S, p); return e ? [e.x, e.y] : p; };            /* a point of the aerial cable that sits on a pole is at the pole itself */
  const A = ((R.ae && R.ae.pts) || []).map(p => onPole([p.x, p.y])), U0 = ((R.ug && R.ug.pts) || []).map(p => [p.x, p.y]);
  const PS = cabPasses(S, U0, holes); if (PS.length > 1 || (PS.length && PS[0].qo)) return routeVia(S, R, cno, holes, U0, PS);      /* (beta 7.16, CEF drawing) through a cabin and on */
  const VIA = PS.length ? passVia(U0, PS[0]) : null, U = VIA ? VIA.Uo : U0;      /* 2.45.1 / beta 6.9: a UG fiber that goes on inside a cabin: worked out here up to its porthole, and inside on the sketch of its inside (below) */
  const aeZ = pt => { const z = groundZ(S, pt); return z > 0 ? z + 0.5 : num(R.aerialH, STD.msg); };
  /* ----- AE: pole to pole, with its loops ----- */
  if (A.length > 1) {
    for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1], za = aeZ(a), zb = aeZ(b), plan = d2(a, b); out.legs.push({ f: 'ae', i, a, b, type: 'aerial', za, zb, plan, len: Math.hypot(plan, zb - za), ta: 0, tb: 0, warn: [] }); }
    R.ae.pts.forEach((p, i) => { const lp = num(p.loop, 0); if (lp > 0) { const ae = aerialAt(out, A[i]), u = ae ? ae.u : [1, 0], pl = poleAt(S, A[i]), off = pl ? Math.max(pl.w / 2, 0.1) + 0.03 : 0, zw = ae ? ae.z : aeZ(A[i]); out.loops.push({ i, at: A[i], c: [A[i][0] - u[1] * off, A[i][1] + u[0] * off], zw, z: zw + LOOPZ, len: lp, u }); } });      /* the loop in its holder, on the side of the pole, above the wire */
  }
  const aeEnd = A.length > 1 ? A[A.length - 1] : null, n2 = U.length - 1;
  /* ----- UG ----- */
  if (U.length > 1) {
    const n = U.length - 1, raw = [], above = t => t === 'ladder' || t === 'liquid' || t === 'wall' || t === 'open', LM = i => R.legMap ? R.legMap[i] : i;      /* (beta 7.16, CEF drawing: LM, the leg of the drawn fiber a piece of the site is part of) */
    for (let i = 0; i < n; i++) {
      const a = U[i], b = U[i + 1], want = (R.ug.legs[i] || {}).type, man = want && want !== 'auto' && want !== 'aerial' && LEG[want] ? want : null;
      const c = man ? (man === 'ladder' || man === 'ug' || man === 'xug' ? carrier(S, a, b, man) : null) : carrier(S, a, b);
      let type = man, run = null, path = [a, b];
      const tyOf = r => r.kind === 'ladder' ? 'ladder' : r.kind === 'trench' ? 'ug' : r.st === 'E' ? 'xug' : 'ug'; let parts = null;
      if (c) { run = c.r; path = c.P; if (!man) type = tyOf(c.r); if (c.parts) parts = c.parts.map(k => ({ run: k.r, path: k.P, type: man || tyOf(k.r), a: k.P[0], b: k.P[k.P.length - 1] })); }      /* parts: through two runs that meet */
      if (man === 'ladder' && !run) out.notes.push('UG leg ' + (LM(i) + 1) + ' is set to run on a cable ladder, but no ladder is drawn under it. It is drawn on the ground.');
      raw.push({ i, a, b, type, run, path, man: !!man, parts });
    }
    const offPad = (l, pd) => { const Q = elPoly(pd); let k = 0; for (let j = 0; j <= 20; j++) if (!inPoly([l.a[0] + (l.b[0] - l.a[0]) * j / 20, l.a[1] + (l.b[1] - l.a[1]) * j / 20], Q)) k++; return d2(l.a, l.b) * k / 21; };      /* how much of a piece lies off a pad */
    const hostEnd = !!VIA || hostOf(S, U[n]) || S.els.some(e => (e.t === 'odf' || e.t === 'port') && d2([e.x, e.y], U[n]) < 0.6) || portAt(S, U[n]) || odfInCabin(S, U[n]);
    /* a short piece next to a ladder, or into the cabinet, has nothing under it: the cable is in the open there. Anything else is new conduit. */
    if (S.room) for (const l of raw) if (!l.type || l.type === 'ug' || l.type === 'xug') l.type = 'open';     /* inside a cabin nothing is buried: off the ladder the cable is in the open */
    for (let pass = 0; pass < 2; pass++) for (const l of raw) if (!l.type) {
      const pv = raw[l.i - 1], nx = raw[l.i + 1], up = (pv && pv.type && above(pv.type)) || (nx && nx.type && above(nx.type)) || (l.i === n - 1 && hostEnd);
      const px = pass === 0 && l.i === n - 1 && !(pv && pv.type && above(pv.type)) ? padX(S, l.b) : null;      /* (14 Nov 17:00) into what stands on a pad with its exit pipe built in: the cable stays in the ground and comes up in that pipe */
      if (px) nonEnum(l, 'px', px);
      if (pass === 0) { if (up && d2(l.a, l.b) < 4 && !l.px) l.type = 'open'; } else { l.type = l.px && l.px.st !== 'P' ? 'xug' : 'ug'; if (!(l.px && offPad(l, l.px) < 0.3) && groundZ(S, [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2]) < 0.01) out.notes.push('UG leg ' + (LM(l.i) + 1) + ' has no trench or conduit drawn under it. It counts as new conduit in an open trench, ' + f1(UGD) + ' m deep.'); }
    }
    const P = [];
    for (const l0 of raw) for (const l of l0.parts ? l0.parts.map(k => Object.assign({ i: l0.i }, k)) : [l0]) {
      let segs = []; for (let k = 0; k + 1 < l.path.length; k++) segs.push([l.path[k], l.path[k + 1]]);
      if (S.site.kind === 'rooftop' && !l.run) { const ts = edgeCross(S, l.a, l.b); if (ts.length) { segs = []; let prev = l.a; for (const tt of ts) { const m = [l.a[0] + (l.b[0] - l.a[0]) * tt, l.a[1] + (l.b[1] - l.a[1]) * tt]; segs.push([prev, m]); prev = m; } segs.push([prev, l.b]); } }
      for (const [p, q] of segs) {
        const g = groundZ(S, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), t = l.type, r = l.run; let z = null;
        if (t === 'ladder') z = g + (r ? ladBase(S, r) + Math.max(0, num(r.z, RUNS.ladder.z)) : 0) + (isWallLad(r) ? Math.max(0.05, num(r.w, RUNS.ladder.w)) / 2 : 0.03);      /* (beta 7.2 / 2.45.3: on a ladder on the wall, tied at the middle of its height) */
        else if (t === 'ug' || t === 'xug') z = r && !buried(r) ? g + num(r.z, 0) + STD.hdpe / 2 : g > 0.01 ? g + 0.06 : g - (r ? runDepthD(r) : flatD(UGD)) + STD.hdpe / 2;      /* in the lower of the two pipes, the black one */
        else if (t === 'liquid') z = g + 0.3; else if (t === 'wall') z = g + 1.2;
        const pc = { f: 'ug', i: l.i, a: p, b: q, type: t, run: r, za: z, zb: z, g, plan: d2(p, q), ta: 0, tb: 0, warn: [] }; if (l0.px) nonEnum(pc, 'px', l0.px); P.push(pc);
      }
    }
    for (let k = 1; k < P.length; k++) { const q = P[k], pv = P[k - 1]; if (q.px && !q.run && pv.zb < pv.g - 0.2) q.za = q.zb = pv.zb; }      /* (14 Nov 17:00) the pipe in the pad goes on at the depth of the conduit that comes to it */
    /* what an end of the UG fiber goes to: the closure on the pole, the AE cable, or the ODF in its cabinet */
    const endT = (p, from) => {
      const g = groundZ(S, p), pole = poleAt(S, p), atAE = !!aeEnd && d2(aeEnd, p) < 0.45;
      { const nap = atAE ? null : napAt(S, p); if (nap) { const np = napPole(S, nap); if (pole && np === pole) return { z: napZ(S, nap), pole, nap }; if (!pole) return { z: napZ(S, nap), nap }; } }      /* (14 Nov 17:00) up into the bottom of a Dummy NAP */
      if (pole) return { z: (atAE ? aeZ(aeEnd) : baseZ(S, pole) + num(R.aerialH, STD.msg)) + CLOZ, pole, atAE };            /* up to the bottom of the closure, which stands above the loop */
      if (atAE) return { z: aeZ(aeEnd), atAE };
      const cl = S.els.find(e => e.t === 'clo' && d2([e.x, e.y], p) < 0.6);          /* a closure in a hand hole or service box, or on the ground: the cable goes to its entrance, the end it arrives at */
      if (cl) { const K = cloLie(S, cl), f = from || p, e = d2(K.ends[0], f) <= d2(K.ends[1], f) ? K.ends[0] : K.ends[1]; return { z: K.zc, link: e, clo: cl }; }
      const oc = odfInCabin(S, p); if (oc) return { z: oc.z, at: oc.at };                                                                       /* the ODF in the sketch of the inside of a cabin */
      const pe = S.els.find(e => e.t === 'port' && d2([e.x, e.y], p) < 0.35); if (pe) return { z: g + num(pe.z, 2.3) };              /* inside a cabin: its porthole */
      const pa = portAt(S, p); if (pa) return { z: pa.z, at: portOut(pa.cabin, pa.port), level: 1 };      /* (2.45.1 / beta 6.9: level to the wall, then straight up its outer face to the porthole) */                                                                              /* on the site: the porthole of a cabin */
      const it = S.els.find(e => e.t === 'odf' && d2([e.x, e.y], p) < 0.6), rh = it ? rackHost(S, it) : null;
      if (rh) { const K = rackOf(rh), z = baseZ(S, rh) + K.zb + (uOf(S, rh, it) - 1 + units(it) / 2) * RU; return rh.t === 'rack' ? { z, at: loc(rh, 0, -rh.d / 2 - 0.02), level: 1 } : { z, odc: rh.t === 'odc' ? rh : null }; }      /* the ODF at its own rack units. On a rack the cable comes down its front. */
      const h = hostOf(S, p); if (h || it) return { z: (h ? baseZ(S, h) : g) + num(R.endRise, 1) };
      return null;
    };
    for (const q of P) for (const k of ['a', 'b']) { const e = poleAt(S, q[k]); if (e && (q[k][0] !== e.x || q[k][1] !== e.y)) { q[k] = [e.x, e.y]; q.plan = d2(q.a, q.b); } }      /* a piece that ends on a pole ends at the pole itself, so the riser lies against it */
    const T0 = R.startZ != null ? { z: R.startZ } : R.portA ? Object.assign({ level: 1 }, R.portA) : endT(U[0], P.length ? P[0].b : null), T1 = VIA ? { z: baseZ(S, VIA.c) + VIA.H.z, at: VIA.out, level: 1 } : R.portB ? Object.assign({ level: 1 }, R.portB) : R.endZ != null ? { z: R.endZ } : endT(U[n], P.length ? P[P.length - 1].a : null);      /* (beta 7.16, CEF drawing: portA, portB: a piece of the site from or to a hole of a porthole; endZ: inside a cabin, out through a hole) */      /* (2.45.1 / beta 6.9: into a cabin, to its porthole) */
    if (T0 && T0.at && P.length) { const l = P[0]; l.a = T0.at; l.plan = d2(l.a, l.b); }
    if (T1 && T1.at && P.length) { const l = P[P.length - 1]; l.b = T1.at; l.plan = d2(l.a, l.b); }
    for (let k = 0; k < P.length; k++) if (P[k].type === 'open') {          /* a piece in the open goes straight from where the one before ends to where the next begins */
      const q = P[k], pv = P[k - 1], nx = P[k + 1];
      q.za = pv ? (pv.zb < pv.g - 0.05 ? exitTop(S, q.a) : pv.zb) : T0 ? T0.z : q.g + 0.05;
      q.zb = nx ? q.za : T1 ? T1.z : q.g + 0.05; if (R.floor && pv) q.za = q.zb = q.g + 0.05;      /* (2.45.1 / beta 6.9: a cabin with no cable ladder: down the wall from the porthole and along the floor) */      /* (19:25) in the open it runs level: where the height changes, the upright piece made below takes it straight up or down at the start of the next piece */
      if (!pv && T0 && T0.level && nx) { q.zb = nx.type === 'open' ? q.zb : nx.za < nx.g - 0.05 ? exitTop(S, q.b) : nx.za; q.za = q.zb; } if (!nx && T1 && T1.level) q.zb = q.za;      /* level to the rack, then straight down to the ODF */
    }
    if (R.endZ != null && P.length && P[P.length - 1].type === 'open') { const q = P[P.length - 1]; q.za = q.zb = R.endZ; }      /* (beta 7.16, CEF drawing) out of a cabin: level through the wall, at the height of its hole */
    /* beta 4.2 (19:25): into an outdoor cabinet the cable goes through the entry of that cabinet (odcPort): the one the user chose, or the one the app chooses.
       Outside it runs level, or straight up or down, and never through the cabinet: over the roof, down the outside of a wall, along the foot (hop: the
       cabinet). Inside (inside: 1) a piece runs from the entry to over or under the ODF; the upright piece made next takes the cable to the ODF. */
    { const c = T1 && T1.odc; let q = P[P.length - 1];
      if (q && c) {
        const poly = elPoly(c), zb0 = baseZ(S, c) + (c.z != null ? Math.max(0, num(c.z, 0)) : 0), roof = zb0 + Math.max(0.02, num(c.h, 0.02)), zf = zb0 + 0.08, O = q.b, iL = q.i, hw = c.w / 2, hd = c.d / 2;
        while (P.length > 1 && q.type === 'open' && P[P.length - 2].type === 'open' && inPoly(q.a, poly)) { P.pop(); q = P[P.length - 1]; }      /* points tapped inside the cabinet: the last one outside it counts */
        let a, zA;
        if (q.type === 'open') { P.pop(); a = q.a; zA = q.za; }      /* a hop in the open: led to the entry from where it starts */
        else { a = q.b; zA = q.zb;
          if (zA > zb0 + 0.25 && zA < roof - 0.05 && !inPoly(q.a, poly) && inPoly(q.b, poly)) {      /* a ladder or a pipe lower than the roof stops at the wall */
            let t0 = 0, t1 = 1; const at = t => [q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t]; for (let k = 0; k < 30; k++) { const m = (t0 + t1) / 2; if (inPoly(at(m), poly)) t1 = m; else t0 = m; }
            a = at(t0); q.b = a; q.plan = d2(q.a, a); } }
        const pt = odcPort(S, c, { a, z: zA }), G = [pt.p[0], pt.p[1]], inA = inPoly(a, poly); out.ports[c.id] = pt;
        const mk = (p1, p2, z, x) => { if (d2(p1, p2) > 0.02) P.push(Object.assign({ f: 'ug', i: iL, a: p1, b: p2, type: 'open', run: null, za: z, zb: z, g: groundZ(S, p1), plan: d2(p1, p2), ta: 0, tb: 0, warn: [], hop: c.id }, x || {})); };
        let zin = zf;
        if (pt.f === 'T') { mk(a, G, Math.max(zA, roof + 0.15)); zin = roof - 0.06; }
        else if (pt.f === 'B') {
          const px = zA < groundZ(S, a) - 0.2 ? padX(S, G) : null;
          if (px) {                                            /* (14 Nov 17:00) the pad has its exit pipe built in: the conduit goes on under the pad and comes up in that pipe, under the hole in the base of the cabinet */
            if (inA) { q.b = G; q.plan = d2(q.a, G); } else if (d2(a, G) > 0.02) P.push(nonEnum({ f: 'ug', i: iL, a, b: G, type: px.st === 'P' ? 'ug' : 'xug', run: null, za: zA, zb: zA, g: groundZ(S, a), plan: d2(a, G), ta: 0, tb: 0, warn: [] }, 'px', px));
            zin = null; }
          else if (inA && zA <= zf + 0.2) zin = null;               /* it comes up under the cabinet: straight up to the ODF */
          else if (zA <= zf + 0.2) mk(a, G, zf);                /* from the ground: along the foot and in */
          else {                                               /* from higher: level to the nearest wall, down its outside, in at the foot */
            const lc = rot2(a[0] - c.x, a[1] - c.y, -(c.rot || 0)); let ex = clamp(lc[0], -hw, hw), ey = clamp(lc[1], -hd, hd);
            if (Math.abs(lc[0]) < hw && Math.abs(lc[1]) < hd) { if (hw - Math.abs(lc[0]) < hd - Math.abs(lc[1])) ex = lc[0] < 0 ? -hw : hw; else ey = lc[1] < 0 ? -hd : hd; }
            const E = loc(c, ex + (Math.abs(ex) > hw - 1e-9 ? Math.sign(ex) * 0.06 : 0), ey + (Math.abs(ey) > hd - 1e-9 ? Math.sign(ey) * 0.06 : 0));
            mk(a, E, zA); mk(E, G, zf, { gland: 1 }); }
        }
        else { const Oo = pt.f === 'L' ? loc(c, -hw - 0.1, pt.ly) : pt.f === 'R' ? loc(c, hw + 0.1, pt.ly) : loc(c, pt.lx, hd + 0.1), gz = pt.p[2];
          mk(a, Oo, zA < roof + 0.05 && (inA || segPoly(a, Oo, poly)) ? roof + 0.15 : zA); mk(Oo, G, gz, { gland: 1 }); zin = gz; }      /* the cabinet in the way: over its roof */
        if (zin != null) mk(G, O, zin, { inside: 1 });
      } }
    for (let k = 0; k <= P.length; k++) {                                  /* the upright piece at every place where the height changes */
      const pv = P[k - 1] || null, nx = P[k] || null, at0 = nx ? nx.a : pv.b, T = !pv ? T0 : !nx ? T1 : null;
      const zp = pv ? pv.zb : T ? T.z : null, zn = nx ? nx.za : T ? T.z : null;
      if (zp == null || zn == null || Math.abs(zp - zn) < 0.05) continue;
      const g = groundZ(S, at0), pole = poleAt(S, at0) || (T && T.nap ? napPole(S, T.nap) : null), z0 = Math.min(zp, zn), z1 = Math.max(zp, zn), below = z0 < g - 0.2;
      const bp = pv && zp === z0 && zp < g - 0.05 ? pv : nx && zn === z0 && zn < g - 0.05 ? nx : null, adj = bp || nx || pv;
      const v = { f: 'ug', at: at0, z0, z1, g, kind: pole ? 'riser' : below && z1 > g + 0.05 && !pitAt(S, at0) ? 'exit' : 'drop', R: 0, u: null };
      if (adj) {
        const atA = adj === nx; v.u = atA ? un2(adj.b[0] - adj.a[0], adj.b[1] - adj.a[1]) : un2(adj.a[0] - adj.b[0], adj.a[1] - adj.b[1]);
        let off = pole ? riserOff(pole, 0) : 0, Rb = bp && below ? Math.min(bendR(g - z0), z1 - z0) : 0; if (Rb < 0.3) Rb = 0;      /* a bend needs the height to turn in: a small step up, as into a closure in a pit, has none */      /* on a pole the pipe lies against it, no gap */
        if (adj.plan < off + Rb + 0.1) { const room = adj.plan - off - 0.1; if (room > 0.25) Rb = room; else { off = 0; Rb = Math.min(Rb, adj.plan * 0.4); } }
        if (pole && pipeSet(pole) && off > 0) {      /* (14 Nov) the user moved the pipe round the pole: the piece that comes to the pole ends at the foot of the pipe, on that side */
          const us = pipeSide(S, pole), pc = [pole.x, pole.y], P1 = [pc[0] + us[0] * off, pc[1] + us[1] * off], far = atA ? adj.b : adj.a;
          if (atA) adj.a = P1; else adj.b = P1; adj.plan = d2(adj.a, adj.b); v.u = un2(far[0] - P1[0], far[1] - P1[1]); if (adj.plan < Rb + 0.1) Rb = Math.max(0, Math.min(Rb, adj.plan * 0.4));
          v.at = P1; v.R = Rb; v.s = us; { const o2 = riserOff(pole, z1 - baseZ(S, pole)); v.at2 = [pc[0] + us[0] * o2, pc[1] + us[1] * o2]; }
          if (atA) adj.ta = Rb; else adj.tb = Rb; off = 0; Rb = 0;
        } else {
        v.at = [at0[0] + v.u[0] * off, at0[1] + v.u[1] * off]; v.R = Rb;
        if (pole && off > 0) { const o2 = riserOff(pole, z1 - baseZ(S, pole)); v.at2 = [at0[0] + v.u[0] * o2, at0[1] + v.u[1] * o2]; }
        }      /* the pole tapers and the pipe follows it: where it is at the top */
        if (off + Rb > 0) { if (atA) adj.ta = off + Rb; else adj.tb = off + Rb; }
        nonEnum(v, 'leg', adj); nonEnum(v, 'end', atA ? 'a' : 'b'); nonEnum(v, 'off', Math.max(0, (atA ? adj.ta : adj.tb) - v.R));
      }
      if (pv && pv.inside) v.inside = 1; if ((pv && pv.hop) || (nx && nx.hop)) v.hop = (pv && pv.hop) || nx.hop;      /* (19:25) part of the way into a cabinet */
      out.verts.push(v);
      if (v.kind === 'riser') { const rec = { at: v.at, at2: v.at2 || v.at, pole, g, z0, z1, u: v.u || [1, 0], s: v.s || v.u || [1, 0], R: v.R, dp: below ? g - z0 : 0, nap: T && T.nap ? T.nap.id : null }; out.risers.push(rec); nonEnum(v, 'rec', rec); if (rec.nap) nonEnum(v, 'nap', rec.nap); }      /* s: the side of the pole the pipe is on; u: the way its bend at the foot points */
      if (v.kind === 'exit') { const ex = S.els.find(e => e.t === 'exit' && d2([e.x, e.y], at0) < 0.5), px = ex ? null : padX(S, at0); if (!ex && !px && !hostOf(S, at0)) out.bare.push({ at: v.at });
        if (px) { const rec = { at: v.at, g, z0, z1, zt: g + Math.max(0, num(px.h, 0)), R: v.R, u: v.u || [1, 0], dp: g - z0, pad: px.id, n: clamp(Math.round(num(px.xp, 1)), 1, 2), st: px.st === 'P' ? 'P' : 'E' }; out.padx.push(rec); nonEnum(v, 'rec', rec); }      /* (14 Nov 17:00) up through the pipe in the pad */      /* (19:25: where the cable comes out of the ground with no exit conduit drawn, none is made up; the place is kept for a check line) */
        if (ex) { const rec = { at: v.at, st: ex ? ex.st : bp && bp.type === 'xug' ? 'E' : 'P', g, h: ex ? Math.max(0.1, num(ex.h, EXH)) : clamp(z1 - g, 0.1, EXH), u: v.u || [1, 0], R: v.R, dp: g - z0, el: ex ? ex.id : null }; out.exits.push(rec); nonEnum(v, 'rec', rec); } }
    }
    /* (14 Nov 17:00) a riser pole close to a base pad, or to an exit conduit: one short piece with a bend at each end. Each bend was made as if the piece were
       its own; where the two do not both fit, they are made smaller to an equal size, so that they meet the straight part between them and never cross it. */
    for (const q of P) {
      const vs = out.verts.filter(v => v.leg === q), Rs = vs.reduce((s, v) => s + v.R, 0); if (vs.length < 2 || Rs < 0.05) continue;
      const off = vs.reduce((s, v) => s + v.off, 0), av = q.plan - off, st = Math.min(0.1, Math.max(0, av) * 0.2); if (off + Rs <= q.plan - st + 1e-6) continue;
      let left = Math.max(0, av - st); const rest = vs.slice().sort((a, b) => a.R - b.R);      /* an equal share each, as two elbows of one kind; a bend already smaller keeps its size */
      while (rest.length) { const sh = left / rest.length; if (rest[0].R <= sh) left -= rest.shift().R; else { for (const v of rest) v.R = sh; break; } }
      for (const v of vs) { v.R = v.R < 0.05 ? 0 : Math.floor(v.R * 1000) / 1000; nonEnum(v, 'fit', 1); if (v.rec) v.rec.R = v.R; if (v.end === 'a') q.ta = v.off + v.R; else q.tb = v.off + v.R; }
    }
    for (const q of P) { q.len = Math.hypot(q.plan, q.zb - q.za); out.legs.push(q); }
    /* where the two fibers meet: the closure stands on the side of the pole above the loop, and the UG cable comes up the riser to its bottom */
    const jn = [[U[0], T0], [U[n], T1]].find(q => q[1] && q[1].atAE);
    if (jn) {
      const p = jn[0], T = jn[1], ae = aerialAt(out, aeEnd), pole = T.pole || null, u = ae ? ae.u : [-1, 0], nn = poleSide(out, pole, u), off = pole ? poleR(pole, T.z - baseZ(S, pole)) + STD.cloR + 0.005 : 0, pc = pole ? [pole.x, pole.y] : p;
      const vt = out.verts.find(v => d2(v.at, p) < 0.6 && Math.abs(v.z1 - T.z) < 0.01), top = vt ? vt.at2 || vt.at : p;
      const hasClo = !!pole && S.els.some(e => e.t === 'clo' && d2([e.x, e.y], [pole.x, pole.y]) < 0.6), noClo = (S.site || {}).clo === 'none';      /* the design may need no closure on the riser pole: then the cable is one length, up the riser and on as aerial cable */
      out.join = { pole, at: pc, z: T.z, u, n: nn, c: [pc[0] + nn[0] * off, pc[1] + nn[1] * off], auto: !!pole && !hasClo && !noClo, none: !!pole && !hasClo && noClo };
      if (pole && !out.join.none) out.links.push({ a: [top[0], top[1], T.z], b: [out.join.c[0], out.join.c[1], T.z] });
    }
    for (const [p, T] of [[U[0], T0], [U[n], T1]]) if (T && T.link) out.links.push({ a: [p[0], p[1], T.z], b: [T.link[0], T.link[1], T.z] });      /* into the closure at its entrance */
    for (const [p, T] of [[U[0], T0], [U[n], T1]]) if (T && T.nap) {      /* (14 Nov 17:00) from the top of the riser into the bottom of the Dummy NAP */
      const at = T.pole ? [T.pole.x, T.pole.y] : p, vt = out.verts.find(v => d2(v.at, at) < 0.6 && Math.abs(v.z1 - T.z) < 0.01), top = vt ? vt.at2 || vt.at : p, c = [T.nap.x, T.nap.y];
      if (d2(top, c) > 0.02) out.links.push({ a: [top[0], top[1], T.z], b: [c[0], c[1], T.z] });
    }
    for (const [p, T] of [[U[0], T0], [U[n], T1]]) if (T && T.pole && !T.atAE && !T.nap) {      /* a pole with a closure and no aerial cable yet: the UG cable still ends in the closure */
      const ce = S.els.find(e => e.t === 'clo' && d2([e.x, e.y], [T.pole.x, T.pole.y]) < 0.6), vt = ce ? out.verts.find(v => d2(v.at, [T.pole.x, T.pole.y]) < 0.6 && Math.abs(v.z1 - T.z) < 0.01) : null, m = vt ? cloMount(S, out, ce) : null;
      if (m) { const top = vt.at2 || vt.at; out.links.push({ a: [top[0], top[1], T.z], b: [m.c[0], m.c[1], T.z] }); }
    }
    /* buried pieces that run through something standing on the site */
    const block = ['pad', 'odc', 'cabin', 'gen', 'tank', 'box', 'cow', 't3', 't4', 'rtt'], W = {};
    for (const l of P) {
      if ((l.type !== 'ug' && l.type !== 'xug' && l.type !== 'liquid') || l.px) continue;      /* (14 Nov 17:00: the pipe in a pad goes under what stands on it) */
      for (const e of S.els) { if (block.indexOf(e.t) < 0) continue; const poly = elPoly(e); if (inPoly(U[0], poly) || inPoly(U[n], poly)) continue; if (segPoly(l.a, l.b, poly)) { const nm = e.name || TYPES[e.t].s, w = W[l.i] || (W[l.i] = []); if (w.indexOf(nm) < 0) w.push(nm); } }
    }
    for (const k in W) out.warn.push({ leg: LM(+k), names: W[k] });
  }
  if (VIA) cabInPart(S, R, cno, VIA, out);      /* 2.45.1 / beta 6.9: on inside the cabin */
  if (aeEnd && !out.join) {      /* (14 Nov 17:00) the AE fiber ends on a pole with a Dummy NAP, and no UG fiber meets it there: down (or up) the pole beside the NAP and into its bottom */
    const nap = napAt(S, aeEnd), pl = nap ? napPole(S, nap) : null;
    if (nap && pl && d2([pl.x, pl.y], aeEnd) < 0.45) {
      const ae = aerialAt(out, aeEnd), zw = ae ? ae.z : aeZ(aeEnd), zb = napZ(S, nap), nn = un2(nap.x - pl.x, nap.y - pl.y), t = [-nn[1], nn[0]], r = Math.max(pl.w / 2, 0.1) + 0.02, sd = [pl.x + t[0] * r, pl.y + t[1] * r], low = zb - 0.15;
      const pts = [[pl.x, pl.y, zw], [sd[0], sd[1], zw], [sd[0], sd[1], low], [nap.x, nap.y, low], [nap.x, nap.y, zb]]; let len = 0;
      for (let i = 0; i + 1 < pts.length; i++) len += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]);
      out.drops.push({ pts, len, nap: nap.id });
    }
  }
  /* beta 7.2 / 2.45.3: a closure on a pole where no loop was chosen (loop 0) has the standard loop, on its holder under the closure (-1: no loop there) */
  if (A.length > 1) R.ae.pts.forEach((p, i) => { if (num(p.loop, 0) !== 0 || out.loops.some(l => l.i === i) || !cloOnPole(S, out, A[i])) return; const ae = aerialAt(out, A[i]); if (!ae) return; out.loops.push({ i, at: A[i], c: A[i], zw: ae.z, z: ae.z + LOOPZ, len: cloLoopLen(R), u: ae.u, auto: 1 }); });
  for (const l of out.loops) { const pl = poleAt(S, l.at); if (pl) { const n = poleSide(out, pl, l.u), off = poleR(pl, l.z - baseZ(S, pl)) + 0.02; l.c = [l.at[0] + n[0] * off, l.at[1] + n[1] * off]; } }      /* on a riser pole the loop holder is on the riser's side */
  if (A.length > 1 && !poleAt(S, aeEnd) && !napAt(S, aeEnd)) out.notes.push('The AE fiber does not end on a pole. End it on the riser pole.');
  if (A.length > 1 && U.length > 1 && !out.join) out.notes.push('The AE and UG fibers do not meet. End the AE fiber and start the UG fiber on the same riser pole.');
  if (S.room && U.length > 1 && !S.els.some(e => e.t === 'port' && (d2([e.x, e.y], U[0]) < 0.35 || d2([e.x, e.y], U[n2]) < 0.35))) out.notes.push('The cable inside the cabin does not start at a porthole.');
  routeSum(out, R); out.U = U0; out.A = A;
  return out;
}
/* the sums of a fiber's lengths (beta 7.16, CEF drawing: on their own, for a fiber put together of its pieces on the site and in the cabins, routeVia) */
function routeSum(out, R) {
  const s = out.sum;
  for (const l of out.legs) s[l.cab || R.via ? 'inside' : l.type] += l.cab || R.via ? l.len : r1w(l.len);      /* (R.via: the cable of a cabin's inside that the site's UG fiber makes, counted as the site counts it) */      /* (2.45.1 / beta 6.9: what is inside a cabin counts as inside it, along its path: its short pieces round the bends of a ladder are not written one by one) */      /* beta 6.6: each leg counts as the plan writes its length (0.1 m), so the written lengths add up to the totals */
  for (const q of out.drops) s.aerial += r1w(q.len);      /* (14 Nov 17:00) down the pole into a Dummy NAP: AE cable */
  for (const v of out.verts) s[v.cab || R.via ? 'inside' : 'vert'] += v.z1 - v.z0;
  for (const k of out.links) s.vert += Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]);
  for (const l of out.loops) { s.loop += r1w(l.len); s.nloop++; }
  for (const k in s) if (k !== 'nloop') s[k] = r1w(s[k]);      /* beta 6.6: no float dust (10.3 + 2.1 is 12.4) */
}
/* 2.45.1 / beta 6.9: the part of a UG fiber inside a cabin (V: cabVia), worked out on the sketch of its inside and put on the site, its pieces and upright pieces
   marked with the cabin (cab): through the wall to the porthole, along the cable ladder at its height, to the rack and into the ODF at its rack units. With no
   ladder inside: down the wall and along the floor. out.via: what the cable runs on, and what the app took as it is not drawn. */
function cabInPart(S, R, cno, V, out, site) {
  site = site || out;      /* (beta 7.16, CEF drawing) site: the piece of the fiber on the site that comes to this cabin (what it runs on to get here) */
  const c = V.c, I = V.I, zf = baseZ(S, c), F = p => fromRoom(c, p), legs = (R.ug && R.ug.legs) || [];
  const Rin = fl => { const o = { ae: { pts: [] }, ug: { pts: V.pin.map(p => ({ x: p[0], y: p[1] })), legs: V.map.map((k, i) => ({ type: i && !(V.Ho && i === V.map.length - 1) ? (legs[k] || {}).type || 'auto' : 'auto' })) }, aerialH: R.aerialH, endRise: R.endRise, startZ: V.H ? V.H.z : null, floor: fl }; if (V.Ho) o.endZ = V.Ho.z; return o; };      /* (beta 7.16, CEF drawing: and out through a hole, endZ; through the wall the cable is in the open) */
  const has = (I.runs || []).some(r => r.kind === 'ladder' && r.pts && r.pts.length > 1), g = routeGeom1(I, Rin(has ? 0 : 1), cno), lad = g.legs.some(l => l.type === 'ladder');
  for (const l of g.legs) out.legs.push(Object.assign({}, l, { a: F(l.a), b: F(l.b), za: l.za + zf, zb: l.zb + zf, g: l.g + zf, i: V.map[l.i], cab: c.id }));
  for (const v of g.verts) { const q = Object.assign({}, v, { at: F(v.at), z0: v.z0 + zf, z1: v.z1 + zf, g: v.g + zf, u: v.u ? rot2(v.u[0], v.u[1], c.rot || 0) : null, cab: c.id }); if (v.at2) q.at2 = F(v.at2); out.verts.push(q); }
  const used = [], assumed = [], end = V.pin[V.pin.length - 1], it = V.Ho ? null : I.els.find(e => e.t === 'odf' && Math.hypot(e.x - end[0], e.y - end[1]) < 0.6), rk = it ? rackHost(I, it) : V.Ho ? null : I.els.find(e => e.t === 'rack' && inPoly(end, elPoly(e))), nm = elLabel(S, c).toLowerCase();
  if (site.risers.length) used.push('riser pipe');
  { const k = new Set(site.legs.filter(l => !l.cab && l.run).map(l => l.run.kind)); if (k.has('trench')) used.push('trench'); else if (k.has('conduit') || k.has('encase')) used.push('conduit'); if (k.has('ladder')) used.push('cable ladder outside'); }
  if (site.exits.some(x => x.el)) used.push('exit conduit'); else if (site.padx.length) used.push('exit pipe in the base pad'); else if (site.bare.length) assumed.push('no exit conduit is drawn: it comes out of the ground at the wall');
  if (!V.q) { /* (beta 7.16, CEF drawing) it starts in this cabin */ } else if (V.q.made) { assumed.push('no porthole is drawn: it goes through the wall'); out.notes.push('No porthole is drawn in ' + nm + '. The UG fiber goes through its wall where it comes to it. Draw the porthole in the sketch of its inside.'); } else used.push('porthole');
  if (lad) used.push('cable ladder'); else if (!has) assumed.push('no cable ladder inside: down the wall and along the floor');
  if (it) used.push(rk ? 'ODF in the rack' : 'ODF'); else if (rk) used.push('rack');
  if (V.Ho) { if (V.qo.made) { assumed.push('no other porthole is drawn: it goes out through the wall'); out.notes.push('The UG fiber goes on out of ' + nm + ', and no porthole is drawn there. Draw the porthole in the sketch of its inside.'); } else used.push('its other porthole'); }      /* (beta 7.16, CEF drawing) */
  const v = { cab: c.id, name: nm, used, assumed, len: r1w(g.legs.reduce((t, l) => t + l.len, 0) + g.verts.reduce((t, v) => t + v.z1 - v.z0, 0)) }; if (V.Ho) v.out = 1;
  out.via = v; return v;
}
/* (beta 7.16, CEF drawing) A UG fiber that goes through a cabin and on (PS: cabPasses): its pieces on the site (before the first cabin, between two, after the
   last), each worked out as a fiber of its own that starts or ends at a hole of a porthole (portA, portB, at the hole's height, on the outer face of the wall),
   and its passes through the cabins, each worked out on the sketch of that cabin's inside (cabInPart); put together in their order, each piece keeping the
   leg of the drawn fiber it is part of (its number, the names of its lengths and the kind the user set for it). out.via: the way into the last cabin, its
   thru: the cabins the fiber went through before. The aerial fiber and the riser go with the first piece. */
function routeVia(S, R, cno, holes, U0, PS) {
  const n = U0.length - 1, legs = (R.ug && R.ug.legs) || [], vias = []; let A = [];
  const out = { legs: [], verts: [], loops: [], exits: [], bare: [], padx: [], drops: [], risers: [], links: [], warn: [], notes: [], ports: {}, join: null, sum: { aerial: 0, ug: 0, xug: 0, ladder: 0, open: 0, liquid: 0, wall: 0, vert: 0, loop: 0, nloop: 0, ae: 0, ugt: 0, total: 0, inside: 0 } };
  for (let k = 0; k <= PS.length; k++) {
    const pa = k ? PS[k - 1] : null, pb = PS[k] || null; if (pa && !pa.qo) break;
    const pts = [], li = []; let site = null;
    if (pa && !pa.atO) { pts.push(pa.qo.at); li.push(pa.last); }
    for (let i = pa ? pa.next : 0, to = pb ? pb.j - 1 : n; i <= to; i++) { pts.push(U0[i]); li.push(i); }
    if (pb && pb.qi && !pb.atI) pts.push(pb.qi.at);
    if (pts.length > 1) {
      const map = li.slice(0, pts.length - 1), Rk = { ae: k ? { pts: [], cable: (R.ae || {}).cable } : R.ae, ug: { pts: pts.map(p => ({ x: p[0], y: p[1] })), legs: map.map(i => legs[i] || { type: 'auto' }), cable: (R.ug || {}).cable }, aerialH: R.aerialH, endRise: R.endRise, note: R.note, legMap: map };
      if (pa) Rk.portA = { z: baseZ(S, pa.c) + pa.ho.z, at: pa.ho.O }; if (pb) Rk.portB = { z: baseZ(S, pb.c) + pb.hi.z, at: pb.hi.O };
      site = routeGeom1(S, Rk, cno, holes); if (!k) A = site.A;
      for (const key of ['legs', 'verts', 'loops', 'exits', 'bare', 'padx', 'drops', 'risers', 'links', 'warn', 'notes']) for (const q of site[key]) { if (key === 'legs' && q.f === 'ug') q.i = map[q.i]; out[key].push(q); }
      for (const id in site.ports) if (!out.ports[id]) out.ports[id] = site.ports[id];
      if (site.join && !out.join) out.join = site.join;
    }
    if (pb) vias.push(cabInPart(S, R, cno, passVia(U0, pb), out, site || { risers: [], legs: [], exits: [], padx: [], bare: [] }));
  }
  if (vias.length > 1) out.via.thru = vias.slice(0, -1);
  routeSum(out, R); out.U = U0; out.A = A;
  return out;
}
/* beta 7.2 / 2.45.3: a closure stands on the pole at p: where the AE and UG fibers meet with a closure, or a closure the user put on that pole */
function cloOnPole(S, rg, p) { const pl = poleAt(S, p); if (!pl) return false; if (rg.join && rg.join.pole === pl && !rg.join.none) return true; return S.els.some(e => e.t === 'clo' && Math.hypot(e.x - pl.x, e.y - pl.y) < 0.6); }
/* (14 Nov) More than one cable on a plan. S.route is the first cable; S.more holds the others, each with its own AE and UG fibers and its own cable types
   (the height of the aerial cable and the rise into an ODF are the site's, kept with the first). Every cable is worked out on its own by routeGeom1 and the
   pieces are put together here. Each piece says which cable it is of (cn: 0, 1, 2; ck: the end of its label keys, '' for the first cable, so the labels of
   a plan with one cable keep their keys). parts: what each cable came to (its pieces, its sum); joins: where an AE and a UG fiber meet, one for each cable. */
function cables(S) { const M = S && Array.isArray(S.more) ? S.more.filter(q => q && q.ae && q.ug && Array.isArray(q.ae.pts) && Array.isArray(q.ug.pts)) : []; return [S.route].concat(M); }
function cableKey(S, k) { if (!k) return ''; const R = cables(S)[k]; return '~' + (R && R.id ? R.id : 'c' + (k + 1)); }
function cableDrawn(R) { return !!R && (((R.ae || {}).pts || []).length > 1 || ((R.ug || {}).pts || []).length > 1); }
function routeGeom(S) {
  const L = cables(S), holes = new Map(), parts = L.map((R, k) => routeGeom1(S, k ? Object.assign({}, R, { aerialH: S.route.aerialH, endRise: S.route.endRise }) : R, k, holes));      /* (beta 7.16, CEF drawing: holes, the porthole holes the cables before took) */
  const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), many = L.filter(cableDrawn).length > 1, notes = [];
  parts.forEach((p, k) => { p.ck = cableKey(S, k); for (const n of p.notes) notes.push(many ? 'Cable ' + (k + 1) + ': ' + n : n); });
  for (const e of S.els) if (e.t === 'clo' && !poleAt(S, [e.x, e.y], 0.6) && !pitAt(S, [e.x, e.y])) notes.push('A closure is loose on the ground. Put it on a pole, or in a hand hole or service box.');
  /* the same UG cable carries on inside a cabin, from the porthole to the ODF: that length goes to the cable that reaches the cabin */
  if (!S.room) for (const e of S.els) if (e.t === 'cabin' && e.inside && e.inside.route && e.inside.route.ug && e.inside.site) {      /* (2.45.1 / beta 6.9: ugm, the cable drawn inside: the site's UG cable has the allowance once) */
    const add = routeGeom(e.inside).sum.ugm, poly = elPoly(e), reach = p => p.U.some(q => inPoly(q, poly) || cabinPorts(e).some(c => d2(c.at, q) < 0.5)), k = parts.findIndex(reach);
    if (parts.some(p => viaHas(p.via, e.id))) { if (add > 0.05) notes.push('Cable is also drawn in the sketch of the inside of ' + elLabel(S, e).toLowerCase() + '. The UG fiber of the site goes on through its porthole to the end, so that cable is left out of the length. Clear it there, or end the UG fiber of the site on the porthole.'); continue; }      /* 2.45.1 / beta 6.9: the site's UG fiber goes in: it is the cable inside */
    parts[k < 0 ? 0 : k].sum.inside += add;
    if (add > 0.05 && parts.some(p => p.U.some(q => inCabin(e, q, 0.15)))) notes.push('The UG fiber goes on into ' + elLabel(S, e).toLowerCase() + ' on the site sketch, and cable is also drawn in the sketch of its inside, so that length is counted twice. End the UG fiber on the porthole.');
    if (add > 0.05 && k < 0) notes.push('Cable is drawn inside ' + elLabel(S, e).toLowerCase() + ' and counts in the UG length, but the UG fiber on the site does not reach the porthole of that cabin.');
  }
  if (!S.room) for (const e of S.els) if (e.t === 'cabin' && S.runs.some(r => r.kind === 'ladder' && (r.pts || []).some(p => inCabin(e, p, 0.15)))) notes.push('A cable ladder is drawn into ' + elLabel(S, e).toLowerCase() + ' on the site sketch. A ladder outside ends on the porthole; the ladder inside is drawn in the sketch of the inside.');
  const sum = {};
  for (const p of parts) { const s = p.sum; s.inside = r1w(s.inside); s.ae = r1w(s.aerial + s.loop); s.ugm = r1w(s.ug + s.xug + s.ladder + s.open + s.liquid + s.wall + s.vert + s.inside); s.allow = S.room ? 0 : allowOf(s.ugm); s.ugt = r1w(s.ugm + s.allow); s.total = r1w(s.ae + s.ugt); for (const key in s) sum[key] = r1w((sum[key] || 0) + s[key]); }      /* beta 6.6: the sums of the lengths as written; 2.45.1 / beta 6.9: ugm the UG cable drawn, allow its span length allowance, ugt the two (the cable's length: its name, the tables) */
  const out = { legs: [], verts: [], loops: [], exits: [], bare: [], padx: [], drops: [], risers: [], links: [], warn: [], notes, ports: {}, join: null, joins: [], parts, sum };
  parts.forEach((p, k) => {
    for (const key of ['legs', 'verts', 'loops', 'exits', 'bare', 'padx', 'drops', 'risers', 'links', 'warn']) for (const q of p[key]) { q.cn = k; q.ck = p.ck; if (key === 'legs' || key === 'loops') ptOf(L[k], key === 'loops' ? 'ae' : q.f, q); out[key].push(q); }      /* ((beta 7.57, E6) pid: its point's id) */
    for (const id in p.ports) if (!out.ports[id]) out.ports[id] = p.ports[id];
    if (p.join) { p.join.cn = k; p.join.ck = p.ck; out.joins.push(p.join); if (!out.join) out.join = p.join; }
  });
  return out;
}
function cefTable(S) {
  const rg = routeGeom(S), g = rg.sum, cnt = t => S.els.filter(e => e.t === t).length, odf = S.els.filter(e => e.t === 'odf').concat([].concat.apply([], S.els.filter(e => e.t === 'cabin' && e.inside && Array.isArray(e.inside.els)).map(e => e.inside.els.filter(q => q.t === 'odf'))));
  const RP = rg.risers.map(r => postOf(r.pole) ? postParts(r.g, r.z1 - (r.nap ? 0 : CLOZ), r.pole) : riserParts(r.g, r.z1 - (r.nap ? 0 : CLOZ), pedOf(r.pole))), trench = g.ug + extraTrench(S, rg), pipe = rg.risers.reduce((s, r, i) => s + (pedOf(r.pole) || postOf(r.pole) ? 0 : Math.max(0, RP[i].giTop - r.g)), 0), guard = RP.reduce((s, k) => s + Math.max(0, k.ugTop - k.giTop), 0);
  /* (beta 7.22, entrance post) the posts (proposed, existing: not riser poles), the G.I. pipes on them (each pipe its length; new with a new riser): rows of their own, only when there is one */
  const PS = S.els.filter(e => postOf(e)), pst = st => PS.filter(e => (e.t === 'epole' ? e.st !== 'P' : e.st === 'E') === (st === 'E')).length, PG = rg.risers.map((r, i) => postOf(r.pole) === 'G' ? { n: postN(r.pole), L: Math.max(0, RP[i].giTop - r.g) } : null).filter(Boolean);
  const ped = st => S.els.filter(e => pedOf(e) === st).length;      /* (fix 47) the pedestal boxes at the foot of the poles */
  const sbt = Array.from(new Set(S.els.filter(e => e.t === 'sbox' && SBOX[e.ty]).map(e => e.ty))).join(', ');
  const Lm = v => v > 0.05 ? f1(v) + 'm' : '', Q = v => v > 0 ? String(v) : '';
  const postRows = PS.length ? [...(pst('P') ? [['ENTRANCE POST', 'CONCRETE', Q(pst('P')), '']] : []), ...(pst('E') ? [['ENTRANCE POST (EXISTING)', 'CONCRETE', Q(pst('E')), '']] : []),      /* (short, as the table's other rows: its name in full on the drawing) */
    ...(PG.length ? [['G.I. PIPE ON POST', '50mm', Q(PG.reduce((t, q) => t + q.n, 0)), Lm(PG.reduce((t, q) => t + q.n * q.L, 0))]] : [])] : [];
  const cab = c => { c = String(c || ''); const sp = c.indexOf(' '); return sp > 0 ? [c.slice(0, sp), c.slice(sp + 1)] : [c, '']; }, CB = cables(S), drawn = CB.map((R, k) => k).filter(k => !k || cableDrawn(CB[k])), focRows = [];
  /* beta 6.7 (the owner: "the AE fiber is also written which should [not] because it will be counted from the asplan itself"): the UG fiber
     only, one row for each cable, its whole length as the plan writes it in the cable's name (PROPOSED … FOC UG: 28.4m); the AE fiber is
     counted in the As-Plan (the editor's Table tab says so in its hint; the sheets no longer write it under the table, stage 35 item 119; (stage 36, item 133)
     nor the editor's Table tab how each UG length is made up) */
  for (const k of drawn) { const sm = rg.parts[k].sum, c = cab(CB[k].ug.cable), Lf = sm.ugt; if (Lf <= 0.05) continue; focRows.push(rowKey(['UG ' + c[0] + ' FOC' + (drawn.length > 1 ? ' - C' + (k + 1) : ''), c[1], '', Lm(Lf)], 'FOC' + cableKey(S, k))); }      /* (14 Nov) one row for each cable */      /* ((beta 7.57, E5) its row known by its cable) */
  const dps = Array.from(new Set(S.runs.filter(r => r.kind === 'trench' && r.st === 'P').map(r => f1(runDepth(r))))), deep = trench > 0.05 ? (dps.length > 1 ? 'SEE PLAN' : (dps[0] || f1(UGD)) + 'm DEEP') : '';
  const TR = S.runs.filter(r => r.kind === 'trench' && r.st === 'P'), TT = Array.from(new Set(S.runs.filter(r => (r.kind === 'conduit' || r.kind === 'encase') && r.st === 'P' && buried(r)).map(r => runN(r) + '-' + runMM(r) + 'mm')));      /* (22:24) the proposed conduits that are drawn say the runs and the size; with none drawn, the standard */
  const nclo = cnt('clo') + rg.joins.filter(j => j.auto).length, nexit0 = rg.exits.length + S.els.filter(e => e.t === 'exit' && !rg.exits.some(x => x.el === e.id)).length;
  const nbare = rg.exits.filter(x => exitBare(S.els.find(e => e.id === x.el))).length + S.els.filter(e => exitBare(e) && !rg.exits.some(x => x.el === e.id)).length, nexit = nexit0 - nbare;      /* (beta 7.16, CEF drawing) an exit conduit with its conduits only has a row of its own, with no concrete */
  return rowKeys([
    ['ODF', odf.length ? Array.from(new Set(odf.map(e => e.size || ''))).join(', ') : '', Q(odf.length), ''],
    ...(cnt('dnap') ? [['DUMMY NAP', Array.from(new Set(S.els.filter(e => e.t === 'dnap').map(e => String(e.size || '').trim().toUpperCase()).filter(Boolean))).join(', '), Q(cnt('dnap')), '']] : []),      /* (14 Nov 17:00) */
    ['CLOSURE', nclo ? 'HYBRID' : '', Q(nclo), ''],
    ['RISER POLE (EXISTING)', '', Q(cnt('epole') + S.els.filter(e => e.t === 'rpole' && e.st === 'E').length - PS.filter(e => e.t === 'epole' || e.st === 'E').length), ''],      /* ((beta 7.22, entrance post) a post is not a pole) */      /* (beta 7.16, CEF drawing) a riser pole marked existing is an existing pole */
    ['WALL STRAP', '', '', Lm(g.wall)],
    [(TR.length && TR.every(runShallow) ? 'SHALLOW' : 'OPEN') + ' TRENCH CONDUIT' + (deep ? ' (' + deep + ')' : ''), trench > 0.05 ? (TT.length > 1 ? 'SEE PLAN' : (TT[0] || '2-' + PVC_MM + 'mm') + ' PVC') : '', '', Lm(trench)],
    ['PROP. RISER POLE', '', Q(S.els.filter(e => e.t === 'rpole' && e.st !== 'E' && !postOf(e)).length), ''],
    ['CONCRETE ENCASEMENT', '', Q(cnt('enc') + S.els.filter(e => encOf(rg, e) === 'P').length), ''],      /* (beta 7.16, CEF drawing) the new ones: of a proposed riser pole, and of an existing pole that takes a new riser */
    ...(ped('P') ? [['PEDESTAL BOX', '', Q(ped('P')), '']] : []), ...(ped('E') ? [['PEDESTAL BOX (EXISTING)', '', Q(ped('E')), '']] : []), ...postRows,
    ...focRows,
    ['LOOP HOLDER', '', Q(g.nloop), ''],
    ['SERVICE BOX', sbt, Q(cnt('sbox')), ''],
    ['EXIT CONDUIT', nexit ? PVC_MM + 'mm' : '', Q(nexit), ''],
    ...(nbare ? [['EXIT CONDUIT, NO CONCRETE', '2-' + PVC_MM + 'mm PVC', Q(nbare), '']] : []),
    ...(rg.padx.length ? [['EXIT PIPE IN BASE PAD', PVC_MM + 'mm', Q(rg.padx.length), '']] : []),      /* (14 Nov 17:00) */
    ['LIQUID TIGHT', '', '', Lm(g.liquid)],
    ['G.I. RISER PIPE', '', '', Lm(pipe)],
    ['EXISTING CONDUIT USED', '', '', Lm(g.xug)],
    ['U-GUARD', '', '', Lm(guard)]
  ]);
}
/* (beta 7.57, CEF sheet texts, E5) The owner's scan of 14 Dec: "CEF table cell and sheet-text edits jump rows or vanish ... key table and note texts by row
   kind + column (or item id)". Each row of the CEF table says which row it is (key, out of sight of JSON): its item's name, a cable's row its cable
   (cableKey), the trench's row TRENCH whatever its depth; never its number in the list. drawTable keeps a cell's edit by it. */
const rowKey = (r, k) => Object.defineProperty(r, 'key', { value: String(k), configurable: true });
const rowKeys = R => R.map(r => r.key ? r : rowKey(r, /TRENCH CONDUIT/.test(r[0]) ? 'TRENCH' : r[0]));

/* ---------- drawing primitives (metres, y up) ---------- */
function Gfx() { this.p = []; }
/* beta 4.2 (19:25): while grp is set, what is drawn belongs to that item (g): in the DXF it becomes one block, picked and moved in one piece */
Gfx.prototype.put = function (o) { if (this.grp) o.g = this.grp; this.p.push(o); };
Gfx.prototype.pl = function (pts, lay, close) { if (pts.length > 1) this.put({ k: 'pl', pts, lay, close: !!close }); };
Gfx.prototype.ci = function (c, r, lay) { this.put({ k: 'ci', c, r, lay }); };
Gfx.prototype.ar = function (c, r, a0, a1, lay) { this.put({ k: 'ar', c, r, a0, a1, lay }); };
/* (beta 7.57, CEF sheet texts) The owner's scan of 14 Dec (E3, E5): a text of a sheet was known by its words and which one of those words on the sheet it was,
   so an edit made on the Sheets was lost on the template (the title block is the template's own there) and jumped rows when an item was added. Now what
   writes a text says what it is (its role: 'f:DATE' the date of the title block, 'cap:DWG_NO' its caption, 'v:TITLE' the title under a view, ...): rk(role, f)
   around the drawing of it, as kd() says its kind for a template's styles. The role is kept on the text out of sight of JSON (rk), so the sheets, the DXF and
   the PDF of a plan with no edit are what they were, byte for byte. How an edit is kept by it: sheetTexts (50_export.js). */
let TROLE = '';
function rk(role, f) { const was = TROLE; TROLE = was ? was + ':' + role : String(role); try { return f(); } finally { TROLE = was; } }
const rkSet = (t, role) => { Object.defineProperty(t, 'rk', { value: role, configurable: true, writable: true }); return t; };
/* m: text lying on a face of the model. [ux, uy, vx, vy]: where one metre along the line of text, and one metre up from it, land on the drawing. */
Gfx.prototype.tx = function (p, s, h, lay, al, a, b, m) { const kd = typeof TPL !== 'undefined' && TPL ? tplKind(lay, b) : null, t = { k: 'tx', p, s: String(s).replace(/\u00A0/g, ' '), h: kd ? h * TXK * tplK(kd) : TXK === 1 ? h : h * TXK, lay, al: al || 'l', a: a || 0, b: !!b }; if (m) t.m = m; if (kd) t.kd = kd; if (TROLE) rkSet(t, TROLE); this.put(t); };      /* (beta 7.15, CEF template: TXK; CEF template kit: on a template, its kind (kd: its style in the template's kit) and the kit's size for it) */
Gfx.prototype.fl = function (pts, lay) { this.put({ k: 'fl', pts, lay }); };
/* the name of the block of every item and line of a plan: its kind and its number among that kind (ODC_2, RPOLE_1, TRENCH_1). GSEQ: one number for each drawing made,
   so that the same item on two drawings of one sheet is two blocks. */
let GSEQ = 0;
function blockNames(S) { const N = {}, cnt = {}, nm = k => { const p = String(k || 'ITEM').toUpperCase().replace(/[^A-Z0-9]+/g, '_'); cnt[p] = (cnt[p] || 0) + 1; return p + '_' + cnt[p]; }; for (const e of S.els || []) N[e.id] = nm(e.t); for (const r of S.runs || []) N[r.id] = nm(r.kind); return N; }
function primBox(prims) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const ex = (x, y) => { if (!isFinite(x) || !isFinite(y)) return; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };      /* (beta 4.2: what is not a number is left out, so one bad piece cannot take the view of the whole drawing away) */
  for (const p of prims) {
    if (p.k === 'pl' || p.k === 'fl') for (const q of p.pts) ex(q[0], q[1]);
    else if (p.k === 'ci' || p.k === 'ar') { ex(p.c[0] - p.r, p.c[1] - p.r); ex(p.c[0] + p.r, p.c[1] + p.r); }
    else if (p.k === 'tx') { const w = p.fx ? fmtW(p.s, p.h, p.b, p) : textW(p.s, p.h) * (p.b ? 1.06 : 1), c = Math.cos(p.a * D2R), s = Math.sin(p.a * D2R), o = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0, m = p.m || [c, s, -s, c]; for (const [u, v] of [[o, -0.25 * p.h], [o + w, -0.25 * p.h], [o, p.h * 1.1], [o + w, p.h * 1.1]]) ex(p.p[0] + u * m[0] + v * m[2], p.p[1] + u * m[1] + v * m[3]); }
  }
  return x1 < x0 ? [0, 0, 1, 1] : [x0, y0, x1, y1];
}
/* scale, turn (deg, anticlockwise) and move primitives */
function xfPrims(prims, s, rot, dx, dy) {
  const c = Math.cos(rot * D2R), sn = Math.sin(rot * D2R), T = q => [dx + (q[0] * c - q[1] * sn) * s, dy + (q[0] * sn + q[1] * c) * s];
  return prims.map(p => {
    if (p.k === 'pl' || p.k === 'fl') return Object.assign({}, p, { pts: p.pts.map(T) });
    if (p.k === 'ci') return Object.assign({}, p, { c: T(p.c), r: p.r * s });
    if (p.k === 'ar') return Object.assign({}, p, { c: T(p.c), r: p.r * s, a0: p.a0 + rot, a1: p.a1 + rot });
    const q = Object.assign({}, p, { p: T(p.p), h: p.h * s, a: p.a + rot }); if (p.m) q.m = [p.m[0] * c - p.m[1] * sn, p.m[0] * sn + p.m[1] * c, p.m[2] * c - p.m[3] * sn, p.m[2] * sn + p.m[3] * c]; if (p.rk) rkSet(q, p.rk); return q;      /* ((beta 7.57, CEF sheet texts) its role goes with it) */
  });
}

/* ---------- callouts in the margins, each with a leader to what it names ---------- */
function addCallouts(G, A, bb, th, LB) {
  /* beta 4.2: each note takes the place at the edge, as near to the height of its item as it can, from which its leader crosses no other leader and runs
     under no name. Where there is none the note is left out; the number left out is given back. */
  if (!A.length) return 0;
  const cx = (bb[0] + bb[2]) / 2, pitch = th * 1.55, done = [], leads = LB ? LB.leads : [], labs = LB ? LB.labs : []; let lost = 0;
  const items = A.map(a => { const F = LB && LB.fm(a.key), lines = F && F.wr > 0 ? LB.ln(a.key, [a.s], false, F) : wrap(a.s, 28); return { a, lines, hh: lines.length * pitch, w: Math.max.apply(null, lines.map(s => F ? fmtW(s, th, !!F.b, F) : textW(s, th))) }; }).sort((p, q) => q.a.p[1] - p.a.p[1]);      /* (stage 37, item 138: in its format) */
  for (const it of items) {
    const p = it.a.p, first = p[0] >= cx; let b = null, alt = null, ab = 1e9;
    for (const right of [first, !first]) { for (let k = 0; k <= 90 && !b; k++) for (const sgn of k ? [1, -1] : [1]) {      /* (19:25) the whole height of the drawing, not only near its item */
      const y = p[1] + sgn * k * pitch * 0.75, x = right ? bb[2] + 3.4 * th : bb[0] - 3.4 * th, sx = right ? x - 0.5 * th : x + 0.5 * th, ex = right ? x - 2.2 * th : x + 2.2 * th, e = [ex, y], s = [sx, y];
      if (y - it.hh / 2 < bb[1] - 6 * th || y + it.hh / 2 > bb[3] + 6 * th) continue;
      const xa = right ? x - 0.3 * th : x - it.w - 0.3 * th, xb = right ? x + it.w + 0.3 * th : x + 0.3 * th, box = [[xa, y - it.hh / 2], [xb, y - it.hh / 2], [xb, y + it.hh / 2], [xa, y + it.hh / 2]];
      if (done.some(q => polysHit(q.box, box) || segSeg(p, e, q.p, q.e) || segPoly(p, e, q.box) || segPoly(q.p, q.e, box))) continue;
      if (labs.some(q => polysHit(q, box))) continue;
      const bad = leads.reduce((n, l) => n + (segSeg(p, e, l[0], l[1]) || segSeg(e, s, l[0], l[1]) ? 1 : 0), 0) + labs.reduce((n, q) => n + (segPoly(p, e, q) ? 3 : 0), 0), c = { right, y, x, sx, ex, box, p, e };
      if (!bad) { b = c; break; } if (bad < ab) { ab = bad; alt = c; }
    } if (b) break; }
    if (!b && alt) b = alt;      /* (19:25) every name shows: where no clear way to the edge exists, the way that crosses the least */
    if (!b) { lost++; continue; }
    const lay = it.a.st === 'P' ? 'tp' : 'tx', na = LB && it.a.key && LB.af && (LB.af(it.a.key) || {}).na;      /* (beta 7.86) its arrow hidden */ if (!na) G.pl([p, b.e, [b.sx, b.y]], lay);
    const dx = b.ex - p[0], dy = b.y - p[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, s = th * 0.6;
    if (!na) G.fl([p, [p[0] + ux * s - uy * s * 0.3, p[1] + uy * s + ux * s * 0.3], [p[0] + ux * s + uy * s * 0.3, p[1] + uy * s - ux * s * 0.3]], lay);
    const key = LB && it.a.key, hl = key && LB.hf ? LB.hf(key) : null; if (hl) G.p.push({ k: 'fl', pts: b.box.map(q => q.slice()), lay, hl });      /* (stage 35, item 118) its highlight, just before its text, as a name's */
    const w0 = G.p.length; it.lines.forEach((ln, k) => G.tx([b.x, b.y + it.hh / 2 - pitch * (k + 0.5) - th * 0.5], ln, th, lay, b.right ? 'l' : 'r')); if (key && LB.ff) LB.look(key, w0, b.box);      /* (stage 37, item 138) its format */
    done.push(b); if (LB) { LB.leads.push([p, b.e], [b.e, [b.sx, b.y]]); LB.labs.push(b.box); }
    /* (stage 35, item 118) the owner: "some labels has duplicates and these duplicates cannot be selected". A name at the edge of the drawing was written but
       not kept as a name: on the isometric and the top view nothing picked it, and with several cables the second and third ones' closure, loop, U-guard,
       riser pipe and fiber names (the same words as the first's) stood there unpickable. It is kept as a name now: picked, moved, hidden, highlighted, sized
       on every view and sheet as any other (moved, it is written where it was put, with its leader). edge: put at the edge (a sheet counts its texts as before) */
    if (key) LB.out.push({ key, poly: b.box, c: [(b.box[0][0] + b.box[1][0]) / 2, b.y], ap: p.slice(), a: 0, edge: 1, ...(na ? {} : { tip: p.slice() }) });
  }
  return lost;
}

/* (beta 7.40, CEF view size) the owner (8 Dec), on Closer stopping at Fill: "Allow more closer, adjust the tower label to fit inside." A view closer than Fill is cut to
   its room on the sheet; r: that room in the drawing's own units. cutSeg: the part of a-b inside r (null: none). inRect: p inside r, m in from its edges.
   cutAp: the point a name points at, inside r: its own, else the middle of what shows of its piece (seg) or of its outline's box (b); null: the item is wholly cut off. */
function cutSeg(a, b, r) {
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - r[0]], [dx, r[2] - a[0]], [-dy, a[1] - r[1]], [dy, r[3] - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return null; continue; } const t = q / p; if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; } }
  return t1 - t0 > 1e-9 ? [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]] : null;
}
const inRect = (p, r, m) => !!p && p[0] >= r[0] + (m || 0) && p[0] <= r[2] - (m || 0) && p[1] >= r[1] + (m || 0) && p[1] <= r[3] - (m || 0);
function cutAp(ap, r, seg, b) {
  if (inRect(ap, r)) return ap;
  if (seg) { const q = cutSeg(seg[0], seg[1], r); return q ? [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2] : null; }
  if (!b) return null; const x0 = Math.max(b[0], r[0]), y0 = Math.max(b[1], r[1]), x1 = Math.min(b[2], r[2]), y1 = Math.min(b[3], r[3]);
  return x0 <= x1 && y0 <= y1 ? [(x0 + x1) / 2, (y0 + y1) / 2] : null;
}
/* the north arrow past Fill: where it usually stands (c) when that is on the sheet and clear of the drawing, else the clearest corner of the part on the sheet.
   P: what is drawn there; m: how far its place stays in from the edges; o: from its place to the middle of what it covers, hf: half the size of that */
function nSpot(P, c, r, m, o, hf) {
  const X = v => clamp(v, r[0] + m, Math.max(r[0] + m, r[2] - m)), Y = v => clamp(v, r[1] + m, Math.max(r[1] + m, r[3] - m)), C = [[X(c[0]), Y(c[1])], [X(1e9), Y(1e9)], [X(-1e9), Y(1e9)], [X(1e9), Y(-1e9)], [X(-1e9), Y(-1e9)]];
  const hits = q => { const B = [q[0] + o[0] - hf, q[1] + o[1] - hf, q[0] + o[0] + hf, q[1] + o[1] + hf]; let k = 0; for (const p of P) { if (p.k === 'pl' || p.k === 'fl') { const Q = p.pts; for (let i = 0; i + 1 < Q.length; i++) if (cutSeg(Q[i], Q[i + 1], B)) k++; } else { const e = primBox([p]); if (!(e[2] < B[0] || e[0] > B[2] || e[3] < B[1] || e[1] > B[3])) k++; } } return k; };
  let best = null; for (const q of C) { const k = hits(q); if (!best || k < best.k) best = { q, k }; if (!k) break; } return best.q;
}
/* the notes with a leader, past Fill: each points at a point of its item in view (p, then alt), or is left out */
function cutCalls(list, r) { return list.filter(c => { const P = [c.p].concat(c.alt || []).filter(q => inRect(q, r)); if (!P.length) return false; c.p = P[0]; c.alt = P.slice(1); return true; }); }
/* the site label (tid) in the part of the drawing on the sheet: its usual places (cands) first, then the free places in view nearest the tower, at the size A-/A+
   give it (hs: the sizes it may take, largest first: it is smaller only when no place in view is free at the larger size). When nothing in view is free it
   still shows: at the smallest size, at the place in view nearest the tower that keeps clear of the other names, and smaller again if the view is too narrow for it. */
function tidIn(LB, lines, hs, ap, cands) {
  const r = LB.rect, near = (w, hh) => { const o = [], st = Math.max(hh * 0.6, (r[2] - r[0]) / 48, (r[3] - r[1]) / 48), x0 = r[0] + w / 2 + 1e-6, x1 = r[2] - w / 2 - 1e-6, y0 = r[1] + hh / 2 + 1e-6, y1 = r[3] - hh / 2 - 1e-6;
    if (x1 < x0 || y1 < y0) return o; const cx = clamp(ap[0], x0, x1), cy = clamp(ap[1], y0, y1);      /* from the point in view nearest the tower outwards */
    for (let j = -Math.ceil((cy - y0) / st); cy + j * st <= y1 + 1e-9; j++) for (let i = -Math.ceil((cx - x0) / st); cx + i * st <= x1 + 1e-9; i++) { const x = clamp(cx + i * st, x0, x1), y = clamp(cy + j * st, y0, y1); o.push({ p: [x, y], a: 0, d: Math.hypot(x - ap[0], y - ap[1]) }); }
    return o.sort((p, q) => p.d - q.d); };
  const both = (w, hh) => (cands ? cands(w, hh) : []).concat(near(w, hh));
  for (const hh of hs) if (LB.place(lines, hh, 'tx', both, true, 'tid', ap)) return true;
  let h = hs[hs.length - 1]; const k = LB.k('tid'), Ft = LB.fm('tid'); lines = LB.ln('tid', lines, true, Ft); const z0 = txSize(lines, h * k, true, Ft), f = Math.min(1, (r[2] - r[0]) * 0.96 / z0.w, (r[3] - r[1]) * 0.96 / z0.hg); h *= f;
  const z = txSize(lines, h * k, true, Ft), L = near(z.w, z.hg), c = L.find(q => !LB.labs.some(b => polysHit(b, obb(q.p, z.w, z.hg, 0)))) || L[0];
  return !!c && LB.fixed('tid', lines, h, 'tx', c.p, 0, inRect(ap, r) ? ap : null, { bold: 1 });
}

/* ---------- top view ---------- */
function topEl(S, el, G, rg) {
  const lay = elLayer(el), P = elPoly(el), c = [el.x, el.y], lp = (x, y) => loc(el, x, y);
  const cross = (q, r, l) => { G.pl([[q[0] - r, q[1]], [q[0] + r, q[1]]], l); G.pl([[q[0], q[1] - r], [q[0], q[1] + r]], l); };
  const tri = r => [90, 210, 330].map(a => lp(r * Math.cos(a * D2R), r * Math.sin(a * D2R)));
  switch (el.t) {
    case 't3': case 'rtt': case 't4': {                 /* seen from above: the base, the top, and the legs leaning in between them */
      const hw = el.w / 2, lg = el.t === 't4' ? [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]].map(q => lp(q[0], q[1])) : tri(el.w / Math.sqrt(3)), k = Math.min(el.t === 't4' ? 1.5 : el.t === 'rtt' ? 0.5 : 1.2, el.w) / Math.max(el.w, 0.1), inr = lg.map(q => [el.x + (q[0] - el.x) * k, el.y + (q[1] - el.y) * k]);
      G.pl(lg, lay, 1); if (k < 0.95) { G.pl(inr, lay, 1); lg.forEach((q, i) => G.pl([q, inr[i]], lay)); }
      if (el.t !== 'rtt') for (const q of lg) G.pl(sqr(q, clamp(el.w / 9, 0.3, 0.5), el.rot), lay, 1); else G.ci(c, 0.1, lay);
      const TL = towerLad(S, el);
      if (TL) { const a = lg[TL.i], b = lg[(TL.i + 1) % lg.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], f = TL.foot, m = [(lg[0][0] + lg[2 % lg.length][0]) / 2, (lg[0][1] + lg[2 % lg.length][1]) / 2], sg = (c[0] - f[0]) * -u[1] + (c[1] - f[1]) * u[0] > 0 ? 1 : -1, nn = [-u[1] * sg, u[0] * sg];
        const at = (s, t) => [f[0] + u[0] * s + nn[0] * t, f[1] + u[1] * s + nn[1] * t]; G.pl([at(-0.2, 0), at(-0.2, 0.5)], 'ld'); G.pl([at(0.2, 0), at(0.2, 0.5)], 'ld'); for (const t of [0.1, 0.25, 0.4]) G.pl([at(-0.2, t), at(0.2, t)], 'ld'); }
      break;
    }
    case 'guy': { G.pl(tri(el.w / Math.sqrt(3)), lay, 1); for (const q of tri(num(el.ar, 8))) { G.pl([c, q], lay); G.pl(sqr(q, 0.35, el.rot), lay, 1); } break; }
    case 'mono': G.ci(c, el.w / 2, lay); G.ci(c, el.w / 4, lay); cross(c, el.w / 2 + 0.25, lay); break;
    case 'tad': { const rc = Math.max(el.w * 0.95, el.w / 2 + 0.18); G.ci(c, el.w / 2, lay); G.ci(c, rc, lay); cross(c, rc + 0.2, lay); break; }
    case 'palm': G.ci(c, el.w / 2, lay); G.ci(c, 3.2, 'lot'); for (let i = 0; i < 9; i++) { const a = i * 40 * D2R; G.pl([[c[0] + el.w / 2 * Math.cos(a), c[1] + el.w / 2 * Math.sin(a)], [c[0] + 3.2 * Math.cos(a), c[1] + 3.2 * Math.sin(a)]], lay); } break;
    case 'ezm': G.ci(c, Math.max(el.w / 2, 0.15), lay); G.pl(rectAt(lp(0.35, 0), 0.3, 0.5, el.rot), lay, 1); cross(c, 0.4, lay); break;
    case 'rtp': G.ci(c, 0.15, lay); for (const q of tri(1.5)) G.pl([c, q], lay); break;
    case 'cow': G.pl(P, lay, 1); G.pl(rectAt(lp(0, -el.d / 2 + 1.7), el.w, 3.2, el.rot), lay, 1); G.ci(lp(0, el.d / 2 - 0.5), 0.2, lay); break;
    case 'cabin': for (const q of cabinPorts(el)) { const hz = q.face === 'F' || q.face === 'B'; G.pl(rectAt(q.at, hz ? 0.5 : 0.22, hz ? 0.22 : 0.5, el.rot), q.st === 'P' ? 'pp' : lay, 1); }
      G.pl(P, lay, 1); for (const D of cabinDoors(el)) G.pl([faceXY(el, D.face, D.u - D.w / 2, 0), faceXY(el, D.face, D.u - D.w / 2, 0.15), faceXY(el, D.face, D.u + D.w / 2, 0.15), faceXY(el, D.face, D.u + D.w / 2, 0)], lay);      /* each door where it is on its wall */
      for (const A of cabinAcs(el)) { G.pl(rectAt(A.at, A.hz ? A.w : A.d, A.hz ? A.d : A.w, el.rot), A.st === 'P' ? 'pp' : lay, 1); G.ci(A.at, Math.min(A.w, A.d) * 0.36, A.st === 'P' ? 'pp' : lay); }      /* the aircon units, outside their walls */ break;
    case 'gen': G.pl(P, lay, 1); G.pl(rectAt(c, Math.max(0.2, el.w - 0.5), Math.max(0.2, el.d - 0.35), el.rot), lay, 1); break;
    case 'tank': G.pl(P, lay, 1); G.pl([lp(-el.w / 2 + 0.12, -el.d / 2), lp(-el.w / 2 + 0.12, el.d / 2)], lay); G.pl([lp(el.w / 2 - 0.12, -el.d / 2), lp(el.w / 2 - 0.12, el.d / 2)], lay); break;
    case 'hh': case 'enc': G.pl(P, lay, 1); G.pl([P[0], P[2]], lay); G.pl([P[1], P[3]], lay); break;
    case 'epole': if (postOf(el)) { topPost(S, el, G, rg, lay); break; } G.ci(c, Math.max(el.w / 2, 0.15), lay); cross(c, 0.35, lay); if (pedOf(el)) topPed(S, el, G, rg); if (encOf(rg || routeGeom(S), el) === 'P') G.pl(sqr(c, Math.max(STD.encW, el.w + 0.16) / 2, el.rot), 'pp', 1); break;      /* (beta 7.16, CEF drawing) the new encasement of a new riser */
    case 'rpole': if (postOf(el)) { topPost(S, el, G, rg, lay); break; } G.ci(c, Math.max(el.w / 2, 0.1), lay); G.pl(sqr(c, Math.max(STD.encW, el.w + 0.16) / 2, el.rot), encOf(rg || routeGeom(S), el) === 'P' ? 'pp' : lay, 1);      /* (beta 7.16, CEF drawing: proposed with a new riser, the pole existing or not) */
      if (pedOf(el)) topPed(S, el, G, rg);      /* (fix 47) the pedestal box in place of the G.I. pipe */
      else if (!(rg || routeGeom(S)).risers.some(q => q.pole === el)) { const us = pipeSide(S, el), o = poleR(el, 0) + GIR; G.ci([c[0] + us[0] * o, c[1] + us[1] * o], GIR, lay); }      /* (14 Nov) its G.I. pipe, on its side of the pole */
      break;      /* the pole in its concrete encasement */
    case 'odf': { const h2 = S.room ? rackHost(S, el) : null, Q = h2 && is2P(h2) ? odf2P(h2, el) : P; G.pl(Q, lay, 1); G.pl([Q[0], Q[2]], lay); G.pl([Q[1], Q[3]], lay); break; }      /* (fix 48) on a 2-post rack: between the posts, from their front back */
    case 'rack': if (is2P(el)) { topTwoPost(S, el, G, lay); break; } if (el.open) { topOpenRack(S, el, G, lay); break; }
      G.pl(P, lay, 1); G.pl([lp(-el.w / 2, -el.d / 2 + 0.08), lp(el.w / 2, -el.d / 2 + 0.08)], lay); G.pl([lp(-el.w / 2 + 0.06, -el.d / 2), lp(-el.w / 2 + 0.06, -el.d / 2 + 0.08)], lay); G.pl([lp(el.w / 2 - 0.06, -el.d / 2), lp(el.w / 2 - 0.06, -el.d / 2 + 0.08)], lay); break;   /* the double line is its front */
    case 'runit': if (!rackHost(S, el)) { G.pl(P, lay, 1); G.pl([P[0], P[2]], lay); } break;
    case 'ac': { if (!S.room) { G.pl(P, lay, 1); break; } const k = wallOf(S.site.L, S.site.W, el.x, el.y), hz = k.side === 'S' || k.side === 'N', ad = num(el.d, 0.3), aw = num(el.w, 0.8), q = [k.x + k.n[0] * (0.1 + ad / 2), k.y + k.n[1] * (0.1 + ad / 2)]; G.pl(rectAt(q, hz ? aw : ad, hz ? ad : aw, 0), lay, 1); G.ci(q, Math.min(aw, ad) * 0.36, lay); break; }      /* outside the wall, beyond its thickness */
    case 'port': { if (!S.room) { G.pl(P, lay, 1); break; } const k = wallOf(S.site.L, S.site.W, el.x, el.y), hz = k.side === 'S' || k.side === 'N', q = [k.x + k.n[0] * 0.05, k.y + k.n[1] * 0.05], hw = Math.max(0.1, el.w / 2); G.pl(rectAt(q, hz ? 2 * hw : 0.16, hz ? 0.16 : 2 * hw, 0), lay, 1); for (const j of [-0.6, 0, 0.6]) G.ci(hz ? [q[0] + j * hw, q[1]] : [q[0], q[1] + j * hw], 0.035, lay); break; }
    case 'clo': { const m = cloMount(S, rg || routeGeom(S), el); if (m) { G.ci(m.c, STD.cloR * 1.12, lay); G.ci(m.c, STD.cloR * 0.5, lay); } else { G.ci(c, 0.22, lay); cross(c, 0.22, lay); } break; }
    case 'exit': { const x = rg ? rg.exits.find(q => q.el === el.id) : null, er = x ? null : exitRun(S, el), at = x ? x.at : c, u = x ? x.u : er ? er.u : rot2(1, 0, el.rot || 0), hc = [at[0] + u[0] * 0.025, at[1] + u[1] * 0.025];
      if (exitBare(el)) { const r = STD.hdpe / 2, sp = [at[0] + u[0] * STD.hdpe, at[1] + u[1] * STD.hdpe]; G.ci(at, r, lay); G.ci(sp, r, lay); G.pl([[sp[0] - u[0] * r * 0.7 - u[1] * r * 0.7, sp[1] - u[1] * r * 0.7 + u[0] * r * 0.7], [sp[0] + u[0] * r * 0.7 + u[1] * r * 0.7, sp[1] + u[1] * r * 0.7 - u[0] * r * 0.7]], lay); G.pl([[sp[0] - u[0] * r * 0.7 + u[1] * r * 0.7, sp[1] - u[1] * r * 0.7 - u[0] * r * 0.7], [sp[0] + u[0] * r * 0.7 - u[1] * r * 0.7, sp[1] + u[1] * r * 0.7 + u[0] * r * 0.7]], lay); break; }      /* (beta 7.16, CEF drawing) conduits only: the two pipes, side by side as the isometric has them, the spare with the cross of its blank duct plug; no block */
      G.pl(rectAt(hc, el.w, el.d, el.rot), lay, 1); G.ci(hc, STD.sleeve / 2, lay); for (const k of [0, 1]) G.ci([at[0] + u[0] * k * 0.05, at[1] + u[1] * k * 0.05], 0.025, lay); break; }      /* the block, its 114 mm hole and the two 50 mm pipes in it; the cable is in the first one */      /* a square block, the 114 mm pipe in it, and the two 50 mm pipes in that */
    case 'sbox': G.pl(P, lay, 1); G.pl(rectAt(c, el.w * 0.55, el.d * 0.55, el.rot), lay, 1); break;
    case 'dnap': { G.pl(P, lay, 1); G.pl([lp(-el.w / 2, -el.d / 2 + 0.04), lp(el.w / 2, -el.d / 2 + 0.04)], lay); const pl = napPole(S, el); if (pl) G.pl([lp(0, el.d / 2), [pl.x + (el.x - pl.x) * 0.55, pl.y + (el.y - pl.y) * 0.55]], lay); break; }      /* (14 Nov 17:00) a Dummy NAP: its front, and its bracket to the pole */
    default: G.pl(P, lay, 1);
      if (el.t === 'pad') for (const K of padSteps(el)) {      /* beta 4.2: its stairs, seen from above: the outline and the edge of each step */
        const run = K.n * K.tread; G.pl([faceXY(el, K.face, K.u - K.w / 2, 0), faceXY(el, K.face, K.u - K.w / 2, -run), faceXY(el, K.face, K.u + K.w / 2, -run), faceXY(el, K.face, K.u + K.w / 2, 0)], lay);
        for (let i = 1; i < K.n; i++) G.pl([faceXY(el, K.face, K.u - K.w / 2, -i * K.tread), faceXY(el, K.face, K.u + K.w / 2, -i * K.tread)], lay);
      }
  }
}
/* (fix 47) an open rack seen from above: its frame, a post at each corner, the line of its front, and what is mounted in it, which shows from above */
function topOpenRack(S, el, G, lay) {
  const w = el.w, d = el.d, lp = (x, y) => loc(el, x, y), t = Math.min(0.05, w / 8, d / 8), K = rackOf(el), its = rackItems(S, el);
  G.pl(elPoly(el), lay, 1);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) G.pl(rectAt(lp(sx * (w / 2 - t / 2), sy * (d / 2 - t / 2)), t, t, el.rot), lay, 1);      /* the four posts */
  G.pl([lp(-w / 2 + t, -d / 2 + 0.08), lp(w / 2 - t, -d / 2 + 0.08)], lay);      /* the front, as on a closed rack */
  if (its.length) { const dp = Math.min(d - 0.12, Math.max(0.12, ...its.map(e => e.t === 'odf' ? 0.25 : 0.38))); G.pl(rectAt(lp(0, -d / 2 + 0.04 + dp / 2), 2 * K.hw - 0.06, dp, el.rot), its.some(e => e.st === 'P') ? 'pp' : 'eq', 1); }      /* the equipment in it, seen through the open top */
}
/* (fix 48) a 2-post rack seen from above: its two feet, the post on each, the bar at the top between the posts, and other equipment mounted in it (an ODF draws itself) */
function topTwoPost(S, el, G, lay) {
  const T2 = twoPostTop(el), ru = rackItems(S, el).filter(e => e.t !== 'odf');
  for (const q of T2.feet.concat(T2.posts)) G.pl(q, lay, 1); G.pl(T2.bar, lay, 1);
  if (ru.length) G.pl(odf2P(el, ru[0]), ru.some(e => e.st === 'P') ? 'pp' : 'eq', 1);
}
/* (fix 47) the pedestal box at the foot of a pole, seen from above: its outline, the line of its door (on the side away from the pole) and the pipe where the cable comes up in it */
function topPed(S, pole, G, rg) {
  const r = (rg || routeGeom(S)).risers.find(q => q.pole === pole), u = r ? r.s || r.u : pipeSide(S, pole), P = pedAt(pole, u), st = pedOf(pole), lay = st === 'P' ? 'pp' : 'ex', f = q => [P.c[0] + u[0] * q, P.c[1] + u[1] * q], n = [-u[1], u[0]];
  G.pl(P.poly, lay, 1); const a = f(PED.d / 2 - 0.05); G.pl([[a[0] - n[0] * (PED.w / 2 - 0.03), a[1] - n[1] * (PED.w / 2 - 0.03)], [a[0] + n[0] * (PED.w / 2 - 0.03), a[1] + n[1] * (PED.w / 2 - 0.03)]], lay);
  G.ci(f(-0.03), STD.hdpe / 2, lay);
}
/* (beta 7.22, entrance post) a concrete service entrance post seen from above: its square, turned to the riser's side; on that side its G.I. pipes side by side (red:
   new with a new riser, as the riser pipe), or inside it its built-in conduits */
function topPost(S, pole, G, rg, lay) {
  const r = (rg || routeGeom(S)).risers.find(q => q.pole === pole), u = r ? r.s || r.u : pipeSide(S, pole), a = Math.atan2(u[1], u[0]) / D2R, hw = postW(pole) / 2, n = postN(pole), v = [-u[1], u[0]], c = [pole.x, pole.y];
  G.pl(sqr(c, hw, a), lay, 1);
  if (postOf(pole) === 'G') { const f = hw + PGR + 0.002, gp = 2 * PGR + 0.012; for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * gp; G.ci([c[0] + u[0] * f + v[0] * o, c[1] + u[1] * f + v[1] * o], PGR, r ? 'pp' : lay); } }
  else { const sp = n > 1 ? Math.min(0.08, (2 * hw - 0.1) / (n - 1)) : 0; for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * sp; G.ci([c[0] + v[0] * o, c[1] + v[1] * o], 0.03, lay); } }
}
/* ---------- labels that sit beside what they name, parallel to it, and never on top of anything ---------- */
const readable = a => { a = ((a + 180) % 360 + 360) % 360 - 180; if (a > 90) a -= 180; if (a <= -90) a += 180; return a; };
/* do two convex outlines overlap? (separating axis test) */
function polysHit(A, B) {
  for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0]; if (!nx && !ny) continue;
    let a0 = 1e18, a1 = -1e18, b0 = 1e18, b1 = -1e18;
    for (const q of A) { const d = q[0] * nx + q[1] * ny; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const q of B) { const d = q[0] * nx + q[1] * ny; if (d < b0) b0 = d; if (d > b1) b1 = d; }
    if (a1 <= b0 || b1 <= a0) return false;
  }
  return true;
}
function obb(c, w, h, a) { const cs = Math.cos(a * D2R), sn = Math.sin(a * D2R), ux = cs * w / 2, uy = sn * w / 2, vx = -sn * h / 2, vy = cs * h / 2; return [[c[0] - ux - vx, c[1] - uy - vy], [c[0] + ux - vx, c[1] + uy - vy], [c[0] + ux + vx, c[1] + uy + vy], [c[0] - ux + vx, c[1] - uy + vy]]; }
function thick(a, b, w) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]; }
const polyBoxArea = P => { const b = polyBox(P); return (b[2] - b[0]) * (b[3] - b[1]); };
function Labeler(G) { this.G = G; this.obst = []; this.labs = []; this.leads = []; this.out = []; }
/* (fix 47) the size the user gave one name, as a part of the size of every name (kf: key to factor, set by the drawing; 1 when none was given) */
Labeler.prototype.k = function (key) { return this.kf && key ? this.kf(key) : 1; };
/* (stage 37, item 138) the format the user gave one name (ff: key to format, set by the drawing; null when none) */
Labeler.prototype.fm = function (key) { return this.ff && key ? this.ff(key) : null; };
/** its lines: broken where its text has line breaks, and at its wrap width (F.wr: mm on a sheet for a name of the usual 2.4 mm, so 1 mm = 1/2.4 of its capitals' height at size 1) */
Labeler.prototype.ln = function (key, lines, bold, F) { if (F === undefined) F = this.fm(key); const wd = F && F.wr > 0 ? F.wr / 2.4 / this.k(key) : 0; return !wd && !lines.some(q => String(q).indexOf('\n') >= 0) ? lines : wrapW(lines, wd, F && F.b != null ? F.b : bold, F); };
/** the look of a name's texts (from w0 on): its font, bold, italic, underline, colour, shadow, and its lines set to its alignment within its box */
Labeler.prototype.look = function (key, w0, box) {
  const F = this.fm(key); if (!F || w0 == null) return; const P = this.G.p, T = [];
  for (let i = w0; i < P.length; i++) { const p = P[i]; if (p.k !== 'tx') continue; T.push(p); p.fx = 1;      /* (fx: a text with a format of the user's: the DXF writes its own style for it) */
    if (F.b != null) p.b = F.b; if (F.fnt) p.fnt = F.fnt; if (F.it) p.it = 1; if (F.u) p.ul = 1; if (F.c) p.col = F.c; if (F.sh) p.shc = F.sh; }
  if (!F.al || !box || !T.length || T.some(p => p.m || Math.abs(p.a - T[0].a) > 1e-6)) return;      /* (a name on a face of the isometric, slanted with it: one line, as it was) */
  const ux = Math.cos(T[0].a * D2R), uy = Math.sin(T[0].a * D2R), W = T.map(p => fmtW(p.s, p.h / (TXK || 1), p.b, F)), wm = Math.max.apply(null, W);
  const O = T[0].p.slice(), d = box.map(q => (q[0] - O[0]) * ux + (q[1] - O[1]) * uy), lo = Math.min.apply(null, d), hi = Math.max.apply(null, d), m = Math.max(0, (hi - lo - wm) / 2);
  T.forEach((p, i) => { const wi = W[i], o = (p.p[0] - O[0]) * ux + (p.p[1] - O[1]) * uy, st0 = o + (p.al === 'c' ? -wi / 2 : p.al === 'r' ? -wi : 0), st = F.al === 'l' ? lo + m : F.al === 'r' ? hi - m - wi : (lo + hi) / 2 - wi / 2, dd = st - st0;
    p.p = [p.p[0] + ux * dd + (F.al === 'c' ? wi / 2 : F.al === 'r' ? wi : 0) * ux - (p.al === 'c' ? wi / 2 : p.al === 'r' ? wi : 0) * ux, p.p[1] + uy * dd + (F.al === 'c' ? wi / 2 : F.al === 'r' ? wi : 0) * uy - (p.al === 'c' ? wi / 2 : p.al === 'r' ? wi : 0) * uy]; p.al = F.al; });
};
/* solid: a thing a leader line should not run across on its way to something else. own: the label key of the item it belongs to */
Labeler.prototype.block = function (poly, solid, own) { if (poly && poly.length > 1) this.obst.push({ p: poly, b: polyBox(poly), s: !!solid, o: own || null }); };
/* on a sheet the drawing and its labels must stay inside the room there is: bb = what is drawn so far, lim = [width, height] allowed */
Labeler.prototype.fit = function (bb, lim, rect, strict) { this.bb = bb.slice(); this.lim = lim || null; this.rect = rect || null; this.strict = !!(rect && strict); };          /* rect: on a screen, the part of the drawing that is in view (beta 7.40, CEF view size past Fill: strict, on a sheet: the part on the sheet, and no name outside it) */
Labeler.prototype.inR = function (box) { const r = this.rect; if (!r) return true; const b = polyBox(box); return b[0] >= r[0] - 1e-9 && b[1] >= r[1] - 1e-9 && b[2] <= r[2] + 1e-9 && b[3] <= r[3] + 1e-9; };
Labeler.prototype.grow = function (box) { if (this.bb) { const b = polyBox(box); this.bb = [Math.min(this.bb[0], b[0]), Math.min(this.bb[1], b[1]), Math.max(this.bb[2], b[2]), Math.max(this.bb[3], b[3])]; } };
/* own: a label may sit on the item it names */
Labeler.prototype.free = function (box, own) { const b = polyBox(box), r = this.rect; if (r && (b[0] < r[0] || b[1] < r[1] || b[2] > r[2] || b[3] > r[3])) return false; if (this.lim && this.bb && (Math.max(this.bb[2], b[2]) - Math.min(this.bb[0], b[0]) > this.lim[0] || Math.max(this.bb[3], b[3]) - Math.min(this.bb[1], b[1]) > this.lim[1])) return false; for (const o of this.obst) if (!(own && o.o === own) && !(o.b[0] >= b[2] || o.b[2] <= b[0] || o.b[1] >= b[3] || o.b[3] <= b[1]) && polysHit(box, o.p)) return false; return !(this.rs && !own && this.inkHit(box, b)); };      /* (beta 4.2: and on blank paper, unless it is the name of the item it sits on) */
/* beta 4.2: "blank paper". Every line of the drawing is marked on a fine raster. A name that does not sit on its own item takes a place only where the
   raster is empty, so it never lies over a line of anything: not over a hidden bend, a lattice member or a dashed pipe that nothing else keeps it clear of. */
Labeler.prototype.ink = function (prims, h) {
  let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; const sg = [];
  for (const p of prims) { if (p.k !== 'pl' || !p.pts || p.lay === 'gh') continue; const n = p.pts.length; for (let i = 0; i < (p.close ? n : n - 1); i++) { const a = p.pts[i], b = p.pts[(i + 1) % n]; if (!isFinite(a[0] + a[1] + b[0] + b[1])) continue; sg.push(a, b); x0 = Math.min(x0, a[0], b[0]); x1 = Math.max(x1, a[0], b[0]); y0 = Math.min(y0, a[1], b[1]); y1 = Math.max(y1, a[1], b[1]); } }
  if (!sg.length) return;
  const cs = Math.max(0.2 * h, Math.max(x1 - x0, y1 - y0) / 900), nx = Math.ceil((x1 - x0) / cs) + 2, ny = Math.ceil((y1 - y0) / cs) + 2, g = new Uint8Array(nx * ny), W1 = nx + 1, sat = new Int32Array(W1 * (ny + 1));
  for (let i = 0; i < sg.length; i += 2) { const a = sg[i], b = sg[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cs * 0.5))); for (let k = 0; k <= n; k++) g[Math.floor((a[1] + (b[1] - a[1]) * k / n - y0) / cs) * nx + Math.floor((a[0] + (b[0] - a[0]) * k / n - x0) / cs)] = 1; }
  for (let j = 0; j < ny; j++) { let r = 0; for (let i = 0; i < nx; i++) { r += g[j * nx + i]; sat[(j + 1) * W1 + i + 1] = sat[j * W1 + i + 1] + r; } }
  this.rs = { x0, y0, cs, nx, ny, g, sat, W1 };
};
Labeler.prototype.inkHit = function (box, b) {
  const r = this.rs, m = 0.07 * Math.min(b[2] - b[0], b[3] - b[1]);      /* a line may touch the margin round the text */
  if (box.length === 4 && Math.abs(box[0][1] - box[1][1]) < 1e-9 && Math.abs(box[1][0] - box[2][0]) < 1e-9) {      /* level text: the sum over its cells, in one step */
    const i0 = Math.max(0, Math.floor((b[0] + m - r.x0) / r.cs)), i1 = Math.min(r.nx - 1, Math.floor((b[2] - m - r.x0) / r.cs)), j0 = Math.max(0, Math.floor((b[1] + m - r.y0) / r.cs)), j1 = Math.min(r.ny - 1, Math.floor((b[3] - m - r.y0) / r.cs));
    return i1 >= i0 && j1 >= j0 && r.sat[(j1 + 1) * r.W1 + i1 + 1] - r.sat[j0 * r.W1 + i1 + 1] - r.sat[(j1 + 1) * r.W1 + i0] + r.sat[j0 * r.W1 + i0] > 0;
  }
  if (box.length !== 4) return false;
  const c = [(box[0][0] + box[2][0]) / 2, (box[0][1] + box[2][1]) / 2], k = 0.88, P = box.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
  const ax = [P[1][0] - P[0][0], P[1][1] - P[0][1]], ay = [P[3][0] - P[0][0], P[3][1] - P[0][1]], mx = Math.max(1, Math.ceil(Math.hypot(ax[0], ax[1]) / (r.cs * 0.7))), my = Math.max(1, Math.ceil(Math.hypot(ay[0], ay[1]) / (r.cs * 0.7)));
  for (let j = 0; j <= my; j++) for (let i = 0; i <= mx; i++) { const x = Math.floor((P[0][0] + ax[0] * i / mx + ay[0] * j / my - r.x0) / r.cs), y = Math.floor((P[0][1] + ax[1] * i / mx + ay[1] * j / my - r.y0) / r.cs); if (x >= 0 && y >= 0 && x < r.nx && y < r.ny && r.g[y * r.nx + x]) return true; }
  return false;
};

/* every label that is placed is kept, with its key, its outline, its middle and the point of its item it is measured from: this is what makes a label something the user can pick and drag */
Labeler.prototype.keep = function (key, box, c, ap, x) { if (key && this.base && this.base.has(key)) ap = this.base.get(key);      /* (beta 7.86) measured from its item's own point, the one a place by hand is measured from (a note could land on another point of its item: it jumped by that when first moved) */ this.block(box); this.labs.push(box); this.grow(box); if (key) this.out.push(Object.assign({ key, poly: box, c: c.slice(), ap: (ap || c).slice() }, x || {}));
  const w0 = this.w0, hl = key && w0 != null && this.hf ? this.hf(key) : null; this.w0 = null;      /* (beta 7.41, item 113) its highlight: just before its first text (w0: where its text began) */
  if (hl) { const P = this.G.p; for (let i = w0; i < P.length; i++) if (P[i].k === 'tx') { P.splice(i, 0, { k: 'fl', pts: box.map(q => q.slice()), lay: P[i].lay, hl }); break; } }
  if (key && this.ff) this.look(key, w0, box); };      /* (stage 37, item 138) its format */
const txSize = (lines, h, bold, F) => { if (F && F.b != null) bold = F.b; const pitch = h * 1.45 * (F && F.sp || 1); return { pitch, w: Math.max.apply(null, lines.map(s => F ? fmtW(s, h, bold, F) : textW(s, h) * (bold ? 1.06 : 1))) + h * 0.5, hg: (lines.length - 1) * pitch + h * 1.4 }; };      /* (stage 37, item 138: F, its format) */
Labeler.prototype.write = function (lines, h, lay, c, a, bold, F) { this.w0 = this.G.p.length; const z = txSize(lines, h, bold, F), sn = Math.sin(a * D2R), cs = Math.cos(a * D2R); lines.forEach((s, k) => { const off = z.hg / 2 - 0.2 * h - k * z.pitch - h; this.G.tx([c[0] - sn * off, c[1] + cs * off], s, h, lay, 'c', a, bold); }); };
/* lines of text as one block. cands(w, h) gives block centres and angles to try, best first. */
Labeler.prototype.place = function (lines, h, lay, cands, bold, key, ap, own) {
  h *= this.k(key); const F = this.fm(key); lines = this.ln(key, lines, bold, F); const z = txSize(lines, h, bold, F);
  for (const c of cands(z.w, z.hg)) {
    const box = obb(c.p, z.w, z.hg, c.a); if (!this.free(box, own)) continue;
    this.write(lines, h, lay, c.p, c.a, bold, F); this.keep(key, box, c.p, ap, { a: c.a });
    return true;
  }
  return false;
};
/* where the line from c to p leaves the outline around c */
function edgeOut(c, p, box) { let best = 1; for (let i = 0; i < box.length; i++) { const a = box[i], b = box[(i + 1) % box.length], rx = p[0] - c[0], ry = p[1] - c[1], sx = b[0] - a[0], sy = b[1] - a[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) continue; const t = ((a[0] - c[0]) * sy - (a[1] - c[1]) * sx) / den, u = ((a[0] - c[0]) * ry - (a[1] - c[1]) * rx) / den; if (t > 1e-6 && t < best && u >= 0 && u <= 1) best = t; } return [c[0] + (p[0] - c[0]) * best, c[1] + (p[1] - c[1]) * best]; }
Labeler.prototype.arrow = function (from, p, h, lay) { const dx = from[0] - p[0], dy = from[1] - p[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, s = 1.15 * h; this.G.pl([p, from], lay); this.G.fl([p, [p[0] + ux * s - uy * s * 0.22, p[1] + uy * s + ux * s * 0.22], [p[0] + ux * s + uy * s * 0.22, p[1] + uy * s - ux * s * 0.22]], lay); };
/* a label the user dragged: it stays where it was put, measured from its item. When it is no longer next to its item, a leader joins the two. */
/* like place, but the text may cross the lines of the drawing: it only keeps clear of other names, of leaders and of what avoid holds. Gives the box it took, or null. */
Labeler.prototype.placeLoose = function (lines, h, lay, cands, bold, key, ap, avoid) {
  h *= this.k(key); const F = this.fm(key); lines = this.ln(key, lines, bold, F); const z = txSize(lines, h, bold, F), r = this.rect;
  for (const c of cands(z.w, z.hg)) {
    const box = obb(c.p, z.w, z.hg, c.a), b = polyBox(box);
    if (r && (b[0] < r[0] || b[1] < r[1] || b[2] > r[2] || b[3] > r[3])) continue;
    if (this.lim && this.bb && (Math.max(this.bb[2], b[2]) - Math.min(this.bb[0], b[0]) > this.lim[0] || Math.max(this.bb[3], b[3]) - Math.min(this.bb[1], b[1]) > this.lim[1])) continue;
    if (this.labs.some(q => polysHit(box, q)) || this.leads.some(l => segPoly(l[0], l[1], box)) || (avoid && avoid.some(q => polysHit(box, q)))) continue;
    this.write(lines, h, lay, c.p, c.a, bold, F); this.keep(key, box, c.p, ap, { a: c.a }); return box;
  }
  return null;
};
Labeler.prototype.fixed = function (key, lines, h, lay, c, a, ap, x) {
  h *= this.k(key); const bold = !!(x && x.bold), F = this.fm(key); lines = this.ln(key, lines, bold, F); const z = txSize(lines, h, bold, F), box = obb(c, z.w, z.hg, a);
  if (this.strict && !this.inR(box)) return false;      /* (beta 7.40, CEF view size past Fill) where it was put is cut off: it is not written there */
  this.write(lines, h, lay, c, a, bold, F);
  const A = this.af && ap ? this.af(key) : null, tp = A && A.d ? [ap[0] + A.d[0], ap[1] + A.d[1]] : ap;      /* (beta 7.86) where its arrow points, by hand; hidden: none */
  if (tp && !(A && A.na) && !inPoly(tp, box) && ((A && A.d) || Math.hypot(ap[0] - c[0], ap[1] - c[1]) > Math.max(z.w, z.hg) * 0.5 + 1.6 * h)) { const e = edgeOut(c, tp, box); this.arrow(e, tp, h, lay); this.leads.push([tp, e]); this.block(thick(tp, e, 0.5 * h)); x = Object.assign({ tip: tp }, x || {}); }
  this.keep(key, box, c, ap, Object.assign({ a, moved: 1 }, x || {})); return true;
};
/* a note close to what it names: level text and a short straight leader with an arrowhead.
   Every free place around the point is scored: a short leader, pointing away from the middle of the drawing,
   that crosses nothing else. Text never sits on anything and leaders never cross each other. o: { ctr, ang, max: how many leader lengths to try } */
const LEAD_R = [1.5, 2.3, 3.2, 4.3, 5.6, 7.2, 9, 11.5, 14.5, 18, 22, 27, 33, 40];
Labeler.prototype.seek = function (p, lines, h, o) {
  o = o || {}; const F = o.F || null, pitch = h * 1.45 * (F && F.sp || 1), w = Math.max.apply(null, lines.map(s => F ? fmtW(s, h, !!F.b, F) : textW(s, h))) + h * 0.4, hg = (lines.length - 1) * pitch + h * 1.4, land = 0.7 * h;      /* (stage 37, item 138: o.F, its format) */
  const out = o.ctr ? Math.atan2(p[1] - o.ctr[1], p[0] - o.ctr[0]) / D2R : 90, ANG = o.ang || [45, 135, -45, -135, 60, 120, -60, -120, 30, 150, -30, -150];
  let best = null;
  for (let ri = 0; ri < (o.max || LEAD_R.length); ri++) {
    const d = LEAD_R[ri] * h * 1.25; if (best && best.cost < ri * 1.1) break;
    for (const a of ANG) {
      const ux = Math.cos(a * D2R), uy = Math.sin(a * D2R), e = [p[0] + ux * d, p[1] + uy * d], up = Math.abs(ux) < 0.2, sg = ux >= 0 ? 1 : -1;
      const c = up ? [e[0], e[1] + (uy > 0 ? 1 : -1) * (hg / 2 + 0.15 * h)] : [e[0] + sg * (land + 0.25 * h + w / 2), e[1]], box = obb(c, w, hg, 0);
      if (!this.free(box)) continue;
      let bad = false, cross = 0; const e2 = up ? e : [e[0] + sg * land, e[1]];
      for (const l of this.leads) { if (segPoly(l[0], l[1], box)) { bad = true; break; } if (segSeg(p, e, l[0], l[1]) || segSeg(e, e2, l[0], l[1])) { if (o.relax) cross++; else { bad = true; break; } } }
      if (!bad) for (const b of this.labs) if (segPoly(p, e, b)) { bad = true; break; }
      if (bad) continue;
      for (const q of this.obst) if (q.s && !inPoly(p, q.p) && !(q.b[0] > Math.max(p[0], e[0]) || q.b[2] < Math.min(p[0], e[0]) || q.b[1] > Math.max(p[1], e[1]) || q.b[3] < Math.min(p[1], e[1])) && segPoly(p, e, q.p)) cross++;
      const dev = Math.abs(((a - out) % 360 + 540) % 360 - 180), cost = ri * 1.1 + dev / 75 + cross * 4 + (lines.length - 1) * 0.5;
      if (!best || cost < best.cost - 1e-9) best = { cost, p, e, e2, c, box, up, sg, lines, w, hg };
    }
  }
  return best;
};
Labeler.prototype.commit = function (b, h, lay, key) {
  this.w0 = this.G.p.length; const F = this.fm(key), G = this.G, p = b.p, pitch = h * 1.45 * (F && F.sp || 1), dx = b.e[0] - p[0], dy = b.e[1] - p[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, s = 1.15 * h;
  const na = this.af && key && (this.af(key) || {}).na;      /* (beta 7.86) its arrow hidden: its words alone, where they are */
  if (!na) G.pl(b.up ? [p, b.e] : [p, b.e, b.e2], lay);
  if (!na) G.fl([p, [p[0] + ux * s - uy * s * 0.22, p[1] + uy * s + ux * s * 0.22], [p[0] + ux * s + uy * s * 0.22, p[1] + uy * s - ux * s * 0.22]], lay);
  b.lines.forEach((t, k) => G.tx([b.up ? b.c[0] : b.c[0] - b.sg * (b.w / 2 - 0.2 * h), b.c[1] + b.hg / 2 - 0.2 * h - k * pitch - h], t, h, lay, b.up ? 'c' : b.sg > 0 ? 'l' : 'r'));
  this.keep(key, b.box, b.c, p, na ? { a: 0 } : { a: 0, tip: p }); if (na) return; this.leads.push([p, b.e]); this.block(thick(p, b.e, 0.5 * h)); if (!b.up) { this.leads.push([b.e, b.e2]); this.block(thick(b.e, b.e2, 0.5 * h)); }
};
Labeler.prototype.callout = function (p, lines, h, lay, o) { const F = this.fm(o && o.key); if (F) { lines = this.ln(o.key, lines, false, F); o = Object.assign({}, o, { F }); } const b = this.seek(p, lines, h, o); if (b) this.commit(b, h, lay, o && o.key); return !!b; };
/* a set of notes { key, p, alt, s, st, w }: p is where the arrow lands (alt: other points that would do), w the usual line width in letters.
   Each note may be set narrower or wider. What is proposed goes first. At every step the note with the worst best place is next, so that nobody takes its only room. */
Labeler.prototype.calloutsOld = function (list, h, o) {
  const HS = o && o.hs && o.hs.length ? o.hs : [h], left = list.slice(), fail = [], find = (a, oo) => {
    let b = null; const seen = {};
    const F = this.fm(a.key), own = F && F.wr > 0 || /\n/.test(a.s || ''), o2 = F ? Object.assign({}, oo || o, { F }) : oo || o;      /* (stage 37, item 138) its format; own: the user's lines, as they are */
    for (const wd of own ? [0] : [a.w || 18, 14, 28]) { const lines = own ? this.ln(a.key, a.lines || [a.s], false, F) : a.lines && wd === (a.w || 18) ? a.lines : wrap(a.s, wd), key = lines.join('|'); if (seen[key] || (!own && lines.length > 4 && wd !== (a.w || 18))) continue;      /* ((beta 7.57, CEF names) the user's own lines are never left out: a loop's name wrapped narrow had no place and the drawing stopped) */ seen[key] = 1; for (const p of [a.p].concat(a.alt || [])) HS.forEach((h0, j) => { const hh = h0 * this.k(a.key), c = this.seek(p, lines, hh, o2); if (c) { c.h = hh; c.cost += j * 0.9; } if (c && (!b || c.cost < b.cost - 0.01)) b = c; }); }      /* a smaller size costs a little: it is taken when it gives a shorter leader */
    return b;
  };
  while (left.length) {
    let pick = null;
    for (let i = left.length - 1; i >= 0; i--) {
      const a = left[i]; if (a.best === undefined) a.best = find(a);
      if (!a.best) { fail.push(a); left.splice(i, 1); continue; }
      const key = a.best.cost + (a.st === 'P' ? 1000 : 0); if (!pick || key > pick.key) pick = { a, key };
    }
    if (!pick) break;
    const b = pick.a.best, ld = thick(b.p, b.e, 0.5 * h), ld2 = b.up ? null : thick(b.e, b.e2, 0.5 * h); this.commit(b, b.h || h, pick.a.lay || (pick.a.st === 'P' ? 'tp' : 'tx'), pick.a.key); left.splice(left.indexOf(pick.a), 1);
    for (const a of left) { const c = a.best; if (c && (polysHit(c.box, b.box) || polysHit(c.box, ld) || (ld2 && polysHit(c.box, ld2)) || segSeg(c.p, c.e, b.p, b.e) || segSeg(c.e, c.e2, b.p, b.e) || segSeg(c.p, c.e, b.e, b.e2) || segPoly(c.p, c.e, b.box))) a.best = undefined; }
  }
  /* still no room: on a phone-size drawing two leaders may cross rather than lose the name. Anywhere else a leader never crosses another (beta 4.2): the name goes to the notes at the edge. */
  if (o && o.lastX) for (let i = fail.length - 1; i >= 0; i--) { const a = fail[i], b = find(a, Object.assign({ relax: 1 }, o)); if (b) { this.commit(b, b.h || h, a.lay || (a.st === 'P' ? 'tp' : 'tx'), a.key); fail.splice(i, 1); } }
  return fail;
};
/* ---------- beta 4.2: the notes are set out together ----------
   ring: every free place a note could take at one leader length round its point, each with what it costs. A short leader that points away from the middle of
   the drawing and runs over clear ground costs least; a long one costs much more; one that runs across another item costs more still. */
const LEAD_ANG = [45, 135, -45, -135, 60, 120, -60, -120, 30, 150, -30, -150];
/* one place of a note: p the point of its arrow, e the end of its leader, T its text { lines, h, w, hg }. Pushed onto out with what it costs, when it is free.
   ri: how long the leader is, on the scale of LEAD_R */
Labeler.prototype.spot = function (p, e, T, o, add, out, ri, ang) {
  const h = T.h, w = T.w, hg = T.hg, land = 0.7 * h, dx = e[0] - p[0], dy = e[1] - p[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, up = Math.abs(ux) < 0.2, sg = ux >= 0 ? 1 : -1;
  const c = up ? [e[0], e[1] + (uy > 0 ? 1 : -1) * (hg / 2 + 0.15 * h)] : [e[0] + sg * (land + 0.25 * h + w / 2), e[1]], box = [[c[0] - w / 2, c[1] - hg / 2], [c[0] + w / 2, c[1] - hg / 2], [c[0] + w / 2, c[1] + hg / 2], [c[0] - w / 2, c[1] + hg / 2]];
  if (!this.free(box)) return;
  const e2 = up ? e : [e[0] + sg * land, e[1]];
  for (const l of this.leads) if (segPoly(l[0], l[1], box) || segSeg(p, e, l[0], l[1]) || segSeg(e, e2, l[0], l[1])) return;
  for (const b of this.labs) if (segPoly(p, e, b)) return;
  let cross = 0, soft = 0; const x0 = Math.min(p[0], e[0]), x1 = Math.max(p[0], e[0]), y0 = Math.min(p[1], e[1]), y1 = Math.max(p[1], e[1]);
  for (const q of this.obst) { if (q.b[0] > x1 || q.b[2] < x0 || q.b[1] > y1 || q.b[3] < y0 || inPoly(p, q.p)) continue; if (segPoly(p, e, q.p)) { if (q.s) cross++; else soft++; } }
  const std = ang !== undefined, a = std ? ang : Math.atan2(uy, ux) / D2R;
  if (!std) { const r = d / (h * 1.25); ri = 0; while (ri < LEAD_R.length - 1 && LEAD_R[ri + 1] <= r) ri++; if (ri < LEAD_R.length - 1) ri += clamp((r - LEAD_R[ri]) / (LEAD_R[ri + 1] - LEAD_R[ri]), 0, 1); }
  const outA = o.ctr ? Math.atan2(p[1] - o.ctr[1], p[0] - o.ctr[0]) / D2R : 90, dev = Math.abs(((a - outA) % 360 + 540) % 360 - 180), m = 0.6 * h;
  out.push({ cost: ri * 1.1 + (ri > 5 ? (ri - 5) * (ri - 5) * 0.3 : 0) + dev / 75 + cross * 8 + Math.min(soft, 12) * 0.5 + (T.lines.length - 1) * 0.5 + (add || 0) + (std ? 0 : 0.5), ri, p, e, e2, c, box, up, sg, lines: T.lines, w, hg, h, ang: std ? ang : Math.round(a / 15) * 15,
    bb: [Math.min(c[0] - w / 2, p[0]) - m, Math.min(c[1] - hg / 2, p[1]) - m, Math.max(c[0] + w / 2, p[0]) + m, Math.max(c[1] + hg / 2, p[1]) + m] });      /* bb: the note with its leader, for a quick "these two are far apart" */
};
const noteText = (lines, h, F) => ({ lines, h, w: Math.max.apply(null, lines.map(s => F ? fmtW(s, h, !!F.b, F) : textW(s, h))) + h * 0.4, hg: (lines.length - 1) * h * 1.45 * (F && F.sp || 1) + h * 1.4 });      /* (stage 37, item 138: F, its format) */
/* the places at one leader length, in the usual directions */
Labeler.prototype.ring = function (p, T, o, ri, add, out) { const d = LEAD_R[ri] * T.h * 1.25; for (const a of o.angs) this.spot(p, [p[0] + Math.cos(a * D2R) * d, p[1] + Math.sin(a * D2R) * d], T, o, add, out, ri, a); };
/* the places close by on a fine grid, with a leader at any angle: what lets several notes of one small item stand in a tidy pile beside it */
Labeler.prototype.grid = function (p, T, o, add, out) { const h = T.h; for (const sx of [1, -1]) for (const kx of [1.4, 3, 5, 7.5]) for (let k = -10; k <= 10; k++) { const dx = sx * kx * h, dy = k * 0.725 * h; if (!k || Math.abs(dy) > Math.abs(dx) * 4.7) continue; this.spot(p, [p[0] + dx, p[1] + dy], T, o, add, out); } };
/* the places of one note that go into the choice: its few best ones, then the best one in every direction that is clear of those, so that a note whose
   best corner is wanted by its neighbours still has somewhere else to go. Every way of breaking its text into lines and every point its arrow may land on
   is tried; a smaller text size close by only. dense: also the fine grid close by. What is found is kept on the note (n.raw), so asking again costs little. */
Labeler.prototype.cands = function (n, h, o, K, dense) {
  const a = n.a, ka = this.k(a.key), HS = (o.hs && o.hs.length ? o.hs : [h]).map(q => q * ka), nMax = o.max || LEAD_R.length, F = this.fm(a.key), own = F && F.wr > 0 || /\n/.test(a.s || '');      /* (stage 37, item 138) own: the user's lines, as they are */
  if (!n.raw) {
    const vars = n.vars = [], seen = {}, out = n.raw = [];
    for (const wd of own ? [0] : [a.w || 18, 14, 28]) { const lines = own ? this.ln(a.key, a.lines || [a.s], false, F) : a.lines && wd === (a.w || 18) ? a.lines : wrap(a.s, wd), key = lines.join('|'); if (seen[key] || (!own && lines.length > 4 && wd !== (a.w || 18))) continue;      /* ((beta 7.57, CEF names) the user's own lines are never left out: a loop's name wrapped narrow had no place and the drawing stopped) */ seen[key] = 1; for (const p of [a.p].concat((a.alt || []).slice(0, 5))) vars.push({ p, T: noteText(lines, HS[0], F), main: p === a.p && !vars.length }); }
    for (let ri = 0; ri < nMax; ri++) {
      for (const v of vars) if (ri < 6 || v.T.lines === vars[0].T.lines) this.ring(v.p, v.T, o, ri, 0, out);
      if (ri < 3) for (let j = 1; j < HS.length; j++) this.ring(a.p, noteText(vars[0].T.lines, HS[j], F), o, ri, j * 0.9, out);      /* a smaller size is worth it only where it lets the note stand close */
      if (ri >= 2 && out.length >= K * 3) { const dirs = {}; for (const c of out) dirs[c.ang] = 1; if (Object.keys(dirs).length >= 9) break; }      /* enough places in enough directions */
    }
  }
  if (dense && !n.dense) { n.dense = 1; const done = []; for (const v of n.vars) { if (done.filter(q => q === v.p).length >= 2 || (v.p !== a.p && done.length >= 4)) continue; done.push(v.p); this.grid(v.p, v.T, o, 0, n.raw); } }
  const out = n.raw.slice().sort((x, y) => x.cost - y.cost), keep = [], far = (c, m) => !keep.some(q => Math.abs(q.c[0] - c.c[0]) + Math.abs(q.c[1] - c.c[1]) < m * c.h);
  for (const c of out) { if (keep.length >= 6) break; if (far(c, 0.8)) keep.push(c); }
  const dir = {}; for (const c of out) { const k = c.ang + '|' + (c.p === a.p ? 0 : 1); if (dir[k] || !far(c, 2.4)) continue; dir[k] = 1; keep.push(c); if (keep.length >= K) break; }
  for (const c of out) { if (keep.length >= K) break; if (far(c, dense ? 0.7 : 1.6)) keep.push(c); }
  return keep.sort((x, y) => x.cost - y.cost);
};
Labeler.prototype.callouts = function (list, h, o) {
  o = o || {}; if (o.quick) return [];      /* while an item is dragged on a slow device: the notes come back when the drag ends */
  if (o.lastX || !list.length) return this.calloutsOld(list, h, o);
  o = Object.assign({}, o, { angs: (o.ang || LEAD_ANG).concat([0, 180]) });
  const K = 22, B = 26, lim = this.lim, N = list.map(a => ({ a })); for (const n of N) n.C = this.cands(n, h, o, K);
  /* two leaders that run side by side read as one line: away from their arrowheads they keep half a text height apart */
  const beside = (a, b) => { const m = 0.55 * Math.min(a.h, b.h); for (const t of [0.35, 0.7, 1]) if (distSeg([a.p[0] + (a.e[0] - a.p[0]) * t, a.p[1] + (a.e[1] - a.p[1]) * t], b.p, b.e) < m || distSeg([b.p[0] + (b.e[0] - b.p[0]) * t, b.p[1] + (b.e[1] - b.p[1]) * t], a.p, a.e) < m) return true; return false; };
  const hit = (a, b) => !(a.bb[0] > b.bb[2] || a.bb[2] < b.bb[0] || a.bb[1] > b.bb[3] || a.bb[3] < b.bb[1]) && (polysHit(a.box, b.box) || segPoly(a.p, a.e, b.box) || segPoly(b.p, b.e, a.box) || segSeg(a.p, a.e, b.p, b.e) || segSeg(a.e, a.e2, b.p, b.e) || segSeg(a.p, a.e, b.e, b.e2) || segSeg(a.e, a.e2, b.e, b.e2) || beside(a, b));
  let id = 0; const memo = new Map(), clash = (a, b) => { const k = a.id < b.id ? a.id * 16384 + b.id : b.id * 16384 + a.id; let v = memo.get(k); if (v === undefined) { v = hit(a, b); memo.set(k, v); } return v; };
  const solve = () => {
    for (const n of N) for (const c of n.C) if (c.id === undefined) c.id = id++;
    const ord = N.slice().sort((x, y) => (y.pr || 0) - (x.pr || 0) || x.C.length - y.C.length || (y.C[0] ? y.C[0].cost : 0) - (x.C[0] ? x.C[0].cost : 0));      /* a note that came off badly last time first; then the note with the fewest places */
    let beam = [{ ch: [], cost: 0, bb: this.bb || null }];
    for (const n of ord) {
      const next = [];
      for (const st of beam) {
        for (const c of n.C) {
          if (st.ch.some(q => q && clash(q, c))) continue;
          let bb = st.bb; if (bb && lim) { const b = c.bb; bb = [Math.min(bb[0], c.c[0] - c.w / 2), Math.min(bb[1], c.c[1] - c.hg / 2), Math.max(bb[2], c.c[0] + c.w / 2), Math.max(bb[3], c.c[1] + c.hg / 2)]; if (bb[2] - bb[0] > lim[0] || bb[3] - bb[1] > lim[1]) continue; }
          next.push({ ch: st.ch.concat([c]), cost: st.cost + c.cost, bb });
        }
        next.push({ ch: st.ch.concat([null]), cost: st.cost + miss(n), bb: st.bb });
      }
      next.sort((x, y) => x.cost - y.cost); beam = next.slice(0, B);
    }
    const m = new Map(); ord.forEach((n, i) => m.set(n, beam[0].ch[i])); return better(m);
  };
  /* the choice is then gone over note by note: a note moves to a cheaper place of its own when that place is clear, or when the one note in its way
     has somewhere else to go and the two together come out cheaper. This is what swaps two notes that stand in each other's way. */
  const miss = n => n.a.st === 'P' ? 90 : 70, within = m => { if (!lim || !this.bb) return true; let b = this.bb; for (const c of m.values()) if (c) b = [Math.min(b[0], c.c[0] - c.w / 2), Math.min(b[1], c.c[1] - c.hg / 2), Math.max(b[2], c.c[0] + c.w / 2), Math.max(b[3], c.c[1] + c.hg / 2)]; return b[2] - b[0] <= lim[0] && b[3] - b[1] <= lim[1]; };
  const better = m => {
    for (let pass = 0, moved = true; moved && pass < 30; pass++) {
      moved = false;
      for (const n of N) {
        const cur = m.get(n), cc = cur ? cur.cost : miss(n);
        for (const c of n.C) {
          if (c.cost >= cc - 1e-6) break; if (c === cur) continue;
          const bl = N.filter(q => q !== n && m.get(q) && clash(m.get(q), c)); if (bl.length > 1) continue;
          if (!bl.length) { m.set(n, c); if (within(m)) { moved = true; break; } m.set(n, cur); continue; }
          const q = bl[0], qc = m.get(q), alt = q.C.find(k => k !== qc && !clash(k, c) && !N.some(r => r !== q && r !== n && m.get(r) && clash(m.get(r), k))) || null;
          if (cc - c.cost - ((alt ? alt.cost : miss(q)) - qc.cost) <= 1e-6) continue;
          m.set(n, c); m.set(q, alt); if (within(m)) { moved = true; break; } m.set(n, cur); m.set(q, qc);
        }
      }
    }
    let cost = 0; for (const n of N) { const c = m.get(n); cost += c ? c.cost : miss(n); } return { m, cost };
  };
  let best = solve();
  /* a note that got a long leader, or none: it and the notes round it are given the fine grid of places close by, it goes to the front of the queue,
     and the choice is made again; the best of the tries is kept */
  const d2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); let last = best;
  for (let round = 0; round < 2; round++) {
    const hard = N.filter(n => { const c = last.m.get(n); return !c || c.ri >= 5.5; }); if (!hard.length) break;
    for (const n of hard) n.pr = (n.pr || 0) + 1;
    for (const n of N) if (!n.dense && hard.some(g => d2(g.a.p, n.a.p) < 18 * h)) n.C = this.cands(n, h, o, 44, 1);
    last = solve(); if (last.cost < best.cost - 1e-6) best = last;
  }
  const fail = [];
  for (const n of N) { const b = best.m.get(n); if (b) this.commit(b, b.h, n.a.lay || (n.a.st === 'P' ? 'tp' : 'tx'), n.a.key); else fail.push(n.a); }
  let rest = fail.length ? this.calloutsOld(fail, h, o) : fail;
  if (rest.length && this.rect && !this.strict) { const r = this.rect; this.rect = null; try { rest = this.calloutsOld(rest, h, o); } finally { this.rect = r; } }      /* no place in the part of the drawing that is in view: one outside it */
  return rest;      /* a note that found no place among its best ones takes any free place there is, however far */
};
/* beta 4.2: a length beside its piece and parallel to it. Where the place right beside the piece is taken it moves to the nearest clear place, still
   parallel to the piece, and a thin leader ties it to the piece. It is never written over a line of the drawing or over another name. */
Labeler.prototype.along = function (lines, h, lay, a, b, key, ap, o) {
  h *= this.k(key); o = o || {}; const F = this.fm(key); lines = this.ln(key, lines, false, F); const z = txSize(lines, h, false, F), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, ang = readable(Math.atan2(dy, dx) / D2R), gap = o.gap || 0, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], C = [];
  for (let j = 0; j < (o.wide ? 26 : 11); j++) for (let i = (o.wide ? -15 : -7); i <= (o.wide ? 15 : 7); i++) for (const s of [1, -1]) { const u = i * z.w * 0.55, v = s * (gap + z.hg / 2 + j * h * 0.95), on = Math.abs(u) <= Math.max(0, l / 2 - z.w * 0.35) && j < 2; C.push({ u, v, on, d: Math.hypot(u, v) + (on ? 0 : 1.5 * h) }); }
  C.sort((p, q) => p.d - q.d);
  for (const k of C) {
    const c = [m[0] + ux * k.u - uy * k.v, m[1] + uy * k.u + ux * k.v], box = obb(c, z.w, z.hg, ang); if (!this.free(box)) continue;
    let e = null, f = null;
    if (!k.on) { const t = clamp(k.u / l + 0.5, 0.2, 0.8); f = [a[0] + dx * t, a[1] + dy * t]; e = edgeOut(c, f, box); if (this.leads.some(q => segSeg(f, e, q[0], q[1])) || this.labs.some(q => segPoly(f, e, q))) continue; }
    if (e && this.af && key && (this.af(key) || {}).na) e = null;      /* (beta 7.86) */
    this.write(lines, h, lay, c, ang, false, F); this.keep(key, box, c, ap || m, e ? { a: ang, tip: f } : { a: ang });
    if (e) { this.arrow(e, f, h * 0.7, lay); this.leads.push([f, e]); this.block(thick(f, e, 0.4 * h)); }
    return true;
  }
  return false;
};
/* places beside the line p-q, parallel to it: on the side `out` points to, or on either side */
/* beta 4.1: which drawn lines carry the length of each straight piece, and whether a cable leg already says that length there */
const dimRun = r => r && r.st === 'P' && (r.kind === 'trench' || r.kind === 'conduit' || r.kind === 'encase');
function legOnSeg(rg, a, b, s) { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); return rg.legs.some(l => l.f && l.plan >= 0.3 && f1(l.len) + 'm' === s && ((d(l.a, a) < 0.15 && d(l.b, b) < 0.15) || (d(l.a, b) < 0.15 && d(l.b, a) < 0.15))); }      /* the cable's own number serves there */
/* beta 4.2 (22:24): one length where a cable, a conduit and a trench lie together. The straight piece u-v of the run r is not given a length of its own when a
   cable whose length is written lies along it (over six tenths of it, within 0.3 m), and a piece of a trench also not when a proposed conduit lies along it. */
function lenDup(S, rg, r, u, v, t) {
  if (legOnSeg(rg, u, v, t)) return true; const L = Math.hypot(v[0] - u[0], v[1] - u[1]); if (L < 1e-6) return true;
  const ux = (v[0] - u[0]) / L, uy = (v[1] - u[1]) / L, al = p => (p[0] - u[0]) * ux + (p[1] - u[1]) * uy, of = p => Math.abs((p[1] - u[1]) * ux - (p[0] - u[0]) * uy);
  const cov = (a, b) => of(a) > 0.3 || of(b) > 0.3 ? 0 : Math.max(0, Math.min(L, Math.max(al(a), al(b))) - Math.max(0, Math.min(al(a), al(b))));
  let c = 0; for (const l of rg.legs) if (l.f && l.f !== 'ae' && !l.inside && l.plan >= 0.3) c += cov(l.a, l.b); if (c >= L * 0.6) return true;
  if (r && r.kind === 'trench') { let k = 0; for (const q of S.runs) if (q !== r && dimRun(q) && q.kind !== 'trench' && q.pts) for (let i = 0; i + 1 < q.pts.length; i++) k += cov(q.pts[i], q.pts[i + 1]); if (k >= L * 0.6) return true; }
  return false;
}
/* (stage 35, item 118) the owner: "some labels has duplicates and these duplicates cannot be selected". Cables that lie together (in one trench or conduit) had
   the same length written once for each cable, on the same piece: on the isometric one over another where there was no room (only the top one could be
   picked), on the top view beside each other. Now one: the first cable's length serves the others' (hiding or moving it is for that piece). seen: the pieces
   written so far ({ a, b, s }); a, b: the piece where it is drawn; s: its text. false: one with that text is written there already. */
function lenOnce(seen, a, b, s) { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); if (seen.some(q => q.s === s && ((d(q.a, a) < 0.15 && d(q.b, b) < 0.15) || (d(q.a, b) < 0.15 && d(q.b, a) < 0.15)))) return false; seen.push({ a, b, s }); return true; }
/* the key of the length of a cable piece: the leg's own key when the leg is one straight piece (as before), else with the number of the piece */
/* (beta 7.57, CEF names, E6) The owner's scan of 14 Dec: "CEF loop names and cable lengths keyed by point position ... the edit follows its loop; same for a UG
   length". A point of a cable has an id of its own (ptIds: the editor gives one to every point, and keeps it when the line is drawn again); the name of a
   loop, of its holder's bands and of a leg's length is kept in S.lab by it: 'loop.<id>', 'loopb.<id>', 'lenug.<id>' (the leg that starts at that point; '_1'
   its second piece), and a riser pipe's, a U-guard's by their pole ('riser.<id>', 'ugd.<id>'), an exit pipe in a base pad's by the pad ('padx.<id>'),
   each with its cable's key (cableKey). A point inserted or taken away does not move a name to another loop or leg. A plan's names of before (by a
   point's place: 'loop1', 'lenug3') are changed once when the plan is opened (labMigrate). Without ids (a plan not through the editor) a key is as before. */
function ptOf(R, f, q) { const P = R && R[f] && Array.isArray(R[f].pts) ? R[f].pts : [], p = q && q.i != null ? P[q.i] : null; if (p && typeof p.id === 'string' && p.id) nonEnum(q, 'pid', p.id); }
const legKey = l => l.f + (l.pid ? '.' + l.pid : String(l.i)) + (l.ck || '');
const loopKey = (lp, b) => 'loop' + (b ? 'b' : '') + (lp.pid ? '.' + lp.pid : String(lp.i)) + (lp.ck || '');
/* (beta 7.57, CEF names, catch-all) the other names that were kept by a place in a list: a gate's ('gateS0': the first gate of the bottom side), a run's length
   ('lenr<run>_2': its third piece) and a cabin's porthole ('port<cabin>_1'). A gate has an id of its own (ptIds), each point of a run too (r.pi, beside its
   points: runPids), and a porthole is an item of the cabin's inside: 'gate.<id>', 'lenr.<run>.<id of the point it starts at>', 'port.<cabin>.<porthole>'
   ('port.<cabin>': a cabin's one porthole when its inside has none drawn). A plan's names of before are moved once when it is opened (labMigrate). */
const gateKey = (sd, gi, q) => (q && q[2] ? 'gate.' + q[2] : 'gate' + sd + gi);
const lenrKey = (r, i) => (r && Array.isArray(r.pi) && typeof r.pi[i] === 'string' && r.pi[i] ? 'lenr.' + r.id + '.' + r.pi[i] : 'lenr' + (r && r.id) + '_' + i);
const portKey = (el, q, i, P) => (q && q.id ? 'port.' + el.id + '.' + q.id : P ? 'port' + el.id + '_' + i : 'port.' + el.id);
const riserKey = (v, i, w) => (w || 'riser') + (v && v.rec && v.rec.pole && v.rec.pole.id ? '.' + v.rec.pole.id + (v.ck || '') : String(i));
const padxKey = (x, i) => 'padx' + (x && x.pad ? '.' + x.pad + (x.ck || '') : String(i));
/** Gives every point of every cable of a plan (and of the insides of its cabins) an id of its own where it has none, or one another point has. Returns how many. */
function ptIds(S) {
  if (!S || typeof S !== 'object' || !S.route) return 0; let n = 0; const seen = new Set();
  for (const R of cables(S)) for (const f of ['ae', 'ug']) for (const p of (R && R[f] && Array.isArray(R[f].pts) ? R[f].pts : [])) if (p && typeof p === 'object') {
    if (typeof p.id !== 'string' || !/^[A-Za-z0-9_-]{1,24}$/.test(p.id) || seen.has(p.id)) { let id; do id = uid(); while (seen.has(id)); p.id = id; n++; }
    seen.add(p.id);
  }
  for (const g of Array.isArray(S.gates) ? S.gates : []) if (g && typeof g === 'object') {      /* ((beta 7.57, CEF names) a gate's, a door's) */
    if (typeof g.id !== 'string' || !/^[A-Za-z0-9_-]{1,24}$/.test(g.id) || seen.has(g.id)) { let id; do id = uid(); while (seen.has(id)); g.id = id; n++; }
    seen.add(g.id);
  }
  for (const r of Array.isArray(S.runs) ? S.runs : []) if (r && Array.isArray(r.pts)) n += runPids(r, seen);
  for (const e of S.els || []) if (e && e.t === 'cabin' && e.inside && typeof e.inside === 'object') n += ptIds(e.inside);
  return n;
}
/* (beta 7.57, CEF names) the ids of a run's points, r.pi beside r.pts (its points are [x, y]). Points added or taken away: each point found where a point was
   (as this page last saw the run) keeps that point's id, a new one gets one; the same number of points (one dragged, the run moved or turned): each keeps
   its own. Returns how many ids were given. */
const RUN_SEEN = typeof WeakMap === 'function' ? new WeakMap() : null;
function runPids(r, seen) {
  const P = r.pts, ok = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(v), was = RUN_SEEN && RUN_SEEN.get(r); let ids, n = 0;
  if (Array.isArray(r.pi) && r.pi.length === P.length) ids = r.pi.slice();
  else if (was && Array.isArray(r.pi) && was.ids.length === r.pi.length && was.ids.every((v, j) => v === r.pi[j])) {
    const used = new Set(); ids = P.map(p => { const j = was.pts.findIndex((q, k) => !used.has(k) && Math.abs(q[0] - p[0]) < 1e-6 && Math.abs(q[1] - p[1]) < 1e-6); if (j < 0) return null; used.add(j); return was.ids[j]; });
  } else ids = P.map((p, j) => (Array.isArray(r.pi) ? r.pi[j] : null));
  for (let j = 0; j < ids.length; j++) if (!ok(ids[j]) || seen.has(ids[j])) { let id; do id = uid(); while (seen.has(id)); ids[j] = id; n++; } else seen.add(ids[j]);
  for (const v of ids) seen.add(v);
  if (!Array.isArray(r.pi) || r.pi.length !== ids.length || r.pi.some((v, j) => v !== ids[j])) r.pi = ids;
  if (RUN_SEEN) RUN_SEEN.set(r, { pts: P.map(p => [+p[0], +p[1]]), ids: ids.slice() });
  return n;
}
/** The names of a plan kept by a point's place before beta 7.57 ('loop1', 'loopb1~c2', 'lenug3', 'lenug3_1', 'riser0', 'ugd0', 'padx0'), moved once to the
    keys of today (the points must have their ids: ptIds). One whose point, pole or pad is not there any more is left as it is (it did nothing). Returns how many moved. */
function labMigrate(S) {
  if (!S || typeof S !== 'object') return 0; const L = S.lab && typeof S.lab === 'object' ? S.lab : {};      /* ((beta 7.57, CEF names) a gate's, a run's, a porthole's: with no cable too) */
  const C = S.route ? cables(S) : [], byCk = sfx => C[Math.max(-1, C.findIndex((q, k) => cableKey(S, k) === (sfx || '')))]; let n = 0, rg = null;
  const mv = (k, to) => { if (!to || to === k) return; if (!(to in L)) L[to] = L[k]; delete L[k]; n++; };
  const geo = () => rg || (rg = S.route ? routeGeom(S) : { verts: [], padx: [] });
  for (const k of Object.keys(L)) {
    let m = /^(loopb?)(\d+)(~.*)?$/.exec(k); if (m) { const c = byCk(m[3]), p = c && c.ae && c.ae.pts[+m[2]]; if (p && p.id) mv(k, m[1] + '.' + p.id + (m[3] || '')); continue; }
    m = /^len(ae|ug)(\d+)(~.*?)?(_\d+)?$/.exec(k); if (m) { const c = byCk(m[3]), p = c && c[m[1]] && c[m[1]].pts[+m[2]]; if (p && p.id) mv(k, 'len' + m[1] + '.' + p.id + (m[3] || '') + (m[4] || '')); continue; }
    m = /^(riser|ugd)(\d+)$/.exec(k); if (m) { const v = geo().verts.filter(q => q.kind === 'riser' && q.z1 - q.g > 1.5)[+m[2]]; if (v) mv(k, riserKey(v, +m[2], m[1])); continue; }
    m = /^padx(\d+)$/.exec(k); if (m) { const x = geo().padx[+m[1]]; if (x) mv(k, padxKey(x, +m[1])); continue; }
    m = /^gate([SNEW])(\d+)$/.exec(k); if (m) { const q = sideSpans(S, m[1]).gates[+m[2]]; if (q && q[2]) mv(k, gateKey(m[1], +m[2], q)); continue; }      /* ((beta 7.57, CEF names) the n-th gate of that side, as it was drawn) */
    m = /^lenr(.+)_(\d+)$/.exec(k); if (m) { const r = (S.runs || []).find(q => q.id === m[1]); if (r && r.pts[+m[2] + 1]) mv(k, lenrKey(r, +m[2])); continue; }
    m = /^port(.+)_(\d+)$/.exec(k); if (m) { const e = (S.els || []).find(q => q.id === m[1] && q.t === 'cabin'); if (!e) continue; const P = e.inside && Array.isArray(e.inside.els) ? e.inside.els.filter(q => q.t === 'port') : null, q = cabinPorts(e)[+m[2]]; if (q) mv(k, portKey(e, q, +m[2], P && P.length ? P : null)); }
  }
  for (const e of S.els || []) if (e && e.t === 'cabin' && e.inside && typeof e.inside === 'object' && e.inside.lab) n += labMigrate(e.inside);      /* ((beta 7.57, CEF names) the inside of a cabin: its door, its runs) */
  return n;
}
function lenKeys(legs) { const n = {}, j = {}, out = new Map(); const kk = legKey; for (const l of legs) if (l.f) n[kk(l)] = (n[kk(l)] || 0) + 1; for (const l of legs) if (l.f) { const k = kk(l); j[k] = (j[k] || 0) + 1; out.set(l, 'len' + k + (n[k] > 1 ? '_' + (j[k] - 1) : '')); } return out; }
function besideSeg(p, q, out, gap, steps, ts) {
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, a = readable(Math.atan2(dy, dx) / D2R), nx = -dy / l, ny = dx / l, sides = out ? [nx * out[0] + ny * out[1] >= 0 ? 1 : -1] : [1, -1];
  const f = (w, h) => { const o = []; for (let j = 0; j < (steps || 3); j++) for (const t of ts || [0.5, 0.3, 0.7]) for (const s of sides) { const d = gap + h / 2 + j * h * 0.9; o.push({ p: [p[0] + dx * t + nx * s * d, p[1] + dy * t + ny * s * d], a }); } return o; };
  f.seg = [p, q]; f.gap = gap; f.ts = ts || null; return f;      /* (beta 4.2: the piece itself, for a length that has to move further out) */
}
/* places around a footprint seen from above: under it, over it, then at either end, text at angle a */
function topCands(P, a, gap) {
  const cs = Math.cos(a * D2R), sn = Math.sin(a * D2R); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  for (const p of P) { const u = p[0] * cs + p[1] * sn, v = -p[0] * sn + p[1] * cs; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const at = (u, v) => ({ p: [u * cs - v * sn, u * sn + v * cs], a }), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
  return (w, h) => { const o = []; for (let j = 0; j < 4; j++) { const d = gap + j * h * 0.8; o.push(at(um, v0 - d - h / 2), at(um, v1 + d + h / 2), at(u1 + d + w / 2, vm), at(u0 - d - w / 2, vm)); if (!j) o.push(at(u1 + d + w / 2, v0 + h / 2), at(u0 - d - w / 2, v1 - h / 2), at(u1 + d + w / 2, v1 - h / 2), at(u0 - d - w / 2, v0 + h / 2)); } return o; };
}

/* places for a name written on the item itself, parallel to it: along its longer side first, in the middle, then towards the edges */
function inCands(el) {
  return (w, hh) => {
    const o = [], r = el.rot || 0, opts = [[r, el.w, el.d], [r + 90, el.d, el.w]].sort((p, q) => q[1] - p[1]);
    for (const [ang, W, D] of opts) {
      if (w > W - 0.08 || hh > D - 0.06) continue;
      const a = readable(ang), dx = Math.cos(a * D2R), dy = Math.sin(a * D2R), sw = (W - w) / 2 - 0.03, sd = (D - hh) / 2 - 0.02;
      for (const t of [0, -0.8, 0.8]) for (const s of [0, 0.8, -0.8]) o.push({ p: [el.x + dx * s * sw - dy * t * sd, el.y + dy * s * sw + dx * t * sd], a });
    }
    return o;
  };
}
/* The top view. o.labels: write the names. Every label has a key: an item's own id, or 'ae', 'ug', 'note', 'loop0'... for what belongs to the fibers.
   A label the user dragged (S.lab[key].p) is put first and stays; the others find their own place: on the item, along it, beside it, or on a short leader. */
/* beta 4.1: a photo set on the drawing, with an arrow from it to what it shows. c: the middle of the picture, tip: where the arrow points,
   w: its width, all in the units of the view. The picture itself is laid in by the screen, the PDF and the DXF from the list `pics`. */
function picOn(LB, ph, i, c, tip, w, th, pics) {
  const ar = ph.w > 0 && ph.h > 0 ? ph.w / ph.h : 4 / 3, h = w / ar, G = LB.G, box = [[c[0] - w / 2, c[1] - h / 2], [c[0] + w / 2, c[1] - h / 2], [c[0] + w / 2, c[1] + h / 2], [c[0] - w / 2, c[1] + h / 2]];
  G.pl(box, 'ph', 1); { const tt = ph.title != null ? String(ph.title).trim() : 'PHOTO ' + (i + 1); if (tt) G.tx([c[0] - w / 2, c[1] + h / 2 + 0.4 * th], tt, th * 0.8, 'ph', 'l', 0, 1); }      /* beta 4.2: its title can be changed, or left blank */
  if (!inPoly(tip, box)) { const e = edgeOut(c, tip, box); LB.arrow(e, tip, th, 'ph'); LB.leads.push([tip, e]); LB.block(thick(tip, e, 0.5 * th)); }      /* (beta 4.2: no leader crosses the arrow of a picture) */
  LB.block(box); pics.push({ id: ph.id, n: i + 1, x: c[0] - w / 2, y: c[1] - h / 2, w, h, tip: [tip[0], tip[1]] });
}
const picW = (S, q) => num(q && q.w, 0) > 0 ? num(q.w, 0) : Math.max(S.site.L, S.site.W) * 0.3;
function buildTop(S, o) {
  o = o || {}; const G = new Gfx(), si = S.site, L = si.L, W = si.W, th = (o.th || clamp(Math.max(L, W) / 62, S.room ? 0.05 : 0.22, 1.5)) * txK(S);
  if (o.ctx) {                                            /* the inside of a cabin: what is outside it, light, and an arrow on the wall where a cable ladder or the cable arrives */
    for (const l of o.ctx.lines) G.pl([l.a, l.b], 'gh');
    for (const m of o.ctx.marks) { const k = wallOf(L, W, m.x, m.y), t = [-k.n[1], k.n[0]], q = 0.9 * th, tip = [m.x + k.n[0] * 0.13, m.y + k.n[1] * 0.13], bs = [tip[0] + k.n[0] * 1.7 * q, tip[1] + k.n[1] * 1.7 * q]; G.fl([tip, [bs[0] + t[0] * 0.75 * q, bs[1] + t[1] * 0.75 * q], [bs[0] - t[0] * 0.75 * q, bs[1] - t[1] * 0.75 * q]], 'gh'); }
  }
  if (o.inside && !S.room) for (const el of S.els) if (el.t === 'cabin' && !el.hid && el.inside && el.inside.site) {      /* the site: what is sketched inside each cabin, light */
    const I = el.inside, F = p => fromRoom(el, p);
    for (const q of I.els || []) if (q.t !== 'port' && q.t !== 'ac' && q.t !== 'rack' && q.t !== 'odf' && !rackHost(I, q)) G.pl(elPoly(q).map(F), 'gh', 1);      /* the porthole and the aircon units are drawn on the cabin itself */
    for (const r of I.runs || []) if (r.pts && r.pts.length > 1 && r.kind !== 'part' && r.kind !== 'ladder') { const hw = Math.max(0.05, num(r.w, (RUNS[r.kind] || RUNS.ladder).w)) / 2; if (r.kind === 'ladder') { const ST = ladPath(r); for (const sg of [-1, 1]) G.pl(ST.map(q => F([q.p[0] + q.n[0] * q.k * hw * sg, q.p[1] + q.n[1] * q.k * hw * sg])), 'gh'); } else for (const sg of [-1, 1]) G.pl(offsetPath(r.pts, hw * sg).map(F), 'gh'); }
  }
  const lab = !!o.labels, LB = new Labeler(G), jobs = [], h = th * 0.9, gap = 0.3 * th, tl = s => s === 'P' ? 'tp' : 'tx'; if (labKs(S)) LB.kf = key => labK(S, key); if (labHls(S)) LB.hf = key => labHl(S, key); if (labFmts(S)) LB.ff = key => labFmt(S, key); if (labArws(S)) LB.af = key => labArw(S, key, 'p');      /* (fix 47) (beta 7.41, item 113: its highlight) (stage 37, item 138: its format) */
  const R = [[0, 0], [L, 0], [L, W], [0, W]], ring = (c, r, n) => { const q = []; for (let i = 0; i < n; i++) q.push([c[0] + r * Math.cos(i * 2 * Math.PI / n), c[1] + r * Math.sin(i * 2 * Math.PI / n)]); return q; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], angOf = (a, b) => readable(Math.atan2(b[1] - a[1], b[0] - a[0]) / D2R);
  let swing = { S: 0, N: 0, E: 0, W: 0 };
  const BN = blockNames(S), gq = ++GSEQ, gk = k => (k || 'ITEM') + '|' + gq; G.grp = gk('SITE');      /* (19:25) the lot, the fence and the gates: one block */
  if (si.kind === 'unfenced') G.pl(R, 'lot', 1);
  else if (si.kind === 'rooftop') { G.pl(R, 'bl', 1); const t = 0.2; G.pl([[t, t], [L - t, t], [L - t, W - t], [t, W - t]], 'bl', 1); }
  else if (si.kind === 'room') {                         /* the walls of a cabin: the sketch is the inside of the room, the wall thickness lies outside it. The door swings in. */
    const t = 0.1; swing = { S: t, N: t, E: t, W: t };
    for (const sd of 'SENW') {
      const { g, spans, gates } = sideSpans(S, sd), pt = (q, off) => [g.a[0] + g.u[0] * q + g.n[0] * (off || 0), g.a[1] + g.u[1] * q + g.n[1] * (off || 0)];
      for (const [s0, s1] of spans) { G.pl([pt(s0), pt(s1)], 'bl'); G.pl([pt(s0 < 1e-6 ? -t : s0, t), pt(s1 > g.len - 1e-6 ? g.len + t : s1, t)], 'bl'); if (s0 > 1e-6) G.pl([pt(s0), pt(s0, t)], 'bl'); if (s1 < g.len - 1e-6) G.pl([pt(s1), pt(s1, t)], 'bl'); }
      gates.forEach(([g0, g1], gi) => {
        const w = g1 - g0, key = gateKey(sd, gi, gates[gi]), c = pt(g0), au = Math.atan2(g.u[1], g.u[0]) / D2R, an = Math.atan2(-g.n[1], -g.n[0]) / D2R, dd = ((an - au) % 360 + 360) % 360, tip = [c[0] - g.n[0] * w, c[1] - g.n[1] * w];
        if (dd <= 180) G.ar(c, w, au, au + dd, 'dt'); else G.ar(c, w, an, an + 360 - dd, 'dt'); G.pl([c, tip], 'bl');
        LB.block([pt(g0), pt(g1), pt(g1, -w), pt(g0, -w)]);
        jobs.push({ o: 6, key, opt: 1, lines: [labText(S, key, 'DOOR')], lay: 'tx', ap: pt((g0 + g1) / 2), a: angOf(pt(g0), pt(g1)), cands: besideSeg(pt(g0, t), pt(g1, t), g.n, gap, 2), st: 'E' });
      });
    }
  }
  else for (const sd of 'SENW') {
    const { g, spans, gates } = sideSpans(S, sd), pt = (t, off) => [g.a[0] + g.u[0] * t + g.n[0] * (off || 0), g.a[1] + g.u[1] * t + g.n[1] * (off || 0)], sp = Math.max(1, num(si.post, 3));
    for (const [s0, s1] of spans) {
      G.pl([pt(s0), pt(s1)], 'bl');
      const ps = [s0, s1]; for (let t = Math.ceil(s0 / sp + 1e-6) * sp; t < s1 - 1e-6; t += sp) ps.push(t);
      for (const t of ps) { if (si.fence === 'chb') G.pl(sqr(pt(t), 0.14, 0), 'bl', 1); else G.ci(pt(t), 0.09, 'bl'); }
    }
    gates.forEach(([g0, g1], gi) => {
      const w = g1 - g0, two = w > 1.6, r = two ? w / 2 : w, key = gateKey(sd, gi, gates[gi]); swing[sd] = Math.max(swing[sd], r);
      const hinge = (t, dir) => { const c = pt(t), au = Math.atan2(g.u[1] * dir, g.u[0] * dir) / D2R, an = Math.atan2(g.n[1], g.n[0]) / D2R, d = ((an - au) % 360 + 360) % 360; if (d <= 180) G.ar(c, r, au, au + d, 'bl'); else G.ar(c, r, an, an + 360 - d, 'bl'); G.pl([c, [c[0] + g.n[0] * r, c[1] + g.n[1] * r]], 'bl'); };
      hinge(g0, 1); if (two) hinge(g1, -1);
      LB.block([pt(g0), pt(g1), pt(g1, r), pt(g0, r)]);
      if (nameOn(S, 'gate')) jobs.push({ o: 2, key, lines: [labText(S, key, w > 1.6 ? 'GATE' : 'DOOR')], lay: 'tx', ap: pt((g0 + g1) / 2), a: angOf(pt(g0), pt(g1)), cands: besideSeg(pt(g0, r), pt(g1, r), g.n, gap, 3), st: 'E' });
    });
  }
  G.grp = null;
  for (let i = 0; i < 4; i++) LB.block(thick(R[i], R[(i + 1) % 4], si.kind === 'fenced' ? 0.5 : 0.25));
  const rg = routeGeom(S);
  for (const el of S.els) if (el.t === 'pad' && !hidEl(S, el)) { G.grp = gk(BN[el.id]); topEl(S, el, G, rg); }
  for (const el of S.els) if (el.t !== 'pad' && !hidEl(S, el)) { G.grp = gk(BN[el.id]); topEl(S, el, G, rg); }
  G.grp = null;
  for (const el of S.els) {
    if (hidEl(S, el)) continue;
    const T = TYPES[el.t], c = [el.x, el.y], P = elPoly(el), key = el.id, host = el.t === 'odf' ? hostOf(S, c, el) : el.t === 'runit' ? rackHost(S, el) : null, tri = r => [90, 210, 330].map(a => loc(el, r * Math.cos(a * D2R), r * Math.sin(a * D2R)));
    const cm = el.t === 'clo' ? cloMount(S, rg, el) : null, ang = T.rd || T.g === 'tower' ? 0 : readable(el.rot || 0);
    let fp = P, ins = null;
    if (el.t === 'pad' || el.t === 'hh') { for (let i = 0; i < P.length; i++) LB.block(thick(P[i], P[(i + 1) % P.length], 0.14), 0, key); if (el.t === 'hh') LB.block(P, 0, key + '#'); }
    else if (el.t === 'palm') { fp = ring(c, 3.3, 14); LB.block(fp, 1, key); }
    else if (el.t === 'guy') { LB.block(sqr(c, Math.max(el.w, 0.5), 0), 0, key); for (const q of tri(Math.max(1, num(el.ar, 8)))) { LB.block(sqr(q, 0.45, 0), 0, key); LB.block(thick(c, q, 0.2), 0, key); } fp = sqr(c, Math.max(el.w, 0.5), 0); }
    else if (el.t === 't3' || el.t === 't4') { const g2 = clamp(el.w / 9, 0.3, 0.5) + 0.1; fp = hull([].concat.apply([], P.map(q => sqr(q, g2, 0)))); LB.block(fp, 1, key); }
    else if (el.t === 'rtp') { fp = ring(c, 1.55, 10); LB.block(fp, 1, key); }
    else if (el.t === 'mono' || el.t === 'tad' || el.t === 'ezm' || el.t === 'epole' || el.t === 'rpole') { fp = sqr(c, Math.max(el.w / 2 + 0.3, 0.42), 0); LB.block(fp, 1, key); }
    else if (el.t === 'exit') { fp = sqr(c, 0.25, 0); LB.block(fp, 1, key); }
    else if (cm) { fp = sqr(cm.c, 0.4, 0); LB.block(fp, 1, key); }
    else if (host) { LB.block(P, 0, key); fp = elPoly(host); }
    else LB.block(P, 1, key);
    if (['pad', 'cabin', 'odc', 'gen', 'tank', 'box', 'cow', 'rack'].indexOf(el.t) >= 0) ins = inCands(el);
    if (el.t === 'cabin' && nameOn(S, 'port')) cabinPorts(el).forEach((q, i, PS) => { const k2 = portKey(el, q, i, PS.some(x => x.id) ? PS : null), hz = q.face === 'F' || q.face === 'B', pp = rectAt(q.at, hz ? 0.5 : 0.22, hz ? 0.22 : 0.5, el.rot); jobs.push({ o: 5, key: k2, opt: 1, lines: [labText(S, k2, 'PORTHOLE')], lay: tl(q.st), ap: q.at, a: 0, cands: topCands(pp, 0, gap), st: q.st }); });
    const s = elLabel(S, el), grp = nameGrp(el), tt = titleTower(S) === el;
    if (tt) { const b = polyBox(fp), cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; jobs.push({ o: 0, key: 'tid', bold: 1, hk: 1, lines: titleLines(S), lay: 'tx', ap: [cx, b[3]], a: 0, cands: (w, hh) => { const o = []; for (let j = 0; j < 4; j++) { const d = gap + j * hh * 0.6; o.push({ p: [cx, b[3] + d + hh / 2], a: 0 }, { p: [b[2] + d + w / 2, b[3] - hh / 2], a: 0 }, { p: [b[0] - d - w / 2, b[3] - hh / 2], a: 0 }, { p: [b[2] + d + w / 2, cy], a: 0 }, { p: [b[0] - d - w / 2, cy], a: 0 }, { p: [cx, b[1] - d - hh / 2], a: 0 }); } return o; }, st: 'E' }); }      /* the site name and ID: above the tower first, then beside it */
    if (pedOf(el)) { const r = rg.risers.find(q => q.pole === el), P = pedAt(el, r ? r.s || r.u : pipeSide(S, el)), pk = 'ped' + el.id, ps = pedOf(el); LB.block(P.poly, 1, pk); jobs.push({ o: 4, key: pk, lines: [labText(S, pk, pedName(ps))], lay: tl(ps), ap: P.c, a: 0, cands: topCands(P.poly, 0, gap), st: ps }); }      /* (fix 47) */
    if (el.st === 'E' && encOf(rg, el) === 'P') { const ek = 'enc' + el.id; jobs.push({ o: 4, key: ek, lines: wrap(labText(S, ek, encName), 16), lay: 'tp', ap: c, a: 0, cands: topCands(sqr(c, Math.max(STD.encW, el.w + 0.16) / 2, 0), 0, gap), st: 'P' }); }      /* (beta 7.16, CEF drawing) an existing pole's new encasement says so */
    if ((!grp || nameOn(S, grp)) && !(tt && !el.name && !nameOn(S, 'th'))) jobs.push({ o: 1, key, own: key, call: host ? 1 : 0, opt: el.t === 'runit' && host ? 1 : 0, area: polyBoxArea(fp), fp, lines: s.length > 18 ? wrap(s, 16) : [s], lay: tl(el.st), ap: cm ? cm.c : c, a: ang, ins, cands: topCands(fp, ang, gap), st: el.st });
  }
  if (!S.room) for (const el of S.els) if (el.t === 'cabin' && !el.hid) {             /* inside a cabin: its racks and the ODF, dashed, and the cable from the porthole to the ODF */
    const C = cabinInside(S, el); if (!C) continue; const cp = elPoly(el);
    for (const q of C.walls) for (const sd of q.sides) G.pl(sd, 'nd');      /* partition walls */
    for (const r of C.racks) { const lay = r.st === 'P' ? 'np' : 'nd'; if (r.two) { for (const q of r.feet.concat(r.posts)) G.pl(q, lay, 1); G.pl(r.bar, lay, 1); continue; } G.pl(r.poly, lay, 1); G.pl(r.front, lay); if (r.posts) for (const q of r.posts) G.pl(q, lay, 1); }      /* (fix 48) a 2-post rack: its feet, posts and top bar */
    for (const q of C.odfs) { const lay = q.st === 'P' ? 'np' : 'nd'; G.pl(q.poly, lay, 1); G.pl([q.poly[0], q.poly[2]], lay); G.pl([q.poly[1], q.poly[3]], lay); jobs.push({ o: 1, key: q.key, call: 1, lines: [labText(S, q.key, q.s)], lay: tl(q.st), ap: mid(q.poly[0], q.poly[2]), a: 0, cands: topCands(cp, 0, gap), st: q.st }); }
    for (const l of C.legs) if (Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]) > 0.02) G.pl([[l.a[0], l.a[1]], [l.b[0], l.b[1]]], 'fh');
    for (const q of C.lads) { const lay = q.st === 'P' ? 'np' : 'nd', d2 = p => [p[0], p[1]];      /* 2.45.1 / beta 6.9: its cable ladders: rails, rungs and the brackets on the wall */
      for (const k of q.top) G.pl(k.map(d2), lay);      /* (beta 7.2 / 2.45.3: one on the wall, a thin band along it with its clips) */
      if (nameOn(S, 'ladder')) { let bi = 0, bl = 0; for (let i = 0; i + 1 < q.line.length; i++) { const l = Math.hypot(q.line[i + 1][0] - q.line[i][0], q.line[i + 1][1] - q.line[i][1]); if (l > bl) { bl = l; bi = i; } } const a = q.line[bi], b = q.line[bi + 1] || a;
        jobs.push({ o: 3, key: q.key, call: 1, lines: [labText(S, q.key, q.s)].map(t => t.length > 26 ? wrap(t, 24) : [t])[0], lay: tl(q.st), ap: mid(a, b), a: 0, cands: topCands(cp, 0, gap), st: q.st }); } }
  }
  for (const k of ownConduit(rg)) { const lay = k.st === 'E' ? (k.open ? 'ex' : 'hd') : k.open ? 'pp' : 'hp'; for (const Q of outsidePits(S, [k.l.a, k.l.b])) for (const sg of [-1, 1]) G.pl(offsetPath(Q, 0.07 * sg), lay); }      /* the conduit the app takes under a buried piece of cable: its two edges round the cable. It ends at the wall of a hand hole or service box. */
  for (const r of S.runs) {
    G.grp = null; const K = RUNS[r.kind] || RUNS.ladder, lay = runLayer(r), P = r.pts; if (!P || P.length < 2 || r.hid) continue; G.grp = gk(BN[r.id]);
    const wd = Math.max(r.kind === 'conduit' ? 0.14 : 0.1, num(r.w, K.w)), A1 = offsetPath(P, wd / 2), A2 = offsetPath(P, -wd / 2); let best = 0, bi = 0;
    if (r.kind === 'ladder') {                           /* rails and rungs follow the bends */
      if (isWallLad(r)) for (const k of ladShape(S, r, 0).top) G.pl(k, lay);      /* beta 7.2 / 2.45.3: on the wall, a thin band along it with its clips */
      else { const ST = ladPath(r), Wk = ladWalk(ST, wd / 2), nr = Math.max(1, Math.round(Wk.tot / 0.5));
      for (const sg of [-1, 1]) G.pl(ST.map(q => [q.p[0] + q.n[0] * q.k * wd / 2 * sg, q.p[1] + q.n[1] * q.k * wd / 2 * sg]), lay);
      for (let k = 0; k <= nr; k++) { const q = Wk.at(k * Wk.tot / nr); G.pl([[q.p[0] + q.v[0], q.p[1] + q.v[1]], [q.p[0] - q.v[0], q.p[1] - q.v[1]]], lay); } }
    }
    else if (r.kind === 'trench' || r.kind === 'conduit' || r.kind === 'encase') for (const Q of outsidePits(S, P)) {      /* not inside a hand hole or service box: it stops at the wall */
      const B1 = offsetPath(Q, wd / 2), B2 = offsetPath(Q, -wd / 2); G.pl(B1, lay); G.pl(B2, lay);
      if (r.kind !== 'trench') { G.pl([B1[0], B2[0]], lay); G.pl([B1[B1.length - 1], B2[B2.length - 1]], lay); }
    }
    else { G.pl(A1, lay); G.pl(A2, lay); if (r.kind === 'part') { G.pl([A1[0], A2[0]], lay); G.pl([A1[A1.length - 1], A2[A2.length - 1]], lay); } }
    if (r.kind === 'encase') G.pl(P, 'dt');
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) continue; if (len > best) { best = len; bi = i; }
      const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = -uy * wd / 2, ny = ux * wd / 2; LB.block(thick(a, b, wd + 0.12), 0, r.id);
      if (r.kind === 'trench' && !flatOn(S)) { const pits = S.els.filter(e => e.t === 'hh' || e.t === 'sbox').map(elPoly); sandDots([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny], q => { if (!pits.some(k => inPoly(q, k))) G.ci(q, SAND_R, 'dt'); }); }
    }
    if (lab && dimRun(r) && nameOn(S, 'dim')) for (let i = 0; i + 1 < P.length; i++) { const u = P[i], v = P[i + 1], len = Math.hypot(v[0] - u[0], v[1] - u[1]), t = f1(len) + 'm'; if (len < 0.3 || lenDup(S, rg, r, u, v, t)) continue;
      jobs.push({ o: 5, key: lenrKey(r, i), opt: len < 1 ? 1 : 0, lines: [t], lay: 'ln', ap: mid(u, v), a: angOf(u, v), cands: besideSeg(u, v, null, wd / 2 + gap * 0.6, 2), st: 'P' }); }
    const a = P[bi], b = P[bi + 1], s = runName(S, r);
    if (s && (r.kind !== 'ladder' || nameOn(S, 'ladder'))) jobs.push({ o: 3, key: r.id, lines: s.length > 26 ? wrap(s, 24) : [s], lay: tl(r.st), ap: mid(a, b), a: angOf(a, b), cands: besideSeg(a, b, null, wd / 2 + gap, 4), st: r.st });
  }
  G.grp = null;
  /* the two fibers */
  const grp = {}, long = {};
  for (const l of rg.legs) {
    G.grp = gk((l.f === 'ae' ? 'FOC_AE' : 'FOC_UG') + (l.cn ? '_' + (l.cn + 1) : '')); G.pl([l.a, l.b], l.inside || l.cab ? 'fh' : LEG[l.type].lay);      /* (2.45.1 / beta 6.9: inside a cabin, as what else is inside it) */ G.grp = null; LB.block(thick(l.a, l.b, 0.6 * th));
    const k = legKey(l), q = grp[k] || (grp[k] = { len: 0, best: l }); q.len += r1w(l.len);      /* beta 6.6 */ if (l.plan > q.best.plan) q.best = l;
    const lk = l.f + (l.ck || ''); if (!long[lk] || l.plan > long[lk].plan) long[lk] = l;
  }
  if (lab && nameOn(S, 'dim')) { const LK = lenKeys(rg.legs), seen = []; for (const l of rg.legs) { if (!l.f || l.f === 'ae' || l.inside || l.plan < 0.3 || !lenOnce(seen, l.a, l.b, f1(l.len) + 'm')) continue;      /* beta 4.1: the length of each straight piece of a cable (beta 4.2: not on the aerial cable) */
    jobs.push({ o: 5, key: LK.get(l), opt: l.len >= 1 && l.plan >= 1 ? 0 : 1, lines: [f1(l.len) + 'm'], lay: 'ln', ap: mid(l.a, l.b), a: angOf(l.a, l.b), cands: besideSeg(l.a, l.b, null, gap, 2), st: 'P' }); } }
  else if (lab) { const seen = []; for (const k in grp) { const q = grp[k], s = f1(q.len) + 'm', l = q.best; if (l.f !== 'ae' && l.plan > textW(s, h) * 0.9 && lenOnce(seen, l.a, l.b, s)) jobs.push({ o: 5, key: 'len' + k, opt: 1, lines: [s], lay: 'ln', ap: mid(l.a, l.b), a: angOf(l.a, l.b), cands: besideSeg(l.a, l.b, null, gap, 2), st: 'P' }); } }
  for (const f of ['ae', 'ug']) for (const lk in long) { const l = long[lk]; if (l.f !== f) continue;      /* (14 Nov) the name of each fiber of each cable */
    jobs.push({ o: 6, key: lk, lines: [labText(S, lk, o.short ? 'FOC ' + f.toUpperCase() + (rg.parts.filter(p => p.sum.total > 0.05).length > 1 ? ' ' + ((l.cn || 0) + 1) : '') : focName(S, rg, f, l.cn))], lay: 'tp', ap: [l.a[0] + (l.b[0] - l.a[0]) * 0.35, l.a[1] + (l.b[1] - l.a[1]) * 0.35], a: angOf(l.a, l.b), cands: besideSeg(l.a, l.b, null, gap, 3, [0.35, 0.65, 0.5]), st: 'P' }); }
  for (const l0 of rg.legs.filter(l => l.f === 'ae' && l.i === 0)) {                                             /* an AE cable carries on outside: an arrow at its first point, and the note that says where to */
    const dl = l0.plan || 1, u = [(l0.a[0] - l0.b[0]) / dl, (l0.a[1] - l0.b[1]) / dl], s = 1.3 * th, nk = 'note' + (l0.ck || ''), note = labText(S, nk, String((cables(S)[l0.cn || 0] || {}).note || '').trim().toUpperCase());
    G.fl([[l0.a[0] + u[0] * s, l0.a[1] + u[1] * s], [l0.a[0] - u[1] * s * 0.36, l0.a[1] + u[0] * s * 0.36], [l0.a[0] + u[1] * s * 0.36, l0.a[1] - u[0] * s * 0.36]], 'pp'); LB.block(thick(l0.a, [l0.a[0] + u[0] * s, l0.a[1] + u[1] * s], s));
    if (note) jobs.push({ o: 5, key: nk, lines: wrap(note, 30), lay: 'tp', ap: [l0.a[0] - u[0] * dl * 0.25, l0.a[1] - u[1] * dl * 0.25], a: angOf(l0.a, l0.b), cands: besideSeg(l0.a, l0.b, null, gap, 3, [0.25, 0.4, 0.55]), st: 'P' });
  }
  rg.exits.forEach((x, i) => {
    if (x.el) return; const lay = x.st === 'P' ? 'pp' : 'ex', key = 'exit' + i, fp = sqr(x.at, 0.25, 0), hc = [x.at[0] + x.u[0] * 0.025, x.at[1] + x.u[1] * 0.025]; G.pl(rectAt(hc, STD.exitW, STD.exitW, Math.atan2(x.u[1], x.u[0]) / D2R), lay, 1); G.ci(hc, STD.sleeve / 2, lay); for (const k of [0, 1]) G.ci([x.at[0] + x.u[0] * k * 0.05, x.at[1] + x.u[1] * k * 0.05], 0.025, lay); LB.block(fp, 1, key);
    jobs.push({ o: 4, key, lines: [labText(S, key, x.st === 'P' ? 'PROPOSED RISER PIPE' : 'EXIT CONDUIT')], lay: tl(x.st), ap: x.at, a: 0, cands: topCands(fp, 0, gap), st: x.st });
  });
  rg.padx.forEach((x, i) => {      /* (14 Nov 17:00) the exit pipe built into a base pad: the pipe the cable comes up in, and the spare with its blank duct plug */
    const lay = x.st === 'P' ? 'pp' : 'ex', key = padxKey(x, i), r = STD.hdpe / 2 + 0.012, sp = [x.at[0] + x.u[0] * STD.hdpe, x.at[1] + x.u[1] * STD.hdpe], fp = sqr(x.at, 0.2, 0);
    G.ci(x.at, r, lay); if (x.n > 1) { G.ci(sp, r, lay); G.pl([[sp[0] - r * 0.7, sp[1]], [sp[0] + r * 0.7, sp[1]]], lay); }
    LB.block(fp, 1, key); jobs.push({ o: 4, key, lines: [labText(S, key, padxName(x))], lay: tl(x.st), ap: x.at, a: 0, cands: topCands(fp, 0, gap), st: x.st });
  });
  for (const j of rg.joins) if (j.auto) { const fp = sqr(j.c, 0.3, 0), ck = 'clo' + (j.ck || ''); G.ci(j.c, STD.cloR * 1.12, 'pp'); G.ci(j.c, STD.cloR * 0.5, 'pp'); LB.block(fp, 1, ck); jobs.push({ o: 4, key: ck, lines: [labText(S, ck, autoCloName(S, j))], lay: 'tp', ap: j.c, a: 0, cands: topCands(fp, 0, gap), st: 'P' }); }
  G.grp = gk('FOC_UG');
  for (const v of rg.verts) if (v.kind !== 'exit' && !v.hop && !v.inside) G.ci(v.at, S.room ? 0.05 : v.kind === 'riser' ? GIR : 0.2, 'pp');
  if (!S.room) for (const id in rg.ports) { const g = rg.ports[id].p, r = 0.055, k = r * 0.7; G.ci([g[0], g[1]], r, 'pp'); G.pl([[g[0] - k, g[1] - k], [g[0] + k, g[1] + k]], 'pp'); G.pl([[g[0] - k, g[1] + k], [g[0] + k, g[1] - k]], 'pp'); }      /* (19:25) where the cable goes into the cabinet */
  G.grp = null;      /* a riser: the pipe on the pole */
  /* (beta 7.3 / 2.45.5, the owner: "Loop and holder should not appear on the top view, only on the isometric": the loop at a closure is not drawn here) */
  if (o.dims) {
    const dS = swing.S + 2.2 * th, dW = swing.W + 2.2 * th, tk = 0.4 * th;
    G.pl([[0, -dS], [L, -dS]], 'dm'); G.pl([[0, -0.4 * th], [0, -dS - tk]], 'dm'); G.pl([[L, -0.4 * th], [L, -dS - tk]], 'dm');
    G.pl([[-tk, -dS - tk], [tk, -dS + tk]], 'dm'); G.pl([[L - tk, -dS - tk], [L + tk, -dS + tk]], 'dm'); rk('dim:L', () => G.tx([L / 2, -dS + 0.45 * th], f1(L) + ' m', th, 'dm', 'c'));      /* ((beta 7.57, E5) the site's length: its role) */
    G.pl([[-dW, 0], [-dW, W]], 'dm'); G.pl([[-0.4 * th, 0], [-dW - tk, 0]], 'dm'); G.pl([[-0.4 * th, W], [-dW - tk, W]], 'dm');
    G.pl([[-dW - tk, -tk], [-dW + tk, tk]], 'dm'); G.pl([[-dW - tk, W - tk], [-dW + tk, W + tk]], 'dm'); rk('dim:W', () => G.tx([-dW - 0.45 * th, W / 2], f1(W) + ' m', th, 'dm', 'c', 90));
    LB.block(thick([-tk, -dS + 0.6 * th], [L + tk, -dS + 0.6 * th], 2.4 * th)); LB.block(thick([-dW - 0.6 * th, -tk], [-dW - 0.6 * th, W + tk], 2.4 * th));
    LB.block(thick([0, 0], [0, -dS - tk], 0.2)); LB.block(thick([L, 0], [L, -dS - tk], 0.2)); LB.block(thick([0, 0], [-dW - tk, 0], 0.2)); LB.block(thick([0, W], [-dW - tk, W], 0.2));
  }
  if (o.north && !S.room) { const b = [L + 3 * th + swing.E, W - 1.5 * th], n = [-Math.sin(num(si.bearing, 0) * D2R), Math.cos(num(si.bearing, 0) * D2R)], r = o.cut; if (r) { const q = nSpot(G.p, b, r, 4.6 * th, [n[0] * 2.2 * th, n[1] * 2.2 * th], 2.5 * th); b[0] = q[0]; b[1] = q[1]; }      /* (beta 7.40, past Fill) the north arrow stays on the sheet, clear of the drawing */
    northArrow(G, b, n, th); LB.block(obb([b[0] + n[0] * 2.2 * th, b[1] + n[1] * 2.2 * th], 5 * th, 5 * th, 0)); }
  if (o.photos) S.photos.forEach((ph, i) => {
    if (!ph.placed || ph.pin === false) return; const c = [ph.x, ph.y], r = 0.95 * th;      /* (beta 4.2: its number on the plan can be hidden) */ G.ci(c, r, 'ph'); G.tx([c[0], c[1] - 0.36 * th], String(i + 1), th * 0.75, 'ph', 'c', 0, 1);
    for (const s of [-22, 22]) { const a = (num(ph.dir, 0) + s) * D2R; G.pl([[c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r], [c[0] + Math.sin(a) * 3 * r, c[1] + Math.cos(a) * 3 * r]], 'ph'); }
    const d = num(ph.dir, 0) * D2R; LB.block(sqr(c, r, 0)); LB.block(thick(c, [c[0] + Math.sin(d) * 3 * r, c[1] + Math.cos(d) * 3 * r], 2.4 * r));
  });
  const pics = []; if (o.photos && o.pics !== false) S.photos.forEach((ph, i) => { const q = ph.ct; if (!q || !isFinite(q.x) || !isFinite(q.y)) return; picOn(LB, ph, i, [num(q.x, 0), num(q.y, 0)], [num(q.tx, 0), num(q.ty, 0)], picW(S, q), th, pics); });      /* beta 4.1 */
  let far = 0, skipped = 0;
  if (lab) {
    const F = [], late = [], ctr = [L / 2, W / 2]; let lostLen = 0; LB.fit(primBox(G.p), o.box, o.cut, 1);      /* (beta 7.40, CEF view size past Fill) o.cut: the part on the sheet */ if (!o.tiny && !S.room) LB.ink(G.p, h);
    for (let i = jobs.length - 1; i >= 0; i--) if ((labRec(S, jobs[i].key) || {}).off) jobs.splice(i, 1);      /* beta 4.1: a name the user hid (15 Nov: first, so that one that was dragged is left out too) */
    if (LB.strict) for (let i = jobs.length - 1; i >= 0; i--) { const jb = jobs[i]; if (jb.key === 'tid') continue; const q = cutAp(jb.ap, o.cut, jb.cands && jb.cands.seg, jb.fp ? polyBox(jb.fp) : null); if (q) jb.ap = q; else jobs.splice(i, 1); }      /* (beta 7.40, CEF view size past Fill) the name of an item that is wholly cut off is left out */
    LB.base = new Map(jobs.filter(jb => jb.key && jb.ap).map(jb => [jb.key, jb.ap.slice()]));
    for (const jb of jobs) { const off = labOff(S, jb.key, 'p'); if (off && LB.fixed(jb.key, jb.lines, h * (jb.hk ? TITLE_K[0] : 1), jb.lay, [jb.ap[0] + off[0], jb.ap[1] + off[1]], jb.a || 0, jb.ap, jb.bold ? { bold: 1 } : null)) jb.done = 1; }      /* (past Fill: where it was put is cut off, it finds a place in view) */
    jobs.sort((p, q) => p.o - q.o || (p.area || 0) - (q.area || 0));
    /* A name goes on its item or beside it. When the size is automatic and there is no room, it is tried again smaller, down to what is still easy to read. Only then does it get a leader. */
    const HS = txHS(S, h);
    /* beta 4.2: the rules for the names. A length and the note of the aerial cable always lie along their line. The name of a proposed run or of a fiber stands
       level with a leader and an arrowhead. The name of an existing item is on its body, or level with a leader. (o.tiny, a phone-size drawing, keeps the old rules: there a name with a leader is often left out.) */
    const isLine = k => k === 'ae' || k === 'ug' || S.runs.some(r => r.id === k), isLen = jb => jb.lay === 'ln' || jb.key === 'note';
    const arrowOnly = jb => !o.tiny && !S.room && !isLen(jb) && jb.key !== 'tid' && !jb.hk && ((jb.st === 'P' && isLine(jb.key)) || (jb.st === 'E' && !!jb.ins));
    for (const jb of jobs) {
      if (jb.done) continue; let put = false; if (arrowOnly(jb)) jb.arrow = 1;
      if (jb.key === 'tid' && LB.strict) { tidIn(LB, jb.lines, (txAuto(S) ? TITLE_K : TITLE_K.slice(0, 1)).map(k => h * k), jb.ap, jb.cands); continue; }      /* (beta 7.40, past Fill) the site label always inside the part on the sheet */
      for (const hh of jb.hk ? (txAuto(S) ? TITLE_K : TITLE_K.slice(0, 1)).map(k => h * k) : HS) { if ((jb.ins && LB.place(jb.lines, hh, jb.lay, jb.ins, false, jb.key, jb.ap, jb.own)) || (!jb.call && !jb.arrow && jb.cands && LB.place(jb.lines, hh, jb.lay, jb.cands, !!jb.bold, jb.key, jb.ap))) { put = true; break; } }
      if (!put && !jb.opt && isLen(jb) && jb.cands && jb.cands.seg && !o.tiny) { for (const hh of HS) if (LB.along(jb.lines, hh, jb.lay, jb.cands.seg[0], jb.cands.seg[1], jb.key, jb.ap, { gap: jb.cands.gap })) { put = true; break; } if (!put && LB.along(jb.lines, HS[HS.length - 1], jb.lay, jb.cands.seg[0], jb.cands.seg[1], jb.key, jb.ap, { gap: jb.cands.gap, wide: 1 })) put = true; }      /* (19:25: further away before it is written beside its piece all the same) */      /* (beta 4.2: to the nearest clear place, still parallel; where there is none it is left out until the user zooms in, never written over other lines) */
      if (!put && !jb.opt && isLen(jb) && jb.cands) { const hh = HS[HS.length - 1], z = txSize(jb.lines, hh), c = jb.cands(z.w, z.hg)[0]; if (c) { LB.fixed(jb.key, jb.lines, hh, jb.lay, c.p, c.a, jb.ap); put = true; } }      /* no free place along its line: it is written there all the same, at the smallest size */
      if (!put && !jb.opt) late.push(jb);
    }
    /* what found no room on or beside its item gets a short leader to the nearest free place */
    /* o.short: a small screen. There a name that finds no room close to its item is left out until the user zooms in. */
    /* Before a leader: level text right beside the item, even where it crosses a line of the drawing. The lines under it are taken away so the name reads clearly. It keeps clear of other names and of the fibers. */
    const fibT = []; for (const q of G.p) if (q.k === 'pl' && (q.lay === 'ug' || q.lay === 'ae')) for (let i = 0; i + 1 < q.pts.length; i++) fibT.push(thick(q.pts[i], q.pts[i + 1], 0.3 * h));
    const wipe = [], late2 = [];
    for (const jb of late) { if (jb.arrow || (jb.lines.length === 1 && jb.lines[0].length > LONGNAME)) { late2.push(jb); continue; } let bx = null; if (jb.cands && o.tiny) for (const hh of HS) { bx = LB.placeLoose(jb.lines, hh, jb.lay, jb.cands, !!jb.bold, jb.key, jb.ap, fibT); if (bx) break; } if (bx) wipe.push(bx); else late2.push(jb); }
    if (wipe.length) { const keepL = { ug: 1, ae: 1, fh: 1, tx: 1, tp: 1 }, ex = [], rest = []; for (const q of G.p) { if (q.k === 'pl' && !keepL[q.lay] && wipe.some(w => { const b = polyBox(w), c = polyBox(q.pts); return !(c[2] < b[0] || c[0] > b[2] || c[3] < b[1] || c[1] > b[3]); })) { for (let i = 0; i + 1 < q.pts.length; i++) ex.push({ k: 'pl', pts: [q.pts[i], q.pts[i + 1]], lay: q.lay, close: false, g: q.g }); if (q.close && q.pts.length > 2) ex.push({ k: 'pl', pts: [q.pts[q.pts.length - 1], q.pts[0]], lay: q.lay, close: false, g: q.g }); } else rest.push(q); } G.p = rest.concat(clipOut(ex, wipe)); }
    const left = LB.callouts((L2 => LB.strict ? cutCalls(L2, o.cut) : L2)(late2.map(jb => ({ key: jb.key, p: jb.ap, alt: jb.arrow && jb.cands && jb.cands.seg ? [0.5, 0.25, 0.75].map(t => [jb.cands.seg[0][0] + (jb.cands.seg[1][0] - jb.cands.seg[0][0]) * t, jb.cands.seg[0][1] + (jb.cands.seg[1][1] - jb.cands.seg[0][1]) * t]) : jb.fp && jb.fp.length > 2 ? jb.fp.map((q, i) => { const n = jb.fp[(i + 1) % jb.fp.length]; return [jb.ap[0] + ((q[0] + n[0]) / 2 - jb.ap[0]) * 0.72, jb.ap[1] + ((q[1] + n[1]) / 2 - jb.ap[1]) * 0.72]; }).concat(jb.fp.slice(0, 1).map(q => [jb.ap[0] + (q[0] - jb.ap[0]) * 0.7, jb.ap[1] + (q[1] - jb.ap[1]) * 0.7])) : null, s: jb.lines.join(' '), lines: jb.lines.length === 1 && jb.lines[0].length > LONGNAME ? null : jb.lines, st: jb.st, lay: jb.lay, w: jb.lines.join(' ').length > LONGNAME ? 30 : 16 }))), h, { ctr, max: o.tiny ? 4 : 0, hs: HS, lastX: !!o.tiny, quick: !!o.quick });
    for (const a of left) F.push({ key: a.key, p: a.p, s: a.s, st: a.st });      /* (beta 4.2, 19:25: on a screen too every name shows: what found no place goes to the edge of the drawing) */      /* (beta 4.2: notes at the edge on a sheet only; on a screen the name waits until the user zooms in) */
    skipped += lostLen;
    far = F.length; if (far) { const lost = LB.strict ? far : addCallouts(G, F, primBox(G.p), th, LB); far -= lost; skipped += lost; }      /* (beta 7.40, past Fill: the notes at the edge would stand outside the part on the sheet: left out) */
  }
  return { prims: G.p, th, G, far, labs: LB.out, leads: LB.leads, skipped, pics };
}
function northArrow(G, base, n, th) {
  const at = G.p.length, len = 3.2 * th, d = Math.hypot(n[0], n[1]) || 1, ux = n[0] / d, uy = n[1] / d, tip = [base[0] + ux * len, base[1] + uy * len], s = 0.9 * th;
  G.pl([base, tip], 'tx'); G.fl([tip, [tip[0] - ux * s - uy * s * 0.38, tip[1] - uy * s + ux * s * 0.38], [tip[0] - ux * s + uy * s * 0.38, tip[1] - uy * s - ux * s * 0.38]], 'tx');
  rk('north', () => G.tx([tip[0] + ux * 0.9 * th, tip[1] + uy * 0.9 * th - 0.45 * th], 'N', th, 'tx', 'c', 0, 1));      /* ((beta 7.57, CEF sheet texts) the N of the north arrow: on a template with a north arrow of its own the arrow is the template's block, and an edit of the N has no place there: the export's note says so) */
  if (typeof TPL !== 'undefined' && TPL && TPL.sym && TPL.sym['CEF NORTH ARROW']) tplNorth(G, at, base, n, th);      /* (beta 7.15, CEF template kit) the template's own north arrow in its place */
}

/* ---------- drawn runs: outlines, what the fiber follows, what counts as new trench ---------- */
function offsetPath(P, d) {
  const n = P.length, out = [], un = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(n - 1, i + 1)], u1 = un(b[0] - a[0], b[1] - a[1]), u2 = un(c[0] - b[0], c[1] - b[1]); let nx, ny;
    if (i === 0) { nx = -u2[1]; ny = u2[0]; } else if (i === n - 1) { nx = -u1[1]; ny = u1[0]; }
    else { const mx = -u1[1] - u2[1], my = u1[0] + u2[0], ml = Math.hypot(mx, my); if (ml < 1e-6) { nx = -u1[1]; ny = u1[0]; } else { const k = 1 / Math.max(0.3, (mx * -u1[1] + my * u1[0]) / ml); nx = mx / ml * k; ny = my / ml * k; } }
    out.push([b[0] + nx * d, b[1] + ny * d]);
  }
  return out;
}
/* how far along segment p-q the piece a-b runs, if it lies on it */
function alongSeg(p, q, a, b) {
  const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); if (l < 0.05) return null;
  const off = t => Math.abs((t[0] - p[0]) * dy - (t[1] - p[1]) * dx) / l, at = t => ((t[0] - p[0]) * dx + (t[1] - p[1]) * dy) / l;
  if (off(a) > 0.15 || off(b) > 0.15) return null;
  const t0 = Math.max(0, Math.min(at(a), at(b))), t1 = Math.min(l, Math.max(at(a), at(b))); return t1 > t0 ? [t0, t1, l] : null;
}
function runUnder(S, a, b) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return null;
  for (const r of S.runs) if (r.kind !== 'part') for (let i = 0; i + 1 < r.pts.length; i++) { const v = alongSeg(r.pts[i], r.pts[i + 1], a, b); if (v && v[1] - v[0] >= 0.6 * L) return r; }
  return null;
}
/* proposed conduit, encasement or trench drawn where no new-conduit fiber leg already counts it */
function extraTrench(S, rg) {
  let sum = 0;
  for (const r of S.runs) {
    if (r.st !== 'P' || r.kind === 'ladder' || r.kind === 'part') continue;
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const p = r.pts[i], q = r.pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), iv = []; if (l < 0.05) continue;
      for (const g of rg.legs) if (g.type === 'ug') { const v = alongSeg(p, q, g.a, g.b); if (v) iv.push(v); }
      iv.sort((a, b) => a[0] - b[0]); let cov = 0, e = 0; for (const v of iv) if (v[1] > e) { cov += v[1] - Math.max(v[0], e); e = v[1]; }
      sum += l - cov;
    }
  }
  return sum;
}

/* ---------- freehand strokes: simplify, square up to the sketch axes, snap ---------- */
function rdpIdx(P, eps) {
  const keep = new Array(P.length).fill(0), st = [[0, P.length - 1]], out = []; keep[0] = keep[P.length - 1] = 1;
  while (st.length) { const ab = st.pop(), a = ab[0], b = ab[1]; let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const d = distSeg(P[i], P[a], P[b]); if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  for (let i = 0; i < P.length; i++) if (keep[i]) out.push(i);
  return out;
}
/* points and straight runs a new stroke may snap to */
function strokeHelpers(S, skip, own) {
  const pts = [], guides = [];
  for (const e of S.els) { if (['rpole', 'epole', 'odf', 'odc', 'hh', 'clo', 'sbox', 'enc', 'exit', 'port'].indexOf(e.t) >= 0) pts.push([e.x, e.y]); if (e.t === 'cabin' && !S.room) for (const q of cabinPorts(e)) pts.push([Math.round(q.at[0] * 100) / 100, Math.round(q.at[1] * 100) / 100]); }
  for (const R of cables(S)) for (const f of ['ae', 'ug']) for (const p of R[f].pts) if (!(skip === f && (!own || R === own))) pts.push([p.x, p.y]);      /* (14 Nov) the points of every cable; own: the cable that is being drawn */
  for (const r of S.runs) {
    if (r === skip || r.pts.length < 2) continue; pts.push(r.pts[0].slice(), r.pts[r.pts.length - 1].slice());
    for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1]; if (Math.abs(a[1] - b[1]) < 0.02) guides.push({ c: 'H', v: a[1], a: Math.min(a[0], b[0]), b: Math.max(a[0], b[0]) }); else if (Math.abs(a[0] - b[0]) < 0.02) guides.push({ c: 'V', v: a[0], a: Math.min(a[1], b[1]), b: Math.max(a[1], b[1]) }); }
  }
  return { pts, guides };
}
/* o: tol (how rough the hand may be, metres), align (false keeps free angles), start (fixed first point), pts and guides to snap to; free(p): a straight
   run whose middle p is there stays where it is drawn (beta 7.16, CEF drawing: the FOC drawn inside a cabin, which goes onto its ladder after) */
function tidyStroke(P, o) {
  o = o || {}; const tol = o.tol || 0.3, tolE = o.tolEnd || tol * 2, g1 = v => Math.round(v * 10) / 10;
  const near = q => { let best = null, bd = tolE; for (const a of o.pts || []) { const d = Math.hypot(a[0] - q[0], a[1] - q[1]); if (d < bd) { bd = d; best = a; } } return best; };
  if (P.length < 2) return P.map(p => [g1(p[0]), g1(p[1])]);
  const A0 = o.start || near(P[0]), A1 = near(P[P.length - 1]), idx = rdpIdx(P, tol), M = [];
  for (let k = 0; k + 1 < idx.length; k++) {
    const a = P[idx[k]], b = P[idx[k + 1]], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if (len < 1e-6) continue;
    const ang = Math.abs(Math.atan2(dy, dx)) / D2R, dev = Math.min(ang, 180 - ang), c = o.align === false ? 'F' : dev <= 20 ? 'H' : dev >= 70 ? 'V' : 'F';
    let sx = 0, sy = 0, n = 0; for (let i = idx[k]; i <= idx[k + 1]; i++) { sx += P[i][0]; sy += P[i][1]; n++; }
    const s = { c, a, b, len, v: c === 'H' ? sy / n : sx / n, lo: c === 'H' ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), hi: c === 'H' ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]) }, p = M[M.length - 1];
    if (p && c !== 'F' && p.c === c) { p.v = (p.v * p.len + s.v * s.len) / (p.len + s.len); p.len += s.len; p.b = b; p.lo = Math.min(p.lo, s.lo); p.hi = Math.max(p.hi, s.hi); } else M.push(s);
  }
  if (!M.length) return [[g1(P[0][0]), g1(P[0][1])]];
  for (const s of M) {                                   /* pull a straight run onto a drawn run or a point it passes */
    if (s.c === 'F' || (o.free && o.free(s.c === 'H' ? [(s.lo + s.hi) / 2, s.v] : [s.v, (s.lo + s.hi) / 2]))) continue; let hit = null;
    for (const g of o.guides || []) if (g.c === s.c && Math.abs(g.v - s.v) <= tol * 1.3 && Math.min(g.b, s.hi) - Math.max(g.a, s.lo) >= 0.4 * (s.hi - s.lo) && (hit == null || Math.abs(g.v - s.v) < Math.abs(hit - s.v))) hit = g.v;
    if (hit == null) for (const a of o.pts || []) { const al = s.c === 'H' ? a[0] : a[1], v = s.c === 'H' ? a[1] : a[0]; if (Math.abs(v - s.v) <= tol && al >= s.lo - tol && al <= s.hi + tol && (hit == null || Math.abs(v - s.v) < Math.abs(hit - s.v))) hit = v; }
    s.v = hit == null ? g1(s.v) : hit;
  }
  const F = M[0], Z = M[M.length - 1];
  if (A0) { if (F.c === 'H') F.v = A0[1]; else if (F.c === 'V') F.v = A0[0]; else F.a = A0; }
  if (A1) {
    if (M.length === 1 && Z.c !== 'F') { const off = Z.c === 'H' ? A1[1] - Z.v : A1[0] - Z.v; if (Math.abs(off) > 0.05) { if (A0) M.push({ c: Z.c === 'H' ? 'V' : 'H', v: Z.c === 'H' ? A1[0] : A1[1], a: A1, b: A1 }); else Z.v += off; } }
    else if (Z.c === 'H') Z.v = A1[1]; else if (Z.c === 'V') Z.v = A1[0]; else Z.b = A1;
  }
  const line = s => s.c === 'H' ? { p: [0, s.v], d: [1, 0] } : s.c === 'V' ? { p: [s.v, 0], d: [0, 1] } : { p: s.a, d: [s.b[0] - s.a[0], s.b[1] - s.a[1]] };
  const isect = (l1, l2) => { const den = l1.d[0] * l2.d[1] - l1.d[1] * l2.d[0]; if (Math.abs(den) < 1e-9) return null; const t = ((l2.p[0] - l1.p[0]) * l2.d[1] - (l2.p[1] - l1.p[1]) * l2.d[0]) / den; return [l1.p[0] + l1.d[0] * t, l1.p[1] + l1.d[1] * t]; };
  const projOn = (l, q) => { const dd = l.d[0] * l.d[0] + l.d[1] * l.d[1] || 1, t = ((q[0] - l.p[0]) * l.d[0] + (q[1] - l.p[1]) * l.d[1]) / dd; return [l.p[0] + l.d[0] * t, l.p[1] + l.d[1] * t]; };
  const Ln = M.map(line), V = [A0 ? [A0[0], A0[1]] : projOn(Ln[0], P[0])], out = [];
  for (let i = 0; i + 1 < Ln.length; i++) V.push(isect(Ln[i], Ln[i + 1]) || projOn(Ln[i], M[i].b));
  V.push(A1 ? [A1[0], A1[1]] : projOn(Ln[Ln.length - 1], P[P.length - 1]));
  V.forEach((p, i) => {
    let x = p[0], y = p[1]; const prev = M[i - 1], next = M[i];
    if (!((i === 0 && A0) || (i === V.length - 1 && A1))) { if (!((prev && prev.c === 'V') || (next && next.c === 'V'))) x = g1(x); if (!((prev && prev.c === 'H') || (next && next.c === 'H'))) y = g1(y); }
    x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100;
    const q = out[out.length - 1]; if (!q || Math.hypot(q[0] - x, q[1] - y) > 0.05) out.push([x, y]);
  });
  for (let i = out.length - 2; i > 0; i--) { const a = out[i - 1], b = out[i], c = out[i + 1]; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 0.02 * Math.hypot(c[0] - a[0], c[1] - a[1]) && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) > 0) out.splice(i, 1); }
  return out;
}
