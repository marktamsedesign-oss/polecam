/* G-eSAA · Splicing details: the engine (beta 7.33). Ported from the splicing demos (demo 7, approved); the [E…] marks in the code say which
   change each part is, and each has a model flag that turns it off (as before):
   [E1] part tags on the detailed drawing (fib:, spl:, port:), [E2] model.edits: the Drawing's edits (move, size, turn, colour, highlight, hide,
   text, draw order) on the single line diagram and the detailed drawing before they are placed on sheets, [E3] build(...).place, [E4]
   Splice.partOf / applyEdits / partBoxes for the page, [E5] model.spares, [E6] terminated fibers in the ODF / dummy NAP box, F / P on the single
   line (model.noTerm), [E7] each cable's fiber order on the detailed drawing (model.noLanes), [E8] a fiber that goes on in the same fiber of the
   same cable is no splice (model.noThru), [E10]-[E15] dummy NAP splicing, colours, TBF, text boxes, [E16] model.straight (model.noStraight),
   [E17] the xx-xx line only where a port is vacant (model.noVacRule), [E18] slimmer fiber lines (model.noSlim), [E19] a bypass site: two ODFs
   and patch cords (model.noBypass), [E20] lane labels (model.noLaneLabels), [E21] where each port goes (model.noPortDest), [E22] the compact
   detailed layout (model.noCompact), [E12] model.ctbf (model.noCtbf), [E23] the detailed drawing's words (model.noLabelWords), [E24] leaders to
   the cable ovals (model.noLeaders), [E25] POLE: / HANDHOLE: under an enclosure's title, from point.mount (model.noMount), [E26] where each
   port and fiber ends (model.noEndOf), [E27] a dummy NAP's pigtails (CAPACITY · ODF PORTS · SPLICES; one no fiber ends on: DUMMY NAP) (model.noPigtails), [E28] a long single line
   folds into rows (model.noFold), [E29] OTDR / OPM readings (model.readings) and the fiber termination plan: Splice.ftp(plan) and the 'ftp'
   sheet kind (not in the default set), [E30] ODF for FDU in the words, [E31] Splice.orient (model.noOrient), [E32] a point no cable reaches
   yet: NO CABLE YET (model.noLoose), [E33] a folded single line still too small split onto sheets (model.sldText, 1.5 mm by default;
   model.noSldSplit), and a bypass's FDU ID on each side (model.noBypIds), [E34] (Beta 7.34, item 60) a bypass's two FDUs on both drawings:
   each its FDU ID (and label), capacity, active and vacant ports, from point.odfs[i] { fdu, label, ports, active, status } (model.noBypInfo).
   [E35] (Beta 7.35, item 59) joins found at a closure as they are (model.found [{ at, a: { k, f: [] }, b: { k, f: [] } }]): existing, in use,
   no splice of this work; their fibers given to no leg, traced through (ports' far ends, ACTIVE → …), said AS FOUND (model.noFound).
   [E36] (Beta 7.35, item 62) the single line kept where it is on its sheet: edits.sld['@pin'] { s, px, py } places it as it was (its scale
   and place), so a cable or an element added moves nothing already there (the page keeps each symbol where it was); none: fitted as before.
   [E37] (Beta 7.35, item 63) on the single line a cable whose end's symbol was moved (or whose ends are set: edits['cab:<key>'].at
   { <point>: 'L' | 'R' | 'T' | 'B' }) ends in the middle of a side of each box, the side facing the other end unless set, several ends on one
   side spread along it, and runs square (no slanted line from a corner); its words go with it. Not moved and not set: as the plan draws it.
   [E38] (Beta 7.35's feedback, item 77) a cable's length in whole metres as the PMI writes it (1,045m; the model's length is the app's PMI
   figure: its spans as the plan writes them, with their allowance, and its loops); a new cable with none: LENGTH TBF; under it the OTDR
   distance of the connections it carries when a reading was given (OTDR 1,032 m).
   [E39] (item 75) on the detailed drawing the number of a fiber of this build that passes an existing closure uncut is red (SITE_NEW).
   [E40] (item 74) an ODF's or dummy NAP's terminations as the user set them (point.termMap [{ key: its cable end, f, port }]): its cables'
         fibers on those pigtails only (a cable not in it: none at a new one; at an existing one this work's new cables take the vacant ports
         left); point.hold / point.broken: reserve and broken ports, never given to this work, printed RESERVE / BROKEN; with a termMap the
         pigtails no fiber reaches print UNTERMINATED (the ODF's box, the FTP).
   [E41] (item 78, model space: "never re-layout") the detailed drawing kept where it is as the single line is ([E36]: edits.det['@pin'],
         one sheet, no grid). Sheets laid over the drawing: edits[view]['@sheets'] how many more, 'frm:<i>' each one's move (sheet mm) or
         hidden; each prints the drawing inside its frame on a sheet of its own (clipped to the drawing area; the first sheet too, when there
         are more). model.modelSpace (the page): the frames drawn over the drawing (parts frm:<i>, moved and hidden as the legend is) and no
         sheets for them; plan.mspace[view] { A, frames }. A drawing placed with parts outside every sheet warns.
   [E42] (item 79, "labels never overlap labels or elements") after the user's edits, a label (a point's words, its tag, a cable's words and
         length, the fibers at a closure; on the detailed drawing a box's or a cable's words) that meets other words, a symbol or a line is moved,
         never what it names, to the nearest place where it meets nothing (a cable's words along their cable first), with a thin leader to what
         it names when it went further than its height; the lower one moves (a length, a cable's words, fibers, a tag, a name), a label the
         user moved stays. On the single line a cable's words and length lie along the stretch of the cable they sit on. plan.auto[view]: each
         label's move (the page starts a hand move from there). model.noDeclutter: as before.
   [E43] (item 84, the owner: "compress the text details or labels as much as possible ... TBC, CAPACITY: 48, vacant: TBC") the drawings'
         words short: TBC for TO BE CONFIRMED, CAPACITY: 48 (no PORTS), Capacity: 72, NO SPLICES · PASS-THROUGH, BYPASS (PATCH CORDS). A label
         never reads upside down: one turned past upright (left to right, or bottom to top) is turned half round in its place; the fibers'
         words at a closure lie along their cable's stretch too; a point's words never over its own symbol.
   [E44] (items 83, 85, the owner: "a drawing canvas for SLD and detailed splicing where a Grid can be set to inform the user how many pages
         or sheet will it export to PDF") model space: each drawing (with its legend and CONNECTIONS box) lies on a canvas and the sheets are
         frames over it, each the sheet's drawing area (inside the border, above the title block); sheet k prints exactly what is inside
         frame k, clipped, with the border and the title block. Placed by hand (edits[view]['@pin']): frame 0 where the first sheet is, the
         frames '@sheets' adds at its right, each moved or hidden by 'frm:<k>'. Not yet: fitted (edits[view]['@fit'] [cols, rows], else
         readable: the fewest frames, in a grid, at which its smallest words print at the target size (the detailed drawing always; the single
         line when it is too small to read), the legend and the CONNECTIONS box at the foot of the grid; one frame: as before). No grid
         names on the sheets. model.modelSpace (the page): one sheet, no border or title block, the frames drawn on it (parts frm:<k>
         "Sheet k+1"); plan.mspace[view] { area, frames, fit, off: the legend's and the CONNECTIONS box's moves, n }.
   [E45] (item 82, the owner: "i only click the P13 but 2 fiber lit up") the detailed drawing's lanes of the rest and their passes through a
         closure or a dummy NAP carry their fibers (prim.lnf) and cables' keys (prim.lnc), so a traced fiber lights its own lane end to end.
   [E46] (stage 31, item 86, the owner: "the more the detailed splicing details destroys itself by re arranging the lines") the detailed
         drawing's boxes moved by hand (edits.det 'sym:<id>' dx, dy) are moved inside the layout, before the cables are routed: a cable's
         bundle follows its boxes (square runs, no line left loose or through another box); a bypass's ports are squares its patch cords
         and fibers meet on either side.
   [E47] (item 90, "Grid does not cover all splicing details on a canvas") model space kept where it is: frames not set by hand are laid
         again over everything drawn (the legend and the CONNECTIONS box inside the drawing area); frames set by hand stay, and what lies
         outside them is counted (plan.mspace[view].outside, plan.outside[view]), said quietly by the page.
   [E48] (stage 31, F7: "each addition moves other labels far") a label's candidate place kept from the last layout (edits[view]['@lh'],
         taken from plan.lblPick): tried first; only when it meets something now the free candidate nearest that spot.
   [E49] (F16: "the PDF has 5 blank detailed sheets") a grid laid by the app keeps only the frames that print something (a line where it
         runs inside the frame, words or a circle by their middle, the legend or the CONNECTIONS box); the frames are named Sheet 1, 2… in
         order, the same in the PDF, the A3 view and "PDF: n sheets".
   [E50] (stage 31, S3: three bypasses placed close together, a loop drawn by hand) on the detailed drawing a cable's square way that would
         still cross a box (another's, or its own bypass's other panel) is taken off it: a middle stretch moved to just past the box's edge
         (and a margin), else an extra pair of bends round it; a bypass's box counts its ODF names. [E42] on both drawings: a label with no
         free place near it has what it meets moved instead (a point's words before a cable's); else it goes further (a point's words
         anywhere inside the drawing as it is, under a leader; a cable's words, its length or its fibers' words beside their own cable,
         read across a stretch they found no place along); at the last it takes a place where it meets no words and no symbol. A label
         moves once; one moved by hand never.
   [E51] (stage 32, items 92, 93, Q6) on the detailed drawing a cable's bundle moved by hand is routed again where it was dropped (square, its
         ends on their boxes), a single-line cable moved by hand keeps its longest stretch where it was dropped; each cable's words have one
         arrow, drawn again after every move, from their nearest side to their own oval's edge; a moved bundle leaves its words where they are.
   [E52] (Q13) a cable on a way through a bypass says, in its words on the single line, the fibers the way carries (12F). model.noWayCount.
   [E53] (Q9) the detailed drawing's frames laid by the app: the edges between its sheets moved off the elements' boxes (a closure's first),
         within the room the frames have; a drawing fitted to them made a little smaller for that room (92 % at most). model.noEdgeDodge.
   [E54] (Q12) a legend or CONNECTIONS table taller than 45 % of the drawing area goes alone on the sheets after the single line's.
         model.noAlone.
   [E55] (Q10) each frame's sheet prints a match line along each edge it shares with another and MATCH LINE · SEE SHEET n. model.noMatch.
   [E56] (stage 33, item 98) a point's words in pieces, each a part of its own: its name, its record, each connection's line, a future
         cable's note; a cable's fibers' words at a point, a piece per connection (item 102). See "the parts" below.
   [E57] (stage 33, item 102) one line of fibers' words per cable end, only the fibers' numbers (F1-4, F5-8: no "→" there), each
         connection's range a run of its own on it.
   [E58] (stage 33, item 105) point.pnote { port: { site, siteId, project, date } ([E61]) | { m, rem } }: a reserve port's site and project, a broken port's break
         (meters) and remarks; on the detailed drawing a PORT NOTES list beside that ODF or dummy NAP, only where a port has details, ports
         alike in a row as one line (P13-16 RESERVED: SITE / PROJECT, P20 BROKEN AT 1,250 m: REMARKS): the part lbl:<id>:pn.
   [E59] (stage 34, item 106, the owner: "Moving labels affects or moves un selected labels") words the user placed by hand (moved, turned
         or sized) never push other words away: [E42] moves a label off what it meets, but not off those (they meet where the hand put them).
   [E60] (stage 34, item 107, the owner: "can you move the fiber assignments on the left or right side where it will be splice into?") on
         the single line, where a cable's ranges at a point go to different sides, each range is beside the line on the side of the cable it
         is spliced into there (left or right of an upright cable, over or under a level one), each its own words with no comma, never
         across the line.
   [E61] (stage 34, item 109, the owner: "for the Reserve ports: put Site Details and Reserve date") a reserve port's note is { site,
         siteId (its PLA ID), project, date (YYYY-MM-DD) } (an older one's proj read as its project): P13-16 RESERVED 2026-12-08: SAMPLE SITE
         (PLA-0000) / SAMPLE PROJECT; no date: RESERVED: …; a site's ID alone: (its ID) in its place.
   [E62] (stage 34, item 115, the owner: "remove this Exist. ODF, since it is understandable that using the legends this is a existing ODF")
         on the Access detailed drawing an ODF's box has no EXIST. ODF / PROP. ODF in it (the legend's NEW ODF and EXISTING ODF say it); a
         dummy NAP's keeps DUMMY NAP (its box is an ODF's box in the same colour); an existing dummy NAP has its own legend entry. The
         Broadband detailed drawing keeps PROP. ODF: there the ODF and the NAPs are the same black box and its legend has no ODF. With no
         title in it, an ODF's box keeps other words out itself (placer's keep): a cable's words went into its empty middle.
   [E63] (stage 35, item 116, the owner: "YES" to "should a reserved or broken port's details also go in the FTP?") the FTP's row of a reserve
         port carries its site, site ID, project and reserve date (rsite, rsiteId, rproject, rdate), a broken port's its break and remarks
         (bm, brem), and both as words (note); the FTP's table sheets have a NOTES column when a row has one. The PORT NOTES stay as they are.
   [E64] (stage 35, item 125, the owner: "add on the cable details inside the splicing the AE if aerial FOC and UG for the underground") a
         cable's placement (model cable meth: AE, UG or AE/UG; none: not known) after FOC in its words: the single line's EXISTING 72 FOC UG
         and 72C FOC AE, the detailed drawing's cable ID line (72E-0701 · AE, then 72C NEW · 120m: the drawing as wide as without, the
         ID's line being the shorter; not compact, 72C NEW AE), the FTP's cable (72E-0701 · 72C FOC AE; ctype, cmeth on its rows). Not known
         (a cable placed by hand with none set): the words as before. Words typed over a cable's words stay as typed (they replace them).
   [E65] (stage 35, the tester's check after [E64]: "det outside frames") the detailed drawing's frames laid by the app ([E53]): the edges
         between its sheets moved off its lines of words too, after the boxes (the words in a box go with it), as a line of words an edge
         runs through prints whole on one sheet, past that sheet's frame: first those that would reach past every sheet that prints (a sheet
         more where that is what they need), then the fewest sheets, then the fewest words cut. model.noWordDodge: the boxes only, as before.
   [E66] (stage 35, the same check: the detailed drawing twice as wide for 3 letters) the detailed drawing's spacing where no spacing tried
         clears every meeting of words and lines: the one with the fewest (the tighter of two as good), no longer the widest tried, which
         may have more. model.noFewest: the widest, as before.
   [E67] (stage 36, items 130 and 131: a site's CEF plan) a site's ODF from its CEF plan: its line as the CEF names it (point.odfAt, under
         the FDU ID); a cable's length given to 0.1 m (the CEF's UG cable) printed so (27.7m), whole metres otherwise as before.
   [E70] (stage 38, item 145, the owner: "mark broken / spare" on a closure's or a dummy NAP's fibers, several at once) cable.out: the fibers
         of that cable marked broken or spare at a closure on it (a range, "5, 25-36"): kept out of the work (as a reserve or broken
         port's fiber is, [E40]); a connection takes other fibers.
   [E71] (stage 39, item 152, the owner: "AE to UG same cable must be allow to be connected only without a closure") cable.parts: a cable
         that is partly aerial and partly underground (the app's RUNs connected with no closure where the cable goes down the riser):
         [{ m: 'AE' | 'UG', len }] in order along it; its length is printed per part (997m AE + 28m UG), its type AE/UG. A point where
         cables meet that are the same cable going from AE to UG (point.meetRiser) says so on its note.
   [E72] (stage 39, item 149, the owner: "added a LCP 1:4 ... it does insert on the cable but does not appear on the splicing details")
         point.nap = { kind, ratio, n, lcp }: a NAP or LCP box on the cable (a pole's own NAP 1x8 / 1x16 / LCP 1x4 / Double LCP, or
         a NAP pin on that pole) is its own element (a 'dnap' with nap set): no window of its own; its term is filled from the
         legs that end at it (its drop leg n-<id>, the next free fiber of the main after the work's other legs, one per splitter);
         napDark keeps that fiber unused past the box along the same cable (through closures), the rest passes. Drawn as [E74] says,
         named 'S1 IN' in the words and the CONNECTIONS table. Old projects with no NAP boxes draw as before.
   [E73] (stage 40, item 154, the owner: "on the NAP labels inside splicing, iwant to see only the NAP ID and the pole it is attached to") a
         NAP box's words on the drawings: its ID and POLE: <its pole>; its kind, splitters, inputs and outputs are on its page, the FTP and
         the CONNECTIONS.
   [E74] (stage 40, item 153, the owner: "just use the model block in the drawing same for the splicing single line diagram. and then photo3
         and photo4 as the example for NAP 1:8/1:16 and the 1:4 with the brokenline as the fibers connections") point.sym { w, h, lw, prims }:
         the NAP box the plan draws for that kind (the app's GeDxfTpl.napShape: its block's lines and fills, its words along the box or level,
         its lines' weight as Plan style says), drawn for the box and a dummy NAP on
         the single line diagram and the legend (one row per kind), in the PDF and DXF as lines; without it the plan's look (napLook). On
         the detailed drawing a box is drawn as the reference does: its ID, each splitter a black wedge with its ratio pointing back along
         the cable, its input fiber named at the point (F7), dots and thin lines joining it to its fibers, the cable's fibers dashed
         through it. An LCP whose outputs feed the NAP boxes after it (a 1:4 then 1:16): see [E75].
   [E75] (stage 40, item 153) an LCP feeds the NAP boxes after it on the cable (the page's choice, changed on the box's page): the link from
         the LCP to the box (nap and lcp set, its fibers the box's splitters) ends on the LCP's outputs, ports n + 1 on (n: its inputs),
         splitter by splitter, said 'S1 OUT 1' (napPorts) in the words, the FTP and the CONNECTIONS; its input ports stay 1..n.
   Draws the splicing of a project's fiber as A3 sheets, from its points, cables and links:
     Access OSP   · single line diagram: homing to homing, through closures and dummy NAPs (new red, existing blue)
                  · detailed: drawn like the ODN's: the homing ODF, every cable a bundle of fibers through its closures (splices inside),
                    the far ODF or dummy NAP (pole-mounted small cell)
     Broadband    · single line diagram: OLT ODF, feeder, mains, 6F drop cables, lines (LCP) and NAPs, with the counts
       (OLT/ODN)  · detailed: one drawing: the ODF, the feeder closure, each main up to its closure, then each 6F drop through its NAPs (1:4, 1:8)
   Fibers are given out by the engine: a link (leg) takes the lowest free run of fibers on each cable it uses, so a straight splice keeps its
   numbers (F1-6 to F1-6) and an existing cable gives its first vacant fibers (F13-18 when 1-12 are in use); `rules.tube = 'fresh'` keeps
   it out of any tube with a live fiber. A leg is tested end to end, spliced only (test later) or future (a second cable, xx-xx); the
   As-Plan draws planned connections, the As-Built the testing words. Splice.assign(model) gives the fibers without drawing.
   Every splice of the work is a red dot (layer SPLICE_NEW). A detailed drawing too big to read on one sheet becomes a key map and one sheet
   per grid cell (A-01, B-01 …), like a map book; see "the grid" below.
   Sheets are millimetres, y up, A3 landscape. Each sheet is a list of primitives: the writers make the SVG preview, the PDF and the DXF (R12). */
(function (root) {
  'use strict';

  /* ---------- fiber ranges ---------- */
  function parseRanges(s) {
    const out = new Set();
    String(s == null ? '' : s).toUpperCase().replace(/[FP]/g, '').replace(/\s*-\s*/g, '-').split(/[^0-9-]+/).forEach(part => {
      const m = /^(\d+)(?:-(\d+))?$/.exec(part); if (!m) return;
      let a = +m[1], b = m[2] ? +m[2] : a; if (b < a) { const t = a; a = b; b = t; }
      for (let i = Math.max(1, a); i <= b && i <= 9999; i++) out.add(i);
    });
    return [...out].sort((x, y) => x - y);
  }
  function runs(arr) { const a = [...new Set(arr)].sort((x, y) => x - y), r = []; for (let i = 0; i < a.length;) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; r.push([a[i], a[j]]); i = j + 1; } return r; }
  function fmtRanges(arr, pre) { pre = pre || ''; return runs(arr).map(([a, b]) => pre + (a === b ? a : a + '-' + b)).join(', '); }
  const seq = (a, n) => Array.from({ length: Math.max(0, n) }, (_, i) => a + i);
  const pad = (n, w) => String(n).padStart(w, '0');
  const holdOf = p => [].concat(p.hold || [], p.broken || []).map(Number).filter(q => q >= 1); /* [E40] the ports kept from this work */
  /* [E58] the PORT NOTES lines of a point's reserve and broken ports (hold, broken: its ports in each state) */
  function portNotes(pn, hold, broken) {
    if (!pn || typeof pn !== 'object') return [];
    const U = v => String(v == null ? '' : v).trim().toUpperCase(), M = v => { const t = String(v == null ? '' : v).trim(), n = +t; return t === '' ? '' : (isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) : U(t)) + ' m'; };
    const txt = q => { const d = pn[q]; if (!d || typeof d !== 'object') return '';
      /* ([E61] its site, the site's ID (PLA ID), its project and the date it was reserved: P13-16 RESERVED 2026-12-08: SITE (PLA-0000) / PROJECT) */
      if (hold.indexOf(q) >= 0) { const a = U(d.site), i = U(d.siteId), b = U(d.project != null && String(d.project).trim() !== '' ? d.project : d.proj), dt = /^\d{4}-\d{2}-\d{2}$/.test(String(d.date || '').trim()) ? String(d.date).trim() : '';
        const st = a && i ? a + ' (' + i + ')' : a || i, w = st && b ? st + ' / ' + b : st || (b ? 'PROJECT ' + b : '');
        return w || dt ? 'RESERVED' + (dt ? ' ' + dt : '') + (w ? ': ' + w : '') : ''; }
      if (broken.indexOf(q) >= 0) { const m = M(d.m), r = U(d.rem); return m || r ? 'BROKEN' + (m ? ' AT ' + m : '') + (r ? ': ' + r : '') : ''; }
      return ''; };
    const L = []; let run = null;
    Object.keys(pn).map(Number).filter(q => q >= 1).sort((a, b) => a - b).forEach(q => { const t = txt(q); if (!t) return;
      if (run && run.t === t && q === run.q[run.q.length - 1] + 1) run.q.push(q); else L.push(run = { t, q: [q] }); });
    return L.map(r => fmtRanges(r.q, 'P') + ' ' + r.t);
  }
  const lenTxt = m => { m = +m; if (!(m > 0)) return ''; const t = Math.round(m * 10) / 10, w = Math.floor(t); return String(w).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (t !== w ? '.' + Math.round((t - w) * 10) : '') + 'm'; }; /* [E38] whole metres, as the PMI writes them (1,045m); [E67] a length given to 0.1 m (a CEF plan's UG cable) as given (27.7m) */
  /* [E38] an OTDR reading as a distance in whole metres ('1.032 km', '1032 m', '1.25' km by default): 'OTDR 1,032 m', '' when none */
  const otdrTxt = v => { if (!v || typeof v !== 'string') return ''; const m = /^\s*([0-9]+(?:\.[0-9]+)?)\s*(km|m)?/i.exec(v); if (!m) return ''; const x = +m[1] * (/^m$/i.test(m[2] || 'km') ? 1 : 1000); return x > 0 ? 'OTDR ' + lenTxt(Math.round(x)).replace(/m$/, ' m') : ''; };

  /* ---------- colours (TIA-598 fiber and tube order) ---------- */
  const FIBER = [['BL', 'BLUE', '#1f5fd6', 5], ['OR', 'ORANGE', '#f28c28', 30], ['GR', 'GREEN', '#159947', 3], ['BR', 'BROWN', '#8b5a2b', 34], ['SL', 'SLATE', '#7a8691', 8], ['WH', 'WHITE', '#ffffff', 7],
    ['RD', 'RED', '#d71920', 1], ['BK', 'BLACK', '#1a1a1a', 250], ['YL', 'YELLOW', '#f2c500', 2], ['VL', 'VIOLET', '#7b3fbf', 200], ['RS', 'ROSE', '#f08fb0', 221], ['AQ', 'AQUA', '#19c3c9', 4]]
    .map(([ab, name, rgb, aci]) => ({ ab, name, rgb, aci }));
  function fiberColor(f, fpt) { fpt = fpt > 0 ? fpt : 12; const i = (f - 1) % fpt, t = Math.floor((f - 1) / fpt); return { fiber: FIBER[i % 12], tube: FIBER[t % 12], t: t + 1, i: i + 1 }; }

  /* layer: [DXF colour (ACI), screen and PDF colour, line weight mm, dashed] */
  const LAYERS = {
    FRAME: [7, '#111111', 0.5], TITLE: [7, '#111111', 0.25], TEXT: [7, '#111111', 0.2], NOTE: [8, '#6b6f76', 0.18],
    FOC_NEW: [1, '#d71920', 0.45, 1], FOC_EXIST: [5, '#1f5fd6', 0.45, 1], SITE_NEW: [1, '#d71920', 0.55], SITE_EXIST: [5, '#1f5fd6', 0.55],
    CLOSURE_NEW: [1, '#d71920', 0.25], CLOSURE_EXIST: [5, '#6f9bd8', 0.25], DNAP_NEW: [1, '#d71920', 0.4], DNAP_EXIST: [5, '#1f5fd6', 0.4],
    LENGTH: [3, '#3ddc5f', 0.1], FIBER: [7, '#111111', 0.13], FIBER_USED: [1, '#d71920', 0.18], SPLICE: [7, '#111111', 0.2], /* [E18] (demo 5) fibers slimmer: 0.2 / 0.32 before */
    SPLITTER: [7, '#111111', 0.28], NAP: [7, '#111111', 0.3], NAP_SYM: [3, '#16a34a', 0.3], CABLE: [4, '#0aa5c8', 0.45], CLOSURE_BOX: [4, '#0aa5c8', 0.25, 1],
    HILITE: [2, '#ffe100', 0.1], TABLE: [7, '#111111', 0.2], LEGEND: [7, '#111111', 0.2], GRID: [9, '#c9cdd3', 0.18, 1],
    FOC_FUTURE: [8, '#8a8f98', 0.3, 1], FIBER_RESERVED: [1, '#d71920', 0.18, 1], FIBER_ACTIVE: [7, '#111111', 0.15], /* [E6] (demo 3) a live fiber of other services; [E11] (demo 4, the owner: "black for active") */
    FIBER_SPARE: [5, '#1f5fd6', 0.12], FIBER_NEW: [1, '#d71920', 0.12], /* [E11] (demo 4, the owner: "blue if existing spare, red for proposed") */
    /* a splice made by this work (filled; hollow for a leg spliced only), and the match line of a grid sheet */
    SPLICE_NEW: [1, '#d71920', 0.12], MATCH: [7, '#3b4250', 0.35, 1],
    PATCH: [1, '#d71920', 0.3] /* [E19] (demo 6) a bypass's patch cords */
  };
  /* [E18] (demo 5, the owner: "make the fiber line a little slimmer so that the fiber number can be seen or fit beside it") the fiber layers'
     weights before (model.noSlim draws them so), and scaled with the drawing where it is placed smaller (the lanes' gap shrinks: so do the lines) */
  const LW_OLD = { FIBER: 0.2, FIBER_USED: 0.32, FIBER_RESERVED: 0.32, FIBER_ACTIVE: 0.25, FIBER_SPARE: 0.2, FIBER_NEW: 0.2, SPLICE_NEW: 0.2 };
  let slimOff = false;
  const layerRGB = l => (LAYERS[l] || LAYERS.TEXT)[1];

  /* ---------- text widths (Helvetica; h is the capital height, as in a DXF) ---------- */
  const HV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const HVB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  const CAP = 0.718; /* Helvetica's capital height, of the font size */
  /* (a sign outside ASCII as wide as the widest way an output draws it: the PDF and the DXF write → as ->, › as >; an accented letter
     as its letter, Ñ as N) */
  /* (beta 7.57, E12) the signs Windows-1252 has beyond Latin-1 and the byte the PDF writes for each (winAnsi). Their widths are left as they
     were (556, as any sign outside ASCII): a label's room on the drawings does not change */
  const CP1252 = { 0x20ac: 0x80, 0x201a: 0x82, 0x192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x2c6: 0x88, 0x2030: 0x89, 0x160: 0x8a, 0x2039: 0x8b, 0x152: 0x8c, 0x17d: 0x8e,
    0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x2dc: 0x98, 0x2122: 0x99, 0x161: 0x9a, 0x153: 0x9c, 0x17e: 0x9e, 0x178: 0x9f };
  const chW = (T, ch) => { const c = ch.charCodeAt(0); if (c >= 32 && c <= 126) return T[c - 32]; if (c === 0x2192) return T[13] + T[30]; if (c === 0x2194) return T[28] + T[13] + T[30]; if (c === 0x203a) return T[30];
    if (c >= 0xc0 && c <= 0x17f && ch.normalize) { const b = ch.normalize('NFD').charCodeAt(0); if (b >= 65 && b <= 122) return T[b - 32]; } return 556; };
  /* (stage 37, item 138, Edit text) a text's font (p.fnt), as the As-Plan's Text format prints one (dxfpdf.js famOf): '' Helvetica (Arial in CAD),
     'narrow' Helvetica at 0.82 of its width (Arial Narrow), 'times' Times (Times New Roman), 'courier' Courier (Courier New); their AFM widths (ASCII
     32-126, of 1000) and capitals' heights (h is the capitals' height, in every font). Italic is as wide as upright. */
  const TIMESW = [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444, 921,
    722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500, 333,
    444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541];
  const TIMESBW = [250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500, 930,
    722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500, 333,
    500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520];
  const COURW = new Array(95).fill(600), FONTS = ['', 'narrow', 'times', 'courier'];
  const capOf = f => f === 'times' ? 0.662 : f === 'courier' ? 0.571 : CAP;
  function textW(s, h, bold, fnt) { const T = fnt === 'times' ? (bold ? TIMESBW : TIMESW) : fnt === 'courier' ? COURW : bold ? HVB : HV; let w = 0; for (const ch of String(s)) w += chW(T, ch); return w / 1000 * h / capOf(fnt) * (fnt === 'narrow' ? 0.82 : 1); }
  /* a text primitive's width, in its own font */
  const txW = p => textW(p.s, p.h, p.bold, p.fnt);
  /* a label cut to a width, ending in ... */
  function fitTx(s, h, width, bold) { s = String(s); if (textW(s, h, bold) <= width) return s; let k = s.length - 1; while (k > 1 && textW(s.slice(0, k) + '...', h, bold) > width) k--; return s.slice(0, k) + '...'; }
  /* [E64] (stage 35, item 125) a cable's placement in its words: AE (aerial), UG (underground), AE/UG (both on its way); '' not known */
  const methW = v => { v = String(v || '').toUpperCase().replace(/\s+/g, ''); return v === 'AE' || v === 'UG' || v === 'AE/UG' ? v : v === 'UG/AE' ? 'AE/UG' : ''; };
  const focW = c => c.size + 'C FOC' + (c.meth ? ' ' + c.meth : '');
  function wrap(s, h, width, bold, fnt) {
    const words = String(s).split(' '), out = []; let cur = '';
    for (let w of words) {
      const t = cur ? cur + ' ' + w : w; if (cur && textW(t, h, bold, fnt) > width) { out.push(cur); cur = w; } else cur = t;
      /* a word wider than the cell: cut it */
      while (textW(cur, h, bold, fnt) > width && cur.length > 1) { let k = cur.length - 1; while (k > 1 && textW(cur.slice(0, k), h, bold, fnt) > width) k--; out.push(cur.slice(0, k)); cur = cur.slice(k); }
    }
    out.push(cur); return out;
  }

  /* ---------- the drawing: primitives ----------
     G.ref (optional): a tap target ('pt:<id>', 'cab:<key>', 'leg:<id>') carried by the primitives drawn while it is set; toSVG groups them.
     For the grid sheets: G.g, the lines of one label (txs sets it: they go on a sheet together); G.u, a unit (a closure, a NAP, an ODF:
     its shape and its texts), and a text's nm, the unit's name (shown again on a grid sheet that shows the unit but not its name) */
  let GID = 0;
  class Gfx {
    constructor() { this.p = []; this.ref = null; this.g = null; this.u = null; this.ow = null; this.pt = null; this.pc = null; this.opc = null; }
    /* (ow: whose a primitive is, 'n:<point>' or 'c:<cable>', and pt: a symbol and the words drawn in it, for the single line diagram's room check;
       pc: [E56] which piece of its owner's words it is, a part of its own; opc: (beta 7.57, E2) the piece's name before 7.57, where it was
       made from a place in a list, only so that work saved then is read: oldKeys) */
    put(o) { if (this.lnk && o.k === 'tx') o.lnk = this.lnk; if (this.ref) o.ref = this.ref; if (this.g) o.g = this.g; if (this.u) o.u = this.u; if (this.ow) o.ow = this.ow; if (this.pt) o.pt = this.pt; if (this.pc && o.pc == null) o.pc = this.pc; if (this.opc != null && o.opc == null) o.opc = this.opc; this.p.push(o); return this; }
    /* the texts drawn in f() are one label */
    group(f) { const g0 = this.g; if (!g0) this.g = 'g' + ++GID; f(); this.g = g0; return this; }
    pl(pts, lay, o) { o = o || {}; if (pts.length > 1) this.put({ k: 'pl', pts: pts.map(q => [q[0], q[1]]), close: !!o.close, lay, col: o.col || null, lw: o.lw || 0 }); return this; }
    ln(x1, y1, x2, y2, lay, o) { return this.pl([[x1, y1], [x2, y2]], lay, o); }
    rect(x, y, w, h, lay, o) { return this.pl([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lay, Object.assign({}, o, { close: true })); }
    fl(pts, lay, o) { o = o || {}; return this.put({ k: 'fl', pts: pts.map(q => [q[0], q[1]]), lay, col: o.col || null }); }
    frect(x, y, w, h, lay, o) { return this.fl([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lay, o); }
    ci(x, y, r, lay, o) { o = o || {}; return this.put({ k: 'ci', c: [x, y], r, lay, col: o.col || null, fill: !!o.fill, lw: o.lw || 0 }); }
    /* x, y: where the text sits; al l/c/r; va b (baseline), m (middle), t (top); rot in degrees */
    tx(x, y, s, h, lay, o) {
      o = o || {}; s = String(s == null ? '' : s); if (!s.trim()) return this;
      const r = (o.rot || 0) * Math.PI / 180, d = o.va === 'm' ? -0.5 * h : o.va === 't' ? -h : 0;
      const t = { k: 'tx', p: [x - Math.sin(r) * d, y + Math.cos(r) * d], s, h, lay, al: o.al || 'l', rot: o.rot || 0, bold: !!o.bold, col: o.col || null }; if (o.nm) t.nm = 1; if (o.pc) t.pc = o.pc; if (o.opc != null) t.opc = o.opc; if (o.cn) t.cn = o.cn;
      return this.put(t);
    }
    /* lines of text going down from y; returns the y under the last line ([E56] each line's piece: its own pc, else o.pcs[i], else o.pc) */
    txs(x, y, lines, h, lay, o) { const g = (o && o.gap) || 1.55; this.group(() => lines.forEach((ln, i) => { const L = typeof ln === 'string' ? { s: ln } : ln, pc = L.pc || (o && o.pcs && o.pcs[i]) || (o && o.pc) || null; this.tx(x, y - i * h * g, L.s, L.h || h, L.lay || lay, Object.assign({}, o, L.o, pc ? { pc } : null, L.opc != null ? { opc: L.opc } : null, L.cn ? { cn: L.cn } : null)); })); return y - lines.length * h * g; }
  }
  function primBox(prims) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const add = (x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; };
    for (const p of prims) {
      if (p.k === 'pl' || p.k === 'fl') p.pts.forEach(q => add(q[0], q[1]));
      else if (p.k === 'ci') { add(p.c[0] - p.r, p.c[1] - p.r); add(p.c[0] + p.r, p.c[1] + p.r); }
      else if (p.k === 'im') { add(p.box[0], p.box[1]); add(p.box[2], p.box[3]); } /* (beta 7.59) a picture: its box */
      else if (p.k === 'tx') {
        const w = txW(p), r = p.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0;
        for (const [u, v] of [[a, -0.25 * p.h], [a + w, -0.25 * p.h], [a, 1.05 * p.h], [a + w, 1.05 * p.h]]) add(p.p[0] + u * c - v * s, p.p[1] + u * s + v * c);
      }
    }
    return [x0, y0, x1, y1];
  }
  function xf(prims, k, dx, dy) {
    const P = q => [q[0] * k + dx, q[1] * k + dy];
    return prims.map(p => {
      const o = Object.assign({}, p);
      if (p.pts) o.pts = p.pts.map(P); if (p.via) o.via = p.via.map(v => Object.assign({}, v, { pts: v.pts.map(P) })); /* (beta 8.4) the light's own lines through a box go with it */ if (p.c) { o.c = P(p.c); o.r = p.r * k; } if (p.k === 'tx') { o.p = P(p.p); o.h = p.h * k; }
      if (p.box) { const a = P([p.box[0], p.box[1]]), b = P([p.box[2], p.box[3]]); o.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; } /* (beta 7.59) a picture */
      if (p.lw) o.lw = Math.max(0.1, p.lw * Math.min(1, k * 1.25));
      else if (!slimOff && k < 1 && LW_OLD[p.lay] != null && p.k !== 'tx') o.lw = Math.max(0.03, LAYERS[p.lay][2] * k); /* [E18] */
      return o;
    });
  }
  /* a block: its primitives moved so that its top left corner is at 0, 0 (it reaches down to -h) */
  function block(G, title) { const b = primBox(G.p); if (!isFinite(b[0])) return null; return { w: b[2] - b[0], h: b[3] - b[1], prims: xf(G.p, 1, -b[0], -b[3]), title }; }

  /* ---------- (beta 7.59, the owner: "can you add a Vendor or Contractor Logo to splicing details on the PDF and dxf lower left? make this logo be
     viewed, upload and replace on the settings?" and "Same Company logo") the Company logo in the title block's left cell, where the company's name
     is printed without one. It is the logo the plan drawings and the CEF plan sheets print (the app's logoFor: Settings › Exports and files ›
     Company logo), given by the app as model.logo: { type: 'image/png' | 'image/jpeg', data: the picture file in base64, jpg: a PNG's picture as a
     JPEG on white, in base64, for the PDF }. Read here (logo): a PNG or a JPEG only, known by its own first bytes, its size in pixels from its own
     header; anything else (or a PNG with no JPEG for the PDF): no logo, and the name prints as before. A picture is a primitive of its own
     ({ k: 'im', box: [x0, y0, x1, y1], im: the logo }): on the screen an <image> given its picture by setAttribute (logoInto), in the PDF the
     JPEG (DCTDecode), in the DXF an IMAGE that links to the picture file kept next to it (logoName, dxfFiles) ---------- */
  const LOGO_OK = Object.freeze({}), B64 = /^[A-Za-z0-9+/]+={0,2}$/;
  const b64Bytes = s => { const t = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('latin1'), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
  /* a picture's kind and size from its own bytes: { kind: 'png' | 'jpg', w, h, nc (a JPEG's colour channels: 1, 3 or 4), adobe (Adobe's CMYK, inverted) }, or null */
  function imgHead(u) {
    if (!u || u.length < 24) return null;
    if ([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].every((b, i) => u[i] === b)) { const r = i => ((u[i] << 24) | (u[i + 1] << 16) | (u[i + 2] << 8) | u[i + 3]) >>> 0, w = r(16), h = r(20); return w > 0 && h > 0 ? { kind: 'png', w, h } : null; }
    if (u[0] !== 0xFF || u[1] !== 0xD8) return null;
    let i = 2, adobe = false;
    while (i + 4 <= u.length) {
      if (u[i] !== 0xFF) return null; const m = u[i + 1]; if (m === 0xFF) { i++; continue; }
      if (m === 0x01 || (m >= 0xD0 && m <= 0xD8)) { i += 2; continue; }
      if (m === 0xD9 || m === 0xDA) return null; /* (its end, or its picture's data, before its size) */
      const len = (u[i + 2] << 8) | u[i + 3]; if (len < 2) return null;
      if (m === 0xEE && len >= 7 && String.fromCharCode(u[i + 4], u[i + 5], u[i + 6], u[i + 7], u[i + 8]) === 'Adobe') adobe = true;
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { if (i + 10 > u.length || u[i + 4] !== 8) return null; const h = (u[i + 5] << 8) | u[i + 6], w = (u[i + 7] << 8) | u[i + 8], nc = u[i + 9]; return w > 0 && h > 0 && (nc === 1 || nc === 3 || nc === 4) ? { kind: 'jpg', w, h, nc, adobe } : null; }
      i += 2 + len;
    }
    return null;
  }
  const b64Head = s => { s = String(s == null ? '' : s); if (!s || s.length % 4 || !B64.test(s)) return null; try { const u = b64Bytes(s), h = imgHead(u); return h ? { u, h } : null; } catch (e) { return null; } };
  /* the app's logo, read: { ok, type, ext ('png' | 'jpg'), data, bytes, px, py, jpg (the PDF's JPEG), jw, jh, jnc, jinv }, or null (none, or not a picture this takes) */
  function logo(L) {
    if (!L || typeof L !== 'object') return null; if (L.ok === LOGO_OK) return L;
    const type = String(L.type || '').toLowerCase(), a = (type === 'image/png' || type === 'image/jpeg') ? b64Head(L.data) : null;
    if (!a || (a.h.kind === 'png') !== (type === 'image/png')) return null;
    const j = a.h.kind === 'jpg' ? a : b64Head(L.jpg); if (!j || j.h.kind !== 'jpg') return null;
    return Object.freeze({ ok: LOGO_OK, type, ext: a.h.kind, data: String(L.data), bytes: a.u, px: a.h.w, py: a.h.h, jpg: j.u, jw: j.h.w, jh: j.h.h, jnc: j.h.nc, jinv: !!j.h.adobe });
  }
  /* the picture file's name next to the DXF (the plan drawings' name for it) */
  const logoName = L => 'COMPANY_LOGO.' + (L && L.ext === 'jpg' ? 'jpg' : 'png');
  const logoIn = sheets => { for (const sh of sheets || []) for (const p of sh.prims || []) if (p.k === 'im' && p.im && p.im.ok === LOGO_OK) return p.im; return null; };
  /* the screen: the <image>s of a sheet drawn by toSVG (in el) given their picture, by setAttribute (its address made here from the logo read) */
  function logoInto(el, sheet) {
    if (!el || !el.querySelectorAll || !sheet) return 0; const P = (sheet.prims || []).filter(p => p.k === 'im' && p.im && p.im.ok === LOGO_OK); let n = 0;
    el.querySelectorAll('image[data-im]').forEach(nd => { const p = P[+nd.getAttribute('data-im')]; if (!p) return; const u = 'data:' + p.im.type + ';base64,' + p.im.data;
      nd.setAttribute('href', u); try { nd.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', u); } catch (e) { /* (href alone) */ } n++; });
    return n;
  }

  /* ---------- sheets: A3 landscape, frame, heading and title block ---------- */
  const SH = { W: 420, H: 297, M: 10, TB: 36 };
  const AREA = { x0: 16, y0: SH.M + SH.TB + 6, x1: SH.W - 16, y1: SH.H - SH.M - 14 };
  const projLine = t => [t.project, t.planId, t.site].map(s => String(s || '').trim()).filter(Boolean).join('_').toUpperCase() || 'PROJECT NAME_PLAN ID_SITENAME';
  function frame(G, t, head, n, N, lg) {
    const { W, H, M, TB } = SH, y0 = M, y1 = M + TB;
    G.rect(M, M, W - 2 * M, H - 2 * M, 'FRAME');
    G.tx(M + 6, H - M - 9, head, 5.2, 'TITLE', { bold: true });
    G.tx(W - M - 6, H - M - 9, 'SHEET ' + n + ' OF ' + N, 2.6, 'TITLE', { al: 'r' });
    G.ln(M, y1, W - M, y1, 'FRAME'); G.ln(M, y0 + 6, W - M, y0 + 6, 'TITLE');
    G.tx(M + 3, y0 + 2.2, String(t.note || 'THIS DRAWING IS FOR THE PROJECT TEAM ONLY. DO NOT SHARE OUTSIDE THE PROJECT.').toUpperCase(), 2, 'TITLE');
    const xL = M + 56; G.ln(xL, y0 + 6, xL, y1, 'TITLE');
    /* (beta 7.59) the Company logo (lg: logo()) in the cell, its shape kept, in its middle, 2 mm clear of its lines; none: the company's name (none: the placeholder) */
    const fitH = (s, h, w, b) => Math.min(h, h * w / Math.max(0.01, textW(String(s || '').toUpperCase(), h, b))); /* (beta 7.71: a long name a little smaller, never over its cell's lines) */
    if (lg) { const s = Math.min((xL - M - 4) / lg.px, (y1 - y0 - 6 - 4) / lg.py), w = lg.px * s, h = lg.py * s, cx = (M + xL) / 2, cy = (y0 + 6 + y1) / 2; G.put({ k: 'im', box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], lay: 'TITLE', col: null, im: lg }); }
    else G.tx((M + xL) / 2, y0 + 6 + 15, t.company ? String(t.company).toUpperCase() : '[COMPANY LOGO]', fitH(t.company, 3, xL - M - 3, true), t.company ? 'TITLE' : 'NOTE', { al: 'c', va: 'm', bold: true });
    const xT = xL + 182, cx = (xL + xT) / 2; G.ln(xT, y0 + 6, xT, y1, 'TITLE');
    G.tx(cx, y1 - 7, head, 4, 'TITLE', { al: 'c', bold: true });
    G.tx(cx, y1 - 12.6, projLine(t), fitH(projLine(t), 2.8, 178, true), 'TITLE', { al: 'c', bold: true });
    const yF = y0 + 6 + 12; G.ln(xL, yF, xT, yF, 'TITLE');
    const F = [t.olt ? ['OLT', t.olt] : ['EXCHANGE', t.exchange], /* ((beta 7.78) an ODN's: the OLT it is fed from) */ ['DWG. NO.', t.dwgNo], ['SCALE', 'NTS'], ['SHEET NO.', n + ' / ' + N], ['ISSUE DATE', t.date]], fw = 182 / F.length;
    F.forEach(([lab, v], i) => { const x = xL + i * fw; if (i) G.ln(x, y0 + 6, x, yF, 'TITLE'); G.tx(x + 1.5, yF - 2.6, lab, 1.7, 'TITLE'); G.tx(x + fw / 2, y0 + 8.2, String(v || '').toUpperCase(), fitH(v, 2.4, fw - 2), 'TITLE', { al: 'c' }); });
    const S = (t.sign && t.sign.length ? t.sign : [{}, {}, {}]).slice(0, 3), sw = (W - M - xT) / 3;
    for (let j = 0; j < 3; j++) {
      const x = xT + j * sw, sg = S[j] || {}; if (j) G.ln(x, y0 + 6, x, y1, 'TITLE');
      G.ln(x + 5, y0 + 6 + 12, x + sw - 5, y0 + 6 + 12, 'TITLE');
      G.tx(x + sw / 2, y0 + 6 + 14, String(sg.name || '').toUpperCase(), fitH(sg.name, 2.4, sw - 4, true), 'TITLE', { al: 'c', bold: true });
      wrap(String(sg.role || '').toUpperCase(), 1.8, sw - 6).slice(0, 2).forEach((ln, k) => G.tx(x + sw / 2, y0 + 6 + 8.6 - k * 2.9, ln, 1.8, 'TITLE', { al: 'c' }));
    }
  }
  /* blocks onto sheets: left to right, then down; a block too big for one sheet is made smaller to fit */
  function paginate(blocks, opt) {
    opt = opt || {}; const A = opt.area || AREA, gap = opt.gap || 9, aw = A.x1 - A.x0, ah = A.y1 - A.y0, pages = [];
    let cur = null, x = 0, yTop = 0, rowH = 0;
    const newPage = () => { cur = []; pages.push(cur); x = A.x0; yTop = A.y1; rowH = 0; };
    newPage();
    for (const b of blocks.filter(Boolean)) {
      const pin = opt.pin && +opt.pin.s > 0 ? opt.pin : null, s = pin ? +pin.s : Math.min(opt.grow || 1, aw / b.w, ah / b.h), w = b.w * s, h = b.h * s;
      if (x > A.x0 && x + w > A.x1 + 0.01) { x = A.x0; yTop -= rowH + gap; rowH = 0; }
      if (yTop - h < A.y0 - 0.01 && cur.length) newPage();
      /* band: a drawing low enough for the top row of the reference grid goes in the middle of that row, clear of the grid's line */
      const band = opt.band && h <= 0.8 * ah / opt.band, px = pin ? +pin.px || 0 : opt.center ? A.x0 + (aw - w) / 2 : x, py = pin ? +pin.py || 0 : band ? A.y1 - (ah / opt.band - h) / 2 : opt.center ? A.y1 - (ah - h) / 2 : yTop;
      b.place = { s, px, py, page: pages.length - 1 }; /* [E3] (demo) where it went: sheet = block * s + (px, py) */
      cur.push(...xf(b.prims, s, px, py)); x += w + gap; rowH = Math.max(rowH, h);
    }
    return pages;
  }
  /* [E41] the prims inside R: lines cut at its edges, a filled shape, circle or text kept when its middle is in */
  function clipTo(prims, R) {
    const inR = p => p[0] >= R.x0 - 0.01 && p[0] <= R.x1 + 0.01 && p[1] >= R.y0 - 0.01 && p[1] <= R.y1 + 0.01, out = [];
    const seg = (a, b) => {
      let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - R.x0, R.x1 - a[0], a[1] - R.y0, R.y1 - a[1]];
      for (let i = 0; i < 4; i++) {
        if (P[i] === 0) { if (Q[i] < 0) return null; continue; }
        const t = Q[i] / P[i]; if (P[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
      }
      return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
    };
    prims.forEach(q => {
      if (q.k === 'pl') {
        if (q.pts.every(inR)) { out.push(q); return; }
        const P = q.close ? q.pts.concat([q.pts[0]]) : q.pts; let cur = null;
        for (let i = 1; i < P.length; i++) {
          const g = seg(P[i - 1], P[i]); if (!g) { cur = null; continue; }
          const e = cur && cur[cur.length - 1]; if (e && Math.hypot(e[0] - g[0][0], e[1] - g[0][1]) < 1e-6) cur.push(g[1]); else { cur = [g[0], g[1]]; out.push(Object.assign({}, q, { pts: cur, close: false })); }
        }
        return;
      }
      const b = primBox([q]); if (inR([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2])) out.push(q);
    });
    return out;
  }
  function sheetsOf(pages, head, extra) { return pages.map(prims => ({ head, prims: prims.concat(extra ? extra() : []) })); }
  function finishSheets(list, title, lg) {
    const N = list.length;
    return list.map((sh, i) => {
      const G = new Gfx(); frame(G, title || {}, sh.head, i + 1, N, lg); G.p.forEach(q => { q.part = 'title'; }); /* (demo) the frame and title block: one part */
      const n = G.p.length, out = { name: sh.head + ' ' + (i + 1), head: sh.head, prims: G.p.concat(sh.prims) }; if (sh.vw) out.vw = sh.vw;
      /* label: a short name for a list of sheets; cells: tap targets ({name, box} in sheet mm) that open the sheet of that grid cell;
         the key map and a grid sheet (cell: its name) also have area (the drawing area), view (model to sheet: x * k + dx, y * k + dy)
         and body (where its drawing is in prims, [from, to)) */
      if (sh.label) out.label = sh.label; if (sh.cells) out.cells = sh.cells; if (sh.keymap) out.keymap = true; if (sh.cell) out.cell = sh.cell;
      if (sh.body) Object.assign(out, { area: sh.area, view: sh.view, body: [sh.body[0] + n, sh.body[1] + n] });
      return out;
    });
  }

  /* small table: cols [{t, w, al}], rows of strings (long text wraps inside its cell; a row's .ref makes it a tap target); returns the y under it */
  function table(G, x, y, cols, rows, o) {
    o = o || {}; const th = o.th || 1.9, pd = 1.2, W = cols.reduce((a, c) => a + c.w, 0);
    const lineH = th * 1.6, head = cols.map(c => wrap(c.t, th, c.w - 2 * pd, true));
    const hh = Math.max(...head.map(l => l.length)) * lineH + 2 * pd;
    G.frect(x, y - hh, W, hh, 'HILITE', { col: { rgb: '#eef1f4', aci: 9 } });
    let cx = x; cols.forEach((c, i) => { head[i].forEach((ln, k) => G.tx(c.al === 'c' ? cx + c.w / 2 : cx + pd, y - pd - th - k * lineH, ln, th, 'TABLE', { bold: true, al: c.al === 'c' ? 'c' : 'l' })); cx += c.w; });
    let yy = y - hh;
    for (const r of rows) {
      const pr = G.ref; if (r.ref) G.ref = r.ref;
      const cells = cols.map((c, i) => { const v = r[i]; const s = v && typeof v === 'object' ? v.s : v; return { lines: wrap(String(s == null ? '' : s), th, c.w - 2 * pd, v && v.bold), o: v && typeof v === 'object' ? v : {} }; });
      const rh = Math.max(...cells.map(c => c.lines.length)) * lineH + 2 * pd;
      cx = x; cells.forEach((c, i) => { const col = cols[i]; c.lines.forEach((ln, k) => G.tx(col.al === 'c' ? cx + col.w / 2 : cx + pd, yy - pd - th - k * lineH, ln, th, c.o.lay || 'TABLE', { al: col.al === 'c' ? 'c' : 'l', bold: c.o.bold, col: c.o.col })); cx += col.w; });
      G.ln(x, yy - rh, x + W, yy - rh, 'TABLE'); yy -= rh; G.ref = pr;
    }
    G.rect(x, yy, W, y - yy, 'TABLE'); G.ln(x, y - hh, x + W, y - hh, 'TABLE');
    cx = x; cols.slice(0, -1).forEach(c => { cx += c.w; G.ln(cx, y, cx, yy, 'TABLE'); });
    return yy;
  }

  /* ---------- symbols ---------- */
  function pentagon(G, x, y, r, lay) { const pts = []; for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * 2 * Math.PI / 5; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } G.fl(pts, lay); G.pl(pts, 'TEXT', { close: true, lw: 0.15 }); }
  function fduIcon(G, x, y, lay, w, h) {
    w = w || 22; h = h || 13; G.frect(x - w / 2, y - h / 2, w, h, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); G.rect(x - w / 2, y - h / 2, w, h, lay, { lw: 0.6 });
    G.rect(x - w / 2 + 1.6, y - h / 2 + 1.6, w - 3.2, h - 3.2, 'NOTE');
    const cols = Math.max(4, Math.round((w - 5) / 2.2)), rows = Math.max(2, Math.round((h - 4.5) / 2.9)), dx = (w - 5) / cols, dy = (h - 4.5) / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) G.rect(x - w / 2 + 2.5 + k * dx + dx * 0.15, y - h / 2 + 2.3 + r * dy + dy * 0.2, dx * 0.6, dy * 0.55, 'NOTE');
  }
  /* [E19] (demo 6) a bypass: a box, a port each side and the patch cord between (red: this work's) */
  function bypassIcon(G, x, y, lay, k) {
    k = k || 1; const w = 10 * k, h = 5.2 * k, q = 0.9 * k, a = 3.5 * k, yb = y - 0.7 * k, yt = y + 1.1 * k;
    G.frect(x - w / 2, y - h / 2, w, h, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); G.rect(x - w / 2, y - h / 2, w, h, lay, { lw: 0.5 });
    G.rect(x - a - q / 2, yb - q / 2, q, q, lay, { lw: 0.2 }); G.rect(x + a - q / 2, yb - q / 2, q, q, lay, { lw: 0.2 });
    G.pl([[x - a + q / 2, yb], [x - 1.7 * k, yb], [x - 0.6 * k, yt], [x + 0.6 * k, yt], [x + 1.7 * k, yb], [x + a - q / 2, yb]], 'PATCH');
  }
  /* [E74] (stage 40, item 153, the owner: "just use the model block in the drawing same for the splicing single line diagram") a NAP box (NAP
     1x8, 1x16, changed to 1:16, Double NAP, LCP 1x4 / 1x8 / 1x16, Double LCP, a dummy NAP) as the plan draws it: point.sym { w, h, lw, prims }
     (the app's GeDxfTpl.napShape: that kind's block of the company template, its lines and fills about its middle in the block's own way, its
     words along its long side or level as the app's Plan style says; lw: its lines' weight in mm, Plan style's "NAP boxes: lines"; app.js
     spliceNapSyms) fitted in 13 x 7 (mm, times k) at x, y; without it (an old app, no template, a kind the template has no block for): the
     plan's look as the app's legend draws it (napLook). Its outline is filled white so a cable under it does not show through */
  const hexCol = h => { h = /^#[0-9a-f]{6}$/i.test(String(h || '')) ? String(h).toLowerCase() : '#111111'; if (h === '#ffffff') h = '#111111'; return { rgb: h, aci: aciNear(h) }; };
  /* (beta 7.70, the owner's photo: "can you fix this one? why it is happening?") the room a NAP box's symbol takes: its lines, its rounded ends and its words
     (a 1:16's 16 stands beside its triangle), [middle x, middle y, w, h] in its own units; a point thrown far past its box (more than 3 times it, a fault in
     its shape) is never drawn nor counted, so no box can run over the other sheets */
  const symOk = (sym, p) => Math.abs(p[0]) <= 1.5 * Math.max(sym.w, sym.h) && Math.abs(p[1]) <= 1.5 * Math.max(sym.w, sym.h);
  const symExt = sym => {
    let b = [Infinity, Infinity, -Infinity, -Infinity]; const add = (x, y) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; };
    sym.prims.forEach(o => { if (Array.isArray(o.pts)) o.pts.forEach(p => { if (symOk(sym, p)) add(p[0], p[1]); });
      else if (o.k === 'tx' && Array.isArray(o.p) && String(o.s || '').trim()) { const w = textW(String(o.s), +o.h || 1, !!o.bold), h = +o.h || 1, up = Math.abs(Math.sin((+o.rot || 0) * Math.PI / 180)) > 0.7, ha = +o.ha || 0, va = +o.va || 0;
        const l = ha === 1 || ha === 4 ? -w / 2 : ha === 2 ? -w : 0, d = ha === 4 || va === 2 ? -h / 2 : va === 3 ? -h : 0, B = up ? [-d - h, l, -d, l + w] : [l, d, l + w, d + h]; add(o.p[0] + B[0], o.p[1] + B[1]); add(o.p[0] + B[2], o.p[1] + B[3]); } });
    return isFinite(b[0]) && b[2] > b[0] && b[3] > b[1] ? [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1]] : [0, 0, sym.w, sym.h]; };
  function symIcon(G, x, y, lay, k, sym0) {
    const sym = Object.assign({}, sym0, { prims: sym0.prims.map(o => !Array.isArray(o.pts) ? o : Object.assign({}, o, { pts: o.pts.filter(p => symOk(sym0, p)) })) });
    const E = symExt(sym), s = Math.min(13 * k / E[2], 7 * k / E[3]), at = q => [x + (q[0] - E[0]) * s, y + (q[1] - E[1]) * s];
    let big = null, ba = 0; sym.prims.forEach(o => { if (o.k !== 'pl' || !o.close || !Array.isArray(o.pts)) return; if (o.pts.length < 3) return; const b = primBox([{ k: 'pl', pts: o.pts }]), a = (b[2] - b[0]) * (b[3] - b[1]); if (a > ba) { ba = a; big = o; } });
    if (big && ba > 0.6 * E[2] * E[3]) G.fl(big.pts.map(at), 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); else G.frect(x - E[2] * s / 2, y - E[3] * s / 2, E[2] * s, E[3] * s, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); /* ((beta 7.70) no outline round it all, a 1:16's triangle and its 16: white behind them, so its cable does not run through the 16) */
    sym.prims.forEach(o => {
      if ((o.k === 'pl' || o.k === 'fl') && Array.isArray(o.pts) && o.pts.length > 1) {
        if (o.k === 'fl') { G.fl(o.pts.map(at), lay, { col: hexCol(o.col) }); return; }
        G.pl(o.pts.map(at), lay, { close: !!o.close, col: hexCol(o.col), lw: +sym.lw > 0 ? Math.min(1, +sym.lw) : Math.min(0.5, Math.max(0.18, (+o.lw || 0) * s)) }); if (o.dash) G.p[G.p.length - 1].dash = true;
      } else if (o.k === 'tx' && Array.isArray(o.p) && String(o.s || '').trim()) { const ha = +o.ha || 0, va = +o.va || 0; /* (a TEXT's own alignment: 1 centre, 2 right, 4 middle; 2 middle, 3 top) */
        G.tx(at(o.p)[0], at(o.p)[1], String(o.s), Math.max(0.5, (+o.h || 1) * s), lay, { rot: +o.rot || 0, bold: !!o.bold, col: hexCol(o.col), al: ha === 1 || ha === 4 ? 'c' : ha === 2 ? 'r' : 'l', va: ha === 4 || va === 2 ? 'm' : va === 3 ? 't' : '' }); }
    });
  }
  /* the kind of a NAP box (point.nap.kind, the app's type; else from its splitters) */
  const napType = q => q.kind || (q.lcp ? (q.n > 1 ? 'Double LCP 2x1:8' : 'LCP 1x' + (q.ratio || 4)) : q.n > 1 ? 'Double NAP' : q.ratio === 16 ? 'NAP 1x16' : 'NAP 1x8');
  /* the plan's look of a NAP box, as the app's legend draws it (app.js symSvg: its 64 x 64 drawing, 0.24 mm a unit times k): an LCP a green rounded
     box with L4 / L8 / L16 in red and its splitter's bar (a Double LCP a box in the box); a NAP 1x8 a green rounded box, its two rings and N; a NAP
     1x16 (Double NAP, changed to 1:16: orange) the green wedge with N 16; a dummy NAP a box with DN. Existing: navy for green */
  function napLook(G, x, y, lay, k, type, isNew) {
    const u = 0.24 * (k || 1), X = (a, b) => [x + (a - 32) * u, y - (b - 32) * u], GR = hexCol(isNew ? '#2f9e44' : '#1c3f94'), RD = hexCol('#e03131'), BK = hexCol('#17202a'), OR = hexCol('#e8590c');
    const stad = (x0, y0, w, h, lw, fill) => { const r = h / 2, P = [], cy = y0 + r; for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 10; P.push(X(x0 + r - r * Math.cos(t), cy + r * Math.sin(t))); }
      for (let i = 0; i <= 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 10; P.push(X(x0 + w - r + r * Math.cos(t), cy - r * Math.sin(t))); } if (fill) G.fl(P, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); G.pl(P, lay, { close: true, col: GR, lw }); };
    const T = (a, b, t, fs, col) => G.tx(X(a, b)[0], X(a, b)[1], t, 0.716 * fs * u, lay, { al: 'c', va: 'm', bold: true, col });
    const ring = (a, b, r) => G.pl(seq(0, 16).map(i => X(a + r * Math.cos(i * Math.PI / 8), b + r * Math.sin(i * Math.PI / 8))), lay, { close: true, col: GR, lw: 0.18 });
    type = String(type || 'NAP 1x8');
    if (/^(double )?lcp/i.test(type)) { const two = /double/i.test(type), L = two ? 'L8' : /16/.test(type) ? 'L16' : /1x8/.test(type) ? 'L8' : 'L4', bx = L === 'L16' ? 44 : 42;
      stad(5, 20, 54, 24, 0.3, true); if (two) stad(8, 23, 48, 18, 0.18); T(L === 'L16' ? 27 : 30, 32, L, L === 'L16' ? 15 : 17, RD); G.pl([X(bx, 25), X(bx, 39)], lay, { col: GR, lw: 0.24 }); return; }
    if (/dummy/i.test(type)) { const P = [X(7, 15.33), X(57, 15.33), X(57, 48.67), X(7, 48.67)]; G.fl(P, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); G.pl(P, lay, { close: true, col: GR, lw: 0.3 }); T(32, 32, 'DN', 11.6, GR); return; } /* (its box as the dummy NAP's always was: 12 x 8) */
    if (/16|double/i.test(type)) { const c = /changed/i.test(type) ? OR : GR, P = [X(6, 32), X(30, 22), X(30, 42)]; G.fl([X(4, 19), X(58, 19), X(58, 47), X(4, 47)], 'HILITE', { col: { rgb: '#ffffff', aci: 7 } });
      G.pl(P, lay, { close: true, col: c, lw: 0.27 }); T(26, 32, 'N', 13, /changed/i.test(type) ? OR : BK); T(45, 32, '16', 16, c); if (/double/i.test(type)) G.pl([X(6, 36), X(30, 46)], lay, { col: GR, lw: 0.2 }); return; }
    stad(6, 20, 52, 24, 0.3, true); ring(28, 28, 3.5); ring(28, 36, 3.5); G.pl([X(22, 24), X(22, 40)], lay, { col: GR, lw: 0.2 }); T(42, 32, 'N', 17, BK);
  }
  /* [E74] the half size of a NAP box's or a dummy NAP's symbol on the single line (its cables end at its edge, its words beside it): the
     plan's NAP box as fitted (13 x 7 at most), else the plan's look; a dummy NAP of its own look 12 x 8 as before */
  function boxHalf(p) {
    if (p.sym && Array.isArray(p.sym.prims) && p.sym.w > 0 && p.sym.h > 0) { const E = symExt(p.sym), s = Math.min(13 / E[2], 7 / E[3]); return [Math.max(2.5, E[2] * s / 2), Math.max(2, E[3] * s / 2)]; }
    if (!p.nap) return [6, 4]; const t = napType(p.nap); return /16|double/i.test(t) && !/lcp/i.test(t) ? [6.5, 3.4] : [6.5, 2.9];
  }
  /* a NAP box or a dummy NAP on the drawings: the plan's NAP box (napShape), else the plan's look */
  function boxIcon(G, x, y, lay, k, p) { if (p.sym && Array.isArray(p.sym.prims) && p.sym.w > 0 && p.sym.h > 0) return symIcon(G, x, y, lay, k || 1, p.sym); napLook(G, x, y, lay, k || 1, p.nap ? napType(p.nap) : 'Dummy NAP', p.status !== 'existing'); }
  /* [E75] a NAP box's ports: 1..n its splitters' inputs (S1 IN, S1-2 IN), then the outputs that feed other boxes (an LCP's: n + 1 on, splitter by
     splitter: S1 OUT 1, S1 OUT 2-4) */
  function napPorts(N, ports) { const n = N.n || 1, r = N.ratio || 8, ins = ports.filter(k => k <= n), by = new Map(), L = [];
    if (ins.length) L.push(fmtRanges(ins, 'S') + ' IN');
    ports.filter(k => k > n).forEach(k => { const sp = Math.ceil((k - n) / r); if (!by.has(sp)) by.set(sp, []); by.get(sp).push((k - n - 1) % r + 1); });
    by.forEach((os, sp) => L.push('S' + sp + ' OUT ' + fmtRanges(os, ''))); return L.join(', '); }
  const portsTxt = (P, id, ports) => { const N = (P.byId.get(id) || {}).nap; return N ? napPorts(N, ports) : fmtRanges(ports, 'P'); };
  const napRatio = q => (q.n > 1 ? q.n + 'x' : '') + '1:' + (q.ratio || 8);
  /* [E73] (stage 40, item 154, the owner: "on the NAP labels inside splicing, iwant to see only the NAP ID and the pole it is attached to") its
     words: only where it is attached (POLE: ...), under its ID; its kind, splitters, inputs and outputs are on its page, the FTP and CONNECTIONS */
  function napLines(P, p) { const mt = mountTxt(P, p); return mt ? [mt] : []; }
  /* [E68] (stage 37, item 141, the owner: "deleting a closure on a plan generates a FDU on the splicing details ... it should not be") a pole
     where cables meet with no closure (point.meet: a closure deleted on the plan, or cables drawn to meet there): not an ODF, not a closure; a
     small grey ring with a cross, and a plain note. No splicing there, no way through it; it is fixed on the plan */
  function meetIcon(G, x, y, k) { k = k || 1; const r = 1.9 * k; G.frect(x - r, y - r, 2 * r, 2 * r, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); ellipse(G, x, y, r, r, 'NOTE', { lw: 0.35 }); G.pl([[x - r * 0.62, y - r * 0.62], [x + r * 0.62, y + r * 0.62]], 'NOTE', { lw: 0.3 }); G.pl([[x - r * 0.62, y + r * 0.62], [x + r * 0.62, y - r * 0.62]], 'NOTE', { lw: 0.3 }); }
  const meetLines = (P, p) => [{ s: 'CABLES MEET HERE', o: { bold: true }, lay: 'NOTE' }, { s: 'NO CLOSURE ON THE PLAN', lay: 'NOTE' }].concat(p.meetRiser ? [{ s: 'SAME CABLE, AE TO UG: CONNECT IT', lay: 'NOTE' }] : [] /* [E71] */, mountTxt(P, p) ? [{ s: mountTxt(P, p), lay: 'NOTE' }] : []);
  /* [E71] a cable's length, per part when it is partly AE and partly UG (997m AE + 28m UG) */
  const partsTxt = c => Array.isArray(c.parts) && c.parts.length > 1 ? c.parts.map(q => (lenTxt(q.len) || 'TBF') + ' ' + q.m).join(' + ') : '';
  function ellipse(G, cx, cy, rx, ry, lay, o) { G.pl(seq(0, 40).map(i => [cx + rx * Math.cos(i * Math.PI / 20), cy + ry * Math.sin(i * Math.PI / 20)]), lay, Object.assign({}, o, { close: true })); }
  /* [E51] (stage 32, item 93, the owner: "the cable labels arrow is not correctly moving to the circle cable") a thin arrow from words (their box
     b: x0, y0, x1, y1) to an oval (its middle c, its half widths rx, ry): from the words' side nearest the oval (their foot or top when the oval is
     more below or above them than beside them, else their left or right side), at the point of that side nearest the oval, so it never runs
     over the words; its head on the oval's edge. False: the oval under the words, or too near them for an arrow */
  function leaderTo(G, b, c, rx, ry, lay) {
    const gx = Math.max(b[0] - c[0], 0, c[0] - b[2]), gy = Math.max(b[1] - c[1], 0, c[1] - b[3]); if (!gx && !gy) return false;
    const cl = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
    const s = gy >= gx ? [cl(c[0], b[0] + 0.3, b[2] - 0.3), c[1] < b[1] ? b[1] : b[3]] : [c[0] < b[0] ? b[0] : b[2], cl(c[1], b[1] + 0.3, b[3] - 0.3)];
    const vx = s[0] - c[0], vy = s[1] - c[1], t = 1 / Math.sqrt((vx / rx) ** 2 + (vy / ry) ** 2); if (!(t < 1)) return false;
    const e = [c[0] + t * vx, c[1] + t * vy], d = Math.hypot(e[0] - s[0], e[1] - s[1]); if (d < 1.2) return false;
    const ux = (e[0] - s[0]) / d, uy = (e[1] - s[1]) / d;
    G.ln(s[0], s[1], e[0] - ux * 0.8, e[1] - uy * 0.8, lay, { lw: 0.13 }); G.fl([[e[0], e[1]], [e[0] - ux * 1.0 - uy * 0.38, e[1] - uy * 1.0 + ux * 0.38], [e[0] - ux * 1.0 + uy * 0.38, e[1] - uy * 1.0 - ux * 0.38]], lay);
    return true;
  }
  /* [E51] the detailed drawing's cable words' arrows drawn again where the words and the ovals are now (after the hand moves and the declutter):
     each cable's words one arrow, to its own oval; none when either is hidden (model.noLeaders: none). The arrow is no part of the words (a tap
     on the words selects their words alone) */
  function ovalLeaders(prims, noL) {
    if (!prims.some(q => q.ov || (q.ldr && /^clbl:/.test(q.ldr)))) return prims;
    const ov = new Map(), T = new Map(), tg = new Map();
    prims.forEach(q => { if (q.ov && q.part && /^cab:/.test(q.part)) ov.set(q.part.slice(4), q); if (q.way && q.close && q.part && /^cab:/.test(q.part)) { const k = q.part.slice(4); if (!tg.has(k)) tg.set(k, []); tg.get(k).push(primBox([q])); } if (q.k === 'tx' && !q.ldr && q.part && /^clbl:/.test(q.part)) { const k = q.part.slice(5); if (!T.has(k)) T.set(k, []); T.get(k).push(q); } });
    const out = prims.filter(q => !(q.ldr && /^clbl:/.test(q.ldr))); if (noL) return out;
    T.forEach((L, k) => {
      const o = ov.get(k); if (!o) return; const b = primBox(L), xs = o.pts.map(q => q[0]), ys = o.pts.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      /* ([E76] its words beside its tag: the tag is between them and the oval, no arrow through its letter) */
      { const c = [(x0 + x1) / 2, (y0 + y1) / 2], s = [Math.max(b[0], Math.min(b[2], c[0])), Math.max(b[1], Math.min(b[3], c[1]))]; if ((tg.get(k) || []).some(t => { for (let i = 1; i < 12; i++) { const x = s[0] + (c[0] - s[0]) * i / 12, y = s[1] + (c[1] - s[1]) * i / 12; if (x > t[0] && x < t[2] && y > t[1] && y < t[3]) return true; } return false; })) return; }
      const G = new Gfx(); if (!leaderTo(G, [b[0] - 0.45, b[1] - 0.45, b[2] + 0.45, b[3] + 0.45], [(x0 + x1) / 2, (y0 + y1) / 2], (x1 - x0) / 2, (y1 - y0) / 2, o.lay)) return;
      const col = L[0].col; G.p.forEach(q => { q.ldr = 'clbl:' + k; if (col) q.col = col; }); out.push(...G.p);
    });
    return out;
  }
  const cap = (G, x, y, lay) => G.ln(x, y - 0.45, x, y + 0.45, lay || 'FIBER');
  /* a fiber's number, just above its line where the line meets an enclosure, a NAP or a dummy NAP */
  const fnum = (G, x, y, s, al, lay) => G.tx(x, y + 0.2, String(s), 0.62, lay || 'TEXT', { al: al || 'l' });
  /* a line parallel to an orthogonal path, d to its left (mitred corners, so a bundle of fibers turns as one) */
  function offsetPath(pts, d) {
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
    return pts.map((p, i) => {
      const n1 = i > 0 ? nrm(pts[i - 1], p) : null, n2 = i < pts.length - 1 ? nrm(p, pts[i + 1]) : null;
      if (!n1 || !n2) { const n = n1 || n2; return [p[0] + n[0] * d, p[1] + n[1] * d]; }
      const mx = n1[0] + n2[0], my = n1[1] + n2[1], ml = Math.hypot(mx, my) || 1, ux = mx / ml, uy = my / ml, k = d / ((ux * n1[0] + uy * n1[1]) || 1);
      return [p[0] + ux * k, p[1] + uy * k];
    });
  }
  function fiberLine(G, x1, y1, x2, y2, f, fpt, lw) {
    const c = fiberColor(f, fpt).fiber; lw = lw || 0.7;
    if (c.rgb === '#ffffff') { G.ln(x1, y1, x2, y2, 'FIBER', { lw: lw + 0.45 }); G.ln(x1, y1, x2, y2, 'FIBER', { col: c, lw: Math.max(0.2, lw - 0.15) }); }
    else G.ln(x1, y1, x2, y2, 'FIBER', { col: c, lw });
  }
  function swatch(G, x, y, w, h, c) { G.frect(x, y, w, h, 'FIBER', { col: c }); G.rect(x, y, w, h, 'FIBER', { lw: 0.12 }); }

  /* ======================================================================================================
     ACCESS OSP
     model: { points: [{id, type: site|closure|dnap, name, code, status: new|existing, fdu, ports, active, termFrom, split, coords}],
              cables: [{id, name, from, to, size, status, length, used, leg, fid, fpt}],
              links: [{id, a, b, fibers, state: tested|spliced|future|tbc, test: {date, loss, otdr}, fix: {<cable id or name>: first fiber (moved by hand) or 'F7-12' (locked at export)}, via: [closure ids], cable}],
              fpt, stage: plan|built, rules: {tube: lowest|fresh, future: cable|blank, split: half|need} }
     An existing FDU's `active` ports and an existing cable's `used` fibers are what was live BEFORE the work (`active: '?'` = not sure yet).
     A link is a leg: tested end to end, spliced only (test later), or future (not built yet: a second cable into the new FDU, fibers xx-xx).
     The As-Plan draws every leg as a planned connection (a future one aside); the As-Built adds the testing words and line styles.
     A cable without a name prints TBF (its ID follows later); the plan's words then name it by its ends ('the new 72C cable C1 – C2').
     A locked run keeps its fibers when another leg grows; a leg that grows past its own locked run is moved, with a warning on that leg.
     plan.legs[i] also has short ({have, need} when a cable gives fewer fibers than the leg needs), confirm (homings whose live ports are not sure)
     and status (the CONNECTIONS words: state, NOT ENOUGH FREE FIBERS (k OF n), LIVE PORTS TBC); each fiber has tbc, limit (the FDU window), locked, hand, moved.
     ====================================================================================================== */
  const RULES = { tube: 'lowest', future: 'cable', split: 'half' };
  const rulesOf = m => { const r = Object.assign({}, RULES, m && m.rules); return { tube: r.tube === 'fresh' ? 'fresh' : 'lowest', future: r.future === 'blank' ? 'blank' : 'cable', split: r.split === 'need' ? 'need' : 'half' }; };
  /* 'tbc': the As-Built has not been told yet whether the leg is tested now (it takes its fibers like a tested leg, and prints TEST STATUS TO BE CONFIRMED) */
  const STATES = ['tested', 'spliced', 'future', 'tbc'];
  const isTbc = v => /^\s*(\?|TBC|TO BE CONFIRMED|NOT SURE( YET)?)\s*$/i.test(String(v == null ? '' : v)) || isTbf(v);
  /* [E12] (demo 4, the owner: "if fibers or ODF ports is not known, then allow user to add TBF (Active) or TBF (# of Spare to be use and splice to
     the new fiber)"): 'TBF' or 'TBF:n' (n spare ports to be used, spliced to the new fiber); like not confirmed, but printed TBF and never warned */
  const isTbf = v => /^\s*TBF\b/i.test(String(v == null ? '' : v));
  const tbfN = v => { const m = /^\s*TBF\s*:\s*(\d+)/i.exec(String(v == null ? '' : v)); return m ? +m[1] : 0; };
  const dateTxt = d => { const s = String(d == null ? '' : d).trim(), m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); return m ? pad(+m[3], 2) + '-' + pad(+m[2], 2) + '-' + m[1] : s; };
  const lossTxt = v => { const s = String(v == null ? '' : v).trim(); return !s ? '' : /db$/i.test(s) ? s.replace(/\s*db$/i, ' dB') : s + ' dB'; };
  const up = s => String(s == null ? '' : s).toUpperCase();
  const stem = s => String(s || '').replace(/-L\d+$/i, '');
  const hasFid = c => c.fid != null && String(c.fid) !== '';
  /* two pieces of one physical existing cable, cut at a closure: the same fid (RUN), or without fids the same ID before its -L<n> */
  const samePhys = (a, b) => a !== b && a.status === 'existing' && b.status === 'existing' && ((a.main && b.main) || (a.size === b.size &&
    (hasFid(a) || hasFid(b) ? String(a.fid) === String(b.fid) : a.named && stem(a.name) !== a.name && stem(a.name) === stem(b.name))));
  /* ((Beta 7.34, item 65) two cables set as the existing main (cable.main), such as a homing's to a closure and on to the other homing: one
     cable there, its fibers passing through) */
  /* [E8] (demo 3) two pieces of one cable at a closure: an existing cable's, or a new RUN's that passes the closure (the same RUN, Route's fid) */
  const oneCable = (a, b) => samePhys(a, b) || (a !== b && a.status !== 'existing' && b.status !== 'existing' && hasFid(a) && hasFid(b) && String(a.fid) === String(b.fid) && a.size === b.size);
  /* how a leg is drawn: plain (As-Plan), tested or spliced (As-Built), future (both) */
  const lookOf = (st, stage) => st === 'future' ? 'future' : stage === 'built' ? st : 'plain';
  /* a leg's words: [main, details] */
  function legWords(leg, stage) {
    if (leg.state === 'future') return [stage === 'built' ? 'NOT YET BUILT' : 'LATER (SECOND CABLE)', ''];
    if (stage !== 'built') return ['PLANNED', ''];
    if (leg.state === 'spliced') return ['SPLICED ONLY', 'FOR FUTURE TESTING'];
    if (leg.state === 'tbc') return ['TEST STATUS', 'TBC']; /* [E43] */
    const t = leg.test || {}; return ['TESTED END TO END', [dateTxt(t.date), t.opm ? 'OPM ' + up(t.opm).replace(/DB/g, 'dB').replace(/DBM/gi, 'dBm') : lossTxt(t.loss), t.otdr ? (typeof t.otdr === 'string' ? 'OTDR ' + up(t.otdr).replace(/KM$/, 'km').replace(/M$/, 'm') : 'OTDR') : ''].filter(Boolean).join(' · ')]; /* [E29] the readings when given */
  }

  function accessPlan(m) {
    const warn = [], rules = rulesOf(m), stage = m.stage === 'built' ? 'built' : 'plan', fpt = Math.max(1, +m.fpt || 12);
    const pts = (m.points || []).filter(p => p && p.id), byId = new Map(pts.map(p => [p.id, p]));
    const label = id => { const p = byId.get(id); return p ? String(p.name || p.code || id) : String(id); };
    const typ = id => (byId.get(id) || {}).type, isEnd = id => typ(id) === 'site' || typ(id) === 'dnap', isNew = id => byId.has(id) && byId.get(id).status !== 'existing';
    const cables = [];
    (m.cables || []).forEach((c, i) => {
      if (!c) return;
      if (!byId.has(c.from) || !byId.has(c.to) || c.from === c.to) { warn.push('Cable ' + (c.name || i + 1) + ': choose two different points for its ends.'); return; }
      const size = Math.max(1, Math.round(+c.size) || 12), cf = Math.max(1, Math.round(+c.fpt) || fpt), live = parseRanges(c.used).filter(f => f <= size), name = String(c.name == null ? '' : c.name).trim();
      cables.push(Object.assign({}, c, { k: cables.length, key: String(c.id != null && String(c.id) !== '' ? c.id : name || '#' + (i + 1)), name: name || 'TBF', named: !!name, size, fpt: cf, status: c.status === 'existing' ? 'existing' : 'new', meth: methW(c.meth),
        live, liveTubes: new Set(live.map(f => Math.ceil(f / cf))), taken: new Set(live), avoid: new Set(parseRanges(c.out).filter(f => f <= size)) /* [E70] */, links: [], tbcAt: new Set(), win: [], owner: new Map() }));
    });
    /* a cable in plain words: its ID, or (ID to follow) what it is and where it runs */
    const cdesc = c => c.named ? c.name : 'the ' + (c.status === 'existing' ? 'existing ' : 'new ') + c.size + 'C cable ' + label(c.from) + ' – ' + label(c.to);
    const cwho = c => c.named ? 'cable ' + c.name : cdesc(c);
    const adj = new Map(pts.map(p => [p.id, []]));
    cables.forEach(c => { adj.get(c.from).push({ c, o: c.to }); adj.get(c.to).push({ c, o: c.from }); });

    /* the legs */
    const legs = [];
    (m.links || []).forEach((L, li) => {
      if (!L) return;
      legs.push({ li, L, id: String(L.id != null && String(L.id) !== '' ? L.id : li + 1), a: L.a, b: L.b, n: Math.max(1, Math.round(+L.fibers) || 1), state: STATES.indexOf(L.state) >= 0 ? L.state : 'tested',
        test: L.test || null, path: null, warn: [], what: 'Leg ' + (li + 1) + ' (' + label(L.a) + ' to ' + label(L.b) + ')' });
    });
    const say = (leg, s) => { leg.warn.push(s); warn.push(leg.what + ': ' + s); };

    /* the way: through closures only, never through another site or dummy NAP; `via` names the closures of a chosen way, in order */
    const bfsPath = (a, b, block) => {
      const prev = new Map([[a, null]]), q = [a];
      while (q.length) {
        const u = q.shift(); if (u === b) break;
        if (u !== a && (typ(u) !== 'closure' || byId.get(u).meet) && (m.dnapEnd || typ(u) !== 'dnap')) continue; /* [E10] (demo 4) a dummy NAP splices like a closure: a way may go through it; ([E68] not where cables meet with no closure) */
        for (const e of adj.get(u).slice().sort((x, y) => x.c.k - y.c.k)) if (!prev.has(e.o) && !(block && block.has(e.o))) { prev.set(e.o, { u, c: e.c }); q.push(e.o); }
      }
      if (!prev.has(b)) return null; const out = []; let v = b; while (prev.get(v)) { const s = prev.get(v); out.unshift({ c: s.c, from: s.u, to: v }); v = s.u; } return out;
    };
    const routeOf = leg => {
      const via = [].concat(leg.L.via || []).filter(v => v !== leg.a && v !== leg.b);
      if (!via.length) return bfsPath(leg.a, leg.b);
      if (via.some(v => (typ(v) !== 'closure' || byId.get(v).meet) && (m.dnapEnd || typ(v) !== 'dnap'))) { say(leg, 'its chosen way names a point that is not a closure, so it goes the shortest way.'); return bfsPath(leg.a, leg.b); }
      const way = [leg.a].concat(via, [leg.b]), seen = new Set([leg.a]); let path = [];
      for (let w = 0; w + 1 < way.length && path; w++) {
        const pp = bfsPath(way[w], way[w + 1], new Set([...seen].filter(x => x !== way[w]).concat(way.slice(w + 2))));
        if (!pp) path = null; else { pp.forEach(s => seen.add(s.to)); path = path.concat(pp); }
      }
      if (path) return path;
      say(leg, 'no cable goes the chosen way (through ' + via.map(label).join(', ') + '), so it goes the shortest way.');
      return bfsPath(leg.a, leg.b);
    };
    legs.forEach(leg => {
      if (!byId.has(leg.a) || !byId.has(leg.b) || leg.a === leg.b) { leg.bad = true; say(leg, 'choose two different end points.'); return; }
      if (leg.state === 'future') return;
      leg.path = routeOf(leg);
      if (!leg.path) say(leg, 'no cable connects them yet.');
    });
    const routed = legs.filter(l => l.path);

    /* each end's ports, one window per cable, so two cables never claim the same port:
       an existing FDU is already terminated: its existing cables keep their ports (one cable: port = fiber up to the capacity; more: equal parts),
       and a new cable gets vacant ports only (unterminated ports first, then the lowest vacant run), never a live one;
       a new FDU terminates from fiber termFrom, in the order of the legs: half and half, or only what each cable's legs use (point.split or rules.split) */
    const U = new Map(), use = (id, c, leg) => { if (!U.has(id)) U.set(id, new Map()); const M = U.get(id), u = M.get(c) || { n: 0, first: Infinity, ns: [] }; u.n += leg.n; u.ns.push(leg.n); u.first = Math.min(u.first, leg.li); M.set(c, u); };
    routed.forEach(leg => { use(leg.a, leg.path[0].c, leg); use(leg.b, leg.path[leg.path.length - 1].c, leg); });
    const capOf = p => { const inc = adj.get(p.id); return Math.max(1, +p.ports || (inc[0] ? inc[0].c.size : 12)); };
    /* a window lined up with the buffers: the fibers the legs of one cable take, buffer first (the same rule as below, on the cable alone, from fiber t0),
       so a window of just what the legs use still gives each leg its own buffer (6 + 12 -> F1-6 and F13-24, a window of 24); null when they do not fit */
    const packNeed = (c, t0, ns) => {
      const used = new Set(), B = c.fpt, okRun = (s, n) => { if (s < t0 || s + n - 1 > c.size) return false; for (let f = s; f < s + n; f++) if (used.has(f)) return false; return true; };
      let top = t0 - 1;
      for (const n of ns) {
        let s0 = 0;
        if (n <= B) { for (let s = t0; s + n - 1 <= c.size && !s0; s++) if (Math.ceil(s / B) === Math.ceil((s + n - 1) / B) && okRun(s, n)) s0 = s; }
        else for (let s = 1; s + n - 1 <= c.size && !s0; s += B) if (okRun(s, n)) s0 = s;
        for (let s = t0; s + n - 1 <= c.size && !s0; s++) if (okRun(s, n)) s0 = s;
        if (!s0) return null;
        for (let f = s0; f < s0 + n; f++) used.add(f); top = Math.max(top, s0 + n - 1);
      }
      return top - t0 + 1;
    };
    /* half and half in whole buffers when every cable can have at least one (48 ports, three cables: 24 + 12 + 12, not 16 each); else as before */
    const halfParts = (order, cap) => {
      const parts = []; let R = cap;
      for (let i = 0; i < order.length; i++) {
        const c = order[i], k = order.length - i, rest = order.slice(i + 1).reduce((a, x) => a + x.fpt, 0);
        if (R < c.fpt + rest) return null;
        const a = i === order.length - 1 ? R : Math.min(Math.ceil(R / k / c.fpt) * c.fpt, R - rest);
        parts.push(a); R -= a;
      }
      return parts;
    };
    const term = new Map();
    pts.forEach(p => {
      if (!isEnd(p.id)) return;
      if (p.nap) { term.set(p.id, { T: [], split: '' }); return; } /* [E72] a NAP box: no window on the main (its drop fibers are whatever its leg gets; filled below) */
      const ex = p.status === 'existing', cap = capOf(p), M = U.get(p.id) || new Map(), t0 = ex ? 1 : Math.max(1, Math.round(+p.termFrom) || 1);
      const first = c => (M.get(c) || { first: Infinity }).first, T = [];
      const tbc = ex && isTbc(p.active), live = new Set((ex && !tbc ? parseRanges(p.active) : []).concat(holdOf(p)));
      /* [E40] the user's terminations: by cable end, in port order */
      const TM = Array.isArray(p.termMap) ? p.termMap : null, /* (an empty one: none terminated) */ tmOf = c => !TM ? null : TM.filter(x => x.key === c.key && +x.f >= 1 && +x.f <= c.size && +x.port >= 1 && +x.port <= cap).sort((a, b) => a.port - b.port);
      const taken = new Set(); if (TM) TM.forEach(x => { if (+x.port >= 1 && +x.port <= cap) taken.add(+x.port); });
      if (ex) {
        const inc = adj.get(p.id).map(e => e.c), old = inc.filter(c => c.status === 'existing').sort((x, y) => x.k - y.k);
        const nu = inc.filter(c => c.status !== 'existing').sort((x, y) => (first(x) - first(y)) || x.k - y.k);
        let port = 1;
        if (TM) { old.forEach(c => { const L = tmOf(c); T.push({ c, ports: L.map(x => +x.port), fibers: L.map(x => +x.f) }); }); port = 1; }
        else old.forEach((c, i) => { const part = Math.floor(cap / old.length) + (i < cap % old.length ? 1 : 0), n = Math.max(0, Math.min(c.size, part, cap - port + 1)); T.push({ c, ports: seq(port, n), fibers: seq(1, n) }); port += n; });
        nu.forEach((c, ni) => {
          const u = M.get(c) || { n: 0, ns: [] }, plain = Math.min(c.size, u.n), al = packNeed(c, 1, u.ns), got = [];
          /* lined up with the buffers when the FDU has the room (vacant ports past the existing cables' own, for this cable and the new ones after it) */
          let want = plain;
          if (al && al > plain) {
            let room = 0; for (let q = port; q <= cap; q++) if (!live.has(q)) room++;
            const after = nu.slice(ni + 1).reduce((a, x) => a + Math.min(x.size, (M.get(x) || { n: 0 }).n), 0);
            if (room >= al + after) want = al;
          }
          for (let q = port; q <= cap && got.length < want; q++) if (!live.has(q) && !taken.has(q)) got.push(q);
          if (got.length) port = got[got.length - 1] + 1;
          if (got.length < want) {
            /* the lowest run of vacant ports on the existing cables' windows; the existing fibers there are no longer on the FDU */
            const k = want - got.length, vac = [];
            T.forEach(t => { if (t.c.status === 'existing') t.ports.forEach(q => { if (!live.has(q)) vac.push(q); }); });
            vac.sort((x, y) => x - y);
            let pick = null;
            for (let i = 0; i + k - 1 < vac.length && !pick; i++) if (vac[i + k - 1] - vac[i] === k - 1) pick = vac.slice(i, i + k);
            if (!pick) pick = vac.slice(0, k);
            pick.forEach(q => { const t = T.find(x => x.c.status === 'existing' && x.ports.indexOf(q) >= 0), i = t.ports.indexOf(q); t.ports.splice(i, 1); t.fibers.splice(i, 1); got.push(q); });
            if (got.length < want) warn.push(label(p.id) + ': its ODF has only ' + got.length + ' vacant port' + (got.length === 1 ? '' : 's') + ' for ' + cdesc(c) + ', which needs ' + want + '.');
          }
          got.sort((x, y) => x - y); got.forEach(q => taken.add(q)); T.push({ c, ports: got, fibers: seq(1, got.length) });
        });
        T.forEach(t => { const on = new Set(t.fibers); for (let f = 1; f <= t.c.size; f++) if (!on.has(f)) t.c.avoid.add(f); });
      } else {
        /* a dummy NAP is the end of the job: it terminates only the cable its legs come in on; a cable that goes on beyond it is not spliced here */
        /* ([E17] demo 5: a dummy NAP no connection ends on, once connections are routed, terminates nothing: its fibers pass or are spliced) */
        const order = p.type === 'dnap' && !M.size && routed.length && !m.noVacRule ? [] : adj.get(p.id).map(e => e.c).filter(c => p.type !== 'dnap' || (M.size ? M.has(c) : !c.onward)).sort((x, y) => (first(x) - first(y)) || x.k - y.k);
        const split = p.split === 'need' || p.split === 'half' ? p.split : rules.split, need = order.length > 1 && split === 'need';
        let port = 1;
        if (TM) order.length = 0; /* [E40] the user's terminations only */
        if (TM) adj.get(p.id).forEach(e => { const L = tmOf(e.c); if (!L.length || T.some(t => t.c === e.c)) return; const on = new Set(L.map(x => +x.f)); for (let f = 1; f <= e.c.size; f++) if (!on.has(f)) e.c.avoid.add(f); T.push({ c: e.c, ports: L.map(x => +x.port), fibers: L.map(x => +x.f) }); });
        const halves = need ? null : halfParts(order, cap), plainOf = x => Math.min((M.get(x) || { n: 0 }).n, x.size - t0 + 1);
        order.forEach((c, i) => {
          let want = need ? (M.get(c) || { n: 0 }).n : halves ? halves[i] : Math.floor(cap / order.length) + (i < cap % order.length ? 1 : 0);
          if (need) {
            /* only what each leg uses, lined up with the buffers when the FDU has the room for it and for the cables after it */
            const al = packNeed(c, t0, (M.get(c) || { ns: [] }).ns), after = order.slice(i + 1).reduce((a, x) => a + plainOf(x), 0);
            if (al && al > want && port - 1 + al + after <= cap) want = al;
          }
          const n = Math.max(0, Math.min(want, cap - port + 1, c.size - t0 + 1)), fibers = seq(t0, n);
          for (let f = 1; f <= c.size; f++) if (f < t0 || f >= t0 + n) c.avoid.add(f);
          T.push({ c, ports: seq(port, n), fibers }); port += n;
        });
        term.set(p.id, { T, split: order.length > 1 ? split : '' });
      }
      if (ex) term.set(p.id, { T, split: '' });
      /* [E40] a fiber on a reserve or broken port: not for this work */
      const HS = new Set(holdOf(p)); if (HS.size) T.forEach(t => t.ports.forEach((q, i) => { if (HS.has(q)) t.c.avoid.add(t.fibers[i]); }));
      /* a window narrower than the cable: the FDU, not the cable, limits what can be used */
      T.forEach(t => { if (t.fibers.length < t.c.size) t.c.win.push({ id: p.id, cap, n: t.fibers.length, fib: t.fibers.slice() }); });
      /* the live ports before the work: their fibers are in use on the existing cable that holds them; not sure yet: noted on its cables */
      live.forEach(q => { const t = T.find(x => x.c.status === 'existing' && x.ports.indexOf(q) >= 0); if (t) { const f = t.fibers[t.ports.indexOf(q)]; t.c.taken.add(f); t.c.liveTubes.add(Math.ceil(f / t.c.fpt)); } });
      if (tbc) T.forEach(t => t.c.tbcAt.add(p.id)); /* its fibers (an existing cable) or its ports (a new cable) assume nothing is live there */
    });
    /* the pieces of one physical existing cable, cut at closures: a fiber live at either end is live along the whole cable */
    const phys = [];
    cables.forEach(c => { if (c.status !== 'existing') return; const g = phys.find(x => samePhys(x[0], c)); if (g) g.push(c); else phys.push([c]); });
    const physOf = c => phys.find(g => g.indexOf(c) >= 0) || [c];
    phys.forEach(g => {
      if (g.length < 2) return;
      const tk = new Set(), lt = new Set(), tb = new Set();
      g.forEach(c => { c.taken.forEach(f => tk.add(f)); c.liveTubes.forEach(t => lt.add(t)); c.tbcAt.forEach(id => tb.add(id)); });
      g.forEach(c => { tk.forEach(f => { if (f <= c.size) c.taken.add(f); }); lt.forEach(t => c.liveTubes.add(t)); tb.forEach(id => c.tbcAt.add(id)); });
    });

    /* [E35] (item 59) the joins found at a closure, as they are: their fibers in use on each piece and on along the same cable (through the
       closures it passes), so no leg takes them; P.found, traced through like a splice, drawn as an existing join */
    const foundM = new Map();
    if (!m.noFound) (m.found || []).forEach(fd => {
      const ca = cables.find(c => c.key === String(fd && fd.a && fd.a.k)), cb = cables.find(c => c.key === String(fd && fd.b && fd.b.k)); if (!ca || !cb || !byId.has(fd.at) || ca === cb) return;
      const n = Math.min((fd.a.f || []).length, (fd.b.f || []).length), fa = (fd.a.f || []).slice(0, n).map(Number), fb = (fd.b.f || []).slice(0, n).map(Number);
      if (!n || fa.some(f => !(f >= 1 && f <= ca.size)) || fb.some(f => !(f >= 1 && f <= cb.size))) return;
      const on = (c0, fs) => { let X = fd.at, c = c0; for (let k = 0; k < 64 && c; k++) { fs.forEach(f => { if (f <= c.size) { c.taken.add(f); c.liveTubes.add(Math.ceil(f / c.fpt)); } }); const Y = c.from === X ? c.to : c.from, nx = (adj.get(Y) || []).map(e => e.c).find(c2 => c2 !== c && samePhys(c, c2)); X = Y; c = nx; } };
      on(ca, fa); on(cb, fb);
      if (!foundM.has(fd.at)) foundM.set(fd.at, []); foundM.get(fd.at).push({ a: { c: ca, f: fa }, b: { c: cb, f: fb }, li: -1, st: 'tested', id: 'found', found: true, leg: { li: -1, id: 'found', a: ca.from === fd.at ? ca.to : ca.from, b: cb.from === fd.at ? cb.to : cb.from, state: 'tested', spare: true } });
    });

    /* the fibers: a hand-moved run (fix) first, where it is free; then every leg takes, on each cable, buffer first (the cable's fpt fibers per buffer):
       1. n <= fpt: the lowest run of n free fibers in a row inside ONE buffer; 2. n > fpt: the lowest run of n free fibers in a row from a buffer's first fiber;
       3. n <= fpt: n free fibers inside one buffer, not in a row (said in a warning); 4. last: the lowest n free fibers in a row across buffers
       (said, naming the buffers); then anything free. rules.tube 'fresh' tries 1-2 inside buffers with no live fiber first. */
    const tubeOf = (c, f) => Math.ceil(f / c.fpt), free = (c, f) => !c.taken.has(f) && !c.avoid.has(f);
    const bufName = t => FIBER[(t - 1) % 12].name.toLowerCase() + (t > 12 ? ' ' + t : '');
    const bufWords = (c, r) => { const ts = [...new Set(r.map(f => tubeOf(c, f)))].sort((x, y) => x - y).map(bufName); return 'the ' + (ts.length < 2 ? ts[0] + ' buffer' : ts.slice(0, -1).join(', ') + ' and ' + ts[ts.length - 1] + ' buffers'); };
    const rowOk = (c, s, n, ok) => { if (s < 1 || s + n - 1 > c.size) return false; for (let f = s; f < s + n; f++) if (!ok(f)) return false; return true; };
    const grab = (c, r, leg) => { r.forEach(f => { c.taken.add(f); if (leg) c.owner.set(f, leg); }); return r; };
    const freeCount = c => { let k = 0; for (let f = 1; f <= c.size; f++) if (free(c, f)) k++; return k; };
    /* not enough fibers: say whether the FDU's window or the cable itself is the limit */
    const shortWhy = (c, n, k) => {
      let all = 0; for (let f = 1; f <= c.size; f++) if (!c.taken.has(f)) all++;
      const w = all >= n && c.win.length ? c.win.slice().sort((x, y) => x.n - y.n)[0] : null;
      return { fdu: w, text: w ? 'the ' + w.cap + '-port ODF at ' + label(w.id) + ' ends only ' + w.n + ' fibers of ' + cdesc(c) + ', so only ' + k + ' of the ' + n + ' fibers are free.'
        : cwho(c) + ' has only ' + k + ' of the ' + n + ' fibers free.' };
    };
    /* rules 1-2: a run of n free fibers in a row inside one buffer (n <= fpt), or starting at a buffer's first fiber (n > fpt) */
    const inBuffer = (c, n, ok) => {
      if (n <= c.fpt) { for (let s = 1; s + n - 1 <= c.size; s++) if (tubeOf(c, s) === tubeOf(c, s + n - 1) && rowOk(c, s, n, ok)) return seq(s, n); }
      else for (let s = 1; s + n - 1 <= c.size; s += c.fpt) if (rowOk(c, s, n, ok)) return seq(s, n);
      return null;
    };
    /* rule 3: n free fibers inside one buffer, not in a row */
    const inOneBuffer = (c, n, ok) => {
      if (n > c.fpt) return null;
      for (let f0 = 1; f0 <= c.size; f0 += c.fpt) { const r = []; for (let f = f0; f < f0 + c.fpt && f <= c.size && r.length < n; f++) if (ok(f)) r.push(f); if (r.length === n) return r; }
      return null;
    };
    /* the FDU's ports, not the cable, are why no buffer fits: the cable has such a run, but part of it is not terminated on the FDU */
    const winWhy = (c, n) => {
      if (!c.win.length) return '';
      const r = inBuffer(c, n, f => !c.taken.has(f)); if (!r) return '';
      const w = c.win.find(x => r.some(f => x.fib.indexOf(f) < 0)) || c.win[0];
      return 'the ' + w.cap + '-port ODF at ' + label(w.id) + ' ends only ' + fmtRanges(w.fib, 'F') + ' of ' + cdesc(c);
    };
    const takeBlock = (c, n, leg) => {
      const any = f => free(c, f); let r;
      if (rules.tube === 'fresh' && c.liveTubes.size) {
        const fresh = f => free(c, f) && !c.liveTubes.has(tubeOf(c, f));
        if ((r = inBuffer(c, n, fresh))) return grab(c, r, leg);
        if ((r = inBuffer(c, n, any))) { say(leg, cwho(c) + ' has no unused buffer with ' + n + ' free fibers, so ' + fmtRanges(r, 'F') + ' opens ' + bufWords(c, r) + ', which has live fibers.'); return grab(c, r, leg); }
      } else if ((r = inBuffer(c, n, any))) return grab(c, r, leg);
      const ww = winWhy(c, n);
      if ((r = inOneBuffer(c, n, any))) { say(leg, (ww || 'no buffer of ' + cdesc(c) + ' has ' + n + ' free fibers in a row') + ', so ' + fmtRanges(r, 'F') + ' are taken from ' + bufWords(c, r) + ', not in a row.'); return grab(c, r, leg); }
      for (let s = 1; s + n - 1 <= c.size; s++) if (rowOk(c, s, n, any)) {
        r = seq(s, n);
        say(leg, (ww || (n <= c.fpt ? 'no buffer of ' + cdesc(c) + ' has ' + n + ' free fibers' : 'no ' + n + ' free fibers in a row start at a buffer of ' + cdesc(c))) + ', so ' + fmtRanges(r, 'F') + ' uses ' + bufWords(c, r) + '.');
        return grab(c, r, leg);
      }
      r = []; for (let f = 1; f <= c.size && r.length < n; f++) if (free(c, f)) r.push(f);
      const sh = r.length < n ? shortWhy(c, n, r.length) : null;
      say(leg, sh ? sh.text : (ww ? ww + ', so it uses ' : cwho(c) + ' has no ' + n + ' free fibers in a row; it uses ') + fmtRanges(r, 'F') + ' in ' + bufWords(c, r) + ', not in a row.');
      if (sh) r.lim = sh.fdu;
      return grab(c, r, leg);
    };
    /* a fixed run: a number is a run moved by hand (its first fiber); a range ('F7-12') is a run locked when the drawing was issued (exported) */
    const fixAt = (leg, c) => {
      const fx = leg.L.fix; if (!fx || typeof fx !== 'object') return null;
      let v = fx[c.key]; if ((v == null || v === '') && c.named) v = fx[c.name]; if (v == null || v === '') return null;
      if (typeof v === 'number') return v >= 1 ? { start: Math.round(v), hand: true } : null;
      const list = parseRanges(v).filter(f => f >= 1); if (!list.length) return null;
      return /[-,]/.test(String(v)) ? { start: list[0], list, hand: false } : { start: list[0], hand: true };
    };
    /* fibers that are free on the cable but not terminated on an FDU at its end (a smaller FDU, a narrower window): past that FDU, not taken */
    const pastWin = (c, fs) => { if (!fs.length || fs.some(f => c.taken.has(f))) return ''; const w = c.win.find(x => fs.some(f => x.fib.indexOf(f) < 0)); return w ? 'past the ' + w.cap + '-port ODF at ' + label(w.id) + ' (it ends only ' + fmtRanges(w.fib, 'F') + ')' : ''; };
    const owner = (c, r) => { const ls = []; r.forEach(f => { const o = c.owner.get(f); if (o && ls.indexOf(o) < 0) ls.push(o); }); return ls.length ? ' (' + ls.map(o => 'Leg ' + (o.li + 1)).join(', ') + ')' : ''; };
    /* first every fixed run holds its own fibers (a locked run at the size it was issued, a hand-moved run its first fiber), so a leg that grows
       never pushes another leg off fibers already issued to it; then each grows to its size where the next fibers are free, or is moved */
    routed.forEach(leg => leg.path.forEach(s => {
      const fx = fixAt(leg, s.c); if (!fx) return;
      const want = seq(fx.start, leg.n), core = fx.list ? fx.list.slice(0, leg.n) : [fx.start];
      if (fx.start + (fx.list ? 0 : leg.n - 1) > s.c.size || core.some(f => f > s.c.size)) { say(leg, fmtRanges(want, 'F') + ' on ' + cdesc(s.c) + ' runs past the end of the cable, so the app chose other fibers.'); return; }
      if (!core.every(f => free(s.c, f))) { const pw = pastWin(s.c, core.filter(f => !free(s.c, f))); say(leg, fmtRanges(fx.list ? core : want, 'F') + ' on ' + cdesc(s.c) + (fx.hand ? '' : ' (locked at export)') + (pw ? ' is ' + pw : ' is not free' + owner(s.c, core)) + ', so the app chose other fibers.'); return; }
      s.fx = fx; s.free = freeCount(s.c); s.f = grab(s.c, core, leg);
    }));
    routed.forEach(leg => leg.path.forEach(s => {
      if (!s.fx) return;
      const need = leg.n - s.f.length, next = need > 0 ? seq(Math.max.apply(null, s.f) + 1, need) : [];
      if (next.every(f => f <= s.c.size && free(s.c, f))) { s.f = s.f.concat(grab(s.c, next, leg)); s.fixed = true; s.locked = !s.fx.hand; }
      else {
        const was = s.fx.hand ? seq(s.fx.start, leg.n) : s.f.slice(), by = owner(s.c, next.filter(f => f <= s.c.size));
        s.f.forEach(f => { s.c.taken.delete(f); s.c.owner.delete(f); }); s.f = null; s.moved = was;
        const pw = next.some(f => f > s.c.size) ? '' : pastWin(s.c, next.filter(f => !free(s.c, f)));
        s.why = s.fx.hand ? fmtRanges(was, 'F') + ' on ' + cdesc(s.c) + ' is ' + (pw || 'not free' + by) + ', so the app chose other fibers.'
          : 'it now has ' + leg.n + ' fibers, but ' + fmtRanges(next, 'F') + ' next to its locked ' + fmtRanges(was, 'F') + ' on ' + cdesc(s.c) + (next.some(f => f > s.c.size) ? ' run past the end of the cable' : pw ? ' are ' + pw : ' are taken' + by) + ', so the app moved this leg';
      }
    }));
    /* [E72] (stage 39, item 149) a fiber of the main dropped at a NAP box is not used past it (the main's other fibers keep their numbers through
       the box, never spliced over to it): on the same cable's pieces beyond the box (through the closures and boxes it passes) it is left */
    const napDark = leg => { const N = byId.get(leg.b), s = leg.path[leg.path.length - 1]; if (leg._dark || !N || !N.nap || !s || !s.f || !s.f.length) return; leg._dark = true;
      let X = leg.b, c = s.c; for (let k = 0; k < 64; k++) { const c2 = (adj.get(X) || []).map(e => e.c).find(o => o !== c && oneCable(o, c)); if (!c2) return;
        s.f.forEach(f => { if (f <= c2.size && !c2.taken.has(f)) c2.avoid.add(f); }); const Y = c2.from === X ? c2.to : c2.from; X = Y; c = c2; } };
    routed.forEach(leg => { if (leg.path.every(s => s.f)) napDark(leg); });
    routed.forEach(leg => { leg.path.forEach(s => {
      if (s.f) return;
      s.free = freeCount(s.c); s.f = takeBlock(s.c, leg.n, leg); s.lim = s.f.lim || null;
      if (s.why) say(leg, s.fx.hand ? s.why : s.why + ' to ' + (fmtRanges(s.f, 'F') || 'no fibers') + '.');
    }); napDark(leg); });
    routed.forEach(leg => leg.path.forEach(s => { if (s.fixed && rules.tube === 'fresh' && s.f.some(f => s.c.liveTubes.has(tubeOf(s.c, f)))) say(leg, fmtRanges(s.f, 'F') + ' on ' + cdesc(s.c) + ' opens a buffer with live fibers.'); }));

    const nodeSp = new Map(), ends = new Map(), paths = [], push = (M, k, v) => { if (!M.has(k)) M.set(k, []); M.get(k).push(v); };
    routed.forEach(leg => {
      const segs = leg.path, li = leg.li, st = leg.state, id = leg.id, z = segs.length - 1;
      segs.forEach(s => s.c.links.push({ li, f: s.f, st, id }));
      for (let i = 0; i < z; i++) push(nodeSp, segs[i].to, { a: { c: segs[i].c, f: segs[i].f }, b: { c: segs[i + 1].c, f: segs[i + 1].f }, li, st, id, leg });
      push(ends, leg.a, { c: segs[0].c, f: segs[0].f, li, other: leg.b, st, id }); push(ends, leg.b, { c: segs[z].c, f: segs[z].f, li, other: leg.a, st, id });
      paths.push({ li, a: leg.a, b: leg.b, n: leg.n, segs, st, id });
    });
    /* [E72] (stage 39, item 149) a NAP box's splitters: the fibers of the main its leg drops there, on its ports in order (port 1: splitter 1's input) */
    /* [E75] (stage 40, item 153) then the outputs a leg takes on from it (an LCP feeding the boxes after it): ports n + 1 on, in the order of its legs */
    pts.forEach(p => { if (!p.nap) return; let q = 1; const T = [], E = ends.get(p.id) || [], one = e => { if (!e.f.length) return; T.push({ c: e.c, ports: seq(q, e.f.length), fibers: e.f.slice() }); q += e.f.length; };
      const isOut = e => { const o = byId.get(e.other); return !!(p.nap.lcp && o && o.nap && !o.nap.lcp); }; /* (a leg from an LCP to a box after it, whichever way round) */
      E.filter(e => !isOut(e)).forEach(one); q = Math.max(q, (p.nap.n || 1) + 1); E.filter(isOut).forEach(one); term.set(p.id, { T, split: '' }); });
    /* [E5] (demo 2) splices given by hand that no connection uses yet (a spare, kept for later, joined for the future: the owner, 4 Dec, "the user should
       have the freedom to connect and disconnect fiber as necessary both for the current build as well as for the future"): model.spares [{ at: closure,
       a: { k: cable id, f: [fibers] }, b: { k, f }, st }], drawn as joined at that closure (its fibers working fibers of both cables, its look its state's),
       said toward the far ends of the two cables; no FDU end, no connection row */
    const hand = []; /* (beta 7.62: each splice made by hand, to carry it on along its cables below) */
    (m.spares || []).forEach((sp, si) => {
      if (!sp || !byId.has(sp.at)) return; /* ([E81] (beta 8.2, the owner: "allow splicing to a different cable acting as a closure all inside the ODF") at an ODF too: drawn inside its box, as in a dummy NAP) */ const ca = cables.find(c => c.key === String(sp.a && sp.a.k)), cb = cables.find(c => c.key === String(sp.b && sp.b.k)); if (!ca || !cb) return;
      const n = Math.min((sp.a.f || []).length, (sp.b.f || []).length), fa = (sp.a.f || []).slice(0, n).map(Number), fb = (sp.b.f || []).slice(0, n).map(Number); if (!n || fa.some(f => !(f >= 1 && f <= ca.size)) || fb.some(f => !(f >= 1 && f <= cb.size))) return;
      const st = STATES.indexOf(sp.st) >= 0 ? sp.st : 'tested', far = c => c.from === sp.at ? c.to : c.from, id = 'spare' + (si + 1), leg = { li: -1, id, a: far(ca), b: far(cb), state: st, spare: true };
      ca.links.push({ li: -1, f: fa, st, id }); cb.links.push({ li: -1, f: fb, st, id }); fa.forEach(f => ca.taken.add(f)); fb.forEach(f => cb.taken.add(f));
      push(nodeSp, sp.at, { a: { c: ca, f: fa }, b: { c: cb, f: fb }, li: -1, st, id, leg }); hand.push({ at: sp.at, ca, cb, fa, fb, st, id, leg });
    });
    /* [E8] (demo 3) a fiber that goes on in the same fiber of the same cable at a closure is not cut there, so it is no splice: P.thru, drawn straight
       through the closure with no splice dot, and the closure says what it splices without it (demo 2: a splice F1 to F1) */
    const thru = new Map();
    /* [E16] (demo 5, the owner: "dummy NAP or hybrid closures needs straight splicing every 2km and 4km respectively ... there will be splicing but
       straight splicings") the main cut at a closure or a dummy NAP and spliced fiber to fiber in order: its fibers no connection uses are no link
       (model.straight, not model.spares: a 72C would be 72 lanes); the same fiber going on is drawn through with a splice dot, said STRAIGHT SPLICED */
    const strM = new Map();
    if (!m.noStraight) (m.straight || []).forEach(sx => {
      const ca = cables.find(c => c.key === String(sx.a)), cb = cables.find(c => c.key === String(sx.b)); if (!ca || !cb || !byId.has(sx.at)) return;
      strM.set(sx.at, { A: ca, B: cb, f: (sx.f || []).map(Number), all: (sx.all || sx.f || []).map(Number).sort((x, y) => x - y) });
    });
    const strOn = (id, a, b) => { const q = strM.get(id); return !!q && ((q.A === a && q.B === b) || (q.A === b && q.B === a)); };
    /* (beta 7.62; the owner, 18 Dec: "BEFORE AND AFTER SPLICING DESTROYS THE CLOSURE CONNECTIONS AND THE ODF PORTS IS NOT SHOWN": an ODF, a new
       72C to a closure, a 12C on from it through dummy NAPs straight spliced F1-12; the 72C's F1-12 spliced by hand to the 12C's at the closure,
       then the first dummy NAP drew nothing inside, the next piece started cut, and the ODF lost its ports' words) a splice made by hand goes
       on with its two cables: past each one's far end, through a closure or a dummy NAP where that cable is straight spliced (model.straight)
       or goes on uncut (the same cable), its fibers are on the next piece too, fiber for fiber, as far as they really go: to a site (its ODF
       terminates them), an end, a cut, or fibers some other work uses there. Where the same cable goes on they pass as a connection's do
       (P.thru: a splice dot where straight spliced); on another cable straight spliced to it, a splice. Its two ends are said where they
       really are (labels toward them, the ODF's rows). model.noHandCarry: as before */
    const cutM = new Map(); (m.cuts || []).forEach(x => { if (x && byId.has(x.at)) push(cutM, x.at, { k: (x.k || []).map(String), f: (x.f || []).map(Number) }); }); /* (the main's fibers cut there, not straight spliced: model.cuts) */
    if (!m.noHandCarry) hand.forEach(h => {
      const reach = [h.at, h.at], back = [];
      [[h.ca, h.fa, 0], [h.cb, h.fb, 1]].forEach(([c0, f0, side]) => {
        let X = h.at, c = c0, fs = f0.slice(); const seen = new Set([c0, h.ca, h.cb]);
        for (let k = 0; k < 256; k++) {
          const Y = c.from === X ? c.to : c.from, py = byId.get(Y); reach[side] = Y;
          if (!py || /^off:/.test(Y) || (py.type !== 'closure' && py.type !== 'dnap') || py.meet || py.bypass || (py.type === 'dnap' && m.dnapEnd)) break;
          const used = new Set(), mark = (x, L) => { if (x.c === c) x.f.forEach(f => used.add(f)); };
          (nodeSp.get(Y) || []).forEach(q => { mark(q.a); mark(q.b); }); (ends.get(Y) || []).forEach(e => mark(e)); (foundM.get(Y) || []).forEach(q => { mark(q.a); mark(q.b); }); (cutM.get(Y) || []).forEach(x => { if (x.k.indexOf(c.key) >= 0) x.f.forEach(f => used.add(f)); });
          /* (fibers on its ports' window end there: at a dummy NAP only those on its pigtails, as its box draws them) */
          const tm = term.get(Y), pig = py.type === 'dnap' && !m.noPigtails ? (+py.pig > 0 ? Math.round(+py.pig) : 0) : Infinity;
          if (tm && tm.T) tm.T.forEach(t => { if (t.c === c) t.fibers.forEach((f, i) => { if (t.ports[i] <= pig) used.add(f); }); });
          const q = strM.get(Y); let c2 = null, ok = [];
          if (q && (q.A === c || q.B === c)) { c2 = q.A === c ? q.B : q.A; ok = fs.filter(f => q.all.indexOf(f) >= 0); }
          else { const on = adj.get(Y).map(e => e.c).filter(x => x !== c && oneCable(x, c)); if (on.length === 1) { c2 = on[0]; ok = fs.slice(); } }
          if (!c2 || seen.has(c2)) break;
          ok = ok.filter(f => !used.has(f) && f >= 1 && f <= c2.size && !c2.taken.has(f)); if (!ok.length) break;
          c2.links.push({ li: -1, f: ok, st: h.st, id: h.id }); ok.forEach(f => c2.taken.add(f));
          const e = { a: { c, f: ok }, b: { c: c2, f: ok }, li: -1, st: h.st, id: h.id, hand: side }; push(nodeSp, Y, e); back.push(e);
          seen.add(c2); X = Y; c = c2; fs = ok;
        }
      });
      /* (its far ends where its fibers really end; a piece on the first cable's side runs toward the second's end, and the other way) */
      h.leg.a = reach[0]; h.leg.b = reach[1];
      const rev = Object.assign({}, h.leg, { a: h.leg.b, b: h.leg.a }); back.forEach(e => { e.leg = e.hand === 1 ? h.leg : rev; });
    });
    if (!m.noThru) nodeSp.forEach((L, id) => {
      const keep = [];
      L.forEach(sp => {
        if (!oneCable(sp.a.c, sp.b.c)) { keep.push(sp); return; }
        const pick = I => Object.assign({}, sp, { a: { c: sp.a.c, f: I.map(i => sp.a.f[i]) }, b: { c: sp.b.c, f: I.map(i => sp.b.f[i]) } });
        const cutI = [], thrI = []; sp.a.f.forEach((fa, i) => (fa === sp.b.f[i] ? thrI : cutI).push(i));
        if (thrI.length) push(thru, id, Object.assign(pick(thrI), strOn(id, sp.a.c, sp.b.c) ? { str: true } : {})); if (cutI.length) keep.push(pick(cutI));
      });
      nodeSp.set(id, keep);
    });
    /* a dummy NAP is the end of the job (the owner, 16 Nov): the cables that go on from it with no leg on them are not spliced in this work,
       and what they reach (a site, an ODF, the end of the map) is drawn plainly, by its name, not as a homing. A new cable no leg uses is not
       spliced either (spare: NOT SPLICED · FOR FUTURE), once the work has a leg. */
    const legPts = new Set(), beyond = new Set(), onward = new Set();
    routed.forEach(leg => leg.path.forEach(s => { legPts.add(s.from); legPts.add(s.to); }));
    legs.forEach(leg => { if (leg.state === 'future' && !leg.bad) { legPts.add(leg.a); legPts.add(leg.b); } });
    /* (before the work has a leg, the cables the model marks as going on from a dummy NAP, c.onward, and what they reach) */
    pts.forEach(d => {
      if (d.type !== 'dnap') return; const led = (ends.get(d.id) || []).length;
      if (!led && !adj.get(d.id).some(e => e.c.onward)) return;
      const q = [d.id];
      while (q.length) { const u = q.shift(); adj.get(u).forEach(e => { if (e.c.links.length || onward.has(e.c) || (!led && !e.c.onward)) return; onward.add(e.c); if (e.o !== d.id && !legPts.has(e.o) && !beyond.has(e.o) && (led || typ(e.o) !== 'dnap')) { beyond.add(e.o); q.push(e.o); } }); }
    });
    /* (past the job's end, a second dummy NAP is outside the job too, and so is what lies past it; once the work has legs, so is a dummy NAP
       no leg reaches: no FDU block, no capped fibers, its cables NOT SPLICED) */
    if (routed.length) pts.forEach(d => { if (d.type === 'dnap' && !(ends.get(d.id) || []).length && !legPts.has(d.id)) beyond.add(d.id); });
    const spare = new Set(routed.length ? cables.filter(c => c.status !== 'existing' && !c.links.length) : [...onward].filter(c => c.status !== 'existing'));

    /* future legs: a second cable into the new FDU, later. It takes no fibers or ports; the new FDU lists it as xx-xx (<its cable>-LX) */
    const futures = [];
    legs.forEach(leg => {
      if (leg.state !== 'future' || leg.bad) return;
      const from = isNew(leg.a) || !isNew(leg.b) ? leg.a : leg.b, to = from === leg.a ? leg.b : leg.a;
      let name = '';
      if (rules.future === 'cable') {
        if (leg.L.cable) name = String(leg.L.cable);
        else {
          const inc = adj.get(from).map(e => e.c), base = inc.filter(c => c.status !== 'existing' && c.named)[0] || inc.filter(c => c.named)[0];
          name = base ? stem(base.name) + '-LX' : 'TBF';
          if (base) { const n0 = name; let k = 2; while (futures.some(x => x.name === name)) name = n0 + k++; }
        }
      }
      leg.future = { from, to, name }; futures.push({ id: leg.id, li: leg.li, from, to, name, n: leg.n });
    });

    /* each end's FDU block: an existing one as it was before the work; a new one with its windows */
    const sites = new Map();
    pts.forEach(p => {
      if (!isEnd(p.id)) return;
      const W = term.get(p.id) || { T: [], split: '' }, T = W.T, E = ends.get(p.id) || [], cap = capOf(p);
      /* (beta 7.76: an LCP feeding two NAPs or more on one cable has a group of outputs for each there: the fiber's own group, not the first; the boxes past
         the first had no output, on the drawing, in the CONNECTIONS and in the FTP. model.outs1: as before) */
      const portOf = (c, f) => { const t = T.find(x => x.c === c && (m.outs1 || x.fibers.indexOf(f) >= 0)), i = t ? t.fibers.indexOf(f) : -1; return i >= 0 ? t.ports[i] : null; };
      const es = E.map(e => Object.assign({}, e, { ports: e.f.map(f => portOf(e.c, f)) }));
      const portsOf = st => es.filter(e => e.st === st).reduce((a, e) => a.concat(e.ports.filter(x => x != null)), []).sort((x, y) => x - y);
      const working = portsOf('tested'), reserved = portsOf('spliced');
      if (p.status === 'existing') {
        const tbc = isTbc(p.active), before = tbc ? [] : parseRanges(p.active).filter(q => q <= cap), after = new Set(before.concat(working, reserved, holdOf(p)));
        sites.set(p.id, { cap, existing: true, tbc, tbf: isTbf(p.active), tbfN: tbfN(p.active), before, active: before, vacant: tbc ? [] : seq(1, cap).filter(q => before.indexOf(q) < 0), spare: seq(1, cap).filter(q => !after.has(q)), term: T, split: '', working, reserved, ends: es, future: [] });
        /* only where this work cuts or ends: a leg ends here, or a leg uses the physical cable that ends here */
        const asks = E.length > 0 || adj.get(p.id).some(e => e.c.status === 'existing' && physOf(e.c).some(x => x.links.length));
        sites.get(p.id).asks = asks;
        if (tbc && asks && !isTbf(p.active)) warn.push(label(p.id) + ': its live ports are not confirmed yet. Check them on site before cutting.');
      } else {
        /* [E27] (Beta 7.33, the owner: "dummy nap was set to have 8 pigtails but details says P1-P24. It should say, CAPACITY: 8, ODF PORTS:
           P1-P8") a dummy NAP's ports are only its pigtails, P1 to its pig (point.pig, else the highest port its connections end on); the rest of
           its fibers are not ports (spliced, passed or left), so they leave its window here (the assignment above kept them) */
        let Tn = T, pig = null;
        if (p.type === 'dnap' && !m.noPigtails) {
          pig = Math.min(cap, Math.max(+p.pig > 0 ? Math.round(+p.pig) : 0, 0, ...es.reduce((a, e) => a.concat(e.ports.filter(x => x != null)), [])));
          Tn = T.map(t => { const k = t.ports.map((q, i) => q <= pig ? i : -1).filter(i => i >= 0); return Object.assign({}, t, { ports: k.map(i => t.ports[i]), fibers: k.map(i => t.fibers[i]) }); }).filter(t => t.ports.length);
        }
        sites.set(p.id, { cap, existing: false, term: Tn, split: W.split, termPorts: Tn.reduce((a, t) => a.concat(t.ports), []), working, reserved, ends: es, pig, future: futures.filter(x => x.from === p.id || x.to === p.id).map(x => x.name) });
      }
      /* [E40] reserve and broken ports as the user set them; with terminations set, the pigtails no fiber reaches */
      { const st = sites.get(p.id); if (st) { const on = new Set(st.term.reduce((a, t) => a.concat(t.ports), [])), n = st.pig != null ? st.pig : cap;
        st.hold = (p.hold || []).map(Number).filter(q => q >= 1 && q <= n); st.broken = (p.broken || []).map(Number).filter(q => q >= 1 && q <= n);
        st.unterm = Array.isArray(p.termMap) ? seq(1, n).filter(q => !on.has(q) && st.broken.indexOf(q) < 0 && st.hold.indexOf(q) < 0 && (st.before || []).indexOf(q) < 0) : [];
        st.pnote = portNotes(p.pnote, st.hold, st.broken); } } /* [E58] */
    });
    const futEnd = new Set(); futures.forEach(x => { futEnd.add(x.from); futEnd.add(x.to); });
    pts.forEach(p => { if (!adj.get(p.id).length && !futEnd.has(p.id)) warn.push(label(p.id) + ' has no cable yet.'); });
    if (stage === 'built') legs.forEach(leg => {
      const t = leg.test || {}; if (leg.state === 'tested' && leg.path && !t.date && (t.loss == null || t.loss === '')) say(leg, 'add its test date and loss for the As-Built (Mark tested).');
      if (leg.state === 'tbc' && leg.path) say(leg, 'its test status is to be confirmed: tested end to end now, or spliced only.');
    });

    const P = { m, warn, rules, stage, pts, byId, label, cables, adj, paths, nodeSp, thru, ends, sites, fpt, futures, beyond, onward, spare, str: strM, found: foundM, cutM };
    /* [E12] (demo 6, the owner: "TBF is on the closure splicing details in replacement to the fiber shown") model.ctbf: [{ at: a closure or dummy
       NAP, key: a cable piece there, kind: 'active' | 'spare', n }]: the fibers a connection uses there not known yet: TBF printed in their place
       on that side (model.noCtbf: as before). The fibers are still given out (the splice count and the BOQ know how many, not which) */
    P.ctbf = new Map((m.noCtbf ? [] : m.ctbf || []).map(t => [t.at + '|' + t.key, t]));
    e2eOf(P); /* [E69] */
    /* for a page: the legs, the closures, the FDUs and the cables in plain data */
    P.legs = legs.map(leg => {
      const path = leg.path || [], w = legWords(leg, stage), via = path.slice(0, -1).map(s => s.to);
      const ports = id => { const s = sites.get(id); return s ? s.ends.filter(e => e.li === leg.li).reduce((a, e) => a.concat(e.ports.filter(x => x != null)), []).sort((x, y) => x - y) : []; };
      const pA = ports(leg.a), pB = ports(leg.b);
      const fibers = path.map(s => {
        const ok = s.f.length >= leg.n, r = fmtRanges(s.f, 'F'), tb = [...s.c.tbcAt], lim = !ok && s.lim ? s.lim : null;
        return { cable: s.c.name, key: s.c.key, desc: cdesc(s.c), from: s.f.length ? Math.min.apply(null, s.f) : null, to: s.f.length ? Math.max.apply(null, s.f) : null, list: s.f.slice(), text: r, ends: [s.from, s.to],
          existing: s.c.status === 'existing', fpt: s.c.fpt, buffers: [...new Set(s.f.map(f => tubeOf(s.c, f)))].sort((x, y) => x - y), fixed: !!s.fixed, locked: !!s.locked, hand: !!(s.fixed && s.fx && s.fx.hand), moved: s.moved ? fmtRanges(s.moved, 'F') : '', free: s.free, ok,
          tbc: tb, tbcNames: tb.map(label), limit: lim ? { id: lim.id, name: label(lim.id), cap: lim.cap, n: lim.n } : null,
          say: ok ? (tb.length ? 'Not confirmed: ' + r + ' assumes nothing is live at ' + tb.map(label).join(' and ') : 'Enough free fibers: ' + r)
            : lim ? 'Not enough free fibers: the ' + lim.cap + '-port ODF at ' + label(lim.id) + ' ends only ' + lim.n + ' fibers of ' + cdesc(s.c) : 'Not enough free fibers on ' + cdesc(s.c) + ': only ' + s.free + ' free' };
      });
      const live = !leg.bad && leg.state !== 'future' && !!leg.path, short = live && fibers.some(f => !f.ok) ? { have: Math.min.apply(null, fibers.map(f => f.list.length)), need: leg.n } : null;
      const confirm = []; fibers.forEach(f => f.tbcNames.forEach(x => { if (confirm.indexOf(x) < 0) confirm.push(x); }));
      const status = (leg.state === 'future' ? w[0] + (w[1] ? ' · ' + w[1] : '') : w[0] + (w[1] ? ' · ' + w[1] : '') + (short ? ' · NOT ENOUGH FREE FIBERS (' + short.have + ' OF ' + short.need + ')' : '') + (confirm.length ? (fibers.every(f => f.tbc.every(id => (sites.get(id) || {}).tbf)) ? ' · PORTS TBF' : ' · LIVE PORTS TBC') : ''));
      return { short, confirm, status, id: leg.id, index: leg.li, label: 'LEG ' + (leg.li + 1), a: leg.a, b: leg.b, aName: label(leg.a), bName: label(leg.b), n: leg.n, state: leg.state, look: lookOf(leg.state, stage),
        home: leg.future ? leg.future.to : isNew(leg.b) && !isNew(leg.a) ? leg.a : leg.b, routed: !!leg.path, bad: !!leg.bad, ok: !leg.bad && (leg.state === 'future' || !!leg.path && fibers.every(f => f.ok)),
        fibers, portA: fmtRanges(pA), portB: fmtRanges(pB), portsA: pA, portsB: pB, via, viaNames: via.map(label), words: w[0] + (w[1] ? ' · ' + w[1] : ''), tag: w,
        test: leg.test, futureCable: leg.future ? leg.future.name : null, warnings: leg.warn.slice() };
    });
    P.closures = pts.filter(p => p.type === 'closure' && !p.meet).map(p => ({
      id: p.id, name: label(p.id), status: p.status === 'existing' ? 'existing' : 'new', coords: String(p.coords || '').trim(), kind: adj.get(p.id).length ? spliceKind(P, p.id) : '',
      splices: (nodeSp.get(p.id) || []).map(s => ({ leg: s.id, state: s.st, a: { cable: s.a.c.name, fibers: fmtRanges(s.a.f, 'F') }, b: { cable: s.b.c.name, fibers: fmtRanges(s.b.f, 'F') },
        words: (fmtRanges(s.a.f, 'F') || 'no fibers') + ' of ' + s.a.c.name + ' → ' + (fmtRanges(s.b.f, 'F') || 'no fibers') + ' of ' + s.b.c.name + ', toward ' + up(label(s.leg.b)) })),
      through: passThrough(P, p.id).map(x => ({ cables: [x.A.name, x.B.name], fibers: x.fibers, text: fmtRanges(x.fibers, 'F') }))
    }));
    P.fdus = pts.filter(p => isEnd(p.id)).map(p => {
      const s = sites.get(p.id);
      return { id: p.id, name: label(p.id), type: p.type, existing: s.existing, cap: s.cap, tbc: !!s.tbc, asks: !!s.asks, active: s.existing ? s.before.slice() : [], split: s.split, future: s.future.slice(), beyond: beyond.has(p.id),
        windows: s.term.map(t => ({ cable: t.c.name, key: t.c.key, ports: t.ports.slice(), fibers: t.fibers.slice() })),
        legs: s.ends.map(e => ({ leg: e.id, state: e.st, cable: e.c.name, key: e.c.key, ports: e.ports.filter(x => x != null), fibers: e.f.slice() })) };
    });
    P.cableInfo = cables.map(c => ({ key: c.key, name: c.name, named: c.named, from: c.from, to: c.to, size: c.size, fpt: c.fpt, status: c.status, fid: hasFid(c) ? String(c.fid) : '',
      live: c.live.slice(), liveAtFdu: [...c.taken].filter(f => c.live.indexOf(f) < 0 && !c.links.some(l => l.f.indexOf(f) >= 0)).sort((x, y) => x - y),
      outside: [...c.avoid].sort((x, y) => x - y), legs: c.links.map(l => ({ leg: l.id, state: l.st, fibers: l.f.slice() })), free: freeCount(c), spare: spare.has(c), onward: onward.has(c) }));
    P.warnings = [...new Set(warn)];
    return P;
  }
  /* the fibers a cable uses at a point: its side of the splices there, or its link ends */
  function fibersAt(P, id, c) {
    const out = []; (P.nodeSp.get(id) || []).concat(fdAt(P, id)).forEach(s => { if (s.a.c === c) out.push(...s.a.f); if (s.b.c === c) out.push(...s.b.f); });
    (P.ends.get(id) || []).forEach(e => { if (e.c === c) out.push(...e.f); }); return out;
  }
  /* a cable's fibers at a closure, one group per direction (the leg's end beyond the closure) and per look */
  function labelsAt(P, id, c) {
    const L = [], out = [];
    /* ([E60] oc: the cable each is spliced into there) */
    (P.nodeSp.get(id) || []).concat((P.thru && P.thru.get(id)) || []).forEach(s => { if (s.a.c === c) L.push({ f: s.a.f, dir: s.leg.b, st: s.st, id: s.id, oc: s.b.c }); if (s.b.c === c) L.push({ f: s.b.f, dir: s.leg.a, st: s.st, id: s.id, oc: s.a.c }); });
    (P.ends.get(id) || []).forEach(e => { if (e.c === c) L.push({ f: e.f, dir: e.other, st: e.st, id: e.id, oc: null }); });
    /* [E69] a fiber that runs end to end from site to site outside a connection: said toward the site it reaches, with the connection's fibers
       going there (one run: F1-12), else a run of its own; those passing here uncut (a closure's express) too */
    const E = P.e2eAt || new Map(), ek = f => id + '|' + c.key + '|' + f, X = [], has = new Set();
    L.forEach(x => { const keep = []; x.f.forEach(f => { has.add(f); const d = E.get(ek(f)); if (d && d !== x.dir) X.push({ f: [f], dir: d, st: x.st, id: x.id, oc: x.oc }); else keep.push(f); }); x.f = keep; });
    (P.e2e || []).forEach(q => q.hops.forEach(h => { if (h.at !== id) return; [[h.c, h.f, q.b, h.c2], [h.c2, h.f2, q.a, h.c]].forEach(([c1, f1, d, o]) => { if (c1 === c && !has.has(f1)) { has.add(f1); X.push({ f: [f1], dir: d, st: 'planned', id: 'e2e', oc: o }); } }); }));
    L.filter(x => x.f.length).forEach(x => { const lk = lookOf(x.st, P.stage), g = out.find(y => y.dir === x.dir && y.look === lk); if (g) { g.f = g.f.concat(x.f); if (g.ids.indexOf(x.id) < 0) g.ids.push(x.id); if (g.oc.indexOf(x.oc) < 0) g.oc.push(x.oc); } else out.push({ f: x.f.slice(), dir: x.dir, look: lk, id: x.id, ids: [x.id], oc: [x.oc] }); });
    X.forEach(x => { const g = out.find(y => y.dir === x.dir && !y.e2e) || out.find(y => y.dir === x.dir); if (g) g.f = g.f.concat(x.f); else out.push({ f: x.f.slice(), dir: x.dir, look: lookOf(x.st, P.stage), id: x.id, ids: [x.id], oc: [x.oc], e2e: true }); });
    out.forEach(g => { g.f = [...new Set(g.f)].sort((u, v) => u - v); }); /* ([E56] ids: the connections a line holds) */
    out.sort((x, y) => Math.min.apply(null, x.f) - Math.min.apply(null, y.f));
    const seen = new Map(); out.forEach(g => { g.pk = twinOf(seen, g.dir); }); /* (beta 7.57, E2: its piece named by where its fibers go) */
    return out;
  }
  /* pieces of one physical existing cable at a closure: the fibers not cut there pass straight through */
  /* [E35] the joins found at a closure (P.found), and in words: AS FOUND F2→F3, F3→F5 (each piece's fiber; runs in a row as ranges) */
  const fdAt = (P, id) => (P.found && P.found.get(id)) || [];
  const foundTxt = (P, id) => {
    const pr = []; fdAt(P, id).forEach(s => s.a.f.forEach((fa, i) => pr.push([fa, s.b.f[i]]))); if (!pr.length) return '';
    pr.sort((x, y) => x[0] - y[0]); const g = [];
    pr.forEach(q => { const l = g[g.length - 1]; if (l && q[0] === l[1] + 1 && q[1] === l[3] + 1) { l[1] = q[0]; l[3] = q[1]; } else g.push([q[0], q[0], q[1], q[1]]); });
    const t = g.map(x => (x[0] === x[1] ? 'F' + x[0] : 'F' + x[0] + '-' + x[1]) + '→' + (x[2] === x[3] ? 'F' + x[2] : 'F' + x[2] + '-' + x[3]));
    return 'AS FOUND ' + (t.length > 6 ? t.slice(0, 6).join(', ') + ' …' : t.join(', '));
  };
  function passThrough(P, id) {
    const inc = (P.adj.get(id) || []).map(e => e.c), out = [], used = new Set();
    const ty = (P.byId.get(id) || {}).type; if ((ty !== 'closure' || P.byId.get(id).meet) && (P.m.dnapEnd || ty !== 'dnap')) return out;
    for (let i = 0; i < inc.length; i++) for (let j = i + 1; j < inc.length; j++) {
      const A = inc[i], B = inc[j]; if (used.has(A) || used.has(B) || !(P.m.noThru ? samePhys(A, B) : oneCable(A, B))) continue;
      used.add(A); used.add(B); const cut = new Set(fibersAt(P, id, A).concat(fibersAt(P, id, B)));
      /* ([E10] demo 4: at a dummy NAP the fibers on its ports' window end there, terminated: cut) */
      const st = ty === 'dnap' && P.sites && P.sites.get(id); if (st) st.term.forEach(t => { if (t.c === A || t.c === B) t.fibers.forEach(f => cut.add(f)); });
      /* (beta 7.62) the main's fibers cut there by hand and not straight spliced (model.cuts): cut, not drawn passing */
      if (P.cutM) (P.cutM.get(id) || []).forEach(x => { if (x.k.indexOf(A.key) >= 0 && x.k.indexOf(B.key) >= 0) x.f.forEach(f => cut.add(f)); });
      const sq = P.str && P.str.get(id); /* [E16] the main straight spliced here: its fibers go on, cut and spliced */
      out.push({ A, B, fibers: seq(1, A.size).filter(f => !cut.has(f)), str: !!sq && ((sq.A === A && sq.B === B) || (sq.A === B && sq.B === A)) });
    }
    return out;
  }
  /* [E76] (beta 7.71, "every details is accurate") no fiber of any connection, or joined by hand, on the plan yet: every fiber drawn is spare */
  const noLink = P => !P.legs.some(l => !l.bad && l.look !== 'future') && P.cables.every(c => !c.links.length);
  const strTxt = (P, id) => { const q = P.str && P.str.get(id); return q && q.all.length ? 'STRAIGHT SPLICING ' + fmtRanges(q.all, 'F') : ''; };
  const spliceKind = (P, id) => { if (isByp(P, id)) return 'BYPASS (PATCH CORDS)'; const cs = new Set(); (P.nodeSp.get(id) || []).forEach(s => { cs.add(s.a.c); cs.add(s.b.c); }); if (!cs.size && strTxt(P, id)) return strTxt(P, id); if (!cs.size && P.thru && (P.thru.get(id) || []).length) return 'NO SPLICES · PASS-THROUGH'; return Math.max(cs.size, P.adj.get(id).length) > 2 ? 'BRANCH SPLICING' : 'STRAIGHT SPLICING'; };
  /* [E76] (beta 7.71) what is spliced at a closure or a dummy NAP as drawn: its kind once something is joined there (or straight spliced, or passes uncut in a connection); before
     that NO SPLICES · PASS-THROUGH where all its cables go on uncut, else NO SPLICE YET (it said STRAIGHT SPLICING over fibers drawn cut, and at the end of one cable). Drawings
     laid out before 7.71: as they were */
  const kindNow = (P, id) => { if (!(P.m.detRows >= 2) || isByp(P, id) || (P.nodeSp.get(id) || []).length || strTxt(P, id) || (P.thru.get(id) || []).length || fdAt(P, id).length) return spliceKind(P, id); const on = new Set(); passThrough(P, id).forEach(pr => { if (pr.fibers.length) { on.add(pr.A); on.add(pr.B); } }); return on.size && P.adj.get(id).every(e => on.has(e.c)) ? 'NO SPLICES · PASS-THROUGH' : 'NO SPLICE YET'; };
  /* [E19] (demo 6) a bypass site's cables (ODF1 the first's), the ports each takes in this work's cords, and the cords of a leg */
  const isByp = (P, id) => !P.m.noBypass && !!(P.byId.get(id) || {}).bypass;
  const bypCabs = (P, id) => (P.adj.get(id) || []).map(e => e.c).filter((c, i, A) => A.indexOf(c) === i).sort((u, v) => P.cables.indexOf(u) - P.cables.indexOf(v));
  const bypOdf = (P, id, c) => { const i = bypCabs(P, id).indexOf(c), o = ((P.byId.get(id) || {}).odfs || [])[i]; return o && o.name ? String(o.name).toUpperCase() : 'ODF' + (i + 1); };
  const bypFdu = (P, id, c) => { if (P.m.noBypIds) return ''; const i = bypCabs(P, id).indexOf(c), o = ((P.byId.get(id) || {}).odfs || [])[i]; return o && o.fdu ? up(o.fdu) : ''; }; /* (demo 7, the owner: "add also the FDU ID on each side") */
  /* [E34] (Beta 7.34, item 60, the owner: "there must be a 2: FDU ID, Size/Capacity, active and vacant ports") a bypass's FDUs, one pair of lines
     each: ODF1: <FDU ID> (<label>) and CAPACITY · ACTIVE · VACANT (active: the ports in use before this work, as given; '?' or none given on an
     existing one: TO BE CONFIRMED; TBF as given) */
  const bypInfo = (P, id) => {
    const p = P.byId.get(id) || {}; if (P.m.noBypInfo || !p.bypass) return [];
    const L = []; (p.odfs || []).forEach((o, i) => {
      const cap = +o.ports || 0, a = o.active, ex = o.status === 'existing', tbc = a == null ? ex : a === '?' || /^TBF/i.test(String(a)), act = tbc ? [] : parseRanges(String(a || '')).filter(q => !cap || q <= cap);
      const un = /^TBF/i.test(String(a || '')) ? 'TBF' : 'TBC'; /* [E43] */
      L.push({ s: up(o.name || 'ODF' + (i + 1)) + ': ' + up(o.fdu || 'FDU ID TBF') + (o.label ? ' (' + up(o.label) + ')' : ''), o: { bold: true } });
      L.push('CAPACITY: ' + (cap || 'TBF') + ' · ACTIVE: ' + (tbc ? un : fmtRanges(act, 'P') || 'NONE') + ' · VACANT: ' + (tbc || !cap ? (cap ? un : 'TBF') : fmtRanges(seq(1, cap).filter(q => act.indexOf(q) < 0), 'P') || 'NONE'));
    });
    return L;
  };
  const bypPorts = (P, id, c) => { const o = new Set(); (P.nodeSp.get(id) || []).forEach(s => { if (s.a.c === c) s.a.f.forEach(f => o.add(f)); if (s.b.c === c) s.b.f.forEach(f => o.add(f)); }); return [...o].sort((u, v) => u - v); };
  const bypCord = (P, id, legId) => (P.nodeSp.get(id) || []).filter(s => !legId || s.id === legId).map(s => fmtRanges(s.a.f, 'P') + ' → ' + fmtRanges(s.b.f, 'P')).join(', ');
  /* [E21] (demo 6, the owner: "at the end (ODF / dummy NAP), can you specify if where this ports is going to?") each working port of an ODF or
     a dummy NAP traced fiber by fiber to the far end of its connection: through splices, straight splices, fibers not cut and a bypass's cords,
     from the connection's own data (nothing guessed: a far port not known is PORT TBF). destOf(P).at: '<id>|<port>' → { id, port, txt } */
  const shortName = (P, id) => up(P.label(id)).replace(/\bEXCHANGE\b/g, 'EXCH.').replace(/\s+/g, ' ').trim();
  /* [E56] a connection's id as a piece of a part's key ('lbl:<point>:c<id>', 'fib:<cable>:<point>:<id>') */
  const pcKey = id => String(id == null ? '' : id).replace(/[^A-Za-z0-9_.~-]/g, '_');
  /* (beta 7.57, E2, the owner: "splicing edits jump to another cable") A part's key names what it belongs to by its own key or ID,
     never by its place in a list (hiding, adding or bringing back a closure, or a route changed, moved every later cable one place, and the
     edits kept by place with them):
     - a cable by its own key (cable.key, as the single line's cab: and clbl: always were): len:<key>, the detailed cab:<key> and clbl:<key>,
       a working fiber fib:<key>|<fiber>, a splice spl:<point>|<key>|<fiber>, its fibers' words at a point fib:<key>|<point> (the group) and
       fib:<key>|<point>|<piece>. "|" sets the cable's key apart from what follows (a key holds ":" where its cable leaves the map, off:<pole>);
     - a piece of words by where its fibers go, not by its connection's number (k1, k2 … are an order too): the fibers' words at a point
       by the point they go toward (twinOf: <point>, and <point>~2 for a second run toward the same point), a connection's line at an end
       lbl:<point>:c.<the far end>, a future cable's note lbl:<point>:u.<where it goes>.
     An ID is always whole in a key, between separators (the app swaps whole IDs when a shared project is kept beside one of the same name).
     Work saved before 7.57 is read once through oldKeys (below, by applyEdits). */
  const twinOf = (seen, k) => { k = pcKey(k) || '_'; const n = (seen.get(k) || 0) + 1; seen.set(k, n); return n > 1 ? k + '~' + n : k; };
  const PK = { len: key => 'len:' + key, fibD: (key, f) => 'fib:' + key + '|' + f, fibS: (key, id, pc) => 'fib:' + key + '|' + id + (pc != null && pc !== '' ? '|' + pc : ''),
    spl: (id, key, f) => 'spl:' + id + '|' + key + '|' + f, tag: (id, pc) => 'tag:' + id + '|' + pc, lane: (key, f) => 'lane:' + key + '|' + f };
  /** A part's key read: { kind, cab (its cable's own key), id (its point), f (its fiber or port), pc (which piece of the words) }.
      view 'det': the detailed drawing's (its fib: is a fiber; the single line's is a cable end's words). */
  function partParse(k, view) {
    k = String(k == null ? '' : k); const i = k.indexOf(':'), kind = i < 0 ? k : k.slice(0, i), r = i < 0 ? '' : k.slice(i + 1), o = { kind }, a = r.split('|');
    if (kind === 'cab' || kind === 'clbl' || kind === 'len') o.cab = r;
    else if (kind === 'fib') { o.cab = a[0]; if (a.length < 2) return o; if (view === 'det') o.f = +a[1]; else { o.id = a[1]; if (a.length > 2) o.pc = a.slice(2).join('|'); } }
    else if (kind === 'spl') { if (a.length === 3) { o.id = a[0]; o.cab = a[1]; o.f = +a[2]; } }
    else if (kind === 'tag') { o.id = a[0]; if (a.length > 1) o.pc = a.slice(1).join('|'); } /* (beta 7.57, E19: tag:<point>|<the leg's other end>) */
    else if (kind === 'port') { const j = r.lastIndexOf(':'); o.id = j < 0 ? r : r.slice(0, j); if (j >= 0) o.f = +r.slice(j + 1); }
    else if (kind === 'lbl') { const j = r.lastIndexOf(':'), pc = j < 0 ? '' : r.slice(j + 1); if (j >= 0 && /^(n|r|x|pn|[cu].*)$/.test(pc) && r.slice(0, j) !== 'off') { o.id = r.slice(0, j); o.pc = pc; } else o.id = r; } /* (lbl:off:<pole>: a point off the map, its words' group; (beta 7.59) its pieces lbl:off:<pole>:n, :r, :c.<far end>, as every point's) */
    else if (kind === 'sym' || kind === 'note' || kind === 'frm') o.id = r;
    return o;
  }
  function destOf(P) {
    if (P._dest) return P._dest;
    const at = new Map(), byLeg = new Map();
    const endAt = (id, c, f) => { const s = P.sites.get(id); if (!s) return null; const e = s.ends.find(x => x.c === c && x.f.indexOf(f) >= 0); return e ? { e, port: e.ports[e.f.indexOf(f)] } : null; };
    const step = (Y, c, f) => { for (const sp of (P.nodeSp.get(Y) || []).concat(P.thru.get(Y) || [], fdAt(P, Y))) { let i = sp.a.c === c ? sp.a.f.indexOf(f) : -1; if (i >= 0) return { c: sp.b.c, f: sp.b.f[i] }; i = sp.b.c === c ? sp.b.f.indexOf(f) : -1; if (i >= 0) return { c: sp.a.c, f: sp.a.f[i] }; } return null; };
    const trace = (X, c, f) => { let tb = P.ctbf.has(X + '|' + c.key); for (let k = 0; k < 64; k++) { const Y = c.from === X ? c.to : c.from, nx = step(Y, c, f); if (P.ctbf.has(Y + '|' + c.key)) tb = true; if (nx) { if (P.ctbf.has(Y + '|' + nx.c.key)) tb = true; X = Y; c = nx.c; f = nx.f; continue; } const en = endAt(Y, c, f); return { id: Y, port: en ? en.port : null, tb }; } return null; };
    P.sites.forEach((s, id) => s.ends.forEach(e => e.f.forEach((f, i) => {
      const port = e.ports[i]; if (port == null) return; const far = trace(id, e.c, f); if (!far) return;
      const fs = P.sites.get(far.id), known = far.port != null && !(fs && fs.existing && fs.tbc) && !/^off:/.test(far.id), d = { id: far.id, port: known ? far.port : null, leg: e.id, q: far.port }; /* ((beta 7.86) q: the port there, said or not: a reading copied from it) */
      d.txt = '→ ' + shortName(P, far.id) + (known ? (' ' + portsTxt(P, far.id, [far.port])) : ' (PORT TBF)') + (far.tb ? ' (FIBERS TBF)' : ''); at.set(id + '|' + port, d);
      const k = id + '|' + e.id; if (!byLeg.has(k)) byLeg.set(k, { id, far: far.id, leg: e.id, mine: [], theirs: [], known: true }); const g = byLeg.get(k); g.mine.push(port); if (known) g.theirs.push(far.port); else g.known = false; if (far.tb) g.tb = true;
    })));
    /* [E69] the ports whose fibers run end to end outside a connection: on the line of the connection to the same far end (P1-12 → SITE 1
       P1-12), else on one of their own; each port's own row too */
    (P.e2e || []).forEach(x => [[x.a, x.pa, x.b, x.pb], [x.b, x.pb, x.a, x.pa]].forEach(([id, port, far, fp]) => {
      if (at.has(id + '|' + port)) return; const fs = P.sites.get(far), known = !(fs && fs.existing && fs.tbc), g0 = [...byLeg.values()].find(q => q.id === id && q.far === far && !q.e2e);
      const k = g0 ? null : id + '|e2e|' + far; if (k && !byLeg.has(k)) byLeg.set(k, { id, far, leg: 'e2e-' + far, mine: [], theirs: [], known: true, e2e: true });
      const g = g0 || byLeg.get(k); at.set(id + '|' + port, { id: far, port: known ? fp : null, leg: g.leg, e2e: true, q: fp, txt: '→ ' + shortName(P, far) + (known ? ' P' + fp : ' (PORT TBF)') });
      g.mine.push(port); if (known) g.theirs.push(fp); else g.known = false;
    }));
    /* (beta 7.57, E2) each line's piece named by the end its ports go to (a second line to the same end: ~2, by its first port) */
    { const seen = new Map(); [...byLeg.values()].sort((x, y) => Math.min(...x.mine) - Math.min(...y.mine)).forEach(g => { if (!seen.has(g.id)) seen.set(g.id, new Map()); g.pk = 'c.' + twinOf(seen.get(g.id), g.far); }); }
    return (P._dest = { at, byLeg });
  }
  /* [E26] (demo 7, the owner: "can you also add details where these active and spare is home to or where the end is located? it can be site,
     closure ID, or NAP ID. if it ends in NAP or closure then it means it is left hanging there waiting to be use") a fiber of a cable followed
     away from X (through splices, straight splices, fibers not cut and a bypass's cords) to where it ends: a site's port; an enclosure where it is
     not spliced (left hanging: NOT SPLICED, at a bypass NOT PATCHED); off the plan (BEYOND THIS PLAN). model.noEndOf: as before */
  function endOf(P, X, c, f) {
    let tb = P.ctbf.has(X + '|' + c.key);
    for (let k = 0; k < 64; k++) {
      const Y = c.from === X ? c.to : c.from, py = P.byId.get(Y); if (P.ctbf.has(Y + '|' + c.key)) tb = true;
      if (!py || /^off:/.test(Y)) return { id: Y, beyond: true, tb };
      let nx = null;
      for (const sp of (P.nodeSp.get(Y) || []).concat(P.thru.get(Y) || [], fdAt(P, Y))) { let i = sp.a.c === c ? sp.a.f.indexOf(f) : -1; if (i >= 0) { nx = { c: sp.b.c, f: sp.b.f[i] }; break; } i = sp.b.c === c ? sp.b.f.indexOf(f) : -1; if (i >= 0) { nx = { c: sp.a.c, f: sp.a.f[i] }; break; } }
      if (!nx) { const pr = passThrough(P, Y).find(q => (q.A === c || q.B === c) && q.fibers.indexOf(f) >= 0); if (pr) nx = { c: pr.A === c ? pr.B : pr.A, f }; }
      if (nx) { X = Y; c = nx.c; f = nx.f; continue; }
      const s = P.sites.get(Y), t = s && s.term.find(x => x.c === c), i = t ? t.fibers.indexOf(f) : -1;
      if (i >= 0) return { id: Y, port: s.existing && s.tbc ? null : t.ports[i], tb: tb || !!(s.existing && s.tbf) };
      if (py.type === 'site') return { id: Y, tb };
      return { id: Y, hang: true, byp: isByp(P, Y), tb };
    }
    return null;
  }
  /* [E69] (stage 37, item 140, the owner's photo 4: the fibers' words along the chain showed only the connection's F1-6 where F1-12 run from ODF
     to ODF) the fibers that run end to end from site to site outside a connection: a spare spliced through at the closures, passing a dummy NAP
     uncut, terminated at both ODFs (on new cables at both ends: an existing cable's fibers are not this work's). P.e2e [{ a, pa, b, pb, hops }]
     each fiber once; P.e2eAt: '<point>|<cable key>|<fiber>' → the site that fiber reaches away from that cable. Their words go with the
     connection's to the same far end (F1-12 on every piece), the ODF's line too (P1-12 → SITE 1 P1-12, and each port's row), and at a dummy
     NAP they are drawn through it as the connection's are (P.thru). The connection's own fibers stay its own: the CONNECTIONS table, the FTP,
     its runs' picks and lights. model.noE2e: as before */
  function e2eOf(P) {
    P.e2e = []; P.e2eAt = new Map(); if (P.m.noE2e || !P.sites) return;
    const pass = new Map(), passAt = Y => { if (!pass.has(Y)) pass.set(Y, passThrough(P, Y)); return pass.get(Y); };
    const walk = (X, c, f) => {
      const hops = [];
      for (let k = 0; k < 64; k++) {
        const Y = c.from === X ? c.to : c.from, py = P.byId.get(Y); if (!py || /^off:/.test(Y) || P.ctbf.has(Y + '|' + c.key) || P.ctbf.has(X + '|' + c.key)) return null;
        let nx = null, how = 'spl';
        for (const sp of (P.nodeSp.get(Y) || []).concat(P.thru.get(Y) || [], fdAt(P, Y))) { let i = sp.a.c === c ? sp.a.f.indexOf(f) : -1; if (i >= 0) { nx = { c: sp.b.c, f: sp.b.f[i] }; break; } i = sp.b.c === c ? sp.b.f.indexOf(f) : -1; if (i >= 0) { nx = { c: sp.a.c, f: sp.a.f[i] }; break; } }
        if (!nx) { const pr = passAt(Y).find(q => (q.A === c || q.B === c) && q.fibers.indexOf(f) >= 0); if (pr) { nx = { c: pr.A === c ? pr.B : pr.A, f }; how = 'pass'; } }
        if (nx) { hops.push({ at: Y, c, f, c2: nx.c, f2: nx.f, how }); X = Y; c = nx.c; f = nx.f; continue; }
        const s = P.sites.get(Y), t = s && s.term.find(x => x.c === c), i = t ? t.fibers.indexOf(f) : -1;
        if (i < 0 || t.ports[i] == null || (s.existing && (s.tbc || s.tbf))) return null;
        return { id: Y, port: t.ports[i], c, f, hops };
      }
      return null;
    };
    const mine = s => { const o = new Set(); s.ends.forEach(e => e.f.forEach(f => o.add(e.c.key + '|' + f))); return o; }, seen = new Set();
    P.sites.forEach((s, sid) => {
      if (P.beyond && P.beyond.has(sid)) return; const cn = mine(s);
      s.term.forEach(t => { if (t.c.status === 'existing') return; t.fibers.forEach((f, i) => {
        const pa = t.ports[i]; if (pa == null || cn.has(t.c.key + '|' + f) || seen.has(sid + '|' + pa)) return;
        const r = walk(sid, t.c, f); if (!r || r.id === sid || r.c.status === 'existing' || (P.beyond && P.beyond.has(r.id))) return;
        const s2 = P.sites.get(r.id); if (mine(s2).has(r.c.key + '|' + r.f) || seen.has(r.id + '|' + r.port)) return;
        seen.add(sid + '|' + pa); seen.add(r.id + '|' + r.port);
        P.e2e.push({ a: sid, pa, b: r.id, pb: r.port, ca: t.c, fa: f, cb: r.c, fb: r.f, hops: r.hops });
        P.e2eAt.set(sid + '|' + t.c.key + '|' + f, r.id); P.e2eAt.set(r.id + '|' + r.c.key + '|' + r.f, sid);
        r.hops.forEach(h => { P.e2eAt.set(h.at + '|' + h.c.key + '|' + h.f, r.id); P.e2eAt.set(h.at + '|' + h.c2.key + '|' + h.f2, sid); });
      }); });
    });
    /* (at a dummy NAP passed uncut: drawn through it as the connection's are, one entry per two cables and two ends) */
    const G = new Map(); P.e2e.forEach(x => x.hops.forEach(h => { if (h.how !== 'pass' || (P.byId.get(h.at) || {}).type !== 'dnap') return;
      const k = h.at + '|' + h.c.key + '|' + h.c2.key + '|' + x.a + '|' + x.b; if (!G.has(k)) G.set(k, { at: h.at, a: { c: h.c, f: [] }, b: { c: h.c2, f: [] }, st: 'planned', id: 'e2e' + (G.size + 1), leg: { li: -1, id: 'e2e' + (G.size + 1), a: x.a, b: x.b, state: 'planned', spare: true, e2e: true }, e2e: true });
      const g = G.get(k); g.a.f.push(h.f); g.b.f.push(h.f2); }));
    G.forEach(g => { if (!P.thru.has(g.at)) P.thru.set(g.at, []); P.thru.get(g.at).push(g); });
  }
  /* (a live fiber at a bypass site not patched there ends at the site, on its ODF: the site's name; a spare one is NOT PATCHED) */
  const endWords = (P, e, ports, kind) => !e ? '' : e.tb ? 'TBF' : e.beyond ? 'BEYOND THIS PLAN' : shortName(P, e.id) + (e.hang ? (e.byp ? (kind === 'ACTIVE' ? '' : ' (NOT PATCHED)') : ' (NOT SPLICED)') : ports && ports.length ? ' ' + fmtRanges(ports, 'P') : '');
  /* the ends of some fibers of a cable, away from X: one end's words (with its ports), else each end's joined by " / " */
  function endsOf(P, X, c, fs, noPorts, kind) {
    const G = new Map(); fs.forEach(f => { const e = endOf(P, X, c, f); if (!e) return; const k = e.tb ? '?' : e.beyond ? '~' : e.id + (e.hang ? '!' : ''); if (!G.has(k)) G.set(k, { e, ports: [] }); if (e.port != null) G.get(k).ports.push(e.port); });
    return [...G.values()].map(g => endWords(P, g.e, noPorts ? null : g.ports, kind)).join(' / ');
  }
  /* [E25] (demo 7, the owner: "on the existing and propose closure details, can you put where it is attached to? example: pole: CC-0000 or
     Handhole: HH-0001") an enclosure's pole or handhole, from its record (point.mount { kind: 'POLE' | 'HANDHOLE', id }); model.noMount: none */
  const mountKind = k => { k = String(k || '').trim(); return /hand/i.test(k) ? 'HANDHOLE' : k && !/^pole$/i.test(k) ? up(k) : 'POLE'; }; /* the record's own element: Pole, Handhole, Manhole … */
  const mountTxt = (P, p) => !P.m.noMount && p && p.mount && String(p.mount.id || '').trim() ? mountKind(p.mount.kind) + ': ' + up(p.mount.id) : '';
  /* [E27] (demo 7, the owner: "if dummy NAP is used as a closure, please do no show these ODF details" and "Sometimes dummy NAP can be used as
     ODF and at the same time as Closure splice point ... set how many pigtail it as to act as ODF ports and then the rest is used for splicing
     only") a dummy NAP no fiber ends on (and no pigtails given: point.pig) is a splice point, labelled DUMMY NAP (Beta 7.33, the owner: "just
     remove splicing only"); else its ODF ports are its pigtails (point.pig, else the ports in use), the rest of its 24 for splicing. Its label
     (Beta 7.33, the owner: "It should say, CAPACITY: 8, ODF PORTS: P1-P8"): CAPACITY: <pigtails> · ODF PORTS: P1-P<pigtails> · SPLICES: <its
     splices, as the page counts them: point.splN, else its pigtails>; its pigtails no connection uses: SPARE. model.noPigtails: as before */
  const dnUse = (P, p) => { if (P.m.noPigtails || !p || p.type !== 'dnap') return ''; const s = P.sites.get(p.id), tp = (s && s.termPorts) || []; return !tp.length && !(+p.pig > 0) ? 'closure' : 'odf'; };
  function siteLines(P, p) {
    const s = P.sites.get(p.id); if (!s) return [];
    if (p.nap) return napLines(P, p); /* [E72] */
    const mt = mountTxt(P, p), use = dnUse(P, p);
    if (use) {
      if (P.beyond && P.beyond.has(p.id)) return [(p.fdu || p.name || 'DUMMY NAP') + ' (DUMMY NAP)'].concat(mt ? [mt] : [], ['NOT SPLICED']);
      const sk = kindNow(P, p.id), stx = strTxt(P, p.id);
      if (use === 'closure') return ['DUMMY NAP'].concat(mt ? [mt] : [], [sk], stx && stx !== sk ? [stx] : []);
      const tp = s.termPorts || [], n = s.pig != null ? s.pig : +p.pig > 0 ? Math.round(+p.pig) : Math.max(0, ...tp), L = [(p.fdu || p.name || 'DUMMY NAP') + ' (DUMMY NAP)'].concat(mt ? [mt] : []);
      const nS = p.splN != null && p.splN !== '' && +p.splN >= 0 ? Math.round(+p.splN) : n, used = new Set((s.ends || []).reduce((a, e) => a.concat(e.ports.filter(x => x != null)), []));
      L.push('CAPACITY: ' + n + ' · ODF PORTS: ' + (n > 1 ? 'P1-P' + n : n ? 'P1' : 'NONE') + ' · SPLICES: ' + nS);
      if (P.m.noVacRule || tp.length < n) s.future.forEach(nm => L.push('     xx-xx' + (nm ? ' (' + nm + ')' : '')));
      if (stx) L.push(stx);
      if (!P.m.noPortDest) destOf(P).byLeg.forEach(g => { if (g.id !== p.id) return; L.push({ s: fmtRanges(g.mine, 'P') + ' → ' + shortName(P, g.far) + (g.known ? ' ' + portsTxt(P, g.far, g.theirs) : ' (PORT TBF)') + (g.tb ? ' (FIBERS TBF)' : ''), lay: 'FIBER_USED', pc: g.pk, opc: 'c' + pcKey(g.leg), cn: [String(g.leg)] }); }); /* ([E56] each a piece of its own) */
      const sp = seq(1, n).filter(q => !used.has(q)); if (sp.length && !s.existing) L.push(fmtRanges(sp, 'P') + ' SPARE');
      return L;
    }
    const L = [p.type === 'dnap' ? (p.fdu || p.name || 'DUMMY NAP') + ' (DUMMY NAP)' : (p.fdu || ((p.code || p.name || 'SITE') + '_FDU_001')), 'Capacity: ' + s.cap]; /* [E43] */
    if (mt) L.splice(1, 0, mt);
    if (p.type === 'site' && p.odfAt) L.splice(1, 0, String(p.odfAt)); /* [E67] the ODF of the site's CEF plan as the CEF names it (PROPOSED 72F ODF @EXISTING ODC 2) */
    if (p.type === 'dnap' && P.beyond && P.beyond.has(p.id)) return L.concat(['NOT SPLICED']); /* (outside the job: nothing terminated here now) */
    /* an existing FDU as it was before the work; the new legs show in the fiber labels, the leg tags and the CONNECTIONS box */
    /* [E6] (demo 3, the owner: F for fibers, P for ports) */
    const pP = P.m.noTerm ? '' : 'P', pF = P.m.noTerm ? '' : 'F';
    /* ([E11] demo 4: the active line in black, as the active fibers; [E12] TBF as given) */
    if (s.existing) { const un = s.tbf ? 'TBF' : 'TBC'; L.push({ s: 'Active: ' + (s.tbc ? un + (s.tbf && !s.tbfN ? ' (ACTIVE)' : '') : fmtRanges(s.active, pP) || 'none'), lay: P.m.noColours ? null : 'TEXT' });
      L.push('Vacant: ' + (s.tbc ? (s.tbfN ? 'TBF (' + s.tbfN + ' SPARE FOR THIS BUILD)' : un) : fmtRanges(s.vacant, pP) || 'none')); }
    else {
      L.push('Terminated Ports: ' + (fmtRanges(s.termPorts, pP) || 'none')); L.push('Terminated Fibers:' + (s.term.some(t => t.fibers.length) || P.m.noVacRule ? '' : ' none'));
      s.term.forEach(t => { if (t.fibers.length || P.m.noVacRule) L.push('     ' + (fmtRanges(t.fibers, pF) || '-') + ' (' + t.c.name + ')'); });
      /* [E17] (demo 5, the owner: "only add xx-xx (the cable ID) if fiber as vacant port pigtail that is not terminated to any fibers") */
      if (P.m.noVacRule || s.termPorts.length < s.cap) s.future.forEach(nm => L.push('     xx-xx' + (nm ? ' (' + nm + ')' : '')));
    }
    if (p.type === 'dnap' && strTxt(P, p.id)) L.push(strTxt(P, p.id)); /* [E16] */
    /* [E21] a line per connection: its ports here and where they go */
    if (!P.m.noPortDest) destOf(P).byLeg.forEach(g => { if (g.id !== p.id) return; L.push({ s: fmtRanges(g.mine, 'P') + ' → ' + shortName(P, g.far) + (g.known ? ' ' + portsTxt(P, g.far, g.theirs) : ' (PORT TBF)') + (g.tb ? ' (FIBERS TBF)' : ''), lay: 'FIBER_USED', pc: g.pk, opc: 'c' + pcKey(g.leg), cn: [String(g.leg)] }); }); /* ([E56] each a piece of its own) */
    return L;
  }
  /* a box around a rotated label (its middle at x, y) */
  function rotBox(G, cx, cy, w, h, a, lay) {
    const r = a * Math.PI / 180, ex = Math.cos(r), ey = Math.sin(r), nx = -ey, ny = ex, P = (u, v) => [cx + ex * u + nx * v, cy + ey * u + ny * v];
    G.pl([P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)], lay, { close: true });
  }
  /* a leg's tag at its homing end (As-Built): a solid outline when tested, dashed when spliced only; returns its height */
  function tagBox(G, x, y, l, down) {
    const h = 1.6, gap = 1.5, L = [l.tag[0]].concat(l.tag[1] ? [l.tag[1]] : []), w = Math.max.apply(null, L.map(s => textW(s, h, true))) + 2.6, H = (L.length - 1) * h * gap + h + 2.4, y0 = down ? y - H : y, pr = G.ref;
    G.ref = 'leg:' + l.id;
    G.frect(x - w / 2, y0, w, H, 'HILITE', { col: WHITE }); G.rect(x - w / 2, y0, w, H, l.look === 'spliced' ? 'FIBER_RESERVED' : 'FIBER_USED', { lw: 0.3 });
    G.txs(x, y0 + H - 1.2 - h, L, h, 'FIBER_USED', { al: 'c', bold: true, gap });
    G.ref = pr; return H;
  }

  /* the main route, as the single line diagram draws it: the two ends furthest apart, the one listed first at the left */
  function trunkOf(P) {
    const linked = P.pts.filter(p => P.adj.get(p.id).length), ends = linked.filter(p => p.type === 'site' || p.type === 'dnap');
    if (!linked.length) return [];
    const bfs = src => { const d = new Map([[src, 0]]), pr = new Map(), q = [src]; while (q.length) { const u = q.shift(); for (const e of P.adj.get(u).slice().sort((x, y) => x.c.k - y.c.k)) if (!d.has(e.o)) { d.set(e.o, d.get(u) + 1); pr.set(e.o, { u, c: e.c }); q.push(e.o); } } return { d, pr }; };
    const cand = ends.length >= 2 ? ends : linked; let best = null;
    for (let i = 0; i < cand.length; i++) { const r = bfs(cand[i].id); for (let j = i + 1; j < cand.length; j++) { const dd = r.d.get(cand[j].id); if (dd != null && (!best || dd > best.dd)) best = { u: cand[i].id, v: cand[j].id, dd, pr: r.pr }; } }
    const T = [], TC = new Set();
    if (best) { let v = best.v; T.unshift(v); while (v !== best.u) { const s = best.pr.get(v); TC.add(s.c); v = s.u; T.unshift(v); } } else T.push(cand[0].id);
    return T;
  }
  /* [E31] (demo 7, item 37: "the default splicing view follows the single line") how a point's cable ends lie on the single line: A toward its
     left (the trunk's start), B onward to the right, C… the branches below; each with the points on its way and the end it reaches (a site, an
     ODF, a dummy NAP used as an ODF, or past the plan). model.noOrient: none */
  function orientOf(P, id) {
    if (P.m.noOrient || !P.adj.has(id)) return [];
    const T = trunkOf(P), ti = new Map(T.map((u, i) => [u, i])), par = new Map(), kids = new Map(), seen = new Set(T), q = T.slice();
    T.forEach(u => kids.set(u, []));
    while (q.length) { const u = q.shift(); P.adj.get(u).slice().sort((a, b) => a.c.k - b.c.k).forEach(e => { if (seen.has(e.o)) return; seen.add(e.o); par.set(e.o, u); kids.get(u).push(e.o); kids.set(e.o, []); q.push(e.o); }); }
    const stop = u => { const p = P.byId.get(u); return !p || p.type === 'site' || (p.type === 'dnap' && dnUse(P, p) !== 'closure') || !!(P.beyond && P.beyond.has(u)); };
    const walk = (u, next) => { const path = [u]; let v = u; for (let g = 0; g < 400 && !stop(v); g++) { const w = next(v); if (w == null || path.indexOf(w) >= 0) break; path.push(w); v = w; } return path; };
    const up = v => ti.has(v) ? (ti.get(v) > 0 ? T[ti.get(v) - 1] : null) : par.get(v), dn = v => ti.has(v) ? (ti.get(v) < T.length - 1 ? T[ti.get(v) + 1] : null) : null, kid = v => { const k = kids.get(v) || []; return k.length === 1 ? k[0] : null; };
    const onT = ti.has(id), i = ti.get(id), out = [];
    P.adj.get(id).forEach(e => {
      const o = e.o; let role, path;
      if (onT && ti.get(o) === i - 1) { role = 'A'; path = walk(o, up); }
      else if (onT && ti.get(o) === i + 1) { role = 'B'; path = walk(o, dn); }
      else if (!onT && par.get(id) === o) { role = 'A'; path = walk(o, up); }
      else { role = 'C'; path = walk(o, v => ti.has(v) ? null : kid(v)); }
      out.push({ key: e.c.key, fid: e.c.fid, name: e.c.name, o, role, path, to: path[path.length - 1], names: path.map(P.label) });
    });
    if (!onT) { const cs = out.filter(x => x.role === 'C'); if (cs.length === 1) cs[0].role = 'B'; }
    const nC = out.filter(x => x.role === 'C').length; let n = 0; out.forEach(x => { if (x.role === 'C') x.tag = nC > 1 ? 'C' + (++n) : 'C'; else x.tag = x.role; });
    return out;
  }
  /* ---------- room for every word: what a primitive covers, and what meets what ---------- */
  /* a text's box as four corners (primBox's box); sh shrinks it on every side (mm); core: its capitals only, inside its ends (a line through
     the core crosses the words) */
  function txQuad(p, sh, core) {
    const w = txW(p), r = p.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0, d = sh || 0;
    const u0 = core ? a + Math.min(0.25, w / 5) : a + d, u1 = core ? a + w - Math.min(0.25, w / 5) : a + w - d, v0 = core ? 0.1 * p.h : -0.25 * p.h + d, v1 = core ? 0.9 * p.h : 1.05 * p.h - d;
    return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q => [p.p[0] + q[0] * c - q[1] * s, p.p[1] + q[0] * s + q[1] * c]);
  }
  const bbOf = Q => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const q of Q) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return [x0, y0, x1, y1]; };
  /* two convex shapes (a segment is one) overlap by more than a touch: no axis separates them */
  function overlaps(A, B, tol, tolU) {
    tol = tol == null ? 0.25 : tol;
    for (const S of [A, B]) for (let i = 0; i < S.length; i++) {
      const tl = tolU != null && i % 2 ? tolU : tol; /* (two texts' boxes: their odd edges are their ends) */
      const p = S[i], q = S[(i + 1) % S.length], nx = q[1] - p[1], ny = p[0] - q[0], L = Math.hypot(nx, ny); if (L < 1e-9) continue;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const v of A) { const t = (v[0] * nx + v[1] * ny) / L; if (t < a0) a0 = t; if (t > a1) a1 = t; }
      for (const v of B) { const t = (v[0] * nx + v[1] * ny) / L; if (t < b0) b0 = t; if (t > b1) b1 = t; }
      if (a1 + tl <= b0 || b1 + tl <= a0) return false; /* (closer than a quarter of a millimetre counts as meeting) */
    }
    return true;
  }
  /* what meets what: a text over a text, a text over a symbol or a box that is not its own (pt: a symbol and its words), a line through a
     text's letters, two symbols over each other. A white background (HILITE) does not count; a line meeting a symbol ends there. */
  /* outline: a closed shape counts as its outline (the detailed drawing: words sit inside its boxes and ellipses), a fill as a background */
  function clashItems(prims, outline) {
    const items = [];
    prims.forEach(p => {
      if (p.k === 'tx') { if (!String(p.s).trim()) return; const Q = txQuad(p, 0.06); items.push({ t: 2, P: Q, b: bbOf(Q), C: txQuad(p, 0, true), p }); }
      else if (p.k === 'ci' || (!outline && (p.k === 'fl' || (p.k === 'pl' && p.close)))) {
        if (p.lay === 'HILITE') return;
        const Q = p.k === 'ci' ? [[p.c[0] - p.r, p.c[1] - p.r], [p.c[0] + p.r, p.c[1] - p.r], [p.c[0] + p.r, p.c[1] + p.r], [p.c[0] - p.r, p.c[1] + p.r]] : p.pts; items.push({ t: 1, P: Q, b: bbOf(Q), p });
      } else if (p.k === 'pl') { const Q = p.close ? p.pts.concat([p.pts[0]]) : p.pts; for (let j = 1; j < Q.length; j++) { const S = [Q[j - 1], Q[j]]; items.push({ t: 0, P: S, b: bbOf(S), p }); } }
    });
    return items;
  }
  /* the rule for two items: [lower, higher] when they meet, else null */
  /* (two labels of different owners side by side, along the same line, keep TXGAP apart end to end, so they never read as one; the same
     quarter millimetre as overlaps otherwise) */
  const TXGAP = 0.8, gapOf = (a, b) => a.t === 2 && b.t === 2 && a.p.ow && b.p.ow && a.p.ow !== b.p.ow && (!a.p.g || a.p.g !== b.p.g) && Math.abs(((a.p.rot - b.p.rot) % 180 + 180) % 180) < 0.01 ? TXGAP : 0.25;
  function clashOf(a, b) {
    if (a.p === b.p || (!a.t && !b.t)) return null;
    const tol = gapOf(a, b);
    if (b.b[0] >= a.b[2] + tol || b.b[2] + tol <= a.b[0] || b.b[1] >= a.b[3] + tol || b.b[3] + tol <= a.b[1]) return null;
    const lo = a.t <= b.t ? a : b, hi = lo === a ? b : a;
    if (lo.t === 0 && hi.t === 1) return null;
    if (lo.t === 1 && lo.p.pt && lo.p.pt === hi.p.pt) return null;
    return (lo.t === 0 ? overlaps(lo.P, hi.C) : overlaps(lo.P, hi.P, 0.25, tol)) ? [lo, hi] : null;
  }
  function clashes(prims, outline) {
    const items = clashItems(prims, outline).sort((a, b) => a.b[0] - b.b[0]), out = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length && items[j].b[0] < items[i].b[2] + TXGAP; j++) { const c = clashOf(items[i], items[j]); if (c) out.push({ a: c[0], b: c[1] }); }
    return out;
  }
  /* [E42] labels that meet anything moved to the nearest free place (see the header); returns the prims (moved copies, leaders added) */
  function declutter(prims, E, view, auto) {
    const det = view === 'det', LBL = det ? /^(lbl|tag|clbl|len):/ : /^(lbl|tag|clbl|len|fib):/, RANK = { len: 0, clbl: 1, fib: 2, tag: 3, lbl: 4 };
    const fixed = k => { const e = E && E[k]; return !!(e && ((+e.dx || 0) || (+e.dy || 0) || +e.rot || +e.s > 0)); };
    const movable = q => !!q && q.k === 'tx' && !!q.part && LBL.test(q.part) && !fixed(q.part);
    const rotP = (q, c, a) => { const r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), T = v => [c[0] + (v[0] - c[0]) * cs - (v[1] - c[1]) * sn, c[1] + (v[0] - c[0]) * sn + (v[1] - c[1]) * cs], o = Object.assign({}, q);
      if (q.pts) o.pts = q.pts.map(T); if (q.c) o.c = T(q.c); if (q.k === 'tx') { o.p = T(q.p); o.rot = (q.rot || 0) + a; } return o; };
    const near = (P, x) => { let best = null, bd = Infinity; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x[0] - a[0]) * dx + (x[1] - a[1]) * dy) / L)) : 0, q = [a[0] + t * dx, a[1] + t * dy], d = Math.hypot(q[0] - x[0], q[1] - x[1]); if (d < bd) { bd = d; best = { q, a, b, d }; } } return best; };
    /* [E56] a point's words (and a cable's fibers' words at a point) in pieces: moved here as one, the group, but for a piece moved by hand */
    const back = L => L.map(q => { if (!q || !q.pc0) return q; const o = Object.assign({}, q, { part: q.pc0 }); delete o.pc0; return o; });
    let out = prims.map(q => q.grp && q.part && !fixed(q.part) ? Object.assign({}, q, { part: q.grp, pc0: q.part }) : q);
    /* the single line: a cable's words and its length along the stretch they sit by (a stretch of the other way after a move: turned with it) */
    if (!det) {
      const cabs = new Map(), byOw = new Map(); out.forEach(q => { if (q.k === 'pl' && q.part && q.part.indexOf('cab:') === 0) { const k = q.part.slice(4); cabs.set('clbl:' + k, q); if (String(q.ow || '').indexOf('c:') === 0) { cabs.set('len:' + String(q.ow).slice(2), q); byOw.set(String(q.ow).slice(2), q); } } });
      const B = partBoxes(out);
      B.forEach((e, k) => { const a = partParse(k, 'sld'); if (a.kind === 'fib' && a.id != null && byOw.has(a.cab)) cabs.set(k, byOw.get(a.cab)); }); /* [E43] the fibers' words at a closure too */
      cabs.forEach((cq, k) => {
        const e = B.get(k); if (!e || fixed(k)) return; const t = e.idx.map(i => out[i]).filter(q => q.k === 'tx')[0]; if (!t) return;
        const c = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2], n = near(cq.pts, c); if (!n) return;
        let a = Math.atan2(n.b[1] - n.a[1], n.b[0] - n.a[0]) * 180 / Math.PI; while (a <= -90) a += 180; while (a > 90) a -= 180;
        let d = ((a - (t.rot || 0)) % 360 + 360) % 360; if (d > 180) d -= 360; if (Math.abs(d) < 1) return; /* ([E43] turned to the stretch's own upright way) */
        e.idx.forEach(i => { out[i] = rotP(out[i], c, d); });
      });
    }
    /* [E43] never upside down: a label turned past upright is turned half round about its middle (the same box) */
    { const B = partBoxes(out); B.forEach((e, k) => { if (!LBL.test(k) || fixed(k)) return; const t = e.idx.map(i => out[i]).filter(q => q.k === 'tx')[0]; if (!t) return;
      let r = ((t.rot || 0) % 360 + 360) % 360; if (r > 180) r -= 360; if (r > 90.01 || r <= -89.99) { const c = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; e.idx.forEach(i => { out[i] = rotP(out[i], c, 180); }); } }); }
    /* [E43] a point's words over its own symbol (the clash rule lets them be: words drawn in it) count for its words */
    const ownSym = new Map(); out.forEach(q => { if (q.part && q.part.indexOf('sym:') === 0 && (q.k === 'ci' || q.k === 'fl' || (q.k === 'pl' && q.close))) { const k = q.part.slice(4); if (!ownSym.has(k)) ownSym.set(k, []); ownSym.get(k).push(q); } });
    const symOf = k => { const a = k.split(':'); return a[0] === 'lbl' ? ownSym.get(a[1]) || [] : a[0] === 'tag' ? ownSym.get(partParse(k).id) || [] : []; }; /* (beta 7.57, E19: a tag's point read from its key, tag:<point>|<the leg's other end>) */
    const overOwn = (its, k) => { const S2 = symOf(k); if (!S2.length) return false; const SB = S2.map(q => { const Q = q.k === 'ci' ? [[q.c[0] - q.r, q.c[1] - q.r], [q.c[0] + q.r, q.c[1] - q.r], [q.c[0] + q.r, q.c[1] + q.r], [q.c[0] - q.r, q.c[1] + q.r]] : q.pts; return Q; });
      return its.some(it => it.t === 2 && SB.some(Q => overlaps(it.P, Q, 0.25))); };
    const pairs = clashes(out, det);
    const want = new Set();
    { const its0 = clashItems(out, det), byK = new Map(); its0.forEach(it => { const k = it.p.part; if (it.t === 2 && movable(it.p)) { if (!byK.has(k)) byK.set(k, []); byK.get(k).push(it); } }); byK.forEach((L, k) => { if (overOwn(L, k)) want.add(k); }); }
    if (!pairs.length && !want.size) return back(out);
    /* [E59] words moved by hand (not kept by the app) push nothing away */
    const byHand = q => { const e = q && q.k === 'tx' && q.part && LBL.test(q.part) && E ? E[q.part] : null; return !!(e && !e.kp && !e.pl && ((+e.dx || 0) || (+e.dy || 0) || +e.rot || +e.s > 0)); };
    pairs.forEach(cl => { if (byHand(cl.a.p) || byHand(cl.b.p)) return; const A = movable(cl.a.p) ? cl.a.p.part : null, Bk = movable(cl.b.p) ? cl.b.p.part : null; if (A && A === Bk) return;
      const k = A && Bk ? (RANK[A.split(':')[0]] <= RANK[Bk.split(':')[0]] ? A : Bk) : (A || Bk); if (k) want.add(k); });
    if (!want.size) return back(out);
    const B0 = partBoxes(out), mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    let items = clashItems(out, det);
    const mvI = (it, d) => Object.assign({}, it, { P: it.P.map(q => [q[0] + d[0], q[1] + d[1]]), C: it.C && it.C.map(q => [q[0] + d[0], q[1] + d[1]]), b: [it.b[0] + d[0], it.b[1] + d[1], it.b[2] + d[0], it.b[3] + d[1]] });
    /* (stage 31, S3: three bypasses close together) a label with no free place near it: what it meets is moved instead, else it goes further
       (a wider, coarser search; the leader shows what it names); a label moves once */
    const done = new Set(), C8 = 8, ck = (i, j) => i + ',' + j, DB = [Infinity, Infinity, -Infinity, -Infinity];
    B0.forEach((e, k) => { if (/^(legend|conn|title|frm:)/.test(k)) return; DB[0] = Math.min(DB[0], e.box[0]); DB[1] = Math.min(DB[1], e.box[1]); DB[2] = Math.max(DB[2], e.box[2]); DB[3] = Math.max(DB[3], e.box[3]); });
    const moveOne = (k, wide, loose, turn) => {
      const e = B0.get(k); if (!e || done.has(k)) return false;
      /* (further: a point's words anywhere in the drawing, the long ones under a leader; a cable's words, its length or its fibers' words only
         beside their own cable) */
      const ka = partParse(k, det ? 'det' : 'sld'), ofCab = /^(clbl|len|fib)$/.test(ka.kind), cq = ofCab ? out.filter(q => q.k === 'pl' && q.part && q.part.indexOf('cab:') === 0 && (ka.kind === 'clbl' ? q.part === 'cab:' + ka.cab : String(q.ow || '') === 'c:' + ka.cab))[0] : null;
      if (wide && ofCab && !cq) return false;
      const mine = new Set(e.idx.map(i => out[i])); let P0 = e.idx.map(i => out[i]);
      const txs = P0.filter(q => q.k === 'tx'); if (!txs.length) return false; const h = Math.min(...txs.map(q => q.h));
      /* (turn: a cable's words or its fibers' words that find no place along their stretch, read across it) */
      if (turn) { const r = (((txs[0].rot || 0) % 180) + 180) % 180; if (Math.abs(r) < 1) return false; const c0 = mid(e.box); P0 = P0.map(q => rotP(q, c0, -r)); }
      const own = clashItems(P0, det); if (!own.length) return false;
      const st = wide ? Math.max(0.8, 0.6 * h) : Math.max(0.3, 0.4 * h), R = wide ? 60 : 30, bx = own.reduce((m, it) => [Math.min(m[0], it.b[0]), Math.min(m[1], it.b[1]), Math.max(m[2], it.b[2]), Math.max(m[3], it.b[3])], [Infinity, Infinity, -Infinity, -Infinity]), rr = R * st + 2;
      const others = items.filter(it => !mine.has(it.p) && it.b[2] >= bx[0] - rr && it.b[0] <= bx[2] + rr && it.b[3] >= bx[1] - rr && it.b[1] <= bx[3] + rr);
      const cells = new Map(); others.forEach(o => { for (let i = Math.floor(o.b[0] / C8); i <= Math.floor(o.b[2] / C8); i++) for (let j = Math.floor(o.b[1] / C8); j <= Math.floor(o.b[3] / C8); j++) { const q = ck(i, j); if (!cells.has(q)) cells.set(q, []); cells.get(q).push(o); } });
      const by = m => { const S2 = new Set(); for (let i = Math.floor((m.b[0] - TXGAP) / C8); i <= Math.floor((m.b[2] + TXGAP) / C8); i++) for (let j = Math.floor((m.b[1] - TXGAP) / C8); j <= Math.floor((m.b[3] + TXGAP) / C8); j++) (cells.get(ck(i, j)) || []).forEach(o => S2.add(o)); return S2; };
      const bh = Math.min(bx[2] - bx[0], bx[3] - bx[1]) / 2 + (ka.kind === 'fib' ? 2.5 : 20), bc = mid(bx), wl = Math.max(bx[2] - bx[0], bx[3] - bx[1]) / 2 + 2.5;
      /* (further: inside the drawing as it is, never growing it; turned: its middle by its own cable) */
      const inD = d => (!wide || (bx[0] + d[0] >= DB[0] && bx[2] + d[0] <= DB[2] && bx[1] + d[1] >= DB[1] && bx[3] + d[1] <= DB[3])) && (!cq || !(wide || turn) || near(cq.pts, [bc[0] + d[0], bc[1] + d[1]]).d <= (turn ? wl : bh));
      /* (loose: no free place at all: one where it meets no words and no symbol, a line crossing it as before) */
      const free = d => { if (!inD(d)) return false; const M = own.map(it => mvI(it, d)); for (const m of M) for (const o of by(m)) if ((!loose || o.t) && clashOf(m, o)) return false; return !overOwn(M, k); };
      if (!turn && free([0, 0])) return !loose;
      const r0 = turn ? 0 : ((txs[0] && txs[0].rot) || 0) * Math.PI / 180, u = [Math.cos(r0), Math.sin(r0)], along = !turn && ofCab, cand = turn ? [{ d: [0, 0], c: 0 }] : [];
      for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (!i && !j) continue; const d = [i * st, j * st], a = d[0] * u[0] + d[1] * u[1], n = -d[0] * u[1] + d[1] * u[0]; cand.push({ d, c: along ? Math.hypot(0.6 * a, n) : Math.hypot(a, n) }); }
      cand.sort((p, q) => p.c - q.c);
      const hit = cand.find(x => free(x.d)); if (!hit) return false;
      done.add(k);
      const d = hit.d, moved = new Map(), mv = q => { const o = Object.assign({}, q); if (q.pts) o.pts = q.pts.map(v => [v[0] + d[0], v[1] + d[1]]); if (q.c) o.c = [q.c[0] + d[0], q.c[1] + d[1]]; if (q.p) o.p = [q.p[0] + d[0], q.p[1] + d[1]]; return o; };
      e.idx.forEach((i, j) => { const o = mv(P0[j]); moved.set(P0[j], o); out[i] = o; });
      items = items.filter(it => !mine.has(it.p)).concat(own.map(it => Object.assign(mvI(it, d), { p: moved.get(it.p) || it.p })));
      if (auto) auto[k] = [+d[0].toFixed(3), +d[1].toFixed(3)];
      /* a leader to what it names, when it went further than its height */
      if (!turn && Math.hypot(d[0], d[1]) <= 1.2 * h) return true;
      const nb = [bx[0] + d[0], bx[1] + d[1], bx[2] + d[0], bx[3] + d[1]], c = mid(nb);
      let tgt = null;
      if (ka.kind === 'clbl' || ka.kind === 'len') { const n = cq && near(cq.pts, c); tgt = n && n.q; }
      else { const sb = B0.get('sym:' + ka.id); if (sb) tgt = [Math.max(sb.box[0], Math.min(sb.box[2], c[0])), Math.max(sb.box[1], Math.min(sb.box[3], c[1]))]; }
      if (!tgt || (turn && ka.kind === 'fib' && cq)) { const n = cq && near(cq.pts, c); if (turn && n) tgt = n.q; }
      if (!tgt) return true;
      const s0 = [Math.max(nb[0], Math.min(nb[2], tgt[0])), Math.max(nb[1], Math.min(nb[3], tgt[1]))]; if (Math.hypot(tgt[0] - s0[0], tgt[1] - s0[1]) < 0.8 * h) return true;
      const L = { k: 'pl', pts: [s0, tgt], close: false, lay: 'TEXT', col: null, lw: 0.13, ldr: k }; out.push(L); items = items.concat(clashItems([L], det));
      return true;
    };
    const failed = [];
    [...want].sort((a, b) => RANK[a.split(':')[0]] - RANK[b.split(':')[0]] || (a < b ? -1 : 1)).forEach(k => { if (!moveOne(k, false)) failed.push(k); });
    failed.forEach(k => {
      const e = B0.get(k); if (!e) return; const mine = new Set(e.idx.map(i => out[i])), own = items.filter(it => mine.has(it.p));
      const pts = new Set(); own.forEach(m => items.forEach(o => { if (!mine.has(o.p) && movable(o.p) && o.p.part !== k && !done.has(o.p.part) && clashOf(m, o)) pts.add(o.p.part); }));
      [...pts].sort((a, b) => RANK[b.split(':')[0]] - RANK[a.split(':')[0]] || (a < b ? -1 : 1)).forEach(q => { if (!moveOne(q, false)) moveOne(q, true); });
      moveOne(k, false) || moveOne(k, true) || moveOne(k, false, false, true) || moveOne(k, true, false, true) || moveOne(k, false, true) || moveOne(k, true, true);
    });
    return back(out);
  }
  /* words put where they meet nothing drawn yet: put(cands, set) draws each candidate (a function of a scratch Gfx that has set's ref, ow, u)
     and keeps the first that meets nothing, else the one that meets least (a meeting with words of the same owner counts most: moving the
     points apart cannot undo it). What is drawn is kept in a grid of 8 mm cells, so a look is quick. */
  /* [E48] (stage 31, F7: "each addition moves other labels far") H: { hint: { '<owner>#<n>': i }, pick: {} }: the candidate a label took last
     time (edits[view]['@lh'], written by the page as a change is made) tried first, kept when it meets nothing; pick: what each took now */
  /* [E62] keep: boxes ({ b: [x0, y0, x1, y1], ow }) that no other owner's words go into: the detailed drawing's ODF boxes, whose title no longer
     fills them (item 115); an outline box alone would take a cable's words into its empty middle */
  function placer(G, outline, H, keep) {
    const cells = new Map(), C = 8, key = (i, j) => i + ',' + j;
    const add = Q => clashItems(Q, outline).forEach(it => { for (let i = Math.floor(it.b[0] / C); i <= Math.floor(it.b[2] / C); i++) for (let j = Math.floor(it.b[1] / C); j <= Math.floor(it.b[3] / C); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); } });
    const meets = Q => {
      let n = 0; const seen = new Set();
      clashItems(Q, outline).forEach(c => { seen.clear(); for (let i = Math.floor((c.b[0] - TXGAP) / C); i <= Math.floor((c.b[2] + TXGAP) / C); i++) for (let j = Math.floor((c.b[1] - TXGAP) / C); j <= Math.floor((c.b[3] + TXGAP) / C); j++) (cells.get(key(i, j)) || []).forEach(o => { if (seen.has(o)) return; seen.add(o); if (clashOf(c, o)) n += c.p.ow && c.p.ow === o.p.ow ? 100 : 1; });
        if (keep && c.t === 2) keep.forEach(r => { if (r.ow !== c.p.ow && c.b[0] < r.b[2] && c.b[2] > r.b[0] && c.b[1] < r.b[3] && c.b[3] > r.b[1]) n += 10; }); });
      return n;
    };
    add(G.p); const nth = new Map();
    return {
      put: (cands, set, fix) => {
        let pick = null, best = Infinity, pi = -1, hk = null, h = null;
        const id = H && set && (set.ref || set.u || set.ow); if (id) { const n = nth.get(id) || 0; nth.set(id, n + 1); hk = id + '#' + n; h = H.hint ? H.hint[hk] : null; }
        const draw = i => { const T = new Gfx(); Object.assign(T, set); cands[i](T); return T.p; };
        if (h != null && h >= 0 && h < cands.length) {
          /* (where it was, when that meets nothing; else the free place nearest to it, so a word moves as little as it can) */
          const P0 = draw(h), k0 = fix ? 0 : meets(P0); pick = P0; pi = h; /* (fix: kept there whatever it meets) */
          if (k0 && P0.length) { const b0 = primBox(P0), c0 = [(b0[0] + b0[2]) / 2, (b0[1] + b0[3]) / 2]; let bk = k0, bd = 0;
            cands.forEach((f, i) => { if (i === h) return; const Q = draw(i); if (!Q.length) return; const k = meets(Q), b = primBox(Q), d = Math.hypot((b[0] + b[2]) / 2 - c0[0], (b[1] + b[3]) / 2 - c0[1]); if (k < bk || (k === bk && d < bd)) { bk = k; bd = d; pick = Q; pi = i; } }); }
        } else for (let i = 0; i < cands.length; i++) { const Q = draw(i), k = meets(Q); if (k < best) { best = k; pick = Q; pi = i; } if (!k) break; }
        if (pick) { G.p.push(...pick); add(pick); }
        if (hk && pi >= 0) H.pick[hk] = pi;
        return pick;
      }
    };
  }
  /* coordinates as "lat, lon" with 6 decimals (the owner); anything else as it came */
  const coordTxt = v => { const s = String(v == null ? '' : v).trim(), m = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/.exec(s); return m ? (+m[1]).toFixed(6) + ', ' + (+m[2]).toFixed(6) : s; };

  /* the single line diagram. The main route (trunk) runs left to right; what hangs off it hangs below, each point's children in a row under
     it. Every word has a place of its own: a closure's words above it (on the trunk) or above at its right (off it), a site's name and FDU
     block beside, above or below it, a cable's words under it (beside an upright one), its fibers at a closure over its end. Two or more
     cables between the same two points run side by side, each with its own words. The drawing is laid out, then every word is checked
     against every other word, symbol and line; where two meet, the points move apart (a trunk gap grows, a branch hangs lower or further
     right) and it is drawn again, until nothing meets. P.sldClash: what still meets (0). */
  function looseSyms(P, G) {
    const loose = P.m.noLoose ? [] : P.pts.filter(p => p.loose && !P.adj.get(p.id).length);
    if (loose.length) { const bb = G.p.length ? primBox(G.p) : [0, 0, 0, 0]; let lx = bb[0] + 8;
      loose.forEach(p => { const y = bb[3] + 14, isNew = p.status !== 'existing', lay = p.type === 'dnap' ? (isNew ? 'DNAP_NEW' : 'DNAP_EXIST') : (isNew ? 'SITE_NEW' : 'SITE_EXIST');
        G.ref = 'pt:' + p.id; G.ow = 'n:' + p.id; G.pt = 'pt:' + p.id;
        if (isByp(P, p.id)) bypassIcon(G, lx, y, lay); else if (p.type === 'closure') pentagon(G, lx, y, 2.8, isNew ? 'CLOSURE_NEW' : 'CLOSURE_EXIST'); else if (p.type === 'dnap') boxIcon(G, lx, y, lay, 1, p); else fduIcon(G, lx, y, lay);
        G.ref = null; G.pt = null; const w = Math.max(textW(up(p.name || p.id), 2), textW('NO CABLE YET', 1.6));
        G.pt = 'lbl:' + p.id; G.txs(lx, y - 8.5, [{ s: up(p.name || p.id), o: { bold: true } }, { s: 'NO CABLE YET', lay: 'NOTE' }], 2, 'TEXT', { al: 'c', gap: 2.6, pcs: ['n', 'r'] }); G.pt = null; G.ow = null;
        lx += Math.max(26, w + 10); }); }
  }
  function accessSLD(P) {
    const T = trunkOf(P);
    if (!T.length) { const G = new Gfx(); G.tx(0, 0, 'ADD THE POINTS AND THE CABLES TO DRAW THE SINGLE LINE DIAGRAM.', 3, 'NOTE'); looseSyms(P, G); return block(G); }
    const n = T.length, col = new Map(), par = new Map(), kids = new Map(), NEW = P.m.sldRows === 2; /* ([E78] a drawing made before: as it was laid, until Arrange) */
    T.forEach((id, i) => { col.set(id, i); kids.set(id, []); });
    const q0 = T.slice();
    while (q0.length) {
      const u = q0.shift();
      P.adj.get(u).slice().sort((a, b) => a.c.k - b.c.k).forEach(e => { if (col.has(e.o)) return; col.set(e.o, col.get(u)); par.set(e.o, u); kids.get(u).push(e.o); kids.set(e.o, []); q0.push(e.o); });
    }
    P.pts.forEach(p => { if (P.adj.get(p.id).length && !col.has(p.id)) P.warn.push(P.label(p.id) + ' is not joined to the main route, so it is left off the diagram.'); });
    /* the cables between the same two points, drawn side by side */
    const pairs = [], pairOf = new Map();
    P.cables.forEach(c => {
      if (!col.has(c.from) || !col.has(c.to)) return;
      let g = pairs.find(x => (x.a === c.from && x.b === c.to) || (x.a === c.to && x.b === c.from));
      if (!g) { g = { a: c.from, b: c.to, cs: [] }; pairs.push(g); }
      pairOf.set(c, g); g.cs.push(c);
    });
    const beyond = id => !!(P.beyond && P.beyond.has(id)), plainEnd = id => beyond(id) && P.byId.get(id).type === 'site', spare = c => !!(P.spare && P.spare.has(c));
    const half = id => { const p = P.byId.get(id); return plainEnd(id) ? [7, 4.5] : p.type === 'site' ? [11, 6.5] : p.type === 'dnap' ? boxHalf(p) : isByp(P, id) ? [5, 2.6] : [2.8, 2.8]; };
    const trim = (id, ux, uy) => { const [hw, hh] = half(id); return Math.min(Math.abs(ux) > 1e-9 ? hw / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-9 ? hh / Math.abs(uy) : 1e9) + 0.6; };
    const angOf = (ux, uy) => { let a = Math.atan2(uy, ux) * 180 / Math.PI; if (a > 90.01) a -= 180; if (a <= -89.99) a += 180; return a; };
    /* a cable's words, under it: its ID (TBF until given), EXISTING or its length (green box) and size, its leg, NOT SPLICED for a spare */
    const cableRows = c => {
      const tl = c.status === 'existing' ? 'SITE_EXIST' : 'SITE_NEW', perBuf = c.fpt && c.fpt !== 12 ? ' · ' + c.fpt + 'F/BUFFER' : '', R = [{ d: 3, s: c.name, h: 1.7, lay: tl }];
      /* [E64] AE or UG after FOC: EXISTING 72 FOC UG, 72C FOC AE */
      if (c.status === 'existing') R.push({ d: 6, s: 'EXISTING ' + c.size + ' FOC' + (c.meth ? ' ' + c.meth : '') + perBuf, h: 1.7, lay: tl });
      else { const t = partsTxt(c) || lenTxt(c.length); R.push(t ? { d: 6.4, s: t, h: 1.8, lay: 'TEXT', box: true } : { d: 6.4, s: 'LENGTH TBF', h: 1.6, lay: 'NOTE' }); R.push({ d: 10, s: focW(c) + perBuf, h: 1.6, lay: 'NOTE' }); /* [E71] per part */
        /* [E38] (stage 29, item 77) the end-to-end distance of the connections it carries, when an OTDR reading was given */
        const od = [...new Set(P.legs.filter(l => l.routed && l.test && (l.fibers || []).some(f => f.key === c.key)).map(l => otdrTxt(l.test.otdr)).filter(Boolean))];
        if (od.length) R.push({ d: 13.2, s: od.length > 1 ? 'OTDR ' + od.map(x => x.replace(/^OTDR /, '').replace(/ m$/, '')).join(' / ') + ' m' : od[0], h: 1.6, lay: 'NOTE' }); }
      if (c.leg) R.push({ d: c.status === 'existing' ? 9.5 : R[R.length - 1].d + 3.5, s: up(c.leg), h: 1.8, lay: tl });
      if (spare(c)) R.push({ d: R[R.length - 1].d + 3.4, s: 'NOT SPLICED · FOR FUTURE', h: 1.6, lay: 'NOTE', bold: true });
      if (c.tbf) R.push({ d: R[R.length - 1].d + 3.4, s: String(c.tbf).toUpperCase(), h: 1.6, lay: 'TEXT' }); /* [E12] (demo 4) its fibers in use: TBF */
      /* [E52] (stage 32, Q13, the owner: yes to "show the fiber count on a bypass way you drew by hand") a cable of a way drawn by hand through a
         bypass (a connection whose way passes a bypass, [A5]): the fibers the way carries, as on the CONNECTIONS table (12F). model.noWayCount: none */
      const hw = P.m.noWayCount ? [] : P.legs.filter(l => l.state !== 'future' && (l.via || []).some(v => isByp(P, v)) && (l.fibers || []).some(f => f.key === c.key));
      if (hw.length) R.push({ d: R[R.length - 1].d + 3.4, s: hw.map(l => l.n + 'F').join(' + '), h: 1.8, lay: 'FIBER_USED', bold: true });
      return R;
    };
    /* its fibers at a closure end (one label per direction at a branch, F1-6 → BALIWAG; a dashed box for a leg spliced only); the cable
       going on from a dummy NAP: its fibers capped there */
    const endLabels = (c, id) => {
      const p = P.byId.get(id);
      if (spare(c)) return p.type === 'dnap' && !beyond(id) && P.onward && P.onward.has(c) ? [{ s: fmtRanges(seq(1, c.size), 'F') + ' CAPPED', lay: 'NOTE' }] : [];
      const dnSide = p.type === 'dnap' && dnUse(P, p) === 'odf' && P.adj.get(id).length > 1; /* [E27] */
      if (p.meet) return [];
      if (p.type !== 'closure' && !dnSide && !(p.type === 'dnap' && !P.m.dnapEnd && ((P.nodeSp.get(id) || []).length || (P.thru.get(id) || []).length))) return [];
      const gs = labelsAt(P, id, c);
      /* [E57] (stage 33, item 102, the owner: "do not split into 2 lines for the same cable fiber cores.. it must be on line only per cable and
         will only indicate the fiber number used on that cable") one line per cable end, only its fibers' numbers: F1-4, F5-8. Each
         connection's range is a run of its own on that line ([E56]: picked, moved and lit on its own); where each goes is said at its ends
         and in the CONNECTIONS table */
      const line = (tb) => { if (!gs.length) return [];
        if (tb) return [{ s: 'TBF', lay: 'FIBER_USED', ref: 'leg:' + gs[0].id, pc: gs[0].pk, opc: pcKey(gs[0].id), cn: [].concat(...gs.map(g => g.ids.map(String))) }];
        const runs = gs.map((g, i) => ({ s: (g.f.length ? fmtRanges(g.f, 'F') : 'NO FREE FIBERS') + (i < gs.length - 1 ? ',' : ''), t: g.f.length ? fmtRanges(g.f, 'F') : 'NO FREE FIBERS', oc: g.oc.length === 1 ? g.oc[0] : null, boxed: g.look === 'spliced', ref: 'leg:' + g.id, pc: g.pk, opc: pcKey(g.id), cn: g.ids.map(String) }));
        return runs.length === 1 ? [Object.assign({ lay: 'FIBER_USED', runs: [runs[0]] }, runs[0])] : [{ s: runs.map(r => r.s).join(' '), lay: 'FIBER_USED', runs }]; };
      if (isByp(P, id)) { const pr = bypPorts(P, id, c); return line(false)
        .concat(bypFdu(P, id, c) ? [{ s: bypFdu(P, id, c), lay: 'TEXT', ref: 'pt:' + id }] : []).concat(pr.length ? [{ s: 'PORT ' + fmtRanges(pr), lay: 'TEXT', ref: 'pt:' + id }] : []); }
      return line(P.ctbf.has(id + '|' + c.key));
    };
    const cloLines = p => {
      if (p.meet) return meetLines(P, p); /* [E68] */
      if (isByp(P, p.id)) return [{ s: up(p.name) + (p.code ? ' (' + up(p.code) + ')' : ''), o: { bold: true } }, { s: 'BYPASS', o: { bold: true }, lay: 'FIBER_USED' }].concat(bypInfo(P, p.id), p.later ? ['LOOP IN LATER'] : []);
      const isNew = p.status !== 'existing', nm = up(p.name), coord = coordTxt(p.coords), L = [isNew ? 'PROPOSED CLOSURE' : 'EXISTING CLOSURE'];
      if (nm && !/^C\d*$/.test(nm)) L.push(nm);
      if (mountTxt(P, p)) L.push(mountTxt(P, p)); /* [E25] */
      if (beyond(p.id)) L.push('NOT SPLICED'); else if (isNew) { L.push(kindNow(P, p.id)); if (strTxt(P, p.id) && spliceKind(P, p.id) !== strTxt(P, p.id)) L.push(strTxt(P, p.id)); } /* [E16] */
      if (foundTxt(P, p.id)) L.push(foundTxt(P, p.id)); /* [E35] */
      if (coord) L.push('Coordinates:', coord); else L.push({ s: 'Coordinates: "TBF"', o: { bold: true }, lay: 'FIBER_USED' });
      return L;
    };
    /* [E56] how many of cloLines' first lines are its name (PROPOSED CLOSURE and its ID; a bypass's name and BYPASS) */
    const cloNameN = p => isByp(P, p.id) ? 2 : p.meet ? 1 : 1 + (up(p.name) && !/^C\d*$/.test(up(p.name)) ? 1 : 0);
    /* the As-Built tags at the legs' homing ends (the As-Plan carries no testing words) */
    const tags = new Map();
    if (P.stage === 'built') P.legs.forEach(l => { if (l.bad || !l.routed || l.state === 'future') return; if (!tags.has(l.home)) tags.set(l.home, []); tags.get(l.home).push(l); });

    /* the layout: the trunk's gaps, how low each point's children hang (dy), how far right a child sits after its left sibling (sx), how far
       apart the cables of a pair run (lens): grown where words meet */
    const stackHalf = new Map();
    T.forEach((id, i) => {
      const p = P.byId.get(id);
      if (p.type === 'closure') stackHalf.set(id, Math.max(...cloLines(p).map(t => textW(typeof t === 'string' ? t : t.s, 1.9, typeof t !== 'string'))) / 2);
      else if (n === 1 || (i > 0 && i < n - 1)) { const nm = up(p.name), L = [nm || 'SITE'].concat(p.code ? ['(' + up(p.code) + ')'] : []).map(t => textW(t, 2.4, true)).concat((plainEnd(id) ? [] : siteLines(P, p)).map(t => textW(typeof t === 'string' ? t : t.s, 1.9))); stackHalf.set(id, Math.max(...L) / 2); }
      else stackHalf.set(id, half(id)[0]);
    });
    const DX0 = n > 1 ? Math.max(36, Math.min(92, 300 / (n - 1))) : 0, DY0 = 60, KX = 40;
    /* [E78] (the owner, 23 Dec 2026: "every details is accurate and in Good place") the words of two neighbours on the trunk, and the words of
       the cables that run beside each other between them, 3 mm apart from the start, so none reads as the next one's */
    const beside = (a, b) => { const g = pairs.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); return !g || g.cs.length < 2 ? 0 : Math.max(...g.cs.map(c => Math.max(...cableRows(c).map(r => textW(r.s, r.h, r.bold))))) + 3; };
    const gap = T.slice(1).map((id, i) => Math.max(DX0, !NEW ? 0 : (stackHalf.get(T[i]) || 0) + (stackHalf.get(id) || 0) + 3 + beside(T[i], id))), dy = new Map(), sx = new Map(), lens = new Map();
    /* [E28] (demo 7, the owner: "for a long cable, do not let the details to cramp on a space, we can utilize the whole canvas by allowing the SLD
       to turn down, side or up just to fit or divide it in a multple sheet") a trunk too long for one row at readable words folds: FOLD, its rows
       of trunk points [i0, i1], the first left to right, the next right to left under it (the cable between two rows turns down), and so on;
       rowGap: the room under each row, grown where words of two rows meet (model.noFold: one row, as before) */
    let FOLD = null, SPLIT = null; const rowGap = [], ROWH = 34;
    const place = () => {
      const pos = new Map(); let x = 0;
      T.forEach((id, i) => { if (i) x += gap[i - 1]; pos.set(id, { x, y: 0, trunk: true, i, row: 0 }); });
      /* ([E78] every row but the last as wide as the widest, its points spread evenly: the turns one under the other at both sides) */
      if (FOLD) { const wR = FOLD.map(([a, b]) => pos.get(T[b]).x - pos.get(T[a]).x), W = NEW ? Math.max(...wR) : 0; let X = 0;
        FOLD.forEach(([i0, i1], r) => { const xa = pos.get(T[i0]).x, ex = NEW && r < FOLD.length - 1 && i1 > i0 ? (W - wR[r]) / (i1 - i0) : 0; for (let i = i0; i <= i1; i++) { const q = pos.get(T[i]), o = q.x - xa + (i - i0) * ex; q.x = r % 2 ? X - o : X + o; q.row = r; } X = pos.get(T[i1]).x; }); }
      const q = T.slice();
      while (q.length) {
        const u = q.shift(), pu = pos.get(u); let x0 = pu.x;
        kids.get(u).forEach((v, j) => { x0 += (j ? KX : 0) + (sx.get(v) || 0); pos.set(v, { x: x0, y: pu.y - (dy.get(u) || DY0), trunk: false, row: pu.row }); q.push(v); });
      }
      if (FOLD) {
        const low = FOLD.map(() => 0); for (const [, p] of pos) low[p.row] = Math.min(low[p.row], p.y);
        let Y = 0; const off = FOLD.map((_, r) => { const o = Y; Y += -low[r] + ROWH + (rowGap[r] || 0); return o; });
        for (const [, p] of pos) p.y -= off[p.row];
      }
      return pos;
    };
    const draw = pos => {
      const G = new Gfx(), fibTop = new Map(), geo = [], feet = new Map();
      /* 1. the cables' lines, a pair at a time: the first straight, the next ones beside it, under the words of the one before. A pair on the
         trunk whose end has a cable hanging below it runs above the trunk instead, leaving along the trunk until clear of the words over its ends */
      for (const g of pairs) {
        let A = pos.get(g.a), B = pos.get(g.b), a = g.a, b = g.b;
        if (A.x > B.x + 1e-6 || (Math.abs(A.x - B.x) < 1e-6 && A.y < B.y)) { const t = A; A = B; B = t; a = g.b; b = g.a; }
        const L = Math.hypot(B.x - A.x, B.y - A.y) || 1, ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, ta = trim(a, ux, uy), tb = trim(b, -ux, -uy);
        const ang = angOf(ux, uy), r = ang * Math.PI / 180, vert = Math.abs(ux) < 1e-6, level = Math.abs(uy) < 1e-6;
        /* the words' side: under the line, left of an upright one. The fibers at its ends: over a level line, on the words' side of any other
           (clear of the line it hangs from), at the ends where the words are in the middle */
        const s = vert ? [-1, 0] : [Math.sin(r), -Math.cos(r)], fs = level ? -1 : 1;
        /* upw: the pair runs on the other side: on the trunk when a cable hangs below an end; a slanting pair (a branch beside its siblings) away from them */
        const hangs = id => P.adj.get(id).some(e => pos.has(e.o) && !pos.get(e.o).trunk), upw = g.cs.length > 1 && (level ? A.trunk && B.trunk && (hangs(a) || hangs(b)) : !vert);
        /* (that stretch runs beside the trunk, not on it: it leaves the closure on a short slant, just over the first cable's fibers at
           that end and under the closure's words, each next cable 1.5 mm higher and steeper; the first cable's fibers there start after
           the slants, ftw) */
        const ftOn = upw && level && g.cs.length > 1, footH = (id, j) => { const k = endLabels(g.cs[0], id).length; return (k ? 2.4 + (k - 1) * 3.6 + 2.3 : 1.6) + (j - 1) * 1.5; };
        const footW = (id, j) => footH(id, j) / Math.tan(Math.min(82, 52 + 10 * j) * Math.PI / 180), ftw = id => ftOn ? (id === a ? ta : tb) + footW(id, 1) + 0.9 : 0;
        /* (clear of the words over its end, and of the straight cable's fibers there) */
        const labEnd = id => Math.max(0, ...g.cs.map(c => Math.max(0, ...endLabels(c, id).map(x => { const w = textW(x.s, 1.9); return Math.max(9, half(id)[0] + 1.6 + w / 2, ftw(id) + w / 2) + w / 2; }))));
        const clrA = upw && level ? Math.max(0, Math.max(stackHalf.get(a) || 0, labEnd(a)) + 1.5 - ta) : 0, clrB = upw && level ? Math.max(0, Math.max(stackHalf.get(b) || 0, labEnd(b)) + 1.5 - tb) : 0;
        const nLab = g.cs.map(c => Math.max(endLabels(c, a).length, endLabels(c, b).length)), lab = k => 2.4 + nLab[k] * 3.6;
        /* a cable that would run through another point's symbol (one that comes back to the route, a loop) runs beside it instead, clear of it */
        const sg0 = upw ? -1 : 1, blocked = o0 => { let need = 0; for (const [id, q] of pos) { if (id === a || id === b) continue;
          const [hw, hh] = half(id), t = (q.x - A.x) * ux + (q.y - A.y) * uy, eL = hw * Math.abs(ux) + hh * Math.abs(uy), e = hw * Math.abs(s[0]) + hh * Math.abs(s[1]) + 2.5, ds = ((q.x - A.x) * s[0] + (q.y - A.y) * s[1]) * sg0;
          if (t + eL > ta && t - eL < L - tb && Math.abs(ds - o0) < e) need = Math.max(need, ds + e + 3); } return need; };
        let byp = 0; for (let k = 0; k < 4; k++) { const nb = blocked(byp); if (nb <= byp + 1e-6) break; byp = nb; }
        let off = byp, ang0 = 0;
        g.cs.forEach((c, j) => {
          const rows = cableRows(c), last = rows[rows.length - 1], depth = last.d + last.h * 0.75, sg = upw ? -1 : 1, o = sg * off, ft = j && ftOn;
          /* (the lower feet run on further than the higher ones, so each next cable stays outside the one before) */
          const more = ft ? (g.cs.length - 1 - j) * 1.2 : 0, cA = j ? (ft ? Math.max(clrA, footW(a, j) + 0.5) + more : clrA) : 0, cB = j ? (ft ? Math.max(clrB, footW(b, j) + 0.5) + more : clrB) : 0;
          /* (the slant to its offset: each next cable's steeper by 10 degrees at least, so two never run together from the closure) */
          const rise = off - (ft ? Math.max(footH(a, j), footH(b, j)) : 0);
          let J = j || byp ? Math.min(3 + off * 0.3, Math.max(1.5, (L - ta - tb - cA - cB) / 2 - 3)) : 0;
          if (J && j > 1 && rise > 0 && Math.atan2(rise, J) * 180 / Math.PI < ang0 + 10) J = Math.max(0.6, rise / Math.tan(Math.min(86, ang0 + 10) * Math.PI / 180));
          if (J && rise > 0) ang0 = Math.atan2(rise, J) * 180 / Math.PI;
          const pts = [[A.x + ux * ta, A.y + uy * ta]];
          if (ft) { const h = sg * footH(a, j), w = footW(a, j); pts.push([A.x + ux * (ta + w) + s[0] * h, A.y + uy * (ta + w) + s[1] * h], [A.x + ux * (ta + cA) + s[0] * h, A.y + uy * (ta + cA) + s[1] * h]); }
          else if (cA > 0.01) pts.push([A.x + ux * (ta + cA), A.y + uy * (ta + cA)]);
          const P1 = [A.x + ux * (ta + cA + J) + s[0] * o, A.y + uy * (ta + cA + J) + s[1] * o], P2 = [B.x - ux * (tb + cB + J) + s[0] * o, B.y - uy * (tb + cB + J) + s[1] * o];
          if (j || byp) pts.push(P1, P2);
          if (ft) { const h = sg * footH(b, j), w = footW(b, j); pts.push([B.x - ux * (tb + cB) + s[0] * h, B.y - uy * (tb + cB) + s[1] * h], [B.x - ux * (tb + w) + s[0] * h, B.y - uy * (tb + w) + s[1] * h]); [[a, footH(a, j)], [b, footH(b, j)]].forEach(([id, v]) => feet.set(id, Math.max(feet.get(id) || 0, v))); }
          else if (cB > 0.01) pts.push([B.x - ux * (tb + cB), B.y - uy * (tb + cB)]);
          pts.push([B.x - ux * tb, B.y - uy * tb]);
          G.ref = 'cab:' + c.key; G.ow = 'c:' + c.key;
          G.pl(pts, c.status === 'existing' ? 'FOC_EXIST' : 'FOC_NEW');
          /* ws: the side its words go (+1 the words' side, -1 the other); fsj: its fibers' side */
          geo.push({ c, g, j, a, b, A, B, ux, uy, ta: ta + cA, tb: tb + cB, ang, s, ws: j && upw ? -1 : 1, fsj: j && upw ? (level ? 1 : -1) : fs, off: o, J, rows, L, lens: g.cs.length > 1, upw,
            flat: Math.hypot(P2[0] - P1[0], P2[1] - P1[1]), mx: (P1[0] + P2[0]) / 2, my: (P1[1] + P2[1]) / 2, ftw: j ? null : ftw });
          /* (the next cable over the first one's fibers at its ends: on its feet, so no higher than they are, unless its own fibers need room under it) */
          if (upw && level) off += (j ? Math.max(depth + 3, j + 1 < g.cs.length ? lab(j + 1) + 1.2 : 0) : ftOn ? Math.max(footH(a, 1), footH(b, 1), lab(1) + 1.2) : lab(0) + (g.cs.length > 1 ? lab(1) : 0) + 1.2) + (lens.get(g) || 0);
          else if (upw) off += (j ? Math.max(depth, lab(j)) + 3 : 4.5) + (lens.get(g) || 0); /* (line 0's words and fibers are on its far side) */
          else off += Math.max(depth + 3, j + 1 < g.cs.length ? lab(j + 1) + 1.2 : 0) + (lens.get(g) || 0);
          G.ref = null; G.ow = null;
        });
      }
      /* 2. the symbols */
      for (const [id, ps] of pos) {
        const p = P.byId.get(id), isNew = p.status !== 'existing', lay = p.type === 'dnap' ? (isNew ? 'DNAP_NEW' : 'DNAP_EXIST') : (isNew ? 'SITE_NEW' : 'SITE_EXIST'), [hw, hh] = half(id);
        G.ref = 'pt:' + id; G.ow = 'n:' + id; G.pt = 'pt:' + id;
        if (isByp(P, id)) bypassIcon(G, ps.x, ps.y, isNew ? 'SITE_NEW' : 'SITE_EXIST');
        else if (p.meet) meetIcon(G, ps.x, ps.y);
        else if (p.type === 'closure') pentagon(G, ps.x, ps.y, 2.8, isNew ? 'CLOSURE_NEW' : 'CLOSURE_EXIST');
        else if (plainEnd(id)) fduIcon(G, ps.x, ps.y, lay, 2 * hw, 2 * hh); else if (p.type === 'dnap') boxIcon(G, ps.x, ps.y, lay, 1, p); else fduIcon(G, ps.x, ps.y, lay);
        G.ref = null; G.ow = null; G.pt = null;
      }
      /* then the words, each in the first of its places that meets nothing drawn so far (in the order of preference), else the first */
      const LH = { hint: (P.m.edits && P.m.edits.sld && P.m.edits.sld['@lh']) || null, pick: {} }; (P.lblPick = P.lblPick || {}).sld = LH.pick; /* [E48] */
      const put = placer(G, false, LH, SPLIT ? SPLIT.y.map(y => ({ b: [-1e6, y - 1.6 / SPLIT.s, 1e6, y + 1.6 / SPLIT.s], ow: null })) : null).put; /* ([E78] no words across a sheet's edge) */
      /* 3. each cable's words: under it (beside an upright one) in its middle; else over it, or a little along it */
      geo.forEach(q => {
        const { c, s, ang } = q, r = ang * Math.PI / 180, ex = Math.cos(r), ey = Math.sin(r);
        const rowsAt = (T, sd, along) => q.rows.forEach(rw => {
          const x = q.mx + ex * along + sd * s[0] * rw.d, y = q.my + ey * along + sd * s[1] * rw.d;
          if (rw.box) {
            const w = textW(rw.s, 1.8) + 2, h = 3.2;
            T.pt = PK.len(c.key); T.fl([[x - ex * w / 2 - s[0] * h / 2, y - ey * w / 2 - s[1] * h / 2], [x + ex * w / 2 - s[0] * h / 2, y + ey * w / 2 - s[1] * h / 2], [x + ex * w / 2 + s[0] * h / 2, y + ey * w / 2 + s[1] * h / 2], [x - ex * w / 2 + s[0] * h / 2, y - ey * w / 2 + s[1] * h / 2]], 'LENGTH');
            T.tx(x, y, rw.s, 1.8, 'TEXT', { al: 'c', va: 'm', rot: ang }); T.pt = null;
          } else T.tx(x, y, rw.s, rw.h, rw.lay, { al: 'c', va: 'm', rot: ang, bold: rw.bold });
        });
        const sh = Math.max(0, q.flat / 2 - 14), w = q.ws, cands = [T => rowsAt(T, w, 0)], other = !q.lens || (q.upw ? q.j === 0 : q.j === q.g.cs.length - 1);
        if (sh > 4) [0.5, -0.5, 1, -1, 0.25, -0.25, 0.75, -0.75].forEach(f => cands.push(T => rowsAt(T, w, f * sh)));
        if (other) [0].concat(sh > 4 ? [0.5, -0.5, 1, -1] : []).forEach(f => cands.push(T => rowsAt(T, -w, f * sh)));
        put(cands, { ref: 'cab:' + c.key, ow: 'c:' + c.key });
      });
      /* 4. its fibers at a closure (and a dummy NAP's capped cable): over its end, else further along it, else on its other side */
      geo.forEach(q => {
        const { c, A, B, ux, uy, s, fsj, off, J, ang } = q;
        [[q.a, 1, q.ta], [q.b, -1, q.tb]].forEach(([id, sg, t0]) => {
          const list = endLabels(c, id), hw = half(id)[0]; if (!list.length) return;
          /* [E60] (stage 34, item 107) a cable's end whose ranges go to different sides: each range on the side of the cable it is spliced
             into there (that cable leaving the point to the left of this one: left of it; of a level one: over or under it), each its own
             words, no comma, never across the line; a range spliced straight on (or into more than one cable) on the side the words take.
             One range, or all to one side: as before. Cables run side by side between two points: as before */
          const sideOf = r => { if (q.lens || !r || !r.oc) return 0; const q2 = geo.find(z => z.c === r.oc && (z.a === id || z.b === id)), me = pos.get(id); if (!q2 || !me) return 0;
            const far = q2.a === id ? q2.B : q2.A, vx = far.x - me.x, vy = far.y - me.y, L2 = Math.hypot(vx, vy) || 1, t = (vx * s[0] + vy * s[1]) / L2; return Math.abs(t) < 0.35 ? 0 : (t > 0 ? 1 : -1); };
          const at = (T, sd, more, gp) => list.forEach((x, k) => {
            const rs0 = x.runs || [x], pf = rs0.map(sideOf), split = rs0.length > 1 && new Set(pf.map(v => v || sd)).size > 1;
            /* (each side's runs, as a line: the words of the ranges of that side, a comma between them there) */
            const lines = (split ? [sd, -sd] : [sd]).map(sv => { const rr = rs0.map((r, i) => ({ r, i })).filter(z => !split || (pf[z.i] || sd) === sv); if (!rr.length) return null;
              const ws = split ? rr.map((z, j) => z.r.t != null ? z.r.t + (j < rr.length - 1 ? ',' : '') : z.r.s) : rr.map(z => z.r.s); return { sv, rr, ws, w: split ? textW(ws.join(' '), 1.9) : textW(x.s, 1.9) }; }).filter(Boolean);
            const w = Math.max(...lines.map(l => l.w)), d = Math.max(9, hw + 1.6 + w / 2, q.j ? t0 + J + 1.2 + w / 2 : 0, q.ftw ? q.ftw(id) + w / 2 : 0) + more, o = 2.4 + (gp || 0) + k * 3.6;
            lines.forEach(ln => {
              const x0 = (sg > 0 ? A.x + ux * d : B.x - ux * d) + s[0] * (off + ln.sv * o), y0 = (sg > 0 ? A.y + uy * d : B.y - uy * d) + s[1] * (off + ln.sv * o);
              /* ([E57] the runs of one line, side by side along it, centred as the whole line is) */
              const ra = ang * Math.PI / 180, ex = Math.cos(ra), ey = Math.sin(ra), gap = ln.rr.length > 1 ? (ln.w - ln.ws.reduce((t, v) => t + textW(v, 1.9), 0)) / (ln.rr.length - 1) : 0;
              let u = -ln.w / 2;
              ln.rr.forEach((z, j) => { const r = z.r, i = z.i, tx = ln.ws[j];
                const wr = textW(tx, 1.9), cx = x0 + ex * (u + wr / 2), cy = y0 + ey * (u + wr / 2), bw = wr - (/,$/.test(tx) ? textW(',', 1.9) : 0); u += wr + gap;
                T.ref = r.ref || x.ref || 'cab:' + c.key; T.pt = r.boxed ? 'fb:' + c.key + '|' + id + '|' + k + '.' + i : null; T.pc = r.pc || 'x'; T.opc = r.opc != null ? r.opc : null;
                T.tx(cx, cy, tx, 1.9, x.lay, { al: 'c', va: 'm', rot: ang, cn: r.cn || null });
                if (r.boxed) rotBox(T, cx - ex * (wr - bw) / 2, cy - ey * (wr - bw) / 2, bw + 1.6, 3.4, ang, 'FIBER_RESERVED');
                T.pt = null; T.pc = null; T.opc = null;
              });
            });
          });
          const cands = [];
          [0, 7, 14, 22, 32].forEach(more => { cands.push(T => at(T, fsj, more)); if (!q.lens) cands.push(T => at(T, -fsj, more)); });
          /* (else a little further from the line, or on the other side of a cable that runs beside another) */
          [0, 7, 14, 22, 32].forEach(more => { if (q.lens) cands.push(T => at(T, -fsj, more)); [2.5, 5].forEach(gp => { cands.push(T => at(T, fsj, more, gp)); if (!q.lens) cands.push(T => at(T, -fsj, more, gp)); }); });
          const pick = put(cands, { ow: 'e:' + c.key + '|' + id });
          if (pick && pos.get(id).trunk) pick.forEach(t => { const bx = primBox([t]), top = bx[3] - pos.get(id).y, hs = (stackHalf.get(id) || 0) + 1; if (top > 0 && top < 24 && bx[2] > pos.get(id).x - hs && bx[0] < pos.get(id).x + hs) fibTop.set(id, Math.max(fibTop.get(id) || 0, top)); });
        });
      });
      /* 5. the points' words */
      /* [E78] the first point of a folded trunk's next row: the side outside that row (1 right, -1 left), else 0 */
      const outOf = ps => { const r = NEW && FOLD && ps.trunk ? FOLD.findIndex(([i0]) => i0 === ps.i) : -1; return r > 0 ? (r % 2 ? 1 : -1) : 0; };
      for (const [id, ps] of pos) {
        const p = P.byId.get(id), nm = up(p.name), [hw, hh] = half(id), set = { ref: 'pt:' + id, ow: 'n:' + id };
        if (p.type === 'closure') {
          const L = cloLines(p), h = 1.9, step = h * 1.5, N = L.length, wL = Math.max(...L.map(t => textW(typeof t === 'string' ? t : t.s, h, typeof t !== 'string')));
          const pcs = cloNameN(p) > 1 ? ['n', 'n'] : ['n']; set.pc = 'r'; /* ([E56] its name, then its record: two pieces) */
          if (ps.trunk) put([T => T.txs(ps.x, ps.y + Math.max(6, (fibTop.get(id) || 0) + 0.8, (feet.get(id) || 0) + 1.5) + (N - 1) * step, L, h, 'TEXT', { al: 'c', gap: 1.5, pcs })]
            /* [E78] (at a turn the cable comes down on it from the row above, through words over it: outside the row, beside it, or under it) */
            .concat(outOf(ps) ? [T => T.txs(ps.x + outOf(ps) * 5, ps.y + 0.5 + (N - 1) * step / 2, L, h, 'TEXT', { al: outOf(ps) > 0 ? 'l' : 'r', gap: 1.5, pcs }), T => T.txs(ps.x, ps.y - 4.2 - h, L, h, 'TEXT', { al: 'c', gap: 1.5, pcs }), T => T.txs(ps.x - outOf(ps) * 2.8, ps.y - 4.2 - h, L, h, 'TEXT', { al: outOf(ps) > 0 ? 'l' : 'r', gap: 1.5, pcs })] : []), set);
          else {
            const cl = [];
            [0, 9, 18].forEach(r => cl.push(T => T.txs(ps.x + 5 + r, ps.y + 3.6 + r * 0.4 + (N - 1) * step, L, h, 'TEXT', { gap: 1.5, pcs }), T => T.txs(ps.x - 5 - r, ps.y + 3.6 + r * 0.4 + (N - 1) * step, L, h, 'TEXT', { gap: 1.5, al: 'r', pcs }),
              T => T.txs(ps.x + 5 + r, ps.y - 3.6 - r * 0.4 - h, L, h, 'TEXT', { gap: 1.5, pcs }), T => T.txs(ps.x - 5 - r, ps.y - 3.6 - r * 0.4 - h, L, h, 'TEXT', { gap: 1.5, al: 'r', pcs }),
              T => T.txs(ps.x - wL / 2, ps.y + 4.2 + r + (N - 1) * step, L, h, 'TEXT', { gap: 1.5, pcs }), T => T.txs(ps.x - wL / 2, ps.y - 4.2 - r - h, L, h, 'TEXT', { gap: 1.5, pcs })));
            put(cl, set);
          }
          continue;
        }
        const plain = plainEnd(id), lay = p.type === 'dnap' ? (p.status !== 'existing' ? 'DNAP_NEW' : 'DNAP_EXIST') : (p.status !== 'existing' ? 'SITE_NEW' : 'SITE_EXIST');
        /* a point past a dummy NAP is not a homing of this work: its name (and its FDU's ID when it has one), nothing else */
        const name = [nm || 'SITE'].concat(p.code ? ['(' + up(p.code) + ')'] : []), fdu = up(p.fdu || '');
        const info = plain ? (fdu && fdu !== nm && !/TBF/.test(fdu) ? [fdu] : []) : siteLines(P, p);
        const hN = 2.4, sN = hN * 1.55, hI = 1.9, sI = hI * 1.5, wI = info.length ? Math.max(...info.map(t => textW(typeof t === 'string' ? t : t.s, hI))) : 0, wN = Math.max(...name.map(t => textW(t, hN, true))), wB = Math.max(wN, wI);
        const hBlk = (name.length - 1) * sN + 1.05 * hN + (info.length ? 0.25 * hN + 1.2 + 1.05 * hI + (info.length - 1) * sI : 0) + 0.25 * hI;
        /* a block of name then FDU lines, its top left corner at x, yTop */
        const blk = (T, x, yTop, al) => { const yN = yTop - 1.05 * hN, ax = al === 'r' ? x + wB : x; T.txs(ax, yN, name, hN, 'TEXT', { bold: true, al: al || 'l', pc: 'n' }); if (info.length) T.txs(ax, yN - (name.length - 1) * sN - 0.25 * hN - 1.2 - 1.05 * hI, info, hI, lay, { gap: 1.5, al: al || 'l', pc: 'r' }); }; /* ([E56] its name, its record, each connection: pieces) */
        const tg = tags.get(id) || [], tgS = new Map(), tgK = tg.map(l => twinOf(tgS, l.a === id ? l.b : l.a)); /* (beta 7.57, E19: a tag by its leg's other end, not by its place among the tags here) */
        if (ps.trunk && n > 1 && (ps.i === 0 || ps.i === n - 1)) {
          /* an end of the trunk: the name beside it, outside; the FDU block under it (kept out of the trunk's gap), or above it */
          const lft = ps.i === 0 || !!(FOLD && FOLD.length % 2 === 0); /* ([E28] the last row of a folded trunk runs right to left when it is an even one) */
          put([T => T.txs(lft ? ps.x - hw - 3 : ps.x + hw + 3, ps.y + 1.6, name, hN, 'TEXT', { al: lft ? 'r' : 'l', bold: true, pc: 'n' }), T => T.txs(ps.x, ps.y + hh + 2.6 + 0.25 * hN + (name.length - 1) * sN, name, hN, 'TEXT', { al: 'c', bold: true, pc: 'n' })], set);
          const ib = (T, x, yTop) => T.txs(x, yTop - 1.05 * hI, info, hI, lay, { gap: 1.5, pc: 'r' }), hInf = 1.05 * hI + (info.length - 1) * sI + 0.25 * hI;
          if (info.length) put([T => ib(T, lft ? Math.min(ps.x - hw, ps.x + hw - wI) : ps.x - hw, ps.y - hh - 2.6), T => ib(T, ps.x - wI / 2, ps.y + hh + 2.6 + hInf), T => ib(T, lft ? ps.x - hw - 3 - wI : ps.x + hw + 3, ps.y - 2.6 - 2.4 * 1.55)], set);
        } else if (ps.trunk) put([T => blk(T, ps.x - wB / 2, ps.y + Math.max(hh + 2.6, (feet.get(id) || 0) + 1.5) + hBlk), T => blk(T, ps.x - wB / 2, ps.y - hh - 2.6)]
          .concat(outOf(ps) ? [T => blk(T, outOf(ps) > 0 ? ps.x - hw : ps.x + hw - wB, ps.y - hh - 2.6), T => blk(T, outOf(ps) > 0 ? ps.x + hw + 3 : ps.x - hw - 3 - wB, ps.y + hBlk / 2, outOf(ps) > 0 ? 'l' : 'r')] : []), set); /* (over the feet of a pair beside the trunk; [E78] at a turn, under it or beside it, outside the row) */
        else put([T => blk(T, ps.x + hw + 3, ps.y + hh), T => blk(T, ps.x - hw - 3 - wB, ps.y + hh, 'r'), T => blk(T, ps.x - wB / 2, ps.y - hh - 2.6), T => blk(T, ps.x - wB / 2, ps.y + hh + 2.6 + hBlk),
          T => blk(T, ps.x + hw + 3, ps.y + hh + hBlk), T => blk(T, ps.x + hw + 3, ps.y - hh + 2), T => blk(T, ps.x + hw + 14, ps.y + hh), T => blk(T, ps.x - hw - 14 - wB, ps.y + hh, 'r'),
          T => blk(T, ps.x - wB / 2, ps.y - hh - 12), T => blk(T, ps.x - wB / 2, ps.y + hh + 12 + hBlk)], set);
        /* the As-Built tags at a homing: above or below it, where they are free */
        if (tg.length) {
          const tH = tg.length * 8, tagsAt = (T, y, down, dx) => { let yy = y; tg.forEach((l, k) => { T.pt = PK.tag(id, tgK[k]); T.opc = String(k); const H = tagBox(T, ps.x + (dx || 0), yy, l, down); T.pt = null; T.opc = null; yy += down ? -(H + 1.5) : H + 1.5; }); };
          /* (else beside it, left or right, when a cable runs close above and below it) */
          const tW = Math.max(...tg.map(l => Math.max(...[l.tag[0]].concat(l.tag[1] ? [l.tag[1]] : []).map(s => textW(s, 1.6, true))) + 2.6)), sd = hw + 3 + tW / 2;
          put([T => tagsAt(T, ps.y + hh + 2.5, false), T => tagsAt(T, ps.y - hh - 2.5, true), T => tagsAt(T, ps.y + hh + 2.5 + hBlk + 2, false), T => tagsAt(T, ps.y - hh - 4 - hBlk, true), T => tagsAt(T, ps.y + hh + 6 + tH + hBlk, false),
            T => tagsAt(T, ps.y + hh, true, -sd), T => tagsAt(T, ps.y + hh, true, sd), T => tagsAt(T, ps.y - hh - 2.5, true, -sd), T => tagsAt(T, ps.y + hh + 2.5, false, -sd)], set);
        }
      }
      /* 6. future legs: a short thin grey dashed stub from the new FDU (no length box, fibers xx-xx), the homing named at its tip, where it
         meets nothing: up and out at an end of the trunk, down and left elsewhere, then other ways */
      const stubs = new Map();
      for (const x of P.futures) {
        const A = pos.get(x.from); if (!A) continue;
        const [hwA, hhA] = half(x.from), words = P.stage === 'built' ? 'NOT YET BUILT' : 'LATER (SECOND CABLE)', k = stubs.get(x.from) || 0; stubs.set(x.from, k + 1);
        const lft = A.trunk && n > 1 && A.i === 0, rgt = A.trunk && n > 1 && A.i === n - 1, L = ['xx-xx' + (x.name ? ' (' + x.name + ')' : ''), 'FUTURE FOC → ' + up(P.label(x.to)), words];
        const stub = (T, deg, len) => {
          const ux = Math.cos(deg * Math.PI / 180), uy = Math.sin(deg * Math.PI / 180), a0 = [A.x + Math.sign(Math.round(ux * 100)) * hwA * 0.8, A.y + Math.sign(Math.round(uy * 100)) * hhA], tip = [a0[0] + ux * len, a0[1] + uy * len];
          T.ln(a0[0], a0[1], tip[0], tip[1], 'FOC_FUTURE');
          if (uy > 0) T.txs(tip[0], tip[1] + 1.4 + 2 * 1.7 * 1.5, L, 1.7, 'NOTE', { al: 'c', gap: 1.5 }); else T.txs(tip[0], tip[1] - 3.2, L, 1.7, 'NOTE', { al: 'c', gap: 1.5 });
        };
        const pref = (lft ? [128, 154, 232, 206] : rgt ? [52, 26, 308, 334] : [236, 210, 304, 330, 124, 56]).map(d => d + (k ? (lft || rgt ? 13 : -13) : 0)), cands = [];
        const degs = pref.concat(seq(0, 12).map(i => i * 30).filter(d => pref.indexOf(d) < 0));
        [26 + k * 16, 42 + k * 16, 60 + k * 16, 80 + k * 16].forEach(len => degs.forEach(d => cands.push(T => stub(T, d, len))));
        put(cands, { ref: 'leg:' + x.id, ow: 'n:' + x.from });
      }
      return G;
    };

    /* where a primitive belongs: t, its place along the trunk (a column i, or i + 0.5 for a trunk cable's words), and the point it hangs from */
    const cabK = new Map(P.cables.map(c => [c.key, c])), depthOf = id => { let d = 0; while (par.has(id)) { id = par.get(id); d++; } return d; };
    const whereOf = ow => {
      if (!ow) return null;
      if (ow[0] === 'n') { const id = ow.slice(2); return col.has(id) ? { t: col.get(id), node: id } : null; }
      if (ow[0] === 'e') { /* a cable's fibers at one end: at that point, moving with the far end when it hangs from there */
        const i = ow.lastIndexOf('|'), c = cabK.get(ow.slice(2, i)), id = ow.slice(i + 1); if (!c || !col.has(id)) return null; /* (beta 7.57, E2: 'e:<its cable's key>|<the point>') */
        const o = c.from === id ? c.to : c.from; return { t: col.get(id), node: par.get(o) === id ? o : id, c, end: id };
      }
      const c = cabK.get(ow.slice(2)); if (!c) return null; const ca = col.get(c.from), cb = col.get(c.to);
      return ca !== cb ? { t: (ca + cb) / 2, node: null, c } : { t: ca, node: depthOf(c.from) >= depthOf(c.to) ? c.from : c.to, c };
    };
    const chain = id => { const L = [id]; while (par.has(id)) { id = par.get(id); L.push(id); } return L; };
    let pos = null, G = null, left = [];
    const sig = x => x.p.k + '|' + (x.p.k === 'tx' ? x.p.s : x.p.lay) + '|' + (x.p.ow || '');
    const rowOfT = t => { if (!FOLD) return 0; const k = Math.max(0, Math.min(n - 1, Math.floor(t + 1e-9))); return FOLD.findIndex(([i0, i1]) => k >= i0 && k <= i1); };
    const turnRow = k => FOLD ? FOLD.findIndex(([, i1], r) => r < FOLD.length - 1 && i1 === k) : -1;
    const lay = NIT => { const tries = new Map();
    for (let it = 0; it < NIT; it++) {
      pos = place(); G = draw(pos); left = clashes(G.p);
      if (!left.length) break;
      const RG2 = new Map();
      const G2 = new Map(), DY2 = new Map(), SX2 = new Map(), LS2 = new Map(), bump = (M, k, v) => { if (v > (M.get(k) || 0)) M.set(k, v); };
      const seen = new Set();
      left.forEach(({ a, b }) => {
        const key = sig(a) + '#' + sig(b); if (!seen.has(key)) { seen.add(key); tries.set(key, (tries.get(key) || 0) + 1); } if (tries.get(key) > 16) return;
        const wa = whereOf(a.p.ow), wb = whereOf(b.p.ow); if (!wa || !wb) return;
        const ox = Math.min(a.b[2], b.b[2]) - Math.max(a.b[0], b.b[0]) + 1.2, oy = Math.min(a.b[3], b.b[3]) - Math.max(a.b[1], b.b[1]) + 1.2;
        if (FOLD) { const ra = rowOfT(wa.t), rb = rowOfT(wb.t); if (ra !== rb) { bump(RG2, Math.min(ra, rb), Math.max(oy, 2)); return; } } /* [E28] words of two rows: the rows further apart */
        const kick = v => (tries.get(key) > 8 ? Math.max(v, 3) : v); /* (a slanting word over a thin line measures little: after eight tries, 3 mm at least) */
        /* (wider gaps that did not part them, eight times: the words of what hangs below meet a line that runs across, the trunk or a cable
           back to the route; what hangs there hangs lower too, its cable longer, its words further from that line) */
        const lower = () => { if (tries.get(key) > 8) [wa, wb].forEach(w => { if (w.node != null && par.has(w.node)) bump(DY2, par.get(w.node), kick(oy)); }); };
        if (wa.t !== wb.t) {
          /* in different places along the trunk: the gaps between them grow (a trunk cable's words move half as much as its far end) */
          const lo = Math.min(wa.t, wb.t), hi = Math.max(wa.t, wb.t), gs = [];
          for (let k = 0; k < n - 1; k++) { const f = Math.min(hi, k + 1) - Math.max(lo, k); if (f > 1e-9) gs.push([k, f]); }
          const tot = gs.reduce((s, x) => s + x[1], 0); gs.forEach(([k]) => bump(G2, k, ox / tot)); lower(); return;
        }
        if (wa.c && wb.c && wa.c !== wb.c && pairOf.get(wa.c) === pairOf.get(wb.c)) {
          /* two cables of one pair: words over words, they run further apart; a line through the other's words, the pair runs longer */
          const pr = pairOf.get(wa.c);
          if (a.t && b.t) { bump(LS2, pr, oy); return; }
          if (par.get(pr.b) === pr.a || par.get(pr.a) === pr.b) { bump(DY2, par.get(pr.b) === pr.a ? pr.a : pr.b, 2 * oy + 2); return; }
          const ka = col.get(pr.a), kb = col.get(pr.b); for (let k = Math.min(ka, kb); k < Math.max(ka, kb); k++) bump(G2, k, 2 * ox + 2); return;
        }
        /* (a trunk cable's fibers at a point meet something else there: its gap grows, so they find room further along it) */
        [wa, wb].forEach(w => { if (!w.end || !w.c) return; const k0 = col.get(w.c.from), k1 = col.get(w.c.to); if (Math.abs(k0 - k1) === 1 && pos.get(w.c.from).trunk && pos.get(w.c.to).trunk) bump(G2, Math.min(k0, k1), Math.max(ox, 2)); });
        if (wa.node == null || wb.node == null) { const k = Math.floor(wa.t); if (k < n - 1) bump(G2, k, ox); if (k > 0) bump(G2, k - 1, ox); lower(); return; }
        const na = wa.node, nb = wb.node;
        if (na === nb) { if ((wa.c || wb.c) && par.has(na)) bump(DY2, par.get(na), 2 * oy); return; }
        const ca = chain(na), cb = chain(nb);
        if (ca.indexOf(nb) >= 0) { bump(DY2, nb, kick(oy)); return; }
        if (cb.indexOf(na) >= 0) { bump(DY2, na, kick(oy)); return; }
        const lca = ca.find(x => cb.indexOf(x) >= 0); if (lca == null) return;
        const kA = ca[ca.indexOf(lca) - 1], kB = cb[cb.indexOf(lca) - 1], K = kids.get(lca);
        bump(SX2, K.indexOf(kA) > K.indexOf(kB) ? kA : kB, kick(ox));
      });
      G2.forEach((v, k) => { const r = turnRow(k); if (r >= 0) { bump(RG2, r, v); G2.delete(k); } }); /* (the cable between two rows: its room is the row gap) */
      if (!G2.size && !DY2.size && !SX2.size && !LS2.size && !RG2.size) break;
      RG2.forEach((v, r) => { rowGap[r] = (rowGap[r] || 0) + v; });
      G2.forEach((v, k) => { gap[k] += v; }); DY2.forEach((v, k) => dy.set(k, (dy.get(k) || DY0) + v)); SX2.forEach((v, k) => sx.set(k, (sx.get(k) || 0) + v)); LS2.forEach((v, k) => lens.set(k, (lens.get(k) || 0) + v));
      if (gap.reduce((s, v) => s + v, 0) > 6000) break;
    } };
    lay(40);
    /* [E28] folded when the drawing would print its smallest words under the target (P.sldArea: the room the sheet leaves it, given by build) */
    const minTx = () => Math.min(...G.p.filter(q => q.k === 'tx').map(q => q.h)), scaleOf = () => { const b = primBox(G.p), A = P.sldArea || { w: 388, h: 150 }; return Math.min(1.45, A.w / Math.max(1, b[2] - b[0]), A.h / Math.max(1, b[3] - b[1])); };
    const TGT = +P.m.sldText || 1.5;
    /* [E78] the rows as laid, whole on their sheets: { R, N sheets, s the scale, rg: the room under each row, y: the sheets' edges, y0: the first sheet's top }; null: they cannot be (a row wider
       than the sheet or taller) */
    const better = (a, b) => !b ? a : !a || b.N < a.N || (b.N === a.N && b.s > a.s + 1e-6) ? b : a;
    const wholeRows = () => {
      const A = P.sldArea || { w: 388, h: 150 }, FHs = AREA.y1 - AREA.y0, nr = FOLD.length, X = FOLD.map(() => [Infinity, -Infinity]), bb = primBox(G.p), mh = minTx();
      G.p.forEach(q => { const w = whereOf(q.ow); if (!w) return; if (w.c && !w.end && rowOfT(col.get(w.c.from)) !== rowOfT(col.get(w.c.to))) return; const r = rowOfT(w.t), b = primBox([q]); if (r < 0) return; X[r][0] = Math.min(X[r][0], b[1]); X[r][1] = Math.max(X[r][1], b[3]); });
      if (X.some(x => !isFinite(x[0]))) return null;
      { const T2 = new Gfx(); T2.p = G.p.slice(); looseSyms(P, T2); X[0][1] = Math.max(X[0][1], primBox(T2.p)[3]); }
      const s0 = TGT * 0.97 / mh, s1 = Math.min(1.3, A.w / Math.max(1, bb[2] - bb[0])), MT = 6.5; if (s0 > s1) return null; /* (MT: the match line and its words, mm) */
      const hOf = (a, b) => { let t = -Infinity, l = Infinity; for (let i = a; i <= b; i++) { t = Math.max(t, X[i][1]); l = Math.min(l, X[i][0]); } return t - l; };
      const pack = s => { const S = [], cap = (first, last) => (last ? A.h : FHs - MT) / s - (first ? 1 : MT) / s; let i = 0;
        while (i < nr) { let j = i; if (hOf(i, i) > cap(!i, false)) return null; while (j + 1 < nr && hOf(i, j + 1) <= cap(!i, false)) j++; S.push([i, j]); i = j + 1; }
        const L = S[S.length - 1]; if (hOf(L[0], L[1]) > cap(S.length === 1, true)) { let k = L[1]; if (hOf(k, k) > cap(false, true)) return null; while (k - 1 > L[0] && hOf(k - 1, L[1]) <= cap(false, true)) k--; if (k === L[0]) return null; S.push([k, L[1]]); L[1] = k - 1; }
        return { S, cap }; };
      let bs = null; for (let i = 0; i <= 24; i++) { const s = s1 - (s1 - s0) * i / 24, p = pack(s); if (p && (!bs || p.S.length < bs.S.length)) bs = { S: p.S, cap: p.cap, s }; }
      if (!bs) return null;
      /* each sheet's rows spread evenly in its room, up to 14 mm more between them */
      const { S, cap, s } = bs, rg = FOLD.map((_, r) => rowGap[r] || 0), N = S.length, H = FHs / s, pad = S.map(([a, b], k) => Math.min(14 / s, Math.max(0, cap(!k, k === N - 1) - hOf(a, b)) / (b - a + 2)));
      const y0 = X[0][1] + 1 / s + pad[0]; let down = 0; const y = [];
      S.forEach(([a, b], k) => { let top = -Infinity; for (let i = a; i <= b; i++) top = Math.max(top, X[i][1]); if (k) { const want = y0 - k * H - MT / s - pad[k], push = Math.max(0, top - down - want); rg[a - 1] += push; down += push; y.push(y0 - k * H); } for (let i = a; i < b; i++) { rg[i] += pad[k]; down += pad[k]; } });
      return { R: FOLD, N, s, rg, y, y0, gap: gap.slice(), dy: new Map(dy), sx: new Map(sx), lens: new Map(lens) };
    };
    if (!P.m.noFold && n >= 4 && scaleOf() * minTx() < TGT * 0.97) {
      const xs = T.map((id, i) => i ? gap.slice(0, i).reduce((a, v) => a + v, 0) : 0), L = xs[n - 1];
      const split = nr => { const R = []; let i0 = 0;
        for (let r = 1; r < nr; r++) { const tg = L * r / nr; let k = xs.findIndex(x => x > tg) - 1; if (k < 0) k = n - 2;
          const ok = j => j >= i0 + 1 && j <= n - 2 - (nr - 1 - r) * 2; let best = null; [k, k + 1, k - 1, k + 2, k - 2].forEach(j => { if (best == null && ok(j) && !kids.get(T[j]).length) best = j; }); if (best == null) best = [k, k + 1, k - 1].find(ok); if (best == null) return null;
          R.push([i0, best]); i0 = best + 1; }
        R.push([i0, n - 1]); return R.every(([a, b]) => b > a) ? R : null; };
      const save = { gap: gap.slice(), pos, G, left }; let done = false, two = null;
      for (let nr = 2; nr <= Math.min(6, Math.floor(n / 2)) && !done; nr++) {
        const R = split(nr); if (!R) continue; FOLD = R; rowGap.length = 0; lay(40);
        if (scaleOf() * minTx() >= TGT * 0.97 || nr === Math.min(6, Math.floor(n / 2))) done = true;
        if (NEW && !P.m.noSldSplit) two = better(two, wholeRows());
      }
      /* [E78] (the owner, 23 Dec 2026: "every details is accurate and in Good place") still too small on one sheet: whole rows on each sheet, a sheet's edge between two rows, never
         through a row's symbols and words: as few sheets as it takes, then as large as they allow (more rows where even six are too wide) */
      if (NEW && FOLD && done && !P.m.noSldSplit && scaleOf() * minTx() < TGT * 0.97) {
        for (let nr = 7, m = 0; !two && nr <= Math.min(60, Math.floor(n / 2)) || (two && two.R.length > 6 && m < 2 && nr <= Math.floor(n / 2)); nr++) { if (two) m++; const R = split(nr); if (!R) continue; FOLD = R; rowGap.length = 0; lay(n > 80 ? 14 : 40); two = better(two, wholeRows()); }
        if (two) { FOLD = two.R; gap.splice(0, gap.length, ...two.gap); [[dy, two.dy], [sx, two.sx], [lens, two.lens]].forEach(([a, b]) => { a.clear(); b.forEach((v, k) => a.set(k, v)); });
          rowGap.length = 0; two.rg.forEach((v, r) => { rowGap[r] = v; }); SPLIT = { s: two.s, y: two.y }; pos = place(); G = draw(pos); left = clashes(G.p); P.sldGrid = { s: two.s, r: two.N, y0: two.y0 }; }
      }
      if (!FOLD || !done) { FOLD = null; gap.splice(0, gap.length, ...save.gap); pos = save.pos; G = save.G; left = save.left; }
      P.sldFold = FOLD ? FOLD.length : 0; if (!FOLD) P.sldGrid = null;
      P.sldShort = scaleOf() * minTx() < TGT * 0.97; /* [E33] folded and still too small: the sheets split it (a key map, match lines) */
    }
    P.sldClash = left.length;
    /* [E32] (demo 7, item 50: "Add ODF appears where clicked, with its ID and no cable yet") a point no cable reaches yet: its symbol and
       name above the drawing, NO CABLE YET under it (moved where it was placed by the user's edit, as any symbol). model.noLoose: left off */
    looseSyms(P, G);
    /* [E15] (demo 4, the owner: "add text box") the user's text boxes: above the drawing at first, each a part of its own (moved, edited).
       (beta 7.57, E15, the owner: "Splicing text boxes drift ~2.4 mm when another is added, ~0.6 mm when a closure is hidden") a text box with
       its own place (t.at: [x, y], this drawing's units, the page gives it one as it is added) is drawn there, whatever else is added or hidden;
       one without (an older project's, until the page opens it: P.noteAt, where it is drawn) above the drawing as before, stacked in their
       order, on the rows no text box with a place is on (none: as before) */
    const tbs = (P.m.texts || []).filter(t => t && String(t.s || '').trim()); P.noteAt = {};
    if (tbs.length) { const bb = primBox(G.p), atOf = t => Array.isArray(t.at) && t.at.length === 2 && t.at.every(v => typeof v === 'number' && isFinite(v)) ? t.at : null;
      const free = tbs.filter(t => !atOf(t)), placed = tbs.filter(atOf), rows = [], wOf = t => textW(String(t.s).toUpperCase(), 2.2, !!t.bold), w = Math.max(0, ...free.map(wOf));
      for (let y = bb[3] + 7; rows.length < free.length; y += 5) if (!placed.some(t => Math.abs(t.at[1] - y) < 4.5 && t.at[0] < bb[0] + w + 3 && t.at[0] + wOf(t) > bb[0] - 3)) rows.push(y);
      tbs.forEach(t => { const j = free.indexOf(t), at = j < 0 ? atOf(t) : [bb[0], rows[free.length - 1 - j]]; if (j >= 0) P.noteAt[t.id] = at.slice();
        G.tx(at[0], at[1], String(t.s).toUpperCase(), 2.2, 'TEXT', { bold: !!t.bold }); G.p[G.p.length - 1].part = 'note:' + t.id; }); }
    const B0 = block(G, 'SINGLE LINE DIAGRAM'); if (B0 && P.sldGrid) { const b = primBox(G.p); P.sldGrid.top = P.sldGrid.y0 - b[3]; P.sldGrid.w = b[2] - b[0]; } return B0;
  }
  /* rows: lay the items in columns of that many rows (beside the CONNECTIONS box); without, one row as before */
  /* [E74] the legend's NAP boxes: one row for each kind drawn (as drawn: the plan's NAP box or its look), PROPOSED / EXISTING and its kind */
  function boxKinds(P) { const seen = new Map();
    P.pts.forEach(p => { if (p.type !== 'dnap') return; const t = p.nap ? napType(p.nap) : 'Dummy NAP', k = t + '|' + (p.status === 'existing' ? 'ex' : 'new'); if (!seen.has(k)) seen.set(k, p); });
    return [...seen.values()].map(p => [p.nap ? 'nb' : 'dn', (p.status === 'existing' ? 'EXISTING ' : 'PROPOSED ') + up(p.nap ? napType(p.nap) : 'Dummy NAP'), p]); }
  /* [E77] (beta 7.71, the owner's drawing of 23 Dec 2026: "Single Line diagram legends is a mess") a legend in even columns inside the sheet's frame, read down each
     column: as few rows as its width allows (it was one row that ran off the sheet), each symbol in the middle of a place of its own, each column as wide as its longest
     words. items: [draw(G, x, y) (x: the symbol's middle), its words, its part]; maxW: the room across; least: the fewest rows; note: a line beside its heading */
  function gridLegend(items, maxW, least, note, pitch) {
    const G = new Gfx(), SY = 12, TX = 14.5, CG = 8, PY = pitch || 6.6, n = items.length, of = r => { const cw = []; items.forEach((q, i) => { const c = Math.floor(i / r); cw[c] = Math.max(cw[c] || 0, TX + textW(q[1], 2)); }); return cw; };
    let rows = Math.max(1, Math.min(least || 1, n)); while (rows < n && of(rows).reduce((s, v) => s + v + CG, -CG) > maxW) rows++;
    const cw = of(rows); G.tx(0, 6, 'LEGEND:', 2.2, 'LEGEND', { bold: true }); if (note) G.tx(textW('LEGEND:', 2.2, true) + 4, 6, note, 2, 'NOTE');
    items.forEach(([draw, t, pt], i) => { const c = Math.floor(i / rows), x = cw.slice(0, c).reduce((s, v) => s + v + CG, 0), y = -(i % rows) * PY; if (pt) G.pt = pt; draw(G, x + SY / 2, y); G.pt = null; G.tx(x + TX, y, t, 2, 'LEGEND', { va: 'm' }); });
    const b = block(G); b.rows = rows; b.rh = PY; return b;
  }
  /* the room the single line's legend took before 7.71 { w, h }: a drawing kept from then keeps it under it, so that nothing on it moves (until Arrange, model.sldRows 2) */
  function legendWas(P, rows) {
    const G = new Gfx(), look = k => P.legs.some(l => !l.bad && l.look === k && (k === 'future' || l.routed)), ln = (x, y) => G.ln(x, y, x + 12, y, 'FOC_NEW'), box = (x, y) => fduIcon(G, x + 6, y, 'SITE_NEW', 12, 5.2);
    const items = [['PROPOSED CLOSURE', 9], ['EXISTING CLOSURE', 9], ['NEW FOC', 15, ln], ['EXISTING FOC', 15, ln], ['NEW ODF', 15, box], ['EXISTING ODF', 15, box]].concat(boxKinds(P).map(([, t, p]) => [t, 15, (x, y) => boxIcon(G, x + 6, y, 'DNAP_NEW', 0.66, p)]))
      .concat(P.pts.some(p => isByp(P, p.id)) ? [['BYPASS (PATCH CORD)', 12, (x, y) => bypassIcon(G, x + 4.6, y, 'SITE_EXIST', 0.8)]] : [], look('spliced') ? [['SPLICED ONLY, FOR FUTURE TESTING', 15, (x, y) => G.rect(x, y - 1.7, 12, 3.4, 'FIBER_RESERVED')]] : [])
      .concat(look('future') ? [['FUTURE FOC (' + (P.stage === 'built' ? 'NOT YET BUILT' : 'SECOND CABLE, LATER') + ')', 15, ln]] : []);
    const cw = []; G.tx(0, 6, 'LEGEND:', 2.2, 'LEGEND', { bold: true }); if (rows) items.forEach(([t, tx], i) => { const c = Math.floor(i / rows); cw[c] = Math.max(cw[c] || 0, tx + textW(t, 2) + 7); });
    items.forEach(([t, tx, d], i) => { const x = rows ? cw.slice(0, Math.floor(i / rows)).reduce((s, v) => s + v, 0) : i * 54, y = rows ? -(i % rows) * 6 : 0; if (d) d(x, y); else pentagon(G, x + 4, y, 2.4, 'CLOSURE_NEW'); G.tx(x + tx, y, t, 2, 'LEGEND', { va: 'm' }); });
    const b = block(G); return { w: b.w, h: b.h };
  }
  function accessLegend(P, rows, maxW) {
    const look = k => P.legs.some(l => !l.bad && l.look === k && (k === 'future' || l.routed)), is = (t, ex) => P.pts.some(p => p.type === t && !isByp(P, p.id) && (p.status === 'existing') === ex), foc = ex => P.cables.some(c => (c.status === 'existing') === ex);
    const line = lay => (G, x, y) => G.ln(x - 6, y, x + 6, y, lay), pent = lay => (G, x, y) => pentagon(G, x, y, 2.4, lay), fdu = lay => (G, x, y) => fduIcon(G, x, y, lay, 11, 4.8);
    /* (only what is on the drawing) */
    const items = [].concat(is('closure', false) ? [[pent('CLOSURE_NEW'), 'PROPOSED CLOSURE', 'pc']] : [], is('closure', true) ? [[pent('CLOSURE_EXIST'), 'EXISTING CLOSURE', 'ec']] : [], foc(false) ? [[line('FOC_NEW'), 'NEW FOC', 'nf']] : [], foc(true) ? [[line('FOC_EXIST'), 'EXISTING FOC', 'ef']] : [],
      is('site', false) ? [[fdu('SITE_NEW'), 'NEW ODF', 'nd']] : [], is('site', true) ? [[fdu('SITE_EXIST'), 'EXISTING ODF', 'ed']] : [], boxKinds(P).map(([k, t, p]) => [(G, x, y) => boxIcon(G, x, y, p.status === 'existing' ? 'DNAP_EXIST' : 'DNAP_NEW', 0.66, p), t, k]), /* [E72], [E74] */
      P.pts.some(p => isByp(P, p.id)) ? [[(G, x, y) => bypassIcon(G, x, y, 'SITE_EXIST', 0.8), 'BYPASS (PATCH CORD)', 'by']] : [],
      look('spliced') ? [[(G, x, y) => { G.rect(x - 6, y - 1.7, 12, 3.4, 'FIBER_RESERVED'); G.tx(x, y, 'F7-12', 1.5, 'FIBER_USED', { al: 'c', va: 'm' }); }, 'SPLICED ONLY, FOR FUTURE TESTING', 'sp']] : [], look('future') ? [[line('FOC_FUTURE'), 'FUTURE FOC (' + (P.stage === 'built' ? 'NOT YET BUILT' : 'SECOND CABLE, LATER') + ')', 'fu']] : []);
    return gridLegend(items.map(([d, t, k]) => [d, t, 'leg:' + k]), maxW || AREA.x1 - AREA.x0, rows, '', P.m.sldRows === 2 ? 0 : 6);
  }
  /* the CONNECTIONS box: one row per leg, W wide */
  function accessConnections(P, W, part) {
    let legs = P.legs.filter(l => !l.bad); if (!legs.length) return null;
    if (part) legs = legs.slice(part[0], part[1]); /* ([E54] its rows from part[0] to part[1], on a sheet of their own) */
    const G = new Gfx(); G.tx(0, 6, 'CONNECTIONS:' + (part && part[0] ? ' (CONTINUED)' : ''), 2.2, 'LEGEND', { bold: true });
    /* [E78] fibers that stay the same from cable to cable said once (F1-4 (30 CABLES)), a closure with no name of its own by its pole or handhole, as the drawing names it, and room for the way */
    const NEW = P.m.sldRows === 2, runs = L => { const R = []; L.forEach(s => { const e = R[R.length - 1]; if (e && e[0] === s) e[1]++; else R.push([s, 1]); }); return R.map(([s, k]) => k > 2 ? s + ' (' + k + ' CABLES)' : Array(k).fill(s).join(' > ')).join(' > '); };
    const viaOf = (l, v, i) => { const p = P.byId.get(v), nm = up(l.viaNames[i]); return NEW && p && p.type === 'closure' && /^C\d*$/.test(nm) && p.mount && up(p.mount.id || '') ? up(p.mount.id) : nm; };
    const fr = NEW ? [0.04, 0.18, 0.18, 0.16, 0.26, 0.18] : [0.04, 0.17, 0.17, 0.22, 0.12, 0.28], heads = ['#', 'FROM', 'TO', 'FIBERS', 'VIA', 'STATUS'];
    const rows = legs.map(l => {
      const fib = l.n + 'F · ' + (l.state === 'future' ? 'xx-xx' + (l.futureCable ? ' (' + l.futureCable + ')' : '') : l.fibers.length ? (NEW ? runs : a => a.join(' > '))(l.fibers.map(f => (f.ends || []).some(X => P.ctbf.has(X + '|' + f.key)) ? 'TBF' : f.text || '-')) : 'NO CABLE YET');
      const r = [String(l.index + 1), up(l.aName) + (l.portA ? ' ' + portsTxt(P, l.a, l.portsA) : ''), up(l.bName) + (l.portB ? ' ' + portsTxt(P, l.b, l.portsB) : ''), fib, l.via.map((v, i) => viaOf(l, v, i) + (isByp(P, v) ? ' BYPASS ' + bypCord(P, v, l.id) : '')).join(', ') || '-', l.status || l.words];
      r.ref = 'leg:' + l.id; return r;
    });
    table(G, 0, 3, fr.map((f, i) => ({ t: heads[i], w: W * f, al: i ? 'l' : 'c' })), rows, { th: 1.6 });
    return block(G);
  }

  /* [E29] (demo 7, the owner: "if tested it should put the OTDR reading (distance in meter or kilometer) and OPM reading (in dB or dBm). this
     way we can generate a update FTP (fiber termination plan) details to be use as a documents") the fiber termination plan: a row per port of
     each ODF and dummy NAP this work terminates on (its connections' ports; at a new one its spare ports too): the site and its FDU ID, the port,
     the fiber and its cable (ID and leg), where it goes (site and port), its state, and the readings given (model.readings: '<point>|<port>' →
     { otdr, opm, date }; a reading given at either end of a connection fills both). Splice.ftp(plan) gives the rows (for the CSV). */
  const ST_WORDS = { tested: 'TESTED', spliced: 'SPLICED, TEST LATER', planned: 'PLANNED', future: 'FUTURE' };
  function ftpRows(P) {
    const R = [], rd = P.m.readings || {}, D = destOf(P);
    P.pts.forEach(p => {
      const s = P.sites.get(p.id); if (!s || (P.beyond && P.beyond.has(p.id)) || /^off:/.test(p.id)) return;
      const fdu = up(p.fdu || ((p.code || p.name || 'SITE') + '_FDU_001')), seen = new Set();
      s.ends.forEach(e => e.f.forEach((f, i) => {
        const port = e.ports[i]; if (port == null || seen.has(port)) return; seen.add(port);
        const d = D.at.get(p.id + '|' + port), fk = d && d.q != null ? d.id + '|' + d.q : '', o0 = rd[p.id + '|' + port], q0 = fk && (d.port != null || (rd[fk] || {}).e) ? rd[fk] : null, r = !o0 ? q0 || {} : !q0 ? o0 : { otdr: o0.otdr || q0.otdr, opm: o0.opm || q0.opm, date: o0.date || q0.date }, cp = q0 && q0.e && ((q0.otdr && !(o0 && o0.otdr)) || (q0.opm && !(o0 && o0.opm))) /* ((beta 7.86) a value typed at the port at the other end) */, lk = P.stage === 'built' ? e.st : e.st === 'future' ? 'future' : 'planned';
        R.push({ at: p.id, site: up(p.name), fdu, port, fiber: f, cable: e.c.name || 'TBF', ctype: focW(e.c), cmeth: e.c.meth || '', far: d ? d.txt.replace(/^→ /, '') : '', state: ST_WORDS[lk] || up(lk), otdr: r.otdr || '', opm: r.opm || '', date: r.date || '', leg: e.id, ...(cp ? { rfrom: 'READ AT ' + up((P.byId.get(d.id) || {}).name || '') + ' P' + d.q } : {}) });
      }));
      /* [E40] the reserve and broken ports, the pigtails no fiber reaches */
      const xst = q => (s.hold || []).indexOf(q) >= 0 ? 'RESERVE' : (s.broken || []).indexOf(q) >= 0 ? 'BROKEN' : '';
      R.forEach(r => { if (r.at === p.id && xst(r.port)) r.state = xst(r.port) + ' (' + r.state + ')'; });
      s.term.forEach(t => t.ports.forEach((port, i) => { if (seen.has(port) || (s.existing && !xst(port))) return; seen.add(port); R.push({ at: p.id, site: up(p.name), fdu, port, fiber: t.fibers[i], cable: t.c.name || 'TBF', ctype: focW(t.c), cmeth: t.c.meth || '', far: '', state: xst(port) || 'SPARE', otdr: '', opm: '', date: '' }); }));
      (s.hold || []).concat(s.broken || [], s.unterm || []).forEach(port => { if (seen.has(port)) return; seen.add(port); R.push({ at: p.id, site: up(p.name), fdu, port, fiber: '', cable: '', far: '', state: xst(port) || 'UNTERMINATED', otdr: '', opm: '', date: '' }); });
      /* [E63] (stage 35, item 116, the owner: "YES" to "should a reserved or broken port's details also go in the FTP?") a reserve port's site,
         site ID (PLA ID), project and reserve date, a broken port's break (m) and remarks, on its row (pn: the point's pnote, [E58]/[E61]) */
      const pn = p.pnote && typeof p.pnote === 'object' ? p.pnote : {}, T = v => String(v == null ? '' : v).trim();
      R.forEach(r => { if (r.at !== p.id) return; const d = pn[r.port] && typeof pn[r.port] === 'object' ? pn[r.port] : null, x = xst(r.port); if (!d || !x) return;
        if (x === 'RESERVE') { r.rsite = up(T(d.site)); r.rsiteId = up(T(d.siteId)); r.rproject = up(T(d.project != null && T(d.project) !== '' ? d.project : d.proj)); r.rdate = /^\d{4}-\d{2}-\d{2}$/.test(T(d.date)) ? T(d.date) : '';
          const st = r.rsite && r.rsiteId ? r.rsite + ' (' + r.rsiteId + ')' : r.rsite || r.rsiteId; r.note = [[st, r.rproject].filter(Boolean).join(' / '), r.rdate ? 'RESERVED ' + r.rdate : ''].filter(Boolean).join(' · '); }
        else { const m = T(d.m), n = +m; r.bm = m === '' ? '' : isFinite(n) ? String(n) : up(m); r.brem = up(T(d.rem)); r.note = [r.bm !== '' ? 'BREAK AT ' + (isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) : r.bm) + ' m' : '', r.brem].filter(Boolean).join(' · '); }
        if (!r.note) delete r.note; });
    });
    const ord = new Map(P.pts.map((p, i) => [p.id, i])); R.sort((a, b) => ord.get(a.at) - ord.get(b.at) || a.port - b.port);
    return R;
  }
  function accessFTP(P, given) {
    const rows = given || ftpRows(P); if (!rows.length) return [];
    /* [E63] a NOTES column (a reserve port's site, ID, project and date; a broken port's break and remarks) when a row has one */
    rows.forEach(r => { if (!r.note && r.rfrom) r.note = r.rfrom; }); /* (beta 7.86) a reading copied from the port at its other end: where it was read */
    const nt = rows.some(r => r.note), W = AREA.x1 - AREA.x0, fr = nt ? [0.15, 0.04, 0.04, 0.13, 0.16, 0.1, 0.07, 0.06, 0.07, 0.18] : [0.17, 0.05, 0.05, 0.15, 0.2, 0.12, 0.09, 0.09, 0.08], heads = ['SITE / ODF (FDU ID)', 'PORT', 'FIBER', 'CABLE ID / LEG', 'GOES TO (SITE, PORT)', 'STATE', 'OTDR', 'OPM', 'DATE'].concat(nt ? [rows.some(r => r.rfrom) ? 'NOTES' : 'NOTES (RESERVE / BREAK)'] : []);
    const cols = fr.map((f, i) => ({ t: heads[i], w: W * f, al: i === 1 || i === 2 ? 'c' : 'l' })), per = Math.max(10, Math.floor((AREA.y1 - AREA.y0 - 22) / 5.2)), pages = [];
    /* [E64] its cable's size and AE / UG beside its ID, when known: 72E-0701 · 72C FOC AE */
    const cell = r => { const o = [r.site + ' · ' + r.fdu, 'P' + r.port, r.fiber === '' || r.fiber == null ? '' : 'F' + r.fiber, r.cable + (r.cmeth && r.ctype ? ' · ' + r.ctype : ''), r.far, r.state, r.otdr, r.opm, r.date].concat(nt ? [r.note || ''] : []); if (r.leg) o.ref = 'leg:' + r.leg; return o; };
    /* (with notes, a row may take two lines: a sheet holds as many lines as its height; without, as before) */
    const tall = r => nt ? Math.max(1, ...cell(r).map((v, i) => wrap(String(v == null ? '' : v), 1.6, cols[i].w - 2.4).length)) : 1, G0 = [];
    let g = [], used = 0; rows.forEach(r => { const h = tall(r); if (g.length && used + h > per) { G0.push(g); g = []; used = 0; } g.push(r); used += h; }); if (g.length) G0.push(g);
    G0.forEach(L => {
      const G = new Gfx(); G.tx(AREA.x0, AREA.y1 - 4, 'FIBER TERMINATION PLAN', 2.4, 'LEGEND', { bold: true }); G.tx(AREA.x0, AREA.y1 - 8.5, 'ONE ROW PER PORT · READINGS AS TESTED (OTDR: DISTANCE · OPM: LOSS)', 1.6, 'NOTE');
      table(G, AREA.x0, AREA.y1 - 11, cols, L.map(cell), { th: 1.6 });
      pages.push(G.p);
    });
    return pages;
  }

  /* detailed, drawn like the ODN's: the homing ODF at the left, every cable a bundle of fibers (working red, spare black), every closure an ellipse
     with its splices inside, and the far ends at the right on rows of their own: an ODF (FDU panel) or a dummy NAP (pole-mounted small cell).
     As-Built: a leg spliced only is dashed (layer FIBER_RESERVED) with hollow splice dots. A future leg is a grey stub, xx-xx, no splices.
     The pieces of one existing cable at a closure: the fibers not cut there pass straight through (NOT CUT). */
  function accessDetailed(P) {
    /* ([E22] demo 6: compact: the fiber numbers a little larger (0.7, as the ports' words), so the drawing prints its smallest words at the
       target size at a smaller scale: fewer sheets) */
    const FH = P.m.noCompact ? 0.62 : P.m.detRows >= 2 ? 0.8 : 0.7, fnum = (G, x, y, s, al, lay) => G.tx(x, y + 0.2, String(s), FH, lay || 'TEXT', { al: al || 'l' });
    const GAP = P.m.detRows >= 2 ? 1.3 : 1.1, T = trunkOf(P), BW0 = P.legs.some(l => l.look === 'spliced' && l.routed) ? 26 : 18;
    /* [E21] a working port's far end beside it (the box wide enough for the longest); a spare port spliced on to a closure where it ends: NOT SPLICED */
    const PD = !P.m.noPortDest, portDest = (id, port) => { const d = PD && destOf(P).at.get(id + '|' + port); return d ? ' ' + d.txt : ''; };
    const restDest = (id, r) => { if (!PD) return '';
      if (!P.m.noEndOf && r.fs && (r.kind === 'ACTIVE' || r.kind === 'SPARE')) { const t = endsOf(P, id, r.c, r.fs, false, r.kind); return t ? ' → ' + t : ''; } /* [E26] */
      if (r.kind !== 'SPARE') return ''; let c = r.c, X = id;
      for (let k = 0; k < 32; k++) { const o = c.from === X ? c.to : c.from, t = P.byId.get(o) && P.byId.get(o).type; if (t !== 'closure' && t !== 'dnap') return '';
        const pr = passThrough(P, o).find(q => q.A === c || q.B === c); if (!pr) return ' → ' + shortName(P, o) + ' (NOT SPLICED)'; c = pr.A === c ? pr.B : pr.A; X = o; }
      return ''; };
    /* ([E22] demo 6: compact: the box as wide as its longest row's words (a port's far end, FOR FUTURE TESTING only where it is so, a spare
       range's NOT SPLICED), worked out once the lanes are known, below; else as wide as the longest far end could need) */
    let BWw = PD ? Math.max(BW0, ...[...destOf(P).at.entries()].map(([k, d]) => 7 + textW('P' + k.split('|').pop() + ' FOR FUTURE TESTING ' + d.txt, 0.7))) : BW0;
    let BW = P.m.noCompact ? BWw : BW0;
    if (!T.length) { const G = new Gfx(); G.tx(0, 0, 'ADD THE POINTS AND THE CABLES TO DRAW THE SPLICING DETAILS.', 3, 'NOTE'); return [block(G)]; }
    const root = T[0], typ = id => P.byId.get(id).type, isEnd = id => typ(id) === 'site' || typ(id) === 'dnap';
    const par = new Map([[root, null]]), kids = new Map(), depth = new Map([[root, 0]]), q = [root], treeC = new Set();
    while (q.length) { const u = q.shift(); kids.set(u, []); for (const e of P.adj.get(u).slice().sort((a, b) => a.c.k - b.c.k)) if (!par.has(e.o)) { par.set(e.o, { u, c: e.c }); depth.set(e.o, depth.get(u) + 1); treeC.add(e.c); kids.get(u).push({ id: e.o, c: e.c }); q.push(e.o); } }
    P.pts.forEach(p => { if (P.adj.get(p.id).length && !par.has(p.id)) P.warn.push(P.label(p.id) + ' is not joined to the main route, so it is left off the diagram.'); });
    const nodes = [...par.keys()], Dmax = Math.max(...nodes.map(id => depth.get(id))), K = (id, c) => id + '|' + c.k;
    /* a point past a dummy NAP (the end of the job): drawn plainly, its name only; a new cable no leg uses: NOT SPLICED · FOR FUTURE */
    const plain = id => !!(P.beyond && P.beyond.has(id)) && typ(id) === 'site', spare = c => !!(P.spare && P.spare.has(c));
    /* the fibers drawn for a cable: those its links use, one by one, then two lines for the rest of the cable */
    const W = new Map(P.cables.map(c => [c, [...new Set(c.links.flatMap(l => l.f))].sort((a, b) => a - b)]));
    const LK = new Map(P.cables.map(c => { const M = new Map(); c.links.forEach(l => l.f.forEach(f => M.set(f, lookOf(l.st, P.stage)))); return [c, M]; }));
    const lkOf = (c, f) => LK.get(c).get(f) || 'plain', FL = lk => lk === 'spliced' ? 'FIBER_RESERVED' : 'FIBER_USED';
    /* (beta 7.62) an ODF's or a dummy NAP's port whose fiber a splice made by hand uses (no connection ends there): a row of its own, as a
       connection's port has, saying where that fiber really ends (P1 → EC-0001 (NOT SPLICED), or the far site and its port). model.noE2e (the drawing as before item 140): none */
    const handRows = (id, c) => { if (P.m.noHandCarry || P.m.noE2e) return []; const s = P.sites.get(id), t = s && !(P.beyond && P.beyond.has(id)) && s.term.find(x => x.c === c); if (!t) return [];
      const mine = new Set(s.ends.filter(x => x.c === c).reduce((a, x) => a.concat(x.f), [])); (P.e2e || []).forEach(x => { if (x.a === id && x.ca === c) mine.add(x.fa); if (x.b === id && x.cb === c) mine.add(x.fb); });
      return W.get(c).filter(f => !mine.has(f)).map(f => { const i = t.fibers.indexOf(f); return i >= 0 && t.ports[i] != null ? { f, port: t.ports[i], lk: lkOf(c, f), hand: true } : null; }).filter(Boolean); };
    const handTx = (id, c, r) => { const e = endsOf(P, id, c, [r.f], false, 'SPARE'); return 'P' + r.port + (r.lk === 'spliced' ? ' FOR FUTURE TESTING' : '') + (e ? ' → ' + e : ''); };
    /* [E6] (demo 3, the owner: "spare fibers that are terminated must look terminated, not cut") the rest of a cable in lanes of its own. Where it
       ends at an ODF or a dummy NAP, every fiber of it on the FDU's window is terminated on a port: those in no connection are SPARE (ACTIVE: live
       before the work, other services; TBC where the live ports are not confirmed), each lane drawn into the box to its ports (a few fibers one by
       one, more by range); the fibers past the window are not terminated and stay capped. Between closures only: two lines for the rest, as before */
    const termAt = (id, c) => { if (!isEnd(id) || plain(id) || (P.beyond && P.beyond.has(id))) return null; const s = P.sites.get(id), t = s && s.term.find(x => x.c === c); return t ? { s, t } : null; };
    const RL = new Map(P.cables.map(c => {
      const w = W.get(c), R = seq(1, c.size).filter(f => w.indexOf(f) < 0); if (!R.length) return [c, []];
      const E = [c.from, c.to].filter((id, i, a) => a.indexOf(id) === i).map(id => ({ id, T: termAt(id, c) })).filter(e => e.T);
      /* ([E11] demo 4: an existing cable's fibers in use before the work, live with other services, in a lane of their own: black, the rest blue) */
      const act = c.status === 'existing' && !P.m.noColours ? R.filter(f => c.live.indexOf(f) >= 0) : [], spr = R.filter(f => act.indexOf(f) < 0);
      if ((!E.length || P.m.noTerm) && act.length) return [c, [{ rest: 1, f: act, act: true }].concat(spr.length ? [{ rest: 2, f: spr }] : [])];
      /* ([E20] demo 6: the rest between closures one line, its label its fibers (two lines for the same fibers read as two groups)) */
      if ((!E.length || P.m.noTerm) && !P.m.noLaneLabels) return [c, [{ rest: 1, f: R }]];
      if (!E.length || P.m.noTerm) return [c, [{ rest: 1, f: R }, { rest: 2, f: R }]];
      /* (a dummy NAP the cable passes: its fibers not terminated there go on uncut in the other piece) */
      const thruAt = id => typ(id) === 'dnap' && P.adj.get(id).some(e => e.c !== c && oneCable(e.c, c));
      const kindAt = (e, f) => { const i = e.T.t.fibers.indexOf(f); if (i < 0) return { k: thruAt(e.id) ? 'THRU' : 'CUT' }; const port = e.T.t.ports[i], st = e.T.s; return { k: (st.hold || []).indexOf(port) >= 0 ? 'RESERVE' : (st.broken || []).indexOf(port) >= 0 ? 'BROKEN' : st.existing && st.tbc ? (st.tbf ? 'TBF' : 'TBC') : st.existing && (st.before.indexOf(port) >= 0 || (!P.m.noColours && c.live.indexOf(f) >= 0)) ? 'ACTIVE' : 'SPARE', port }; };
      /* ([E26] demo 7: fibers that end in different places are lanes of their own, each saying where it goes) */
      const dk = f => P.m.noEndOf || !PD ? '' : E.map(e => { const x = endOf(P, e.id, c, f); return x ? (x.tb ? '?' : x.beyond ? '~' : x.id + (x.hang ? '!' : '')) : ''; }).join(',');
      const gs = []; R.forEach(f => { const kL = E.map(e => kindAt(e, f).k), ks = kL.join('/'), d = P.m.detRows >= 2 && kL.every(k => k === 'CUT' || k === 'THRU') ? '' : dk(f); /* ([E76] none of them ends on a port here: one lane) */ let g = gs.find(x => x.ks === ks && x.dk === d); if (!g) gs.push(g = { ks, dk: d, f: [] }); g.f.push(f); });
      const L = [];
      gs.forEach(g => {
        if (g.ks.split('/').every(k => k === 'CUT' || k === 'THRU')) { L.push({ f: g.f }); return; }
        if (g.f.length <= 4) g.f.forEach(f => L.push({ f: [f] }));
        else { const rs = runs(g.f); if (rs.length <= 3) rs.forEach(r => L.push({ f: seq(r[0], r[1] - r[0] + 1) })); else L.push({ f: g.f }); }
      });
      L.sort((a, b) => a.f[0] - b.f[0]);
      L.forEach((l, i) => { l.rest = i + 1; l.at = new Map(E.map(e => { const ks = l.f.map(f => kindAt(e, f)); return [e.id, { kind: ks[0].k, ports: ks.map(x => x.port).filter(x => x != null) }]; })); });
      return [c, L];
    }));
    const lines = c => W.get(c).map(f => ({ f })).concat(RL.get(c));
    if (PD && !P.m.noCompact) {
      const lkPort = (id, port) => { const s = P.sites.get(id); if (!s) return ''; for (const x of s.ends) { const i = x.f.findIndex((f, j) => (x.ports[j] != null ? x.ports[j] : f) === port); if (i >= 0) return lookOf(x.st, P.stage); } return ''; };
      const ws = [...destOf(P).at.entries()].map(([k, d]) => { const id = k.split('|')[0], port = +k.split('|').pop(); return 7 + textW('P' + port + (lkPort(id, port) === 'spliced' ? ' FOR FUTURE TESTING' : '') + ' ' + d.txt, 0.7); });
      P.cables.forEach(c => RL.get(c).forEach(ln => [c.from, c.to].forEach(id => { const a = ln.at && ln.at.get(id); if (!a || a.kind === 'CUT' || a.kind === 'THRU' || !isEnd(id)) return; ws.push(7 + textW(fmtRanges(a.ports, 'P') + ' ' + a.kind + restDest(id, { kind: a.kind, c, fs: ln.f }), 0.7)); })));
      P.cables.forEach(c => [c.from, c.to].forEach(id => { if (isEnd(id)) handRows(id, c).forEach(r => ws.push(7 + textW(handTx(id, c, r), 0.7))); }));
      BW = Math.min(BWw = Math.max(BWw, ...ws), Math.max(BW0, ...ws));
    }
    /* [E14] the rest of two pieces of one cable going on uncut: lane to lane by their fibers (F1-24 to F1-24, F31-72 to F31-72), so the order can
       match end to end; the old two lines for the rest (between closures only): by place, as before. gen: by place */
    const genL = L => L.length === 2 && L[0].f.length === L[1].f.length && L[0].f.every((f, i) => f === L[1].f[i]);
    const passPairs = pr => {
      const LA = RL.get(pr.A), LB = RL.get(pr.B), nA = LA.length, nB = LB.length, out = []; if (!nA || !nB) return out;
      if (P.m.noLanes || genL(LA) || genL(LB)) { seq(1, Math.max(nA, nB)).forEach(k => out.push([LA[Math.min(k, nA) - 1], LB[Math.min(k, nB) - 1], true])); return out; }
      const ov = (x, y) => x.f.filter(f => y.f.indexOf(f) >= 0).length, hasB = new Set(), hasA = new Set();
      LA.forEach((a, i) => { let best = null, bo = 0; LB.forEach(b => { const o = ov(a, b); if (o > bo) { bo = o; best = b; } }); if (best) { out.push([a, best]); hasB.add(best); hasA.add(a); } });
      LB.forEach(b => { if (hasB.has(b)) return; let best = null, bo = 0; LA.forEach(a => { const o = ov(a, b); if (o > bo) { bo = o; best = a; } }); if (best) { out.push([best, b]); hasA.add(best); } else out.push([LA[Math.min(LB.indexOf(b), nA - 1)], b]); });
      LA.forEach((a, i) => { if (!hasA.has(a) && !out.some(x => x[0] === a)) out.push([a, LB[Math.min(i, nB - 1)]]); });
      return out;
    };
    /* [E11] (demo 4, the owner: "blue if existing spare, black for active and red for proposed") a lane of the rest: active black, an existing
       cable's spare blue, a new cable's spare red (thin; its working fibers red and thick) */
    const restLay = (c, ln) => (ln && (ln.act || ln.at && [...ln.at.values()].some(a => a.kind === 'ACTIVE'))) ? 'FIBER_ACTIVE' : P.m.noColours ? 'FIBER' : c.status === 'existing' ? 'FIBER_SPARE' : 'FIBER_NEW';
    const termHere = (ln, id) => !!(ln.at && ln.at.get(id) && ln.at.get(id).kind !== 'CUT' && ln.at.get(id).kind !== 'THRU');
    /* [E45] (stage 30, item 82, the owner: "i only click the P13 but 2 fiber lit up") a lane of the rest, and its pass through a closure or a
       dummy NAP, says which fibers it carries (lnf) on which cables (lnc, their keys), so the page lights only the lane of a traced fiber */
    const lane = (G, f, ks) => { const q = G.p[G.p.length - 1]; if (q && q.k === 'pl') { q.lnf = f.slice(); q.lnc = ks; } };
    const both = (la, lb) => { const o = la.f.filter(f => lb.f.indexOf(f) >= 0); return o.length ? o : la.f; };
    const bw = c => (lines(c).length - 1) * GAP, restTxt = c => c.size > W.get(c).length ? fmtRanges(seq(1, c.size).filter(f => !W.get(c).includes(f)), 'F') : '';
    /* an end's rows: the working ports of each of its cables, then the other ports in a row or two */
    /* ([E69] a port whose fiber runs end to end outside a connection: a row of its own, P7 → SITE 1 P7, drawn as its fiber is) */
    const e2eRows = (id, c) => (P.e2e || []).flatMap(x => (x.a === id && x.ca === c ? [{ f: x.fa, port: x.pa }] : []).concat(x.b === id && x.cb === c ? [{ f: x.fb, port: x.pb }] : [])).map(r => Object.assign(r, { lk: lkOf(c, r.f), e2e: true }));
    const groups = id => { const s = P.sites.get(id) || { ends: [] }; return P.adj.get(id).map(e => ({ c: e.c, o: e.o, rows: s.ends.filter(x => x.c === e.c).flatMap(x => x.f.map((f, i) => ({ f, port: x.ports[i] != null ? x.ports[i] : f, np: x.ports[i] == null, lk: lookOf(x.st, P.stage) }))).concat(e2eRows(id, e.c), handRows(id, e.c)).sort((a, b) => a.port - b.port) })); };
    const extra = id => {
      const s = P.sites.get(id); if (!s || plain(id) || P.beyond && P.beyond.has(id)) return [];
      if (P.m.noTerm) { if (s.existing) return s.tbc ? ['ACTIVE TBC'] : [s.before.length ? 'ACTIVE ' + fmtRanges(s.before) : '', s.spare.length ? 'SPARE ' + fmtRanges(s.spare) : ''].filter(Boolean);
        const sp = s.termPorts.filter(p => s.working.indexOf(p) < 0 && s.reserved.indexOf(p) < 0); return sp.length ? ['SPARE ' + fmtRanges(sp)] : []; }
      /* [E6] (demo 3) the fibers on the box are drawn to their ports; in words only: live ports no cable drawn here holds */
      const on = new Set(); s.term.forEach(t => { if (P.adj.get(id).some(e => e.c === t.c)) t.ports.forEach(q => on.add(q)); });
      /* [E40] the reserve and broken ports no drawn fiber holds, and the pigtails no fiber reaches */
      const xs = [['RESERVE', s.hold], ['BROKEN', s.broken], ['UNTERMINATED', s.unterm]].flatMap(([w, L]) => { const r = (L || []).filter(q => !on.has(q) && (w !== 'UNTERMINATED' || (s.hold || []).indexOf(q) < 0)).sort((a, b) => a - b), T = fmtRanges(r, 'P'), G2 = T.split(', '); return !r.length ? [] : w === 'UNTERMINATED' && G2.length > 1 && G2.length < 4 ? G2.map(x => x + ' ' + w) : [T + ' ' + w]; }); /* ([E80] unterminated ports far apart, three runs at most: each in its place) */
      /* ((beta 7.76, the owner: "can you show the whole ODF ports here? including the spare ... also same with the access network") an ODF's ports that no cable reaches: with these every port of it is in its box. model.odfAll */
      if (P.m.odfAll && typ(id) !== 'dnap' && s.cap && s.term.length) { const no = seq(1, s.cap).filter(q => !on.has(q) && [s.hold, s.broken, s.unterm, s.before, s.working, s.reserved].every(L => (L || []).indexOf(q) < 0)); if (no.length) xs.push(fmtRanges(no, 'P') + ' NO CABLE'); }
      if (!s.existing) return xs;
      const a = s.before.filter(q => !on.has(q)); return (a.length ? wrapRow(fmtRanges(a, 'P') + ' ACTIVE (OTHER CABLES)') : []).concat(xs);
    };
    /* (demo 5) words too long to leave the box's title a column of its own: two rows, broken before the bracket */
    const wrapRow = t => { const i = t.indexOf(' ('); return i > 0 && textW(t, 0.7) > BW - 7 ? [t.slice(0, i), t.slice(i + 1)] : [t]; };
    /* (each cable has a slot of its own on the box, as tall as its bundle: its working fibers' rows, then its other fibers capped) */
    const slot = (id, g) => Math.max(g.rows.length, lines(g.c).length, 1);
    /* (between two cables' slots on a box: as many rows as the gap between bundles at a closure, room for a label) */
    let GR = 1;
    /* [E75] (beta 7.70, the owner: "is there a way we can compress this detailed splicing details? it takes up too many sheet") a drawing laid out from
       7.70 on (model.detRows: a new project's, or one Arrange was pressed on; an older one stays as it was): a NAP box's cables side by side, the one in
       on its left and the ones out on its right (they stood one under the other: twice as high), and only as wide as its splitters need; the
       bundles between points straight; the spacing no wider than helps; and a long drawing in rows that fit its sheets (foldPlan, below) */
    const ROWS = !!P.m.detRows && !P.m.noCompact, nbx = id => ROWS && typ(id) === 'dnap' && !!P.byId.get(id).nap, parC = id => (par.get(id) || {}).c;
    const sumR = (id, L) => L.reduce((a, g) => a + slot(id, g), 0) + GR * Math.max(0, L.length - 1);
    const nRows = id => { const g = groups(id); return (nbx(id) ? Math.max(sumR(id, g.filter(x => x.c === parC(id))), sumR(id, g.filter(x => x.c !== parC(id)))) : sumR(id, g)) + extra(id).length; };
    const boxH = id => nbx(id) ? Math.max(9, nRows(id) * GAP + 5.4) : Math.max(14, nRows(id) * GAP + 8);
    const NW = new Map(), nbW = id => { if (!NW.has(id)) { const n = Math.max(1, +P.byId.get(id).nap.n || 1), ws = extra(id).map(t => 9 + textW(t, 0.7));
      P.adj.get(id).forEach(e => RL.get(e.c).forEach(ln => { const a = ln.at && ln.at.get(id); if (a && a.kind !== 'CUT' && a.kind !== 'THRU') ws.push(9 + textW(fmtRanges(a.ports, 'P') + ' ' + a.kind + restDest(id, { kind: a.kind, c: e.c, fs: ln.f }), 0.7)); }));
      NW.set(id, Math.max(16 + 7.6 * (n - 1), ...ws)); } return NW.get(id); };
    /* ([E81] an ODF with fibers spliced to each other in it: wide enough for its ports' words on both sides and a lane between them for the splices) */
    const odSp = id => typ(id) === 'site' ? (P.nodeSp.get(id) || []).reduce((a, s) => a + s.a.f.length, 0) : 0;
    const bwx = id => nbx(id) ? Math.min(BW, nbW(id)) : odSp(id) ? 2 * BW + 3 + Math.min(14, 1.1 * odSp(id)) : BW;
    /* which way each cable runs: from its parent, or from the point further left (the positions come from the layout below) */
    const nameOf = (id, pt) => {
      if (plain(id)) { const nm = up(pt.name), f = up(pt.fdu || ''); return [{ s: nm + (pt.code ? ' (' + up(pt.code) + ')' : ''), o: { bold: true, nm: true }, pc: 'n' }].concat(f && f !== nm && !/TBF/.test(f) ? [f] : []); }
      return [{ s: up(pt.name) + (pt.code ? ' (' + up(pt.code) + ')' : ''), o: { bold: true, nm: true }, pc: 'n' }].concat(typ(id) === 'dnap' && !pt.nap && dnUse(P, pt) !== 'closure' ? ['POLE-MOUNTED SMALL CELL'] : []).concat(W3 ? short3(id, pt, siteLines(P, pt)) : siteLines(P, pt));
    };
    /* ([E80] nothing said twice over a box: DUMMY NAP stands in the box; its straight splices are drawn, fiber by fiber; an ODF's place is the CEF plan's) */
    const short3 = (id, pt, L) => { const st = strTxt(P, id), own = up(pt.name) + ' (DUMMY NAP)'; return L.filter(t => { const s = typeof t === 'string' ? t : t.s; return !(pt.type === 'dnap' && !pt.nap ? s === 'DUMMY NAP' || up(s) === own || (st && s === st) || /^STRAIGHT SPLICING( F[\d,\-F ]+)?$/.test(s) : pt.type === 'site' && pt.odfAt && s === String(pt.odfAt)); }); };

    /* the drawing for a column width DX and a gap between rows LEAF: the lines, the boxes and the fiber numbers first; then every label in
       the first of its places that meets nothing drawn; DX and LEAF grow while words still meet a line, a box or other words */
    /* [E14] (demo 4, the owner: "always be in order if possible might be a good default") a cable that ends on an ODF or a dummy NAP keeps its
       fibers in port order (= fiber order on its window), unless that crosses: then (free) its rows follow the fibers, and P.rowsFollow says so */
    const fduC = P.cables.filter(c => [c.from, c.to].some(id => termAt(id, c))), portOrd = c => lines(c).slice().sort((a, b) => (a.rest != null ? a.f[0] : a.f) - (b.rest != null ? b.f[0] : b.f));
    const ordMemo = new Map();
    /* a cable's label: what it is; what its fibers do. [E22] compact: in short lines (its ID; the rest; its fibers' words packed no wider) */
    const CP = !P.m.noCompact;
    /* [E22] a closure's ellipse narrower (its fibers end nearer the middle, its fan the same): RX its half width, XE where its fibers end, the
       words outside it from RX + 1 */
    const RX = CP ? 11 : 14, XE = CP ? 5 : 6;
    const cabT = c => {
      const before = parseRanges(c.used), wk = W.get(c).filter(f => lkOf(c, f) !== 'spliced'), rs = W.get(c).filter(f => lkOf(c, f) === 'spliced');
      /* [E64] its AE or UG: compact, on its ID's line (72E-0701 · AE, then 72C NEW · 120m: the drawing as wide as before, the ID's line being
         the shorter); else after NEW (72C NEW AE) */
      const mt = c.meth ? (CP ? ' · ' : ' ') + c.meth : '';
      const t1 = c.name + ' · ' + c.size + 'C ' + (c.status === 'existing' ? 'EXISTING' : 'NEW') + (CP ? '' : mt) + (c.fpt !== 12 ? ' · ' + c.fpt + 'F PER BUFFER' : '') + (lenTxt(c.length) && c.status !== 'existing' ? ' · ' + (partsTxt(c) || lenTxt(c.length)) : '') + (c.leg ? ' · ' + String(c.leg).toUpperCase() : '');
      /* [E23] (demo 7, the owner: "replace in use before with Active"; "replace working ... no need to say it for it redundant the info") */
      if (!P.m.noLabelWords) {
        const ends = before.length && !P.m.noEndOf ? [endsOf(P, c.to, c, before, true, 'ACTIVE'), endsOf(P, c.from, c, before, true, 'ACTIVE')].filter(Boolean) : [];
        const t3 = [rs.length ? 'FOR FUTURE TESTING ' + fmtRanges(rs, 'F') : '', !W.get(c).length ? (spare(c) ? 'NOT SPLICED · FOR FUTURE' : P.m.detRows >= 2 && noLink(P) ? '' : 'NO LINK USES IT') : '', /* ([E76] no connection set at all: said once, in the legend) */
          before.length ? 'ACTIVE ' + fmtRanges(before, 'F') : '', ends.length ? (ends.length > 1 && ends[0] !== ends[1] ? ends.join(' ↔ ') : ends[0]) : '', c.tbf ? String(c.tbf).toUpperCase() : ''].filter(Boolean);
        const i3 = c.name ? t1.indexOf(' · ') : -1, M1 = !CP ? [t1] : i3 > 0 ? [t1.slice(0, i3) + mt, t1.slice(i3 + 3)] : [t1 + mt], lm = Math.max(16, ...M1.map(t => textW(t, 1.15, true)));
        if (!CP) return { L1: M1, L2: t3.length ? [t3.join(' · ')] : [] };
        /* ([E76] in rows: what a cable with no work on it says goes under its name in two lines where it is wider than the name: said on every cable once the first
           connection is made, it would need more room than the rows have, and every box would move) */
        const nw1 = Math.max(...M1.map(t => textW(t, 1.15, true))), fold = pt => P.m.detRows >= 2 && textW(pt, 1.0) > nw1 ? (pt === 'NOT SPLICED · FOR FUTURE' ? ['NOT SPLICED', 'FOR FUTURE'] : pt === 'NO LINK USES IT' ? ['NO LINK', 'USES IT'] : null) : null;
        const M2 = []; t3.forEach(pt => { const two = fold(pt); if (two) { M2.push(...two); return; } const k = M2.length - 1; if (k >= 0 && textW(M2[k] + ' · ' + pt, 1.0) <= lm && !/^ACTIVE /.test(pt)) M2[k] += ' · ' + pt; else M2.push(pt); });
        return { L1: M1, L2: M2 };
      }
      const t2 = (W.get(c).length ? [wk.length ? 'WORKING ' + fmtRanges(wk, 'F') : '', rs.length ? 'FOR FUTURE TESTING ' + fmtRanges(rs, 'F') : ''].filter(Boolean).join(' · ') : spare(c) ? 'NOT SPLICED · FOR FUTURE' : 'NO LINK USES IT') + (before.length ? ' · IN USE BEFORE ' + fmtRanges(before, 'F') : '') + (c.tbf ? ' · ' + String(c.tbf).toUpperCase() : '');
      if (!CP) return { L1: [t1], L2: [t2] };
      const i1 = c.name ? t1.indexOf(' · ') : -1, L1 = i1 > 0 ? [t1.slice(0, i1) + mt, t1.slice(i1 + 3)] : [t1 + mt], lim = Math.max(16, ...L1.map(t => textW(t, 1.15, true)));
      const L2 = []; t2.split(' · ').forEach(pt => { const k = L2.length - 1; if (k >= 0 && textW(L2[k] + ' · ' + pt, 1.0) <= lim) L2[k] += ' · ' + pt; else L2.push(pt); });
      return { L1, L2 };
    };
    const cabW = c => { const T = cabT(c); return Math.max(...T.L1.map(t => textW(t, 1.15, true)), ...T.L2.map(t => textW(t, 1.0))); };
    const b2 = n2 => n2 ? 1.55 * (n2 - 1) + 2 : 0, cabH = c => { const T = cabT(c); return b2(T.L2.length) + 1.8 * (T.L1.length - 1) + 1.15; };
    /* [E46] (stage 31, item 86, the owner: "the more the detailed splicing details destroys itself by re arranging the lines") a box or a
       closure moved by hand (edits.det['sym:<id>'] dx, dy: the page's keep-in-place too) is moved here, before any line is drawn, so its
       cables are drawn to where it is: each cable's bundle routed on its own between its two ends, square, round the other boxes
       (model.noDetRoute: moved afterwards, as before) */
    const ED0 = (P.m.edits && P.m.edits.det) || {}, MV = new Map();
    if (!P.m.noDetRoute) Object.keys(ED0).forEach(k => { const e = ED0[k]; if (/^sym:/.test(k) && e && !e.hide && ((+e.dx || 0) || (+e.dy || 0))) MV.set(k.slice(4), [+e.dx || 0, +e.dy || 0]); });
    /* [E51] (stage 32, item 92, the owner: "allow the users to rearrange the elements on the splicing details.. the fiber line on this drawing must
       not be broken if it is connected") a cable's bundle moved by hand (edits.det['cab:<k>'] dx, dy) is moved here too: its run goes to the level
       it was dropped at (square, its two ends where they are on their boxes, round the other boxes) and its oval along that run */
    const CMV = new Map();
    if (!P.m.noDetRoute) Object.keys(ED0).forEach(k => { const e = ED0[k]; if (/^cab:/.test(k) && e && !e.hide && !(+e.s > 0) && !+e.rot && ((+e.dx || 0) || (+e.dy || 0))) CMV.set(k.slice(4), [+e.dx || 0, +e.dy || 0]); });
    /* [E76] (beta 7.71, the owner's drawing of 23 Dec 2026: "details splicing is a mess. i cannot see where the wires is going.. may be we could arrange it
       much better? modelling this must be close to perfect, meaning every details is accurate and in good place") a drawing laid out from 7.71 on
       (model.detRows 2). As the single line folds: a row from left to right, the cable down at its end, the next row from right to left. The cables
       between two points beside each other run straight, level from box to box; one that turns down to the next row or to a branch is drawn as one
       thick line, its fibers fanned out at each end (so they keep their order, the lowest on top, on every box). A sheet holds whole rows: nothing is
       cut by its edge. A cable that goes on to another sheet, or that would have to cross others, ends at a tag with a letter, where it goes and that
       sheet's number; the same letter waits at its other end. A branch hangs under the point it leaves. In the drawing's mm: x from the first sheet's left
       edge, y (down is less) from its top. The rows as laid, kept with the work (edits.det['@fold']): LY = { v: 2, k: sheets wide, r: sheets down, n: how many,
       s: mm on paper for a mm here, rows: [{ ids, d (1: read to the right, -1: to the left), x: [], y, p (its sheet), from: the point it comes from,
       kind: '' | 'turn' (down from the row above) | 'drop' (a branch) | 'flag' (from a tag), cont (the row before it goes on here), vx: where its cable
       comes down, ty: its tag's level, wy: its words' level (a turn), ex, ey: the tag its last point's cable ends at, up, dn: the room it has }] } */
    /* [E80] (beta 7.74, the owner's drawing of 24 Dec 2026: "photo1 offers compact drawing and info that are useful for the user without redundancy labels. "A" separation is
       ok but only if necessary") a drawing laid out from 7.74 on (model.detRows 3): the rows of [E76], but every row reads from left to right, and the cable to the next
       row on the sheet goes down at the right end, back between the two rows and down to the next row's first point (kind 'wrap': ex, its level between the rows wy,
       vx; its ID along it at both ends, and there once what it is and how long); a lettered tag only where it goes on to another sheet, or would cross others. The
       cables' words stand under them, the points' over them, so neither is in the other's way. Over a point only what the drawing does not show already (short3) */
    const R2 = ROWS && P.m.detRows >= 2, W3 = R2 && P.m.detRows >= 3, memo = f => { const m = new Map(); return (a, b, c) => { const k = b === undefined ? a : a + '|' + (b.k != null ? b.k : b) + (c ? '|1' : ''); if (!m.has(k)) m.set(k, f(a, b, c)); return m.get(k); }; };
    const lnTx = L => Math.max(0, ...L.map(t => typeof t === 'string' ? textW(t, 1.25) : textW(t.s, 1.25, true)));
    /* a point's words: a closure's, a bypass's, an ODF's or a NAP's */
    const cloName = (id, pt, isNew) => pt.meet ? [{ s: 'CABLES MEET HERE · NO CLOSURE ON THE PLAN' + (pt.meetRiser ? ' · SAME CABLE, AE TO UG' : '') /* [E71] */, o: { bold: true, nm: true }, pc: 'n', lay: 'NOTE' }].concat(mountTxt(P, pt) ? [{ s: mountTxt(P, pt), lay: 'NOTE' }] : []) : [{ s: (isNew ? 'PROPOSED CLOSURE ' : 'EXISTING CLOSURE ') + String(pt.name || '').toUpperCase(), o: { bold: true, nm: true }, pc: 'n' }, P.beyond && P.beyond.has(id) ? 'NOT SPLICED' : kindNow(P, id)].concat(strTxt(P, id) && spliceKind(P, id) !== strTxt(P, id) ? [strTxt(P, id)] : [], foundTxt(P, id) ? [foundTxt(P, id)] : []).concat(mountTxt(P, pt) ? [mountTxt(P, pt)] : []).concat(['COORDINATES: ' + (coordTxt(pt.coords) || 'TBF')]).concat(((P.m.fnotes || {})[id] || []).slice(0, 5)); /* ([E83] (beta 8.2) its fibers tagged broken ((beta 8.3) with what happened), and those on a port the ODF keeps in reserve: RESERVED: F25-30) */
    const bypName = (id, pt) => {
      const cw = [], L = [{ s: 'BYPASS SITE ' + String(pt.name || '').toUpperCase() + (pt.code ? ' (' + String(pt.code).toUpperCase() + ')' : ''), o: { bold: true, nm: true }, pc: 'n' }, 'PATCH CORDS · NO SPLICING'];
      (P.nodeSp.get(id) || []).forEach(s => { const t = bypOdf(P, id, s.a.c) + ' ' + fmtRanges(s.a.f, 'P') + ' → ' + bypOdf(P, id, s.b.c) + ' ' + fmtRanges(s.b.f, 'P'); if (cw.indexOf(t) < 0) cw.push(t); });
      L.push(...cw); const bi = bypInfo(P, id); if (bi.length) L.push(...bi); else bypCabs(P, id).forEach(c => { const f = bypFdu(P, id, c); if (f) L.push(bypOdf(P, id, c) + ': ' + f); }); if (pt.later) L.push('LOOP IN LATER'); return L; };
    const VG = 2.6, DG = 3, TAGW = 3.4, TAGH = 3.4;
    /* how far a point's symbol (sw) and its words (nw) reach beside its middle, how tall its words are (nh) and how far over its symbol they stand (ng) */
    const half = memo(id => { const pt = P.byId.get(id), L = isEnd(id) ? nameOf(id, pt) : isByp(P, id) ? bypName(id, pt) : cloName(id, pt, pt.status !== 'existing'); return { sw: isEnd(id) ? bwx(id) / 2 : RX, nw: lnTx(L) / 2, nh: 1.3 + (L.length - 1) * 1.875, ng: isByp(P, id) ? 3.4 : 2 }; });
    const cW = memo((a, c) => cabW(c)), cH = memo((a, c) => cabH(c)), cwOf = c => cW('', c), chOf = c => cH('', c), nL = memo((a, c) => lines(c).length), bwOf = c => (nL('', c) - 1) * GAP, ovR2 = c => bwOf(c) / 2 + 1.5;
    /* what is written on a cable's fibers at a point, from its symbol's edge: how wide (a capped fiber's words after its cap) */
    const passes = (X, c) => passThrough(P, X).some(pr => pr.fibers.length && (pr.A === c || pr.B === c));
    const capAt = (X, c, ln) => ln.rest != null && !termHere(ln, X) && !passes(X, c), txAt = (X, c, ln) => ln.rest == null ? (P.ctbf.has(X + '|' + c.key) ? 'TBF' : 'F' + ln.f) : fmtRanges(ln.f, 'F');
    const twE = memo((X, c) => 0.9 + Math.max(0, ...lines(c).map(ln => textW(txAt(X, c, ln), FH) + (isEnd(X) && capAt(X, c, ln) ? 3.4 : 0))));
    const nk = c => nL('', c) > 1 ? Math.max(1.8, bwOf(c) * 0.45) : 0.6, reach = (X, c) => half(X).sw + twE(X, c) + nk(c) + 1.4, reach0 = (X, c) => half(X).sw + twE(X, c) + (nL('', c) > 1 ? 1.6 : 0.6) + 0.6; /* (reach0: in rows kept as they were, its fibers fanned in shorter) */
    const cabsOf = (a, b) => b == null || !P.adj.has(a) ? [] : P.adj.get(a).filter(e => e.o === b).map(e => e.c).sort((u, v) => u.k - v.k);
    /* the words beside a tag: at the end that carries the cable's own words, where it goes; at the other, its ID and where it comes from */
    const tagLines = (c, to, from, main, sheet) => (main ? [] : [Object.assign({ s: c.name || c.size + 'C', o: { bold: true } }, W3 && P.m.odfAll ? { h: 1.15 } : {}) /* ((beta 7.76, the owner: "similar ... text labels must have a similar size on first creation of drawing") a cable's ID by its letter as large as beside the cable; its room (cwOf) has it. A splicing kept from before 7.76 stays as it is) */]).concat([(from ? 'FROM ' : 'TO ') + shortName(P, to)], sheet ? [sheet] : []), tagTW = L => Math.max(0, ...L.map(t => typeof t === 'string' ? textW(t, 1.0) : textW(t.s, 1.0, true)));
    const tagW = memo((id, c) => { const o = c.from === id ? c.to : c.from; return Math.max(tagTW(tagLines(c, o, true, false, 'SEE SHEET 88')), cwOf(c)); }), tagLH = c => Math.max(2.5, (chOf(c) + 3.6) / 2), tagHt = (c, main) => main ? chOf(c) + 5 : 4.8; /* (tagHt: a tag over or under a row, with its words) */
    /* the main route, and each point's branches: every branch as a chain of its own, the longest way first */
    const r2T = R2 ? trunkOf(P) : [], r2k = new Map(), r2p = new Map();
    /* (laid out again: the same way round as its rows were kept) */
    if (R2 && ED0['@fold'] && Array.isArray(ED0['@fold'].rows)) { const o = new Map(); ED0['@fold'].rows.forEach(r => { if (r && Array.isArray(r.ids) && r.kind !== 'drop') r.ids.forEach(id => o.set(String(id), o.size)); }); const w = r2T.map(id => o.get(String(id))).filter(v => v != null); if (w.length > 1 && w[0] > w[w.length - 1]) r2T.reverse(); }
    if (R2) { const seen = new Set(r2T), Q = r2T.slice(); r2T.forEach(u => r2k.set(u, [])); while (Q.length) { const u = Q.shift(); P.adj.get(u).slice().sort((a, b) => a.c.k - b.c.k).forEach(e => { if (seen.has(e.o)) return; seen.add(e.o); r2p.set(e.o, u); r2k.get(u).push(e.o); r2k.set(e.o, []); Q.push(e.o); }); } }
    const deep = new Map(); [...r2k.keys()].reverse().forEach(u => deep.set(u, 1 + Math.max(0, ...r2k.get(u).map(x => deep.get(x))))); /* (found nearest first: the last found first) */
    /* ([E80] what the main route goes on to past its last connected point, a closure not spliced yet: in line with it, not hung under it) */
    if (W3) for (let v = r2T[r2T.length - 1], K2; v != null && (K2 = r2k.get(v)) && K2.length; ) { const x = K2.slice().sort((a, b) => deep.get(b) - deep.get(a))[0]; r2T.push(x); r2k.set(v, K2.filter(z => z !== x)); r2p.delete(x); v = x; }
    const chainOf = (id, det) => { const L = [id]; for (let v = id; ;) { const K2 = r2k.get(v).filter(x => !det.has(x)); if (!K2.length) return L; v = K2.sort((a, b) => deep.get(b) - deep.get(a))[0]; L.push(v); } };
    /* the cables that leave a point under the row's own, on the side its row goes on: first those that end at a tag there, then those that turn down to a
       branch, the upper the further on (n: how many; w: how wide they need the way beside it, from its middle; t: their fibers' words) */
    const lowOf = (id, next, prev, det) => { const L = []; P.adj.get(id).slice().sort((a, b) => a.c.k - b.c.k).forEach(e => { if (e.o === next || e.o === prev) return; const kid = r2p.get(e.o) === id && !(det && det.has(e.o)); L.push({ c: e.c, to: e.o, flag: !kid, h: kid ? bwOf(e.c) / 2 : Math.max(bwOf(e.c) / 2, tagLH(e.c)) }); });
      const k1 = to => L.findIndex(x => x.to === to), fl = L.filter(x => x.flag), dr = L.filter(x => !x.flag).sort((u, v) => k1(u.to) - k1(v.to) || u.c.k - v.c.k), t = Math.max(0, ...L.map(x => twE(id, x.c) + nk(x.c))); return { L: fl.concat(dr), fl, dr, t, n: L.length, w: half(id).sw + Math.max(dr.length ? t + 1.4 + DG * (dr.length - 1) : 0, ...fl.map(x => twE(id, x.c) + nk(x.c) + 3.6 + TAGW + 1 + tagW(id, x.c))) }; };
    /* the levels of a side's cables from the row's line, which the topmost fiber runs on, on every point of it (so a fiber that goes on stays level as others leave the
       cable under it): mid, those along the row (or that turn at its end); low, the ones under them */
    const SGm = c => chOf(c) + 5.2;
    const sideY = (mid, low, o) => { let y = 0; mid.forEach((c, i) => { if (i) y -= W3 ? Math.max(chOf(mid[i - 1]), chOf(c)) + 5.8 : SGm(c); o.set(c, y - bwOf(c) / 2); y -= bwOf(c); }); low.forEach((x, i) => { if (i) y -= 2 + x.h; else if (mid.length) y -= 2.6 + x.h; else y = P.m.noStrait ? 0 : -bwOf(x.c) / 2; /* ([E79] the only ones on their side: their topmost fiber on the row's line too, so what is spliced straight across a point is level with it) */ o.set(x.c, y); y -= x.h; }); return y; };
    /* a NAP's box: its splitters no fiber drawn reaches (hollow, at its foot) */
    const freeSpl = memo(id => { const nb = P.byId.get(id).nap; if (!nbx(id) || !nb || !R2) return 0; const on = new Set(groups(id).flatMap(g => g.rows).filter(r => !r.np).map(r => r.port)); return seq(1, Math.max(1, +nb.n || 1)).filter(p => !on.has(p)).length; });
    /* a point's symbol for its cables' levels Y (cable → its level): its top and foot from the row's line, its middle (y), lo: its lowest fiber */
    const symOf = (id, Y) => { const L = [...Y].map(([c, y]) => [y + bwOf(c) / 2, y - bwOf(c) / 2]), hi = L.length ? Math.max(...L.map(v => v[0])) : 0, lo = L.length ? Math.min(...L.map(v => v[1])) : 0;
      if (!isEnd(id)) { const h = hi - lo, ry = Math.max(8, h / 2 / 0.72 + 1.5), m = (hi + lo) / 2; return { top: m + ry, bot: m - ry, ry, y: m, lo }; }
      const xs = extra(id).length, nb = nbx(id), dn = typ(id) === 'dnap' && !nb, e = nb ? 3.2 : 3.4, fs = freeSpl(id) ? 1.6 : 0; let top = hi + e, bot = lo - e - fs - (dn ? 1.6 : 0) - xs * GAP; const least = nb ? 8.6 : dn ? 10 : 13; if (top - bot < least) { const g = (least - top + bot) / 2; top += g; bot -= g; } return { top, bot, y: (top + bot) / 2, lo }; };
    /* how far under its box a point's notes and its future cables reach */
    const pNotes = id => ((P.sites.get(id) || {}).pnote || []).concat((P.m.fnotes || {})[id] || []); /* ([E83] (beta 8.3) the fibers of its cables tagged broken, after its ports' notes) */
    const under = memo(id => { if (!isEnd(id)) return 0; const n = P.m.noTerm ? 0 : pNotes(id).flatMap(s => wrap(s, 1.0, Math.max(bwx(id), textW('PORT NOTES', 1.0, true)))).length, f = P.futures.filter(x => x.from === id).length, a = n ? 3.6 + n * 1.5 : 0; return Math.max(a, f ? 12 + 4 * f + a : 0); });
    /* a point on its row: its cables along it before (prev) and after it (next; rev: they come down a turn, so the other way round), its levels, its symbol, where its words begin
       (nb) and how far it all reaches over (up) and under (dn) the row's line */
    /* ([E80] a point that other cables leave, under its row's: that row's cable has its words over it) */
    const hasLow = (id, det) => { if (id == null || !P.adj.has(id)) return false; const n = new Set(P.adj.get(id).map(e => e.o)).size, t = r2T.indexOf(id); return t >= 0 ? n - (t > 0 ? 1 : 0) - (t < r2T.length - 1 ? 1 : 0) > 0 : n - 1 - ((r2k.get(id) || []).some(x => !(det && det.has(x))) ? 1 : 0) > 0; };
    const onRow = (id, next, prev, rev, det) => { const f = cabsOf(id, next), b0 = cabsOf(id, prev), b = rev ? b0.slice().reverse() : b0, low = lowOf(id, next, prev, det), Y = new Map(), lo = sideY(f, low.L, Y); sideY(b, [], Y); const S = symOf(id, Y), H2 = half(id);
      const over = W3 ? (hasLow(id, det) ? f : []).concat(hasLow(prev, det) ? b : []) : f.concat(b), wt = Math.max(0, ...over.map(c => Y.get(c) + ovR2(c) + 2 + chOf(c) + 1)), nb = H2.nw > H2.sw - 1 ? Math.max(S.top + H2.ng, wt) : S.top + H2.ng; /* (its words over the cables' beside it, so the points stand nearer each other) */
      return { f, b, low, Y, S, nb, up: Math.max(nb + H2.nh, wt) + 0.6, dn: Math.max(-S.bot + under(id), -lo, ...f.concat(b).map(c => bwOf(c) / 2 - Y.get(c) + 1.5 + (W3 && over.indexOf(c) < 0 ? 2.1 + chOf(c) : 0))) + 0.6 }; };
    /* the least way between the middles of two points beside each other: their words, the cables' words between them, the fibers' numbers and the oval, and the
       cables that leave the first one under those */
    const apart = (a, b, low) => { const A = half(a), B = half(b); let d = Math.max(A.nw + B.nw + 1.8, A.sw + B.sw + 6); cabsOf(a, b).forEach(c => { d = Math.max(d, A.sw + twE(a, c) + 4.4 + twE(b, c) + B.sw, A.sw + cwOf(c) + 2.2 + B.sw); }); if (low && low.n) d = Math.max(d, low.w + 2 + B.sw); return d; };
    /* ([E80] wR3: beside the line of a cable that goes down at a row's right end, its words along it; beg3: before a row's first point, the cable down to it with its ID
       along it. wrap3: between two rows of a sheet, the first reaching dn under its line, the next up over its own: how far apart (gp), how far over the next row the
       lowest of the cables between them runs (wa), from one to the next (ws). Their words along the line down where it is long enough, or made so for less than the
       words take between the rows; else there (lev)) */
    /* (grow3: a box is wider once a fiber is spliced; its room for that kept from the start, or the first splice would lay a compact drawing out again (item 78: "never re-layout").
       apart3, for a new row: as apart, with that room) */
    const grow3 = id => W3 && isEnd(id) ? Math.max(0, (nbx(id) ? Math.min(Math.max(BW, 26), nbW(id)) : Math.max(BW, 26)) / 2 - half(id).sw) : 0;
    const apart3 = (a, b, low) => { const d = apart(a, b, low), g = grow3(a) + grow3(b); if (!g) return d; const A = half(a), B = half(b); let m = A.sw + B.sw + 6; cabsOf(a, b).forEach(c => { m = Math.max(m, A.sw + twE(a, c) + 4.4 + twE(b, c) + B.sw, A.sw + cwOf(c) + 2.2 + B.sw); }); if (low && low.n) m = Math.max(m, low.w + 2 + B.sw); return Math.max(d, m + g); };
    const wR3 = c => chOf(c) + 1.4, idW3 = c => c.name ? textW(c.name, 1.15, true) + 1.2 : 0, beg3 = (id, from) => Math.max(half(id).nw + 1.4, half(id).sw + grow3(id) + 1.5, ...cabsOf(id, from).map(c => reach(id, c) + grow3(id))) + (W3 ? 1.6 : 0);
    const wrap3 = (cs, dn, up, lev) => { const n = cs.length, a = Math.max(0, ...cs.map(c => cwOf(c) + 1.6 + bwOf(c) / 2)) - dn - 1.2, b = Math.max(0, ...cs.map(idW3)) - up - 1.2, V = 2.4 + 1.6 * (n - 1) + Math.max(0, a) + Math.max(0, b), h = Math.max(0, ...cs.map(chOf)) + 4.2, L = 1.2 + h * n; return V <= L + 1e-6 && !lev ? { gp: V, wa: 1.2 + Math.max(0, b), ws: 1.6 } : { gp: L, wa: 1.2, ws: h, lev: 1 }; };
    /* the rows for a scale: res.rows; k: sheets wide (else one), kMax: the most sheets down */
    /* (two cables between the same two points stay on one row, unless that takes one more sheet) */
    const layR2 = (s, k) => { const a = layRows(s, k, true), b = nodes.some(id => P.adj.get(id).some((e, i, L) => L.findIndex(z => z.o === e.o) < i)) ? layRows(s, k, false) : null; return b && (!a || costR2(b) < costR2(a)) ? b : a; };
    /* how good the rows are: the fewest sheets; of those alike, the fewest cables that go on at a tag, a sheet hardly used (but the last) as two */
    const costR2 = LY => { const H = (AREA.y1 - AREA.y0) / LY.s, n = LY.rows.reduce((a, r) => a + (r.kind === 'flag' ? cabsOf(r.from, r.ids[0]).length : 0), 0); let few = 0; for (let p = 0; p < LY.n - 1; p++) { const q = LY.rows.filter(r => r.p === p), y0 = -Math.floor(p / LY.k) * H; if (q.length && Math.max(...q.map(r => y0 - r.y + r.dn)) < H * 0.5) few++; } return LY.r * 1000 + n + few * 2 + LY.big * 1e6; }; /* (big: rows with their tags larger than a sheet: a smaller scale) */
    const layRows = (s, k, pair) => {
      const U = (AREA.x1 - AREA.x0) / s, H = (AREA.y1 - AREA.y0) / s, leg = (P.detLeg || 0) / s, TP = 6 / s, det = new Set(), col = Math.max(1, k || 1);
      const endR = (id, next, prev) => { const cs = cabsOf(id, next), lw = lowOf(id, next, prev, det); return Math.max(half(id).sw + 1.5, lw.n ? lw.w + 1.2 : 0, ...cs.map(c => reach(id, c))) + grow3(id); };
      const begR = (id, from) => beg3(id, from), wide1 = n => (W3 ? 0.6 : 1.9) + VG * Math.max(0, n - 1), wideE = cs => W3 ? 0.4 + cs.reduce((a, c) => a + wR3(c), 0) : wide1(cs.length);
      for (let guard = 0; guard < 80; guard++) {
        const chains = [r2T].concat([...det].map(id => chainOf(id, det))), bands = []; let redo = false;
        chains.forEach((ch, ci) => { let i = 0; while (i < ch.length) {
          const first = ch[i], from = i ? ch[i - 1] : ci ? r2p.get(first) : null, c0 = cabsOf(first, from), prevOf = j => j ? ch[j - 1] : ci ? r2p.get(first) : null;
          const x0 = from != null ? begR(first, from) + wide1(c0.length) : Math.max(half(first).sw, half(first).nw) + 0.5, xs = [x0]; let j = i, x = x0;
          const endOf2 = q => ch[q + 1] == null ? Math.max(Math.max(half(ch[q]).sw, half(ch[q]).nw) + 0.5, W3 && !ci ? half(ch[q]).sw + 10.5 : 0, /* ([E80] after the last point, room for a cable added later to go down to a row under it) */ (z => z.n ? z.w + 0.6 : 0)(lowOf(ch[q], null, prevOf(q), det))) : Math.max(half(ch[q]).nw + 0.5, endR(ch[q], ch[q + 1], prevOf(q)) + (W3 ? 0.5 : 0) + wideE(cabsOf(ch[q], ch[q + 1])));
          while (j + 1 < ch.length) { const d = apart3(ch[j], ch[j + 1], lowOf(ch[j], ch[j + 1], prevOf(j), det)); if (x + d + endOf2(j + 1) > U) break; x += d; xs.push(x); j++; }
          if (pair && j + 1 < ch.length) { let q = j; while (q > i && cabsOf(ch[q], ch[q + 1]).length > 1) q--; if (q > i && q < j) { xs.length = q - i + 1; j = q; } }
          bands.push({ ci, ids: ch.slice(i, j + 1), xs, from, c0, next: ch[j + 1] != null ? ch[j + 1] : null, end: endOf2(j), last: j === ch.length - 1 }); i = j + 1; } });
        /* each row as wide as the sheet (its points spread evenly), the last of a chain about as wide as the ones before it */
        let ex = 0; bands.forEach(b => { const n = b.xs.length - 1, sl = Math.max(0, U - b.xs[n] - b.end);  const e = n ? (b.last ? Math.min(ex || 6, sl / n) : sl / n) : 0; if (!b.last) ex = Math.min(14, e); else ex = 0; b.xs = b.xs.map((x, i) => x + e * i); });
        /* the branches under each row: from its far end back, each under its point, on the first line free of the others, on toward the row's end or else back */
        for (const b of bands) {
          b.sub = []; const lim = U - (b.last ? 0.4 : wideE(cabsOf(b.ids[b.ids.length - 1], b.next)) + 1.6);
          const put = (ids, xs, dir, lv, from, next) => { for (let q = ids.length - 1; q >= 0 && !redo; q--) { const id = ids[q], low = lowOf(id, ids[q + 1] != null ? ids[q + 1] : next, q ? ids[q - 1] : from, det), byTo = []; low.dr.forEach(x => { const g = byTo.find(z => z.to === x.to); if (g) g.cs.push(x.c); else byTo.push({ to: x.to, cs: [x.c] }); });
              let n = low.dr.length; for (const g of byTo) {
                const vx = xs[q] + dir * (half(id).sw + low.t + 1.4 + DG * (n - 1)), v1 = vx - dir * DG * (g.cs.length - 1); n -= g.cs.length; const V = [Math.min(vx, v1), Math.max(vx, v1)], ch = chainOf(g.to, det); let bst = null;
                for (const sd of [dir, -dir]) {
                  const t = ch[0], X = [(sd === dir ? vx : v1) + sd * Math.max(half(t).nw + 1.4, ...g.cs.map(c => { const fan = half(t).sw + twE(t, c) + nk(c); return bwOf(c) > 4 ? fan + cwOf(c) + 3 : Math.max(fan + 5, half(t).sw + cwOf(c) + 3); }))];
                  for (let z = 1; z < ch.length; z++) X.push(X[z - 1] + sd * apart3(ch[z - 1], ch[z], lowOf(ch[z - 1], ch[z], z > 1 ? ch[z - 2] : id, det)));
                  const lz = ch[ch.length - 1], lo2 = lowOf(lz, null, ch.length > 1 ? ch[ch.length - 2] : id, det), e2 = X[X.length - 1] + sd * Math.max(half(lz).sw + 0.4, half(lz).nw + 0.4, lo2.n ? lo2.w + 0.6 : 0); if (e2 > lim || e2 < 0.4) continue;
                  const R3 = [Math.min(e2, V[0]) - 1.2, Math.max(e2, V[1]) + 1.2]; let L = lv + 1, ok = false;
                  for (; L < lv + 9; L++) { if (!b.sub.some(o => (o.lv === L && o.R[0] < R3[1] && o.R[1] > R3[0]) || (o.lv > lv && o.lv < L && o.R[0] < V[1] + 1.2 && o.R[1] > V[0] - 1.2) || (o.lv > L && o.up < L && o.V[1] + 1.2 > R3[0] && o.V[0] - 1.2 < R3[1]))) { ok = true; break; } }
                  if (ok && (!bst || L < bst.lv)) bst = { ids: ch, xs: X, dir: sd, lv: L, up: lv, R: R3, V, vx, from: id };
                }
                if (!bst) { det.add(g.to); redo = true; return; }
                b.sub.push(bst); put(ch, bst.xs, bst.dir, bst.lv, id, null); if (redo) return; } } };
          put(b.ids, b.xs, 1, -1, b.from, b.next); if (redo) break;
          const ext = (ids, from, next, rev) => { let u = 0, d = 0; ids.forEach((id, i) => { const o = onRow(id, ids[i + 1] != null ? ids[i + 1] : next, i ? ids[i - 1] : from, rev && !i, det); u = Math.max(u, o.up); d = Math.max(d, o.dn); }); return [u, d]; };
          [b.up, b.dn] = ext(b.ids, b.from, b.next, !!b.c0.length && b.ids[0] !== chains[b.ci][0]); b.lv = []; b.sub.forEach(o => { const e = ext(o.ids, o.from, null, false), l = b.lv[o.lv] || (b.lv[o.lv] = [0, 0]); l[0] = Math.max(l[0], e[0]); l[1] = Math.max(l[1], e[1]); });
          b.h = b.up + b.dn + b.lv.reduce((a, l) => a + l[0] + l[1] + 1.2, 0);
          if (b.h + (b.from == null ? 0 : b.c0.reduce((a, c) => a + tagHt(c, true), 1)) + (b.last ? 0 : cabsOf(b.ids[b.ids.length - 1], b.next).reduce((a, c) => a + tagHt(c, true), 0.8)) > H - TP - 1 && b.sub.length) { det.add(b.sub.slice().sort((u, v) => v.lv - u.lv)[0].ids[0]); redo = true; break; }
        }
        if (redo) continue;
        /* the rows on the sheets, whole: over a row's words the room for a turn's cable's words, or for its tag's; under the last row of a sheet that goes on, its tag's */
        const sum = (L, f) => L.reduce((a, c) => a + f(c), 0), turnH = b => sum(b.c0, c => chOf(c) + 1.6) + 1.2, headH = b => b.from == null ? 0 : sum(b.c0, c => tagHt(c, !b.cont)) + 1, tailH = b => b.last ? 0 : sum(cabsOf(b.ids[b.ids.length - 1], b.next), c => tagHt(c, true)) + 0.8;
        const pages = []; let y = 0; const roomOf = last => H - TP - 0.6 - (last ? leg : 0);
        bands.forEach((b, i) => { const a = bands[i - 1]; b.cont = !!a && a.ci === b.ci; b.w3 = W3 && b.cont ? wrap3(b.c0, a.h - a.up, b.up) : null; });
        const gapOf = b => b.cont ? (b.w3 ? b.w3.gp : turnH(b)) : headH(b) + 1.4;
        /* ([E80] a row goes on this sheet too where the one it goes on to fits under it, no tag between them) */
        const fits = (i, y, rm) => { const b = bands[i], y1 = y + gapOf(b) + b.h; return y1 <= rm && (y1 + tailH(b) <= rm || (W3 && !b.last && fits(i + 1, y1, rm))); };
        const pack = lg => { pages.length = 0; y = 0; bands.forEach((b, i) => { const pg = pages[pages.length - 1], gp = gapOf(b); /* (lg: the sheet with the legend, its room at the foot kept) */
          if (pg && (W3 ? fits(i, y, roomOf(pages.length - 1 === lg)) : y + gp + b.h + tailH(b) <= roomOf(false))) { b.gp = gp; b.turn = b.cont; pg.push(b); y += gp + b.h; } else { b.gp = headH(b); b.turn = false; pages.push([b]); y = b.gp + b.h; } }); }; pack(-1);
        const useOf = pg => pg.reduce((a, b) => a + b.gp + b.h, 0) + tailH(pg[pg.length - 1]); let nP = pages.length, r = Math.max(1, Math.ceil(nP / col)), lp = (r - 1) * col;
        /* ([E80] more than one sheet wide: what the legend's sheet has no room for on the next one, where that takes no more sheets) */
        if (W3 && col > 1 && leg && pages[lp] && useOf(pages[lp]) > roomOf(true)) { pack(lp); if (Math.ceil(pages.length / col) === r && useOf(pages[lp]) <= roomOf(true)) nP = pages.length; else pack(-1); }
        if (leg && pages[lp] && useOf(pages[lp]) > roomOf(true)) { /* the legend's room at the foot of its sheet: its last rows on a sheet of their own, or the legend's alone */
          const pg = pages[lp], mv2 = []; if (col === 1) { if (pg.length > 1) mv2.unshift(pg.pop());
            if (mv2.length) { mv2[0].gp = headH(mv2[0]); mv2[0].turn = false; if (useOf(mv2) <= roomOf(true)) { pages.push(mv2); nP++; r = nP; } else { mv2[0].turn = mv2[0].cont; mv2[0].gp = gapOf(mv2[0]); pg.push(...mv2); r++; } } else r++; } else r++; }
        const rows = []; pages.forEach((pg, p) => {
          const isL = p === (r - 1) * col, left = Math.max(0, roomOf(isL) - useOf(pg)), g = Math.min(left / (pg.length + 1), pages.length > 1 && p < nP - 1 ? 8 : 5), X0 = (p % col) * U, Y0 = -Math.floor(p / col) * H; let yy = Y0 - TP - (nP === 1 ? Math.min(10, left / 3) : g * 0.5), d = 1; /* (one sheet: a little under its top) */
          const loose = pg.every(b => !b.turn) && pg.every(b => b.last), wide = Math.max(...pg.map(b => Math.max(b.xs[b.xs.length - 1] + b.end, ...b.sub.map(o => o.R[1])))), sh = loose ? Math.max(0, (U - wide) / 2) : 0;
          pg.forEach((b, i) => { d = b.turn && !W3 ? -d : 1; const d0 = d, mx = x => +(X0 + (d0 > 0 ? x + sh : U - x - sh)).toFixed(3), f3 = v => +v.toFixed(3), sl = i ? g / 2 : g * 0.4; /* (the room left on the sheet between its rows: half to the one over it, half to the one under it, theirs to grow in) */ if (i) yy -= g; yy -= b.gp + b.up; const yR = yy, n0 = b.c0.length, up1 = b.up + sl, R = { ids: b.ids, d, x: b.xs.map(mx), y: f3(yR), p, up: f3(up1), dn: f3(b.dn + (b.sub.length ? 0 : g * 0.4)) }; if (b.from != null) { R.from = b.from; R.kind = b.turn ? (W3 ? 'wrap' : 'turn') : 'flag'; if (b.cont) R.cont = 1; } else R.kind = '';
            if (b.turn && W3) { R.vx = mx(Math.max(0.6, b.xs[0] - begR(b.ids[0], b.from) - VG * (n0 - 1))); R.wa = f3(b.w3.wa); R.hd = f3(b.w3.gp); R.ws = f3(b.w3.ws); if (b.w3.lev) R.lev = 1; R.wy = f3(yR + up1 + b.w3.wa); }
            else if (b.turn) { const a = pg[i - 1]; R.vx = rows[a.at].ex; R.wy = f3(yR + up1 + 0.7); } else if (b.from != null) { R.vx = mx(Math.max(1.9, b.xs[0] - begR(b.ids[0], b.from) - VG * (n0 - 1))); R.ty = f3(yR + up1 + 0.4); }
            const ce = cabsOf(b.ids[b.ids.length - 1], b.next); if (ce.length) { const lastX = b.xs[b.xs.length - 1], nb = pg[i + 1], far = Math.max(lastX + endR(b.ids[b.ids.length - 1], b.next, b.ids.length > 1 ? b.ids[b.ids.length - 2] : b.from) + 0.5, nb && nb.turn && !W3 ? U - nb.xs[0] + begR(nb.ids[0], nb.from) + 0.5 : 0, ...b.sub.map(o => o.R[1] + 0.6)); R.ex = W3 ? mx(Math.min(U - 0.4 - wR3(ce[0]), far + ce.slice(1).reduce((q, c) => q + wR3(c), 0))) : mx(Math.min(U - 1.9, far + VG * (ce.length - 1))); }
            b.at = rows.length; rows.push(R); yy -= b.dn; const ly = []; b.lv.forEach((l, q) => { yy -= 1.2 + l[0]; ly[q] = [yy, l]; yy -= l[1]; }); if (ce.length && i === pg.length - 1) R.ey = f3(yy - 0.8);
            b.sub.forEach(o => rows.push({ ids: o.ids, d: d * o.dir, x: o.xs.map(mx), y: f3(ly[o.lv][0]), p, from: o.from, kind: 'drop', vx: mx(o.vx), up: f3(ly[o.lv][1][0]), dn: f3(ly[o.lv][1][1]) })); }); });
        return { v: 2, k: col, r, n: nP, big: pages.filter(pg => useOf(pg) > H - TP * 0.4 || pg.some(b => b.xs[b.xs.length - 1] + b.end > U + 0.5)).length, s: +s.toFixed(5), rows };
      }
      return null;
    };
    /* the rows kept with the work, as they were (the owner, item 78: "never re-layout"): what is gone left out of its row, what is new put in between its two neighbours,
       or after the last, where the row has the room; else in a row of its own after the others (add), a tag at each end of its cable (Arrange puts it in line). A row that
       grew (more fibers, more words) sets the rows under it on its sheet down by what it takes, with boxes moved by hand (hand) on to a sheet put in after it where that
       has no more room. null: nothing was placed by hand, and the rows no longer hold (points joined otherwise, a sheet or a gap outgrown): laid out again, as large as they were */
    const keepR2 = (kf, hand, own) => { /* (own: what comes after a row's last goes in a row of its own, for in that row it would push the others off the sheet) */
      const idOf = new Map(nodes.map(id => [String(id), id])), have = new Set(), U = (AREA.x1 - AREA.x0) / +kf.s, H = (AREA.y1 - AREA.y0) / +kf.s, leg = (P.detLeg || 0) / +kf.s, TP = 6 / +kf.s, num = v => typeof v === 'number' && isFinite(v), sum = (L, f) => L.reduce((a, c) => a + f(c), 0), f3 = v => +v.toFixed(3);
      let rows = kf.rows.filter(r => r && Array.isArray(r.ids) && Array.isArray(r.x) && r.x.length === r.ids.length && num(r.y)).map(r => { const k = r.ids.map((id, i) => ({ id: idOf.get(String(id)), x: +r.x[i] })).filter(q => q.id != null && num(q.x) && !have.has(q.id) && have.add(q.id)); return Object.assign({}, r, { ids: k.map(q => q.id), x: k.map(q => q.x), d: r.d < 0 ? -1 : 1, from: r.from != null ? idOf.get(String(r.from)) : null }); });
      const n0 = rows.length; rows = rows.filter(r => r.ids.length); let ok = rows.length === n0 && rows.length > 0;
      const LY = { v: 2, k: Math.max(1, Math.round(+kf.k) || 1), r: Math.max(1, Math.round(+kf.r) || 1), n: Math.max(1, Math.round(+kf.n) || 1), s: +kf.s, w: kf.w, m: kf.m, rows }, left2 = new Set(nodes.filter(id => !have.has(id))), det = new Set(rows.filter(r => r.kind === 'flag' && !r.cont).map(r => r.ids[0]));
      const onward = r => rows.find(q => q.from === r.ids[r.ids.length - 1] && (q.kind === 'turn' || q.cont)), X0 = r => ((r.p || 0) % LY.k) * U, endOf = (r, id, next, prev) => { const lw = lowOf(id, next, prev, det), cs = next == null ? [] : cabsOf(id, next); return next == null ? Math.max(half(id).sw, half(id).nw, lw.n ? lw.w : 0) + 0.5 : Math.max(half(id).nw + 0.5, half(id).sw + 1.5, lw.n ? lw.w + 1.2 : 0, ...cs.map(c => reach(id, c) + VG * (cs.length - 1))); };
      /* ([E80] what comes after a row's last point, in a row under it: how far right its cables go down, their words beside them, or between the rows where the point stands too near the edge) */
      const wrapOf = (a, cs, from) => { if (!W3 || !a || !cs.length) return null; const n0 = a.x[a.x.length - 1] + Math.max(half(from).sw + 1.5, ...cs.map(c => reach(from, c))), rest = cs.slice(1).reduce((q, c) => q + wR3(c), 0); for (const lev of [0, 1]) { const ex = Math.min(X0(a) + U - (lev ? 1.2 : 0.4 + wR3(cs[0])), n0 + 0.5 + rest); if (ex - rest >= n0 - 0.01) return { ex, lev }; } return null; };
      const wrapsTo = (r, id, dr) => { if (!W3 || !left2.size || r.kind === 'drop' || r.d < 0) return false; const to = new Set(dr.map(x => x.to)), b = [...to][0]; return to.size === 1 && left2.has(b) && !rows.some(q => q !== r && q.kind !== 'drop' && (q.p || 0) >= (r.p || 0) && q.y < r.y + 0.01) && !!wrapOf(r, cabsOf(b, id), id); };
      /* (new points in the rows) */
      const wayOf = (a, b) => { const Q = [[a]], seen = new Set([a]); while (Q.length) { const w = Q.shift(), v = w[w.length - 1]; for (const e of P.adj.get(v)) { if (e.o === b && w.length > 1) return w.slice(1); if (left2.has(e.o) && !seen.has(e.o)) { seen.add(e.o); Q.push(w.concat([e.o])); } } } return null; };
      const chainFrom = a => { const w = [a]; for (;;) { const L = P.adj.get(w[w.length - 1]).filter(e => left2.has(e.o) && w.indexOf(e.o) < 0).map(e => e.o); if (!L.length || L.some(o => o !== L[0])) break; w.push(L[0]); } return w.slice(1); };
      const steps = (L, prev) => L.slice(1).map((id, i) => apart(L[i], id, lowOf(L[i], id, i ? L[i - 1] : prev, det))), take = (r, i, L, xs) => { r.ids.splice(i, 0, ...L); r.x.splice(i, 0, ...xs.map(f3)); L.forEach(id => { have.add(id); left2.delete(id); }); };
      if (left2.size) rows.slice().forEach(r => {
        for (let i = 1; i < r.ids.length; i++) { const a = r.ids[i - 1], b = r.ids[i]; if (cabsOf(a, b).length) continue; const w = wayOf(a, b); if (!w) continue; const st = steps([a, ...w, b], i > 1 ? r.ids[i - 2] : r.from), gap = Math.abs(r.x[i] - r.x[i - 1]), need = sum(st, v => v); if (gap < need - 0.8) continue;
          let x = r.x[i - 1]; const e = (gap - need) / st.length; take(r, i, w, w.map((_, j) => (x += r.d * (st[j] + e)))); i += w.length; }
        if (r.kind === 'drop') return; const nx = onward(r), z = r.ids.length - 1, a = r.ids[z], nb = rows.filter(q => q.cont && q !== r).find(q => !cabsOf(q.from == null ? -1 : q.from, q.ids[0]).length && wayOf(a, q.ids[0])), w = nx || nb ? (nx && cabsOf(a, nx.ids[0]).length ? null : wayOf(a, (nx || nb).ids[0])) : own ? null : chainFrom(a); if (!w || !w.length) return;
        const nxt = nx || nb, st = steps([a, ...w], z ? r.ids[z - 1] : r.from), end = endOf(r, w[w.length - 1], nxt ? nxt.ids[0] : null, w.length > 1 ? w[w.length - 2] : a), lim = nxt && num(r.ex) ? Math.abs(r.ex - r.x[z]) : r.d > 0 ? X0(r) + U - 0.4 - r.x[z] : r.x[z] - X0(r) - 0.4; let q = st.length;
        if (nxt) { if (sum(st, v => v) + end > lim + 0.8) return; } else while (q && sum(st.slice(0, q), v => v) + endOf(r, w[q - 1], w[q] != null ? w[q] : null, q > 1 ? w[q - 2] : a) > lim) q--;
        if (!q) return; const e = nxt ? (lim - sum(st, v => v) - end) / (st.length + 1) : 0; let x = r.x[z]; take(r, z + 1, w.slice(0, q), w.slice(0, q).map((_, j) => (x += r.d * (st[j] + Math.max(0, e))))); if (nxt) nxt.from = r.ids[r.ids.length - 1]; });
      rows.forEach((r, i) => { if (r.cont && (r.from == null || !cabsOf(r.from, r.ids[0]).length)) { const a = rows.slice(0, i).filter(q => q.kind !== 'drop').pop(); if (a && cabsOf(a.ids[a.ids.length - 1], r.ids[0]).length) r.from = a.ids[a.ids.length - 1]; } if (r.kind ? r.from == null || !cabsOf(r.from, r.ids[0]).length : i > 0) ok = false; r.ids.forEach((id, j) => { if (j && !cabsOf(r.ids[j - 1], id).length) ok = false; }); });
      if (!rows.length || (!hand && !ok)) return null;
      /* (each point as it now is: what its row takes over and under its line; a gap too narrow now) */
      const dropsOf = new Set(rows.filter(r => r.kind === 'drop').map(r => r.from + '|' + r.ids[0])), needOf = r => { const xt = []; let u = 0, d = 0, dd = 0, bad = false; r.ids.forEach((id, i) => { const last = i === r.ids.length - 1, nx = last ? onward(r) : null, next = last ? (nx ? nx.ids[0] : null) : r.ids[i + 1], prev = i ? r.ids[i - 1] : r.from, low = lowOf(id, next, prev, det), o = onRow(id, next, prev, false, det); u = Math.max(u, o.up); dd = Math.max(dd, o.dn);
        /* (a point that grew under the room its row had: only in the way of what the next row has under it) */
        if (num(r.dn) && o.dn > r.dn + 0.05 && next != null && !(last && nx)) { const m = Math.max(half(id).nw, half(id).sw + 3, low.n ? low.w + 1.2 : 0, ...cabsOf(id, next).map(c => reach(id, c)), ...(prev != null ? cabsOf(id, prev).map(c => reach(id, c)) : [])); xt.push([r.x[i] - m, r.x[i] + m, o.dn]); d = Math.max(d, r.dn); } else d = Math.max(d, o.dn);
        const tg = low.L.filter(x => !dropsOf.has(id + '|' + x.to)), tw = tg.length ? half(id).sw + Math.max(...tg.map(x => twE(id, x.c) + nk(x.c))) + 4.2 + TAGW : 0, lw = low.dr.length > tg.length ? low : null; if (low.dr.some(x => tg.indexOf(x) < 0 && !dropsOf.has(id + '|' + x.to))) bad = true; /* (a tag with no room for its words beside it: they go over or under it) */
        if (!last) { const gap = Math.abs(r.x[i + 1] - r.x[i]); if (gap < apart(id, next, tg.length ? lw : low) - 0.8 || (tg.length && gap < tw + half(next).sw)) bad = true; else if (tg.length && gap < apart(id, next, low) - 0.8) { const x0 = r.x[i] + r.d * half(id).sw, x1 = r.x[i + 1] - r.d * half(next).sw; xt.push([Math.min(x0, x1), Math.max(x0, x1), o.dn + 6]); } } else if (nx && num(r.ex) && Math.abs(r.ex - r.x[i]) < Math.max(half(id).sw + 1.5, low.n ? low.w + 1.2 : 0, ...cabsOf(id, next).map(c => reach0(id, c) + VG * (cabsOf(id, next).length - 1)))) bad = true; else if (!nx && low.n && (r.d > 0 ? X0(r) + U - r.x[i] : r.x[i] - X0(r)) < (tg.length ? tw : low.w) && !wrapsTo(r, id, low.L.concat(low.dr))) bad = true;
        if (!i && r.from != null && num(r.vx) && Math.abs(r.vx - r.x[0]) < Math.max(half(id).sw + 1.5, ...cabsOf(id, r.from).map(c => reach0(id, c)))) bad = true; }); return { u, d, dd, bad, xt }; }, spanOf = r => { const xs = r.x.concat([r.vx, r.ex].filter(num)), m = Math.max(...r.ids.map(id => Math.max(half(id).nw, half(id).sw + 3))); return [Math.min(...xs) - m, Math.max(...xs) + m]; };
      const headOf = r => { const cs = r.from == null ? [] : cabsOf(r.from, r.ids[0]); return r.kind === 'wrap' ? (num(r.hd) ? r.hd : 2.4) : r.kind === 'turn' ? sum(cs, c => chOf(c) + 1.6) + 1.2 : r.kind === 'flag' ? sum(cs, c => tagHt(c, !r.cont)) + 1 : r.kind === 'drop' ? 1.2 : 0; }, tailOf = r => { const nx = onward(r); return nx && nx.kind === 'flag' ? sum(cabsOf(nx.from, nx.ids[0]), c => tagHt(c, true)) + 0.8 : 0; };
      const down = (r, by) => { r.y = f3(r.y - by); ['ty', 'wy', 'ey'].forEach(k => { if (num(r[k])) r[k] = f3(r[k] - by); }); };
      for (let p = 0, guard = 0; p < LY.r * LY.k && guard < 200; p++, guard++) {
        const L = rows.filter(r => (r.p || 0) === p).sort((a, b) => b.y - a.y), G = []; L.forEach(r => { const g = G[G.length - 1]; if (g && Math.abs(g.y - r.y) < 0.01) g.rows.push(r); else G.push({ y: r.y, rows: [r] }); }); if (!G.length) continue;
        G.forEach(g => { g.u = g.d = g.f = 0; g.rows.forEach(r => { const o = needOf(r); if (o.bad && !hand) ok = false; if (o.u > +r.up) { r.up = f3(o.u); if (num(r.ty)) r.ty = f3(r.y + o.u + 0.4); if (num(r.wy)) r.wy = f3(r.y + o.u + (r.kind === 'wrap' ? (num(r.wa) ? r.wa : 1.2) : 0.7)); } g.u = Math.max(g.u, o.u + headOf(r)); g.d = Math.max(g.d, o.d + tailOf(r)); g.f = Math.max(g.f, o.dd + tailOf(r)); /* (f: all of it, to the foot of the sheet) (words under a tag there: only in the way of what the next row has under them) */ const nx = G[G.indexOf(g) + 1]; o.xt.forEach(t => { if (nx && nx.rows.some(q => { const s = spanOf(q); return s[0] < t[1] && s[1] > t[0]; })) g.d = Math.max(g.d, t[2]); }); }); }); if (!ok && !hand) return null;
        const top = -Math.floor(p / LY.k) * H, foot = top - H + (p === (LY.r - 1) * LY.k ? leg : 0); let by = 0, cut = -1;
        if (hand && G.some(g => g.rows.some(r => r.ids.some(id => MV.has(id))))) continue; /* (nothing placed by hand moves, nor what stands beside it) */
        G.forEach((g, i) => { const lim = i ? G[i - 1].y - G[i - 1].d : top; by = 0; if (g.y + g.u > lim + 0.05) by = g.y + g.u - lim; if (by) G.slice(i).forEach(h => { h.y -= by; h.rows.forEach(r => down(r, by)); }); g.rows.forEach(r => { if (num(r.ey) && r.ey > g.y - g.d + tailOf(r)) r.ey = f3(g.y - g.d + tailOf(r) - 0.4); }); if (cut < 0 && g.y - Math.max(g.d, g.f) < foot - 0.6 && i && g.rows.every(r => r.kind !== 'drop')) cut = i; });
        const end = G[G.length - 1], low1 = Math.min(...G.map(g => g.y - Math.max(g.d, g.f))); if (low1 >= foot - 0.6) continue; if (left2.size && low1 >= top - H - 0.6) continue; /* (only the legend in the way: it goes to the sheet put in for the new ones) */ if (!hand) return null; if (cut < 0) { for (cut = G.length - 1; cut > 0 && G[cut].rows.some(r => r.kind === 'drop'); ) cut--; if (cut < 1) continue; }
        /* (by hand: what no longer fits on this sheet, on one put in after it; the sheets after that one further on, each as it was) */
        const mv = LY.k * H, rest = new Set(G.slice(cut).flatMap(g => g.rows)); rows.forEach(r => { if (Math.floor((r.p || 0) / LY.k) > Math.floor(p / LY.k)) { r.p += LY.k; down(r, H); } }); void mv; const g0 = G[cut], r0 = g0.rows[0], a = rows.find(r => r.ids[r.ids.length - 1] === r0.from); if (r0.kind === 'turn' || r0.kind === 'wrap') { r0.kind = 'flag'; r0.cont = 1; r0.vx = f3(Math.max(X0(r0) + 1.9, Math.min(X0(r0) + U - 1.9, r0.x[0] - r0.d * (Math.max(half(r0.ids[0]).nw + 1.4, half(r0.ids[0]).sw + 1.5, ...cabsOf(r0.ids[0], r0.from).map(c => reach(r0.ids[0], c))) + VG * (cabsOf(r0.ids[0], r0.from).length - 1))))); r0.ty = f3(r0.y + r0.up + 0.4); delete r0.wy; if (a) a.ey = f3(G[cut - 1].y - G[cut - 1].d - 0.4); }
        const by2 = r0.y + r0.up + headOf(r0) + TP - (top - H); rest.forEach(r => { r.p = p + LY.k; down(r, by2); }); LY.r++; LY.n = Math.max(LY.n, LY.r * LY.k);
      }
      if (left2.size) { /* (in rows of their own, under the last where there is room) */
        let p = LY.r * LY.k - 1; while (p > 0 && !rows.some(r => (r.p || 0) === p)) p--; let y = Math.min(...rows.filter(r => (r.p || 0) === p).map(r => { const o = needOf(r); return r.y - o.dd - tailOf(r); }));
        for (let guard = 0; left2.size && guard < 400; guard++) {
          let id0 = null, from = null; for (const id of left2) { const e = P.adj.get(id).find(z => have.has(z.o)); if (e) { id0 = id; from = e.o; break; } } if (id0 == null) break;
          const ids = [id0]; for (let v = id0; ;) { const e = P.adj.get(v).find(z => left2.has(z.o) && ids.indexOf(z.o) < 0); if (!e) break; ids.push(e.o); v = e.o; }
          /* ([E80] under the last row of the sheet, after that row's own last point: its cable comes back between the two) */
          const cs = cabsOf(id0, from), aw = W3 ? rows.find(r => r.kind !== 'drop' && r.d > 0 && (r.p || 0) === p && r.ids[r.ids.length - 1] === from && !onward(r) && !rows.some(q => q !== r && q.kind !== 'drop' && (q.p || 0) === p && q.y < r.y + 0.01)) : null;
          const wO = wrapOf(aw, cs, from), wrap = !!wO && !rows.some(q => q.from === from && q.kind === 'drop');
          if (!wrap) det.add(id0); const beg = W3 ? beg3(id0, from) + 0.6 + VG * (cs.length - 1) : Math.max(half(id0).nw + 1.4, ...cabsOf(id0, from).map(c => reach(id0, c))) + 1.9 + VG * (cabsOf(id0, from).length - 1), xs = [beg]; let j = 0;
          for (; j + 1 < ids.length; j++) { const x = xs[j] + apart(ids[j], ids[j + 1], lowOf(ids[j], ids[j + 1], j ? ids[j - 1] : from, det)); if (x + half(ids[j + 1]).nw + 0.5 > U) break; xs.push(x); } ids.length = xs.length;
          let up = 0, dn = 0; ids.forEach((id, i) => { const o = onRow(id, ids[i + 1] != null ? ids[i + 1] : null, i ? ids[i - 1] : from, false, det); up = Math.max(up, o.up); dn = Math.max(dn, o.dn); }); const hd = cabsOf(id0, from).reduce((a, c) => a + chOf(c) + 3.4, 1);
          if (wrap) { const z = wrap3(cs, aw.y - y, up, wO.lev), yW = y - z.gp - up; if (yW - dn >= -(Math.floor(p / LY.k) + 1) * H + leg + 1) { const x0 = X0(aw); aw.ex = f3(wO.ex); delete aw.ey; rows.push({ ids, d: 1, x: xs.map(x => f3(x0 + x)), y: f3(yW), p, from, kind: 'wrap', cont: 1, vx: f3(x0 + 0.6), wa: f3(z.wa), hd: f3(z.gp), ws: f3(z.ws), wy: f3(yW + up + z.wa), up: f3(up), dn: f3(dn) }); if (z.lev) rows[rows.length - 1].lev = 1; y = yW - dn; ids.forEach(id => { have.add(id); left2.delete(id); }); continue; } det.add(id0); }
          if (y - 1.4 - hd - up - dn < -(Math.floor(p / LY.k) + 1) * H + leg + 1) { p = LY.r * LY.k; LY.r++; LY.n = p + 1; y = -Math.floor(p / LY.k) * H - TP; }
          const x0 = (p % LY.k) * U, yR = y - 1.4 - hd - up; rows.push({ ids, d: 1, x: xs.map(x => f3(x0 + x)), y: f3(yR), p, from, kind: 'flag', vx: f3(x0 + 1.9), ty: f3(yR + up + 0.4), up: f3(up), dn: f3(dn), add: 1 }); y = yR - dn; ids.forEach(id => { have.add(id); left2.delete(id); });
        }
        if (!hand && rows.some(r => needOf(r).bad)) return null;
      }
      return LY;
    };
    /* where everything of the drawing goes, from its rows LY (each point's place, side by side with its cables' ends: mv, the boxes moved by hand) */
    const cl2 = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v));
    const planR2 = (LY, mv) => {
      const at2 = new Map(), rowOf = new Map(), cab = new Map(), ends = new Map(), det = new Set(); LY.rows.forEach(r => { r.ids.forEach((id, i) => rowOf.set(id, { r, i })); if (r.kind === 'flag' && !r.cont) det.add(r.ids[0]); });
      const X = id => { const o = rowOf.get(id); return o.r.x[o.i] + (mv && mv.has(id) ? mv.get(id)[0] : 0); }, moved = id => !!(mv && mv.has(id));
      nodes.forEach(id => { const o = rowOf.get(id); if (!o) return; const r = o.r, f = r.d > 0 ? 'R' : 'L', b = r.d > 0 ? 'L' : 'R', nxR = o.i === r.ids.length - 1 ? LY.rows.find(q2 => q2.from === id && (q2.kind === 'turn' || q2.cont)) : null, next = r.ids[o.i + 1] != null ? r.ids[o.i + 1] : nxR ? nxR.ids[0] : null, prev = o.i ? r.ids[o.i - 1] : r.from != null ? r.from : null;
        const sd = { L: { mid: [], low: [] }, R: { mid: [], low: [] } }, kindN = nxR ? nxR.kind : 'row', kindP = o.i ? 'row' : r.kind, flip = q2 => (moved(id) || moved(q2)) && (X(q2) - X(id)) * (q2 === next ? r.d : -r.d) < 0;
        const fC = cabsOf(id, next), bC = cabsOf(id, prev); sd[kindN === 'row' && next != null && flip(next) ? b : f].mid.push(...fC); const rev = kindP !== 'row' && kindP !== 'wrap' && !(kindP === 'drop' && rowOf.get(prev) && rowOf.get(prev).r.d === r.d); /* (down a turn, or back under its point: the other way round, so none crosses another) */ sd[kindP === 'row' && prev != null && flip(prev) ? f : b].mid.push(...(rev ? bC.slice().reverse() : bC));
        const low = lowOf(id, next, prev, det), drops = new Set(LY.rows.filter(q2 => q2.kind === 'drop' && q2.from === id).map(q2 => q2.ids[0])); low.L.forEach(x => { x.flag = !drops.has(x.to); x.h = x.flag ? Math.max(bwOf(x.c) / 2, tagLH(x.c)) : bwOf(x.c) / 2; }); sd[f].low.push(...low.L.filter(x => x.flag), ...low.L.filter(x => !x.flag));
        const Y = new Map(); ['L', 'R'].forEach(s2 => { sideY(sd[s2].mid, sd[s2].low, Y); sd[s2].mid.forEach(c => ends.set(K(id, c), s2)); sd[s2].low.forEach(x => ends.set(K(id, x.c), s2)); }); const S = symOf(id, Y), nr = onRow(id, next, prev, rev, det), m = mv && mv.get(id) || [0, 0];
        at2.set(id, { x: X(id), y: r.y + m[1], Y, S, nb: S.top + (nr.nb - nr.S.top), r, i: o.i, f, low, m }); });
      /* (its words down on its symbol where the cables' beside it do not reach them) */
      at2.forEach((q, id) => { const h = half(id); if (q.nb <= q.S.top + h.ng + 0.01) return; const meets = j => { const o = q.r.ids[j]; if (o == null) return false; const z = at2.get(o), l = z.x < q.x ? o : id, u = l === id ? o : id, a = at2.get(l), b = at2.get(u); return cabsOf(id, o).some(c => { const x0 = a.x + half(l).sw, x1 = b.x - half(u).sw, m = cl2((x0 + twE(l, c) + x1 - twE(u, c)) / 2, x0 + 1.1 + cwOf(c) / 2, x1 - 1.1 - cwOf(c) / 2); return m - cwOf(c) / 2 < q.x + h.nw + 1 && m + cwOf(c) / 2 > q.x - h.nw - 1; }); };
        if (!meets(q.i - 1) && !meets(q.i + 1)) q.nb = q.S.top + h.ng; });
      P.cables.forEach(c => { const A = at2.get(c.from), B = at2.get(c.to); if (!A || !B) return; const oa = rowOf.get(c.from), ob = rowOf.get(c.to), mv2 = moved(c.from) || moved(c.to);
        if (oa.r === ob.r && Math.abs(oa.i - ob.i) === 1) { cab.set(c, { kind: 'row', a: A.x <= B.x ? c.from : c.to, b: A.x <= B.x ? c.to : c.from, moved: mv2 }); return; }
        const j = ob.r.from === c.from && !ob.i ? [c.from, c.to, ob.r] : oa.r.from === c.to && !oa.i ? [c.to, c.from, oa.r] : null, i = j ? cabsOf(j[0], j[1]).indexOf(c) : 0;
        if (j && j[2].kind === 'wrap') { const cs = cabsOf(j[0], j[1]), a = at2.get(j[0]).r, x0 = typeof a.ex === 'number' ? a.ex : at2.get(j[0]).x + reach(j[0], c); cab.set(c, { kind: 'wrap', a: j[0], b: j[1], row: j[2], i, n: cs.length, ex: x0 - cs.slice(1, i + 1).reduce((q, z) => q + wR3(z), 0), vx: j[2].vx + (cs.length - 1 - i) * VG, wy: j[2].wy + i * (j[2].ws || 1.6), lev: !!j[2].lev, moved: mv2 }); return; }
        if (j && j[2].kind !== 'flag') { const sg = ends.get(K(j[0], c)) === 'R' ? 1 : -1; cab.set(c, { kind: j[2].kind, a: j[0], b: j[1], row: j[2], vx: j[2].vx - sg * i * (j[2].kind === 'turn' ? VG : DG), i, moved: mv2 }); return; }
        if (j) { const sB = ends.get(K(j[1], c)) === 'R' ? 1 : -1, n = cabsOf(j[0], j[1]).length; cab.set(c, { kind: 'flag', a: j[0], b: j[1], row: j[2], cont: !!j[2].cont, head: { x: j[2].vx - sB * i * VG + at2.get(j[1]).m[0], y: j[2].ty, i, n }, tail: j[2].cont ? { x: at2.get(j[0]).r.ex - (ends.get(K(j[0], c)) === 'R' ? 1 : -1) * i * VG + at2.get(j[0]).m[0], y: at2.get(j[0]).r.ey, i, n } : null }); return; }
        cab.set(c, { kind: 'flag', a: c.from, b: c.to }); });
      return { at: at2, cab, ends, det, w: LY.w, m: LY.m };
    };
    const drawAll = (DX, LEAF, SG, free, mv, cmv, FD) => { /* (FD: [E75] the rows, { k: sheets wide, s: the scale, cut: the points that start a row }) */
      if (CP) { LEAF = 9 + (LEAF - 18) / 2; SG = SG + Math.max(0, ...P.cables.map(cabH)) - 3.15; }
      const G = new Gfx(), labels = [], PN = [], keepB = []; GR = Math.ceil(SG / GAP);
      const xOf = id => isEnd(id) && id !== root && !kids.get(id).length ? Dmax * DX : depth.get(id) * DX;
      const pos = new Map(); let yc = 0;
      const place = id => {
        const ks = kids.get(id);
        if (!ks.length) { const h = isEnd(id) ? boxH(id) : 20, y = yc - h / 2; yc -= h + LEAF; pos.set(id, { x: xOf(id), y }); return y; }
        const ys = ks.map(k => place(k.id)), y = (Math.max(...ys) + Math.min(...ys)) / 2; pos.set(id, { x: xOf(id), y }); return y;
      };
      const R = FD && FD.LY ? planR2(FD.LY, mv) : null; /* [E76] */
      if (!R) place(root); else R.at.forEach((q2, id) => pos.set(id, { x: isEnd(id) ? q2.x - bwx(id) / 2 : q2.x, y: q2.y + q2.S.y }));
      /* [E75] a point alone after another one level with it: its cable leaves the one and reaches the other at the same height, so it runs straight (lvl: how
         far a cable's middle is from its point's, as the slots on a box and the stacks beside a closure put it, below) */
      const lvl = (id, c) => { const inn = parC(id) === c, S2 = inn ? [c] : kids.get(id).map(x => x.c), gs = groups(id), L = isEnd(id) && !nbx(id) ? (parC(id) ? [parC(id)] : []).concat(kids.get(id).map(x => x.c)) : S2;
        if (isEnd(id)) { let r = 0; for (const x of L) { const g = gs.find(z => z.c === x) || { c: x, rows: [] }, n = slot(id, g); if (x === c) return boxH(id) / 2 - 4 - (r + (n - 1) / 2) * GAP; r += n + GR; } return 0; }
        let y = (L.reduce((a, x) => a + bw(x), 0) + SG * Math.max(0, L.length - 1)) / 2; for (const x of L) { if (x === c) return y - bw(x) / 2; y -= bw(x) + SG; } return 0; };
      const own2 = id => P.adj.get(id).every(e => treeC.has(e.c)), flat = (a, b, c) => Math.abs(pos.get(a).y + lvl(a, c) - pos.get(b).y - lvl(b, c)) < 0.01;
      const shiftY = (id, d) => { pos.get(id).y += d; kids.get(id).forEach(x => shiftY(x.id, d)); };
      /* [E75] the drawing in rows, each read from left to right as the first: FD.k sheets wide at the scale FD.s (mm on paper for a mm here). A point that would
         pass the right end of its row starts the next row at the left (FD.cut: those that did when the drawing was kept, else found here); the cable to it
         goes on from the row above, down at that row's end, back to the left between the two rows and down to it, whole (its words on that stretch).
         A row never lies over the edge between two sheets, nor a point over the edge between two beside each other. FD.ext: how far each point and its
         words reach above and below it (rowExt). FO: what came of it: { rows, pages, via: child → the level its cable goes back at, stub } */
      const FO = { rows: [], pages: 1, via: new Map(), stub: new Map(), lab: new Map(), pos }, PADX = 1.5;
      const tE = new Map(), tightE = (id, c) => { const k = K(id, c); if (!tE.has(k)) tE.set(k, nbx(id) && (() => { const pt = passThrough(P, id).some(pr => pr.fibers.length && (pr.A === c || pr.B === c)); return lines(c).every(ln => ln.rest == null || pt || termHere(ln, id)); })()); return tE.get(k); };
      const capped = (id, c) => { const pt = passThrough(P, id).some(pr => pr.fibers.length && (pr.A === c || pr.B === c)); return lines(c).some(ln => ln.rest != null && !pt && !termHere(ln, id)); }; /* (its fibers used nowhere here end in a cap 3 mm from their box, their words after it) */
      /* (on its way back a cable's fibers run closer together the more there are, 5 mm for all of them, never nearer than 0.35 mm: no words stand between them there) */
      const backG = c => Math.min(GAP, Math.max(0.35, 5 / Math.max(1, lines(c).length - 1))), backW = c => (lines(c).length - 1) * backG(c);
      const layRows = (F, ordr, k, need, tw, wOf) => {
        const U = (AREA.x1 - AREA.x0) / F.s, H = (AREA.y1 - AREA.y0) / F.s, W0 = F.k * U - PADX - 1.5, cut = F.cut ? new Set(F.cut) : null, CUT = new Set(); let far = 0;
        const nmC = new Map(), nmW = id => { if (!nmC.has(id)) nmC.set(id, Math.max(0, ...nameOf(id, P.byId.get(id)).map(t => textW(typeof t === 'string' ? t : t.s, 1.25, typeof t !== 'string')))); return nmC.get(id); };
        const nm = id => isEnd(id) ? Math.max(bwx(id), ...nameOf(id, P.byId.get(id)).map(t => textW(typeof t === 'string' ? t : t.s, 1.25, typeof t !== 'string'))) + 0.6 : Math.max(16, nmW(id) / 2 + 0.8), lf = id => isEnd(id) ? 1 : nm(id); /* (how far its box or its words reach right and left of it) */
        const out = id => { const ks = kids.get(id); if (!ks.length) return 0; if (ks.length === 1 && tightE(id, ks[0].c)) return bwx(id) + Math.max(8, tw(id, ks[0].c) + 2) + wOf(ks[0].c) + 1; const so = isEnd(id) ? bwx(id) + 7 : XE; return so + (isEnd(id) ? Math.max(9, 4.8 + Math.max(...ks.map(x => tw(id, x.c)))) : Math.max(9, RX + 1 - XE + 2.4 + Math.max(...ks.map(x => tw(id, x.c))))) + ks.reduce((a, x) => a + wOf(x.c) + 5, 0) - 4; };
        const start = (id, c) => { const st = tightE(id, c) ? Math.max(1, tw(id, c) - 5.5) : isEnd(id) ? Math.max(3, tw(id, c) - 4.5) : RX + 2.6 - XE + tw(id, c); FO.stub.set(id, st); return (isEnd(id) ? 7 : XE) + st + wOf(c) + 0.6; };
        ordr.forEach(id => { const pr = par.get(id), q2 = pos.get(id); if (!pr) { q2.x = 0; return; }
          let x = pos.get(pr.u).x + k * need(pr.u, id, pr.c);
          const edge = x1 => { if (F.k > 1) for (let j = 1; j < F.k; j++) { const E = j * U - PADX; if (x1 - lf(id) < E && x1 + nm(id) > E) return E + lf(id) + 0.6; } return x1; };
          x = edge(x);
          if (cut ? cut.has(id) : x + Math.max(nm(id), out(id)) > W0) { CUT.add(id); shiftY(id, -1e4 * ++far); x = edge(start(id, pr.c)); }
          q2.x = x; });
        /* the rows one under the other: a row's cuts from the nearest on, each with its own rows after it */
        const inR = r => { const L = [r], O = []; for (let i = 0; i < L.length; i++) kids.get(L[i]).forEach(x => (CUT.has(x.id) ? O : L).push(x.id)); O.sort((a, b) => pos.get(par.get(a).u).x - pos.get(par.get(b).u).x); return { L, O }; };
        const all = []; const walk = r => { const o = inR(r); all.push({ r, L: o.L }); o.O.forEach(walk); }; walk(root);
        const X2 = F.ext || new Map(), exOf = (id, i, first) => { const e = X2.get(id), d = i ? -boxH(id) / 2 - 12 : boxH(id) / 2 + 20; return !e ? d : first || e[i + 2] == null ? e[i] : i ? Math.min(e[1], e[3]) : Math.max(e[0], e[2]); };
        let Y = 0, page = 0, nOn = 0, upF = 0, upL = 0, upG = null; const leg = (F.leg || 0) / F.s, TP = 6.5 / F.s, to = []; /* (Y: the foot of what is above; page: the sheet down) */
        all.forEach((w, i) => { const ry = pos.get(w.r).y, tp = Math.max(...w.L.map(id => pos.get(id).y - ry + exOf(id, 0, id === w.r))), bt = Math.min(...w.L.map(id => pos.get(id).y - ry + exOf(id, 1, id === w.r))), c = i ? parC(w.r) : null, half = c ? wOf(c) / 2 + 1 : 0, gp = c && upG ? upG.filter(g => g[1] - g[0] > cabW(c) + 1).pop() : null, lf2 = c ? Math.max(2, cabH(c) + 3.6 - (gp ? upL - upF : 0)) : 0; /* (lf2: from the foot of the row above to the run back; its words stand over it between two boxes, under their cable: upF, upL, the feet of that row's boxes and of its cables) */
          const lf3 = c ? cabH(c) + 3.6 : 0, unit = c ? lf2 + 2 * half + 1.8 + tp - bt : TP + tp - bt, lay2 = (y0, top) => { const via = c ? y0 - (top ? lf3 : lf2) - half : null, y = c ? via - half - 1.8 - tp : y0 - TP - tp; /* (TP: clear of the sheet's name on the canvas) */ return { via, y, foot: y + bt }; };
          let o = lay2(Y); if (i && nOn && o.foot < -(page + 1) * H + 1 && unit - lf2 + lf3 < H - TP) { page++; nOn = 0; o = lay2(-page * H - TP + 2, true); } while (o.foot < -(page + 1) * H + 1e-6) page++;
          if (c && gp && nOn) FO.lab.set(w.r, (gp[0] + gp[1]) / 2);
          Object.assign(w, o, { page, unit, tp, bt, c }); nOn++; Y = o.foot; upF = o.foot; upL = Math.min(...w.L.map(id => { const e = X2.get(id); return pos.get(id).y - ry + (e && id !== w.r ? e[3] : -6); })) + o.y; to.push(w);
          /* (upG: the gaps between its points, one after another) */
          upG = w.L.every((id, j) => !j || par.get(id).u === w.L[j - 1]) ? w.L.slice(1).map((id, j) => { const u = w.L[j]; return [pos.get(u).x + (isEnd(u) ? bwx(u) : RX), pos.get(id).x - (isEnd(id) ? 0 : RX)]; }) : null; });
        /* (the last sheet's foot is the legend's) */
        const z = to[to.length - 1]; if (z.foot < -(page + 1) * H + leg) { page++; if (to.length > 1 && to[to.length - 2].page === z.page && z.unit + 6 < H - leg - TP) { const y0 = -page * H - TP + 2, via = z.c ? y0 - cabH(z.c) - 3.6 - wOf(z.c) / 2 - 1 : null, y = via != null ? via - wOf(z.c) / 2 - 2.8 - z.tp : z.y; Object.assign(z, { via, y, foot: y + z.bt, page }); } }
        to.forEach(w => { const d = w.y - pos.get(w.r).y; w.L.forEach(id => { pos.get(id).y += d; }); if (w.via != null) FO.via.set(w.r, w.via); });
        FO.pages = page + 1; FO.rowL = to.map(w => w.L.map(String)); FO.cut = [...CUT];
      };
      if (ROWS && !R) { const Q = [root]; while (Q.length) { const u = Q.shift(), ks = kids.get(u); if (ks.length === 1 && own2(u) && own2(ks[0].id)) shiftY(ks[0].id, pos.get(u).y + lvl(u, ks[0].c) - pos.get(ks[0].id).y - lvl(ks[0].id, ks[0].c)); ks.forEach(x => Q.push(x.id)); } }
      /* [E22] each point after its parent by what the stretch between them needs: the bundle's turn after the words at its start, the cable's
         label, the words and the cable's mark at its end (DX / 96: wider when words still meet) */
      if (CP && !R) {
        const k = DX / 96, ordr = [root], lt0 = ln => ln.rest != null ? fmtRanges(ln.f, 'F') : 'F' + ln.f;
        const ncE = (X, c) => { if (!par.get(X) || par.get(X).c !== c || !P.m.noLeaders) return 0; /* (the not-cut words: on the side the cable arrives) */ const th = (P.thru.get(X) || []).filter(sp => sp.a.c === c || sp.b.c === c), ps = passThrough(P, X).filter(pr => pr.A === c || pr.B === c), sq = th.some(sp => sp.str) || ps.some(pr => pr.str); return th.length || ps.length ? 0.6 + textW((restTxt(c) || fmtRanges(W.get(c), 'F')) + (sq ? ' STRAIGHT SPLICED' : ' NOT CUT'), FH) : 0; };
        const tw = (X, c) => Math.max(0, ...lines(c).map(ln => textW(isEnd(X) && ln.rest != null && ln.at && ln.at.has(X) ? fmtRanges(ln.f, 'F') + ' NOT CUT' : lt0(ln), FH))) + ncE(X, c);
        const need = (a, b, c) => {
          const w = bw(c), so = isEnd(a) ? bwx(a) + 7 : XE, eo = isEnd(b) ? 7 : XE;
          /* (the cables leaving a before this one on its side: up, the higher first; down, the lower first; one nearly level counts on both) */
          const dy = x => pos.get(x.id).y - pos.get(a).y, upC = dy({ id: b }) > -3, dnC = dy({ id: b }) < 3, yb = pos.get(b).y;
          const others = kids.get(a).filter(x => x.c !== c && ((upC && dy(x) > -3 && pos.get(x.id).y >= yb) || (dnC && dy(x) < 3 && pos.get(x.id).y <= yb))).reduce((s2, x) => s2 + bw(x.c) + 5, 0);
          const straight = ROWS ? kids.get(a).length === 1 && flat(a, b, c) : !isEnd(a) && !isEnd(b) && kids.get(a).length === 1 && Math.abs(pos.get(a).y - pos.get(b).y) < 0.01, twA = tw(a, c), twB = tw(b, c);
          /* (from where its fibers start: the words at its start, the turn, the label over it, the words and the cable's mark at its end) */
          const aEnd = isEnd(a) ? Math.max(0, twA - 6.5) + 1 : RX + 1 - XE + twA + 1, turn = (isEnd(a) ? Math.max(9, 4.8 + twA) : Math.max(9, RX + 1 - XE + 2.4 + twA)) + others;
          /* ([E75] straight from a box or on to one whose fibers all go on or end there: no room for capped ends, the words of the fibers right at the box, the
             cable's words anywhere between the two) */
          if (straight && ROWS) { const ta = tightE(a, c), tb = tightE(b, c);
            return Math.max((ta ? bwx(a) + twA + 1 : so + (isEnd(a) ? Math.max(3, twA - 6.5, capped(a, c) ? 4 + twA : 0) : aEnd)) + 5.4 + (tb ? twB + 1 : (isEnd(b) ? Math.max(3, twB - 6.5, capped(b, c) ? 4 + twB : 0) : RX + 0.6 - XE + twB) + eo), (ta ? bwx(a) + 1.5 : so + (isEnd(a) ? 4 : RX + 2 - XE)) + cabW(c) + (tb ? 1.5 : isEnd(b) ? 1.5 : RX + 1), so + 1.5 + eo); }
          const lab0 = straight ? (isEnd(a) ? 4 : RX + 2 - XE) : turn + w + 2, from = straight ? aEnd : turn + w + 1, bZone = isEnd(b) ? Math.max(9, twB - 6.5 + 5) : RX + 0.6 - XE + twB + 8;
          return so + Math.max(lab0 + cabW(c) + 4, from + bZone, 14) + eo;
        };
        for (let i = 0; i < ordr.length; i++) kids.get(ordr[i]).forEach(ch => ordr.push(ch.id));
        if (ROWS && FD) layRows(FD, ordr, k, need, tw, backW);
        else ordr.forEach(id => { const pr = par.get(id); pos.get(id).x = pr ? pos.get(pr.u).x + k * need(pr.u, id, pr.c) : 0; });
      }
      if (FD && FD.dry) return FO;
      if (mv && !R) mv.forEach((d, id) => { const q2 = pos.get(id); if (q2) { q2.x += d[0]; q2.y += d[1]; } }); /* [E46] */
      const dirs = P.cables.filter(c => pos.has(c.from) && pos.has(c.to)).map(c => {
        if (R) { const k = R.cab.get(c); return R.ends.get(K(k.a, c)) === 'L' && R.ends.get(K(k.b, c)) === 'R' ? { c, a: k.b, b: k.a } : { c, a: k.a, b: k.b }; }
        if (treeC.has(c)) { const ch = par.get(c.to) && par.get(c.to).c === c ? c.to : c.from, pu = par.get(ch).u; if (FO.via.has(ch)) return { c, a: pu, b: ch }; return mv && pos.get(ch).x < pos.get(pu).x - 1e-6 ? { c, a: ch, b: pu } : { c, a: pu, b: ch }; } /* ([E46] moved to the other side of it: from that side) */
        const xa = pos.get(c.from).x, xb = pos.get(c.to).x; return xa <= xb ? { c, a: c.from, b: c.to } : { c, a: c.to, b: c.from };
      });
      const sideR2 = (id, sd) => P.cables.filter(c => R.ends.get(K(id, c)) === sd).sort((m, n) => R.at.get(id).Y.get(n) - R.at.get(id).Y.get(m) || m.k - n.k).map(c => { const o = c.from === id ? c.to : c.from; return sd === 'R' ? { c, a: id, b: o } : { c, a: o, b: id }; });
      const outOf = id => R ? sideR2(id, 'R') : dirs.filter(d => d.a === id).sort((m, n) => pos.get(n.b).y - pos.get(m.b).y || m.c.k - n.c.k);
      const inTo = id => R ? sideR2(id, 'L') : dirs.filter(d => d.b === id).sort((m, n) => pos.get(n.a).y - pos.get(m.a).y || m.c.k - n.c.k);
      /* pieces of one existing cable meeting at a closure, both with spare fibers drawn: those pass straight through */
      const pass = new Map();
      nodes.forEach(id => passThrough(P, id).forEach(pr => { if (!pr.fibers.length || pr.A.size <= W.get(pr.A).length || pr.B.size <= W.get(pr.B).length) return; pass.set(K(id, pr.A), pr); pass.set(K(id, pr.B), pr); }));
      /* where each cable leaves or reaches a point: a stack beside a closure, its own rows on an end's box */
      const at = new Map(), rowsAt = new Map(), boxes = new Map(), slotAt = new Map();
      if (R) R.at.forEach((q2, id) => { const S = q2.S; q2.Y.forEach((y, c) => at.set(K(id, c), { y: q2.y + y, side: R.ends.get(K(id, c)) }));
        if (!isEnd(id)) { boxes.set(id, { ry: S.ry }); return; }
        const gs = groups(id); boxes.set(id, { x0: pos.get(id).x, top: q2.y + S.top, h: S.top - S.bot }); q2.Y.forEach((y, c) => slotAt.set(K(id, c), { y0: q2.y + y + bw(c) / 2, g: gs.find(x => x.c === c) || { c, rows: [] } }));
        rowsAt.set(id, extra(id).map((t, i) => ({ y: q2.y + S.lo - (i + 1) * GAP, t }))); });
      else nodes.forEach(id => {
        const p = pos.get(id), O = outOf(id), I = inTo(id);
        if (isEnd(id)) {
          const gs = groups(id), order = I.map(d => d.c).concat(O.map(d => d.c)), SS = nbx(id), gOf = c => gs.find(x => x.c === c) || { c, rows: [] };
          const h = SS ? Math.max(9, (Math.max(sumR(id, I.map(d => gOf(d.c))), sumR(id, O.map(d => gOf(d.c)))) + extra(id).length) * GAP + 5.4) : boxH(id), top = p.y + h / 2, x0 = p.x; let r = 0, rI = 0;
          boxes.set(id, { x0, top, h }); const rows = [];
          order.forEach((c, gi) => {
            const g = gOf(c); if (SS && gi === I.length) { rI = r; r = 0; } else if (gi) r += GR; const r0 = r, n = slot(id, g); /* ([E75] a NAP box: its right side's rows from its top again) */
            slotAt.set(K(id, c), { y0: top - 4 - r0 * GAP, g }); /* (its rows follow its lanes: placed once the lanes are in order, below) */
            at.set(K(id, c), { y: top - 4 - (r0 + (n - 1) / 2) * GAP, side: I.some(d => d.c === c) ? 'L' : 'R' }); r = r0 + n;
          });
          r = Math.max(r, rI); extra(id).forEach(t => { rows.push({ y: top - 4 - r * GAP, t }); r++; });
          rowsAt.set(id, rows);
        } else {
          /* (SG, 6 mm at first, between two bundles: room for a cable's two-line label) */
          const stack = (L, side) => { const H = L.reduce((a, d) => a + bw(d.c), 0) + SG * Math.max(0, L.length - 1); let y = p.y + H / 2; L.forEach(d => { const w = bw(d.c); at.set(K(id, d.c), { y: y - w / 2, side }); y -= w + SG; }); return H; };
          /* (tall enough that the bundles at the top and the foot of a tall stack, and their fiber numbers, stay inside the ellipse) */
          const h = Math.max(stack(I, 'L'), stack(O, 'R')); boxes.set(id, { ry: CP ? Math.max(h / 2 + 6, h / 2 / 0.7 + 1) : Math.max(h / 2 + 7, h / 2 / 0.8 + 1) });
        }
      });
      /* [E7] (demo 3, the owner: fewer crossings on the detailed drawing) each cable's lanes in an order of its own, kept end to end: a fiber
         spliced at a closure on the side of its bundle toward the fiber it meets (toward it across the closure; mirrored where both cables are
         on the same side, so their splices nest); the fibers passing uncut toward the piece they go on in; the others keep their place. A few
         rounds, each cable sorted by where its lanes' partners are. At an ODF or a dummy NAP the rows follow the lanes. model.noLanes: demo 2's
         order (working fibers by number, then the rest) */
      const fixed = c => !P.m.noLanes && !P.m.noPortOrder && fduC.indexOf(c) >= 0 && !(free && free.has(c));
      const ORD = new Map(P.cables.map(c => [c, fixed(c) ? portOrd(c) : lines(c)])), dirOf = new Map(dirs.map(d => [d.c, d]));
      const lkey = ln => ln.rest != null ? 'r' + ln.rest : 'f' + ln.f, laneOf = (c, k) => (ORD.get(c) || []).find(ln => lkey(ln) === k);
      const yAt = (X, c, ln) => { const a = at.get(K(X, c)), L = ORD.get(c); return a ? a.y + ((L.length - 1) / 2 - L.indexOf(ln)) * GAP : null; };
      const sideAt = (X, c) => { if (R) return R.ends.get(K(X, c)) || null; const d = dirOf.get(c); return d ? (d.b === X ? 'L' : 'R') : null; };
      const PT = new Map(P.cables.map(c => [c, new Map()]));
      const addP = (c, k, X, c2, k2) => { if (!dirOf.has(c) || !dirOf.has(c2) || !at.has(K(X, c)) || !at.has(K(X, c2))) return; const m = PT.get(c); if (!m.has(k)) m.set(k, []); m.get(k).push({ X, c2, k2 }); };
      const nRest = c => RL.get(c).length;
      nodes.forEach(X => {
        if (isEnd(X) && typ(X) !== 'dnap') return;
        (P.nodeSp.get(X) || []).concat(P.thru.get(X) || [], fdAt(P, X)).forEach(sp => sp.a.f.forEach((fa, i) => { const fb = sp.b.f[i]; addP(sp.a.c, 'f' + fa, X, sp.b.c, 'f' + fb); addP(sp.b.c, 'f' + fb, X, sp.a.c, 'f' + fa); }));
        const seen = new Set();
        /* (the fibers passing uncut: the rest of each piece as one block, toward the other piece's rest, in its own order) */
        P.adj.get(X).forEach(e => { const pr = pass.get(K(X, e.c)); if (!pr || seen.has(pr)) return; seen.add(pr);
          passPairs(pr).forEach(([a, b, gen]) => { if (termHere(a, X) || termHere(b, X)) return; addP(pr.A, lkey(a), X, pr.B, gen ? '*' : lkey(b)); addP(pr.B, lkey(b), X, pr.A, gen ? '*' : lkey(a)); }); });
      });
      if (!P.m.noLanes) for (let round = 0; round < 10; round++) {
        let moved = false;
        P.cables.forEach(c => {
          const L = ORD.get(c), N = L.length; if (N < 2 || !dirOf.has(c) || fixed(c)) return;
          const sc = L.map((ln, j) => {
            const ps = PT.get(c).get(lkey(ln)) || [], own = ((N - 1) / 2 - j) * GAP; let sum = 0, n = 0;
            ps.forEach(q => { const L2 = q.k2 === '*' ? ORD.get(q.c2).filter(x => x.rest != null) : [laneOf(q.c2, q.k2)].filter(Boolean); if (!L2.length) return;
              const py = L2.reduce((a, x) => a + yAt(q.X, q.c2, x), 0) / L2.length, co = at.get(K(q.X, c)).y, cp = at.get(K(q.X, q.c2)).y;
              /* (across the closure: toward the partner's height; on the same side: at the end of the bundle toward the partner's, mirrored so the
                 two cables' splices nest, and kept clear of the lines that cross the closure) */
              sum += sideAt(q.X, c) === sideAt(q.X, q.c2) ? (cp > co ? 1000 : -1000) + (cp - py) : py - co; n++; });
            return { ln, j, s: n ? sum / n : own };
          });
          sc.sort((a, b) => b.s - a.s || a.j - b.j);
          if (sc.some((x, j) => x.j !== j)) { moved = true; ORD.set(c, sc.map(x => x.ln)); }
        });
        if (!moved) break;
      }
      /* ([E20] demo 6) then each cable's order against its partners' across a closure: the current one, or one that copies a partner's, whichever
         makes fewer pairs of its lines swap places there (the rest of a cable is one line between closures now, so the heights alone can settle
         halfway between two neighbours) */
      if (!P.m.noLanes && !P.m.noLaneLabels) {
        /* ((beta 7.70) a cable's partners do not move while its own orders are tried: how often each pair of its lanes swaps is worked out once (invOf), kept
           until a partner's order changes (invC), then each order is a sum. The same orders as before, found some fifty times sooner: a 10 km loop's drawing
           took minutes) */
        const invC = new Map(), pcOf = new Map(P.cables.map(c => [c, [...new Set([...PT.get(c).values()].flat().map(q => q.c2))]]));
        const invOf = c => { const h = invC.get(c), pc = pcOf.get(c); if (h && pc.every((x, i) => ORD.get(x) === h.refs[i])) return h.f; const f = invMk(c); invC.set(c, { f, refs: pc.map(x => ORD.get(x)) }); return f; };
        const invNow = c => { const f = invOf(c), h = invC.get(c), L = ORD.get(c); if (h.L !== L) { h.v = f(L); h.L = L; } return h.v; };
        const invMk = c => {
          const L0 = ORD.get(c), n = L0.length; let own = false;
          const ps = L0.map(ln => (PT.get(c).get(lkey(ln)) || []).filter(q => { if (q.k2 === '*' || sideAt(q.X, c) === sideAt(q.X, q.c2)) return false; if (q.c2 === c) own = true; return true; }).map(q => ({ X: q.X, y: yAt(q.X, q.c2, laneOf(q.c2, q.k2)) })).filter(q => q.y != null));
          if (own) return L => inv(c, L); /* (spliced on to itself: as before) */
          const ix = new Map(L0.map((ln, i) => [ln, i])), W2 = new Int32Array(n * n); let any = false;
          for (let i = 0; i < n; i++) if (ps[i].length) for (let j = 0; j < n; j++) if (j !== i && ps[j].length) { let k = 0; for (const qa of ps[i]) for (const qb of ps[j]) if (qa.X === qb.X && qa.y < qb.y - 1e-6) k++; if (k) { W2[i * n + j] = k; any = true; } }
          return L => { if (!any) return 0; const I = L.map(ln => ix.get(ln)); let s = 0; for (let i = 0; i < I.length; i++) { const r = I[i] * n; for (let j = i + 1; j < I.length; j++) s += W2[r + I[j]]; } return s; };
        };
        const inv = (c, L) => { let n = 0; const ps = L.map(ln => (PT.get(c).get(lkey(ln)) || []).filter(q => q.k2 !== '*' && sideAt(q.X, c) !== sideAt(q.X, q.c2)).map(q => ({ X: q.X, y: yAt(q.X, q.c2, laneOf(q.c2, q.k2)) })).filter(q => q.y != null));
          for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) ps[i].forEach(qa => ps[j].forEach(qb => { if (qa.X === qb.X && qa.y < qb.y - 1e-6) n++; }));
          return n; };
        /* (a cable whose order its FDU's ports set: only its rest that ends short of the box can move) */
        const freeRest = c => ORD.get(c).filter(ln => ln.rest != null && ![c.from, c.to].some(X => termHere(ln, X)));
        const acrossOf = c => { const m = new Map(); [...PT.get(c).values()].flat().forEach(q => { if (q.k2 !== '*' && sideAt(q.X, c) !== sideAt(q.X, q.c2)) m.set(q.X + '\u0001' + q.c2.k, [q.X, q.c2]); }); return [...m.values()]; };
        /* c's lanes in the order of their partners on c2 at X (lanes with none there keep their places) */
        const copyOrd = (c, X, c2) => { const L = ORD.get(c), rank = ln => { const q = (PT.get(c).get(lkey(ln)) || []).find(z => z.X === X && z.c2 === c2 && z.k2 !== '*'); const l2 = q && laneOf(c2, q.k2); return l2 ? ORD.get(c2).indexOf(l2) : null; };
          const k = L.map(ln => ({ ln, r: rank(ln) })), withR = k.filter(x => x.r != null).sort((u, v) => u.r - v.r), M = []; let w = 0; k.forEach(x => M.push(x.r == null ? x.ln : withR[w++].ln)); return M; };
        const sweep = () => { for (let it = 0; it < 6; it++) {
          let better = false;
          P.cables.forEach(c => {
            const L = ORD.get(c); if (L.length < 2 || !dirOf.has(c)) return;
            let best = L, bv = invNow(c); if (!bv) return; const vOf = invOf(c);
            const cands = [], fx = fixed(c), mov = fx ? freeRest(c) : L.length <= 16 ? L : [];
            if (!fx) acrossOf(c).forEach(([X, c2]) => cands.push(copyOrd(c, X, c2)));
            mov.forEach(ln => { const rest = L.filter(x => x !== ln); for (let k = 0; k <= rest.length; k++) cands.push(rest.slice(0, k).concat([ln], rest.slice(k))); });
            cands.forEach(M => { const v = vOf(M); if (v < bv) { bv = v; best = M; } });
            ORD.set(c, best); if (best !== L) better = true;
          });
          if (!better) break;
        } };
        /* (a chain of pieces passing lane to lane can only all turn together: each piece's order tried along its whole chain) */
        const total = () => P.cables.reduce((a, c) => a + (dirOf.has(c) ? invNow(c) : 0), 0);
        sweep();
        let tot = total();
        if (tot) P.cables.forEach(c0 => {
          if (!dirOf.has(c0) || ORD.get(c0).length < 2) return;
          const snap = new Map(ORD), seen = new Set([c0]), queue = [c0];
          while (queue.length) { const c = queue.shift(); acrossOf(c).forEach(([X, c2]) => { if (seen.has(c2) || fixed(c2) || ORD.get(c2).length !== ORD.get(c).length) return; seen.add(c2); ORD.set(c2, copyOrd(c2, X, c)); queue.push(c2); }); }
          sweep(); const t = total(); if (t < tot) tot = t; else snap.forEach((L, c) => ORD.set(c, L));
        });
      }
      /* (demo 5) a wider spacing, tried when labels meet, keeps the lanes' order found first: the rounds weigh heights, and a wider spacing could
         swing a long chain of straight splices into crossing */
      if (!P.m.noLanes) { const sig = free ? [...free].map(c => c.k).sort((u, v) => u - v).join(',') : '';
        if (ordMemo.has(sig)) ordMemo.get(sig).forEach((ks, c) => { const L = ORD.get(c), M = ks.map(k => L.find(ln => lkey(ln) === k)).filter(Boolean); if (M.length === L.length) ORD.set(c, M); });
        else ordMemo.set(sig, new Map([...ORD].map(([c, L]) => [c, L.map(lkey)]))); }
      /* the rows on each end's box, in its lanes' order: a working fiber to its port, the rest terminated there to theirs */
      nodes.forEach(id => {
        if (!isEnd(id)) return; const rows = rowsAt.get(id);
        P.adj.get(id).forEach(e => {
          const sl = slotAt.get(K(id, e.c)); if (!sl) return;
          ORD.get(e.c).forEach((ln, j) => {
            const y = sl.y0 - j * GAP;
            if (ln.rest == null) { const row = sl.g.rows.find(x => x.f === ln.f); if (row) rows.push(Object.assign({ y, c: e.c }, row)); }
            else if (termHere(ln, id)) { const a = ln.at.get(id); rows.push({ y, c: e.c, rest: ln.rest, kind: a.kind, ports: a.ports, fs: ln.f }); }
          });
        });
      });
      /* [E13] (demo 4, the owner: "put the F3-4, F9-72 not cut on its designated fiber line") the fibers not cut at a closure or a dummy NAP, said
         on their own lines: on the side they arrive, beside the top one of them (demo 3: one note at the foot of the closure) */
      const NC = new Map(), arr = (X, a, b) => (dirOf.get(a) && dirOf.get(a).b === X) || !(dirOf.get(b) && dirOf.get(b).b === X) ? a : b;
      const addNC = (X, c, keys, fibers, sq) => { if (!fibers.length || !keys.length || !P.m.noLeaders) return; /* [E24] (demo 7) no group notes */ const L = ORD.get(c), ix = k => L.findIndex(x => lkey(x) === k); NC.set(K(X, c) + '#' + keys.slice().sort((a, b) => ix(a) - ix(b))[0], fmtRanges(fibers, 'F') + (sq ? ' STRAIGHT SPLICED' : ' NOT CUT')); };
      nodes.forEach(X => {
        if (typ(X) !== 'closure' && typ(X) !== 'dnap') return; const seen = new Set();
        P.adj.get(X).forEach(e => { const pr = pass.get(K(X, e.c)); if (!pr || seen.has(pr)) return; seen.add(pr); const cl = arr(X, pr.A, pr.B), on = RL.get(cl).filter(l => !termHere(l, X)); addNC(X, cl, on.map(lkey), pr.fibers.filter(f => W.get(cl).indexOf(f) < 0 && on.some(l => l.f.indexOf(f) >= 0)), pr.str); });
        const byC = new Map(); (P.thru.get(X) || []).forEach(sp => { const cl = arr(X, sp.a.c, sp.b.c), fs = cl === sp.a.c ? sp.a.f : sp.b.f; byC.set(cl, (byC.get(cl) || []).concat(fs)); if (sp.str) byC.get(cl).str = true; });
        byC.forEach((fs, cl) => addNC(X, cl, fs.map(f => 'f' + f), fs, fs.str));
      });
      const ncW = (X, c) => Math.max(0, ...[...NC.keys()].filter(k => k.indexOf(K(X, c) + '#') === 0).map(k => textW(NC.get(k), FH)));
      /* [E20] (demo 6, the owner: "on each line on detailed splicing, can you specify each line if what fiber it is or what range of fiber it
         is?") every lane its own label (F5, F13-72) beside its own line at each enclosure side it enters or leaves; the group notes (NOT CUT,
         STRAIGHT SPLICED) after it. LE: each lane end; a label drawn for a lane end carries its key (prim.ln), the ends still without one get
         theirs at the end (model.noLaneLabels: as before) */
      const LL = !P.m.noLaneLabels, LE = [], laneTx = ln => ln.rest != null ? fmtRanges(ln.f, 'F') : 'F' + ln.f;
      /* ([E12] demo 6: a working fiber at a closure side whose fibers are TBF: TBF) */
      const tbAt = (X, c) => P.ctbf.has(X + '|' + c.key), fTx = (X, c, f) => tbAt(X, c) ? 'TBF' : 'F' + f, laneTxAt = (X, c, ln) => ln.rest == null && tbAt(X, c) ? 'TBF' : laneTx(ln);
      const ownT = (X, ln) => isEnd(X) && ln.rest != null && ln.at && ln.at.has(X) ? fmtRanges(ln.f, 'F') + (ln.at.get(X).kind === 'THRU' && P.m.noLeaders ? ' NOT CUT' : '') : laneTx(ln);
      const labW = (X, c) => Math.max(0, ...lines(c).map(ln => { const nc = NC.get(K(X, c) + '#' + lkey(ln)); return textW(ownT(X, ln), FH) + (nc ? 0.6 + textW(nc, FH) : 0); }));
      const tagged = (key, f) => { G.lnk = key; f(); G.lnk = null; };
      /* the cables, as bundles of fibers */
      const endPt = new Map();
      /* the bundles turn after the range of their capped fibers (written just outside a closure's ellipse) */
      const baseOf = id => { const O = outOf(id), p = pos.get(id), xs = isEnd(id) ? p.x + bwx(id) + 7 : p.x + XE, xa0 = isEnd(id) ? xs + 3.4 : Math.max(xs + 3.4, p.x + RX + 1);
        if (O.length === 1 && tightE(id, O[0].c)) return Math.max(xs + 1, p.x + bwx(id) + 2 + labW(id, O[0].c));
        return Math.max(xs + 9, xa0 + Math.max(0, ...O.map(d => LL ? labW(id, d.c) + (isEnd(id) ? 0 : 1) : Math.max(pass.has(K(id, d.c)) ? 0 : textW(restTxt(d.c), FH), ncW(id, d.c) + (isEnd(id) ? 0 : 1)))) + 1.4); };
      /* [E46] every point's box (an ODF's or a dummy NAP's, a closure's ellipse round), and a cable's bundle routed between its ends: as the plan
         lays it (along, turning at its column) when that is clear of the other boxes; else the shortest square way round them (a box moved by
         hand), its end at the far box long enough for its words and its mark */
      const nbox = id => { const q2 = pos.get(id), b2 = boxes.get(id); if (!q2 || !b2) return null; if (isEnd(id)) return [q2.x, b2.top - b2.h, q2.x + bwx(id), b2.top]; const ry = Math.max(8, b2.ry || 8); return [q2.x - RX, q2.y - ry, q2.x + RX, q2.y + ry + (isByp(P, id) ? 2.2 : 0)]; }; /* (a bypass: its ODF names over its panels) */
      const OB = nodes.map(id => ({ id, b: nbox(id) })).filter(o => o.b);
      const segIn = (u, v, R, g) => { const lo = [Math.min(u[0], v[0]) - g, Math.min(u[1], v[1]) - g], hi = [Math.max(u[0], v[0]) + g, Math.max(u[1], v[1]) + g]; return hi[0] > R[0] && lo[0] < R[2] && hi[1] > R[1] && lo[1] < R[3]; };
      const routeB = (a, b, xs, ys, xt, yt, xT, w, stubB, via, vx) => {
        const g = w / 2 + 0.6, own = OB.filter(o => o.id === a || o.id === b), oth = OB.filter(o => o.id !== a && o.id !== b);
        const cost = R => { let len = 0, hit = 0;
          for (let j = 0; j + 1 < R.length; j++) { const u = R[j], v = R[j + 1]; if (Math.abs(u[0] - v[0]) > 1e-6 && Math.abs(u[1] - v[1]) > 1e-6) return Infinity; len += Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]);
            if (j + 2 < R.length) { const c2 = R[j + 2], d1 = [v[0] - u[0], v[1] - u[1]], d2 = [c2[0] - v[0], c2[1] - v[1]]; if (d1[0] * d2[0] + d1[1] * d2[1] < -1e-9) return Infinity; }
            oth.forEach(o => { if (segIn(u, v, o.b, g)) hit++; }); if (j > 0 && j + 2 < R.length) own.forEach(o => { if (segIn(u, v, o.b, g * 0.5)) hit++; }); }
          return len + (R.length - 2) * 8 + hit * 400; };
        const simp = R => R.filter((q2, j) => !j || Math.abs(q2[0] - R[j - 1][0]) > 1e-6 || Math.abs(q2[1] - R[j - 1][1]) > 1e-6);
        const simple = Math.abs(yt - ys) < 0.01 ? (xt > xs ? [[xs, ys], [xt, yt]] : null) : xT > xs + 0.5 && xT < xt - 0.5 ? [[xs, ys], [xT, ys], [xT, yt], [xt, yt]] : null;
        if (via == null && simple && (!mv || xT <= xt - stubB + 1e-6 || Math.abs(yt - ys) < 0.01) && cost(simple) < 400) return simple;
        const x2 = xt - stubB, x1s = [xT > xs + 0.5 ? xT : null, xs + g + 2].filter(v => v != null), C2 = [];
        const xsZ = [xT, x2, (Math.max(xs, xT) + x2) / 2].concat(...oth.map(o => [o.b[0] - g - 1, o.b[2] + g + 1])).filter(x => x > xs + 0.5 && x < xt - 0.5);
        xsZ.forEach(x => C2.push({ R: [[xs, ys], [x, ys], [x, yt], [xt, yt]], k: x < xT - 1e-6 ? 60 : 0 }));
        const ba = nbox(a), bb = nbox(b), ysU = [Math.max(ba[3], bb[3]) + g + 3, Math.min(ba[1], bb[1]) - g - 3].concat(ba[1] > bb[3] ? [(ba[1] + bb[3]) / 2] : bb[1] > ba[3] ? [(bb[1] + ba[3]) / 2] : []).concat(...oth.map(o => [o.b[3] + g + 1, o.b[1] - g - 1]));
        /* (stage 31, S3: a box just before the far end, on its level: the way comes down past that box, its end shorter than its words) */
        const x2s = [x2].concat(oth.map(o => o.b[2] + g + 1).filter(x => x > x2 + 0.5 && x < xt - g - 2), own.map(o => o.b[0] - g - 1).filter(x => x < x2 - 0.5)); /* ([E50] its own box in the way of its end: past it) */
        own.forEach(o => ysU.push(o.b[3] + g + 1, o.b[1] - g - 1));
        x1s.forEach(x1 => ysU.forEach(y => x2s.forEach((xb, i) => C2.push({ R: simp([[xs, ys], [x1, ys], [x1, y], [xb, y], [xb, yt], [xt, yt]]), k: (x1 < xT - 1e-6 ? 60 : 0) + (i ? 40 : 0) }))));
        /* [E50] a way that still crosses a box (another's, or its own box's other panel) taken off it: a middle stretch moved to just past the
           box's edge, else an extra pair of bends round the box, while that crosses fewer */
        const off = R0 => {
          let R = R0, v = cost(R);
          for (let it = 0; it < 6 && v >= 400 && isFinite(v); it++) {
            let nx = null; const n = R.length, ok = Q => Q[1][0] > xs + 0.5 && Q[Q.length - 2][0] < xt - 0.5, take = Q => { Q = simp(Q); if (Q.length < 2 || !ok(Q)) return; const c = cost(Q); if (c < v - 1e-6 && (!nx || c < nx.c)) nx = { c, R: Q }; };
            for (let j = 0; j + 1 < n; j++) {
              const u = R[j], w2 = R[j + 1], vert = Math.abs(u[0] - w2[0]) < 1e-6;
              OB.forEach(o => {
                const mine = o.id === a || o.id === b; if (!segIn(u, w2, o.b, mine ? g * 0.5 : g)) return;
                if (j > 0 && j + 2 < n) (vert ? [o.b[0] - g - 1, o.b[2] + g + 1] : [o.b[1] - g - 1, o.b[3] + g + 1]).forEach(z => { const Q = R.map(q => q.slice()); Q[j][vert ? 0 : 1] = z; Q[j + 1][vert ? 0 : 1] = z; take(Q); });
                else if (!mine && !vert && Math.min(u[0], w2[0]) < o.b[0] - g - 1 && Math.max(u[0], w2[0]) > o.b[2] + g + 1) {
                  const r = w2[0] > u[0], xa = r ? o.b[0] - g - 1 : o.b[2] + g + 1, xb = r ? o.b[2] + g + 1 : o.b[0] - g - 1;
                  [o.b[1] - g - 1, o.b[3] + g + 1].forEach(z => take(R.slice(0, j + 1).concat([[xa, u[1]], [xa, z], [xb, z], [xb, u[1]]], R.slice(j + 1))));
                }
              });
            }
            if (!nx) break; R = nx.R; v = nx.c;
          }
          return R;
        };
        /* [E51] a bundle moved by hand: its run at the level it was dropped at, from the plan's turn (else just past its start) to where its far
           end's words begin (else just short of its end); taken off a box it would cross, as any way */
        if (via != null) {
          const ln = R => { const o = simp(R); for (let k = o.length - 2; k >= 1; k--) { const u = o[k - 1], v = o[k], z = o[k + 1]; if ((Math.abs(u[0] - v[0]) < 1e-6 && Math.abs(v[0] - z[0]) < 1e-6) || (Math.abs(u[1] - v[1]) < 1e-6 && Math.abs(v[1] - z[1]) < 1e-6)) o.splice(k, 1); } return o; };
          if (vx) { const R = ln([[xs, ys], [vx[0], ys], [vx[0], via], [vx[1], via], [vx[1], yt], [xt, yt]]); if (cost(R) < 400) return R; } /* ([E75] between the words at its two ends) */
          let bv = null; x1s.forEach((x1, i) => [x2, xt - g - 2].forEach((xb, j) => { if (xb < x1 + w + 2) return; const R = ln([[xs, ys], [x1, ys], [x1, via], [xb, via], [xb, yt], [xt, yt]]), v = cost(R) + (i + j) * 30; if (!bv || v < bv.v - 1e-6) bv = { v, R }; }));
          if (bv) return off(bv.R);
        }
        let best = null; C2.forEach(o => { const v = cost(o.R) + o.k; if (!best || v < best.v - 1e-6) best = { v, R: o.R }; });
        if (simple && (!best || cost(simple) <= best.v)) return off(simple);
        return off(best && isFinite(best.v) ? best.R : simple || [[xs, ys], [xs + g + 2, ys], [xs + g + 2, yt], [xt, yt]]);
      };
      /* [E76] a cable of a drawing in rows: straight from one point to the next beside it, its fibers side by side; else as one line, its fibers fanned out at its two ends:
         down a turn, down to a branch, or to a tag. A cable or a box moved by hand: the shortest square way between its two ends round the boxes */
      const fanR2 = (X, c) => { const q = R.at.get(X), sd = R.ends.get(K(X, c)), sg = sd === 'R' ? 1 : -1, E = q.x + sg * half(X).sw, y = at.get(K(X, c)).y, n0 = E + sg * twE(X, c); return { X, sd, sg, E, x9: q.x, y, xs: isEnd(X) ? E + sg * (nbx(X) ? 0.02 : P.m.noStrait ? 4.2 : Math.min(4.2, twE(X, c))) : q.x + sg * XE /* ([E79] beta 7.73, the owner: "fix this line that are not correctly connected to other lines": a fiber's line ends where its fan begins, never past it) */, n0, n1: n0 + sg * nk(c) }; };
      const wayR2 = (A, B) => {
        const S = [A.n1, A.y], T = [B.n1, B.y], g = 1.6, bx = OB.map(o => o.b).filter(b => b[2] > Math.min(S[0], T[0]) - 45 && b[0] < Math.max(S[0], T[0]) + 45 && b[3] > Math.min(S[1], T[1]) - 45 && b[1] < Math.max(S[1], T[1]) + 45), uq = L => [...new Set(L.map(v => +v.toFixed(3)))].sort((u, v) => u - v);
        const xs = uq([S[0], S[0] + A.sg * 1.2, T[0], T[0] + B.sg * 1.2, (S[0] + T[0]) / 2].concat(...bx.map(b => [b[0] - g - 0.4, b[2] + g + 0.4]))), ys = uq([S[1], T[1], (S[1] + T[1]) / 2].concat(...bx.map(b => [b[1] - g - 0.4, b[3] + g + 0.4]))), nx = xs.length, ny = ys.length, ix = v => xs.indexOf(+v.toFixed(3)), iy = v => ys.indexOf(+v.toFixed(3));
        const hit = (u, v) => bx.reduce((n, b) => n + (segIn(u, v, b, g) ? 1 : 0), 0), N = nx * ny * 2, D = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), id2 = (i, j, h) => (j * nx + i) * 2 + h, s0 = id2(ix(S[0]), iy(S[1]), 0), t0 = id2(ix(T[0]), iy(T[1]), 0); D[s0] = 0; const Q = [[0, s0]];
        while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [d, u] = Q.splice(m, 1)[0]; if (done[u]) continue; done[u] = 1; if (u === t0) break; const h = u % 2, c2 = (u - h) / 2, i = c2 % nx, j = (c2 - i) / nx;
          const go = (i2, j2, h2) => { if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= ny) return; const a = [xs[i], ys[j]], b = [xs[i2], ys[j2]]; if (u === s0 && (h2 || (b[0] - a[0]) * A.sg < 0)) return; const w = id2(i2, j2, h2); if (w === t0 && (a[0] - b[0]) * B.sg < 0) return; const v = d + Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + (h2 !== h ? 5 : 0) + 200 * hit(a, b); if (v < D[w] - 1e-9) { D[w] = v; from[w] = u; Q.push([v, w]); } };
          go(i + 1, j, 0); go(i - 1, j, 0); go(i, j + 1, 1); go(i, j - 1, 1); }
        const P2 = []; for (let u = isFinite(D[t0]) ? t0 : -1; u >= 0; u = from[u]) { const c2 = (u - u % 2) / 2, i = c2 % nx; P2.unshift([xs[i], ys[(c2 - i) / nx]]); } const R9 = P2.length > 1 ? P2 : [S, [(S[0] + T[0]) / 2, S[1]], [(S[0] + T[0]) / 2, T[1]], T];
        return R9.filter((q, i, L) => !i || i === L.length - 1 || !((Math.abs(L[i - 1][0] - q[0]) < 1e-6 && Math.abs(q[0] - L[i + 1][0]) < 1e-6) || (Math.abs(L[i - 1][1] - q[1]) < 1e-6 && Math.abs(q[1] - L[i + 1][1]) < 1e-6)));
      };
      /* (the bundles that run straight along a row, as boxes) */
      const runsR2 = memo(() => { const O = []; R.cab.forEach((k, c) => { if (k.kind !== 'row') return; const A = fanR2(k.a, c), B = fanR2(k.b, c), h = (ORD.get(c).length - 1) / 2 * GAP + 1.4; if (Math.abs(A.y - B.y) < 0.01) O.push([Math.min(A.E, B.E), A.y - h, Math.max(A.E, B.E), A.y + h]); }); return O; });
      const letters = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26); let nTag = 0, hasCap = false;
      const cabR2 = (c, k) => {
        G.u = 'cab:' + c.key; const A = fanR2(k.a, c), B = fanR2(k.b, c), L = ORD.get(c), N = (P.r2N = P.r2N || {})[c.key] = (k.vx != null && k.row && !k.moved && [A, B].forEach(e => { const vx = e === A && k.kind === 'wrap' ? k.ex : k.vx; if ((vx - e.x9) * e.sg > 0 && (vx - e.n1) * e.sg < 0.6 && (vx - e.n0) * e.sg > 1.6) e.n1 = vx - e.sg * 0.6; }), L.length), w = bw(c), ex = c.status === 'existing', tl = ex ? 'SITE_EXIST' : 'SITE_NEW', cv0 = cmv && cmv.get(String(c.key)), cv = cv0 && R.w && +R.w[c.key] > 0 && Math.abs(cv0[1]) > 0.05 ? [cv0[0], cv0[1] + (N - R.w[c.key]) * GAP / 2] : cv0 /* (moved by hand: at the level it was put, a fiber more on it or not) */, lh = chOf(c), lw = cwOf(c), CT = cabT(c), n2 = CT.L2.length;
        const str = k.kind === 'row' && Math.abs(A.y - B.y) < 0.01 && A.sg > 0 && B.sg < 0 && B.n0 - A.n0 > 1 && !(cv0 && Math.abs(cv0[1]) > 0.05), tk = 0.5;
        L.forEach((ln, j) => {
          const o = ((N - 1) / 2 - j) * GAP, pts = [A, B].map(e => { const X = e.X, term = termHere(ln, X), go = pass.has(K(X, c)), kx = K(X, c) + '|' + lkey(ln), P0 = [e.xs, e.y + o]; if (LL) LE.push({ X, c, ln, key: kx, pt: P0, side: e.sg > 0 ? 'A' : 'B' });
            if (ln.rest == null) { endPt.set(K(X, c) + '|' + ln.f, P0); return P0; } if (go || term) { endPt.set(K(X, c) + '|r' + ln.rest, P0); return P0; }
            /* ([E6] its fibers used nowhere here: capped short of it, their numbers after the cap) */
            const q = isEnd(X) ? [e.E + e.sg * 3, P0[1]] : [P0[0] + e.sg * 3, P0[1]], own = isEnd(X) && ln.at && ln.at.has(X); hasCap = true; cap(G, q[0], q[1], restLay(c, ln)); const s = own ? fmtRanges(ln.f, 'F') + (ln.at.get(X).kind === 'THRU' && P.m.noLeaders ? ' NOT CUT' : '') : laneTxAt(X, c, ln); tagged(LL ? kx : null, () => fnum(G, isEnd(X) ? q[0] + e.sg * 0.4 : e.E + e.sg, q[1], s, e.sg > 0 ? 'l' : 'r')); return q; });
          const lay = ln.rest != null ? restLay(c, ln) : FL(lkOf(c, ln.f)), many = ln.rest != null && ln.f.length > 1, put = Q => { if (ln.rest == null) G.pt = PK.fibD(c.key, ln.f); G.pl(Q, lay, { lw: many ? 0.3 : 0.17 }); if (ln.rest != null) lane(G, ln.f, [c.key]); G.pt = null; };
          if (str) put(pts); else [A, B].forEach((e, i) => put(N > 1 ? [pts[i], [e.n0, e.y + o], [e.n1, e.y]] : [pts[i], [e.n1, e.y]]));
        });
        /* the way of the one line, and where its oval is on it: its words by it */
        /* ([E80] along an upright line, read from below: x, its left edge; y, its middle) */
        const wordsV = (T, x, y) => T.group(() => { CT.L1.forEach((t, i) => T.tx(x + 1.15 + 1.8 * i, y, t, 1.15, tl, { bold: true, nm: !i, al: 'c', rot: 90 })); CT.L2.forEach((t, i) => T.tx(x + 1.15 + 1.8 * (CT.L1.length - 1) + 2 + 1.55 * i - (CT.L1.length ? 0.15 : 0), y, t, 1.0, 'FIBER_USED', { al: 'c', rot: 90 })); });
        const words = (T, x, y, al) => T.group(() => { CT.L2.forEach((t, i) => T.tx(x, y + 1.55 * (n2 - 1 - i), t, 1.0, 'FIBER_USED', { al })); CT.L1.forEach((t, i) => T.tx(x, y + b2(n2) + 1.8 * (CT.L1.length - 1 - i), t, 1.15, tl, { bold: true, nm: !i, al })); });
        let ov = null, od = [1.1, ovR2(c)], cands = [], fixW = !!cv; const oval = () => { ellipse(G, ov[0], ov[1], od[0], od[1], tl); G.p[G.p.length - 1].ov = 1; };
        const byIt = (x, y, al, bare) => T => { words(T, x, y, al); if (P.m.noLeaders || bare) return; const x0 = al === 'r' ? x - lw : al === 'c' ? x - lw / 2 : x, n0 = T.p.length; leaderTo(T, [x0, y - 0.45, x0 + lw, y + lh + 0.45], ov, od[0], od[1], tl); T.p.slice(n0).forEach(q => { q.ldr = 'clbl:' + c.key; }); };
        const cl = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)), line = Q => { G.pl(Q, tl, { lw: tk }); G.p[G.p.length - 1].way = 1; }; /* (way: lit with any of its fibers) */
        /* a tag: a white pentagon pointing the way the cable goes (dx, dy), its letter in it; the words by it, inward */
        const tag = (x, y, dx, dy, s, L2, tx2, ty2, al) => { const a = TAGW / 2, b = TAGH / 2, Q = dy ? [[x - a, y + b], [x + a, y + b], [x + a, y - b + 1.1], [x, y - b - 0.5], [x - a, y - b + 1.1]] : [[x - dx * a, y + b], [x + dx * (a - 1.1), y + b], [x + dx * (a + 0.5), y], [x + dx * (a - 1.1), y - b], [x - dx * a, y - b]]; G.fl(Q, 'HILITE', { col: WHITE }); G.pl(Q, tl, { close: true, lw: 0.3 }); G.p[G.p.length - 1].way = 1; G.tx(x - dx * 0.15, y + (dy ? 0.1 : 0), s, 1.7, tl, { al: 'c', va: 'm', bold: true }); G.group(() => L2.forEach((t, i) => G.tx(tx2, ty2 - 1.55 * i, typeof t === 'string' ? t : t.s, t.h || 1.0, typeof t === 'string' ? 'TEXT' : tl, { al, bold: typeof t !== 'string' }))); };
        if (k.kind !== 'flag') {
          /* its way, where its oval is on it and its words by it. Moved by hand (v): the line and its oval go, its words stay where they were (the owner, Q6), their arrow after it */
          /* (mid: where its oval stands before the move, by its two points: a box at its end grown since does not slide it) */
          const mid = (v, x) => { if (!v) return x; const h = (A.x9 + B.x9) / 2, m = R.m && isFinite(parseFloat(R.m[c.key])) ? +R.m[c.key] : x - h; (FD.LY.m = FD.LY.m || {})[c.key] = +m.toFixed(3); return h + m; };
          const way = v => {
            const o = { Q: null, od: [1.1, ovR2(c)] };
            if (k.kind === 'row' && Math.abs(A.y - B.y) < 0.01 && A.sg > 0 && B.sg < 0 && B.n0 - A.n0 > 1 && !(v && Math.abs(v[1]) > 0.05)) { const a = A.n0 + 1.5, b = B.n0 - 1.5, m = (a + b) / 2, x = cl(m, A.E + 1.1 + lw / 2, B.E - 1.1 - lw / 2), up1 = A.y + ovR2(c) + 2, dn1 = A.y - ovR2(c) - 2 - lh, und = W3 && !hasLow(A.x9 < B.x9 ? k.a : k.b, R.det); o.ov = [cl(mid(v, m) + (v ? v[0] : 0), a, b), A.y]; o.cands = und ? [byIt(x, dn1, 'c'), byIt(x, up1, 'c'), byIt(x, dn1 - 3, 'c')] : [byIt(x, up1, 'c'), byIt(x, dn1, 'c'), byIt(x, up1 + 3, 'c')]; return o; }
            /* ([E80] to the next row of the sheet: down at the right, back between the rows, down at the left) */
            if (k.kind === 'wrap') { const wy = cl(k.wy + (v ? v[1] : 0), B.y + 0.8, A.y - 0.8), Q = [[A.n1, A.y], [k.ex, A.y], [k.ex, wy], [k.vx, wy], [k.vx, B.y], [B.n1, B.y]], hit = k.moved && OB.some(z => Q.some((q, i) => i && segIn(Q[i - 1], q, z.b, 0.5)));
              if (A.sg > 0 && B.sg < 0 && k.ex > A.n1 + 0.1 && k.vx < B.n1 - 0.1 && A.y - B.y > 1.7 && !hit) { o.Q = Q;
                if (k.lev) { const a = k.vx + 1.6, b = k.ex - 1.6, x0 = (a + b) / 2; o.od = [1.1, 1.5]; o.ov = [cl(mid(v, x0) + (v ? v[0] : 0), a, b), wy]; o.cands = [byIt(x0, wy + 3.5, 'c'), byIt(x0, wy - 3.5 - lh, 'c')]; return o; }
                const y0 = (A.y + k.wy) / 2, lx = [k.ex + 0.6, k.ex - 0.6 - lh]; o.up = 1; o.ov = [k.ex, y0]; o.cands = [T => wordsV(T, lx[0], y0), T => wordsV(T, lx[1], y0), byIt((k.vx + k.ex) / 2, wy + 1, 'c', true), byIt((k.vx + k.ex) / 2, wy - 1 - lh, 'c', true)]; o.id = [k.vx + 0.5, (wy + B.y) / 2]; return o; } }
            const turnY = k.row && !k.moved ? [[A.n1, A.y], [k.vx, A.y], [k.vx, B.y], [B.n1, B.y]] : null, lev = v && Math.abs(v[1]) > 0.05 && !(k.kind === 'turn' && turnY); let Q = turnY || wayR2(A, B);
            if (v && k.kind === 'turn' && turnY) { const x = k.vx + v[0]; Q = [[A.n1, A.y], [x, A.y], [x, B.y], [B.n1, B.y]]; }
            else if (lev) { const y = B.y + v[1], xa = k.kind === 'drop' && turnY ? k.vx : A.n1 + A.sg * 1.2, xb = B.n1 + B.sg * 1.2; Q = [[A.n1, A.y], [xa, A.y], [xa, y], [xb, y], [xb, B.y], [B.n1, B.y]]; }
            /* (its oval: on a turn's upright stretch, at its words between the two rows; on a branch's level one, under its words; at the level it was moved to; else on its longest) */
            const seg = Q.slice(1).map((q, i) => ({ a: Q[i], b: q, v: Math.abs(q[0] - Q[i][0]) < 1e-6, l: Math.abs(q[0] - Q[i][0]) + Math.abs(q[1] - Q[i][1]) })), run = k.kind === 'turn' && turnY ? seg[1] : lev ? seg[2] : k.kind === 'drop' && turnY ? seg[2] : seg.slice().sort((u, w) => w.l - u.l)[0], sg = run.v ? A.sg : 0; o.Q = Q;
            if (run.v) { const lo = Math.min(run.a[1], run.b[1]) + 1.6, hi = Math.max(run.a[1], run.b[1]) - 1.6, y0 = k.kind === 'turn' && !k.moved ? k.row.wy + (c === cabsOf(k.a, k.b)[0] ? 0 : [...cabsOf(k.a, k.b)].slice(0, k.i).reduce((a, x) => a + chOf(x) + 1.6, 0)) : (lo + hi) / 2 - lh / 2; o.od = [1.5, 1.1]; o.ov = [run.a[0], cl(y0 + lh / 2 + (v ? v[1] : 0), lo, hi)]; const x = o.ov[0] - sg * 3.2, al = sg > 0 ? 'r' : 'l', x9 = o.ov[0] + sg * 3.2; o.cands = [byIt(x, y0, al), byIt(x, y0 + 2, al), byIt(x, y0 - 2, al), byIt(x9, y0, sg > 0 ? 'l' : 'r')]; }
            else { const s2 = k.kind === 'drop' && turnY ? (B.sg < 0 ? 1 : -1) : 0, a = Math.min(run.a[0], run.b[0]) + 1.4, b = Math.max(run.a[0], run.b[0]) - 1.4, x0 = s2 ? run.a[0] + s2 * (1.3 + lw / 2) : (a + b) / 2, up1 = run.a[1] + 3.5, dn1 = run.a[1] - 3.5 - lh; o.od = [1.1, 1.5]; o.ov = [cl(mid(v, x0) + (v ? v[0] : 0), a - (v ? 1.4 : 0), b + (v ? 1.4 : 0)), run.a[1]]; o.cands = [byIt(x0, up1, 'c'), byIt(x0, dn1, 'c'), byIt(x0, up1 + 3, 'c'), byIt(x0, dn1 - 3, 'c')]; if (W3 && k.kind === 'row') { const hi = Math.max(A.y, B.y) + ovR2(c) + 2, lo = Math.min(A.y, B.y) - ovR2(c) - 2 - lh; o.cands.splice(0, 0, byIt(x0, lo, 'c')); o.cands.push(byIt(x0, hi, 'c'), byIt(x0, lo - 3, 'c'), byIt(x0, hi + 3, 'c')); } /* ([E80] one of its boxes moved up or down: under its fans, else over them) */ }
            return o;
          };
          const o0 = way(null), o1 = cv ? way(cv) : o0; ov = o1.ov; od = o1.od; cands = o0.cands; if (o1.Q) line(o1.Q); if (!o1.up) oval(); if (o1.id && c.name) G.tx(o1.id[0] + 1.15, o1.id[1], c.name, 1.15, tl, { bold: true, al: 'c', rot: 90 });
        } else {
          const s = letters(nTag++), pA = R.at.get(k.a).r.p, pB = R.at.get(k.b).r.p, sh = p => pA === pB ? '' : 'SEE SHEET ' + ((P.detN0 || 0) + p + 1), mainHead = !k.cont && !!k.head;
          const upTag = (e, t, L2, main, head) => { /* (a tag over or under its row: the cable upright to it) */
            const x = t.x, inn = -e.sg, cs = cabsOf(k.a, k.b), ht = i => cs.slice(i).reduce((a, x) => a + tagHt(x, main), 0), top = head ? t.y + ht(t.i) : t.y - ht(t.i + 1), yb = top - 0.3 - lh, y = !main ? top - 2.3 : head ? top - 0.4 - TAGH / 2 : yb - 2.2, yE = head ? y - TAGH / 2 - 0.5 : y + TAGH / 2, wx = x + inn * (TAGW / 2 + 0.9), al = inn > 0 ? 'l' : 'r'; line([[e.n1, e.y], [x, e.y], [x, yE]]);
            if (main) { od = [1.5, 1.1]; ov = [x, head ? yE - 1.4 : Math.max(yb + lh / 2, yE + 1.4)]; tag(x, y, 0, -1, s, L2, wx, yb - 1.65, al); cands = [byIt(wx, yb, al)]; oval(); } else tag(x, y, 0, -1, s, L2, wx, y + (L2.length - 1) * 0.78 - 0.5, al); };
          const sideTag = (e, L2, main, out) => { /* (a tag beside its point, under the row's cable) */
            const x = e.n1 + e.sg * (3.6 - 0.6 + TAGW / 2), al = e.sg > 0 ? 'l' : 'r', wx = x + e.sg * (TAGW / 2 + 1); line([[e.n1, e.y], [x - e.sg * TAGW / 2, e.y]]); const H = main ? lh + 1.55 * L2.length : 1.55 * (L2.length - 1) + 1;
            /* (another box where its words would go, one moved there or a point put in between: over the tag, else under it) */
            const wT = Math.max(tagTW(L2), main ? lw : 0), on = (o, b) => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1], busy = b => OB.some(o => on(o.b, b)) || runsR2().some(o => on(o, b)), bx = e.sg > 0 ? [wx, e.y - H / 2, wx + wT, e.y + H / 2] : [wx - wT, e.y - H / 2, wx, e.y + H / 2];
            if (busy(bx)) { const hf = Math.max(TAGH / 2, (N - 1) / 2 * GAP + 1.3) + 0.9, lo = e.y + hf, ob = y => [x - wT / 2, y, x + wT / 2, y + H], y0 = [lo, e.y - hf - H, lo + 3, e.y - hf - H - 3].find(y => !busy(ob(y))); if (y0 != null) { tag(x, e.y, out ? e.sg : -e.sg, 0, s, L2, x, y0 + 1.55 * (L2.length - 1), 'c'); if (main) { od = [1, 1.4]; ov = [e.n1 + e.sg * 1.5, e.y]; cands = [T => words(T, x, y0 + 1.55 * L2.length + 0.3, 'c')]; oval(); } return; } }
            if (main) { od = [1, 1.4]; ov = [e.n1 + e.sg * 1.5, e.y]; tag(x, e.y, out ? e.sg : -e.sg, 0, s, L2, wx, e.y + H / 2 - lh - 1.55, al); cands = [T => words(T, wx, e.y + H / 2 - lh, al)]; oval(); } else tag(x, e.y, out ? e.sg : -e.sg, 0, s, L2, wx, e.y + H / 2 - 1, al); };
          if (k.tail) upTag(A, k.tail, tagLines(c, k.b, false, true, sh(pB)), true, false); else sideTag(A, tagLines(c, k.b, false, !mainHead, sh(pB)), !mainHead, true);
          if (k.head) upTag(B, k.head, tagLines(c, k.a, true, mainHead, sh(pA)), mainHead, true); else sideTag(B, tagLines(c, k.a, true, false, sh(pA)), false, false);
        }
        G.u = null; labels.push({ cands, set: { u: 'cab:' + c.key, ow: 'c:' + c.key }, fix: fixW });
      };
      if (R) R.cab.forEach((k, c) => cabR2(c, k)); else nodes.forEach(id => {
        const O = outOf(id); if (!O.length) return; const p = pos.get(id), xs = isEnd(id) ? p.x + bwx(id) + 7 : p.x + XE, base = baseOf(id);
        const ups = O.filter(d => pos.get(d.b) && at.get(K(d.b, d.c)).y > at.get(K(id, d.c)).y + 0.01), downs = O.filter(d => !ups.includes(d)).reverse();
        /* (a cable that runs up or down past another point of this column, or to one, turns after that point's capped fibers' range too) */
        const turn = new Map(), col = nodes.filter(q => q !== id && Math.abs(pos.get(q).x - p.x) < 1e-6 && outOf(q).length); let acc = 0;
        const past = d => { const y0 = at.get(K(id, d.c)).y, y1 = at.get(K(d.b, d.c)).y, lo = Math.min(y0, y1) - 1, hi = Math.max(y0, y1) + 1;
          return Math.max(0, ...col.filter(q => q === d.b || outOf(q).some(e => { const y = at.get(K(q, e.c)).y; return y > lo && y < hi; })).map(baseOf)); };
        const tn = d => { const w = bw(d.c), b = Math.max(base + acc, past(d)); turn.set(d, b + w / 2); acc = b - base + w + 5; };
        ups.forEach(tn); acc = 0; downs.forEach(tn);
        O.forEach(d => {
          G.u = 'cab:' + d.c.key;
          const c = d.c, ys = at.get(K(id, c)).y, B = pos.get(d.b), yt = at.get(K(d.b, c)).y, xt = isEnd(d.b) ? B.x - 7 : B.x - XE, L = ORD.get(c), N = L.length; let w = bw(c), xT = turn.get(d);
          const cv = cmv && cmv.get(String(c.key)), stubB = Math.max(14, labW(d.b, c) + 10), vf = parC(d.b) === c ? FO.via.get(d.b) : null, back = y => [[xs, ys], [xT, ys], [xT, y], [xv, y], [xv, yt], [xt, yt]], fold = vf != null && xT - w > xt - FO.stub.get(d.b) + w && ys - vf > 1 && vf - yt > 1; let xv = 0; /* ([E75] to the next row; a box moved by hand out of the rows: as any other) */
          if (fold) { xT += (backW(c) - w) / 2; w = backW(c); xv = xt - FO.stub.get(d.b) - w / 2; }
          const pts0 = fold ? back(vf) : routeB(id, d.b, xs, ys, xt, yt, xT, w, stubB); /* [E46] */
          /* ([E75] straight: from where the words at its near end stop to where those at its far end begin) */
          const strt = ROWS && !fold && pts0.length === 2, aE = !strt ? 0 : isEnd(id) ? (capped(id, c) ? xs + 3.4 : p.x + bwx(id) + 0.5) + labW(id, c) : p.x + RX + 1 + labW(id, c), bE = !strt ? 0 : isEnd(d.b) ? (capped(d.b, c) ? xt - 3.4 : B.x - 0.5) - labW(d.b, c) : B.x - RX - 1 - labW(d.b, c);
          const vx0 = strt ? [Math.max(xs + 0.6, aE + w / 2 + 0.5), Math.min(xt - 0.6, bE - w / 2 - 0.5)] : null, vx = vx0 && vx0[1] - vx0[0] > 3 ? vx0 : null;
          const pts = fold ? back(cv ? Math.max(yt + 1, Math.min(ys - 1, vf + cv[1])) : vf) : cv && Math.abs(cv[1]) > 0.05 ? routeB(id, d.b, xs, ys, xt, yt, xT, w, stubB, yt + cv[1], vx) : pts0; /* [E51] */
          let restW = 0, saidA = false, saidB = false;
          L.forEach((ln, j) => {
            const o9 = ((N - 1) / 2 - j) * GAP, p9 = fold ? ((N - 1) / 2 - j) * backG(c) : 0, y9 = fold ? pts[2][1] : 0;
            const pp = fold ? [[xs, ys + o9], [xT + p9, ys + o9], [xT + p9, y9 - p9], [xv + p9, y9 - p9], [xv + p9, yt + o9], [xt, yt + o9]] : offsetPath(pts, o9);
            /* [E13] the not-cut words on this line, at either end */
            const ncA = NC.get(K(id, c) + '#' + lkey(ln)), ncB = NC.get(K(d.b, c) + '#' + lkey(ln)), zz = pp.length - 1, lt = laneTxAt(id, c, ln), ltB = laneTxAt(d.b, c, ln), kA = K(id, c) + '|' + lkey(ln), kB = K(d.b, c) + '|' + lkey(ln), wl = LL ? textW(lt, FH) + 0.6 : 0;
            if (LL) { LE.push({ X: id, c, ln, key: kA, pt: pp[0], side: 'A' }); LE.push({ X: d.b, c, ln, key: kB, pt: pp[zz], side: 'B' }); }
            if (ncA) { const xa = isEnd(id) ? p.x + bwx(id) + 0.5 : p.x + RX + 1; if (LL) tagged(kA, () => fnum(G, xa, pp[0][1], lt)); fnum(G, xa + wl, pp[0][1], ncA); }
            if (ncB) { const xb = isEnd(d.b) ? B.x - 0.5 : B.x - RX - 0.6, wlB = LL ? textW(ltB, FH) + 0.6 : 0; /* (its own end's label: TBF there may be wider) */ if (LL) tagged(kB, () => fnum(G, xb, pp[zz][1], ltB, 'r')); fnum(G, xb - wlB, pp[zz][1], ncB, 'r'); restW = Math.max(restW, textW(ncB, FH) + wlB + 0.4 + (pp[zz][0] - xb)); }
            else if (LL && !isEnd(d.b)) restW = Math.max(restW, textW(lt, FH) + 0.4 + (pp[zz][0] - (B.x - RX - 0.6)));
            if (ln.rest) {
              /* [E6] (demo 3) capped short of a closure or of a box it is not terminated in (the cable's other fibers written there: at a box this lane's
                 own, at a closure the whole rest once); into the box where it is terminated; straight on where the cable goes on uncut */
              const z = pp.length - 1, pa = pass.has(K(id, c)), pb = pass.has(K(d.b, c)), ta = termHere(ln, id), tb = termHere(ln, d.b);
              if (!pa && !ta) pp[0] = [pp[0][0] + 3, pp[0][1]]; if (!pb && !tb) pp[z] = [pp[z][0] - 3, pp[z][1]];
              const rl = restLay(c, ln); G.pl(pp, rl); lane(G, ln.f, [c.key]);
              if (pa || ta) endPt.set(K(id, c) + '|r' + ln.rest, pp[0]); else cap(G, pp[0][0], pp[0][1], rl);
              if (pb || tb) endPt.set(K(d.b, c) + '|r' + ln.rest, pp[z]); else cap(G, pp[z][0], pp[z][1], rl);
              const own = X => isEnd(X) && ln.at && ln.at.has(X), ownTx = X => fmtRanges(ln.f, 'F') + (ln.at.get(X).kind === 'THRU' && P.m.noLeaders ? ' NOT CUT' : '');
              const ra = pa || ta ? '' : own(id) ? ownTx(id) : LL ? lt : saidA ? '' : (saidA = true, restTxt(c)), rb = pb || tb ? '' : own(d.b) ? ownTx(d.b) : LL ? lt : saidB ? '' : (saidB = true, restTxt(c));
              const xa = isEnd(id) ? pp[0][0] + 0.4 : Math.max(pp[0][0] + 0.4, isByp(P, id) ? p.x + RX - 1 : p.x + RX + 1), xb = isEnd(d.b) ? pp[z][0] - 0.4 : Math.min(pp[z][0] - 0.4, isByp(P, d.b) ? B.x - RX + 1 : B.x - RX - 1);
              if (ra) tagged(LL ? kA : null, () => fnum(G, xa, pp[0][1], ra)); if (rb) { tagged(LL ? kB : null, () => fnum(G, xb, pp[z][1], rb, 'r')); restW = Math.max(restW, textW(rb, FH) + 0.4 + (pp[z][0] - 0.4 - xb)); }
              return;
            }
            G.pt = PK.fibD(c.key, ln.f); G.pl(pp, FL(lkOf(c, ln.f))); G.pt = null; /* [E1] (demo) each working fiber a part */ endPt.set(K(id, c) + '|' + ln.f, pp[0]); endPt.set(K(d.b, c) + '|' + ln.f, pp[pp.length - 1]);
          });
          const xTn0 = pts0.length > 2 ? pts0[pts0.length - 2][0] : xT, ovR = w / 2 + 1.5;
          let ovX = Math.min(xt - 1.5, Math.max(pts0.length > 2 && mv ? xTn0 + w / 2 + 1.6 : -Infinity, Math.min(CP ? xt - 8 : xt - 18, xt - 3 - restW - 2.6))), ovY = yt, run = null; /* ([E46] on its last stretch) */
          const lcx = FO.lab.get(d.b), lwE = cabW(c) / 2 + 0.8;
          const offE = (x, a, b) => { if (FD) for (let j = 1; j < FD.k; j++) { const E = j * (AREA.x1 - AREA.x0) / FD.s - PADX; if (Math.abs(x - E) < lwE) { const L2 = [E - lwE, E + lwE].filter(v => v >= a && v <= b).sort((u, v) => Math.abs(u - x) - Math.abs(v - x)); return L2.length ? L2[0] : x; } } return x; }; /* (its oval, its words over it, clear of the edge between two sheets) */
          if (fold) { ovY = vf; ovX = Math.max(xv + w / 2 + 2, Math.min(xT - w / 2 - 1.6, offE(lcx != null ? lcx : xv + w / 2 + 2 + cabW(c) * 1.5 + 3, xv + w / 2 + 2, xT - w / 2 - 1.6))); }
          else if (strt) { /* ([E75] in the middle, between the words at its two ends) */
            ovX = Math.max(xs + 0.6, Math.min(xt - 0.6, offE((aE + bE) / 2, aE + 1.6, bE - 1.6))); }
          if (cv) {
            /* [E51] moved by hand: on the run it was dropped on (the inner level stretch nearest that level), as far along it as it was moved;
               not moved up or down: along its last stretch, clear of the words at its two ends */
            const cl = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)), n = pts.length;
            if (pts !== pts0) for (let j = 1; j + 2 < n; j++) { const u = pts[j], v = pts[j + 1]; if (Math.abs(u[1] - v[1]) > 1e-6) continue; const dd = Math.abs(u[1] - ((fold ? vf : yt) + cv[1])); if (!run || dd < run.d) run = { d: dd, a: Math.min(u[0], v[0]), b: Math.max(u[0], v[0]), y: u[1] }; }
            const near = vx && pts.length === 6 ? 1 : 1.6; /* ([E75] between the words: up to the turn, so it stays where it was put when a box beside it grows) */
            if (run) { ovY = run.y; ovX = cl(ovX + cv[0], run.a + w / 2 + near, run.b - w / 2 - near); }
            else ovX = cl(ovX + cv[0], (n > 2 ? pts[n - 2][0] : Math.max(xs, baseOf(id))) + w / 2 + 1.6, Math.max(ovX, Math.min(xt - 1.5, xt - 3 - restW - 2.6)));
          }
          ellipse(G, ovX, ovY, 1.1, ovR, c.status === 'existing' ? 'SITE_EXIST' : 'SITE_NEW'); G.p[G.p.length - 1].ov = 1; G.u = null; /* ([E51] the oval its words' arrow ends on) */
          /* its label (two lines: what it is; what its fibers do), placed later: over the end of the bundle after the turn, else along it or under it */
          const tl = c.status === 'existing' ? 'SITE_EXIST' : 'SITE_NEW', CT = cabT(c);
          const lw = cabW(c), n2 = CT.L2.length, lab = (T, x, y, al) => T.group(() => { CT.L2.forEach((t, i) => T.tx(x, y + 1.55 * (n2 - 1 - i), t, 1.0, 'FIBER_USED', { al })); CT.L1.forEach((t, i) => T.tx(x, y + b2(n2) + 1.8 * (CT.L1.length - 1 - i), t, 1.15, tl, { bold: true, nm: !i, al })); });
          /* [E24] (demo 7, the owner: "please put an arrow where this 72C existing circle is so that it we can tell") its words point at its oval:
             a thin leader from the edge of the words nearest it, an arrowhead on the oval (model.noLeaders: none) */
          const labL = P.m.noLeaders ? lab : (T, x, y, al) => { lab(T, x, y, al);
            const bx0 = al === 'r' ? x - lw : x, bx1 = al === 'r' ? x : x + lw, by0 = y - 0.45, by1 = y + cabH(c) + 0.45, n0 = T.p.length;
            leaderTo(T, [bx0, by0, bx1, by1], [ovX, ovY], 1.1, ovR, tl); T.p.slice(n0).forEach(q => { q.ldr = 'clbl:' + c.key; }); }; /* ([E51] the same arrow as drawn again after every move) */
          /* ([E51] stage 32, Q6, the owner: the words stay where they were when the bundle or its oval is moved; only the arrow follows: their
             places are the ones the plan gives the bundle as laid) */
          const xT10 = pts0.length > 2 ? pts0[1][0] : xT, x0 = pts0.length > 2 ? xTn0 + w / 2 + 2 : isEnd(id) ? xs + 4 : p.x + RX + 2, xe = CP ? xt - 4 : xt - 20, up1 = P.m.noLeaders ? yt + w / 2 + 1.6 : yt + ovR + 2.1, dn1 = P.m.noLeaders ? yt - w / 2 - 1.65 - cabH(c) : yt - ovR - 2.15 - cabH(c), cands = []; /* ([E24] room for the arrow) */
          if (strt) { const e0 = isEnd(id) ? p.x + bwx(id) + 1.2 : p.x + RX - 3, e1 = isEnd(d.b) ? B.x - 1.2 : B.x - RX + 3, x = Math.max(e0, Math.min(e1 - lw, ovX - lw / 2)); [up1, dn1, up1 + 3.5].forEach(y => cands.push(T => labL(T, x, y))); } /* ([E75] over its oval) */
          if (fold) { const xa = xv + w / 2 + 2, xz = Math.max(xa, xT - w / 2 - 2 - lw), yo = [vf + ovR + 2.1, vf - ovR - 2.15 - cabH(c)]; [Math.max(xa, Math.min(xz, ovX - lw / 2))].concat(seq(0, 7).map(j => xa + (xz - xa) * j / 6)).forEach(x => yo.forEach(y => cands.push(T => labL(T, x, y)))); } /* ([E75] beside its long stretch between the rows) */
          const xsAlong = [x0]; for (let k = 1; k <= 6; k++) { const x = x0 + k * Math.max(6, (xe - lw - x0) / 6); if (x + lw <= xe + 0.01) xsAlong.push(x); }
          xsAlong.forEach(x => cands.push(T => labL(T, x, up1)));
          xsAlong.forEach(x => cands.push(T => labL(T, x, dn1)));
          if (pts0.length > 2) { const sx0 = isEnd(id) ? xs + 4 : p.x + RX + 2, yu = ys + w / 2 + 1.6, yd = ys - w / 2 - 1.6 - 3.2; if (xT10 - w / 2 - 2 - lw > sx0) { cands.push(T => labL(T, xT10 - w / 2 - 2, yu, 'r'), T => labL(T, xT10 - w / 2 - 2, yd, 'r')); } }
          /* (else a little further from its bundle, or ending where the bundle reaches the far end, rather than over a line) */
          [3.5, 7, 10.5].forEach(dd => xsAlong.slice(0, 3).forEach(x => cands.push(T => labL(T, x, up1 + dd), T => labL(T, x, dn1 - dd))));
          const xr = isEnd(d.b) ? xt - 3 : B.x - RX - 1.2; /* (outside a closure's ellipse, 14 wide each side) */
          [0, 3.5, 7].forEach(dd => cands.push(T => labL(T, xr, up1 + dd, 'r'), T => labL(T, xr, dn1 - dd, 'r')));
          labels.push({ cands, set: { u: 'cab:' + c.key, ow: 'c:' + c.key }, fix: !!cv }); /* ([E51] Q6: its bundle moved by hand: its words where they were) */
        });
      });
      /* the points */
      const nmR = (id, L, lay) => R ? [T => { const q2 = R.at.get(id); T.txs(q2.x, q2.y + q2.nb + (L.length - 1) * 1.875, L, 1.25, lay, { al: 'c', gap: 1.5, pc: 'r' }); }] : []; /* ([E76] over its symbol, in the middle: where the rows keep room for it) */
      nodes.forEach(id => {
        const p = pos.get(id), pt = P.byId.get(id), isNew = pt.status !== 'existing', lay = typ(id) === 'dnap' ? (isNew ? 'DNAP_NEW' : 'DNAP_EXIST') : (isNew ? 'SITE_NEW' : 'SITE_EXIST');
        if (isByp(P, id)) {
          /* [E19] (demo 6) a bypass site: ODF1 and ODF2 side by side, this work's patch cords between their ports; no splice dots */
          const ry = Math.max(8, boxes.get(id).ry), pw = RX - XE - 0.8, xL = p.x - RX + 1.4, xR = p.x + XE - 0.6, side = c => { const o = c.from === id ? c.to : c.from; return pos.get(o) && pos.get(o).x < p.x ? 'L' : 'R'; };
          const cabs = bypCabs(P, id), nmOf = sd => { const cs = cabs.filter(c => side(c) === sd); return cs.length ? cs.map(c => bypOdf(P, id, c)).join(' / ') : ''; };
          G.u = 'pt:' + id;
          const layOf = sd => { if (P.m.noBypInfo) return lay; const os = cabs.filter(c => side(c) === sd).map(c => ((pt.odfs || [])[cabs.indexOf(c)] || {})); return !os.length ? lay : os.some(o => o.status && o.status !== 'existing') ? 'SITE_NEW' : 'SITE_EXIST'; };
          [[xL, 'L'], [xR, 'R']].forEach(([x0, sd]) => { const lay = layOf(sd); G.frect(x0, p.y - ry, pw, 2 * ry, 'HILITE', { col: WHITE }); G.rect(x0, p.y - ry, pw, 2 * ry, lay, { lw: 0.4 }); const t = nmOf(sd); if (t) G.tx(x0 + pw / 2, p.y + ry + 0.7, t, 1.1, lay, { al: 'c', bold: true }); });
          G.u = null;
          const L = bypName(id, pt);
          const wL = Math.max(...L.map(t => textW(typeof t === 'string' ? t : t.s, 1.25, typeof t !== 'string'))), st = 1.25 * 1.5, rx = RX - 1;
          labels.push({ set: { u: 'pt:' + id, ow: 'n:' + id, pc: 'r' }, cands: nmR(id, L, lay).concat([0, 5, 10, 16].map(dd => T => T.txs(p.x, p.y + ry + 3.4 + dd + (L.length - 1) * st, L, 1.25, lay, { al: 'c', gap: 1.5 }))).concat([0, 5, 10, 16].map(dd => T => T.txs(p.x, p.y - ry - 2.6 - dd, L, 1.25, lay, { al: 'c', gap: 1.5 })))
            .concat([T => T.txs(p.x + rx + 3, p.y + ry + 2 + 2 * st, L, 1.25, lay, { gap: 1.5 }), T => T.txs(p.x - rx - 3 - wL, p.y + ry + 2 + 2 * st, L, 1.25, lay, { gap: 1.5 })]) });
          (P.nodeSp.get(id) || []).forEach(s => {
            const lk = lookOf(s.st, P.stage), cl = lk === 'spliced' ? FL(lk) : 'PATCH';
            s.a.f.forEach((fa, i) => {
              const fb = s.b.f[i], A = endPt.get(K(id, s.a.c) + '|' + fa), B = endPt.get(K(id, s.b.c) + '|' + fb); if (!A || !B) return;
              G.pt = PK.spl(id, s.a.c.key, fa);
              const la = A[0] < p.x, lb = B[0] < p.x, ea = la ? xL + pw : xR, eb = lb ? xL + pw : xR;
              let cord;
              if (la !== lb) { const n = 10; cord = seq(0, n + 1).map(k => { const t = k / n, u = (1 - Math.cos(Math.PI * t)) / 2; return [ea + (eb - ea) * t, A[1] + (B[1] - A[1]) * u]; }); }
              else { const xm = la ? xL + pw + 2.4 : xR - 2.4; cord = [[ea, A[1]], [xm, A[1]], [xm, B[1]], [eb, B[1]]]; }
              G.pl(cord, cl);
              for (const [Q, f, l, e, cc] of [[A, fa, la, ea, s.a.c], [B, fb, lb, eb, s.b.c]]) {
                /* (stage 31: the fiber ends on the port's square: the square spans the gap from the patch cord's end to the fiber's end, its
                   outer side drawn as the port's edge where the fiber meets it; a longer gap is bridged by the fiber itself) */
                { const w = Math.abs(Q[0] - e), sq = Math.min(Math.max(w, 0.4), 1.6), x0 = Q[0] > e ? e : e - sq, xo = Q[0] > e ? e + sq : e - sq;
                  G.rect(x0, Q[1] - 0.4, sq, 0.8, lay, { lw: 0.15 }); G.pl([[xo, Q[1] - 0.4], [xo, Q[1] + 0.4]], lay, { lw: 0.15 }); if (w > sq + 0.01) G.pl([[xo, Q[1]], [Q[0], Q[1]]], FL(lookOf(s.st, P.stage))); }
                fnum(G, l ? xL + pw - 1.0 : xR + 1.0, Q[1], 'P' + f, l ? 'r' : 'l', lay);
                tagged(LL ? K(id, cc) + '|f' + f : null, () => fnum(G, l ? xL - 0.4 : xR + pw + 0.4, Q[1], 'F' + f, l ? 'r' : 'l'));
              }
              G.pt = null;
            });
          });
          return;
        }
        if (!isEnd(id)) {
          const rx = RX, ry = Math.max(8, boxes.get(id).ry); G.u = 'pt:' + id; ellipse(G, p.x, p.y, rx, ry, pt.meet ? 'NOTE' : lay, pt.meet ? { lw: 0.3 } : { lw: 0.35 }); G.u = null;
          const L = cloName(id, pt, isNew);
          const wL = Math.max(...L.map(t => textW(typeof t === 'string' ? t : t.s, 1.25, typeof t !== 'string'))), st = 1.25 * 1.5;
          labels.push({ set: { u: 'pt:' + id, ow: 'n:' + id, pc: 'r' }, cands: nmR(id, L, lay).concat([0, 5, 10, 16].map(dd => T => T.txs(p.x, p.y + ry + 2 + dd + 2 * st, L, 1.25, lay, { al: 'c', gap: 1.5 }))).concat([0, 5, 10, 16].map(dd => T => T.txs(p.x, p.y - ry - 2.6 - dd, L, 1.25, lay, { al: 'c', gap: 1.5 })))
            .concat([T => T.txs(p.x + rx + 3, p.y + ry + 2 + 2 * st, L, 1.25, lay, { gap: 1.5 }), T => T.txs(p.x - rx - 3 - wL, p.y + ry + 2 + 2 * st, L, 1.25, lay, { gap: 1.5 })]) });
          const spl = P.nodeSp.get(id) || [], nSide = { L: 0, R: 0 }, kOf = new Map(), same = [];
          spl.forEach(s => s.a.f.forEach((fa, i) => { const A = endPt.get(K(id, s.a.c) + '|' + fa), B = endPt.get(K(id, s.b.c) + '|' + s.b.f[i]); if (A && B && (A[0] < p.x) === (B[0] < p.x)) { nSide[A[0] < p.x ? 'L' : 'R']++; same.push({ s, i, sd: A[0] < p.x ? 'L' : 'R', span: Math.abs(A[1] - B[1]) }); } }));
          /* [E7] (demo 3) splices between two cables on the same side nest: the widest turns nearest the middle (demo 2: in the order made) */
          if (!P.m.noLanes) same.sort((a, b) => b.span - a.span);
          const kc = { L: 0, R: 0 }; same.forEach(x => kOf.set(x.s, (kOf.get(x.s) || new Map()).set(x.i, kc[x.sd]++)));
          spl.forEach(s => {
            const lk = lookOf(s.st, P.stage), fl = FL(lk), fill = lk !== 'spliced';
            s.a.f.forEach((fa, i) => {
              const fb = s.b.f[i], A = endPt.get(K(id, s.a.c) + '|' + fa), B = endPt.get(K(id, s.b.c) + '|' + fb); if (!A || !B) return;
              G.pt = PK.spl(id, s.a.c.key, fa); /* [E1] (demo) each splice a part: its fibers, its dot, its numbers */
              const la = A[0] < p.x, lb = B[0] < p.x;
              if (la !== lb) { const [L1, R1] = la ? [A, B] : [B, A]; G.pl([L1, [L1[0] + 3, L1[1]], [R1[0] - 3, R1[1]], R1], fl); G.ci(p.x, (L1[1] + R1[1]) / 2, 0.3, 'SPLICE_NEW', { fill }); }
              else { const sd = la ? 'L' : 'R', k = kOf.get(s).get(i), n1 = nSide[sd] - 1, stp = n1 > 0 ? Math.min(0.6, (R ? XE - 1.1 : P.m.noLanes ? 3 : 2.2) / n1) : 0, x0 = R ? Math.min(3.4, XE - 0.7 - n1 * stp) : P.m.noLanes ? 1.5 : 3.4, xi = la ? p.x - x0 - k * stp : p.x + x0 + k * stp, top = Math.max(A[1], B[1]);
                G.pl([A, [xi, A[1]], [xi, B[1]], B], fl); G.ci(xi, top - Math.min(0.8, Math.abs(A[1] - B[1]) / 2), 0.3, 'SPLICE_NEW', { fill }); }
              for (const [Q, f, cc] of [[A, fa, s.a.c], [B, fb, s.b.c]]) tagged(LL ? K(id, cc) + '|f' + f : null, () => fnum(G, Q[0] + (Q[0] < p.x ? -0.4 : 0.4), Q[1], fTx(id, cc, f), Q[0] < p.x ? 'r' : 'l'));
              G.pt = null;
            });
          });
          /* [E8] (demo 3) a working fiber not cut here: straight through, no splice dot */
          (P.thru.get(id) || []).forEach(s => {
            const fl = FL(lookOf(s.st, P.stage));
            s.a.f.forEach((fa, i) => {
              const A = endPt.get(K(id, s.a.c) + '|' + fa), B = endPt.get(K(id, s.b.c) + '|' + s.b.f[i]); if (!A || !B) return;
              G.pt = PK.spl(id, s.a.c.key, fa);
              if ((A[0] < p.x) !== (B[0] < p.x)) { const [L1, R1] = A[0] < p.x ? [A, B] : [B, A]; G.pl([L1, [L1[0] + 3, L1[1]], [R1[0] - 3, R1[1]], R1], fl); if (s.str) G.ci(p.x, (L1[1] + R1[1]) / 2, 0.3, 'SPLICE_NEW', { fill: lookOf(s.st, P.stage) !== 'spliced' }); }
              else { const xi = A[0] < p.x ? p.x - 3.4 : p.x + 3.4; G.pl([A, [xi, A[1]], [xi, B[1]], B], fl); if (s.str) G.ci(xi, (A[1] + B[1]) / 2, 0.3, 'SPLICE_NEW', { fill: lookOf(s.st, P.stage) !== 'spliced' }); }
              G.pt = null;
            });
          });
          /* the fibers not cut here pass straight through; their numbers in the clear band at the foot of the ellipse */
          const done = new Set();
          P.adj.get(id).forEach(e => {
            const pr = pass.get(K(id, e.c)); if (!pr || done.has(pr)) return; done.add(pr); const ys = [], k = done.size - 1;
            /* (demo 5: where one lane of the rest meets two of the other piece's, each line's splice dot nearer the two, clear of the other's) */
            const prs = passPairs(pr), nA = new Map(), nB = new Map(); prs.forEach(([la, lb]) => { nA.set(la, (nA.get(la) || 0) + 1); nB.set(lb, (nB.get(lb) || 0) + 1); });
            prs.forEach(([la, lb]) => {
              const A = endPt.get(K(id, pr.A) + '|r' + la.rest), B = endPt.get(K(id, pr.B) + '|r' + lb.rest); if (!A || !B) return; ys.push(A[1], B[1]);
              const rl = restLay(pr.A, la), tB = nA.get(la) > 1 && nB.get(lb) === 1 ? 0.85 : nB.get(lb) > 1 && nA.get(la) === 1 ? 0.15 : 0.5;
              if ((A[0] < p.x) !== (B[0] < p.x)) { const [L1, R1] = A[0] < p.x ? [A, B] : [B, A], u = A === L1 ? tB : 1 - tB, xa = L1[0] + 3, xb = R1[0] - 3;
                G.pl([L1, [xa, L1[1]], [xb, R1[1]], R1], rl); lane(G, both(la, lb), [pr.A.key, pr.B.key]); if (pr.str) G.ci(xa + (xb - xa) * u, L1[1] + (R1[1] - L1[1]) * u, 0.3, 'SPLICE_NEW', { fill: true }); }
              else { const xi = (A[0] < p.x ? -1 : 1) * (P.m.noLanes ? 1.5 : 3.4) + p.x; G.pl([A, [xi, A[1]], [xi, B[1]], B], rl); lane(G, both(la, lb), [pr.A.key, pr.B.key]); if (pr.str) G.ci(xi, A[1] + (B[1] - A[1]) * tB, 0.3, 'SPLICE_NEW', { fill: true }); }
            });
            void ys; void k; /* ([E13] demo 4: the not-cut words on the fibers themselves, drawn with the bundles) */
          });
          return;
        }
        const BW = bwx(id), b = boxes.get(id), x0 = p.x, I = inTo(id), O = outOf(id), left = R ? !I.length : id === root || kids.get(id).length > 0 && !I.length;
        G.u = 'pt:' + id; G.frect(x0, b.top - b.h, BW, b.h, 'HILITE', { col: WHITE }); G.rect(x0, b.top - b.h, BW, b.h, lay, { lw: 0.5 });
        if (typ(id) !== 'dnap') keepB.push({ b: [x0, b.top - b.h, x0 + BW, b.top], ow: 'n:' + id }); /* ([E62] no title in it: no other words either) */
        /* its title, upright: beside the side its rows come in on, else where no row's words are (rows on both sides, or long ones). [E62] (stage 34,
           item 115, the owner: "remove this Exist. ODF, since it is understandable that using the legends this is a existing ODF") an ODF's box has
           none: the legend's NEW ODF (red) and EXISTING ODF (blue) say what it is. A dummy NAP's keeps DUMMY NAP: its box is drawn as an ODF's
           (the same red or blue box), so only those words tell them apart. */
        const NB = P.byId.get(id).nap, ttl = NB ? '' /* [E73] its ID and pole: its name block */ : typ(id) === 'dnap' ? 'DUMMY NAP' : '', tw = ttl ? textW(ttl, 1.5, true) : 0, rws = rowsAt.get(id) || [];
        /* [E6] (demo 3, the owner: "F on the fiber side, P inside the box") the port inside the box, the fiber's number on the fiber just outside it */
        const rowL = r => (r.c ? I.some(d => d.c === r.c) : !left), rowTx = r => r.t || (r.rest != null ? fmtRanges(r.ports, 'P') + ' ' + r.kind + restDest(id, r) : (NB ? napPorts(NB, [r.port]) : 'P' + r.port) + (P.m.noTerm ? ' F' + r.f : '') + (r.hand && r.c ? handTx(id, r.c, r).slice(('P' + r.port).length) : (r.lk === 'spliced' ? ' FOR FUTURE TESTING' : '') + portDest(id, r.port)));
        /* where a NAP box's splitters go: a wedge each, W long and hh high each way, its point ax in from the side its input comes in on (two wedges on
           rows nearer than a wedge is high: the next one further in) */
        const wedges = () => { const wq = [], seen = new Set(); rws.slice().sort((u, v) => v.y - u.y).forEach(r => { if (r.t || r.rest != null || !(r.port <= (NB.n || 1)) || seen.has(r.port)) return; const L = rowL(r), d = L ? 1 : -1, W = ROWS ? 4.6 : 3.8, hh = R ? GAP - 0.2 : ROWS ? 1.7 : 1.45; /* ([E76] clear of the fibers next to it) */ /* ([E75] its ratio as large as the drawing's other small words: the smallest words set how much a sheet holds) */
          const lv = wq.filter(o => o.d === d && Math.abs(o.y - r.y) < 2 * hh + 0.25).reduce((m, o) => Math.max(m, o.lv + 1), 0), ax = (L ? x0 : x0 + BW) + d * (3.2 + lv * (W + 2.6)); seen.add(r.port); wq.push({ r, y: r.y, d, lv, W, hh, ax, bx: ax + d * W }); }); return wq; };
        /* [E80] (beta 8.2, the owner, 1 Jan 2027, with a photo of a port unterminated: "the left model re arrange the ports that is used to the left and group the unused to the right.. it should not be. allow the user to see ODF ports arranged by its ports order, this is true for all
           ports including dummy NAP as ODF") the rows of a box in port order from the top, the ports with no fiber (reserve, broken, unterminated, no cable) in their place among them; where a fiber comes in on another row, a short line in the box takes it to its port. On a drawing of today's layout (detRows 3), and on any whose ports were set by hand at that box; an older one is drawn as it was */
        const insX = {}, two = rws.some(r => rowL(r)) && rws.some(r => !rowL(r)), free1 = !two && !((P.nodeSp.get(id) || []).length || (P.thru.get(id) || []).length || P.adj.get(id).some(e => pass.get(K(id, e.c)))), sE = P.sites.get(id) || {}, byHand = [sE.unterm, sE.hold, sE.broken].some(L => (L || []).length) || Array.isArray((P.byId.get(id) || {}).termMap); rws.forEach(r => { r.ty = r.y; }); if (!NB && !P.m.noTerm && (W3 || byHand)) [true, false].forEach(L => { const Rw = rws.filter(r => !!rowL(r) === L && !(two && r.t)), p1 = r => (r.t ? +(/^P(\d+)/.exec(r.t) || [0, 1e6])[1] : r.rest != null ? Math.min(...r.ports) : r.port), ys = Rw.map(r => r.y).sort((u, v) => v - u), wd = Math.max(0, ...Rw.map(r => textW(rowTx(r), 0.7)));
          Rw.map((r, i) => ({ r, i, k: p1(r) })).sort((u, v) => u.k - v.k || u.i - v.i).forEach((q, i) => { q.r.ty = ys[i]; }); if (free1 && Rw.some(r => Math.abs(r.ty - r.y) > 0.01)) Rw.slice().sort((u, v) => v.ty - u.ty).forEach((r, i) => { r.ty = ys[0] - i * GAP; }); /* (moved: one under the other, no gap between) */ insX[L] = Rw.some(r => Math.abs(r.ty - r.y) > 0.01) ? Math.max(1.2, Math.min(3.6, BW - 1.4 - wd)) : 0; });
        const inX = r => insX[!!rowL(r)] || 0, toPort = (r, lay) => { const d = rowL(r) ? 1 : -1, xe = d > 0 ? x0 : x0 + BW, w = inX(r); if (w) G.pl(Math.abs(r.ty - r.y) < 0.01 ? [[xe, r.y], [xe + d * w, r.y]] : [[xe, r.y], [xe + d * w * 0.15, r.y], [xe + d * w * 0.85, r.ty], [xe + d * w, r.ty]], lay); };
        const ext = rws.map(r => { const w = textW(rowTx(r), 0.7), o = 0.6 + inX(r); return rowL(r) ? [x0 + o, x0 + o + w, r.ty] : [x0 + BW - o - w, x0 + BW - o, r.ty]; });
        /* [E10] (demo 4, the owner: "dummy NAP and hybrid closure act the same thing") a dummy NAP's splices between two cables, its fibers going on
           uncut, and the rest of a cable passing through: inside its box, from the side each fiber comes in on to a turn, then out to its other side */
        const inner = [];
        if (typ(id) === 'dnap' || (P.nodeSp.get(id) || []).length) {
          (P.nodeSp.get(id) || []).forEach(sp => { const lk = lookOf(sp.st, P.stage); sp.a.f.forEach((fa, i) => { const fb = sp.b.f[i], A = endPt.get(K(id, sp.a.c) + '|' + fa), Bq = endPt.get(K(id, sp.b.c) + '|' + fb); if (A && Bq) inner.push({ A, B: Bq, lay: FL(lk), dot: true, fill: lk !== 'spliced', fa, fb, ca: sp.a.c, cb: sp.b.c, pt: PK.spl(id, sp.a.c.key, fa) }); }); });
          (P.thru.get(id) || []).forEach(sp => { const lk = lookOf(sp.st, P.stage); sp.a.f.forEach((fa, i) => { const A = endPt.get(K(id, sp.a.c) + '|' + fa), Bq = endPt.get(K(id, sp.b.c) + '|' + sp.b.f[i]); if (A && Bq) inner.push({ A, B: Bq, lay: FL(lk), pt: PK.spl(id, sp.a.c.key, fa), dot: !!sp.str, nofn: true, fill: lk !== 'spliced', fa, fb: sp.b.f[i] }); }); });
          const sn = new Set(); P.adj.get(id).forEach(e => { const pr = pass.get(K(id, e.c)); if (!pr || sn.has(pr)) return; sn.add(pr);
            passPairs(pr).forEach(([la, lb]) => { if (termHere(la, id) || termHere(lb, id)) return; const A = endPt.get(K(id, pr.A) + '|r' + la.rest), Bq = endPt.get(K(id, pr.B) + '|r' + lb.rest); if (A && Bq) inner.push(Object.assign({ A, B: Bq, lay: restLay(pr.A, la), lnf: both(la, lb), lnc: [pr.A.key, pr.B.key] }, pr.str ? { dot: true, nofn: true, fill: true } : {})); }); });
          const xL = x0 + 2.5, xR = x0 + BW - 2.5, sideOf = q => (q.A[0] < x0) === (q.B[0] < x0) ? (q.A[0] < x0 ? 'L' : 'R') : 'X';
          /* (demo 5) a fiber across the box from its left end: nested turns, none crossing (a pass's ends came either way round) */
          inner.forEach(q => { if (sideOf(q) === 'X' && q.A[0] > q.B[0]) { const t = q.A; q.A = q.B; q.B = t; const tf = q.fa; q.fa = q.fb; q.fb = tf; const tc = q.ca; q.ca = q.cb; q.cb = tc; } });
          const across = inner.filter(q => sideOf(q) === 'X').sort((u, v) => v.A[1] - u.A[1] || v.B[1] - u.B[1]), span = q => Math.abs(q.A[1] - q.B[1]);
          const stp = across.length > 1 ? Math.min(1.1, (xR - xL) / (across.length - 1)) : 0, mid = (xL + xR) / 2;
          across.forEach((q, k) => { q.xm = across.length > 1 ? Math.max(xL, mid + (across.length - 1) * stp / 2 - k * stp) : mid; });
          ['L', 'R'].forEach(sd => inner.filter(q => sideOf(q) === sd).sort((u, v) => span(u) - span(v)).forEach((q, k) => { q.xm = sd === 'R' ? Math.max(xL, xR - k * 1.1) : Math.min(xR, xL + k * 1.1); }));
          /* ([E75] side by side: most run straight across; one that changes its row turns near the box's right side, clear of the splitters: those going up
             the topmost first, those going down the lowest first, so none crosses another) */
          if (nbx(id)) { const wg = NB ? wedges() : [], eL = Math.max(xL - 0.9, ...wg.filter(w => w.d > 0).map(w => w.bx)) + 0.9, eR = Math.min(xR + 0.9, ...wg.filter(w => w.d < 0).map(w => w.bx)) - 0.9; /* (from the splitters on its left to those on its right) */
            const up2 = across.filter(q => q.B[1] > q.A[1] + 0.01), dn2 = across.filter(q => q.B[1] < q.A[1] - 0.01).reverse(), st2 = Math.min(1.1, Math.max(0.5, eR - eL) / Math.max(1, Math.max(up2.length, dn2.length) - 1)); [up2, dn2].forEach(L => L.forEach((q, k) => { q.xm = eR - (L.length - 1 - k) * st2; })); }
          /* [E79] (beta 7.73, the owner: "avoid also the photo5 scenario wherein the cable splicing inside nap is not intuitively understood and it complicate the fiber
             numbering due to this kind of drawing of lines") a dummy NAP's fibers from one side to the other go straight across, as in a closure: level where both ends are,
             else in one slope, every splice's dot in one column in the middle; no more a turn of its own for each (model.noStrait: as 7.72 drew it; a drawing kept from before 7.71 stays as it was until Arrange) */
          const strait = !!R && !nbx(id) && !NB && !P.m.noStrait && !odSp(id); if (strait) across.forEach(q => { q.xm = mid; q.dg = Math.abs(q.A[1] - q.B[1]) > 0.01; });
          inner.forEach(q => {
            const ea = q.A[0] < x0 ? x0 : x0 + BW, eb = q.B[0] < x0 ? x0 : x0 + BW;
            if (q.dg) { const a = Math.min(x0 + 3, mid - 1), b = Math.max(x0 + BW - 3, mid + 1); q.pts = [q.A, [ea, q.A[1]], [a, q.A[1]], [b, q.B[1]], [eb, q.B[1]], q.B]; /* (in and out on the box's edge) */ q.yd = (q.A[1] + q.B[1]) / 2; for (let x = ea; x <= eb; x += 0.8) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); ext.push([x - 0.4, x + 0.4, q.A[1] + (q.B[1] - q.A[1]) * t]); } return; }
            q.pts = [q.A, [ea, q.A[1]], [q.xm, q.A[1]], [q.xm, q.B[1]], [eb, q.B[1]], q.B];
            ext.push([Math.min(ea, q.xm), Math.max(ea, q.xm), q.A[1]], [Math.min(eb, q.xm), Math.max(eb, q.xm), q.B[1]]);
            for (let y = Math.min(q.A[1], q.B[1]); y <= Math.max(q.A[1], q.B[1]); y += 1) ext.push([q.xm - 0.2, q.xm + 0.2, y]);
          });
        }
        const tFree = (tx, ty) => ext.every(e => e[1] < tx - 1.1 || e[0] > tx + 1.1 || Math.abs(e[2] - ty) > tw / 2 + 0.7);
        const tx0 = left ? x0 + 5 : x0 + BW - 5, txs = [tx0].concat(seq(0, Math.floor((BW - 4) / 0.5)).map(i => x0 + 2 + i * 0.5).sort((m, n) => Math.abs(m - tx0) - Math.abs(n - tx0)));
        const ylo = b.top - b.h + tw / 2 + 1, yhi = b.top - tw / 2 - 1, tys = [p.y].concat(yhi > ylo ? seq(0, Math.floor((yhi - ylo) / 0.5)).map(i => ylo + i * 0.5).sort((m, n) => Math.abs(m - p.y) - Math.abs(n - p.y)) : []);
        let tP = null; if (ttl) for (const ty of tys) { for (const tx of txs) if (tFree(tx, ty)) { tP = [tx, ty]; break; } if (tP) break; }
        if (!tP) tP = [tx0, p.y];
        if (ttl && R) G.tx(x0 + BW / 2, b.top - b.h + 1.3, ttl, 1.1, lay, { al: 'c', va: 'm', bold: true }); else if (ttl) G.tx(tP[0], tP[1], ttl, 1.5, lay, { al: 'c', va: 'm', rot: 90, bold: true }); G.u = null; /* ([E76] at its foot, level) */
        /* [E20] (demo 6) where one lane meets several (a range of the rest straight spliced to fibers one by one), each splice's dot on its own
           line: on the end that is its own, not all on the shared one */
        const ek = Q => Q[0].toFixed(2) + ',' + Q[1].toFixed(2), nAq = new Map(), nBq = new Map();
        inner.forEach(q => { if (!q.dot) return; nAq.set(ek(q.A), (nAq.get(ek(q.A)) || 0) + 1); nBq.set(ek(q.B), (nBq.get(ek(q.B)) || 0) + 1); });
        /* [E74] (stage 40, item 153, the owner's reference) a NAP box's splitters: each a black wedge with its ratio, its point toward the side its
           input fiber comes in on, a little in from the box's side (drawn before the fibers passing through, which show over it) */
        const wedge = new Map();
        if (NB) wedges().forEach(({ r, d, ax, W, hh }) => {
          wedge.set(r.port, { ax, y: r.y, d, bx: ax + d * W });
          G.pt = 'port:' + id + ':' + r.port; G.fl([[ax, r.y], [ax + d * W, r.y + hh], [ax + d * W, r.y - hh]], 'SPLITTER', { col: { rgb: '#161616', aci: 8 } }); G.pl([[ax, r.y], [ax + d * W, r.y + hh], [ax + d * W, r.y - hh]], 'SPLITTER', { close: true, lw: 0.12 });
          G.tx(ax + d * W * (R ? 0.7 : 0.64), r.y, '1:' + (NB.ratio || 8), R || ROWS ? 0.7 : (NB.ratio || 8) >= 10 ? 0.6 : 0.68, 'SPLITTER', { al: 'c', va: 'm', bold: true, col: { rgb: '#ffffff', aci: 7 } }); G.p[G.p.length - 1].wt = 1; G.pt = null; });
        /* ([E76] its splitters no input fiber is set for yet: hollow, at the box's foot, pointing to the side the cable comes in on; one whose outputs are set, by those, joined) */
        if (R && NB && freeSpl(id)) { const d1 = R.at.get(id).f === 'R' ? 1 : -1, W = 4.2, hh = 1.35, y = b.top - b.h + 1.9, on = new Set(rws.filter(r => !r.np).map(r => r.port)), nn = Math.max(1, +NB.n || 1); let k = 0; for (let q = 1; q <= Math.max(1, +NB.n || 1); q++) { if (on.has(q)) continue; const oR = rws.filter(r => !r.np && r.port > nn && Math.ceil((r.port - nn) / (NB.ratio || 8)) === q), d = oR.length ? (oR.every(rowL) ? -1 : 1) : d1, o9 = 2.4 + (W + 1.2) * k++, ax = oR.length ? (d > 0 ? x0 + BW - o9 - W : x0 + o9 + W) : (d > 0 ? x0 + o9 : x0 + BW - o9); if (oR.length) wedge.set(q, { ax, y, d, bx: ax + d * W }); G.u = 'pt:' + id; G.pl([[ax, y], [ax + d * W, y + hh], [ax + d * W, y - hh]], 'SPLITTER', { close: true, lw: 0.12 }); G.tx(ax + d * W * 0.64, y, '1:' + (NB.ratio || 8), 0.7, 'SPLITTER', { al: 'c', va: 'm', bold: true }); G.p[G.p.length - 1].wt = 1; G.u = null; } }
        inner.forEach(q => {
          if (q.pt) G.pt = q.pt; G.pl(q.pts, q.lay); if (NB) G.p[G.p.length - 1].dash = true; /* ([E74] the cable's fibers through a NAP box: broken lines) */ if (q.lnf) lane(G, q.lnf, q.lnc);
          if (q.dot) {
            const shA = LL && nAq.get(ek(q.A)) > 1, shB = LL && nBq.get(ek(q.B)) > 1, yd = q.dg ? q.yd : shA && !shB ? q.B[1] : shA && shB ? (q.A[1] + q.B[1]) / 2 : q.A[1], xd = q.dg && (shA || shB) ? q.xm + (shA && !shB ? 1 : shB && !shA ? -1 : 0) * (BW / 2 - 4.5) * 0.6 : q.xm;
            G.ci(xd, q.dg && xd !== q.xm ? q.pts[2][1] + (q.pts[3][1] - q.pts[2][1]) * (xd - q.pts[2][0]) / (q.pts[3][0] - q.pts[2][0]) : yd, 0.3, 'SPLICE_NEW', { fill: q.fill });
            if (!q.nofn) { tagged(LL && q.ca ? K(id, q.ca) + '|f' + q.fa : null, () => fnum(G, q.A[0] < x0 ? x0 - 0.5 : x0 + BW + 0.5, q.A[1], q.ca ? fTx(id, q.ca, q.fa) : 'F' + q.fa, q.A[0] < x0 ? 'r' : 'l')); tagged(LL && q.cb ? K(id, q.cb) + '|f' + q.fb : null, () => fnum(G, q.B[0] < x0 ? x0 - 0.5 : x0 + BW + 0.5, q.B[1], q.cb ? fTx(id, q.cb, q.fb) : 'F' + q.fb, q.B[0] < x0 ? 'r' : 'l')); }
          }
          G.pt = null;
        });
        rws.forEach(r => {
          const fromLeft = rowL(r), xe = fromLeft ? x0 : x0 + BW;
          const conn = (e, lay) => R && Math.abs(e[0] - xe) < 0.1 ? null : G.pl(fromLeft ? [e, [e[0] + 2, e[1]], [xe - 2, r.y], [xe, r.y]] : [[xe, r.y], [xe + 2, r.y], [e[0] - 2, e[1]], e], lay);
          const fOut = t => !P.m.noTerm && fnum(G, fromLeft ? xe - 0.5 : xe + 0.5, r.y, t, fromLeft ? 'r' : 'l');
          const xt = fromLeft ? x0 + 0.6 + inX(r) : x0 + BW - 0.6 - inX(r); if (r.t) { G.tx(xt, r.ty, r.t, 0.7, 'TEXT', { al: fromLeft ? 'l' : 'r', va: 'm' }); if (P.m.noTerm) { const xs2 = fromLeft ? xe - 4 : xe + 4; G.ln(xe, r.y, xs2, r.y, 'FIBER'); cap(G, xs2, r.y); } return; }
          if (r.rest != null) {
            const lay = restLay(r.c, RL.get(r.c)[r.rest - 1]);
            G.pt = 'port:' + id + ':' + r.ports[0]; toPort(r, lay); G.tx(xt, r.ty, rowTx(r), 0.7, lay === 'FIBER' || lay === 'FIBER_ACTIVE' ? 'TEXT' : lay, { al: fromLeft ? 'l' : 'r', va: 'm' });
            const e = endPt.get(K(id, r.c) + '|r' + r.rest); if (e) { conn(e, lay); tagged(LL ? K(id, r.c) + '|r' + r.rest : null, () => fOut(fmtRanges(r.fs, 'F'))); } G.pt = null; return;
          }
          G.pt = 'port:' + id + ':' + r.port; /* [E1] (demo) each port row a part */
          if (NB) { /* [E74] a NAP box's port: no words ([E73]); its fiber joined to its splitter by a thin line, a dot at each end: an input to the
                       wedge's point (its fiber named there, F7), an output (an LCP's, to a box after it) from the wedge's foot */
            const e = endPt.get(K(id, r.c) + '|' + r.f); if (e) conn(e, FL(r.lk)); const dot = (x, y) => G.ci(x, y, 0.3, 'SPLITTER', { fill: true });
            const np = R && r.np, w = np ? null : wedge.get(r.port), sp = !np && r.port > (NB.n || 1) ? Math.ceil((r.port - (NB.n || 1)) / (NB.ratio || 8)) : 0, ws = sp ? wedge.get(sp) : null;
            if (w) { G.pl([[xe, r.y], [w.ax, r.y]], 'SPLITTER', { lw: 0.13 }); dot(xe, r.y); dot(w.ax, r.y); tagged(LL ? K(id, r.c) + '|f' + r.f : null, () => ROWS ? fOut('F' + r.f) : fnum(G, w.ax - w.d * 0.45, r.y + 0.35, 'F' + r.f, w.d > 0 ? 'r' : 'l')); } /* ([E75] its fiber's number outside the box, as the other fibers' are: in the box it met the line over it, on every box) */
            else if (ws) { const k = [...rws].filter(o => o.port > (NB.n || 1) && o.port < r.port && Math.ceil((o.port - (NB.n || 1)) / (NB.ratio || 8)) === sp).length, xm = ws.bx + ws.d * (0.7 + 0.45 * k);
              G.pl([[ws.bx, ws.y], [xm, ws.y], [xm, r.y], [xe, r.y]], 'SPLITTER', { lw: 0.13 }); if (!k || P.m.outs1) dot(ws.bx, ws.y); /* (its outputs leave one point: one dot) */ dot(xe, r.y); if (e) tagged(LL ? K(id, r.c) + '|f' + r.f : null, () => fOut('F' + r.f)); }
            else if (e) { tagged(LL ? K(id, r.c) + '|f' + r.f : null, () => fOut('F' + r.f)); if (np) G.tx(fromLeft ? x0 + 2.2 : x0 + BW - 2.2, r.y, 'PORT TBF', 0.7, 'FIBER_USED', { al: fromLeft ? 'l' : 'r', va: 'm' }); /* ([E76] its port not chosen yet: said) */ }
            G.pt = null; return; }
          toPort(r, FL(r.lk)); G.tx(xt, r.ty, rowTx(r), 0.7, 'FIBER_USED', { al: fromLeft ? 'l' : 'r', va: 'm' });
          const e = endPt.get(K(id, r.c) + '|' + r.f); if (!e) { G.pt = null; return; }
          conn(e, FL(r.lk)); tagged(LL ? K(id, r.c) + '|f' + r.f : null, () => fOut('F' + r.f)); G.pt = null;
        });
        /* its name and FDU block: above the box at the start of the work; beside it at a far end; above or under it where a cable goes on
           from it (a dummy NAP the route goes on from), never over that cable */
        const name = nameOf(id, pt), st = 1.25 * 1.5, hB = (name.length - 1) * st, wN = Math.max(...name.map(t => textW(typeof t === 'string' ? t : t.s, 1.25, typeof t !== 'string')));
        const above = (T, dd) => T.txs(x0, b.top + 2 + dd + hB, name, 1.25, lay, { gap: 1.5, pc: 'r' }), below = (T, dd) => T.txs(x0, b.top - b.h - 2.6 - dd, name, 1.25, lay, { gap: 1.5, pc: 'r' }); /* ([E56] pieces) */
        const right = T => T.txs(x0 + BW + 3, b.top - 1.2, name, 1.25, lay, { gap: 1.5, pc: 'r' }), leftOf = T => T.txs(x0 - 3 - wN, b.top - 1.2, name, 1.25, lay, { gap: 1.5, pc: 'r' });
        const cands = nmR(id, name, lay).concat(left ? [T => above(T, 0), T => below(T, 0), T => above(T, 6), T => below(T, 6), leftOf] : O.length ? [T => above(T, 0), T => below(T, 0), T => above(T, 6), T => below(T, 6), T => above(T, 14), T => below(T, 14)] : CP ? [T => above(T, 0), T => below(T, 0), right, T => above(T, 6), T => below(T, 6)] : [right, T => above(T, 0), T => below(T, 0), T => above(T, 6), T => below(T, 6)]);
        labels.push({ set: { u: 'pt:' + id, ow: 'n:' + id }, cands });
        /* [E58] its PORT NOTES: beside it (under its name at a far end), else under or over it (placed after the future cables' notes) */
        /* (beta 7.57, E22, the owner: "a long reserve-port note prints as one line past its box") each note wrapped to its box's width (as wide as
           PORT NOTES at least): a long one on as many lines as it needs, under the one before, on the drawing and in the PDF and the DXF */
        const pnL = P.m.noTerm ? [] : pNotes(id).flatMap(s => wrap(s, 1.0, Math.max(BW, textW('PORT NOTES', 1.0, true))));
        if (pnL.length) { const t = [{ s: 'PORT NOTES', o: { bold: true } }].concat(pnL), sN = 1.5, hT = (t.length - 1) * sN, wT = Math.max(...t.map(q => textW(typeof q === 'string' ? q : q.s, 1.0, typeof q !== 'string'))), o = { gap: 1.5 };
          const RR = !!R, Rt = dd => T => T.txs(x0 + BW + 3, b.top - 1.2 - dd, t, 1.0, 'TEXT', o), Lf = dd => T => T.txs(x0 - 3 - wT, b.top - 1.2 - dd, t, 1.0, 'TEXT', o);
          const Bl = dd => T => T.txs(x0, b.top - b.h - 2.6 - dd, t, 1.0, 'TEXT', o), Ab = dd => T => T.txs(x0, b.top + 2 + dd + hT, t, 1.0, 'TEXT', o);
          PN.push({ set: { ow: 'n:' + id, pc: 'pn' }, cands: (RR ? [Bl(0)] : []).concat([Rt(0), Rt(hB + 3), Rt(hB + 7), Bl(0), Lf(0), Lf(hB + 3), Bl(5), Ab(0), Ab(6), Bl(12), Ab(14), Rt(b.h)]) }); }
      });
      /* future legs: a short grey bundle from the new FDU, xx-xx, no splices */
      const futS = new Map(); /* (beta 7.57, E2: a future cable's note by where the cable goes) */
      P.futures.forEach(x => {
        const id = x.from; if (!pos.has(id) || !isEnd(id)) return;
        const b = boxes.get(id), k = P.futures.filter(y => y.from === id).indexOf(x), xs = pos.get(id).x + bwx(id) / 2 - GAP + k * 7, yb = b.top - b.h, L = 9 + k * 4;
        for (let j = 0; j < 3; j++) G.ln(xs + j * GAP, yb, xs + j * GAP, yb - L, 'FOC_FUTURE');
        const t = ['xx-xx · FUTURE FOC' + (x.name ? ' ' + x.name : '') + ' → ' + up(P.label(x.to)), (P.stage === 'built' ? 'NOT YET BUILT' : 'SECOND CABLE, LATER') + ' · NO SPLICES'];
        labels.push({ set: { ow: 'n:' + id, pc: 'u.' + twinOf(futS.get(id) || futS.set(id, new Map()).get(id), x.to), opc: 'u' + k }, cands: [0, 4, 8, 14].map(dd => T => T.txs(xs + 3 * GAP + 1, yb - L + 1.4 - dd, t, 1.0, 'NOTE', { gap: 1.5 })).concat([T => T.txs(xs - 1, yb - L - 1.6, t, 1.0, 'NOTE', { gap: 1.5, al: 'r' })]) });
      });
      labels.push(...PN);
      /* the labels, each where it meets nothing drawn so far */
      /* [E20] the lane ends still without a label: theirs beside the line, just outside the closure's ellipse, the bypass's panel or the box */
      if (LL) {
        const have = new Set(G.p.filter(q => q.k === 'tx' && q.lnk).map(q => q.lnk));
        LE.forEach(e => {
          if (have.has(e.key)) return; have.add(e.key);
          const q = pos.get(e.X), A = e.side === 'A', x = isByp(P, e.X) ? q.x + (A ? RX - 1 : -RX + 1) : !isEnd(e.X) ? q.x + (A ? RX + 1 : -RX - 0.6) : A ? q.x + bwx(e.X) + 0.5 : q.x - 0.5;
          /* [E39] (item 75) a fiber of this build passing an existing closure uncut: its number red, as this build's */
          const bld = e.ln.rest == null && (P.byId.get(e.X) || {}).status === 'existing' && typ(e.X) === 'closure';
          tagged(e.key, () => fnum(G, x, e.pt[1], e.ln.rest == null ? laneTxAt(e.X, e.c, e.ln) : ownT(e.X, e.ln), A ? 'l' : 'r', bld ? 'SITE_NEW' : undefined));
        });
        G.laneEnds = LE.map(e => ({ key: e.key, tx: laneTxAt(e.X, e.c, e.ln), X: e.X }));
      }
      const LH = { hint: (P.m.edits && P.m.edits.det && P.m.edits.det['@lh']) || null, pick: {} }; (P.lblPick = P.lblPick || {}).det = LH.pick; /* [E48] */
      const pl = placer(G, true, LH, keepB);
      labels.forEach(l => pl.put(l.cands, l.set, l.fix));
      if (R) { const ck = [...R.cab.values()].map(k => k.kind); P.detHas = { cab: 1, one: ck.some(k => k !== 'row'), tag: ck.indexOf('flag') >= 0, cap: hasCap, dot: G.p.some(q => q.k === 'ci' && q.lay === 'SPLICE_NEW'), cut: G.p.some(q => q.k === 'pl' && q.dash), split: G.p.some(q => q.k === 'fl' && q.lay === 'SPLITTER'), free: nodes.some(id => freeSpl(id)) }; } /* ([E76] what its legend is to name) */
      G.fo = FO; return G;
    };
    let G = null, left = [];
    /* ([E14] which cables' rows follow their fibers: none if port order crosses no more; else, one by one, those that cross less when freed) */
    let free = null; P.rowsFollow = [];
    const pick = (a, b, c) => {
      if (P.m.noLanes || P.m.noPortOrder || P.m.forcePort || !fduC.length) return new Set();
      const nx = f => fiberCrossings(drawAll(a, b, c, f).p).length, x0 = nx(new Set()); if (!x0) return new Set();
      /* (demo 5: one by one even when freeing all of them would not help: one end's rows may be enough, e.g. a long main straight spliced) */
      const all = new Set(fduC), xa = nx(all);
      const cur = new Set(); let best = x0; fduC.forEach(cb => { const t = new Set(cur); t.add(cb); const x = nx(t); if (x < best) { best = x; cur.add(cb); } }); return xa < best ? all : cur;
    };
    /* ([E22] the tight boxes first; where words still meet, the boxes as wide as before (a dummy NAP's turns inside need the room), then wider) */
    let par3 = null;
    let fewest = null, FDc = null; P.detFold = null; P.detFit = null;
    /* [E76] in rows from 7.71 on: as kept, while everything on them has its room; else laid out: on the fewest sheets, its words as large as those allow */
    if (R2) {
      const kf = ED0['@fold'], kept = kf && typeof kf === 'object' && kf.v === 2 && Array.isArray(kf.rows) && +kf.s > 0 ? kf : null, want = Array.isArray(ED0['@fit']) ? ED0['@fit'].map(v => Math.max(1, Math.min(8, Math.round(+v) || 1))) : P.detText > 0 ? null : [1, 1], s0 = 0.93 * (P.detText || 1.5) / 0.7;
      let L0 = null, LY = kept ? keepR2(kept, MV.size + CMV.size > 0) || keepR2(kept, false, true) : null;
      if (!LY && kept) { LY = layR2(+kept.s, kept.k); if (LY && LY.rows.some(r => r.x.some(x => x < 0))) LY = null; if (W3 && LY && LY.r > 1 && !want) { L0 = LY; LY = null; } } /* ([E80] laid out again anyway, nothing by hand: on fewer sheets where a little smaller words allow it) */
      if (!LY) for (const f of want ? [2.2, 2, 1.8, 1.6, 1.45, 1.3, 1.15, 1, 0.9, 0.8, 0.7, 0.6, 0.52, 0.45, 0.39, 0.34, 0.3, 0.26, 0.22, 0.18, 0.15] : [1.5, 1.35, 1.2, 1.1, 1]) { const o = layR2(s0 * f, want ? want[0] : 1); if (!o) continue; if (want) { LY = o; if (o.r <= want[1] && !o.big) { o.r = want[1]; break; } } else if (!LY || costR2(o) < costR2(LY)) LY = o; }
      if (L0 && !(LY && LY.r < L0.r && !LY.big)) LY = L0;
      if (LY && !kept && want && want[0] * want[1] > 1 && !LY.big) { const g = LY.s / s0; for (const q of [1.12, 1.09, 1.06, 1.03]) { const o = layR2(s0 * g * q, want[0]); if (o && o.r <= want[1] && !o.big) { o.r = want[1]; LY = o; break; } } } /* (Fit on more than one sheet: the sizes between the steps too, so its words are as large as those sheets allow) */
      if (LY.big && !want && !kept) for (const f of [0.9, 0.8, 0.7, 0.6]) { const o = layR2(s0 * f, 1); if (o && costR2(o) < costR2(LY)) LY = o; if (!LY.big) break; } /* (a point with very many fibers: a little smaller, so that no sheet cuts through it) */
      par3 = [96, 18, 6]; FDc = { LY, s: LY.s }; const nx = f => fiberCrossings(drawAll(...par3, f, null, null, FDc).p).length; free = new Set();
      if (!P.m.noLanes && !P.m.noPortOrder && !P.m.forcePort && fduC.length) { let best = nx(free); if (best) { const all = new Set(fduC), xa = nx(all), cur = new Set(); if (fduC.length <= 24) fduC.forEach(cb => { const t = new Set(cur); t.add(cb); const x = nx(t); if (x < best) { best = x; cur.add(cb); } }); free = xa < best ? all : cur; } }
      G = drawAll(...par3, free, null, null, FDc); left = clashes(G.p, true); P.detIt = 0; { const w = {}, w0 = kept && kept.w || {}; CMV.forEach((v, key) => { const n = P.r2N && P.r2N[key]; if (n) w[key] = +w0[key] > 0 ? +w0[key] : n; }); const m0 = LY.m || {}, m = {}; Object.keys(w).forEach(key => { if (key in m0) m[key] = m0[key]; }); if (Object.keys(w).length) { LY.w = w; LY.m = m; } else { delete LY.w; delete LY.m; } } /* (w: how many lanes a bundle moved by hand had then; m: where its oval stood, by its two points) */
      P.detFold = LY; P.detFit = kept && Array.isArray(ED0['@fit']) ? null /* (boxes moved by hand, on a set number of sheets: fitted to them as it is) */ : { s: LY.s, px: AREA.x0, py: AREA.y1, c: LY.k, r: LY.r, rows: true };
    } else for (let it = 0; it < 6; it++) { const a = 96 * (1 + 0.2 * it), b = 18 + 12 * it, c = 6 + 2.5 * it; if (!free) free = pick(a, b, c); G = drawAll(a, b, c, free); par3 = [a, b, c]; left = clashes(G.p, true); P.detIt = it; if (!left.length) break;
      if (!fewest || left.length < fewest.n) fewest = { n: left.length, it, par3, BW, free };
      if (ROWS && it >= 2 && it - fewest.it >= 2) break; /* ([E75] wider twice for nothing: no wider) */
      if (!it && BW < BWw) { BW = BWw; free = null; ordMemo.clear(); it--; } }
    /* [E66] none clear: the spacing with the fewest meetings (the tighter of two as good), not the widest tried */
    if (!R2 && left.length && fewest && (fewest.n < left.length || (ROWS && par3 && fewest.par3[0] < par3[0])) && !P.m.noFewest) { /* ([E75] the tightest of those as good: it stayed at the widest tried when all were alike, over twice as wide) */
      if (BW !== fewest.BW) { BW = fewest.BW; ordMemo.clear(); }
      free = fewest.free; par3 = fewest.par3; G = drawAll(par3[0], par3[1], par3[2], free); left = clashes(G.p, true); P.detIt = fewest.it;
    }
    /* [E46] the spacing settled as the plan lays it (so a move never changes where the others are); then drawn with the moves */
    /* [E75] the drawing in rows: kept so (edits.det['@fold'], written by the page as the drawing is kept: { k: sheets wide, s: its scale, rows: [[each row's
       points]…] }; a point added since is in the row of the one before it), or, too long for one sheet, laid out for the fewest sheets: 1 to 4 sheets
       wide, its words from half as large again down to the smallest that may print (P.fitN: how many sheets a drawing takes as one row). On a set
       number of sheets (the page's Fit to c × r; all on one sheet: P.fit1): in the rows that print its words the largest. plan.detFold: what was used */
    if (ROWS && !R2 && par3 && G) {
      const kf = ED0['@fold'], keep = kf && typeof kf === 'object' && Array.isArray(kf.rows) && +kf.s > 0 ? kf : null, ext = rowExt(G, par, String), leg = P.detLeg || 0, pinned = !!ED0['@pin'];
      const dry = (k, s) => drawAll(par3[0], par3[1], par3[2], free, null, null, { k, s, cut: null, ext, leg, dry: true });
      if (keep) { const rowOf = new Map(), cut = [], Q = [root]; keep.rows.forEach((L, i) => (Array.isArray(L) ? L : []).forEach(id => rowOf.set(String(id), i)));
        while (Q.length) { const u = Q.shift(); kids.get(u).forEach(x => { const id = String(x.id); if (!rowOf.has(id)) rowOf.set(id, rowOf.get(String(u))); else if (rowOf.get(id) !== rowOf.get(String(u))) cut.push(x.id); Q.push(x.id); }); }
        FDc = { k: Math.max(1, Math.round(+keep.k) || 1), s: +keep.s, cut, ext, leg }; }
      else if (P.fitN && !pinned && nodes.length > 2) {
        const row1 = block({ p: G.p }), want = Array.isArray(ED0['@fit']) ? ED0['@fit'].map(v => Math.max(1, Math.min(8, Math.round(+v) || 1))) : P.detText > 0 ? null : [1, 1], one = want ? 0 : P.fitN(row1), s1 = want ? P.fitS(row1, want) : 0, s0 = 0.93 * (P.detText || 1.5) / 0.7; let best = null;
        if (want || one > 1) for (const k of want ? [want[0]] : [1, 2, 3, 4]) for (const f of want ? [2.2, 2, 1.8, 1.6, 1.45, 1.3, 1.15, 1, 0.9, 0.8, 0.7, 0.6, 0.52, 0.45, 0.39, 0.34, 0.3, 0.26, 0.22] : [1.5, 1.35, 1.2, 1.1, 1]) {
          if (want && (best || s0 * f <= s1 * 1.05)) break;
          const o = dry(k, s0 * f), n = k * o.pages; if (!o.cut.length || (want ? o.pages > want[1] : n >= one)) continue;
          if (!best || n < best.n || (n === best.n && f > best.f + 1e-9)) best = { n, f, k, s: s0 * f, cut: o.cut, pages: want ? want[1] : o.pages }; }
        if (best) FDc = { k: best.k, s: best.s, cut: best.cut, ext, leg, pages: best.pages };
      }
      if (FDc) { G = drawAll(par3[0], par3[1], par3[2], free, null, null, FDc); left = clashes(G.p, true); P.detFold = { k: FDc.k, s: +FDc.s.toFixed(5), rows: G.fo.rowL };
        const bb = primBox(G.p); if (!(keep && Array.isArray(ED0['@fit']))) P.detFit = { s: FDc.s, px: AREA.x0 + FDc.s * (1.5 + bb[0]), py: AREA.y1 + FDc.s * bb[3], c: FDc.k, r: FDc.pages || G.fo.pages, rows: true }; }
    }
    let G0 = null; P.detMoved = false; if ((MV.size || CMV.size) && par3) { G0 = G; G = drawAll(par3[0], par3[1], par3[2], free, MV.size ? MV : null, CMV, FDc); left = clashes(G.p, true); P.detMoved = true; } /* ([E51] a bundle's move too) */
    P.rowsFollow = [...free].map(c => ({ key: c.key, name: c.name, at: [c.from, c.to].filter(id => termAt(id, c)), other: [c.from, c.to].filter(id => !termAt(id, c)) }));
    P.detClash = left.length; P.laneEnds = (G && G.laneEnds) || []; { const bb = primBox(G.p); P.detSize = [Math.round(bb[2] - bb[0]), Math.round(bb[3] - bb[1])]; P.detMinH = Math.min(...G.p.filter(q => q.k === 'tx').map(q => q.h)); } if (!P.m.noPortDest) P.portDest = [...destOf(P).at.entries()].map(([k, d]) => ({ at: k, id: d.id, port: d.port, leg: d.leg, txt: d.txt })); P.detClashOf = left.slice(0, 12).map(c => [c.a.p.k + ':' + (c.a.p.s || c.a.p.lay), c.b.p.k + ':' + (c.b.p.s || c.b.p.lay)]); /* (demo: what still meets) */
    /* ([E76] in rows from the first sheet's top left corner, whatever is on it) */
    if (R2) { const bb = primBox(G.p); return [{ w: Math.max(1, bb[2]), h: Math.max(1, -bb[1]), prims: G.p, title: 'SPLICING DETAILS' }]; }
    /* ([E46] kept where it is (edits.det['@pin']): the drawing's origin is the one laid without the moves, so a move moves that box alone) */
    if (G0 && ED0['@pin']) { const b0 = primBox(G0.p), b1 = primBox(G.p); return [{ w: b1[2] - b0[0], h: b0[3] - b1[1], prims: xf(G.p, 1, -b0[0], -b0[3]), title: 'SPLICING DETAILS' }]; }
    return [block(G, 'SPLICING DETAILS')];
  }
  /* [E75] how far each point reaches above and below its middle on a detailed drawing in one row, its box and its words (then with the words and the bundle of
     the cable that reaches it): id → [top, foot, top with its cable, foot with it]; par: each point's { u, c } */
  function rowExt(G, par, S) {
    const pos = G.fo.pos, byC = new Map(), out = new Map(); par.forEach((p, id) => { if (p) byC.set(S(p.c.key), id); });
    G.p.forEach(q => { const m = /^(pt|n|cab|c|clbl):(.*)$/s.exec(S(q.ldr || q.u || q.ow || '')) || /^(port):([^:]*(?:~nap2?)?)/.exec(S(q.pt || '')); if (!m) return;
      const cab = m[1] === 'cab' || m[1] === 'c' || m[1] === 'clbl', id = cab ? byC.get(m[2]) : m[2], p = pos.get(id); if (!p) return; const b = primBox([q]), e = out.get(id) || [6, -6, 6, -6], i = cab ? 2 : 0;
      e[i] = Math.max(e[i], b[3] - p.y); e[i + 1] = Math.min(e[i + 1], b[1] - p.y); out.set(id, e); });
    return out;
  }
  /* the fiber lines that cross each other (two lines of one polyline never count) */
  function fiberCrossings(prims) {
    const FB = new Set(['FIBER', 'FIBER_USED', 'FIBER_RESERVED', 'FIBER_ACTIVE', 'FIBER_SPARE', 'FIBER_NEW']), segs = [], X = [];
    prims.forEach((p, pi) => { if (p.k !== 'pl' || !FB.has(p.lay)) return; for (let i = 1; i < p.pts.length; i++) { const a = p.pts[i - 1], b = p.pts[i]; segs.push({ a, b, pi, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }); } });
    for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i], t = segs[j]; if (t.x0 > s.x1 || t.x1 < s.x0 || t.y0 > s.y1 || t.y1 < s.y0 || s.pi === t.pi) continue; /* ((beta 7.70) side by side: they cannot cross) */
      const r0 = s.b[0] - s.a[0], r1 = s.b[1] - s.a[1], q0 = t.b[0] - t.a[0], q1 = t.b[1] - t.a[1], den = r0 * q1 - r1 * q0; if (Math.abs(den) < 1e-9) continue;
      const w0 = t.a[0] - s.a[0], w1 = t.a[1] - s.a[1], u = (w0 * q1 - w1 * q0) / den, v = (w0 * r1 - w1 * r0) / den;
      if (u > 1e-6 && u < 1 - 1e-6 && v > 1e-6 && v < 1 - 1e-6) { const x = s.a[0] + u * r0, y = s.a[1] + u * r1; if (!X.some(o => Math.abs(o[0] - x) < 0.05 && Math.abs(o[1] - y) < 0.05)) X.push([x, y]); }
    }
    return X;
  }
  /* a legend in rows: each item a 12 mm symbol and its words; a row ends before maxW (mm). Returns a block with .rows */
  function flowLegend(items, maxW) {
    const G = new Gfx(); G.tx(0, 6, 'LEGEND:', 2.2, 'LEGEND', { bold: true });
    let x = 0, row = 0;
    items.forEach(([draw, t]) => {
      const w = 15 + textW(t, 2); if (x > 0 && x + w > maxW) { x = 0; row++; }
      const y = -row * 6; draw(G, x, y); G.tx(x + 15, y, t, 2, 'LEGEND', { va: 'm' }); x += w + 9;
    });
    const b = block(G); b.rows = row + 1; return b;
  }
  /* a splice made by this work: a red dot (hollow for a leg spliced only) */
  const newSplice = (G, x, y) => G.ci(x + 6, y, 0.7, 'SPLICE_NEW', { fill: true });
  /* [E76] the detailed drawing's legend, laid out in rows (beta 7.71): only what is on the drawing, each symbol as it is drawn there (a new ODF, a NAP box and a dummy NAP looked
     alike; the cable's oval, its tag, a fiber's end and the splitters were not in it) */
  function rowsLegend(P, maxW) {
    const H = P.detHas || { cab: 1, tag: 1, cap: 1, cut: 1, dot: 1, many: 1 }, ends = P.pts.filter(p => p.type !== 'closure' && !isByp(P, p.id)), look = k => P.legs.some(l => !l.bad && l.look === k && (k === 'future' || l.routed));
    const is = (f, ex) => P.pts.some(p => f(p) && !isByp(P, p.id) && (p.status === 'existing') === ex), clo = p => p.type === 'closure' && !p.meet, odf = p => p.type === 'site', dn = p => p.type === 'dnap' && !p.nap, nap = p => p.type === 'dnap' && !!p.nap, used = c => new Set(c.links.flatMap(l => l.f)).size;
    const live = !P.m.noTerm && ([...P.sites.values()].some(s => s.existing && !s.tbc && s.before.length && s.term.some(t => t.ports.some(q => s.before.indexOf(q) >= 0))) || P.cables.some(c => c.status === 'existing' && c.live.length)), newL = P.cables.some(c => c.status !== 'existing'), tl = newL ? 'SITE_NEW' : 'SITE_EXIST';
    const ln = (lay, lw) => (G, x, y) => G.ln(x - 6, y, x + 6, y, lay, lw ? { lw } : undefined), box = (lay, t) => (G, x, y) => { G.rect(x - 4.5, y - 2.4, 9, 4.8, lay, { lw: 0.5 }); if (t) G.tx(x, y, t, 1.5, lay, { al: 'c', va: 'm', bold: true }); }, napB = lay => (G, x, y) => { G.rect(x - 4.5, y - 2.4, 9, 4.8, lay, { lw: 0.5 }); wedgeIc(G, x - 2.4, y - 0.4, true); };
    const wedgeIc = (G, x, y, on) => { const Q = [[x, y], [x + 4.4, y + 1.6], [x + 4.4, y - 1.6]]; if (on) G.fl(Q, 'SPLITTER', { col: { rgb: '#161616', aci: 8 } }); G.pl(Q, 'SPLITTER', { close: true, lw: 0.12 }); };
    const spl = ends.filter(p => p.nap), items = [].concat(
      H.cab ? [[(G, x, y) => { ellipse(G, x, y, 1.3, 2.5, tl); [1.2, 0, -1.2].forEach(d => G.ln(x - 6, y + d, x + 6, y + d, newL ? 'FIBER_NEW' : 'FIBER_SPARE')); }, 'ONE CABLE: ITS FIBERS SIDE BY SIDE']] : [],
      H.one ? [[(G, x, y) => { G.pl([[x - 6, y + 1.3], [x - 4, y + 1.3], [x - 2, y]], newL ? 'FIBER_NEW' : 'FIBER_SPARE', {}); G.ln(x - 6, y, x - 2, y, newL ? 'FIBER_NEW' : 'FIBER_SPARE'); G.pl([[x - 6, y - 1.3], [x - 4, y - 1.3], [x - 2, y]], newL ? 'FIBER_NEW' : 'FIBER_SPARE', {}); G.ln(x - 2, y, x + 6, y, tl, { lw: 0.5 }); }, 'THE SAME CABLE, DRAWN AS ONE LINE']] : [],
      H.tag ? [[(G, x, y) => { G.pl([[x - 1.9, y + 2.2], [x + 1.9, y + 2.2], [x + 1.9, y - 1.1], [x, y - 2.6], [x - 1.9, y - 1.1]], tl, { close: true, lw: 0.3 }); G.tx(x, y + 0.2, 'A', 2, tl, { al: 'c', va: 'm', bold: true }); }, 'CABLE GOES ON AT THE SAME LETTER']] : [],
      P.cables.some(c => c.status !== 'existing' && used(c)) ? [[ln('FIBER_USED'), 'WORKING FIBER (PROPOSED)']] : [], P.cables.some(c => c.status !== 'existing' && c.size > used(c)) ? [[ln('FIBER_NEW', 0.3), 'NEW CABLE, SPARE FIBERS (PROPOSED)']] : [],
      P.cables.some(c => c.status === 'existing') ? [[ln('FIBER_SPARE', 0.3), 'EXISTING SPARE FIBERS']] : [], live ? [[ln('FIBER_ACTIVE', 0.3), 'ACTIVE FIBERS (LIVE, OTHER SERVICES)']] : [],
      H.dot ? [[(G, x, y) => { G.ln(x - 6, y, x + 6, y, 'FIBER_USED'); G.ci(x, y, 0.7, 'SPLICE_NEW', { fill: true }); }, 'NEW SPLICE']] : [], look('spliced') ? [[(G, x, y) => { G.ln(x - 6, y, x + 6, y, 'FIBER_RESERVED'); G.ci(x, y, 0.7, 'SPLICE_NEW'); }, 'SPLICED ONLY, FOR FUTURE TESTING']] : [],
      H.cap ? [[(G, x, y) => { G.ln(x - 6, y, x + 3, y, newL ? 'FIBER_NEW' : 'FIBER_SPARE', { lw: 0.3 }); G.ln(x + 3, y - 1, x + 3, y + 1, newL ? 'FIBER_NEW' : 'FIBER_SPARE', { lw: 0.3 }); }, 'FIBERS NOT SPLICED: THEY END HERE']] : [],
      H.cut ? [[(G, x, y) => { G.ln(x - 6, y, x + 6, y, newL ? 'FIBER_NEW' : 'FIBER_SPARE'); G.p[G.p.length - 1].dash = true; }, 'FIBERS NOT CUT AT A NAP BOX']] : [],
      is(clo, false) ? [[(G, x, y) => ellipse(G, x, y, 5, 2.5, 'SITE_NEW'), 'PROPOSED CLOSURE']] : [], is(clo, true) ? [[(G, x, y) => ellipse(G, x, y, 5, 2.5, 'SITE_EXIST'), 'EXISTING CLOSURE']] : [],
      is(odf, false) ? [[box('SITE_NEW', 'ODF'), 'NEW ODF']] : [], is(odf, true) ? [[box('SITE_EXIST', 'ODF'), 'EXISTING ODF']] : [], is(nap, false) ? [[napB('DNAP_NEW'), 'PROPOSED NAP BOX']] : [], is(nap, true) ? [[napB('DNAP_EXIST'), 'EXISTING NAP BOX']] : [],
      is(dn, false) ? [[box('DNAP_NEW', 'DN'), 'DUMMY NAP (SMALL CELL)']] : [], is(dn, true) ? [[box('DNAP_EXIST', 'DN'), 'EXISTING DUMMY NAP (SMALL CELL)']] : [],
      spl.length && (!P.detHas || H.split) ? [[(G, x, y) => wedgeIc(G, x - 2.2, y, true), 'SPLITTER, ITS INPUT FIBER SET']] : [], spl.length && (!P.detHas || H.free) ? [[(G, x, y) => wedgeIc(G, x - 2.2, y, false), 'SPLITTER, NO INPUT FIBER YET']] : [],
      look('future') ? [[ln('FOC_FUTURE'), P.stage === 'built' ? 'FUTURE FOC (NOT BUILT)' : 'FUTURE FOC (LATER)']] : []);
    return gridLegend(items, maxW || AREA.x1 - AREA.x0, 1, noLink(P) ? 'NO CONNECTION SET YET: EVERY FIBER IS SHOWN AS SPARE' : '');
  }
  function accessDetLegend(P, maxW) {
    if (P.m.detRows >= 2) return rowsLegend(P, maxW);
    const has = t => P.pts.some(p => p.type === t), look = k => P.legs.some(l => !l.bad && l.look === k && (k === 'future' || l.routed));
    const spliced = [...P.nodeSp.values()].some(a => a.length);
    const sym = {
      wf: (G, x, y) => G.ln(x, y, x + 12, y, 'FIBER_USED'), sf: (G, x, y) => G.ln(x, y, x + 12, y, P.m.noColours ? 'FIBER' : 'FIBER_SPARE'), af: (G, x, y) => G.ln(x, y, x + 12, y, 'FIBER_ACTIVE'),
      nf: (G, x, y) => G.ln(x, y, x + 12, y, 'FIBER_NEW'), ns: newSplice,
      rf: (G, x, y) => { G.ln(x, y, x + 12, y, 'FIBER_RESERVED'); G.ci(x + 6, y, 0.7, 'SPLICE_NEW'); }, fu: (G, x, y) => G.ln(x, y, x + 12, y, 'FOC_FUTURE'),
      pc: (G, x, y) => ellipse(G, x + 6, y, 5, 2.6, 'SITE_NEW'), ec: (G, x, y) => ellipse(G, x + 6, y, 5, 2.6, 'SITE_EXIST'),
      no: (G, x, y) => G.rect(x + 3, y - 2.6, 6, 5.2, 'SITE_NEW', { lw: 0.5 }), eo: (G, x, y) => G.rect(x + 3, y - 2.6, 6, 5.2, 'SITE_EXIST', { lw: 0.5 }), dn: (G, x, y) => G.rect(x + 3, y - 2.6, 6, 5.2, 'DNAP_NEW', { lw: 0.5 }),
      de: (G, x, y) => G.rect(x + 3, y - 2.6, 6, 5.2, 'DNAP_EXIST', { lw: 0.5 })
    };
    /* ([E62] stage 34, item 115: every kind on the sheet in the legend; an existing dummy NAP (blue) its own entry) */
    const dnS = st => P.pts.some(p => p.type === 'dnap' && (p.status === 'existing') === st);
    const live = !P.m.noTerm && ([...P.sites.values()].some(s => s.existing && !s.tbc && s.before.length && s.term.some(t => t.ports.some(q => s.before.indexOf(q) >= 0))) || (!P.m.noColours && P.cables.some(c => c.status === 'existing' && c.live.length)));
    const used = c => new Set(c.links.flatMap(l => l.f)).size, newSpare = !P.m.noColours && P.cables.some(c => c.status !== 'existing' && c.size > used(c)), exSpare = P.m.noColours || P.cables.some(c => c.status === 'existing');
    const items = [['wf', P.m.noColours ? 'WORKING FIBER' : 'WORKING FIBER (PROPOSED)']].concat(newSpare ? [['nf', 'NEW CABLE, SPARE FIBER (PROPOSED)']] : []).concat(exSpare ? [['sf', P.m.noColours ? 'SPARE FIBER' : 'EXISTING SPARE FIBER']] : []).concat(live ? [['af', 'ACTIVE FIBER (LIVE, OTHER SERVICES)']] : []).concat(spliced ? [['ns', 'NEW SPLICE']] : []).concat(look('spliced') ? [['rf', 'SPLICED ONLY, FOR FUTURE TESTING']] : [])
      .concat([['pc', 'PROPOSED CLOSURE'], ['ec', 'EXISTING CLOSURE'], ['no', 'NEW ODF'], ['eo', 'EXISTING ODF']]).concat(dnS(false) ? [['dn', 'DUMMY NAP (SMALL CELL)']] : []).concat(dnS(true) ? [['de', 'EXISTING DUMMY NAP (SMALL CELL)']] : [])
      .concat(look('future') ? [['fu', P.stage === 'built' ? 'FUTURE FOC (NOT BUILT)' : 'FUTURE FOC (LATER)']] : []);
    return flowLegend(items.map(([k, t]) => [sym[k], t]), maxW || AREA.x1 - AREA.x0);
  }

  /* ======================================================================================================
     BROADBAND (OLT / ODN)
     model: { olt: {name, code, odf, odfSize}, feeder: {use, name, size, closure, first},
              mains: [{id, name, size, closure, first}], naps: [{main, line, ports: 8|16, pole, poleType}], demand }
     A main is a distribution cable to a closure; from the closure 6F drop cables carry up to five lines each (fibers 2 to 6, fiber 1 spare).
     A line is one fiber of the main: a 1:4 splitter in its first NAP (N01), a 1:8 for every 8 ports. Outputs 3 (and 4) feed N01's own 1:8s,
     outputs 1, 2 (then 4) go on along the drop to the line's next NAPs.
     ====================================================================================================== */
  function bbPlan(m) {
    const warn = [], olt = Object.assign({ name: 'OLT', odf: 'ODF-01', odfSize: 72 }, m.olt), fd = Object.assign({ use: false, name: 'FEEDER 1', size: 144, closure: 'FEEDER CLOSURE', first: 1 }, m.feeder);
    fd.use = !!fd.use; fd.size = Math.max(6, +fd.size || 144); fd.first = Math.max(1, +fd.first || 1);
    const mains = (m.mains || []).map((x, i) => ({ id: x.id || 'm' + i, name: String(x.name || 'MAIN ' + (i + 1)).toUpperCase(), size: Math.max(6, +x.size || 72), closure: String(x.closure || 'CLOSURE ' + (i + 1)).toUpperCase(), first: Math.max(1, +x.first || 1), lines: [], lineMap: new Map() }));
    const byId = new Map(mains.map(x => [x.id, x])), taken = new Set();
    (m.naps || []).forEach((r, k) => {
      if (!r) return; const mn = byId.get(r.main) || mains[0]; if (!mn) return;
      const lab = String(r.line || '').trim().toUpperCase(); let ln = lab ? mn.lineMap.get(lab) : null;
      if (!ln) { ln = { id: lab || null, naps: [], main: mn }; mn.lines.push(ln); if (lab) { mn.lineMap.set(lab, ln); taken.add(lab); } }
      ln.naps.push({ ports: +r.ports === 8 ? 8 : 16, pole: String(r.pole || '').toUpperCase(), poleType: String(r.poleType || '').toUpperCase(), status: r.status || 'new' });
    });
    let auto = 0; mains.forEach(mn => mn.lines.forEach(ln => { if (!ln.id) { do { auto++; } while (taken.has('L' + pad(auto, 3))); ln.id = 'L' + pad(auto, 3); } }));
    let poleNo = 0, fStart = fd.first, odfNext = 1;
    mains.forEach(mn => {
      mn.drops = []; for (let d = 0; d * 5 < mn.lines.length; d++) mn.drops.push({ d, main: mn, lines: mn.lines.slice(d * 5, d * 5 + 5), distF: seq(mn.first + 6 * d, 6) });
      mn.drops.forEach(dr => dr.lines.forEach((ln, i) => { ln.drop = dr; ln.fDrop = i + 2; ln.fDist = mn.first + 6 * dr.d + 1 + i; }));
      const count = 6 * mn.drops.length; mn.distUsed = seq(mn.first, count);
      if (mn.first + count - 1 > mn.size) warn.push(mn.name + ': its ' + mn.lines.length + ' lines need fibers ' + fmtRanges(mn.distUsed) + ' but the cable has ' + mn.size + '.');
      if (fd.use) { mn.feedF = seq(fStart, count); fStart += count; mn.odfP = mn.feedF.slice(); } else { mn.odfP = seq(odfNext, count); odfNext += count; }
      mn.lines.forEach(ln => {
        ln.naps.forEach((nap, j) => { nap.id = ln.id + '_N' + pad(j + 1, 2); nap.no = ++poleNo; nap.line = ln; nap.j = j; });
        const n01 = ln.naps[0]; n01.outs = n01.ports === 16 ? [3, 4] : [3];
        const avail = [1, 2, 3, 4].filter(o => !n01.outs.includes(o));
        ln.naps.slice(1).forEach(nap => { const need = nap.ports === 16 ? 2 : 1; nap.outs = avail.splice(0, need); if (nap.outs.length < need) warn.push(nap.id + ': the line\'s 1:4 has no output left (a line serves at most 32 ports); give it its own line.'); });
        ln.spare = avail;
      });
    });
    if (fd.use && fStart - 1 > fd.size) warn.push(fd.name + ': the mains need fibers up to ' + (fStart - 1) + ' but the feeder has ' + fd.size + '.');
    const odfTop = Math.max(0, ...mains.map(mn => Math.max(0, ...mn.odfP)));
    if (odfTop > (+olt.odfSize || 0)) warn.push('ODF ' + olt.odf + ': ports up to ' + odfTop + ' are needed but it has ' + (+olt.odfSize || 0) + '.');
    /* a line's next NAPs are fed on a 6F branch from its N01: the branch's fibers 1, 2, 3 carry the 1:4's outputs in order */
    mains.forEach(mn => mn.lines.forEach(ln => { let sf = 0; ln.naps.forEach((nap, j) => { nap.via = j ? nap.outs.map(() => ++sf) : []; }); ln.subFibers = sf; }));
    const all = mains.flatMap(mn => mn.lines.flatMap(ln => ln.naps)), sum = {
      lines: mains.reduce((a, mn) => a + mn.lines.length, 0), snap: all.filter(n => n.ports === 8).length, dnap: all.filter(n => n.ports === 16).length,
      ports: all.reduce((a, n) => a + n.ports, 0), demand: +m.demand || 0
    };
    return { m, warn, olt, fd, mains, sum };
  }
  const bbSummary = (B) => [B.olt.name.toUpperCase() + (B.olt.code ? ' (' + String(B.olt.code).toUpperCase() + ')' : '') + ':', '1. NO. OF LINES (LCP, 1:4): ' + B.sum.lines, '2. NO. OF SINGLE NAP (8 PORTS): ' + B.sum.snap, '3. NO. OF DOUBLE NAP (16 PORTS): ' + B.sum.dnap, '4. DESIGNED LINES: ' + B.sum.ports, '5. DEMAND LINES: ' + (B.sum.demand || '-')];
  function splitterSym(G, x, y, kind, n) { /* the SLD's NAP symbol: a 1:4 circle, then a 1:8 triangle per 8 ports */
    let cx = x; if (kind) { G.ci(cx + 2.4, y, 2.3, 'NAP_SYM'); G.tx(cx + 2.4, y, '1:4', 1.3, 'NAP_SYM', { al: 'c', va: 'm', bold: true }); cx += 5.4; }
    for (let i = 0; i < n; i++) { G.pl([[cx, y - 2], [cx + 3.6, y], [cx, y + 2]], 'NAP_SYM', { close: true }); G.tx(cx + 1.3, y, '1:8', 0.9, 'NAP_SYM', { va: 'm' }); cx += 4.2; }
  }
  function bbSLD(B) {
    const G = new Gfx(), RH = 40, BW = 19, PITCH = 30, mains = B.mains.filter(mn => mn.lines.length);
    G.txs(0, 30, bbSummary(B).map((s, i) => i ? s : { s, o: { bold: true } }), 2.2, 'TEXT', { gap: 1.55 });
    const rows = mains.reduce((a, mn) => a + mn.drops.length, 0), top = 0, odfH = Math.max(28, mains.length * 7 + 10);
    G.tx(0, top + 3, 'ODF ' + String(B.olt.odf).toUpperCase() + ' · ' + B.olt.odfSize + 'C', 2.2, 'TEXT', { bold: true });
    G.rect(0, top - odfH, 16, odfH, 'NAP', { lw: 0.4 });
    mains.forEach((mn, i) => G.tx(8, top - 6 - i * 7, 'P' + fmtRanges(mn.odfP), 1.5, 'TEXT', { al: 'c', va: 'm' }));
    let xT, yOut = top - odfH / 2;
    if (B.fd.use) {
      G.ln(16, yOut, 50, yOut, 'CABLE', { lw: 0.7 }); G.tx(33, yOut + 2, B.fd.name.toUpperCase() + ' · ' + B.fd.size + 'C', 1.7, 'CABLE', { al: 'c' });
      G.rect(50, yOut - 8, 12, 16, 'CLOSURE_BOX'); G.tx(56, yOut + 10, String(B.fd.closure).toUpperCase(), 1.8, 'TEXT', { al: 'c', bold: true });
      mains.forEach((mn, i) => G.tx(56, yOut + 5 - i * 2.6, fmtRanges(mn.feedF) + '>' + fmtRanges(mn.distUsed), 1.05, 'TEXT', { al: 'c', va: 'm' }));
      G.ln(62, yOut, 74, yOut, 'CABLE'); xT = 74;
    } else { G.ln(16, yOut, 30, yOut, 'CABLE'); xT = 30; }
    let y = top - 4, firstY = null, lastY = yOut;
    mains.forEach(mn => {
      const yDC = y - 10; if (firstY == null) firstY = yDC;
      G.tx(xT + 2, yDC + 9, mn.name + ' · ' + mn.size + 'C · F' + fmtRanges(mn.distUsed), 2, 'CABLE', { bold: true });
      G.ln(xT, yDC, xT + 8, yDC, 'CABLE'); G.rect(xT + 8, yDC - 4, 8, 8, 'CLOSURE_BOX'); G.tx(xT + 12, yDC, String(mn.closure).replace(/CLOSURE/i, 'CL').slice(0, 9), 1.1, 'TEXT', { al: 'c', va: 'm' });
      G.tx(xT + 12, yDC - 6, mn.closure, 1.4, 'NOTE', { al: 'c' }); lastY = yDC;
      mn.drops.forEach((dr, di) => {
        const yr = yDC - di * RH; let x = xT + 46, prevEnd = di ? xT + 18 : xT + 16;
        if (di) G.ln(xT + 18, yDC - 4, xT + 18, yr, 'CABLE');
        G.tx(xT + 20, yr + 6.6, 'DROP ' + (dr.d + 1), 1.7, 'CABLE', { bold: true });
        dr.lines.forEach((ln, li) => {
          const rest = dr.lines.slice(li); G.ln(prevEnd, yr, x, yr, 'CABLE');
          G.tx((prevEnd + x) / 2, yr + 1.6, '[6FOC ' + rest[0].id + (rest.length > 1 ? '-' + rest[rest.length - 1].id : '') + ' / F' + rest[0].fDrop + (rest.length > 1 ? '-F' + rest[rest.length - 1].fDrop : '') + ']', 1.1, 'CABLE', { al: 'c' });
          ln.naps.forEach((nap, j) => {
            if (j) { G.ln(x - PITCH + BW, yr, x, yr, 'CABLE'); G.tx(x - (PITCH - BW) / 2, yr + 1.6, nap.via.length ? 'F' + nap.via.join('-F') : '', 1.2, 'FIBER_USED', { al: 'c' }); }
            G.frect(x, yr - 15, BW, 24, 'HILITE', { col: { rgb: '#ffffff', aci: 7 } }); G.rect(x, yr - 15, BW, 24, 'NAP', { lw: 0.3 });
            if (!j) { G.tx(x + 1.2, yr + 6.5, ln.id, 1.8, 'FIBER_USED', { bold: true }); G.tx(x + 1.2, yr + 4.4, 'F' + ln.fDist + '-' + mn.size + 'C', 1.25, 'FIBER_USED'); G.tx(x + 1.2, yr + 2.6, 'F' + ln.fDrop + '-6C', 1.25, 'FIBER_USED'); }
            splitterSym(G, x + 1.6, yr - 0.6, !j, nap.ports / 8);
            G.txs(x + BW / 2, yr - 5.6, [{ s: nap.id, lay: 'FIBER_USED', o: { bold: true } }, nap.ports + ' ports', '(' + nap.no + ') ' + (nap.pole || 'NO POLE ID'), nap.poleType || ''], 1.3, 'TEXT', { al: 'c', gap: 1.55 });
            prevEnd = x + BW; x += PITCH;
          });
          x += 16;
        });
      });
      y = yDC - (mn.drops.length - 1) * RH - RH + 6;
    });
    if (firstY != null) G.ln(xT, yOut, xT, lastY, 'CABLE');
    if (!mains.length) G.tx(0, -10, 'ADD NAPS TO DRAW THE LINES.', 3, 'NOTE');
    return block(G, 'SPLICING SINGLE LINE DIAGRAM');
  }
  /* the detailed drawing, as one picture (like the reference): the ODF at the lower left, the feeder into its closure, each main as a bundle
     of fibers up to its own closure, and from there each 6F drop, numbered, through its NAPs. A line's next NAPs hang below its N01 on a 6F branch.
     All the mains are in the one drawing; build() splits it into a key map and grid sheets when its text would print too small. */
  function bbDetailed(B) {
    const mains = B.mains.filter(mn => mn.lines.length);
    if (!mains.length) { const G = new Gfx(); G.tx(0, 0, 'ADD NAPS TO DRAW THE SPLICING DETAILS.', 3, 'NOTE'); return [block(G)]; }
    return [junaBlock(B, mains, mains, null)];
  }
  const WHITE = { rgb: '#ffffff', aci: 7 };
  function junaBlock(B, sub, all, groups) {
    const G = new Gfx(), GAP = 1.1, BW = 24, PITCH = 31, SUBDY = 34, fd = B.fd, inSub = new Set(sub);
    const dropNo = new Map(); let no = 0; all.forEach(mn => mn.drops.forEach(dr => dropNo.set(dr, ++no)));
    const working = (dr, pos) => !!dr && pos >= 2 && pos <= dr.lines.length + 1;
    /* the rows: one per 6F drop, top to bottom; y is the drop's fiber 1 */
    const rows = []; let y = 0;
    sub.forEach(mn => mn.drops.forEach(dr => { const s2 = dr.lines.some(l => l.naps.length > 1); rows.push({ mn, dr, y, sub: s2 }); y -= 27 + (s2 ? SUBDY : 0) + 11; }));
    const byDrop = new Map(rows.map(r => [r.dr, r])), lowY = Math.min(...rows.map(r => r.y - 25 - (r.sub ? SUBDY : 0)));
    /* the ODF: the assigned ports one by one, the others grouped */
    const assigned = new Map(); all.forEach(mn => (fd.use ? mn.feedF : mn.odfP).forEach((p, j) => assigned.set(p, { mn, j })));
    const top = Math.max(+B.olt.odfSize || 0, ...assigned.keys(), 1), orows = [];
    /* the ports of the mains on this sheet one by one; another sheet's main and the spare ports, one row each */
    const key = p => { const a = assigned.get(p); return !a ? 'spare' : inSub.has(a.mn) ? null : a.mn.id; };
    for (let p = 1; p <= top;) {
      const k = key(p); if (k === null) { const a = assigned.get(p); orows.push({ p, a, t: 'P' + p + ' F' + (fd.use ? p : a.mn.distUsed[a.j]) }); p++; continue; }
      let q = p; while (q + 1 <= top && key(q + 1) === k) q++; const o = k === 'spare' ? null : assigned.get(p).mn;
      orows.push({ p, q, other: o, t: 'P' + (p === q ? p : p + '-' + q) + (o ? ' > ' + o.name : ' SPARE') }); p = q + 1;
    }
    const lineN = mn => 6 * mn.drops.length + (fd.use ? 2 : 0), widths = sub.map(mn => (lineN(mn) - 1) * GAP), stackH = widths.reduce((a, w) => a + w, 0) + 4 * (sub.length - 1);
    const odfH = orows.length * GAP + 6, xc = 66, rx = 18, ry = Math.max(orows.length * GAP, stackH) / 2 + 7, yc = lowY - 16 - Math.max(odfH, 2 * ry) / 2;
    orows.forEach((r, i) => { r.y = yc + odfH / 2 - 3 - i * GAP; r.live = r.a ? working(r.a.mn.drops[Math.floor(r.a.j / 6)], r.a.j % 6 + 1) : !!r.other; });
    const yOfPort = new Map(orows.filter(r => r.a).map(r => [r.p, r.y]));
    G.u = 'odf'; G.frect(0, yc - odfH / 2, 16, odfH, 'HILITE', { col: WHITE }); G.rect(0, yc - odfH / 2, 16, odfH, 'NAP', { lw: 0.45 });
    G.tx(5, yc, 'PROP. ODF', 1.5, 'TEXT', { al: 'c', va: 'm', rot: 90, bold: true });
    G.txs(8, yc + odfH / 2 + 4, [{ s: B.olt.name.toUpperCase(), o: { bold: true, nm: true } }, String(B.olt.odf).toUpperCase() + ' · ' + top + ' PORTS'], 1.3, 'TEXT', { al: 'c' }); G.u = null;
    orows.forEach(r => G.tx(15.4, r.y, r.t, 0.7, r.live ? 'FIBER_USED' : 'TEXT', { al: 'r', va: 'm' }));
    const elsewhere = groups && groups.length > 1 ? groups.filter(g => g !== sub).flat() : [];
    if (fd.use) {
      orows.forEach(r => { const end = r.a && inSub.has(r.a.mn) ? xc - 6 : xc - 10; G.ln(16, r.y, end, r.y, r.live ? 'FIBER_USED' : 'FIBER'); if (end !== xc - 6) { cap(G, end, r.y); fnum(G, end - 0.4, r.y, 'F' + (r.p === r.q || r.q == null ? r.p : r.p + '-' + r.q), 'r'); } });
      ellipse(G, 31, yc, 1.3, orows.length * GAP / 2 + 2, 'NAP');
      G.txs(31, yc - orows.length * GAP / 2 - 4.5, [{ s: String(fd.name).toUpperCase() + ' · ' + fd.size + 'C', o: { bold: true } }, 'FEEDER DISTRIBUTION CABLE'], 1.1, 'TEXT', { al: 'c' });
      G.u = 'fc'; ellipse(G, xc, yc, rx, ry, 'NAP', { lw: 0.35 });
      G.txs(xc, yc - ry - 2.6, [{ s: String(fd.closure).toUpperCase(), o: { bold: true, nm: true } }].concat(elsewhere.length ? ['ALSO ' + elsewhere.map(m => m.name).join(', ') + ': OTHER SHEET'] : []), 1.3, 'TEXT', { al: 'c' }); G.u = null;
    } else orows.forEach(r => { if (!r.a || !inSub.has(r.a.mn)) { G.ln(16, r.y, 21, r.y, r.live ? 'FIBER_USED' : 'FIBER'); cap(G, 21, r.y); } });
    /* each main: from the closure (or its ODF ports) to its own closure */
    let yS = yc + stackH / 2, xt = fd.use ? xc + 30 : 32; const P = [];
    sub.forEach((mn, k) => {
      const w = widths[k], yE = yS - w / 2; yS -= w + 4;
      const y0 = fd.use ? yE : (yOfPort.get(mn.odfP[0]) + yOfPort.get(mn.odfP[mn.odfP.length - 1])) / 2;
      P.push({ mn, w, N: lineN(mn), y0, xTurn: xt + w / 2 }); xt += w + 5;
    });
    const xD = Math.max(...P.map(p => p.xTurn + p.w / 2)) + 50, wD = 26, xs = fd.use ? xc + 6 : 16;
    P.forEach(p => {
      const mn = p.mn, rk = rows.filter(r => r.mn === mn), yEn = (rk[0].y + rk[rk.length - 1].y - 5 * GAP) / 2;
      const pts = Math.abs(yEn - p.y0) < 0.01 ? [[xs, p.y0], [xD, p.y0]] : [[xs, p.y0], [p.xTurn, p.y0], [p.xTurn, yEn], [xD, yEn]];
      for (let j = 0; j < p.N; j++) {
        const rest = j >= 6 * mn.drops.length, di = Math.floor(j / 6), pos = j % 6 + 1, live = !rest && working(mn.drops[di], pos), lay = live ? 'FIBER_USED' : 'FIBER';
        const pp = offsetPath(pts, ((p.N - 1) / 2 - j) * GAP);
        const restF = rest && j === 6 * mn.drops.length ? fmtRanges(seq(1, mn.size).filter(f => !mn.distUsed.includes(f)), 'F') : '';
        if (rest) { pp[0] = [fd.use ? xc + 9 : 20, pp[0][1]]; cap(G, pp[0][0], pp[0][1]); if (restF) fnum(G, pp[0][0] + 0.4, pp[0][1], restF); }
        G.u = 'cab:' + mn.id; G.pl(pp, lay); G.u = null;
        if (fd.use && !rest) { const yo = yOfPort.get(mn.feedF[j]); if (yo != null) { G.pl([[xc - 6, yo], [xc - 3, yo], [xc + 3, pp[0][1]], [xs, pp[0][1]]], lay); G.ci(xc, (yo + pp[0][1]) / 2, 0.3, 'SPLICE_NEW', { fill: true }); fnum(G, xc - 6.4, yo, 'F' + mn.feedF[j], 'r'); fnum(G, xs + 0.4, pp[0][1], 'F' + mn.distUsed[j]); } }
        const ye = pp[pp.length - 1][1];
        if (rest) { G.ln(xD, ye, xD + 3, ye, 'FIBER'); cap(G, xD + 3, ye); if (restF) fnum(G, xD - 0.4, ye, restF, 'r'); continue; }
        const yx = byDrop.get(mn.drops[di]).y - (pos - 1) * GAP;
        G.pl([[xD, ye], [xD + 6, ye], [xD + wD - 6, yx], [xD + wD, yx]], lay); G.ci(xD + wD / 2, (ye + yx) / 2, 0.3, 'SPLICE_NEW', { fill: true });
        fnum(G, xD + 0.4, ye, 'F' + mn.distUsed[j], 'l', lay); fnum(G, xD + wD - 0.4, yx, 'F' + pos, 'r', lay);
      }
      const xl = p.xTurn + p.w / 2 + 2, yl = yEn + p.w / 2 + 1.5;
      G.u = 'cab:' + mn.id;
      G.group(() => {
        G.tx(xl, yl + 2, mn.name + ' · ' + mn.size + 'C DISTRIBUTION CABLE', 1.15, 'TEXT', { bold: true, nm: true });
        G.tx(xl, yl, 'FIBER SPLICING ASSIGNMENT: ' + (fd.use ? fmtRanges(mn.feedF) + ' (' + fd.size + 'C)' : 'ODF ' + fmtRanges(mn.odfP)) + ' > ' + fmtRanges(mn.distUsed) + ' (' + mn.size + 'C)', 1.0, 'TEXT');
      });
      ellipse(G, xD - 14, yEn, 1.1, p.w / 2 + 1.5, 'NAP'); G.u = null;
      const bt = Math.max(rk[0].y + 5, yEn + p.w / 2 + 3), bb = Math.min(rk[rk.length - 1].y - 5 * GAP - 5, yEn - p.w / 2 - 3);
      G.u = 'mc:' + mn.id; G.rect(xD, bb, wD, bt - bb, 'CLOSURE_BOX'); G.tx(xD, bt + 1.2, mn.closure, 1.2, 'TEXT', { bold: true, nm: true }); G.u = null;
    });
    /* each drop: its fibers through the line's N01, the line's next NAPs on a branch below */
    rows.forEach(r => {
      const dr = r.dr, y0 = r.y, fy = k => y0 - (k - 1) * GAP, st = seq(1, 6).map(() => 'spare'), x0 = xD + wD;
      dr.lines.forEach(ln => { st[ln.fDrop - 1] = 'feed'; });
      G.group(() => { G.tx(x0 + 1.5, y0 + 1.5, String(dropNo.get(dr)), 3.2, 'TEXT'); G.tx(x0 + 5.2, y0 + 0.5, 'DROP 6F', 0.85, 'TEXT'); });
      const seg = (x1, x2) => { for (let k = 1; k <= 6; k++) G.ln(x1, fy(k), x2, fy(k), st[k - 1] === 'feed' ? 'FIBER_USED' : 'FIBER'); };
      let prev = x0, x = x0 + 13;
      dr.lines.forEach(ln => {
        seg(prev, x); const nap = ln.naps[0], k0 = ln.fDrop, yo = o => y0 - 10 - (o - 1) * 2;
        napFrame(G, x, y0, nap, BW);
        G.frect(x + 0.15, fy(k0) - 0.5, 1.1, 1, 'HILITE');
        for (let k = 1; k <= 6; k++) { G.tx(x + 0.7, fy(k), String(k), 0.7, 'TEXT', { al: 'c', va: 'm' }); G.tx(x + BW - 0.7, fy(k), String(k), 0.7, 'TEXT', { al: 'c', va: 'm' }); if (k !== k0) G.ln(x + 1.4, fy(k), x + BW - 1.4, fy(k), st[k - 1] === 'feed' ? 'FIBER_USED' : 'FIBER'); }
        G.pl([[x + 1.4, fy(k0)], [x + 2.6, fy(k0)], [x + 2.6, y0 - 13], [x + 5, y0 - 13]], 'FIBER_USED'); G.ci(x + 3.8, y0 - 13, 0.3, 'SPLICE_NEW', { fill: true });
        G.tx(x + 3.2, y0 - 7.6, 'F' + k0 + ' (6F) = F' + ln.fDist + ' (' + r.mn.size + 'C)', 0.65, 'FIBER_USED');
        G.rect(x + 5, y0 - 17, 2.6, 8, 'SPLITTER'); G.tx(x + 6.3, y0 - 13, '1:4', 1, 'SPLITTER', { al: 'c', va: 'm', rot: 90 });
        for (let o = 1; o <= 4; o++) G.tx(x + 8, yo(o) + 0.45, String(o), 0.6, 'TEXT');
        const c8 = j => x + 14.1 + j * 6; split8(G, nap, c8, y0);
        nap.outs.forEach((o, j) => G.pl([[x + 7.6, yo(o)], [c8(j), yo(o)], [c8(j), y0 - 17.5]], 'FIBER_USED'));
        ln.spare.forEach(o => { G.ln(x + 7.6, yo(o), x + 9, yo(o), 'FIBER'); cap(G, x + 9, yo(o)); });
        st[k0 - 1] = 'dead';
        const down = ln.naps.slice(1);
        if (down.length) {
          const ys = y0 - SUBDY, sfy = f => ys - (f - 1) * GAP, live = seq(1, ln.subFibers).map(() => true); let i = 0;
          down.forEach(nn => nn.outs.forEach((o, t) => { const lane = x + 9.6 + i * 0.8, f = nn.via[t]; G.pl([[x + 7.6, yo(o)], [lane, yo(o)], [lane, sfy(f)], [x + 14, sfy(f)]], 'FIBER_USED'); G.ci(lane, sfy(f), 0.3, 'SPLICE_NEW', { fill: true }); i++; }));
          down.forEach((nn, j) => {
            const xs2 = x + 14 + j * PITCH, c82 = t => xs2 + 14.1 + t * 6;
            if (j) for (let f = 1; f <= ln.subFibers; f++) G.ln(xs2 - PITCH + BW, sfy(f), xs2, sfy(f), live[f - 1] ? 'FIBER_USED' : 'FIBER');
            napFrame(G, xs2, ys, nn, BW);
            nn.via.forEach(f => G.frect(xs2 + 0.15, sfy(f) - 0.5, 1.1, 1, 'HILITE'));
            for (let f = 1; f <= ln.subFibers; f++) {
              G.tx(xs2 + 0.7, sfy(f), String(f), 0.7, 'TEXT', { al: 'c', va: 'm' }); G.tx(xs2 + BW - 0.7, sfy(f), String(f), 0.7, 'TEXT', { al: 'c', va: 'm' });
              if (!nn.via.includes(f)) G.ln(xs2 + 1.4, sfy(f), xs2 + BW - 1.4, sfy(f), live[f - 1] ? 'FIBER_USED' : 'FIBER');
            }
            split8(G, nn, c82, ys);
            nn.via.forEach((f, t) => { const lane = xs2 + 2.6 + t * 0.8, yy = ys - 14.6 - t * 0.8; G.pl([[xs2 + 1.4, sfy(f)], [lane, sfy(f)], [lane, yy], [c82(t), yy], [c82(t), ys - 17.5]], 'FIBER_USED'); G.ci(lane, (sfy(f) + yy) / 2, 0.3, 'SPLICE_NEW', { fill: true }); live[f - 1] = false; });
            if (j === down.length - 1) for (let f = 1; f <= ln.subFibers; f++) { G.ln(xs2 + BW, sfy(f), xs2 + BW + 3, sfy(f), 'FIBER'); cap(G, xs2 + BW + 3, sfy(f)); }
          });
        }
        prev = x + BW; x += PITCH * Math.max(1, down.length);
      });
      seg(prev, prev + 5); for (let k = 1; k <= 6; k++) cap(G, prev + 5, fy(k));
    });
    return block(G, 'SPLICING DETAILS');
  }
  function napFrame(G, x, y0, nap, BW) {
    const bt = y0 + 3.5, bb = y0 - 23.5; G.u = 'nap:' + nap.no + ':' + nap.id;
    G.frect(x, bb, BW, bt - bb, 'HILITE', { col: WHITE }); G.rect(x, bb, BW, bt - bb, 'NAP', { lw: 0.3 });
    G.tx(x, bt + 0.9, nap.id + ' (' + nap.ports + 'P)', 1.15, 'TEXT', { bold: true, nm: true });
    G.tx(x + BW / 2, bb - 1.5, '(' + nap.no + ') ' + (nap.pole || 'NO POLE ID') + (nap.poleType ? ' · ' + nap.poleType : ''), 0.95, 'TEXT', { al: 'c' }); G.u = null;
  }
  function split8(G, nap, c8, y0) {
    const b8 = nap.ports / 8;
    for (let j = 0; j < b8; j++) { G.rect(c8(j) - 2.6, y0 - 20.5, 5.2, 3, 'SPLITTER'); G.tx(c8(j), y0 - 19, '1:8', 0.95, 'SPLITTER', { al: 'c', va: 'm' }); }
    G.tx((c8(0) + c8(b8 - 1)) / 2, y0 - 22.4, b8 === 2 ? 'DNAP' : 'SNAP', 0.85, 'TEXT', { al: 'c', bold: true });
  }
  /* the reference grid over the drawing area: A-01, B-01 … */
  function refGrid(A, cols, rows) {
    const G = new Gfx(), cw = (A.x1 - A.x0) / cols, rh = (A.y1 - A.y0) / rows, light = { rgb: '#c4c9cf', aci: 9 };
    for (let i = 0; i <= cols; i++) G.ln(A.x0 + i * cw, A.y0, A.x0 + i * cw, A.y1, 'GRID');
    for (let j = 0; j <= rows; j++) G.ln(A.x0, A.y0 + j * rh, A.x1, A.y0 + j * rh, 'GRID');
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) G.tx(A.x0 + (i + 0.5) * cw, A.y1 - (j + 1) * rh + 6, String.fromCharCode(65 + i) + '-' + pad(j + 1, 2), 13, 'GRID', { al: 'c', col: light });
    return G.p;
  }
  function bbLegend() {
    const G = new Gfx(); G.tx(0, 6, 'LEGEND:', 2.2, 'LEGEND', { bold: true });
    G.ln(0, 0, 12, 0, 'CABLE'); G.tx(15, 0, 'DISTRIBUTION / 6F DROP CABLE', 2, 'LEGEND', { va: 'm' });
    G.rect(80, -3, 6, 6, 'CLOSURE_BOX'); G.tx(89, 0, 'CLOSURE', 2, 'LEGEND', { va: 'm' });
    G.ci(115, 0, 2.3, 'NAP_SYM'); G.tx(115, 0, '1:4', 1.3, 'NAP_SYM', { al: 'c', va: 'm', bold: true }); G.tx(119, 0, 'LINE SPLITTER (LCP) IN N01', 2, 'LEGEND', { va: 'm' });
    G.pl([[185, -2], [188.6, 0], [185, 2]], 'NAP_SYM', { close: true }); G.tx(191, 0, '1:8 SPLITTER (8 PORTS)', 2, 'LEGEND', { va: 'm' });
    G.ln(240, 0, 252, 0, 'FIBER_USED'); G.tx(255, 0, 'WORKING FIBER', 2, 'LEGEND', { va: 'm' });
    G.ln(290, 0, 302, 0, 'FIBER'); G.tx(305, 0, 'SPARE FIBER', 2, 'LEGEND', { va: 'm' });
    return block(G);
  }

  /* ---------- the grid: a key map, then one sheet per grid cell (a map book: key map + geo grids) ----------
     The detailed drawing is laid under a grid of cells shaped like a sheet's drawing area, small enough that its smallest text (the fiber
     numbers) prints at about model.grid.text mm (1.8). Sheet 1, the KEY MAP, is the whole drawing with the cells that hold something, named
     A-01, B-01 … (columns left to right, rows top to bottom, counted from the first that has a sheet); then one sheet per such cell, in
     reading order: the cell and a small overlap, enlarged to fill the drawing area, a dashed match line where a neighbour has a sheet
     (MATCH LINE · SEE C-01) and a locator in the legend band. The cutting is done here on the primitives, so the SVG, the PDF and the DXF
     show the same: lines are cut at the edge of the cell and its overlap, fills are cut to it, a circle partly out becomes cut lines, and a
     label (its lines together) is kept whole where most of it is (its middle inside the cell and its overlap, its box inside the sheet's
     view) or left off, never cut. A long label across an edge widens that sheet's view a little, so it stays whole on its own cell's sheet.
     Of a few placements of the grid the one with the fewest sheets wins, then the one that cuts the fewest closures and NAPs and leaves
     the fewest sheets without a word on them. A closure, NAP or ODF that a sheet shows without its name gets its name again on that sheet;
     a line that leaves a sheet where no neighbour has a sheet says where it goes on (CONTINUES ON D-01). A drawing that reads at that size
     on one sheet is not split. model.grid = false draws one sheet, as before. */
  const GRID = { text: 1.5, overlap: 0.04, absorb: 0.9 }; /* (demo 7, the owner: "readable but not too large that eats spaces on the plan": the smallest words 1.5 mm on paper; demo 6: 1.8) */
  const MAXCELLS = 400;
  const colName = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const inBox = (q, R) => q[0] >= R[0] && q[0] <= R[2] && q[1] >= R[1] && q[1] <= R[3];
  const boxIn = (b, R, e) => b[0] >= R[0] - e && b[2] <= R[2] + e && b[1] >= R[1] - e && b[3] <= R[3] + e;
  const meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const areaOf = r => Math.max(0, r[2] - r[0]) * Math.max(0, r[3] - r[1]);
  const cut2 = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  const pathLen = pts => pts.reduce((a, q, i) => i ? a + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0, 0);
  /* the part of the segment a-b inside the box R = [x0, y0, x1, y1], as [t0, t1] (Liang-Barsky), or null */
  function clipT(a, b, R) {
    const dx = b[0] - a[0], dy = b[1] - a[1], P = [-dx, dx, -dy, dy], Q = [a[0] - R[0], R[2] - a[0], a[1] - R[1], R[3] - a[1]]; let t0 = 0, t1 = 1;
    for (let i = 0; i < 4; i++) {
      if (Math.abs(P[i]) < 1e-12) { if (Q[i] < 0) return null; continue; }
      const r = Q[i] / P[i]; if (P[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
    }
    return t0 <= t1 ? [t0, t1] : null;
  }
  /* does a line (pl) cross the box r */
  const crosses = (p, r) => { const P = p.close ? p.pts.concat([p.pts[0]]) : p.pts; for (let i = 1; i < P.length; i++) { const t = clipT(P[i - 1], P[i], r); if (t && t[1] - t[0] > 1e-9) return true; } return false; };
  /* a polyline cut at R: the pieces inside, in order (one that leaves and comes back gives several; a closed one is cut like an open one).
     exits (optional) collects where a piece meets the edge of R and the line goes on outside: [the point, a point just outside] */
  function clipPath(pts, close, R, exits) {
    const P = close ? pts.concat([pts[0]]) : pts, out = [], ex = []; let cur = null;
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], t = clipT(a, b, R);
      if (!t) { if (cur) { out.push(cur); cur = null; } continue; }
      const p = t[0] > 0 ? lerp(a, b, t[0]) : a, q = t[1] < 1 ? lerp(a, b, t[1]) : b, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      if (cur && t[0] > 0) { out.push(cur); cur = null; }
      if (!cur) cur = [p]; cur.push(q);
      if (exits && t[1] - t[0] > 1e-9) { if (t[0] > 0) ex.push([p, lerp(a, b, Math.max(0, t[0] - 0.4 / L))]); if (t[1] < 1) ex.push([q, lerp(a, b, Math.min(1, t[1] + 0.4 / L))]); }
      if (t[1] < 1) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    /* a closed shape cut open: its last piece runs on into its first */
    if (close && out.length > 1 && out[0][0] === P[0] && out[out.length - 1][out[out.length - 1].length - 1] === P[P.length - 1]) out[0] = out.pop().concat(out[0].slice(1));
    if (exits) exits.push(...ex);
    return out.filter(q => pathLen(q) > 1e-6);
  }
  /* a filled polygon cut to R (Sutherland-Hodgman), or null */
  function clipPoly(pts, R) {
    let poly = pts;
    for (let e = 0; e < 4 && poly.length; e++) {
      const ax = e < 2 ? 0 : 1, lim = [R[0], R[2], R[1], R[3]][e], keep = q => e % 2 ? q[ax] <= lim : q[ax] >= lim, out = [];
      poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], ka = keep(a), kb = keep(b); if (ka) out.push(a); if (ka !== kb) out.push(lerp(a, b, (lim - a[ax]) / (b[ax] - a[ax]))); });
      poly = out;
    }
    const area = poly.reduce((a, q, i) => { const r = poly[(i + 1) % poly.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
    return poly.length >= 3 && Math.abs(area) > 1e-9 ? poly : null;
  }
  const circlePts = (c, r) => seq(0, 32).map(i => [c[0] + r * Math.cos(i * Math.PI / 16), c[1] + r * Math.sin(i * Math.PI / 16)]);
  /* the primitives seen through the window W (cell and overlap); a label (gOf: a text's label, with its box b and middle c) is kept when
     its middle is in W and its box in the view V, or when it is one of the cell's own (home: the texts whose sheet this is, inside V) */
  function clipPrims(prims, W, V, home, gOf, exits) {
    const out = [], inV = b => boxIn(b, V, 1e-6);
    for (const p of prims) {
      if (p.k === 'tx') {
        if (home && home.has(p)) { out.push(p); continue; }
        const t = gOf && gOf.get(p), b = t ? t.b : primBox([p]), c = t ? t.c : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
        if (inBox(c, W) && inV(b)) out.push(p); continue;
      }
      if (p.k === 'ci') {
        const [x, y] = p.c, r = p.r;
        if (x - r >= W[0] && x + r <= W[2] && y - r >= W[1] && y + r <= W[3]) { out.push(p); continue; }
        if (x + r < W[0] || x - r > W[2] || y + r < W[1] || y - r > W[3]) continue;
        const base = { lay: p.lay, col: p.col }; if (p.ref) base.ref = p.ref;
        if (p.fill) { const q = clipPoly(circlePts(p.c, r), W); if (q) out.push(Object.assign({ k: 'fl', pts: q }, base)); }
        else clipPath(circlePts(p.c, r), true, W).forEach(q => out.push(Object.assign({ k: 'pl', pts: q, close: false, lw: p.lw }, base)));
        continue;
      }
      if (p.pts.every(q => inBox(q, W))) { out.push(p); continue; }
      if (p.k === 'fl') { const q = clipPoly(p.pts, W); if (q) out.push(Object.assign({}, p, { pts: q })); }
      else clipPath(p.pts, p.close, W, exits).forEach(q => out.push(Object.assign({}, p, { pts: q, close: false })));
    }
    return out;
  }
  /* the drawing's labels (the lines of one label go together: its box b and middle c) and its units (a closure, a NAP, an ODF: the box of
     its shape cb, its name and the name's box nb, the box of the whole wb) */
  function gridParts(prims) {
    const groups = [], gOf = new Map(), byG = new Map(), U = new Map();
    prims.forEach(p => {
      if (p.k === 'tx') { let t = p.g != null ? byG.get(p.g) : null; if (!t) { t = { ps: [] }; groups.push(t); if (p.g != null) byG.set(p.g, t); } t.ps.push(p); gOf.set(p, t); }
      if (p.u != null) { let u = U.get(p.u); if (!u) U.set(p.u, u = { id: p.u, core: [], texts: [], name: null }); if (p.k === 'tx') { u.texts.push(p); if (p.nm && !u.name) u.name = p; } else u.core.push(p); }
    });
    groups.forEach(t => { t.b = primBox(t.ps); t.c = [(t.b[0] + t.b[2]) / 2, (t.b[1] + t.b[3]) / 2]; });
    /* a cable's name is shown again with the other line of its label (its working fibers); a closure's, a NAP's or an ODF's alone */
    const units = [...U.values()].filter(u => u.core.length && u.name).map(u => {
      const cable = /^cab:/.test(u.id), says = cable ? gOf.get(u.name).ps : [u.name];
      return Object.assign(u, { cable, says, cb: primBox(u.core), nb: primBox(says), wb: primBox(u.core.concat(u.texts)) });
    });
    return { groups, gOf, units };
  }
  /* what of the marks lies in the box R, as lists of points (a line's pieces, a fill cut to R, a circle's box): enough to tell whether a
     cell holds something and whether its neighbours' windows show it */
  function cellBits(marks, R) {
    const out = [];
    for (const p of marks) {
      if (p.k === 'ci') { const [x, y] = p.c, r = p.r; if (x + r >= R[0] && x - r <= R[2] && y + r >= R[1] && y - r <= R[3]) out.push([[x - r, y - r], [x + r, y + r]]); continue; }
      if (p.pts.every(q => inBox(q, R))) { out.push(p.pts); continue; }
      if (p.k === 'fl') { const q = clipPoly(p.pts, R); if (q) out.push(q); } else out.push(...clipPath(p.pts, p.close, R));
    }
    return out;
  }
  /* the cells of a grid laid at (x0, y1) (its top left corner): which hold something, where each label belongs (the cell of its middle),
     and how far a sheet's view must reach past the window for its labels to stay whole (mu, of the window) */
  function layGrid(L, cw, ch, cols, rows, x0, y1, ov) {
    const cells = [], idx = (i, j) => i >= 0 && j >= 0 && i < cols && j < rows ? cells[j * cols + i] : null;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const box = [x0 + i * cw, y1 - (j + 1) * ch, x0 + (i + 1) * cw, y1 - j * ch], W = [box[0] - ov * cw, box[1] - ov * ch, box[2] + ov * cw, box[3] + ov * ch];
      cells.push({ i, j, box, W, texts: [], near: [] });
    }
    /* each mark goes to the cells its box meets, then is cut to each */
    const span = (v0, v1, s, n) => [Math.max(0, Math.floor(v0 / s - 1e-9)), Math.min(n - 1, Math.floor(v1 / s + 1e-9))];
    L.marks.forEach(m => { const [i0, i1] = span(m.b[0] - x0, m.b[2] - x0, cw, cols), [j0, j1] = span(y1 - m.b[3], y1 - m.b[1], ch, rows); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[j * cols + i].near.push(m.p); });
    cells.forEach(c => { c.bits = c.near.length ? cellBits(c.near, c.box) : []; delete c.near; });
    const cl = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v)));
    L.groups.forEach(t => idx(cl((t.c[0] - x0) / cw, cols), cl((y1 - t.c[1]) / ch, rows)).texts.push(t));
    cells.forEach(c => { c.keep = c.texts.length > 0 || c.bits.length > 0; });
    /* how far past its window a cell's view must reach to show a label whole (a fraction of the window), and how far it may (its smallest
       text still prints at 95 % of the target or more). A label wider than 70 % of the window (a very long name) is let widen its own sheet's
       view as far as it needs: the grid is not made finer for it */
    const reach = (c, b) => { const W = c.W, ww = W[2] - W[0], wh = W[3] - W[1]; return Math.max(0, (W[0] - b[0]) / ww, (b[2] - W[2]) / ww, (W[1] - b[1]) / wh, (b[3] - W[3]) / wh); };
    const big = (c, b) => b[2] - b[0] > 0.7 * (c.W[2] - c.W[0]) || b[3] - b[1] > 0.7 * (c.W[3] - c.W[1]);
    cells.forEach(c => {
      c.mu = 0; c.muA = 0; c.texts.forEach(t => { const r = reach(c, t.b); c.mu = Math.max(c.mu, r); if (!big(c, t.b)) c.muA = Math.max(c.muA, r); });
      c.may = Math.max(0, (L.aw * L.minH / ((c.W[2] - c.W[0]) * 0.95 * L.target) - 1) / 2);
    });
    /* a cell whose lines its neighbours' overlaps already show, and whose labels a neighbour can show whole, gets no sheet: its labels go
       to that neighbour (the smallest cells first; a neighbour relied on keeps its sheet) */
    cells.filter(c => c.keep).sort((m, n) => m.bits.length + m.texts.length - n.bits.length - n.texts.length).forEach(c => {
      if (c.pinned) return;
      const nb = []; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const n = (di || dj) && idx(c.i + di, c.j + dj); if (n && n.keep) nb.push(n); }
      const used = new Set(), moves = [], mu = new Map(nb.map(n => [n, [n.mu, n.muA]]));
      for (const q of c.bits) { const n = nb.find(x => q.every(r => inBox(r, x.W))); if (!n) return; used.add(n); }
      for (const t of c.texts) {
        let pick = null, pm = Infinity; nb.forEach(n => { const r = reach(n, t.b), m = Math.max(mu.get(n)[1], r); if (r <= n.may + 1e-9 && m < pm) { pick = n; pm = m; } });
        if (!pick) return; const r = reach(pick, t.b), o = mu.get(pick); mu.set(pick, [Math.max(o[0], r), Math.max(o[1], r)]); used.add(pick); moves.push([pick, t]);
      }
      c.keep = false; c.to = [...used]; moves.forEach(([n, t]) => n.texts.push(t)); mu.forEach((m, n) => { n.mu = m[0]; n.muA = m[1]; }); used.forEach(n => { n.pinned = true; });
    });
    /* a cell whose drawing lies in a strip along a neighbour's edge (a sliver of a line, a closure's name above it) goes onto that
       neighbour's sheet: the neighbour's window grows to take it in, as long as its smallest text still prints at 85 % of the target or
       more (a sheet of its own for so little would be almost blank) */
    const union = bs => bs.reduce((a, q) => [Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[2], q[2]), Math.max(a[3], q[3])], [Infinity, Infinity, -Infinity, -Infinity]);
    const tbox = c => union(c.texts.map(t => t.b));
    const fit = N => { const w = N[2] - N[0], h = N[3] - N[1], W2 = Math.max(w, h / L.ar), H2 = W2 * L.ar, cx = (N[0] + N[2]) / 2, cy = (N[1] + N[3]) / 2; return [cx - W2 / 2, cy - H2 / 2, cx + W2 / 2, cy + H2 / 2]; };
    cells.filter(c => c.keep && !c.pinned).sort((m, n) => m.bits.length + m.texts.length - n.bits.length - n.texts.length).forEach(c => {
      if (!c.keep || c.pinned || c.host) return;
      const ct = tbox(c), cb = ct.slice(); let pick = null;
      for (const q of c.bits) for (const r of q) { if (r[0] < cb[0]) cb[0] = r[0]; if (r[1] < cb[1]) cb[1] = r[1]; if (r[0] > cb[2]) cb[2] = r[0]; if (r[1] > cb[3]) cb[3] = r[1]; }
      /* only a strip along one edge can go: a drawing that reaches across the cell cannot */
      const bw = c.box[2] - c.box[0], bh = c.box[3] - c.box[1];
      if (cb[2] - cb[0] > 0.45 * bw && cb[3] - cb[1] > 0.45 * bh) return;
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([di, dj]) => {
        const n = idx(c.i + di, c.j + dj); if (!n || !n.keep || n.absorbed) return;
        const W2 = union([n.W, cb]), V = fit(union([W2, tbox(n), ct])), pr = L.minH * L.aw / (V[2] - V[0]);
        if (pr >= L.absorb * L.target - 1e-9 && (!pick || pr > pick.pr)) pick = { n, W2, V, pr };
      });
      if (!pick) return;
      const n = pick.n; c.keep = false; c.absorbed = true; c.to = [n]; n.texts.push(...c.texts); n.W = pick.W2; n.Vfix = pick.V; n.host = true; n.pinned = true;
    });
    cells.forEach(c => { delete c.bits; });
    /* the cells are counted from the first column and row that have a sheet */
    const kept = cells.filter(c => c.keep), i0 = Math.min(...kept.map(c => c.i)), j0 = Math.min(...kept.map(c => c.j));
    const nc = Math.max(...kept.map(c => c.i)) - i0 + 1, nr = Math.max(...kept.map(c => c.j)) - j0 + 1;
    cells.forEach(c => { c.i -= i0; c.j -= j0; });
    kept.forEach(c => {
      const W = c.W, ww = W[2] - W[0], wh = W[3] - W[1], mu = c.mu; c.name = colName(c.i) + '-' + pad(c.j + 1, 2);
      c.V = c.Vfix || [W[0] - mu * ww, W[1] - mu * wh, W[2] + mu * ww, W[3] + mu * wh];
    });
    const g = { cols: nc, rows: nr, cw, ch, x0: x0 + i0 * cw, y1: y1 - j0 * ch, ov, cells, kept, at: (i, j) => idx(i + i0, j + j0) };
    /* how it reads: the smallest text printed (but for very long labels), the closures and NAPs not whole on any sheet, the sheets
       without a word on them */
    const plain = kept.filter(c => !c.host);
    g.print = L.minH * Math.min(...(plain.length ? plain : kept).map(c => L.aw / (c.host ? c.V[2] - c.V[0] : (c.W[2] - c.W[0]) * (1 + 2 * c.muA))));
    g.cuts = L.units.filter(u => !u.cable && !kept.some(c => boxIn(u.wb, c.W, 1e-9))).length;
    g.bare = kept.filter(c => !c.texts.length).length; g.hosts = kept.length - plain.length;
    return g;
  }
  /* the grid over a block (its top left corner at 0, 0) for the drawing area A, or null when the drawing reads on one sheet (its smallest
     text at 95 % of the target or more, enlarged to fit). Cells as large as the target text allows; of placements fitted to the drawing
     or shifted in the room left over, the one with the fewest sheets wins, then the one that cuts the fewest units and leaves the fewest
     bare sheets, then the one whose smallest printed text is largest. Bounded: at most MAXCELLS cells (a larger target text is brought
     down to fit) and a few passes. */
  function gridPlan(b, A, opt, parts, probe) {
    const aw = A.x1 - A.x0, ah = A.y1 - A.y0, ar = ah / aw, ov = opt.overlap, txt = b.prims.filter(p => p.k === 'tx');
    const minH = txt.length ? Math.min(...txt.map(p => p.h)) : 0; let target = +opt.text;
    /* ([E22] demo 6, compact: a drawing whose smallest words print at 93 % of the target or more (1.67 mm for 1.8) stays on one sheet
       rather than going on two for a few hundredths of a millimetre) */
    const one = () => minH * Math.min(aw / b.w, ah / b.h) >= (opt.key2 ? 0.95 : 0.93) * target - 1e-9;
    if (!(target > 0) || !(minH > 0) || one()) return null;
    if (probe) { const cw = aw * minH / target / (1 + 2 * ov); return { cols: Math.max(1, Math.ceil(b.w / cw - 1e-6)), rows: Math.max(1, Math.ceil(b.h / (cw * ar) - 1e-6)) }; }
    const sizeAt = (t, q) => { const cw = aw * minH / t / (1 + 2 * ov) * q, ch = cw * ar; return { cw, ch, cols: Math.max(1, Math.ceil(b.w / cw - 1e-6)), rows: Math.max(1, Math.ceil(b.h / ch - 1e-6)) }; };
    for (let s = sizeAt(target, 1), n = 0; s.cols * s.rows > MAXCELLS && n < 40; s = sizeAt(target, 1), n++) target *= 0.95 * Math.sqrt(MAXCELLS / (s.cols * s.rows));
    if (one()) return null;
    const L = { aw, ar, minH, target, absorb: opt.absorb > 0 ? Math.min(1, +opt.absorb) : 2, groups: parts.groups, units: parts.units,
      /* what makes a cell worth a sheet: anything drawn but a white backing */
      marks: b.prims.filter(p => p.k !== 'tx' && !(p.k === 'fl' && p.col && p.col.rgb === '#ffffff')).map(p => ({ p, b: primBox([p]) })) };
    const better = (g, t) => g.kept.length - t.kept.length || g.cuts + g.bare - t.cuts - t.bare || g.hosts - t.hosts || t.print - g.print;
    /* the shifts tried: finer for a few cells, coarser for many (each placement lays the whole grid) */
    const steps = (room, n) => room > 1e-6 ? seq(0, n + 1).map(i => i / n) : [0.5];
    let q = 1, best = null, last = null, prev = 0;
    for (let it = 0; it < 6 && !best; it++) {
      const { cw, ch, cols, rows } = sizeAt(target, q); if (cols * rows > MAXCELLS) break;
      const f = Math.max(b.w / (cols * cw), b.h / (rows * ch)), fine = cols * rows <= 24 ? 8 : cols * rows <= 60 ? 4 : 2; let top = null, most = 0;
      for (const s of f < 1 - 1e-6 ? [1, f] : [1]) {
        const w = cw * s, h = ch * s;
        for (const px of steps(cols * w - b.w, fine)) for (const py of steps(rows * h - b.h, fine)) {
          const g = layGrid(L, w, h, cols, rows, (b.w - cols * w) * px, (rows * h - b.h) * (1 - py), ov); most = Math.max(most, g.print);
          if (!last || g.print > last.print + 1e-9) last = g;
          if (g.print >= 0.95 * target - 1e-6 && (!top || better(g, top) < 0)) top = g;
        }
      }
      if (top) best = top;
      else { if (most <= prev * 1.002) break; prev = most; q *= Math.max(0.8, Math.min(0.97, most / target)); }
    }
    const g = best || last; g.minH = minH; g.target = target; return g;
  }
  /* the locator's size: cells shaped like the drawing area, in the legend band (ex: how much the band must grow for it) */
  function locSize(g, A) {
    const ar = (A.x1 - A.x0) / (A.y1 - A.y0), ex = Math.max(0, Math.ceil(g.rows * 3.4 - 14)), H = 14 + ex;
    let ch = Math.min(7, H / g.rows), cw = ch * ar; if (cw * g.cols > 90) { cw = 90 / g.cols; ch = cw / ar; }
    return { cw, ch, w: cw * g.cols + 26, ex };
  }
  /* the locator: the grid's cells as boxes, this one filled; each a tap target */
  function locator(G, g, cur, L, x1, yMid, cells) {
    const X0 = x1 - g.cols * L.cw, Y1 = yMid + g.rows * L.ch / 2;
    G.txs(X0 - 3, yMid + 1.6, [{ s: 'KEY MAP', o: { bold: true } }, 'THIS SHEET ' + cur.name], 1.8, 'LEGEND', { al: 'r', gap: 1.6 });
    g.kept.forEach(c => {
      const x = X0 + c.i * L.cw, y = Y1 - (c.j + 1) * L.ch, on = c === cur;
      if (on) G.frect(x, y, L.cw, L.ch, 'HILITE');
      G.rect(x, y, L.cw, L.ch, 'LEGEND', { lw: on ? 0.35 : 0.15 });
      const h = Math.min(0.42 * L.ch, (L.cw - 0.8) / textW(c.name, 1, on)); if (h >= 0.9) G.tx(x + L.cw / 2, y + L.ch / 2, c.name, h, 'LEGEND', { al: 'c', va: 'm', bold: on });
      if (!on) cells.push({ name: c.name, box: [x, y, x + L.cw, y + L.ch] });
    });
  }
  /* what covering a box costs on a sheet (obst: its primitives and their boxes): a text most, then a splice dot, a line crossed, a fill */
  function costIn(obst, lineW) {
    lineW = lineW || 40;
    return r => {
      let s = 0;
      for (const o of obst) {
        if (!meet(o.b, r)) continue; const p = o.p;
        if (p.k === 'tx') s += 1000 + 100 * areaOf(cut2(o.b, r)); else if (p.k === 'ci') s += 300; else if (p.k === 'fl') s += p.col && p.col.rgb === '#ffffff' ? 0 : 3; else if (crosses(p, r)) s += lineW;
      }
      return s;
    };
  }
  /* a mark beside a cell edge, in the overlap band (what is there is on the neighbour's sheet too), with an arrow out: MATCH LINE · SEE C-01,
     or CONTINUES ON D-01 (forms: the long words first). Along the edge where it covers the least (cost), near u (from the edge's middle).
     Its tap target fills the band (band: its width) a finger's breadth along the edge each side, so a phone can open that sheet */
  function edgeMark(G, side, X, Y, len, forms, name, cells, cost, u, obst, band) {
    const h = 2, v = side === 'L' || side === 'R', out = side === 'R' || side === 'T' ? 1 : -1, mid = 1.4 + 0.5 * h + 0.6; u = u || 0;
    let best = null;
    /* sh: how far it stands off its place beside the edge (further out in the band, or just inside the cell), tried only when every place
       beside the edge covers a line (lines running along the edge) */
    const pass = shs => forms.forEach((s, fi) => {
      const L = textW(s, h, true); if (L + 12 > len && fi < forms.length - 1) return;
      const ua = L / 2 + 0.6, room = Math.max(0, len / 2 - L / 2 - 6), room2 = Math.max(room, len / 2 - L / 2 - 1.2);
      const boxAt = (u0, sh) => { const P = (a, w) => v ? [X + out * (w + sh), Y + u0 + a] : [X + u0 + a, Y + out * (w + sh)], c1 = P(-2 - L / 2 - 0.8, 0.9), c2 = P(ua + 2.2, mid + 2.6); return [Math.min(c1[0], c2[0]), Math.min(c1[1], c2[1]), Math.max(c1[0], c2[0]), Math.max(c1[1], c2[1])]; };
      const us = [u].concat(seq(1, 16).flatMap(k => [u - k * room / 8, u + k * room / 8])).filter(x => Math.abs(x) <= room + 1e-9);
      if (!us.length) us.push(Math.max(-room, Math.min(room, u)));
      /* nearer the corners only when every place along the middle covers a text */
      if (room2 > room + 1e-9) seq(0, 4).forEach(k => { const x = room + (room2 - room) * (k + 1) / 4; us.push(-x, x); });
      shs.forEach(sh => us.forEach(u0 => { const bx = boxAt(u0, sh), c = cost(bx) + fi * 1.5 + Math.abs(u0 - u) * 0.004 + (Math.abs(u0) > room + 1e-9 ? 50 : 0) + Math.abs(sh) * 2; if (!best || c < best.c) best = { c, s, L, ua, u0, sh, box: bx }; }));
    });
    pass([0]);
    if (best.c >= 40) { const far = Math.max(0, (band || 0) - mid - 2.6 - 0.4), shs = [1.5, 3, 4.5, 6, 8].filter(x => x <= far + 1e-9).concat([-(mid + 3.5), -(mid + 5), -(mid + 6.5)]); pass(shs); }
    const { s, ua, u0, box } = best, P = (a, w) => v ? [X + out * (w + best.sh), Y + u0 + a] : [X + u0 + a, Y + out * (w + best.sh)];
    G.frect(box[0], box[1], box[2] - box[0], box[3] - box[1], 'HILITE', { col: WHITE });
    const c = P(-2, mid); G.tx(c[0], c[1], s, h, 'MATCH', { al: 'c', va: 'm', bold: true, rot: v ? 90 : 0 });
    G.fl([P(ua - 1.3, mid - 1.1), P(ua, mid + 2.2), P(ua + 1.3, mid - 1.1)], 'MATCH');
    const lo = (v ? Y : X) - len / 2, hi = (v ? Y : X) + len / 2, a0 = Math.max(lo, (v ? box[1] : box[0]) - 12), a1 = Math.min(hi, (v ? box[3] : box[2]) + 12), e = v ? X : Y, f = e + out * Math.max(band || 0, mid + 2.6);
    cells.push({ name, box: v ? [Math.min(e, f), a0, Math.max(e, f), a1] : [a0, Math.min(e, f), a1, Math.max(e, f)] });
    if (obst) obst.push({ p: { k: 'tx' }, b: box });
  }
  /* the lines under the marks' white backings (boxes), cut there: the DXF draws no white, so it shows what the PDF and the screen do */
  function cutUnder(prims, boxes) {
    if (!boxes.length) return prims;
    const outside = (P, R) => {
      const res = []; let cur = [P[0]];
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], t = clipT(a, b, R), at = u => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        if (!t || t[1] - t[0] <= 1e-9) { cur.push(b); continue; }
        if (t[0] > 1e-9) cur.push(at(t[0]));
        if (cur.length > 1) res.push(cur);
        cur = t[1] < 1 - 1e-9 ? [at(t[1]), b] : [b];
      }
      if (cur.length > 1) res.push(cur); return res;
    };
    const out = [];
    prims.forEach(p => {
      if (p.k !== 'pl' || !boxes.some(r => crosses(p, r))) { out.push(p); return; }
      let pieces = [p.close ? p.pts.concat([p.pts[0]]) : p.pts.slice()];
      boxes.forEach(r => { pieces = pieces.reduce((a, P) => a.concat(outside(P, r)), []); });
      pieces.forEach(P => out.push(Object.assign({}, p, { pts: P, close: false })));
    });
    return out;
  }
  /* a dashed match line from a to b (along x or y), broken where it would run through a text (boxes) */
  function matchLine(G, a, b, boxes) {
    const v = Math.abs(a[0] - b[0]) < 1e-9, k = v ? 1 : 0, o = v ? 0 : 1, at = a[o], lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k]), gaps = [];
    boxes.forEach(r => { if (r[o] - 0.5 < at && r[o + 2] + 0.5 > at && r[k + 2] > lo && r[k] < hi) gaps.push([r[k] - 0.8, r[k + 2] + 0.8]); });
    gaps.sort((m, n) => m[0] - n[0]); let s = lo;
    const seg = (p, q) => { if (q - p > 0.3) G.ln(v ? at : p, v ? p : at, v ? at : q, v ? q : at, 'MATCH'); };
    gaps.forEach(([p, q]) => { seg(s, Math.min(p, hi)); s = Math.max(s, q); }); seg(s, hi);
  }
  /* a closure, NAP or ODF that this sheet shows (its middle, or a fifth of its shape or more) but whose name is not on it: its name again;
     a cable that runs a good way across this sheet (a third of the cell or more) without its label: its label again (its name and its
     working fibers). Where it covers the least inside the window, on a white backing (raw: what the sheet shows; shown: its texts) */
  function namesAgain(raw, units, c, shown) {
    const W = c.W, out = [], m = 0.3, obst = raw.map(p => ({ p, b: primBox([p]) })), cost = costIn(obst), cw = c.box[2] - c.box[0];
    units.forEach(u => {
      if (shown.has(u.name)) return;
      const cb = u.cb, mid = [(cb[0] + cb[2]) / 2, (cb[1] + cb[3]) / 2], pieces = [];
      if (u.cable) {
        u.core.forEach(p => { if (p.k === 'pl') pieces.push(...clipPath(p.pts, p.close, W)); });
        if (!pieces.some(q => pathLen(q.map(r => [Math.min(c.box[2], Math.max(c.box[0], r[0])), Math.min(c.box[3], Math.max(c.box[1], r[1]))])) >= cw / 3)) return;
      } else if (!inBox(mid, c.box) && areaOf(cut2(cb, c.box)) < 0.2 * areaOf(cb)) return;
      /* the words as drawn, and turned to read up along a run that goes up or down (each about its first line's anchor) */
      const o = u.says[0].p, up = u.says.map(q => Object.assign({}, q, { p: [o[0] - (q.p[1] - o[1]), o[1] + (q.p[0] - o[0])], rot: 90 }));
      const tpl = [{ ps: u.says, b: u.nb }, { ps: up, b: primBox(up) }], at = [];
      if (u.cable) {
        /* above or below a straight run of the cable, at its start, middle or end; along a run that goes up or down, on either side */
        const [w, h] = [u.nb[2] - u.nb[0], u.nb[3] - u.nb[1]], [wv, hv] = [tpl[1].b[2] - tpl[1].b[0], tpl[1].b[3] - tpl[1].b[1]];
        pieces.forEach(q => q.forEach((r, i) => {
          const a = q[i - 1]; if (!a) return;
          if (Math.abs(a[1] - r[1]) < 1e-6 && Math.abs(r[0] - a[0]) >= w + 2) { const x0 = Math.min(a[0], r[0]), x1 = Math.max(a[0], r[0]); [x0 + 1, (x0 + x1 - w) / 2, x1 - w - 1].forEach(x => at.push([0, x, r[1] + 0.5], [0, x, r[1] - 0.5 - h])); }
          if (Math.abs(a[0] - r[0]) < 1e-6 && Math.abs(r[1] - a[1]) >= hv + 2) { const y0 = Math.min(a[1], r[1]), y1 = Math.max(a[1], r[1]); [y0 + 1, (y0 + y1 - hv) / 2, y1 - hv - 1].forEach(y => at.push([1, r[0] + 0.5, y], [1, r[0] - 0.5 - wv, y])); }
          /* beside a shorter run, the words as drawn (less good: they read across it) */
          if (Math.abs(a[0] - r[0]) < 1e-6 && Math.abs(r[1] - a[1]) >= h + 2) { const y0 = Math.min(a[1], r[1]), y1 = Math.max(a[1], r[1]); [y0 + 1, (y0 + y1 - h) / 2, y1 - h - 1].forEach(y => at.push([0, r[0] + 0.6, y, 3], [0, r[0] - 0.6 - w, y, 3], [0, c.box[0] + 0.4, y, 8], [0, c.box[2] - w - 0.4, y, 8])); }
        }));
      } else {
        const nb = u.nb, w = nb[2] - nb[0], h = nb[3] - nb[1], vis = cut2(cb, W);
        [nb[0], vis[0] + 0.4, vis[2] - w - 0.4, (vis[0] + vis[2] - w) / 2].forEach(x => [nb[1], vis[3] + 0.5, vis[3] - h - 0.6, vis[1] - h - 0.5, vis[1] + 0.6].forEach(y => at.push([0, x, y])));
      }
      let best = null;
      at.forEach(([t, x, y, pen]) => {
        const B = tpl[t].b, w = B[2] - B[0], h = B[3] - B[1]; if (w > W[2] - W[0] - 2 * m || h > W[3] - W[1] - 2 * m) return;
        const r = [Math.min(W[2] - m - w, Math.max(W[0] + m, x)), Math.min(W[3] - m - h, Math.max(W[1] + m, y))]; r.push(r[0] + w, r[1] + h);
        const s = cost([r[0] - 0.2, r[1] - 0.2, r[2] + 0.2, r[3] + 0.2]) + 0.05 * Math.hypot(r[0] - u.nb[0], r[1] - u.nb[1]) + (boxIn(r, c.box, 1e-9) ? 0 : 5) + t * 0.5 + (pen || 0); if (!best || s < best.s) best = { s, r, t };
      });
      /* a label again only where it hides no text and no line */
      if (!best || best.s >= 40) return;
      const r = best.r, T = tpl[best.t], pd = 0.15, d = [r[0] - T.b[0], r[1] - T.b[1]];
      out.push({ k: 'fl', pts: [[r[0] - pd, r[1] - pd], [r[2] + pd, r[1] - pd], [r[2] + pd, r[3] + pd], [r[0] - pd, r[3] + pd]], lay: 'HILITE', col: WHITE });
      T.ps.forEach(q => { const t = Object.assign({}, q, { p: [q.p[0] + d[0], q.p[1] + d[1]], again: 1 }); delete t.g; delete t.u; delete t.nm; out.push(t); });
      obst.push({ p: { k: 'tx' }, b: r });
    });
    return out;
  }
  /* the detailed sheets of one block: one sheet as before, or the key map and a sheet per grid cell */
  /* how much more than one row's height a detailed drawing's legend takes ([E76] one in even columns: its own) */
  const legEx = leg => leg.rh ? Math.max(0, leg.h - 6) : 6 * (leg.rows - 1);
  function detailedSheets(b, head, legOf, opt) {
    const FW = AREA.x1 - AREA.x0, areaOf2 = ex => ({ x0: AREA.x0, y0: AREA.y0 + 16 + ex, x1: AREA.x1, y1: AREA.y1 }), parts = gridParts(b.prims);
    let leg = legOf(FW), ex = legEx(leg), A = areaOf2(ex), g = gridPlan(b, A, opt, parts, true);
    /* a grid: the legend leaves room for the locator (its size guessed first, so the grid is mostly laid once) */
    if (g) { const L0 = locSize(g, A); leg = legOf(FW - L0.w - 8); ex = Math.max(legEx(leg), L0.ex); A = areaOf2(ex); g = gridPlan(b, A, opt, parts); }
    /* one sheet: the drawing as large as the target text needs (1.6 times at least, as before), or as fits */
    const single = () => {
      const t = +opt.text, mh = Math.min(...b.prims.filter(p => p.k === 'tx').map(p => p.h)), grow = t > 0 && mh > 0 ? Math.max(1.6, t / mh) : 1.6;
      leg = legOf(FW); ex = legEx(leg); A = areaOf2(ex);
      const pages = paginate([b], { area: A, center: true, grow, band: 2, pin: opt.pin }); /* [E41] */
      return { draw: pages[0], area: A, sheets: sheetsOf(pages, head, () => xf(leg.prims, 1, AREA.x0, AREA.y0 + 7 + ex)).map((sh, i) => Object.assign(sh, { prims: refGrid(A, 3, 2).concat(sh.prims), label: 'Splicing details' + (pages.length > 1 ? ' ' + (i + 1) : '') })) };
    };
    if (opt.pin || !g || g.kept.length < 2) return single(); /* [E41] kept where it is: one sheet (and the sheets laid over it) */
    /* the legend leaves room for the locator; a taller legend or locator pushes the drawing up, and the grid is laid again */
    let L = null;
    for (let t = 0; t < 4; t++) {
      L = locSize(g, A); leg = legOf(FW - L.w - 8);
      const ex2 = Math.max(legEx(leg), L.ex); if (ex2 === ex) break;
      ex = ex2; A = areaOf2(ex); g = gridPlan(b, A, opt, parts) || g;
    }
    if (g.kept.length < 2) return single();
    L = locSize(g, A);
    const aw = A.x1 - A.x0, ah = A.y1 - A.y0, legPrims = () => xf(leg.prims, 1, AREA.x0, AREA.y0 + 7 + legEx(leg)), sheets = [];
    /* the key map: the whole drawing and its grid fitted to the drawing area. ([E22] demo 6, compact: only for three grid sheets or more; two
       sheets side by side each have the locator and the match line, a key map would be one page more) */
    if (g.kept.length > 2 || opt.key2) {
      /* (with the cells that have no sheet of their own but are drawn, SEE B-02: they may lie outside the sheets' columns and rows) */
      const others = g.cells.filter(c => c.absorbed && c.to[0].keep);
      const GE = [Math.min(g.x0, 0, ...others.map(c => c.box[0])), Math.min(g.y1 - g.rows * g.ch, -b.h, ...others.map(c => c.box[1])), Math.max(g.x0 + g.cols * g.cw, b.w, ...others.map(c => c.box[2])), Math.max(g.y1, 0, ...others.map(c => c.box[3]))], k = Math.min(aw / (GE[2] - GE[0]), ah / (GE[3] - GE[1]));
      const dx = A.x0 + (aw - (GE[2] - GE[0]) * k) / 2 - GE[0] * k, dy = A.y0 + (ah - (GE[3] - GE[1]) * k) / 2 - GE[1] * k, M = (x, y) => [x * k + dx, y * k + dy];
      const G = new Gfx(), light = { rgb: '#c4c9cf', aci: 9 }, cells = [], seen = new Set(), cwP = g.cw * k, chP = g.ch * k;
      /* drawn small, its lines thinner so a bundle of fibers stays a bundle */
      const all = xf(b.prims, k, dx, dy).map(p => k >= 0.8 || p.k === 'tx' || p.k === 'fl' ? p : Object.assign(p, { lw: Math.max(0.1, lwOf(p) * k * 1.25) }));
      /* each cell's name, large and light, where the drawing hides it least: a white box (a NAP, an ODF) most, then texts, then lines
         across it; smaller where the cell is full */
      const kb = all.map(p => ({ p, b: primBox([p]) })), cost = (r, near) => {
        let s = 0, n = 0; for (const o of near) { if (!meet(o.b, r)) continue; const p = o.p, a = areaOf(cut2(o.b, r)); if (p.k === 'fl') s += p.col && p.col.rgb === '#ffffff' ? 10 * a : a; else if (p.k === 'tx') s += a; else if (p.k === 'pl' && crosses(p, r)) n++; }
        return s / areaOf(r) + 0.02 * n;
      };
      g.kept.forEach(c => {
        const [x0, y0] = M(c.box[0], c.box[1]), [x1, y1] = M(c.box[2], c.box[3]), H = Math.min(13, 0.32 * chP, 0.7 * cwP / textW(c.name, 1)), near = kb.filter(o => meet(o.b, [x0, y0, x1, y1]));
        let best = null;
        [1, 0.75, 0.55].forEach((f, z) => { const h = H * f, w = textW(c.name, h); [0.5, 0.25, 0.75, 0.1, 0.9].forEach((fy, a) => [0.5, 0.3, 0.7, 0.15, 0.85].forEach((fx, e) => {
          const cx = x0 + (x1 - x0) * fx, cy = y0 + (y1 - y0) * fy, r = [cx - w / 2, cy - 0.55 * h, cx + w / 2, cy + 0.55 * h];
          if (r[0] < x0 || r[2] > x1 || r[1] < y0 || r[3] > y1) return;
          const s = cost(r, near) + 0.25 * z + 0.03 * (a + e); if (!best || s < best.s) best = { s, cx, cy, h };
        })); });
        if (!best) best = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, h: H };
        G.tx(best.cx, best.cy, c.name, best.h, 'GRID', { al: 'c', va: 'm', col: light });
        cells.push({ name: c.name, box: [x0, y0, x1, y1] });
      });
      /* a cell with a little drawing but no sheet of its own (its drawing is on a neighbour's sheet): its outline and SEE B-02 */
      others.forEach(c => {
        const [x0, y0] = M(c.box[0], c.box[1]), [x1, y1] = M(c.box[2], c.box[3]), to = c.to.find(n => n.keep) || c.to[0], s = 'SEE ' + to.name, h = Math.min(4, 0.18 * chP, 0.6 * cwP / textW(s, 1));
        G.tx((x0 + x1) / 2, y1 - 1.5 * h, s, h, 'GRID', { al: 'c', va: 'm', col: light });
        cells.push({ name: to.name, box: [x0, y0, x1, y1] });
      });
      g.kept.concat(others).forEach(c => {
        const [x0, y0] = M(c.box[0], c.box[1]), [x1, y1] = M(c.box[2], c.box[3]);
        [['v', c.i, c.j, x0, y0, x0, y1], ['v', c.i + 1, c.j, x1, y0, x1, y1], ['h', c.i, c.j, x0, y1, x1, y1], ['h', c.i, c.j + 1, x0, y0, x1, y0]].forEach(([t, i, j, a, bq, cq, d]) => {
          const key = t + i + ':' + j; if (seen.has(key)) return; seen.add(key); G.ln(a, bq, cq, d, 'GRID');
        });
      });
      sheets.push({ head: head + ' · KEY MAP', label: 'Key map', prims: G.p.concat(all, legPrims()), body: [0, G.p.length + all.length], cells, keymap: true, area: [A.x0, A.y0, A.x1, A.y1], view: { k, dx, dy } });
    }
    /* a sheet per cell: the cell and its overlap (and the view's margin for long labels) enlarged to fill the drawing area */
    g.kept.forEach(c => {
      const V = c.V, k = aw / (V[2] - V[0]), dx = A.x0 - V[0] * k, dy = A.y0 - V[1] * k, M = (x, y) => [x * k + dx, y * k + dy];
      const exits = [], raw = clipPrims(b.prims, c.W, V, new Set(c.texts.flatMap(t => t.ps)), parts.gOf, exits), shown = new Set(raw.filter(p => p.k === 'tx'));
      const body = xf(raw.concat(namesAgain(raw, parts.units, c, shown)), k, dx, dy), G = new Gfx(), cells = [];
      const [wx0, wy0] = M(c.W[0], c.W[1]), [wx1, wy1] = M(c.W[2], c.W[3]), [cx0, cy0] = M(c.box[0], c.box[1]), [cx1, cy1] = M(c.box[2], c.box[3]);
      const nb = { L: g.at(c.i - 1, c.j), R: g.at(c.i + 1, c.j), T: g.at(c.i, c.j - 1), B: g.at(c.i, c.j + 1) }, obst = body.map(p => ({ p, b: primBox([p]) })), cost = costIn(obst, 60); /* (a mark over a line hides it: worse than a place near a corner) */
      const txb = obst.filter(o => o.p.k === 'tx').map(o => o.b), band = { L: cx0 - wx0, R: wx1 - cx1, B: cy0 - wy0, T: wy1 - cy1 };
      Object.keys(nb).forEach(sd => {
        const n = nb[sd]; if (!n || !n.keep) return;
        if (sd === 'L' || sd === 'R') { const X = sd === 'L' ? cx0 : cx1; matchLine(G, [X, wy0], [X, wy1], txb); edgeMark(G, sd, X, (cy0 + cy1) / 2, cy1 - cy0, ['MATCH LINE · SEE ' + n.name, 'SEE ' + n.name], n.name, cells, cost, 0, obst, band[sd]); }
        else { const Y = sd === 'B' ? cy0 : cy1; matchLine(G, [wx0, Y], [wx1, Y], txb); edgeMark(G, sd, (cx0 + cx1) / 2, Y, cx1 - cx0, ['MATCH LINE · SEE ' + n.name, 'SEE ' + n.name], n.name, cells, cost, 0, obst, band[sd]); }
      });
      /* lines that leave the window where no neighbour has a sheet (that cell's drawing is on another sheet): where they go on */
      const e = 1e-6, sideOf = q => Math.abs(q[0] - c.W[0]) < e ? 'L' : Math.abs(q[0] - c.W[2]) < e ? 'R' : Math.abs(q[1] - c.W[1]) < e ? 'B' : Math.abs(q[1] - c.W[3]) < e ? 'T' : null, on = new Map();
      exits.forEach(([q, nx]) => {
        const sd = sideOf(q); if (!sd || nb[sd] && nb[sd].keep) return;
        const to = g.kept.filter(x => x !== c && inBox(nx, x.box)).concat(g.kept.filter(x => x !== c && inBox(nx, x.W)))[0]; if (!to) return;
        const key = sd + to.name; if (!on.has(key)) on.set(key, { sd, to, at: [] }); on.get(key).at.push(sd === 'L' || sd === 'R' ? q[1] : q[0]);
      });
      on.forEach(({ sd, to, at }) => {
        const v = sd === 'L' || sd === 'R', u = at.reduce((a, x) => a + x, 0) / at.length;
        if (v) { const X = sd === 'L' ? cx0 : cx1, Y = (cy0 + cy1) / 2; edgeMark(G, sd, X, Y, cy1 - cy0, ['CONTINUES ON ' + to.name, 'CONT. ON ' + to.name], to.name, cells, cost, u * k + dy - Y, obst, band[sd]); }
        else { const Y = sd === 'B' ? cy0 : cy1, X = (cx0 + cx1) / 2; edgeMark(G, sd, X, Y, cx1 - cx0, ['CONTINUES ON ' + to.name, 'CONT. ON ' + to.name], to.name, cells, cost, u * k + dx - X, obst, band[sd]); }
      });
      locator(G, g, c, L, AREA.x1, A.y0 - 2 - (14 + L.ex) / 2, cells);
      const cut = cutUnder(body, G.p.filter(p => p.k === 'fl' && p.lay === 'HILITE' && p.col === WHITE).map(p => primBox([p])));
      sheets.push({ head: head + ' · GRID ' + c.name, label: c.name, prims: cut.concat(G.p, legPrims()), body: [0, cut.length], cells, cell: c.name, area: [A.x0, A.y0, A.x1, A.y1], view: { k, dx, dy } });
    });
    return { sheets, grid: { cols: g.cols, rows: g.rows, cw: g.cw, ch: g.ch, x0: g.x0, y1: g.y1, overlap: g.ov, minText: g.minH, prims: b.prims,
      cells: g.kept.map(c => ({ name: c.name, i: c.i, j: c.j, box: c.box, win: c.W, view: c.V, margin: c.mu })) } };
  }

  /* the broadband detailed legend: the SLD's items and the red splice dot, in rows */
  function bbDetLegend(maxW) {
    return flowLegend([
      [(G, x, y) => G.ln(x, y, x + 12, y, 'CABLE'), 'DISTRIBUTION / 6F DROP CABLE'], [(G, x, y) => G.rect(x + 3, y - 3, 6, 6, 'CLOSURE_BOX'), 'CLOSURE'],
      [(G, x, y) => { G.ci(x + 6, y, 2.3, 'NAP_SYM'); G.tx(x + 6, y, '1:4', 1.3, 'NAP_SYM', { al: 'c', va: 'm', bold: true }); }, 'LINE SPLITTER (LCP) IN N01'],
      [(G, x, y) => G.pl([[x + 4, y - 2], [x + 7.6, y], [x + 4, y + 2]], 'NAP_SYM', { close: true }), '1:8 SPLITTER (8 PORTS)'],
      [(G, x, y) => G.ln(x, y, x + 12, y, 'FIBER_USED'), 'WORKING FIBER'], [(G, x, y) => G.ln(x, y, x + 12, y, 'FIBER'), 'SPARE FIBER'], [newSplice, 'NEW SPLICE']
    ], maxW || AREA.x1 - AREA.x0);
  }

  /* ---------- build: the sheets of a drawing ---------- */
  const HEADS = { access: { sld: 'SINGLE LINE DIAGRAM', detailed: 'SPLICING DETAILS', ftp: 'FIBER TERMINATION PLAN' }, broadband: { sld: 'SPLICING SINGLE LINE DIAGRAM', detailed: 'SPLICING DETAILS' } };
  /* (beta 7.72, ODN session 8) an ODN's drawings: worked out and laid out in ../odn/spldraw.js with this kit; the title block, the logo, the sheet numbers and the files are these */
  const KIT = { Gfx, textW, wrap, table, xf, block, primBox, flowLegend, AREA, SH, partBoxes, applyEdits, portNotes, fmtRanges };
  const ODW = () => (typeof self !== 'undefined' ? self : globalThis).GeOdnDraw || (typeof module === 'object' && typeof require === 'function' ? require('../odn/spldraw.js') : null);
  /** (beta 7.84) An ODN's sheets of one view as changed by hand (E: that view's edits, as CORE's and ACCESS's: applyEdits): move, size, turn, colour, highlight, words, format, hide, and the text boxes ('@notes'). i: one of them only. */
  const ODK = { nap: 'nap', lcp: 'lcp', clo: 'closure', pt: 'site' }, odnKind = k => partKind(k, id => ODK[String(id || '').split('=')[0]] || 'point');
  function odnEdits(sheets, E, i) {
    if (!E || !Object.keys(E).length) return i == null ? sheets : sheets[i]; const D = ODW(), one = (sh, j) => { const N = D.notesOn(E['@notes'], j, sheets.length), P = N.length ? sh.prims.concat(N) : sh.prims, Q = D.byHand(P, E, KIT, odnKind); return Q === sh.prims ? sh : Object.assign({}, sh, { prims: Q }); };
    return i == null ? sheets.map(one) : one(sheets[i], i);
  }
  function buildOdn(model, views) {
    const D = ODW(), plan = model.plan, list = [], ED = model.edits || {};
    views.forEach(v => { if (v === 'ftp') accessFTP(plan, model.ftp).forEach((prims, i, A) => list.push({ head: 'FIBER TERMINATION PLAN', prims, vw: 'ftp', label: 'FTP' + (A.length > 1 ? ' ' + (i + 1) : '') })); else list.push(...odnEdits(D.sheets(plan, v, KIT, list.length), ED[v === 'detailed' ? 'det' : 'sld'])); });
    return { sheets: finishSheets(list, model.title, logo(model.logo)), plan, warnings: [], grids: [], place: {} };
  }
  /* [E82] (beta 8.2, the owner, 1 Jan 2027: "a page ( not part of pdf export) for single line diagram and detailed splicing that shows the whole splicings without slices and only shows fiber continuously") one view's
     drawing whole: one piece, from left to right, on no sheet, with no cut, no tag and no match line: { w, h, prims, name } (mm, from its lower left corner). The words, colours and what is hidden by hand as on the
     sheets; the places of the moved parts are the sheets', so not here. view: 'sld' or 'detailed' */
  const PADW = 10;
  function whole(model, view) {
    slimOff = !!model.noSlim; const det = view === 'detailed' || view === 'det', name = HEADS.access[det ? 'detailed' : 'sld']; let L;
    if (model.kind === 'odn') L = ODW().whole(model.plan, det ? 'detailed' : 'sld', KIT);
    else {
      const E0 = noMoves((model.edits || {})[det ? 'det' : 'sld'] || {}), E = {}; Object.keys(E0).forEach(k => { if (k[0] !== '@') E[k] = E0[k]; });
      const P = accessPlan(Object.assign({}, model, { edits: {}, detRows: 0, sldRows: 0, noFold: true, whole: true })), ptT = new Map((model.points || []).map(p => [p.id, p.type])), kindOf = k => partKind(k, id => ptT.get(id)); P.auto = { sld: {}, det: {} }; P.mspace = {};
      const b = det ? accessDetailed(P)[0] : accessSLD(P), v = det ? 'det' : 'sld'; tagParts(b.prims, v); let p = applyEdits(b.prims, E, v, kindOf); p = declutter(p, E, v, P.auto[v]); if (det) p = ovalLeaders(p, model.noLeaders);
      const leg = det ? accessDetLegend(P, 380) : accessLegend(P, 3, 380), bb = primBox(p); L = p.concat(xf(leg.prims, 1, bb[0], bb[1] - 14));
    }
    const G = new Gfx(), t = model.title || {}, b0 = primBox(L); G.tx(b0[0], b0[3] + 17, name, 5, 'TITLE', { bold: true }); G.tx(b0[0], b0[3] + 11, up([t.project, t.site, t.plaId].filter(Boolean).join(' · ')) || '', 2.6, 'TEXT');
    const all = G.p.filter(q => q.k !== 'tx' || q.s).concat(L), bb = primBox(all); return { w: bb[2] - bb[0] + 2 * PADW, h: bb[3] - bb[1] + 2 * PADW, prims: xf(all, 1, PADW - bb[0], PADW - bb[1]), name };
  }
  /** Both drawings whole in one PDF: a page each, of its own size (a PDF's page is 5 m wide at most: a longer drawing smaller). To read on a screen, not to print. */
  function wholePDF(model, meta) { return toPDF(['sld', 'detailed'].map(v => { const w = whole(model, v), k = Math.min(1, 5000 / Math.max(w.w, w.h)); return k < 1 ? { w: w.w * k, h: w.h * k, prims: xf(w.prims, k, 0, 0) } : w; }), meta); }
  function build(model, views) {
    if (model.kind === 'odn') return buildOdn(model, [].concat(views || 'sld'));
    slimOff = !!model.noSlim; /* [E18] */
    views = [].concat(views || 'sld'); const kind = model.kind === 'broadband' ? 'broadband' : 'access', list = [], grids = [];
    const gopt = Object.assign({}, GRID, model.grid === false ? { text: 0 } : model.grid, model.noCompact ? { key2: true } : {});
    const plan = kind === 'access' ? accessPlan(model) : bbPlan(model);
    /* [E2] (demo) the Drawing's edits (model.edits: { sld: { part: edit }, det: { part: edit } }) on each drawing before it is placed */
    const ED = model.edits || {}, placed = {};
    plan.auto = { sld: {}, det: {} }; /* [E42] */
    const ptT = new Map((model.points || []).map(p => [p.id, p.type])), kindOf = k => partKind(k, id => ptT.get(id)); /* (stage 37, item 138) */
    const edSLD = () => { const b = accessSLD(plan); tagParts(b.prims, 'sld'); if (ED.sld) b.prims = applyEdits(b.prims, ED.sld, 'sld', kindOf); if (!model.noDeclutter) b.prims = declutter(b.prims, ED.sld, 'sld', plan.auto.sld); placed.sld = b; return b; };
    const edDet = () => { const b = accessDetailed(plan)[0]; tagParts(b.prims, 'det'); if (ED.det) b.prims = applyEdits(b.prims, plan.detMoved ? noMoves(ED.det) : ED.det, 'det', kindOf); /* ([E46] the boxes' moves already in the drawing) */ if (!model.noDeclutter) b.prims = declutter(b.prims, ED.det, 'det', plan.auto.det); b.prims = ovalLeaders(b.prims, model.noLeaders); /* [E51] */ placed.det = b; return b; };
    const tagged = (o, part) => { if (o && o.prims) o.prims.forEach(q => { q.part = part; }); return o; };
    /* [E41] model space: the sheets laid over the drawing (draw: its prims on the first sheet, A: that sheet's drawing area) */
    plan.mspace = {};
    /* [E44] the drawing placed for a grid of c × r frames: the frames tile the sheet's drawing area, the drawing fills their union less the
       legend's band at its foot (one frame: as it always was, grow and band) */
    const FW = AREA.x1 - AREA.x0, FH = AREA.y1 - AREA.y0;
    const fitOf = (b, A, c, r, grow, band) => { const save = b.place, D = { x0: A.x0, y0: A.y0 - (r - 1) * FH, x1: A.x1 + (c - 1) * FW, y1: A.y1 };
      paginate([b], c * r > 1 ? { area: D, center: true, grow: 1e9 } : { area: D, center: true, grow, band }); const pl = b.place; b.place = save; return { s: pl.s, px: pl.px, py: pl.py, c, r }; };
    const fitAuto = (b, A, grow, band, want, T) => {
      if (Array.isArray(want)) return fitOf(b, A, Math.max(1, Math.min(8, Math.round(+want[0]) || 1)), Math.max(1, Math.min(8, Math.round(+want[1]) || 1)), grow, band);
      const mh = Math.min(...b.prims.filter(p => p.k === 'tx').map(p => p.h)), ok = f => f.s * mh >= 0.93 * T - 1e-9, one = fitOf(b, A, 1, 1, grow, band);
      if (!(T > 0) || !(mh > 0) || ok(one)) return one;
      for (let n = 2; n <= 30; n++) { let best = null; for (let c = 1; c <= n; c++) { if (n % c) continue; const r = n / c; if (r > c + 1) continue; const f = fitOf(b, A, c, r, grow, band); if (ok(f) && (!best || f.s > best.s)) best = f; } if (best) return best; }
      return fitOf(b, A, 6, 5, grow, band);
    };
    /* the frames: placed by hand, frame 0 and the '@sheets' at its right, moved or hidden; fitted, the grid */
    const framesOf2 = (E, fit) => {
      const R = (x, y) => ({ x0: AREA.x0 + x, y0: AREA.y0 + y, x1: AREA.x1 + x, y1: AREA.y1 + y }), out = [];
      if (fit) { const ox = +fit.ox || 0, oy = +fit.oy || 0; for (let i = 0; i < fit.r; i++) for (let j = 0; j < fit.c; j++) { const k = i * fit.c + j, x = j * FW + ox, y = -i * FH + oy; out.push({ i: k, x, y, bx: x, by: y, r: R(x, y) }); } return out; }
      const n = Math.max(0, Math.min(40, Math.floor(+(E && E['@sheets']) || 0)));
      for (let k = 0; k <= n; k++) { const e = (E && E['frm:' + k]) || {}; if (e.hide) continue; const x = k * FW + (+e.dx || 0), y = +e.dy || 0; out.push({ i: k, x, y, bx: k * FW, by: 0, r: R(x, y) }); }
      return out;
    };
    /* [E55] (stage 32, Q10, the owner: yes to "print match lines between sheets") on a frame's sheet, each edge it shares with another frame
       (beside it, within 2 mm, along 10 mm or more): a match line just inside the edge, along what they share, and MATCH LINE · SEE SHEET n
       (that frame's sheet as it prints) beside it, inside, on white, where it covers the least. model.noMatch: none */
    const matchMarks = (fr, j, prims, n0) => {
      const f = fr[j], G = new Gfx(), obst = prims.filter(q => q.k === 'tx' || q.k === 'pl' || q.k === 'ln' || q.k === 'fl').map(q => primBox([q]));
      const meets = b => obst.reduce((n, o) => n + (o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1] ? 1 : 0), 0);
      fr.forEach((o, k) => {
        if (k === j) return; const a = f.r, b = o.r, oy = [Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)], ox = [Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)];
        const side = Math.abs(b.x0 - a.x1) <= 2 && oy[1] - oy[0] >= 10 ? 'R' : Math.abs(b.x1 - a.x0) <= 2 && oy[1] - oy[0] >= 10 ? 'L' : Math.abs(b.y0 - a.y1) <= 2 && ox[1] - ox[0] >= 10 ? 'T' : Math.abs(b.y1 - a.y0) <= 2 && ox[1] - ox[0] >= 10 ? 'B' : '';
        if (!side) return; const v = side === 'L' || side === 'R', sp = v ? [oy[0] - f.y, oy[1] - f.y] : [ox[0] - f.x, ox[1] - f.x], e = side === 'R' ? AREA.x1 - 0.6 : side === 'L' ? AREA.x0 + 0.6 : side === 'T' ? AREA.y1 - 0.6 : AREA.y0 + 0.6, inw = side === 'R' || side === 'T' ? -1 : 1;
        const s = 'MATCH LINE · SEE SHEET ' + (n0 + k + 1), h = 2.2, L = textW(s, h, true) + 2, d = 1.2 + h / 2 + 0.6;
        const boxAt = t => { const m = sp[0] + (sp[1] - sp[0]) * t, c = e + inw * d; return v ? [c - h / 2 - 0.7, m - L / 2, c + h / 2 + 0.7, m + L / 2] : [m - L / 2, c - h / 2 - 0.7, m + L / 2, c + h / 2 + 0.7]; };
        if (L + 4 > sp[1] - sp[0]) return;
        let bt = null; [0.5, 0.35, 0.65, 0.2, 0.8].forEach(t => { const bx = boxAt(t), ok = bx[0] >= AREA.x0 && bx[2] <= AREA.x1 && bx[1] >= AREA.y0 && bx[3] <= AREA.y1, c = meets(bx) + (ok ? 0 : 1e3) + Math.abs(t - 0.5); if (!bt || c < bt.c) bt = { t, c, bx }; });
        if (v) G.ln(e, sp[0], e, sp[1], 'MATCH'); else G.ln(sp[0], e, sp[1], e, 'MATCH');
        const bx = bt.bx; G.frect(bx[0], bx[1], bx[2] - bx[0], bx[3] - bx[1], 'HILITE', { col: WHITE });
        G.tx((bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2, s, h, 'MATCH', { al: 'c', va: 'm', bold: true, rot: v ? 90 : 0 });
      });
      G.p.forEach(q => { q.part = 'match'; }); return G.p;
    };
    /* sheet list[n0] holds the drawing as placed (draw: its prims), its legend and CONNECTIONS box; fit: how it was placed when not by hand */
    const mspace = (list, n0, draw, A, E, head, vw, fit) => {
      const sh = list[n0]; if (!sh) return;
      sh.prims = sh.prims.filter(q => q.lay !== 'GRID'); /* (no grid names: [E44]) */
      /* [E47] (stage 31, item 90, the owner: "Grid does not cover all splicing details on a canvas") kept where it is and its frames not set by
         hand: the frames cover everything drawn, the legend and the CONNECTIONS box under it, and follow it as it grows (frame 0 where the first
         sheet is while the drawing stays right of and below its top left corner); set by hand ('@sheets', 'frm:<k>'): as set, and what falls
         outside them is counted (plan.outside[view], the page says so), never cut silently. model.noCover: as before */
      const hand = !!E && (E['@sheets'] != null || Object.keys(E).some(k => /^frm:/.test(k)));
      if (!fit && !hand && !model.noCover && draw.length) {
        /* (0.5 mm of slack: a drawing fitted to its frames ends on their edge; a row more only where the legend or the CONNECTIONS box, at the
           foot of the grid's first and last column, would meet the drawing) */
        const D = primBox(draw), wD = D[2] - D[0], hD = D[3] - D[1], g = 0.5;
        const DB = draw.map(q => primBox([q])), LB = {}; ['legend', 'conn'].forEach(k => { const Q = sh.prims.filter(q => q.part === k); if (Q.length) LB[k] = primBox(Q); });
        const meets = f => Object.keys(LB).some(k => { const b = LB[k], dx = k === 'legend' ? f.ox : f.ox + (f.c - 1) * FW, dy = f.oy - (f.r - 1) * FH, up = Math.max(0, AREA.y0 + 0.8 - b[1]), B = [b[0] + dx - 1, b[1] + dy + up - 1, b[2] + dx + 1, b[3] + dy + up + 1];
          return DB.some(d => d[0] < B[2] && d[2] > B[0] && d[1] < B[3] && d[3] > B[1]); });
        const c0 = Math.max(1, Math.ceil((D[2] - AREA.x0 - g) / FW)), r0 = Math.max(1, Math.ceil((AREA.y1 - D[1] - g) / FH)), c1 = Math.max(1, Math.ceil((wD - g) / FW)), r1 = Math.max(1, Math.ceil((hD - g) / FH));
        const at = D[0] >= AREA.x0 - g && D[3] <= AREA.y1 + g && c0 * r0 <= c1 * r1, mid = (c, r) => ({ c, r, ox: D[0] - (c * FW - wD) / 2 - AREA.x0, oy: D[3] + (r * FH - hD) / 2 - AREA.y1, cover: true });
        /* ([E76], [E78] laid in whole rows on its sheets: those sheets, from the first one's corner, and more only where it reaches past them) */
        const pn = (E && E['@pin']) || {}, GR = vw === 'det' ? (plan.detFold && plan.detFold.v === 2 && Math.abs(pn.px - AREA.x0) < 0.5 && Math.abs(pn.py - AREA.y1) < 0.5 ? { c: plan.detFold.k, r: plan.detFold.r } : null) : model.sldRows === 2 && +pn.r > 0 ? { c: 1, r: Math.min(60, Math.round(+pn.r)) } : null;
        if (GR && D[0] >= AREA.x0 - g && D[3] <= AREA.y1 + g) { const f1 = { c: Math.max(GR.c, c0), r: Math.max(GR.r, r0), ox: 0, oy: 0, cover: true, rows: true }; for (let k = 0; k < 2 && meets(f1); k++) f1.r++; fit = f1; }
        else fit = at ? { c: c0, r: r0, ox: 0, oy: 0, cover: true } : mid(c1, r1);
        for (let k = 0; k < 2 && !fit.rows && meets(fit); k++) fit = at ? Object.assign({}, fit, { r: fit.r + 1 }) : Object.assign(mid(fit.c, fit.r + 1), { oy: D[3] + Math.max(0, (fit.r + 1) * FH - hD - (A.y0 - AREA.y0) - 2) / 2 - AREA.y1 });
      }
      /* (what a frame prints, as clipTo cuts it: a line where it runs inside the frame, words and a circle by their middle; a line's own box
         over a frame it never enters is not something printed there) */
      const segIn2 = (a, b, R) => { let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]];
        for (const [p, q] of [[-d[0], a[0] - R.x0], [d[0], R.x1 - a[0]], [-d[1], a[1] - R.y0], [d[1], R.y1 - a[1]]]) { if (Math.abs(p) < 1e-12) { if (q < 0) return false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) return false; } } return t1 - t0 > 1e-6; };
      const holds = (f, q) => { const R = { x0: f.r.x0 + 0.5, y0: f.r.y0 + 0.5, x1: f.r.x1 - 0.5, y1: f.r.y1 - 0.5 }; if (q.k === 'pl' && q.pts && q.pts.length > 1) { for (let j = 1; j < q.pts.length; j++) if (segIn2(q.pts[j - 1], q.pts[j], R)) return true; return false; }
        const b = primBox([q]), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return c[0] >= R.x0 && c[0] <= R.x1 && c[1] >= R.y0 && c[1] <= R.y1; };
      /* [E53] (stage 32, Q9, the owner: yes to "when the detailed drawing splits into sheets, should a sheet edge avoid cutting through a
         closure") the detailed drawing's frames laid by the app (not set by hand): the edges between its sheets moved off the elements' boxes
         (a closure's first), within the room the frames have round the drawing (the nearer to where they were the better); a drawing fitted to
         its frames (no room) made a little smaller first, to 92 % at most and its smallest words still near the target size. model.noEdgeDodge:
         as before */
      /* ([E78] the single line's too: a sheet's edge falls between two rows of a folded line, never through a row's symbols and words) */
      if (fit && !hand && !(fit.rows && (vw === 'sld' || (plan.detFold && plan.detFold.v === 2))) && (vw === 'det' || model.sldRows === 2) && !model.noEdgeDodge && (fit.c > 1 || fit.r > 1) && draw.length) {
        /* (a box weighs as a thousand lines of words: the boxes first, as before, then the words, [E65]) */
        const wOf = k => (((plan.byId && plan.byId.get(k.slice(4))) || {}).type === 'closure' ? 3 : 1) * 1000;
        const boxes0 = (() => { const m = new Map(); draw.forEach(q => { if (!q.part || !/^sym:/.test(q.part)) return; const b = primBox([q]), o = m.get(q.part); m.set(q.part, o ? [Math.min(o[0], b[0]), Math.min(o[1], b[1]), Math.max(o[2], b[2]), Math.max(o[3], b[3])] : b); }); return [...m].map(([k, b]) => ({ b, w: wOf(k) })); })();
        /* (a box cut where it reaches 0.5 mm past an edge; [E65] a line of words, 0.2 mm) */
        const g = 0.5, gOf = e => e.g != null ? e.g : g, cutX = (EB, v) => { let n = 0; for (let j = 1; j < fit.c; j++) { const X = AREA.x0 + v + j * FW; EB.forEach(e => { if (e.b[0] < X - gOf(e) && e.b[2] > X + gOf(e)) n += e.w; }); } return n; };
        const cutY = (EB, v) => { let n = 0; for (let i = 0; i + 1 < fit.r; i++) { const Y = AREA.y0 + v - i * FH; EB.forEach(e => { if (e.b[1] < Y - gOf(e) && e.b[3] > Y + gOf(e)) n += e.w; }); } return n; };
        /* (the best offset in [lo, hi]: the fewest cut, then the nearest to where it is; the edges just clear of each box tried too) */
        const best = (lo, hi, at, f, edges) => { const c0 = f(at); if (!c0 || !(hi > lo)) return { v: at, c: c0 }; let b = { v: at, c: c0 };
          const T = []; for (let k = 0; k <= 240; k++) T.push(lo + (hi - lo) * k / 240); edges.forEach(x => T.push(x)); const C = T.filter(v => v >= lo - 1e-9 && v <= hi + 1e-9).map(v => ({ v, c: f(v) }));
          C.forEach(t => { if (t.c < b.c || (t.c === b.c && Math.abs(t.v - at) < Math.abs(b.v - at))) b = t; });
          /* ([E65] and the nearest as good on the other side of where it was) */
          let alt = null; C.forEach(t => { if (t.c === b.c && (t.v - at) * (b.v - at) < 0 && (!alt || Math.abs(t.v - at) < Math.abs(alt.v - at))) alt = t; }); return { v: b.v, c: b.c, alt: alt ? alt.v : null }; };
        const solve = (EB, D) => {
          const x0 = +fit.ox || 0, y0 = +fit.oy || 0, ex = [], ey = [];
          EB.forEach(e => { for (let j = 1; j < fit.c; j++) ex.push(e.b[0] - g - 0.6 - AREA.x0 - j * FW, e.b[2] + g + 0.6 - AREA.x0 - j * FW); for (let i = 0; i + 1 < fit.r; i++) ey.push(e.b[1] - g - 0.6 - AREA.y0 + i * FH, e.b[3] + g + 0.6 - AREA.y0 + i * FH); });
          const bx = best(D[2] - AREA.x0 - fit.c * FW + g, D[0] - AREA.x0 - g, x0, v => cutX(EB, v), ex), by = best(D[3] - AREA.y1 + g, D[1] - A.y0 + (fit.r - 1) * FH - g, y0, v => cutY(EB, v), ey);
          return { ox: bx.v, oy: by.v, c: bx.c + by.c, ax: bx.alt, ay: by.alt };
        };
        const U = [AREA.x0 + (+fit.ox || 0), A.y0 + (+fit.oy || 0) - (fit.r - 1) * FH, AREA.x0 + (+fit.ox || 0) + fit.c * FW, AREA.y1 + (+fit.oy || 0)], cx = (U[0] + U[2]) / 2, cy = (U[1] + U[3]) / 2;
        const T0 = +gopt.text || 0, mh = Math.min(...draw.filter(q => q.k === 'tx').map(q => q.h)), sc = (b, k) => [cx + (b[0] - cx) * k, cy + (b[1] - cy) * k, cx + (b[2] - cx) * k, cy + (b[3] - cy) * k];
        const scB = (EB, k) => k === 1 ? EB : EB.map(e => Object.assign({}, e, { b: sc(e.b, k) }));
        /* (where the frames go for these boxes: their offset, and k the drawing's scale; a fitted drawing made a little smaller where that clears
           them: the largest that cuts nothing, else ([E65], words) the largest that cuts no box) */
        const placeFor = (EB, two) => {
          const s1 = Object.assign(solve(EB, primBox(draw)), { k: 1 }); if (!s1.c || fit.cover) return s1;
          for (const lim of two ? [1, 1000] : [1]) for (const k of [0.98, 0.96, 0.94, 0.92]) {
            if (T0 > 0 && isFinite(mh) && mh * k < 0.9 * T0) break;
            const s2 = solve(scB(EB, k), sc(primBox(draw), k)); if (s2.c < lim) return Object.assign(s2, { k, s1 });
          }
          return s1;
        };
        let sol = placeFor(boxes0, false);
        /* [E65] its lines of words too, after the boxes (the words in a box go with it): one an edge runs through prints whole on one sheet,
           past that sheet's frame; worst where it reaches past every sheet that prints (a frame that holds nothing is left out, [E49]) */
        const words = model.noWordDodge ? [] : draw.filter(q => q.k === 'tx' && String(q.s == null ? '' : q.s).trim() && !/^sym:/.test(q.part || '')).map(q => ({ b: primBox([q]), w: 1, g: 0.2 }));
        const cutAt = (EB, p) => { const E2 = scB(EB, p.k); return cutX(E2, p.ox) + cutY(E2, p.oy); };
        if (words.length && cutAt(words, sol)) {
          const hasL = sh.prims.some(q => q.part === 'legend'), hasC = sh.prims.some(q => q.part === 'conn'), DBk = new Map();
          /* (the frames that print at a place: each that holds something drawn, the legend or the CONNECTIONS box, [E49]) */
          const printed = p => { if (!DBk.has(p.k)) DBk.set(p.k, (p.k === 1 ? draw : xf(draw, p.k, cx * (1 - p.k), cy * (1 - p.k))).map(q => ({ q, b: primBox([q]) }))); const DB2 = DBk.get(p.k), out = [];
            for (let i = 0; i < fit.r; i++) for (let j = 0; j < fit.c; j++) { const f = { r: { x0: AREA.x0 + j * FW + p.ox, y0: AREA.y0 - i * FH + p.oy, x1: AREA.x1 + j * FW + p.ox, y1: AREA.y1 - i * FH + p.oy } };
              if ((i === fit.r - 1 && ((j === 0 && hasL) || (j === fit.c - 1 && hasC))) || DB2.some(d => d.b[0] < f.r.x1 && d.b[2] > f.r.x0 && d.b[1] < f.r.y1 && d.b[3] > f.r.y0 && holds(f, d.q))) out.push(f.r); } return out; };
          /* (the lines of words that reach past every frame that prints) */
          const lost = (p, F) => scB(words, p.k).filter(e => { const b = e.b; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { const x = b[0] + (b[2] - b[0]) * i / 2, y = b[1] + (b[3] - b[1]) * j / 2; if (!F.some(r => x >= r.x0 - 0.2 && x <= r.x1 + 0.2 && y >= r.y0 - 0.2 && y <= r.y1 + 0.2)) return true; } return false; }).length;
          const EBW = boxes0.concat(words), nw = placeFor(EBW, true), s1 = nw.s1 || nw, cand = [sol, nw, s1];
          [[s1.ax, s1.oy], [s1.ox, s1.ay], [s1.ax, s1.ay]].forEach(([ox, oy]) => { if (ox != null && oy != null) cand.push({ ox, oy, k: 1 }); });
          /* (no box cut more than by the boxes alone; then the fewest words past every printed frame (a sheet more where that is what they need),
             the fewest sheets, the fewest words cut, the nearest) */
          const b0 = cutAt(boxes0, sol), x0 = +fit.ox || 0, y0 = +fit.oy || 0, key = o => [o.l, o.n, o.c, o.d]; let bs = null;
          cand.forEach(p => { if (cutAt(boxes0, p) > b0) return; const F = printed(p), o = { p, l: lost(p, F), n: F.length, c: cutAt(EBW, p), d: Math.abs(p.ox - x0) + Math.abs(p.oy - y0) + (1 - p.k) * 1e3 };
            if (!bs) { bs = o; return; } const a = key(o), z = key(bs); for (let i = 0; i < a.length; i++) { if (a[i] < z[i] - 1e-9) { bs = o; return; } if (a[i] > z[i] + 1e-9) return; } });
          if (bs) sol = bs.p;
        }
        if (sol.k !== 1) {
          const k = sol.k, D2 = xf(draw, k, cx * (1 - k), cy * (1 - k)), mp = new Map(draw.map((q, i) => [q, D2[i]])); sh.prims = sh.prims.map(q => mp.get(q) || q); draw = D2;
          const pk = vw === 'det' ? 'det' : 'sld', pl = placed[pk] && placed[pk].place; if (pl) placed[pk].place = Object.assign({}, pl, { s: pl.s * k, px: pl.px * k + cx * (1 - k), py: pl.py * k + cy * (1 - k) });
        }
        if (Math.abs(sol.ox - (+fit.ox || 0)) > 1e-6 || Math.abs(sol.oy - (+fit.oy || 0)) > 1e-6) fit = Object.assign({}, fit, { ox: sol.ox, oy: sol.oy });
      }
      const ox = fit ? +fit.ox || 0 : 0, oy = fit ? +fit.oy || 0 : 0;
      const off = fit ? { legend: [ox, oy - (fit.r - 1) * FH], conn: [ox + (fit.c - 1) * FW, oy - (fit.r - 1) * FH] } : { legend: [0, 0], conn: [0, 0] };
      /* [E47] the legend and the CONNECTIONS box inside the frame's drawing area (their foot was cut by a frame's edge in the PDF) */
      ['legend', 'conn'].forEach(k => { const Q = sh.prims.filter(q => q.part === k); if (!Q.length) return; const lo = primBox(Q)[1]; if (lo < AREA.y0 + 0.8) off[k][1] += AREA.y0 + 0.8 - lo; });
      if (off.legend[0] || off.legend[1] || off.conn[0] || off.conn[1]) sh.prims = sh.prims.map(q => (q.part === 'legend' || q.part === 'conn') ? xf([q], 1, off[q.part][0], off[q.part][1])[0] : q);
      let fr = framesOf2(E, fit);
      /* [E49] (stage 31, F16: "the PDF has 5 blank detailed sheets") a grid laid by the app (not frames set by hand): a frame that holds nothing
         drawn (nor the legend, nor the CONNECTIONS box) is left out, so no blank page prints; the others keep their places */
      if (fit && fr.length > 1) { const LB2 = ['legend', 'conn'].map(k => sh.prims.filter(q => q.part === k)).filter(Q => Q.length).map(Q => primBox(Q)); /* (already where they print) */
        const kept = fr.filter(f => draw.some(q => holds(f, q)) || LB2.some(d => d[0] < f.r.x1 - 0.5 && d[2] > f.r.x0 + 0.5 && d[1] < f.r.y1 - 0.5 && d[3] > f.r.y0 + 0.5)); if (kept.length) fr = kept; }
      plan.mspace[vw] = { area: Object.assign({}, AREA), A, frames: fr, fit: fit && !fit.cover ? fit : null, auto: !!(fit && fit.cover), off, n: fr.length, fw: FW, fh: FH };
      const mid = q => { const b = primBox([q]); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
      /* (a line: each of its points on a sheet, as clipTo cuts it; words, a circle: their middle, as clipTo keeps them whole) */
      const onF = c => fr.some(f => c[0] >= f.r.x0 - 0.5 && c[0] <= f.r.x1 + 0.5 && c[1] >= f.r.y0 - 0.5 && c[1] <= f.r.y1 + 0.5);
      const outP = new Set(); draw.forEach((q, i) => { const P = q.k === 'pl' && q.pts ? q.pts : [mid(q)]; if (!P.every(c => c && onF(c))) outP.add(q.part ? String(q.part).replace(/^(lbl|clbl|len|tag):/, 'sym:') : '#' + i); });
      const outN = outP.size; plan.outside = plan.outside || {}; plan.outside[vw] = plan.mspace[vw].outside = [...outP].filter(k => k[0] !== '#').length || outN; /* [E47] (said quietly by the page: "n items outside the sheets · Fit") */
      if (model.modelSpace) {
        const G = new Gfx();
        fr.forEach((f, j) => { const n = G.p.length; G.rect(AREA.x0 + f.bx, AREA.y0 + f.by, FW, FH, 'MATCH'); G.tx(AREA.x0 + f.bx + 2, AREA.y1 + f.by - 2, 'Sheet ' + (j + 1), 3.6, 'MATCH', { va: 't', bold: true }); G.p.slice(n).forEach(q => { q.part = 'frm:' + f.i; }); });
        sh.prims = sh.prims.concat(G.p); return;
      }
      if (fr.length === 1 && !fr[0].x && !fr[0].y && !outN) { if (vw === 'det') sh.label = 'Splicing details'; return; } /* (one sheet as it always was) */
      const M = E ? applyEdits(sh.prims, E, 'sheet', kindOf) : sh.prims; /* (the legend's and the CONNECTIONS box's moves, before the frames cut them) */
      const S2 = fr.map((f, j) => { const prims = clipTo(xf(M, 1, -f.x, -f.y), AREA); if (fr.length > 1 && !model.noMatch && !(vw === 'det' && plan.detFold && plan.detFold.v === 2 && !hand)) prims.push( /* ([E76] whole rows on each sheet: a cable that goes on says so at its tag) */ ...matchMarks(fr, j, prims, n0));
        return { head, prims, vw, msDone: true, label: vw === 'det' ? 'Splicing details' + (fr.length > 1 ? ' ' + (j + 1) : '') : '' }; });
      list.splice(n0, 1, ...S2);
    };
    for (const v of views) {
      const head = HEADS[kind][v === 'detailed' ? 'detailed' : 'sld'];
      if (kind === 'access') {
        if (v === 'ftp') { const pg = accessFTP(plan); pg.forEach((prims, i) => list.push({ head, prims, vw: 'ftp', label: 'FTP' + (pg.length > 1 ? ' ' + (i + 1) : '') })); continue; } /* [E29] */
        if (v === 'detailed') {
          const pinD = ED.det && ED.det['@pin'], n0 = list.length; /* [E41] [E44] */
          if (model.detRows) { const AR = { x0: AREA.x0, y0: AREA.y0 + 16 + legEx(accessDetLegend(plan, AREA.x1 - AREA.x0)), x1: AREA.x1, y1: AREA.y1 }, tR = +gopt.text; plan.detLeg = AR.y0 - AREA.y0 + 1; plan.detText = tR > 0 ? tR : 0; plan.fitN = b => { const o = fitAuto(b, AR, Math.max(1.6, tR / 0.7), 2, null, tR); return o.c * o.r; }; plan.fitS = (b, w) => fitOf(b, AR, w[0], w[1], 1.6, 2).s; } /* [E75] */
          plan.detN0 = model.modelSpace ? 0 : n0; /* [E76] (a tag's SEE SHEET: as the canvas numbers this drawing's sheets, or as they print) */
          const bD = edDet();
          let fitD = null;
          if (!pinD) { const lg = accessDetLegend(plan, AREA.x1 - AREA.x0), AD = { x0: AREA.x0, y0: AREA.y0 + 16 + legEx(lg), x1: AREA.x1, y1: AREA.y1 }, mh = Math.min(...bD.prims.filter(p => p.k === 'tx').map(p => p.h)), t = +gopt.text;
            fitD = plan.detFit || fitAuto(bD, AD, t > 0 && mh > 0 ? Math.max(1.6, t / mh) : 1.6, 2, ED.det && ED.det['@fit'], t); }
          const r = detailedSheets(bD, head, w => tagged(accessDetLegend(plan, w), 'legend'), Object.assign({}, gopt, { pin: pinD || fitD }));
          r.sheets.forEach(sh => { sh.vw = 'det'; });
          list.push(...r.sheets); mspace(list, n0, r.draw, r.area, ED.det, head, 'det', pinD ? null : fitD);
        } else {
          /* the legend in columns at the left, the CONNECTIONS box (one row per leg) at the right, the diagram above them */
          const any = plan.legs.some(l => !l.bad), was = model.sldRows === 2 ? null : legendWas(plan, any ? 3 : 0), cwOf = l => Math.max(150, Math.min(250, AREA.x1 - AREA.x0 - l.w - 14)); /* (was: one kept from before 7.71 has the room it had) */
          const leg0 = tagged(accessLegend(plan, any ? 3 : 1, any ? AREA.x1 - AREA.x0 - (was ? cwOf(was) + 14 : 164) : 0), 'legend'), con0 = tagged(any ? accessConnections(plan, cwOf(was || leg0)) : null, 'conn');
          /* [E54] (stage 32, Q12, the owner: yes to "when the legend or the CONNECTIONS table doesn't fit, may it go alone on the last sheet")
             one taller than 45 % of the drawing area (it would crowd the diagram out) is left off the diagram's sheet and goes alone on a sheet
             after the single line's (the CONNECTIONS table on as many as its rows need, CONTINUED). model.noAlone: as before */
          const LIM = model.noAlone ? Infinity : 0.45 * (AREA.y1 - AREA.y0), conAlone = !!con0 && con0.h > LIM, legAlone = leg0.h > LIM;
          const leg = legAlone ? { prims: [], w: 0, h: 0 } : leg0, con = conAlone ? null : con0;
          const band = !!con || (conAlone && leg.h > 0), n0 = list.length, bandH = Math.max(was && leg.h < was.h + 0.5 ? 0 : leg.h, con ? con.h : 0, was && !legAlone ? was.h : 0), low = AREA.y0 + Math.max(20, leg.h + (was ? 3 : 8)), top0 = band ? AREA.y0 + 1 + bandH + 7 : low; /* ([E54] the CONNECTIONS alone: the legend's band as with it) */
          plan.sldArea = { w: AREA.x1 - AREA.x0, h: AREA.y1 - (band || model.sldRows === 2 ? top0 : AREA.y0 + 20) }; /* [E28] the room the sheet leaves the diagram */
          /* [E33] (demo 7, item 51: "a long single line folds or splits into several sheets with match lines and a key; labels never cramp") folded
             and still too small to read: split as the detailed drawing is (a key map, then each part on its sheet, match lines between them), the
             CONNECTIONS box on a sheet of its own after them. model.noSldSplit: one sheet, smaller */
          const sb = edSLD();
          const pin = ED.sld && ED.sld['@pin']; /* [E36] */
          /* ([E44] too small to read: a grid of frames, readable, in place of [E33]'s split) */
          const top = band ? AREA.y0 + 1 + bandH : 0, SA = { x0: AREA.x0, y0: band ? top + 7 : low, x1: AREA.x1, y1: AREA.y1 };
          /* ([E78] whole rows on each sheet: the frames one under the other, as the single line laid them) */
          const SG = plan.sldGrid, fitS = pin ? null : SG && !Array.isArray(ED.sld && ED.sld['@fit']) ? { s: SG.s, px: AREA.x0 + (AREA.x1 - AREA.x0 - SG.w * SG.s) / 2, py: AREA.y1 - SG.top * SG.s, c: 1, r: SG.r, rows: true } : fitAuto(sb, SA, 1.45, 0, ED.sld && ED.sld['@fit'], plan.sldShort && !model.noSldSplit ? +(plan.m.sldText || gopt.text) : 0);
          const pages = paginate([sb], { area: SA, center: true, grow: 1.45, pin: pin || fitS }); if (fitS && fitS.rows && sb.place) sb.place.r = fitS.r;
          if (!band) list.push(...sheetsOf(pages, head, () => xf(leg.prims, 1, AREA.x0, AREA.y0 + Math.max(13, leg.h + 1))));
          else list.push(...sheetsOf(pages, head, () => xf(leg.prims, 1, AREA.x0, top).concat(con ? xf(con.prims, 1, AREA.x1 - con.w, top) : [])));
          list.slice(n0).forEach(sh => { sh.vw = 'sld'; });
          if (pages.length === 1) mspace(list, n0, pages[0], SA, ED.sld, head, 'sld', pin ? null : fitS);
          /* ([E54] alone: at the top of a sheet of its own, after the single line's sheets) */
          if (legAlone) list.push({ head, prims: xf(leg0.prims, 1, AREA.x0, AREA.y1 - 2), vw: 'sld', msDone: true, label: 'Legend' });
          if (conAlone) { const nL = plan.legs.filter(l => !l.bad).length, W2 = AREA.x1 - AREA.x0 - 8, room = AREA.y1 - AREA.y0 - 6, parts = [];
            for (let i = 0; i < nL;) { let j = i + 1, b = accessConnections(plan, W2, [i, j]); while (j < nL) { const b2 = accessConnections(plan, W2, [i, j + 1]); if (b2.h > room) break; j++; b = b2; } parts.push(tagged(b, 'conn')); i = j; }
            parts.forEach((b, i) => list.push({ head, prims: xf(b.prims, 1, AREA.x0 + 4, AREA.y1 - 2), vw: 'sld', msDone: true, label: 'Connections' + (parts.length > 1 ? ' ' + (i + 1) : '') })); }
        }
      } else {
        const leg = bbLegend();
        if (v === 'detailed') { const r = detailedSheets(bbDetailed(plan)[0], head, bbDetLegend, gopt); if (r.grid) grids.push(Object.assign(r.grid, { first: list.length })); list.push(...r.sheets); }
        else list.push(...sheetsOf(paginate([bbSLD(plan)], { area: { x0: AREA.x0, y0: AREA.y0 + 16, x1: AREA.x1, y1: AREA.y1 }, center: true, grow: 1.45 }), head, () => xf(leg.prims, 1, AREA.x0, AREA.y0 + 7)));
      }
    }
    plan.warnings = [...new Set(plan.warn)];
    /* the SLD sheets' names for a sheet list (the detailed ones are named where they are made) */
    const nSld = list.filter(sh => !sh.label).length; let k = 0;
    list.forEach(sh => { if (!sh.label) sh.label = 'Single line' + (nSld > 1 ? ' ' + ++k : ''); });
    const sheets = finishSheets(list, model.title, logo(model.logo)); /* (beta 7.59) the Company logo, from the app */
    sheets.forEach((sh, i) => { let E2 = sh.vw === 'det' ? ED.det : ED.sld; if (E2 && list[i] && list[i].msDone) E2 = E2.title ? { title: E2.title } : null; if (E2) sh.prims = applyEdits(sh.prims, E2, 'sheet', kindOf); }); /* [E2] the legend, the connections, the title block ([E44] a frame's sheet: the title block's only) */
    if (slimOff) sheets.forEach(sh => sh.prims.forEach(p => { if (!p.lw && LW_OLD[p.lay] != null && p.k !== 'tx') p.lw = LW_OLD[p.lay]; })); /* [E18] the weights as before */
    slimOff = false;
    return { sheets, plan, warnings: plan.warnings, grids, place: { sld: placed.sld && placed.sld.place, det: placed.det && placed.det.place } };
  }
  /* the assignment alone, without drawing (fast: for live answers such as "This gives F25-30"): plan.legs, plan.fdus, plan.cableInfo, plan.warnings */
  function assign(model) { model = model || {}; return model.kind === 'broadband' ? bbPlan(model) : accessPlan(model); }
  const ftp = plan => plan && plan.sites ? ftpRows(plan) : []; /* [E29] the fiber termination plan's rows (a plan from assign or build) */
  const orient = (plan, id) => plan && plan.adj ? orientOf(plan, id) : []; /* [E31] a point's cable ends as the single line lays them out */

  /* ---------- [E2, E4] (demo) the Drawing's edits on the splicing drawings ----------
     A part is what a tap selects: on the single line diagram a site, closure or dummy NAP's symbol (sym:<id>), its words (lbl:<id>), a cable's
     line (cab:<key>), its words (clbl:<key>), its length box (len:<key>), its fibers at an enclosure (fib:<key>|<id>), an As-Built tag
     (tag:<id>|<the leg's other end>); on the detailed drawing an enclosure (sym:<id>), its name (lbl:<id>), a cable's bundle (cab:<key>) and
     words (clbl:<key>), each working fiber (fib:<key>|<f>), each splice (spl:<id>|<key>|<f>) and each port row (port:<id>:<p>) (beta 7.57, E2
     and E19: a cable by its own key, a tag by its leg, never by a place in a list: PK, partParse); on every sheet the legend, the
     CONNECTIONS box (conn) and the title block (title). An edit: { dx, dy (drawing units), s (size), rot (degrees), col: { rgb, aci },
     hl ('#RRGGBB': a fill behind it), hide, text: [lines], z: 'front' | 'back' }. A symbol moved takes its words, fibers, splices and ports with
     it and its cables' or fibers' ends stretch to it, so nothing comes apart.
     [E56] (stage 33, items 98 and 102, the owner: "can you make each label details to be move separately from other label/details" and "can you
     separate this per connection so that i can click the fiber separately") a point's words are pieces, each a part: its name (lbl:<id>:n), its
     record (lbl:<id>:r), each connection's line (lbl:<id>:c.<its far end>), a future cable's note (lbl:<id>:u.<where it goes>); on the single
     line a cable's fibers' words at a point are a line per connection (fib:<key>|<id>|<where they go>; x: the rest). The whole (lbl:<id>,
     fib:<key>|<id>) is the pieces'
     group (q.grp): an edit of it (an older project's, or the words typed in Edit details) acts on every piece, about the group's middle,
     before the piece's own edit. (Beta 7.59, the owner, 16 Dec: "1 selection is detach to other text details while the other one selected
     both") an end off the map (an existing FDU at a cable's far end, NOT NAMED YET: off:<pole>) has its pieces too, as every ODF: its words
     were one part (lbl:off:<pole>), the name picked and moved with its details; an edit saved on that key acts on its group as before. */
  const SHEET_PARTS = { legend: 1, conn: 1, title: 1 };
  function partOf(p, view) {
    if (p.part) return p.part;
    const pt = String(p.pt || ''), ref = String(p.ref || ''), ow = String(p.ow || ''), u = String(p.u || '');
    if (view === 'det') {
      if (/^(fib|spl|port):/.test(pt)) return pt;
      if (ow.indexOf('n:') === 0) return 'lbl:' + ow.slice(2);
      if (ow.indexOf('c:') === 0) return 'clbl:' + ow.slice(2);
      if (u.indexOf('pt:') === 0) return 'sym:' + u.slice(3);
      if (u.indexOf('cab:') === 0) return 'cab:' + u.slice(4);
      return '';
    }
    if (pt.indexOf('pt:') === 0) return 'sym:' + pt.slice(3);
    if (pt.indexOf('tag:') === 0) return pt;
    if (pt.indexOf('lbl:') === 0) return pt; /* (a point placed with no cable yet: its name and NO CABLE YET, with it) */
    if (pt.indexOf('len:') === 0) return pt;
    if (pt.indexOf('fb:') === 0) { const a = pt.slice(3).split('|'); return PK.fibS(a[0], a[1]); }
    if (pt.indexOf('leg:') === 0) return 'legend';
    if (ow.indexOf('e:') === 0) return 'fib:' + ow.slice(2);
    if (ref.indexOf('pt:') === 0) return 'lbl:' + ref.slice(3);
    if (ref.indexOf('cab:') === 0) return (p.k === 'tx' ? 'clbl:' : 'cab:') + ref.slice(4);
    if (ref.indexOf('leg:') === 0) return 'conn';
    return '';
  }
  function tagParts(prims, view) {
    prims.forEach(q => { if (q.part) return; let k = partOf(q, view); if (!k) return; const a = k.split(':');
      if (a[0] === 'lbl' && partParse(k, view).pc == null) { q.grp = k; k += ':' + (q.pc || 'n'); } /* [E56] ((beta 7.59) an end off the map's too, lbl:off:<pole>: its id holds a ":") */
      else if (view !== 'det' && a[0] === 'fib' && partParse(k, 'sld').pc == null) { q.grp = k; k += '|' + (q.pc || 'x'); }
      q.part = k; });
    return prims;
  }
  /* each part's box (and its prims' indexes), in the prims' own units */
  function partBoxes(prims) {
    const by = new Map();
    prims.forEach((q, i) => { if (!q.part) return; let e = by.get(q.part); if (!e) { e = { key: q.part, idx: [], box: null }; by.set(q.part, e); } e.idx.push(i); });
    by.forEach(e => { e.box = primBox(e.idx.map(i => prims[i])); });
    return by;
  }
  /* the parts a symbol takes with it when it is moved: its words, its fibers at it, its As-Built tags, its splices and port rows */
  const follows = (k, id, view) => { const a = partParse(k, view); if ((a.kind === 'lbl' || a.kind === 'tag' || a.kind === 'spl' || a.kind === 'port') && a.id === id) return true; return view !== 'det' && a.kind === 'fib' && a.id === id; }; /* ([E56] each piece of its words) */
  const isLink = (q, view) => q.k === 'pl' && (view === 'det' ? /^FIBER/.test(q.lay) : /^FOC_/.test(q.lay));
  /* [E37] the single line's cables whose ends moved (or are set) squared to the middle of their boxes' sides: prim index → its points; their
     words (clbl:, len:) moved to the new line's longest stretch, their fibers' words (fib:) to the new ends */
  function cableRoutes(prims, E, B, mv, syms, add) {
    const out = new Map(), symB = [], dirs = { L: [-1, 0], R: [1, 0], T: [0, 1], B: [0, -1] };
    B.forEach((e, k) => { if (k.indexOf('sym:') === 0) { const d = mv.get(k) || [0, 0], b = e.box; symB.push({ id: k.slice(4), b0: b, b: [b[0] + d[0], b[1] + d[1], b[2] + d[0], b[3] + d[1]], moved: !!mv.get(k) }); } });
    const at = pt => { let best = null; for (const S of symB) { const b = S.b0, g = 1.6; if (pt[0] >= b[0] - g && pt[0] <= b[2] + g && pt[1] >= b[1] - g && pt[1] <= b[3] + g) { const a = (b[2] - b[0]) * (b[3] - b[1]); if (!best || a < best.a) best = { S, a }; } } return best && best.S; };
    const C = [];
    prims.forEach((q, i) => {
      if (!(q.k === 'pl' && /^FOC_/.test(q.lay) && q.part && q.part.indexOf('cab:') === 0 && q.pts && q.pts.length >= 2)) return;
      const e = E[q.part] || {}, set = e.at && typeof e.at === 'object' ? e.at : {}, A = at(q.pts[0]), Bs = at(q.pts[q.pts.length - 1]); if (!A || !Bs || A === Bs) return;
      /* [E51] (stage 32, item 92: "the fiber line … must not be broken if it is connected") a line moved by hand: its longest stretch where it was
         dropped, its two ends on their boxes, square (it was moved off them before) */
      const hv = ((+e.dx || 0) || (+e.dy || 0)) && !(+e.s > 0) && !+e.rot;
      if (!hv && !A.moved && !Bs.moved && !set[A.id] && !set[Bs.id]) return; if (!hv && !e.at && (+e.s > 0 || +e.rot)) return; /* (a line scaled or turned by hand: as it is) */
      const ca = [(A.b[0] + A.b[2]) / 2, (A.b[1] + A.b[3]) / 2], cb = [(Bs.b[0] + Bs.b[2]) / 2, (Bs.b[1] + Bs.b[3]) / 2], dx = cb[0] - ca[0], dy = cb[1] - ca[1], hz = Math.abs(dx) >= Math.abs(dy);
      const auto = (me) => hz ? ((dx > 0) === me ? 'R' : 'L') : ((dy > 0) === me ? 'T' : 'B');
      const sa = /^[LRTB]$/.test(set[A.id]) ? set[A.id] : auto(true), sb = /^[LRTB]$/.test(set[Bs.id]) ? set[Bs.id] : auto(false);
      C.push({ i, q, ends: [{ S: A, s: sa, o: cb }, { S: Bs, s: sb, o: ca }], via: hv ? [+e.dx || 0, +e.dy || 0] : null, fix: !!(set[A.id] || set[Bs.id] || A.moved || Bs.moved) });
    });
    if (!C.length) return out;
    /* (several ends on one side: spread along it, in the order of where their other ends are) */
    const bySide = new Map(); C.forEach(c => c.ends.forEach(en => { const k = en.S.id + '|' + en.s; if (!bySide.has(k)) bySide.set(k, []); bySide.get(k).push(en); }));
    bySide.forEach(L => { const hz = L[0].s === 'L' || L[0].s === 'R'; L.sort((u, v) => hz ? u.o[1] - v.o[1] : u.o[0] - v.o[0]); L.forEach((en, j) => { en.t = (j + 1) / (L.length + 1); }); });
    const pOf = (b, s, t) => s === 'L' ? [b[0], b[1] + (b[3] - b[1]) * t] : s === 'R' ? [b[2], b[1] + (b[3] - b[1]) * t] : s === 'T' ? [b[0] + (b[2] - b[0]) * t, b[3]] : [b[0] + (b[2] - b[0]) * t, b[1]];
    const simp = P => { const o = []; P.forEach(p => { const l = o[o.length - 1]; if (l && Math.abs(l[0] - p[0]) < 1e-6 && Math.abs(l[1] - p[1]) < 1e-6) return; o.push(p); });
      for (let k = o.length - 2; k >= 1; k--) { const a = o[k - 1], b = o[k], c = o[k + 1]; if ((Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[0] - c[0]) < 1e-6) || (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(b[1] - c[1]) < 1e-6)) o.splice(k, 1); } return o; };
    /* (the longest stretch: one running the same way as the plan's line when it has one 8 mm or longer, so the words do not lie across it) */
    /* a square route from a side's stub to the other's: the fewest bends and the shortest, never back across its own box or doubling back
       (a side facing away goes round), across another symbol only when it must */
    const cross = (a, b, x, e) => { const lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1])], hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      return hi[0] > x[0] + e && lo[0] < x[2] - e && hi[1] > x[1] + e && lo[1] < x[3] - e; };
    const route = (P1, Q1, Q2, P2, ba, bb, st, others) => {
      const X = [(Q1[0] + Q2[0]) / 2, Q1[0], Q2[0], ba[0] - st, ba[2] + st, bb[0] - st, bb[2] + st], Y = [(Q1[1] + Q2[1]) / 2, Q1[1], Q2[1], ba[1] - st, ba[3] + st, bb[1] - st, bb[3] + st];
      const C2 = [[]]; /* (first: straight; a Z bent half way; an L; then round) */
      X.forEach(x => C2.push([[x, Q1[1]], [x, Q2[1]]])); Y.forEach(y => C2.push([[Q1[0], y], [Q2[0], y]])); C2.push([[Q2[0], Q1[1]]], [[Q1[0], Q2[1]]]);
      X.forEach(x => Y.forEach(y => { C2.push([[Q1[0], y], [x, y], [x, Q2[1]]]); C2.push([[x, Q1[1]], [x, y], [Q2[0], y]]); }));
      let best = null;
      C2.forEach(mid => {
        const R = [P1, Q1, ...mid, Q2, P2].filter((p, j, a) => !j || Math.abs(p[0] - a[j - 1][0]) > 1e-6 || Math.abs(p[1] - a[j - 1][1]) > 1e-6);
        let cost = 0, len = 0;
        for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1]; if (Math.abs(a[0] - b[0]) > 1e-6 && Math.abs(a[1] - b[1]) > 1e-6) return; len += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
          if (j + 2 < R.length) { const c = R[j + 2], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if (u[0] * v[0] + u[1] * v[1] < -1e-9) return; }
          if (j > 0 && j + 2 < R.length && (cross(a, b, ba, 0.01) || cross(a, b, bb, 0.01))) return;
          if (j > 0 && j + 2 < R.length) others.forEach(o => { if (cross(a, b, o, 0.01)) cost += 60; }); }
        const S = simp(R); cost += len + (S.length - 2) * 8;
        if (!best || cost < best.c - 1e-6) best = { c: cost, P: S };
      });
      return best ? best.P : simp([P1, Q1, Q2, P2]);
    };
    const longest = (P, hz) => { let best = null, same = null; for (let k = 0; k + 1 < P.length; k++) { const l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]), h = Math.abs(P[k + 1][1] - P[k][1]) < 1e-6, x = { l, h, m: [(P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2] };
      if (!best || l > best.l) best = x; if (hz != null && h === hz && l >= 8 && (!same || l > same.l)) same = x; } return (same || best || { m: P[0] }); };
    /* [E51] a line moved by hand: the plan's longest stretch moved as it was (level: up or down; upright: left or right), reached square from each
       end's stub; the fewest bends and the shortest, across another symbol only when it must; null: no square way (the plan's way then) */
    /* an end of a line (its last stretch level or upright, across its box's side) put on its box's side, the way it comes from */
    const onBox = (R, j, b) => { const p = R[j], n = R[j ? j - 1 : 1]; if (!n) return;
      if (Math.abs(p[0] - n[0]) < 1e-6 && p[0] >= b[0] - 1e-6 && p[0] <= b[2] + 1e-6) p[1] = n[1] >= b[3] ? b[3] : n[1] <= b[1] ? b[1] : p[1];
      else if (Math.abs(p[1] - n[1]) < 1e-6 && p[1] >= b[1] - 1e-6 && p[1] <= b[3] + 1e-6) p[0] = n[0] >= b[2] ? b[2] : n[0] <= b[0] ? b[0] : p[0]; };
    const viaRoute = (c, P1, Q1, Q2, P2, ba, bb, st, others) => {
      const L0 = longest(c.q.pts), hz = L0.h, v = hz ? L0.m[1] + c.via[1] : L0.m[0] + c.via[0];
      /* (moved along itself only: where it is, its two ends on their boxes; stage 33: the line as drawn stops short of a closure's box) */
      if (Math.abs(hz ? c.via[1] : c.via[0]) < 0.05) { if (c.fix) return null; const R = c.q.pts.map(p => p.slice()); onBox(R, 0, ba); onBox(R, R.length - 1, bb); return R; }
      const X = [Q1[0], Q2[0], (Q1[0] + Q2[0]) / 2], Y = [Q1[1], Q2[1], (Q1[1] + Q2[1]) / 2];
      const M = hz ? [[[Q1[0], v], [Q2[0], v]]].concat(X.map(x => [[x, Q1[1]], [x, v], [Q2[0], v]]), X.map(x => [[Q1[0], v], [x, v], [x, Q2[1]]]))
        : [[[v, Q1[1]], [v, Q2[1]]]].concat(Y.map(y => [[Q1[0], y], [v, y], [v, Q2[1]]]), Y.map(y => [[v, Q1[1]], [v, y], [Q2[0], y]]));
      let best = null;
      M.forEach(mid => {
        const R = simp([P1, Q1, ...mid, Q2, P2]); let cost = 0, len = 0, has = false;
        for (let j = 0; j + 1 < R.length; j++) { const a = R[j], b = R[j + 1]; if (Math.abs(a[0] - b[0]) > 1e-6 && Math.abs(a[1] - b[1]) > 1e-6) return; len += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
          if (hz ? Math.abs(a[1] - v) < 1e-6 && Math.abs(b[1] - v) < 1e-6 && Math.abs(a[0] - b[0]) > 1 : Math.abs(a[0] - v) < 1e-6 && Math.abs(b[0] - v) < 1e-6 && Math.abs(a[1] - b[1]) > 1) has = true;
          if (j + 2 < R.length) { const z = R[j + 2], u = [b[0] - a[0], b[1] - a[1]], w = [z[0] - b[0], z[1] - b[1]]; if (u[0] * w[0] + u[1] * w[1] < -1e-9) return; }
          if (j > 0 && j + 2 < R.length && (cross(a, b, ba, 0.01) || cross(a, b, bb, 0.01))) return;
          if (j > 0 && j + 2 < R.length) others.forEach(o => { if (cross(a, b, o, 0.01)) cost += 60; }); }
        if (!has) return; cost += len + (R.length - 2) * 8; if (!best || cost < best.c - 1e-6) best = { c: cost, P: R };
      });
      return best ? best.P : null;
    };
    C.forEach(c => {
      const [ea, eb] = c.ends, P1 = pOf(ea.S.b, ea.s, ea.t), P2 = pOf(eb.S.b, eb.s, eb.t), d1 = dirs[ea.s], d2 = dirs[eb.s], st = 2.5;
      const Q1 = [P1[0] + d1[0] * st, P1[1] + d1[1] * st], Q2 = [P2[0] + d2[0] * st, P2[1] + d2[1] * st];
      const oth = symB.filter(S => S !== ea.S && S !== eb.S).map(S => S.b);
      const P = (c.via && viaRoute(c, P1, Q1, Q2, P2, ea.S.b, eb.S.b, st, oth)) || route(P1, Q1, Q2, P2, ea.S.b, eb.S.b, st, oth), sides = {}; sides[ea.S.id] = ea.s; sides[eb.S.id] = eb.s; out.set(c.i, { P, sides });
      /* its words with it: the line's longest stretch then and now; its fibers' words by the ends (they followed their symbol) */
      const L0 = longest(c.q.pts), o0 = L0.m, n0 = longest(P, L0.h).m, dl = [n0[0] - o0[0], n0[1] - o0[1]], key = c.q.part.slice(4), ow = String(c.q.ow || '');
      add('clbl:' + key, dl); if (ow.indexOf('c:') === 0) { add(PK.len(ow.slice(2)), dl);
        [[c.q.pts[0], P1, ea.S], [c.q.pts[c.q.pts.length - 1], P2, eb.S]].forEach(([old, nw, S]) => { const sd = mv.get('sym:' + S.id) || [0, 0]; add(PK.fibS(ow.slice(2), S.id), [nw[0] - old[0] - sd[0], nw[1] - old[1] - sd[1]]); }); }
    });
    return out;
  }
  /* [E46] the detailed drawing's edits less its boxes' moves (drawn where they are already, their cables routed to them), [E51] and its bundles' */
  const noMoves = E => { const o = {}; Object.keys(E).forEach(k => { const e = E[k]; if (e && ((+e.dx || 0) || (+e.dy || 0)) && (/^sym:/.test(k) || (/^cab:/.test(k) && !e.hide && !(+e.s > 0) && !+e.rot))) { /* ([E51] a bundle's move too) */ const e2 = Object.assign({}, e); delete e2.dx; delete e2.dy; if (Object.keys(e2).length) o[k] = e2; } else o[k] = e; }); return o; };
  /* (stage 37, item 138, Edit text) what kind of words a part is, for All like it (E['@fmt'][kind]): a point's words by its type and piece
     ('lbl:closure:n', every closure's name), its tags and port rows by its type, a cable's words, its length, its fibers' words, a text box */
  function partKind(k, typeOf) {
    const a = partParse(k), t = id => (typeOf && typeOf(id)) || 'point';
    if (a.kind === 'lbl') return 'lbl:' + t(a.id) + (a.pc ? ':' + (/^pn/.test(a.pc) ? 'pn' : a.pc[0]) : '');
    if (a.kind === 'tag' || a.kind === 'port') return a.kind + ':' + t(a.id);
    return a.kind;
  }
  /* (beta 7.57, E2) Work saved before 7.57 kept its edits under keys made from places in lists (a cable its place among the cables:
     len:3, the detailed cab:3, clbl:3, fib:3:12, spl:<point>:3:12, the single line's fib:3:<point>:k1; a connection its number: lbl:<point>:ck1;
     a future cable's note its place: lbl:<point>:u0). oldKeys: what each part of a drawing was
     called then, { '<the old key>': '<its key now>' } (prims as tagParts left them, no edit applied; kOf(cable key): its place in the list).
     A name two parts shared then is left out: not matched for certain. */
  function oldKeys(prims, view, kOf) {
    const out = {}, bad = {}, put = (o, n) => { if (!o || o === n) return; if (out[o] != null && out[o] !== n) bad[o] = 1; out[o] = n; };
    const old = (k, q, grp) => {
      const a = partParse(k, view), ci = a.cab != null ? kOf(a.cab) : null, opc = q.opc != null ? String(q.opc) : null;
      if (a.kind === 'len') return ci == null ? '' : 'len:' + ci;
      if ((a.kind === 'cab' || a.kind === 'clbl') && view === 'det') return ci == null ? '' : a.kind + ':' + ci;
      if (a.kind === 'fib' && view === 'det') return ci == null || !(a.f >= 0) ? '' : 'fib:' + ci + ':' + a.f;
      if (a.kind === 'fib') return ci == null || a.id == null ? '' : 'fib:' + ci + ':' + a.id + (grp || a.pc == null ? '' : ':' + (opc != null ? opc : a.pc));
      if (a.kind === 'spl') return ci == null || a.id == null ? '' : 'spl:' + a.id + ':' + ci + ':' + a.f;
      if (a.kind === 'lbl' && !grp && a.pc && opc != null) return 'lbl:' + a.id + ':' + opc;
      if (a.kind === 'tag') return opc != null ? 'tag:' + a.id + ':' + opc : '';
      return '';
    };
    prims.forEach(q => { if (q.part) put(old(q.part, q, false), q.part); if (q.grp) put(old(q.grp, q, true), q.grp); });
    Object.keys(bad).forEach(k => { delete out[k]; });
    return out;
  }
  /** (beta 7.57, E2) The edits of a model's two drawings as saved before 7.57 (E: { sld, det }) under their keys of now: each
      old key of a part the drawing has now is renamed (its edit as it is); a key that names no part now (its cable or connection is not
      there, or two parts shared the name) is kept where it is, never put on another part; the label places kept from the last layout
      ('@lh') follow their cables. Returns { E (a copy; the one given when nothing changed), n: how many were renamed, kept: the old keys
      left as they are }. Run once on saved work (the caller marks it); a second run renames nothing. */
  function editsNow(E, model) {
    const res = { E, n: 0, kept: [] }; if (!E || typeof E !== 'object' || !model || model.kind === 'broadband') return res;
    const m = Object.assign({}, model, { edits: { sld: {}, det: {} } }); slimOff = !!m.noSlim;
    const plan = accessPlan(m), kI = new Map(plan.cables.map(c => [c.key, c.k])), kOf = key => (kI.has(key) ? kI.get(key) : null), byK = new Map(plan.cables.map(c => [String(c.k), c.key]));
    plan.auto = { sld: {}, det: {} };
    const isOld = (k, view) => { const i = k.indexOf(':'), kd = i < 0 ? k : k.slice(0, i), r = k.slice(i + 1);
      if (kd === 'len' || (view === 'det' && (kd === 'cab' || kd === 'clbl'))) return /^\d+$/.test(r) && !kI.has(r);
      if (kd === 'fib' || kd === 'spl' || kd === 'tag') return r.indexOf('|') < 0;
      return kd === 'lbl' && /:(c(?!\.)[^:]*|u\d+)$/.test(r); };
    const out = {};
    ['sld', 'det'].forEach(view => {
      const E0 = E[view]; if (!E0 || typeof E0 !== 'object') { if (E0 !== undefined) out[view] = E0; return; }
      const ks = Object.keys(E0).filter(k => k[0] !== '@' && isOld(k, view)), lh = E0['@lh'] && typeof E0['@lh'] === 'object' ? E0['@lh'] : null;
      const lhOld = lh ? Object.keys(lh).filter(h => (view === 'det' ? /^cab:\d+#\d+$/ : /^e:\d+:.*#\d+$/).test(h)) : [];
      if (!ks.length && !lhOld.length) { out[view] = E0; return; }
      const E1 = Object.assign({}, E0);
      if (ks.length) { const b = view === 'det' ? accessDetailed(plan)[0] : accessSLD(plan); tagParts(b.prims, view); const M = oldKeys(b.prims, view, kOf);
        ks.forEach(k => { const nk = M[k]; if (!nk || E1[nk] != null) { res.kept.push(view + ' ' + k); return; } E1[nk] = E0[k]; delete E1[k]; res.n++; }); }
      if (lhOld.length) { const L1 = Object.assign({}, lh); lhOld.forEach(h => { const x = view === 'det' ? /^cab:(\d+)(#\d+)$/.exec(h) : /^e:(\d+):(.*)(#\d+)$/.exec(h), key = byK.get(x[1]); delete L1[h];
          if (key != null) L1[view === 'det' ? 'cab:' + key + x[2] : 'e:' + key + '|' + x[2] + x[3]] = lh[h]; }); E1['@lh'] = L1; res.n++; }
      out[view] = E1;
    });
    if (!res.n) return res;
    res.E = Object.assign({}, E, out); return res;
  }
  /* the format of an edit (or of a kind): its fields (al align l/c/r, wr wrap width, sp line spacing, ts text size, fnt font, b bold, it italic,
     u underline, col colour, hl highlight, sh shadow) */
  const FMT = ['al', 'wr', 'sp', 'ts', 'fnt', 'b', 'it', 'u', 'col', 'hl', 'sh'];
  function applyEdits(prims, E, mode, kindOf) {
    if (!E) return prims;
    /* (stage 37, item 138) the format given to all words of a kind ('@fmt': { kind: format }), under each part's own edit */
    const KF = kindOf && E['@fmt'] && typeof E['@fmt'] === 'object' ? E['@fmt'] : null;
    if (KF && Object.keys(KF).length) { const E2 = Object.assign({}, E), seen = new Set(); prims.forEach(q => [q.part, q.grp].forEach(k => { if (!k || seen.has(k)) return; seen.add(k); const f = KF[kindOf(k)]; if (f && typeof f === 'object' && Object.keys(f).length) { const o = {}; FMT.forEach(x => { if (f[x] != null && f[x] !== '') o[x] = f[x]; }); if (Object.keys(o).length) E2[k] = Object.assign(o, E[k]); } })); E = E2; }
    const keys = Object.keys(E).filter(k => k[0] !== '@' && E[k] && Object.keys(E[k]).length); if (!keys.length) return prims; /* ('@pin' [E36]: no part) */
    const sheet = mode === 'sheet', view = mode === 'det' ? 'det' : 'sld', sp = k => !!SHEET_PARTS[k] || /^frm:/.test(k), want = k => !!E[k] && (sheet ? sp(k) : !sp(k)); /* ([E41] a sheet's frame: in sheet mm) */
    if (!keys.some(want)) return prims;
    const B = partBoxes(prims), mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    /* [E56] the groups with an edit of their own (the whole of a point's words): each one's box */
    const GB = new Map(); prims.forEach(q => { if (q.grp && want(q.grp) && E[q.grp]) { if (!GB.has(q.grp)) GB.set(q.grp, []); GB.get(q.grp).push(q); } }); GB.forEach((L, g) => GB.set(g, primBox(L)));
    const mkT = (c, sc, rot, d) => { const r = rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r); return pt => { const x = (pt[0] - c[0]) * sc, y = (pt[1] - c[1]) * sc; return [c[0] + x * cs - y * sn + d[0], c[1] + x * sn + y * cs + d[1]]; }; };
    const xfm = (q, T, sc, rot) => { if (q.pts) q.pts = q.pts.map(T); if (q.via) q.via = q.via.map(v => ({ ...v, pts: v.pts.map(T) })); /* ((beta 7.84) ODN: the light's own lines through a box) */ if (q.c) { q.c = T(q.c); q.r = q.r * sc; } if (q.k === 'tx') { q.p = T(q.p); q.h = q.h * sc; q.rot = (q.rot || 0) + rot; } if (q.box) { const a = T([q.box[0], q.box[1]]), b = T([q.box[2], q.box[3]]); q.box = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; } }; /* ((beta 7.59) a picture: its box, upright) */
    /* each part's move (its own, plus the symbol it follows) */
    const mv = new Map(), add = (k, d) => { const m = mv.get(k) || [0, 0]; mv.set(k, [m[0] + d[0], m[1] + d[1]]); };
    const syms = [];
    keys.filter(want).forEach(k => { const e = E[k]; if ((+e.dx || 0) || (+e.dy || 0)) { add(k, [+e.dx || 0, +e.dy || 0]); if (k.indexOf('sym:') === 0 && B.has(k)) syms.push({ id: k.slice(4), d: [+e.dx || 0, +e.dy || 0], box: B.get(k).box }); } });
    syms.forEach(S => B.forEach((e, k) => { if (k !== 'sym:' + S.id && follows(k, S.id, view)) add(k, S.d); }));
    const RT = view === 'sld' ? cableRoutes(prims, E, B, mv, syms, add) : new Map(); /* [E37] */
    const out = [], hl = new Map();
    prims.forEach((q0, i) => {
      const k = q0.part, e = k && want(k) ? E[k] : null, m = k ? mv.get(k) : null, ge = q0.grp && GB.has(q0.grp) ? E[q0.grp] : null;
      if ((e && e.hide) || (ge && ge.hide)) return;
      if (RT.has(i)) { const r = RT.get(i); out.push(Object.assign({}, q0, { pts: r.P, sides: r.sides }, e && e.col && e.col.rgb ? { col: { rgb: e.col.rgb, aci: e.col.aci } } : {})); return; }
      let q = q0;
      if (e || m || ge) {
        q = Object.assign({}, q0); let c = mid(B.get(k).box);
        /* ([E56] its group's edit first, about the group's middle; then its own, about its own middle where the group's put it) */
        if (ge) { const gs = +ge.s > 0 ? +ge.s : 1, gr = +ge.rot || 0, Tg = mkT(mid(GB.get(q0.grp)), gs, gr, [+ge.dx || 0, +ge.dy || 0]); xfm(q, Tg, gs, gr); c = Tg(c); if (ge.col && ge.col.rgb) q.col = { rgb: ge.col.rgb, aci: ge.col.aci }; }
        if (e || m) { const sc = e && +e.s > 0 ? +e.s : 1, rot = e && +e.rot ? +e.rot : 0; xfm(q, mkT(c, sc, rot, m || [0, 0]), sc, rot); }
        if (e && e.col && e.col.rgb) q.col = { rgb: e.col.rgb, aci: e.col.aci };
      } else if (syms.length && isLink(q0, view)) {
        /* a cable's line (or a fiber) whose end is at a symbol moved: that end goes with it */
        let moved = false; const pts = q0.pts.map(pt => { for (const S of syms) { const b = S.box, g = view === 'det' ? 0.8 : 1.6; if (pt[0] >= b[0] - g && pt[0] <= b[2] + g && pt[1] >= b[1] - g && pt[1] <= b[3] + g) { moved = true; return [pt[0] + S.d[0], pt[1] + S.d[1]]; } } return pt; });
        if (moved) q = Object.assign({}, q0, { pts });
      } else if (syms.length && view === 'det' && q0.k === 'tx' && !q0.part) {
        /* (a word with no part of its own in an enclosure moved, such as F25-72 NOT CUT: with it) */
        for (const S of syms) { const b = S.box; if (q0.p[0] >= b[0] && q0.p[0] <= b[2] && q0.p[1] >= b[1] && q0.p[1] <= b[3]) { q = Object.assign({}, q0, { p: [q0.p[0] + S.d[0], q0.p[1] + S.d[1]] }); break; } }
      }
      out.push(q);
    });
    /* its words written anew: one line per line (more lines: more texts under the last one; fewer: the rest left out). [E56] A group's first
       (its pieces' lines in the order they are drawn), then a piece's own */
    keys.filter(want).sort((a, b) => (GB.has(b) ? 1 : 0) - (GB.has(a) ? 1 : 0)).forEach(k => {
      const e = E[k]; if (!Array.isArray(e.text)) return; const grp = GB.has(k);
      const T = []; out.forEach((q, i) => { if (q && (grp ? q.grp === k : q.part === k) && q.k === 'tx') T.push(i); }); if (!T.length) return;
      if (!grp) T.sort((a, b) => out[b].p[1] - out[a].p[1] || out[a].p[0] - out[b].p[0]);
      const L = e.text.map(x => String(x == null ? '' : x)), last = out[T[T.length - 1]], prev = T.length > 1 ? out[T[T.length - 2]] : null;
      const step = prev ? [last.p[0] - prev.p[0], last.p[1] - prev.p[1]] : [0, -last.h * 1.55];
      /* (beta 7.57, E22, the owner: "once a label's text is edited, later data changes never show in it") the plan's own lines, as the data gives
         them now, kept on each line written anew (q.plan: { k: whose words, L: its lines before, j: this line's, -1 a line added }): the page says
         when they are no longer what they were as the words were typed */
      const own = T.map(i => String(out[i].s));
      T.forEach((i, j) => { if (j < L.length) out[i] = Object.assign({}, out[i], { s: L[j], plan: { k, L: own, j } }); else out[i] = null; });
      const extra = []; for (let j = T.length; j < L.length; j++) { const n = j - T.length + 1; extra.push(Object.assign({}, last, { s: L[j], p: [last.p[0] + step[0] * n, last.p[1] + step[1] * n], plan: { k, L: own, j: -1 } })); }
      if (extra.length) { const at = out.indexOf(out[T[T.length - 1]]); out.splice(at + 1, 0, ...extra); }
    });
    /* (stage 37, item 138, Edit text) its format: the font, bold, italic, underline and shadow each line's own; its alignment, wrap, line spacing
       and size laid out anew, its lines top first in their own frame, about the words' middle (aligned: the edge it is aligned to kept). A piece
       of a point's words keeps the edge away from its symbol (above it: its foot; else its top), the pieces beyond it moved as much as it grew
       (or shrank): the label stays one stack, clear of its symbol */
    const grew = new Map(), upM = new Map(), upOf = g => { if (upM.has(g)) return upM.get(g); const a = partParse(g, view), id = (a.kind === 'lbl' || a.kind === 'fib') && a.id != null ? a.id : '', sb = id && B.get('sym:' + id);
      let up = false; if (sb) { const gb = primBox(prims.filter(q => q.grp === g)); up = (gb[1] + gb[3]) / 2 > (sb.box[1] + sb.box[3]) / 2; } upM.set(g, up); return up; };
    keys.filter(want).forEach(k => {
      const e = E[k]; if (!FMT.some(x => x !== 'col' && x !== 'hl' && e[x] != null && e[x] !== '')) return; const grp = GB.has(k);
      const T = []; out.forEach((q, i) => { if (q && (grp ? q.grp === k : q.part === k) && q.k === 'tx' && !q.ldr) T.push(i); }); if (!T.length) return;
      const look = {}; if (FONTS.indexOf(e.fnt) > 0) look.fnt = e.fnt; if (typeof e.b === 'boolean') look.bold = e.b; if (e.it) look.it = 1; if (e.u) look.ul = 1;
      const sh = /^#[0-9a-f]{6}$/i.test(String(e.sh || '')) ? String(e.sh).toUpperCase() : ''; if (sh) look.shc = { rgb: sh, aci: aciNear(sh) };
      const al = /^[lcr]$/.test(e.al) ? e.al : '', ts = +e.ts > 0 ? +e.ts : 1, spc = +e.sp > 0 ? +e.sp : 1, wr = +e.wr > 0 ? +e.wr * (+e.s > 0 ? +e.s : 1) : 0;
      if (!al && !wr && ts === 1 && spc === 1) { T.forEach(i => { out[i] = Object.assign({}, out[i], look); }); return; }
      const Q = T.map(i => out[i]), r = (+Q[0].rot || 0) * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
      const U = q => q.p[0] * c + q.p[1] * sn, V = q => -q.p[0] * sn + q.p[1] * c, Wd = (u, v) => [u * c - v * sn, u * sn + v * c];
      const box = L => { let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity; L.forEach(q => { const w = txW(q), a = q.al === 'c' ? -w / 2 : q.al === 'r' ? -w : 0; u0 = Math.min(u0, U(q) + a); u1 = Math.max(u1, U(q) + a + w); v0 = Math.min(v0, V(q) - 0.25 * q.h); v1 = Math.max(v1, V(q) + 1.05 * q.h); }); return [u0, v0, u1, v1]; };
      Q.sort((a, b) => V(b) - V(a) || U(a) - U(b));
      const b0 = box(Q), uc = (b0[0] + b0[2]) / 2, ua = al === 'l' ? b0[0] : al === 'r' ? b0[2] : uc, gap = Q.map((q, j) => (j ? V(Q[j - 1]) - V(q) : 0));
      const nw = []; let v = V(Q[0]);
      Q.forEach((q, j) => {
        const q2 = Object.assign({}, q, look, { h: q.h * ts }), same = j && Math.abs(Q[j - 1].h - q.h) < 1e-6 ? gap[j] : j + 1 < Q.length && Math.abs(Q[j + 1].h - q.h) < 1e-6 ? gap[j + 1] : 1.55 * q.h;
        if (j) v -= gap[j] * ts * spc;
        (wr ? wrap(q.s, q2.h, wr, q2.bold, q2.fnt) : [q.s]).forEach((s2, m) => { if (m) v -= same * ts * spc; nw.push(Object.assign({}, q2, { s: s2, al: al || q.al, p: Wd(al ? ua : uc + (U(q) - uc) * ts, v) })); });
      });
      const piece = !grp && !!Q[0].grp && !r, up = piece && upOf(Q[0].grp), b1 = box(nw), dv = piece ? (up ? b0[1] - b1[1] : b0[3] - b1[3]) : (b0[1] + b0[3]) / 2 - (b1[1] + b1[3]) / 2; nw.forEach(q => { q.p = Wd(U(q), V(q) + dv); });
      if (piece) { if (!grew.has(Q[0].grp)) grew.set(Q[0].grp, []); grew.get(Q[0].grp).push({ k, up, top0: b0[3], bot0: b0[1], d: up ? b1[3] + dv - b0[3] : b1[1] + dv - b0[1] }); }
      const at = Math.min(...T); T.forEach(i => { out[i] = null; }); out.splice(at, 1, ...nw);
    });
    grew.forEach((L, g) => { const by = new Map(); out.forEach((q, i) => { if (q && q.grp === g && q.part && !L.some(x => x.k === q.part)) { if (!by.has(q.part)) by.set(q.part, []); by.get(q.part).push(i); } });
      by.forEach(I => { const pb = primBox(I.map(i => out[i])), d = L.reduce((t, x) => t + ((x.up ? x.top0 <= pb[1] + 0.3 : x.bot0 >= pb[3] - 0.3) ? x.d : 0), 0); if (Math.abs(d) < 1e-6) return;
        I.forEach(i => { const q = Object.assign({}, out[i]); if (q.p) q.p = [q.p[0], q.p[1] + d]; if (q.pts) q.pts = q.pts.map(v => [v[0], v[1] + d]); if (q.c) q.c = [q.c[0], q.c[1] + d]; out[i] = q; }); }); });
    let res = out.filter(Boolean);
    /* a highlight: a fill behind it, a little larger than it */
    keys.filter(want).forEach(k => {
      const e = E[k]; if (!e.hl || e.hide) return; const idx = []; res.forEach((q, i) => { if ((q.part === k || q.grp === k) && !q.ldr) idx.push(i); }); if (!idx.length) return; /* ([E51] behind the words, not their arrow; [E56] a group's: behind all its pieces) */
      const ps = idx.map(i => res[i]), g = 0.6, hex = String(e.hl).toUpperCase(), v = parseInt(hex.slice(1), 16), rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
      let best = 7, bd = Infinity; ACI_RGB.forEach((c, a) => { if (!c) return; const dd = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2; if (dd < bd) { bd = dd; best = a; } });
      /* (stage 34, item 110, as the Drawing's: "a little larger than their lines, turned with them") words turned alike: the box turned with them */
      const r0 = ps[0].k === 'tx' ? +ps[0].rot || 0 : 0, turn = r0 % 180 !== 0 && ps.every(q => q.k === 'tx' && (+q.rot || 0) === r0);
      let pts;
      if (turn) { const r = r0 * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r); let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
        ps.forEach(p => { const w = txW(p), a = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0, pu = p.p[0] * c + p.p[1] * sn, pv = -p.p[0] * sn + p.p[1] * c;
          u0 = Math.min(u0, pu + a); u1 = Math.max(u1, pu + a + w); v0 = Math.min(v0, pv - 0.25 * p.h); v1 = Math.max(v1, pv + 1.05 * p.h); });
        const W = (u, w) => [u * c - w * sn, u * sn + w * c]; pts = [W(u0 - g, v0 - g), W(u1 + g, v0 - g), W(u1 + g, v1 + g), W(u0 - g, v1 + g)]; }
      else { const b = primBox(ps); pts = [[b[0] - g, b[1] - g], [b[2] + g, b[1] - g], [b[2] + g, b[3] + g], [b[0] - g, b[3] + g]]; }
      const f = { k: 'fl', lay: 'HILITE', col: { rgb: hex, aci: best }, pts, part: k, hlf: 1 }; if (!GB.has(k) && ps[0].grp && ps.every(q => q.grp === ps[0].grp)) f.grp = ps[0].grp; /* ((stage 37) a piece's: moved with its words when the app moves the label) */
      hl.set(k, f); res.splice(idx[0], 0, f);
    });
    /* the draw order: to the front (drawn last) or to the back (drawn first) */
    const fr = keys.filter(k => want(k) && E[k].z === 'front'), bk = keys.filter(k => want(k) && E[k].z === 'back');
    if (fr.length || bk.length) { const on = (L, q) => L.indexOf(q.part) >= 0 || (!!q.grp && L.indexOf(q.grp) >= 0), front = res.filter(q => on(fr, q)), back = res.filter(q => on(bk, q) && !on(fr, q)); res = back.concat(res.filter(q => !on(fr, q) && !on(bk, q)), front); }
    return res;
  }
  /* the AutoCAD colour index's own colours (1-9), for a highlight's nearest */
  const ACI_RGB = [null, [255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255], [255, 255, 255], [128, 128, 128], [192, 192, 192]];
  /* (stage 37, item 138) a shadow's colour in the DXF (R12 has no true colour): the nearest of all the AutoCAD colours, 10-249 the 24 hues at five
     shades, each full and half strength; a grey (or black) the nearest grey, 250 the darkest (black would be 7, white on a dark screen) */
  const ACI_ALL = (() => { const A = ACI_RGB.slice(), hsv = (hd, S, Vv) => { const C = Vv * S, X = C * (1 - Math.abs((hd / 60) % 2 - 1)), m = Vv - C, k = Math.floor(hd / 60) % 6, R = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][k]; return R.map(x => Math.round(x + m)); };
    for (let i = 10; i < 250; i++) { const j = (i - 10) % 10; A[i] = hsv(Math.floor((i - 10) / 10) * 15, j & 1 ? 0.5 : 1, [255, 165, 127, 76, 38][j >> 1]); } [51, 80, 105, 130, 190, 255].forEach((g, k) => { A[250 + k] = [g, g, g]; }); return A; })();
  function aciNear(hex) {
    const v = parseInt(String(hex).slice(1), 16), rgb = [(v >> 16) & 255, (v >> 8) & 255, v & 255], grey = Math.max(...rgb) - Math.min(...rgb) < 24; let best = 250, bd = Infinity;
    ACI_ALL.forEach((c, a) => { if (!c || a === 7 || (grey !== (a === 8 || a === 9 || a >= 250))) return; const d = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2; if (d < bd) { bd = d; best = a; } });
    return best;
  }

  /* ---------- writers ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rgbOf = p => (p.col && p.col.rgb) || layerRGB(p.lay);
  const lwOf = p => p.lw || (LAYERS[p.lay] || LAYERS.TEXT)[2];
  const dashOf = p => p.dash != null ? !!p.dash : !!(LAYERS[p.lay] || [])[3]; /* ([E74] a line of its own look: dash) */
  /* (stage 37, item 138, Edit text) a text in SVG, with the page's stage (page/stage.js): as it always was, and with a format its font, italic,
     underline (a line under it, as the PDF draws it) and its shadow (a copy 0.08 of its height down and to the right, in its colour, under it).
     H: the sheet's height (y down), c: its colour, f: a number's rounding, es: escaping */
  const FAM = { narrow: "'Arial Narrow', Arial, Helvetica, sans-serif", times: "'Times New Roman', Times, serif", courier: "'Courier New', Courier, monospace" };
  /* (where a text's underline runs and its shadow sits: in its own frame, u along it, v up) */
  const txFrame = p => { const r = (p.rot || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), w = txW(p), a = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0, W = (u, v) => [p.p[0] + u * c - v * s, p.p[1] + u * s + v * c]; return { W, a, w, d: 0.08 * p.h }; };
  function txSVG(p, H, c, f, es) {
    const fz = f(p.h / capOf(p.fnt)), extra = (p.it ? ' font-style="italic"' : '') + (FAM[p.fnt] ? ` font-family="${FAM[p.fnt]}"` : '') + (p.fnt === 'narrow' ? ` textLength="${f(txW(p))}" lengthAdjust="spacingAndGlyphs"` : '');
    const one = (q, col) => { const x = f(q[0]), y = f(H - q[1]); return `<text x="${x}" y="${y}" font-size="${fz}"${p.bold ? ' font-weight="bold"' : ''}${extra} fill="${col}" text-anchor="${p.al === 'c' ? 'middle' : p.al === 'r' ? 'end' : 'start'}"${p.rot ? ` transform="rotate(${f(-p.rot)} ${x} ${y})"` : ''}>${es(p.s)}</text>`; };
    if (!p.ul && !p.shc) return one(p.p, c === '#ffffff' && !p.wt ? '#111111' : c);
    const F = txFrame(p), ul = (dv, col) => { const A = F.W(F.a + dv, -0.15 * p.h - dv), B = F.W(F.a + F.w + dv, -0.15 * p.h - dv); return `<line x1="${f(A[0])}" y1="${f(H - A[1])}" x2="${f(B[0])}" y2="${f(H - B[1])}" stroke="${col}" stroke-width="${f(Math.max(0.05, 0.07 * p.h))}"/>`; };
    const o = []; if (p.shc) { const q = F.W(F.d, -F.d); o.push(one(q, p.shc.rgb)); if (p.ul) o.push(ul(F.d, p.shc.rgb)); }
    const col = c === '#ffffff' && !p.wt ? '#111111' : c; o.push(one(p.p, col)); if (p.ul) o.push(ul(0, col)); return o.join('');
  }
  /* opts.hit (mm): under each tap target, invisible lines that wide and boxes behind its words, so a finger finds it */
  function toSVG(sheet, opts) {
    const H = sheet.h || SH.H, W = sheet.w || SH.W /* ([E82] a drawing whole: its own size) */, f = v => Math.round(v * 100) / 100, o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(W)} ${f(H)}" font-family="Helvetica, Arial, sans-serif"><rect width="${f(W)}" height="${f(H)}" fill="#ffffff"/>`];
    const hit = Math.max(0, +(opts && opts.hit) || 0); let cur = null, nIm = 0;
    for (const p of sheet.prims) {
      const c = rgbOf(p), ref = p.ref || null;
      if (ref !== cur) { if (cur) o.push('</g>'); if (ref) o.push(`<g data-ref="${esc(ref)}">`); cur = ref; }
      if (hit && ref) {
        if (p.k === 'pl') o.push(`<${p.close ? 'polygon' : 'polyline'} points="${p.pts.map(q => f(q[0]) + ',' + f(H - q[1])).join(' ')}" fill="none" stroke="transparent" stroke-width="${f(hit)}" stroke-linejoin="round" stroke-linecap="round"/>`);
        else if (p.k === 'tx') { const b = primBox([p]); o.push(`<rect x="${f(b[0] - 0.5)}" y="${f(H - b[3] - 0.5)}" width="${f(b[2] - b[0] + 1)}" height="${f(b[3] - b[1] + 1)}" fill="transparent"/>`); }
      }
      if (p.k === 'pl') o.push(`<${p.close ? 'polygon' : 'polyline'} points="${p.pts.map(q => f(q[0]) + ',' + f(H - q[1])).join(' ')}" fill="none" stroke="${c}" stroke-width="${f(Math.max(LW_OLD[p.lay] != null ? 0.03 : 0.12, lwOf(p)))}"${dashOf(p) ? ' stroke-dasharray="2.6 1.3"' : ''} stroke-linejoin="round"/>`);
      else if (p.k === 'fl') o.push(`<polygon points="${p.pts.map(q => f(q[0]) + ',' + f(H - q[1])).join(' ')}" fill="${c}"/>`);
      else if (p.k === 'ci') o.push(`<circle cx="${f(p.c[0])}" cy="${f(H - p.c[1])}" r="${f(p.r)}" fill="${p.fill ? c : 'none'}" stroke="${c}" stroke-width="${f(Math.max(0.12, lwOf(p)))}"/>`);
      else if (p.k === 'tx') o.push(txSVG(p, H, c, f, esc));
      else if (p.k === 'im' && p.im && p.im.ok === LOGO_OK) o.push(`<image data-im="${nIm++}" x="${f(p.box[0])}" y="${f(H - p.box[3])}" width="${f(p.box[2] - p.box[0])}" height="${f(p.box[3] - p.box[1])}" preserveAspectRatio="xMidYMid meet"/>`); /* ((beta 7.59) the logo: its picture given by logoInto) */
    }
    if (cur) o.push('</g>');
    /* the grid cells (key map, locator, match lines): see-through tap targets on top */
    (sheet.cells || []).forEach(c => o.push(`<rect data-ref="grid:${esc(c.name)}" x="${f(c.box[0])}" y="${f(H - c.box[3])}" width="${f(c.box[2] - c.box[0])}" height="${f(c.box[3] - c.box[1])}" fill="transparent" style="cursor:pointer"/>`));
    o.push('</svg>'); return o.join('');
  }
  const plain = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/·/g, '-').replace(/→/g, '->').replace(/↔/g, '<->').replace(/›/g, '>');
  const ascii = s => plain(s).replace(/[^\x20-\x7e]/g, '?');
  /* PDF (WinAnsi): a Latin-1 letter such as Ñ is written as its own byte; DXF R12 (ASCII): as \U+00D1, which CAD programs read back.
     (beta 7.57, E12, the owner: "Splicing PDF prints some characters as ? or -") the PDF's words are Windows-1252, as its fonts' WinAnsiEncoding
     says: … • € ™ ‘ ’ “ ” – — and the other signs it has are written as their own bytes (0x80-0x9F), · as 0xB7 (no longer a dash); → ↔ › as
     before (->, <->, >); a run of signs it does not have (an emoji with its joiners) one ?. The PDF's title and creator (PDFDocEncoding, where
     0x80-0x9F are other signs): as before (infoStr). The DXF: as before (dxfTxt). */
  const winAnsi = s => { s = String(s == null ? '' : s); if (s.normalize) s = s.normalize('NFC'); s = s.replace(/→/g, '->').replace(/↔/g, '<->').replace(/›/g, '>');
    let o = '', bad = false; for (const ch of s) { const c = ch.codePointAt(0);
      if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff)) { o += ch; bad = false; } else if (CP1252[c]) { o += String.fromCharCode(CP1252[c]); bad = false; } else if (!bad) { o += '?'; bad = true; } }
    return o; };
  const infoStr = s => plain(s).replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
  const dxfTxt = s => plain(s).replace(/[^\x20-\x7e]/g, ch => { const c = ch.charCodeAt(0); return c >= 0xa0 && c <= 0xffff && !(c >= 0xd800 && c <= 0xdfff) ? '\\U+' + c.toString(16).toUpperCase().padStart(4, '0') : '?'; });
  /* (stage 37, item 138) a text's PDF font: F1-F4 Helvetica (bold, oblique), F5-F8 Times, F9-F12 Courier, as the As-Plan's (dxfpdf.js FONTX) */
  const PDF_FONTS = { F3: 'Helvetica-Oblique', F4: 'Helvetica-BoldOblique', F5: 'Times-Roman', F6: 'Times-Bold', F7: 'Times-Italic', F8: 'Times-BoldItalic', F9: 'Courier', F10: 'Courier-Bold', F11: 'Courier-Oblique', F12: 'Courier-BoldOblique' };
  const pdfFont = p => { const fam = p.fnt === 'times' ? 5 : p.fnt === 'courier' ? 9 : 0; return fam ? 'F' + (fam + (p.bold ? (p.it ? 3 : 1) : p.it ? 2 : 0)) : p.bold ? (p.it ? 'F4' : 'F2') : p.it ? 'F3' : 'F1'; };
  function toPDF(sheets, meta) {
    const K = 72 / 25.4, objs = [null, null], add = s => { objs.push(s); return objs.length; }, n = v => (Math.round(v * 1000) / 1000).toString();
    const rgb = h => { const v = parseInt(h.slice(1), 16); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255].map(x => n(x)).join(' '); };
    const fR = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'), fB = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    /* (stage 37, item 138) the other fonts a text's format uses, as the As-Plan's PDF names them (dxfpdf.js fontRes): in the PDF only when used */
    const fx = {}; sheets.forEach(sh => sh.prims.forEach(p => { if (p.k !== 'tx') return; const r = pdfFont(p); if (r !== 'F1' && r !== 'F2' && !fx[r]) fx[r] = add(`<< /Type /Font /Subtype /Type1 /BaseFont /${PDF_FONTS[r]} /Encoding /WinAnsiEncoding >>`); }));
    const fres = Object.keys(fx).map(r => ` /${r} ${fx[r]} 0 R`).join('');
    /* (beta 7.59) the logo: its JPEG once in the file (an image XObject, DCTDecode), drawn in its box on each sheet */
    const XO = new Map(), bin = u => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return t; };
    const imOf = L => { let x = XO.get(L); if (x) return x; const cs = L.jnc === 1 ? '/DeviceGray' : L.jnc === 4 ? '/DeviceCMYK' : '/DeviceRGB', dec = L.jnc === 4 && L.jinv ? ' /Decode [1 0 1 0 1 0 1 0]' : '';
      x = { nm: 'Im' + (XO.size + 1), o: add(`<< /Type /XObject /Subtype /Image /Width ${L.jw} /Height ${L.jh} /ColorSpace ${cs} /BitsPerComponent 8${dec} /Filter /DCTDecode /Length ${L.jpg.length} >>\nstream\n${bin(L.jpg)}\nendstream`) }; XO.set(L, x); return x; };
    const kids = [];
    for (const sh of sheets) {
      const c = [`${n(K)} 0 0 ${n(K)} 0 0 cm 1 J 1 j`], xo = new Map();
      for (const p of sh.prims) {
        const col = rgbOf(p);
        if (p.k === 'im') { if (p.im && p.im.ok === LOGO_OK) { const x = imOf(p.im), b = p.box; xo.set(x.nm, x.o); c.push(`q ${n(b[2] - b[0])} 0 0 ${n(b[3] - b[1])} ${n(b[0])} ${n(b[1])} cm /${x.nm} Do Q`); } }
        else if (p.k === 'pl') { c.push(`${rgb(col)} RG ${n(Math.max(LW_OLD[p.lay] != null ? 0.03 : 0.1, lwOf(p)))} w ${dashOf(p) ? '[2.6 1.3] 0 d' : '[] 0 d'} ${p.pts.map((q, i) => n(q[0]) + ' ' + n(q[1]) + (i ? ' l' : ' m')).join(' ')} ${p.close ? 's' : 'S'}`); }
        else if (p.k === 'fl') c.push(`${rgb(col)} rg ${p.pts.map((q, i) => n(q[0]) + ' ' + n(q[1]) + (i ? ' l' : ' m')).join(' ')} h f`);
        else if (p.k === 'ci') { const [x, y] = p.c, r = p.r, k = 0.5523 * r; c.push(`${rgb(col)} ${p.fill ? 'rg' : 'RG'} ${n(Math.max(0.1, lwOf(p)))} w [] 0 d ${n(x + r)} ${n(y)} m ${n(x + r)} ${n(y + k)} ${n(x + k)} ${n(y + r)} ${n(x)} ${n(y + r)} c ${n(x - k)} ${n(y + r)} ${n(x - r)} ${n(y + k)} ${n(x - r)} ${n(y)} c ${n(x - r)} ${n(y - k)} ${n(x - k)} ${n(y - r)} ${n(x)} ${n(y - r)} c ${n(x + k)} ${n(y - r)} ${n(x + r)} ${n(y - k)} ${n(x + r)} ${n(y)} c ${p.fill ? 'f' : 'S'}`); }
        else if (p.k === 'tx') {
          const s = winAnsi(p.s), w = textW(s, p.h, p.bold, p.fnt), r = p.rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), a = p.al === 'c' ? -w / 2 : p.al === 'r' ? -w : 0;
          const x = p.p[0] + a * cs, y = p.p[1] + a * sn, t = s.replace(/[\\()]/g, m => '\\' + m);
          if (!p.fnt && !p.it && !p.ul && !p.shc) { c.push(`BT /${p.bold ? 'F2' : 'F1'} ${n(p.h / CAP)} Tf ${rgb(col === '#ffffff' && !p.wt ? '#111111' : col)} rg ${n(cs)} ${n(sn)} ${n(-sn)} ${n(cs)} ${n(x)} ${n(y)} Tm (${t}) Tj ET`); continue; }
          /* (stage 37, item 138) with a format: its shadow first (0.08 of its height down and to the right), then it; Arial Narrow as Helvetica at 0.82
             of its width; the underline a line under it */
          const d = 0.08 * p.h, one = (ox, oy, hx) => { const X = x + ox, Y = y + oy; c.push(`q BT /${pdfFont(p)} ${n(p.h / capOf(p.fnt))} Tf ${p.fnt === 'narrow' ? '82 Tz ' : ''}${rgb(hx)} rg ${n(cs)} ${n(sn)} ${n(-sn)} ${n(cs)} ${n(X)} ${n(Y)} Tm (${t}) Tj ET Q`);
            if (p.ul) { const v = -0.15 * p.h, x1 = X - v * sn, y1 = Y + v * cs; c.push(`q ${rgb(hx)} RG ${n(Math.max(0.05, 0.07 * p.h))} w [] 0 d ${n(x1)} ${n(y1)} m ${n(x1 + w * cs)} ${n(y1 + w * sn)} l S Q`); } };
          if (p.shc) one(d * (cs + sn), d * (sn - cs), p.shc.rgb);
          one(0, 0, col === '#ffffff' && !p.wt ? '#111111' : col);
        }
      }
      const body = c.join('\n'), cs = add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
      const xres = xo.size ? ` /XObject << ${[...xo].map(([k, o]) => `/${k} ${o} 0 R`).join(' ')} >>` : '';
      kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n((sh.w || SH.W) * K)} ${n((sh.h || SH.H) * K)}] /Resources << /Font << /F1 ${fR} 0 R /F2 ${fB} 0 R${fres} >>${xres} >> /Contents ${cs} 0 R >>`));
    }
    objs[0] = '<< /Type /Catalog /Pages 2 0 R >>'; objs[1] = `<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
    const pstr = s => '(' + infoStr(s).replace(/[\\()]/g, m => '\\' + m) + ')', info = add(`<< /Title ${pstr((meta && meta.title) || 'Splicing details')} /Creator ${pstr((meta && meta.creator) || 'G-eSAA splicing details')} /Producer ${pstr('G-eSAA')} >>`);
    let out = '%PDF-1.4\n%âãÏÓ\n'; const off = [];
    objs.forEach((o, i) => { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xr = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
    out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n';
    const b = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 255; return b;
  }
  /* (stage 37, item 138) a text's DXF style: its font's, upright, bold, italic or both (the TrueType files Windows has) */
  const DXF_TTF = { STANDARD: 'arial.ttf', BOLD: 'arialbd.ttf', ITALIC: 'ariali.ttf', BOLDITALIC: 'arialbi.ttf', NARROW: 'arialn.ttf', NARROW_BOLD: 'arialnb.ttf', NARROW_ITALIC: 'arialni.ttf', NARROW_BOLDITALIC: 'arialnbi.ttf',
    TIMES: 'times.ttf', TIMES_BOLD: 'timesbd.ttf', TIMES_ITALIC: 'timesi.ttf', TIMES_BOLDITALIC: 'timesbi.ttf', COURIER: 'cour.ttf', COURIER_BOLD: 'courbd.ttf', COURIER_ITALIC: 'couri.ttf', COURIER_BOLDITALIC: 'courbi.ttf' };
  const dxfStyle = p => { const f = { narrow: 'NARROW', times: 'TIMES', courier: 'COURIER' }[p.fnt] || '', b = (p.bold ? 'BOLD' : '') + (p.it ? 'ITALIC' : ''); return f ? f + (b ? '_' + b : '') : b || 'STANDARD'; };
  /* (beta 7.59, the owner: "Picture file next to DXF") the DXF is AutoCAD 2000's (AC1015), as the CEF plans' (modules/cef/50_export.js, toDXF2K):
     an R12 file cannot hold a picture. R2K: the fixed records of such a drawing (its classes, tables, model and first paper space, dictionaries),
     the same as the CEF plans'. Handles below 0x40 are theirs; everything added here is numbered from 0x100. */
  const R2K = {"classes":[["0","CLASS","1","ACDBDICTIONARYWDFLT","2","AcDbDictionaryWithDefault","3","ObjectDBX Classes","90","0","280","0","281","0"],["0","CLASS","1","SUN","2","AcDbSun","3","SCENEOE","90","1153","280","0","281","0"],["0","CLASS","1","VISUALSTYLE","2","AcDbVisualStyle","3","ObjectDBX Classes","90","4095","280","0","281","0"],["0","CLASS","1","MATERIAL","2","AcDbMaterial","3","ObjectDBX Classes","90","1153","280","0","281","0"],["0","CLASS","1","SCALE","2","AcDbScale","3","ObjectDBX Classes","90","1153","280","0","281","0"],["0","CLASS","1","TABLESTYLE","2","AcDbTableStyle","3","ObjectDBX Classes","90","4095","280","0","281","0"],["0","CLASS","1","MLEADERSTYLE","2","AcDbMLeaderStyle","3","ACDB_MLEADERSTYLE_CLASS","90","4095","280","0","281","0"],["0","CLASS","1","DICTIONARYVAR","2","AcDbDictionaryVar","3","ObjectDBX Classes","90","0","280","0","281","0"],["0","CLASS","1","CELLSTYLEMAP","2","AcDbCellStyleMap","3","ObjectDBX Classes","90","1152","280","0","281","0"],["0","CLASS","1","MENTALRAYRENDERSETTINGS","2","AcDbMentalRayRenderSettings","3","SCENEOE","90","1024","280","0","281","0"],["0","CLASS","1","ACDBDETAILVIEWSTYLE","2","AcDbDetailViewStyle","3","ObjectDBX Classes","90","1025","280","0","281","0"],["0","CLASS","1","ACDBSECTIONVIEWSTYLE","2","AcDbSectionViewStyle","3","ObjectDBX Classes","90","1025","280","0","281","0"],["0","CLASS","1","RASTERVARIABLES","2","AcDbRasterVariables","3","ISM","90","0","280","0","281","0"],["0","CLASS","1","ACDBPLACEHOLDER","2","AcDbPlaceHolder","3","ObjectDBX Classes","90","0","280","0","281","0"],["0","CLASS","1","LAYOUT","2","AcDbLayout","3","ObjectDBX Classes","90","0","280","0","281","0"],["0","CLASS","1","IMAGE","2","AcDbRasterImage","3","ISM","90","2175","280","0","281","1"],["0","CLASS","1","IMAGEDEF","2","AcDbRasterImageDef","3","ISM","90","0","280","0","281","0"],["0","CLASS","1","IMAGEDEF_REACTOR","2","AcDbRasterImageDefReactor","3","ISM","90","1","280","0","281","0"]],"vport":["0","VPORT","5","23","330","8","100","AcDbSymbolTableRecord","100","AcDbViewportTableRecord","2","*Active","70","0","10","0.0","20","0.0","11","1.0","21","1.0","12","0.0","22","0.0","13","0.0","23","0.0","14","0.5","24","0.5","15","0.5","25","0.5","16","0.0","26","0.0","36","1.0","17","0.0","27","0.0","37","0.0","40","1000.0","41","1.34","42","50.0","43","0.0","44","0.0","50","0.0","51","0.0","71","0","72","1000","73","1","74","3","75","0","76","0","77","0","78","0","281","0","65","0","146","0.0"],"ltypes":[["0","LTYPE","5","24","330","2","100","AcDbSymbolTableRecord","100","AcDbLinetypeTableRecord","2","ByBlock","70","0","3","","72","65","73","0","40","0.0"],["0","LTYPE","5","25","330","2","100","AcDbSymbolTableRecord","100","AcDbLinetypeTableRecord","2","ByLayer","70","0","3","","72","65","73","0","40","0.0"],["0","LTYPE","5","26","330","2","100","AcDbSymbolTableRecord","100","AcDbLinetypeTableRecord","2","Continuous","70","0","3","","72","65","73","0","40","0.0"]],"layer0":["0","LAYER","5","27","330","1","100","AcDbSymbolTableRecord","100","AcDbLayerTableRecord","2","0","70","0","62","7","6","Continuous","370","-3","390","13"],"layerDef":["0","LAYER","5","28","330","1","100","AcDbSymbolTableRecord","100","AcDbLayerTableRecord","2","Defpoints","70","0","62","7","6","Continuous","290","0","370","-3","390","13"],"style":["0","STYLE","5","29","330","5","100","AcDbSymbolTableRecord","100","AcDbTextStyleTableRecord","2","Standard","70","0","40","0.0","41","1.0","50","0.0","71","0","42","2.5","3","txt","4",""],"appid":["0","APPID","5","2A","330","3","100","AcDbSymbolTableRecord","100","AcDbRegAppTableRecord","2","ACAD","70","0"],"dimstyleTable":["0","TABLE","2","DIMSTYLE","5","4","330","0","100","AcDbSymbolTable","70","1","100","AcDbDimStyleTable"],"dimstyle":["0","DIMSTYLE","105","2B","330","4","100","AcDbSymbolTableRecord","100","AcDbDimStyleTableRecord","2","Standard","70","0","3","","4","","40","1.0","41","2.5","42","0.625","43","3.75","44","1.25","45","0.0","46","0.0","47","0.0","48","0.0","140","2.5","141","2.5","142","0.0","143","0.03937007874","144","1.0","145","0.0","146","1.0","147","0.625","148","0.0","71","0","72","0","73","0","74","0","75","0","76","0","77","1","78","8","79","3","170","0","171","3","172","1","173","0","174","0","175","0","176","0","177","0","178","0","179","2","271","2","272","2","273","2","274","3","275","0","276","0","277","2","278","44","279","0","280","0","281","0","282","0","283","0","284","8","285","0","286","0","288","0","289","3","371","-2","372","-2"],"blocks":[["0","BLOCK","5","18","330","17","100","AcDbEntity","8","0","100","AcDbBlockBegin","2","*Model_Space","70","0","10","0.0","20","0.0","30","0.0","3","*Model_Space","1",""],["0","ENDBLK","5","19","330","17","100","AcDbEntity","8","0","100","AcDbBlockEnd"],["0","BLOCK","5","1C","330","1B","100","AcDbEntity","8","0","100","AcDbBlockBegin","2","*Paper_Space","70","0","10","0.0","20","0.0","30","0.0","3","*Paper_Space","1",""],["0","ENDBLK","5","1D","330","1B","100","AcDbEntity","8","0","100","AcDbBlockEnd"]],"static":[["0","DICTIONARY","5","B","330","A","100","AcDbDictionary","281","1"],["0","DICTIONARY","5","C","330","A","100","AcDbDictionary","281","1"],["0","DICTIONARY","5","D","330","A","100","AcDbDictionary","281","1","3","Model","350","1A","3","Layout1","350","1E"],["0","DICTIONARY","5","E","330","A","100","AcDbDictionary","281","1","3","ByBlock","350","1F","3","ByLayer","350","20","3","Global","350","21"],["0","DICTIONARY","5","F","330","A","100","AcDbDictionary","281","1","3","Standard","350","2C"],["0","DICTIONARY","5","10","330","A","100","AcDbDictionary","281","1","3","Standard","350","22"],["0","DICTIONARY","5","11","330","A","100","AcDbDictionary","281","1"],["0","ACDBDICTIONARYWDFLT","5","12","330","A","100","AcDbDictionary","281","1","3","Normal","350","13","100","AcDbDictionaryWithDefault","340","13"],["0","ACDBPLACEHOLDER","5","13","330","12"],["0","DICTIONARY","5","14","330","A","100","AcDbDictionary","281","1"],["0","DICTIONARY","5","15","330","A","100","AcDbDictionary","281","1"],["0","DICTIONARY","5","16","330","A","100","AcDbDictionary","281","1"],["0","LAYOUT","5","1A","330","D","100","AcDbPlotSettings","1","","4","A3","6","","40","7.5","41","20.0","42","7.5","43","20.0","44","420.0","45","297.0","46","0.0","47","0.0","48","0.0","49","0.0","140","0.0","141","0.0","142","1.0","143","1.0","70","1024","72","1","73","0","74","5","7","","75","16","76","0","77","2","78","300","147","1.0","148","0.0","149","0.0","100","AcDbLayout","1","Model","70","1","71","0","10","0.0","20","0.0","11","420.0","21","297.0","12","0.0","22","0.0","32","0.0","14","1e+20","24","1e+20","34","1e+20","15","-1e+20","25","-1e+20","35","-1e+20","146","0.0","13","0.0","23","0.0","33","0.0","16","1.0","26","0.0","36","0.0","17","0.0","27","1.0","37","0.0","76","1","330","17"],["0","LAYOUT","5","1E","330","D","100","AcDbPlotSettings","1","","4","A3","6","","40","7.5","41","20.0","42","7.5","43","20.0","44","420.0","45","297.0","46","0.0","47","0.0","48","0.0","49","0.0","140","0.0","141","0.0","142","1.0","143","1.0","70","0","72","1","73","0","74","5","7","","75","16","76","0","77","2","78","300","147","1.0","148","0.0","149","0.0","100","AcDbLayout","1","Layout1","70","1","71","1","10","0.0","20","0.0","11","420.0","21","297.0","12","0.0","22","0.0","32","0.0","14","1e+20","24","1e+20","34","1e+20","15","-1e+20","25","-1e+20","35","-1e+20","146","0.0","13","0.0","23","0.0","33","0.0","16","1.0","26","0.0","36","0.0","17","0.0","27","1.0","37","0.0","76","1","330","1B"],["0","MATERIAL","5","1F","102","{ACAD_REACTORS","330","E","102","}","330","E","100","AcDbMaterial","1","ByBlock","2","","70","0","40","1.0","71","1","41","1.0","91","-1023410177","42","1.0","72","1","3","","73","1","74","1","75","1","44","0.5","73","0","45","1.0","46","1.0","77","1","4","","78","1","79","1","170","1","48","1.0","171","1","6","","172","1","173","1","174","1","140","1.0","141","1.0","175","1","7","","176","1","177","1","178","1","143","1.0","179","1","8","","270","1","271","1","272","1","145","1.0","146","1.0","273","1","9","","274","1","275","1","276","1","42","1.0","72","1","3","","73","1","74","1","75","1","94","63"],["0","MATERIAL","5","20","102","{ACAD_REACTORS","330","E","102","}","330","E","100","AcDbMaterial","1","ByLayer","2","","70","0","40","1.0","71","1","41","1.0","91","-1023410177","42","1.0","72","1","3","","73","1","74","1","75","1","44","0.5","73","0","45","1.0","46","1.0","77","1","4","","78","1","79","1","170","1","48","1.0","171","1","6","","172","1","173","1","174","1","140","1.0","141","1.0","175","1","7","","176","1","177","1","178","1","143","1.0","179","1","8","","270","1","271","1","272","1","145","1.0","146","1.0","273","1","9","","274","1","275","1","276","1","42","1.0","72","1","3","","73","1","74","1","75","1","94","63"],["0","MATERIAL","5","21","102","{ACAD_REACTORS","330","E","102","}","330","E","100","AcDbMaterial","1","Global","2","","70","0","40","1.0","71","1","41","1.0","91","-1023410177","42","1.0","72","1","3","","73","1","74","1","75","1","44","0.5","73","0","45","1.0","46","1.0","77","1","4","","78","1","79","1","170","1","48","1.0","171","1","6","","172","1","173","1","174","1","140","1.0","141","1.0","175","1","7","","176","1","177","1","178","1","143","1.0","179","1","8","","270","1","271","1","272","1","145","1.0","146","1.0","273","1","9","","274","1","275","1","276","1","42","1.0","72","1","3","","73","1","74","1","75","1","94","63"],["0","MLINESTYLE","5","22","102","{ACAD_REACTORS","330","10","102","}","330","10","100","AcDbMlineStyle","2","Standard","70","0","3","","62","256","51","90.0","52","90.0","71","2","49","0.5","62","256","6","BYLAYER","49","-0.5","62","256","6","BYLAYER"],["0","MLEADERSTYLE","5","2C","102","{ACAD_REACTORS","330","F","102","}","330","F","100","AcDbMLeaderStyle","179","2","170","2","171","1","172","0","90","2","40","0.0","41","0.0","173","1","91","-1056964608","92","-2","290","1","42","2.0","291","1","43","8.0","3","Standard","44","4.0","300","","342","29","174","1","175","1","176","0","178","1","93","-1056964608","45","4.0","292","0","297","0","46","4.0","94","-1056964608","47","1.0","49","1.0","140","1.0","294","1","141","0.0","177","0","142","1.0","295","0","296","0","143","3.75","271","0","272","9","273","9"]]};
  /* The sheets sit side by side in model space, 1 unit = 1 mm, as before (R12 until beta 7.59): the same layers (SPL_…), colours, DASHED,
     text styles and their TrueType fonts, entities (LWPOLYLINE in place of R12's POLYLINE) and places. (beta 7.59) The Company logo: an IMAGE
     on SPL_TITLE in each title block, linked to its picture file by its bare name (logoName: COMPANY_LOGO.png or .jpg), which goes next to the
     DXF (dxfFiles: in a ZIP with it); a CAD program that does not find the file there shows the picture's frame and its name. */
  function toDXF(sheets) {
    const n = v => { const r = Math.round(v * 1e4) / 1e4; return Number.isInteger(r) ? r + '.0' : String(r); };
    const buf = () => { const a = [], g = (...q) => { for (let i = 0; i < q.length; i += 2) a.push(String(q[i]).padStart(3, ' '), String(q[i + 1])); }; g.a = a; g.put = r => g(...r); return g; };
    let next = 0x100; const H = () => (next++).toString(16).toUpperCase();
    const GAP = 30, all = []; sheets.forEach((sh, i) => all.push(...xf(sh.prims, 1, i * (SH.W + GAP), 0)));
    /* the layers added for the leg states are declared only when a drawing uses them */
    const bb = primBox(all), ok = isFinite(bb[0]) && bb[0] <= bb[2], later = ['FOC_FUTURE', 'FIBER_RESERVED', 'SPLICE_NEW', 'MATCH', 'FIBER_ACTIVE', 'FIBER_SPARE', 'FIBER_NEW'], names = Object.keys(LAYERS).filter(k => later.indexOf(k) < 0 || all.some(p => p.lay === k));
    const x0 = ok ? bb[0] : 0, y0 = ok ? bb[1] : 0, x1 = ok ? bb[2] : 1, y1 = ok ? bb[3] : 1;
    /* (stage 37, item 138) the text styles: STANDARD (Arial) and BOLD as always, and those a text's format uses (Arial italic, Arial Narrow, Times New
       Roman, Courier New, each upright, bold, italic, bold italic) */
    const st = ['STANDARD', 'BOLD']; all.forEach(p => { if (p.k === 'tx') { const k = dxfStyle(p); if (st.indexOf(k) < 0) st.push(k); } });
    const dashH = H(), layH = {}, stH = {}; names.forEach(k => { layH[k] = H(); }); st.forEach((k, i) => { stH[k] = i ? H() : '29'; });
    /* (beta 7.59) the logo's picture file: one definition; a picture (and its reactor) in each title block */
    const defs = new Map(), pics = new Map();
    all.forEach(p => { if (p.k !== 'im' || !p.im || p.im.ok !== LOGO_OK) return; const file = logoName(p.im); let d = defs.get(file); if (!d) defs.set(file, d = { h: H(), L: p.im, users: [] }); const q = { d, hd: H(), re: H() }; d.users.push(q); pics.set(p, q); });
    /* ----- the drawing ----- */
    const E = buf();
    for (const p of all) {
      const L = 'SPL_' + (LAYERS[p.lay] ? p.lay : 'TEXT'), C = (p.col && p.col.aci != null && p.col.rgb !== layerRGB(p.lay) ? [62, p.col.aci] : []).concat(p.k === 'pl' && p.dash != null && !!p.dash !== !!(LAYERS[p.lay] || [])[3] ? [6, p.dash ? 'DASHED' : 'Continuous'] : []); /* ([E74] its own look) */
      const head = (t, CC, h) => E(0, t, 5, h || H(), 330, '17', 100, 'AcDbEntity', 8, L, ...CC);
      if (p.k === 'pl') {
        if (p.pts.length === 2 && !p.close) { head('LINE', C); E(100, 'AcDbLine', 10, n(p.pts[0][0]), 20, n(p.pts[0][1]), 30, '0.0', 11, n(p.pts[1][0]), 21, n(p.pts[1][1]), 31, '0.0'); }
        else { head('LWPOLYLINE', C); E(100, 'AcDbPolyline', 90, p.pts.length, 70, p.close ? 1 : 0); for (const q of p.pts) E(10, n(q[0]), 20, n(q[1])); }
      } else if (p.k === 'fl' || (p.k === 'ci' && p.fill)) {
        if (p.col && p.col.rgb === '#ffffff') continue;
        const pts = p.k === 'fl' ? p.pts : seq(0, 16).map(i => [p.c[0] + p.r * Math.cos(i * Math.PI / 8), p.c[1] + p.r * Math.sin(i * Math.PI / 8)]);
        for (let i = 1; i + 1 < pts.length; i++) { const a = pts[0], b = pts[i], c = pts[i + 1]; head('SOLID', C); E(100, 'AcDbTrace', 10, n(a[0]), 20, n(a[1]), 30, '0.0', 11, n(b[0]), 21, n(b[1]), 31, '0.0', 12, n(c[0]), 22, n(c[1]), 32, '0.0', 13, n(c[0]), 23, n(c[1]), 33, '0.0'); }
      } else if (p.k === 'ci') { head('CIRCLE', C); E(100, 'AcDbCircle', 10, n(p.c[0]), 20, n(p.c[1]), 30, '0.0', 40, n(p.r)); }
      else if (p.k === 'tx') {
        const s = dxfTxt(p.s); if (!s.trim()) continue;
        /* (stage 37, item 138) a shadow: a copy of it 0.08 of its height down and to the right, in its colour (the nearest AutoCAD colour), before it;
           underlined: %%u, as CAD programs read it */
        const one = (q, CC) => { head('TEXT', CC); E(100, 'AcDbText', 10, n(q[0]), 20, n(q[1]), 30, '0.0', 40, n(p.h), 1, (p.ul ? '%%u' : '') + s); if (p.rot) E(50, n((p.rot % 360 + 360) % 360)); E(7, dxfStyle(p));
          if (p.al !== 'l') E(72, p.al === 'c' ? 1 : 2, 11, n(q[0]), 21, n(q[1]), 31, '0.0'); E(100, 'AcDbText'); };
        if (p.shc) { const F = txFrame(p); one(F.W(F.d, -F.d), [62, p.shc.aci]); }
        one(p.p, C);
      } else if (p.k === 'im' && pics.has(p)) {
        /* (beta 7.59) the logo: its lower left corner, one pixel's width along x and height along y, its whole picture shown */
        const q = pics.get(p), d = q.d, b = p.box; head('IMAGE', [], q.hd);
        E(100, 'AcDbRasterImage', 90, 0, 10, n(b[0]), 20, n(b[1]), 30, '0.0', 11, ((b[2] - b[0]) / d.L.px).toPrecision(10), 21, '0.0', 31, '0.0', 12, '0.0', 22, ((b[3] - b[1]) / d.L.py).toPrecision(10), 32, '0.0');
        E(13, d.L.px, 23, d.L.py, 340, d.h, 70, 3, 280, 0, 281, 50, 282, 50, 283, 0, 360, q.re, 71, 1, 91, 2, 14, '-0.5', 24, '-0.5', 14, n(d.L.px - 0.5), 24, n(d.L.py - 0.5));
      }
    }
    /* ----- the objects: the dictionaries, the layouts; with the logo its picture's definition ----- */
    const O = buf(), root = [['ACAD_COLOR', 'B'], ['ACAD_GROUP', 'C'], ['ACAD_LAYOUT', 'D'], ['ACAD_MATERIAL', 'E'], ['ACAD_MLEADERSTYLE', 'F'], ['ACAD_MLINESTYLE', '10'], ['ACAD_PLOTSETTINGS', '11'], ['ACAD_PLOTSTYLENAME', '12'], ['ACAD_SCALELIST', '14'], ['ACAD_TABLESTYLE', '15'], ['ACAD_VISUALSTYLE', '16']].concat(defs.size ? [['ACAD_IMAGE_VARS', '32'], ['ACAD_IMAGE_DICT', '33']] : []);
    O(0, 'DICTIONARY', 5, 'A', 330, '0', 100, 'AcDbDictionary', 281, 1); for (const [k, h] of root) O(3, k, 350, h);
    R2K.static.forEach(O.put);
    if (defs.size) {
      O(0, 'RASTERVARIABLES', 5, '32', 102, '{ACAD_REACTORS', 330, 'A', 102, '}', 330, 'A', 100, 'AcDbRasterVariables', 90, 0, 70, 0, 71, 1, 72, 3);
      O(0, 'DICTIONARY', 5, '33', 330, 'A', 100, 'AcDbDictionary', 281, 1); let di = 0; for (const [file, d] of defs) O(3, file.replace(/\.[^.]+$/, '') + (++di > 1 ? '_' + di : ''), 350, d.h);
      for (const [file, d] of defs) { O(0, 'IMAGEDEF', 5, d.h, 102, '{ACAD_REACTORS', 330, '33'); for (const u of d.users) O(330, u.re); O(102, '}', 330, '33', 100, 'AcDbRasterImageDef', 90, 0, 1, file, 10, d.L.px, 20, d.L.py, 11, '0.01', 21, '0.01', 280, 1, 281, 0); }
      for (const d of defs.values()) for (const q of d.users) O(0, 'IMAGEDEF_REACTOR', 5, q.re, 330, q.hd, 100, 'AcDbRasterImageDefReactor', 90, 2, 330, q.hd);
    }
    /* ----- the head and the tables ----- */
    const T = buf(), seed = H();
    T(999, 'G-eSAA splicing details DXF R2000', 0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015', 9, '$ACADMAINTVER', 70, 6, 9, '$DWGCODEPAGE', 3, 'ANSI_1252', 9, '$INSBASE', 10, '0.0', 20, '0.0', 30, '0.0', 9, '$EXTMIN', 10, n(x0), 20, n(y0), 30, '0.0', 9, '$EXTMAX', 10, n(x1), 20, n(y1), 30, '0.0');
    T(9, '$LTSCALE', 40, '1.0', 9, '$LUNITS', 70, 2, 9, '$LUPREC', 70, 2, 9, '$INSUNITS', 70, 4, 9, '$MEASUREMENT', 70, 1, 9, '$TILEMODE', 70, 1, 9, '$HANDSEED', 5, seed, 0, 'ENDSEC');
    T(0, 'SECTION', 2, 'CLASSES'); R2K.classes.forEach(T.put); T(0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES');
    /* the view the drawing opens with: all of it (zoom extents) */
    { const vp = R2K.vport.slice(), setv = (c, v) => { const i = vp.findIndex((x, k) => k % 2 === 0 && x === String(c)); if (i >= 0) vp[i + 1] = String(v); }, asp = 1.6, w = (x1 - x0) * 1.06, h = (y1 - y0) * 1.06;
      setv(12, n((x0 + x1) / 2)); setv(22, n((y0 + y1) / 2)); setv(40, n(Math.max(h, w / asp, 1))); setv(41, n(asp));
      T(0, 'TABLE', 2, 'VPORT', 5, '8', 330, '0', 100, 'AcDbSymbolTable', 70, 1); T.put(vp); T(0, 'ENDTAB'); }
    T(0, 'TABLE', 2, 'LTYPE', 5, '2', 330, '0', 100, 'AcDbSymbolTable', 70, 4); R2K.ltypes.forEach(T.put);
    T(0, 'LTYPE', 5, dashH, 330, '2', 100, 'AcDbSymbolTableRecord', 100, 'AcDbLinetypeTableRecord', 2, 'DASHED', 70, 0, 3, 'Dashed __ __ __', 72, 65, 73, 2, 40, '3.9', 49, '2.6', 74, 0, 49, '-1.3', 74, 0, 0, 'ENDTAB');
    T(0, 'TABLE', 2, 'LAYER', 5, '1', 330, '0', 100, 'AcDbSymbolTable', 70, names.length + 2); T.put(R2K.layer0); T.put(R2K.layerDef);
    for (const k of names) T(0, 'LAYER', 5, layH[k], 330, '1', 100, 'AcDbSymbolTableRecord', 100, 'AcDbLayerTableRecord', 2, 'SPL_' + k, 70, 0, 62, LAYERS[k][0], 6, LAYERS[k][3] ? 'DASHED' : 'Continuous', 370, -3, 390, '13');
    T(0, 'ENDTAB', 0, 'TABLE', 2, 'STYLE', 5, '5', 330, '0', 100, 'AcDbSymbolTable', 70, st.length);
    st.forEach(k => T(0, 'STYLE', 5, stH[k], 330, '5', 100, 'AcDbSymbolTableRecord', 100, 'AcDbTextStyleTableRecord', 2, k, 70, 0, 40, '0.0', 41, '1.0', 50, '0.0', 71, 0, 42, '2.5', 3, DXF_TTF[k], 4, ''));
    T(0, 'ENDTAB', 0, 'TABLE', 2, 'VIEW', 5, '7', 330, '0', 100, 'AcDbSymbolTable', 70, 0, 0, 'ENDTAB', 0, 'TABLE', 2, 'UCS', 5, '6', 330, '0', 100, 'AcDbSymbolTable', 70, 0, 0, 'ENDTAB');
    T(0, 'TABLE', 2, 'APPID', 5, '3', 330, '0', 100, 'AcDbSymbolTable', 70, 1); T.put(R2K.appid); T(0, 'ENDTAB'); T.put(R2K.dimstyleTable); T.put(R2K.dimstyle); T(0, 'ENDTAB');
    T(0, 'TABLE', 2, 'BLOCK_RECORD', 5, '9', 330, '0', 100, 'AcDbSymbolTable', 70, 2);
    T(0, 'BLOCK_RECORD', 5, '17', 330, '9', 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, '*Model_Space', 340, '1A', 0, 'BLOCK_RECORD', 5, '1B', 330, '9', 100, 'AcDbSymbolTableRecord', 100, 'AcDbBlockTableRecord', 2, '*Paper_Space', 340, '1E');
    T(0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS'); R2K.blocks.forEach(T.put);
    T(0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES');
    const Z = buf(), Z2 = buf(); Z(0, 'ENDSEC', 0, 'SECTION', 2, 'OBJECTS'); Z2(0, 'ENDSEC', 0, 'EOF');
    return T.a.concat(E.a, Z.a, O.a, Z2.a).join('\r\n') + '\r\n';
  }
  /* (beta 7.59) the DXF's files: the DXF (name: base.dxf) and, when its sheets print the logo, the logo's picture file its IMAGE links to, to keep next
     to it (a ZIP of both): [{ name, data }] */
  function dxfFiles(sheets, base) { const L = logoIn(sheets), out = [{ name: String(base || 'SPLICING') + '.dxf', data: toDXF(sheets) }]; if (L) out.push({ name: logoName(L), data: L.bytes }); return out; }
  /* ZIP, stored (no compression) */
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc32 = d => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0; const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const f of files) {
      const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      parts.push(new Uint8Array(h.buffer), name, data); cen.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length;
    }
    const csize = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const all = parts.concat(cen, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; for (const b of all) { out.set(b, p); p += b.length; } return out;
  }

  /* ---------- made-up samples (no real sites, cables or people) ---------- */
  const T0 = { company: '', project: 'DEMO FIBER LINK', planId: 'PLAN-0001', site: 'SAMPLE SITE', exchange: 'DEMO EXCH', dwgNo: 'SPL-001', date: '', note: '', sign: [{ name: 'JUAN DELA CRUZ', role: 'OSP ENGINEERING' }, { name: 'MARIA GARCIA', role: 'OPERATIONS' }, { name: 'PEDRO SANTOS', role: 'OSP CONTRACTOR' }] };
  const site = (id, name, code, status, ports, extra) => Object.assign({ id, type: 'site', name, code, status, fdu: code + '_FDU_001', ports }, extra);
  const clo = (id, name, status, coords) => ({ id, type: 'closure', name, status, coords: coords || '' });
  const cab = (name, from, to, size, status, length, used, leg) => ({ name, from, to, size, status, length, used: used || '', leg: leg || '' });
  /* the Ask & Draw samples: cables with an id and the RUN they come from (fid); legs with an id and a state */
  const run = (id, fid, name, from, to, size, status, length, used) => ({ id, fid, name, from, to, size, status, length, used: used || '' });
  const samples = {
    access1: { label: '1 · New link through two closures', model: { kind: 'access', fpt: 12, title: Object.assign({}, T0, { site: 'MABINI TO SAN ROQUE' }),
      points: [site('a', 'MABINI', 'DMO180', 'new', 48), clo('c1', 'C1', 'new'), clo('c2', 'C2', 'new'), clo('c3', 'CL-0103', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 19-24' })],
      cables: [cab('72N-0001-L1', 'a', 'c1', 72, 'new', 30), cab('12N-0001-L1', 'c1', 'c2', 12, 'new', 2000), cab('12N-0001-L2', 'c2', 'c3', 12, 'new', 1200), cab('72E-0410-L1', 'c3', 'b', 72, 'existing', 0, '1-12')],
      links: [{ a: 'a', b: 'b', fibers: 6 }] } },
    access2: { label: '2 · New site on a branch', model: { kind: 'access', fpt: 12, title: Object.assign({}, T0, { site: 'MABINI BRANCH' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'new', 12), clo('c1', 'C1', 'new'), clo('c2', 'C2', 'new'), clo('c3', 'CL-0103', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 19-24' }), site('k', 'MABINI', 'DMO180', 'new', 48)],
      cables: [cab('72N-0111-L1', 'l', 'c1', 72, 'new', 30), cab('12N-0111-L1', 'c1', 'c2', 12, 'new', 2000), cab('12N-0111-L2', 'c2', 'c3', 12, 'new', 1200), cab('72E-0410-L1', 'c3', 'b', 72, 'existing', 0, '1-12'), cab('72N-0111-L3', 'c2', 'k', 72, 'new', 500)],
      links: [{ a: 'k', b: 'l', fibers: 6 }, { a: 'k', b: 'b', fibers: 6 }] } },
    access3: { label: '3 · Branch from an existing cable', model: { kind: 'access', fpt: 12, title: Object.assign({}, T0, { site: 'MABINI TAP' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'existing', 72, { active: '1-24' }), clo('c', 'CL-0207', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-24' }), site('k', 'MABINI', 'DMO180', 'new', 48)],
      cables: [cab('72E-0220-L1', 'l', 'c', 72, 'existing', 0, '1-24'), cab('72E-0220-L2', 'c', 'b', 72, 'existing', 0, '1-24'), cab('72N-0115-L1', 'c', 'k', 72, 'new', 500)],
      links: [{ a: 'k', b: 'l', fibers: 6 }, { a: 'k', b: 'b', fibers: 6 }] } },
    access4: { label: '4 · Two legs to one site', model: { kind: 'access', fpt: 12, title: Object.assign({}, T0, { site: 'MABINI TWO LEGS' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'existing', 72, { active: '1-24' }), clo('c1', 'CL-0207', 'existing', '6.8512, 125.1630'), clo('c2', 'CL-0208', 'existing', '6.8530, 125.1702'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-24' }), site('k', 'MABINI', 'DMO180', 'new', 48)],
      cables: [cab('72E-0220-L1', 'l', 'c1', 72, 'existing', 0, '1-24'), cab('72E-0220-L2', 'c1', 'c2', 72, 'existing', 0, '1-24'), cab('72E-0220-L3', 'c2', 'b', 72, 'existing', 0, '1-24'), cab('72N-0116-L1', 'c1', 'k', 72, 'new', 500, '', 'LEG 2'), cab('72N-0116-L2', 'c2', 'k', 72, 'new', 650, '', 'LEG 1')],
      links: [{ a: 'k', b: 'l', fibers: 6 }, { a: 'k', b: 'b', fibers: 6 }] } },
    access5: { label: '5 · Small cell on a dummy NAP', model: { kind: 'access', fpt: 12, title: Object.assign({}, T0, { site: 'SMALL CELL SC-01' }),
      points: [site('h', 'POBLACION', 'DMO300', 'existing', 72, { active: '1-12' }), clo('c1', 'C1', 'new'), Object.assign(clo('d', 'SC-01 DNAP', 'new'), { type: 'dnap', fdu: 'SC01_DNAP', ports: 12 })],
      cables: [cab('72E-0300-L1', 'h', 'c1', 72, 'existing', 0, '1-12'), cab('12N-0301-L1', 'c1', 'd', 12, 'new', 180)],
      links: [{ a: 'd', b: 'h', fibers: 2 }] } },
    ask1: { label: 'Ask 1 · One homing, one route', model: { kind: 'access', fpt: 12, stage: 'plan', title: Object.assign({}, T0, { site: 'MABINI TO SAN ROQUE', dwgNo: 'SPL-A01' }),
      points: [site('a', 'MABINI', 'DMO180', 'new', 48), clo('c1', 'C1', 'new'), clo('c2', 'C2', 'new'), clo('c3', 'CL-0103', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 19-24' })],
      cables: [run('k1', 'r1', '72N-0114-L1', 'a', 'c1', 72, 'new', 30), run('k2', 'r2', '12N-0115-L1', 'c1', 'c2', 12, 'new', 2000), run('k3', 'r2', '12N-0115-L2', 'c2', 'c3', 12, 'new', 1200), run('k4', 'r3', '72E-0410-L1', 'c3', 'b', 72, 'existing', 0, '1-12')],
      links: [{ id: 'g1', a: 'a', b: 'b', fibers: 6, state: 'tested' }] } },
    ask2: { label: 'Ask 2 · Two legs, one new build', model: { kind: 'access', fpt: 12, stage: 'plan', title: Object.assign({}, T0, { site: 'MABINI BRANCH', dwgNo: 'SPL-A02' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'new', 12), clo('c1', 'C1', 'new'), clo('c2', 'C2', 'new'), clo('c3', 'CL-0103', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 19-24' }), site('k', 'MABINI', 'DMO180', 'new', 48)],
      cables: [run('k1', 'r1', '72N-0111-L1', 'l', 'c1', 72, 'new', 30), run('k2', 'r2', '12N-0112-L1', 'c1', 'c2', 12, 'new', 2000), run('k3', 'r2', '12N-0112-L2', 'c2', 'c3', 12, 'new', 1200), run('k4', 'r3', '72E-0410-L1', 'c3', 'b', 72, 'existing', 0, '1-12'), run('k5', 'r4', '72N-0113-L1', 'c2', 'k', 72, 'new', 500)],
      links: [{ id: 'g1', a: 'k', b: 'l', fibers: 6, state: 'tested' }, { id: 'g2', a: 'k', b: 'b', fibers: 6, state: 'tested' }] } },
    ask3: { label: 'Ask 3 · Branch from an existing cable, one leg for later testing', model: { kind: 'access', fpt: 12, stage: 'plan', title: Object.assign({}, T0, { site: 'MABINI TAP', dwgNo: 'SPL-A03' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'existing', 72, { active: '1-2, 13-24' }), clo('c', 'CL-0207', 'existing', '6.8512, 125.1630'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 13-24' }), site('k', 'MABINI', 'DMO180', 'new', 48)],
      cables: [run('k1', 'r1', '72E-0220-L1', 'l', 'c', 72, 'existing', 0, '1-24'), run('k2', 'r1', '72E-0220-L2', 'c', 'b', 72, 'existing', 0, '1-24'), run('k3', 'r2', '72N-0115-L1', 'c', 'k', 72, 'new', 300)],
      links: [{ id: 'g1', a: 'k', b: 'l', fibers: 6, state: 'tested' }, { id: 'g2', a: 'k', b: 'b', fibers: 6, state: 'spliced' }] } },
    ask4: { label: 'Ask 4 · Two new routes to two homings', model: { kind: 'access', fpt: 12, stage: 'plan', title: Object.assign({}, T0, { site: 'MABINI TWO LEGS', dwgNo: 'SPL-A04' }),
      points: [site('l', 'BALIWAG', 'DMO784', 'existing', 72, { active: '1-2, 13-24' }), clo('c1', 'CL-0207', 'existing', '6.8512, 125.1630'), clo('c2', 'CL-0208', 'existing', '6.8530, 125.1702'), site('b', 'SAN ROQUE', 'DMO820', 'existing', 72, { active: '1-2, 13-24' }), site('k', 'MABINI', 'DMO180', 'new', 48, { split: 'half' })],
      cables: [run('k1', 'r1', '72E-0220-L1', 'l', 'c1', 72, 'existing', 0, '1-24'), run('k2', 'r1', '72E-0220-L2', 'c1', 'c2', 72, 'existing', 0, '1-24'), run('k3', 'r1', '72E-0220-L3', 'c2', 'b', 72, 'existing', 0, '1-24'), run('k4', 'r2', '72N-0116-L1', 'c1', 'k', 72, 'new', 500), run('k5', 'r3', '72N-0116-L2', 'c2', 'k', 72, 'new', 650)],
      links: [{ id: 'g1', a: 'k', b: 'l', fibers: 6, state: 'tested' }, { id: 'g2', a: 'k', b: 'b', fibers: 6, state: 'tested' }] } },
    ask5: { label: 'Ask 5 · Small cell on a dummy NAP (cable ID to follow)', model: { kind: 'access', fpt: 12, stage: 'plan', title: Object.assign({}, T0, { site: 'SMALL CELL SC-01', dwgNo: 'SPL-A05' }),
      points: [site('h', 'POBLACION', 'DMO300', 'existing', 72, { active: '1-12' }), clo('c1', 'C1', 'new'), Object.assign(clo('d', 'SC-01 DNAP', 'new'), { type: 'dnap', fdu: 'SC01_DNAP', ports: 12 })],
      cables: [run('k1', 'r1', '72E-0300-L1', 'h', 'c1', 72, 'existing', 0, '1-12'), run('k2', 'r2', '', 'c1', 'd', 12, 'new', 180)],
      links: [{ id: 'g1', a: 'd', b: 'h', fibers: 2, state: 'tested' }] } },
    broadband: { label: 'OLT · feeder, 2 mains, 11 lines', model: { kind: 'broadband', title: Object.assign({}, T0, { project: 'DEMO FTTH', site: 'DEMO OLT 1', dwgNo: 'SPL-OLT-01' }), demand: 280,
      olt: { name: 'DEMO OLT 1', code: 'DMO1680', odf: 'ODF-01', odfSize: 144 }, feeder: { use: true, name: 'FEEDER 1', size: 144, closure: '144C CLOSURE', first: 13 },
      mains: [{ id: 'm1', name: 'MAIN 1', size: 72, closure: '72C CLOSURE 1', first: 1 }, { id: 'm2', name: 'MAIN 2', size: 72, closure: '72C CLOSURE 2', first: 1 }],
      naps: [['m1', 'L001', 16, 'CC-0101', 'CC'], ['m1', 'L002', 8, 'GT-0102', 'OC'], ['m1', 'L002', 16, 'CC-0103', 'CC'], ['m1', 'L003', 16, 'CC-0104', 'CC'], ['m1', 'L004', 16, 'WP-0105', 'WP'], ['m1', 'L004', 16, 'CC-0106', 'CC'], ['m1', 'L005', 8, 'CC-0107', 'CC'],
        ['m1', 'L006', 16, 'CC-0108', 'CC'], ['m1', 'L006', 8, 'BT-0109', 'OC'], ['m1', 'L007', 16, 'CC-0110', 'CC'],
        ['m2', 'L008', 16, 'CC-0201', 'CC'], ['m2', 'L009', 16, 'CC-0202', 'CC'], ['m2', 'L009', 16, 'CC-0203', 'CC'], ['m2', 'L010', 8, 'GT-0204', 'OC'], ['m2', 'L011', 16, 'CC-0205', 'CC']]
        .map(([main, line, ports, pole, poleType]) => ({ main, line, ports, pole, poleType })) } }
  };

  /* ([E21] demo 6) where each port goes, for a page's port chips: [{ at: 'id|port', id, port, leg, txt }] */
  const portDest = P => P.m && P.m.noPortDest ? [] : [...destOf(P).at.entries()].map(([k, d]) => ({ at: k, id: d.id, port: d.port, leg: d.leg, txt: d.txt }));
  /* the colours and the highlights of Edit, on every network type (page/core.js, ../odn/spledit.js) */
  const COLS = [[0, 'As the plan', ''], [1, 'Red', '#e03131'], [2, 'Yellow', '#f2c500'], [3, 'Green', '#2b8a3e'], [4, 'Cyan', '#0aa5c8'], [5, 'Blue', '#1f5fd6'], [6, 'Magenta', '#c2255c'], [7, 'Black', '#111111'], [8, 'Grey', '#7a8691']];
  const HLS = [['#FFFF00', 'Yellow'], ['#FFF3A0', 'Light yellow'], ['#C8F7C5', 'Light green'], ['#CDE8FF', 'Light blue'], ['#FFD1E8', 'Pink'], ['#FFD8A8', 'Light orange'], ['#FFFFFF', 'White']];
  root.Splice = { build, whole, wholePDF, assign, portDest, ftp, orient, toSVG, toPDF, toDXF, zip, logo, logoIn, logoInto, logoName, dxfFiles, /* (beta 7.59) the Company logo */ parseRanges, fmtRanges, fiberColor, FIBER, samples, SHEET: SH, RULES, LAYERS, GRID, clashes, version: 'splice-7.33',
    partOf, tagParts, partBoxes, applyEdits, primBox, textW, CAP, partKind, txSVG, txW, capOf, FMT, partParse, partKey: PK, editsNow, odnEdits, odnKind, COLS, HLS }; /* (beta 7.57, E2: partParse, partKey, editsNow) */ /* [E4] (demo); (stage 37, item 138) */
})(typeof window !== 'undefined' ? window : globalThis);
