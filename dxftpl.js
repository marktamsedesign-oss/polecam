/* G-eSAA v2.30–2.35: the plan drawing (DXF) on the company's drawing template.
   The template is prepared once into a "seed" (tools/dxf-seed/make_seed.py): its sample route removed and every field the app
   fills marked @@TOKEN@@. This module fills a copy of the seed with a survey: the sheet grid (440 m cells at 1:1100), one GEO
   sheet per cell the route uses (GEO sheets are copied or removed to match), the viewports of the GEO sheets, KEYMAP and
   VICINITY MAP, the title blocks, the table of contents and the PMI table.
   v2.31, drawn like the template's sample: OpenStreetMap roads by class (width from the class, or the way's width / lanes) with
   one outline where roads meet; each pole beside its road on the side of its pin, the cable on the road side of the poles (past
   an arm when the pole has one); the template's own models with their attributes (proposed pole, electric pole, telco pole,
   arms, guys, loop, closure, NAP, site, ODF); labels placed where they do not overlap; named buildings and places nearby.
   v2.32: rounded road corners (arcs); cables red (new) / blue (existing), aerial as a broken line (the template's DASHED at
   linetype scale 7, as its sample), underground solid; pole symbols and labels smaller where poles stand close, the labels as
   text in the ID's direction (the template's attributes kept, hidden); the photo of each pole beside it (IMAGE, the JPEG next to
   the DXF); span lengths along the cable, sized to the span; the vicinity map: a street map picture (when the phone has one),
   the route in bold, and only that in its viewport (layers frozen per viewport). A layer the seed does not have is added
   (copied from layer 0) only for the photos and the vicinity map.
   v2.34 (your review of 2.33): one size for every pole, label, photo and span length of a drawing; photos right beside their
   pole with no line, covering nothing; the cable 2 m outside the road edge, close to the poles; road lines are obstacles for
   labels; every named road named on every GEO sheet; places turned along their road and kept inside a sheet; the vicinity
   route a broken line with no label; the company logo (or its name, centred) in every title block; the title sheet's
   AFI PLAN / AS-BUILT PLAN; field values that differ by place (title sheet, title block).
   v2.35: the company logo on the title sheet too; the vicinity route 3 × wider; the ROW table's cities / municipalities and
   barangays (from the app's road pack boundaries) each on one line of its cell.
   v2.33: each pole label one stack as the template's sample: material / tag without the material / (size) / latitude /
   longitude; a photo's line to its pole crosses no label and no road.
   Only the seed's own layers, blocks and text styles are used (the guy symbols are copied without their fixed "SG 6M" text,
   so the app writes a readable one). A field the app does not know stays blank.
   The output is plain AutoCAD 2018 DXF text; nothing here touches the network or the phone. Works in the browser
   (window.GeDxfTpl) and in Node (require) for the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.GeDxfTpl = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const HANDLE_CODES = (c) => (c >= 320 && c <= 369) || c === 390;
  const I = (v) => String(Math.round(v)).padStart(6);
  const F = (v) => { const n = Number(v); if (!Number.isFinite(n)) return '0.0'; const s = String(Math.round(n * 1e6) / 1e6); return /[.eE]/.test(s) ? s : `${s}.0`; };
  const codeStr = (c) => (c < 1000 ? String(c).padStart(3) : String(c));

  /* ---------------- the document ---------------- */
  class Doc {
    constructor(text) {
      const nl = text.indexOf('\r\n') >= 0 ? '\r\n' : '\n', lines = text.split(nl);
      if (lines.length && lines[lines.length - 1] === '') lines.pop();
      if (lines.length % 2) throw new Error('The drawing template is not a text DXF');
      const pairs = new Array(lines.length / 2);
      for (let i = 0, j = 0; i < lines.length; i += 2, j++) pairs[j] = [parseInt(lines[i], 10), lines[i + 1]];
      this.nl = nl; this.head = []; this.secs = []; this.tail = [];
      this.keepRaster = false; // v2.42.8: clean() keeps the picture settings (RASTERVARIABLES) of a drawing with no picture yet
      let i = 0;
      while (i < pairs.length && !(pairs[i][0] === 0 && pairs[i][1] === 'SECTION')) this.head.push(pairs[i++]);
      while (i < pairs.length) {
        if (pairs[i][0] === 0 && pairs[i][1] === 'SECTION') {
          const name = pairs[i + 1][1]; let j = i + 2; const body = [];
          while (j < pairs.length && !(pairs[j][0] === 0 && pairs[j][1] === 'ENDSEC')) body.push(pairs[j++]);
          const sec = { name, raw: null, recs: null };
          if (name === 'HEADER' || name === 'CLASSES' || name === 'THUMBNAILIMAGE') sec.raw = body;
          else { sec.recs = []; let cur = null; for (const p of body) { if (p[0] === 0) { cur = [p]; sec.recs.push(cur); } else if (cur) cur.push(p); } }
          this.secs.push(sec); i = j + 1;
        } else this.tail.push(pairs[i++]);
      }
      this.index();
      const hs = this.headerVar('$HANDSEED'); this.next = parseInt(hs[1], 16);
    }
    sec(name) { return this.secs.find((s) => s.name === name); }
    headerVar(name) { const r = this.sec('HEADER').raw; const k = r.findIndex((p) => p[0] === 9 && p[1] === name); return k >= 0 ? r[k + 1] : null; }
    index() {
      this.byHandle = new Map();
      for (const s of this.secs) if (s.recs) for (const r of s.recs) { const h = handleOf(r); if (h) this.byHandle.set(h, r); }
    }
    newHandle() { const h = this.next.toString(16).toUpperCase(); this.next++; return h; }
    text() {
      const hs = this.headerVar('$HANDSEED'); hs[1] = this.next.toString(16).toUpperCase();
      const out = [];
      const put = (p) => { out.push(codeStr(p[0])); out.push(typeof p[1] === 'string' && /[\r\n]/.test(p[1]) ? p[1].replace(/[\r\n]+/g, ' ') : p[1]); }; // v2.42.4: a line break in a value (a sheet cell with Alt+Enter) broke the file
      this.head.forEach(put);
      for (const s of this.secs) {
        put([0, 'SECTION']); put([2, s.name]);
        if (s.raw) s.raw.forEach(put); else for (const r of s.recs) r.forEach(put);
        put([0, 'ENDSEC']);
      }
      this.tail.forEach(put);
      return out.join('\r\n') + '\r\n'; // v2.42.8: CRLF always (AutoCAD's own; the template's line ends were kept before)
    }
  }
  const typ = (r) => r[0][1];
  function handleOf(r) { const c = typ(r) === 'DIMSTYLE' ? 105 : 5; const p = r.find((x) => x[0] === c); return p ? p[1] : null; }
  const get = (r, c, d) => { for (let i = 1; i < r.length; i++) if (r[i][0] === c) return r[i][1]; return d; };
  const all = (r, c) => r.filter((p, i) => i > 0 && p[0] === c).map((p) => p[1]);
  const num = (r, c, d) => { const v = get(r, c); return v == null ? d : parseFloat(v); };
  function owner(r) { let g = 0; for (let i = 1; i < r.length; i++) { const [c, v] = r[i]; if (c === 102) { g = v.startsWith('{') ? 1 : 0; continue; } if (c === 330 && !g) return v; } return null; }
  function setFirst(r, c, v) { for (let i = 1; i < r.length; i++) if (r[i][0] === c) { r[i][1] = v; return true; } return false; }
  /** Sets code c after the subclass marker 100 = sub (the first one there). */
  function setIn(r, sub, c, v) { const k = r.findIndex((p) => p[0] === 100 && p[1] === sub); for (let i = k + 1; k >= 0 && i < r.length; i++) { if (r[i][0] === 100) break; if (r[i][0] === c) { r[i][1] = v; return true; } } return false; }
  const stripGroups = (r, which) => { const out = []; let skip = false; for (const p of r) { if (p[0] === 102 && p[1].startsWith('{')) { if (!which || which.includes(p[1])) { skip = true; continue; } } if (p[0] === 102 && p[1] === '}' && skip) { skip = false; continue; } if (!skip) out.push(p); } return out; };

  /* ---------------- template structure ---------------- */
  function structure(d) {
    const T = d.sec('TABLES').recs, B = d.sec('BLOCKS').recs, O = d.sec('OBJECTS').recs, E = d.sec('ENTITIES').recs;
    const br = new Map(), brByName = new Map();
    T.forEach((r) => { if (typ(r) === 'BLOCK_RECORD') { br.set(get(r, 5), r); brByName.set(get(r, 2), r); } });
    const layouts = [];
    O.forEach((r) => { if (typ(r) === 'LAYOUT') layouts.push({ rec: r, name: all(r, 1).slice(-1)[0], brh: all(r, 330).slice(-1)[0] }); });
    const blocks = new Map(); let cur = null;
    B.forEach((r) => { const t = typ(r); if (t === 'BLOCK') { cur = { name: get(r, 2), begin: r, ents: [], end: null }; blocks.set(cur.name, cur); } else if (t === 'ENDBLK') { if (cur) cur.end = r; cur = null; } else if (cur) cur.ents.push(r); });
    const layers = new Map(); T.forEach((r) => { if (typ(r) === 'LAYER') layers.set(get(r, 2), r); });
    const styles = new Set(); T.forEach((r) => { if (typ(r) === 'STYLE') styles.add(get(r, 2)); });
    const ltypes = new Set(); T.forEach((r) => { if (typ(r) === 'LTYPE') ltypes.add(get(r, 2)); });
    const model = brByName.get('*Model_Space'), paper = brByName.get('*Paper_Space');
    return { T, B, O, E, br, brByName, layouts, blocks, layers, styles, ltypes, modelH: get(model, 5), paperH: get(paper, 5) };
  }
  function layoutEnts(d, S, L) {
    const r = S.br.get(L.brh), bn = get(r, 2);
    if (bn === '*Paper_Space') return S.E.filter((e) => String(get(e, 67, '0')).trim() === '1');
    return S.blocks.get(bn).ents;
  }

  /* ---------------- v2.42.8: the cleanup pass ----------------
     The company template was turned into DXF by LibreDWG 0.14, which leaves records AutoCAD refuses ("Invalid symbol table record
     name: *Multiple", "Premature end of object", "GEODATA … DXF read error"); lenient viewers open such a file, AutoCAD discards it.
     This pass repairs them. It runs on the template before it is filled and again on every export, and it is idempotent: run on its
     own output it changes nothing. The rules (the team's fix_dxf.py, tested in AutoCAD for Mac, rules 1-11; 12-13 and the rest new):
      1 one *Active VPORT only (4.7: whole screen)  2 ATTRIB / ATTDEF: the bogus embedded AcDbXrecord tail stripped
      3 GEODATA dropped                             4 REGION / 3DSOLID / BODY dropped when there is no ACDSDATA section
                                                    (and an INSERT of a block left empty)
      5 MULTILEADER dropped                         6, 11 pointers (347 materials, 340, 348, 331, 360…) to missing objects removed
      7 dictionary entries to missing objects removed     8 objects whose owner is missing dropped (repeated)
      9 SORTENTSTABLE: its block record (330) after the subclass marker   10 LibreDWG's styles and settings objects dropped
     12 MTEXT reference width (41) far below its text's width: set to the real width or 0 (no wrapping); over 1000 times its text's
        width (v2.42.10): 0; ^J written as \P
     13 IMAGEDEFs no IMAGE uses dropped (with their dictionary entries; RASTERVARIABLES too when no image is left)
     14 DIMSTYLE colours written as packed true colours (176-178): their colour index
     15 a block drawn more than 1 km from its base point: its drawing moved to the base point, its inserts moved to match (nothing
        drawn moves; the insertion points sit on their symbols)
     16 fonts AutoCAD for Mac may not have (Vineta BT; v2.42.10: Swiss 721 BdCnOul, SimSun, CG Omega, SASB / hand1 / SUPEROS SHX):
        Arial, Arial bold or ROMANS (in the text styles and inside MTEXT)
     17 (v2.42.9, .10) MTEXT: the embedded object LibreDWG wrote with its direction and insertion swapped (AutoCAD turned and moved
        those texts): dropped (one column or none) or written as AutoCAD reads it (several columns)
     18 (v2.42.10) VIEWPORT: frozen layers under 331, not 341 (G-eSAA's own mistake before v2.42.10; AutoCAD froze nothing)
     19 (beta 4.7) the picture classes (IMAGE, IMAGEDEF, IMAGEDEF_REACTOR, RASTERVARIABLES): their instance count (91) the drawing's
     and: header variables pointing to missing objects removed; $HANDSEED above every handle; each table's count its records. */
  // v2.42.10: fonts AutoCAD for Mac may not have, and their stand-ins (16)
  const FONT_TTF = [
    { file: /vinet/i, face: /^\s*Vineta BT\s*$/i, to: 'arial.ttf' }, { file: /swisscbo/i, face: /^\s*Swis721 BdCnOul BT\s*$/i, to: 'arialbd.ttf', bold: true, narrow: 0.78 }, // (condensed: Arial bold narrowed to its width)
    { file: /simsun/i, face: /^\s*SimSun\s*$/i, to: 'arial.ttf' }, { file: /^(?!)$/, face: /^\s*CG Omega\s*$/i, to: 'arial.ttf' },
  ];
  const FONT_SHX = /^(SASB____|hand1|SUPEROS)\.shx$/i;
  const FONT_INLINE = /\\f\s*(Vineta BT|SimSun|CG Omega|Swis721 BdCnOul BT)\|b(\d)\|i(\d)[^;]*;/i;
  const DROP_OBJ = new Set(['GEODATA', 'SUN', 'VISUALSTYLE', 'TABLESTYLE', 'MLEADERSTYLE', 'ACDBSECTIONVIEWSTYLE', 'ACDBDETAILVIEWSTYLE', 'ACDB_DYNAMICBLOCKPURGEPREVENTER_VERSION']);
  const PTR = (c) => (c >= 331 && c <= 369) || c === 390;
  /** An MTEXT's text without its format codes, as lines (to measure it). */
  function mtextLines(s) {
    return String(s).replace(/\\\\/g, '\\').replace(/\\[{}]/g, 'x').replace(/\\p[^;]*;/g, '').replace(/\\[fFcCHhWwAaQqTt][^;]*;/g, '')
      .replace(/\\S([^;]*);/g, (m, a) => a.replace(/[\^#/]/g, ' ')).replace(/\\[LlOoKk]/g, '').replace(/\\[PN]/g, '\n').replace(/\\~/g, ' ')
      .replace(/[{}]/g, '').replace(/\^J/g, '\n').replace(/\^I/g, ' ').split('\n');
  }
  /** About how wide an MTEXT's longest line is (its height × 0.6 per character). */
  function mtextWidth(r) { const h = num(r, 40, 0), L = mtextLines(textOf(r)); return h * 0.6 * Math.max(0, ...L.map((x) => x.trim().length)); }
  /** Index of the first code c of the MTEXT's own part (after 100 AcDbMText, before its embedded object). */
  function mtextIdx(r, c) { const k = r.findIndex((p) => p[0] === 100 && p[1] === 'AcDbMText'); for (let i = k + 1; k >= 0 && i < r.length; i++) { if (r[i][0] === 101 || r[i][0] === 100) return -1; if (r[i][0] === c) return i; } return -1; }
  function clean(d) {
    const log = {}, inc = (k, n) => { log[k] = (log[k] || 0) + (n == null ? 1 : n); };
    const T = d.sec('TABLES'), B = d.sec('BLOCKS'), E = d.sec('ENTITIES'), O = d.sec('OBJECTS'), hasAcds = !!d.sec('ACDSDATA');
    const drop = new Set(); // records dropped (by identity)
    // 1. one *Active VPORT; beta 4.7: over the whole screen. The company template's model view was saved as two tiled viewports side
    // by side (two *Active records, the left and the right half): the one kept covered the left half only, so AutoCAD opened the
    // plan in the left half with the right half of the screen blank. Its aspect (41) becomes the whole screen's.
    // beta 4.7: a template with no *Active record (named configurations only): its first VPORT is kept as *Active (the table was
    // left empty, and AutoCAD opened on a view of its own instead of the plan)
    let active = T.recs.find((r) => typ(r) === 'VPORT' && String(get(r, 2, '')).toUpperCase() === '*ACTIVE') || null;
    if (!active) { active = T.recs.find((r) => typ(r) === 'VPORT') || null; if (active) { setFirst(active, 2, '*Active'); inc('VPORT renamed *Active (the template had none)'); } }
    for (const r of T.recs) if (typ(r) === 'VPORT' && r !== active) { drop.add(r); inc(`VPORT ${String(get(r, 2, ''))} dropped`); }
    if (active) {
      const x0 = num(active, 10, 0), y0 = num(active, 20, 0), x1 = num(active, 11, 1), y1 = num(active, 21, 1), a = num(active, 41, 0);
      if (Math.abs(x0) > 1e-9 || Math.abs(y0) > 1e-9 || Math.abs(x1 - 1) > 1e-9 || Math.abs(y1 - 1) > 1e-9) {
        if (a > 0 && x1 - x0 > 0.01 && y1 - y0 > 0.01) setFirst(active, 41, F(a * (y1 - y0) / (x1 - x0)));
        for (const [c, v] of [[10, '0.0'], [20, '0.0'], [11, '1.0'], [21, '1.0']]) setFirst(active, c, v);
        inc('VPORT *Active set to the whole screen (it covered part of it)');
      }
    }
    // 3, 10. LibreDWG's objects; 4, 5. entities AutoCAD cannot read
    for (const r of O.recs) if (DROP_OBJ.has(typ(r))) { drop.add(r); inc(`${typ(r)} dropped`); }
    for (const s of [B, E]) for (const r of s.recs) { const t = typ(r); if (t === 'MULTILEADER' || (!hasAcds && (t === 'REGION' || t === '3DSOLID' || t === 'BODY'))) { drop.add(r); inc(`${t} dropped`); } }
    // 13. IMAGEDEFs no IMAGE uses
    const usedDefs = new Set(); for (const s of [B, E]) for (const r of s.recs) if (typ(r) === 'IMAGE' && !drop.has(r)) { const h = get(r, 340); if (h) usedDefs.add(h); }
    for (const r of O.recs) if (typ(r) === 'IMAGEDEF' && !usedDefs.has(get(r, 5))) { drop.add(r); inc('unused IMAGEDEF dropped'); }
    if (!usedDefs.size) for (const r of O.recs) if (typ(r) === 'RASTERVARIABLES' && d.keepRaster !== true) { drop.add(r); inc('RASTERVARIABLES dropped (no image)'); }
    const sections = d.secs.filter((s) => s.recs);
    const prune = () => { for (const s of sections) if (s.recs.some((r) => drop.has(r))) s.recs = s.recs.filter((r) => !drop.has(r)); };
    prune();
    // 4. an INSERT of a block left with nothing in it (its REGIONs dropped): it drew nothing, and its insertion point is far away
    const empty = new Set([...structure(d).blocks].filter(([n, b]) => !/^\*/.test(n) && !b.ents.length).map(([n]) => n));
    if (empty.size) { for (const s of [B, E]) for (const r of s.recs) if (typ(r) === 'INSERT' && empty.has(get(r, 2))) { drop.add(r); inc('INSERT of an empty block dropped'); } prune(); }
    // 6-8, 11. owners and pointers to missing objects, repeated until nothing changes
    for (let it = 0; it < 20; it++) {
      const live = new Set(); for (const s of sections) for (const r of s.recs) { const h = handleOf(r); if (h) live.add(h); }
      let changed = false;
      for (const s of [O, B, E]) for (const r of s.recs) { // objects (and attributes) whose owner is missing
        const t = typ(r); if (s !== O && !(t === 'ATTRIB' || t === 'SEQEND' || t === 'VERTEX')) continue;
        const ow = owner(r); if (ow && ow !== '0' && !live.has(ow)) { drop.add(r); inc(`${t} dropped (owner missing)`); changed = true; }
        if (t === 'IMAGE' && get(r, 340) && !live.has(get(r, 340))) { drop.add(r); inc('IMAGE dropped (its IMAGEDEF missing)'); changed = true; }
      }
      if (changed) { prune(); continue; }
      for (const s of sections) for (let n = 0; n < s.recs.length; n++) {
        const r = s.recs[n], t = typ(r), isDict = t === 'DICTIONARY' || t === 'ACDBDICTIONARYWDFLT';
        if (!r.some((p, i) => i > 0 && (PTR(p[0]) || p[0] === 330) && p[1] && p[1] !== '0' && !live.has(p[1]))) continue;
        const out = [r[0]]; let grp = null, cut = false;
        for (let i = 1; i < r.length; i++) {
          const [c, v] = r[i];
          if (c === 102) { grp = String(v).startsWith('{') ? v : null; out.push(r[i]); continue; }
          const dead = !!v && v !== '0' && !live.has(String(v).trim());
          if (isDict && c === 3 && r[i + 1] && (r[i + 1][0] === 350 || r[i + 1][0] === 360) && !live.has(String(r[i + 1][1]).trim())) { i++; inc('dictionary entry to a missing object removed'); cut = true; continue; }
          if (t === 'SORTENTSTABLE' && c === 331 && dead) { if (r[i + 1] && r[i + 1][0] === 5) i++; inc('sort entry to a missing entity removed'); cut = true; continue; }
          if (dead && c === 330 && grp === '{ACAD_REACTORS') { inc('reactor to a missing object removed'); cut = true; continue; }
          if (dead && c === 360 && grp === '{ACAD_XDICTIONARY') { inc('extension dictionary pointer removed'); cut = true; continue; }
          if (dead && PTR(c)) { inc(`pointer ${c} to a missing object removed`); cut = true; continue; } // (in a group too: {BLKREFS 331…})
          out.push(r[i]);
        }
        const tidy = []; for (const p of out) { if (p[0] === 102 && p[1] === '}' && tidy.length && tidy[tidy.length - 1][0] === 102 && String(tidy[tidy.length - 1][1]).startsWith('{')) { tidy.pop(); continue; } tidy.push(p); } // empty 102 groups
        if (cut) { s.recs[n] = tidy; changed = true; }
      }
      // header variables pointing to missing objects ($CMATERIAL, $INTERFEREOBJVS, $INTERFEREVPVS, $CMLEADERSTYLE…)
      const H = d.sec('HEADER').raw, keep = [];
      for (let i = 0; i < H.length;) {
        let j = i + 1; while (j < H.length && H[j][0] !== 9) j++;
        const body = H.slice(i + 1, j);
        if (H[i][0] === 9 && body.some(([c, v]) => (PTR(c) || c === 330) && v && String(v).trim() !== '0' && !live.has(String(v).trim()))) { inc(`header ${H[i][1]} removed (points to nothing)`); changed = true; }
        else keep.push(...H.slice(i, j));
        i = j;
      }
      d.sec('HEADER').raw = keep;
      if (!changed) break;
    }
    d.index();
    // 2. the bogus AcDbXrecord tail of ATTRIB / ATTDEF
    for (const s of [B, E]) s.recs = s.recs.map((r) => {
      const t = typ(r); if (t !== 'ATTRIB' && t !== 'ATTDEF') return r;
      const k = r.findIndex((p) => p[0] === 100 && p[1] === 'AcDbXrecord'); if (k < 0) return r;
      let j = k; while (j < r.length && r[j][0] < 1000) j++;
      inc(`${t}: AcDbXrecord tail stripped`); return r.slice(0, k).concat(r.slice(j));
    });
    // 9. SORTENTSTABLE: its block record right after the subclass marker
    d.index();
    O.recs = O.recs.filter((r) => {
      if (typ(r) !== 'SORTENTSTABLE') return true;
      const k = r.findIndex((p) => p[0] === 100 && p[1] === 'AcDbSortentsTable'); if (k < 0) return true;
      if (r[k + 1] && r[k + 1][0] === 330) return true;
      const dict = d.byHandle.get(owner(r)), brh = dict ? owner(dict) : null, br = brh ? d.byHandle.get(brh) : null;
      if (br && typ(br) === 'BLOCK_RECORD') { r.splice(k + 1, 0, [330, brh]); inc('SORTENTSTABLE: block record added'); return true; }
      inc('SORTENTSTABLE dropped (no block record)'); return false;
    });
    // 18. (v2.42.10) VIEWPORT: the layers frozen in it under 331 (the DXF reference's code). G-eSAA wrote them under 341 before
    // v2.42.10, which AutoCAD does not read: the layers meant for one sheet only (the keymap's grid, the vicinity map) showed on every sheet
    for (const r of [...E.recs, ...B.recs]) if (typ(r) === 'VIEWPORT') for (const p of r) if (p[0] === 341) { p[0] = 331; inc('viewport frozen layer written under 331 (AutoCAD read none under 341)'); }
    // 14. DIMSTYLE colours written as packed true colours
    for (const r of T.recs) if (typ(r) === 'DIMSTYLE') for (const p of r) if ((p[0] === 176 || p[0] === 177 || p[0] === 178) && /^\s*-?\d+\s*$/.test(p[1])) {
      const n = parseInt(p[1], 10); if (n >= -32768 && n <= 32767) continue;
      const u = n >>> 0, m = u >>> 24; p[1] = I(m === 0xC1 ? 0 : m === 0xC3 ? (u & 0xFF) : 256); inc('DIMSTYLE colour set to a colour index');
    }
    // 16. fonts AutoCAD for Mac may not have (v2.42.8: Vineta BT; v2.42.10: the table of contents' Swiss 721 bold condensed outline,
    // SimSun, CG Omega, and SHX fonts that are not AutoCAD's own): Arial / Arial bold, or ROMANS; AutoCAD drew stand-ins for them
    const narrowed = new Map(); // style name -> width factor (a condensed font: its texts narrowed, once, when the style's font is set)
    for (const r of T.recs) {
      if (typ(r) !== 'STYLE') continue;
      const f3 = String(get(r, 3, '')), faces = all(r, 1000).map(String), hit = FONT_TTF.find((m) => m.file.test(f3) || faces.some((f) => m.face.test(f)));
      if (hit) {
        let ch = false;
        for (let i = 1; i < r.length; i++) {
          const p = r[i];
          if (p[0] === 3 && p[1] !== hit.to) { p[1] = hit.to; ch = true; }
          else if (p[0] === 1000 && FONT_TTF.some((m) => m.face.test(p[1]))) { p[1] = 'Arial'; ch = true; }
          else if (p[0] === 1071) { const n = parseInt(p[1], 10) || 0, m = ((hit.bold ? n | 0x2000000 : n) & ~0xFF00) >>> 0; if (m !== n) { p[1] = I(m); ch = true; } } // (bold; no Chinese character set)
        }
        if (ch) inc('text style font set to Arial (AutoCAD may not have it)');
        if (ch && hit.narrow) { const k = r.findIndex((q) => q[0] === 41), w0 = k >= 0 ? parseFloat(r[k][1]) || 1 : 1; if (k >= 0) r[k][1] = F(w0 * hit.narrow); narrowed.set(get(r, 2), hit.narrow); }
      } else if (FONT_SHX.test(f3.replace(/^.*[\\/]/, ''))) {
        setFirst(r, 3, 'romans.shx'); if (get(r, 4)) setFirst(r, 4, ''); inc('text style SHX font set to ROMANS (not one of AutoCAD\'s)');
      }
    }
    // (16) the texts in a condensed font's style: their width factor (41) narrowed as much (the table of contents ran out of its columns)
    if (narrowed.size) for (const s of [B, E]) for (const r of s.recs) {
      const t = typ(r); if ((t !== 'TEXT' && t !== 'ATTRIB' && t !== 'ATTDEF') || !narrowed.has(get(r, 7))) continue;
      const a = r.findIndex((q) => q[0] === 100 && q[1] === 'AcDbText'); if (a < 0) continue;
      let k = -1, k1 = -1; for (let i = a + 1; i < r.length && !(r[i][0] === 100); i++) { if (r[i][0] === 41) k = i; if (r[i][0] === 1) k1 = i; }
      const fct = narrowed.get(get(r, 7));
      if (k >= 0) r[k][1] = F((parseFloat(r[k][1]) || 1) * fct); else if (k1 >= 0) r.splice(k1 + 1, 0, [41, F(fct)]); else continue;
      inc('text in a condensed font narrowed (Arial bold is wider)');
    }
    // 12. MTEXT: reference width and ^J (16: a font change inside it to a font AutoCAD may not have: Arial)
    for (const s of [B, E]) for (const r of s.recs) {
      if (typ(r) !== 'MTEXT') continue;
      let t0 = textOf(r);
      if (FONT_INLINE.test(t0)) { t0 = t0.replace(new RegExp(FONT_INLINE.source, 'gi'), (m, face, b, i2) => `\\fArial|b${/swis/i.test(face) ? 1 : b}|i${i2}|c0|p34;`); setText(r, t0); inc('MTEXT font set to Arial'); }
      if (/\^J/.test(t0)) { setText(r, t0.replace(/\^J(\\P)?/g, '\\P')); inc('MTEXT ^J written as \\P'); }
      const k = mtextIdx(r, 41), w = k >= 0 ? parseFloat(r[k][1]) : 0, need = mtextWidth(r);
      if (k >= 0 && w > 0 && need > 0 && w < 0.2 * need) {
        const e = r.findIndex((p) => p[0] === 101), ext = e >= 0 ? r.slice(e).find((p) => p[0] === 42) : null, ew = ext ? parseFloat(ext[1]) : 0;
        r[k][1] = F(ew >= 0.2 * need ? ew : 0); inc('MTEXT width fixed');
      }
      else if (k >= 0 && need > 0 && w > 1000 * need) { r[k][1] = '0.0'; inc('MTEXT width far beyond its text set to 0 (no wrapping; it drew the same)'); } // v2.42.10: LibreDWG's stray widths (180 km for "SW 10M")
      // 17. (v2.42.9) its embedded object (101): LibreDWG writes the insertion point where AutoCAD reads the text's direction (10) and the
      // direction where AutoCAD reads the insertion (11), so AutoCAD turned each such text by the angle of its own coordinates
      // and drew it far from its place (the legend's descriptions, the tables' texts and the title blocks went missing or
      // turned). v2.42.10: AutoCAD also lays a text with columns out from the columns' upper left corner, not from its
      // attachment point (a centred title ran from its centre to the right): an object with one column or none is dropped
      // (AutoCAD needs none; every one in the template); several columns: written as AutoCAD reads it (11: the upper left corner).
      const e0 = r.findIndex((p) => p[0] === 101);
      if (e0 >= 0) {
        let e1 = r.length; for (let i = e0 + 1; i < r.length; i++) if (r[i][0] >= 1000) { e1 = i; break; } // (its xdata stays)
        const at = (c) => { for (let i = e0 + 1; i < e1; i++) if (r[i][0] === c) return i; return -1; };
        const cols = at(71) >= 0 ? parseInt(r[at(71)][1], 10) || 0 : 0, count = at(72) >= 0 ? parseInt(r[at(72)][1], 10) || 0 : 0;
        if (!cols || count <= 1) { r.splice(e0, e1 - e0); inc('MTEXT embedded object dropped (AutoCAD read it turned and moved)'); }
        else {
          const own = (c, dd) => { const i = mtextIdx(r, c); return i >= 0 ? parseFloat(r[i][1]) : dd; };
          const ux = own(11, 1), uy = own(21, 0), un = Math.hypot(ux, uy) || 1, u = [ux / un, uy / un], v = [-u[1], u[0]];
          const cw = at(44) >= 0 ? parseFloat(r[at(44)][1]) || own(41, 0) : own(41, 0), gut = at(45) >= 0 ? parseFloat(r[at(45)][1]) || 0 : 0, Wt = cw * count + gut * (count - 1);
          const Ht = own(46, 0) || (at(41) >= 0 ? parseFloat(r[at(41)][1]) || 0 : 0), att = Math.min(9, Math.max(1, own(71, 1))), ci = (att - 1) % 3, ri = Math.floor((att - 1) / 3);
          const x0 = own(10, 0) - u[0] * ci * Wt / 2 + v[0] * ri * Ht / 2, y0 = own(20, 0) - u[1] * ci * Wt / 2 + v[1] * ri * Ht / 2;
          const want = { 10: F(u[0]), 20: F(u[1]), 30: '0.0', 11: F(x0), 21: F(y0), 31: '0.0' };
          let ch = false;
          for (const c of [10, 20, 30, 11, 21, 31]) { const i = at(c); if (i >= 0 && String(r[i][1]).trim() !== want[c]) { r[i][1] = want[c]; ch = true; } }
          if (ch) inc('MTEXT embedded object written as AutoCAD reads it');
        }
      }
    }
    // 15. blocks drawn far from their base point
    rebase(d, inc);
    // 19. (beta 4.7) the picture classes' instance counts: the pictures in the drawing (the template's IMAGEDEF count was left as it was)
    { const n = rasterCounts(d); if (n) inc('picture class instance count set to its records', n); }
    // $HANDSEED above every handle; the VPORT table's count
    let mx = 0; for (const s of sections) for (const r of s.recs) { const h = handleOf(r); if (h) mx = Math.max(mx, parseInt(h, 16) || 0); }
    if (d.next <= mx) d.next = mx + 1;
    // each table's count (70): its records (the VPORT table after rule 1, the block table after old blocks removed)
    for (let i = 0; i < T.recs.length; i++) if (typ(T.recs[i]) === 'TABLE') {
      let n = 0, j = i + 1; for (; j < T.recs.length && typ(T.recs[j]) !== 'ENDTAB'; j++) n++;
      if (get(T.recs[i], 70) != null && parseInt(get(T.recs[i], 70), 10) !== n) { setFirst(T.recs[i], 70, I(n)); inc('table count set to its records'); }
      i = j;
    }
    d.index();
    return log;
  }
  /** v2.42.8 (rule 15): a block whose drawing sits more than 1 km from its base point (the template's NAP and legend blocks: 3 km to
      28,000 km): its drawing is moved to its base point and every insert of it moved to match, so nothing drawn moves and every
      insertion point sits on its symbol. Left as it is: a block with a base point other than 0, 0 (the app places blocks from 0, 0), an
      entity of a kind that cannot be moved point by point (a spline, an ellipse turned over…), or an insert with an extrusion, columns or rows. */
  const FAR_BLOCK = 1000; // metres
  function textPtsBox(ents) {
    const P = ents.filter((e) => ['TEXT', 'MTEXT', 'ATTDEF', 'POINT'].includes(typ(e))).map((e) => [num(e, 10, NaN), num(e, 20, NaN)]).filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1]));
    return P.length ? [Math.min(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[0])), Math.max(...P.map((q) => q[1]))] : null;
  }
  function rebase(d, inc) {
    const S = structure(d), refs = new Map();
    for (const s of [d.sec('BLOCKS'), d.sec('ENTITIES')]) for (const r of s.recs) if (typ(r) === 'INSERT') { const n = get(r, 2); (refs.get(n) || refs.set(n, []).get(n)).push(r); }
    centerCache.clear();
    const far = [];
    for (const [name, b] of S.blocks) {
      if (/^\*/.test(name)) continue;
      const box = blockBox(S, name, 0) || textPtsBox(b.ents); if (!box) continue; // (a block of attributes only: where they are)
      const cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2, bx = num(b.begin, 10, 0), by = num(b.begin, 20, 0);
      if (Math.hypot(cx - bx, cy - by) < FAR_BLOCK) continue;
      if (Math.abs(bx) > 1e-9 || Math.abs(by) > 1e-9) { inc('far block left (base point not 0, 0)'); continue; }
      const movable = (t) => !!SHIFT_PTS[t] || t === 'HATCH';
      if (b.ents.some((e) => !movable(typ(e)) || (num(e, 230, 1) < 0 && typ(e) !== 'HATCH'))) { inc(`far block left (${[...new Set(b.ents.map(typ).filter((t) => !movable(t)))].join(', ') || 'turned over'})`); continue; }
      const R = refs.get(name) || [];
      if (R.some((r) => Math.abs(num(r, 230, 1) - 1) > 1e-9 || parseInt(get(r, 70, '0'), 10) > 1 || parseInt(get(r, 71, '0'), 10) > 1)) { inc('far block left (an insert with an extrusion or columns)'); continue; }
      far.push({ name, b, R, cx, cy });
    }
    for (const { b, R, cx, cy } of far) {
      for (const e of b.ents) shiftRec(e, -cx, -cy);
      for (const r of R) {
        const sx = num(r, 41, 1), sy = num(r, 42, 1), a = num(r, 50, 0) * Math.PI / 180;
        setFirst(r, 10, F(num(r, 10, 0) + cx * sx * Math.cos(a) - cy * sy * Math.sin(a))); setFirst(r, 20, F(num(r, 20, 0) + cx * sx * Math.sin(a) + cy * sy * Math.cos(a)));
      }
      inc('far block moved to its base point');
    }
    centerCache.clear();
  }

  /** v2.42.8: the template's unused blocks that still carry another project's title block text (copies of the sample title block:
      "NSB PROJECT", "Brgy.LittleBaguio_Malita(Capital)_DavaOccidental", "MARAND_MIN601"): removed, so no old project text is left in
      the file. A block anything inserts or points to is kept (the title block the sheets use holds the fields to fill). */
  const OLD_TEXT = /NSB PROJECT|LITTLE ?BAGUIO|DAVAO ?OCCIDENTAL|MARAND_MIN\d/i;
  function purgeOld(d) {
    const S = structure(d), used = new Set();
    for (const s of ['BLOCKS', 'ENTITIES']) for (const r of d.sec(s).recs) if (typ(r) === 'INSERT' || typ(r) === 'DIMENSION') used.add(get(r, 2));
    const cand = new Map();
    for (const [name, b] of S.blocks) {
      if (/^\*/.test(name) || used.has(name) || !S.brByName.get(name)) continue;
      if (b.ents.some((e) => ['MTEXT', 'TEXT', 'ATTDEF'].includes(typ(e)) && OLD_TEXT.test(textOf(e)) && !/@@\w+@@/.test(textOf(e)))) cand.set(get(S.brByName.get(name), 5), name);
    }
    if (!cand.size) return [];
    const under = (r) => { let h = owner(r); for (let k = 0; h && h !== '0' && k < 12; k++) { if (cand.has(h)) return h; const o = d.byHandle.get(h); h = o ? owner(o) : null; } return null; }; // the block's own records
    for (const sec of ['TABLES', 'BLOCKS', 'ENTITIES', 'OBJECTS']) for (const r of d.sec(sec).recs) { // pointed to from outside itself: kept
      const h = handleOf(r);
      for (let i = 1; i < r.length; i++) { const [c, v] = r[i]; if (HANDLE_CODES(c) && cand.has(v) && h !== v && under(r) !== v) cand.delete(v); }
      if (!cand.size) return [];
    }
    removeHandles(d, new Set(cand.keys()));
    return [...cand.values()];
  }

  /** v2.42.8: a DXF exported before (or the template itself) repaired for AutoCAD: the cleanup, the old title block copies removed,
      its extents and opening view on the plan (its grid and vicinity map, when it has them). The drawing is not redrawn: its legend
      stays where it was. Returns { text, report }. */
  function repair(text) {
    const d = new Doc(text), rep = { notes: [] };
    rep.cleanup = clean(d); rep.oldBlocks = purgeOld(d); if (rep.oldBlocks.length) rep.cleanup2 = clean(d);
    const S = structure(d); centerCache.clear();
    const boxes = d.sec('ENTITIES').recs.filter((r) => owner(r) === S.modelH && String(get(r, 67, '0')).trim() !== '1' && /^(GRIDS|G-ESAA VICINITY( MAP)?)$/i.test(String(get(r, 8, ''))))
      .map((r) => drawnBox(S, r)).filter(Boolean);
    if (boxes.length) rep.frame = frame(d, S, boxes, rep); else rep.notes.push('no grid in model space: the extents and opening view are left as they were');
    return { text: d.text(), report: rep };
  }

  /* ---------------- removing records (a GEO sheet not needed) ---------------- */
  function removeHandles(d, gone) {
    const recsOf = (s) => d.sec(s).recs;
    let changed = true;
    while (changed) { // whatever they owned goes too
      changed = false;
      for (const s of ['BLOCKS', 'ENTITIES', 'OBJECTS']) for (const r of recsOf(s)) { const h = get(r, 5); if (h && !gone.has(h) && gone.has(owner(r))) { gone.add(h); changed = true; } }
    }
    for (const s of ['TABLES', 'BLOCKS', 'ENTITIES', 'OBJECTS']) {
      const sec = d.sec(s);
      sec.recs = sec.recs.filter((r) => !gone.has(handleOf(r)));
      sec.recs = sec.recs.map((r) => {
        if (!r.some((p, i) => i > 0 && HANDLE_CODES(p[0]) && gone.has(p[1]))) return r;
        const t = typ(r), out = [r[0]]; let grp = null;
        for (let i = 1; i < r.length; i++) {
          const [c, v] = r[i];
          if (c === 102) grp = v.startsWith('{') ? v : null;
          const dead = HANDLE_CODES(c) && gone.has(v);
          if (t === 'DICTIONARY' && c === 3 && r[i + 1] && (r[i + 1][0] === 350 || r[i + 1][0] === 360) && gone.has(r[i + 1][1])) { i++; continue; }
          if (t === 'SORTENTSTABLE' && c === 331 && dead) { if (r[i + 1] && r[i + 1][0] === 5) i++; continue; }
          if (dead && (t === 'GROUP' || (t === 'BLOCK_RECORD' && c === 331) || grp === '{ACAD_REACTORS')) continue;
          out.push([c, v]);
        }
        return out;
      });
    }
    d.index();
  }
  function removeLayout(d, S, L) {
    const brec = S.br.get(L.brh), bn = get(brec, 2), b = S.blocks.get(bn), gone = new Set([get(L.rec, 5), L.brh, get(b.begin, 5), get(b.end, 5), ...b.ents.map((e) => get(e, 5))]);
    removeHandles(d, gone);
    const tb = d.sec('TABLES').recs.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD'); if (tb) setFirst(tb, 70, I(Math.max(0, parseInt(get(tb, 70, '1'), 10) - 1)));
  }
  /* ---------------- copying a sheet (more GEO sheets than the template has) ---------------- */
  function cloneLayout(d, S, L, newName) {
    const brec = S.br.get(L.brh), b0 = S.blocks.get(get(brec, 2));
    // (beta 7.15, Client templates) the drawing's active sheet (*Paper_Space: its entities in ENTITIES, its block empty) copied with them: a client's
    // template may have only its plan sheet and its key map, one of them the active one (a key map copied for a second place was left blank)
    const b = get(brec, 2) === '*Paper_Space' ? { ...b0, ents: layoutEnts(d, S, L) } : b0;
    const src = [L.rec, brec, b.begin, ...b.ents, b.end], map = new Map();
    src.forEach((r) => { const h = get(r, 5); if (h) map.set(h, d.newHandle()); });
    const nums = [...S.brByName.keys()].map((n) => (/^\*Paper_Space(\d+)$/.exec(n) || [])[1]).filter(Boolean).map(Number);
    const bname = `*Paper_Space${Math.max(0, ...nums) + 1}`;
    const copy = (r) => stripGroups(r, ['{ACAD_XDICTIONARY']).map(([c, v]) => [c, (c === 5 || HANDLE_CODES(c)) && map.has(v) ? map.get(v) : v]);
    const nL = copy(L.rec), nBR = copy(brec), nB = copy(b.begin), nE = b.ents.map(copy), nEnd = copy(b.end);
    setIn(nBR, 'AcDbBlockTableRecord', 2, bname); setIn(nB, 'AcDbBlockBegin', 2, bname); setIn(nB, 'AcDbBlockBegin', 3, bname);
    setIn(nL, 'AcDbLayout', 1, newName);
    // place the copies after their originals
    const T = d.sec('TABLES').recs, B = d.sec('BLOCKS').recs, O = d.sec('OBJECTS').recs;
    T.splice(T.indexOf(brec) + 1, 0, nBR);
    B.splice(B.indexOf(b.end) + 1, 0, nB, ...nE, nEnd);
    O.splice(O.indexOf(L.rec) + 1, 0, nL);
    const dict = O.find((r) => typ(r) === 'DICTIONARY' && all(r, 350).includes(get(L.rec, 5)));
    if (dict) dict.push([3, newName], [350, get(nL, 5)]);
    const tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD'); if (tb) setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    d.index();
  }

  /* ---------------- new entities ---------------- */
  /** beta 6.0: an entity's colour groups: an AutoCAD colour index (1-255, 0 by block, 256 by layer) as group 62; a colour of the user's
      own (Drawing style's colour picker: TC0 + 0xRRGGBB) as its nearest index (62) and the colour itself (420), as AutoCAD writes it. */
  const litCol = (c) => { const n = +c; if (n >= 0x1000000) { const v = n - 0x1000000, r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255; return 0.299 * r + 0.587 * g + 0.114 * b > 150; } return [2, 3, 4].includes(n); }; // (beta 6.5: also a colour of the user's own)
  const TC0 = 0x1000000, colGroups = (c) => { const n = +c; return n >= TC0 ? [[62, I(aciOf(n - TC0))], [420, I(n - TC0)]] : [[62, I(c)]]; };
  class Out {
    constructor(d, S) { this.d = d; this.S = S; this.model = []; this.n = {}; }
    base(t, layer, extra) {
      const r = [[0, t], [5, this.d.newHandle()], [330, this.S.modelH], [100, 'AcDbEntity'], [8, layer]];
      (this.used || (this.used = new Set())).add(layer); // the layers the plan uses (the vicinity map turns them off)
      if (extra && extra.lt) r.push([6, extra.lt]);
      if (extra && extra.color != null) r.push(...colGroups(extra.color)); // (beta 6.0: a colour of the user's own: its nearest AutoCAD colour and the colour itself)
      if (extra && extra.tc != null) r.push([420, I(extra.tc)]); // v2.36: a true colour (e.g. pure white)
      if (extra && extra.lwt != null) r.push([370, I(extra.lwt)]); // v2.36: line weight (1/100 mm)
      if (extra && extra.lts) r.push([48, F(extra.lts)]); // linetype scale
      this.n[t] = (this.n[t] || 0) + 1;
      return r;
    }
    add(r) { this.model.push(r); if (this.own) this.own.push(r); return r; } // ((beta 7.11, Drawing tools) own: the list of the element being drawn, see OWN)
    lwpoly(layer, pts, o) {
      const r = this.base('LWPOLYLINE', layer, o); r.push([100, 'AcDbPolyline'], [90, I(pts.length)], [70, I((o && o.closed ? 1 : 0) | (o && o.gen ? 128 : 0))], [43, F(o && o.w ? o.w : 0)]);
      pts.forEach(([x, y, b]) => { r.push([10, F(x)], [20, F(y)]); if (b) r.push([42, F(b)]); }); // b: bulge of the arc to the next point
      return this.add(r);
    }
    text(layer, x, y, h, s, o) {
      o = o || {}; const r = this.base('TEXT', layer, o), ha = o.ha || 0, va = o.va || 0;
      r.push([100, 'AcDbText'], [10, F(x)], [20, F(y)], [30, '0.0'], [40, F(h)], [1, s]);
      if (o.rot) r.push([50, F(o.rot)]);
      if (o.wf && Math.abs(o.wf - 1) > 1e-9) r.push([41, F(o.wf)]); // ((templates, As-plan kit) a kit style's width factor)
      if (o.obl) r.push([51, F(o.obl)]); // v2.42.11: slanted (oblique angle, degrees)
      r.push([7, this.style(o.style)]);
      if (ha || va) r.push([72, I(ha)], [11, F(x)], [21, F(y)], [31, '0.0']);
      r.push([100, 'AcDbText']); if (va) r.push([73, I(va)]);
      return this.add(r);
    }
    mtext(layer, x, y, h, s, o) {
      o = o || {}; const r = this.base('MTEXT', layer, o); if (this.d.look && !this.kitS(o.style)) s = lookCodes(this.d, s); // ((beta 7.15, Template look) its font codes the look's) ((templates, As-plan kit) an MTEXT in a kit style: its own)
      r.push([100, 'AcDbMText'], [10, F(x)], [20, F(y)], [30, '0.0'], [40, F(h)], [41, '0.0'], [71, I(o.att || 1)], [72, I(1)]);
      if (o.dir) r.push([11, F(o.dir[0])], [21, F(o.dir[1])], [31, '0.0']); // turned: its x axis
      const chunks = []; for (let i = 0; i < s.length; i += 250) chunks.push(s.slice(i, i + 250)); if (!chunks.length) chunks.push('');
      chunks.slice(0, -1).forEach((c) => r.push([3, c])); r.push([1, chunks[chunks.length - 1]]);
      r.push([7, this.style(o.style)]); r.push([73, I(1)], [44, o.ls ? F(o.ls) : '1.0']); // (beta 4.7: o.ls, the line spacing factor)
      if (o.mask) r.push([90, I(1)], [63, I(o.mask)], [45, '1.35']); // v2.36: a background box (readable over a satellite picture)
      else if (o.canvas) r.push([90, I(3)], [63, I(0)], [45, F(o.canvas)]); // beta 3.8: a box in the drawing's background colour (it hides what is under it)
      return this.add(r);
    }
    solid(layer, p, o) { const r = this.base('SOLID', layer, o), q = p.length > 3 ? p[3] : p[2]; r.push([100, 'AcDbTrace'], [10, F(p[0][0])], [20, F(p[0][1])], [30, '0.0'], [11, F(p[1][0])], [21, F(p[1][1])], [31, '0.0'], [12, F(p[2][0])], [22, F(p[2][1])], [32, '0.0'], [13, F(q[0])], [23, F(q[1])], [33, '0.0']); return this.add(r); } // v2.42.24: a filled triangle (a leader's arrow)
    circle(layer, x, y, rad, o) { const r = this.base('CIRCLE', layer, o); r.push([100, 'AcDbCircle'], [10, F(x)], [20, F(y)], [30, '0.0'], [40, F(rad)]); return this.add(r); }
    style(s) { if (this.d.look && this.d.look.style && !this.kitS(s)) return lookFor(this.d, s); return s && this.S.styles.has(s) ? s : 'Standard'; } // ((beta 7.15, Template look) every text the plan writes in the look's style)
    kitS(s) { return !!(this.d.kitS && s && this.d.kitS.has(String(s).toUpperCase())); } // ((templates, As-plan kit) a text the plan writes in a kit style keeps it: the kit wins over the look)
    /** An INSERT of a seed block, placed so the drawn symbol's centre is at (x, y), with attributes by tag. */
    insert(layer, name, x, y, o) {
      o = o || {}; const blk = this.S.blocks.get(name); if (!blk) return null;
      // v2.37: the scale and angle as written (6 decimals): some template blocks are drawn millions of metres from their base point,
      // where the rounding of the written scale alone moved them metres
      const sc = +F(o.scale || 1), rot = +F(o.rot || 0), c = o.center ? blockCenter(this.S, name) : [0, 0], a = rot * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
      const ix = x - (c[0] * sc * cs - c[1] * sc * sn), iy = y - (c[0] * sc * sn + c[1] * sc * cs);
      const defs = blk.ents.filter((e) => typ(e) === 'ATTDEF'), vals = o.attrs || {};
      const r = this.base('INSERT', layer, o); r.push([100, 'AcDbBlockReference']); if (defs.length) r.push([66, I(1)]);
      r.push([2, name], [10, F(ix)], [20, F(iy)], [30, '0.0'], [41, F(sc)], [42, F(sc)], [43, F(sc)]); if (rot) r.push([50, F(rot)]);
      this.add(r);
      if (!defs.length) return r;
      const H = get(r, 5), T = (px, py) => [ix + (px * cs - py * sn) * sc, iy + (px * sn + py * cs) * sc];
      for (const df of defs) {
        const tag = get(df, 2), ha = parseInt(get(df, 72, '0'), 10) || 0, va = parseInt(get(df, 74, '0'), 10) || 0;
        const p = T(num(df, 10, 0), num(df, 20, 0)), q = T(num(df, 11, 0), num(df, 21, 0)), h = num(df, 40, 2.5) * sc;
        const given = vals[tag] != null && typeof vals[tag] === 'object' ? vals[tag] : null; // v2.31: { v, x, y, rot, h, ha, va } placed by the caller
        const v = given ? String(given.v || '') : vals[tag] != null ? String(vals[tag]) : (o.keepDefaults ? get(df, 1, '') : '');
        const dl = get(df, 8, '0'), at = [[0, 'ATTRIB'], [5, this.d.newHandle()], [330, H], [100, 'AcDbEntity'], [8, dl === '0' ? layer : dl]]; // an attribute of layer 0 follows the insert's layer
        if (o.attrColor != null) at.push(...colGroups(o.attrColor)); else if (get(df, 62) != null) at.push([62, get(df, 62)]); // v2.36: a pin's own colour
        const wf = parseFloat(get(df, 41, '1')), wfp = Number.isFinite(wf) && wf > 0 && Math.abs(wf - 1) > 1e-9 ? [[41, F(wf)]] : []; // v2.42.10: its definition's width factor (AutoCAD copies it too)
        if (given) {
          const gha = given.ha || 0, gva = given.va || 0;
          at.push([100, 'AcDbText'], [10, F(given.x)], [20, F(given.y)], [30, '0.0'], [40, F(given.h || h)], [1, v], ...wfp);
          if (given.rot) at.push([50, F(given.rot)]);
          at.push([7, this.style(get(df, 7))]);
          if (gha || gva) at.push([72, I(gha)], [11, F(given.x)], [21, F(given.y)], [31, '0.0']);
          at.push([100, 'AcDbAttribute'], [2, tag], [70, I(v && !given.hidden ? 0 : 1)]); if (gva) at.push([74, I(gva)]);
        } else {
          at.push([100, 'AcDbText'], [10, F(p[0])], [20, F(p[1])], [30, '0.0'], [40, F(h)], [1, v], ...wfp);
          if (rot) at.push([50, F(rot)]);
          at.push([7, this.style(get(df, 7))]);
          if (ha || va) at.push([72, I(ha)], [11, F(q[0])], [21, F(q[1])], [31, '0.0']);
          at.push([100, 'AcDbAttribute'], [2, tag], [70, I(vals[tag] != null || o.keepDefaults ? 0 : 1)]); if (va) at.push([74, I(va)]);
        }
        at.push([280, I(0)]);
        this.add(at); this.n.ATTRIB = (this.n.ATTRIB || 0) + 1;
      }
      this.add([[0, 'SEQEND'], [5, this.d.newHandle()], [330, H], [100, 'AcDbEntity'], [8, layer]]);
      return r;
    }
  }
  /** Centre of what a block draws, in its own units (inserts of other blocks followed; attribute definitions left out). */
  const centerCache = new Map();
  function blockCenter(S, name, depth) {
    const key = name; if (centerCache.has(key)) return centerCache.get(key);
    const bb = blockBox(S, name, depth || 0), c = bb ? [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2] : [0, 0];
    centerCache.set(key, c); return c;
  }
  function blockBox(S, name, depth) {
    const b = S.blocks.get(name); if (!b || depth > 6) return null;
    const xs = [], ys = [], add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); } };
    for (const e of b.ents) {
      const t = typ(e);
      if (t === 'LINE') { add(num(e, 10), num(e, 20)); add(num(e, 11), num(e, 21)); }
      else if (t === 'LWPOLYLINE') { const X = all(e, 10).map(Number), Y = all(e, 20).map(Number); X.forEach((x, i) => add(x, Y[i])); }
      else if (t === 'CIRCLE' || t === 'ARC') { const x = num(e, 10), y = num(e, 20), r = num(e, 40, 0); add(x - r, y - r); add(x + r, y + r); }
      else if (t === 'INSERT') {
        const bb = blockBox(S, get(e, 2), depth + 1); if (!bb) continue;
        const sx = num(e, 41, 1), sy = num(e, 42, 1), a = num(e, 50, 0) * Math.PI / 180, ix = num(e, 10, 0), iy = num(e, 20, 0);
        [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]].forEach(([x, y]) => add(ix + (x * sx) * Math.cos(a) - (y * sy) * Math.sin(a), iy + (x * sx) * Math.sin(a) + (y * sy) * Math.cos(a)));
      }
    }
    return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
  }
  /** beta 4.8: a block's box as it is drawn: its polylines' arcs (bulges) and ellipses too (blockBox: their points only). */
  function blockBoxA(S, name, depth) {
    const b = S.blocks.get(name); if (!b || (depth || 0) > 6) return null;
    const xs = [], ys = [], add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); } };
    for (const e of b.ents) {
      const t = typ(e);
      if (t === 'LINE') { add(num(e, 10), num(e, 20)); add(num(e, 11), num(e, 21)); }
      else if (t === 'LWPOLYLINE') {
        const V = []; for (let i = 1; i < e.length; i++) { if (e[i][0] === 10) V.push([+e[i][1], 0, 0]); else if (e[i][0] === 20 && V.length) V[V.length - 1][1] = +e[i][1]; else if (e[i][0] === 42 && V.length) V[V.length - 1][2] = +e[i][1]; }
        const cl = (parseInt(get(e, 70, '0'), 10) & 1) === 1;
        V.forEach((v, i) => { add(v[0], v[1]); const w = V[i + 1] || (cl ? V[0] : null); if (!w || !v[2]) return; // (an arc to the next point: its points every 1/8)
          const L = Math.hypot(w[0] - v[0], w[1] - v[1]), m = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2], n = L ? [-(w[1] - v[1]) / L, (w[0] - v[0]) / L] : [0, 0], k = (1 - v[2] * v[2]) / (2 * v[2]) * L / 2, c = [m[0] + n[0] * k, m[1] + n[1] * k], r = Math.hypot(v[0] - c[0], v[1] - c[1]), a0 = Math.atan2(v[1] - c[1], v[0] - c[0]), sw = 4 * Math.atan(v[2]);
          for (let j = 1; j < 8; j++) add(c[0] + r * Math.cos(a0 + sw * j / 8), c[1] + r * Math.sin(a0 + sw * j / 8)); });
      } else if (t === 'CIRCLE' || t === 'ARC') { const x = num(e, 10), y = num(e, 20), r = num(e, 40, 0); add(x - r, y - r); add(x + r, y + r); }
      else if (t === 'ELLIPSE') { const x = num(e, 10), y = num(e, 20), mx = num(e, 11, 0), my = num(e, 21, 0), q = num(e, 40, 1), ex = Math.hypot(mx, q * my), ey = Math.hypot(my, q * mx); add(x - ex, y - ey); add(x + ex, y + ey); }
      else if (t === 'INSERT') {
        const bb = blockBoxA(S, get(e, 2), (depth || 0) + 1); if (!bb) continue;
        const sx = num(e, 41, 1), sy = num(e, 42, 1), a = num(e, 50, 0) * Math.PI / 180, ix = num(e, 10, 0), iy = num(e, 20, 0);
        [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]].forEach(([x, y]) => add(ix + (x * sx) * Math.cos(a) - (y * sy) * Math.sin(a), iy + (x * sx) * Math.sin(a) + (y * sy) * Math.cos(a)));
      }
    }
    return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
  }
  /** v2.37: a block's box with its texts (TEXT and MTEXT, approximately), for the blocks drawn on the cable. */
  function blockBoxT(S, name, depth) {
    const bb = blockBox(S, name, 0), b = S.blocks.get(name); if (!b || (depth || 0) > 4) return bb;
    let [x0, y0, x1, y1] = bb || [Infinity, Infinity, -Infinity, -Infinity];
    for (const e of b.ents) {
      const t = typ(e);
      if (t === 'INSERT') { // the texts of a block inside the block
        const nbb = blockBoxT(S, get(e, 2), (depth || 0) + 1); if (!nbb) continue;
        const sx = num(e, 41, 1), sy = num(e, 42, 1), a = num(e, 50, 0) * Math.PI / 180, ix = num(e, 10, 0), iy = num(e, 20, 0);
        [[nbb[0], nbb[1]], [nbb[2], nbb[1]], [nbb[0], nbb[3]], [nbb[2], nbb[3]]].forEach(([x, y]) => { const X = ix + (x * sx) * Math.cos(a) - (y * sy) * Math.sin(a), Y = iy + (x * sx) * Math.sin(a) + (y * sy) * Math.cos(a); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); });
        continue;
      }
      if (t !== 'TEXT' && t !== 'MTEXT') continue;
      const h = num(e, 40, 0); if (!(h > 0)) continue;
      const s = t === 'MTEXT' ? textOf(e).replace(/\\[A-Za-z][^;]*;|[{}]/g, '') : (get(e, 1) || ''), w = Math.max(1, s.length) * h * 0.72;
      const ha = t === 'TEXT' ? parseInt(get(e, 72, '0'), 10) || 0 : 0, al = t === 'TEXT' && (ha || parseInt(get(e, 73, '0'), 10)) ? [num(e, 11, 0), num(e, 21, 0)] : [num(e, 10, 0), num(e, 20, 0)];
      const lx = ha === 1 || ha === 4 ? al[0] - w / 2 : ha === 2 ? al[0] - w : al[0];
      x0 = Math.min(x0, lx); x1 = Math.max(x1, lx + w); y0 = Math.min(y0, al[1] - h * 0.5); y1 = Math.max(y1, al[1] + h);
    }
    return Number.isFinite(x0) ? [x0, y0, x1, y1] : null;
  }
  /* ---------------- v2.32: layers, raster images (pole photos, the vicinity map), layers off in some viewports ---------------- */
  /** A layer the template does not have (a copy of an existing one's record), e.g. for the pole photos. Returns its handle. */
  function addLayer(d, S, name, color) {
    if (S.layers.has(name)) return get(S.layers.get(name), 5);
    const T = d.sec('TABLES').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'LAYER'), src = S.layers.get('0') || [...S.layers.values()][0];
    const h = d.newHandle(), r = stripGroups(src).filter(([c]) => c < 1000).map(([c, v]) => [c, c === 5 ? h : c === 2 ? name : c === 62 ? I(color) : c === 70 ? I(0) : c === 6 ? 'Continuous' : v]);
    if (!r.some(([c]) => c === 62)) r.splice(r.findIndex(([c]) => c === 70) + 1, 0, [62, I(color)]);
    const last = T.reduce((k, x, i) => (typ(x) === 'LAYER' ? i : k), -1); T.splice(last + 1, 0, r);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    d.index(); S.layers.set(name, r);
    return h;
  }
  /** v2.41: a bold Arial text style (a copy of the template's arial style with the bold Arial font), for the IDs when the user wants
      them bold: a plain TEXT, the same in AutoCAD and in PDF converters. */
  function addBoldStyle(d, S, name) {
    if (S.styles.has(name)) return name;
    const T = d.sec('TABLES').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'STYLE'), src = T.find((r) => typ(r) === 'STYLE' && /^arial$/i.test(get(r, 2) || '')) || T.find((r) => typ(r) === 'STYLE');
    if (!tb || !src) return null;
    const h = d.newHandle(), r = src.map(([c, v]) => [c, c === 5 ? h : c === 2 ? name : c === 3 ? 'arialbd.ttf' : c === 1071 ? I(33554466) : c === 70 ? I(0) : v]); // 1071: Arial, bold (0x2000000) + pitch and family 34
    const last = T.reduce((k, x, i) => (typ(x) === 'STYLE' ? i : k), -1); T.splice(last + 1, 0, r);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    d.index(); S.styles.add(name);
    return name;
  }
  /** (beta 7.11, Drawing tools) an Arial text style bold and / or italic (Drawing tools › Style: B, I): its TrueType file (arialbd, ariali, arialbi) and
      its font flags (1071: bold 0x2000000, italic 0x1000000, + pitch and family 34), as addBoldStyle's, so AutoCAD and the PDF (dxfpdf.js: Helvetica-Bold,
      -Oblique, -BoldOblique) both show it; plain: the template's arial. Its name, or null. */
  function addFontStyle(d, S, b, i) {
    if (!b && !i && S.styles.has('arial')) return 'arial';
    const name = `G-ESAA ARIAL${b || i ? ' ' : ''}${b ? 'B' : ''}${i ? 'I' : ''}`; if (S.styles.has(name)) return name;
    const T = d.sec('TABLES').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'STYLE'), src = T.find((r) => typ(r) === 'STYLE' && /^arial$/i.test(get(r, 2) || '')) || T.find((r) => typ(r) === 'STYLE');
    if (!tb || !src) return null;
    const h = d.newHandle(), file = b && i ? 'arialbi.ttf' : b ? 'arialbd.ttf' : i ? 'ariali.ttf' : 'arial.ttf', fl = 34 + (b ? 0x2000000 : 0) + (i ? 0x1000000 : 0);
    const r = src.map(([c, v]) => [c, c === 5 ? h : c === 2 ? name : c === 3 ? file : c === 1071 ? I(fl) : c === 70 ? I(0) : v]);
    const last = T.reduce((k, x, j) => (typ(x) === 'STYLE' ? j : k), -1); T.splice(last + 1, 0, r);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    d.index(); S.styles.add(name);
    return name;
  }
  /* (beta 7.14, Text format) the fonts the plan's texts may take (the owner: "Add also a font style selection"; report.fonts, job.style[id].font): the
     template's own text styles first, one per font file, then the app's: four TrueType fonts every Windows computer has (with their bold and italic
     files) and three of AutoCAD's own SHX fonts. pf: the TrueType font's pitch and family byte, as AutoCAD writes it (\f…|p34; and 1071's low byte). */
  const APP_FONTS = [
    { name: 'Arial', file: 'arial.ttf', family: 'Arial', pf: 34, v: ['arialbd.ttf', 'ariali.ttf', 'arialbi.ttf'] },
    { name: 'Arial Narrow', file: 'arialn.ttf', family: 'Arial Narrow', pf: 34, v: ['arialnb.ttf', 'arialni.ttf', 'arialnbi.ttf'] },
    { name: 'Times New Roman', file: 'times.ttf', family: 'Times New Roman', pf: 18, v: ['timesbd.ttf', 'timesi.ttf', 'timesbi.ttf'] },
    { name: 'Courier New', file: 'cour.ttf', family: 'Courier New', pf: 49, v: ['courbd.ttf', 'couri.ttf', 'courbi.ttf'] },
    { name: 'Romans', file: 'romans.shx' }, { name: 'Simplex', file: 'simplex.shx' }, { name: 'ISOCP', file: 'isocp.shx' },
  ].map((f) => ({ ...f, kind: /\.shx$/i.test(f.file) ? 'shx' : 'ttf', from: 'app' }));
  /** (beta 7.14, Text format) a font file as its regular one (arialbd.ttf → arial.ttf: the bold and italic files of the app's TrueType fonts), lower case */
  const fontBase = (file) => { const f = String(file || '').trim().toLowerCase(); for (const a of APP_FONTS) if (a.v && a.v.includes(f)) return a.file; return f; };
  /** (beta 7.14, Text format) a STYLE record's font: its file, its TrueType family and flags (the ACAD xdata: 1000, 1071), whether it is an SHX font (a .shx
      file, or a file with no extension such as "txt", and no TrueType family: AutoCAD's stroke fonts), bold / italic (its flags, else its file's name) */
  function styleFont(r) {
    const file = String(get(r, 3, '') || '').trim(), k = r.findIndex((p) => p[0] === 1001 && String(p[1]).trim() === 'ACAD'); let family = '', flags = null;
    if (k > 0) for (let i = k + 1; i < r.length && r[i][0] !== 1001; i++) { if (r[i][0] === 1000 && !family) family = String(r[i][1]).trim(); else if (r[i][0] === 1071) flags = parseInt(r[i][1], 10) || 0; }
    const shx = !family && (/\.shx$/i.test(file) || (!!file && !/\.\w+$/.test(file))), win = /^(arialn|arial|times|cour|verdana|georgia|calibri|cambria|consola|segoeui|trebuc|tahoma)(bd|bi|b|i|it|z)\.ttf$/i.exec(file), sf = win ? win[2].toLowerCase() : '';
    const bold = !shx && (!!(flags & 0x2000000) || /bold|black|heavy/i.test(`${file} ${family}`) || /^(bd|bi|b|z)$/.test(sf));
    const italic = !shx && (!!(flags & 0x1000000) || /italic|oblique/i.test(`${file} ${family}`) || /^(bi|i|it|z)$/.test(sf));
    return { file, family, flags, shx, bold, italic };
  }
  /** (beta 7.14, Text format) the fonts of a template (its STYLE table, after the cleanup) and the app's: [{ name, file, kind: 'ttf' | 'shx', from:
      'template' | 'app', family (a TrueType font's, when known), style (a template font: its style's name), pf }]. A template's text styles in their
      order, the first one of each font file (G-eSAA's own 'G-ESAA …' styles and shape files left out); then each of the app's whose file the template has
      not got. */
  function fontsOf(d) {
    const out = [], seen = new Set();
    for (const r of d.sec('TABLES').recs) {
      if (typ(r) !== 'STYLE') continue; const name = String(get(r, 2, '') || ''); if (!name || /^G-ESAA /i.test(name) || (parseInt(get(r, 70, '0'), 10) & 1)) continue;
      const f = styleFont(r), file = f.file || f.family, key = String(file).toLowerCase(); if (!file || seen.has(key)) continue; seen.add(key);
      const app = APP_FONTS.find((a) => a.file === fontBase(file));
      out.push({ name, file, kind: f.shx ? 'shx' : 'ttf', from: 'template', family: f.shx ? null : f.family || (app && app.family) || null, style: name, pf: f.shx ? null : f.flags != null && (f.flags & 0xff) ? f.flags & 0xff : app ? app.pf : 34 });
    }
    for (const a of APP_FONTS) if (!seen.has(a.file)) { seen.add(a.file); out.push({ ...a }); }
    return out;
  }
  /** (beta 7.14, Text format) the font a job names (report.fonts' name, in any case; an app font's name with any template: the template's own style of
      that file when it has one); null: none of them */
  const fontFind = (FONTS, nm) => { const k = String(nm).trim().toLowerCase(); const f = FONTS.find((x) => x.name.toLowerCase() === k); if (f) return f; const a = APP_FONTS.find((x) => x.name.toLowerCase() === k); return a ? FONTS.find((x) => String(x.file).toLowerCase() === a.file) || null : null; };
  /** (beta 7.14, Text format) a text style of the font file given (a TrueType one: its ACAD xdata, its family and flags: pitch and family + bold 0x2000000 +
      italic 0x1000000; an SHX one: none), added to the STYLE table once: a copy of the template's style src (else its arial style, else its first) with
      a handle of its own, the name, the file, flags 0 (not a shape, not vertical), no big font, no xdata but its own; its name, or null */
  function addTextStyle(d, S, name, file, family, flags, src) {
    if (S.styles.has(name)) return name;
    const T = d.sec('TABLES').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'STYLE'), s0 = (src && T.find((r) => typ(r) === 'STYLE' && get(r, 2) === src)) || T.find((r) => typ(r) === 'STYLE' && /^arial$/i.test(get(r, 2) || '')) || T.find((r) => typ(r) === 'STYLE');
    if (!tb || !s0) return null;
    const h = d.newHandle(), r = stripGroups(s0).filter(([c]) => c < 1000).map(([c, v]) => [c, c === 5 ? h : c === 2 ? name : c === 3 ? file : c === 4 ? '' : c === 70 ? I(0) : v]);
    if (!r.some(([c]) => c === 4)) { const k3 = r.findIndex(([c]) => c === 3); if (k3 > 0) r.splice(k3 + 1, 0, [4, '']); }
    if (family) r.push([1001, 'ACAD'], [1000, family], [1071, I(flags)]);
    const last = T.reduce((k, x, j) => (typ(x) === 'STYLE' ? j : k), -1); T.splice(last + 1, 0, r);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    d.index(); S.styles.add(name);
    return name;
  }
  /** v2.36: moves a model-space entity by (dx, dy): every point of it (a direction or a size stays); false for a kind not handled. */
  const SHIFT_PTS = { LINE: [10, 11], LWPOLYLINE: [10], CIRCLE: [10], ARC: [10], ELLIPSE: [10], POINT: [10], TEXT: [10, 11], ATTRIB: [10, 11], ATTDEF: [10, 11], MTEXT: [10], INSERT: [10], SOLID: [10, 11, 12, 13], TRACE: [10, 11, 12, 13], SEQEND: [] };
  function shiftRec(r, dx, dy) {
    const t = typ(r), neg = num(r, 230, 1) < 0 && !['LINE', 'MTEXT', 'POINT'].includes(t) ? -1 : 1; // an object space turned over: its x runs the other way
    if (t === 'MULTILEADER') { // the points of its context data only (a 10 after it is the block's scale)
      let inCtx = false; const out = [];
      for (const q of r) {
        if (q[0] === 300 && q[1] === 'CONTEXT_DATA{') inCtx = true;
        if (inCtx && [10, 12, 110].includes(q[0])) q[1] = F(+q[1] + dx); else if (inCtx && [20, 22, 120].includes(q[0])) q[1] = F(+q[1] + dy);
        if (q[0] === 301 && q[1] === '}') inCtx = false;
        if (q[0] === 310 || q[0] === 160) continue; // its picture for other programs (proxy graphics): stale once moved
        out.push(q);
      }
      r.length = 0; r.push(...out); return true;
    }
    if (t === 'HATCH') { // v2.42.8: its boundary and seed points, line and spline fit points, pattern base points (not its elevation
      // point, nor an ellipse edge's axis or a spline's tangents, which are relative)
      const k = r.findIndex((q) => q[0] === 100 && q[1] === 'AcDbHatch'); if (k < 0) return false;
      let elev = 2, poly = false, edge = 0;
      for (let i = k + 1; i < r.length; i++) {
        const q = r[i], c = q[0]; if (c >= 1000) break;
        if (elev && (c === 10 || c === 20)) { elev--; continue; }
        if (c === 92) { poly = (parseInt(q[1], 10) & 2) !== 0; edge = 0; } else if (c === 72 && !poly) edge = parseInt(q[1], 10) || 0; else if (c === 75) { poly = false; edge = 0; }
        const xy = c === 10 || c === 43 || ((edge === 1 || edge === 4) && c === 11) ? 1 : c === 20 || c === 44 || ((edge === 1 || edge === 4) && c === 21) ? 2 : 0;
        if (xy === 1) q[1] = F(+q[1] + neg * dx); else if (xy === 2) q[1] = F(+q[1] + dy);
      }
      return true;
    }
    if (t === 'MTEXT') { // v2.42.9: its own point, and the insertion point of its embedded object (11; its 10 is a direction)
      const e0 = r.findIndex((q) => q[0] === 101);
      r.forEach((q, i) => { const emb = e0 >= 0 && i > e0, c = q[0]; if (q[0] >= 1000) return;
        if ((!emb && c === 10) || (emb && c === 11)) q[1] = F(+q[1] + dx); else if ((!emb && c === 20) || (emb && c === 21)) q[1] = F(+q[1] + dy); });
      return true;
    }
    const pts = SHIFT_PTS[t]; if (!pts) return false;
    for (const q of r) { if (pts.includes(q[0])) q[1] = F(+q[1] + neg * dx); else if (pts.includes(q[0] - 10)) q[1] = F(+q[1] + dy); }
    return true;
  }
  /** Turns layers off (frozen) in one viewport of a sheet only. */
  function vpFreeze(vp, handles) {
    if (!vp || !handles.length) return;
    const k = vp.findIndex(([c]) => c === 90); const add = handles.filter((h) => !vp.some(([c, v]) => c === 331 && v === h)).map((h) => [331, h]); // 331 (v2.42.10; was 341, which AutoCAD does not read)
    vp.splice(k >= 0 ? k : vp.length, 0, ...add);
  }
  /** v2.42.8: about where an entity is drawn: [x0, y0, x1, y1] (an INSERT through its block, a text from its height and length), or null. */
  function drawnBox(S, r) {
    const t = typ(r), xs = [], ys = [], add = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) { xs.push(x); ys.push(y); } };
    const pairs = (cx) => { const X = all(r, cx).map(Number), Y = all(r, cx + 10).map(Number); X.forEach((x, i) => add(x, Y[i])); };
    if (t === 'VIEWPORT' || t === 'SEQEND' || t === 'ATTRIB' && !get(r, 1)) return null;
    if (t === 'LINE') { add(num(r, 10), num(r, 20)); add(num(r, 11), num(r, 21)); }
    else if (t === 'CIRCLE' || t === 'ARC') { const x = num(r, 10), y = num(r, 20), q = num(r, 40, 0); add(x - q, y - q); add(x + q, y + q); }
    else if (t === 'ELLIPSE') { const x = num(r, 10), y = num(r, 20), q = Math.hypot(num(r, 11, 0), num(r, 21, 0)); add(x - q, y - q); add(x + q, y + q); }
    else if (t === 'TEXT' || t === 'MTEXT' || t === 'ATTRIB') {
      const x = num(r, 10), y = num(r, 20), h = num(r, 40, 0), L = t === 'MTEXT' ? mtextLines(textOf(r)) : [String(get(r, 1, ''))];
      const w = h * 0.6 * Math.max(1, ...L.map((q) => q.length)), n = h * 1.7 * L.length; add(x - w, y - n); add(x + w, y + n); // round its point: its alignment not known
    }
    else if (t === 'INSERT') {
      const blk = S.blocks.get(get(r, 2)), bb = blockBox(S, get(r, 2), 0), ix = num(r, 10, 0), iy = num(r, 20, 0);
      if (!bb || !blk) add(ix, iy);
      else {
        const bx = num(blk.begin, 10, 0), by = num(blk.begin, 20, 0), sx = num(r, 41, 1), sy = num(r, 42, 1), a = num(r, 50, 0) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
        for (const [u, v] of [[bb[0], bb[1]], [bb[2], bb[1]], [bb[0], bb[3]], [bb[2], bb[3]]]) { const X = (u - bx) * sx, Y = (v - by) * sy; add(ix + X * c - Y * sn, iy + X * sn + Y * c); }
      }
    }
    else if (t === 'IMAGE') {
      const x = num(r, 10), y = num(r, 20), ux = num(r, 11, 0) * num(r, 13, 0), uy = num(r, 21, 0) * num(r, 13, 0), vx = num(r, 12, 0) * num(r, 23, 0), vy = num(r, 22, 0) * num(r, 23, 0);
      add(x, y); add(x + ux, y + uy); add(x + vx, y + vy); add(x + ux + vx, y + uy + vy);
    }
    else if (t === 'HATCH') { const X = all(r, 10).map(Number).slice(1), Y = all(r, 20).map(Number).slice(1); X.forEach((x, i) => add(x, Y[i])); } // (not its elevation point)
    else { pairs(10); if (t === 'SOLID' || t === 'TRACE' || t === '3DFACE') { pairs(11); pairs(12); pairs(13); } }
    return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
  }
  /** v2.42.8: the drawing's extents ($EXTMIN / $EXTMAX) and the view it opens on (the *Active VPORT): what model space draws within
      2 km of the plan's boxes (the grid, the vicinity maps, the tables). Anything further out (none expected: the template's far
      blocks are moved by the cleanup) is named in the report and left out of the extents. */
  function frame(d, S, boxes, rep) {
    const M = 2000, B0 = [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1])), Math.max(...boxes.map((b) => b[2])), Math.max(...boxes.map((b) => b[3]))];
    const outOf = (x, y) => x < B0[0] - M || x > B0[2] + M || y < B0[1] - M || y > B0[3] + M;
    let ext = null, far = 0; const farList = [], ins = new Set();
    for (const r of d.sec('ENTITIES').recs) {
      const ow = owner(r);
      if (ow === S.modelH && typ(r) === 'INSERT') ins.add(get(r, 5));
      if (!(ow === S.modelH || (typ(r) === 'ATTRIB' && ins.has(ow))) || String(get(r, 67, '0')).trim() === '1') continue;
      const b = drawnBox(S, r); if (!b) continue;
      if (outOf(b[0], b[1]) || outOf(b[2], b[3]) || (typ(r) === 'INSERT' && outOf(num(r, 10, 0), num(r, 20, 0)))) { far++; if (farList.length < 8) farList.push(`${typ(r)} ${get(r, 5)} (${get(r, 8)})`); continue; }
      ext = ext ? [Math.min(ext[0], b[0]), Math.min(ext[1], b[1]), Math.max(ext[2], b[2]), Math.max(ext[3], b[3])] : b.slice();
    }
    if (!ext) ext = B0;
    if (far) rep.notes.push(`${far} object(s) in model space more than 2 km from the plan, left out of its extents: ${farList.join(', ')}${far > farList.length ? '…' : ''}`);
    const H = d.sec('HEADER').raw, setPt = (name, x, y) => {
      const k = H.findIndex((p) => p[0] === 9 && p[1] === name); if (k < 0) return;
      for (let i = k + 1; i < H.length && H[i][0] !== 9; i++) { if (H[i][0] === 10) H[i] = [10, F(x)]; else if (H[i][0] === 20) H[i] = [20, F(y)]; else if (H[i][0] === 30) H[i] = [30, '0.0']; }
    };
    setPt('$EXTMIN', ext[0], ext[1]); setPt('$EXTMAX', ext[2], ext[3]);
    const vp = d.sec('TABLES').recs.find((r) => typ(r) === 'VPORT' && String(get(r, 2, '')).toUpperCase() === '*ACTIVE');
    if (vp) { // (beta 4.7: an aspect of at most 1.8 : 1, so the whole plan fits a narrower drawing area than the template's own: AutoCAD
      // keeps the view's height and fits the width to the window; most drawing areas are 2 : 1 or wider)
      const asp = num(vp, 41, 0) > 0.05 && num(vp, 41, 0) < 20 ? Math.min(num(vp, 41, 0), 1.8) : 1.6, w = ext[2] - ext[0], h = ext[3] - ext[1];
      const set = (c, v) => { if (get(vp, c) != null) setFirst(vp, c, v); };
      setFirst(vp, 12, F((ext[0] + ext[2]) / 2)); setFirst(vp, 22, F((ext[1] + ext[3]) / 2)); setFirst(vp, 40, F(Math.max(h, w / asp, 1) * 1.05));
      set(16, '0.0'); set(26, '0.0'); set(36, '1.0'); set(17, '0.0'); set(27, '0.0'); set(37, '0.0'); set(51, '0.0'); // looking straight down, no twist
    }
    return { box: ext.map((v) => Math.round(v)), far };
  }
  /** beta 4.7: the instance count (91) of each picture class in CLASSES: how many of its records the drawing has (it was set for IMAGE
      and IMAGEDEF_REACTOR only; the template's IMAGEDEF count stayed, e.g. 118 for 157 pictures). */
  function rasterCounts(d) {
    const cnt = new Map([['IMAGE', 0], ['IMAGEDEF', 0], ['IMAGEDEF_REACTOR', 0], ['RASTERVARIABLES', 0]]), C = d.sec('CLASSES');
    if (!C || !C.raw) return 0;
    for (const nm of ['BLOCKS', 'ENTITIES', 'OBJECTS']) { const s = d.sec(nm); if (s && s.recs) for (const r of s.recs) if (cnt.has(typ(r))) cnt.set(typ(r), cnt.get(typ(r)) + 1); }
    const raw = C.raw; let n = 0;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i][0] !== 1 || !cnt.has(raw[i][1])) continue;
      let j = i + 1; while (j < raw.length && raw[j][0] !== 0 && raw[j][0] !== 91) j++;
      if (j < raw.length && raw[j][0] === 91 && parseInt(raw[j][1], 10) !== cnt.get(raw[i][1])) { raw[j] = [91, I(cnt.get(raw[i][1]))]; n++; }
    }
    return n;
  }
  /** Raster images: the classes AutoCAD needs, the image dictionary, one IMAGEDEF per file and an IMAGE (with its reactor). */
  class Images {
    constructor(d, S) {
      this.d = d; this.S = S; this.defs = new Map(); this.n = 0;
      const O = d.sec('OBJECTS').recs, root = O[0], k = root.findIndex(([c, v]) => c === 3 && v === 'ACAD_IMAGE_DICT');
      this.dict = k >= 0 ? d.byHandle.get(root[k + 1][1]) : null;
      if (!this.dict) { // a drawing without images yet: the dictionary
        const h = d.newHandle(); this.dict = [[0, 'DICTIONARY'], [5, h], [102, '{ACAD_REACTORS'], [330, get(root, 5)], [102, '}'], [330, get(root, 5)], [100, 'AcDbDictionary'], [281, I(1)]];
        O.push(this.dict); root.push([3, 'ACAD_IMAGE_DICT'], [350, h]); d.index();
      }
    }
    classes() { // IMAGE and IMAGEDEF_REACTOR are classes of their own in the DXF (the template has IMAGEDEF only)
      const raw = this.d.sec('CLASSES').raw, have = new Set(raw.filter(([c]) => c === 1).map(([, v]) => v));
      const add = (n, cpp, flags, ent) => { if (!have.has(n)) raw.push([0, 'CLASS'], [1, n], [2, cpp], [3, 'ISM'], [90, I(flags)], [91, I(0)], [280, I(0)], [281, I(ent ? 1 : 0)]); };
      add('IMAGE', 'AcDbRasterImage', 2175, true); add('IMAGEDEF', 'AcDbRasterImageDef', 0, false); add('IMAGEDEF_REACTOR', 'AcDbRasterImageDefReactor', 1, false); add('RASTERVARIABLES', 'AcDbRasterVariables', 0, false);
    }
    /** An IMAGE in model space: lower left corner (x, y), w × h metres, of a file of px × py pixels next to the drawing. */
    image(o, layer, file, px, py, x, y, w, h, ang) { // (beta 4.8: ang, degrees: turned about (x, y), its lower left corner)
      this.classes();
      let def = this.defs.get(file);
      if (!def) {
        def = { h: this.d.newHandle(), users: [], file, px, py }; this.defs.set(file, def);
        this.dict.push([3, `GESAA_${file.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60)}_${this.defs.size}`], [350, def.h]);
      }
      const r = o.base('IMAGE', layer), ih = get(r, 5), rh = this.d.newHandle(); def.users.push(rh);
      const ca = ang ? Math.cos(ang * Math.PI / 180) : 1, sa = ang ? Math.sin(ang * Math.PI / 180) : 0, P12 = (v) => String(v.toPrecision(12));
      r.push([100, 'AcDbRasterImage'], [90, I(0)], [10, F(x)], [20, F(y)], [30, '0.0'], ...(ang ? [[11, P12(w / px * ca)], [21, P12(w / px * sa)], [31, '0.0'], [12, P12(-h / py * sa)], [22, P12(h / py * ca)], [32, '0.0']] : [[11, String((w / px).toPrecision(12))], [21, '0.0'], [31, '0.0'], [12, '0.0'], [22, String((h / py).toPrecision(12))], [32, '0.0']]),
        [13, F(px)], [23, F(py)], [340, def.h], [70, I(7)], [280, I(0)], [281, I(50)], [282, I(50)], [283, I(0)], [360, rh], [71, I(1)], [91, I(2)], [14, '-0.5'], [24, '-0.5'], [14, F(px - 0.5)], [24, F(py - 0.5)], [290, I(0)]);
      o.add(r); this.reactors = (this.reactors || []).concat([[rh, ih]]); this.n++;
      return r;
    }
    /** The objects: written once, after the entities. */
    finish() {
      if (!this.defs.size) return;
      const O = this.d.sec('OBJECTS').recs, dh = get(this.dict, 5);
      for (const def of this.defs.values()) O.push([[0, 'IMAGEDEF'], [5, def.h], [102, '{ACAD_REACTORS'], [330, dh], ...def.users.map((u) => [330, u]), [102, '}'], [330, dh], [100, 'AcDbRasterImageDef'], [90, I(0)], [1, def.file], [10, F(def.px)], [20, F(def.py)], [11, '0.01'], [21, '0.01'], [280, I(1)], [281, I(0)]]);
      for (const [rh, ih] of this.reactors || []) O.push([[0, 'IMAGEDEF_REACTOR'], [5, rh], [330, ih], [100, 'AcDbRasterImageDefReactor'], [90, I(2)], [330, ih]]);
      const root = O[0], rv = root.findIndex(([c, v]) => c === 3 && v === 'ACAD_IMAGE_VARS'); // v2.42.8: the picture settings (frame shown, high quality), when the drawing has none
      if (rv < 0 || !this.d.byHandle.get(String(root[rv + 1] && root[rv + 1][1]))) {
        const h = this.d.newHandle(), rh0 = get(root, 5);
        if (rv >= 0) root.splice(rv, 2);
        O.push([[0, 'RASTERVARIABLES'], [5, h], [102, '{ACAD_REACTORS'], [330, rh0], [102, '}'], [330, rh0], [100, 'AcDbRasterVariables'], [90, I(0)], [70, I(1)], [71, I(1)], [72, I(0)]]);
        root.push([3, 'ACAD_IMAGE_VARS'], [350, h]);
      }
      rasterCounts(this.d); // (beta 4.7: each picture class's count, IMAGEDEF and RASTERVARIABLES too)
      this.d.index();
    }
  }
  /** v2.34: writes entities into an existing block (e.g. the company logo into the title block PAGING, so it is on every sheet). */
  function blockOut(d, S, name) {
    const blk = S.blocks.get(name), brec = S.brByName.get(name); if (!blk || !brec || !blk.end) return null;
    const own = get(brec, 5), B = d.sec('BLOCKS').recs;
    return { base(t, layer, extra) { const r = [[0, t], [5, d.newHandle()], [330, own], [100, 'AcDbEntity'], [8, layer]]; if (extra && extra.color != null) r.push(...colGroups(extra.color)); return r; },
      add(r) { B.splice(B.indexOf(blk.end), 0, r); blk.ents.push(r); return r; } };
  }
  /** beta 6.0: writes entities into a layout's paper space (its own block, or the ENTITIES section for *Paper_Space), with Out's helpers. */
  function paperOut(d, S, L, OutC) {
    const brec = S.br.get(L.brh), bn = get(brec, 2), own = get(brec, 5), po = new OutC(d, S);
    const ltOf = (r, extra) => { if (extra && extra.lt) r.push([6, extra.lt]); if (extra && extra.lts) r.push([48, F(extra.lts)]); return r; }; // ((beta 7.19, riser detail) a line type of its own and its scale, when given: the riser detail's dashed lines)
    if (bn === '*Paper_Space') { const E = d.sec('ENTITIES').recs; po.base = (t, layer, extra) => { const r = [[0, t], [5, d.newHandle()], [330, own], [100, 'AcDbEntity'], [67, I(1)], [8, layer]]; if (extra && extra.color != null) r.push(...colGroups(extra.color)); if (extra && extra.lwt != null) r.push([370, I(extra.lwt)]); return ltOf(r, extra); }; po.add = (r) => { E.push(r); return r; }; }
    else { const bo = blockOut(d, S, bn); if (!bo) return null; po.base = (t, layer, extra) => { const r = bo.base(t, layer, extra); if (extra && extra.lwt != null) r.push([370, I(extra.lwt)]); return ltOf(r, extra); }; po.add = bo.add; }
    return po;
  }
  /** beta 6.0: a paper-space entity's box [x0, y0, x1, y1] (lines, polylines, texts by their insertion and Arial width; circles), or null. */
  function entBoxP(r) {
    const t = typ(r), n = (c) => +get(r, c, 0);
    if (t === 'LINE') return [Math.min(n(10), n(11)), Math.min(n(20), n(21)), Math.max(n(10), n(11)), Math.max(n(20), n(21))];
    if (t === 'LWPOLYLINE') { const xs = all(r, 10).map(Number), ys = all(r, 20).map(Number); return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null; }
    if (t === 'CIRCLE') return [n(10) - n(40), n(20) - n(40), n(10) + n(40), n(20) + n(40)];
    if (t === 'TEXT' || t === 'MTEXT' || t === 'ATTDEF') { const h = n(40), s = t === 'MTEXT' ? all(r, 3).join('') + (get(r, 1) || '') : String(get(r, 1) || ''); if (!(h > 0) || !s.trim()) return null; const w = Math.min(arialW(s.replace(/\\[A-Za-z][^;]*;|[{}]/g, ''), h), t === 'MTEXT' && n(41) > 0 ? n(41) : Infinity), x = n(10), y = n(20); return [x - w, y - h * 1.5, x + w, y + h * 1.5]; }
    return null;
  }
  /** v2.34: the box of the title block cell round a point of a block (its nearest lines above, below, left and right), or null. */
  function cellOf(ents, px, py) {
    const hs = [], vs = [];
    for (const r of ents) {
      const t = typ(r); let P = null;
      if (t === 'LINE') P = [[+get(r, 10), +get(r, 20)], [+get(r, 11), +get(r, 21)]];
      else if (t === 'LWPOLYLINE') { const xs = all(r, 10).map(Number), ys = all(r, 20).map(Number); P = xs.map((x, i) => [x, ys[i]]); if ((+get(r, 70) || 0) & 1) P.push(P[0]); }
      if (!P) continue;
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i];
        if (Math.abs(a[1] - b[1]) < 0.01) hs.push([Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1]]);
        else if (Math.abs(a[0] - b[0]) < 0.01) vs.push([Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[0]]); }
    }
    const top = Math.min(...hs.filter(([l, r, y]) => l <= px && r >= px && y > py).map((h) => h[2])), bot = Math.max(...hs.filter(([l, r, y]) => l <= px && r >= px && y < py).map((h) => h[2]));
    const left = Math.max(...vs.filter(([b, t, x]) => b <= py && t >= py && x < px).map((v) => v[2])), right = Math.min(...vs.filter(([b, t, x]) => b <= py && t >= py && x > px).map((v) => v[2]));
    return [top, bot, left, right].every(Number.isFinite) ? { x0: left, y0: bot, x1: right, y1: top } : null;
  }
  /** Replaces the whole text of a TEXT or MTEXT (an MTEXT keeps its text in 250-character pieces). */
  function setText(r, nt) {
    if (typ(r) === 'MTEXT') {
      const first = r.findIndex((p, i) => i > 0 && (p[0] === 3 || p[0] === 1)), one = r.findIndex((p, i) => i > 0 && p[0] === 1);
      const chunks = []; for (let i = 0; i < nt.length; i += 250) chunks.push(nt.slice(i, i + 250)); if (!chunks.length) chunks.push('');
      r.splice(first, one - first + 1, ...chunks.slice(0, -1).map((c) => [3, c]), [1, chunks[chunks.length - 1]]);
    } else setFirst(r, 1, nt);
  }
  const textOf = (r) => (typ(r) === 'MTEXT' ? all(r, 3).join('') : '') + (get(r, 1) || '');
  /** The colour and layer of each attribute of a block (for the labels written beside it). */
  function attrLook(S, name) { const out = new Map(); const b = S.blocks.get(name); if (b) for (const e of b.ents) if (typ(e) === 'ATTDEF') out.set(get(e, 2), { color: get(e, 62), layer: get(e, 8, '0') }); return out; }

  /* ---------------- geometry helpers ---------------- */
  const letters = (k) => { let s = ''; k += 1; while (k > 0) { const m = (k - 1) % 26; s = String.fromCharCode(65 + m) + s; k = Math.floor((k - 1) / 26); } return s; };
  const angDeg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const readable = (deg) => { let d = ((deg % 360) + 360) % 360; if (d > 90 && d <= 270) d -= 180; return d; };
  /** Offset of a polyline to one side (mitre at the corners, kept short at sharp turns). */
  function offsetLine(pts, dist) {
    const n = pts.length, out = []; if (n < 2) return out;
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };
    for (let i = 0; i < n; i++) {
      let nx, ny;
      if (i === 0) [nx, ny] = nrm(pts[0], pts[1]);
      else if (i === n - 1) [nx, ny] = nrm(pts[n - 2], pts[n - 1]);
      else { const a = nrm(pts[i - 1], pts[i]), b = nrm(pts[i], pts[i + 1]), sx = a[0] + b[0], sy = a[1] + b[1], L = Math.hypot(sx, sy); if (L < 1e-6) { [nx, ny] = a; } else { const m = Math.min(3, 1 / Math.max(0.33, (sx / L) * a[0] + (sy / L) * a[1])); nx = sx / L * m; ny = sy / L * m; } }
      out.push([pts[i][0] + nx * dist, pts[i][1] + ny * dist]);
    }
    return out;
  }
  /** The part of a polyline inside a box (each piece separately). */
  function clipLine(pts, b) {
    const inside = (p) => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3];
    const out = []; let cur = [];
    const cut = (p, q) => { // Liang-Barsky
      let t0 = 0, t1 = 1; const dx = q[0] - p[0], dy = q[1] - p[1];
      for (const [pp, qq] of [[-dx, p[0] - b[0]], [dx, b[2] - p[0]], [-dy, p[1] - b[1]], [dy, b[3] - p[1]]]) {
        if (pp === 0) { if (qq < 0) return null; continue; }
        const r = qq / pp; if (pp < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
      return [[p[0] + t0 * dx, p[1] + t0 * dy], [p[0] + t1 * dx, p[1] + t1 * dy], t0, t1];
    };
    for (let i = 1; i < pts.length; i++) {
      const c = cut(pts[i - 1], pts[i]); if (!c) { if (cur.length > 1) out.push(cur); cur = []; continue; }
      if (!cur.length || c[2] > 0) { if (cur.length > 1) out.push(cur); cur = [c[0]]; }
      cur.push(c[1]); if (c[3] < 1) { out.push(cur); cur = []; }
    }
    if (cur.length > 1) out.push(cur);
    return out;
  }

  /* ---------------- roads: width by class, one outline where roads meet (v2.31) ----------------
     Each road is a corridor of its width around its centre line. The drawn pavement edges are the outline of all corridors
     together: an edge is kept only where it is not inside another road, so junctions open cleanly with no lines across them.
     OpenStreetMap ways that continue one another are joined first (the same width), so bends have no gaps. */
  const ROAD_W = { motorway: 14, trunk: 12, primary: 12, secondary: 9, tertiary: 7.5, unclassified: 6, residential: 6, road: 6, busway: 6,
    living_street: 5, pedestrian: 4, service: 4, track: 3.5, motorway_link: 7, trunk_link: 7, primary_link: 7, secondary_link: 6, tertiary_link: 6 };
  const PATH_RE = /^(path|footway|cycleway|steps|bridleway|corridor|sidewalk|crossing|elevator|platform|via_ferrata|proposed|construction|abandoned|disused|raceway)$/;
  /** Pavement width (m) of a road: its OSM width tag, else its lanes × 3.3 m, else the default of its class; 0 = a path. */
  function roadWidth(r) {
    const hw = String(r.hw || '').toLowerCase();
    if (hw && PATH_RE.test(hw)) return 0;
    if (!hw && r.cls === 'path') return 0;
    const w = parseFloat(r.width); if (w >= 2.5 && w <= 40) return w;
    const ln = parseInt(r.lanes, 10); if (ln >= 1 && ln <= 10) return Math.max(3.5, ln * 3.3);
    if (ROAD_W[hw]) return ROAD_W[hw];
    return r.cls === 'major' ? 9 : 6;
  }
  const dist2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const unit = (a, b) => { const L = dist2(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  /** Joins road pieces that continue one another (a shared end, the same width): fewer, longer roads with no gaps at bends. */
  function mergeRoads(rs) {
    const TOL = 1.0;
    for (let pass = 0; pass < 60; pass++) {
      const grid = new Map(), ends = [];
      rs.forEach((r, i) => { if (!r.dead) [0, 1].forEach((e) => { const p = e ? r.pts[r.pts.length - 1] : r.pts[0]; ends.push({ i, e, p }); const k = `${Math.floor(p[0] / TOL)},${Math.floor(p[1] / TOL)}`; (grid.get(k) || grid.set(k, []).get(k)).push(ends.length - 1); }); });
      const near = (p) => { const gx = Math.floor(p[0] / TOL), gy = Math.floor(p[1] / TOL), out = []; for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) for (const k of grid.get(`${x},${y}`) || []) if (dist2(ends[k].p, p) <= TOL) out.push(k); return out; };
      const used = new Set(); let merged = 0;
      ends.forEach((A, ka) => {
        if (used.has(A.i)) return;
        const here = near(A.p).filter((k) => ends[k].i !== A.i);
        const deg = here.length + 1;
        let best = null;
        for (const kb of here) {
          const B = ends[kb], ra = rs[A.i], rb = rs[B.i]; if (used.has(B.i) || Math.abs(ra.w - rb.w) > 0.01 || !!ra.bridge !== !!rb.bridge) continue;
          const da = A.e ? unit(ra.pts[ra.pts.length - 2], ra.pts[ra.pts.length - 1]) : unit(ra.pts[1], ra.pts[0]); // pointing out of A at its end
          const db = B.e ? unit(rb.pts[rb.pts.length - 1], rb.pts[rb.pts.length - 2]) : unit(rb.pts[0], rb.pts[1]); // pointing into B from its end
          const turn = Math.acos(Math.max(-1, Math.min(1, da[0] * db[0] + da[1] * db[1]))) * 180 / Math.PI;
          if (deg > 2 && turn > 50) continue;
          const score = turn - (ra.name && ra.name === rb.name ? 30 : 0);
          if (!best || score < best.score) best = { kb, score };
        }
        if (!best) return;
        const B = ends[best.kb], ra = rs[A.i], rb = rs[B.i];
        const pa = A.e ? ra.pts : ra.pts.slice().reverse(), pb = B.e ? rb.pts.slice().reverse() : rb.pts;
        ra.pts = pa.concat(pb.slice(1)); ra.name = ra.name || rb.name; rb.dead = true; used.add(A.i); used.add(B.i); merged++;
      });
      rs = rs.filter((r) => !r.dead);
      if (!merged) break;
    }
    return rs;
  }
  /** A grid of road centre-line segments, to ask "is this point inside another road" and "which road is nearest". */
  class SegIndex {
    constructor(rs, cell) {
      this.c = cell || 40; this.g = new Map();
      rs.forEach((r, ri) => { if (!(r.hw > 0)) return; for (let k = 1; k < r.ext.length; k++) {
        const a = r.ext[k - 1], b = r.ext[k], s = { ri, a, b, hw: r.hw, first: k === 1, last: k === r.ext.length - 1 }, m = r.hw + 1;
        for (let x = Math.floor((Math.min(a[0], b[0]) - m) / this.c); x <= Math.floor((Math.max(a[0], b[0]) + m) / this.c); x++)
          for (let y = Math.floor((Math.min(a[1], b[1]) - m) / this.c); y <= Math.floor((Math.max(a[1], b[1]) + m) / this.c); y++) { const key = `${x},${y}`; (this.g.get(key) || this.g.set(key, []).get(key)).push(s); }
      } });
    }
    at(p) { return this.g.get(`${Math.floor(p[0] / this.c)},${Math.floor(p[1] / this.c)}`) || []; }
    /** Inside a road other than `self` (its corridor, square at its two ends). */
    inside(p, self, tol) {
      for (const s of this.at(p)) {
        if (s.ri === self) continue;
        const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], L2 = dx * dx + dy * dy || 1e-9, t = ((p[0] - s.a[0]) * dx + (p[1] - s.a[1]) * dy) / L2;
        if ((t < 0 && s.first) || (t > 1 && s.last)) continue;
        const u = Math.max(0, Math.min(1, t)), d = Math.hypot(p[0] - s.a[0] - u * dx, p[1] - s.a[1] - u * dy);
        if (d < s.hw - (tol == null ? 0.02 : tol)) return true;
      }
      return false;
    }
  }
  /** The nearest road centre line to p within maxD (searching a few grid cells around). */
  /** v2.42.27: with along (a unit vector, the pole's route), the nearest road running within 35° of it is taken first (at a street
      corner the cross street can be nearer than the street the cable runs along: the pole then faced the cross street, its arm along
      the cable); the nearest of any way only where no road runs along the route there. */
  function nearestRoad(rs, p, maxD, along) {
    let best = null, bestA = null;
    rs.forEach((r, ri) => { if (!(r.hw > 0)) return; for (let k = 1; k < r.pts.length; k++) {
      const a = r.pts[k - 1], b = r.pts[k];
      if (Math.min(a[0], b[0]) - maxD - r.hw > p[0] || Math.max(a[0], b[0]) + maxD + r.hw < p[0] || Math.min(a[1], b[1]) - maxD - r.hw > p[1] || Math.max(a[1], b[1]) + maxD + r.hw < p[1]) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2));
      const c = [a[0] + t * dx, a[1] + t * dy], d = dist2(p, c), edge = d - r.hw;
      if (edge > maxD) continue;
      const L = Math.sqrt(L2), dir = [dx / L, dy / L], hit = () => ({ ri, r, c, d, edge, dir, side: (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) >= 0 ? 1 : -1 });
      if (!best || edge < best.edge) best = hit();
      if (along && Math.abs(dir[0] * along[0] + dir[1] * along[1]) >= ALONG_COS && (!bestA || edge < bestA.edge)) bestA = hit();
    } });
    return bestA && bestA.edge <= best.edge + ALONG_MORE ? bestA : best; // (more than 6 m farther: another street; a cable crossing its road at a pole keeps that road)
  }
  const ALONG_COS = Math.cos(35 * Math.PI / 180), ALONG_MORE = 6;
  const BLK_TILT = 20; // beta 7.4 / 2.45.6: a Tidy pole block follows its street only within 20° of level or of upright; else it is level
  const SITE_GH = 10, SITE_ROOM = 8; // beta 7.4 / 2.45.6: a tower's name and lat / long under it (their height at the template's scale, m); the room round a tower its poles' labels need
  /** The parts of a line that are not inside another road (cut points found to about 1 cm). */
  function keepOutside(line, idx, self) {
    const out = []; let cur = null;
    const st = (p) => !idx.inside(p, self);
    const cut = (p, q, sp) => { let a = p, b = q; for (let i = 0; i < 12; i++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (st(m) === sp) a = m; else b = m; } return sp ? a : b; };
    let prev = line[0], ps = st(prev);
    if (ps) cur = [prev];
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(dist2(a, b) / 1.0));
      for (let k = 1; k <= n; k++) {
        const p = k === n ? b : [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], s = st(p);
        if (s !== ps) { const q = cut(prev, p, ps); if (s) cur = [q]; else { if (cur) { cur.push(q); out.push(cur); } cur = null; } }
        prev = p; ps = s;
      }
      if (ps && cur) cur.push(b);
    }
    if (cur && cur.length > 1) out.push(cur);
    return out.map((l) => l.filter((p, i) => !i || dist2(p, l[i - 1]) > 0.005)).filter((l) => l.length > 1 && l.reduce((t, p, i) => t + (i ? dist2(p, l[i - 1]) : 0), 0) > 0.3);
  }
  /**
   * Roads ready to draw: clipped to `box` (+ a margin, so no road ends inside it), joined, given a width, extended at the ends
   * that meet another road (so corners close). Returns { roads, idx, edges, paths, bridges } with lines clipped to `box`.
   */
  function layoutRoads(list, box, keep) {
    const M = 60, big = [box[0] - M, box[1] - M, box[2] + M, box[3] + M];
    let rs = [];
    // v2.38: keep(x, y): only the roads on the plan's sheets (and a margin), not the whole area
    for (const r of list || []) { const w = roadWidth(r); for (const p0 of clipLine(r.pts, big)) for (const piece of keep ? keepPieces(p0, keep, 15) : [p0]) if (piece.length > 1) rs.push({ pts: piece.map((p) => [+p[0], +p[1]]), w, hw: w / 2, name: String(r.name || '').trim(), bridge: !!r.bridge }); }
    rs = mergeRoads(rs);
    // v2.38: the road ends by place (a grid of 2 m cells), so a corner is found among the few ends there, not among every road
    const endsAt = new Map(), EK = (p) => `${Math.floor(p[0] / 2)},${Math.floor(p[1] / 2)}`;
    rs.forEach((o2, oj) => { if (!(o2.hw > 0) || o2.pts.length < 2) return; [o2.pts[0], o2.pts[o2.pts.length - 1]].forEach((p) => { const k = EK(p); (endsAt.get(k) || endsAt.set(k, []).get(k)).push(oj); }); });
    const endsNear = (p) => { const gx = Math.floor(p[0] / 2), gy = Math.floor(p[1] / 2), s = new Set(); for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) for (const j of endsAt.get(`${x},${y}`) || []) s.add(j); return s; };
    // an end that meets another road is carried on into it (by the narrower half width), so outer corners close
    rs.forEach((r, ri) => {
      r.ext = r.pts.slice();
      if (!(r.hw > 0) || r.pts.length < 2) return;
      [0, 1].forEach((e) => {
        const p = e ? r.pts[r.pts.length - 1] : r.pts[0], q = e ? r.pts[r.pts.length - 2] : r.pts[1];
        let other = 0; // the narrowest road whose end is here too (a corner); a road met in its middle (a T) needs nothing
        endsNear(p).forEach((oj) => { const o2 = rs[oj]; if (oj === ri || !(o2.hw > 0)) return; if (dist2(o2.pts[0], p) < 1.0 || dist2(o2.pts[o2.pts.length - 1], p) < 1.0) other = other ? Math.min(other, o2.hw) : o2.hw; });
        if (!other) return;
        const u = unit(q, p), ext = Math.min(r.hw, other) - 0.1, np = [p[0] + u[0] * ext, p[1] + u[1] * ext];
        if (e) r.ext.push(np); else r.ext.unshift(np);
      });
    });
    const idx = new SegIndex(rs, 40), raw = [], paths = [], bridges = [];
    rs.forEach((r, ri) => {
      if (r.hw > 0) {
        for (const side of [1, -1]) for (const part of keepOutside(offsetLine(r.ext, side * r.hw), idx, ri)) for (const c of clipLine(part, box)) raw.push(c);
        if (r.bridge) for (const side of [1, -1]) { // a bridge: a line each side, its ends turned out
          const L = offsetLine(r.pts, side * (r.hw + 1.5)); if (L.length < 2) continue;
          const f0 = unit(L[0], L[1]), fe = unit(L[L.length - 2], L[L.length - 1]), n = L.length - 1;
          const s0 = [L[0][0] - f0[0] * 1.6 - side * f0[1] * 1.6, L[0][1] - f0[1] * 1.6 + side * f0[0] * 1.6], s1 = [L[n][0] + fe[0] * 1.6 - side * fe[1] * 1.6, L[n][1] + fe[1] * 1.6 + side * fe[0] * 1.6];
          for (const c of clipLine([s0, ...L, s1], box)) bridges.push(c);
        }
      } else for (const part of keepOutside(r.pts, idx, -1)) for (const c of clipLine(part, box)) paths.push(c);
    });
    const edges = joinLines(raw, 0.05).map((l) => roundCorners(l.pts, l.closed, 4));
    return { roads: rs, idx, edges, paths, bridges };
  }
  /** Joins lines that meet end to end (an edge cut at a junction continues as the other road's edge). */
  function joinLines(lines, tol) {
    const cell = tol * 4, K = (x, y) => `${x},${y}`, ends = new Map(), used = new Array(lines.length).fill(false);
    lines.forEach((l, i) => [0, 1].forEach((e) => { const p = e ? l[l.length - 1] : l[0], k = K(Math.floor(p[0] / cell), Math.floor(p[1] / cell)); (ends.get(k) || ends.set(k, []).get(k)).push([i, e, p]); }));
    const next = (p) => { // an unused line with an end within tol × 2 of p (the cut points of two roads are found separately, to about 1 cm)
      const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell);
      for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) for (const c of ends.get(K(x, y)) || []) if (!used[c[0]] && dist2(c[2], p) <= tol * 2) return c;
      return null;
    };
    const out = [];
    lines.forEach((l, i) => {
      if (used[i]) return; used[i] = true; let pts = l.slice();
      for (let n = 0; n < lines.length; n++) { const c = next(pts[pts.length - 1]); if (!c) break; used[c[0]] = true; const q = c[1] ? lines[c[0]].slice().reverse() : lines[c[0]]; pts = pts.concat(q.slice(1)); }
      for (let n = 0; n < lines.length; n++) { const c = next(pts[0]); if (!c) break; used[c[0]] = true; const q = c[1] ? lines[c[0]] : lines[c[0]].slice().reverse(); pts = q.slice(0, -1).concat(pts); }
      const closed = pts.length > 3 && dist2(pts[0], pts[pts.length - 1]) < tol * 2; if (closed) pts.pop();
      out.push({ pts, closed });
    });
    return out;
  }
  /** Corners turned into arcs (radius up to R, smaller where the sides are short): [x, y, bulge] points. */
  function roundCorners(pts, closed, R) {
    const n = pts.length; if (n < 3) return { pts: pts.map((p) => [p[0], p[1], 0]), closed };
    const out = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n], p = pts[i], nx = pts[(i + 1) % n];
      if (!closed && (i === 0 || i === n - 1)) { out.push([p[0], p[1], 0]); continue; }
      const d1 = unit(prev, p), d2 = unit(p, nx), dot = Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1])), th = Math.acos(dot);
      if (th < 12 * Math.PI / 180 || th > 170 * Math.PI / 180) { out.push([p[0], p[1], 0]); continue; }
      const tmax = 0.45 * Math.min(dist2(prev, p), dist2(p, nx)), t = Math.min(R * Math.tan(th / 2), tmax);
      if (t < 0.2) { out.push([p[0], p[1], 0]); continue; }
      const cross = d1[0] * d2[1] - d1[1] * d2[0], b = Math.tan(th / 4) * (cross > 0 ? 1 : -1);
      out.push([p[0] - d1[0] * t, p[1] - d1[1] * t, b], [p[0] + d2[0] * t, p[1] + d2[1] * t, 0]);
    }
    return { pts: out, closed };
  }
  /** v2.41.1: the edge lines as drawn: their rounded corners (bulges) as short straight pieces (about every 10°). */
  function flatEdges(edges) {
    return edges.map((l) => {
      const P = l.pts, n = P.length, out = [], m = l.closed ? n : n - 1;
      if (!n) return out;
      out.push([P[0][0], P[0][1]]);
      for (let i = 0; i < m; i++) {
        const a = P[i], b = P[(i + 1) % n], bu = a[2] || 0;
        if (Math.abs(bu) > 1e-9) {
          const dx = b[0] - a[0], dy = b[1] - a[1], c = Math.hypot(dx, dy);
          if (c > 1e-6) {
            const h = c * (1 - bu * bu) / (4 * bu), C = [(a[0] + b[0]) / 2 - dy / c * h, (a[1] + b[1]) / 2 + dx / c * h], r = Math.hypot(a[0] - C[0], a[1] - C[1]);
            const a0 = Math.atan2(a[1] - C[1], a[0] - C[0]), sw = 4 * Math.atan(bu), k = Math.max(2, Math.ceil(Math.abs(sw) / (10 * Math.PI / 180)));
            for (let j = 1; j < k; j++) out.push([C[0] + r * Math.cos(a0 + sw * j / k), C[1] + r * Math.sin(a0 + sw * j / k)]);
          }
        }
        out.push([b[0], b[1]]);
      }
      return out;
    });
  }
  /** Where to write each street name: on its longest straight pieces, at most one per ~350 m, away from the route. */
  function streetNames(rs, avoid, box) {
    const byName = new Map();
    rs.forEach((r) => { if (r.hw > 0 && r.name) (byName.get(r.name) || byName.set(r.name, []).get(r.name)).push(r); });
    const out = [];
    for (const [name, list] of byName) {
      const segs = [];
      for (const r of list) for (const piece of clipLine(r.pts, box)) for (let k = 1; k < piece.length; k++) { const L = dist2(piece[k - 1], piece[k]); if (L >= 25) segs.push({ a: piece[k - 1], b: piece[k], L, hw: r.hw, m: [(piece[k - 1][0] + piece[k][0]) / 2, (piece[k - 1][1] + piece[k][1]) / 2] }); }
      const clear = (s) => !avoid.some((q) => dist2(q, s.m) < 40);
      segs.sort((x, y) => (clear(y) - clear(x)) || y.L - x.L);
      const chosen = [];
      for (const s of segs) { if (chosen.some((c) => dist2(c.m, s.m) < 350)) continue; chosen.push(s); }
      chosen.forEach((s) => out.push({ name, ...s }));
    }
    return out;
  }

  /* ---------------- free space for labels (v2.31): boxes already used, turned boxes compared exactly ---------------- */
  class Spots {
    constructor() { this.list = []; }
    static box(cx, cy, w, h, deg) { const a = (deg || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a); return { cx, cy, hw: w / 2, hh: h / 2, ux, uy, vx: -uy, vy: ux }; }
    static hit(A, B) {
      const dx = B.cx - A.cx, dy = B.cy - A.cy;
      for (const [x, y] of [[A.ux, A.uy], [A.vx, A.vy], [B.ux, B.uy], [B.vx, B.vy]]) {
        const ra = A.hw * Math.abs(A.ux * x + A.uy * y) + A.hh * Math.abs(A.vx * x + A.vy * y), rb = B.hw * Math.abs(B.ux * x + B.uy * y) + B.hh * Math.abs(B.vx * x + B.vy * y);
        if (Math.abs(dx * x + dy * y) > ra + rb) return false;
      }
      return true;
    }
    // v2.38: the boxes indexed by place (16 m cells), so a test looks only at the boxes nearby (a 10 km route has tens of thousands)
    cellsOf(b, f) {
      const C = 16, ex = Math.abs(b.ux) * b.hw + Math.abs(b.vx) * b.hh, ey = Math.abs(b.uy) * b.hw + Math.abs(b.vy) * b.hh;
      const x0 = Math.floor((b.cx - ex) / C), x1 = Math.floor((b.cx + ex) / C), y0 = Math.floor((b.cy - ey) / C), y1 = Math.floor((b.cy + ey) / C);
      if (!Number.isFinite(x0 + x1 + y0 + y1) || (x1 - x0 + 1) * (y1 - y0 + 1) > 2500) return false; // too big to index: always tested
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f(`${x},${y}`);
      return true;
    }
    hits(b) {
      if (!this.g) return 0;
      let n = 0; const seen = new Set(), test = (x) => { if (x._k > 0 && !seen.has(x)) { seen.add(x); if (Spots.hit(b, x)) n += x._k * (x.pw || 1); } }; // ((beta 7.10, Drawing labels) pw: an item placed by hand counts more: covered last)
      this.big.forEach(test);
      if (!this.cellsOf(b, (k) => { const a = this.g.get(k); if (a) a.forEach(test); })) this.list.forEach(test);
      return n;
    }
    put(x) {
      this.list.push(x); x._k = (x._k || 0) + 1; if (x._k > 1 || x._in) return;
      x._in = true; if (!this.g) { this.g = new Map(); this.big = []; }
      if (!this.cellsOf(x, (k) => { (this.g.get(k) || this.g.set(k, []).get(k)).push(x); })) this.big.push(x);
    }
    /** v2.39.1: the overlaps weighted by what is covered (w(tag)): crossing a road edge line counts little, a label or symbol fully. */
    hitsW(b, w) {
      if (!this.g) return 0;
      let n = 0; const seen = new Set(), test = (x) => { if (x._k > 0 && !seen.has(x)) { seen.add(x); if (Spots.hit(b, x)) n += x._k * w(x.tag, x) * (x.pw || 1); } }; // (beta 4.7: w also sees the box, e.g. how thin it is) ((beta 7.10, Drawing labels) pw, as hits)
      this.big.forEach(test);
      if (!this.cellsOf(b, (k) => { const a = this.g.get(k); if (a) a.forEach(test); })) this.list.forEach(test);
      return n;
    }
    add(b, tag) { if (Array.isArray(b)) b.forEach((x) => { if (tag) x.tag = tag; this.put(x); }); else { if (tag) b.tag = tag; this.put(b); } return b; }
    /** Takes back the boxes added after the first n. */
    truncate(n) { for (const x of this.list.slice(n)) x._k--; this.list.length = n; }
    line(pts, w) { for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = dist2(a, b); if (L > 0.01) this.add(Spots.box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L, w, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI)); } }
  }
  const CHW = 0.72; // width of a character / text height (Arial capitals and digits, a little generous)
  /** v2.42.13: how wide AutoCAD draws a one-line text in Arial (bold: Arial bold), h its height (the capitals' height): the widths of
      the font's letters, not one width for all (a tower's name was placed over the cable: it is wider than the estimate). */
  function arialW(str, h, bold) {
    const em = (ch) => (/[MW]/.test(ch) ? (ch === 'M' ? 0.833 : 0.944) : /[IJ]/.test(ch) ? (ch === 'I' ? 0.278 : 0.556) : /[EFLTZ]/.test(ch) ? 0.611 : /[GOQ]/.test(ch) ? 0.778 : /[PS]/.test(ch) ? 0.667 : /[A-Z]/.test(ch) ? 0.722
      : /[0-9_]/.test(ch) ? 0.556 : /[ijl]/.test(ch) ? 0.278 : /[ft]/.test(ch) ? 0.333 : /[mw]/.test(ch) ? (ch === 'm' ? 0.889 : 0.778) : /[a-z]/.test(ch) ? (bold ? 0.611 : 0.556) : /[ .,]/.test(ch) ? 0.278 : 0.333);
    return [...String(str)].reduce((a, ch) => a + em(ch) * (bold && !/[A-Z]/.test(ch) ? 1.02 : !bold && /[A-Z]/.test(ch) ? 0.93 : 1), 0) * h / 0.716;
  }
  /* ---------------- (beta 7.15, Template look) a client template's look (stage7 §3, §5): the plan drawn in the client's text style and size, line weights and
     layers ----------------
     The owner: "client requires a different template with a different text font style, drawing style size and thickness". The seed's XRECORD
     'G-ESAA_LOOK' (an entry of its root dictionary; its group 1 strings joined: a JSON), written by the synthesizer (dxfsynth.js) when it made the seed
     from the client's DXF; read here without the synthesizer (the worker runs dxftpl.js alone). A seed without it (the company's, the made-up ones) or
     one that does not read: the plan as before, byte for byte. */
  const LW_SNAP = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211]; // (AutoCAD's line weights, 1/100 mm)
  /** (beta 7.15, Template look) a STYLE record of the drawing by its name (any case), or null */
  const styleRec = (d, n) => (typeof n === 'string' && n ? d.sec('TABLES').recs.find((r) => typ(r) === 'STYLE' && String(get(r, 2, '')).toUpperCase() === n.toUpperCase()) || null : null);
  /** (beta 7.15, Template look) the look a seed carries, checked (d: its Doc, S: its structure): { name, style: its main text style's name (null: not in the
      seed), bold: its bold one's (null: none), main / boldF: their fonts ({ style, file, shx, family, pf, flags, v: an app font's bold / italic files }),
      scale (0.5–3, 1 none), lw: { cable, cableExisting, pole, symbol, leader, road } (snapped to AutoCAD's; a class not given: none), layers: { the plan's
      layer: the client's } (the client's layers the seed has), sheet: { mm } (paper mm per unit) | null }; null without one */
  function lookOf(d, S) {
    const O = d.sec('OBJECTS'), root = O && O.recs.find((r) => typ(r) === 'DICTIONARY'); if (!root) return null;
    let h = null; for (let i = 1; i < root.length - 1; i++) if (root[i][0] === 3 && root[i][1] === 'G-ESAA_LOOK' && (root[i + 1][0] === 350 || root[i + 1][0] === 360)) { h = root[i + 1][1]; break; }
    const x = h ? d.byHandle.get(h) : null; if (!x || typ(x) !== 'XRECORD') return null;
    let v = null; try { v = JSON.parse(all(x, 1).join('')); } catch (e) { return null; } if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const n = (q) => (q != null && q !== '' && typeof q !== 'boolean' && Number.isFinite(+q) ? +q : null), tx = v.text && typeof v.text === 'object' ? v.text : {}, sm = styleRec(d, tx.style), sb = styleRec(d, tx.bold);
    const fontOf = (r) => { if (!r) return null; const f = styleFont(r), app = APP_FONTS.find((a) => a.file === fontBase(f.file)); return { style: String(get(r, 2)), file: f.file, shx: f.shx, bold: f.bold, family: f.shx ? null : f.family || (app && app.family) || null, pf: f.flags != null && (f.flags & 0xff) ? f.flags & 0xff : app && app.pf ? app.pf : 34, flags: f.flags, v: app ? app.v : null }; };
    const lw = {}; if (v.lw && typeof v.lw === 'object') for (const k of ['cable', 'cableExisting', 'pole', 'symbol', 'leader', 'road']) { const w = n(v.lw[k]); if (w != null && w >= 0 && w <= 211) lw[k] = LW_SNAP.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a), 0); }
    const LN = new Set(d.sec('TABLES').recs.filter((r) => typ(r) === 'LAYER').map((r) => String(get(r, 2, '')))); // (the seed's layers, read from its table)
    const layers = {}; if (v.layers && typeof v.layers === 'object' && !Array.isArray(v.layers)) for (const [k, c] of Object.entries(v.layers)) if (typeof c === 'string' && c && c !== k && LN.has(c)) layers[k] = c;
    const sh = v.sheet && typeof v.sheet === 'object' ? v.sheet : null, mm = sh ? n(sh.mm) : null, sc = n(tx.scale);
    return { name: String(v.name || ''), style: sm ? String(get(sm, 2)) : null, bold: sm && sb ? String(get(sb, 2)) : null, main: fontOf(sm), boldF: sm ? fontOf(sb) : null, scale: sc != null && sc > 0 ? Math.max(0.5, Math.min(3, sc)) : 1, lw, layers, sheet: mm > 0 ? { mm } : null,
      kinds: v.kinds && typeof v.kinds === 'object' && !Array.isArray(v.kinds) ? v.kinds : null }; // ((templates, As-plan kit) the kinds a client's finished plan taught (stage10 B4): the starting kit's (withKit))
  }
  /** (beta 7.15, Template look) whether a style name is one of the look's and how: { b, i } (its bold style, its main or bold one's ' B' / ' I' / ' BI'); null: not the look's */
  function lookBI(d, nm) {
    const L = d.look; if (!L || !L.style || !nm) return null;
    for (const [base, b0] of [[L.style, false], ...(L.bold ? [[L.bold, true]] : [])]) { if (nm === base) return { b: b0, i: false }; const m = nm.startsWith(`${base} `) ? /^(B|I|BI)$/.exec(nm.slice(base.length + 1)) : null; if (m) return { b: b0 || m[1].includes('B'), i: m[1].includes('I') }; }
    return null;
  }
  /** (beta 7.15, Template look) the look's text style for a text bold b, italic i: its bold style for a bold one when it has one; else (a TrueType font) a bold
      or italic style of its main font made once (the font's bold / italic file when the app knows it, its flags; as 7.11's Arial ones); an SHX font cannot be
      either: its style as it is. Its name. */
  function lookStyle(d, b, i) {
    const L = d.look; if (!L || !L.style) return null;
    const useB = !!(b && L.bold), F0 = useB ? L.boldF : L.main, base = useB ? L.bold : L.style, bb = !!b && !useB, ii = !!i;
    if (!F0 || F0.shx || (!bb && !ii)) return base;
    const name = `${base} ${bb ? 'B' : ''}${ii ? 'I' : ''}`; if (styleRec(d, name)) return name;
    const wb = !!b, file = F0.v ? F0.v[wb && ii ? 2 : wb ? 0 : 1] : F0.file, fl = ((F0.flags != null ? F0.flags : F0.pf) & ~0x3000000) + (wb ? 0x2000000 : 0) + (ii ? 0x1000000 : 0);
    return addTextStyle(d, { styles: new Set() }, name, file, F0.family || null, fl, base) || base;
  }
  /** (beta 7.15, Template look) the look's style for a style the plan asks for (s: 'arial', 'G-ESAA BOLD', a block's attribute's style…): bold / italic as that
      style is (the plan's bold ones by name, else its font's flags or file) */
  function lookFor(d, s) {
    const C = d.look.memo || (d.look.memo = new Map()), k = String(s == null ? '' : s); if (C.has(k)) return C.get(k); // (once per style asked for: every text the plan writes asks)
    const r = styleRec(d, s), f = r ? styleFont(r) : null, lb = lookBI(d, s);
    const v = lookStyle(d, (lb && lb.b) || /^G-ESAA (BOLD|ARIAL BI?)$/.test(s || '') || !!(f && f.bold), (lb && lb.i) || /^G-ESAA ARIAL B?I$/.test(s || '') || !!(f && f.italic)); C.set(k, v); return v;
  }
  /** (beta 7.15, Template look) the MTEXT font code of the look for a part bold b, italic i: \F<file>; (an SHX font), \f<Family>|b…|i…|c0|p…; (a TrueType one;
      its bold style's font for a bold part when it has one); '' a TrueType font of no known family (the part left to the MTEXT's style); null: no look */
  function lookCode(d, b, i) {
    const L = d.look; if (!L || !L.style || !L.main) return null;
    const F0 = b && L.bold && L.boldF ? L.boldF : L.main; if (F0.shx) return `\\F${F0.file};`; if (!F0.family) return '';
    return `\\f${F0.family}|b${b ? 1 : 0}|i${i ? 1 : 0}|c0|p${F0.pf};`;
  }
  /** (beta 7.15, Template look) an MTEXT font code's bold and italic: \f…|b1|i1; a \F<file>; code bold when its file is the look's bold font's */
  const codeBI = (d, c) => { if (/^\\f/.test(c)) return { b: /\|b1/.test(c), i: /\|i1/.test(c) }; const L = d && d.look, f = /^\\F([^;|]*)/.exec(c); return { b: !!(L && L.boldF && L.boldF.file && f && f[1].trim().toLowerCase() === L.boldF.file.toLowerCase()), i: false }; };
  /** (beta 7.15, Template look) an MTEXT's text with its font codes rewritten to the look's (each part's bold and italic kept as its code had them) */
  function lookCodes(d, raw) {
    if (!d.look || !d.look.style || String(raw).indexOf('\\') < 0) return raw;
    const T = mtTokens(String(raw)); let ch = false;
    for (const t of T) { if (t.k !== 'c' || !/^\\[fF]/.test(t.s)) continue; const bi = codeBI(d, t.s), c = lookCode(d, bi.b, bi.i); if (c == null || c === t.s) continue; t.s = c; ch = true; }
    return ch ? T.map((t) => t.s).join('') : raw;
  }
  /* ---------------- (templates, As-plan kit) the as-plan style kit (stage10 B2; stage8 Principles 1–2; the CEF's CEF_KIT is the model) ----------------
     The owner: (should a template control how the app draws everything — fonts, sizes, thickness, symbols — for every project, including the
     company's?) "Yes definitely. That was the intention of a template". The plan template's OWN tables, found by these names, give each kind of
     text, line and symbol of the as-plan its look; a kind the template has no entry for keeps today's (the 7.15 look's when the seed has one,
     else the app's), so the company template without the kit gives today's plan byte for byte.
     text: [style, where today's font comes from (withKit, kitOf: 'arial', the texts written in the template's arial style; 'standard', in its
     Standard; 'latlong', in its 样式 1; 'code', MTEXT font codes of Arial), what it controls, the plan's elements whose texts it is (report.movable
     kinds), the kind a client's finished plan taught (G-ESAA_LOOK.kinds, stage10 B4: withKit starts from it)]. Their texts (TEXT, MTEXT) take its
     font (an MTEXT's font codes too, each part's bold and italic kept; a bold part its bold style's, '<style> B', when the template has one), its
     width factor and oblique angle (a TEXT's), and its height (Principle 2: an annotative style's is the printed height in mm on the GEO sheets,
     else the drawing's units: metres on the plan, the paper's units in a sheet's box; 0: the app's own size). A kind's sizes keep their proportions:
     its height is its largest text's (a pole's first line, a label not made smaller for its room).
     layers: [layer, today's colour, line type, weight (1/100 mm; -3 Default: the app's own weight, by the cable's size), what it draws, the kind
     a finished plan taught]: the lines of that kind drawn on it, BYLAYER (its colour and line type; its weight unless it is Default).
     sym: [block, what it is]: the symbols are the template's blocks by name, as before (the STYLE KEY lists them); the app's own (G-ESAA …)
     are made by the app when the template has none of that name. A block's attributes (a tower's name and PLA ID, a closure's JT and ID) are the
     symbol's: they keep the style of their attribute definition, as before. */
  const PLAN_KIT = {
    text: [
      ['PLAN POLE DETAILS', 'arial', 'A pole\'s details: its ID, type and height, clamps and owner (Standard: the lines beside the pole; Tidy: its block\'s lines)', ['details'], 'poleId'],
      ['PLAN POLE NUMBER', 'arial', 'A pole\'s number in its circle (beside the pole; in a Tidy block it follows the block)', ['number'], 'poleNo'],
      ['PLAN LAT LONG', 'latlong', 'Latitudes and longitudes (in a pole\'s details, under an ID, in a site\'s details): their font; their size follows what they are in', [], 'latLong'],
      ['PLAN ID', 'arial', 'The IDs of NAPs and LCPs, handholes, manholes, service boxes, pull-offs and cross-overs', ['pole', 'nap'], 'poleId'],
      ['PLAN SPAN LENGTH', 'arial', 'The spans\' lengths', ['span'], 'spanLen'],
      ['PLAN CABLE LABEL', 'arial', 'The cable labels along the spans and the cable\'s name along its run', ['cable', 'cablename'], 'cableLabel'],
      ['PLAN LOOP', 'standard', 'The loops\' lengths (20m LOOP) at the poles and the boxes', ['loop'], 'loopText'],
      ['PLAN CLOSURE', 'arial', 'The closures\' labels: PROPOSED CLOSURE and its ID, a bubble\'s lines', ['closurelabel'], 'closureLabel'],
      ['PLAN SITE', 'arial', 'The sites\' names and PLA IDs (towers, OLTs), the ODC\'s ID and an ODF\'s label', ['sitename', 'sitedetails'], 'siteName'],
      ['PLAN ATTACHMENT', 'arial', 'On the poles: the guys\' codes, the arms\' names, the clamp tags, EXTENDED MESSENGER', ['clamp', 'guy', 'ground', 'arm', 'msgtext'], null],
      ['PLAN STREET', 'arial', 'The streets\' names', ['road'], 'streetName'],
      ['PLAN LANDMARK', 'standard', 'The landmarks\' names (buildings and places)', ['landmark'], null],
      ['PLAN NOTE', 'arial', 'The notes added on the Drawing (their font; each keeps the size it was given)', ['note'], 'note'],
      ['PLAN TABLE', 'standard', 'Each GEO sheet\'s BOQ table and the RTA / JPA legend under it (its height: as their rows allow)', [], null],
      ['PLAN LEGEND', 'arial', 'The RTA / JPA legend on a sheet of its own (LEGENDS, else KEYMAP; its height: as its rows allow)', [], null],
      ['PLAN SHEET NAME', 'standard', 'The GEO sheets\' names in their corner', [], 'gridLabel'],
      ['PLAN KEY MAP NAME', 'code', 'The sheets\' names on the key map (their font; each fills its cell)', [], null],
      ['PLAN VICINITY MAP', 'arial', 'The vicinity maps\' road and place names and the maps\' credit lines (their font; their sizes follow the map)', [], null],
      ['PLAN DETAIL', 'arial', 'The riser details (stage 11): their labels, title and NOT TO SCALE, on their own page and on the plan (its height: the title\'s, printed mm; the labels in proportion)', [], null],
      ['PLAN REFERENCE', 'arial', 'The names of the reference KMZ\'s pins, lines and areas picked for the plan (the map\'s KMZ button: On the plan)', [], null], // (beta 7.24, houses and reference)
    ],
    layers: [
      ['PLAN CABLE AE', 1, 'DASHED', -3, 'Proposed aerial FOC cables (each cable\'s weight by its size while this layer\'s weight is Default)', 'cable'],
      ['PLAN CABLE UG', 3, 'Continuous', -3, 'Proposed underground FOC cables (each cable\'s weight by its size while this layer\'s weight is Default)'],
      ['PLAN CABLE AE EXISTING', 5, 'DASHED', -3, 'Existing aerial cables', 'cableExisting'],
      ['PLAN CABLE UG EXISTING', 5, 'Continuous', -3, 'Existing underground cables'],
      ['PLAN MESSENGER', 1, 'Continuous', 18, 'The extended messengers of pull-offs and cross-overs'],
      ['PLAN LEADER', 8, 'Continuous', -3, 'The thin lines from a label, an ID, a loop\'s or a span\'s length, a photo or a note to what it names'],
      ['PLAN ROAD', 7, 'Continuous', -3, 'The roads\' edge lines (footpaths stay grey and bridges blue)', 'road'],
      ['PLAN GRID', 6, 'Continuous', -3, 'The map sheets\' grid on the plan: each sheet\'s cell (its name in PLAN SHEET NAME)', 'grid'],
      ['PLAN DETAIL', 7, 'Continuous', 18, 'The riser details (stage 11): their frame, the ground line, the leaders to the parts'],
      ['PLAN DETAIL PROPOSED', 1, 'Continuous', 35, 'The riser details: what is proposed (the riser pipe, U-guard, concrete encasement and conduit; a proposed pit or pole)'],
      ['PLAN DETAIL EXISTING', 5, 'Continuous', 25, 'The riser details: what is existing (the riser pole; an existing pit, pole or site at the conduit\'s end)'],
      // (beta 7.24, houses and reference) the houses of an FTTH plan (Plan style: Houses on the plan) and what is picked of the reference KMZ
      ['PLAN HOUSE', 8, 'Continuous', 9, 'The houses\' outlines (OpenStreetMap buildings, for an FTTH plan: Plan style, Houses on the plan), thin, under everything'],
      ['PLAN REFERENCE', 190, 'Continuous', 18, 'The reference KMZ\'s pins, lines and areas picked for the plan (the map\'s KMZ button: On the plan), with their names'],
    ],
    sym: [
      ['P-POLE', 'A proposed pole'], ['existing electric pole', 'An existing electric (or other owner\'s) pole'], ['existing telecom pole', 'An existing telecom pole'],
      ['G-ESAA EXISTING GT POLE', 'An existing Globe or Bayantel pole (a blue disc; made by the app)'], ['P-Joint', 'A proposed closure (its JT and ID attributes)'], ['loopp', 'A maintenance loop on the cable'],
      ['SG', 'A side guy'], ['HG', 'A head guy (a down guy too)'], ['SW', 'A sidewalk guy'], ['SWH', 'A sidewalk head guy'], ['proposed pole to pole guy', 'A pole-to-pole guy'],
      ['proposed grounding', 'A grounding (its rod and wire)'], ['proposed riser', 'A riser (the cable down the pole)'], ['proposed single arm', 'A single arm on the pole'], ['double arm', 'A double arm'], ['10 pin', 'A 10-pin arm'],
      ['extension 44 arm', 'An extension arm (44)'], ['extension arm 26', 'An extension arm (26)'], ['G-ESAA TELCO ARM', 'A telco arm (made by the app)'], ['G-ESAA TELCO ARM R', 'A telco arm the other way round (made by the app)'],
      ['proposed NAP', 'A proposed NAP'], ['existing NAP', 'An existing NAP'], ['1_16NAP', 'A NAP 1x16'], ['dummy nap', 'A dummy NAP'], ['proposed Double NAP', 'A double NAP'],
      ['proposed LCP', 'An LCP (local convergence point)'], ['proposed Handhole', 'A proposed handhole'], ['HANDHOLE', 'An existing handhole'], ['PROPOSED MAN HOLE', 'A proposed manhole'], ['MH', 'An existing manhole'],
      ['proposed service box', 'A proposed service box'], ['SB', 'An existing service box'], ['X-BTS', 'A tower (its name and PLA ID attributes)'], ['G-ESAA P-BTS', 'A new tower (made by the app: X-BTS in red)'], ['OLT1', 'An existing OLT'],
      ['7', 'A proposed OLT'], ['P-HOST', 'A proposed ODF'], ['X-HOST', 'An existing ODF'], ['G-ESAA ODC', 'An ODC cabinet (made by the app)'],
      ['G-ESAA PULL-OFF', 'A pull-off (made by the app)'], ['G-ESAA CROSS-OVER', 'A cross-over (made by the app)'],
    ],
  };
  /** (templates, As-plan kit) whether a STYLE record is annotative (AutoCAD's AcadAnnotative xdata: its AnnotativeData flag 1) */
  const annotOf = (r) => { const k = r.findIndex((p) => p[0] === 1001 && String(p[1]).trim() === 'AcadAnnotative'); if (k < 0) return false; const v = []; for (let i = k + 1; i < r.length && r[i][0] !== 1001; i++) if (r[i][0] === 1070) v.push(parseInt(r[i][1], 10)); return (v.length > 1 ? v[1] : v[0]) === 1; }; // (AnnotativeData { version, flag })
  /** (templates, As-plan kit) what a template has of the kit (d: its Doc): { text: { style name: { style, font: styleFont's + app's family / pf / v, boldF:
      its bold one's ('<style> B'; null: none), h, annot, wf, obl } }, layers: { layer name: { lw (1/100 mm; -3 Default), color, lt } }, any }; its names
      found in any case */
  function kitRead(d) {
    const T = d.sec('TABLES').recs, text = {}, layers = {};
    const fontOf = (r) => { const f = styleFont(r), app = APP_FONTS.find((a) => a.file === fontBase(f.file)); return { style: String(get(r, 2)), file: f.file, shx: f.shx, family: f.shx ? null : f.family || (app && app.family) || null, pf: f.flags != null && (f.flags & 0xff) ? f.flags & 0xff : app && app.pf ? app.pf : 34, flags: f.flags, v: app ? app.v : null, bold: f.bold, italic: f.italic }; };
    for (const [nm] of PLAN_KIT.text) {
      const r = styleRec(d, nm); if (!r) continue; const rb = styleRec(d, `${nm} B`); // (its bold one, when the template has it: an SHX font's bold font)
      text[nm] = { style: String(get(r, 2)), font: fontOf(r), boldF: rb ? fontOf(rb) : null, h: Math.max(0, num(r, 40, 0)), annot: annotOf(r), wf: num(r, 41, 1) > 0 ? num(r, 41, 1) : 1, obl: num(r, 50, 0) };
    }
    const LU = new Map(T.filter((r) => typ(r) === 'LAYER').map((r) => [String(get(r, 2, '')).toUpperCase(), r]));
    for (const [nm] of PLAN_KIT.layers) { const r = LU.get(nm.toUpperCase()); if (r) layers[nm] = { name: String(get(r, 2)), lw: parseInt(get(r, 370, '-3'), 10), color: Math.abs(parseInt(get(r, 62, '7'), 10) || 7), lt: String(get(r, 6, 'Continuous')) }; }
    return { text, layers, any: Object.keys(text).length + Object.keys(layers).length > 0 };
  }
  /** (templates, As-plan kit) the kit's text kind of a plan element's kind (report.movable kind); null: none */
  const KIT_OF_KIND = (() => { const m = new Map(); for (const [nm, , , kinds] of PLAN_KIT.text) for (const k of kinds) m.set(k, nm); return m; })();
  /** (templates, As-plan kit) the kit's style for a text of kind K bold b, italic i: a bold one its bold style when the template has one ('<style> B'); else
      the kit's style itself, or (a TrueType font, the text bold or italic and the style not) a bold / italic style of its font made once ('<style> B', 'I',
      'BI'; as 7.15's look made them); an SHX font: the style as it is */
  function kitStyle(d, K, b, i) {
    if (b && K.boldF) return K.boldF.style;
    const F0 = K.font, bb = !!b && !F0.bold, ii = !!i && !F0.italic; if (F0.shx || (!bb && !ii)) return K.style;
    const name = `${K.style} ${bb ? 'B' : ''}${ii ? 'I' : ''}`; if (styleRec(d, name)) return name;
    const wb = !!b, file = F0.v ? F0.v[wb && ii ? 2 : wb ? 0 : 1] : F0.file, fl = ((F0.flags != null ? F0.flags : F0.pf) & ~0x3000000) + (wb ? 0x2000000 : 0) + (ii ? 0x1000000 : 0);
    return addTextStyle(d, { styles: new Set() }, name, file, F0.family || null, fl, K.style) || K.style;
  }
  /** (templates, As-plan kit) the MTEXT font code of kind K for a part bold b, italic i: its bold style's font for a bold one when it has one; \F<file>; an SHX
      font, \f<Family>|b…|i…|c0|p…; a TrueType one; null: a TrueType font of no known family (the code left as it is) */
  const kitCode = (K, b, i) => { const F0 = b && K.boldF ? K.boldF : K.font; return F0.shx ? `\\F${F0.file};` : F0.family ? `\\f${F0.family}|b${b ? 1 : 0}|i${i ? 1 : 0}|c0|p${F0.pf};` : null; };
  /** (templates, As-plan kit) a font code's bold and italic (codeBI's: \f…|b1|i1; a \F<file>; code bold when its file is the look's bold font's or the kit's) */
  const kitBI = (d, K, c) => { const bi = codeBI(d, c), f = /^\\F([^;|]*)/.exec(c); return { b: bi.b || !!(f && K.boldF && K.boldF.file && f[1].trim().toLowerCase() === K.boldF.file.toLowerCase()), i: bi.i }; };
  /** (templates, As-plan kit) an MTEXT's text with its font codes made the kit style's font (each part's bold and italic kept) */
  function kitCodes(d, K, raw) {
    if (String(raw).indexOf('\\') < 0) return raw; const T = mtTokens(String(raw)); let ch = false;
    for (const t of T) { if (t.k !== 'c' || !/^\\[fF]/.test(t.s)) continue; const bi = kitBI(d, K, t.s), c = kitCode(K, bi.b, bi.i); if (c == null || c === t.s) continue; t.s = c; ch = true; }
    return ch ? T.map((t) => t.s).join('') : raw;
  }
  /** (beta 7.14, Text format) where a line breaks to wrap it (its letters L: [{ v (as it reads), s (an MTEXT's: as written) }]; w(a, z): the width of letters a
      to z): the spaces it breaks at where it is wider than W, filled greedily (a word wider than W stays whole); none where it fits */
  const breaksOf = (L, W, w) => { const out = []; let st = 0, last = -1; for (let k = 0; k <= L.length; k++) { if (k < L.length && !(L[k].v === ' ' && (L[k].s == null || L[k].s === ' '))) continue; if (last >= st && w(st, k) > W) { out.push(last); st = last + 1; } if (k < L.length) last = k; } return out; };
  /** (beta 7.14, Text format) a line as the plan wraps it (job.style[id].wrap): its pieces where it is wider than W metres, its letters h high (bold) in
      Arial's widths times wf (the plan's own measure), broken at its spaces (GeDxfTpl.wrapLine: the app may show the same lines) */
  const wrapLine = (s, W, h, bold, wf) => { const C = [...String(s)], br = breaksOf(C.map((v) => ({ v })), W / (wf || 1), (a, z) => arialW(C.slice(a, z).join(''), h, bold)), P = []; let a = 0; for (const k of br) { P.push(C.slice(a, k).join('').replace(/\s+$/, '')); a = k + 1; } P.push(C.slice(a).join('').replace(/\s+$/, '')); return P; };
  /** The box of a one-line text: anchored at (x, y) by ha (0 left, 1 centre, 2 right) and va (0 base, 2 middle, 3 top). */
  function textBox(x, y, h, s, deg, ha, va) {
    const w = Math.max(1, String(s).length) * h * CHW, a = (deg || 0) * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    const du = ha === 1 ? 0 : ha === 2 ? -w / 2 : w / 2, dv = va === 2 ? 0 : va === 3 ? -h * 0.6 : h * 0.5;
    return Spots.box(x + ux * du + vx * dv, y + uy * du + vy * dv, w + h * 0.3, h * 1.25, deg);
  }
  /** 2.44.12: textBox as wide as AutoCAD draws the text in Arial (a little more), for the crowded places. */
  const textBoxA = (x, y, h, s, deg, ha, va) => { const b = textBox(x, y, h, s, deg, ha, va), w = arialW(s, h) * 1.08 + h * 0.3, d = (w - 2 * b.hw) / 2 * (ha === 1 ? 0 : ha === 2 ? -1 : 1); return { ...b, cx: b.cx + b.ux * d, cy: b.cy + b.uy * d, hw: Math.max(b.hw, w / 2) }; };
  const GRID_FILL = 1.0, GRID_MAX = 4, GRID_FIX_MAX = 6, OVER_OK = 2; // beta 6.0: Auto picks 1/1 to 1/4; the user may fix 1/1 to 1/6; a grid is good enough with up to 2 pole blocks over a road on a GEO sheet (listed); beta 4.8: Tidy: the first guess of the grid: finer where the poles' blocks need more than the room round them; the finest: a quarter of the template's cell
  const ROADLINE_W = (t) => (t === 'road' ? 0.2 : 1); // v2.39.1: a text across a road edge line is better than over a label
  const POLELBL_W = (t) => (t === 'road' ? 1 : t === 'cable' ? 2.5 : 4); // v2.41: a pole's label: over a road edge line rather than the cable, over the cable rather than another label
  const NUM_W = (t) => (t === 'road' || t === 'cable' ? 0 : 1); // v2.41.1: a number's box (its circle is checked against the road itself)
  const LEAD_W = () => 1, LEAD_W2 = (t) => (t === 'road' || t === 'cable' ? 0 : 1); // v2.41.1: what a number's leader line may not cross
  const LL_W = (t) => (t === 'road' ? 0.15 : t === 'cable' ? 0.5 : 3); // v2.41: the lat/long of a point that is not a pole
  /** v2.41.1: the first free candidate in order of cost (how far from the usual place), else the one covering least (then the cheaper). */
  function pickC(spots, cands, w) { const L = cands.slice().sort((x, y) => x.cost - y.cost); let best = null; for (const c of L) { const n = c.boxes.reduce((t, b) => t + spots.hitsW(b, w), 0); if (!n) return c; if (!best || n < best.n - 1e-9 || (Math.abs(n - best.n) < 1e-9 && c.cost < best.cost)) best = { ...c, n }; } return best; }
  // v2.41.1: the places tried for a pole's label: straight out (a 0), moved sideways along the cable (sh) or further out (ex) first, then turned
  const LBL_VAR = (() => { const v = [];
    for (const ex of [0, 2, 4]) for (const sh of [0, 2, -2, 4, -4, 6, -6, 8, -8, 10, -10]) v.push({ a: 0, ex, sh, cost: ex * 0.5 + Math.abs(sh) * (sh > 0 ? 0.25 : 0.3) }); // (ahead first: the photo or number goes behind)
    for (const ex of [0, 2, 4]) for (const a of [15, -15, 30, -30, 45, -45, 60, -60, 90, -90, 120, -120, 150, -150]) v.push({ a, ex, sh: 0, cost: 2 + Math.abs(a) / 15 + ex * 0.5 });
    return v; })();
  /** v2.39.1: first candidate that is free, else the one covering least (weighted). */
  function pickW(spots, cands, w) { let best = null; for (const c of cands) { const n = c.boxes.reduce((t, b) => t + spots.hitsW(b, w), 0); if (!n) return c; if (!best || n < best.n) best = { ...c, n }; } return best; }
  /** First candidate that is free (else the one with the fewest overlaps). */
  function pick(spots, cands) { let best = null; for (const c of cands) { const n = c.boxes.reduce((t, b) => t + spots.hits(b), 0); if (!n) return c; if (!best || n < best.n) best = { ...c, n }; } return best; }
  const deg = (v) => Math.atan2(v[1], v[0]) * 180 / Math.PI;
  const rotv = (v, a) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
  const add2 = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k];
  /** beta 6.8: where one lane's two lines meet at a turn (the app's Drawing has the same, laneJoin in app.js). P: the turn's point on
      the cable; p1, A, L1: the lane's line in (its start, direction, length: it ends abreast of P); q1, B, L2: the line out (it starts
      abreast of P); u0: how far along the line in the lane already is; K: the cut's distance. Mitred; on the outside of a sharp turn cut
      off square, K beyond the lane's own offset from P along the turn's bisector (so the lanes' cuts stay a lane apart, as their mitres
      do); on the inside, where the lines would meet beyond the spans, straight across. Nearly straight on (under 8°): the same lane
      mitred too (before, a lane off the cable's line cut the slight bend short and came closer to the next lane); another lane: null
      (it moves over gently, as before). Returns { pts, u }: the points, and how far along the line out it then is. */
  function laneJoin(P, p1, A, L1, q1, B, L2, u0, K) {
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1], c = A[0] * B[1] - A[1] * B[0], dt = dot(A, B), rel = (q) => [q[0] - P[0], q[1] - P[1]], nL = (D) => [-D[1], D[0]];
    const mitre = () => add2(p1, A, ((q1[0] - p1[0]) * B[1] - (q1[1] - p1[1]) * B[0]) / c);
    if (dt > 0.99) { // nearly straight on: another lane moves over gently (null, as before); the same lane bends with the cable (mitred)
      if (Math.abs(dot(rel(add2(p1, A, L1)), nL(A)) - dot(rel(q1), nL(B))) > 0.05 * K) return null;
      if (Math.abs(c) < 1e-9) return { pts: [q1], u: 0 }; const X = mitre(); return { pts: [X], u: Math.max(0, dot([X[0] - q1[0], X[1] - q1[1]], B)) };
    }
    const bl = Math.hypot(A[0] - B[0], A[1] - B[1]), bo = [(A[0] - B[0]) / bl, (A[1] - B[1]) / bl], nOut = (D) => { const n = nL(D); return dot(n, bo) < 0 ? [-n[0], -n[1]] : n; }; // (bo: out of the turn)
    const cap = K + Math.max(0, dot(rel(add2(p1, A, L1)), nOut(A)), dot(rel(q1), nOut(B))); // (the lane's offset out of the turn)
    let X = null, dX = Infinity; if (Math.abs(c) > 1e-9) { X = mitre(); dX = dot(rel(X), bo); }
    if (dX > cap) { const s2 = (cap - dot(rel(q1), bo)) / dot(B, bo); return { pts: [add2(p1, A, (cap - dot(rel(p1), bo)) / dot(A, bo)), add2(q1, B, s2)], u: Math.max(0, s2) }; } // the outside of a sharp turn: cut off
    const t = dot([X[0] - p1[0], X[1] - p1[1]], A), u = dot([X[0] - q1[0], X[1] - q1[1]], B);
    if (t >= u0 - 1e-6 && u <= L2) return { pts: [X], u: Math.max(0, u) };
    const u1 = Math.max(0, Math.min(L2, u)); return { pts: [add2(p1, A, Math.min(L1, Math.max(u0, t))), add2(q1, B, u1)], u: u1 }; // (the inside, spans too short for the lanes)
  }

  /* ---------------- the template's models for poles, arms and guys ---------------- */
  const POLE_SYM = { // v2.32: about two thirds of the legend's size, smaller again where poles stand close together
    prop: { b: 'P-POLE', layer: 'P-GPOLE', sc: 1.4667, r: 2.2 },
    elec: { b: 'existing electric pole', layer: 'ELECTRIC POLE', sc: 0.647, r: 1.7, x: true }, // x: an X (its corners reach r·√2)
    tel: { b: 'existing telecom pole', layer: 'GT-POLE', sc: 1.87, r: 2.3 },
  };
  /* (beta 7.22, entrance post) a riser pole's record that is a concrete service entrance post (job.pts[i].riserDet.post; the app passes it only on a riser): its own
     symbol on the plan, a square (not a pole's circle: the owner, "this is a replacement to our standard Riser pole"), the outline with a filled square in it (a
     pull-off is the outline alone), on the pole's layer as its status has it; its details the post's words (PROP. / EX. ENTRANCE POST, its ID when it has one of its own) */
  const POST_BLOCK = 'G-ESAA ENTRANCE POST', POST_SYM = { polys: [{ pts: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], closed: true, w: 0.12 }], solids: [{ pts: [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]] }] };
  const postKind = (p) => (p && p.el === 'Pole' && p.riserDet && typeof p.riserDet === 'object' && (p.riserDet.post === 'conduit' || p.riserDet.post === 'pipe') ? p.riserDet.post : null);
  const postWords = (p) => ({ w: `${p.status === 'Proposed' || p.status === 'New' ? 'PROP.' : 'EX.'} ENTRANCE POST`, id: p.poleId && !/^(P{1,2}-?\d+|NPT.*)$/i.test(String(p.poleId)) ? String(p.poleId) : '' });
  // an arm: its block, the way from the pole to the cable in the block, how far it reaches (m), its layer
  const ARMS = [
    { re: /pin|alley/i, b: '10 pin', dir: [1, 0], reach: 6, layer: 'PROPOSED 10 PIN ALLEY ARM' },
    { re: /44/, b: 'extension 44 arm', dir: [1, 0], reach: 7, layer: 'PROPOSED EXTENSION ARM 44.5' },
    { re: /26|24/, b: 'extension arm 26', dir: [1, 0], reach: 6, layer: 'PROPOSED EXTENSION ARM 26' },
    { re: /double/i, b: 'double arm', dir: [0, -1], reach: 5, layer: 'PROPOSED DOUBLE ARM' },
    { re: /single|arm/i, b: 'proposed single arm', dir: [0, -1], reach: 5, layer: 'PROPOSED SINGLE ARM' },
  ];
  const armOf = (s) => (s ? ARMS.find((a) => a.re.test(String(s))) : null);
  const PH_STEP_MM = { 12: 9, 18: 18, 24: 36, 30: 48 }, PH_MAX_MM = 48; // beta 6.7: Drawing style › Photos, printed on the A3 sheet (Small, Normal, Large, Extra large)
  /** A photo's long side as printed on the A3 sheet, mm (Drawing style › Photos; see PHMM in buildOne). (Drawing photos: one function, for the photos placed by hand too.) */
  const phMmOf = (job) => { const P0 = job.photoStyle || {}; if (+P0.tidyMm > 0) return Math.min(PH_MAX_MM, Math.max(4, +P0.tidyMm)); const z = +P0.size > 0 ? +P0.size : 18; return PH_STEP_MM[z] || Math.min(PH_MAX_MM, Math.max(4, z / 1.1)); };
  // beta 6.7: an existing Globe or Bayantel pole (the app's gtbt; an older job: its type GT or BT): a circle filled blue (GT_DISC, a block of one solid fill)
  const gtFill = (p) => p.el === 'Pole' && !(p.status === 'Proposed' || p.status === 'New') && (p.gtbt != null ? !!p.gtbt : ['GT', 'BT'].includes(String(p.mat || '').toUpperCase()));
  const GT_DISC = 'G-ESAA EXISTING GT POLE', GT_DISC_ICON = { w: 2, h: 2, f: [{ c: '#0000FF', l: [[...Array(48)].flatMap((_, i) => { const a = i * Math.PI / 24; return [1 + Math.cos(a), 1 + Math.sin(a)]; })] }] };
  // a guy: its code, the template block it is drawn from, its layer, how it stands (head: in line with the cable; side: against the pull)
  const GUYS = [
    { re: /pole.?to.?pole|p2p/i, code: 'P2P', b: 'proposed pole to pole guy', layer: 'PROPOSED P2P GUY', head: false, len: 22 },
    { re: /sidewalk\s*head|swh/i, code: 'SWH', b: 'SWH', layer: 'PROPOSED SWH GUY', head: true, sc: 1.749630906627053 },
    { re: /sidewalk|\bsw\b/i, code: 'SW', b: 'SW', layer: 'PROPOSED SW GUY', head: false, sc: 1.749630906627053 },
    { re: /down/i, code: 'DG', b: 'HG', layer: 'PROPOSED HEAD GUY', head: true, sc: 1.749630906627053 },
    { re: /head/i, code: 'HG', b: 'HG', layer: 'PROPOSED HEAD GUY', head: true, sc: 1.749630906627053 },
    { re: /side|guy/i, code: 'SG', b: 'SG', layer: 'PROPOSED SIDE GUY', head: false, sc: 1.749630906627053 },
  ];
  const guysOf = (s) => String(s || '').split(/\s*\+\s*/).filter(Boolean).map((x) => GUYS.find((g) => g.re.test(x))).filter(Boolean);
  /** A copy of a template block without its texts (the guy symbols carry a fixed "SG 6M"; the app writes its own, readable). */
  function copyBlock(d, S, src, name, keep) {
    if (S.blocks.has(name)) return true;
    const b = S.blocks.get(src); if (!b) return false;
    const T = d.sec('TABLES').recs, B = d.sec('BLOCKS').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD');
    const brH = d.newHandle(), map = new Map(), ents = b.ents.filter(keep);
    ents.forEach((e) => map.set(get(e, 5), d.newHandle()));
    const brec = [[0, 'BLOCK_RECORD'], [5, brH], [330, get(tb, 5)], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbBlockTableRecord'], [2, name], [340, '0'], [70, I(0)], [280, I(1)], [281, I(0)]];
    const last = T.reduce((k, r, i) => (typ(r) === 'BLOCK_RECORD' ? i : k), -1); T.splice(last + 1, 0, brec);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    const copy = (e) => {
      let r = stripGroups(e).filter(([c]) => c < 1000);
      if (typ(r) === 'HATCH') { // no links back to the source block's boundary objects
        const o = []; for (let i = 0; i < r.length; i++) { const [c, v] = r[i]; if (c === 97) { const n = parseInt(v, 10) || 0; o.push([97, I(0)]); i += n; continue; } if (c === 71 && i > 0 && r.slice(0, i).some((p) => p[0] === 100 && p[1] === 'AcDbHatch')) { o.push([71, I(0)]); continue; } o.push([c, v]); } r = o;
      }
      let ownerSet = false;
      return r.map(([c, v]) => { if (c === 5) return [5, map.get(v) || d.newHandle()]; if (c === 330 && !ownerSet) { ownerSet = true; return [330, brH]; } return [c, v]; });
    };
    const bb = get(b.begin, 10, '0.0'), bb2 = get(b.begin, 20, '0.0');
    const out = [[[0, 'BLOCK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockBegin'], [2, name], [70, I(0)], [10, bb], [20, bb2], [30, '0.0'], [3, name], [1, '']], ...ents.map(copy),
      [[0, 'ENDBLK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockEnd']]];
    const pos = B.indexOf(b.end); B.splice(pos >= 0 ? pos + 1 : B.length, 0, ...out);
    d.index(); Object.assign(S, structure(d));
    return true;
  }
  /** beta 6.7: a template block in the existing colour: a copy of it with every entity blue (an existing arm, drawn as the new one) */
  function blueBlock(d, S, src) {
    const name = `${src} EXISTING`; if (S.blocks.has(name)) return name; if (!copyBlock(d, S, src, name, () => true)) return null;
    for (const e of (S.blocks.get(name) || { ents: [] }).ents) { for (let i = e.length - 1; i > 0; i--) if (e[i][0] === 420) e.splice(i, 1);
      const k = e.findIndex(([c], i) => i > 0 && c === 62); if (k > 0) e[k][1] = I(5); else { const l8 = e.findIndex(([c], i) => i > 0 && c === 8); e.splice(l8 > 0 ? l8 + 1 : e.length, 0, [62, I(5)]); } }
    return name;
  }
  /** v2.41: a new block made of the given entities (polylines [[x, y]…, closed] and texts), drawn in BYBLOCK colour on layer 0 so the
      insert's layer and colour show (the ODC cabinet). */
  function defineBlock(d, S, name, polys, texts, solids) {
    if (S.blocks.has(name)) return true;
    const T = d.sec('TABLES').recs, B = d.sec('BLOCKS').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD');
    if (!tb) return false;
    const brH = d.newHandle(), head = (t, c) => [[0, t], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [62, I(c == null ? 0 : c)]]; // (v2.42.1: c, an entity's own colour; else by block)
    const brec = [[0, 'BLOCK_RECORD'], [5, brH], [330, get(tb, 5)], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbBlockTableRecord'], [2, name], [340, '0'], [70, I(0)], [280, I(1)], [281, I(0)]];
    const last = T.reduce((k, r, i) => (typ(r) === 'BLOCK_RECORD' ? i : k), -1); T.splice(last + 1, 0, brec);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
    const ents = [];
    (solids || []).forEach(({ pts: q, c }) => { const r = head('SOLID', c); r.push([100, 'AcDbTrace']); [[10, 20, 0], [11, 21, 1], [12, 22, 3], [13, 23, 2]].forEach(([gx, gy, k]) => r.push([gx, F(q[k][0])], [gy, F(q[k][1])], [gx + 20, '0.0'])); ents.push(r); }); // v2.42.2: filled (a quad: its corners in turn), first so the lines and text sit on top
    polys.forEach(({ pts, closed, w, c }) => { const r = head('LWPOLYLINE', c); r.push([100, 'AcDbPolyline'], [90, I(pts.length)], [70, I(closed ? 1 : 0)], [43, F(w || 0)]); pts.forEach(([x, y]) => r.push([10, F(x)], [20, F(y)])); ents.push(r); });
    (texts || []).forEach(({ x, y, h, s: str, rot, obl, style, c }) => { const r = head('TEXT', c); r.push([100, 'AcDbText'], [10, F(x)], [20, F(y)], [30, '0.0'], [40, F(h)], [1, str], [50, F(rot || 0)], [51, F(obl || 0)], [7, d.look && d.look.style ? lookFor(d, style) : style && S.styles.has(style) ? style : 'Standard'], [72, I(1)], [11, F(x)], [21, F(y)], [31, '0.0'], [100, 'AcDbText'], [73, I(2)]); ents.push(r); });
    B.push([[0, 'BLOCK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockBegin'], [2, name], [70, I(0)], [10, '0.0'], [20, '0.0'], [30, '0.0'], [3, name], [1, '']], ...ents,
      [[0, 'ENDBLK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockEnd']]);
    d.index(); Object.assign(S, structure(d));
    return true;
  }
  /** v2.41: the ODC cabinet as on the photo marker (plinth, body with two doors and their handles, cap), in an isometric view: 1 unit
      high, its front (doors) on the right face. Centred on its picture. */
  function odcIso() {
    const c30 = Math.cos(Math.PI / 6), s30 = 0.5, H = 1, W = 0.55, Dp = 0.36, cap = 0.06, pl = 0.08, e1 = 0.03, e2 = 0.025;
    const P = (x, y, z) => [(x - y) * c30, (x + y) * s30 + z]; // x: along the front (right and up), y: the depth (left and up), z: up
    const polys = [], box = (x0, x1, y0, y1, z0, z1, top) => {
      polys.push({ pts: [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], closed: true }); // the front (y = y0)
      polys.push({ pts: [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], closed: true }); // the side (x = x0)
      if (top) polys.push({ pts: [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], closed: true });
    };
    box(-e1, W + e1, -e1, Dp + e1, 0, pl, false); // plinth
    box(0, W, 0, Dp, pl, H - cap, false); // body
    box(-e2, W + e2, -e2, Dp + e2, H - cap, H, true); // cap
    polys.push({ pts: [P(0, 0, 0.7), P(W, 0, 0.7)] }); // the top panel over the doors
    polys.push({ pts: [P(W / 2, 0, pl), P(W / 2, 0, 0.7)] }); // two doors
    [W / 2 - 0.05, W / 2 + 0.05].forEach((x) => polys.push({ pts: [P(x, 0, 0.42), P(x, 0, 0.55)], w: 0.012 })); // their handles
    polys.push({ pts: [P(0.06, 0, 0.74), P(W - 0.06, 0, 0.74), P(W - 0.06, 0, 0.88), P(0.06, 0, 0.88)], closed: true }); // the label plate
    const all = polys.flatMap((q) => q.pts), cx = (Math.min(...all.map((q) => q[0])) + Math.max(...all.map((q) => q[0]))) / 2, cy = (Math.min(...all.map((q) => q[1])) + Math.max(...all.map((q) => q[1]))) / 2;
    polys.forEach((q) => { q.pts = q.pts.map(([x, y]) => [x - cx, y - cy]); });
    const t = P(W / 2, 0, 0.81); // ODC on the plate, in the plane of the front (turned 30°, slanted 30°)
    return { polys, texts: [{ x: t[0] - cx, y: t[1] - cy, h: 0.1, s: 'ODC', rot: 30, obl: 30, style: 'arial' }], w: Math.max(...all.map((q) => q[0])) - Math.min(...all.map((q) => q[0])), h: Math.max(...all.map((q) => q[1])) - Math.min(...all.map((q) => q[1])) };
  }
  /** v2.42.2: the telco arm seen from above (design H1, approved): the mounting plate on the pole with its two bolts, the steel channel
      filled white with TELCO in bold red on it, the suspension clamp across it where the cable passes (about three quarters along,
      as on the field photo), the channel going on a little past it to its end. Metres at scale 1 from the pole's face (x = 0); the
      clamp at x = 2.7. flip: TELCO turned round (for an arm pointing left or down, so it reads the right way up). */
  function telcoArmTop(flip, bold) {
    const G = 8, W = 255, END = 3.7; // grey lines (seen on black and on white), white fill (stays white when printed)
    const polys = [], rect = (x0, y0, x1, y1, c) => polys.push({ pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], closed: true, c });
    const solids = [{ pts: [[0.12, -0.5], [END, -0.5], [END, 0.5], [0.12, 0.5]], c: W }]; // the channel, filled white
    rect(0.12, -0.5, END, 0.5); polys.push({ pts: [[0.12, 0.38], [END, 0.38]], c: G }); polys.push({ pts: [[0.12, -0.38], [END, -0.38]], c: G }); // its outline and lips
    polys.push({ pts: [[END - 0.1, -0.5], [END - 0.1, 0.5]], c: G }); // the end cap
    rect(-0.12, -0.78, 0.12, 0.78); [0.6, -0.6].forEach((y) => polys.push({ pts: [[-0.06, y - 0.06], [0.06, y - 0.06], [0.06, y + 0.06], [-0.06, y + 0.06]], closed: true })); // the plate, its bolts
    rect(2.48, -0.66, 2.92, 0.66, G); polys.push({ pts: [[2.62, 0], [2.78, 0]], c: 1 }); polys.push({ pts: [[2.7, -0.08], [2.7, 0.08]], c: 1 }); // the clamp, its bolt (red: the cable)
    const texts = [{ x: 1.3, y: 0, h: 0.44, s: 'TELCO', rot: flip ? 180 : 0, style: bold || 'arial', c: 1 }]; // bold Arial TELCO is about 4.85 × its height long: 0.44 sits between the pole bracket (0.12) and the clamp (2.48)
    return { polys, texts, solids, clampX: 2.7, end: END };
  }
  /** v2.35.6: the nearest AutoCAD colour index of an RGB colour (the hatches also carry the colour itself, group 420). */
  const ACI = [[1, 255, 0, 0], [2, 255, 255, 0], [3, 0, 255, 0], [4, 0, 255, 255], [5, 0, 0, 255], [6, 255, 0, 255], [8, 128, 128, 128], [9, 192, 192, 192],
    [32, 204, 102, 0], [34, 153, 76, 0], [36, 127, 63, 0], [94, 0, 153, 0], [96, 0, 127, 0], [140, 0, 191, 255], [150, 0, 127, 255], [151, 127, 191, 255],
    [212, 204, 0, 204], [214, 153, 0, 153], [254, 212, 212, 212]];
  function aciOf(rgb) {
    const r = rgb >> 16, g = (rgb >> 8) & 255, b = rgb & 255;
    if (Math.max(r, g, b) < 60) return 7; // black: AutoCAD's black / white
    let best = 7, bd = Infinity; for (const [c, R, G, B] of ACI) { const dd = (r - R) ** 2 + (g - G) ** 2 + (b - B) ** 2; if (dd < bd) { bd = dd; best = c; } }
    return best;
  }
  /** v2.35.6: new blocks made of solid fills (the landmark icons). list: [{ name, icon: { w, h, f: [{ c: '#RRGGBB', l: [[x, y, …], …] }] } }],
      icon units with y down; each block is drawn 1 unit wide, centred on its base point. Each fill is one HATCH: its first loop the
      outline, the next ones its holes (filled odd-even). */
  function fillBlocks(d, S, list) {
    const T = d.sec('TABLES').recs, B = d.sec('BLOCKS').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD');
    if (!tb) return 0; let n = 0;
    for (const { name, icon } of list) {
      if (S.blocks.has(name) || !icon || !Array.isArray(icon.f)) continue;
      const brH = d.newHandle(), k = 1 / Math.max(icon.w || 1, icon.h || 1), cx = (icon.w || 0) / 2, cy = (icon.h || 0) / 2;
      const brec = [[0, 'BLOCK_RECORD'], [5, brH], [330, get(tb, 5)], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbBlockTableRecord'], [2, name], [340, '0'], [70, I(0)], [280, I(1)], [281, I(0)]];
      const last = T.reduce((q, r, i) => (typ(r) === 'BLOCK_RECORD' ? i : q), -1); T.splice(last + 1, 0, brec);
      setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1));
      const ents = icon.f.filter((f) => f.l && f.l.length && f.l[0].length >= 6).map((f) => {
        const rgb = parseInt(String(f.c || '#000000').slice(1), 16) || 0;
        const r = [[0, 'HATCH'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [62, I(aciOf(rgb))], [420, I(rgb)], [100, 'AcDbHatch'],
          [10, '0.0'], [20, '0.0'], [30, '0.0'], [210, '0.0'], [220, '0.0'], [230, '1.0'], [2, 'SOLID'], [70, I(1)], [71, I(0)], [91, I(f.l.length)]];
        f.l.forEach((L, j) => {
          const m = Math.floor(L.length / 2); r.push([92, I(j ? 6 : 7)], [72, I(0)], [73, I(1)], [93, I(m)]);
          for (let i = 0; i < m; i++) r.push([10, F((L[2 * i] - cx) * k)], [20, F((cy - L[2 * i + 1]) * k)]);
          r.push([97, I(0)]);
        });
        r.push([75, I(0)], [76, I(1)], [47, '0.001'], [98, I(1)], [10, '0.0'], [20, '0.0']);
        return r;
      });
      B.push([[0, 'BLOCK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockBegin'], [2, name], [70, I(0)], [10, '0.0'], [20, '0.0'], [30, '0.0'], [3, name], [1, '']],
        ...ents, [[0, 'ENDBLK'], [5, d.newHandle()], [330, brH], [100, 'AcDbEntity'], [8, '0'], [100, 'AcDbBlockEnd']]);
      n++;
    }
    if (n) { d.index(); Object.assign(S, structure(d)); }
    return n;
  }
  /** Ends of a block's drawn lines along its x axis: [the leftmost vertex, the rightmost vertex]. */
  function lineEnds(S, name) {
    const b = S.blocks.get(name); if (!b) return null; let lo = null, hi = null;
    const see = (x, y) => { if (!Number.isFinite(x) || !Number.isFinite(y)) return; if (!lo || x < lo[0]) lo = [x, y]; if (!hi || x > hi[0]) hi = [x, y]; };
    for (const e of b.ents) { const t = typ(e); if (t === 'LINE') { see(num(e, 10), num(e, 20)); see(num(e, 11), num(e, 21)); } else if (t === 'LWPOLYLINE') { const X = all(e, 10).map(Number), Y = all(e, 20).map(Number); X.forEach((x, i) => see(x, Y[i])); } }
    return lo && hi ? [lo, hi] : null;
  }
  /** The highest vertex of a block's lines (the pole end of an arm drawn upright). */
  function topVertex(S, name) {
    const b = S.blocks.get(name); if (!b) return null; let top = null;
    for (const e of b.ents) { const t = typ(e); const pts = t === 'LINE' ? [[num(e, 10), num(e, 20)], [num(e, 11), num(e, 21)]] : t === 'LWPOLYLINE' ? all(e, 10).map((x, i) => [Number(x), Number(all(e, 20)[i])]) : []; pts.forEach((q) => { if (!top || q[1] > top[1]) top = q; }); }
    return top;
  }
  /** Chains of spans with the same cable (ids in order), like the app's route runs. */
  function chainsOf(spans) {
    const adj = new Map(), used = new Array(spans.length).fill(false), K = (v) => String(v), kind = (s) => `${s.cable || ''}|${s.existing ? 1 : 0}`; // a run: one cable type, new or existing
    spans.forEach((s, i) => { [s.ia, s.ib].forEach((id) => (adj.get(K(id)) || adj.set(K(id), []).get(K(id))).push(i)); });
    const ends = (id) => { const a = adj.get(id); return a.length !== 2 || kind(spans[a[0]]) !== kind(spans[a[1]]); };
    const walk = (start, first) => {
      const ids = [start]; let cur = start, e = first;
      for (;;) {
        used[e] = true; const s = spans[e], nx = K(s.ia) === cur ? K(s.ib) : K(s.ia); ids.push(nx); cur = nx;
        if (cur === start || adj.get(cur).length !== 2) break;
        const ne = adj.get(cur).find((k) => !used[k] && kind(spans[k]) === kind(s)); if (ne == null) break; e = ne;
      }
      return { ids, cable: spans[first].cable || '', existing: !!spans[first].existing };
    };
    const out = [];
    [...adj.keys()].filter(ends).forEach((id) => adj.get(id).forEach((e) => { if (!used[e]) out.push(walk(id, e)); }));
    spans.forEach((s, e) => { if (!used[e]) out.push(walk(K(s.ia), e)); });
    return out;
  }

  /** v2.41: the order the plan numbers its marked points in (ids as strings): along each cable run from the homing (runs that
      reach a site or an ODF first), then the rest. The Drawing screen shows the same numbers as the DXF. */
  function markOrder(pts, spans, marks) {
    const byId = new Map(pts.map((p) => [String(p.id), p])), set = new Set((marks || []).map(String)), out = [], seen = new Set();
    const take = (p) => { if (p && !p.onPole && set.has(String(p.id)) && !seen.has(p)) { seen.add(p); out.push(String(p.id)); } };
    const home = (ch) => (ch.ids.some((id) => { const q = byId.get(String(id)) || {}; return q.el === 'Site' || q.el === 'ODF'; }) ? 1 : 0);
    const startOf = (ch) => { const a = byId.get(String(ch.ids[0])), b = byId.get(String(ch.ids[ch.ids.length - 1])); return (b && b.el !== 'Pole' && !(a && a.el !== 'Pole')) ? ch.ids.slice().reverse() : ch.ids; };
    chainsOf(spans).sort((x, y) => home(y) - home(x)).forEach((ch) => startOf(ch).forEach((id) => take(byId.get(String(id)))));
    pts.forEach(take);
    return out;
  }
  /** v2.37: the PROJECT AREA circle of the vicinity map (E, N, radius) for points [[E, N], ...] and the map size (m): the app darkens
      the picture outside it, the drawing draws it. */
  function vicCircle(xy, size, zoom) {
    const vk = size / 1500, xs = xy.map((q) => q[0]), ys = xy.map((q) => q[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.max((zoom ? 330 : 70) * vk, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 45 * vk)]; // (beta 4.1, zoom: never under 22 % of the map, so a single pole's circle still reads)
  }
  /** v2.38: the places of a project, each drawn on its own vicinity map and key map: a point more than `gap` metres (1 km) from
      every other point starts a new place; a span joins its two ends. pts: [{ id, E, N }], spans: [{ ia, ib }]. Returns
      [{ idx: [indexes into pts], box: [x0, y0, x1, y1] }], in the order of their first point. */
  const LOC_GAP = 1000, VIC_MARGIN = 500, VIC_ZOOM_MIN = 300;
  function locations(pts, spans, gap) {
    const G = gap || LOC_GAP, par = pts.map((_, i) => i);
    const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[Math.max(a, b)] = Math.min(a, b); };
    const g = new Map(), K = (x, y) => `${x},${y}`; // gap-sized cells: only neighbouring cells are compared
    pts.forEach((p, i) => { const k = K(Math.floor(p.E / G), Math.floor(p.N / G)); (g.get(k) || g.set(k, []).get(k)).push(i); });
    pts.forEach((p, i) => { const gx = Math.floor(p.E / G), gy = Math.floor(p.N / G); for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) for (const j of g.get(K(x, y)) || []) if (j > i && Math.hypot(pts[j].E - p.E, pts[j].N - p.N) <= G) join(i, j); });
    const at = new Map(pts.map((p, i) => [String(p.id), i]));
    (spans || []).forEach((s) => { const a = at.get(String(s.ia)), b = at.get(String(s.ib)); if (a != null && b != null) join(a, b); });
    const groups = new Map(); pts.forEach((p, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(i); });
    return [...groups.values()].sort((a, b) => a[0] - b[0]).map((idx) => { const xs = idx.map((i) => pts[i].E), ys = idx.map((i) => pts[i].N); return { idx, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  }
  /** v2.38: the vicinity map of a place: its points with a 500 m margin round them, at least 1.5 km across: [E, N, size].
      beta 3.4: and big enough for the PROJECT AREA circle and its label to fit inside the map's box. The circle's radius is half the
      points' diagonal + 45 m (per 1.5 km of map), the label sits about 40 m above it: with 25 m to spare, the half-size must be at least
      half the diagonal + 110 m per 1.5 km, i.e. the size at least 1.172 × the diagonal (1.18 here). A long route is zoomed out to fit;
      a short one keeps its 1.5 km. */
  function vicArea(box, zoom) {
    const w = box[2] - box[0], h = box[3] - box[1], dg = Math.hypot(w, h), wide = Math.max(1500, Math.max(w, h) + 2 * VIC_MARGIN, 1.18 * dg);
    // beta 4.1 (zoom): the circle's radius is half the diagonal + 3 % of the map's size, so a map 2.27 × the diagonal gives a circle half as wide as the map
    return [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2, zoom ? Math.min(wide, Math.max(VIC_ZOOM_MIN, 2.27 * dg)) : wide];
  }
  /** v2.38: the parts of a line inside keep(x, y) (the plan's sheets and a margin), tested every `step` metres; a vertex is added
      only where the line goes in or out. */
  function keepPieces(line, keep, step) {
    const out = []; let cur = null;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1], b = line[k], n = Math.max(1, Math.ceil(dist2(a, b) / step)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (let s = 0; s < n; s++) {
        const m = at((s + 0.5) / n);
        if (keep(m[0], m[1])) { if (!cur) { cur = [at(s / n)]; out.push(cur); } if (s === n - 1) cur.push(b); }
        else if (cur) { cur.push(at(s / n)); cur = null; }
      }
    }
    return out.filter((l) => l.length > 1);
  }
  /** v2.39: a pole's clamp label: its clamp types (the app's, picked from the route when the record left them blank) and its clamp
      size, e.g. "DEG+GCA 8-9" (v2.38 and before wrote CA for every pole: CA is only one of the types). */
  const clampText = (p) => [p.clampType, p.clamp].filter(Boolean).join(' ');
  /* ---------------- (beta 7.11, Drawing tools) the plan's elements as records: their outline, moved, turned, sized ---------------- */
  /** (beta 7.11, Drawing tools) an MTEXT's text as it reads (its formatting codes out, \P a new line, %%d a degree sign) */
  const mtPlain = (s) => String(s).replace(/\\\\|\\[LlOoKk]/g, (m) => (m[1] === '\\' ? m : '')).replace(/\\P/g, '\n').replace(/\\[A-Za-z][^;\\{}]*;/g, '').replace(/[{}]/g, '').replace(/%%[dD]/g, '°'); // ((beta 7.14, Text format) an underline's \L … \l, an overline's, a strike's: not letters)
  /** (beta 7.11, Drawing tools) the outline of a model record as drawn, [[x, y], …]: a text's four corners (its alignment, its width in Arial), an INSERT its
      block's box (arcs too) as inserted, an IMAGE its frame, a circle 8 points round it; nothing for an attribute that is hidden, an empty text or an end of block. */
  function recOutline(S, r, wOf) { // ((beta 7.26, grid and reference items) wOf(line, h, r): a text's width as the Drawing draws it (none: Arial's, as before))
    const t = typ(r), out = [], P = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) out.push([x, y]); };
    const frame = (x, y, a, x0, y0, w, h) => { const c = Math.cos(a), s = Math.sin(a); for (const [u, v] of [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]]) P(x + u * c - v * s, y + u * s + v * c); };
    if (t === 'TEXT' || t === 'ATTRIB') {
      if (t === 'ATTRIB' && (parseInt(get(r, 70, '0'), 10) & 1)) return out;
      const s = String(get(r, 1, '')); if (!s.trim()) return out;
      const h = num(r, 40, 0), w = (wOf ? wOf(s.replace(/%%[uUoOkK]/g, ''), h, r) : arialW(s.replace(/%%[uUoOkK]/g, ''), h)) * (num(r, 41, 1) || 1), /* ((beta 7.14, Text format) %%u, an underline's switch: not a letter) */ ha = parseInt(get(r, 72, '0'), 10) || 0, va = parseInt(get(r, t === 'ATTRIB' ? 74 : 73, '0'), 10) || 0, al = ha || va;
      frame(num(r, al ? 11 : 10, 0), num(r, al ? 21 : 20, 0), num(r, 50, 0) * Math.PI / 180, ha === 1 || ha === 4 ? -w / 2 : ha === 2 ? -w : 0, va === 2 || ha === 4 ? -h / 2 : va === 3 ? -h : 0, w, h);
    } else if (t === 'MTEXT') {
      const h = num(r, 40, 0), L = mtPlain(all(r, 3).join('') + (get(r, 1) || '')).split('\n'), w = Math.max(0, ...L.map((x) => (wOf ? wOf(x, h, r) : arialW(x, h)))), H = h + (L.length - 1) * h * 5 / 3 * (num(r, 44, 1) || 1);
      const at = parseInt(get(r, 71, '1'), 10) || 1, cl = (at - 1) % 3, rw = Math.floor((at - 1) / 3), k = r.findIndex((q) => q[0] === 11), a = k > 0 ? Math.atan2(num(r, 21, 0), num(r, 11, 1)) : num(r, 50, 0) * Math.PI / 180;
      if (w > 0) frame(num(r, 10, 0), num(r, 20, 0), a, cl === 0 ? 0 : cl === 1 ? -w / 2 : -w, rw === 0 ? -H : rw === 1 ? -H / 2 : 0, w, H);
    } else if (t === 'INSERT') {
      const blk = S.blocks.get(get(r, 2)), bb = blk ? blockBoxA(S, get(r, 2), 0) || blockFillBox(blk) : null, ix = num(r, 10, 0), iy = num(r, 20, 0);
      if (!bb) P(ix, iy);
      else { const bx = num(blk.begin, 10, 0), by = num(blk.begin, 20, 0), sx = num(r, 41, 1), sy = num(r, 42, 1), a = num(r, 50, 0) * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
        for (const [u, v] of [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]]) { const X = (u - bx) * sx, Y = (v - by) * sy; P(ix + X * c - Y * sn, iy + X * sn + Y * c); } }
    } else if (t === 'LWPOLYLINE') { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number); X.forEach((x, i) => P(x, Y[i])); }
    else if (t === 'CIRCLE') { const x = num(r, 10, 0), y = num(r, 20, 0), q = num(r, 40, 0); for (let k = 0; k < 8; k++) P(x + q * Math.cos(k * Math.PI / 4), y + q * Math.sin(k * Math.PI / 4)); }
    else if (t === 'SOLID') { for (const c of [10, 11, 12, 13]) P(num(r, c, NaN), num(r, c + 10, NaN)); }
    else if (t === 'IMAGE') { const x = num(r, 10, 0), y = num(r, 20, 0), ux = num(r, 11, 0) * num(r, 13, 0), uy = num(r, 21, 0) * num(r, 13, 0), vx = num(r, 12, 0) * num(r, 23, 0), vy = num(r, 22, 0) * num(r, 23, 0); P(x, y); P(x + ux, y + uy); P(x + ux + vx, y + uy + vy); P(x + vx, y + vy); }
    return out;
  }
  /** (beta 7.11, Drawing tools) the box of a block drawn only in fills (a landmark's icon, the blue disc of an existing GT pole): its hatches' and solids' points */
  function blockFillBox(b) {
    const xs = [], ys = [];
    for (const e of b.ents) { const t = typ(e); if (t !== 'HATCH' && t !== 'SOLID') continue; const X = [...all(e, 10), ...(t === 'SOLID' ? [...all(e, 11), ...all(e, 12), ...all(e, 13)] : [])].map(Number), Y = [...all(e, 20), ...(t === 'SOLID' ? [...all(e, 21), ...all(e, 22), ...all(e, 23)] : [])].map(Number); X.forEach((x, i) => { if (Number.isFinite(x) && Number.isFinite(Y[i])) { xs.push(x); ys.push(Y[i]); } }); }
    return xs.length ? [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] : null;
  }
  /** (beta 7.11, Drawing tools) points as one box in the frame turned a degrees: { cx, cy, w, h, a } (null: none) */
  const ptsBox = (P, a) => {
    if (!P.length) return null; const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of P) { const u = x * c + y * s, v = -x * s + y * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const mu = (x0 + x1) / 2, mv = (y0 + y1) / 2; return { cx: mu * c - mv * s, cy: mu * s + mv * c, w: x1 - x0, h: y1 - y0, a };
  };
  /** (beta 7.11, Drawing tools) moves a model record in place: each point x to c + t + R(a)·(s·(x − c)), its directions turned, its sizes times s and its
      text's height times hs (none: s); a text, block or picture turned a degrees more. */
  function xformRec(r, X) {
    const c = X.c || [0, 0], t = X.t || [0, 0], s = X.s == null ? 1 : X.s, hs = X.hs == null ? s : X.hs, a = X.a || 0, A = a * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), ty = typ(r);
    const pt = (x, y) => { const dx = (x - c[0]) * s, dy = (y - c[1]) * s; return [c[0] + t[0] + dx * ca - dy * sa, c[1] + t[1] + dx * sa + dy * ca]; };
    const pairsAt = (cx, f) => { for (let i = 1; i + 1 < r.length; i++) if (r[i][0] === cx && r[i + 1][0] === cx + 10) f(i); };
    const movePt = (cx) => pairsAt(cx, (i) => { const q = pt(+r[i][1], +r[i + 1][1]); r[i][1] = F(q[0]); r[i + 1][1] = F(q[1]); });
    const turnVec = (cx, k, fmt) => pairsAt(cx, (i) => { const x = +r[i][1], y = +r[i + 1][1]; r[i][1] = fmt((x * ca - y * sa) * k); r[i + 1][1] = fmt((x * sa + y * ca) * k); });
    const times = (code, k) => { if (k === 1) return; for (let i = 1; i < r.length; i++) if (r[i][0] === code) r[i][1] = F(+r[i][1] * k); };
    const turn = (at) => { if (!a) return; const k = r.findIndex((q, i) => i > 0 && q[0] === 50); if (k > 0) r[k][1] = F(+r[k][1] + a); else r.splice(at(), 0, [50, F(a)]); }; // (none yet: where the builder writes it)
    const idx = (code, d0) => { const k = r.findIndex((q, i) => i > 0 && q[0] === code); return k > 0 ? k : d0; };
    if (ty === 'TEXT' || ty === 'ATTRIB') { movePt(10); movePt(11); times(40, hs); turn(() => idx(51, idx(7, r.length))); }
    else if (ty === 'MTEXT') {
      movePt(10); times(40, hs); times(41, s);
      if (a) { if (r.some((q, i) => i > 0 && q[0] === 11)) turnVec(11, 1, F); else { const k = r.findIndex((q, i) => i > 0 && q[0] === 72); r.splice(k > 0 ? k + 1 : r.length, 0, [11, F(ca)], [21, F(sa)], [31, '0.0']); } }
    } else if (ty === 'INSERT') { movePt(10); times(41, s); times(42, s); times(43, s); turn(() => idx(43, r.length - 1) + 1); }
    else if (ty === 'LWPOLYLINE') { movePt(10); times(43, s); }
    else if (ty === 'CIRCLE') { movePt(10); times(40, s); }
    else if (ty === 'SOLID') { for (const cx of [10, 11, 12, 13]) movePt(cx); }
    else if (ty === 'IMAGE') { movePt(10); const P12 = (v) => String((+v).toPrecision(12)); turnVec(11, s, P12); turnVec(12, s, P12); }
    return r;
  }
  /* ---------------- (beta 7.12, Drawing edit) an item's texts as lines, written again with the user's words ---------------- */
  const SPC_READ = { d: '°', c: 'Ø', p: '±', '%': '%' };
  /** (beta 7.12, Drawing edit) a TEXT's or an attribute's words as they read (%%d a degree sign, %%c Ø, %%p ±; the underline and overline switches out) */
  const txRead = (s) => String(s).replace(/%%([dDcCpP%])/g, (m, c) => SPC_READ[c.toLowerCase()]).replace(/%%[uUoOkK]/g, '');
  /** (beta 7.12, Drawing edit) a line of the user's as AutoCAD writes it in a TEXT or an attribute (°, Ø, ± as %%d, %%c, %%p, as the plan writes its own) */
  const txWrite = (s) => String(s).replace(/°/g, '%%d').replace(/Ø/g, '%%c').replace(/±/g, '%%p');
  /** (beta 7.12, Drawing edit) an MTEXT's text as tokens in order: { k: 'c' (a formatting code or a brace), 'n' (a new line, \P), 't' (one letter: s as
      written, v as it reads) }, so that its words can be changed with its codes kept round them */
  function mtTokens(raw) {
    const out = [], n = raw.length; let i = 0;
    while (i < n) {
      const ch = raw[i], nx = raw[i + 1];
      if (ch === '\\' && nx !== undefined) {
        if (nx === 'P' || nx === 'N') { out.push({ k: 'n', s: raw.slice(i, i + 2) }); i += 2; continue; }
        if (nx === '\\' || nx === '{' || nx === '}') { out.push({ k: 't', s: raw.slice(i, i + 2), v: nx }); i += 2; continue; }
        if (nx === '~') { out.push({ k: 't', s: '\\~', v: ' ' }); i += 2; continue; }
        if ('LlOoKk'.includes(nx)) { out.push({ k: 'c', s: raw.slice(i, i + 2) }); i += 2; continue; }
        if (nx === 'U' && raw[i + 2] === '+' && /^[0-9A-Fa-f]{4}$/.test(raw.slice(i + 3, i + 7))) { out.push({ k: 't', s: raw.slice(i, i + 7), v: String.fromCharCode(parseInt(raw.slice(i + 3, i + 7), 16)) }); i += 7; continue; }
        const j = raw.indexOf(';', i);
        if (nx === 'S' && j > i) { out.push({ k: 't', s: raw.slice(i, j + 1), v: raw.slice(i + 2, j).replace(/[\^#]/g, '/') }); i = j + 1; continue; } // (a stacked fraction: as it reads)
        if ('ACcFfHhQqTtWwp'.includes(nx) && j > i) { out.push({ k: 'c', s: raw.slice(i, j + 1) }); i = j + 1; continue; }
      }
      if (ch === '{' || ch === '}') { out.push({ k: 'c', s: ch }); i++; continue; }
      if (ch === '%' && nx === '%' && raw[i + 2] !== undefined) { const c3 = raw[i + 2].toLowerCase(); if (SPC_READ[c3]) { out.push({ k: 't', s: raw.slice(i, i + 3), v: SPC_READ[c3] }); i += 3; continue; } if ('uok'.includes(c3)) { out.push({ k: 'c', s: raw.slice(i, i + 3) }); i += 3; continue; } }
      if (ch === '^' && (nx === 'J' || nx === 'I')) { out.push(nx === 'J' ? { k: 'n', s: '^J' } : { k: 't', s: '^I', v: ' ' }); i += 2; continue; }
      out.push({ k: 't', s: ch, v: ch }); i++;
    }
    return out;
  }
  /** (beta 7.12, Drawing edit) an MTEXT's lines as they read */
  const mtLines = (raw) => { const L = ['']; for (const t of mtTokens(raw)) { if (t.k === 'n') L.push(''); else if (t.k === 't') L[L.length - 1] += t.v; } return L; };
  /** (beta 7.12, Drawing edit) a line of the user's as an MTEXT writes it (its backslashes and braces escaped; °, Ø, ± as %%d, %%c, %%p) */
  const mtWrite = (s) => txWrite(s).replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}');
  /** (beta 7.12, Drawing edit) an MTEXT's text with the lines L (as they read): line k's words where its first letter was (its codes kept round them; a line
      as it was when its words are the same); more lines than it has: after the last one's words, in its codes; fewer: the others' words left off
      (their codes kept, so its braces still match). null: L empty (no line left). */
  function mtSet(raw, L) {
    if (!L.length) return null;
    const rows = [[]]; for (const t of mtTokens(raw)) { if (t.k === 'n') rows.push([]); else rows[rows.length - 1].push(t); }
    const words = (row) => row.filter((t) => t.k === 't').map((t) => t.v).join(''), keep = Math.min(rows.length, L.length), more = L.slice(rows.length).map((x) => `\\P${mtWrite(x)}`).join('');
    const put = (row, s, add) => {
      const o2 = row.map((t) => t.s); if (words(row) === s && !add) return o2.join('');
      if (words(row) === s) { let k = -1; row.forEach((t, i) => { if (t.k === 't') k = i; }); if (k < 0) { k = o2.length - 1; while (k >= 0 && o2[k] === '}') k--; } o2.splice(k + 1, 0, add); return o2.join(''); } // (the same words: the new lines after its last letter)
      const k0 = row.findIndex((t) => t.k === 't'); let at = k0; if (k0 < 0) { at = o2.length; while (at > 0 && o2[at - 1] === '}') at--; }
      const o3 = []; row.forEach((t, i) => { if (i === at) o3.push(mtWrite(s) + add); if (t.k !== 't') o3.push(t.s); }); if (at >= row.length) o3.push(mtWrite(s) + add);
      return o3.join('');
    };
    const parts = []; for (let i = 0; i < keep; i++) parts.push(put(rows[i], String(L[i]), i === keep - 1 ? more : ''));
    return parts.join('\\P') + rows.slice(keep).map((row) => row.filter((t) => t.k === 'c').map((t) => t.s).join('')).join('');
  }
  /** (beta 7.12, Drawing edit) the layer of the user's own notes (job.notes) */
  const NOTE_LAYER = 'G-ESAA NOTES';
  /** (beta 7.12, Drawing edit) job.notes as given, each one checked: [{ id, kind: 'text' | 'photo', at: [E, N], rot (deg), lead: [E, N] | null; a text: lines, h (a
      factor of the pole details' height, 0.2–5), bold, italic, color (1–255 | null); a photo: photo { file, px, py }, size (its width, metres | null) }];
      one without a place, a photo without its file or size, a text without words, an id met before: left out */
  function notesOf(job) {
    const out = [], seen = new Set(), N = job && Array.isArray(job.notes) ? job.notes : [], xy = (v) => (Array.isArray(v) && v.length >= 2 && v[0] !== '' && v[1] !== '' && v[0] != null && v[1] != null && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) ? [+v[0], +v[1]] : null);
    for (const n of N) {
      if (!n || typeof n !== 'object' || n.id == null || String(n.id) === '' || seen.has(String(n.id))) continue;
      const at = xy(n.at); if (!at) continue;
      const kind = n.kind === 'photo' ? 'photo' : 'text', base = { id: String(n.id), kind, at, rot: n.rot != null && n.rot !== '' && Number.isFinite(+n.rot) ? +n.rot : 0, lead: xy(n.lead) };
      if (kind === 'photo') { const ph = n.photo; if (!ph || typeof ph !== 'object' || !ph.file || !(+ph.px > 0 && +ph.py > 0)) continue; out.push({ ...base, photo: { file: String(ph.file), px: +ph.px, py: +ph.py }, size: +n.size > 0 ? +n.size : null }); }
      else {
        const L = (Array.isArray(n.lines) ? n.lines : n.text != null ? String(n.text).split('\n') : []).map((x) => (x == null ? '' : String(x))); if (!L.some((x) => x.trim())) continue;
        const fm = {}; for (const k of ['align', 'wrap', 'spacing', 'font', 'underline']) if (n[k] != null && n[k] !== '') fm[k] = n[k]; // ((beta 7.14, Text format) its own format, checked with the styles' (DT))
        out.push({ ...base, lines: L, h: n.h != null && n.h !== '' && Number.isFinite(+n.h) && +n.h > 0 ? Math.max(0.2, Math.min(5, +n.h)) : 1, bold: n.bold === true, italic: n.italic === true, color: Number.isInteger(+n.color) && +n.color >= 1 && +n.color <= 255 ? +n.color : null, fmt: fm, ...(typeof n.hl === 'string' && /^#[0-9a-f]{6}$/i.test(n.hl) ? { hl: n.hl.toUpperCase() } : {}) }); // ((beta 7.30, text highlight) its fill behind it
      }
      seen.add(String(n.id));
    }
    return out;
  }
  /** (beta 7.12, Drawing edit) whether two boxes [cx, cy, w, h, deg] overlap (each turned its deg; their sides as the axes that may part them) */
  function boxesHit(A, B) {
    const ax = (b) => { const a = (+b[4] || 0) * Math.PI / 180; return [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]]; }, ext = (b, u) => { const [e1, e2] = ax(b); return Math.abs(e1[0] * u[0] + e1[1] * u[1]) * b[2] / 2 + Math.abs(e2[0] * u[0] + e2[1] * u[1]) * b[3] / 2; };
    for (const u of [...ax(A), ...ax(B)]) { const d = Math.abs((B[0] - A[0]) * u[0] + (B[1] - A[1]) * u[1]); if (d > ext(A, u) + ext(B, u) + 1e-9) return false; }
    return true;
  }
  /** (beta 7.11, Drawing tools) a block in an AutoCAD colour of the user's: a copy of it with every entity in that colour (so an INSERT's colour shows
      whatever its block's entities say), as the existing arm's blue copy (blueBlock); its name, or null */
  function tintBlock(d, S, src, aci) {
    const name = `${src} C${aci}`; if (S.blocks.has(name)) return name; if (!copyBlock(d, S, src, name, () => true)) return null;
    for (const e of (S.blocks.get(name) || { ents: [] }).ents) { for (let i = e.length - 1; i > 0; i--) if (e[i][0] === 420) e.splice(i, 1);
      const k = e.findIndex(([c], i) => i > 0 && c === 62); if (k > 0) e[k][1] = I(aci); else { const l8 = e.findIndex(([c], i) => i > 0 && c === 8); e.splice(l8 > 0 ? l8 + 1 : e.length, 0, [62, I(aci)]); } }
    return name;
  }
  /** (beta 7.11, Drawing tools) job.pins as given, each one checked: id → { at: [dE, dN] | null, rot: deg | null, tip: 0..1 | null } (a pin with none of them left out) */
  function pinsOf(job) {
    const out = new Map(), P = job && job.pins; if (!P || typeof P !== 'object') return out;
    for (const [id, v] of Object.entries(P)) {
      if (!v || typeof v !== 'object') continue;
      const at = Array.isArray(v.at) && v.at.length >= 2 && Number.isFinite(+v.at[0]) && Number.isFinite(+v.at[1]) ? [+v.at[0], +v.at[1]] : null;
      const rot = v.rot != null && v.rot !== '' && Number.isFinite(+v.rot) ? +v.rot : null, tip = v.tip != null && v.tip !== '' && Number.isFinite(+v.tip) ? Math.max(0, Math.min(1, +v.tip)) : null;
      const along = v.along != null && v.along !== '' && Number.isFinite(+v.along) ? +v.along : null; // ((beta 7.12, Drawing edit) a closure's or a loop's place on its cable)
      if (at || rot != null || tip != null || along != null) out.set(String(id), { at, rot, tip, ...(along != null ? { along } : {}) });
    }
    return out;
  }
  /** (beta 7.11, Drawing tools) one of beta 7.10's pin maps (phPin, numPin, lblPin, cabPin) with job.pins of its kind put in (pins win): the map given
      when there are none, so a job without them is read as before. f: a pin as that map has it (only pins with at). */
  function pinMerge(m, PINS, kind, f) {
    let out = null; for (const [id, v] of PINS) { if (!v.at || !id.startsWith(kind + ':')) continue; out = out || { ...(m && typeof m === 'object' ? m : {}) }; out[id.slice(kind.length + 1)] = f(v); }
    return out || m;
  }
  /** (beta 7.11, Drawing tools) where a point is drawn by hand: job.poleAt { [pointId]: [E, N] }, else pins['pole:<id>' | 'site:<id>'].at from its
      surveyed place (a tower's pin moves its model only: not here); pointId → [E, N] */
  function handAtOf(job, PINS) {
    const out = new Map(), PA = job && job.poleAt && typeof job.poleAt === 'object' ? job.poleAt : {};
    for (const p of (job && job.pts) || []) {
      const id = String(p.id), v = PA[id];
      if (Array.isArray(v) && v.length >= 2 && Number.isFinite(+v[0]) && Number.isFinite(+v[1])) { out.set(id, [+v[0], +v[1]]); continue; }
      const pn = PINS.get(`pole:${id}`) || (p.el === 'Site' && !/olt/i.test(p.siteKind || '') ? null : PINS.get(`site:${id}`));
      if (pn && pn.at && Number.isFinite(+p.E) && Number.isFinite(+p.N)) out.set(id, [+p.E + pn.at[0], +p.N + pn.at[1]]);
    }
    return out;
  }
  /* ---------------- (stage 11, riser detail) the riser detail of a riser pole ----------------
     The owner (27 Nov): "a detailed drawing of Riser pole (not CEF) using an existing pole but the Uguard, concrete encase+conduit are all proposed(Red).
     this is usually going to site, HH/MH/SB. this may be a detailed isometric view being added on the plan as attachent (more like photo that is to be put
     to the plan or another page specific to this one as part of asplan if drawn in asplan." Decided: the user chooses per riser (job.pts[i].riserDet.show):
     'page' (its own page after the plan's sheets: the default for an existing riser pole), 'plan' (an inset in a frame near its pole, like a photo) or
     'none' (the default for a proposed one). An isometric view, not to scale: the pole (existing: the existing colour; proposed: red), and, all proposed
     (red), the G.I. riser pipe up the pole, the U-guard over it up to the cable, the concrete encasement at its foot, the conduit from the foot to the
     next underground point of the route (a handhole, manhole or service box: a pit; a site, ODC or ODF: a pad; a pole: its foot), that point existing or
     proposed as it is, with its own symbol (the template's block) beside its name; the ground line; each part named with a leader as a drafter names it;
     its title and NOT TO SCALE under it. Drawn in millimetres as printed (riserDraw), then written on the detail page's paper or on the plan (riserPut).
     The sizes: the CEF editor's own for a riser on an existing pole (vendor/cef/30_core.js: STD, riserParts, PVC_MM, beta 7.16), each one the user's
     where typed (riserDet: pipeD, pipeL, guardL, encW, encH, cdD, cdR, cdL); the conduit's length from the plan (the span to that point as the plan
     writes its UG civil length) unless typed. */
  /** (stage 11, riser detail) the CEF editor's standard: the messenger 5.5 m above the ground, the closure and loop 0.6 m above it (CLOZ), the encasement
      0.406 m above the ground and 1.32 m below, 0.47 m across (100 mm of concrete each side of the 270 mm pole), the G.I. pipe's straps 0.585, 0.838 and
      0.838 m apart, the U-guard's every 0.6 m, the G.I. pipe 114.3 mm, the conduit 2 runs of 114.3 mm PVC */
  const RISER_STD = { msg: 5.5, cloZ: 0.6, encUp: 0.406, encDn: 1.32, encW: 0.47, gi: [0.585, 0.838, 0.838], ugd: [0.6, 0.6, 0.6, 0.6], pipe: '114.3', pvc: '114.3', runs: 2 };
  /** (stage 11, riser detail) the sizes of a riser on an existing pole as the CEF editor counts them (riserParts(0, msg - CLOZ): the G.I. pipe from the
      ground to its top, the U-guard from there to its top): { pipeD, pipeL (2.7 m), guardL (1.9 m), encW, encH (1.73 m), cdD, cdR } */
  const riserStd = () => { const R = RISER_STD, zc = R.msg - R.cloZ, e = R.encUp, z = R.gi.reduce((a, q) => a + q, e), giTop = Math.max(e + 0.2, Math.min(z, zc - 1)), t = R.ugd.reduce((a, q) => a + q, giTop), ugTop = Math.max(giTop, Math.min(t + 0.1, zc - 0.3)), r = (v, n) => +v.toFixed(n);
    return { pipeD: R.pipe, pipeL: r(giTop, 1), guardL: r(ugTop - giTop, 1), encW: R.encW, encH: r(R.encUp + R.encDn, 2), cdD: R.pvc, cdR: R.runs }; };
  const RISER_SHOW = ['page', 'plan', 'none'];
  const riserOrder = (pts, spans, ids) => markOrder(pts, spans, ids); // (the route's order, as the plan numbers its points: buildOne has a markOrder of its own)
  /** (stage 11, riser detail) a riser's sizes: the user's (riserDet), each where it is a size, else the standard's; a conduit's size and runs, else the plan's
      span's (ug: { cd, cr }); cdL its length typed (null: the plan's) */
  function riserSizes(rd, ug) {
    const S0 = riserStd(), o = rd && typeof rd === 'object' ? rd : {}, pos = (v, mx) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 && n <= mx ? +n.toFixed(3) : null; }, dia = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 && n <= 1000 ? String(+n.toFixed(2)) : null; };
    const uc = ug && dia(ug.cd), ur = ug && (+ug.cr === 1 || +ug.cr === 2) ? +ug.cr : null;
    return { pipeD: dia(o.pipeD) || S0.pipeD, pipeL: pos(o.pipeL, 30) || S0.pipeL, guardL: pos(o.guardL, 30) || S0.guardL, encW: pos(o.encW, 5) || S0.encW, encH: pos(o.encH, 10) || S0.encH,
      cdD: dia(o.cdD) || uc || S0.cdD, cdR: [1, 2, 3, 4].includes(+o.cdR) ? +o.cdR : ur || S0.cdR, cdL: pos(o.cdL, 5000) };
  }
  /* (beta 7.22, entrance post) The owner (1 Dec): "Concrete service entrance post for the CEF plan or AsPlan/Asbuilt as per actual requires. this is a replacement
     to our standard Riser pole that is usually provided by the building owner. Allow this option to be part of CEF and other plans. Scenario 1: Concrete service
     entrance post with built-in Entrance conduits or Concrete service entrance post without"; without: "G.I. Pipe only. allow the user to put multiple pipe side by
     side as per actual". A riser on such a post (the riser pole's record: riserDet.post 'conduit' | 'pipe', riserDet.pipes how many, riserDet.postW / postH its size;
     the post existing or proposed as its record): the post is not a pole (its own square symbol on the plan, its own words), the riser on it its built-in conduits
     or its G.I. pipe(s) side by side on its face with a weatherhead; no U-guard and no concrete encasement. POST_STD: its usual sizes (the model's: 20_isokit.js
     POST), what the app's form shows when none is typed. */
  const POST_STD = { postW: 0.3, postH: 6, pipeD: '50', pipeL: 3, pipes: 1 };
  const POST_KINDS = ['conduit', 'pipe'];
  /** (beta 7.22, entrance post) a riser's post as its record has it (riserDet), its sizes the user's else the usual (built-in conduits: as many as the conduit's
      runs, its size; G.I. pipes: 1, 50 mm, 3 m), null: on a pole. ex: the post existing (its record's status) */
  function postOf(rd, Z, ex) {
    if (!rd || typeof rd !== 'object' || !POST_KINDS.includes(rd.post)) return null; const pos = (v, lo, mx) => { const n = parseFloat(v); return Number.isFinite(n) && n >= lo && n <= mx ? +n.toFixed(3) : null; }, cn = rd.post === 'conduit';
    const n = Math.round(+rd.pipes), dn = parseFloat(rd.pipeD), d = Number.isFinite(dn) && dn > 0 && dn <= 1000 ? String(+dn.toFixed(2)) : null;
    return { kind: rd.post, n: n >= 1 && n <= 6 ? n : cn ? Math.min(6, Z.cdR || 1) : POST_STD.pipes, w: pos(rd.postW, 0.1, 2) || POST_STD.postW, h: pos(rd.postH, 1.5, 20) || POST_STD.postH, ex: !!ex,
      pipeD: d || (cn ? Z.cdD : POST_STD.pipeD), pipeL: pos(rd.pipeL, 0.3, 30) || POST_STD.pipeL }; // (its pipes' size: typed, else 50 mm G.I.; built-in: the conduit's)
  }
  const mStr = (v) => String(+(+v).toFixed(2));
  /** (stage 11, riser detail) its texts (Ø written %%c, as AutoCAD reads it): I { no, poleEx, sizes…, cdL (m; null: none known), to: { name, id, ex } | null } */
  function riserTexts(I) {
    const to = I.to, cd = `${I.cdR > 1 ? `${I.cdR} x ` : ''}%%c${I.cdD}mm PVC CONDUIT${I.cdL > 0 ? `, ${mStr(I.cdL)}m` : ''}${to ? ` TO ${to.id || to.name}` : ''}`;
    const RK = I.kind === 'existing' ? 'EXISTING' : 'PROPOSED', exw = (x) => (x.ex ? 'EXISTING' : 'PROPOSED'); // ((beta 7.20, riser detail) an existing riser: its pipe, U-guard, encasement and conduit EXISTING)
    if (I.post) return postTexts(I, cd, RK, exw); // ((beta 7.22, entrance post) a riser on a concrete service entrance post: its own words)
    return { title: `RISER DETAIL – POLE ${I.no}`, nts: 'NOT TO SCALE', pole: `${I.poleEx ? 'EXISTING' : 'PROPOSED'} POLE ${I.no}`, guard: `${RK} U-GUARD, ${mStr(I.guardL)}m`,
      pipe: `${RK} %%c${I.pipeD}mm G.I. RISER PIPE, ${mStr(I.pipeL)}m`, enc: `${RK} CONCRETE ENCASEMENT, ${mStr(I.encW)} x ${mStr(I.encW)} x ${mStr(I.encH)}m`, cd: `${RK} ${cd}`,
      to: to ? `${to.ex ? 'EXISTING' : 'PROPOSED'} ${to.name}${to.id ? ` ${to.id}` : ''}` : null, ...(I.clo ? { clo: `${exw(I.clo)} CLOSURE` } : {}), // ((beta 7.19, riser detail) a closure on the pole: drawn and named)
      // ((beta 7.20, riser detail) a closure in the pit below, the loops (the new fiber's: PROPOSED, its words as the plan writes the loop there), the new fiber in an existing riser
      ...(I.cloDn && to ? { cloDn: `${exw(I.cloDn)} CLOSURE INSIDE ${to.id || to.name}` } : {}), ...(I.loop ? { loop: `PROPOSED ${I.loop.s}` } : {}), ...(I.loopDn ? { loopDn: `PROPOSED ${I.loopDn.s}` } : {}),
      ...(I.kind === 'existing' ? { fib: `PROPOSED ${I.fibC ? `${I.fibC} ` : ''}FOC INSIDE EXISTING RISER AND CONDUIT` } : {}) };
  }
  /** (beta 7.22, entrance post) a riser on a concrete service entrance post, its texts: the post (existing or proposed: its record's status; the contract's words
      "EXISTING CONCRETE SERVICE ENTRANCE POST"), on it its G.I. pipes ("PROPOSED 2 x %%c50mm G.I. PIPE ON POST, 3.0m, W/ WEATHERHEAD") or its built-in entrance
      conduits, existing or proposed as the riser is; the conduit, the end point, the closures, the loops and the new fiber as a pole's; no U-guard, no encasement */
  function postTexts(I, cd, RK, exw) {
    const P = I.post, to = I.to, nx = P.n > 1 ? `${P.n} x ` : '', m1 = (v) => (Number.isInteger(+(+v).toFixed(2)) ? (+v).toFixed(1) : mStr(v));
    return { title: `RISER DETAIL – ENTRANCE POST ${I.no}`, nts: 'NOT TO SCALE', pole: `${P.ex ? 'EXISTING' : 'PROPOSED'} CONCRETE SERVICE ENTRANCE POST`,
      pipe: P.kind === 'pipe' ? `${RK} ${nx}%%c${P.pipeD}mm G.I. PIPE ON POST, ${m1(P.pipeL)}m, W/ WEATHERHEAD` : `${RK} ${nx}%%c${P.pipeD}mm BUILT-IN ENTRANCE CONDUIT${P.n > 1 ? 'S' : ''}`, cd: `${RK} ${cd}`,
      to: to ? `${to.ex ? 'EXISTING' : 'PROPOSED'} ${to.name}${to.id ? ` ${to.id}` : ''}` : null, ...(I.clo ? { clo: `${exw(I.clo)} CLOSURE` } : {}),
      ...(I.cloDn && to ? { cloDn: `${exw(I.cloDn)} CLOSURE INSIDE ${to.id || to.name}` } : {}), ...(I.loop ? { loop: `PROPOSED ${I.loop.s}` } : {}), ...(I.loopDn ? { loopDn: `PROPOSED ${I.loopDn.s}` } : {}),
      ...(I.kind === 'existing' ? { fib: `PROPOSED ${I.fibC ? `${I.fibC} ` : ''}FOC INSIDE EXISTING ${P.kind === 'pipe' ? 'G.I. PIPE AND CONDUIT' : 'BUILT-IN ENTRANCE CONDUIT AND UG CONDUIT'}` /* (beta 7.22) not "… ENTRANCE CONDUIT AND CONDUIT" */ } : {}) };
  }
  /** (beta 7.20, riser detail) the detail's labels, each one an item of the Drawing on the plan (rdl:<pointId>:<key>): its title, NOT TO SCALE, GROUND LINE and each part's name */
  const RISER_LBL = ['title', 'nts', 'gl', 'pole', 'guard', 'pipe', 'enc', 'cd', 'to', 'clo', 'cloDn', 'loop', 'loopDn', 'fib'];
  const RISER_W = 100, RISER_H = 114; // (stage 11, riser detail) its size as printed at its own size (mm), its title and NOT TO SCALE in it
  /** (stage 11, riser detail) the drawing in printed millimetres from its lower left corner, K its texts' size (1: the labels 2 mm, the title 2.8 mm):
      { w, h, P: [{ t: 'l', k, pts, closed } (a line; k 'd' the detail's own, 'p' proposed, 'e' existing), { t: 's', k, pts } (a filled triangle), { t: 'x', s,
      x, y, h, ha, va, rot } (a text), { t: 'b', name, x, y, size } (the end point's symbol)] } */
  /* ---------------- (beta 7.19, riser detail) the riser detail drawn with the CEF editor's own isometric model ----------------
     The owner (27 Nov, on beta 7.18): "Can you use the riser cable model of the CEF? it much more ok than this.. also check other model of the CEF that
     can be reuse on this riser detail." The detail is the CEF editor's 3D model of a riser pole, drawn by the CEF's own code (vendor/cef/20_isokit.js,
     what the CEF's isometric draws with): its scene with the hidden lines taken out (Scene), the pole (the CEF's: 0.27 m, tapered, 7.64 m above the
     ground and 1.5 m in it), the concrete encasement round its foot (encW across, encH tall: above and below the ground as the standard splits its
     0.406 + 1.32 m), the riser kit on the pole (riserKit: the G.I. pipe from the ground to pipeL, the U-guard on to pipeL + guardL, the stainless straps
     where the standard puts them), the bend under the riser (elbow2: 1 m radius) into the conduit 1.5 m deep (one pipe, or two one on top of the other),
     the UG cable in it and up the riser (what a solid hides of it dashed, as the CEF draws it), the dome closure on the pole when the pole has one, the
     AE cable off along its span, the next underground point as the CEF models one (a handhole or service box: its frame at the ground and its pit below,
     seen through its opening; a manhole the same, larger; a pole: its foot, cut; a site, ODC, ODF or OLT: a pad, the conduit coming up under it; none:
     the conduit cut off) and the ground round them, its two near edges hatched. Not to scale: the conduit drawn short, broken where it is longer. What
     is below the ground dashed, as the CEF draws it. Its labels, title and NOT TO SCALE as beta 7.18 wrote them, their leaders to the CEF model's parts. */
  let CEFISO = null;
  /** (beta 7.19, riser detail) the CEF's isometric model (GeCefIso): loaded before this file in a browser or worker (the app's page, dxf-worker.js); in Node,
      required from beside this file. null: not there (the detail then drawn as beta 7.18 drew it) */
  const cefIso = () => {
    if (CEFISO) return CEFISO; let k = null; // (not cached while not there: a page that loads it later)
    try { k = (typeof self !== 'undefined' && self.GeCefIso) || (typeof globalThis !== 'undefined' && globalThis.GeCefIso) || null; if (!k && typeof module === 'object' && module.exports && typeof require === 'function') k = require(require('path').join(__dirname, 'vendor', 'cef', '20_isokit.js')); } catch (e) { k = null; }
    return (CEFISO = k && typeof k.Scene === 'function' ? k : null);
  };
  /** (beta 7.19, riser detail) the model's measures (metres): the pole across, the conduit's depth (the CEF's usual depth), how much of the AE cable, the
      ground round the items (gl: on the left, room for GROUND LINE) and the straight conduit are drawn */
  const RD = { pole: 0.27, dp: 1.5, ae: 1.9, gnd: 0.85, gl: 1.75, run: 2.1 };
  /** (beta 7.19, riser detail) the CEF model of a riser (I as riserDraw's), seen as the CEF's isometric sees it (view 0): { L: [{ a, b, k: 'p' | 'e' | 'd',
      dash }] the visible lines in the drawing's metres (x right, y up), A: the places the labels point at, xr: the right of the pole and its riser, end:
      the end point's box, gnd: the ground's near left edge [from, to] } */
  function riserScene(I, X) {
    const { Scene, prism, frustum, tube, riserKit, elbow2, domeClosure, breakMark, sqr, rectAt, clipConvex, STD, GIR, CLOZ, LOOPZ, bendR, poleR } = X;
    // ((beta 7.22, entrance post) PO: a riser on a concrete service entrance post (I.post): the post (a square prism, the model's postKit) in place of the pole,
    // the same width all the way up (pr), its G.I. pipes or built-in conduits in place of the riser kit, no encasement)
    const PO = I.post && typeof X.postKit === 'function' ? I.post : null, rP = !PO ? 0 : PO.kind === 'conduit' ? Math.max(0.01, +PO.pipeD / 2000) : Math.max(0.01, Math.min(Math.max(+PO.pipeD / 2000, 0.04), (PO.w + 0.1) / (2 * PO.n) - 0.006)); // (G.I. pipes drawn at least 80 mm: to read at the detail's size)
    const sc = new Scene(0, 0, 0), pk = I.poleEx ? 'ex' : 'pp', ph = I.poleEx ? 'hd' : 'hp', pole = { w: RD.pole, h: STD.poleUp }, r = Math.max(pole.w / 2, 0.1), pr = PO ? () => PO.w / 2 : (z) => poleR(pole, z), u = [1, 0], h = STD.hdpe, one = I.cdR < 2;
    // ((beta 7.20, riser detail) an existing riser: its riser kit, encasement, bends and conduit drawn existing (kL, and kH below the ground); a proposed one as before)
    const kL = I.kind === 'existing' ? 'ex' : 'pp', kH = I.kind === 'existing' ? 'hd' : 'hp';
    const eS = STD.encUp + STD.encDn, eUp = Math.abs(I.encH - eS) < 0.006 ? STD.encUp : I.encH * STD.encUp / eS, eDn = I.encH - eUp, // (the standard's 0.406 m up as the CEF has it; a typed height split as it splits its own)
      hw = PO ? PO.w / 2 : Math.max(I.encW, pole.w + 0.16) / 2, EP = sqr([0, 0], hw, 0), A = {};
    // the concrete encasement (proposed: 0.406 m above the ground and 1.32 m below, the standard's), the pole's foot under it, the pole (isoEl's 'epole' / 'rpole')
    if (PO) { const FD = X.POST ? X.POST.dn : 1; sc.poly(EP.map((q) => [q[0], q[1], -FD]), ph, 1); for (const q of EP) sc.line([q[0], q[1], 0], [q[0], q[1], -FD], ph); } // ((beta 7.22, entrance post) the post's foot in the ground, dashed; no encasement)
    else { prism(sc, EP, 0, eUp, kL); sc.poly(EP.map((q) => [q[0], q[1], -eDn]), kH, 1); for (const q of EP) sc.line([q[0], q[1], 0], [q[0], q[1], -eDn], kH);
      if (eDn < STD.poleIn - 0.05) { const H = sc.hdir(), e = (k) => [H[0] * k * r, H[1] * k * r]; for (const k of [-1, 1]) sc.line([e(k)[0], e(k)[1], -eDn], [e(k)[0], e(k)[1], -STD.poleIn], ph); sc.line([e(-1)[0], e(-1)[1], -STD.poleIn], [e(1)[0], e(1)[1], -STD.poleIn], ph); } }
    // the riser kit's heights from the sizes (the straps where the standard puts them, on along a longer pipe or guard); the cable on the pole above it (the standard's
    // 5.5 m, higher above a longer riser typed); the pole cut above the cable, or its closure, with a break mark: the riser drawn larger
    // ((beta 7.20, riser detail) above the loop when there is no closure: the loop is always there now)
    // ((beta 7.22, entrance post) on a post: its pipes from the ground to pipeL (built-in conduits: to its top); the cable 1 m above the pipes' weatherheads (built-in:
    // 1.25 m under the post's top, where they come out), the loop and the closure over it as on a pole; the post as tall as it is, its top cut off with a break mark where
    // it stands more than 0.95 m above them (the pipes' kind))
    const PB = PO && PO.kind === 'conduit', K = { e: eUp, giTop: PO ? (PB ? PO.h : Math.max(0.6, PO.pipeL)) : Math.max(eUp + 0.2, I.pipeL), ugTop: 0, gi: [], ug: [] }; K.ugTop = K.giTop + (PO ? 0 : I.guardL);
    const zMsg = PO ? (PB ? Math.max(1.6, PO.h - 1.25) : K.giTop + 1) : Math.max(STD.msg, K.ugTop + 0.4), cloZ = zMsg + CLOZ, top0 = I.clo ? cloZ + STD.cloH : zMsg + STD.gap + STD.loopD;
    const ph0 = PO ? Math.max(PO.h, top0 + 0.2) : Math.max(pole.h, cloZ + STD.cloH + 1.2), zCut = PB ? ph0 : Math.min(ph0, top0 + 0.95);
    if (!PO) { frustum(sc, [0, 0], 0, zCut, r, pr(zCut), pk, 10); if (zCut < ph0 - 0.05) breakMark(sc, [0, 0, zCut - 0.22], sc.hdir(), r * 1.9, pk); }
    else { prism(sc, EP, 0, zCut, pk); if (zCut < ph0 - 0.05) breakMark(sc, [0, 0, zCut - 0.22], sc.hdir(), PO.w * 0.8, pk); }
    // the riser kit (riserKit) on the pole, not hiding the cable in it
    for (let z = eUp, i = 0; (z += STD.gi[Math.min(i, STD.gi.length - 1)]) <= K.giTop + 1e-6; i++) K.gi.push(z);
    for (let t = K.giTop, i = 0; (t += STD.ugd[Math.min(i, STD.ugd.length - 1)]) <= K.ugTop - 0.04; i++) K.ug.push(t);
    let KP = null; // ((beta 7.22, entrance post) its pipes or built-in conduits (postKit), not hiding the cable in them
    if (PO) { const s0 = sc.sid; KP = X.postKit(sc, [0, 0], u, 0, { w: PO.w, h: zCut, kind: PO.kind, n: PO.n, r: rP, top: K.giTop, bare: true }, pk, kL); for (let i = s0 + 1; i <= sc.sid; i++) sc.thru.add(i); }
    else { const s0 = sc.sid; riserKit(sc, [0, 0], u, 0, STD.msg, pr, kL, K); for (let i = s0 + 1; i <= sc.sid; i++) sc.thru.add(i); }
    // the bend under the riser (elbow2, as the CEF draws a riser's) and the conduit from it: one pipe, or two one on top of the other; broken in the middle where it is longer than drawn
    const at = PO ? [PB ? 0 : PO.w / 2 + h / 2 + 0.002, 0] : [pr(0) + GIR, 0], dp = RD.dp, R = bendR(dp), xa = at[0] + R, xe = xa + RD.run, zs = (one ? [0, 1] : [0, 1, 2]).map((k) => -dp - h / 2 + k * h), zm = (zs[0] + zs[zs.length - 1]) / 2;
    elbow2(sc, at, 0, dp, R, u, kH, 0, one);
    if (KP && !PB) { const H = sc.hdir(); for (const c of KP.at) for (const k of [-1, 1]) sc.line([c[0] + H[0] * k * rP, c[1] + H[1] * k * rP, 0], [c[0] + H[0] * k * rP, c[1] + H[1] * k * rP, -dp + R], kH); } // ((beta 7.22, entrance post) each pipe down into the bend
    const run = (x0, x1) => { for (const z of zs) sc.line([x0, 0, z], [x1, 0, z], kH); }, brk = !(I.cdL > 0) || I.cdL > RD.run + R + 1, m = xa + RD.run * 0.42, gp = 0.16;
    if (brk) { run(xa, m - gp); run(m + gp, xe); for (const x of [m - gp, m + gp]) breakMark(sc, [x, 0, zm], [0, 1], 0.22, 'dt'); } else run(xa, xe);
    A.cd = sc.P([xa + RD.run * 0.2, 0, zs[zs.length - 1]]); A.cd2 = sc.P([xa + RD.run * 0.8, 0, zs[zs.length - 1]]);
    // the next underground point, as the CEF models it; the cable's way into it
    const to = I.to, lay = to && to.ex ? 'ex' : 'pp', hid = to && to.ex ? 'hd' : 'hp'; let x1 = xe + 0.6, fib0 = [xe, 0, -dp], endZ = 0, PIT = null;
    if (!to) { sc.line([xe, 0, zs[0]], [xe, 0, zs[zs.length - 1]], kH); breakMark(sc, [xe + 0.12, 0, zm], [0, 1], 0.22, 'dt'); }
    else if (to.kind === 'hh' || to.kind === 'mh' || to.kind === 'sb') { // a pit (isoEl's 'hh' / 'sbox'): its frame at the ground, the pit below it seen through its opening; the conduit ends at its wall
      const w = to.kind === 'mh' ? 1.5 : to.kind === 'sb' ? 0.6 : 1, zt = to.kind === 'sb' ? 0.1 : 0.05, t = Math.min(0.1, w * 0.15), c = [xe + w / 2, 0], out = rectAt(c, w, w, 0), inn = rectAt(c, w - 2 * t, w - 2 * t, 0);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; prism(sc, [out[i], out[j], inn[j], inn[i]], 0, zt, lay); }
      const m0 = sc.masks.length; sc.pit(inn.map((q) => [q[0], q[1], zt]), dp + 0.25 + zt, lay, hid); sc.line([xe, 0, zs[0]], [xe, 0, zs[zs.length - 1]], kH);
      A.to = sc.P([xe + w, 0, zt]); x1 = xe + w; fib0 = I.cloDn ? [xe + t, 0, -dp] : [xe + w / 2, 0, -dp]; endZ = zt; PIT = { c, iw: w - 2 * t, zt, m0, xw: xe + t }; // ((beta 7.20) with a closure in it: the fiber from where it comes in)
    } else { // a pole (its foot, cut) or a pad (a site, ODC, ODF, OLT): the conduit bends up there
      const isP = to.kind === 'pole', c = isP ? [xe + R + pr(0) + GIR, 0] : [xe + R + 0.7, 0], p2 = isP ? [c[0] - pr(0) - GIR, 0] : [xe + R, 0];
      elbow2(sc, p2, 0, dp, R, [-1, 0], kH, 0, one);
      if (isP) { const zt = 2.4; frustum(sc, c, 0, zt, r, pr(zt), lay, 10); breakMark(sc, [c[0], c[1], zt + 0.05], sc.hdir(), r * 1.6, lay); tube(sc, [p2[0], 0, 0], [p2[0], 0, 0.45], GIR, GIR, kL, 8); A.to = sc.P([c[0] + r, -r, 1.4]); x1 = c[0] + r; fib0 = [p2[0], 0, 0.45]; endZ = zt; }
      else { const P = rectAt(c, 1.6, 1.2, 0); prism(sc, P, 0, 0.25, lay); A.to = sc.P([c[0] + 0.8, 0, 0.125]); x1 = c[0] + 0.8; fib0 = [p2[0], 0, 0]; endZ = 0.25; }
    }
    // the closure on the pole (domeClosure: the CEF's), on the riser's side above the cable, when the pole has one
    const cc = [pr(cloZ) + STD.cloR + 0.03, 0];
    if (I.clo) { const s0 = sc.sid; domeClosure(sc, cc, cloZ, I.clo.ex ? 'ex' : 'pp'); for (let i = s0 + 1; i <= sc.sid; i++) sc.thru.add(i); A.clo = sc.P([cc[0] + STD.cloR * 1.16, 0, cloZ + STD.cloH * 0.62]); }
    // ((beta 7.20, riser detail) a closure inside the pit below (the CEF's dome closure, upright, in the pit's far corner, hung just under its lid): seen through
    // the opening, dashed where the ground covers it, as the pit's own lines are
    let PC = null;
    if (I.cloDn && PIT) {
      const { c, iw, m0 } = PIT, cr = STD.cloR * 1.16, cx = c[0] - iw / 2 + cr + 0.04, cy = c[1] + iw / 2 - cr - 0.04, zb = Math.max(-dp + 0.1, -0.08 - STD.cloH), sg0 = sc.segs.length, s0 = sc.sid;
      domeClosure(sc, [cx, cy], zb, I.cloDn.ex ? 'ex' : 'pp'); for (let i = s0 + 1; i <= sc.sid; i++) sc.thru.add(i);
      const hd2 = I.cloDn.ex ? 'hd' : 'hp'; for (const sg of sc.segs.slice(sg0)) { sg.mask = m0; sg.inv = 0; sc.segs.push({ ...sg, lay: hd2, inv: 1 }); }
      PC = { c: [cx, cy], zb }; A.cloDn = sc.P([cx + STD.cloR, cy, zb + STD.cloH * 0.55]);
    }
    // the ground round the items: its outline, its two near edges hatched (the CEF's ground, the lot's line)
    const g0 = -RD.gnd, gx0 = -RD.gl, gx1 = x1 + RD.gnd * 0.7, G = [[gx0, g0], [gx1, g0], [gx1, -g0], [gx0, -g0]]; sc.poly(G.map((q) => [q[0], q[1], 0]), 'dt', 1);
    const L = []; for (const q of sc.render()) L.push({ a: q.pts[0], b: q.pts[1], k: { pp: 'p', pt: 'p', ex: 'e', eq: 'e', hp: 'p', hd: 'e', ae: 'p', fh: 'p', ug: 'p' }[q.lay] || 'd', dash: ['hp', 'hd', 'ae', 'fh'].includes(q.lay) });
    if (PB) { const H = sc.hdir(); for (const c of KP.at) for (const k of [-1, 1]) L.push({ a: sc.P([c[0] + H[0] * k * rP, c[1] + H[1] * k * rP, -0.3]), b: sc.P([c[0] + H[0] * k * rP, c[1] + H[1] * k * rP, zCut]), k: kL === 'ex' ? 'e' : 'p', dash: true }); } // ((beta 7.22, entrance post) its built-in conduits, inside it: dashed
    // the UG cable: from the end point along the conduit, round the bend, up the riser (leaning with the pole) to the cable on the pole; the AE cable off along its span.
    // As the CEF draws a cable: never hidden; what a solid stands in front of (the pole, the encasement; not the riser kit or the closure it is in) dashed
    // ((beta 7.20, riser detail) mk: below the ground in a pit, seen through its opening (mask mk): dashed where the ground covers it)
    const fib = (Q, aerial, mk) => { for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], P = sc.P(a), Qp = sc.P(b), dx = Qp[0] - P[0], dy = Qp[1] - P[1]; if (Math.abs(dx) + Math.abs(dy) < 1e-6) continue; let t = 0; const put = (t0, t1, see) => { if (t1 - t0 > 1e-5) L.push({ a: [P[0] + dx * t0, P[1] + dy * t0], b: [P[0] + dx * t1, P[1] + dy * t1], k: 'p', dash: aerial || !see, w: 1 }); };
      const put2 = mk == null ? put : (t0, t1, see) => { const cl = see ? clipConvex(P, dx, dy, sc.masks[mk]) : null; if (!cl) { put(t0, t1, false); return; } const a0 = Math.max(t0, cl[0]), a1 = Math.min(t1, cl[1]); if (a1 <= a0) { put(t0, t1, false); return; } put(t0, a0, false); put(a0, a1, true); put(a1, t1, false); };
      for (const v of sc.shown(sc.R(a), sc.R(b), 0, sc.thru)) { put2(t, v[0], false); put2(v[0], v[1], true); t = v[1]; } put2(t, 1, false); } };
    /** ((beta 7.20, riser detail)) a line of the loop's holder or turns: only what can be seen (what the pole hides left out, as the CEF draws them); mk: in a pit, as fib */
    const see = (Q, mk, kk) => { kk = kk || 'p'; for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], P = sc.P(a), Qp = sc.P(b), dx = Qp[0] - P[0], dy = Qp[1] - P[1]; if (Math.abs(dx) + Math.abs(dy) < 1e-6) continue;
      for (const v of sc.shown(sc.R(a), sc.R(b), 0, sc.thru)) { let [t0, t1] = v; if (mk != null) { const cl = clipConvex(P, dx, dy, sc.masks[mk]); if (!cl) { L.push({ a: [P[0] + dx * t0, P[1] + dy * t0], b: [P[0] + dx * t1, P[1] + dy * t1], k: kk, dash: true }); continue; } t0 = Math.max(t0, cl[0]); t1 = Math.min(t1, cl[1]); if (t1 <= t0) continue; }
        L.push({ a: [P[0] + dx * t0, P[1] + dy * t0], b: [P[0] + dx * t1, P[1] + dy * t1], k: kk, dash: false }); } } };
    const bez = (A0, B0, C0, D0) => { const Q = []; for (let i = 0; i <= 16; i++) { const t = i / 16, mm = 1 - t; Q.push([0, 1, 2].map((j) => mm * mm * mm * A0[j] + 3 * mm * mm * t * B0[j] + 3 * mm * t * t * C0[j] + t * t * t * D0[j])); } return Q; };
    /* ((beta 7.20, riser detail) the loop (the owner: "it should have a loop whether or not there is a closure"), as the CEF draws it on a pole (40_iso.js, "the
       loop on its holder, under the closure on the side of the pole, between the wire and the closure"): round, 0.4 m across (STD.loopD), its middle LOOPZ over
       the cable, three turns round its holder (a square frame inscribed in it, its top and bottom members and an X brace corner to corner, flat on the pole),
       held by two bands round the pole. Drawn as single lines, the turns further apart and the holder and its bands thin (as the riser's straps), to read
       at the detail's size. n: out from the pole (the riser's side), across: the pole's face. */
    const zh = zMsg + LOOPZ, R0 = STD.loopD / 2, F0 = pr(zh) + 0.02, OC = F0 + 0.03, TS = 0.042, W3 = (s, z, o) => [o, s, z], circ = (k, a) => W3((R0 + k * TS) * Math.cos(a), zh + (R0 + k * TS) * Math.sin(a), OC + k * 0.004);
    const coil = (C3, mk) => { for (let k = 0; k < 3; k++) { const Q = []; for (let i = 0; i <= 64; i++) Q.push(C3(k, i * Math.PI / 32)); see(Q, mk); } };
    { const hh = R0 * Math.SQRT1_2, e = 0.035, ed = e * Math.SQRT1_2, bar = (a, b) => see([W3(a[0], zh + a[1], F0), W3(b[0], zh + b[1], F0)], null, 'd');
      bar([-hh - e, hh], [hh + e, hh]); bar([-hh - e, -hh], [hh + e, -hh]); bar([-hh - ed, -hh - ed], [hh + ed, hh + ed]); bar([-hh - ed, hh + ed], [hh + ed, -hh - ed]);
      for (const zb of [zh - 0.06, zh + 0.06]) { const rr = pr(zb) + 0.003, Q = []; if (PO) Q.push([rr, -rr, zb], [rr, rr, zb], [-rr, rr, zb], [-rr, -rr, zb], [rr, -rr, zb]); else for (let i = 0; i <= 48; i++) { const a = i * Math.PI / 24; Q.push([rr * Math.cos(a), rr * Math.sin(a), zb]); } see(Q, null, 'd'); } } // ((beta 7.22, entrance post) round a post: square
    coil(circ); A.loop = sc.P(circ(2, -0.3));
    const ux = (z) => pr(z) + GIR, zb = -dp + R, Q = [fib0];
    if (to && to.kind !== 'hh' && to.kind !== 'mh' && to.kind !== 'sb') { const p2x = fib0[0]; if (fib0[2] > zb) Q.push([p2x, 0, zb]); for (let i = 1; i <= 6; i++) { const a = Math.PI + i * Math.PI / 12; Q.push([p2x - R * (1 + Math.cos(a)), 0, zb + R * Math.sin(a)]); } }
    Q.push([xa, 0, -dp]); for (let i = 1; i <= 6; i++) { const a = Math.PI * 1.5 - i * Math.PI / 12; Q.push([at[0] + R * (1 + Math.cos(a)), 0, zb + R * Math.sin(a)]); }
    if (!PO) { for (const z of [0, K.giTop * 0.5, K.giTop]) Q.push([ux(z), 0, z]); Q.push([pr(K.giTop) + 0.06, 0, K.giTop + 0.08], [pr(K.ugTop) + 0.06, 0, K.ugTop]); Q.push([OC, 0, zh - R0 - 0.06], circ(0, -Math.PI / 2)); }
    else { const c0 = KP.at[0], rp = rP; Q.push([c0[0], c0[1], zb], [c0[0], c0[1], 0]); // ((beta 7.22, entrance post) up its first pipe, out under its weatherhead and up into the loop; or up its
      // first built-in conduit (inside the post: what it hides dashed), out of its mouth on the top, over the edge and down the face beside the closure into the loop
      if (!PB) Q.push([c0[0], c0[1], K.giTop], [c0[0] + 1.5 * rp + 0.014, c0[1], K.giTop + 0.02], [OC, 0, zh - R0 - 0.06], circ(0, -Math.PI / 2));
      else { const t = [c0[0], c0[1], KP.z + 0.03]; Q.push([c0[0], c0[1], zCut], t, ...bez(t, [t[0], t[1], t[2] + 0.2], [OC, -0.17, t[2] + 0.18], [OC, -0.17, zCut - 0.1]).slice(1), circ(0, 0.8 * Math.PI)); } }
    fib(Q.filter((q, i) => !i || (PO ? Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1], q[2] - Q[i - 1][2]) : Math.hypot(q[0] - Q[i - 1][0], q[2] - Q[i - 1][2])) > 1e-6)); // ((beta 7.20) up the pole into the loop
    // the closure's cables: from its glands (three, side by side at its bottom) down into the top of the loop, as the CEF draws them; the AE cable from the
    // strand into the loop through a drip loop (dashed: aerial)
    if (I.clo) { const Gl = [-1, 0, 1].map((k) => [cc[0], k * 0.034, cloZ]); [[Gl[0], 2], [Gl[1], 0]].forEach(([g, k], j) => { const T = circ(k, Math.PI / 2 + (j ? -0.12 : 0.12)), A0 = [g[0], g[1], g[2] - 0.035]; fib([g, A0, ...bez(A0, [A0[0], A0[1], A0[2] - 0.04], [T[0], T[1] + (j ? -0.05 : 0.05), T[2]], T).slice(1)]); }); }
    { const A0 = [-0.45, 0, zMsg], D = circ(2, -0.35); fib([[-RD.ae, 0, zMsg], ...bez(A0, [A0[0], A0[1], zMsg - 0.25], [D[0], D[1] + 0.12, D[2] - 0.15], D)], true); }
    if (I.kind === 'existing') { const zf = Math.min(K.ugTop + 0.3, zh - R0 - 0.12); A.fib = PB ? sc.P([OC, -0.17, (zCut - 0.1 + zh + 0.12) / 2]) : sc.P([pr(zf) + 0.06, 0, zf]); } // ((beta 7.20) the new fiber, named where it comes out of the existing riser ((beta 7.22) a post's built-in conduit: where it comes down the face)
    // ((beta 7.20, riser detail) in the pit with its closure: the fiber from the conduit's end at the pit's wall up into a loop hung on the pit's far wall beside
    // the closure (three turns, as on the pole, smaller), then up into the closure; seen through the pit's opening, dashed where the ground covers it
    if (PC) { const { c, iw, m0, xw } = PIT, Rc = Math.min(0.16, iw * 0.22), cr = STD.cloR * 1.16, Yw = c[1] + iw / 2 - 0.03, xc = Math.min(PC.c[0] + cr + Rc + 0.05, c[0] + iw / 2 - Rc - 0.03), zc = Math.max(-dp + Rc + 0.1, -Rc - 0.1);
      const cp = (k, a) => [xc + (Rc + k * TS * Rc / R0) * Math.cos(a), Yw - k * 0.004, zc + (Rc + k * TS * Rc / R0) * Math.sin(a)]; coil(cp, m0);
      fib([[xw, 0, -dp], [xw + 0.03, 0, -dp], [xc, Yw - 0.04, zc - Rc - 0.06], cp(0, -Math.PI / 2)], false, m0);
      const T = cp(2, Math.PI / 2 + 0.25), g = [PC.c[0] + 0.034, PC.c[1], PC.zb]; fib([g, [g[0], g[1], g[2] - 0.035], ...bez([g[0], g[1], g[2] - 0.035], [g[0], g[1], g[2] - 0.12], [T[0] - 0.05, T[1], T[2] + 0.08], T).slice(1)], false, m0);
      A.loopDn = sc.P(cp(2, -0.25)); }
    // the places the labels point at, the pole's and its riser's right, the end point's box, the ground's near left edge
    const zp = Math.min(zCut - 0.45, top0 + 0.45), zg = (K.giTop + K.ugTop) / 2, zq = (eUp + K.giTop) / 2;
    A.pole = [Math.SQRT2 * C30 * pr(zp), zp]; A.guard = sc.P([pr(zg) + 0.125, 0, zg]); A.pipe = sc.P([pr(zq) + 2 * GIR, 0, zq]); A.enc = sc.P([hw, -hw * 0.45, eUp * 0.5]);
    if (PO) { const cl = KP.at[KP.at.length - 1], zo = PB ? zCut * 0.5 : (K.giTop + zh - R0) / 2; A.pole = sc.P([hw, hw, zo]); A.pipe = sc.P([cl[0] + rP, cl[1], PB ? zCut + 0.07 : K.giTop * 0.5]); delete A.guard; delete A.enc; } // ((beta 7.22, entrance post) the post's edge; its last pipe (or conduit's mouth); no U-guard, no encasement
    const xr = Math.max(...[A.guard, A.pipe, A.enc, A.clo, A.loop].filter(Boolean).map((q) => q[0]), sc.P([hw, -hw, 0])[0]);
    const EB = [sc.P([xe, -0.8, 0]), sc.P([x1, -0.8, 0]), sc.P([x1, 0.8, 0]), sc.P([xe, 0.8, endZ]), sc.P([x1, -0.8, endZ]), sc.P([xe, -0.8, -dp - 0.4])];
    return { L, A, xr, end: [Math.min(...EB.map((q) => q[0])), Math.min(...EB.map((q) => q[1])), Math.max(...EB.map((q) => q[0])), Math.max(...EB.map((q) => q[1]))], gnd: [sc.P([gx0, g0, 0]), sc.P([gx1, g0, 0]), sc.P([gx1, -g0, 0])] };
  }
  const C30 = Math.cos(Math.PI / 6);
  /** (beta 7.19, riser detail) the riser detail with the CEF model (riserScene), else as beta 7.18 drew it (riserDraw718): see riserDraw718 for what it gives.
      (beta 7.20, riser detail) O: the user's edits of its labels (the owner: "Riser details, allow it to be edited as well the information inside as if it is a
      part of the plan drawing"; kept as the Drawing keeps an edited text: job.text / job.style of rdl:<pointId>:<key>): { tx: { key: [lines] } (its lines as
      written, not wrapped again; [] none), h: { key: size } (its own sheet: that label's texts that much larger, laid out so) }. Every text, leader and
      symbol of a label carries lb: its key (RISER_LBL; ld: its leader, from the arrow's base at its part out to the label, and the arrow); D.lbl[key]:
      { tip } where its leader points */
  function riserDraw(I, K, O) {
    const X = cefIso(); if (!X) return riserDraw718(I, K);
    O = O || {}; const TX = O.tx || {}, HK = O.h || {}, LB = {};
    K = K > 0 ? K : 1; const W = RISER_W, H = RISER_H, P = [], T = riserTexts(I), M = riserScene(I, X), hT = 2 * K, x0 = 56, FW = 1.18;
    const hk = (key) => hT * (HK[key] > 0 ? HK[key] : 1), own = (key) => Array.isArray(TX[key]), mine = (key) => TX[key].map((t) => txWrite(t == null ? '' : String(t))), one = (key, s) => (own(key) ? mine(key).filter((t) => t.trim()).join(' ') : s); // (a label of one line: its lines as one)
    // the model fitted in the drawing's place: left of the names' column (the pole and its riser), above the title; the end point may go under the names
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity; for (const q of M.L) for (const p of [q.a, q.b]) { bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); }
    const k = Math.min((W - 4) / (bx1 - bx0), (H - 15) / (by1 - by0), (x0 - 7) / Math.max(1e-6, M.xr - bx0)), ox = 2 - bx0 * k, oy = 13 - by0 * k + Math.max(0, (H - 15) - (by1 - by0) * k) * 0.5;
    const Xm = (q) => [ox + q[0] * k, oy + q[1] * k], L = (kk, pts, o) => P.push({ t: 'l', k: kk, pts, closed: false, ...(o && o.dash ? { dash: true } : {}) });
    // the lines, joined where one goes on from the last (the same layer, the same look)
    let cur = null; for (const q of M.L) { const a = Xm(q.a), b = Xm(q.b); if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02) continue;
      if (cur && cur.k === q.k && !!cur.dash === !!q.dash && Math.hypot(a[0] - cur.pts[cur.pts.length - 1][0], a[1] - cur.pts[cur.pts.length - 1][1]) < 1e-6) { cur.pts.push(b); continue; }
      L(q.k, [a, b], q); cur = P[P.length - 1]; }
    // the ground's near edges hatched (earth marks under them), GROUND LINE along the left one
    { const [G0, G1, G2] = M.gnd.map(Xm); for (const [A, B] of [[G0, G1], [G1, G2]]) { const len = dist2(A, B), uu = unit(A, B); for (let s = 1.5; s < len - 0.5; s += 2.6) { const q = add2(A, uu, s); L('d', [q, [q[0] - 1.2, q[1] - 1.5]]); } }
      const uu = unit(G0, G1), gr = deg(uu), c = Math.cos(gr * Math.PI / 180), sn = Math.sin(gr * Math.PI / 180), gs = one('gl', 'GROUND LINE');
      if (gs) P.push({ t: 'x', s: gs, x: G0[0] + 1.6 * c - 0.9 * sn, y: G0[1] + 1.6 * sn + 0.9 * c, h: 1.5 * K * (HK.gl > 0 ? HK.gl : 1), ha: 0, va: 0, rot: gr, lb: 'gl' }); }
    // the names, each with its leader (a short level line, then to its part, an arrow at the part): the pole's parts in a column at the right, top to
    // bottom in the order of their parts; the conduit's at the lower left (beta 7.18's). ((beta 7.20, riser detail) the loop, the closure in the pit and
    // its loop, the new fiber in an existing riser too; each label as the user wrote it, its own size)
    const tw = (t, h) => arialW(t.replace(/%%c/g, 'Ø'), h || hT) * FW, wrapW = (s, w, h) => wrapLine(s.replace(/%%c/g, 'Ø'), w / FW, h || hT, false).map((t) => t.replace(/Ø/g, '%%c')), wrap = (s, h) => wrapW(s, W - x0 - 1.5, h);
    const notes = ['pole', 'guard', 'pipe', 'enc'].filter((key) => T[key] && M.A[key]).map((key) => ({ key, s: T[key], to: Xm(M.A[key]) })); // ((beta 7.22, entrance post) a post: no U-guard, no encasement)
    for (const key of ['clo', 'loop', 'fib']) if (T[key] && M.A[key]) notes.push({ key, s: T[key], to: Xm(M.A[key]) });
    if (T.to && M.A.to) notes.push({ key: 'to', s: T.to, to: Xm(M.A.to), sym: I.to.sym || null });
    for (const key of ['cloDn', 'loopDn']) if (T[key] && M.A[key]) notes.push({ key, s: T[key], to: Xm(M.A[key]) });
    // the conduit's name at the lower left (beta 7.18's place), clear of every line drawn (the ground's edge and its earth marks, the bend, the conduit), above the
    // title: the widest that fits, as high as it fits (30 mm at most); none fits: in the column with the others, its leader to the conduit nearer the end point
    const E0 = Xm([M.end[0], M.end[1]]), E1 = Xm([M.end[2], M.end[3]]), SG = []; for (const q of P) if (q.t === 'l') for (let i = 0; i + 1 < q.pts.length; i++) SG.push([q.pts[i], q.pts[i + 1]]);
    const hitB = (x0b, y0b, x1b, y1b) => SG.some(([a, b]) => { if (Math.max(a[0], b[0]) < x0b || Math.min(a[0], b[0]) > x1b || Math.max(a[1], b[1]) < y0b || Math.min(a[1], b[1]) > y1b) return false; const dx = b[0] - a[0], dy = b[1] - a[1]; let t0 = 0, t1 = 1;
      for (const [p0, d0, lo, hi] of [[a[0], dx, x0b, x1b], [a[1], dy, y0b, y1b]]) { if (Math.abs(d0) < 1e-12) { if (p0 < lo || p0 > hi) return false; continue; } let u0 = (lo - p0) / d0, u1 = (hi - p0) / d0; if (u0 > u1) [u0, u1] = [u1, u0]; t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) return false; } return true; });
    const hc = hk('cd'), pc = hc * 1.55, cdOwn = own('cd') ? mine('cd') : null; let cdL = null;
    const reWrap = (L0, f) => L0.flatMap((t) => (t.trim() ? f(t) : [t])); // (the user's lines, each one wider than its room broken at its spaces, as the plan's own)
    if (!cdOwn || cdOwn.length) for (const room of [40, 36, 32, 28, 24]) { const Lc2 = cdOwn ? reWrap(cdOwn, (t) => wrapW(t, room, hc)) : wrapW(T.cd, room, hc), w0 = tw(Lc2[0], hc), n = Lc2.length;
      for (let yt = 30; yt - (n - 1) * pc >= 13.5 && !cdL; yt -= 0.5) if (!Lc2.some((t, j) => hitB(1.5, yt - j * pc - 0.8, 2 + tw(t, hc) + 0.8, yt - j * pc + hc + 0.8)) && !hitB(2 + w0 + 0.5, yt + hc / 2 - 0.3, 2 + w0 + 3.4, yt + hc / 2 + 0.3)) cdL = { L: Lc2, yt, w0 };
      if (cdL) break; }
    if (!cdL && (!cdOwn || cdOwn.some((t) => t.trim()))) notes.push({ key: 'cd', s: T.cd, to: Xm(M.A.cd2) });
    // the leader: from the arrow's base at its part out to the label (a line whose first point stays at the part when the label is moved), the arrow at the part
    const lead = (key, from, at, ...rest) => { const uu = unit(from, at), ah = 1.7, aw = 0.45, b = add2(at, uu, -ah); P.push({ t: 'l', k: 'd', pts: [b, from, ...rest], closed: false, lb: key, ld: true }); P.push({ t: 's', k: 'd', pts: [at, [b[0] - uu[1] * aw, b[1] + uu[0] * aw], [b[0] + uu[1] * aw, b[1] - uu[0] * aw]], lb: key, ld: true }); LB[key] = { tip: [at[0], at[1]] }; };
    const N = notes.map((q) => { const h = hk(q.key); return { ...q, h, pitch: h * 1.55, L: own(q.key) ? reWrap(mine(q.key), (t) => wrap(t, h)) : wrap(q.s, h) }; }).filter((q) => q.L.some((t) => t.trim())).sort((p, q) => q.to[1] - p.to[1]); let y = H - 2;
    const Y = N.map((q) => { const hb = q.L.length * q.pitch; const top2 = Math.min(y, q.to[1] + hb / 2 + 1.2); y = top2 - hb - 1.6; return top2; });
    const under = E1[0] > x0 - 2 ? E1[1] + 3 : 0; // (the end point reaching under the column: the column above it)
    for (let i = N.length - 1, floor = under; i >= 0; i--) { const hb = N[i].L.length * N[i].pitch; if (Y[i] - hb < floor) Y[i] = floor + hb; floor = Y[i] + 1.6; }
    // ((beta 7.20, riser detail) several names whose parts are under the column (the pit, its closure and loop): the lowest one's leader straight down from under
    // its text, as before; the others' down the column's left side (the higher one further out), then to their part, so that no leader crosses a name
    const UC = N.map((q, i) => (q.to[0] > x0 - 2 ? i : -1)).filter((i) => i >= 0), colBot = N.length ? Math.min(...N.map((q, i) => Y[i] - q.L.length * q.pitch)) : 0;
    N.forEach((q, i) => { const xs0 = x0 + (q.sym ? 5.6 : 0), ku = UC.indexOf(i); q.L.forEach((t, j) => { if (t.trim()) P.push({ t: 'x', s: t, x: xs0, y: Y[i] - q.h - j * q.pitch, h: q.h, ha: 0, va: 0, lb: q.key }); }); // (a blank line: its room kept)
      if (q.sym) P.push({ t: 'b', name: q.sym, x: x0 + 2.4, y: Y[i] - q.h / 2, size: 4.4, lb: q.key });
      if (ku >= 0 && ku < UC.length - 1) { const ym = Y[i] - q.h / 2, gx = x0 - 3.2 - (UC.length - 2 - ku) * 1.2, yd = Math.max(q.to[1] + 2.5, colBot - 1.6); lead(q.key, [gx, yd], q.to, [gx, ym], [x0 - 0.8, ym]); return; }
      if (q.to[0] > x0 - 2) { const yb = Y[i] - q.L.length * q.pitch - 0.2, xb = Math.min(Math.max(q.to[0], x0 + 1), xs0 + Math.min(...q.L.filter((t) => t.trim()).map((t) => tw(t, q.h)))); lead(q.key, [xb, yb], q.to); return; } // (its part under it: from under its text)
      const ym = Y[i] - q.h / 2; lead(q.key, [x0 - 3.2, ym], q.to, [x0 - 0.8, ym]); });
    if (cdL) { const { L: Lc2, yt, w0: wl } = cdL, at = Xm(M.A.cd); Lc2.forEach((t, j) => { if (t.trim()) P.push({ t: 'x', s: t, x: 2, y: yt - j * pc, h: hc, ha: 0, va: 0, lb: 'cd' }); }); const ym = yt + hc / 2;
      lead('cd', [2 + wl + 3.2, ym], at, [2 + wl + 0.8, ym]); }
    // its title, underlined (%%u: as wide as the font draws it), and NOT TO SCALE under it ((beta 7.20, riser detail) the title's lines as written: upward from there)
    const tL = own('title') ? mine('title').filter((t) => t.trim()) : [T.title], hti = 2.8 * K * (HK.title > 0 ? HK.title : 1);
    tL.forEach((t, j) => P.push({ t: 'x', s: j ? t : `%%u${t.replace(/^%%u/i, '')}`, x: W / 2, y: 6.2 + (tL.length - 1 - j) * hti * 1.45, h: hti, ha: 1, va: 0, lb: 'title' }));
    const nts = one('nts', T.nts); if (nts) P.push({ t: 'x', s: nts, x: W / 2, y: 1.4, h: 2 * K * (HK.nts > 0 ? HK.nts : 1), ha: 1, va: 0, lb: 'nts' });
    return { w: W, h: H, P, cef: true, lbl: LB };
  }
  /** (stage 11, riser detail) beta 7.18's drawing (riserDraw draws with the CEF model; this one where the model is not loaded) */
  function riserDraw718(I, K) {
    K = K > 0 ? K : 1; const W = RISER_W, H = RISER_H, P = [], T = riserTexts(I), C = Math.cos(Math.PI / 6), Sn = 0.5, KW = Math.sqrt(1.5), ox = 24, oy = 56;
    const iso = (x, y, z) => [ox + (x - y) * C, oy + (x + y) * Sn + z], L = (k, pts, closed) => P.push({ t: 'l', k, pts: pts.map((q) => [q[0], q[1]]), closed: !!closed });
    const ell = (c, rx, ry, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)]); } return o; };
    const box = (k, cx, cy, hx, hy, z0, z1) => { // (an upright box seen from the front: its top, its three near edges down, its foot)
      const t = [iso(cx - hx, cy - hy, z1), iso(cx + hx, cy - hy, z1), iso(cx + hx, cy + hy, z1), iso(cx - hx, cy + hy, z1)]; L(k, t, true);
      L(k, [iso(cx - hx, cy + hy, z1), iso(cx - hx, cy + hy, z0), iso(cx - hx, cy - hy, z0), iso(cx + hx, cy - hy, z0), iso(cx + hx, cy - hy, z1)]); L(k, [iso(cx - hx, cy - hy, z1), iso(cx - hx, cy - hy, z0)]); return t; };
    const pk = I.poleEx ? 'e' : 'p', ZT = 2.6, ZG = 17.4, ZU = 30, ZC = 36, ZP = 48, zb = -8.6, rb = 2.8, rt = 2.1, rz = (z) => rb + (rt - rb) * Math.max(0, z) / ZP, e = 5.5;
    // the concrete encasement round the pole's foot (proposed), where it meets the ground marked on its two near faces
    box('p', 0, 0, e, e, zb, ZT); L('d', [iso(-e, e, 0), iso(-e, -e, 0), iso(e, -e, 0)]);
    // the pole from the encasement up (not to scale), its top; its foot's front half where it comes out of the concrete
    L(pk, [[ox - KW * rz(ZT), oy + ZT + 0.6], [ox - KW * rt, oy + ZP]]); L(pk, [[ox + KW * rz(ZT), oy + ZT + 0.6], [ox + KW * rt, oy + ZP]]);
    L(pk, ell([ox, oy + ZP], KW * rt, rt * Math.SQRT1_2, 0, 360, 36), true); L(pk, ell([ox, oy + ZT + 0.6], KW * rz(ZT), rz(ZT) * Math.SQRT1_2, 180, 360, 18));
    // the G.I. pipe against the pole on the conduit's side, its straps; the U-guard over it up to the cable, its straps; the cable on to the messenger
    const xp = ox + KW * (rz(ZT) + 1.05), rp = 1.15, ru = 1.75;
    L('p', [[xp - rp, oy + ZT], [xp - rp, oy + ZG]]); L('p', [[xp + rp, oy + ZT], [xp + rp, oy + ZG]]); L('p', ell([xp, oy + ZT], rp, rp * 0.45, 180, 360, 10));
    for (const z of [ZT + 3.8, ZT + 9.2, ZG - 1.2]) L('p', [[xp - rp - 0.5, oy + z - 0.35], [xp + rp + 0.5, oy + z - 0.35], [xp + rp + 0.5, oy + z + 0.35], [xp - rp - 0.5, oy + z + 0.35]], true);
    L('p', [[xp - ru, oy + ZG], [xp + ru, oy + ZG], [xp + ru, oy + ZU], [xp - ru, oy + ZU]], true); L('p', [[xp - ru + 0.55, oy + ZG], [xp - ru + 0.55, oy + ZU]]); L('p', [[xp + ru - 0.55, oy + ZG], [xp + ru - 0.55, oy + ZU]]);
    for (let z = ZG + 3.9; z < ZU - 0.8; z += 3.9) L('p', [[xp - ru - 0.5, oy + z - 0.35], [xp + ru + 0.5, oy + z - 0.35], [xp + ru + 0.5, oy + z + 0.35], [xp - ru - 0.5, oy + z + 0.35]], true);
    const pl = ox - KW * rz(ZC) - 0.4; L('p', [[xp, oy + ZU], [xp, oy + ZC - 2.4], [xp - 1.2, oy + ZC - 0.9], [ox, oy + ZC - 0.2], [pl, oy + ZC], [pl - 21 * C, oy + ZC + 21 * Sn]]); // (the cable: up the U-guard, round the pole, off along its aerial span)
    // the conduit under the ground from the encasement to the next point (one or more runs, side by side), and that point
    const to = I.to, R = Math.max(1, Math.min(4, I.cdR || 1)), a = (xp - ox) / (2 * C), Lc = 34, zc = -5.6, hy = to && to.kind === 'mh' ? 6.5 : to && to.kind === 'sb' ? 4.6 : 5.5;
    const xs = Array.from({ length: R }, (_, i) => a - i * 2.5), xc = (xs[0] + xs[R - 1]) / 2, yE = -e, y1 = -(e + Lc), yc = y1 - hy, d = [C, -Sn], n = [Sn, C], rc = 0.95;
    const pit = !!to && ['hh', 'mh', 'sb'].includes(to.kind), yEnd = (x) => (pit ? y1 + Math.max(0, x - (xc - hy)) + 0.4 : y1); // (into a pit: as far as it shows, then behind its near wall)
    for (const x of xs) { const A = iso(x, yE, zc), B = iso(x, yEnd(x), zc); for (const s of [-1, 1]) L('p', [[A[0] + n[0] * rc * s, A[1] + n[1] * rc * s], [B[0] + n[0] * rc * s, B[1] + n[1] * rc * s]]); L('p', ell(A, rc * 0.62, rc, 0, 360, 16), true); }
    let toAt = null, endTop = 30; // (where its name's leader points; the top of what is drawn there, for the names above it)
    if (to && (to.kind === 'hh' || to.kind === 'mh' || to.kind === 'sb')) { // a pit: its box down from the ground, its lid
      const k = to.ex ? 'e' : 'p', hx = hy; box(k, xc, yc, hx, hy, -11, 0.6); const m = 1.3; L(k, [iso(xc - hx + m, yc - hy + m, 0.6), iso(xc + hx - m, yc - hy + m, 0.6), iso(xc + hx - m, yc + hy - m, 0.6), iso(xc - hx + m, yc + hy - m, 0.6)], true);
      toAt = iso(xc + hx, yc, 0.6); endTop = iso(xc + hx, yc + hy, 0.6)[1];
    } else if (to && to.kind === 'pole') { // a pole: its foot, the conduit up into it
      const k = to.ex ? 'e' : 'p', c = iso(xc, yc, 0), zt = 15; L(k, [[c[0] - KW * 2.4, c[1] - 2], [c[0] - KW * 2.1, c[1] + zt]]); L(k, [[c[0] + KW * 2.4, c[1] - 2], [c[0] + KW * 2.1, c[1] + zt]]); L(k, ell([c[0], c[1] + zt], KW * 2.1, 2.1 * Math.SQRT1_2, 0, 360, 30), true);
      const B = iso(xc, y1, zc); L('p', [B, [c[0] + KW * 2.4 + 1, B[1]], [c[0] + KW * 2.4 + 1, c[1] + 4]]); toAt = [c[0] + KW * 2.2 + 0.2, c[1] + zt * 0.6]; endTop = c[1] + zt + 1.6;
    } else if (to) { // a site, an ODC or ODF: its pad, the conduit up out of the ground into it
      const k = to.ex ? 'e' : 'p'; box(k, xc, yc, 6.5, hy, 0, 2.2); const B = iso(xc, y1, zc), U = iso(xc, y1 - 1.2, 0.2); L('p', [B, [U[0], U[1] - 0.6], U]); toAt = iso(xc + 6.5, yc, 2.2); endTop = iso(xc + 6.5, yc + hy, 2.2)[1];
    } else { const B = iso(xs[0], y1, zc); L('p', [[B[0] - 1, B[1] - 1.6], [B[0] + 1, B[1] + 1.6]]); } // (no point known: its end cut off)
    // the ground line: the ground's two near edges, earth marks under them
    const g0 = iso(-14, 12, 0), g1 = iso(-14, yc - hy - 8, 0), g2 = iso(9, yc - hy - 8, 0); L('d', [g0, g1, g2]);
    for (const [A, B] of [[g0, g1], [g1, g2]]) { const len = dist2(A, B), u = unit(A, B); for (let s = 1.5; s < len - 0.5; s += 2.6) { const q = add2(A, u, s); L('d', [q, [q[0] - 1.2, q[1] - 1.5]]); } }
    const gr = deg(unit(g0, g1)); P.push({ t: 'x', s: 'GROUND LINE', x: g0[0] + 1.6 * Math.cos(gr * Math.PI / 180) - 0.9 * Math.sin(gr * Math.PI / 180), y: g0[1] + 1.6 * Math.sin(gr * Math.PI / 180) + 0.9 * Math.cos(gr * Math.PI / 180), h: 1.5 * K, ha: 0, va: 0, rot: gr });
    // the names, each with its leader (a short level line, then to its part, an arrow at the part): the pole's parts in a column at the right, top to
    // bottom in the order of their parts; the conduit's at the lower left
    const hT = 2 * K, pitch = hT * 1.55, x0 = 56, FW = 1.18, tw = (t) => arialW(t.replace(/%%c/g, 'Ø'), hT) * FW, wrapW = (s, w) => wrapLine(s.replace(/%%c/g, 'Ø'), w / FW, hT, false).map((t) => t.replace(/Ø/g, '%%c')), wrap = (s) => wrapW(s, W - x0 - 1.5); // (FW: room for a font wider than Arial, a template's SHX one)
    const notes = [{ s: T.pole, to: [ox + KW * rz(ZP - 6) + 0.2, oy + ZP - 6] }, { s: T.guard, to: [xp + ru + 0.2, oy + (ZG + ZU) / 2] }, { s: T.pipe, to: [xp + rp + 0.2, oy + (ZT + ZG) / 2 + 1] }, { s: T.enc, to: iso(e, -e, (ZT + zb) / 2 + 1) }];
    if (T.to && toAt) notes.push({ s: T.to, to: toAt, sym: to.sym || null });
    const lead = (from, at) => { const u = unit(from, at), ah = 1.7, aw = 0.45, b = add2(at, u, -ah); L('d', [from, b]); P.push({ t: 's', k: 'd', pts: [at, [b[0] - u[1] * aw, b[1] + u[0] * aw], [b[0] + u[1] * aw, b[1] - u[0] * aw]] }); };
    const N = notes.map((q) => ({ ...q, L: wrap(q.s) })).sort((p, q) => q.to[1] - p.to[1]); let y = H - 2;
    const Y = N.map((q) => { const hb = q.L.length * pitch; let top = Math.min(y, q.to[1] + hb / 2 + 1.2); y = top - hb - 1.6; return top; });
    const toTop = Math.max(toAt ? toAt[1] : 0, endTop) + 3;
    for (let i = N.length - 1, floor = toTop; i >= 0; i--) { const hb = N[i].L.length * pitch; if (Y[i] - hb < floor) Y[i] = floor + hb; floor = Y[i] + 1.6; } // (none over the point at the conduit's end: the column moves up)
    N.forEach((q, i) => { const xs0 = x0 + (q.sym ? 5.6 : 0); q.L.forEach((t, j) => P.push({ t: 'x', s: t, x: xs0, y: Y[i] - hT - j * pitch, h: hT, ha: 0, va: 0 }));
      if (q.sym) P.push({ t: 'b', name: q.sym, x: x0 + 2.4, y: Y[i] - hT / 2, size: 4.4 });
      if (q.to[0] > x0 - 2) { const yb = Y[i] - q.L.length * pitch - 0.2, xb = Math.min(Math.max(q.to[0], x0 + 1), xs0 + Math.min(...q.L.map(tw))); lead([xb, yb], q.to); return; } // (its part under it: from under its text)
      const ym = Y[i] - hT / 2; L('d', [[x0 - 0.8, ym], [x0 - 3.2, ym]]); lead([x0 - 3.2, ym], q.to); });
    { const Lc2 = wrapW(T.cd, 36), at = iso(xs[0], -(e + Lc * 0.45), zc - rc * 0.8), yt = 22;
      Lc2.forEach((t, j) => P.push({ t: 'x', s: t, x: 2, y: yt - j * pitch, h: hT, ha: 0, va: 0 })); const wl = tw(Lc2[0]), ym = yt + hT / 2;
      L('d', [[2 + wl + 0.8, ym], [2 + wl + 3.2, ym]]); lead([2 + wl + 3.2, ym], at); }
    // its title, underlined (%%u: as wide as the font draws it), and NOT TO SCALE under it
    P.push({ t: 'x', s: `%%u${T.title}`, x: W / 2, y: 6.2, h: 2.8 * K, ha: 1, va: 0 }); P.push({ t: 'x', s: T.nts, x: W / 2, y: 1.4, h: 2 * K, ha: 1, va: 0 });
    return { w: W, h: H, P };
  }
  /** (stage 11, riser detail) the drawing D (riserDraw) written by an Out writer (the detail page's paper, the plan's model space), its lower left corner
      at (x0, y0), s drawing units a printed mm. Z: { d, p, e: its layers; st: its texts' options (the kit's style); box(name): a block's box, null: none }.
      → the records written */
  function riserPut(out, D, x0, y0, s, Z) { // ((beta 7.20, riser detail) → [[its part (D.P), the record written]]; Z.skip: labels left out (hidden), Z.lc: { key: a label's colour })
    const X = (q) => [x0 + q[0] * s, y0 + q[1] * s], recs = [], col = (q) => (q.lb && Z.lc && Z.lc[q.lb] ? { color: Z.lc[q.lb] } : {});
    for (const q of D.P) {
      if (q.lb && Z.skip && Z.skip.has(q.lb)) continue;
      if (q.t === 'l') recs.push([q, out.lwpoly(Z[q.k], q.pts.map(X), { closed: q.closed, ...(q.dash && Z.lt ? { lt: Z.lt, lts: Z.ltk } : {}), ...col(q) })]); // ((beta 7.19, riser detail) what is below the ground and the AE cable dashed, as the CEF draws them)
      else if (q.t === 's') recs.push([q, out.solid(Z[q.k], q.pts.map(X), col(q))]);
      else if (q.t === 'x') { const p = X([q.x, q.y]); recs.push([q, out.text(Z.d, p[0], p[1], q.h * s, q.s, { ...Z.st, ha: q.ha, va: q.va, ...(q.rot ? { rot: q.rot } : {}), ...col(q) })]); }
      else if (q.t === 'b') { const bb = Z.box(q.name); if (!bb) continue; const sz = Math.max(bb[2] - bb[0], bb[3] - bb[1]), p = X([q.x, q.y]), r = out.insert(Z.d, q.name, p[0], p[1], { scale: q.size * s / (sz > 1e-9 ? sz : 1), center: true }); if (r) recs.push([q, r]); }
    }
    return recs;
  }

  /** (beta 7.19, riser detail) a white mask over the rectangle b [x0, y0, x1, y1] (model space), so that what is drawn under it does not show: a WIPEOUT (AutoCAD's
      own: the drawing's background colour on the screen, white on paper; its class added once), or where the drawing has no classes (an R12 one) a white
      SOLID (true colour white). The owner: "allow also if added on plan to be moved and filled white background covering the details below." */
  function maskOut(d, o, layer, b) {
    const C = d.sec('CLASSES');
    if (!C) { const q = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]; return o.solid(layer, q, { color: 255, tc: 0xFFFFFF }); }
    if (!C.raw.some(([c, v]) => c === 1 && v === 'WIPEOUT')) C.raw.push([0, 'CLASS'], [1, 'WIPEOUT'], [2, 'AcDbWipeout'], [3, 'WipeOut'], [90, I(127)], [91, I(0)], [280, I(0)], [281, I(1)]);
    const r = o.base('WIPEOUT', layer); r.push([100, 'AcDbWipeout'], [90, I(0)], [10, F(b[0])], [20, F(b[1])], [30, '0.0'], [11, F(b[2] - b[0])], [21, '0.0'], [31, '0.0'], [12, '0.0'], [22, F(b[3] - b[1])], [32, '0.0'], [13, '1.0'], [23, '1.0'],
      [340, '0'], [70, I(7)], [280, I(1)], [281, I(50)], [282, I(50)], [283, I(0)], [360, '0'], [71, I(2)], [91, I(5)], [14, '-0.5'], [24, '0.5'], [14, '0.5'], [24, '0.5'], [14, '0.5'], [24, '-0.5'], [14, '-0.5'], [24, '-0.5'], [14, '-0.5'], [24, '0.5'], [290, I(0)]);
    return o.add(r);
  }

  /* ---------------- the build ---------------- */
  // v2.32: new fiber red, existing fiber blue (the drafting rule); aerial dashed, underground solid
  const AE_ = (lw) => ({ layer: 'PROPOSED FOC AERIAL 6 CORE', color: 1, w: 0.7776, aerial: true, lw }), UG_ = (lw) => ({ layer: 'Proposed foc duct', color: 3, w: 0.7776, aerial: false, lw }); // v2.42.24: lw, the line weight by size (Balanced, 1/100 mm)
  const CABLE_STYLE = { L12: AE_(30), F12: AE_(30), F24: AE_(35), F48: AE_(40), F72: AE_(50), F144: AE_(60), CA12: AE_(30), CA24: AE_(35), CA48: AE_(40), CA72: AE_(50), CA144: AE_(60), U144: UG_(60), U288: UG_(70), CU12: UG_(30), CU24: UG_(35), CU48: UG_(40), CU72: UG_(50), CU144: UG_(60), /* 2.44.7: the conventional AE / UG cables */ '': { layer: 'PROPOSED FOC AERIAL 6 CORE', color: 1, w: 0.7776, aerial: true } };
  const PIN_ACI = { red: 1, navy: 5, green: 3, orange: 30 }; // v2.36: the colours of the app's marks and pins (AutoCAD colour numbers)
  /* v2.41: the user's drawing style (the app's Drawing style screen; these are the defaults). Colours are AutoCAD colour numbers
     (1 red, 2 yellow, 3 green, 4 cyan, 5 blue, 6 magenta, 7 white); 0 = by layer. Sizes in metres of the drawing (1:1100 on the
     GEO sheets: 1 m = 0.9 mm). */
  const NUM_STYLE = { color: 2, bcolor: 0, h: 3, d: 7, g: 2, leader: true, place: 'auto' }; // the number beside a point: text colour, circle colour (0 = as the text), text height, circle diameter (0 = none), distance from the point, leader line, first free spot / straight out from the road
  const ID_STYLE = { bold: false, color: 0, h: 2.5 }; // the IDs of NAPs, the ODC, handholes… (v2.40 and before: 2.5 m, by layer, not bold)
  const VIC_STYLE = { circle: 2, circleW: 7, route: 0, routeW: 16.5 }; // the vicinity map: the PROJECT AREA circle (yellow) and the route (0: by cable, red new / blue existing); widths per 1.5 km of map
  const TA_BLOCK = 'G-ESAA TELCO ARM'; // v2.42.1: the telco arm on the plan (from above); v2.42.2: and its twin 'G-ESAA TELCO ARM R' (TELCO turned round)
  /** beta 6.9: a pull-off's block (a square) and a cross-over's (a circle), a unit across ((templates, As-plan kit) here: the starting kit makes them too) */
  const JN_POLYS = { 'G-ESAA PULL-OFF': [{ pts: [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], closed: true, w: 0.14 }], 'G-ESAA CROSS-OVER': [{ pts: Array.from({ length: 32 }, (_, k) => [0.5 * Math.cos(k * Math.PI / 16), 0.5 * Math.sin(k * Math.PI / 16)]), closed: true, w: 0.14 }] };
  const ODC_H = 9, ODC_BLOCK = 'G-ESAA ODC'; // v2.41: the ODC cabinet on the plan: its block (an isometric view), 9 m high
  const pinColor = (p) => (p && p.color && PIN_ACI[p.color] != null ? PIN_ACI[p.color] : null);
  /** beta 3.7: the line from a site's point (from its mark's edge) to its tower drawn beside it: to the tower's base or its top,
      whichever is nearer (both on the tower's middle line, where the model is drawn). */
  const towerLead = (p, W) => {
    const A = [W.ax, W.ay], B = [W.ax, W.ay + 48 * W.k], q = Math.hypot(A[0] - p.E, A[1] - p.N) <= Math.hypot(B[0] - p.E, B[1] - p.N) ? A : B;
    const d = Math.hypot(q[0] - p.E, q[1] - p.N), e = d > 1.8 ? 0.9 / d : 0; return [[p.E + (q[0] - p.E) * e, p.N + (q[1] - p.N) * e], q];
  };
    /** beta 3.8: the curved planning arrow from a tower drawn away from its point to the point: from the side of its leg that faces
        the point (10 % up; its foot or top when the point is below or above it), bulging upward, a tapered shaft and a solid head whose
        tip stops 1.1 m short of the point. quads: the shaft as filled pieces (SOLID: 1, 2, 3, 4 = left, right, next left, next right). */
  /** beta 3.8: the site name and ID on the tower (Drawing style: On the tower): their size and the box of their mask. */
  const towerNameBox = (p, W0) => {
    const nm = String(p.siteName || p.poleId || ''); if (!nm) return null;
    const pla = String(p.plaId || ''), K = W0.k, X = 12.4 * K, cy = W0.ay + 48 * K * 0.27, g = W0.nu || 1, h = Math.max(1.5 / g, Math.min(2.6 / g, 2 * X * 0.95 / Math.max(1, arialW(nm, 1, true)))), hp = h * 0.8, two = !!pla; // (beta 4.8: nu: Tidy's finer grid)
    const hw = (Math.max(arialW(nm, h, true), two ? arialW(pla, hp, false) : 0) + h * 0.5) / 2 + 0.4, hh = two ? (h * 1.3 + hp * 1.3 + 0.8) / 2 : h * 0.8;
    return { nm, pla, h, hp, two, cy, yN: two ? cy + hp * 0.7 : cy, yP: cy - h * 0.7, box: [W0.ax - hw, cy - hh, W0.ax + hw, cy + hh] };
  };
  const towerArrow = (p, W0, nb) => {
      const K = W0.k, X = 12.4 * K, f = 0.1, side = p.E < W0.ax ? -1 : 1, beside = Math.abs(p.E - W0.ax) > X || !!(nb && nb.under && p.N < W0.ay); // (beta 7.3: its name under it: a point below it is reached from the side of its leg)
      let lx = W0.ax + side * (X * (1 - f) + 1.6 * K * f + 0.8); if (nb) lx = side < 0 ? Math.min(lx, nb.box[0] - 0.8) : Math.max(lx, nb.box[2] + 0.8); // (clear of the name on the tower)
      const A = beside ? [lx, W0.ay + 48 * K * f] : p.N < W0.ay ? [W0.ax, W0.ay - 0.8] : [W0.ax, W0.ay + 48 * K + 0.8], B = [p.E, p.N];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, TB = [W0.ax - X - 0.5, W0.ay - 0.5, W0.ax + X + 0.5, W0.ay + 48 * K + 0.5], inB = (q, b) => !!b && q[0] > b[0] && q[0] < b[2] && q[1] > b[1] && q[1] < b[3];
      const curve = (sg) => { const nx = -dy / L * sg, ny = dx / L * sg, C = [(A[0] + B[0]) / 2 + nx * L * 0.5, (A[1] + B[1]) / 2 + ny * L * 0.5], P = arwPts(A, B, C); return { P, C, ny, n: P.filter((q) => inB(q, TB) || inB(q, nb && nb.box)).length }; };
      const c1 = curve(1), c2 = curve(-1), pickC2 = c2.n < c1.n || (c2.n === c1.n && c2.ny > c1.ny); // (the bulge that keeps off the tower and its name; else upward)
      const cc = pickC2 ? c2 : c1; return { ...arwShape(cc.P, K, 1), from: A, A, B, C: cc.C, P: cc.P, bend: pickC2 ? -0.5 : 0.5 }; // ((beta 7.25, tower arrow) A, B, C, its curve (P) and how far it bends (C from the middle of A–B, of its length, to the left of A → B): for the user's edits)
    };
  /* (beta 7.25, tower arrow) The owner (on beta 7.24): "add a way to allow user to edit this arrow as well. sometimes it blocks data and cannot be edit..". The
     arrow's curve: a quadratic Bézier from A (its tail) to B (the point) by C, 81 points; its shape (arwShape): the shaft tapered from 0.3 m to 0.42 of its head's
     length, as 24 filled pieces (SOLID: 1, 2, 3, 4 = left, right, next left, next right), its head a solid triangle whose tip stops 1.1 m short of B; ws, the user's
     width (job.style scale: the shaft's and the head's widths times it). C from how far it bends (arwC: of the length of A–B, to the left of A → B; 0.5 as the plan
     bends it, 0 straight, the sign its side). The Drawing draws the same (dxfpdf.js planEdit, its own copy of these). */
  const arwPts = (A, B, C) => { const P = []; for (let i = 0; i <= 80; i++) { const t = i / 80; P.push([(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]]); } return P; };
  const arwC = (A, B, bend) => { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1; return [(A[0] + B[0]) / 2 - dy / L * L * bend, (A[1] + B[1]) / 2 + dx / L * L * bend]; };
  const arwShape = (P, K, ws) => {
    const N = 80, cum = [0]; for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const S0 = cum[N], at = (sv) => { let i = 1; while (i < N && cum[i] < sv) i++; const t = (sv - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), tx = P[i][0] - P[i - 1][0], ty = P[i][1] - P[i - 1][1], tl = Math.hypot(tx, ty) || 1; return { x: P[i - 1][0] + tx * t, y: P[i - 1][1] + ty * t, ux: tx / tl, uy: ty / tl }; };
    const hl = Math.min(4, Math.max(2.8, S0 * 0.26)) * Math.max(0.6, Math.min(1, K + 0.25)), hw = hl * 0.6 * ws, w0 = 0.3 * ws, w1 = hl * 0.42 * ws, sTip = S0 - 1.1, sBase = Math.max(0.5, sTip - hl), Lp = [], Rp = [];
    for (let i = 0; i <= 24; i++) { const q = at(sBase * i / 24), w = (w0 + (w1 - w0) * Math.pow(i / 24, 1.4)) / 2; Lp.push([q.x - q.uy * w, q.y + q.ux * w]); Rp.push([q.x + q.uy * w, q.y - q.ux * w]); }
    const b = at(sBase), t = at(sTip), quads = []; for (let i = 0; i < 24; i++) quads.push([Lp[i], Rp[i], Lp[i + 1], Rp[i + 1]]);
    return { quads, head: [[t.x, t.y], [b.x - b.uy * hw, b.y + b.ux * hw], [b.x + b.uy * hw, b.y - b.ux * hw]], mid: P.filter((q, i) => i % 4 === 0 && i <= N * 0.97) };
  };
  const CABLE_LWT = 70; // v2.36: 0.70 mm, about the template's 0.78 m wide cable at 1 : 1200 (v2.42.24: the most; each cable its size's, cabLw)
  const exLw = (c) => (c <= 12 ? 30 : c <= 24 ? 35 : c <= 48 ? 40 : c <= 72 ? 50 : c <= 144 ? 60 : 70); // an existing cable: by its size
  const cabLw = (cable, existing, cores) => (existing ? exLw(+cores || 12) : (CABLE_STYLE[cable] || CABLE_STYLE['']).lw || CABLE_LWT);
  const months = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
  const dateText = (d) => `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  const mtextEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}');

  /**
   * job: { pts: [{ id, poleId, el, status, mat, E, N, lat, lon, mloop, closureId, napId, nap, closure, siteName, plaId }],
   *        runs: [{ cable, pts: [[E, N], ...], ids: [...] }], spans: [{ a: [E, N], b: [E, N], len, cable, long, lenW, lenC }] (beta 7.5 / 2.45.7: lenW the length written on the span, lenC its UG civil length; none: Math.round(len)),
   *        roads: [{ cls: 'major' | 'minor' | 'path', name, pts: [[E, N], ...] }], roadsNote,
   *        values: { TOKEN: text | { sheet: text } }, maxSpan, mloopLen, cell (m, 440), date (Date),
   *        phPin: { [pointId]: [dE, dN] } (Drawing photos: a photo placed by hand, its centre that far in metres from its point as drawn),
   *        gridKeep: { origin: [E, N], n } ((beta 7.10, Plan kept) the grid kept with a plan edited on the Drawing: its GEO cells' origin, Tidy's split),
   *        (beta 7.10, Drawing labels) numPin: { [pointId]: [dE, dN] } (a number placed by hand: its centre from its point as drawn; (beta 7.13) Tidy: drawn
   *          on its own at the size it has in its pole's block, its dark shadow under it 0.08 of its own height off, as in the block),
   *        lblPin: { [pointId]: [dE, dN, deg] } (a pole's details placed by hand, the middle of their box from the pole as drawn: Standard its
   *          label stack at deg (none: level), Tidy its block (its number in it) as the block reads),
   *        cabPin: { [key]: { at: [dE, dN], rot } } (a cable's label placed by hand, key 'RUN n|a|b' or 'its words|a|b', a and b the ids of the
   *          span it names, sorted: the middle of its text that far from the middle of that span as drawn, turned rot degrees (none: along its
   *          cable beside it, else level); away from its cable, with the plan's arrow) }
   * returns { text, report } (report.photoAt: { [pointId]: { x, y, w, h, rot?, dp: [E, N], line: [[x, y], …] | null, how: 'auto' | 'by hand', cut?: [sheet names] } },
   *        where each photo went, in the points' metres; report.grid: { cell, geo: [E, N], n, sheets: [{ sheet, name, box, forPhoto? }], … };
   *        (beta 7.10, Drawing labels) report.movable: [{ id: 'num:<pointId>' | 'lbl:<pointId>' | 'cab:<key>' | 'ph:<pointId>', kind: 'number' | 'details' |
   *        'cable' | 'photo', box: [cx, cy, w, h, deg], anchor: [E, N], how: 'auto' | 'by hand', handles: [the DXF entities that draw it], … }]:
   *        every item the Drawing may move, where it is)
   *
   * (beta 7.11, Drawing tools; the contract with the app: the scratchpad's stage4-contract.md) every element of the plan, not only 7.10's four kinds:
   *   report.movable lists (always) the other elements first, in the order drawn, then 7.10's items (a parent before what it carries): pole:<pid> (a
   *   point's symbol: a pole, a pull-off or cross-over with its name, a handhole / manhole / service box with its ID and lat / long), site:<pid> (a
   *   tower and its mark at its point, an OLT, the ODC, an ODF; (beta 7.25) a tower's line or arrow to its point: tarr:<pid>, towerarrow, its part), sitelbl:<pid> (sitedetails: a tower's name and PLA ID beside it and its
   *   lat / long; the ODC's ID and lat / long; an ODF's label; an OLT's lat / long), sitename:<pid> (an OLT's name; a tower's name on the tower),
   *   nap:<pid> (its box or boxes and its ID), clo:<pid> (closure: its pentagon, crowded its line to its pole), clolbl:<pid> (closurelabel: PROPOSED
   *   CLOSURE and its arrow, an existing closure's ID), loop:<pid> (its "15m LOOP" text), span:<a>|<b> (a span's length; a, b its point ids sorted as
   *   strings), guy:<pid>[:n], gnd:<pid>[:n] (ground), arm:<pid>[:n] (an arm, the telco arm and its name, a riser; n from 2, in the order drawn),
   *   lm:<NAME>@<E>,<N> (landmark: its icon and name; E, N its place in whole metres), road:<NAME>#<n> (a street's name on the n-th GEO sheet, from
   *   1: once a sheet). Each DXF entity is one item's only; the cable, the roads, the grid, the loops' symbols and clamp tags are none's. Tidy: a pole's
   *   number is num:<pid> (block: true), its block's with lists it. Each item: { id, kind, box: [cx, cy, w, h, deg] (deg its own angle: a text's, a
   *   block's turn; a guy, grounding or arm: from its pole's drawn centre to its middle; a label's box its texts, not its line or arrow), anchor,
   *   how, handles, can: { move, rotate, about? (guy / ground / arm: its pole's drawn centre), scale, text, color, callout? (closurelabel),
   *   lead? (photo, details, number, cable, span, loop, closurelabel), status? { now: 'existing' | 'proposed', field: the job.pts field (status;
   *   on a pole: napOld, closureOld; an arm: armType (proposed) or armText (existing)), point } }, pole? (what hangs on a pole), with? (a pole:
   *   everything hanging on it; a site: its details and name; a Tidy block: its photo and number), span? ([a, b]), cut?, point?, name? }.
   *   anchor: a pole's or an OLT's, ODC's or ODF's surveyed place (job.pts E, N); a tower's details and name, its point; a tower: its point as drawn;
   *   a NAP, closure, guy, grounding, arm: its pole as drawn; a closure's label: its closure's middle; a loop: the loop's middle; a span's length:
   *   its cable's middle; a landmark: its place; a street's name: its GEO sheet's middle.
   * A cable label also gives spanPts (its own line on its span as drawn, from span[0] to span[1]) and tip (where its arrow points, when it has one).
   * job.pins { [id]: { at: [dE, dN], rot: deg, tip: 0..1 } }: tip (a cable label placed by hand, away from its line): its arrow's point that far along
   *   spanPts by length; at, the item's box middle at anchor + at (a pole, OLT, ODC, ODF: the point drawn there,
   *   as poleAt; a tower: its model there, the point kept, with its line or arrow to it; a guy, grounding, arm: no at); rot, its box's angle after
   *   (a guy, grounding, arm turned about its pole's drawn centre to point that way); (beta 7.25) a tower's arrow (tarr:<pid>): { from, to: [dE, dN] from
   *   its point (its tail, its tip), bend } (see arwPin; its width: job.style scale); 7.10's kinds: ph / num / lbl / cab pins with at go where
   *   phPin / numPin / lblPin / cabPin go (pins win; details and cable labels take rot there; none: level, as 7.10); rot alone, or a photo's or
   *   number's: turned where it is. Moved away from what it names: a span's length and a loop's text keep a thin line to it, a closure's label its
   *   arrow (drawn again). job.poleAt { [pointId]: [E, N] }: the point drawn exactly there (a pole within 6 m of a road edge: its cable in that
   *   road's lane), its spans, cable, labels, photo, number and attachments with it; report.drawnAt says so; the lat / long and the lengths written
   *   stay the record's (a copy of the point is drawn, the job is not changed).
   * job.style { [id]: { h, scale, bold, italic, color, lead, callout } }, job.styleKind { [kind]: the same } (the item's own wins, field by field): h its
   *   texts' size (a label from its middle; a symbol's texts each where it stands), scale a symbol's size (a guy, grounding, arm from where it meets
   *   its pole; a closure's bubble callout: its circle and pointer), bold / italic (an Arial style made for it, an MTEXT's own codes), color an AutoCAD colour for the whole item (a block: a copy of it in
   *   that colour), lead false: no line or arrow to what it names; job.leaders { photo, details, number }: false, none for every one of them.
   * job.cloStyle 'bubble' (or a closure label's own callout, or its kind's): each closure, proposed and existing, labelled with the owner's CAD callout
   *   (see bubDraw); 'arrow' or none: PROPOSED CLOSURE and its arrow, as before. job.pts cloSize (e.g. '72C') and cloFacing (a site's name): its lines.
   *
   * (beta 7.12, Drawing edit; the contract with the app: the scratchpad's stage5-contract.md) With none of job.text, job.notes and job.order (or them empty, or
   * naming nothing) the DXF is beta 7.11's, byte for byte. Taken at the end of the build (DT), in this order: the notes drawn, the texts written, styles,
   * pins, the lines to what items name (leaders), the notes moved last, then job.order.
   * job.leaders.photo false (or a photo's own style lead false, or styleKind.photo): no line from any pole photo to its pole, whatever placed it (near, further
   *   out, smaller, where it covers least, on the next sheet, by hand) and whatever its picture (the app's geotag stamp is in its JPEG); photoAt[id].line null.
   *   A closure's bubble label reads level wherever the plan puts it: only a pin's rot turns it.
   * report.movable[i].text: for every item with can.text, its lines as they read (MTEXT codes out; %%d °, %%c Ø, %%p ±), in reading order: its texts as
   *   groups (a TEXT; an MTEXT's lines; a block's shown attributes, in their order), the groups in rows top to bottom (a group whose top is within 0.45 of
   *   its height of a row's first: in that row) in the frame of its first text, each row left to right; a dark copy under a line (colour 250, the same
   *   words, a little off: a number's, a bubble's green lines') is not a line, it follows its line. An element's can.text: it had texts as the plan wrote
   *   them (so that texts left off can come back). report.movable[i].empty: nothing of it drawn (its texts left off, no symbol): handles [], its box kept.
   * job.text { [id]: [lines] } (plan only): line k's words in place of the item's line k, with its look (layer, colour, height, style, place; an MTEXT's
   *   line where its first letter was, its codes kept round it); lines the same as now: unchanged. More lines: below the last, with its look: an MTEXT's
   *   own new lines (\P, in its codes); after a TEXT or an attribute, a TEXT copied from it (an attribute's look; after its block's attributes), down by
   *   the spacing of the last two lines when alike (else 1.45 times its height), its shadow too. Fewer: the rest left off (a TEXT taken off with its
   *   shadow, an attribute emptied and hidden, an MTEXT's last lines). A blank line ('', spaces): a TEXT's or an attribute's left off (the others stay
   *   where they are), an MTEXT's kept empty. [] none; nothing of it left but its line or arrow: that goes too (a bubble keeps its circle). An MTEXT's
   *   first line stays where it was as lines come and go. Placed by the plan: its lines where they were (its box follows); one of beta 7.10's kinds
   *   placed by hand (pin at): its box's middle stays where it was put (a Tidy block's number and photo with it); the other kinds: their pin takes the
   *   edited box (its middle at anchor + at). A pole's details' line and a cable label's arrow keep their end at the edited edge; a closure label's
   *   arrow is drawn again; a bubble's lines are laid out again beside its pointer's tip as the plan lays them. °, Ø, ± written as %%d, %%c, %%p (an
   *   MTEXT's backslashes and braces escaped). report.closureLabels.bubbles[].lines: as written. An item with nothing drawn makes no sheet.
   * job.notes [{ id, kind: 'text' | 'photo', at: [E, N], rot, lines (or text, split at new lines), h, bold, italic, color, photo: { file, px, py }, size,
   *   lead: [E, N] }] (notesOf): drawn at the end, over the plan's own items (the last entities of the model space, before job.order), others not moved;
   *   layer G-ESAA NOTES (colour 7; frozen on the vicinity maps). A text: an MTEXT, its middle at `at` (attachment 5), style arial, turned rot, as high as
   *   the pole details (Standard job.poleStyle.idH, else 2.2 m; Tidy its labels' first line at its grid) times h (0.2–5), bold / italic as its codes
   *   ({\fArial|b1|i0|c0|p34;…}), color (1–255; none: by layer). A photo: as the plan's photos (IMAGE naming photo.file, e.g. NOTE_<id>.jpg, and its grey
   *   frame), its middle at `at`, size metres wide (none: the plan's photos' long side), turned rot about its middle. lead: a thin grey line from that
   *   point to the note's edge (after its pin; style lead false: none). In report.movable after the plan's other elements: id note:<id>, kind note |
   *   notephoto, anchor at, how 'by hand', can { move, rotate, scale, text, color (a text), delete: true, lead (with one) }, text (a text's lines);
   *   pins (at from `at`, rot) and styles (h; scale: a photo's size, a text's height; bold, italic, color, lead) on top. A cell no sheet prints under a
   *   note becomes a GEO sheet (build, as a photo placed by hand). A note without a place, a photo without its file or size, a text without words, an
   *   id met before: left out.
   * job.order [{ id, op: 'front' | 'forward' | 'backward' | 'back' }] (in order; an unknown id or op: none): the item's entities moved in the model space
   *   (their order IS the draw order): front last, back first, forward just after the last entity of the next item drawn after it whose box overlaps
   *   its box, backward just before the first one of the item before it that overlaps (none: as it was); an INSERT with its attributes and end (an
   *   attribute another item has stays with its INSERT). Items' places: their first entity. With a SORTENTSTABLE of the model space in the template
   *   (AutoCAD draws by it): the plan's entities given sort handles in that order (report.sortents). report.movable[i].z: the item's place in the draw
   *   order now (0: drawn first; null: nothing of it drawn), always.
   * (beta 7.12, the owner's "Closure and loop does not follow cable orientation… double check every plan element and ensure that it can be edit, delete
   * or update") A closure (clo:<pid>) and a loop's symbol (loopsym:<pid>, new; loop:<pid> stays its "15m LOOP") on the cable: report path (the cable
   *   through its pole as drawn: its spans on both sides as they run, from the side toward the homing) and along (its place on it, metres from the
   *   pole); job.pins[id].along (or a pin's at, taken to the nearest point of the path) slides it there, turned as the cable runs there (a closure as the
   *   plan turns one, a loop's circle on the same side); a closure's label and a loop's length go with it (one placed by hand: its pin from there); a
   *   closure taken off its pole joins the cable there. More elements: clamp:<pid> (a clamp tag, its callout its lead), msg:<pull-off>:<pole> (a
   *   messenger arm), msgtext:<pull-off>:<pole> (its EXTENDED MESSENGER), cabname:<first>|<last>#<n> (the cable's name along its run), cableline:<a>|<b>
   *   (each span's cable: path, colour and line weight only; lines: the plan's run line drawing it with other spans; handles: its own part once its
   *   look differs, the run line cut at its poles). style lw: a line's weight (1/100 mm). Owned by no item: the roads, their source's line, the grid,
   *   the vicinity map. report.movable[i].del: how the app deletes it ({ how: 'field', point, field, off, also? } a field of its pole's record; { how:
   *   'point', point } the record; { how: 'note' }; { how: 'hide' } left off the plan; none: a span's cable). job.hide [ids]: left off the plan (their
   *   lines and arrows too; a block's attribute hidden in it), still listed with hidden: true and their box ((beta 7.20, Drawing) job.hideKeep, the Drawing's
   *   preview only: listed hidden but kept in the drawing, for the Drawing to show faded or bring back at once). report.movable[i].src: for each text line,
   *   the record field it shows ({ point, field, line?: '{v}m LOOP'…, value?: 'CC-{v}' } or { span: [a, b], field: 'lenW' | 'runLbls', i? }) or null.
   *
   * (beta 7.14, Text format; the contract with the app: the scratchpad's stage6-contract.md §1; the owner: "add text editor (center line, left, or right , wrap
   * text and so on) . Add also a font style selection") job.style[id] / job.styleKind[kind] (the item's own wins, field by field) and a text note's own fields
   * (job.notes[i], between the two) take align ('left' | 'center' | 'right'), wrap (metres on the plan, > 0), spacing (0.5–3), font (a name of report.fonts)
   * and underline (true / false), on every item with texts. With none of them (or them as drawn, or not valid) the DXF is beta 7.13's, byte for byte.
   * Laid out after job.text and before the styles (h, bold, italic, colour), pins and leaders: wrap: each line broken at its spaces where it is wider, with
   *   the builder's own text measure (arialW, bold when bold, at the item's size after h; GeDxfTpl.wrapLine), a word wider whole; a TEXT's or attribute's
   *   other pieces TEXT copies of it after it (its shadow with each), an MTEXT's \P where it breaks; the rows below moved down to make room. spacing: the
   *   distance from each row to the next and an MTEXT's own (44) times it. align: in the frame of the item's first text, each line (a TEXT, a piece, an
   *   MTEXT as one) with its left edge, middle or right edge in line: TEXT / ATTRIB 72 = 0 / 1 / 2 and its point (11) at that end (its vertical alignment
   *   kept; 72 = 4 as 0 / 1 / 2 with 73 / 74 = 2; 72 = 3 / 5 only moved), MTEXT its attachment column (71) and its own \pxq…; codes. Then the texts moved
   *   together so the middle of their box is where it was (a closure's bubble: laid out beside its pointer's tip as the plan lays it, aligned in its box);
   *   a pole details' line and a cable label's arrow keep their end at the box's edge, a closure label's arrow is drawn again, a Tidy block's number moves
   *   with its first line. report.movable[i].text: the lines before wrapping (what the editor edits).
   * font, after the styles' bold and italic: TEXT / ATTRIB group 7 = the template's own style of that font, else a style added once ('G-ESAA <NAME>',
   *   bold / italic 'G-ESAA <NAME> B' | 'I' | 'BI': the bold / italic files of the app's TrueType fonts, a template font's own file, with the ACAD xdata
   *   family and flags; Arial: beta 7.11's 'G-ESAA ARIAL …'); MTEXT its codes \f<Family>|b…|i…|c0|p<pitch>; (a TrueType font) or \F<file>; (an SHX font),
   *   a text not in one wrapped in {…} (a template TrueType font of no known family: its style, the MTEXT's codes out). An SHX font: neither bold nor italic.
   * underline: %%u before a TEXT's or attribute's words (its shadow's too), \L … \l round an MTEXT's; false takes them out.
   * report.fonts [{ name, file, kind: 'ttf' | 'shx', from: 'template' | 'app', family? }]: the template's text styles (one per font file; its G-ESAA styles
   *   and shape files left out), then the app's (APP_FONTS) whose file it has not got. report.movable[i].fmt (every item with can.text): { align, font,
   *   spacing, wrap, underline, bold, italic } as drawn (those asked, else as its first text is; spacing 1, wrap 0 when not asked).
   *
   * (beta 7.15, Template look; the scratchpad's stage7-contract.md §3, §5) a client template's seed carries its look: the XRECORD 'G-ESAA_LOOK' of its root
   * dictionary (its group 1 strings joined: a JSON, written by dxfsynth.js), read by lookOf. Without one (the company's seed, the made-up ones), or one that
   * does not read, or one naming nothing the seed has: the DXF as beta 7.14's, byte for byte. With it:
   * text.style (bold: text.bold): every text the plan writes (TEXT, an attribute of its blocks, MTEXT, notes, its own blocks' and tables' texts) in that
   *   style, a bold one in its bold style (none: the main font's bold made once for a TrueType font, G-ESAA TEXT B…; an SHX font cannot be bold), an
   *   MTEXT's font codes the look's (\F<file>; an SHX font, \f<Family>|b…|i…|c0|p…; a TrueType one; a part's bold as it was); an item's own font (beta 7.14)
   *   still its own. text.scale (0.5–3): every item's texts that size (as an h of its own, times its style's: after placement, a label from its middle,
   *   a symbol's texts where they stand, a Tidy block's number with its block); the sheets' own texts, the grid's, the tables' as they are.
   * lw (1/100 mm): cable (the new cables' lines), cableExisting (the existing ones'), road (the roads' edges and paths), pole (a pole's symbol), symbol (a
   *   site's, a NAP's, a closure's, a loop's, a guying's, a grounding's, an arm's, a messenger arm, an HDD), leader (the open lines from a label, a number,
   *   a photo or a note to what it names); a class not given: as before. An INSERT gets the weight on itself (its block's ByBlock lines show it).
   * layers { the plan's layer: the client's }: every record the plan wrote (model and paper space) on the client's layer, at the end of the build; the
   *   vicinity map's, the key map's names', the grid's corner names' and the RTA legend's layers kept (the sheets turn them on and off); a viewport that
   *   froze a plan layer freezes its client layer too. report.lookLayers: the layers moved.
   * sheet.mm (paper mm per unit): a GEO, KEYMAP or VICINITY MAP sheet's SCALE from its own square viewport: 1 : view height / (its height × mm / 1000)
   *   (GEO 1:1,100, Tidy's finer grid 1:1,100 / n; the others to the hundred).
   */
  /** beta 4.8: Tidy: one grid for the whole plan, finer where the plan needs it: the template's cell, or 1/2, 1/3, 1/4 of it (job._grid),
      every GEO sheet at the same scale. Made at the first guess, then again with the next finer grid while labels find no place at
      1.8 / 1.3 mm or pole blocks sit over a road, kept where it leaves fewer (more sheets rather than a block over the road); and with
      the next coarser one where the first guess leaves none, so the cells are as large as they can be. From a copy of the job each time
      (the build moves some of its points, e.g. an ODF beside its tower). Standard: made once, as before. */
  const copyJob = (v) => (v instanceof Date ? new Date(v.getTime()) : Array.isArray(v) ? v.map(copyJob) : v && typeof v === 'object' && !ArrayBuffer.isView(v) ? Object.keys(v).reduce((o2, k) => { o2[k] = copyJob(v[k]); return o2; }, {}) : v);
  /** (beta 7.10, Plan kept) job.gridKeep { origin: [E, N], n }: the grid of a plan edited on the Drawing, kept with the project (its GEO cells' origin and, Tidy,
      its split n), so its sheets and their names stay; null when not given. */
  /** (beta 7.29, grid moved) job.gridOff [dE, dN] (metres) taken within one cell of size cell (-cell/2 … cell/2); none, or none to move: null */
  const gridOffOf = (job, cell) => { const g = job && job.gridOff; if (!Array.isArray(g) || g.length < 2 || !(cell > 0)) return null; const w = (v) => { const x = +v; if (!Number.isFinite(x)) return 0; let r = ((x % cell) + cell) % cell; if (r >= cell / 2) r -= cell; return Math.abs(r) < 1e-6 ? 0 : r; }, o = [w(g[0]), w(g[1])]; return o[0] || o[1] ? o : null; };
  const gridKeepOf = (job) => { const K = job && (job.gridKeep || (job.lock && job.lock.at && job.lock.grid)); return K && Array.isArray(K.origin) && K.origin.length === 2 && K.origin.every((v) => Number.isFinite(+v)) ? { origin: [+K.origin[0], +K.origin[1]], n: Math.max(1, Math.min(GRID_FIX_MAX, Math.round(+K.n) || 1)) } : null; };
  /** (beta 7.10, Plan kept) The plan, then again while a photo (one placed by hand, or one the plan put beside its sheet as its last resort), the line of a
      photo placed by hand or a point's symbol (a pole drawn beside its road over its cell's edge) is partly in a cell no GEO sheet prints: that
      cell becomes a GEO sheet (job._addCells), the grid as made (its origin, and Tidy's split), so nothing drawn is left off the printed sheets.
      With everything on a sheet (beta 7.9's plans but these): made once, as before, byte for byte. */
  function build(seedText, job) {
    if (!job) return buildOne(seedText, job);
    const j0 = copyJob(job); let r = buildGrid(seedText, job, j0), add = Array.isArray(j0._addCells) ? j0._addCells.slice() : [];
    for (let k = 0; k < 3 && r.report._offCells && r.report._offCells.length; k++) {
      add = add.concat(r.report._offCells); const nj = copyJob(j0); nj.gridOrigin = r.report.grid.geo.slice(); delete nj.gridOff; /* ((beta 7.29, grid moved) the grid as made: moved already) */ nj._addCells = add; if (nj.labels === 'tidy') nj._grid = r.report.grid.n;
      const r2 = buildOne(seedText, nj), T0 = r.report.tidy && r.report.tidy.grid; if (T0 && r2.report.tidy) r2.report.tidy.grid = { ...r2.report.tidy.grid, mode: T0.mode, overMax: T0.overMax, overSheets: T0.overSheets, tried: T0.tried };
      if (r.report.grid && r.report.grid.base) { Object.assign(r2.report.grid, { base: r.report.grid.base, off: r.report.grid.off }); if (r.report.lock && r2.report.lock) r2.report.lock.grid = r.report.lock.grid; } // ((beta 7.29, grid moved) the grid as the plan puts it, kept: the offset added once
      if (!job._grid) delete r2.report._grid; r = r2;
    }
    if (r.report._offCells && r.report._offCells.length) r.report.notes.push(`Photos, poles or items placed by hand drawn partly where no GEO sheet prints (${r.report._offCells.length} cell${r.report._offCells.length === 1 ? '' : 's'}): check them on the Drawing`); // (not seen: a sheet added each time puts what is drawn there on it)
    delete r.report._offCells; return r;
  }
  /** build without the cells added for photos: Standard, made once; Tidy, at the grid found best (j0: a copy of the job as given). */
  function buildGrid(seedText, job, j0) {
    const GK = gridKeepOf(job);
    if (job.labels !== 'tidy' || job._grid) return buildOne(seedText, job);
    const at = (n) => { const nj = copyJob(j0); nj._grid = n; return buildOne(seedText, nj); }, G = (r) => r.report._grid, tried = [];
    /* beta 6.0 (the owner: "allow one or two blocks"): a grid is good enough when every label has a free place (nothing over anything)
       and no GEO sheet has more than 2 pole blocks over a road (they cover nothing else, and are listed under the Drawing checks);
       finer only beyond that. ok: good enough; worse: more labels without a place, or as many and more blocks over a road past the
       2 a sheet may keep. The user's own split (Drawing style › Grid): made once at that split. */
    const fix = Math.round(+((job.gridStyle || {}).split) || 0), ok = (g) => !g.bad && !g.ov && !g.overX && !g.lead, sc = (g) => [g.bad + (g.ov || 0) + (g.lead || 0), g.overX], /* (beta 6.0: a pole's block that needs its line counts as bad, unless lines are allowed) */ worse = (a, b) => { const x = sc(a), y = sc(b); return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]); };
    const info = (g) => ({ n: g.n, cell: g.cell, sheets: g.sheets, bad: g.bad, over: g.over, overMax: g.overMax, textsOver: g.ov || 0, photosAway: g.phFar || 0, photosAwayMax: g.phFarMax || 0, blocksWithLine: g.leadAll || 0 });
    let r;
    if (GK) { r = at(GK.n); tried.push(G(r)); } // ((beta 7.10, Plan kept) the plan edited on the Drawing: at the split it was edited at, once)
    else if (fix >= 1) { r = at(Math.min(GRID_FIX_MAX, fix)); tried.push(G(r)); }
    else {
      r = buildOne(seedText, job); tried.push(G(r));
      if (G(r).n > 1 && ok(G(r))) for (let n = G(r).n - 1; n >= 1; n--) { const r2 = at(n); tried.push(G(r2)); if (!ok(G(r2))) break; r = r2; } // (coarser while good enough)
      else for (let n = G(r).n + 1; n <= GRID_MAX && !ok(G(r)); n++) { const r2 = at(n); tried.push(G(r2)); if (worse(G(r), G(r2))) r = r2; } // (finer until one is good enough, keeping the best)
    }
    if (r.report.tidy) r.report.tidy.grid = { ...r.report.tidy.grid, mode: GK ? 'kept' : fix >= 1 ? 'fixed' : 'auto', overMax: G(r).overMax, overSheets: G(r).overSheets, tried: tried.map(info) };
    delete r.report._grid; return r;
  }
  function buildOne(seedText, job) {
    centerCache.clear();
    /* (beta 7.11, Drawing tools) job.pins { [id]: { at, rot, tip } } (see the job above): the ones of beta 7.10's kinds go where 7.10's pins go (pins win), the
       others are taken at the end of the build (DT). job.poleAt { [pointId]: [E, N] } and pins['pole:<id>' | 'site:<id>'].at (from its surveyed place;
       a tower's: its model only, see towerAt): the point drawn there, from a copy of it (and of its spans), so the job given is not changed. */
    const PINS = pinsOf(job), H0 = handAtOf(job, PINS);
    if (H0.size) job = { ...job, pts: job.pts.map((p) => (H0.has(String(p.id)) ? { ...p, E: H0.get(String(p.id))[0], N: H0.get(String(p.id))[1], handAt: [+p.E, +p.N] } : p)), spans: (job.spans || []).map((s) => (H0.has(String(s.ia)) || H0.has(String(s.ib)) ? { ...s, a: H0.has(String(s.ia)) ? H0.get(String(s.ia)).slice() : s.a, b: H0.has(String(s.ib)) ? H0.get(String(s.ib)).slice() : s.b } : s)) };
    const jPh = pinMerge(job.phPin, PINS, 'ph', (v) => v.at), jNum = pinMerge(job.numPin, PINS, 'num', (v) => v.at), jLbl = pinMerge(job.lblPin, PINS, 'lbl', (v) => [v.at[0], v.at[1], ...(v.rot != null ? [v.rot] : [])]), jCab = pinMerge(job.cabPin, PINS, 'cab', (v) => ({ at: v.at, ...(v.rot != null ? { rot: v.rot } : {}), ...(v.tip != null ? { tip: v.tip } : {}) }));
    const d = new Doc(seedText);
    d.keepRaster = true; const clean0 = clean(d); d.keepRaster = false; // v2.42.8: the template repaired before it is filled (its picture settings kept for the photos)
    const oldBlocks = purgeOld(d);
    let S = structure(d);
    const FONTS = fontsOf(d); // ((beta 7.14, Text format) the template's fonts (as cleaned) and the app's, before the plan adds styles of its own)
    const LOOK = seedText.indexOf('G-ESAA_LOOK') >= 0 ? lookOf(d, S) : null; if (LOOK) d.look = LOOK; // ((beta 7.15, Template look) a client template's look: the Out writers and the end of the build follow it)
    const LKW = (k) => (LOOK && LOOK.lw[k] != null ? LOOK.lw[k] : null), seedH = LOOK ? new Set(d.byHandle.keys()) : null; // (its line weight for a class; the seed's own records, for its layers below)
    { const SK = S.layouts.find((L) => L.name === 'STYLE KEY'); if (SK) S = dropSheet(d, S, SK); } // ((templates, As-plan kit) a template's STYLE KEY sheet is the drafter's: not the plan's)
    const KIT0 = kitRead(d), KIT = KIT0.any ? KIT0 : null; // ((templates, As-plan kit) what the template has of the kit; none: as before, byte for byte)
    if (KIT) d.kitS = new Set(Object.values(KIT.text).flatMap((K) => [K.style, ...(K.boldF ? [K.boldF.style] : [])]).map((n) => n.toUpperCase())); // (the Out writers keep a kit style: the kit wins over the look)
    const PBTS0 = S.blocks.has('G-ESAA P-BTS'); // ((templates, As-plan kit) a template's own new tower (the starting kit's): its look kept, not made red)
    const KMOV = new Map(); // ((templates, As-plan kit) each kit layer: the layers its lines were on before (the sheets' viewports below))
    /** (templates, As-plan kit) a line of the kit's kind k (its layer's name) on the template's layer of that name, BYLAYER: its layer and options (its colour
        and line type the layer's, keep: its own colour kept; its weight the layer's unless the layer's is Default, -3: its own kept); no such layer: as given */
    const kitLine = (k, layer, o2, keep) => { const L = KIT && KIT.layers[k]; if (!L) return [layer, o2]; const x = { ...(o2 || {}) }; if (!keep) { delete x.color; delete x.tc; } delete x.lt; if (L.lw !== -3) delete x.lwt; (KMOV.get(L.name) || KMOV.set(L.name, new Set()).get(L.name)).add(layer); return [L.name, x]; };
    /** (templates, As-plan kit) the texts no element of the plan holds (the sheets' tables, their names): a kit text style's options over o2 (its style, width
        factor, slant), and its height in paper units (u: paper units a mm; an annotative style's mm, else as given) or metres (pk: printed mm a metre), 0: none */
    const kitT = (k, o2) => { const K = KIT && KIT.text[k]; return K ? { ...o2, style: K.style, ...(Math.abs(K.wf - 1) > 1e-9 ? { wf: K.wf } : {}), ...(K.obl ? { obl: K.obl } : {}) } : o2; };
    const kitH = (k, u, pk) => { const K = KIT && KIT.text[k]; return K && K.h > 0 ? (K.annot ? (pk ? K.h / pk : K.h * u) : K.h) : 0; };
    const ldr = (layer, pts) => { const [kl, ko] = kitLine('PLAN LEADER', layer, { color: 8 }); return [kl, pts, ko]; }; // ((templates, As-plan kit) a thin line to what a label names: [layer, its points, its options])
    const kitLw = (r) => !!(KIT && Object.values(KIT.layers).some((L) => L.name === get(r, 8) && L.lw !== -3)); // (a line BYLAYER on a kit layer with a weight: no other weight on it)
    if (!S.layouts.some((L) => L.name === 'GEO')) throw new Error('This is not the G-eSAA drawing template: it has no GEO sheet');
    if (!/@@\w+@@/.test(seedText)) throw new Error('This drawing template has no @@ fields: load the prepared seed (G-eSAA_seed…dxf), not the original template');
    const cell0 = job.cell || 440, viewH0 = job.viewH || cell0, pts = job.pts || [], spans = job.spans || [], runs = job.runs || [];
    const rep = { sheets: [], cells: [], blanks: [], counts: {}, notes: [] };
    rep.fonts = FONTS.map((f) => ({ name: f.name, file: f.file, kind: f.kind, from: f.from, ...(f.family ? { family: f.family } : {}) })); // ((beta 7.14, Text format) what the text editor offers)
    /* (beta 7.21, fast edits) The owner (1 Dec, on beta 7.20): "edit on drawings: is there a much better way that the editing simply works fast enough without
       recalculation or redrawing the plan so much and eating time?"; asked, "Yes, keep everything in place": once the plan is edited on the Drawing, everything the
       plan placed stays where it is. job.lock { v: 1, at: { [key]: place } } (the app keeps it per project, from the plan shown when the first edit was made): each
       place the plan worked out (a pole's details, its number and photo, a span's length, a cable's label, a closure's label, a loop's text, a street's name, the
       tower, the riser detail…, key: the item's id, or what was looked for) is taken as it was instead of being looked for again: either which of the places
       tried it took (i: its index of `of` tried; n: how much it covered) or where it went (an: the point it is measured from as drawn then; drawn elsewhere now,
       it goes as far), so an edit moves nothing else and the plan is made sooner. One with no place kept (a new point's) is placed as before, round what is
       there. report.lock: this plan's places (the kept ones as taken, the others as found), for the next. Without job.lock: as before, byte for byte. */
    const LKI = job.lock && typeof job.lock === 'object' && job.lock.at && typeof job.lock.at === 'object' ? job.lock.at : null;
    const LKO = LKI ? { ...LKI } : {}; rep.lock = { v: 1, at: LKO };
    /** (beta 7.21) a place kept for key: { v (as kept), d (how far its anchor moved since: an, the anchor now; [0, 0] when it has not) }, or null */
    const lkGet = (key, an) => { const v = LKI ? LKI[key] : null; if (!v || typeof v !== 'object') return null; const a0 = v.an; return { v, d: an && Array.isArray(a0) ? [an[0] - a0[0], an[1] - a0[1]] : [0, 0] }; };
    const lkPut = (key, v) => { LKO[key] = v; return v; };
    /** (beta 7.21) a point kept, moved by d (unmoved: itself, so the plan is the same to the last digit) */
    const lkSh = (q, d) => (q && (d[0] || d[1]) ? [q[0] + d[0], q[1] + d[1]] : q);
    /** (beta 7.21) one of the places cands tried for an item, as kept (the same index of as many tried; with n, how much it covered, as found), else
        found (f: one of cands, or a copy of one with n) and kept; key: the item's id (and what it is) */
    const lkPick = (key, cands, f) => {
      const L = LKI ? LKI[key] : null;
      if (L && Number.isInteger(L.i) && L.of === cands.length && L.i < cands.length) { LKO[key] = L; if (L.i < 0) return null; const c = cands[L.i]; return L.n != null ? { ...c, n: L.n } : c; }
      const c = f(); if (!c) { LKO[key] = { i: -1, of: cands.length }; return c; }
      let i = cands.indexOf(c); if (i < 0) i = cands.findIndex((x) => x.boxes === c.boxes);
      if (i < 0) delete LKO[key]; else LKO[key] = { i, of: cands.length, ...(c.n != null ? { n: c.n } : {}) }; return c; // (one not of cands: looked for again next time)
    };
    /* beta 4.8: Tidy: the grid's cell, the template's or 1/2, 1/3, 1/4 of it (NU), the same for the whole plan: every GEO sheet shows one cell
       at NU times the template's scale, and the texts, symbols, numbers and photos drawn in metres are NU times smaller, so they print the
       same (the first line of a pole's block 1.8 mm high on the A3 PDF, the other lines 1.3 mm). job._grid: the one to use (see build);
       else a first guess by how crowded the busiest part of the plan is: the area its poles' blocks need against the room round them. */
    const NU = job.labels !== 'tidy' ? 1 : job._grid > 0 ? Math.min(GRID_FIX_MAX, Math.round(job._grid)) : (() => {
      const L0 = S.layouts.find((x) => x.name === 'GEO'), vp0 = L0 ? layoutEnts(d, S, L0).filter((e) => typ(e) === 'VIEWPORT').sort((a, b) => num(b, 40, 0) * num(b, 41, 0) - num(a, 40, 0) * num(a, 41, 0)).find((e) => Math.abs(num(e, 40, 0) - num(e, 41, 0)) < 1) : null;
      let K0 = 0.62; if (vp0 && viewH0 > 0) { const s0 = num(vp0, 41, 0) / viewH0, a0 = num(L0.rec, 44, 420), b0 = num(L0.rec, 45, 297), ww = num(L0.rec, 140, 0) - num(L0.rec, 48, 0), wh = num(L0.rec, 141, 0) - num(L0.rec, 49, 0), k0 = ww > 1 && wh > 1 ? Math.min((ww >= wh ? Math.max(a0, b0) : Math.min(a0, b0)) / ww, (ww >= wh ? Math.min(a0, b0) : Math.max(a0, b0)) / wh) : 1; if (s0 * k0 > 0.05 && s0 * k0 < 20) K0 = s0 * k0; }
      const tt = Array.isArray(job.tidyText) ? job.tidyText : [1.8, 1.3], l1 = tt[0] / K0, sm = tt[1] / K0, hb = l1 * 1.4 + 3.6 * 1.45 * sm, ph = Object.keys(job.photos || {}).length > 0 && job.markMode !== 'num';
      const wB = 2.1 * l1 + 0.5 + Math.max(arialW('0000000 · CC', l1), arialW('000.000000°', sm)) * 1.12 + (ph ? 0.8 + 0.75 * Math.min(hb, 10) : 0), aB = (wB + 2) * (hb + 2); // (a pole's block, its photo beside it, and the room round it)
      const byCell = new Map(); for (const p of pts) if (p.el === 'Pole') { const kk = `${Math.floor(p.E / cell0)},${Math.floor(p.N / cell0)}`; (byCell.get(kk) || byCell.set(kk, []).get(kk)).push(p); }
      let n0 = 1;
      for (const [kk, P] of byCell) {
        if (P.length < 8) continue;
        const [i, j] = kk.split(',').map(Number), x0 = i * cell0, y0 = j * cell0, R2 = 22 * 22, G = new Map(); P.forEach((p) => { const g = `${Math.floor((p.E - x0) / 22)},${Math.floor((p.N - y0) / 22)}`; (G.get(g) || G.set(g, []).get(g)).push(p); });
        let n = 0; for (let x = x0 + 2.5; x < x0 + cell0; x += 5) for (let y = y0 + 2.5; y < y0 + cell0; y += 5) { const gx = Math.floor((x - x0) / 22), gy = Math.floor((y - y0) / 22); let hit = false; for (let a = -1; a <= 1 && !hit; a++) for (let b = -1; b <= 1 && !hit; b++) for (const q of G.get(`${gx + a},${gy + b}`) || []) if ((q.E - x) * (q.E - x) + (q.N - y) * (q.N - y) < R2) { hit = true; break; } if (hit) n++; }
        const U = n * 25 * 0.7, A1 = P.length * aB; let k = 1; while (k < GRID_MAX && A1 / (k * k) > GRID_FILL * U) k++; // (the area the blocks need, against the room round the poles)
        n0 = Math.max(n0, k);
      }
      return n0;
    })();
    const cell = cell0 / NU, viewH = viewH0 / NU;
    if (!pts.length) throw new Error('Nothing to draw: the project has no records');
    /* 1. the grid: 440 m cells placed so the route uses as few sheets as it can and keeps away from the sheet edges
       (job.gridOrigin [E, N] fixes it instead); the cells the route uses, in route order */
    // v2.38: the project's places (points more than 1 km apart): each has its own vicinity map and key map
    // v2.42.26: an ODF at a tower site (its pin within 45 m of the tower) drawn beside the tower, never over it: job.odfPlace auto (the
    //           side its cable comes from), left, right or below; the cable ends at it (the span lengths stay as surveyed); its label in step 9
    // beta 3.7: each tower where it covers nothing. The tower model is about 25 m wide and 48 m tall (at 1:1100), from its base up.
    //           At its point when that covers no other point (pole, box, site…), no other cable and no other tower; else beside or
    //           below its point, with a thin line to the point and a small mark there; at 3/4 or 1/2 size only when no full-size place
    //           is free. The cable still ends at the point; the tower's name and its ODF follow the tower (job.towerPlace 'site' keeps
    //           every tower at its point, as before).
    const towerAt = new Map(), arrowOf = new Map(); let towerFit = null, lkTw = null; // ((beta 7.21, fast edits) lkTw: the towers' places kept, once fitted) // (beta 3.8: placed again inside its point's sheet once the grid is known; the towers' arrows)
    { const TW = 12.4, TH = 48, list = pts.filter((p) => p.el === 'Site' && !/olt/i.test(p.siteKind || '')), done0 = [], keep = job.towerPlace === 'site';
      const segs = spans.filter((sp) => sp.a && sp.b).map((sp) => ({ a: sp.a, b: sp.b, ia: String(sp.ia), ib: String(sp.ib) }));
      const roadsL = (job.roads || []).filter((r) => r && r.pts && r.pts.length > 1);
      const clip = (a, b, x0, y0, x1, y1) => { // the length of segment a-b inside the box (Liang-Barsky)
        const dx = b[0] - a[0], dy = b[1] - a[1]; let t0 = 0, t1 = 1;
        for (const [pp, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
          if (pp === 0) { if (q < 0) return 0; continue; }
          const r = q / pp; if (pp < 0) { if (r > t1) return 0; if (r > t0) t0 = r; } else { if (r < t0) return 0; if (r < t1) t1 = r; }
        }
        return Math.max(0, t1 - t0) * Math.hypot(dx, dy);
      };
      /** beta 3.8: Wc [x0, y0, x1, y1]: only places inside it (the GEO sheet of the point, 2 m in), a place past it moved inside;
          odfFixed: the tower's ODFs already drawn beside its point (they are then points like the others); done: the other towers. */
      const placeT = (T, Wc, odfFixed, done) => {
        const id = String(T.id), others = pts.filter((q) => q !== T), odfNear = (q) => !odfFixed && q.el === 'ODF' && Math.hypot(q.E - T.E, q.N - T.N) < 45, odfIds = new Set(others.filter(odfNear).map((q) => String(q.id)));
        const inW = (b) => !Wc || (b[0] >= Wc[0] - 1e-6 && b[1] >= Wc[1] - 1e-6 && b[2] <= Wc[2] + 1e-6 && b[3] <= Wc[3] + 1e-6);
        const near = others.filter((q) => Math.abs(q.E - T.E) < 120 && Math.abs(q.N - T.N) < 160), sg = segs.filter((g) => Math.min(g.a[0], g.b[0]) < T.E + 120 && Math.max(g.a[0], g.b[0]) > T.E - 120 && Math.min(g.a[1], g.b[1]) < T.N + 160 && Math.max(g.a[1], g.b[1]) > T.N - 160);
        const cost = (ax, ay, k, atSite) => {
          const x0 = ax - TW * k - 0.6, x1 = ax + TW * k + 0.6, y0 = ay - 0.6, y1 = ay + TH * k + 0.6; let c = 0, hard = 0;
          const gy0 = y0 - SITE_GH * k, M = SITE_ROOM * k; // (beta 7.3: its name and lat / long under it; the room round it the poles' labels and photos need)
          for (const q of near) { // a point under the tower (3 m round its symbol), or so close its labels have no room (8 m)
            if (atSite && odfNear(q)) continue; // (its ODF is then drawn beside it)
            const dx = Math.max(x0 - q.E, 0, q.E - x1), dy = Math.max(y0 - q.N, 0, q.N - y1), d = Math.hypot(dx, dy);
            if (d < 3) { c += 100; hard++; } else if (d < 8) c += 10; else if (d < 8 + M) c += 3; // (beta 7.3: a pole a little further: its block and photo beside it)
            if (q.E > x0 && q.E < x1 && q.N > gy0 && q.N < y0) c += 10; // (beta 7.3: a point where its name goes)
          }
          for (const g of sg) { if (atSite && (g.ia === id || g.ib === id || odfIds.has(g.ia) || odfIds.has(g.ib))) continue; /* (its own cable ends under it at its point; its ODF's cables go with the ODF beside it) */ c += clip(g.a, g.b, x0, y0, x1, y1) * 3;
            c += clip(g.a, g.b, x0, gy0, x1, y0) * 2 + Math.max(0, clip(g.a, g.b, x0 - M, gy0 - M, x1 + M, y1 + M) - clip(g.a, g.b, x0, gy0, x1, y1)) * 0.3; } // (beta 7.3: another cable where its name goes, or close round it: open ground first)
          for (const r of roadsL) for (let i = 1; i < r.pts.length; i++) { const L = clip(r.pts[i - 1], r.pts[i], x0, gy0, x1, y1); if (L) c += L * 0.05; }
          for (const b of done) if (!(x1 < b[0] || x0 > b[2] || y1 < b[1] || gy0 > b[3])) { c += 300; hard++; }
          return { c, hard, box: [x0, gy0, x1, y1] }; // (beta 7.3: with its name under it, inside its sheet too)
        };
        const k1 = 1 / NU; let best = { ax: T.E, ay: T.N, k: k1, moved: false, ...cost(T.E, T.N, k1, true) }; const at0 = best.c; // (beta 4.8: Tidy: on a finer grid, as much smaller)
        if (!inW(best.box)) best = { ...best, c: Infinity };
        if (keep && Wc && best.c === Infinity) for (const [k, kc] of [[0.75 * k1, 25], [0.5 * k1, 60]]) { const r = cost(T.E, T.N, k, true); if (inW(r.box) && r.c + kc < best.c) best = { ax: T.E, ay: T.N, k, moved: false, ...r, c: r.c + kc }; } // (kept at its point: smaller there)
        if (keep && best.c === Infinity) best = { ax: T.E, ay: T.N, k: k1, moved: false, ...cost(T.E, T.N, k1, true) };
        if (!keep && best.c > 0.5) {
          const cands = [];
          for (const [k, kc] of [[k1, 0], [0.75 * k1, 25], [0.5 * k1, 60]]) {
            const w = TW * k, h = TH * k;
            if (k < 1) cands.push([T.E, T.N, k, kc]); // smaller, at its point
            for (const g of [3, 9, 17, 27]) { // beside it (base level with the point, the point at its middle, the top level with it), then below it
              for (const sx of [1, -1]) for (const by of [0, -h / 2, -h]) cands.push([T.E + sx * (w + g), T.N + by, k, kc + g * 0.5 + (by ? 2 : 0)]);
              cands.push([T.E, T.N - h - g, k, kc + g * 0.5 + 3]);
              for (const sx of [1, -1]) cands.push([T.E + sx * (w + g), T.N - h - g, k, kc + g * 0.7 + 4]);
            }
          }
          if (Wc) for (const [ax, ay, k, kc] of cands.slice()) { // beta 3.8: a place past the sheet's edge, moved inside it
            const x0 = ax - TW * k - 0.6, x1 = ax + TW * k + 0.6, y0 = ay - 0.6 - SITE_GH * k, y1 = ay + TH * k + 0.6, dx = Math.max(Wc[0] - x0, 0) - Math.max(x1 - Wc[2], 0), dy = Math.max(Wc[1] - y0, 0) - Math.max(y1 - Wc[3], 0); // (beta 7.3: its name under it too)
            if (dx || dy) cands.push([ax + dx, ay + dy, k, kc + 5 + Math.abs(dx) * 0.5 + Math.abs(dy) * 0.5]);
          }
          for (const [ax, ay, k, kc] of cands) {
            const r = cost(ax, ay, k, ax === T.E && ay === T.N), tot = r.c + kc + 8;
            if (!inW(r.box)) continue;
            if (tot < best.c - 1e-9) best = { ax, ay, k, moved: !(ax === T.E && ay === T.N), ...r, c: tot };
          }
        }
        if (best.c === Infinity) best = { ax: T.E, ay: T.N, k: k1, moved: false, ...cost(T.E, T.N, k1, true) }; // (nothing inside: at its point)
        return { best, at0 };
      };
      const twLk = new Map(); // ((beta 7.21, fast edits) the towers whose place is kept: where they were drawn (after being fitted into their sheet), with their point)
      for (const T of list) {
        const L = lkGet(`tower:${T.id}`, [T.E, T.N]), v = L && L.v;
        if (v && Number.isFinite(v.ax) && Array.isArray(v.box)) { const d0 = L.d, best = { ax: v.ax + d0[0], ay: v.ay + d0[1], k: v.k, moved: v.moved, c: v.c, hard: v.hard, box: [v.box[0] + d0[0], v.box[1] + d0[1], v.box[2] + d0[0], v.box[3] + d0[1]] };
          done0.push(best.box); towerAt.set(T, best); twLk.set(T, v); (rep.towers = rep.towers || []).push({ id: String(T.id), at: [+best.ax.toFixed(2), +best.ay.toFixed(2)], scale: best.k, moved: best.moved, covered: +v.at0.toFixed(1), box: best.box.map((x) => +x.toFixed(2)), ...(v.into ? { intoSheet: true } : {}) }); continue; }
        const { best, at0 } = placeT(T, null, false, done0);
        done0.push(best.box); towerAt.set(T, best); best.at0 = at0;
        (rep.towers = rep.towers || []).push({ id: String(T.id), at: [+best.ax.toFixed(2), +best.ay.toFixed(2)], scale: best.k, moved: best.moved, covered: +at0.toFixed(1), box: best.box.map((v) => +v.toFixed(2)) });
      }
      lkTw = () => { for (const T of list) { const b = towerAt.get(T); if (!b || b.byHand) continue; const v = twLk.get(T), R0 = (rep.towers || []).find((x) => x.id === String(T.id));
        lkPut(`tower:${T.id}`, { an: [T.E, T.N], ax: b.ax, ay: b.ay, k: b.k, moved: b.moved, c: b.c, hard: b.hard, box: b.box, at0: v ? v.at0 : b.at0 != null ? b.at0 : 0, into: !!(R0 && R0.intoSheet) }); } };
      /* beta 3.8: once the grid is known, each tower inside the GEO sheet of its point (2 m in): one placed past the sheet's edge (the
         next sheet may not be made, and its name went with it) is placed again inside it; the others stay where they are */
      towerFit = (Wof) => {
        const ins = (T) => { const b = towerAt.get(T).box, W = Wof(T.E, T.N); return b[0] >= W[0] - 1e-6 && b[1] >= W[1] - 1e-6 && b[2] <= W[2] + 1e-6 && b[3] <= W[3] + 1e-6; };
        const out = list.filter((T) => !ins(T) && !towerAt.get(T).byHand && !twLk.has(T)), done = list.filter((T) => !out.includes(T)).map((T) => towerAt.get(T).box); // ((beta 7.11, Drawing tools) one placed by hand: where it was put) ((beta 7.21, fast edits) one kept: where it was)
        for (const T of out) {
          const b0 = towerAt.get(T), { best } = placeT(T, Wof(T.E, T.N), !b0.moved, done);
          done.push(best.box); towerAt.set(T, best);
          const R0 = (rep.towers || []).find((x) => x.id === String(T.id)); if (R0) Object.assign(R0, { at: [+best.ax.toFixed(2), +best.ay.toFixed(2)], scale: best.k, moved: best.moved, box: best.box.map((v) => +v.toFixed(2)), intoSheet: true });
          best.at0 = b0.at0;
        }
        return out.length + [...twLk.values()].filter((v) => v.into).length; // ((beta 7.21) the kept ones fitted then, counted as then)
      };
    }
    const tw = (T) => { const w = towerAt.get(T) || { ax: T.E, ay: T.N, k: 1 / NU, moved: false }; if (NU > 1) w.nu = NU; return w; }; // (beta 4.8: nu: Tidy's finer grid, for the name on the tower)
    /* (beta 7.11, Drawing tools) a tower whose model was placed by hand on the Drawing (pins['site:<id>'].at): its model's middle at its point + at, at its
       full size, its line or arrow to its point and its name with it; never moved again (into its sheet: towerFit) */
    for (const T of pts) { if (T.el !== 'Site' || /olt/i.test(T.siteKind || '')) continue; const pn = PINS.get(`site:${T.id}`); if (!pn || !pn.at) continue;
      const k = 1 / NU, bb = blockBoxA(S, 'X-BTS', 0), sc = 2.4 * k, cx = bb ? (bb[0] + bb[2]) / 2 * sc : 0, cy = bb ? (bb[1] + bb[3]) / 2 * sc : 24 * k, ax = T.E + pn.at[0] - cx, ay = T.N + pn.at[1] - cy;
      towerAt.set(T, { ax, ay, k, moved: Math.hypot(ax - T.E, ay - T.N) > 0.5, box: [ax - 12.4 * k, ay, ax + 12.4 * k, ay + 48 * k], byHand: true }); }
    /* (beta 7.23, fixes) the owner: "for the pole latlong, can you allow user to select. Lat over long or Lat, Long ? also editable on the drawing but i want
       the user to select a default format". A point's lat / long as before, the latitude over the longitude (two lines), or on one line, "7.123456°,
       125.123456°": job.llForm 'one' (Plan style's default, Lat, Long), or the Drawing's per item (job.style['lbl:<poleId>'].ll: a pole's details;
       job.style['ll:<pointId>'].ll: another point's lat / long, a site's too; 'one' or 'over'), or All like it (job.styleKind.details / .latlong). With
       none of them, as before, byte for byte. llOne(p): on one line; llMt(p): its MTEXT, as written before (its SimSun font code) or on one line. */
    const llOne = (p) => { if (!p) return false; const id = p.el === 'Pole' ? `lbl:${p.id}` : `ll:${p.id}`, kd = p.el === 'Pole' ? 'details' : 'latlong', a = job.style && job.style[id] && job.style[id].ll, b = job.styleKind && job.styleKind[kd] && job.styleKind[kd].ll, v = a || b || job.llForm; return v === 'one'; };
    const llMt = (p) => { const la = (+p.lat).toFixed(6), lo = (+p.lon).toFixed(6); return llOne(p) ? `{\\fSimSun|b0|i0|c134|p2;${la}%%D, ${lo}%%D}` : `{\\fSimSun|b0|i0|c134|p2;${la}%%D\\P${lo}%%D}`; };
    /** beta 7.4 / 2.45.6 (the owner's GEO sheet as a drafter finished it): a tower's name, its PLA ID and its lat / long are one group,
        under the tower (Plan style › Site name and ID: Bottom, the default; Top: above it; Side: beside it; On the tower: the name on its
        body, its lat / long under it), never apart nor on another sheet. Sizes: Tidy, the pole blocks' (the name as their first line, the
        lat / long as their smaller lines); Standard, the name 2.4 m, the lat / long as the other points'. f: smaller, where no place is
        free at its size. box: under the tower, its top g below the tower's foot (rows: top down, 1.45 of their height apart). */
    const siteGrp = (p, W0, f = 1) => {
      const nm = String(p.siteName || p.poleId || ''), pla = String(p.plaId || ''), onT = job.siteName === 'on', kq = TIDY ? kAt(W0.ax, W0.ay) : 1;
      const hN = (TIDY ? TS.l1 / kq : 2.4) * f, hL = (TIDY ? TS.sm / kq : +(job.poleStyle || {}).llH > 0 ? +job.poleStyle.llH : 1.2) * f;
      const rows = [...(!onT && nm ? [{ s: nm, h: hN, bold: true, k: 'name' }] : []), ...(!onT && pla ? [{ s: pla, h: hN * 0.8, k: 'pla' }] : []), ...(llOne(p) ? [{ s: `${(+p.lat).toFixed(6)}°, ${(+p.lon).toFixed(6)}°`, h: hL, k: 'lat' }] : [{ s: `${(+p.lat).toFixed(6)}°`, h: hL, k: 'lat' }, { s: `${(+p.lon).toFixed(6)}°`, h: hL, k: 'lon' }])]; // ((beta 7.23, fixes) or on one line)
      const W = Math.max(...rows.map((r) => arialW(r.s, r.h, !!r.bold) * 1.1 + r.h * 0.3)), H = rows.reduce((t, r) => t + r.h * 1.45, 0), g = 0.8 / kq;
      return { nm, pla, onT, rows, W, H, g, box: [W0.ax - W / 2, W0.ay - g - H, W0.ax + W / 2, W0.ay - g] };
    };
    const siteRoom = new Map(); // (beta 7.3: each tower's room under it, kept until its name group is placed)
    const odfMoved = new Map();
    { const byId0 = new Map(pts.map((p) => [String(p.id), p])), towers = pts.filter((p) => p.el === 'Site' && !/olt/i.test(p.siteKind || '')), nAt = new Map();
      for (const od of pts) { if (od.el !== 'ODF') continue;
        let T = null, dT = 45; towers.forEach((t) => { const dd = Math.hypot(t.E - od.E, t.N - od.N); if (dd < dT) { dT = dd; T = t; } }); if (!T) continue;
        if (tw(T).moved || od.handAt) continue; // beta 3.7: the tower is drawn beside its point: the ODF stays where it was surveyed ((beta 7.11, Drawing tools) one placed by hand: there)
        let side = ['left', 'right', 'below'].includes(job.odfPlace) ? job.odfPlace : 'auto';
        if (side === 'auto') { const nb = spans.map((sp) => (String(sp.ia) === String(od.id) ? sp.ib : String(sp.ib) === String(od.id) ? sp.ia : null)).filter((x) => x != null).map((x) => byId0.get(String(x))).find((q) => q && q !== T && q.el !== 'Site');
          const tE = tw(T).ax, tN = tw(T).ay; side = !nb ? 'left' : nb.E < tE - 13 ? 'left' : nb.E > tE + 13 ? 'right' : nb.N < tN ? 'below' : nb.E <= tE ? 'left' : 'right'; } // (beta 3.7: from where the tower is drawn)
        const k = nAt.get(T) || 0; nAt.set(T, k + 1);
        const W0 = tw(T), wE = W0.ax, wN = W0.ay, gap = 12.4 * W0.k + 7.6; // beta 3.7: beside the tower where it is drawn (at its size)
        const E = side === 'left' ? wE - gap - 12 * k : side === 'right' ? wE + gap + 12 * k : wE + 12 * k, N = side === 'below' ? wN - 9 : wN + 4;
        odfMoved.set(od, { side, T }); od.E = E; od.N = N;
        spans.forEach((sp) => { if (String(sp.ia) === String(od.id) && sp.a) sp.a = [E, N]; if (String(sp.ib) === String(od.id) && sp.b) sp.b = [E, N]; });
      }
      rep.odfs = [...odfMoved].map(([od, m]) => ({ id: String(od.id), side: m.side, tower: String(m.T.id), at: [+od.E.toFixed(2), +od.N.toFixed(2)] }));
    }
    const locs = locations(pts, spans, job.locGap), nL = locs.length, locOfPt = new Map();
    locs.forEach((L, k) => L.idx.forEach((i) => locOfPt.set(pts[i], k)));
    const ptById = new Map(pts.map((p) => [String(p.id), p])), locOfId = (id) => { const p = ptById.get(String(id)); return p ? locOfPt.get(p) || 0 : 0; };
    const samp = [];
    spans.forEach((sp) => { const a = sp.a, b = sp.b; if (!a || !b) return; const lk = locOfId(sp.ia), n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10)); for (let s = 0; s <= n; s++) samp.push([a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n, lk]); });
    pts.forEach((p) => samp.push([p.E, p.N, locOfPt.get(p) || 0]));
    /* (stage 11, existing cable) the existing cables the project puts on its plan (job.xcab, see their drawing below): the plan's sheets (the grid) cover
       them too, each part with the place nearest to it (the owner: "in terms of Grid, ask the user if it wants to include these existing fiber drawing on
       the plan"). Without job.xcab: none (the grid as before). */
    const XCAB = Array.isArray(job.xcab) ? job.xcab.filter((c) => c && Array.isArray(c.pts) && c.pts.length > 1 && c.pts.every((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1]))) : [];
    const xcFull = (c) => { const L = c.pts.map((q) => [+q[0], +q[1]]), at = (e) => { const p = e && e.odf != null ? ptById.get(String(e.odf)) : null; return p && Number.isFinite(p.E) && Number.isFinite(p.N) ? [p.E, p.N] : null; }, a = at(c.start), z = at(c.end); return [...(a ? [a] : []), ...L, ...(z ? [z] : [])]; }; // (an end at an ODF: on to the ODF where the plan draws it)
    const xcLoc = (q) => { let k0 = 0, d0 = Infinity; locs.forEach((L, k) => { const b = L.box, d = Math.hypot(Math.max(b[0] - q[0], 0, q[0] - b[2]), Math.max(b[1] - q[1], 0, q[1] - b[3])); if (d < d0) { d0 = d; k0 = k; } }); return k0; };
    for (const c of XCAB) { const L = xcFull(c); for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10)); for (let s = k > 1 ? 1 : 0; s <= n; s++) { const q = [a[0] + (b[0] - a[0]) * s / n, a[1] + (b[1] - a[1]) * s / n]; samp.push([q[0], q[1], xcLoc(q)]); } } }
    let gox = 0, goy = 0; const GO = job.gridOrigin || (gridKeepOf(job) || {}).origin; // ((beta 7.10, Plan kept) job.gridKeep: the grid kept with a plan edited on the Drawing)
    if (GO) { gox = +GO[0] || 0; goy = +GO[1] || 0; } else {
      const steps = 22, st = cell / steps, every = Math.max(1, Math.ceil(samp.length / 6000)); let best = null;
      for (let a = 0; a < steps; a++) for (let b = 0; b < steps; b++) {
        const ox = a * st, oy = b * st, seen = new Set(); let m = 0;
        for (let q = 0; q < samp.length; q += every) { const u = (samp[q][0] - ox) / cell, v = (samp[q][1] - oy) / cell, fi = Math.floor(u), fj = Math.floor(v), fu = u - fi, fv = v - fj; seen.add(fi * 1e6 + fj); m += Math.min(fu, 1 - fu, fv, 1 - fv); }
        if (!best || seen.size < best.n || (seen.size === best.n && m > best.m + 1e-9)) best = { ox, oy, n: seen.size, m };
      }
      gox = best.ox; goy = best.oy;
    }
    rep.lock.grid = { origin: [gox, goy], n: NU }; // ((beta 7.21, fast edits) the grid the places were found on: kept with them (job.gridKeep's, when the job has none))
    /* (beta 7.29, grid moved) The owner (3 Dec, on beta 7.28): "allow also the grid to be moved by the user, the grids will adjust if one box is moved". job.gridOff
       [dE, dN] (the project's pmeta().gridOff): the whole grid moved that far from where the plan puts it (above: kept, fixed, or found best), within one cell
       (a whole cell more is the same grid); its cells, the sheets the route uses and their names worked out on it as ever. The grid as the plan puts it stays
       what is kept (the places' lock, the grid kept with the plan: report.grid.base), so that the offset is added once. None: as before, byte for byte. */
    const GOFF = gridOffOf(job, cell), gBase = GOFF ? [gox, goy] : null; if (GOFF) { gox += GOFF[0]; goy += GOFF[1]; }
    const ci = (E) => Math.floor((E - gox) / cell), cj = (N) => Math.floor((N - goy) / cell), key = (i, j) => `${i},${j}`;
    if (towerFit) rep.towersIntoSheet = towerFit((E, N) => { const i = ci(E), j = cj(N); return [gox + i * cell + 2, goy + j * cell + 2, gox + (i + 1) * cell - 2, goy + (j + 1) * cell - 2]; }); // beta 3.8
    if (lkTw) lkTw();
    const used = new Map(), order = [];
    const visit = (E, N, lk) => { const k = key(ci(E), cj(N)); if (!used.has(k)) { used.set(k, { i: ci(E), j: cj(N), loc: lk }); order.push(k); } };
    samp.forEach((q) => visit(q[0], q[1], q[2]));
    /* (beta 7.10, Plan kept) a cell holding a photo that no GEO sheet printed (see build: job._addCells, [E, N, place] inside each): a GEO sheet too, after the
       route's own (c.x); named in its place's lettering, the ring round the route's cells growing only where it is past it (the others keep their names) */
    const xCells = []; for (const c of Array.isArray(job._addCells) ? job._addCells : []) { if (!Array.isArray(c) || !Number.isFinite(+c[0]) || !Number.isFinite(+c[1])) continue; const k = key(ci(+c[0]), cj(+c[1])); if (used.has(k)) continue; visit(+c[0], +c[1], Math.min(Math.max(0, c[2] | 0), nL - 1)); used.get(k).x = true; xCells.push(used.get(k)); }
    // v2.38: each place's cells with a ring of cells round them (its key map), named within the place: row letters from the top,
    // column numbers from the left (with several places, the place's number first: 1B-3, 2A-1)
    const lr = locs.map((_, k) => { const cs = [...used.values()].filter((c) => c.loc === k && !c.x); if (!cs.length) return null; const is = cs.map((c) => c.i), js = cs.map((c) => c.j); return { I0: Math.min(...is) - 1, I1: Math.max(...is) + 1, J0: Math.min(...js) - 1, J1: Math.max(...js) + 1 }; });
    for (const c of xCells) { const r = lr[c.loc] || (lr[c.loc] = { I0: c.i, I1: c.i, J0: c.j, J1: c.j }); r.I0 = Math.min(r.I0, c.i); r.I1 = Math.max(r.I1, c.i); r.J0 = Math.min(r.J0, c.j); r.J1 = Math.max(r.J1, c.j); }
    const lrs = lr.filter(Boolean), I0 = Math.min(...lrs.map((r) => r.I0)), I1 = Math.max(...lrs.map((r) => r.I1)), J0 = Math.min(...lrs.map((r) => r.J0)), J1 = Math.max(...lrs.map((r) => r.J1));
    const locOfCell = (i, j) => { const c = used.get(key(i, j)); if (c) return c.loc; const k = lr.findIndex((r) => r && i >= r.I0 && i <= r.I1 && j >= r.J0 && j <= r.J1); return k < 0 ? 0 : k; };
    const cellName = (i, j) => { const k = locOfCell(i, j), r = lr[k] || lrs[0]; return `${nL > 1 ? k + 1 : ''}${letters(r.J1 - j)}-${i - r.I0 + 1}`; };
    const geoCells = order.map((k, n) => [used.get(k), n]).sort((a, b) => a[0].loc - b[0].loc || a[1] - b[1]).map((x) => x[0]); // place by place, in route order
    const kAt = () => NU; // (beta 4.8: Tidy: the metres of a size as printed at the template's scale, over this: the grid's NU)
    const N = geoCells.length;
    /* 2. the GEO sheets: as many as the cells used (copied from GEO, or the extra ones removed) */
    const geoNames = (n) => Array.from({ length: n }, (_, k) => (k ? `GEO (${k + 1})` : 'GEO'));
    let have = S.layouts.filter((L) => /^GEO( \(\d+\))?$/.test(L.name));
    for (const L of have) if (!geoNames(N).includes(L.name)) { removeLayout(d, S, L); S = structure(d); }
    for (const nm of geoNames(N)) if (!S.layouts.some((L) => L.name === nm)) { cloneLayout(d, S, S.layouts.find((L) => L.name === 'GEO'), nm); S = structure(d); }
    // v2.38: a VICINITY MAP and a KEYMAP sheet for each place (copied from the template's own)
    const many = (base, n) => Array.from({ length: n }, (_, k) => (k ? `${base} (${k + 1})` : base));
    const vicNames = many('VICINITY MAP', nL), kmNames = many('KEYMAP', nL);
    for (const [base, names] of [['VICINITY MAP', vicNames], ['KEYMAP', kmNames]]) {
      if (!S.layouts.some((L) => L.name === base)) continue;
      for (const L of S.layouts.filter((x) => x.name.startsWith(`${base} (`) && !names.includes(x.name))) { removeLayout(d, S, L); S = structure(d); }
      for (const nm of names) if (!S.layouts.some((L) => L.name === nm)) { cloneLayout(d, S, S.layouts.find((L) => L.name === base), nm); S = structure(d); }
    }
    /* (stage 11, riser detail) the riser poles, as the plan draws a riser (p.riser, or a pole where an aerial and an underground span meet), in route order,
       and their details (riserDraw): each where its riserDet.show puts it ('page', 'plan', 'none'; not given: its page for an existing pole, none for a
       proposed one); the conduit to the next underground point of the route (the first underground span at the pole: its other end), its length the
       plan's for that span (its UG civil length) unless typed. The page ones on detail sheets (RISER DETAIL, RISER DETAIL (2) …) made from the GEO sheet
       (its frame and title block; its map's viewport taken off, the details laid out where the map was: as many on one as fit, a row at a time) and
       numbered within their kind as the GEO sheets are; none: nothing of this, the plan as before. */
    const RISERS = (() => {
      const byI = new Map(pts.map((p) => [String(p.id), p])), ugS = (s) => (CABLE_STYLE[s.cable] || CABLE_STYLE['']).aerial === false, out = [], isEx = (q) => !(q.status === 'Proposed' || q.status === 'New');
      // ((beta 7.19, riser detail) a closure on the pole, drawn on it in the detail: the pole's own, or a closure recorded as its own pin that stands on it (as the plan puts
      // one: on the nearest pole of the route within 30 m, the first one there))
      const onR = new Set(spans.flatMap((s) => [String(s.ia), String(s.ib)])), cloAt = new Map(), cloPins = pts.filter((q) => q.el === 'Closure' && !q.handAt && Number.isFinite(+q.E) && Number.isFinite(+q.N)); // ((beta 7.20, riser detail) cloPins: and one beside a pit)
      for (const q of pts) { if (q.el !== 'Closure' || q.handAt) continue; let best = null, bd = 30; for (const p of pts) { if (p.el !== 'Pole' || !onR.has(String(p.id))) continue; const dd = Math.hypot(p.E - q.E, p.N - q.N); if (dd < bd) { bd = dd; best = p; } } if (best && !cloAt.has(best) && !best.closure && !best.closureId) cloAt.set(best, q); }
      for (const p of pts) {
        if (p.el !== 'Pole' || p.onPole) continue;
        const at = spans.filter((s) => String(s.ia) === String(p.id) || String(s.ib) === String(p.id)), ug = at.filter(ugS);
        if (!(p.riser || (ug.length && at.some((s) => !ugS(s))))) continue;
        const rd = p.riserDet && typeof p.riserDet === 'object' ? p.riserDet : {}, show = RISER_SHOW.includes(rd.show) ? rd.show : isEx(p) ? 'page' : 'none';
        const s0 = ug[0] || null, q = s0 ? byI.get(String(String(s0.ia) === String(p.id) ? s0.ib : s0.ia)) || null : null, Z = riserSizes(rd, s0 && s0.ug);
        const kind = !q ? null : q.el === 'Handhole' ? 'hh' : q.el === 'Manhole' ? 'mh' : q.el === 'Service box' ? 'sb' : q.el === 'Pole' ? 'pole' : 'site', qEx = !!q && isEx(q);
        const name = { hh: 'HANDHOLE', mh: 'MANHOLE', sb: 'SERVICE BOX', pole: 'POLE' }[kind] || (q && (q.el === 'ODC' || q.el === 'ODF' ? q.el : q.siteKind === 'OLT' ? 'OLT' : 'SITE'));
        const sym = !q ? null : kind === 'hh' ? (qEx ? 'HANDHOLE' : 'proposed Handhole') : kind === 'mh' ? (qEx ? 'MH' : 'PROPOSED MAN HOLE') : kind === 'sb' ? (qEx ? 'SB' : 'proposed service box') : kind === 'pole' ? (qEx ? (q.telco ? 'existing telecom pole' : 'existing electric pole') : 'P-POLE')
          : q.el === 'ODF' ? (qEx ? 'X-HOST' : 'P-HOST') : q.el === 'ODC' ? ODC_BLOCK : q.siteKind === 'OLT' ? (qEx ? 'OLT1' : '7') : qEx || !S.blocks.has('G-ESAA P-BTS') ? 'X-BTS' : 'G-ESAA P-BTS';
        const lenP = s0 ? [s0.lenC, s0.lenW].map(Number).find((v) => Number.isFinite(v) && v > 0) || Math.round(+s0.len || 0) || null : null;
        const no = String(p.poleId || p.tag || p.id), id = !q ? '' : String((q.el === 'Site' ? q.siteName || q.poleId : q.poleId || q.tag) || '').trim();
        // ((beta 7.20, riser detail) the owner (1 Dec): "allow also to add a detail Existing Riser (all component is existing) the fiber is the only new going
        // inside and a closure inside the HH/MH/SB. RIser model Closure has no Loop, it should have a loop whether or not there is a closure. Scenarion 1: Closure
        // is on the Riser above the pole (As today), Scenario 2: Closure is on the HH below. Scenarion 3: closure is both on the riser above and hh below.
        // closure is either existing or new". The riser: proposed (as 7.19) or existing (riserDet.kind; no record says a riser is there already). The closures:
        // from the records (on the pole: its own, or a closure pin on it, as 7.19; below: the handhole's, manhole's or service box's own closure (job boxClo),
        // or a closure pin beside it, nearer it than the pole: that one is the pit's, not the pole's), each 'none' / 'new' / 'existing' as the user set it
        // (riserDet.cloUp, cloDn) over them. The loops: always one on the riser (its length the plan's loop at that pole, as the plan writes it), one in the
        // pit with a closure there (its box loop, 20 m: the app's).
        const pit = kind === 'hh' || kind === 'mh' || kind === 'sb', pick = (v, rec) => (v === 'none' ? null : v === 'new' ? { ex: false, set: true } : v === 'existing' ? { ex: true, set: true } : rec);
        let pinUp = cloAt.get(p) || null, pinDn = null, dDn = 10.0001;
        if (pit) for (const c of cloPins) { const dq = Math.hypot(c.E - q.E, c.N - q.N); if (dq < dDn && dq < Math.hypot(c.E - p.E, c.N - p.N)) { dDn = dq; pinDn = c; } }
        if (pinDn && pinUp === pinDn) pinUp = null;
        const recUp = p.closure || p.closureId ? { ex: !!p.closureOld } : pinUp ? { ex: pinUp.status === 'Existing' } : null; // ((beta 7.19, riser detail))
        const recDn = !pit ? null : q.boxClo ? { ex: q.boxClo === 'Existing' } : pinDn ? { ex: pinDn.status === 'Existing' } : null;
        const clo = pick(rd.cloUp, recUp), cloDn = pit ? pick(rd.cloDn, recDn) : null, f1 = (v) => +(+v).toFixed(1);
        const mL = Array.isArray(p.mloopL) && p.mloopL.length > 1 ? p.mloopL : null, lw = !p.mloop ? 'LOOP' : mL ? (mL.every((v) => +v === +mL[0]) ? `${f1(mL[0])}m LOOP x${mL.length}` : `${mL.map((v) => `${f1(v)}m`).join('+')} LOOP`) : `${f1(p.mloopM || job.mloopLen || 15)}m LOOP`; // (as the plan writes the loop at the pole; none there: no length)
        const fc = s0 ? /(\d+)$/.exec(String(s0.cable || '')) : null;
        // ((beta 7.22, entrance post) a riser on a concrete service entrance post (riserDet.post): the post existing or proposed as its record; its pipes' size as typed,
        // else its own usual (postOf); its riser (the pipes or built-in conduits, the conduit) existing or proposed as set, else built-in conduits as the post is, G.I. pipes proposed)
        const post = postOf(rd, Z, isEx(p)), rk = rd.kind === 'existing' || rd.kind === 'proposed' ? rd.kind : post && post.kind === 'conduit' && post.ex ? 'existing' : 'proposed';
        out.push({ p, show, I: { no, poleEx: isEx(p), ...Z, ...(post ? { post, pipeD: post.pipeD, pipeL: post.pipeL } : {}), cdL: Z.cdL || lenP, cdOwn: !!Z.cdL, to: q ? { kind, name, id, ex: qEx, sym, pid: String(q.id) } : null, ...(clo ? { clo } : {}),
          kind: rk === 'existing' ? 'existing' : 'proposed', ...(cloDn ? { cloDn } : {}), loop: { s: lw }, ...(cloDn ? { loopDn: { s: `${f1(+q.boxLoop > 0 ? +q.boxLoop : 20)}m LOOP` } } : {}), fibC: fc ? `${fc[1]}C` : '',
          cloRec: { up: recUp ? (recUp.ex ? 'existing' : 'new') : 'none', dn: pit ? (recDn ? (recDn.ex ? 'existing' : 'new') : 'none') : null } } });
      }
      // ((beta 7.20, riser detail) in route order: the sort was written inside the comment before it (7.18), so the details went in the points' order)
      if (!out.length) return out; const ord = riserOrder(pts, spans.filter((s) => !ugS(s)), out.map((x) => x.p.id)); out.sort((a, b) => ord.indexOf(String(a.p.id)) - ord.indexOf(String(b.p.id))); // (along the aerial route from the homing, as the plan numbers its poles)
      return out;
    })();
    const detPage = RISERS.filter((x) => x.show === 'page'), detNames = [], detAt = new Map(); // (each page detail: its sheet, its place on it in paper units, its scale)
    if (detPage.length) {
      const G0 = S.layouts.find((L) => L.name === 'GEO'), vps = layoutEnts(d, S, G0).filter((e) => typ(e) === 'VIEWPORT'), mv = vps.slice(1).sort((a, b) => num(b, 40, 0) * num(b, 41, 0) - num(a, 40, 0) * num(a, 41, 0))[0] || null;
      let win = [num(G0.rec, 48, 0), num(G0.rec, 49, 0), num(G0.rec, 140, 0), num(G0.rec, 141, 0)]; // (paper units a printed mm: as the PDF fits the sheet to its paper)
      if (!(win[2] - win[0] > 1 && win[3] - win[1] > 1)) { const B = layoutEnts(d, S, G0).filter((e) => typ(e) !== 'VIEWPORT').map((e) => drawnBox(S, e)).filter(Boolean); win = B.length ? [Math.min(...B.map((b) => b[0])), Math.min(...B.map((b) => b[1])), Math.max(...B.map((b) => b[2])), Math.max(...B.map((b) => b[3]))] : [0, 0, 420, 297]; }
      const pa = num(G0.rec, 44, 420), pb = num(G0.rec, 45, 297), ww = win[2] - win[0], wh = win[3] - win[1], land = ww >= wh, kmm = Math.min((land ? Math.max(pa, pb) : Math.min(pa, pb)) / ww, (land ? Math.min(pa, pb) : Math.max(pa, pb)) / wh), uP = kmm > 0 && Number.isFinite(kmm) ? 1 / kmm : 1;
      const A = mv ? [num(mv, 10, 0) - num(mv, 40, 0) / 2, num(mv, 20, 0) - num(mv, 41, 0) / 2, num(mv, 10, 0) + num(mv, 40, 0) / 2, num(mv, 20, 0) + num(mv, 41, 0) / 2] : [win[0] + ww * 0.03, win[1] + wh * 0.05, win[0] + ww * 0.62, win[3] - wh * 0.05];
      const cw = (RISER_W + 8) * uP, chh = (RISER_H + 6) * uP, f = Math.min(1, (A[2] - A[0]) / cw, (A[3] - A[1]) / chh), nc = Math.max(1, Math.floor((A[2] - A[0]) / (cw * f) + 1e-6)), nr = Math.max(1, Math.floor((A[3] - A[1]) / (chh * f) + 1e-6)), per = nc * nr;
      const nPg = Math.ceil(detPage.length / per); for (let k = 0; k < nPg; k++) detNames.push(k ? `RISER DETAIL (${k + 1})` : 'RISER DETAIL');
      for (const nm of detNames) {
        cloneLayout(d, S, G0, nm); S = structure(d); const L = S.layouts.find((x) => x.name === nm), V = layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT');
        if (V.length > 1) { removeHandles(d, new Set(V.slice(1).map(handleOf).filter(Boolean))); S = structure(d); } // (the map's viewport, and any other: nothing of the plan on it)
        const L2 = S.layouts.find((x) => x.name === nm); if (V[0]) setIn(L2.rec, 'AcDbLayout', 331, get(V[0], 5)); else { const k = L2.rec.findIndex((q) => q[0] === 331); if (k > 0) L2.rec.splice(k, 1); }
      }
      detPage.forEach((x, i) => { const pg = Math.floor(i / per), j = i % per, nOn = Math.min(per, detPage.length - pg * per), rows = Math.ceil(nOn / nc), cols = Math.min(nc, nOn), r0 = Math.floor(j / nc), c0 = j % nc;
        const gw = (A[2] - A[0]) / cols, gh = (A[3] - A[1]) / rows, f2 = Math.min(1.35, gw / cw, gh / chh), s = uP * f2, x0 = A[0] + gw * (c0 + 0.5) - RISER_W * s / 2, y0 = A[3] - gh * (r0 + 0.5) - RISER_H * s / 2; // (the details on a page in rows from its top, each centred in its share of the map's place, larger where few share it)
        detAt.set(x, { sheet: detNames[pg], x0, y0, s, uP, f: f2 }); });
    }
    /** (stage 11, riser detail) the layers and text style the details are drawn in: the kit's (PLAN DETAIL, PLAN DETAIL PROPOSED, PLAN DETAIL EXISTING;
        the template's own when it has them), each added with the kit's look where it has none (only when a detail is drawn); its texts in the kit's PLAN
        DETAIL style, else the template's arial (as the plan's other texts). K(mm): its texts' size for the title printed mm high (the kit's height; 1: the
        app's). box(name): a block's box for the point's symbol */
    let RZ = null; const rzOf = () => { if (RZ) return RZ; const Lz = {};
      for (const [nm, color, lt, lw] of PLAN_KIT.layers.filter((k) => /^PLAN DETAIL/.test(k[0]))) { const K = KIT && KIT.layers[nm]; if (K) { Lz[nm] = K.name; continue; }
        const LU = [...S.layers.keys()].find((n) => String(n).toUpperCase() === nm); if (LU) { Lz[nm] = LU; continue; }
        addLayer(d, S, nm, color); const r = S.layers.get(nm); setFirst(r, 6, S.ltypes.has(lt) ? lt : 'Continuous'); if (!setFirst(r, 370, I(lw))) { const k6 = r.findIndex((q, i) => i > 0 && q[0] === 6); r.splice(k6 > 0 ? k6 + 1 : r.length, 0, [370, I(lw)]); } Lz[nm] = nm; }
      // ((beta 7.19, riser detail) lt: the template's line type for what the detail draws dashed (HIDDEN, else DASHED; none: drawn whole); dash(pu): its scale for the
      // dashes to repeat every 1.8 mm of the detail as printed, pu paper units for that (the drawing's own line type scale and the pattern's length taken in))
      const LT = ['HIDDEN', 'DASHED', 'DASHED2'].find((n) => S.ltypes.has(n)) || null, ltr = LT ? S.T.find((r) => typ(r) === 'LTYPE' && get(r, 2) === LT) : null, pl = ltr ? Math.abs(num(ltr, 40, 0)) : 0, lts0 = parseFloat((d.headerVar('$LTSCALE') || [0, '1'])[1]) || 1;
      return (RZ = { d: Lz['PLAN DETAIL'], p: Lz['PLAN DETAIL PROPOSED'], e: Lz['PLAN DETAIL EXISTING'], st: kitT('PLAN DETAIL', { style: 'arial' }), box: (nm) => (S.blocks.has(nm) ? blockBoxA(S, nm, 0) || blockBox(S, nm, 0) : null),
        lt: LT, dash: (pu) => (LT ? { ltk: +(1.8 * pu / ((pl > 0 ? pl : 0.75) * lts0)).toFixed(4) } : {}) }); };
    const riserK = (mm, f) => (mm > 0 ? Math.max(0.5, Math.min(2, mm / (2.8 * f))) : 1);
    /** (beta 7.20, riser detail) the user's edits of a detail's labels (the owner: "Riser details, allow it to be edited as well the information inside as if it is
        a part of the plan drawing"), kept as the Drawing keeps its items' (job.text, job.style / job.styleKind.riserlbl, job.hide of rdl:<pointId>:<key>; the
        pole's form writes the texts and hides of a detail on its own sheet the same way): on the plan its texts here (laid out with them), its place, styles
        and hiding the Drawing's own way (DT: each label an item); on its own sheet all of them here: its texts, sizes (h) and colours, the hidden ones left
        out (its place as laid out). → { O: riserDraw's, Z: riserPut's } */
    const HIDE0 = new Set(Array.isArray(job.hide) ? job.hide.map(String) : []), JT0 = job.text && typeof job.text === 'object' && !Array.isArray(job.text) ? job.text : {};
    const riserEd = (p, page) => {
      const tx = {}, h = {}, lc = {}, skip = new Set(), sk = ((job.styleKind || {}).riserlbl) || {};
      for (const key of RISER_LBL) { const id = `rdl:${p.id}:${key}`; if (Array.isArray(JT0[id])) tx[key] = JT0[id]; if (!page) continue;
        const st = { ...(sk && typeof sk === 'object' ? sk : {}), ...((((job.style || {})[id]) && typeof job.style[id] === 'object') ? job.style[id] : {}) }, hv = +st.h, c = +st.color;
        if (hv > 0) h[key] = Math.max(0.2, Math.min(5, hv)); if (Number.isInteger(c) && c >= 1 && c <= 255) lc[key] = c; if (HIDE0.has(id)) skip.add(key); }
      return page ? { O: { tx, h }, Z: { skip, lc } } : { O: { tx }, Z: {} };
    };
    for (const x of detPage) { // (stage 11, riser detail) each page detail drawn on its sheet's paper, in a thin frame
      const at = detAt.get(x), L = S.layouts.find((q) => q.name === at.sheet), po = L && paperOut(d, S, L, Out); if (!po) continue; const Z = rzOf(), ed = riserEd(x.p, true); // ((beta 7.20, riser detail) its labels as the user wrote them)
      const hK = kitH('PLAN DETAIL', at.uP, 0), D = riserDraw(x.I, riserK(hK / at.uP, at.f), ed.O); // (the kit's height: the title's, printed mm on the page)
      po.lwpoly(Z.d, [[at.x0 - 2 * at.s, at.y0 - 1.5 * at.s], [at.x0 + (RISER_W + 2) * at.s, at.y0 - 1.5 * at.s], [at.x0 + (RISER_W + 2) * at.s, at.y0 + (RISER_H + 1.5) * at.s], [at.x0 - 2 * at.s, at.y0 + (RISER_H + 1.5) * at.s]], { closed: true });
      riserPut(po, D, at.x0, at.y0, at.s, { ...Z, ...Z.dash(at.s), ...ed.Z }); // ((beta 7.19, riser detail) its dashes: paper units a mm of the detail)
      x.lbl = RISER_LBL.filter((k) => D.P.some((q) => q.lb === k) && !ed.Z.skip.has(k)); // ((beta 7.20) its labels drawn, for the report)
    }
    // tab order: TITLE, TOC, LEGENDS, VICINITY MAP(s), ROW AREA COVERAGE, KEYMAP(s), GEO…, PMI, then anything else ((stage 11, riser detail) the detail sheets after the GEO sheets)
    const want = ['TITLE', 'TOC', 'LEGENDS', ...vicNames, 'ROW AREA COVERAGE', ...kmNames, ...geoNames(N), ...detNames, 'PMI'];
    const rank = (n) => (n === 'Model' ? -1 : want.includes(n) ? want.indexOf(n) : 100);
    S.layouts.slice().sort((a, b) => rank(a.name) - rank(b.name)).forEach((L, k) => { if (L.name !== 'Model') setIn(L.rec, 'AcDbLayout', 71, I(k)); });
    /* 3. viewports */
    const bigVp = (L) => layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').sort((a, b) => num(b, 40, 0) * num(b, 41, 0) - num(a, 40, 0) * num(a, 41, 0)).find((e) => Math.abs(num(e, 40, 0) - num(e, 41, 0)) < 1); // the square map viewport
    const aim = (vp, cx, cy, h) => { if (!vp) return; setFirst(vp, 12, F(cx)); setFirst(vp, 22, F(cy)); setFirst(vp, 17, '0.0'); setFirst(vp, 27, '0.0'); setFirst(vp, 37, '0.0'); setFirst(vp, 45, F(h)); setFirst(vp, 51, '0.0'); };
    const sheetOf = new Map();
    geoCells.forEach((c, k) => { const nm = geoNames(N)[k], L = S.layouts.find((x) => x.name === nm); aim(bigVp(L), gox + (c.i + 0.5) * cell, goy + (c.j + 0.5) * cell, viewH); sheetOf.set(key(c.i, c.j), nm); rep.sheets.push(`${nm}: ${cellName(c.i, c.j)}`); rep.cells.push(cellName(c.i, c.j)); });
    const gx0 = gox + I0 * cell, gy0 = goy + J0 * cell, gx1 = gox + (I1 + 1) * cell, gy1 = goy + (J1 + 1) * cell;
    // v2.38: each place's key map shows its own cells (a place far away no longer shrinks it)
    const kmBox = lr.map((r) => (r ? [gox + r.I0 * cell, goy + r.J0 * cell, gox + (r.I1 + 1) * cell, goy + (r.J1 + 1) * cell] : [gx0, gy0, gx1, gy1]));
    const kmH = kmBox.map((b) => Math.max(b[2] - b[0], b[3] - b[1]) * 1.02);
    kmNames.forEach((nm, k) => { const L = S.layouts.find((x) => x.name === nm); if (L) aim(bigVp(L), (kmBox[k][0] + kmBox[k][2]) / 2, (kmBox[k][1] + kmBox[k][3]) / 2, kmH[k]); });
    // v2.38: each place's vicinity map: the app's (job.vicinities[k]: { c: [E, N], size, image, circle }), else its points with a
    // 500 m margin (job.vicinity / vicImage / vicCircle: the one place of an older caller)
    const JV = Array.isArray(job.vicinities) ? job.vicinities : null;
    const vics = locs.map((L, k) => {
      const jv = JV && JV[k], one = !JV && nL === 1;
      const area = jv && jv.c ? [+jv.c[0], +jv.c[1], +jv.size] : one && job.vicinity ? job.vicinity : vicArea(L.box);
      return { area, image: jv ? jv.image || null : one ? job.vicImage || null : null, circle: jv ? jv.circle || null : one ? job.vicCircle || null : null };
    });
    // v2.32: the vicinity map is drawn beside the plan in model space (east of it), so it never covers the plan there; v2.38: further
    // east when that spot is taken (by another place or its vicinity map)
    const ovl = (a, b, m) => !(a[2] + m < b[0] || b[2] + m < a[0] || a[3] + m < b[1] || b[3] + m < a[1]), vplaced = [];
    vics.forEach((v) => {
      const [cx, cy, sz] = v.area; let dx = sz * 1.5, box = null;
      for (let t = 0; t < 400; t++) { box = [cx - sz / 2 + dx, cy - sz / 2, cx + sz / 2 + dx, cy + sz / 2]; if (!kmBox.some((b) => ovl(box, b, 100)) && !vplaced.some((b) => ovl(box, b, 100))) break; dx += sz * 0.5; }
      vplaced.push(box); v.dx = dx; v.vb = [cx - sz / 2, cy - sz / 2, cx + sz / 2, cy + sz / 2]; v.sb = box; v.sh = (q) => [q[0] + dx, q[1], q[2] || 0];
    });
    vicNames.forEach((nm, k) => { const L = S.layouts.find((x) => x.name === nm), v = vics[k]; if (L) aim(bigVp(L), v.area[0] + v.dx, v.area[1], v.area[2]); });
    /* 4. model space */
    const o = new Out(d, S);
    const lay = (n, fallback) => (S.layers.has(n) ? n : fallback || '0');
    /** v2.42.10: a text's box inside the GEO cell of the point (E, N), 2 m in (the sheet's viewport cuts it off otherwise). */
    const cellHolds = (bx, E, N) => { // (its capitals a little wider than the estimate)
      const ci = Math.floor((E - gox) / cell), cj = Math.floor((N - goy) / cell), W = [gox + ci * cell + 2, goy + cj * cell + 2, gox + (ci + 1) * cell - 2, goy + (cj + 1) * cell - 2];
      return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, c]) => { const x = bx.cx + bx.ux * bx.hw * 1.3 * a + bx.vx * bx.hh * c, y = bx.cy + bx.uy * bx.hw * 1.3 * a + bx.vy * bx.hh * c; return x >= W[0] && x <= W[2] && y >= W[1] && y <= W[3]; });
    };
    /** beta 3.4: an upright box (centre q, half sizes hw, hh) inside the GEO sheet of the point (E, N), 2 m in from its grid line. */
    const cellHoldsQ = (q, hw, hh, E, N) => {
      const ci = Math.floor((E - gox) / cell), cj = Math.floor((N - goy) / cell);
      return q[0] - hw >= gox + ci * cell + 2 && q[0] + hw <= gox + (ci + 1) * cell - 2 && q[1] - hh >= goy + cj * cell + 2 && q[1] + hh <= goy + (cj + 1) * cell - 2;
    };
    /** (beta 7.10, Plan kept) a line [[x, y], …] only over GEO sheets (each cell it passes prints), looked at every metre. */
    const lineOnSheets = (L) => { for (let s = 0; s + 1 < L.length; s++) { const a = L[s], b = L[s + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let t = 0; t <= n; t++) if (!used.has(key(ci(a[0] + (b[0] - a[0]) * t / n), cj(a[1] + (b[1] - a[1]) * t / n)))) return false; } return true; };
    let nInCell = 0; // v2.42.10: site names kept inside their GEO sheet
    // grid
    const cellsI = I1 - I0 + 1, cellsJ = J1 - J0 + 1, gridAll = cellsI * cellsJ <= 900;
    const KMLAY = 'G-ESAA KEYMAP GRID'; if (kmNames.length) addLayer(d, S, KMLAY, 2);
    const printK = (() => { // printed mm per metre of the GEO sheet
      const L = S.layouts.find((x) => x.name === 'GEO'), vp = L ? bigVp(L) : null; if (!vp || !(viewH > 0)) return 0;
      const s = num(vp, 41, 0) / viewH0, a = num(L.rec, 44, 420), b = num(L.rec, 45, 297), pw = Math.max(a, b), ph = Math.min(a, b); // (beta 4.8: at the template's scale; Tidy's finer grid: see NU)
      const ww = num(L.rec, 140, 0) - num(L.rec, 48, 0), wh = num(L.rec, 141, 0) - num(L.rec, 49, 0), k = ww > 1 && wh > 1 ? Math.min((ww >= wh ? pw : ph) / ww, (ww >= wh ? ph : pw) / wh) : 1;
      return s * k > 0.05 && s * k < 20 ? s * k : 0;
    })();
    const gh = cell * 0.1; // v2.39: a tenth of the cell (the template's sample: a fifth, covering the plan; the company's plans: 4 to 12 %)
    /* beta 6.0: Drawing style › Grid (job.gridStyle): the sheets' names in a corner (pos: tr top right, the default; tl, br, bl), their height as
       printed on the A3 PDF (h mm; 0: Auto, a tenth of the sheet as before) and colour (0: by layer). Standard draws them as before unless set. */
    const GS = job.gridStyle || {}, GPOS = { tr: [1, 1, 3], tl: [-1, 1, 1], br: [1, -1, 9], bl: [-1, -1, 7] }, gPos = GPOS[GS.pos] ? GS.pos : 'tr', gCol = +GS.color > 0 ? +GS.color : job.labels === 'tidy' ? TC0 + 0xc8c8c8 : null; // (beta 6.0: Tidy's Auto: light grey, ACI 9 for older CAD; Standard: the template's layer colour)
    const ghS = +GS.h > 0 ? Math.min(cell * 0.2, +GS.h / ((printK || 0.62) * NU)) : gh, gSet = gPos !== 'tr' || +GS.h > 0 || gCol != null;
    const shH = Math.min(cell * 0.2, kitH('PLAN SHEET NAME', 1, (printK || 0.62) * NU)); // ((templates, As-plan kit) the kit's height for the sheets' names (0: none), at most a fifth of the cell, as the Grid style's)
    const gridM0 = o.model.length; // ((beta 7.9, Drawing preview) the grid's lines and names, report.grid.ents: the Drawing draws the plan's sheets itself)
    /* (beta 7.26, grid and reference items) The owner (on beta 7.25): "Allow the Placement of the ff to be editable and just like any other elements of the
       drawing. 1. Grid Name 2. kmz reference added to the plan. for example a polygon or area is added, allow the user to change color, change polygon width
       increase or decrease and same with text edit under darwing." Drawn before the elements' lists (OWN, below) are made: their records gathered here
       (preOwn: id, kind, info, the records f writes) and made items of their own there. Nothing written changes. */
    const PRE_OWN = [], preOwn = (id, kind, info, f) => { const recs = [], prev = o.own; o.own = recs; try { f(); } finally { o.own = prev; } PRE_OWN.push({ id, kind, info, recs }); };
    /** (beta 7.26, grid and reference items) a sheet's name in its corner, an item of its own (grid:<its name>, kind gridname) on the sheets the route uses: moved,
        sized, coloured, turned, its text edited, hidden on the Drawing (the names of the cells round them, which no sheet prints, as before) */
    const gOwn = (i, j, at, f) => (used.has(key(i, j)) ? preOwn(`grid:${cellName(i, j)}`, 'gridname', { label: cellName(i, j), at }, f) : f());
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) {
      if (!gridAll && ![-1, 0, 1].some((di) => [-1, 0, 1].some((dj) => used.has(key(i + di, j + dj))))) continue;
      const x0 = gox + i * cell, y0 = goy + j * cell;
      { const [kl, ko] = kitLine('PLAN GRID', lay('GRIDS'), { closed: true, color: 6 }); o.lwpoly(kl, [[x0, y0], [x0 + cell, y0], [x0 + cell, y0 + cell], [x0, y0 + cell]], ko); } // ((templates, As-plan kit) on the kit's grid layer)
      if ((job.labels === 'tidy' && used.has(key(i, j))) || gSet) { // beta 6.0: the sheet's name in the corner chosen (top right unless set), its size and colour as set; under the details, nothing keeps off it (see-through: drawn first, the details over it)
        const [sx, sy, att] = GPOS[gPos], mx = cell * 0.04, my = cell * 0.03, gx = sx > 0 ? x0 + cell - mx : x0 + mx, gy = sy > 0 ? y0 + cell - my : y0 + my;
        gOwn(i, j, [gx, gy], () => o.mtext(lay('GRIDNO.', 'GRIDNO'), gx, gy, shH || ghS, cellName(i, j), kitT('PLAN SHEET NAME', { att, color: gCol })));
      } else gOwn(i, j, [x0 + cell - cell * 0.04, y0 + cell - cell * 0.03], () => o.mtext(lay('GRIDNO.', 'GRIDNO'), x0 + cell - cell * 0.04, y0 + cell - cell * 0.03, shH || gh, cellName(i, j), kitT('PLAN SHEET NAME', { att: 3 }))); // ((templates, As-plan kit) the kit's sheet name style and height)
      if (kmNames.length) { // v2.42.10: for the KEYMAP sheet only (its layer frozen on the others): the cell's name large in the cell's
        // centre, yellow over a dark shadow (the small yellow name at the corner could not be read at the keymap's scale)
        const kh = cell * 0.17, sh = kh * 0.07, nm = `{\\fArial|b1|i0|c0|p34;${cellName(i, j)}}`, cx = x0 + cell / 2, cy = y0 + cell / 2;
        const nmK = KIT && KIT.text['PLAN KEY MAP NAME'] ? kitCodes(d, KIT.text['PLAN KEY MAP NAME'], nm) : nm; // ((templates, As-plan kit) the key map's names in the kit's style and font (bold kept), at the key map's size)
        o.mtext(KMLAY, cx + sh, cy - sh, kh, nmK, kitT('PLAN KEY MAP NAME', { att: 5, style: 'arial', color: 250 })); o.mtext(KMLAY, cx, cy, kh, nmK, kitT('PLAN KEY MAP NAME', { att: 5, style: 'arial', color: 2 }));
      }
    }
    const gridEnts = o.model.slice(gridM0).map((r) => get(r, 5));
    // v2.32: the vicinity map: a street map picture of the area (when the phone could get one), under everything else
    let imgs = null; const getImgs = () => imgs || (imgs = new Images(d, S));
    const VLAY = 'G-ESAA VICINITY', VMAP = 'G-ESAA VICINITY MAP';
    for (const v of vics) if (v.image && v.image.file) { addLayer(d, S, VMAP, 7); getImgs().image(o, VMAP, v.image.file, v.image.px, v.image.py, v.vb[0] + v.dx, v.vb[1], v.area[2], v.area[2]); }
    // roads (OpenStreetMap): pavement edges by class, one outline where roads meet; paths as grey centre lines; bridges.
    // v2.38: only on the plan's sheets (the cells the route uses) and 60 m round them, not the whole vicinity area
    const RM = 60, cells = [...used.values()];
    const keepAt = (x, y) => { const i = ci(x), j = cj(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!used.has(key(i + a, j + b))) continue; const x0 = gox + (i + a) * cell, y0 = goy + (j + b) * cell; if (x >= x0 - RM && x <= x0 + cell + RM && y >= y0 - RM && y <= y0 + cell + RM) return true; } return false; };
    const rbox = [gox + Math.min(...cells.map((c) => c.i)) * cell - RM, goy + Math.min(...cells.map((c) => c.j)) * cell - RM, gox + (Math.max(...cells.map((c) => c.i)) + 1) * cell + RM, goy + (Math.max(...cells.map((c) => c.j)) + 1) * cell + RM];
    const R = layoutRoads(job.roads || [], rbox, keepAt);
    const rdW = LKW('road') != null ? { lwt: LKW('road') } : {}; // ((beta 7.15, Template look) the client's road weight)
    const rdK = (layer, o2) => kitLine('PLAN ROAD', layer, o2, true); // ((templates, As-plan kit) the roads on the kit's road layer: its colour for the edges, its weight)
    /* (beta 7.24, houses and reference) The owner (beta 7.22): "is it possible that using the road packs on the app, we can also draw boxes for the houses?
       optional (this is for the FTTH build). also add a way wherein portions of kmz reference (pin, polygon, lines be selectable as needed to be part if
       the plan)." job.houses (Plan style › Houses on the plan; the app sends them only then): each house's outline [[E, N], …], from the road pack or
       OpenStreetMap, kept with the plan's roads. Drawn first (under the roads and everything after), thin and closed, on the kit's layer PLAN HOUSE (the
       template's when it has one, else added with the kit's look: grey, 0.09 mm), only where the roads are drawn (the plan's sheets and 60 m round them):
       the sheets do not grow for a house. job.refs: what the user picked of the project's reference KMZ, [{ kind: 'pin' | 'line' | 'area', name,
       pts: [[E, N], …] }]: lines and areas cut to the plan's sheets (and 60 m round them), a pin on a sheet as a small circle; on the kit's layer PLAN
       REFERENCE, their names (in the kit's text style PLAN REFERENCE) placed after the landmarks where they cover least. Neither given: as before, byte
       for byte. */
    const kitLay = (nm) => { const L = KIT && KIT.layers[nm]; if (L) return L.name; if (S.layers.has(nm)) return nm; const t = kitToday(d, S, nm, LOOK); addLayer(d, S, nm, t.color); const r = S.layers.get(nm); setFirst(r, 6, t.lt);
      if (!setFirst(r, 370, I(t.lw))) { const k6 = r.findIndex((p, i) => i > 0 && p[0] === 6); r.splice(k6 > 0 ? k6 + 1 : r.length, 0, [370, I(t.lw)]); } return nm; }; // (the kit's layer, else made as withKit makes it)
    let HLAY = null, nHouses = 0;
    if (Array.isArray(job.houses) && job.houses.length) {
      const fin = (q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1]);
      for (const h of job.houses) { if (!Array.isArray(h) || h.length < 3 || !h.every(fin) || !h.some((q) => keepAt(+q[0], +q[1]))) continue; o.lwpoly(HLAY || (HLAY = kitLay('PLAN HOUSE')), h.map((q) => [+q[0], +q[1]]), { closed: true }); nHouses++; }
    }
    const refDo = Array.isArray(job.refs) && job.refs.length ? { lay: null, names: [], pins: [], n: { pins: 0, lines: 0, areas: 0, outside: 0 } } : null; // (the names: placed after the landmarks, below)
    if (refDo) {
      const onSheet = (q) => used.has(key(ci(q[0]), cj(q[1]))), box = [rbox[0], rbox[1], rbox[2], rbox[3]], RL = () => refDo.lay || (refDo.lay = kitLay('PLAN REFERENCE'));
      /** a ring cut to the box (Sutherland-Hodgman) */
      const clipRing = (ring) => { let P = ring; for (const [ax, lim, sg] of [[0, box[0], 1], [0, box[2], -1], [1, box[1], 1], [1, box[3], -1]]) { const inn = (q) => sg * (q[ax] - lim) >= 0, out = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; if (inn(a)) out.push(a); if (inn(a) !== inn(b)) { const t = (lim - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } } P = out; if (P.length < 3) return []; } return P; };
      /** (beta 7.24, houses and reference) where a line's name goes: the middle of its longest run over a GEO sheet (looked at every 4 m), along it;
          any: some of it is over a sheet (a line whose bends are all off the sheets was left out before: the owner's "mostly it only capture polygon") */
      const runs = (L) => { let best = null, any = false;
        for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k], len = dist2(a, b); if (!(len > 0.01)) continue; const n = Math.max(1, Math.ceil(len / 4)), at = (i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; let s0 = -1;
          for (let i = 0; i <= n; i++) { const on = onSheet(at(i)); if (on) { any = true; if (s0 < 0) s0 = i; } if ((!on || i === n) && s0 >= 0) { const e = on ? i : i - 1, rl = (e - s0) * len / n; if (!best || rl > best.len) best = { len: rl, q: at((s0 + e) / 2), u: unit(a, b) }; s0 = -1; } } }
        return { best, any }; };
      const inRing = (q, R) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if ((R[i][1] > q[1]) !== (R[j][1] > q[1]) && q[0] < (R[j][0] - R[i][0]) * (q[1] - R[i][1]) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
      /* (beta 7.24, houses and reference) a pin: its icon's picture (the KMZ's own image: x.icon { file, px, py }, beside the DXF as a photo's, PIN_W (3.6 m) wide at most,
         centred on its place), else a map pin (PIN_H: 4 m tall) in its colour (x.col; else the reference's purple) with its tip on its place (a block of fills, one per colour:
         G-ESAA REF PIN <RRGGBB>, made by the app); its name beside it, below. A pin off the plan's sheets is left out (counted). */
      const PIN_H = 4.0 / NU, PIN_W = 3.6 / NU, pinBlk = (hex) => { const c = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex.toUpperCase() : '#7048E8', nm = `G-ESAA REF PIN ${c.slice(1)}`;
        if (!S.blocks.has(nm)) { const ring = []; for (let a = -30; a <= 210; a += 15) { const t = a * Math.PI / 180; ring.push(12 + 10 * Math.cos(t), 11 - 10 * Math.sin(t)); } ring.push(12, 31); const dot = []; for (let a = 0; a < 360; a += 30) { const t = a * Math.PI / 180; dot.push(12 + 3.6 * Math.cos(t), 11 - 3.6 * Math.sin(t)); }
          fillBlocks(d, S, [{ name: nm, icon: { w: 24, h: 32, f: [{ c, l: [ring] }, { c: '#FFFFFF', l: [dot] }] } }]); } return S.blocks.has(nm) ? nm : null; };
      for (const [xi, x] of job.refs.entries()) {
        const P = (Array.isArray(x && x.pts) ? x.pts : []).filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]]), nm = String((x && x.name) || '').replace(/[\x00-\x1f]+/g, ' ').trim().toUpperCase().slice(0, 60);
        /* (beta 7.26, grid and reference items) each one an item of its own (refpin: / refline: / refarea:<its key in the reference: x.k, as the app picks it
           (p3, l0, a2); else its place in the list>), its name another (reftx:<key>, its part, below) */
        const rk = x && x.k != null && String(x.k).trim() ? String(x.k).trim() : String(xi), rid = `${x && x.kind === 'pin' ? 'refpin' : x && x.kind === 'line' ? 'refline' : 'refarea'}:${rk}`;
        if (x && x.kind === 'pin') {
          const q = P[0]; if (!q || !onSheet(q)) { refDo.n.outside++; continue; }
          const ic = x.icon && x.icon.file && +x.icon.px > 0 && +x.icon.py > 0 ? x.icon : null;
          if (ic) { const k = PIN_W / Math.max(+ic.px, +ic.py), w = +ic.px * k, h = +ic.py * k; preOwn(rid, 'refpin', { label: nm, at: q, icon: true }, () => getImgs().image(o, RL(), String(ic.file), +ic.px, +ic.py, q[0] - w / 2, q[1] - h / 2, w, h)); refDo.pins.push(Spots.box(q[0], q[1], w * 1.1, h * 1.1, 0)); refDo.n.icons = (refDo.n.icons || 0) + 1; if (nm) refDo.names.push({ nm, q, kind: 'pin', u: [1, 0], rw: w / 2, rh: h / 2, rid }); }
          else { const B = pinBlk(x.col); preOwn(rid, 'refpin', { label: nm, at: q }, () => { if (B) o.insert(RL(), B, q[0], q[1] + PIN_H / 2, { scale: PIN_H }); else o.circle(RL(), q[0], q[1], 0.9 / NU); }); const hc = [q[0], q[1] + PIN_H * 0.656]; refDo.pins.push(Spots.box(q[0], q[1] + PIN_H / 2, PIN_H * 0.8, PIN_H * 1.05, 0)); if (nm) refDo.names.push({ nm, q: hc, kind: 'pin', u: [1, 0], rw: PIN_H * 0.4, rh: PIN_H * 0.35, dn: PIN_H * 0.66, rid }); }
          refDo.n.pins++;
        } else if (x && (x.kind === 'line' || x.kind === 'area')) {
          if (P.length < 2 || (x.kind === 'area' && P.length < 3)) { refDo.n.outside++; continue; }
          const parts = x.kind === 'area' ? [clipRing(P)].filter((r) => r.length >= 3) : clipLine(P, box).filter((l) => l.length > 1);
          const R0 = parts.map((l) => runs(x.kind === 'area' ? [...l, l[0]] : l)), at = R0.map((r) => r.best).filter(Boolean).sort((a, b) => b.len - a.len)[0];
          let inside0 = null; if (x.kind === 'area' && !at) for (const c of used.values()) { const m = [gox + (c.i + 0.5) * cell, goy + (c.j + 0.5) * cell]; if (inRing(m, P)) { inside0 = m; break; } } // (an area round the whole plan: its name on the first sheet it holds)
          if (!parts.length || (!R0.some((r) => r.any) && !inside0)) { refDo.n.outside++; continue; }
          preOwn(rid, x.kind === 'area' ? 'refarea' : 'refline', { label: nm, at: parts[0][0].slice() }, () => { // ((beta 7.26) the item: its parts on the sheets and its holes)
            parts.forEach((l) => o.lwpoly(RL(), l, x.kind === 'area' ? { closed: true } : {})); refDo.n[x.kind === 'area' ? 'areas' : 'lines']++;
            if (x.kind === 'area' && Array.isArray(x.h)) for (const H of x.h) { const hr = Array.isArray(H) ? clipRing(H.filter((q) => Array.isArray(q) && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]])) : []; if (hr.length >= 3) o.lwpoly(RL(), hr, { closed: true }); } }); // (its holes)
          if (nm && (at || inside0)) refDo.names.push({ nm, q: at ? at.q : inside0, kind: at ? x.kind : 'pin', u: at ? at.u : [1, 0], rw: 0, rh: 0, rid });
        } else refDo.n.outside++;
      }
    }
    R.edges.forEach((l) => { const [k, x] = rdK(lay('ROAD PAVEMENT'), { closed: l.closed, ...rdW }); o.lwpoly(k, l.pts, x); });
    R.paths.forEach((l) => { const [k, x] = rdK(lay('ROAD PAVEMENT'), { color: 8, ...rdW }); o.lwpoly(k, l, x); });
    R.bridges.forEach((l) => { const [k, x] = rdK(lay('BRIDGE', 'ROAD PAVEMENT'), { color: 5, ...rdW }); o.lwpoly(k, l, x); });
    const nRoads = R.roads.length;
    if (nRoads) kmBox.forEach((b) => o.text(lay('BASEMAP'), b[0] + 5, b[1] - 12, 4, `ROADS: (c) OPENSTREETMAP CONTRIBUTORS (ODbL)${job.roadsNote ? ` · ${String(job.roadsNote).toUpperCase()}` : ''}`, kitT('PLAN VICINITY MAP', { style: 'arial' }))); // ((templates, As-plan kit) in the kit's map style)

    /* the route: poles beside their road, the cable on the road side of the poles, every label where it does not overlap */
    const spots = new Spots(), byId = new Map(pts.map((p) => [String(p.id), p])), nb = new Map();
    // v2.41: the user's style for the numbers, the IDs of the points on the cable and the vicinity map (the app's Drawing style)
    const NS = { ...NUM_STYLE, ...(job.numStyle || {}) }, IDS = { ...ID_STYLE, ...(job.idStyle || {}) }, VS = { ...VIC_STYLE, ...(job.vicStyle || {}) };
    const idStyle = IDS.bold ? (LOOK && LOOK.style ? 'G-ESAA BOLD' : addBoldStyle(d, S, 'G-ESAA BOLD') || 'arial') : 'arial'; // ((beta 7.15, Template look) with a look: its bold, by that name (no Arial bold style made))
    const idText = (ly, x, y, h, txt, rr, col) => o.text(ly, x, y, h, txt, { rot: rr, ha: 1, va: 2, style: idStyle, color: col != null ? col : IDS.color || null }); // an ID, bold or not, in its colour (a pin's own colour first)
    spans.forEach((s) => [[s.ia, s.ib], [s.ib, s.ia]].forEach(([x, y]) => { const P = byId.get(String(x)), Q = byId.get(String(y)); if (P && Q && P !== Q) (nb.get(P) || nb.set(P, []).get(P)).push(Q); }));
    const symOf = (p) => (p.status === 'Proposed' || p.status === 'New' ? POLE_SYM.prop : p.telco ? POLE_SYM.tel : POLE_SYM.elec);
    // v2.34: the road edges near the route are obstacles too: labels, span lengths and photos keep off the road lines
    // v2.41.1: with their rounded corners as drawn (the straight line across a corner missed up to a metre of the curve); the same
    //          pieces, by place, keep the pole symbols off the road lines (step 1)
    const EDGE_C = 12, edgeG = new Map();
    { const nearRoute = (m) => pts.some((p) => Math.abs(p.E - m[0]) < 160 && Math.abs(p.N - m[1]) < 160);
      for (const l of flatEdges(R.edges)) for (let k = 1; k < l.length; k++) {
        const a = l[k - 1], b = l[k], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = dist2(a, b);
        if (!(L > 0.05) || !nearRoute(m)) continue;
        spots.add(Spots.box(m[0], m[1], L, 0.25, deg(unit(a, b))), 'road');
        for (let x = Math.floor(Math.min(a[0], b[0]) / EDGE_C); x <= Math.floor(Math.max(a[0], b[0]) / EDGE_C); x++)
          for (let y = Math.floor(Math.min(a[1], b[1]) / EDGE_C); y <= Math.floor(Math.max(a[1], b[1]) / EDGE_C); y++) { const key = `${x},${y}`; (edgeG.get(key) || edgeG.set(key, []).get(key)).push([a, b]); }
      } }
    if (refDo && refDo.pins.length) spots.add(refDo.pins, 'ref'); // ((beta 7.24, houses and reference) the picked pins: the labels keep off them)
    const edgesNear = (q) => { const gx = Math.floor(q[0] / EDGE_C), gy = Math.floor(q[1] / EDGE_C), s = new Set(); for (let x = gx - 1; x <= gx + 1; x++) for (let y = gy - 1; y <= gy + 1; y++) for (const e of edgeG.get(`${x},${y}`) || []) s.add(e); return [...s]; };
    // 1. each pole beside the nearest road (within 25 m of its edge), on the side of its pin. v2.34: one size for every pole,
    //    label and photo of the drawing, smaller when poles stand close (k: 1 when most poles are 25 m apart or more, down to
    //    0.6; set by the closest fifth of the poles, so one close pair does not shrink everything)
    // v2.39: as the company's own plans (measured on two of them): the pole's centre 2.5 m outside the road edge, the cable 1.4 m inside
    // the road along that edge (v2.34 to v2.38: 2 m outside the edge); a point the cable runs through (ODC, handhole…) on the cable
    const POLE_OUT = 2.5, CABLE_IN = 1.4, CABLE_OFF = 1.0; // CABLE_OFF: a pole off the road (kept at its pin): the cable this far past its edge
    // v2.37: a pin placed or moved by hand (and a proposed pole) within KEEP_EDGE of the road edge is tidied beside the road like the
    // others; farther from the road (inside a property, to reach a site) it stays where it was put
    const KEEP_EDGE = 6;
    // v2.37: the points the cable runs through that are not poles stand on the cable line beside the road, the cable meeting their sides
    const INLINE_EL = new Set(['ODC', 'Handhole', 'Manhole', 'Service box']);
    /* beta 6.9: a pull-off (3 poles) or a cross-over (4 poles), at a corner with no pole: the cable goes through it; a small square or
       circle (red: proposed) on its own block and layer, a thin continuous line (layer MESSENGER) for each extended messenger to its
       poles (p.att), and its name in a dashed bubble above it (after the span lengths and the cables' labels, see below). */
    const JNW = { 'Pull-off': { w: 'PULL-OFF', b: 'G-ESAA PULL-OFF' }, 'Cross-over': { w: 'CROSS-OVER', b: 'G-ESAA CROSS-OVER' } }, jnDone = [];
    const jnSpans = new Set(spans.map((s) => (String(s.ia) < String(s.ib) ? `${s.ia}|${s.ib}` : `${s.ib}|${s.ia}`))); // (beta 7.1: an arm on a span carries the FOC)
    const polesOnly = pts.filter((p) => p.el === 'Pole');
    const kG0 = LKI && Number.isFinite(+job.lock.kG) && +job.lock.kG > 0 ? +job.lock.kG : null; // ((beta 7.21, fast edits) the size kept with the places: a pole moved or added does not make everything larger or smaller)
    const nns = kG0 ? [] : polesOnly.map((p) => { let nn = 1e9; for (const q of polesOnly) if (q !== p) nn = Math.min(nn, Math.hypot(q.E - p.E, q.N - p.N)); return nn; }).filter((v) => v < 1e8).sort((a, b) => a - b);
    const kG = kG0 || Math.max(0.6, Math.min(1, (nns.length ? nns[Math.floor(nns.length * 0.2)] : 25) / 25)) / NU; // (beta 4.8: Tidy: on a finer grid, as much smaller)
    rep.lock.kG = kG;
    for (const p of polesOnly) p.k = kG;
    for (const p of pts) {
      p.dp = [p.E, p.N]; p.td = null; p.near = null; p.keep = !!(p.adjusted || p.status === 'Proposed' || p.status === 'New');
      if (p.el === 'Pole') { p.sym = S.blocks.has(symOf(p).b) ? symOf(p) : { ...symOf(p), b: null }; if (postKind(p)) p.sym = { ...p.sym, post: true }; p.rp = p.sym.r * p.k; } /* ((beta 7.22, entrance post) post: its square) */ else if (INLINE_EL.has(p.el)) p.rp = 0; else continue; // ((beta 7.22) the comment ends before the else: a line comment there cut off the else and its continue, and a pull-off or cross-over was laid out as a pole)
      // v2.42.27: a pole on the route beside the road its cable runs along (its arm square to the cable), not a nearer cross street
      const Q = p.el === 'Pole' ? (nb.get(p) || []) : [], tq = Q.length >= 2 ? unit([Q[0].E, Q[0].N], [Q[1].E, Q[1].N]) : Q.length === 1 ? unit([p.E, p.N], [Q[0].E, Q[0].N]) : null;
      const near = nearestRoad(R.roads, p.dp, 25, tq && Number.isFinite(tq[0]) && (tq[0] || tq[1]) ? tq : null); if (!near) continue;
      p.near = near; p.side = near.d < 0.4 ? 0 : near.side;
    }
    for (const p of pts) if (p.near && !p.side) { const q = (nb.get(p) || []).find((x) => x.near && x.side && x.near.ri === p.near.ri); p.side = q ? q.side : 1; }
    for (const p of pts) {
      if (!p.near) continue;
      const out = (nr, side) => [-nr.dir[1] * side, nr.dir[0] * side], n = out(p.near, p.side);
      // an ODC is always set in line with the road (v2.37); the others keep a hand-placed pin that is well off the road
      if (p.keep && p.near.edge > KEEP_EDGE && p.el !== 'ODC') { p.td = [-n[0], -n[1]]; p.moved = 0; p.kept = true; continue; }
      if (p.handAt) { p.td = [-n[0], -n[1]]; p.moved = 0; p.kept = true; if (p.el === 'Pole' && p.near.edge > 0.3 && p.near.edge <= KEEP_EDGE) p.cab = p.near.edge + CABLE_IN; continue; } // ((beta 7.11, Drawing tools) a point placed by hand on the Drawing: exactly there; a pole beside a road, its cable in that road's lane)
      const off = p.el === 'Pole' ? Math.max(POLE_OUT, p.rp + 0.6) : -CABLE_IN; // a pole beside the road, the cable's line inside it; the others on that line
      let q = add2(p.near.c, n, p.near.r.hw + off);
      if (off > 0) for (let it = 0; it < 4; it++) { const o2 = nearestRoad(R.roads, q, off - 0.1); if (!o2) break; q = add2(o2.c, out(o2, o2.side), o2.r.hw + off); } // a corner: out of the other road too
      p.dp = q; p.td = [-n[0], -n[1]]; p.moved = dist2(q, [p.E, p.N]); if (p.el === 'Pole') p.cab = off + CABLE_IN; // from the pole's centre to the cable
    }
    // v2.41.1: a pole symbol that would touch a road edge line (a rounded street corner, or the corners of the X of an electric pole
    //          beside a slanted road) is moved off it, by as little as needed (3 m at most) and never into a road; the cable stays where
    //          it was. Where that is not possible the pole stays as it was.
    let nCleared = 0;
    for (const p of pts) {
      if (p.el !== 'Pole' || !p.near || p.kept) continue;
      const reach = (v) => p.rp * ((p.sym.x && p.sym.b) || p.sym.post ? Math.abs(v[0]) + Math.abs(v[1]) : 1) + 0.3; // the symbol's reach in direction v, and a little room ((beta 7.22) a post's square: as an X's)
      const worst = (q) => { let w = null; for (const [a, b] of edgesNear(q)) {
        const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2));
        const c = [a[0] + t * dx, a[1] + t * dy], d = dist2(q, c), v = d > 1e-6 ? [(q[0] - c[0]) / d, (q[1] - c[1]) / d] : [-p.td[0], -p.td[1]], need = reach(v) - d;
        if (need > 0 && (!w || need > w.need)) w = { need, v };
      } return w; };
      let q = p.dp.slice(), w = worst(q);
      if (!w) continue;
      for (let it = 0; it < 10 && w; it++) { q = add2(q, w.v, w.need + 0.02); w = worst(q); }
      if (w || dist2(q, p.dp) > 3 || R.idx.inside(q, -1, -0.2)) continue; // no room: as it was
      const mv = [q[0] - p.dp[0], q[1] - p.dp[1]];
      if (p.cab) p.cab -= mv[0] * p.td[0] + mv[1] * p.td[1];
      p.dp = q; p.moved = dist2(q, [p.E, p.N]); nCleared++;
    }
    const tangent = (p) => { const Q = nb.get(p) || []; return Q.length >= 2 ? unit(Q[0].dp, Q[1].dp) : Q.length === 1 ? unit(p.dp, Q[0].dp) : [1, 0]; };
    // 2. where the cable meets each pole: on its road side, past its arm when it has one
    for (const p of pts) {
      if (p.el !== 'Pole') { p.A = p.dp; continue; }
      p.arm = armOf(p.armType); if (p.arm && !S.blocks.has(p.arm.b)) p.arm = null;
      { /* beta 6.7 (the owner: "the blocks model must be the same on the new, only that it is colored blue (Existing)"): an extension arm
           26" / 44.5" or a 10-pin alley arm already on the pole (its details, p.armText) is drawn with the template's model of that arm,
           as a new one is, at its length (the cable meets its end), blue; beside a new arm when the pole has one too */
        const exA = p.telcoArm && p.armText && !/TELCO/i.test(p.armText) ? armOf(p.armText) : null;
        if (exA && S.blocks.has(exA.b)) { if (p.arm) p.arm2 = { ...exA, ex: true }; else p.arm = { ...exA, ex: true }; } }
      if (!p.td) { const t = tangent(p), L = [-t[1], t[0]], q = (nb.get(p) || []).find((x) => x.td); let s = 1; if (q) { const tq = tangent(q); s = Math.sign(q.td[0] * -tq[1] + q.td[1] * tq[0]) || 1; } p.td = [L[0] * s, L[1] * s]; p.free = true; }
      // v2.39: beside a road the cable runs along its line inside the road, an arm reaching it; a pole away from the roads keeps the
      // cable close by (past its arm when it has one)
      let reach = p.cab ? p.cab : p.rp + (p.arm ? p.arm.reach : CABLE_OFF);
      // v2.42: an arm is drawn at its own length again (v2.37, and the template's legend: single and double 5 m, extension 6–7 m), the
      //        cable meeting its end (v2.39 to v2.41 drew it only from the pole to the cable's usual line, 2 m or so, too small to read).
      //        On a narrow road the pole is set back from the road (3 m at most) so the cable stays in the road, 1 m from its far side;
      //        only beyond that is the arm drawn shorter.
      if (p.arm && p.cab && p.near && !p.handAt) {
        const want = p.rp + p.arm.reach, maxDepth = Math.max(CABLE_IN, 2 * p.near.r.hw - 1.0); let dE = p.cab - CABLE_IN; // pole centre → road edge
        const over = want - dE - maxDepth;
        if (over > 0) { const back = Math.min(3, over); p.dp = add2(p.dp, p.td, -back); dE += back; p.moved = dist2(p.dp, [p.E, p.N]); }
        reach = Math.min(want, dE + maxDepth);
      }
      p.armLen = p.arm ? Math.max(1, reach - p.rp) : 0;
      p.A = add2(p.dp, p.td, reach);
    }
    // v2.37: how far each point is from the homing (a site or an ODF on the route) along the route: a NAP or an ODC faces it
    const homeD = new Map();
    { const start = pts.filter((p) => (p.el === 'Site' || p.el === 'ODF') && nb.has(p));
      if (!start.length && spans.length) { const s0 = byId.get(String(spans[0].ia)); if (s0) start.push(s0); }
      start.forEach((p) => homeD.set(p, 0));
      for (let it = 0, ch = true; ch && it < pts.length + 2; it++) { ch = false; for (const [p, Q] of nb) { const dp0 = homeD.get(p); if (dp0 == null) continue; for (const q of Q) { const v = dp0 + dist2(p.dp, q.dp); if (!(homeD.get(q) <= v)) { homeD.set(q, v); ch = true; } } } } }
    const hd = (p) => (homeD.has(p) ? homeD.get(p) : 1e12);
    /** The way along the cable at a point, pointing away from the homing. */
    const downAt = (p) => {
      const Q = nb.get(p) || []; if (!Q.length) return p.near ? p.near.dir : [1, 0];
      if (Q.length === 1) return hd(Q[0]) <= hd(p) ? unit(Q[0].A, p.A) : unit(p.A, Q[0].A);
      const up = Q.slice().sort((a, b) => hd(a) - hd(b))[0], dn = Q.find((x) => x !== up);
      return unit(up.A, dn.A);
    };
    // v2.37: a NAP or a closure recorded as its own pin stands on its pole (the nearest pole of the route, within 30 m)
    for (const q of pts) {
      if ((q.el !== 'NAP' && q.el !== 'Closure') || q.handAt) continue; // ((beta 7.11, Drawing tools) one placed by hand: drawn where it was put)
      let best = null, bd = 30; for (const p of polesOnly) { if (!nb.has(p)) continue; const dd = Math.hypot(p.E - q.E, p.N - q.N); if (dd < bd) { bd = dd; best = p; } }
      if (!best) continue;
      if (q.el === 'NAP' && !best.nap && !best.napId) { best.nap = true; best.napId = q.poleId || ''; best.napType = best.napType || q.napType || ''; best.napOld = q.status === 'Existing'; q.onPole = best; }
      else if (q.el === 'NAP' && !best.nap2 && !best.nap2Id && (q.poleId || '') !== (best.napId || '')) { best.nap2 = true; best.nap2Id = q.poleId || ''; best.nap2Type = q.napType || ''; best.nap2Old = q.status === 'Existing'; q.onPole = best; } // v2.42: its second box
      if (q.el === 'Closure' && !best.closure && !best.closureId) { best.closure = true; best.closureId = q.poleId || q.closureId || ''; q.onPole = best; }
    }
    // v2.37: the blocks that sit ON the cable (NAPs of every kind, the ODC, handholes, manholes, service boxes): turned along the
    // cable (a NAP and an ODC with their input side toward the homing), the cable meeting their two sides, the ID below
    /* beta 4.8: Tidy tidies the whole map, not only the pole labels. W: the street's width where a thing sits (the distance between
       its road's two edge lines, as the roads are drawn), else the usual width of the streets along the route, else none (a drawing
       with no roads: the symbols at today's sizes). The symbols on the cable are made at most 0.7 W across (never larger), numbers at
       most W; every text of the route takes its size from TS, one set tied to W and to the size the GEO sheet prints at (its plot
       window fitted to its paper, as the PDF and a plot to fit print it). The street names stay as the template draws them. */
    const TIDY = job.labels === 'tidy', tidySym = [], tidyBadged = new Set(), tidyCard = new Set(); // (beta 4.8: the poles whose number / photo is in their Tidy label) // (tidySym: the IDs, loop lengths and closure names, level labels placed with the pole labels)
    const tidyPhAt = new Map(); // (beta 7.8, Drawing photos) where each photo in a Tidy pole block went (report.photoAt)
    const tidyNumPin = new Map(); // ((beta 7.13, Drawing fixes) the poles whose number in their Tidy block was placed by hand: their block (the number's size there, numBlk))
    const wMed = (() => { const ws = polesOnly.filter((p) => p.near && p.near.r.w > 0).map((p) => p.near.r.w).sort((a, b) => a - b); return ws.length ? ws[Math.floor(ws.length / 2)] : 0; })();
    const streetAt = (q) => { // [W, the street's direction or null] (inside a road: the narrowest road there (at a junction, the side street); outside: the nearest road)
      if (!wMed) return [0, null]; let w = 0, dir = null;
      for (const sg of R.idx.at(q)) { const dx = sg.b[0] - sg.a[0], dy = sg.b[1] - sg.a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((q[0] - sg.a[0]) * dx + (q[1] - sg.a[1]) * dy) / L2)); if (Math.hypot(q[0] - sg.a[0] - t * dx, q[1] - sg.a[1] - t * dy) <= sg.hw + 0.3 && (!w || 2 * sg.hw < w)) { w = 2 * sg.hw; dir = [dx / Math.sqrt(L2), dy / Math.sqrt(L2)]; } }
      if (w) return [w, dir]; const nr = nearestRoad(R.roads, q, 25); return nr && nr.r.w > 0 ? [nr.r.w, nr.dir] : [wMed, null];
    };
    const streetW = (q) => streetAt(q)[0];
    /** beta 4.8: how wide a symbol is across its street: its size along its axis (deg) and across it, turned as the street runs at q */
    const acrossSt = (al, ac, axDeg, q) => { const sd = streetAt(q)[1]; if (!sd) return Math.max(al, ac); const a = axDeg * Math.PI / 180, c = Math.abs(Math.cos(a) * sd[0] + Math.sin(a) * sd[1]), sn = Math.sqrt(Math.max(0, 1 - c * c)); return al * sn + ac * c; };
    const fitW = (across, q) => { const w = TIDY ? streetW(q) : 0; return w > 0 && across > 0.66 * w ? 0.66 * w / across : 1; }; // (the factor that makes a symbol at most 0.7 W across, a little less to be sure; 1: as it is)
    const TS = TIDY ? (() => { // (heights in metres. ladder: the sets tried, as printed (mm), largest first: the Tidy labels take the largest where they have room, see the end of step 8; job.tidyText [mm, mm]: one set, for tests)
      const K = printK || 0.62, w = wMed || 7, sz = ([a, b]) => { const l1 = Math.max(1.5, Math.min(a / K, 3.0)); return { l1, sm: Math.max(1.1, Math.min(b / K, 0.8 * l1)) }; }; // (beta 4.8: as printed (mm on the A3 PDF), not capped by the street: a finer grid makes them smaller in metres)
      const ladder = (Array.isArray(job.tidyText) ? [job.tidyText] : [[1.8, 1.3], [1.5, 1.15], [1.3, 1.0]]).map(sz); // (beta 4.8: 1.8 / 1.3 mm first, a finer grid making the room; smaller only where the finest grid has none)
      return { ...ladder[0], id: ladder[0].l1, ladder, pick(s) { this.l1 = s.l1; this.sm = s.sm; this.id = s.l1; }, span(W, k) { return Math.max(1.3 / K / (k || 1), Math.min(this.sm / (k || 1), 0.3 * (W || w))); }, /* (span lengths, cable labels: inside the street where they fit, 1.3 mm at least) */ ph: Math.max(6, 1.4 * w), mm: K, guys: [] }; // (ph: a photo's longest side)
    })() : null;
    const NAP_W = 25.2 * 0.7803353843555049;
    const NAPK = {
      '': ['proposed NAP', 'PROPOSED NAP', 'existing NAP', 'EXISTING NAP'], 'NAP 1x8': ['proposed NAP', 'PROPOSED NAP', 'existing NAP', 'EXISTING NAP'],
      'NAP 1x16': ['1_16NAP', 'PROPOSED NAP'], 'Dummy NAP': ['dummy nap', 'PROPOSED NAP'], 'NAP changed to 1:16': ['AUGMENT NAP 1X16', 'PROPOSED NAP', null, null, true],
      'Double NAP': ['proposed Double NAP', 'PROPOSED DOUBLE NAP', 'existing Double NAP', 'EXISTING DOUBLE NAP'],
      // v2.41: the LCP (local convergence point, a box on the pole for broadband: L4 = a 1:4 splitter) is a kind of NAP, on its pole
      'LCP 1x4': ['proposed LCP', 'PROPOSED LCP', 'existing LCP', 'EXISTING LCP'], 'Double LCP 2x1:8': ['LCP 2', 'PROPOSED DOUBLE LCP', 'EXISTING DOUBLE LCP', 'EXISTING DOUBLE LCP'] };
    const BLK = { // element: [new block, layer, scale, existing block, layer, scale]. v2.41: the ODC is not an LCP (it has its own cabinet below)
      Handhole: ['proposed Handhole', 'PROPOSED HH', 0.7803353843555049, 'HANDHOLE', 'EXISTING HH', 0.7803353843555049],
      Manhole: ['PROPOSED MAN HOLE', 'PROPOSED MH', 0.7803353843555049, 'MH', 'EXISTING MH', 1.749630906627053],
      'Service box': ['proposed service box', 'PROPOSED SERVICE BOX', 0.7803353843555049, 'SB', 'EXISTING SERVICE BOX', 1.749630906627053] };
    const inl = new Map(), cloLate = []; let nCloOff = 0; // (2.44.12: the crowded closures drawn away from their pole)
    /** (beta 7.11, Drawing tools) a closure's label: 'arrow' (PROPOSED CLOSURE and a red arrow, as before) or 'bubble' (the owner's CAD callout: a dashed
        circle round the closure, a pointer, its lines beside it; an existing closure gets one too): its own (style['clolbl:<id>'].callout), its kind's,
        Plan style's (job.cloStyle) */
    const cloCall = (p) => { const k = p ? `clolbl:${p.id}` : '', a = p && job.style && job.style[k] && job.style[k].callout, b = job.styleKind && job.styleKind.closurelabel && job.styleKind.closurelabel.callout, v = a || b || job.cloStyle; return v === 'bubble' ? 'bubble' : 'arrow'; };
    const BUB = (p) => cloCall(p) === 'bubble';
    /* 2.44.12: a closure in proportion to the drawing: its pentagon about a third of its street's width round (2.2 to 4.35 m, the
       template's size; 7 m streets where the roads are not known), its PROPOSED and ID as large as the other IDs. Where its pole is
       crowded (another point, or the riser's place toward a manhole, within a few metres) it is drawn on its cable a little away from
       the pole, where it covers nothing, else beside it with a line to it (below, with the closures not on the cable). */
    const cloR = (q) => { if (TIDY && q) return 4.35 * fitW(1.9 * 4.35, q) / kAt(q[0], q[1]); /* (beta 4.8: Tidy: 0.7 W at most, the grid's size) */ const nr = R.roads.length && q ? nearestRoad(R.roads, q, 25) : null, W = nr && nr.r.hw > 0 ? 2 * nr.r.hw : 7; return Math.max(2.2, Math.min(4.35, W / 3)); };
    const RISER_B = 'proposed riser', riserR = (() => { const b = blockBox(S, RISER_B, 0); return b ? Math.max(b[2] - b[0], b[3] - b[1]) * 0.7803353843555049 / 2 : 3; })();
    /* (beta 7.20, Drawing) the owner: "every edit reloads the drawing and it takes time for a large surveys": a point's spans looked up from its own list
       (spAt: the spans at each point, made once, the same spans in the same order), not the whole job's every time (on 800 poles a fifth of the build) */
    const spAt = new Map(); for (const s0 of spans) for (const P0 of new Set([byId.get(String(s0.ia)), byId.get(String(s0.ib))])) if (P0) (spAt.get(P0) || spAt.set(P0, []).get(P0)).push(s0);
    const ugOf = (p) => (nb.get(p) || []).filter((q) => q.A && (spAt.get(p) || []).some((s0) => ((byId.get(String(s0.ia)) === p && byId.get(String(s0.ib)) === q) || (byId.get(String(s0.ib)) === p && byId.get(String(s0.ia)) === q)) && (CABLE_STYLE[s0.cable] || CABLE_STYLE['']).aerial === false));
    const isRiser = (p) => !!p.riser || (ugOf(p).length > 0 && (spAt.get(p) || []).some((s0) => (byId.get(String(s0.ia)) === p || byId.get(String(s0.ib)) === p) && (CABLE_STYLE[s0.cable] || CABLE_STYLE['']).aerial !== false));
    const rOfPt = (q) => (q.el === 'Pole' ? q.rp || 1.2 : INLINE_EL.has(q.el) ? 3.2 : q.el === 'Site' ? 8 : 2);
    const cloCrowd = (p, Rc) => pts.some((q) => q !== p && !q.onPole && [q.A, q.dp].some((a) => a && dist2(a, p.A) < Rc + rOfPt(q) + 1.5))
      || (isRiser(p) && ugOf(p).some((q) => dist2(q.A, p.A) < Rc + 2 * riserR + rOfPt(q) + 1.5)); // (another point too near, or no room for the riser toward the underground)
    const pastPole = (p, u) => add2(p.A, u, Math.max(rOfPt(p), p.riserAt ? (p.riserAt.c[0] - p.A[0]) * u[0] + (p.riserAt.c[1] - p.A[1]) * u[1] + p.riserAt.r : 0) + 0.6); // (2.44.12: along u from its cable point, past its symbol and its riser)
    const crowdAt = (p) => !!p.cloOff || (p.el === 'Pole' && !!p.A && isRiser(p) && ugOf(p).some((q) => dist2(q.A, p.A) < 2 * riserR + rOfPt(q) + (p.rp || 1.2) + 2)); // (a riser pole with a manhole or pole close on its underground side)
    const blkEnd = (it, A, toward) => { if (!it) return A; if (it.radial) return add2(it.at, unit(it.at, toward), it.hl); const e1 = add2(it.at, it.ax, -(it.hlo || it.hl)), e2 = add2(it.at, it.ax, it.hhi || it.hl); return dist2(e1, toward) <= dist2(e2, toward) ? e1 : e2; }; // v2.42.24: where a cable meets a block on it (a closure: from its own direction)
    const W_LBL0 = (t) => (t === 'road' ? 0.2 : 1);
    const odcBlk = odcIso(); // v2.41: the ODC block (made when the plan has an ODC)
    if (pts.some((p) => p.el === 'ODC')) { addLayer(d, S, 'G-ESAA PROPOSED ODC', 1); addLayer(d, S, 'G-ESAA EXISTING ODC', 5); defineBlock(d, S, ODC_BLOCK, odcBlk.polys, odcBlk.texts); }
    /** (beta 7.11, Drawing tools) a pole placed by hand (job.poleAt) is drawn exactly there: the block on its cable (a NAP, its two boxes, a closure) and the
        cable's point there go out from it, need metres from its centre, instead of the pole stepping back from them */
    const inlOut = (p, it, need) => { const nA = add2(p.dp, p.td, need), dv = [nA[0] - p.A[0], nA[1] - p.A[1]], mv = (q) => [q[0] + dv[0], q[1] + dv[1]];
      p.A = nA; it.at = nA; for (const x of it.parts || []) x.at = mv(x.at); if (it.inner) it.inner = it.inner.map((seg) => seg.map(mv)); };
    const inlineOf = (p, b, layer, sc, faced, flip) => {
      const bb = blockBox(S, b, 0), bt = blockBoxT(S, b); if (!bb || !bt) return null;
      const w = bb[2] - bb[0], h = bb[3] - bb[1]; if (!sc) sc = NAP_W / ((bt[2] - bt[0]) || w || 1); // as wide as the NAP, its texts included
      if (TIDY) { const bA = blockBoxA(S, b, 0) || bb; sc *= fitW(acrossSt(Math.max(w, bt[2] - bt[0], bA[2] - bA[0]) * sc, Math.max(h, bt[3] - bt[1], bA[3] - bA[1]) * sc, deg(downAt(p)), p.A), p.A) / kAt(p.A[0], p.A[1]); } // beta 4.8: Tidy: at most 0.7 W across its street (its arcs too; turned as the cable runs there)
      const cx = ((bb[0] + bb[2]) / 2) * sc; // the block is drawn centred on its lines; its texts may reach further on one side
      const t = downAt(p), rot = faced ? deg(t) + (flip ? 180 : 0) : readable(deg(t)), ax = rotv([1, 0], faced ? deg(t) : rot);
      const lo = bt[0] * sc - cx, hi = bt[2] * sc - cx, hlo = Math.max(-lo, (w * sc) / 2), hhi = Math.max(hi, (w * sc) / 2), mir = faced && flip; // its two sides along the cable
      return { p, at: p.A, b, layer: lay(layer, 'MISC'), sc, rot, ax, hl: Math.max(hlo, hhi), hlo: mir ? hhi : hlo, hhi: mir ? hlo : hhi, hh: Math.max((h * sc) / 2, ((bt[3] - bt[1]) * sc) / 2) };
    };
    for (const p of pts) {
      if (p.onPole) continue;
      const isNew = p.status === 'Proposed' || p.status === 'New';
      if (p.el === 'Pole' && (p.nap || p.napId || p.nap2 || p.nap2Id)) {
        // v2.42: a pole may carry two boxes (e.g. an LCP 1:4 and a NAP 1:16): side by side on the cable, the first toward the homing
        const boxOf = (type, isOld, id) => { const k = NAPK[type || ''] || NAPK[''], old = isOld && k[2] && S.blocks.has(k[2]), b = old ? k[2] : k[0]; if (!S.blocks.has(b)) return null; const x = inlineOf(p, b, old ? k[3] : k[1], 0, true, !!k[4]); if (x) x.label = id || ''; return x; };
        const one = p.nap || p.napId ? boxOf(p.napType, p.napOld, p.napId) : null, two = p.nap2 || p.nap2Id ? boxOf(p.nap2Type, p.nap2Old, p.nap2Id) : null;
        let it = one || two; if (!it) continue;
        if (one && two) {
          const G = 1.2, c1 = add2(p.A, one.ax, -(one.hhi + G / 2)), c2 = add2(p.A, two.ax, two.hlo + G / 2);
          one.at = c1; two.at = c2;
          it = { ...one, at: p.A, parts: [one, two], inner: [[add2(c1, one.ax, one.hhi), add2(c2, two.ax, -two.hlo)]], hlo: one.hlo + one.hhi + G / 2, hhi: two.hlo + two.hhi + G / 2, hh: Math.max(one.hh, two.hh) };
          it.hl = Math.max(it.hlo, it.hhi);
        }
        it.kind = 'nap'; inl.set(p, it);
        // the pole symbol beside the NAP, not under it (v2.42.24: the closure's too, below)
        // v2.39.1: an arm keeps its usual length and ends at the NAP's side (it crossed the NAP); the pole stands that much further out
        const need = it.hh + p.rp + (p.arm ? Math.max(0.8, p.armLen) : 0.8), cur = dist2(p.dp, p.A);
        if (cur < need && p.handAt) inlOut(p, it, need); else if (cur < need) p.dp = add2(p.A, p.td, -need); // ((beta 7.11, Drawing tools) a pole placed by hand stays: its NAP, on the cable, goes out from it)
        if (p.arm) p.armLen = Math.max(0.8, dist2(p.dp, p.A) - p.rp - it.hh);
      } else if (p.el === 'ODC') { // v2.41: the ODC cabinet (the template has no ODC model): G-eSAA's block, an isometric view of the cabinet of the
        // photo marker, upright, on the cable (the cable meets its two sides)
        const t = downAt(p), rot = readable(deg(t)), ax = rotv([1, 0], rot), sc = ODC_H * (TIDY ? fitW(Math.max(odcBlk.w, odcBlk.h) * ODC_H, p.A) / kAt(p.A[0], p.A[1]) : 1), w = odcBlk.w * sc, h = odcBlk.h * sc; // (beta 4.8: Tidy: 0.7 W at most)
        const it = { p, at: p.A, b: ODC_BLOCK, odc: { w, h, isNew, sc }, layer: lay(isNew ? 'G-ESAA PROPOSED ODC' : 'G-ESAA EXISTING ODC'), sc, rot: 0, ax, hl: w / 2, hlo: w / 2, hhi: w / 2, hh: h / 2, lrot: rot };
        it.label = p.poleId || ''; it.kind = 'ODC'; it.col = pinColor(p); inl.set(p, it);
      } else if (p.el === 'Pole' && (p.closure || p.closureId) && S.blocks.has('P-Joint') && !(p.cloOff = cloCrowd(p, cloR(p.A)) ? { R: cloR(p.A) } : null)) {
        // v2.42.24: the closure ON the cable at its pole: the template's P-Joint pentagon (proposed: red filled; existing: a blue outline);
        // each cable meets its side from its own direction (radial), side by side within it; its texts where they cover nothing (2.44.12: in a
        // smaller pentagon the cables still end 0.9 m or more from its middle)
        const R = cloR(p.A), rin = R * Math.cos(Math.PI / 5), old = !!p.closureOld, t = downAt(p);
        const it = { p, at: p.A, b: 'P-Joint', layer: lay('P-JOINT'), sc: R, rot: 0, ax: rotv([1, 0], readable(deg(t))), hl: old ? rin : Math.max(rin * 0.4, 0.9), hh: R, rin, radial: true, kind: 'clo', cid: p.closureId || 'CLOSURE', old };
        it.hlo = it.hl; it.hhi = it.hl; inl.set(p, it);
        const need = R + p.rp + (p.arm ? Math.max(0.8, p.armLen) : 0.8), cur = dist2(p.dp, p.A); if (cur < need && p.handAt) inlOut(p, it, need); else if (cur < need) p.dp = add2(p.A, p.td, -need); if (p.arm) p.armLen = Math.max(0.8, dist2(p.dp, p.A) - p.rp - R); // the pole beside it, as beside a NAP ((beta 7.11, Drawing tools) one placed by hand stays: the closure goes out from it)
      } else if (INLINE_EL.has(p.el)) {
        const key = p.el, k = BLK[key];
        const old = !isNew && S.blocks.has(k[3]), b = old ? k[3] : k[0]; if (!S.blocks.has(b)) continue;
        let it = inlineOf(p, b, old ? k[4] : k[1], old ? k[5] : k[2], p.el === 'ODC', false); if (!it) continue;
        if ((nb.get(p) || []).some((q) => q.el === 'Pole' && q.A && isRiser(q) && dist2(q.A, p.A) < 12)) { // 2.44.12: a box beside a riser pole: smaller where it would reach another point's symbol
          const hd2 = Math.hypot(it.hl, it.hh), room = Math.min(...pts.filter((q) => q !== p && !q.onPole && (q.A || q.dp)).map((q) => Math.min(...[q.A, q.dp].filter(Boolean).map((a) => dist2(a, p.A))) - rOfPt(q) - 0.6));
          if (room < hd2) { const f = Math.max(0.6, room / hd2), it2 = inlineOf(p, b, old ? k[4] : k[1], (old ? k[5] : k[2]) * f, p.el === 'ODC', false); if (it2) it = it2; } }
        it.label = p.poleId || ''; it.kind = p.el; it.col = pinColor(p); inl.set(p, it);
      }
    }
    /* beta 6.1 (the owner: "follow road contours between HH or MH or SB … Follow road contours as default. Same with aerial"): with
       job.cableRoute 'road' (Drawing style › Cables: follow the road), a cable's line between two points along the same road follows that
       road's centre line between their projections, at the cable's own offset from it (drawn in from one end's offset to the other's);
       a span across a road, round a corner onto another road, far from a road or along a straight road stays straight. The written
       lengths stay the measured ones. 'straight' (or none given): straight from point to point, as before. */
    const WANT_RD = job.cableRoute === 'road', FOLLOW = WANT_RD && R.roads.some((r) => r.hw > 0 && r.pts.length > 2), rpCache = new Map();
    const projR = (r, p) => { let best = null, s0 = 0; for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, t0 = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (L * L), t = Math.max(0, Math.min(1, t0)), c = [a[0] + t * dx, a[1] + t * dy], d = dist2(p, c);
      if (!best || d < best.d) best = { s: s0 + t * L, d, side: (dx * (p[1] - a[1]) - dy * (p[0] - a[0])) >= 0 ? 1 : -1, past: (k === 1 && t0 < -1e-6) || (k === r.pts.length - 1 && t0 > 1 + 1e-6) }; s0 += L; } return best; }; // (past: beyond the road's end)
    const roadPath = (a, b) => { // the road-following line from a to b, or null (straight)
      if (!FOLLOW) return null; const L0 = dist2(a, b); if (L0 < 8) return null;
      const ck = `${a[0].toFixed(2)},${a[1].toFixed(2)}>${b[0].toFixed(2)},${b[1].toFixed(2)}`; if (rpCache.has(ck)) return rpCache.get(ck);
      let best = null;
      for (const r of R.roads) { if (!(r.hw > 0) || r.pts.length < 3) continue;
        const lo0 = Math.min(a[0], b[0]) - r.hw - 10, hi0 = Math.max(a[0], b[0]) + r.hw + 10, lo1 = Math.min(a[1], b[1]) - r.hw - 10, hi1 = Math.max(a[1], b[1]) + r.hw + 10; if (!r.pts.some((q) => q[0] >= lo0 && q[0] <= hi0 && q[1] >= lo1 && q[1] <= hi1)) continue;
        const pa = projR(r, a), pb = projR(r, b); if (!pa || !pb || pa.past || pb.past || pa.d > r.hw + 8 || pb.d > r.hw + 8) continue; // (a point beside the road, not past its end)
        if (pa.side !== pb.side && Math.min(pa.d, pb.d) > r.hw * 0.3) continue; // (a span across the road: straight)
        if (Math.abs(pb.s - pa.s) < 0.6 * L0) continue; // (not along this road)
        const sc = pa.d + pb.d; if (!best || sc < best.sc) best = { r, pa, pb, sc }; }
      let path = null;
      if (best) { const { r, pa, pb } = best, cum = [0]; for (let k = 1; k < r.pts.length; k++) cum.push(cum[k - 1] + dist2(r.pts[k - 1], r.pts[k]));
        const fw = pb.s >= pa.s, lo = Math.min(pa.s, pb.s), hi = Math.max(pa.s, pb.s), oa = pa.side * pa.d, ob = pb.side * pb.d, pts2 = [];
        const ks = []; for (let k = 1; k < r.pts.length - 1; k++) if (cum[k] > lo + 0.5 && cum[k] < hi - 0.5) ks.push(k); if (!fw) ks.reverse();
        for (const k of ks) { const n1 = unit(r.pts[k - 1], r.pts[k]), n2 = unit(r.pts[k], r.pts[k + 1]), nv = [-(n1[1] + n2[1]), n1[0] + n2[0]], nn = Math.hypot(nv[0], nv[1]) || 1, f = (cum[k] - pa.s) / ((pb.s - pa.s) || 1e-9), off = oa + (ob - oa) * f;
          const mi = Math.max(0.5, (n1[0] * n2[0] + n1[1] * n2[1] + 1) / 2) ** 0.5; pts2.push(add2(r.pts[k], [nv[0] / nn, nv[1] / nn], off / mi)); } // (mitred: the offset kept at a bend)
        if (pts2.length) { const P2 = [a, ...pts2, b], t0 = unit(a, b), dev = Math.max(...pts2.map((q) => Math.abs((q[0] - a[0]) * t0[1] - (q[1] - a[1]) * t0[0]))), Lp = P2.slice(1).reduce((t, q, i) => t + dist2(P2[i], q), 0);
          if (dev > 0.5 && Lp <= 1.6 * L0) path = P2; } }
      rpCache.set(ck, path); return path;
    };
    const bendLine = (line) => { if (!FOLLOW) return line; const out = [line[0]]; for (let i = 1; i < line.length; i++) { const pth = roadPath(line[i - 1], line[i]); if (pth) out.push(...pth.slice(1)); else out.push(line[i]); } return out; };
    const alongP = (pth, d) => { for (let i = 1; i < pth.length; i++) { const L = dist2(pth[i - 1], pth[i]); if (d <= L || i === pth.length - 1) return add2(pth[i - 1], unit(pth[i - 1], pth[i]), Math.min(d, L)); d -= L; } return pth[pth.length - 1]; }; // (the point d metres along a line)
    const spanPath = new Map(), routeLen = { aerial: { straight: 0, road: 0, spans: 0, bent: 0, list: [] }, ug: { straight: 0, road: 0, spans: 0, bent: 0, list: [] } }; // (each span's road-following line, for its labels; the lengths compared)
    // 3. the cable runs, broken where a block sits on the cable (it meets the block's sides)
    const chains = chainsOf(spans), label = new Map((runs || []).map((r) => [r.cable, r.label]));
    if (WANT_RD) for (const s0 of spans) { const P = byId.get(String(s0.ia)), Q = byId.get(String(s0.ib)); if (!P || !Q || !P.A || !Q.A) continue; const pth = roadPath(P.A, Q.A), g = (CABLE_STYLE[s0.cable] || CABLE_STYLE['']).aerial === false ? routeLen.ug : routeLen.aerial, L0 = dist2(P.A, Q.A);
      g.spans++; g.straight += L0; g.road += pth ? pth.slice(1).reduce((t, q, i) => t + dist2(pth[i], q), 0) : L0; if (pth) { g.bent++; g.list.push([String(s0.ia), String(s0.ib), +L0.toFixed(2), +pth.slice(1).reduce((t, q, i) => t + dist2(pth[i], q), 0).toFixed(2)]); spanPath.set(`${s0.ia}|${s0.ib}`, pth); spanPath.set(`${s0.ib}|${s0.ia}`, pth.slice().reverse()); } } // (beta 6.1)
    // v2.42.23: with fibers, each fiber is drawn as one line in its lane (below); the runs on them are not drawn as runs, but their
    // chains still give the runs' labels, the underground (HDD) and the vicinity map
    const spanLblAt = new Map(); // beta 6.0: where each span's length is written (for the BOQ table of each GEO sheet)
    const K2 = (a, b) => (String(a) < String(b) ? `${a}|${b}` : `${b}|${a}`), FIB = (job.fibs || []).filter((f) => f.path && f.path.length > 1 && f.steps && f.steps.length === f.path.length - 1);
    const nLane = new Map(), fibKeys = new Set(), laneStart = new Map(); // (the spans the new fibers draw; every fiber's spans; each new lane's start at a pole toward the next: the loops)
    FIB.forEach((f) => f.steps.forEach((s) => { if (s.gap) return; fibKeys.add(K2(s.a, s.b)); if (!f.ex) nLane.set(K2(s.a, s.b), Math.max(nLane.get(K2(s.a, s.b)) || 1, s.n || 1)); })); // (a gap is not drawn; a span with only existing fibers keeps its own cable, drawn as before)
    const piecesOf = (ch) => {
      const P = ch.ids.map((id) => byId.get(id)).filter(Boolean); if (P.length < 2) return null;
      const pieces = []; let cur = [];
      P.forEach((p, k) => {
        const it = inl.get(p); if (!it) { cur.push(p.A); return; }
        const e1 = add2(it.at, it.ax, -(it.hlo || it.hl)), e2 = add2(it.at, it.ax, it.hhi || it.hl), near = (q) => (it.radial ? blkEnd(it, it.at, q) : dist2(e1, q) <= dist2(e2, q) ? e1 : e2);
        const prev = k > 0 ? P[k - 1].A : null, next = k < P.length - 1 ? P[k + 1].A : null;
        const ein = prev ? near(prev) : null; let eout = next ? near(next) : null;
        if (ein && eout && ein === eout) eout = ein === e1 ? e2 : e1;
        if (ein) { cur.push(ein); pieces.push(cur); }
        if (it.inner) it.inner.forEach((seg) => pieces.push(seg.slice())); // v2.42: the cable between two boxes on one pole
        cur = eout ? [eout] : [];
      });
      if (cur.length) pieces.push(cur);
      return { P, pieces: pieces.filter((l) => l.length > 1) };
    };
    const cabLwL = (cable, existing, cores) => { const w = LKW(existing ? 'cableExisting' : 'cable'); return w != null ? w : cabLw(cable, existing, cores); }; // ((beta 7.15, Template look) the client's cable weights, else as before)
    const cabStyle = (cable, existing, cores) => { const st = CABLE_STYLE[cable] || CABLE_STYLE[''], lt = st.aerial ? ['DASHED', 'AERCA'].find((n) => S.ltypes.has(n)) : 'Continuous'; return { st, lt, color: existing ? 5 : st.color, lts: lt === 'DASHED' ? (existing ? 9 : 7) : 0, lwt: cabLwL(cable, existing, cores), ex: !!existing }; };
    const cabKit = (aerial, ex) => `PLAN CABLE ${aerial ? 'AE' : 'UG'}${ex ? ' EXISTING' : ''}`; // ((templates, As-plan kit) a cable's kit layer)
    const CABR = []; // ((beta 7.12, Drawing edit) the cable's lines as drawn: each span's cable an element of its own (cableline, DT))
    const drawCable = (line0, cs, bent) => { const line = bent ? line0 : bendLine(line0); const [kl, ko] = kitLine(cabKit(cs.st.aerial, cs.ex), lay(cs.st.layer, 'Proposed foc aerial'), { lwt: cs.lwt != null ? cs.lwt : CABLE_LWT, color: cs.color, lt: cs.lt, lts: cs.lts, gen: true }); CABR.push(o.lwpoly(kl, line, ko)); spots.line(line, 1.5); spots.list.slice(-line.length + 1).forEach((b) => { b.tag = 'cable'; }); };
    for (const ch of chains) {
      const r = piecesOf(ch); if (!r) continue;
      // v2.32: aerial cable as a broken line (DASHED at linetype scale 7, 9 when existing, as the template's own sample drawing),
      // underground solid; red new, blue existing (v2.37: underground green, as the legend). v2.36: its thickness as a line weight (0.70 mm),
      // not a polyline width: PDF converters other than AutoCAD (the one used to check the plan) drew a wide polyline solid, without its dashes
      const st = CABLE_STYLE[ch.cable] || CABLE_STYLE[''];
      ch.line = r.P.map((p) => p.A); ch.pieces = FOLLOW ? r.pieces.map(bendLine) : r.pieces; ch.ug = !st.aerial; // (beta 6.1: as drawn, for the HDD)
      if (!FIB.length) for (const line of r.pieces) drawCable(line, cabStyle(ch.cable, ch.existing)); // (beta 6.1: drawCable follows the road)
    }
    if (FIB.length) for (const ch of chainsOf(spans.filter((s) => !nLane.has(K2(s.ia, s.ib))))) { const r = piecesOf(ch); if (r) for (const line of r.pieces) drawCable(line, cabStyle(ch.cable, ch.existing)); } // the spans on no fiber
    /* v2.42.23: each fiber one line in its lane. On a span with n fibers the lanes are G apart (2.6 m: on paper at 1 : 1100 the two
       0.70 mm lines are clearly apart), on the road side of the cable (the first on the cable's own line, so none runs over a pole), in
       the order that keeps them from crossing (the app's lanes); at a corner the lanes meet (mitred); where a pole's two spans have
       other lanes the line moves over gently; a fiber starting or ending at a pole comes in to the cable there; at a closure, NAP or other
       block on the cable each lane meets the block's side, side by side within it. */
    const LANE_G = Math.max(1.8, 2.6 * kG);
    if (FIB.length) {
      const G = LANE_G, cross = (u, v) => u[0] * v[1] - u[1] * v[0], dot = (u, v) => u[0] * v[0] + u[1] * v[1], sub = (u, v) => [u[0] - v[0], u[1] - v[1]];
      const roadSg = (P0, Q0, nl) => { const tw = [(P0.td ? P0.td[0] : 0) + (Q0.td ? Q0.td[0] : 0), (P0.td ? P0.td[1] : 0) + (Q0.td ? Q0.td[1] : 0)]; return dot(nl, tw) < -1e-6 ? -1 : 1; };
      const laneVec = (st) => { // the lane's offset on its span (from the cable's line)
        const P0 = byId.get(String(st.a)), Q0 = byId.get(String(st.b)); if (!P0 || !Q0 || !P0.A || !Q0.A) return [0, 0];
        const t = unit(P0.A, Q0.A), nl = [-t[1], t[0]], n = Math.max(1, st.n || 1), sg = roadSg(P0, Q0, nl), off = st.z ? sg * (st.k || 0) * G : ((st.k || 0) - (n - 1) / 2) * G + sg * (n - 1) / 2 * G; // (beta 6.8: z, a span's own cable on lane 0 and only existing fibers: the lanes from its line toward the road; before, with the road on the right, the first existing one lay on the cable's own line)
        return [nl[0] * off, nl[1] * off];
      };
      const laneOff = (st) => { const P0 = byId.get(String(st.a)), Q0 = byId.get(String(st.b)); if (!P0 || !Q0 || !P0.A || !Q0.A) return 0; const t = unit(P0.A, Q0.A), nl = [-t[1], t[0]], n = Math.max(1, st.n || 1); return st.z ? roadSg(P0, Q0, nl) * (st.k || 0) * G : ((st.k || 0) - (n - 1) / 2) * G + roadSg(P0, Q0, nl) * (n - 1) / 2 * G; };
      const sideOf = (it, e, st) => { // the lane's point on a block's side: as on its span (the first lane on the cable's line), drawn in to fit within the block
        const P0 = byId.get(String(st.a)), Q0 = byId.get(String(st.b)), n = Math.max(1, st.n || 1);
        if (n < 2 || !P0 || !Q0) return e;
        const t = unit(P0.A, Q0.A), nl = [-t[1], t[0]], pr = it.radial ? nl : [-it.ax[1], it.ax[0]], sg = dot(pr, nl) < 0 ? -1 : 1, all = Array.from({ length: n }, (x, k) => laneOff({ ...st, k })), mx = Math.max(...all.map(Math.abs)), lim = 0.8 * (it.hh || G);
        const off = laneOff(st) * (mx > lim ? lim / mx : 1) * sg;
        if (it.radial) { const dr = unit(it.at, e), rr = it.old ? it.rin : it.hl; return add2(add2(it.at, dr, Math.sqrt(Math.max(0, rr * rr - off * off))), pr, off); } // (an outline: on its edge)
        return add2(e, pr, off);
      };
      for (const f of FIB) {
        const cs = cabStyle(f.cab, f.ex, f.cores);
        // the fiber's points with a cable point; a point missing breaks it
        let runs2 = [], rp = [], rs = [];
        f.path.forEach((id, i) => { const p = byId.get(String(id)); if (i > 0 && f.steps[i - 1].gap) { if (rp.length > 1) runs2.push([rp, rs]); rp = []; rs = []; } // (a gap breaks it)
          if (p && p.A) { if (rp.length) rs.push(f.steps[i - 1]); rp.push(p); } else { if (rp.length > 1) runs2.push([rp, rs]); rp = []; rs = []; } });
        if (rp.length > 1) runs2.push([rp, rs]);
        for (const [P, ST] of runs2) {
          // each span's line runs from its pole's cable point, or from the side of the block on the cable there, to the next one (as the cable)
          const m = P.length - 1, E = P.map((p, i) => { const it = inl.get(p); if (!it) return null;
            const e1 = add2(it.at, it.ax, -(it.hlo || it.hl)), e2 = add2(it.at, it.ax, it.hhi || it.hl), near = (q) => (it.radial ? blkEnd(it, it.at, q) : dist2(e1, q) <= dist2(e2, q) ? e1 : e2);
            const ein = i > 0 ? near(P[i - 1].A) : null; let eout = i < m ? near(P[i + 1].A) : null; if (ein && eout && ein === eout) eout = ein === e1 ? e2 : e1; return { it, ein, eout }; });
          const S0 = P.slice(0, m).map((p, j) => (E[j] ? E[j].eout : p.A)), S1 = P.slice(1).map((p, j) => (E[j + 1] ? E[j + 1].ein : p.A));
          const N = ST.map(laneVec), D = S0.map((a, j) => unit(a, S1[j])), Ls = S0.map((a, j) => dist2(a, S1[j])), Lt = Ls.map((L) => Math.min(3.2 * G, L / 3)); // (the length over which a lane moves over)
          const at = (j, s) => add2(add2(S0[j], D[j], s), N[j], 1); // on span j's lane, s metres from its start
          const offL = (j, q) => Math.abs(cross(D[j], sub(q, at(j, 0)))); // how far a point is from span j's lane
          if (!f.ex) for (let j = 0; j < m; j++) { const k1 = `${P[j].id}>${P[j + 1].id}`, k2 = `${P[j + 1].id}>${P[j].id}`; (laneStart.get(k1) || laneStart.set(k1, []).get(k1)).push({ s: E[j] && E[j].eout ? sideOf(E[j].it, E[j].eout, ST[j]) : at(j, 0), at0: at(j, 0), d: D[j] }); (laneStart.get(k2) || laneStart.set(k2, []).get(k2)).push({ s: E[j + 1] && E[j + 1].ein ? sideOf(E[j + 1].it, E[j + 1].ein, ST[j]) : at(j, Ls[j]), at0: at(j, Ls[j]), d: [-D[j][0], -D[j][1]] }); } // (where it starts as drawn: on a block's side)
          const pieces = []; let cur = [], u0 = 0; // (u0: how far along its current span's lane the line is)
          for (let i = 0; i <= m; i++) {
            const p = P[i], B = E[i];
            if (B) { // a block on the cable: the lane ends at its side and the next one starts at its other side, side by side within it
              if (B.ein) { const Q = sideOf(B.it, B.ein, ST[i - 1]); if (offL(i - 1, Q) > 0.05) cur.push(at(i - 1, Math.max(0, Ls[i - 1] - Lt[i - 1]))); cur.push(Q); pieces.push(cur); cur = []; }
              if (B.it.inner && B.it.inner.length) { const v = sideOf(B.it, [0, 0], ST[i] || ST[i - 1]); B.it.inner.forEach((seg) => pieces.push(seg.map((q) => add2(q, v, 1)))); } // (two boxes on the pole: the cable between them, in the fiber's lane)
              if (B.eout) { const Q = sideOf(B.it, B.eout, ST[i]); cur = [Q]; u0 = 0; if (offL(i, Q) > 0.05) { cur.push(at(i, Math.min(Ls[i], Lt[i]))); u0 = Math.min(Ls[i], Lt[i]); } }
              continue;
            }
            if (i === 0) { cur.push(at(0, 0)); continue; } // a start at a pole: its lane starts abreast of the pole
            if (i === m) { cur.push(at(m - 1, Ls[m - 1])); continue; } // an end: abreast of the pole
            const J = laneJoin(p.A, at(i - 1, 0), D[i - 1], Ls[i - 1], at(i, 0), D[i], Ls[i], u0, G); // a corner: the two lanes meet (beta 6.8: mitred, a sharp one cut off square; before, its bevel could swing a lane across the others)
            if (J) { cur.push(...J.pts); u0 = J.u; } else if (dist2(N[i - 1], N[i]) < 0.05) { cur.push(at(i, 0)); u0 = 0; } // straight on, the same lane
            else { cur.push(at(i - 1, Ls[i - 1] - Lt[i - 1]), at(i, Lt[i])); u0 = Lt[i]; } // straight on, another lane: moves over gently
          }
          if (cur.length) pieces.push(cur);
          /* beta 6.8: following the road, the lanes of a shared span follow it together: each piece along one span's lane takes that span's
             road-following cable line (spanPath), moved over by the lane's offset (mitred at its bends), between its two ends, and a point
             inside a span (where a lane moves over) sits on it too. Before, each lane looked for a road of its own, so two lanes beside each
             other could bend differently (one straight, the other with the road), closer than a lane apart or further. A fiber on no
             shared span: as before (bendLine). */
          const shared = ST.some((st) => (st.n || 1) > 1), oL = (j) => N[j][0] * -D[j][1] + N[j][1] * D[j][0]; // (the lane's offset left of its way)
          const onLane = (j, q) => { const v = sub(q, S0[j]); return Math.abs(cross(D[j], v) - oL(j)) < 0.01 ? dot(v, D[j]) : null; }; // (how far along span j's lane line q is; null: off it)
          const rlC = new Map(), roadLane = (j) => { if (rlC.has(j)) return rlC.get(j); const pth = spanPath.get(`${P[j].id}|${P[j + 1].id}`), ol = oL(j);
            const r = !pth || Math.abs(ol) < 1e-9 ? pth || null : pth.map((q, k) => { const a1 = k > 0 ? unit(pth[k - 1], q) : unit(q, pth[k + 1]), b1 = k < pth.length - 1 ? unit(q, pth[k + 1]) : a1, nv = [-(a1[1] + b1[1]), a1[0] + b1[0]], nn = Math.hypot(nv[0], nv[1]) || 1, mi = Math.max(0.5, (dot(a1, b1) + 1) / 2) ** 0.5;
              return add2(q, [nv[0] / nn, nv[1] / nn], ol / mi); });
            rlC.set(j, r); return r; };
          const roadAt = (rl, j, s) => { let pv = null; for (const q of rl) { const sq = dot(sub(q, S0[j]), D[j]); if (pv && pv[1] <= s && sq >= s) { const f = (s - pv[1]) / ((sq - pv[1]) || 1e-9); return [pv[0][0] + (q[0] - pv[0][0]) * f, pv[0][1] + (q[1] - pv[0][1]) * f]; } pv = [q, sq]; } return null; };
          const snap = (q) => { for (let j = 0; j < m; j++) { const s = onLane(j, q); if (s == null || s <= 0.5 || s >= Ls[j] - 0.5) continue; const rl = roadLane(j); return (rl && roadAt(rl, j, s)) || q; } return q; }; // (a point inside a span: on its road lane)
          const bendLane = (line) => { const out = [snap(line[0])];
            for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k];
              for (let j = 0; j < m; j++) { const sa = onLane(j, a), sb = onLane(j, b); if (sa == null || sb == null || !((sa + sb) / 2 > 0 && (sa + sb) / 2 < Ls[j])) continue; // (the span whose lane line it runs along)
                const rl = sb - sa >= 8 ? roadLane(j) : null; if (rl) rl.forEach((q) => { const s1 = dot(sub(q, S0[j]), D[j]); if (s1 > sa + 0.01 && s1 < sb - 0.01) out.push(q); }); break; }
              out.push(snap(b)); }
            return out; };
          for (const line of pieces) if (line.length > 1) { if (FOLLOW && shared) drawCable(bendLane(line), cs, true); else drawCable(line, cs); }
        }
      }
    }
    // v2.42.18: a span's other runs (run 2, run 3…): parallel to run 1, about a metre apart, each in its cable's style
    for (const s of spans) {
      const more = s.more || []; if (!more.length || fibKeys.has(K2(s.ia, s.ib))) continue; // (v2.42.23: a fiber span: its fibers are drawn above)
      const P0 = byId.get(String(s.ia)), Q0 = byId.get(String(s.ib)); if (!P0 || !Q0 || !P0.A || !Q0.A) continue;
      const a = P0.A, b = Q0.A, t = unit(a, b), nl = [-t[1], t[0]], r0 = Math.max(P0.rp || 0, 1.5), r1 = Math.max(Q0.rp || 0, 1.5), gap = 1.2 * kG;
      if (dist2(a, b) <= r0 + r1 + 1) continue;
      more.forEach((cab, i) => { // v2.42.20: a fiber in its lane (moreOff, beside the first fiber's line), an existing cable blue
        const st = CABLE_STYLE[cab] || CABLE_STYLE[''], lt = st.aerial ? ['DASHED', 'AERCA'].find((n) => S.ltypes.has(n)) : 'Continuous', off = gap * (s.moreOff ? s.moreOff[i] : i + 1), ex = !!(s.moreEx && s.moreEx[i]);
        const line = bendLine([add2(add2(a, t, r0), nl, off), add2(add2(b, t, -r1), nl, off)]); // (beta 6.1: following the road too)
        { const [kl, ko] = kitLine(cabKit(st.aerial, ex), lay(st.layer, 'Proposed foc aerial'), { lwt: cabLwL(cab, ex), color: ex ? 5 : st.color, lt, lts: lt === 'DASHED' ? (ex ? 9 : 7) : 0, gen: true }); CABR.push(o.lwpoly(kl, line, ko)); } spots.line(line, 1.0); // ((templates, As-plan kit) on its kit layer)
      });
    }
    // v2.42.20: an existing cable put on the plan (a fiber marked existing) where no new cable runs: blue, dashed, in its lane
    const exLbl = []; // v2.42.21: their size, labelled with the span lengths
    for (const s of job.exSpans || []) {
      const P0 = byId.get(String(s.ia)), Q0 = byId.get(String(s.ib)); if (!P0 || !Q0 || !P0.A || !Q0.A) continue;
      const a = P0.A, b = Q0.A, t = unit(a, b), nl = [-t[1], t[0]], r0 = Math.max(P0.rp || 0, 1.5), r1 = Math.max(Q0.rp || 0, 1.5), gap = 1.2 * kG;
      if (dist2(a, b) <= r0 + r1 + 1) continue;
      const st = CABLE_STYLE[s.cab] || CABLE_STYLE[''], lt = st.aerial ? ['DASHED', 'AERCA'].find((n) => S.ltypes.has(n)) : 'Continuous', off = gap * (s.off || 0);
      const line = bendLine([add2(add2(a, t, r0), nl, off), add2(add2(b, t, -r1), nl, off)]); // (beta 6.1)
      if (!FIB.length) { const [kl, ko] = kitLine(cabKit(st.aerial, true), lay(st.layer, 'Proposed foc aerial'), { lwt: cabLwL(s.cab, true, s.cores), color: 5, lt, lts: lt === 'DASHED' ? 9 : 0, gen: true }); CABR.push(o.lwpoly(kl, line, ko)); spots.line(line, 1.0); } // ((templates, As-plan kit) on its kit layer) // (v2.42.23: with fibers, drawn as a fiber above)
      if (job.cabLabels && s.cabLbl && s.cabLbl.length) exLbl.push({ P0, Q0, lines: s.cabLbl, bw: ((nLane.get(K2(s.ia, s.ib)) || 1) - 1) * LANE_G });
    }
    /* (stage 11, existing cable) the existing cables drawn along the road on the route map (job.xcab: only when the project puts them on its plan, Plan
       style › Cables): each one line as it was drawn (its points [E, N], on its side of the road), on the kit's PLAN CABLE AE EXISTING / PLAN CABLE UG
       EXISTING layer (else the cable's layer, blue, dashed when aerial: the existing cables' look); an end at an ODF drawn on to the ODF where the plan
       draws it; a hanging end with its note (the owner: "it can left hanging with a info text where it will go": "TO <where>"), a thin leader to it, in
       the first free place. For reference only: nothing counts them. Without job.xcab: nothing here (the plan as before, byte for byte). */
    if (XCAB.length) {
      let nX = 0;
      for (const c of XCAB) {
        const line = xcFull(c); if (line.length < 2) continue;
        const st = c.ug ? CABLE_STYLE.U144 : CABLE_STYLE[''], lt = st.aerial ? ['DASHED', 'AERCA'].find((n) => S.ltypes.has(n)) : 'Continuous', lw = LKW('cableExisting');
        const [kl, ko] = kitLine(cabKit(st.aerial, true), lay(st.layer, 'Proposed foc aerial'), { lwt: lw != null ? lw : exLw(+c.cores || 12), color: 5, lt, lts: lt === 'DASHED' ? 9 : 0, gen: true });
        o.lwpoly(kl, line, ko); spots.line(line, 1.0); nX++;
        for (const [w, at, nx] of [['end', line[line.length - 1], line[line.length - 2]], ['start', line[0], line[1]]]) {
          const e = c[w] || {}, txt = String(e.text || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 60); if (!txt || (e.odf != null && ptById.has(String(e.odf)))) continue;
          const u = unit(nx, at), h = 2.2 * kG, Ld = 3.5 * kG + 1;
          const cands = [0, 25, -25, 50, -50, 80, -80, 120, -120].map((a, i) => { const v = rotv(u, a), T = add2(at, v, Ld), ha = v[0] >= 0 ? 0 : 2, q = add2(T, [ha ? -1 : 1, 0], 0.5 * h); return { T, q, ha, cost: i, boxes: [textBoxA(q[0], q[1], h, txt, 0, ha, 2)] }; });
          const cb = lkPick(`xcab:${nX}:${w}`, cands, () => pick(spots, cands)); spots.add(cb.boxes); // ((beta 7.21, fast edits) its place kept with the plan's)
          o.lwpoly(...ldr(kl, [add2(at, unit(at, cb.T), 0.4), cb.T])); spots.line([at, cb.T], 0.3);
          o.text(kl, cb.q[0], cb.q[1], h, txt, kitT('PLAN CABLE LABEL', { ha: cb.ha, va: 2, style: 'arial', color: 5 }));
        }
      }
      rep.xcab = nX;
    }
    const rOf = (p) => (p.el === 'Pole' ? p.rp : inl.has(p) ? Math.max(inl.get(p).hl, inl.get(p).hh) : p.el === 'Site' ? 8 : 4); // (a point's reach round its centre as drawn)
    /* (beta 7.8, Drawing photos) a photo placed by hand on the Drawing, job.phPin { [pointId]: [dE, dN] }: its centre that far (metres) from its point as
       drawn (p.dp), at its usual size (Tidy: at the grid tried), never in a Tidy pole block; a thin line to its point where it does not touch it,
       as a photo further out has. Its box and its line are taken first, before the symbols' texts, the pole labels, the cable labels, the span
       lengths and the other photos, which keep off it. Across a sheet's edge, or off the sheets: said in the notes. */
    const pinPl = new Map(); // (each point's photo placed by hand: { q, w, h, u, lead })
    if (jPh && typeof jPh === 'object') {
      const mIds = Array.isArray(job.marks) ? new Set(job.marks.map(String)) : null, mMode = job.markMode || (job.markNum ? 'num' : 'photo'), mPh = mMode === 'num' ? {} : job.photos || {};
      const Lp0 = TIDY ? phMmOf(job) / (printK || 0.62) : phMmOf(job) * 1.1, cut = [], off = []; // (the size placePhotos gives every photo, below)
      for (const p of pts) {
        const v = jPh[String(p.id)], ph = mPh[p.id] || mPh[String(p.id)];
        if (!Array.isArray(v) || !Number.isFinite(+v[0]) || !Number.isFinite(+v[1]) || p.onPole || !(mIds ? mIds.has(String(p.id)) : p.el === 'Pole') || !ph || !(ph.px > 0 && ph.py > 0)) continue;
        const LpK = TIDY ? Lp0 / kAt(p.dp[0], p.dp[1]) : Lp0, w = ph.px >= ph.py ? LpK : LpK * ph.px / ph.py, h = ph.px >= ph.py ? LpK * ph.py / ph.px : LpK;
        const q = [p.dp[0] + +v[0], p.dp[1] + +v[1]], u = unit(p.dp, q), r = rOf(p), t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9);
        const gap = Math.hypot(Math.max(Math.abs(q[0] - p.dp[0]) - w / 2, 0), Math.max(Math.abs(q[1] - p.dp[1]) - h / 2, 0)) - r; // (from the point's symbol to the photo's nearest edge)
        const la = add2(p.dp, u, r + 0.3), lb = add2(q, u, -t), lead = gap > 0.3 && dist2(la, lb) > 0.5 && dist2(p.dp, lb) > r + 0.3 ? [la, lb] : null; // (the far photos' line: from just past the symbol to the photo's edge)
        spots.add([Spots.box(q[0], q[1], w + 1.0, h + 1.0, 0)], 'photo'); const n1 = spots.list.length;
        if (lead) spots.line(lead, 0.3);
        if (TIDY) spots.list.slice(n1).forEach((b) => { b.tag = 'lead'; }); // (as placePhotos' commit: Tidy keeps it as a line no other line crosses)
        pinPl.set(p, { q, w, h, u, lead });
        const I0 = ci(q[0] - w / 2), I1 = ci(q[0] + w / 2), J0 = cj(q[1] - h / 2), J1 = cj(q[1] + h / 2), nm = String(p.poleId || p.id);
        if (I0 !== I1 || J0 !== J1) cut.push(nm); else if (!used.has(key(I0, J0))) off.push(nm);
      }
      if (cut.length) rep.notes.push(`Photos placed by hand across a sheet's edge (each sheet shows only its part; move them on the Drawing): ${cut.join(', ')}`);
      if (off.length) rep.notes.push(`Photos placed by hand off the plan's sheets (on no GEO sheet; move them on the Drawing): ${off.join(', ')}`);
    }
    /** (beta 7.10, Drawing labels) a pole's Standard label stack, the same wherever it goes: its lines, their heights and measures (the pole labels below, and
        a stack placed by hand, whose place is taken before them) */
    const stackOf = (p) => {
      const TBp = crowdAt(p) || (nb.get(p) || []).some((q) => q.el === 'Pole' && crowdAt(q)) ? textBoxA : textBox; // (2.44.12: at or beside a crowded pole: its texts as wide as drawn)
      const PST = job.poleStyle || {}, hI0 = +PST.idH > 0 ? +PST.idH : 2.2, hO0 = +PST.ownH > 0 ? +PST.ownH : hI0, hL0 = +PST.llH > 0 ? +PST.llH : 1.2; // beta 4.3: the heights of the drawing style (none set: 2.2 m and 1.2 m, as before)
      const H = Math.max(1.5 * hI0 / 2.2, hI0 * p.k), HO = Math.max(1.5 * hO0 / 2.2, hO0 * p.k), HL = Math.max(0.9 * hL0 / 1.2, hL0 * p.k), size = p.size || clampText(p); // size: the clamps and their size (the app records no other size of an existing pole)
      const CS = job.clampStyle || {}, clIn = !CS.place || CS.place === 'label', clT = clampText(p), stackCl = clIn ? (clT || p.hw || '') : '', stackSz = clIn ? (size || p.hw || '') : ''; // v2.42.21: in the label (as before), or a tag / callout; a 12C-only pole: its hardware
      // v2.33: the pole tag without its material prefix (material CC + tag CC-0430621 → CC / 0430621), as the template's sample
      const bare = (v) => { const m = String(p.mat || '').trim(), t = String(v || ''); return m && t.toUpperCase().startsWith(m.toUpperCase()) && /^([-_ .][A-Z0-9]|\d)/i.test(t.slice(m.length)) && t.length > m.length ? t.slice(m.length).replace(/^[-_ .]/, '') : t; };
      const tag = bare(p.tag != null && p.tag !== '' ? p.tag : (!p.poleId || /^NPT/i.test(p.poleId) ? 'NPT' : p.poleId));
      const lines = p.sym.post ? [['', postWords(p).w], ['', postWords(p).id], ['', stackCl]] : p.sym.r === POLE_SYM.prop.r ? [['GT-POLE', p.label1 || 'PROP.POLE'], ['PHEIGHT', p.height || ''], ['POLE_CLAMP', stackCl]] // ((beta 7.22, entrance post) its words, no block attributes
        : p.sym.b === 'existing telecom pole' ? [['OC', p.mat || ''], ['GT-001', bare(p.poleId || '')], ['', stackSz]] : [['CC', p.mat || ''], ['NPT', tag], ['B', stackSz]];
      if (p.ownerName && p.sym.r !== POLE_SYM.prop.r && !lines.some(([, v]) => String(v).toUpperCase() === p.ownerName)) lines.push(['', p.ownerName]); // v2.42.18: the pole owner's name (the coop)
      const shown = lines.filter(([, v]) => v);
      const lat = `${p.lat.toFixed(6)}°`, lon = `${p.lon.toFixed(6)}°`, one = llOne(p); // ((beta 7.23, fixes) one: its lat / long on one line)
      const ll = one ? llMt(p) : `{\\fSimSun|b0|i0|c134|p2;${p.lat.toFixed(6)}%%D\\P${p.lon.toFixed(6)}%%D}`;
      // one stack in the direction of the ID, read from the pole outward: material / tag (/ size), then latitude / longitude
      // smaller under them (v2.33: the coordinates are part of the stack, as in the template's sample)
      const isOwn = ([t, v]) => t === '' && !!p.ownerName && v === p.ownerName, hs = shown.map((x) => (isOwn(x) ? HO : H)), sumH = hs.reduce((s, x) => s + 1.5 * x, 0), topOf = (k) => hs.slice(0, k).reduce((s, x) => s + 1.5 * x, 0); // (beta 4.3: the owner's name may have its own height)
      const noLL = !!p.noLL, n = shown.length, gap = noLL ? 0 : 0.35 * H, llH = noLL ? 0 : one ? HL : HL * (1 + 5 / 3), T = sumH + gap + llH; // ((beta 7.26, RTA plans editable) p.noLL: its lat / long left off (a proposed pole beside another owner's, Plan style › Hard to acquire RTA; none: as before)
      return { TBp, PST, H, HO, HL, size, CS, clIn, clT, stackCl, stackSz, bare, tag, lines, shown, lat, lon, ll, isOwn, hs, sumH, topOf, n, gap, llH, T, one, noLL };
    };
    /** (beta 7.10, Drawing labels) the stack K at the angle rr (readable), its lines aligned at base (ha 0: they start there, 2: they end there), base the middle of
        that end: each line's place and box, and the coordinates' place (llAt), as the pole labels below place them */
    const stackGeo = (K, rr, ha, base) => {
      const { shown, hs, T, topOf, sumH, gap, llH, HL, lat, lon, TBp } = K, boxes = [], place = [];
      const up = rotv([Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], 90);
      shown.forEach(([t, v], k) => { const q = add2(base, up, T / 2 - topOf(k) - 0.75 * hs[k]); place.push([t, v, q, hs[k]]); boxes.push(TBp(q[0], q[1], hs[k], v, rr, ha, 2)); });
      const llAt = add2(base, up, T / 2 - sumH - gap - llH / 2);
      (K.noLL ? [] : K.one ? [[`${lat}, ${lon}`, 0]] : [[lat, HL * 5 / 6], [lon, -HL * 5 / 6]]).forEach(([v, dy]) => { const q = add2(llAt, up, dy); boxes.push(TBp(q[0], q[1], HL, v, rr, ha, 2)); }); // ((beta 7.23, fixes) or its one line)
      return { boxes, place, llAt };
    };
    // (beta 7.10, Drawing labels) the cable labels' measures and their spans' lines, defined here (they were with step 5): the cable labels placed by hand
    // take their places below, before the pole labels, the numbers and the other cable labels (the same functions, the same results)
    const W_IN = (t) => (t === 'road' ? 0.5 : 1), realBox = (b, str, h) => ({ ...b, hw: Math.max(b.hw, arialW(str, h) * 0.56 + h * 0.15) }); // (realBox: as wide as AutoCAD draws it in Arial, capitals included) // beta 4.8: Tidy: a span length or a cable's label inside the street (over a road edge line only where nothing else is free)
    const W_LBL = (t) => (t === 'road' ? 0.2 : 1), W_LEAD = (t) => (t === 'road' ? 0.02 : t === 'cable' ? 0.3 : 1); // a label over a road edge line rather than anything else; a leader may cross a cable
    const sizesDn = (h0, hmin) => { const out = []; for (let h = h0; h > hmin + 1e-9; h *= 0.9) out.push(h); out.push(hmin); return out; };
    const segB = (p, q, w) => Spots.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, dist2(p, q), w, deg([q[0] - p[0], q[1] - p[1]]));
    const laneInfo = new Map(), spanKeys = new Set(spans.map((s) => K2(s.ia, s.ib))), cabDone = new Set(), cabAt = []; // (the cable types given their own labels; where)
    FIB.forEach((f) => f.steps.forEach((st) => { if (st.gap) return; const k = K2(st.a, st.b); let li = laneInfo.get(k); if (!li) { li = { a: String(st.a), b: String(st.b), n: Math.max(1, st.n || 1), lanes: [] }; laneInfo.set(k, li); } li.lanes[st.k || 0] = { t: f.lbl || '', ex: !!f.ex, cab: f.cab || '', n: f.n }; }));
    const roadSgn = (P, Q, nl) => { const tw = [(P.td ? P.td[0] : 0) + (Q.td ? Q.td[0] : 0), (P.td ? P.td[1] : 0) + (Q.td ? Q.td[1] : 0)]; return (nl[0] * tw[0] + nl[1] * tw[1]) < -1e-6 ? -1 : 1; };
    const linesOf = (s, li) => { // the span's cable lines: [{ r: from the cable's line toward the road, t, ex, cab }]
      let zz = false; if (li && s && !li.lanes[0] && li.lanes.every((x) => !x || x.ex)) { const L2 = li.lanes.slice(); L2[0] = { t: (s.runLbls || [])[0] || '', ex: false, cab: s.cable || '' }; li = { ...li, lanes: L2 }; zz = true; } // (only existing fibers: the span's own cable on lane 0; beta 6.8: the others from its line toward the road, as drawn)
      if (li) { const P0 = byId.get(li.a), Q0 = byId.get(li.b); if (!P0 || !Q0 || !P0.A || !Q0.A) return []; const t0 = unit(P0.A, Q0.A), sg = roadSgn(P0, Q0, [-t0[1], t0[0]]), n = li.n;
        return li.lanes.map((x, k) => (x ? { r: (zz ? k : sg * (k - (n - 1) / 2) + (n - 1) / 2) * LANE_G, ...x } : null)).filter(Boolean); }
      const P = byId.get(String(s.ia)), Q = byId.get(String(s.ib)), t = unit(P.A, Q.A), sg = roadSgn(P, Q, [-t[1], t[0]]), gap = 1.2 * kG, lb = s.runLbls || [];
      return [{ r: 0, t: lb[0] || '', ex: false, cab: s.cable || '' }, ...(s.more || []).map((cab, i) => ({ r: gap * (s.moreOff ? s.moreOff[i] : i + 1) * sg, t: lb[i + 1] || '', ex: !!(s.moreEx && s.moreEx[i]), cab }))];
    };
    const endPt = (p, toward) => blkEnd(inl.get(p), p.A, toward); // where the cable is drawn from: the pole's cable point, or the side of the block on the cable there
    const geoOf = (P, Q) => { const a = endPt(P, Q.A), b = endPt(Q, P.A); let t = unit(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const pth = FOLLOW ? spanPath.get(`${P.id}|${Q.id}`) : null; if (pth) { const Ls = pth.slice(1).map((q, i) => dist2(pth[i], q)), half = Ls.reduce((x, y) => x + y, 0) / 2; let acc = 0; for (let i = 0; i < Ls.length; i++) { if (acc + Ls[i] >= half) { const f = (half - acc) / (Ls[i] || 1); m = [pth[i][0] + (pth[i + 1][0] - pth[i][0]) * f, pth[i][1] + (pth[i + 1][1] - pth[i][1]) * f]; t = unit(pth[i], pth[i + 1]); break; } acc += Ls[i]; } } // (beta 6.1: a span following its road: its labels at the drawn line's middle, along it there)
      const nl = [-t[1], t[0]]; return { a, b, t, nl, sg: roadSgn(P, Q, nl), rd: readable(deg(t)), m, L: dist2(a, b) }; };
    /* (beta 7.10, Drawing labels) the labels, numbers and pole details placed by hand on the Drawing, as the photos above (pinPl): job.numPin { [pointId]: [dE, dN] }
       (a number's centre from its point as drawn, p.dp), job.lblPin { [pointId]: [dE, dN, deg] } (a pole's details, the middle of their box from p.dp:
       Standard its label stack, turned deg (readable; none: level), its lines lined up at the end nearer the pole; Tidy its whole block, its number
       in it (a pole's number in its block moves with it: no numPin there), as the block reads), job.cabPin { [key]: { at: [dE, dN], rot } } (a cable's
       label: key 'RUN n|a|b', or 'its words|a|b' for a cable with no RUN, a and b the ids of the span it names, sorted; at: the middle of its text from
       the middle of that span as drawn, rot: its angle as it was let go). A pin of a point, span or line not on this drawing is left out. Each one's place is taken
       here, before the symbols' texts, the pole labels, the cable labels, the span lengths, the numbers and the photos (which keep off it): pinAt,
       every one of them, its middle (q) and the boxes it holds (res: exact where the size is known now, else as large as it can be: given back and
       taken again at its size where it is written, first there). Never moved by Tidy (its slide pass; the same place at every grid it tries).
       Where it no longer touches what it names: a cable's label its arrow (the plan's own, as where there is no room beside its cable: a shoulder
       from the text, a line to the nearest point of its span, a solid arrowhead), a number its thin line to its point, the details a thin line to
       their pole. Across a sheet's edge, or on no sheet: said in the notes and on the item (report.movable). */
    const pinAt = new Map(); // (beta 7.10, Drawing labels) id ('num:' / 'lbl:' + point id, 'cab:' + key) → { kind, p | key, q: its middle [E, N], box: [cx, cy, w, h, deg] (as large as it can be), res: the boxes it holds, … }
    const MV = [], hsOf = (k0, k1) => o.model.slice(k0, k1).map((r) => r[1][1]); // (beta 7.10, Drawing labels) every item the Drawing may move, as written (report.movable); the handles of the records written from k0 (to k1)
    /* (beta 7.11, Drawing tools) every other element the Drawing may select (the contract's kinds: pole, site, sitedetails, sitename, nap, closure,
       closurelabel, loop, span, guy, ground, arm, landmark, road): the records each one writes, gathered while it is drawn (o.own: its id's list), each
       record one element's only (some taken over by another after, e.g. a tower's name attributes by its details: retag); placed, turned and styled
       at the end of the build (DT, below). Nothing written changes: a job without pins, styles or the rest is drawn as before. */
    const OWN = new Map(), attN = new Map(), LEAD = new Set(), BUBC = new Set(), HLR = new Set(); /* ((beta 7.30, text highlight) HLR: the fills behind texts, not in their item's box) */ // (LEAD: the records of an element that go to what it names: a line or arrow whose far end stays there; BUBC: a closure's bubble circle)
    /* (beta 7.11, Drawing tools) the bubble callout as the owner's CAD drawing measures (owner-shots/latest-3: its circle 210 px round, the pointer's tip 50 px
       out from the circle, 1.24 times its radius from its middle, its corners on the circle 27° each side, a chord 0.91 of the radius; the lines' capitals
       18.5 px high, 28 px apart, starting 16 px past the tip, the first one level with it); the circle 6 times the text's height round (the owner's is
       about 11: a little smaller on the plan, where it is crowded; Drawing tools › Size makes the whole bubble larger or smaller) */
    const BUB_A = 27, BUB_TIP = 1.24, BUB_R = 6, BUB_LS = 1.5;
    /** the pointer: 9 points on its circle (at, radius rb), BUB_A each side of the way v to its label */
    const bubArc = (at, rb, v) => { const a0 = Math.atan2(v[1], v[0]), al = BUB_A * Math.PI / 180, arc = []; for (let k = 0; k <= 8; k++) { const a = a0 - al + 2 * al * k / 8; arc.push([at[0] + rb * Math.cos(a), at[1] + rb * Math.sin(a)]); } return arc; };
    /** the label's place for a pointer facing v (its lines W wide, H high, th their height): the tip; its lines' alignment (xa, ha: beside a pointer to the
        right they start just past the tip, left-aligned, as the owner's; to the left, its mirror: they end just before it, right-aligned; above or below,
        left-aligned, the block centred on the tip) and its first line's middle (y1); its box; pv, the point of it nearest the tip (it grows from there) */
    const bubGeo = (at, rb, th, v, W, H) => { const tip = add2(at, v, rb * BUB_TIP), gap = 0.8 * th, side = Math.abs(v[0]) >= 0.5, ha = side && v[0] < 0 ? 2 : 0, xa = side ? (v[0] >= 0 ? tip[0] + gap : tip[0] - gap) : tip[0] - W / 2;
      const y1 = side ? tip[1] : v[1] > 0 ? tip[1] + gap + H - th / 2 : tip[1] - gap - th / 2, cy = y1 + th / 2 - H / 2, x0 = ha === 2 ? xa - W : xa, pv = side ? [xa, y1] : [tip[0], v[1] > 0 ? cy - H / 2 : cy + H / 2];
      return { tip, xa, ha, y1, pv, bx: Spots.box(x0 + W / 2, cy, W + th * 0.4, H + th * 0.3, 0) }; };
    const own = (id, kind, p, info) => { let g = OWN.get(id); if (!g) { g = { id, kind, p: p || null, recs: [], ...(info || {}) }; OWN.set(id, g); } return g; };
    const owning = (id, kind, p, info, f) => { const g = own(id, kind, p, info), prev = o.own; o.own = g.recs; try { return f(); } finally { o.own = prev; } };
    for (const x of PRE_OWN) own(x.id, x.kind, null, x.info).recs.push(...x.recs); // ((beta 7.26, grid and reference items) the sheets' names and the reference's pins, lines and areas, drawn before)
    const attId = (k, p) => { const key = `${k}:${p.id}`, n = (attN.get(key) || 0) + 1; attN.set(key, n); return n > 1 ? `${key}:${n}` : key; }; // (guy:s3, then guy:s3:2 …: in the order drawn)
    const retag = (id, toId, kind, p, pred, info) => { const g0 = OWN.get(id); if (!g0) return; const g = own(toId, kind, p, info); for (let i = 0; i < g0.recs.length; i++) if (pred(g0.recs[i])) { g.recs.push(g0.recs[i]); g0.recs.splice(i--, 1); } };
    /* (beta 7.22, parts) The owner (1 Dec, on beta 7.21): "can the HH block and Label be click separately enabling it to be edit independently? do this to all
       elements as well"; "is there a way that closure label bubble allow user to move the text separately vs the circle bubble? same with HH and MH and SB,
       check other element as well.. i want a free to edit all parts, labels and element of the drawing". Every element's symbol and each of its texts are
       items of their own (report.movable), each selected, moved, sized, turned, coloured, hidden on its own:
         idt:<pointId>[:n]  kind idtext   the ID of a handhole, manhole, service box, a NAP on its own, a NAP's or LCP's ID on a pole (each box's: :2 the
                                          second), a pull-off's or cross-over's name (its dashed bubble with it); its thin line back to its block its own
         ll:<pointId>       kind latlong  the lat / long of a point that is not a pole (under its ID, a site's, an ODF's, a closure's, or on its own)
         clobub:<pointId>   kind bubble   a closure's bubble callout: its circle and pointer (its lines stay clolbl:<pointId>, the pointer facing them)
         gtx:<pointId>[:n]  kind guytext  a guy's code (HG, SG…) (the guy guy:<pointId>[:n], n alike)
         atx:<pointId>[:n]  kind armtext  an arm's name (TELCO ARM, its own words) (the arm arm:<pointId>[:n])
         lmtx:<name>@<E>,<N> kind lmname  a landmark's name (its icon lm:<name>@<E>,<N>)
       PART: each part → { par: the element it is a part of (what it follows while it has no place of its own), kit: the kind it was a text of (the
       template kit's text kind and the look's sizes, as before), was: the item it was in until 7.21 (sized as one with it where neither is styled by the
       user: the look's and the kit's sizes as before) }. Only how the plan's entities are grouped: what is written is as before, byte for byte. */
    const PART = new Map(), PLEAD = new Set(), TLEAD = new Set(); // (PLEAD: an ID's thin line back to its block, one of its item's lines until 7.21; TLEAD: a Tidy label's line, no item's until 7.21: the look's line weights as before)
    /** the owner of a part (owning's first four arguments), noted in PART */
    const partOwn = (id, kind, p, par, kit, was) => { PART.set(id, { par, kit, was: was || par }); return [id, kind, p, null]; };
    /** the owner of a point's lat / long: ll:<pointId>, the part of its symbol (par), a text of kind kit in the item was until 7.21 */
    const llPart = (p, par, kit, was) => partOwn(`ll:${p.id}`, 'latlong', p, par, kit, was);
    const visAtt = (r) => typ(r) === 'ATTRIB' && !(parseInt(get(r, 70, '0'), 10) & 1) && String(get(r, 1, '')).trim() !== ''; // (an attribute that shows)
    const pinHs = () => new Set([...MV.filter((m) => m.how === 'by hand').flatMap((m) => m.handles), ...[...OWN.values()].filter((g) => PINS.has(g.id) || (PART.has(g.id) && PINS.has(PART.get(g.id).was))).flatMap((g) => g.recs.map((r) => r[1][1]))]); /* ((beta 7.22, parts) a part of one placed by hand (the item it was in until 7.21): with it */ // (the records of the items placed by hand, written so far; (beta 7.11, Drawing tools) and of the other elements with a pin)
    const pinXY = (v) => (Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) ? [+v[0], +v[1]] : null);
    /** (beta 7.25, tower arrow) a tower's arrow as the user edited it (job.pins[tarr:<siteId>]): { from (its tail), to (its tip), both [dE, dN] from the point, bend
        (−3 … 3, see arwC) }, each null when not set; null: none set */
    const arwPin = (id) => { const v = job.pins && typeof job.pins === 'object' ? job.pins[id] : null; if (!v || typeof v !== 'object') return null; const from = pinXY(v.from), to = pinXY(v.to), b = v.bend != null && v.bend !== '' && Number.isFinite(+v.bend) ? Math.max(-3, Math.min(3, +v.bend)) : null;
      return from || to || b != null ? { from, to, bend: b } : null; };
    /** (beta 7.25, tower arrow) its width times (job.style[id].scale, else its kind's: 0.2–5, as the styles read; none: 1) */
    const arwWidth = (id) => { const a = job.styleKind && typeof job.styleKind === 'object' ? job.styleKind.towerarrow : null, b = job.style && typeof job.style === 'object' ? job.style[id] : null, v = { ...(a && typeof a === 'object' ? a : {}), ...(b && typeof b === 'object' ? b : {}) }.scale; return v != null && v !== '' && Number.isFinite(+v) && +v > 0 ? Math.max(0.2, Math.min(5, +v)) : 1; }; // (as the styles read: This one over All like it)
    const PIN_W = 5; // (where nothing is free, an automatic label covers a road line, the cable or another label before one placed by hand: its boxes count 5 times)
    const pinHold = (it, boxes, tag) => { spots.add(boxes, tag); for (const b of boxes) b.pw = PIN_W; it.res.push(...boxes); }, pinFree = (it) => { for (const b of it.res) b._k--; it.res = []; };
    /** (beta 7.10, Drawing labels) boxes (Spots) as one box in the frame turned a degrees: { cx, cy, w, h, a } */
    const frameBox = (boxes, a) => {
      const u = [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)], v = [-u[1], u[0]]; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const b of boxes) { const cu = b.cx * u[0] + b.cy * u[1], cv = b.cx * v[0] + b.cy * v[1], eu = b.hw * Math.abs(b.ux * u[0] + b.uy * u[1]) + b.hh * Math.abs(b.vx * u[0] + b.vy * u[1]), ev = b.hw * Math.abs(b.ux * v[0] + b.uy * v[1]) + b.hh * Math.abs(b.vx * v[0] + b.vy * v[1]);
        x0 = Math.min(x0, cu - eu); x1 = Math.max(x1, cu + eu); y0 = Math.min(y0, cv - ev); y1 = Math.max(y1, cv + ev); }
      const mu = (x0 + x1) / 2, mv = (y0 + y1) / 2; return { cx: u[0] * mu + v[0] * mv, cy: u[1] * mu + v[1] * mv, w: x1 - x0, h: y1 - y0, a };
    };
    /** (beta 7.10, Drawing labels) the point of a box { cx, cy, w, h, a } nearest to q */
    const nearBox = (B, q) => { const u = [Math.cos(B.a * Math.PI / 180), Math.sin(B.a * Math.PI / 180)], dx = q[0] - B.cx, dy = q[1] - B.cy, x = Math.max(-B.w / 2, Math.min(B.w / 2, dx * u[0] + dy * u[1])), y = Math.max(-B.h / 2, Math.min(B.h / 2, -dx * u[1] + dy * u[0])); return [B.cx + u[0] * x - u[1] * y, B.cy + u[1] * x + u[0] * y]; };
    /** (beta 7.10, Drawing labels) a pole's Standard stack placed by hand: its middle at Q, turned rr (readable), its lines lined up at the end nearer the pole; its
        thin line to the pole where it stands further from it than the pole labels ever do (6 m past its symbol) */
    const stackPin = (p, Q, rr) => {
      const K = stackOf(p), u = [Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], ha = (Q[0] - p.dp[0]) * u[0] + (Q[1] - p.dp[1]) * u[1] >= 0 ? 0 : 2;
      const f0 = frameBox(stackGeo(K, rr, ha, [0, 0]).boxes, rr), base = [Q[0] - f0.cx, Q[1] - f0.cy], G = stackGeo(K, rr, ha, base), B = frameBox(G.boxes, rr);
      const P = nearBox(B, p.dp), dl = dist2(p.dp, P), w0 = dl > 1e-9 ? [(P[0] - p.dp[0]) / dl, (P[1] - p.dp[1]) / dl] : [1, 0];
      const lead = dl - p.rp > 6 ? [add2(p.dp, w0, p.rp + 0.3), add2(P, w0, -0.4)] : null;
      return { ...G, rr, ha, flip: ha === 2, ov: w0, B, lead };
    };
    /** (beta 7.10, Drawing labels) a number placed by hand: its circle nd across at q; its thin line to its point where it stands away from it (as the numbers' own
        line: past 0.5 m; with the numbers' lines off, only past its usual distance and 1.5 m) */
    const numPinGeo = (p, q, nd) => {
      const u = unit(p.dp, q), la = add2(p.dp, u, rOf(p) + 0.2), lb = add2(q, u, -nd / 2), far = dist2(la, lb) > (NS.leader ? 0.5 : Math.max(0.5, NS.g + 1.5)) && (la[0] - p.dp[0]) * (lb[0] - la[0]) + (la[1] - p.dp[1]) * (lb[1] - la[1]) > 0;
      return { q, u, nd, lead: far ? [la, lb] : null, boxes: [Spots.box(q[0], q[1], nd + 0.6, nd + 0.6, 0)] };
    };
    /** (beta 7.10, Drawing labels) the key of each line of a span that has a label (null: none): 'RUN n|a|b', else 'its words|a|b' (a second one alike: '#2') */
    const cabKeys = (lines, a, b) => { const k2 = K2(a, b), seen = new Map(); return lines.map((x) => { if (!x.t) return null; const k = `${x.n != null ? `RUN ${x.n}` : String(x.t)}|${k2}`, n = (seen.get(k) || 0) + 1; seen.set(k, n); return n > 1 ? `${k}#${n}` : k; }); };
    /** (beta 7.10, Drawing labels) a cable's label placed by hand, its text h high, its middle at q, turned rot0 (as it was when it was let go; none: along its
        cable beside it, else level, as the plan draws them). Beside its line (x, on the span g: geoOf; as near as the plan puts its labels, 2.5 m or
        twice its height): no arrow. Else the plan's own arrow, as where there is no room beside the cable: a shoulder from its end facing the span (along
        its text), a line to the nearest point of its span (inside its middle four fifths), a solid arrowhead there. Its box, rot, lead and its boxes. */
    /** (beta 7.11, Drawing tools) a cable label's own line on its span as drawn (x: its line, on the span P → Q: geoOf g), from P to Q (report.movable spanPts) */
    const cabLineOf = (x, P, Q, g) => { const off = x.r * g.sg, pth = FOLLOW ? spanPath.get(`${P.id}|${Q.id}`) : null; return pth && pth.length > 1 ? pth.map((v, i) => { const t0 = unit(pth[Math.max(0, i - 1)], pth[Math.min(pth.length - 1, i + 1)]); return add2(v, [-t0[1], t0[0]], off); }) : [add2(g.a, g.nl, off), add2(g.b, g.nl, off)]; };
    /** (beta 7.11, Drawing tools) the point t (0..1) of the way along a line by its length */
    const alongT = (line, t) => { const Ls = line.slice(1).map((v, i) => dist2(line[i], v)), Lt = Ls.reduce((a, v) => a + v, 0); let r = t * Lt; for (let i = 0; i < Ls.length; i++) { if (r <= Ls[i] || i === Ls.length - 1) { const f = Ls[i] > 1e-9 ? Math.min(1, r / Ls[i]) : 0; return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; } r -= Ls[i]; } return line[0].slice(); };
    const cabPinGeo = (x, P, Q, g, q, h, rot0, tipT) => {
      const tb = (a) => { const b0 = textBox(q[0], q[1], h, x.t, a, 1, 2); return TIDY ? realBox(b0, x.t, h) : b0; }, given = Number.isFinite(rot0), bA = tb(given ? rot0 : g.rd);
      const line = cabLineOf(x, P, Q, g);
      const Ls = line.slice(1).map((v, i) => dist2(line[i], v)), Lt = Ls.reduce((s, v) => s + v, 0); // (the nearest point of its line, inside its middle four fifths: never at a pole)
      let tip = null, dTip = Infinity, acc = 0;
      if (Number.isFinite(tipT)) tip = alongT(line, tipT); // ((beta 7.11, Drawing tools) the owner: "adjust arrow pointer along its cable": where it was put on its line, P → Q)
      else for (let i = 0; i < Ls.length; i++) { const A = line[i], B = line[i + 1], L = Ls[i]; if (L > 1e-9) { const f = Math.max((0.1 * Lt - acc) / L, 0, Math.min(1, ((q[0] - A[0]) * (B[0] - A[0]) + (q[1] - A[1]) * (B[1] - A[1])) / (L * L))), f2 = Math.min(f, (0.9 * Lt - acc) / L); if (f2 >= 0 && f2 <= 1) { const c = [A[0] + (B[0] - A[0]) * f2, A[1] + (B[1] - A[1]) * f2], dd = dist2(c, q); if (dd < dTip) { dTip = dd; tip = c; } } } acc += L; }
      if (!tip) tip = [(line[0][0] + line[line.length - 1][0]) / 2, (line[0][1] + line[line.length - 1][1]) / 2];
      const gap = (() => { const u = [bA.ux, bA.uy], v = [bA.vx, bA.vy], dx = tip[0] - bA.cx, dy = tip[1] - bA.cy; return Math.hypot(Math.max(Math.abs(dx * u[0] + dy * u[1]) - bA.hw, 0), Math.max(Math.abs(dx * v[0] + dy * v[1]) - bA.hh, 0)); })();
      if (gap <= Math.max(2.5, 2 * h)) return { bx: bA, rot: given ? rot0 : g.rd, lead: null, segs: [] }; // (beside its line: no arrow)
      const rot = given ? rot0 : 0, bx = given ? bA : tb(0), w = arialW(x.t, h, false), hw = TIDY ? w * 0.56 + 0.6 : w / 2 + 0.4, sh = 2.2 * Math.max(0.6, kG), uT = [Math.cos(rot * Math.PI / 180), Math.sin(rot * Math.PI / 180)]; let best = null; // (none given: level, as the plan's labels with an arrow)
      const s0 = (tip[0] - q[0]) * uT[0] + (tip[1] - q[1]) * uT[1] >= 0 ? 1 : -1; // (its end facing the span first, as the plan's: the text, its shoulder, then the line)
      for (const s of [s0, -s0]) { const L0 = add2(q, uT, s * hw), kn = add2(L0, uT, s * sh), cross = Spots.hit(segB(kn, tip, 0.01), { ...bx, hw: bx.hw * 0.9, hh: bx.hh * 0.6 }) ? 1e6 : 0, c = cross + (s === s0 ? 0 : 1); if (!best || c < best.c) best = { c, L0, kn }; }
      return { bx, rot, lead: { tip, kn: best.kn, L0: best.L0 }, segs: [segB(tip, best.kn, 0.35), segB(best.kn, best.L0, 0.35)] };
    };
    /** (beta 7.10, Drawing labels) the lines of every span that may have a cable's label, by key (as step 5 lists them) */
    const cabLineAt = () => { const out = new Map(), take = (lines, P, Q, a, b) => { const ks = cabKeys(lines, a, b); lines.forEach((x, i) => { if (ks[i]) out.set(ks[i], { x, P, Q, a: String(a), b: String(b), lines }); }); };
      for (const s of spans) { const P = byId.get(String(s.ia)), Q = byId.get(String(s.ib)); if (!P || !Q || !P.A || !Q.A) continue; const k = K2(s.ia, s.ib); take(linesOf(s, laneInfo.get(k)), P, Q, s.ia, s.ib); }
      for (const [k, li] of laneInfo) { if (spanKeys.has(k)) continue; const P = byId.get(li.a), Q = byId.get(li.b); if (P && Q && P.A && Q.A) take(linesOf(null, li), P, Q, li.a, li.b); }
      return out; };
    /** (beta 7.10, Drawing labels) a Tidy pole block's size, as large as it can be (its lines at the largest size, its number's circle), before its block is made */
    const tidyEst = (p) => {
      const kk = kAt(p.dp[0], p.dp[1]), h = TS.l1 / kk, hs = TS.sm / kk, wO = (s, hh) => arialW(String(s).replace(/×/g, 'x'), hh) * 1.12 + hh * 0.1, prop = p.sym && p.sym.r === POLE_SYM.prop.r;
      const id = prop ? p.label1 || 'PROP.POLE' : String(p.tag || p.poleId || 'NPT'), ty = prop ? p.height || '' : p.mat || '', sq = job.seqOf && job.seqOf[String(p.id)] != null ? String(job.seqOf[String(p.id)]) : '000';
      const W1 = Math.max(wO(id, h), wO(`${ty}-${id}`, h)), W2 = Math.max(wO(`${p.lat.toFixed(6)}°`, hs), wO(clampText(p) || '', hs), wO(p.ownerName || '', hs)), d = Math.max(sq.length * h * CHW + h * 0.6, 2.1 * h) + 0.5;
      return { w: (Math.max(W1, W2) + d) * 1.15, h: (2 * 1.45 * h + 0.4 * h + 4 * 1.45 * hs) * 1.15 };
    };
    { const markIdsP = Array.isArray(job.marks) ? new Set(job.marks.map(String)) : null, mModeP = job.markMode || (job.markNum ? 'num' : 'photo'), phP = mModeP === 'num' ? {} : job.photos || {};
      if (jNum && typeof jNum === 'object') for (const p of pts) { // the numbers
        const v = pinXY(jNum[String(p.id)]); if (!v || p.onPole || p.el === 'Site' || !(markIdsP ? markIdsP.has(String(p.id)) : p.el === 'Pole')) continue; // (none on a tower or site) ((beta 7.11, Drawing tools) Tidy: a pole's number placed by hand is drawn on its own there, its block made without it)
        const ph = phP[p.id] || phP[String(p.id)]; if (mModeP === 'photo' && ph && ph.px > 0 && ph.py > 0) continue; // (its photo, not its number)
        const sq = job.seqOf && job.seqOf[String(p.id)] != null && job.seqOf[String(p.id)] !== '' ? String(job.seqOf[String(p.id)]) : '0000', nd0 = Math.max(NS.d, sq.length * NS.h * CHW + NS.h * 0.6);
        const nF0 = TIDY ? Math.min(TS.l1 / NS.h / kAt(p.dp[0], p.dp[1]), Math.min(streetW(p.dp), 0.85 * wMed) / nd0 || 1) : 1; // (Tidy: as numF, at the largest size)
        const h0 = TIDY && p.el === 'Pole' && p.sym ? TS.l1 / kAt(p.dp[0], p.dp[1]) : 0, wl0 = h0 ? streetW(p.dp) : 0, b0 = h0 ? Math.max(sq.length * h0 * CHW + h0 * 0.6, NS.d > 0 ? 2.1 * h0 : 0) : 0; // ((beta 7.13, Drawing fixes) Tidy, a pole: at its block's size (numBlk), the largest)
        const N0 = numPinGeo(p, [p.dp[0] + v[0], p.dp[1] + v[1]], h0 ? (wl0 > 0 ? Math.min(b0, wl0) : b0) : nd0 * nF0);
        const it = { kind: 'number', p, v, q: N0.q, box: [N0.q[0], N0.q[1], N0.nd, N0.nd, 0], res: [] }; pinHold(it, N0.boxes, 'num'); if (N0.lead) { const n1 = spots.list.length; spots.line(N0.lead, 0.4); spots.list.slice(n1).forEach((b) => { b.pw = PIN_W; if (TIDY) b.tag = 'lead'; }); it.res.push(...spots.list.slice(n1)); }
        pinAt.set(`num:${p.id}`, it);
      }
      if (jLbl && typeof jLbl === 'object') for (const p of pts) { // the pole details
        const v0 = jLbl[String(p.id)], v = pinXY(v0); if (!v || p.el !== 'Pole' || p.onPole || !p.sym) continue;
        const Q = [p.dp[0] + v[0], p.dp[1] + v[1]], it = { kind: 'details', p, v, q: Q, res: [] };
        if (TIDY) { const E = tidyEst(p); it.box = [Q[0], Q[1], E.w, E.h, 0]; pinHold(it, [Spots.box(Q[0], Q[1], E.w, E.h, 0)], 'label:pin'); } // (its block is made with the others: taken there first, at its size)
        else { const rr = readable(Number.isFinite(+v0[2]) ? +v0[2] : 0), G = stackPin(p, Q, rr); it.rr = rr; it.G = G; it.box = [G.B.cx, G.B.cy, G.B.w, G.B.h, rr]; pinHold(it, G.boxes, `label:${p.poleId}`); if (G.lead) { const n1 = spots.list.length; spots.line(G.lead, 0.3); spots.list.slice(n1).forEach((b) => { b.tag = 'leader'; b.pw = PIN_W; }); it.res.push(...spots.list.slice(n1)); } }
        pinAt.set(`lbl:${p.id}`, it);
      }
      if (job.cabLabels && jCab && typeof jCab === 'object' && Object.keys(jCab).length) { const LA = cabLineAt(); // the cable labels
        for (const [k, pin] of Object.entries(jCab)) {
          const at = pin && pinXY(pin.at), L = LA.get(k); if (!at || !L) continue;
          const g = geoOf(L.P, L.Q), q = [g.m[0] + at[0], g.m[1] + at[1]], rot = pin.rot != null && Number.isFinite(+pin.rot) ? +pin.rot : NaN;
          const tipT = pin.tip != null && Number.isFinite(+pin.tip) ? Math.max(0, Math.min(1, +pin.tip)) : NaN; // ((beta 7.11, Drawing tools) where its arrow points, along its line)
          const h0 = (TIDY ? TS.span(wMed) : +job.cabH > 0 ? Math.min(3, Math.max(0.8, +job.cabH)) : Math.max(1.0, 1.3 * kG)) / (TIDY ? kAt(g.m[0], g.m[1]) : 1), C = cabPinGeo(L.x, L.P, L.Q, g, q, h0, rot, tipT); // (Tidy: its size at the largest it can be)
          const it = { kind: 'cable', key: k, x: L.x, P: L.P, Q: L.Q, a: L.a, b: L.b, q, rot, tipT, m: g.m, box: [q[0], q[1], 2 * C.bx.hw, 2 * C.bx.hh, C.rot], res: [] }; pinHold(it, [C.bx], 'label'); if (C.segs.length) pinHold(it, C.segs, 'leader');
          pinAt.set(`cab:${k}`, it);
        }
      } }
    /* (beta 7.16, Fixes) the owner: "can you put the latlong coordinates directly below the element? as you can see here, the MH-0003 and latlong is on
       different side or away from each other": the lat / long of a point that is not a pole (step 11: a handhole, manhole, service box, ODC, ODF, an
       OLT site, a NAP or a closure on its own) right under its ID, as a pole's details: one block, its place found for both (above its symbol, the
       block's bottom clear of it), one item (its lines: the ID, then lat and long); Tidy: the smaller lines of its ID's label. llAt: where it goes (the
       top of its first line, its attachment, its x axis, its item), written in step 11 at its size there; llDone: written in its Tidy label. A point
       with no ID on the plan: its lat / long where it was (step 11). */
    const LLG = 0.4, llAt = new Map(), llDone = new Set(); // (LLG: the gap under the ID, of its height, as in a Tidy label)
    const llOk = (p) => p.lat != null && p.lon != null && p.lat !== '' && p.lon !== '' && Number.isFinite(+p.lat) && Number.isFinite(+p.lon);
    /** a point's lat / long as a block under its ID: { p, h, w, H (its height, width and height as placed), lat, lon, mt (as written) }; null: a pole, a point
        on one, a pull-off or cross-over (none), a tower (in its group), a closure with a bubble callout (in it), or no lat / long */
    const llBlk = (p) => {
      if (!p || p.el === 'Pole' || p.onPole || JNW[p.el] || (p.el === 'Site' && !/olt/i.test(p.siteKind || '')) || (p.el === 'Closure' && BUB(p)) || !llOk(p)) return null;
      const q0 = inl.has(p) ? inl.get(p).at : [p.E, p.N], h = TIDY ? TS.sm / kAt(q0[0], q0[1]) : +(job.poleStyle || {}).llH > 0 ? +job.poleStyle.llH : 1.2, la = (+p.lat).toFixed(6), lo = (+p.lon).toFixed(6);
      if (llOne(p)) return { p, h, w: 20 * h * CHW * 1.1, H: 1.67 * h, lat: `${la}°`, lon: `${lo}°`, mt: llMt(p), one: true }; // ((beta 7.23, fixes) on one line: twice as wide, one line high)
      return { p, h, w: 10 * h * CHW * 1.1, H: 2 * 1.67 * h, lat: `${la}°`, lon: `${lo}°`, mt: `{\\fSimSun|b0|i0|c134|p2;${la}%%D\\P${lo}%%D}` }; // (its box as step 11 measured it)
    };
    /** the box of a lat / long block B whose first line's top is at t (att: 1 its left, 2 its middle, 3 its right there), its x axis u */
    const llBox = (B, t, att, u) => { const dn = [u[1], -u[0]], c = add2(add2(t, u, att === 1 ? B.w / 2 : att === 3 ? -B.w / 2 : 0), dn, B.H / 2); return Spots.box(c[0], c[1], B.w, B.H, deg(u)); };
    /** two boxes turned alike as one (an ID and its lat / long under it) */
    const boxBoth = (A, B) => { const fr = (b) => { const x = (b.cx - A.cx) * A.ux + (b.cy - A.cy) * A.uy, y = (b.cx - A.cx) * A.vx + (b.cy - A.cy) * A.vy; return [x - b.hw, x + b.hw, y - b.hh, y + b.hh]; }, a = fr(A), b = fr(B), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[1], b[1]), y0 = Math.min(a[2], b[2]), y1 = Math.max(a[3], b[3]), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      return { cx: A.cx + A.ux * mx + A.vx * my, cy: A.cy + A.uy * mx + A.vy * my, hw: (x1 - x0) / 2, hh: (y1 - y0) / 2, ux: A.ux, uy: A.uy, vx: A.vx, vy: A.vy }; };
    // 4. poles and the other points: symbols first (they are fixed), then the labels round them
    let nOlt = 0, nInline = 0, nTelco = 0, nExArm = 0, taDef = false; const cloLbl = []; /* (beta 6.7: the proposed closures, labelled at the end) */ const taBlk = telcoArmTop(false), siteLate = [], odfLate = []; // (v2.42.11: towers drawn after the labels, see below)
    for (const p of pts) {
      if (p.onPole) continue;
      const isNew = p.status === 'Proposed' || p.status === 'New';
      if (p.el === 'Pole') {
        p.symBox = spots.add(Spots.box(p.dp[0], p.dp[1], p.rp * 2.2, p.rp * 2.2, 0)); // (beta 4.7: kept, so a Tidy label can sit close to its own pole)
        if (p.arm) { // the arm, from the pole to the cable
          const reach = p.armLen || p.arm.reach, bb = blockBox(S, p.arm.b, 0), along = p.arm.dir[0] ? bb[2] - bb[0] : bb[3] - bb[1], sc = reach / (along || 1), top = topVertex(S, p.arm.b);
          const end = p.arm.dir[0] ? [bb[0], (bb[1] + bb[3]) / 2] : [top ? top[0] : (bb[0] + bb[2]) / 2, bb[3]], rot = deg(p.td) - deg(p.arm.dir), at = add2(p.dp, p.td, p.rp), e = rotv([end[0] * sc, end[1] * sc], rot);
          const exB = (A) => { const nm = blueBlock(d, S, A.b), ly = A.layer.replace(/^PROPOSED/, 'EXISTING'); if (!S.layers.has(ly)) addLayer(d, S, ly, 5); return [ly, nm]; }; // (beta 6.7)
          const [aL, aB] = p.arm.ex ? exB(p.arm) : [lay(p.arm.layer), p.arm.b], armId = attId('arm', p); // ((beta 7.11, Drawing tools) each arm its own element)
          owning(armId, 'arm', p, { status: { now: p.arm.ex ? 'existing' : 'proposed', field: p.arm.ex ? 'armText' : 'armType' } }, () => o.insert(aL, aB || p.arm.b, at[0] - e[0], at[1] - e[1], { scale: sc, rot }));
          let arm2Id = null;
          const m = add2(p.dp, p.td, p.rp + reach / 2); spots.add(Spots.box(m[0], m[1], reach, 4, deg(p.td)));
          if (p.arm2 && S.blocks.has(p.arm2.b)) { // beta 6.7: an existing arm beside the new one, the same way, blue
            const b2 = blockBox(S, p.arm2.b, 0), al2 = p.arm2.dir[0] ? b2[2] - b2[0] : b2[3] - b2[1], sc2 = reach / (al2 || 1), top2 = topVertex(S, p.arm2.b), end2 = p.arm2.dir[0] ? [b2[0], (b2[1] + b2[3]) / 2] : [top2 ? top2[0] : (b2[0] + b2[2]) / 2, b2[3]];
            const rot2 = deg(p.td) - deg(p.arm2.dir), at2 = add2(at, rotv(p.td, 90), 1.2), e2 = rotv([end2[0] * sc2, end2[1] * sc2], rot2), [l2, n2] = exB(p.arm2);
            arm2Id = attId('arm', p); owning(arm2Id, 'arm', p, { status: { now: 'existing', field: 'armText' } }, () => o.insert(l2, n2 || p.arm2.b, at2[0] - e2[0], at2[1] - e2[1], { scale: sc2, rot: rot2 })); }
          if (p.arm.ex || p.arm2) { // (beta 6.7: its name along it, as before, blue)
            const txt = p.armText, h = 0.8 * Math.min(1, p.k || 1), side = rotv(p.td, 90), rr = readable(deg(p.td)), from = add2(p.dp, p.td, -p.rp), span = p.rp * 2 + reach, cands = [];
            for (const sd of [1, -1]) for (const g of [0, 0.6, 1.4, 2.4]) for (const a of [0, -0.6, 0.6]) { const q = add2(add2(from, p.td, span / 2 + a), side, sd * (p.rp * 1.05 + (p.arm2 ? 1.2 : 0.6) + h / 2 + 0.25 + g)); cands.push({ q, rr, cost: g * 0.6 + Math.abs(a) * 0.3, boxes: [textBox(q[0], q[1], h, txt, rr, 1, 2)] }); }
            const c = lkPick(`armtx:${p.id}`, cands, () => pickC(spots, cands, ROADLINE_W)), ly = (p.arm2 || p.arm).layer.replace(/^PROPOSED/, 'EXISTING'); // ((beta 7.21, fast edits) its place kept)
            { const aid = p.arm2 && arm2Id ? arm2Id : armId; owning(...partOwn(`atx:${aid.slice(4)}`, 'armtext', p, aid, 'arm'), () => o.text(S.layers.has(ly) ? ly : lay(p.arm.layer), c.q[0], c.q[1], h, txt, { rot: c.rr, ha: 1, va: 2, style: 'arial', color: 5 })); } spots.add(c.boxes, 'telco'); nExArm++; } // ((beta 7.22, parts) its name an item of its own: atx:<pointId>[:n], as its arm)
        }
        if (p.telcoArm && !(p.arm && p.arm.ex) && !p.arm2) { // (beta 6.7: an existing extension / alley arm: its model, above) v2.42.1: the telco arm (from above): from the pole's face to the cable, the clamp where the cable passes; TELCO ARM beside it (v2.42.2: design H1, along the pole and the arm)
          if (!taDef) { addLayer(d, S, 'G-ESAA TELCO ARM', 7); const bs = LOOK && LOOK.style ? 'G-ESAA BOLD' : addBoldStyle(d, S, 'G-ESAA BOLD'); [false, true].forEach((f) => { const B = telcoArmTop(f, bs); defineBlock(d, S, TA_BLOCK + (f ? ' R' : ''), B.polys, B.texts, B.solids); }); taDef = true; }
          const side = rotv(p.td, 90), off = p.arm ? 1.2 : 0, face = add2(add2(p.dp, p.td, p.rp), side, off); // beside a new arm when the pole has one too
          const hhN = inl.has(p) ? inl.get(p).hh : 0, L = Math.max(1.5, dist2(face, add2(p.A, side, off)) - hhN), sc = L / taBlk.clampX, rot = deg(p.td);
          const up = Math.abs(((readable(rot) - rot) % 360 + 360) % 360) < 1; // TELCO reads the right way up
          const taId = attId('arm', p); owning(taId, 'arm', p, null, () => o.insert(lay('G-ESAA TELCO ARM'), TA_BLOCK + (up ? '' : ' R'), face[0], face[1], { scale: sc, rot })); nTelco++; // ((beta 7.11, Drawing tools) the telco arm and its name one element)
          const mid = add2(face, p.td, (taBlk.end * sc) / 2); spots.add(Spots.box(mid[0], mid[1], taBlk.end * sc * 1.05, 1.7 * sc, rot));
          // its name along the pole and the arm (0.8 m high): from the pole's back to the arm's end, clear of the pole symbol
          const txt = p.armText || 'TELCO ARM', h = 0.8 * Math.min(1, p.k || 1), /* (beta 6.3: an extension arm or 10-pin alley arm by its own name) */ cands = [], rr = readable(rot), from = add2(p.dp, p.td, -p.rp), span = p.rp * 2 + taBlk.end * sc;
          for (const sd of [1, -1]) for (const g of [0, 0.6, 1.4]) for (const a of [0, -0.6, 0.6]) {
            const q = add2(add2(from, p.td, span / 2 + a), side, sd * (Math.max(p.rp * 1.05, 0.78 * sc) + h / 2 + 0.25 + g));
            cands.push({ q, rr, cost: (sd < 0 ? 0.4 : 0) + g * 0.6 + Math.abs(a) * 0.3, boxes: [textBox(q[0], q[1], h, txt, rr, 1, 2)] });
          }
          const c = lkPick(`tatx:${p.id}`, cands, () => pickC(spots, cands, ROADLINE_W)); // ((beta 7.21, fast edits) its place kept)
          owning(...partOwn(`atx:${taId.slice(4)}`, 'armtext', p, taId, 'arm'), () => o.text(lay('G-ESAA TELCO ARM'), c.q[0], c.q[1], h, txt, { rot: c.rr, ha: 1, va: 2, style: 'arial' })); spots.add(c.boxes, 'telco'); // ((beta 7.22, parts) its name an item of its own)
        }
      } else if (p.el === 'Site' && /olt/i.test(p.siteKind || '')) { // v2.37: an OLT site: the OLT model (yellow when new, blue existing), its name above
        const nb0 = isNew && S.blocks.has('7') ? ['7', 'PORPOSED OLT', 0.0001060994181900193] : ['OLT1', 'EXISTING OLT', 1.749630906627053];
        if (S.blocks.has(nb0[0])) { owning(`site:${p.id}`, 'site', p, null, () => o.insert(lay(nb0[1], 'X-BTS'), nb0[0], p.E, p.N, { scale: nb0[2], center: true })); spots.add(Spots.box(p.E, p.N, 13, 15, 0)); nOlt++; }
        const nm = p.siteName || p.poleId || ''; if (nm) {
          const LB = llBlk(p), llT = (q) => [q[0], q[1] - 1.5 - LLG * 3]; // ((beta 7.16, Fixes) its lat / long right under its name: llT, the top of its first line; above the site, the two higher)
          const all4 = [[0, 10.5], [0, -10.5], [12, 0], [-12, 0], [-12, 10.5], [12, 10.5], [-12, -10.5], [12, -10.5]].map(([dx, dy]) => { const q = [p.E + dx, p.N + dy + (LB && dy > 0 && !dx ? LLG * 3 + LB.H : 0)], ha = dx > 0 ? 0 : dx < 0 ? 2 : 1; return { q, boxes: [textBox(q[0], q[1], 3, nm, 0, ha, 2), ...(LB ? [llBox(LB, llT(q), ha + 1, [1, 0])] : [])], ha }; });
          const inC = all4.filter((x) => x.boxes.every((b) => cellHolds(b, p.E, p.N))), cs4 = inC.length ? inC : all4.slice(0, 4), c = lkPick(`sitename:${p.id}`, cs4, () => pick(spots, cs4)); // v2.42.10: inside its GEO sheet first ((beta 7.21, fast edits) its place kept)
          owning(`sitename:${p.id}`, 'sitename', p, null, () => o.text(lay('X-BTS'), c.q[0], c.q[1], 3, nm, { ha: c.ha, va: 2, style: 'arial', color: pinColor(p) != null ? pinColor(p) : isNew ? 1 : 5 })); spots.add(c.boxes);
          if (LB) llAt.set(p, { at: llT(c.q), att: c.ha + 1, dir: null, own: llPart(p, `site:${p.id}`, 'sitename', `sitename:${p.id}`) }); } // ((beta 7.22, parts) its lat / long an item of its own)
      } else if (p.el === 'Site') { // v2.36: a pin's name in its colour (a pin placed on the map has one). v2.37: a new tower red
        let bn = 'X-BTS';
        if (isNew && copyBlock(d, S, 'X-BTS', 'G-ESAA P-BTS', () => true)) {
          bn = 'G-ESAA P-BTS';
          if (!S.redBts && !PBTS0) { S.redBts = true; for (const e of S.blocks.get(bn).ents) { if (typ(e) === 'ATTDEF') continue; const k = e.findIndex((q) => q[0] === 62); if (k >= 0) e[k][1] = I(1); else e.splice(e.findIndex((q) => q[0] === 8) + 1, 0, [62, I(1)]); } }
        }
        { const W0 = tw(p); spots.add(Spots.box(W0.ax, W0.ay + 24 * W0.k, 26 * W0.k, 50 * W0.k, 0)); // the tower's place now; the tower and its name after the span lengths
          const G0 = siteGrp(p, W0); siteRoom.set(p, spots.add(Spots.box((G0.box[0] + G0.box[2]) / 2, (G0.box[1] + G0.box[3]) / 2, G0.box[2] - G0.box[0], G0.box[3] - G0.box[1], 0), 'label:site')); // (beta 7.3: the room under it for its name and lat / long, kept free of the labels placed before it)
          if (W0.moved && job.towerArrow) { const nb0 = job.siteName === 'on' ? towerNameBox(p, W0) : null, AG = towerArrow(p, W0, { box: nb0 ? [Math.min(nb0.box[0], G0.box[0]), G0.box[1], Math.max(nb0.box[2], G0.box[2]), nb0.box[3]] : G0.box, under: true }); arrowOf.set(p, AG); spots.line(AG.mid, 1.4); spots.add(Spots.box(p.E, p.N, 3, 3, 0)); } // beta 3.8: the curved arrow's path (beta 7.3: clear of its name and lat / long under it)
          else if (W0.moved) { const L = towerLead(p, W0); spots.line(L, 0.6); spots.add(Spots.box(p.E, p.N, 3, 3, 0)); } } // beta 3.7: its line to the point, and the point's mark
        siteLate.push({ p, bn });
      } else if (p.el === 'ODF') {
        spots.add(Spots.box(p.E, p.N, 10, 10, 0)); odfLate.push({ p, isNew }); // v2.42.26: the block and its label after the towers' names (step 9)
      } else if (p.el === 'NAP') { // a NAP pin away from every pole of the route: where it is
        const fN = TIDY ? fitW(8.5, [p.E, p.N]) / kAt(p.E, p.N) : 1; // (beta 4.8: Tidy: 0.7 W at most, its ID a level label beside it)
        owning(`nap:${p.id}`, 'nap', p, null, () => o.insert(isNew ? lay('PROPOSED NAP') : lay('EXISTING NAP'), isNew ? 'proposed NAP' : 'existing NAP', p.E, p.N, { scale: 0.7803353843555049 * fN, center: true })); const nbx = spots.add(Spots.box(p.E, p.N, 20 * fN, 9 * fN, 0));
        if (p.poleId && TIDY) tidySym.push({ kind: 'id', at: [p.E, p.N], r: 10 * fN, box: nbx, ov: [0, -1], lines: [p.poleId], layer: lay('Proposed NAP ID', 'MISC'), style: idStyle, color: IDS.color || null, pole: null, own: [`nap:${p.id}`, 'nap', p, null], tOwn: partOwn(`idt:${p.id}`, 'idtext', p, `nap:${p.id}`, 'nap'), llOwn: llPart(p, `nap:${p.id}`, 'nap'), ll: llBlk(p) }); // ((beta 7.22, parts) tOwn, llOwn: its ID and its lat / long items of their own) // ((beta 7.16, Fixes) ll: its lat / long, its label's smaller lines)
        else if (p.poleId) { owning(...partOwn(`idt:${p.id}`, 'idtext', p, `nap:${p.id}`, 'nap'), () => idText(lay('Proposed NAP ID', 'MISC'), p.E, p.N - 7, IDS.h, p.poleId, 0, null)); /* ((beta 7.22, parts) its ID an item of its own) */ spots.add(textBox(p.E, p.N - 7, IDS.h, p.poleId, 0, 1, 2));
          const LB = llBlk(p); if (LB) { const t = [p.E, p.N - 7 - IDS.h / 2 - LLG * IDS.h]; llAt.set(p, { at: t, att: 2, dir: null, own: llPart(p, `nap:${p.id}`, 'nap') }); spots.add(llBox(LB, t, 2, [1, 0])); } } // ((beta 7.16, Fixes) its lat / long right under its ID)
      } else if (p.el === 'Closure') {
        { const Rq = cloR([p.E, p.N]), m0 = o.model.length, bub = BUB(p); owning(`clo:${p.id}`, 'closure', p, null, () => o.insert(lay('P-JOINT'), 'P-Joint', p.E, p.N, { scale: Rq, attrs: bub ? { JT_ID: '', JOINT: '' } : { JT_ID: p.poleId || p.closureId || '', JOINT: 'JT' } })); retag(`clo:${p.id}`, `clolbl:${p.id}`, 'closurelabel', p, visAtt); spots.add(Spots.box(p.E, p.N, 2 * Rq, 2 * Rq, 0)); // (2.44.12: its size) ((beta 7.11, Drawing tools) its texts its label)
          if (bub) cloLbl.push({ at: [p.E, p.N], R: Rq * 0.9, cid: p.poleId || p.closureId || 'CLOSURE', p, old: !isNew }); // ((beta 7.11) its bubble callout, with the others: its own texts left off)
          const LB = bub ? null : llBlk(p), A = LB ? o.model.slice(m0).filter((r) => visAtt(r) && String(get(r, 1, '')).trim() && recOutline(S, r).length) : []; // ((beta 7.16, Fixes) its lat / long right under its label: its ID (JT_ID) and JT, where the block puts them)
          if (A.length) { const id = A.find((r) => get(r, 2) === 'JT_ID') || A[0], X = recOutline(S, id).map((q) => q[0]), al = parseInt(get(id, 72, '0'), 10) || 0, att = al === 1 || al === 4 ? 2 : al === 2 ? 3 : 1;
            const t = [att === 1 ? Math.min(...X) : att === 3 ? Math.max(...X) : (Math.min(...X) + Math.max(...X)) / 2, Math.min(...A.flatMap((r) => recOutline(S, r).map((q) => q[1]))) - LLG * num(id, 40, 1)];
            llAt.set(p, { at: t, att, dir: null, own: llPart(p, `clo:${p.id}`, 'closurelabel', `clolbl:${p.id}`) }); spots.add(llBox(LB, t, att, [1, 0])); } // ((beta 7.22, parts) its lat / long an item of its own
          if (TIDY && !bub) for (const r of o.model.slice(m0)) { if (r[0][1] !== 'ATTRIB') continue; const g = (c, dv) => { const q = r.find((x, i) => i > 0 && x[0] === c); return q ? q[1] : dv; }, h = +g(40, 0), tx = String(g(1, '')); if (!(h > 0) || !tx.trim()) continue; const al = +g(72, 0) || +g(74, 0), x = al ? +g(11, 0) : +g(10, 0), y = al ? +g(21, 0) : +g(20, 0); spots.add(textBox(x, y, h, tx, +g(50, 0), +g(72, 0), +g(74, 0) === 2 ? 2 : +g(74, 0) === 3 ? 3 : 0), 'label'); } } // (beta 6.0: Tidy: its ID and JT where the block puts them: nothing over them)
      } else if (JNW[p.el]) { // beta 6.9: a pull-off (square) or cross-over (circle), and a thin line for each of its extended messengers
        const J = JNW[p.el], at = p.A || [p.E, p.N], sz = 3 * kG, P = (p.att || []).map((id) => byId.get(String(id))).filter((q) => q && (q.A || q.dp));
        if (!S.layers.has('MESSENGER')) addLayer(d, S, 'MESSENGER', 1);
        if (!S.layers.has(J.b)) addLayer(d, S, J.b, 1);
        if (!S.blocks.has(J.b)) defineBlock(d, S, J.b, JN_POLYS[J.b]); // ((templates, As-plan kit) JN_POLYS: the starting kit makes them too)
        /* beta 7.1 (the owner: "the extended messenger portion without the FOC must point the end to the pole same as the guying"): an arm
           with no FOC on it runs straight to the pole's symbol where the plan draws it (p.dp: beside the road, as moved), ending on the
           symbol's edge toward it, as a guy starts there; before, every arm ended at the pole's cable point (p.A, in the road on the
           cable's line, 3–4 m from the symbol), so the arm with no cable ran along the road and stopped short of the pole. An arm with
           the FOC on it still meets the cable at the pole (p.A). */
        const arms = P.map((q) => { const foc = jnSpans.has(K2(p.id, q.id)), e = foc ? q.A || q.dp : add2(q.dp, unit(q.dp, at), q.rp || 0), ln = [at, e];
          owning(`msg:${p.id}:${q.id}`, 'messenger', p, { at: [(at[0] + e[0]) / 2, (at[1] + e[1]) / 2], to: String(q.id) }, () => { const [kl, ko] = kitLine('PLAN MESSENGER', 'MESSENGER', { color: 1, lt: 'Continuous', lwt: 18 }); return o.lwpoly(kl, ln, ko); }); spots.line(ln, 0.6); // ((beta 7.12, Drawing edit) each arm an element: msg:<its pull-off>:<the pole>)
          return { id: String(q.id), foc, dp: q.dp.map((v) => +v.toFixed(3)), rp: +(q.rp || 0).toFixed(3), A: (q.A || q.dp).map((v) => +v.toFixed(3)), end: e.map((v) => +v.toFixed(3)) }; });
        owning(`pole:${p.id}`, 'pole', p, null, () => o.insert(J.b, J.b, at[0], at[1], { scale: sz, color: 1 })); const sb = spots.add(Spots.box(at[0], at[1], sz * 1.2, sz * 1.2, 0));
        jnDone.push({ p, at, sz, P, J, sb, arms });
      } else if (!inl.has(p) && !INLINE_EL.has(p.el)) owning(`pole:${p.id}`, 'pole', p, null, () => o.circle(lay('MISC'), p.E, p.N, 2));
    }
    /** (beta 7.11, Drawing tools) the element a block on the cable and its ID belong to: [id, kind, point, info] (a NAP: the pole's boxes; the ODC: its site's) */
    const inlOwn = (it) => (it.kind === 'nap' ? [`nap:${it.p.id}`, 'nap', it.p, { status: { now: it.p.napOld ? 'existing' : 'proposed', field: 'napOld' } }] : it.kind === 'ODC' ? [`sitelbl:${it.p.id}`, 'sitedetails', it.p, null] : [`pole:${it.p.id}`, 'pole', it.p, null]);
    /** (beta 7.22, parts) the owner of a block's ID on the cable (n: its box, from 1): a NAP's or LCP's (each box's), a handhole's, manhole's, service box's
        idt:<pointId>[:n], the part of its block; the ODC's: its site's details, as before */
    const inlIdOwn = (it, n) => (it.kind === 'ODC' ? inlOwn(it) : partOwn(`idt:${it.p.id}${n > 1 ? `:${n}` : ''}`, 'idtext', it.p, inlOwn(it)[0], inlOwn(it)[1]));
    /** (beta 7.22, parts) the owner of its lat / long: ll:<pointId>, the part of its block (the ODC's: of its cabinet, site:<pointId>) */
    const inlLlOwn = (it) => llPart(it.p, it.kind === 'ODC' ? `site:${it.p.id}` : inlOwn(it)[0], inlOwn(it)[1], inlOwn(it)[0]);
    let nOdc = 0;
    for (const it of inl.values()) { // the blocks on the cable, then their IDs below them (above when that place is taken)
      if (it.odc) { // v2.41: the ODC block (isometric cabinet), upright; red when new, blue existing (or the pin's colour)
        const { w, h, isNew, sc } = it.odc, col = it.col != null ? it.col : isNew ? 1 : 5;
        owning(`site:${it.p.id}`, 'site', it.p, null, () => o.insert(it.layer, ODC_BLOCK, it.at[0], it.at[1], { scale: sc, color: col })); it.sbox = spots.add(Spots.box(it.at[0], it.at[1], w, h, 0)); nInline++; nOdc++; continue;
      }
      if (it.kind === 'clo') { it.sbox = spots.add(Spots.box(it.at[0], it.at[1], it.hh * 2, it.hh * 2, 0)); continue; } // v2.42.24: drawn with its texts, below
      for (const x of it.parts || [it]) { owning(...inlOwn(it), () => o.insert(x.layer, x.b, x.at[0], x.at[1], { scale: x.sc, rot: x.rot, center: true })); x.sbox = spots.add(Spots.box(x.at[0], x.at[1], x.hl * 2, x.hh * 2, x.rot)); nInline++; } // ((beta 7.11, Drawing tools) a NAP's boxes one element; a handhole, manhole, service box: its point's)
    }
    let nAutoIds = 0; const idLeadOf = new Map(), idN = new Map(); const placeIds = () => { idN.clear(); // (idLeadOf: an ID's text -> its thin line back to its block, beta 4.7: the line follows the ID when Tidy slides it) // (beta 3.8: with Crowded places Auto, after the pole labels: they keep their place first)
    for (const it of [...inl.values()].flatMap((x) => (x.parts ? x.parts.map((y) => ({ ...y, kind: x.kind })) : [x]))) { // (v2.42: each box's own ID)
      if (!it.label || it.kind === 'clo') continue;
      const nId = (idN.get(it.p) || 0) + 1; idN.set(it.p, nId); // ((beta 7.22, parts) its box's number on its point, from 1: its ID's item, idt:<pointId>[:n])
      if (TIDY) { const pl = it.p && it.p.el === 'Pole' && it.p.td ? it.p : null; tidySym.push({ kind: 'id', at: it.at, r: Math.max(it.hl || 0, it.hh || 0), box: it.sbox, ov: pl ? pl.td : [0, -1], lines: [it.label], layer: it.kind === 'nap' ? lay('Proposed NAP ID', 'MISC') : it.kind === 'ODC' ? it.layer : lay('MISC'), style: idStyle, color: it.col != null ? it.col : IDS.color || null, pole: pl, own: inlOwn(it), tOwn: inlIdOwn(it, nId), llOwn: it.kind === 'nap' ? null : inlLlOwn(it), ll: it.kind === 'nap' ? null : llBlk(it.p) }); continue; } // beta 4.8: Tidy: a level label beside its block (end of step 8) ((beta 7.16, Fixes) ll: a box's lat / long, its label's smaller lines)
      const rr = it.odc ? 0 : readable(it.rot), ux = [Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], dn = [ux[1], -ux[0]], th0 = IDS.h; // (the ODC's picture is upright: its ID level under it)
      const LB = it.kind === 'nap' ? null : llBlk(it.p), llT = (q, th) => add2(q, dn, th / 2 + LLG * th), llB = (q, th) => (LB ? [llBox(LB, llT(q, th), 2, ux)] : []); // ((beta 7.16, Fixes) a box's lat / long right under its ID, turned with it: llT, the top of its first line; its place found with the ID's)
      // v2.39.1: on the side away from its pole first (the pole's own label goes on the pole's side), then a little further out or
      // along the cable; crossing a road edge line rather than covering a label or a symbol. v2.41: where every place is taken at the
      // ID's size, a size smaller (twice at most) before covering anything
      const pole = it.p && it.p.el === 'Pole' && it.p.dp ? it.p : null, away = pole ? -(Math.sign((pole.dp[0] - it.at[0]) * dn[0] + (pole.dp[1] - it.at[1]) * dn[1]) || -1) : 1;
      const lc = []; for (const th of [th0, th0 * 0.8, th0 * 0.64]) for (const sd of [away, -away]) for (const ex of [0, 1.5, 3]) for (const a of [0, 4, -4, 8, -8]) { const q = add2(add2(it.at, dn, sd * (it.hh + th * 0.9 + ex) - (LB && sd < 0 ? LLG * th + LB.H : 0)), ux, a); lc.push({ q, th, boxes: [textBox(q[0], q[1], th, it.label, rr, 1, 2), ...llB(q, th)] }); } // ((beta 7.16, Fixes) above its block: as much higher as its lat / long under it takes)
      const crowdXs = () => { // beta 3.8: Crowded places Auto: the nearest free place up to job.crowd.move metres away, only then smaller (down to job.crowd.min)
        const Cr = job.crowd, mv = Math.max(4, +Cr.move || 15), mn = Math.min(1, Math.max(0.5, +Cr.min || 0.75)), xs = [];
        for (let k = 1; k >= mn - 1e-9; k -= 0.05) for (const ex of [4.5, 6, 8, 10, 12.5, 15, 18, 22, 26, 30]) { if (ex > mv + 1e-9) break;
          for (let a = 0; a < 16; a++) { const an = a * Math.PI / 8, v = [Math.cos(an), Math.sin(an)], th = th0 * k, q = add2(it.at, v, (it.hl || it.hh) + th * 0.9 + ex); xs.push({ q, th, far: ex, v, boxes: [textBox(q[0], q[1], th, it.label, rr, 1, 2), ...llB(q, th)], cost: ex + (1 - k) * 40 }); } }
        xs.sort((x, y) => x.cost - y.cost); return xs; };
      // ((beta 7.21, fast edits) its place kept: which of lc it took (and of the crowded places, x), as found)
      const kId = `id:${it.p.id}:${nId}`, L0 = LKI ? LKI[kId] : null; let c = null;
      if (L0 && L0.of === lc.length && Number.isInteger(L0.i) && L0.i >= 0 && L0.i < lc.length) {
        if (L0.x != null) { const xs = job.crowd ? crowdXs() : []; if (L0.xof === xs.length && xs[L0.x]) { c = xs[L0.x]; nAutoIds++; } } else c = L0.n != null ? { ...lc[L0.i], n: L0.n } : lc[L0.i];
        if (c) LKO[kId] = L0;
      }
      if (!c) {
        c = pickW(spots, lc, ROADLINE_W); const rec = { i: lc.findIndex((x) => x.boxes === c.boxes), of: lc.length, ...(c.n != null ? { n: c.n } : {}) };
        if (job.crowd && c.n > 0) { const xs = crowdXs(), c2 = xs.find((x) => x.boxes.reduce((t, b) => t + spots.hitsW(b, ROADLINE_W), 0) === 0); if (c2) { c = c2; nAutoIds++; rec.x = xs.indexOf(c2); rec.xof = xs.length; } }
        LKO[kId] = rec;
      }
      const ly = it.kind === 'nap' ? lay('Proposed NAP ID', 'MISC') : it.kind === 'ODC' ? it.layer : lay('MISC');
      const IO = inlIdOwn(it, nId), idR = owning(IO[0], IO[1], IO[2], IO[3], () => idText(ly, c.q[0], c.q[1], c.th, it.label, rr, it.col)); spots.add(c.boxes); // ((beta 7.22, parts) its ID an item of its own)
      if (LB) llAt.set(it.p, { at: llT(c.q, c.th), att: 2, dir: rr ? ux : null, own: inlLlOwn(it) }); // ((beta 7.16, Fixes) written in step 11; its place taken with the ID's) ((beta 7.22, parts) its own item)
      if (c.far > 3 && job.crowd && job.crowd.leader !== false) { // (a thin line back to its block)
        const b = LB ? boxBoth(c.boxes[0], c.boxes[1]) : c.boxes[0], m = LB ? [b.cx, b.cy] : c.q, d0 = [m[0] - it.at[0], m[1] - it.at[1]], dl = Math.hypot(d0[0], d0[1]) || 1, u = [d0[0] / dl, d0[1] / dl], ext = Math.abs(u[0] * b.ux + u[1] * b.uy) * b.hw + Math.abs(u[0] * b.vx + u[1] * b.vy) * b.hh; // ((beta 7.16, Fixes) with its lat / long: to the block's edge)
        const a = add2(it.at, u, (it.hl || it.hh) + 0.3), e = add2(m, u, -(ext + 0.3)); if (dist2(a, e) > 0.8) { const lr = owning(IO[0], IO[1], IO[2], IO[3], () => o.lwpoly(...ldr(lay('MISC'), [a, e]))); idLeadOf.set(idR, lr); if (PART.has(IO[0])) { LEAD.add(lr); PLEAD.add(lr); } spots.line([a, e], 0.3); } // ((beta 7.22, parts) with its ID, its end at the block kept where the ID is moved)
      }
    }
    };
    if (!job.crowd) placeIds();
    // 7. guys: against the pull of the cable (a head guy in line with it), drawn with the template's guy symbols. v2.37: a side guy
    //    that would point into the road is turned round; a head guy on a pole with spans both ways leans away from the longer
    //    one; a pole-to-pole guy goes to the pole chosen for it, with a head guy there
    const dirsOf = new Map(), byRec = new Map(pts.map((p) => [String(p.id), p]));
    const guyAt = (p, g, v, len, labelMid) => {
      const name = `G-ESAA ${g.code === 'DG' ? 'HG' : g.code}`;
      if (!copyBlock(d, S, g.b, name, (e) => typ(e) !== 'MTEXT' && typ(e) !== 'TEXT')) return false;
      const ends = lineEnds(S, name); if (!ends) return false;
      const L0 = ends[1][0] - ends[0][0], sc = len ? len / L0 : g.len ? g.len / L0 : g.sc, rot = deg(v), at = add2(p.dp, v, p.rp), e = rotv([ends[0][0] * sc, ends[0][1] * sc], rot);
      const gId = attId('guy', p), prevOwn = o.own; o.own = own(gId, 'guy', p).recs; // ((beta 7.11, Drawing tools) each guy, its symbol and its code, one element)
      o.insert(lay(g.layer), name, at[0] - e[0], at[1] - e[1], { scale: sc, rot });
      const rr = readable(rot), flip = Math.abs(((rot - rr) % 360 + 360) % 360 - 180) < 1, nl = rotv([Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], 90);
      const tip = labelMid ? add2(add2(at, v, (L0 * sc) / 2), nl, 2.2) : add2(at, v, L0 * sc + 1.2);
      const gk = TIDY ? kAt(p.dp[0], p.dp[1]) : 1, gh = TIDY ? TS.sm / gk : 2.33; // (beta 4.8: Tidy: the size of the small texts, on its sheet)
      o.own = own(...partOwn(`gtx:${gId.slice(4)}`, 'guytext', p, gId, 'guy')).recs; // ((beta 7.22, parts) its code an item of its own: gtx:<pointId>[:n], as its guy)
      const gr = o.text(lay(g.layer), tip[0], tip[1], gh, g.code, { rot: rr, ha: labelMid ? 1 : flip ? 2 : 0, va: 2, style: 'arial', color: 1 }); if (TIDY) TS.guys.push([gr, gk]); o.own = prevOwn;
      const m = add2(at, v, (L0 * sc) / 2); spots.add(Spots.box(m[0], m[1], L0 * sc, 4, rot)); spots.add(textBox(tip[0], tip[1], gh, g.code, rr, labelMid ? 1 : flip ? 2 : 0, 2));
      (dirsOf.get(p) || dirsOf.set(p, []).get(p)).push(v);
      return true;
    };
    const free = (p, v) => {
      const dirs = dirsOf.get(p) || [], taken = (w) => dirs.some((x) => x[0] * w[0] + x[1] * w[1] > Math.cos(20 * Math.PI / 180)), road = (w) => !!(p.near && !p.free && p.td && w[0] * p.td[0] + w[1] * p.td[1] > 0.2);
      if (!taken(v)) return v;
      for (const a of [35, -35, 70, -70, 105, -105, 140, -140]) { const w = rotv(v, a); if (!taken(w) && !road(w)) return w; }
      for (const a of [35, -35, 70, -70, 105, -105, 140, -140]) { const w = rotv(v, a); if (!taken(w)) return w; }
      return v;
    };
    let nP2P = 0;
    for (const p of pts) {
      const list = p.el === 'Pole' && !p.onPole ? guysOf(p.guy) : []; if (!list.length) continue;
      const Q = nb.get(p) || [], us = Q.map((q) => unit(p.A, q.A)), sum = us.reduce((t, u) => [t[0] + u[0], t[1] + u[1]], [0, 0]), sl = Math.hypot(sum[0], sum[1]); // v2.37: the pull of the cable, where the cable runs
      const outw = [-p.td[0], -p.td[1]];
      for (const g of list) {
        const to = g.code === 'P2P' && p.p2pTo != null ? byRec.get(String(p.p2pTo)) : null;
        if (to && to !== p && to.el === 'Pole') { // to the chosen pole, and a head guy there in line with it
          const v = unit(p.dp, to.dp), len = dist2(p.dp, to.dp) - p.rp - (to.rp || 0) - 0.4;
          if (len > 2 && guyAt(p, g, v, len, true)) { nP2P++; const hg = GUYS.find((x) => x.code === 'HG'); guyAt(to, hg, free(to, v)); }
          continue;
        }
        let v;
        if (g.head) {
          if (us.length === 1) v = [-us[0][0], -us[0][1]];
          else if (sl > 0.3) v = [-sum[0] / sl, -sum[1] / sl];
          else if (us.length) { const far = Q.reduce((b, q) => (dist2(p.A, q.A) > dist2(p.A, b.A) ? q : b), Q[0]); const u = unit(p.A, far.A); v = [-u[0], -u[1]]; } else v = outw;
        } else {
          v = sl > 0.3 ? [-sum[0] / sl, -sum[1] / sl] : outw;
          if (g.code === 'SG' && p.near && !p.free && v[0] * p.td[0] + v[1] * p.td[1] > 0.2) v = [-v[0], -v[1]]; // never into the road
        }
        guyAt(p, g, free(p, v));
      }
    }
    // v2.37: grounding at every pole with a maintenance loop and every pole marked for it (half the legend's size), pointing away
    // from the road like a guy; a riser where the cable goes from aerial to underground (or a pole marked for it)
    const methodAt = new Map(); spans.forEach((s) => { const ug = (CABLE_STYLE[s.cable] || CABLE_STYLE['']).aerial === false; [s.ia, s.ib].forEach((id) => { const p = byId.get(String(id)); if (p) (methodAt.get(p) || methodAt.set(p, new Set()).get(p)).add(ug ? 'UG' : 'AE'); }); });
    let nGround = 0, nRiser = 0;
    const gb = S.blocks.has('proposed grounding') ? 'proposed grounding' : null;
    for (const p of polesOnly) {
      if (p.onPole) continue;
      if (gb && (p.ground || p.mloop)) {
        const ends = lineEnds(S, gb);
        if (ends) {
          const sc = 0.7803353843555049 / 2, v = free(p, [-p.td[0], -p.td[1]]), rot = deg(v), at = add2(p.dp, v, p.rp), e = rotv([ends[0][0] * sc, ends[0][1] * sc], rot), L = (ends[1][0] - ends[0][0]) * sc;
          owning(attId('gnd', p), 'ground', p, null, () => o.insert(lay('PROPOSED GROUNDING', 'MISC'), gb, at[0] - e[0], at[1] - e[1], { scale: sc, rot })); const m = add2(at, v, L / 2); spots.add(Spots.box(m[0], m[1], L, 3, rot)); (dirsOf.get(p) || dirsOf.set(p, []).get(p)).push(v); nGround++;
        }
      }
      const ms = methodAt.get(p);
      if (p.riser || (ms && ms.has('UG') && ms.has('AE'))) {
        const rb = 'proposed riser';
        // on the cable: past the block on the cable when the pole has one, on the side of the underground span
        const ugq = (nb.get(p) || []).find((q) => { const s0 = spans.find((s) => (byId.get(String(s.ia)) === p && byId.get(String(s.ib)) === q) || (byId.get(String(s.ib)) === p && byId.get(String(s.ia)) === q)); return s0 && (CABLE_STYLE[s0.cable] || CABLE_STYLE['']).aerial === false; });
        let q = p.A; if (inl.has(p)) { const it = inl.get(p), w = ugq ? unit(p.A, ugq.A) : it.ax, sg = (w[0] * it.ax[0] + w[1] * it.ax[1]) >= 0 ? 1 : -1; q = it.radial ? add2(it.at, w, it.hh + 3.0) : add2(it.at, it.ax, sg * (it.hl + 3.5)); } // (v2.42.24: a closure on the cable: on the underground cable, past the pentagon)
        let rs = 0.7803353843555049; const fR = TIDY ? fitW(6, q) / kAt(q[0], q[1]) : 1, rR = riserR * fR; rs *= fR; // (beta 4.8: Tidy: 0.7 W at most) 2.44.12: with no block on the cable there, the riser beside its pole on the underground side, clear of the pole and of what is near (smaller as needed), not over the pole
        if (!inl.has(p) && S.blocks.has(rb)) { const w0 = ugq ? unit(p.A, ugq.A) : p.td ? [-p.td[0], -p.td[1]] : [1, 0], o0 = p.dp || p.A, W_R = (tg) => (tg === 'cable' || tg === 'road' ? 0 : 1); let bestR = null;
          const out0 = p.td ? [-p.td[0], -p.td[1]] : null, outw = (w) => !!out0 && w[0] * out0[0] + w[1] * out0[1] > 0.3, angs = [0, 25, -25, 50, -50, 80, -80, 115, -115, 180].map((a) => rotv(w0, a));
          const tries = []; for (const grp of [angs.filter((w) => !outw(w)), angs.filter(outw)]) for (const f of [1, 0.8, 0.65, 0.5]) for (const w of grp) tries.push([w, f]); // (the underground side first, then the road side, smaller as needed; where its labels go last)
          const kR = `rsr:${p.id}`, LR = LKI ? LKI[kR] : null; // ((beta 7.21, fast edits) its place kept: which of the tries it took)
          if (LR && LR.of === tries.length && Number.isInteger(LR.i) && tries[LR.i]) { const [w, f] = tries[LR.i], r = rR * f; bestR = { c: add2(o0, w, (p.rp || 1.2) * 1.1 + r + 0.4), f, n: LR.n }; LKO[kR] = LR; }
          else { let bi = -1; tries.forEach(([w, f], ti) => { if (bestR && !bestR.n) return; const r = rR * f, c = add2(o0, w, (p.rp || 1.2) * 1.1 + r + 0.4), n = spots.hitsW(Spots.box(c[0], c[1], 1.8 * r, 1.8 * r, 0), W_R) + (dist2(c, o0) < r + (p.rp || 1.2) * 1.1 + 0.2 ? 1 : 0);
            if (!bestR || n < bestR.n - 1e-9) { bestR = { c, f, n }; bi = ti; } }); LKO[kR] = { i: bi, of: tries.length, n: bestR.n }; }
          q = bestR.c; rs *= bestR.f; p.riserAt = { c: q, r: rR * bestR.f }; }
        if (S.blocks.has(rb)) { owning(attId('arm', p), 'arm', p, null, () => o.insert(lay('PROPOSED RISER', 'MISC'), rb, q[0], q[1], { scale: rs, center: true })); /* ((beta 7.11, Drawing tools) a riser: an attachment of its pole) */ spots.add(Spots.box(q[0], q[1], inl.has(p) ? 6 * fR : 2 * rR * rs / (0.7803353843555049 * fR), inl.has(p) ? 6 * fR : 2 * rR * rs / (0.7803353843555049 * fR), 0)); nRiser++; }
      }
    }
    // v2.37: directional boring (HDD) wherever an underground cable crosses a road, centred on the road, along the cable
    let nHdd = 0; const hddAt = []; const hddB = S.blocks.has('proposed HDD Directional Boring') ? 'proposed HDD Directional Boring' : null;
    { // (beta 6.0: the crossings found even when the template has no HDD block, for the PMI; drawn only with the block)
      const hbb = hddB ? blockBox(S, hddB, 0) : null, hw0 = hbb ? hbb[2] - hbb[0] : 38.69, cross = (a, b, c, e) => { const r = [b[0] - a[0], b[1] - a[1]], s = [e[0] - c[0], e[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null; };
      const done = [];
      for (const ch of chains) {
        if (!ch.ug || !ch.pieces) continue;
        for (const line of ch.pieces) for (let k = 1; k < line.length; k++) {
          const a = line[k - 1], b = line[k];
          for (const r of R.roads) {
            if (!(r.hw > 0)) continue;
            for (let j = 1; j < r.pts.length; j++) {
              const x = cross(a, b, r.pts[j - 1], r.pts[j]); if (!x || done.some((q) => q.r === r && dist2(q.x, x) < r.hw + 4)) continue; // once per crossing of each road
              const L = 2 * r.hw + 6, rot = deg(unit(a, b)); done.push({ r, x });
              if (!ch.existing) hddAt.push({ x, L }); if (!hddB) continue;
              o.insert(lay(ch.existing ? 'EXISTING HDD' : 'PROPOSED HDD', 'MISC'), ch.existing && S.blocks.has('existing HDD Directional Boring') ? 'existing HDD Directional Boring' : hddB, x[0], x[1], { scale: L / hw0, rot: readable(rot), center: true });
              spots.add(Spots.box(x[0], x[1], L, 5, rot)); nHdd++; // (beta 6.0: each new bore, for the PMI's PROPOSED HDD)
            }
          }
        }
      }
    }
    // 6. loops ON the cable beside their pole (on the span away from the homing), the length text along it, readable; closures on the
    //    cable at their pole (v2.37)
    let nLoop = 0;
    const loopAt = (p, t, rd, napHl) => {
      if (!S.blocks.has('loopp')) return;
      const Q = nb.get(p) || [], Qn = Q.filter((q) => hd(q) > hd(p)).sort((x, y) => hd(x) - hd(y));
      const bb = blockBox(S, 'loopp', 0), fL = TIDY ? fitW(acrossSt(bb ? (bb[2] - bb[0]) * 2.470465709436871 : 9.5, bb ? (bb[3] - bb[1]) * 2.470465709436871 : 7.1, deg(Qn.length ? unit(p.A, Qn[0].A) : Q.length ? unit(p.A, Q[0].A) : t), p.A), p.A) / kAt(p.A[0], p.A[1]) : 1; let sc = 2.470465709436871 * fL, lw = bb ? (bb[2] - bb[0]) * sc : 9.5 * fL, lh = bb ? (bb[3] - bb[1]) * sc : 7.1 * fL; // (beta 4.8: Tidy: at most 0.7 W across its street, turned as its span runs)
      // along the span down the route (at the end, back along its span); v2.41: right in front of its pole (where its arm meets the
      // cable), or just past its NAP: a loop is on the pole, not along the span. The circle hangs on the pole's road side.
      let dir = Qn.length ? unit(p.A, Qn[0].A) : Q.length ? unit(p.A, Q[0].A) : t, side = p.td, Q0 = add2(p.A, dir, napHl ? napHl + 0.6 + lw / 2 : 0);
      const q1 = Qn.length ? Qn[0] : Q.length ? Q[0] : null; // v2.42.23: on the cable as drawn: along its span from the block's side (or the pole); with fibers, on the road-most new lane; the circle on the road side
      if (q1 && q1.A) {
        const endAt = (x, toward) => blkEnd(inl.get(x), x.A, toward);
        let s0 = endAt(p, q1.A), d = unit(s0, endAt(q1, p.A)); const n0 = [-d[1], d[0]], td = p.td || n0, sd = n0[0] * td[0] + n0[1] * td[1] < 0 ? [-n0[0], -n0[1]] : n0;
        const ln = laneStart.get(`${p.id}>${q1.id}`); if (ln && ln.length) { const L = ln.reduce((x, y) => ((y.at0[0] - s0[0]) * sd[0] + (y.at0[1] - s0[1]) * sd[1] > (x.at0[0] - s0[0]) * sd[0] + (x.at0[1] - s0[1]) * sd[1] ? y : x)); s0 = L.s; d = inl.has(p) ? unit(L.s, add2(L.at0, L.d, 0.6 + lw)) : L.d; } // (at a block: from the lane's start on its side to the lane past the loop)
        const it0 = inl.get(p), rx = it0 && it0.radial ? Math.max(0, it0.hh - dist2(s0, it0.at)) : 0; // (v2.42.24: a closure on the cable: the loop past its pentagon, not over it)
        const pthL = FOLLOW ? spanPath.get(`${p.id}|${q1.id}`) : null; if (pthL) { const u0 = unit(p.A, q1.A), u1 = unit(p.A, alongP(pthL, dist2(p.A, s0) + lw)), ca = u0[0] * u1[0] + u0[1] * u1[1], sa = u0[0] * u1[1] - u0[1] * u1[0]; d = [d[0] * ca - d[1] * sa, d[0] * sa + d[1] * ca]; } // (beta 6.1: a span following its road: the loop on its line as drawn)
        const n1 = [-d[1], d[0]]; dir = d; side = n1[0] * sd[0] + n1[1] * sd[1] < 0 ? [-n1[0], -n1[1]] : n1; Q0 = add2(s0, d, inl.has(p) ? rx + 0.6 + lw / 2 : 0);
      }
      if (crowdAt(p) && !inl.has(p)) { // 2.44.12: a crowded pole (a closure or a riser beside a manhole): the loop on one of its spans at the pole, its circle where it covers nothing, smaller as needed
        const W_L = (tg) => (tg === 'cable' ? 0 : tg === 'road' ? 0.1 : 1), o0 = p.A; let bestL = null;
        const kLS = `loopsym:${p.id}`, LLS = lkGet(kLS, p.dp); // ((beta 7.21, fast edits) its place kept: where it went, with its pole)
        if (LLS && Array.isArray(LLS.v.Qx)) bestL = { Qx: lkSh(LLS.v.Qx, LLS.d), sd: LLS.v.sd, u: LLS.v.u, ff: LLS.v.ff, n: LLS.v.n };
        else { if (p.cloAt) { const [a, e] = p.cloAt, u = unit(a, e), L = dist2(a, e), nn = [-u[1], u[0]]; // (its closure drawn away from it: the loop on the way to the closure, between them)
          for (const ff of [1, 0.8, 0.65, 0.5, 0.4]) { if (lw * ff > L) continue; for (const k of [0.5, 0.25, 0.75]) for (const sd of [nn, [-nn[0], -nn[1]]]) { const Qx = add2(a, u, lw * ff / 2 + (L - lw * ff) * k), cx = add2(Qx, sd, lh * ff * 0.58), n = spots.hitsW(Spots.box(cx[0], cx[1], lw * ff, lh * ff * 0.84, deg(u)), W_L);
            if (!bestL || n < bestL.n - 1e-9) bestL = { Qx, sd, u, ff, n }; if (!n) break; } if (bestL && !bestL.n) break; } }
        const qs = (nb.get(p) || []).filter((x) => x.A).sort((x, y) => (x === q1 ? -1 : y === q1 ? 1 : 0));
        if (!bestL || bestL.n) for (const ff of [1, 0.8, 0.6, 0.5]) { for (const qq of qs) { const pq = FOLLOW ? spanPath.get(`${p.id}|${qq.id}`) : null, u = pq ? unit(o0, alongP(pq, lw * ff)) : unit(o0, qq.A), L = dist2(o0, qq.A), nn = [-u[1], u[0]], sd0 = nn[0] * side[0] + nn[1] * side[1] < 0 ? [-nn[0], -nn[1]] : nn;
          for (const sv of [lw * ff / 2 + (p.rp || 1.2) + 0.6, lw * ff / 2, lw * ff / 4, 0, -lw * ff / 4, -lw * ff / 2, -(lw * ff / 2 + (p.rp || 1.2) + 0.6)]) { if (sv + lw * ff / 2 > L - rOfPt(qq) - 0.3) continue; // (its line on the cable, short of the next point; or on from the pole, past it)
            for (const sd of [sd0, [-sd0[0], -sd0[1]]]) { const Qx = add2(o0, u, sv), cx = add2(Qx, sd, lh * ff * 0.58), n = spots.hitsW(Spots.box(cx[0], cx[1], lw * ff, lh * ff * 0.84, deg(u)), W_L); // (its circle: no other symbol under it)
              if (!bestL || n < bestL.n - 1e-9 || (n < bestL.n + 1e-9 && ff < bestL.ff)) bestL = { Qx, sd, u, ff, n }; if (!n) break; } if (bestL && !bestL.n) break; } if (bestL && !bestL.n) break; } if (bestL && !bestL.n) break; } }
        if (bestL) lkPut(kLS, { an: p.dp, Qx: bestL.Qx, sd: bestL.sd, u: bestL.u, ff: bestL.ff, n: bestL.n });
        if (bestL) { Q0 = bestL.Qx; side = bestL.sd; dir = bestL.u; sc *= bestL.ff; lw *= bestL.ff; lh *= bestL.ff; rd = readable(deg(dir)); } // (its length along it)
      }
      const c0 = add2(Q0, side, lh / 2), rot = deg(side) + 90, TB = crowdAt(p) ? textBoxA : textBox; // (2.44.12: a crowded pole: its texts as wide as drawn)
      // the loop's straight line (the cable) laid on the cable, its circle hanging on the road side
      const le = lineEnds(S, 'loopp'), mid = le ? [(le[0][0] + le[1][0]) / 2, (le[0][1] + le[1][1]) / 2] : [0, 0], mo = rotv([mid[0] * sc, mid[1] * sc], rot);
      owning(`loopsym:${p.id}`, 'loopsym', p, { on: Q0, mid: c0 }, () => o.insert(lay('PROPOSED LOOP'), 'loopp', Q0[0] - mo[0], Q0[1] - mo[1], { scale: sc, rot })); const lbx = spots.add(Spots.box(c0[0], c0[1], lw, lh, deg(dir))); // ((beta 7.12, Drawing edit) its symbol an element of its own: on, where it sits on the cable; mid, its middle (its length's text names it))
      const mL = Array.isArray(p.mloopL) && p.mloopL.length > 1 ? p.mloopL : null; // v2.42.20: a loop for each fiber there: 10m LOOP x2, or 15m+10m LOOP
      if (TIDY) { // beta 4.8: Tidy: its length a level label beside it, placed with the pole labels (end of step 8)
        const mR2 = mL && Array.isArray(p.mloopR) && p.mloopR.length === mL.length ? p.mloopR : null;
        const rows = mR2 ? mL.map((v, i) => [+mR2[i] || 0, `${+(+v).toFixed(1)}m LOOP (RUN ${mR2[i]})`]).sort((a, b) => a[0] - b[0]).map((r) => r[1])
          : [mL ? (mL.every((v) => +v === +mL[0]) ? `${+(+mL[0]).toFixed(1)}m LOOP x${mL.length}` : `${mL.map((v) => `${+(+v).toFixed(1)}m`).join('+')} LOOP`) : `${+(+(p.mloopM || job.mloopLen || 15)).toFixed(1)}m LOOP`];
        tidySym.push({ kind: 'loop', at: c0, r: Math.max(lw, lh) / 2, box: lbx, ov: side, lines: rows, layer: lay('PROPOSED LOOP'), style: null, color: null, pole: p, own: [`loop:${p.id}`, 'loop', p, { at: c0 }] });
        nLoop++; return;
      }
      const txt = mL ? (mL.every((v) => +v === +mL[0]) ? `${+(+mL[0]).toFixed(1)}m LOOP x${mL.length}` : `${mL.map((v) => `${+(+v).toFixed(1)}m`).join('+')} LOOP`) : `${+(+(p.mloopM || job.mloopLen || 15)).toFixed(1)}m LOOP`, cs = []; // v2.42.18: each loop its own length // v2.39: 15m LOOP (15.0m before), as the company's plans
      for (const j of [lh + 2.2, -2.6, lh + 5.5, -5.5]) for (const k of [0, 4, -4, 9, -9]) { const q = add2(add2(Q0, side, j), dir, k); cs.push({ q, boxes: [TB(q[0], q[1], 2.8125, txt, rd, 1, 2)] }); }
      // v2.42.16: where all those are taken (a span length, a photo, a street name…), a little further out before covering anything
      for (const j of [lh + 9, -9, lh + 13, -13]) for (const k of [0, 5, -5, 10, -10, 16, -16]) { const q = add2(add2(Q0, side, j), dir, k); cs.push({ q, boxes: [TB(q[0], q[1], 2.8125, txt, rd, 1, 2)] }); }
      const mR = mL && Array.isArray(p.mloopR) && p.mloopR.length === mL.length ? p.mloopR : null;
      if (mR) { // v2.42.25: a loop for each cable there: each its own small line with its cable's RUN (15m LOOP (RUN 1), 10m LOOP (RUN 2)), together where they cover nothing
        const th = Math.max(1.0, 1.3 * kG), rows = mL.map((v, i) => [+mR[i] || 0, `${+(+v).toFixed(1)}m LOOP (RUN ${mR[i]})`]).sort((a, b) => a[0] - b[0]).map((r) => r[1]);
        const lh2 = th * 1.45, H = lh2 * rows.length, upv = rotv([0, 1], rd), cs2 = [];
        const at = (q) => rows.map((r, i) => add2(q, upv, ((rows.length - 1) / 2 - i) * lh2));
        for (const j of [lh + 0.9 + H / 2, -(1.2 + H / 2), lh + 3 + H / 2, -(3.5 + H / 2), lh + 6.5 + H / 2, -(7 + H / 2), lh + 11 + H / 2, -(11 + H / 2)]) for (const k of [0, 4, -4, 8, -8, 13, -13]) {
          const q = add2(add2(Q0, side, j), dir, k), Qs = at(q); cs2.push({ q, Qs, boxes: Qs.map((qi, i) => TB(qi[0], qi[1], th, rows[i], rd, 1, 2)) }); }
        const c2 = lkPick(`loop:${p.id}`, cs2, () => pick(spots, cs2)); // ((beta 7.21, fast edits) its place kept)
        owning(`loop:${p.id}`, 'loop', p, { at: c0 }, () => c2.Qs.forEach((qi, i) => o.text(lay('PROPOSED LOOP'), qi[0], qi[1], th, rows[i], { rot: rd, ha: 1, va: 2 }))); spots.add(c2.boxes, 'loop'); nLoop++;
        return;
      }
      const c = lkPick(`loop:${p.id}`, cs, () => pick(spots, cs)); // ((beta 7.21, fast edits) its place kept)
      owning(`loop:${p.id}`, 'loop', p, { at: c0 }, () => o.text(lay('PROPOSED LOOP'), c.q[0], c.q[1], 2.8125, txt, { rot: rd, ha: 1, va: 2 })); spots.add(c.boxes, 'loop'); nLoop++; // ((beta 7.11, Drawing tools) at: the loop's middle, what its text names)
    };
    for (const p of polesOnly) {
      if (p.onPole) continue;
      const t = downAt(p), rd = readable(deg(t)), napHl = inl.has(p) ? inl.get(p).hl : 0;
      if (p.mloop && !p.cloOff) loopAt(p, t, rd, napHl); // (2.44.12: a crowded closure's after it, below)
      if ((p.closure || p.closureId) && p.cloOff) cloLate.push(p); // 2.44.12: a crowded closure: after the pole labels, below
      else if ((p.closure || p.closureId) && !(inl.get(p) || {}).radial) { // (v2.42.24: one on the cable is drawn with the blocks)
        const Q = nb.get(p) || [], up = Q.length ? Q.slice().sort((x, y) => hd(x) - hd(y))[0] : null, back = up ? unit(p.A, up.A) : [-t[0], -t[1]], base = napHl ? add2(p.A, back, napHl + 5.5) : p.A; // up its span, toward the homing
        const ow = [-p.td[0], -p.td[1]], cid = p.closureId || 'CLOSURE', tw = Math.max(8, cid.length) * IDS.h * CHW, Rq = cloR(p.A); // (2.44.12: its size, its texts as large as the IDs)
        const cands = []; for (const off of [9.5, 14, 19]) for (const k of [0, -6, 6, -12, 12, -18, 18, -24]) for (const side of [1, -1]) { const q = add2(base, back, Math.max(-6, Math.min(6, k))), tq = add2(add2(q, ow, side * off), back, k - Math.max(-6, Math.min(6, k))), lx = tq[0] - tw / 2; // the symbol near its pole, the texts beside it where they cover nothing
          cands.push({ q, lx, ty: tq[1], boxes: [textBox(lx - 1.5, tq[1] + IDS.h * 0.6, IDS.h, 'PROPOSED  ', 0, 0, 2), textBox(lx - 1.5, tq[1] - IDS.h * 0.85, IDS.h, cid + '  ', 0, 0, 2), Spots.box(q[0], q[1], 2 * Rq, 2 * Rq * 0.45, rd)] }); } // (a little room round the texts)
        if (TIDY) { // beta 4.8: Tidy: 0.7 W at most, its texts a level label beside it (end of step 8)
          const fC = fitW(1.9 * 4.35, base) / kAt(base[0], base[1]), cT = cands.map((x) => ({ ...x, boxes: [Spots.box(x.q[0], x.q[1], 9 * fC, 4 * fC, rd)] })), c2 = lkPick(`clo:${p.id}`, cT, () => pick(spots, cT)), sb = spots.add(c2.boxes[0]), v0 = p.closureOld ? 'EXISTING' : 'PROPOSED'; // ((beta 7.21, fast edits) its place kept)
          if (!p.closureOld || BUB(p)) { owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(lay('P-JOINT'), 'P-Joint', c2.q[0], c2.q[1], { scale: 4.35 * fC, rot: rd, attrs: { JT_ID: '', JOINT: '' } })); cloLbl.push({ at: c2.q, R: 4.35 * fC * 0.9, cid, p, ...(p.closureOld ? { old: true } : {}) }); continue; } // ((beta 7.11, Drawing tools) an existing one with a bubble callout: as a proposed one, its own texts left off) // (beta 6.7: its red label and arrow after everything else)
          tidySym.push({ kind: 'clo', at: c2.q, r: 4.35 * fC, box: sb, ov: p.td, lines: [v0, cid], layer: lay('P-JOINT'), style: 'arial', color: null, pole: p, own: [`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }],
            write: (P) => o.insert(lay('P-JOINT'), 'P-Joint', c2.q[0], c2.q[1], { scale: 4.35 * fC, rot: rd, attrs: { JT_ID: { v: v0, x: P[0].x, y: P[0].y, h: P[0].h, ha: P[0].ha, va: 3 }, JOINT: { v: cid, x: P[1].x, y: P[1].y, h: P[1].h, ha: P[1].ha, va: 3 } } }) });
          continue;
        }
        if (!p.closureOld || BUB(p)) { const cB = cands.map((x) => ({ ...x, boxes: x.boxes.slice(2) })), c = lkPick(`clo:${p.id}`, cB, () => pick(spots, cB)); /* ((beta 7.21, fast edits) its place kept) */ owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(lay('P-JOINT'), 'P-Joint', c.q[0], c.q[1], { scale: Rq, rot: rd, attrs: { JT_ID: '', JOINT: '' } })); spots.add(c.boxes); cloLbl.push({ at: c.q, R: Rq * 0.9, cid, p, ...(p.closureOld ? { old: true } : {}) }); continue; } // ((beta 7.11, Drawing tools) as above) // (beta 6.7: its red label and arrow after everything else)
        const c = lkPick(`clo:${p.id}`, cands, () => pick(spots, cands)); // ((beta 7.21, fast edits) its place kept)
        const jt = { JT_ID: { v: p.closureOld ? 'EXISTING' : 'PROPOSED', x: c.lx, y: c.ty + IDS.h * 0.6, h: IDS.h, ha: 0, va: 2 }, JOINT: { v: cid, x: c.lx, y: c.ty - IDS.h * 0.85, h: IDS.h, ha: 0, va: 2 } }; // v2.41: an existing hybrid closure says so
        owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(lay('P-JOINT'), 'P-Joint', c.q[0], c.q[1], { scale: Rq, rot: rd, attrs: jt })); retag(`clo:${p.id}`, `clolbl:${p.id}`, 'closurelabel', p, visAtt); spots.add(c.boxes); // ((beta 7.11, Drawing tools) its texts its label)
      }
    }
    let nCloInl = 0;
    for (const it of inl.values()) { // v2.42.24: each closure on the cable: its pentagon at its pole (v2.42.25: its texts after the loops and guys, so they cover none); PROPOSED and its ID (an existing one: its ID) where they cover nothing, smaller as needed
      if (it.kind !== 'clo') continue;
      if (it.old && BUB(it.p)) { const at = it.at, R = it.hh, pts5 = [...Array(5)].map((_, i) => { const a = (90 + i * 72) * Math.PI / 180; return [at[0] + R * Math.cos(a), at[1] + R * Math.sin(a)]; }); // ((beta 7.11, Drawing tools) an existing one with a bubble callout: its blue pentagon, the callout with the others)
        owning(`clo:${it.p.id}`, 'closure', it.p, { status: { now: 'existing', field: 'closureOld' } }, () => o.lwpoly(it.layer, pts5, { closed: true, color: 5, lwt: 35 })); cloLbl.push({ at, R, cid: it.cid, p: it.p, old: true }); nInline++; nCloInl++; continue; }
      if (!it.old) { owning(`clo:${it.p.id}`, 'closure', it.p, { status: { now: it.old ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(it.layer, 'P-Joint', it.at[0], it.at[1], { scale: it.sc, attrs: { JT_ID: '', JOINT: '' } })); cloLbl.push({ at: it.at, R: it.hh, cid: it.cid, p: it.p }); nInline++; nCloInl++; continue; } // (beta 6.7: a proposed one: its red label and arrow after everything else)
      if (TIDY) { // beta 4.8: Tidy: PROPOSED and its ID a level label beside it, placed with the pole labels (end of step 8), and the pentagon then
        const at = it.at, R = it.hh;
        tidySym.push({ kind: 'clo', at, r: R, box: it.sbox, ov: it.p.td || [0, 1], lines: it.old ? [it.cid] : ['PROPOSED', it.cid], layer: it.layer, style: 'arial', color: it.old ? 5 : null, pole: it.p, own: [`clo:${it.p.id}`, 'closure', it.p, { status: { now: it.old ? 'existing' : 'proposed', field: 'closureOld' } }], write: (P) => {
          if (it.old) { const pts = [...Array(5)].map((_, i) => { const a = (90 + i * 72) * Math.PI / 180; return [at[0] + R * Math.cos(a), at[1] + R * Math.sin(a)]; });
            o.lwpoly(it.layer, pts, { closed: true, color: 5, lwt: 35 }); o.text(it.layer, P[0].x, P[0].y, P[0].h, it.cid, { ha: P[0].ha, va: 3, style: 'arial', color: 5 }); }
          else o.insert(it.layer, 'P-Joint', at[0], at[1], { scale: it.sc, attrs: { JT_ID: { v: 'PROPOSED', x: P[0].x, y: P[0].y, h: P[0].h, ha: P[0].ha, va: 3 }, JOINT: { v: it.cid, x: P[1].x, y: P[1].y, h: P[1].h, ha: P[1].ha, va: 3 } } });
        } });
        nInline++; nCloInl++; continue;
      }
      const at = it.at, R = it.hh, lines = it.old ? [it.cid] : ['PROPOSED', it.cid]; let best = null;
      const kCT = `clotx:${it.p.id}`, LCT = lkGet(kCT, at); // ((beta 7.21, fast edits) its texts' place kept, with its closure)
      if (LCT && Array.isArray(LCT.v.ys) && LCT.v.ys.length === lines.length) { const lx = LCT.v.lx + LCT.d[0], ys = LCT.v.ys.map((y) => y + LCT.d[1]), th = LCT.v.th; best = { lx, ys, th, boxes: lines.map((s, i) => textBox(lx, ys[i], th, s, 0, 0, 2)), n: LCT.v.n }; }
      else for (const th of [IDS.h, IDS.h * 0.85, IDS.h * 0.7, IDS.h * 0.6]) { const w = Math.max(...lines.map((s) => arialW(s, th, false))); // (2.44.12: as large as the other IDs)
        for (const off of [0.5, 1.6, 3.2]) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const lx = dx > 0 ? at[0] + R + th * off : dx < 0 ? at[0] - R - th * off - w : at[0] - w / 2, yc = at[1] + dy * (R + th * (lines.length === 2 ? 1.5 : 0.9) + (dx ? 0 : th * off * 0.5));
          const ys = lines.length === 2 ? [yc + th * 0.65, yc - th * 0.65] : [yc], boxes = lines.map((s, i) => textBox(lx, ys[i], th, s, 0, 0, 2)), n = boxes.reduce((t2, b) => t2 + spots.hitsW(b, W_LBL0), 0) + (cellHolds(boxes[0], at[0], at[1]) ? 0 : 5);
          if (!best || n < best.n) best = { lx, ys, th, boxes, n }; if (n < 0.45) break; }
        if (best.n < 0.45) break; }
      lkPut(kCT, { an: at, lx: best.lx, ys: best.ys, th: best.th, n: best.n });
      if (it.old) { const pts = [...Array(5)].map((_, i) => { const a = (90 + i * 72) * Math.PI / 180; return [at[0] + R * Math.cos(a), at[1] + R * Math.sin(a)]; });
        owning(`clo:${it.p.id}`, 'closure', it.p, { status: { now: it.old ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.lwpoly(it.layer, pts, { closed: true, color: 5, lwt: 35 })); owning(`clolbl:${it.p.id}`, 'closurelabel', it.p, null, () => o.text(it.layer, best.lx, best.ys[0], best.th, it.cid, { ha: 0, va: 2, style: 'arial', color: 5 })); }
      else { owning(`clo:${it.p.id}`, 'closure', it.p, { status: { now: it.old ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(it.layer, 'P-Joint', at[0], at[1], { scale: it.sc, attrs: { JT_ID: { v: 'PROPOSED', x: best.lx, y: best.ys[0], h: best.th, ha: 0, va: 2 }, JOINT: { v: it.cid, x: best.lx, y: best.ys[1], h: best.th, ha: 0, va: 2 } } })); retag(`clo:${it.p.id}`, `clolbl:${it.p.id}`, 'closurelabel', it.p, visAtt); }
      spots.add(best.boxes, 'label'); nInline++; nCloInl++;
    }
    // 8. the pole labels (the template's attributes: proposed pole / height / clamp, material / pole tag), the coordinates and
    //    the pole number in its circle, outward from the road; turned a little where a neighbour's label is in the way
    const poleOrder = []; const seen = new Set();
    const startOf = (ch) => { const a = byId.get(ch.ids[0]), b = byId.get(ch.ids[ch.ids.length - 1]); return (b && b.el !== 'Pole' && !(a && a.el !== 'Pole')) ? ch.ids.slice().reverse() : ch.ids; };
    chains.slice().sort((x, y) => (y.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0) - (x.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0))
      .forEach((ch) => startOf(ch).forEach((id) => { const p = byId.get(id); if (p && p.el === 'Pole' && !seen.has(p)) { seen.add(p); poleOrder.push(p); } }));
    pts.forEach((p) => { if (p.el === 'Pole' && !p.onPole && !seen.has(p)) { seen.add(p); poleOrder.push(p); } });
    // v2.41.1: each pole's frame: fw along the route (away from the homing), on straight out from the cable on the pole's side (away
    //          from the road); the labels, photos and numbers take the same place in it at every pole where there is room
    { const linked = (a, b) => !!a && !!b && (nb.get(a) || []).includes(b);
      poleOrder.forEach((p, i) => {
        const a = poleOrder[i - 1], b = poleOrder[i + 1], okA = linked(p, a), okB = linked(p, b);
        let t = okA && okB ? unit(a.dp, b.dp) : okB ? unit(p.dp, b.dp) : okA ? unit(a.dp, p.dp) : tangent(p);
        if (!(Math.hypot(t[0], t[1]) > 0.5)) t = [1, 0];
        let n = [-t[1], t[0]]; if (p.td && n[0] * p.td[0] + n[1] * p.td[1] > 0) n = [-n[0], -n[1]];
        p.fw = t; p.on = n;
      }); }
    /** v2.42.21: a pole's clamp types (and its 12C hardware) as a tag, or a callout with a leader line, beside it where it covers
        nothing (auto: across the cable from its label first, then along the cable), on its own layer, in the style's colour and height. */
    let clLay = null;
    // beta 4.7: Export the plan › Labels: Tidy (job.labels 'tidy'). The Standard labels are worked out as before and their places kept
    // (so the photos, numbers, span lengths, cable labels, IDs and street names go exactly where Standard puts them), but not written;
    // once everything else is placed, those places are given back and each pole gets one level label instead (see the end of step 12)
    const tidy = job.labels === 'tidy', tidyStd = [], tidyTodo = [], PIDF = ['stack', 'line'].includes((job.poleStyle || {}).idForm) ? job.poleStyle.idForm : 'auto'; // (beta 6.2: the pole's ID in the Tidy block)
    const clTag = (p, L) => {
      const CS = job.clampStyle || {}; if (!clLay) { addLayer(d, S, 'G-ESAA POLE CLAMP', 4); clLay = 'G-ESAA POLE CLAMP'; }
      const h = Math.max(1, (+CS.h || 2) * (p.k || 1)), lh = h * 1.4, w = Math.max(...L.map((t) => arialW(t, h, false))) + h * 0.8, ht = L.length * lh + h * 0.3, far = CS.place === 'callout' ? 6 : 1.2;
      const ov = p.ov || p.on || [0, 1], fw = p.fw || [1, 0], POS = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
      const dirs = POS[CS.pos] ? [POS[CS.pos]] : [[-ov[0], -ov[1]], fw, [-fw[0], -fw[1]], rotv([-ov[0], -ov[1]], 40), rotv([-ov[0], -ov[1]], -40), rotv(ov, 50), rotv(ov, -50)];
      const cs = [], LCm = lkGet(`clamp:${p.id}`, p.dp); // ((beta 7.21, fast edits) its place kept, with its pole (where, which way out); its neighbours moved: where it is)
      if (!(LCm && Array.isArray(LCm.v.A))) dirs.forEach((u0, i) => { const n = Math.hypot(u0[0], u0[1]) || 1, u = [u0[0] / n, u0[1] / n], ext = Math.abs(u[0]) * w / 2 + Math.abs(u[1]) * ht / 2;
        [0, 1.6, 3.2].forEach((more, j) => { const dd = p.rp + far + ext + more * h, A = add2(p.dp, u, dd); cs.push({ A, u, ext, boxes: [Spots.box(A[0], A[1], w, ht, 0)], cost: i * 3 + j }); }); });
      const c = LCm && Array.isArray(LCm.v.A) ? (() => { const A = lkSh(LCm.v.A, LCm.d); return { A, u: LCm.v.u, ext: LCm.v.ext, boxes: [Spots.box(A[0], A[1], w, ht, 0)], ...(LCm.v.n != null ? { n: LCm.v.n } : {}) }; })() : pickC(spots, cs, POLELBL_W);
      lkPut(`clamp:${p.id}`, { an: p.dp, A: c.A, u: c.u, ext: c.ext, ...(c.n != null ? { n: c.n } : {}) }); spots.add(c.boxes, 'clamp:' + (p.poleId || ''));
      if (tidy) { tidyStd.push(...c.boxes); return; } // (beta 4.7: Tidy: the clamp types are the label's second line)
      const col = +CS.color ? +CS.color : null, [x, y] = c.A;
      owning(`clamp:${p.id}`, 'clamp', p, { at: c.A }, () => { // ((beta 7.12, Drawing edit) a pole's clamp tag an element: clamp:<pid>, its callout line to the pole its lead)
        L.forEach((t, i) => o.text(clLay, x, y + ((L.length - 1) / 2 - i) * lh, h, t, { ha: 1, va: 2, style: 'arial', color: col }));
        if (CS.box !== false) o.lwpoly(clLay, [[x - w / 2, y - ht / 2], [x + w / 2, y - ht / 2], [x + w / 2, y + ht / 2], [x - w / 2, y + ht / 2]], { closed: true, color: col });
        if (CS.place === 'callout') LEAD.add(o.lwpoly(clLay, [add2(p.dp, c.u, p.rp + 0.3), add2(c.A, c.u, -c.ext)], { color: col })); });
    };
    for (const p of poleOrder) {
      const K = stackOf(p), { PST, H, HL, size, CS, clIn, clT, stackCl, stackSz, bare, tag, lines, shown, lat, lon, ll, isOwn, T } = K; // (Drawing labels: its lines and measures, stackOf)
      const pinL = tidy ? null : pinAt.get(`lbl:${p.id}`); // (beta 7.10, Drawing labels) placed by hand: where it was put, its place taken before the labels (above); Tidy: its block, below
      const cands = [];
      // v2.41: also a little further out before covering anything; a road edge line counts least, the cable more, a label most.
      // v2.41.1: every label in the same direction (straight out from the cable, at right angles to it) where there is room: moved a
      //          little sideways or further out before it is turned (the commonest thing in the way, a side guy, points straight out too)
      /* (beta 7.21, fast edits) its place kept, with its pole: where its stack starts (base), its angle and the end its lines line up at, the way out it took
         (ov) and which of the places tried (i: LBL_VAR's); a pole moved: its stack with it, its neighbours' where they are. Placed by hand, the place kept
         still says where what goes round it goes (its photo, its clamps) */
      const LL0 = lkGet(`lbl:${p.id}`, p.dp), lkL = !!(LL0 && Array.isArray(LL0.v.base) && LBL_VAR[LL0.v.i]);
      if (!pinL && !lkL) for (const v of LBL_VAR) {
        const ov = rotv(p.on, v.a), dg = deg(ov), rr = readable(dg), flip = Math.abs(((dg - rr) % 360 + 360) % 360 - 180) < 1, ha = flip ? 2 : 0;
        const base = add2(add2(p.dp, ov, p.rp + 1.2 + v.ex), p.fw, v.sh), { boxes, place, llAt } = stackGeo(K, rr, ha, base);
        cands.push({ boxes, place, rr, ha, llAt, ov, flip, cost: v.cost, v, base, i: cands.length });
      }
      // beta 3.4: inside the pole's own GEO sheet first (the sheet's viewport cuts off anything past the grid line)
      const cAuto = lkL ? (() => { const V = LL0.v, base = lkSh(V.base, LL0.d), v = LBL_VAR[V.i], { boxes, place, llAt } = stackGeo(K, V.rr, V.ha, base); return { boxes, place, rr: V.rr, ha: V.ha, llAt, ov: V.ov, flip: V.flip, cost: v.cost, v, base, i: V.i, ...(V.n != null ? { n: V.n } : {}) }; })()
        : pinL ? null : (() => { const inC = cands.filter((x) => x.boxes.every((b) => cellHolds(b, p.E, p.N))), cIn = inC.length ? pickC(spots, inC, POLELBL_W) : null;
          const cAny = cIn && !cIn.n ? cIn : pickC(spots, cands, POLELBL_W); return cIn && (cIn.n || 0) <= (cAny.n || 0) ? cIn : cAny; })();
      if (cAuto) lkPut(`lbl:${p.id}`, { an: p.dp, base: cAuto.base, rr: cAuto.rr, ha: cAuto.ha, flip: cAuto.flip, ov: cAuto.ov, i: cAuto.i, ...(cAuto.n != null ? { n: cAuto.n } : {}) });
      const c = pinL ? { ...pinL.G, cost: 0, v: { a: 0, ex: 0, sh: 0, cost: 0 } } : cAuto, cx = pinL && lkL ? cAuto : c; // (cx: where what goes round it takes it to be)
      if (!pinL) spots.add(c.boxes, 'label:' + p.poleId); p.lblVar = cx.v; if (tidy) tidyStd.push(...c.boxes); // (beta 4.7: Tidy: its place kept until the end) ((beta 7.10, Drawing labels) placed by hand: its boxes taken already)
      // beta 3.4: how far out from the pole the label (ID, details and coordinates) reaches, and its middle along the cable: the photo
      //           goes past it (pole, then its ID and details, then the photo), never beside the pole itself
      { const ov = cx.ov, fw = p.fw || [1, 0], pr = (b, d) => (b.cx - p.dp[0]) * d[0] + (b.cy - p.dp[1]) * d[1], ext = (b, d) => b.hw * Math.abs(b.ux * d[0] + b.uy * d[1]) + b.hh * Math.abs(b.vx * d[0] + b.vy * d[1]);
        p.lblFar = Math.max(...cx.boxes.map((b) => pr(b, ov) + ext(b, ov)));
        const f0 = Math.min(...cx.boxes.map((b) => pr(b, fw) - ext(b, fw))), f1 = Math.max(...cx.boxes.map((b) => pr(b, fw) + ext(b, fw))); p.lblMid = (f0 + f1) / 2; p.lblDir = ov; }
      p.lblS = cx.v.a === 0 ? [cx.v.sh - T / 2 - 0.8, cx.v.sh + T / 2 + 0.8] : null; // v2.41.1: where the label is along the cable (its photo goes beside it)
      if (pinL && !lkL) { p.lblDir = null; p.lblS = null; } // ((beta 7.10, Drawing labels) placed by hand: its photo by its pole, not past a label that may be anywhere)
      // the block keeps the values in its attributes (hidden); the labels are plain texts in one direction (the pole blocks
      // of the template are dynamic blocks, and AutoCAD would put some of their attributes back where the block wants them)
      const attrs = {}; lines.forEach(([t, v]) => { if (t) attrs[t] = { v, x: p.dp[0], y: p.dp[1], rot: c.rr, h: H, ha: 0, va: 0, hidden: true }; });
      if (attrs.POLE_CLAMP) attrs.POLE_CLAMP.v = clT; if (attrs.B) attrs.B.v = size; // (v2.42.21: the block keeps the values wherever they are shown)
      /* beta 6.7 (the owner: "For existing Globe pole or bayantel pole, can you let the drawing block to plan a circle + fill blue? so that we
         can easily distinguish it with other telco poles"): an existing Globe (GT) or Bayantel (BT) pole: a circle filled blue, the size of
         the telecom pole's model, its values kept in its (hidden) attributes; other telco poles keep the template's model */
      owning(`pole:${p.id}`, 'pole', p, null, () => { // ((beta 7.11, Drawing tools) its symbol, an element of its own)
        if (p.sym.post && defineBlock(d, S, POST_BLOCK, POST_SYM.polys, null, POST_SYM.solids)) o.insert(lay(p.sym.layer), POST_BLOCK, p.dp[0], p.dp[1], { scale: 2 * p.rp }); // ((beta 7.22, entrance post) its square
        else if (gtFill(p) && fillBlocks(d, S, [{ name: GT_DISC, icon: GT_DISC_ICON }]) >= 0 && S.blocks.has(GT_DISC)) o.insert(lay(p.sym.layer), GT_DISC, p.dp[0], p.dp[1], { scale: 2 * p.rp, attrs });
        else if (p.sym.b) o.insert(lay(p.sym.layer), p.sym.b, p.dp[0], p.dp[1], { scale: p.sym.sc * p.k, center: true, attrs }); else o.circle(lay(p.sym.layer), p.dp[0], p.dp[1], p.rp); });
      const look = p.sym.b && !p.sym.post ? attrLook(S, p.sym.b) : new Map(), kL = o.model.length; // ((beta 7.10, Drawing labels) kL: its stack's records from here)
      if (!tidy) c.place.forEach(([t, v, q, hq]) => { const lk = look.get(t) || {}, isCl = clIn && v && (t === 'POLE_CLAMP' || t === 'B' || (t === '' && v === stackSz && v !== p.ownerName)), own = isOwn([t, v]), prop = p.sym.r === POLE_SYM.prop.r, sc = prop ? 0 : own ? +PST.ownColor || +PST.idColor || 0 : isCl ? 0 : +PST.idColor || 0; // (beta 4.3: the ID lines and the owner's name in the style's colour; none set, or a proposed pole: the template's)
        o.text(lk.layer && lk.layer !== '0' ? lay(lk.layer) : lay(p.sym.layer), q[0], q[1], hq, v, { rot: c.rr, ha: c.ha, va: 2, style: 'arial', color: isCl && CS.color ? +CS.color : sc ? sc : lk.color != null ? +lk.color : null }); }); // (v2.42.21: the clamp types in the style's colour)
      if (!tidy && !p.noLL) o.mtext(lay('LATLONG'), c.llAt[0], c.llAt[1], HL, ll, { style: '样式 1', att: c.flip ? 6 : 4, dir: [Math.cos(c.rr * Math.PI / 180), Math.sin(c.rr * Math.PI / 180)], color: +PST.llColor || null });
      if (!tidy && pinL && c.lead) o.lwpoly(...ldr(lay(p.sym.layer), c.lead)); // ((beta 7.10, Drawing labels) placed by hand away from its pole: a thin line to it)
      if (!tidy) MV.push({ id: `lbl:${p.id}`, kind: 'details', p, box: frameBox(c.boxes, c.rr), how: pinL ? 'by hand' : 'auto', handles: hsOf(kL), parts: c.boxes, line: pinL && c.lead ? c.lead : null, ed: { rp: p.rp, ha: c.ha, rr: c.rr, lk: `det:${p.sym.layer}`, pad: 0.15 * Math.max(0, ...c.boxes.map((b) => 2 * b.hh / 1.25)) } }); // ((beta 7.22, automatic) pad: how far its lines' end stands in from its box's (textBox: 0.15 of the tallest line), to line them up at the other end) // (beta 7.10, Drawing labels) ((beta 7.21, fast edits) ed: how it is laid, for the preview)
      p.ov = cx.ov; p._rr = cx.rr; // ((beta 7.21, fast edits) cx: its place kept, though placed by hand)
      if (tidy) { // beta 4.7: Tidy: one level label: line 1 tag · type; under it, smaller (one size for all), the attachments, the owner and the lat/long, each in the Standard label's colour and on its layer
        const prop = p.sym.r === POLE_SYM.prop.r, tel = p.sym.b === 'existing telecom pole', [kId, kTy, kCl] = prop ? ['GT-POLE', 'PHEIGHT', 'POLE_CLAMP'] : tel ? ['GT-001', 'OC', ''] : ['NPT', 'CC', 'B'];
        const id = p.sym.post ? postWords(p).w : prop ? p.label1 || 'PROP.POLE' : tel ? bare(p.poleId || '') : tag, /* ((beta 7.22, entrance post) its words) */ ty = p.sym.post ? postWords(p).id : prop ? p.height || '' : p.mat || '', l2 = String((clIn ? (prop ? stackCl : stackSz) : [clT, p.hw].filter(Boolean).join(' ')) || '').trim();
        const lkOf = (k) => look.get(k) || {}, colOf = (k, isCl) => { const lk = lkOf(k), sc = prop || isCl ? 0 : +PST.idColor || 0; return isCl && CS.color ? +CS.color : sc ? sc : lk.color != null ? +lk.color : null; };
        const layOf = (k) => { const lk = lkOf(k); return lk.layer && lk.layer !== '0' ? lay(lk.layer) : lay(p.sym.layer); }, layT = layOf(kId), c0 = colOf(kId, false), cT = colOf(kTy, false);
        const run = (s, cl) => (cl === c0 ? mtextEsc(s) : `{\\C${cl == null ? 256 : cl >= TC0 ? aciOf(cl - TC0) : cl};${mtextEsc(s)}}`); // (a part in another colour than the label's; beta 6.0: a colour of the user's own: its nearest AutoCAD colour there)
        const l1 = [id, ty].filter((v) => String(v || '').trim()).join(' · ') || 'NPT', sm = [], ownL = shown.find(isOwn), lkO = lkOf('');
        if (l2) sm.push({ s: l2, layer: clIn ? layOf(kCl) : null, color: clIn ? colOf(kCl, true) : +CS.color || null, wrap: true }); // (clamps as a tag or a callout: on their own layer, as Standard's tag: clLay, made by clTag below)
        if (ownL) sm.push({ s: ownL[1], layer: layOf(''), color: +PST.ownColor || +PST.idColor || (lkO.color != null ? +lkO.color : null) });
        const ll2 = job.tidyLL !== 1 && !K.one; // beta 4.8: the latitude above the longitude (a narrower label; job.tidyLL 1: on one line, for tests; (beta 7.23, fixes) or the user's Lat, Long)
        if (!p.noLL) sm.push({ s: `${lat}, ${lon}`, ll: ll2 ? [lat, lon] : null, mt: ll2 ? `${p.lat.toFixed(6)}%%D\\P${p.lon.toFixed(6)}%%D` : `${p.lat.toFixed(6)}%%D, ${p.lon.toFixed(6)}%%D`, layer: lay('LATLONG'), color: +PST.llColor || null });
        /* beta 6.2 (the owner: "CC-123456 instead? Or CC over 123456 as in previous versions … the later as default and CC-123456 if needs room"):
           the pole's ID stacked as Standard draws it (its type over its number, CC over 123456; a proposed pole: PROP.POLE over its height) or on
           one line (CC-123456; a proposed pole: PROP.POLE · 9.14m, as before); Drawing style › Pole details › Pole ID (Tidy): Auto (stacked,
           one line where a stacked block finds no room), stacked, or one line. The block is measured in the form it is drawn (see prep). */
        const pf = prop || !!p.sym.post, sId = String(id || '').trim(), sTy = String(ty || '').trim(), both = !!(sId && sTy), one = pf ? `${sId} · ${sTy}` : `${sTy}-${sId}`; // ((beta 7.22, entrance post) its words first, as a proposed pole's)
        const forms = both ? { stack: { lines: pf ? [sId, sTy] : [sTy, sId], text: pf ? `${mtextEsc(sId)}\\P${run(sTy, cT)}` : `${run(sTy, cT)}\\P${mtextEsc(sId)}` }, line: { lines: [one], text: pf ? mtextEsc(sId) + run(` · ${sTy}`, cT) : run(`${sTy}-`, cT) + mtextEsc(sId) } } : null;
        tidyTodo.push({ p, h: TS.l1, hs: TS.sm, l1: both ? one : l1, sm, layer: layT, color: c0, text: id && ty ? mtextEsc(id) + run(` · ${ty}`, cT) : mtextEsc(l1), forms, form: forms ? (PIDF === 'line' ? 'line' : 'stack') : null, pf: !!forms && PIDF === 'auto' }); // (beta 4.8: the sizes of TS)
        { const it = pinAt.get(`lbl:${p.id}`); if (it) Object.assign(tidyTodo[tidyTodo.length - 1], { pin: it.q, pinIt: it, pf: false }); } // ((beta 7.10, Drawing labels) its block placed by hand: there, in the form it is drawn in first)
      }
      if (!clIn && (clT || p.hw)) clTag(p, [clT, p.hw].filter(Boolean)); // v2.42.21
    }
    if (job.crowd) placeIds(); // beta 3.8: Crowded places Auto: the IDs after the pole labels
    // 2.44.12: each crowded closure (see cloCrowd), after the pole labels: on its cable a little away from its pole where it covers
    //           nothing, else beside the pole with a line to it; its loop on the way to it
    for (const p of cloLate) {
      const t = downAt(p), rd = readable(deg(t));
      const Rc = p.cloOff.R, cid = p.closureId || 'CLOSURE', lines = p.closureOld ? [cid] : ['PROPOSED', cid], W_CLO = (tg) => (tg === 'cable' ? 0.05 : tg === 'road' ? 0.2 : 1), W_ON = (tg) => (tg === 'cable' || tg === 'road' ? 0 : 1); // (on its cable, in the street: its edge lines do not count)
      const lb0 = blockBox(S, 'loopp', 0), lwq = p.mloop && lb0 ? (lb0[2] - lb0[0]) * 2.470465709436871 * 0.4 : 0, lhq = p.mloop && lb0 ? (lb0[3] - lb0[1]) * 2.470465709436871 * 0.4 : 0; // (its loop, between the pole and it: room for it at 0.4 of its size at least)
      const clash = (A, B) => A.some((x) => B.some((y) => Spots.hit(x, y))); // (its texts not over its own line or its loop's room)
      const loopRoom = (a, e) => { if (!lwq) return []; const L = dist2(a, e); if (L < lwq + 0.4) return null; const m = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2]; return [Spots.box(m[0], m[1], L, 2 * lhq * 0.84 + 0.4, deg(unit(a, e)))]; };
      const sym = (c) => Spots.box(c[0], c[1], 2 * Rc + 0.6, 2 * Rc + 0.6, 0), txtAt = (c, th) => { if (TIDY) return [{ lx: c[0], ys: [c[1], c[1]], th, tb: [] }]; /* (Tidy: its texts a level label, placed with the pole labels below) */ const w = Math.max(...lines.map((x) => arialW(x, th, false))), out = [];
        for (const [dx, dy] of [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1]]) { const lx = dx > 0 ? c[0] + Rc + 0.6 : dx < 0 ? c[0] - Rc - 0.6 - w : c[0] - w / 2, yc = c[1] + dy * (dx ? Rc * 0.6 : Rc + th * (lines.length === 2 ? 1.5 : 0.9)), ys = lines.length === 2 ? [yc + th * 0.65, yc - th * 0.65] : [yc];
          out.push({ lx, ys, th, tb: lines.map((x, i) => textBoxA(lx, ys[i], th, x, 0, 0, 2)) }); } return out; };
      let best = null;
      const kCL = `clo:${p.id}`, LCL = lkGet(kCL, p.dp); // ((beta 7.21, fast edits) its place kept, with its pole: where it went, its line and its texts)
      if (LCL && Array.isArray(LCL.v.c) && Array.isArray(LCL.v.ys)) { const dd = LCL.d, c = lkSh(LCL.v.c, dd), lx = LCL.v.lx + dd[0], ys = LCL.v.ys.map((y) => y + dd[1]), th = LCL.v.th, tb = TIDY ? [] : lines.map((x, i) => textBoxA(lx, ys[i], th, x, 0, 0, 2));
        best = { c, ...(LCL.v.lead ? { lead: LCL.v.lead.map((q) => lkSh(q, dd)) } : {}), lx, ys, th, tb, keep: [sym(c), ...tb], n: LCL.v.n }; }
      else for (const th of TIDY ? [0] : [IDS.h, IDS.h * 0.85, IDS.h * 0.7]) {
        const cands = [];
        for (const q of (nb.get(p) || []).filter((x) => x.A)) { const u = unit(p.A, q.A), L = dist2(p.A, q.A), ug = ugOf(p).includes(q); // on its cable: along each of its spans, past its pole, before the next point
          for (let sv = Rc + rOfPt(p) + (isRiser(p) && ug ? 2 * riserR + 0.6 : 0) + 1.0 + lwq; sv <= L - Rc - rOfPt(q) - 1.0; sv += 1.0) { const c = add2(p.A, u, sv), lr = loopRoom(pastPole(p, u), add2(c, u, -(Rc + 0.4))); if (!lr) continue; for (const tp of txtAt(c, th)) if (!clash(tp.tb, lr)) cands.push({ c, ...tp, boxes: [sym(c)], room: lr, keep: [sym(c), ...tp.tb], cost: sv + (ug ? 4 : 0) }); } }
        for (const dd of p.mloop ? [8, 11, 15, 20] : [5, 8, 12, 17]) for (let k = 0; k < 16; k++) { /* (its loop drawn after it: room left for it at the pole) */ const v = rotv([1, 0], k * 22.5), c = add2(p.A, v, Rc + dd), e = add2(c, v, -Rc), a = pastPole(p, v), lb = Spots.box((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, Math.max(0.1, dist2(a, e)), 0.5, deg(v)), lr = loopRoom(a, e) || []; // beside it, a line to it (where its loop has no room: last)
          for (const tp of txtAt(c, th)) if (!clash(tp.tb, [lb, ...lr])) cands.push({ c, lead: [a, e], ...tp, boxes: [sym(c), lb], room: lr, keep: [sym(c), ...tp.tb], cost: 100 + dd * 3 + (lwq && !lr.length ? 500 : 0) }); }
        cands.sort((x, y) => x.cost - y.cost);
        let c = null; for (const x of cands) { const n = x.boxes.reduce((t2, b) => t2 + spots.hitsW(b, x.lead ? W_CLO : W_ON), 0) + x.tb.reduce((t2, b) => t2 + spots.hitsW(b, W_CLO), 0) + x.room.reduce((t2, b) => t2 + spots.hitsW(b, W_ON), 0); /* (its loop's room: over a road's edge line or the cable is fine) */ if (n < 0.5) { c = { ...x, n: 0 }; break; } if (!c || n < c.n) c = { ...x, n }; } // (the first that covers nothing: a road's edge line or a cable under it counts little)
        if (c && (!best || c.n < best.n)) best = c; if (best && !best.n) break;
      }
      if (best) lkPut(kCL, { an: p.dp, c: best.c, lead: best.lead || null, lx: best.lx, ys: best.ys, th: best.th, n: best.n });
      if (best && (!p.closureOld || BUB(p))) { // beta 6.7: a proposed one: its pentagon (and its line to the pole) here, its red label and arrow after everything else ((beta 7.11, Drawing tools) an existing one with a bubble callout too: its blue pentagon)
        const at = best.c; owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => (p.closureOld ? o.lwpoly(lay('P-JOINT'), [...Array(5)].map((_, i) => { const a5 = (90 + i * 72) * Math.PI / 180; return [at[0] + Rc * Math.cos(a5), at[1] + Rc * Math.sin(a5)]; }), { closed: true, color: 5, lwt: 35 }) : o.insert(lay('P-JOINT'), 'P-Joint', at[0], at[1], { scale: Rc, attrs: { JT_ID: '', JOINT: '' } }))); spots.add(sym(at)); cloLbl.push({ at, R: Rc * 0.9, cid, p, ...(p.closureOld ? { old: true } : {}) });
        if (best.lead) { LEAD.add(owning(`clo:${p.id}`, 'closure', p, null, () => o.lwpoly(...ldr(lay('P-JOINT'), best.lead)))); spots.line(best.lead, 0.5); } nCloOff++;
        { const u = unit(p.A, at), a = pastPole(p, u), e = add2(at, u, -(Rc + 0.4)); if (dist2(p.A, e) > dist2(p.A, a)) p.cloAt = [a, e]; }
      } else if (best) {
        const at = best.c;
        if (TIDY) { const sb = spots.add(sym(at)); tidySym.push({ kind: 'clo', at, r: Rc, box: sb, ov: unit(p.A, at), lines, layer: lay('P-JOINT'), style: 'arial', color: p.closureOld ? 5 : null, pole: p, own: [`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }], write: (P) => { // (Tidy: its texts a level label beside it)
          if (p.closureOld) { const P5 = [...Array(5)].map((_, i) => { const a5 = (90 + i * 72) * Math.PI / 180; return [at[0] + Rc * Math.cos(a5), at[1] + Rc * Math.sin(a5)]; }); o.lwpoly(lay('P-JOINT'), P5, { closed: true, color: 5, lwt: 35 }); o.text(lay('P-JOINT'), P[0].x, P[0].y, P[0].h, cid, { ha: P[0].ha, va: 3, style: 'arial', color: 5 }); }
          else o.insert(lay('P-JOINT'), 'P-Joint', at[0], at[1], { scale: Rc, attrs: { JT_ID: { v: 'PROPOSED', x: P[0].x, y: P[0].y, h: P[0].h, ha: P[0].ha, va: 3 }, JOINT: { v: cid, x: P[1].x, y: P[1].y, h: P[1].h, ha: P[1].ha, va: 3 } } }); } }); }
        else {
          if (p.closureOld) { const P5 = [...Array(5)].map((_, i) => { const a5 = (90 + i * 72) * Math.PI / 180; return [at[0] + Rc * Math.cos(a5), at[1] + Rc * Math.sin(a5)]; }); owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.lwpoly(lay('P-JOINT'), P5, { closed: true, color: 5, lwt: 35 })); owning(`clolbl:${p.id}`, 'closurelabel', p, null, () => o.text(lay('P-JOINT'), best.lx, best.ys[0], best.th, cid, { ha: 0, va: 2, style: 'arial', color: 5 })); }
          else { owning(`clo:${p.id}`, 'closure', p, { status: { now: p.closureOld ? 'existing' : 'proposed', field: 'closureOld' } }, () => o.insert(lay('P-JOINT'), 'P-Joint', at[0], at[1], { scale: Rc, attrs: { JT_ID: { v: 'PROPOSED', x: best.lx, y: best.ys[0], h: best.th, ha: 0, va: 2 }, JOINT: { v: cid, x: best.lx, y: best.ys[1], h: best.th, ha: 0, va: 2 } } })); retag(`clo:${p.id}`, `clolbl:${p.id}`, 'closurelabel', p, visAtt); }
        }
        if (best.lead) { LEAD.add(owning(`clo:${p.id}`, 'closure', p, null, () => o.lwpoly(...ldr(lay('P-JOINT'), best.lead)))); spots.line(best.lead, 0.5); }
        if (!TIDY) spots.add(best.keep, 'label'); nCloOff++; // (the room kept for its loop: free for the loop, below)
        { const u = unit(p.A, at), a = pastPole(p, u), e = add2(at, u, -(Rc + 0.4)); if (dist2(p.A, e) > dist2(p.A, a)) p.cloAt = [a, e]; } // (its loop between the pole and it, see loopAt)
      }
      if (p.mloop) loopAt(p, t, rd, 0);
    }
    /* beta 4.7, 4.8: Labels: Tidy. Each pole gets one level label (its first line TS.l1 high; under it, TS.sm high, its clamps, owner
       and lat/long), and each ID, loop length and closure name a level label beside its symbol (tidySym). beta 4.8: they are placed
       here, before the span lengths, photos, numbers and street names, which then keep off them (4.7: after everything else, which
       stayed where Standard puts it). The Standard labels' places (worked out as before) are given back first. Places round the pole
       or symbol first (the side its Standard label took first), then further out with a thin line to it; never nearer another pole
       (or symbol) than its own; about 1 m clear of every label, street name, cable, symbol, photo and line (0.5 m, then 0.15 m where
       there is no such room), inside its own GEO sheet, clear of road edge lines where it can be. Where no place is free: the one
       nearest its own pole or symbol covering least, its line kept, listed in the report's notes (and the labels round it tried again
       with it first). */
    const TLAYS = new Set(); // ((beta 7.22, automatic) the preview only: the layers of the Tidy blocks' lines to their poles (a sample of each, below))
    const LEAD_OK = (job.gridStyle || {}).leaders === 'allow'; // beta 6.0: Drawing style › Grid › Leader lines: Allowed (else only where there is no other way)
    /* beta 6.4 (the owner: "settings is photo is large but the plan still is small. it does not follow rule"): Tidy draws each pole's photo at
       the size Drawing style › Photos sets, as printed on the A3 sheet at any grid: Small 5 mm, Normal 6.5 mm (about Tidy's size before),
       Large 9 mm, Extra large 13 mm on its long side; your own size in metres at 1:1100 (job.photoStyle.tidyMm from the app, else from
       size). Where it has no free place near its pole at that size: a quarter smaller (listed), else on its own near the pole. */
    /* beta 6.7 (the owner: "the photo small, medium and large is not spaced enough. Also the photo does not have the same size on the plan, we
       want a same size fit all.. if i choose large then large for all ... i tried 300 i think that should be your large"): every photo of a
       plan at exactly the size Drawing style › Photos sets, printed on the A3 sheet: Small 9 mm, Normal 18 mm, Large 36 mm (what an own size
       of 300 gave in beta 6.6), Extra large 48 mm on its long side; your own size in metres at 1:1100 (to 48 mm). Never smaller: where it has
       no room near its pole it goes where there is room, with a thin line to its pole; the pole details and number keep their place. */
    const PHMM = phMmOf(job);
    const NEAR_PH = Math.max(+(job.photoStyle || {}).nearMm > 0 ? Math.min(40, Math.max(8, +job.photoStyle.nearMm)) : 16, PHMM * 0.8 + 6) / ((printK || 0.62) * NU); // (beta 6.7: at least as far as a photo of its size beside the pole details reaches) // (beta 6.0: Drawing style › Photos › near its pole, 8 to 40 mm) // beta 6.0: a pole's photo is near it within 16 mm on the A3 sheet (its centre): 26 m of the drawing at the template's grid, 13 m at 1/2, 8.7 m at 1/3
    const TX = {}, tidyOwn = new Set(), tidyGrp = new Map(), T7 = { labels: 0, leaders: 0, closer: 0, notFree: 0 }; // (beta 6.0: tidyGrp: the records of one Tidy label, its texts, number and photo, which may touch each other)
    const MOVABLE = new Set(['PROPOSED LOOP', 'Proposed NAP ID', 'MISC', 'Distance Data'].filter((n) => S.layers.has(n))); // (loops, IDs, span lengths, cable names; not a street name, a number (it has its circle) or a cable's label (its arrow); only the template's own layers: none of layer 0, where a template without them puts everything)
    /** every text written so far (IDs, closures' attributes, span lengths, cable labels, loops, street names, landmarks, the grid's
        numbers…), its box as wide as AutoCAD draws it in Arial and a little more (the places' estimate is narrower for capitals) */
    const scanTexts = () => {
      const tx = new Spots(), txG = new Spots(), txR = new Spots(), tRecs = [], all = [], gv = (r, c, dv) => { const q = r.find((x, i) => i > 0 && x[0] === c); return q ? q[1] : dv; }; // (txR: the same texts at their real size, no margin: what really overlaps)
      const pinH = pinHs(); // ((beta 7.10, Drawing labels) the texts of the items placed by hand: never slid)
      const mplain = (s) => String(s).replace(/\\P/g, '\n').replace(/\\[A-Za-z][^;\\{}]*;/g, '').replace(/[{}]/g, '').replace(/%%[dD]/g, '°');
      for (const r of o.model) {
        const t = r[0][1]; if ((t !== 'TEXT' && t !== 'ATTRIB' && t !== 'MTEXT') || [KMLAY, VLAY, VMAP].includes(gv(r, 8, ''))) continue;
        const h0 = +gv(r, 40, 0); if (!(h0 > 0) || (t === 'ATTRIB' && (parseInt(gv(r, 70, '0'), 10) & 1))) continue;
        if (t !== 'MTEXT' && !String(gv(r, 1, '')).trim()) continue; // (beta 7.3: an empty text, e.g. a tower's PLA_ID with none, is not drawn: nothing to overlap)
        if (t === 'MTEXT') {
          const L = mplain(r.filter((x, i) => i > 0 && (x[0] === 3 || x[0] === 1)).map((x) => x[1]).join('')).split('\n'), w = Math.max(...L.map((l) => arialW(l, h0))) * 1.12, Hm = h0 + (L.length - 1) * h0 * 5 / 3 * (+gv(r, 44, 1) || 1);
          const at = parseInt(gv(r, 71, '1'), 10) || 1, cl = (at - 1) % 3, rw = Math.floor((at - 1) / 3), a = Math.atan2(+gv(r, 21, 0), +gv(r, 11, 1)), u = [Math.cos(a), Math.sin(a)], du = w * (0.5 - cl * 0.5), dv = Hm * (rw * 0.5 - 0.5);
          (gv(r, 8, '') === lay('GRIDNO.', 'GRIDNO') ? txG : tx).add(Spots.box(+gv(r, 10, 0) + u[0] * du - u[1] * dv, +gv(r, 20, 0) + u[1] * du + u[0] * dv, w + h0 * 0.3, Hm + h0 * 0.3, a * 180 / Math.PI)); // (the sheet's big grid number: covered rather than a label far from its pole)
          if (gv(r, 8, '') !== lay('GRIDNO.', 'GRIDNO')) all.push({ r, b: txR.add(Spots.box(+gv(r, 10, 0) + u[0] * du / 1.12 - u[1] * dv, +gv(r, 20, 0) + u[1] * du / 1.12 + u[0] * dv, w / 1.12, Hm, a * 180 / Math.PI)) });
        } else {
          const w = arialW(gv(r, 1, ''), h0) * 1.12, ha = parseInt(gv(r, 72, '0'), 10) || 0, va = parseInt(gv(r, t === 'ATTRIB' ? 74 : 73, '0'), 10) || 0, a = +gv(r, 50, 0) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)];
          const x0 = ha || va ? +gv(r, 11, 0) : +gv(r, 10, 0), y0 = ha || va ? +gv(r, 21, 0) : +gv(r, 20, 0), du = ha === 1 || ha === 4 ? 0 : ha === 2 ? -w / 2 : w / 2, dv = va === 2 ? 0 : va === 3 ? -h0 * 0.5 : h0 * 0.5;
          const bx = tx.add(Spots.box(x0 + u[0] * du - u[1] * dv, y0 + u[1] * du + u[0] * dv, w + h0 * 0.3, h0 * 1.25, a * 180 / Math.PI)), rb = txR.add(Spots.box(x0 + u[0] * du / 1.12 - u[1] * dv, y0 + u[1] * du / 1.12 + u[0] * dv, w / 1.12, h0, a * 180 / Math.PI));
          all.push({ r, b: rb }); if (t === 'TEXT' && MOVABLE.has(gv(r, 8, '')) && +gv(r, 62, 0) !== 250 && !tidyOwn.has(r) && !pinH.has(gv(r, 5, ''))) tRecs.push({ r, bx, rb, u, x0, y0, h0, a }); // (the texts that may slide: no number, which has its circle; no Tidy label)
        }
      }
      Object.assign(TX, { tx, txG, txR, tRecs, gv, all });
    };
    /** beta 4.8: where a Tidy label's texts go in the place c, in the label's own frame (its middle at 0, 0; x the way its text reads,
        c.u; y up the text): the text's alignment (MTEXT 1 top left, 2 top centre, 3 top right) and point, its number's circle (a column
        on the pole's side), its photo (at the far end), and the rectangles of its lines, circle and photo [left, top, width, height] (its
        line ends at the nearest of them); W(x, y): that point in the drawing. */
    const tidyGeo = (T, c) => {
      const L = -T.Wt / 2, Rr = T.Wt / 2, top = (T.Hc || T.Ht) / 2 - T.ex0, B = T.badge, P = T.u ? null : T.PH; // (beta 4.8: a block turned along its cable: its photo upright beside it, not in it)
      const att = B || P ? (c.dx < 0 ? 3 : 1) : c.dx > 0 ? 1 : c.dx < 0 ? 3 : 2, ax = att === 1 ? L + T.bw : att === 3 ? Rr - T.bw : 0;
      const rects = T.LN.map(([w, t, hh]) => [att === 1 ? ax : att === 3 ? ax - w : ax - w / 2, top - t, w, hh]);
      const circ = B ? [att === 3 ? Rr - B.d / 2 : L + B.d / 2, top - (T.h1 || T.h) / 2, B.d] : null; if (circ) rects.push([circ[0] - B.d / 2, circ[1] + B.d / 2, B.d, B.d]);
      const pho = P ? [att === 3 ? L : Rr - P.w, P.h / 2, P.w, P.h] : null; if (pho) rects.push(pho); // (its photo: [left, top, w, h])
      const u = c.u || [1, 0], W = (x, y) => [c.cx + u[0] * x - u[1] * y, c.cy + u[1] * x + u[0] * y];
      return { att, ax, top, rects, circ, pho, u, W };
    };
    const tidyPlace = () => {
      for (const b of tidyStd) b._k--; // (the Standard labels' places given back)
      for (const T of tidyTodo) if (T.pinIt) pinFree(T.pinIt); // ((beta 7.10, Drawing labels) the blocks placed by hand: taken again at their size, first in each round below)
      scanTexts(); const { tx, txG, txR } = TX;
      const HARD = (t) => (t === 'road' ? 0 : 1), ROADX = (t) => (t === 'road' ? 1 : 0), LEADW = (t) => (t === 'road' ? 0 : t === 'cable' ? 0.01 : 1);
      const D8 = [[1, 1], [1, 0], [1, -1], [-1, 1], [-1, 0], [-1, -1], [0, 1], [0, -1]], D16 = [...Array(16)].map((_, k) => rotv([1, 0], k * 22.5));
      const tPoles = tidyTodo.map((T) => T.p), toCheck = [];
      const TIERS_B = [[1.0, 0], [0.5, 0], [1.0, 1], [0.5, 1], [0.15, 0], [0.15, 1], [0, 0], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1]]; // (beta 4.8: a pole's block: the clearance and across the cable only; the road comes first, see below; as many as TIERS)
      const TIERS = [[1.0, 0, 0], [0.5, 0, 0], [1.0, 0, 1], [0.5, 0, 1], [1.0, 1, 0], [0.5, 1, 0], [1.0, 1, 1], [0.5, 1, 1], [0.15, 0, 0], [0.15, 0, 1], [0.15, 1, 0], [0.15, 1, 1], [0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]]; // (clearance, across the cable, across a road edge line)
      const LBLW = (t) => (/^label|^street/.test(t || '') ? 1 : 0), COVW = (t, b) => (t === 'road' ? 0 : t === 'cable' || Math.min(b.hw, b.hh) <= 0.25 ? 0.35 : t === 'photo' ? 0.6 : 1), dBox = (q, b) => { const dx = q.dp[0] - b.cx, dy = q.dp[1] - b.cy; return Math.hypot(Math.max(Math.abs(dx * b.ux + dy * b.uy) - b.hw, 0), Math.max(Math.abs(dx * b.vx + dy * b.vy) - b.hh, 0)); }; // (COVW, where no place is free: across a line rather than over a photo, over a photo rather than a text or a symbol; dBox: how far a pole is from a box, level or turned)
      const wOf = (s, hh) => arialW(String(s).replace(/×/g, 'x'), hh) * 1.12 + hh * 0.1; // (× as wide as an x; a little wider than the estimate)
      // beta 4.8: the IDs, loop lengths and closure names: labels like the poles', round their symbol (its middle and half size), after the poles' (theirs have less room to give)
      const symT = tidySym.map((Y) => ({ p: { dp: Y.at, rp: Y.r, symBox: Y.box, ov: Y.ov, E: Y.at[0], N: Y.at[1] }, Y, h: TS.id, hs: TS.id, l1: Y.lines[0], sm: [...Y.lines.slice(1).map((s) => ({ s })), ...(Y.ll ? [{ s: `${Y.ll.lat}, ${Y.ll.lon}`, ll: Y.ll.one ? null : [Y.ll.lat, Y.ll.lon], small: true }] : [])] })); // ((beta 7.16, Fixes) an ID's lat / long: its smaller lines (small: T.hl high, a pole's lat / long's size))
      const ALL = [...tidyTodo, ...symT], sAnch = symT.map((T) => T.p), PINT = tidyTodo.filter((T) => T.pin), AUTO = ALL.filter((T) => !T.pin); // ((beta 7.10, Drawing labels) PINT: the blocks placed by hand, never moved; AUTO: the others)
      // beta 4.8: a pole's number (photos with their numbers, numbers only, or a pole with no photo) in its circle at the start of its
      // label, on the pole's side (as numbered below with the photos: the same order and numbers), the circle at most W across
      { const mIds = Array.isArray(job.marks) ? new Set(job.marks.map(String)) : null, mMode = job.markMode || (job.markNum ? 'num' : 'photo'), mPh = mMode === 'num' ? {} : job.photos || {};
        const mk = (p) => !!p && !p.onPole && (mIds ? mIds.has(String(p.id)) : p.el === 'Pole'), mOrd = [], seen = new Set(), take = (p) => { if (mk(p) && !seen.has(p)) { seen.add(p); mOrd.push(p); } };
        chains.slice().sort((x, y) => (y.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0) - (x.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0))
          .forEach((ch) => startOf(ch).forEach((id) => take(byId.get(id))));
        pts.forEach(take);
        const seqT = new Map(); mOrd.forEach((p, i) => { const g = job.seqOf && job.seqOf[String(p.id)]; seqT.set(p, g != null && g !== '' ? g : i + 1); });
        for (const T of tidyTodo) {
          const p = T.p, ph = seqT.has(p) ? mPh[p.id] || mPh[String(p.id)] : null; if (ph && ph.px > 0 && ph.py > 0 && !pinPl.has(p)) { T.photo = ph; tidyCard.add(p); } // (its photo at the end of its label, away from the pole; (beta 7.8, Drawing photos) not one placed by hand)
          if (seqT.has(p) && !(mMode === 'photo' && ph) && pinAt.has(`num:${p.id}`)) tidyNumPin.set(p, T); // ((beta 7.13, Drawing fixes) drawn on its own at the size it has in this block: numBlk)
          if (!seqT.has(p) || (mMode === 'photo' && ph) || pinAt.has(`num:${p.id}`)) continue; // ((beta 7.11, Drawing tools) its number placed by hand: drawn on its own, the block without it)
          T.badge = { sq: String(seqT.get(p)), wl: streetW(p.dp) }; tidyBadged.add(p);
        } }
      // beta 4.8: each pole's block turned along the cable that serves it (the span towards the homing; a pole with no cable: along its
      // road), reading upright; vA: out from the road on the pole's side; e: from the pole to that road's edge; k: its sheet's scale
      /* beta 7.4 / 2.45.6 (the owner's GEO sheet as a drafter finished it: "the app generations seems a bit not polished.. learn from
         human edit"): the drafter turned every diagonal pole block level. A block follows its street (its cable) only where the street
         runs within BLK_TILT (20°) of level, or of upright (then it reads as the street's name does, along it); else it is level, never
         diagonal. Its places still line up along the street: su, the street's way (vA, e as before); u, ang: the block's own way. */
      for (const T of tidyTodo) {
        const p = T.p, Q = (nb.get(p) || []).filter((q) => q.A || q.dp), up0 = Q.length ? Q.slice().sort((a, b) => hd(a) - hd(b))[0] : null;
        let d0 = up0 ? unit(p.A || p.dp, up0.A || up0.dp) : p.near ? p.near.dir : p.fw || [1, 0]; if (!(Math.hypot(d0[0], d0[1]) > 0.5)) d0 = [1, 0];
        { const sr = R.roads.length ? nearestRoad(R.roads, p.dp, 20, d0) : null; if (sr && sr.edge <= 8) d0 = sr.dir; } // (beta 7.3: the way of the street it stands beside (the one along its cable first); else its cable's)
        const angS = readable(deg(d0)), su = [Math.cos(angS * Math.PI / 180), Math.sin(angS * Math.PI / 180)], sup = [-su[1], su[0]], away = p.td ? [-p.td[0], -p.td[1]] : p.on || sup, sv = away[0] * sup[0] + away[1] * sup[1] >= 0 ? 1 : -1;
        const nr = R.roads.length ? nearestRoad(R.roads, p.dp, 20, su) : null, par = nr && nr.d > 0.05 && Math.abs(nr.dir[0] * su[0] + nr.dir[1] * su[1]) >= ALONG_COS; /* (the road the block runs along: its side and edge) */
        const sA = par ? (((p.dp[0] - nr.c[0]) * sup[0] + (p.dp[1] - nr.c[1]) * sup[1]) >= 0 ? 1 : -1) : sv;
        const tilt = Math.abs(angS > 180 ? angS - 360 : angS), ang = tilt <= BLK_TILT || tilt >= 90 - BLK_TILT ? angS : 0, u = [Math.cos(ang * Math.PI / 180), Math.sin(ang * Math.PI / 180)]; // (beta 7.3: level, unless the street is nearly level or nearly upright)
        Object.assign(T, { u, ang, su, vA: [sup[0] * sA, sup[1] * sA], e: nr ? Math.max(0, par ? nr.edge : nearestRoad(R.roads, p.dp, 20).edge) : 0, k: kAt(p.dp[0], p.dp[1]) });
      }
      for (const T of symT) T.k = kAt(T.p.dp[0], T.p.dp[1]);
      const badgeSize = (T) => { const B = T.badge; if (!B) return; let hn = T.h, d = NS.d > 0 ? Math.max(B.sq.length * hn * CHW + hn * 0.6, 2.1 * hn) : B.sq.length * hn * CHW; if (B.wl > 0 && d > B.wl) { hn *= B.wl / d; d = B.wl; } B.hn = hn; B.d = d; }; // (the circle at most W across)
      const prep = (T) => { // each label's size and the places it may take (the same in every round below)
        badgeSize(T); const { p, h, hs } = T, kk = T.k || 1, L1 = T.forms ? T.forms[T.form].lines : [T.l1], W1 = Math.max(...L1.map((l) => wOf(l, h))), h1 = h + (L1.length - 1) * 1.45 * h, x = p.dp[0], y = p.dp[1], r0 = p.rp + 0.6 / kk, ov = p.ov || p.on || [1, 0]; T.h1 = h1; // (beta 6.2: the ID stacked: two lines, 1.45 of their height apart, as the smaller lines)
        const hm = (m) => (m.small ? T.hl || hs : hs); // ((beta 7.16, Fixes) an ID's lat / long: a pole's lat / long's size)
        for (const m of T.sm) { // the smaller lines: the attachments wrapped (at the spaces) where they would be much wider than the rest of the label
          const wMax = Math.max(W1, ...T.sm.filter((k) => !k.wrap).flatMap((k) => (k.ll || [k.s]).map((l) => wOf(l, hm(k))))) * 1.1; m.lines = m.ll ? m.ll.slice() : [m.s];
          if (m.wrap && wOf(m.s, hs) > wMax) { m.lines = []; for (const wd of m.s.split(/\s+/)) { const L = m.lines.length ? `${m.lines[m.lines.length - 1]} ${wd}` : wd; if (m.lines.length && wOf(L, hs) <= wMax) m.lines[m.lines.length - 1] = L; else m.lines.push(wd); } }
        }
        const W = Math.max(W1, ...T.sm.flatMap((m) => m.lines.map((l) => wOf(l, hm(m))))), Hb = h1 + 0.4 * h + T.sm.reduce((t, m) => t + m.lines.length * 1.45 * hm(m), 0) - 0.45 * (T.sm.length ? hm(T.sm[T.sm.length - 1]) : hs); // (line 1; then each smaller line, 1.45 of its height apart)
        const LN = L1.map((l, i) => [wOf(l, h), i * 1.45 * h, h]); { let t = h1 - h + 1.4 * h; for (const m of T.sm) for (const l of m.lines) { LN.push([wOf(l, hm(m)), t, hm(m)]); t += 1.45 * hm(m); } } // (each line: its width, how far down from the top, its height)
        const B = T.badge, bw = B ? B.d + 0.5 : 0, ex0 = B ? Math.max(0, (B.d - h1) / 2 + 0.1) : 0; // (beta 4.8: the number's circle: a column on the pole's side, line 1 at its middle; beta 6.2: the stacked ID's two lines)
        const PH = T.photo ? (() => { const k = PHMM / ((printK || 0.62) * kk) / Math.max(T.photo.px, T.photo.py); return { w: T.photo.px * k, h: T.photo.py * k }; })() : null; // (beta 6.4: its long side as set, printed; was as tall as its texts, at most 1.4 street widths) // (beta 4.8: its photo as tall as its texts, at the far end)
        const PB = PH && !T.u, Wt = W + bw + (PB ? 0.8 + PH.w : 0), Ht = Math.max(Hb + ex0, B ? B.d + 0.2 : 0, PB ? PH.h : 0); // (beta 4.8: a block turned along its cable: its photo upright beside it, see fill)
        T.LN = LN; T.Wt = Wt; T.Ht = Ht; T.ex0 = ex0; T.bw = bw; T.PH = PH; T.Hc = Hb + ex0;
        const ang = (u) => Math.acos(Math.max(-1, Math.min(1, (u[0] * ov[0] + u[1] * ov[1]) / Math.hypot(u[0], u[1])))), byAng = (a, b) => ang(a) - ang(b), cands = [];
        if (T.u) { // beta 4.8: a pole's block turned along its cable, off the road: in the strip just past the road's edge on the pole's side, lined up along the street (beside the pole, or past it), then further out all round with its line
          /* beta 6.0: a block's place and its photo's (ph): beside the block, on its side away from the road (0 nearest the pole, 1 its middle, 2 its
             far end); a block further out with its line: its photo by the pole instead, on the side away from the road (0 straight out, 1 and 2 to
             either side; 3 to 5 a little further), else (6) beside the block, listed. See fill. */
          /* beta 6.4 (the owner, sheet 1D-2: the pole details next to the pole, the photo to the side): the block takes the place nearest its pole
             whatever its photo needs; at that place its photo tries beside the block, then by the pole (0 to 5), then a quarter smaller (phS), then
             beside the block though further (6, listed), else on its own near the pole (7: placed with the photos, see placePhotos); the photo's
             steps cost far less than one step of the block's place, so the photo never moves the block nor gives it a line */
          const phVar = (q, c0) => { cands.push({ cx: q[0], cy: q[1], u: T.u, ang: T.ang, cost: c0, ph: 0 }); if (PH) { [1, 2, 3, 4, 5].forEach((i) => cands.push({ cx: q[0], cy: q[1], u: T.u, ang: T.ang, cost: c0 + 0.01 * i, ph: i })); /* (beta 6.7: never a smaller photo: phS dropped) */ [8, 9, 10, 11].forEach((i) => cands.push({ cx: q[0], cy: q[1], u: T.u, ang: T.ang, cost: c0 + 0.03 + 0.01 * i, ph: i })); /* (beta 7.3: beside the block's other side, or past its far end) */ cands.push({ cx: q[0], cy: q[1], u: T.u, ang: T.ang, cost: c0 + 0.2, ph: 6 }, { cx: q[0], cy: q[1], u: T.u, ang: T.ang, cost: c0 + 0.3, ph: 7 }); } };
          /* beta 7.3: the places line up along the street (su; vA: out from it), the block as it reads (u: level, or along a nearly level or
             upright street): eS, eV, its half reach along the street and out from it (Wt / 2, Ht / 2 when it reads along the street) */
          const u = T.u, up = [-u[1], u[0]], su = T.su || u, vA = T.vA, gR = 0.6 / kk, sq = 1.1 * p.rp, eu = sq * (Math.abs(su[0]) + Math.abs(su[1])), ev = sq * (Math.abs(vA[0]) + Math.abs(vA[1]));
          const eS = (Math.abs(u[0] * su[0] + u[1] * su[1]) * Wt + Math.abs(up[0] * su[0] + up[1] * su[1]) * Ht) / 2, eV = (Math.abs(u[0] * vA[0] + u[1] * vA[1]) * Wt + Math.abs(up[0] * vA[0] + up[1] * vA[1]) * Ht) / 2;
          const x0s = eS + eu + 0.5 / kk, at = (xc, yc) => [x + su[0] * xc + vA[0] * yc, y + su[1] * xc + vA[1] * yc];
          for (let r = 0; r < 6; r++) {
            const yc = -T.e + gR + eV + r * (2 * eV + 1.2 / kk), clear = yc - eV >= ev + 0.4 / kk, /* (eu, ev: its pole's symbol square across su and vA) */ xs = clear ? [[0, 0], [eS / 2, 1], [-eS / 2, 1.2], [eS, 2], [-eS, 2.2]] : [];
            [0, 1 / 3, 2 / 3, 1, 1.5].forEach((f, n) => { xs.push([x0s + f * 2 * eS, n * 1.5], [-(x0s + f * 2 * eS), n * 1.5 + 0.4]); });
            for (const [xc, cc] of xs) { const q = at(xc, yc); phVar(q, r * 9 + cc * 4); } // (beta 6.0: its photo always beside it on the side away from the road: nearest its pole, else the middle, else the far end; see fill)
          }
          /* beta 7.3 (the drafter put every block right beside its pole, with no line): all round the pole, touching its symbol (and a
             little further), on either side of the street, before the places further out that need a line */
          [0.5, 2].forEach((g0, ring) => D16.forEach((dv) => { const ext = Math.abs(dv[0] * u[0] + dv[1] * u[1]) * Wt / 2 + Math.abs(dv[0] * up[0] + dv[1] * up[1]) * Ht / 2, out = dv[0] * vA[0] + dv[1] * vA[1], q = add2(p.dp, dv, sq * (Math.abs(dv[0]) + Math.abs(dv[1])) + g0 / kk + ext); phVar(q, 30 + ring * 5 + (1 - out) * 3 + (out < -0.3 ? 12 : 0)); }));
          [10, 16, 23, 31, 40].forEach((rr, ring) => D16.forEach((dv) => { const ext = Math.abs(dv[0] * u[0] + dv[1] * u[1]) * Wt / 2 + Math.abs(dv[0] * up[0] + dv[1] * up[1]) * Ht / 2, q = add2(p.dp, dv, rr / kk + ext), c0 = 60 + ring * 12 + (dv[0] * vA[0] + dv[1] * vA[1] < 0 ? 8 : 0); phVar(q, c0); }));
          if (T.pin) { cands.length = 0; phVar(T.pin, 0); } // ((beta 7.10, Drawing labels) placed by hand: only where it was put (its photo beside it as the others')
        } else
        [0, 1.25, 2.5, 3.75, 5, 6.5, 8].map((v) => v / kk).forEach((ex) => D8.slice().sort(byAng).forEach(([dx, dy], k) => { const r = r0 + ex, cx = dx && dy ? x + dx * (r * 0.72 + Wt / 2) : dx ? x + dx * (r + Wt / 2) : x, cy = dx && dy ? y + dy * (r * 0.72 + Ht / 2) : dy ? y + dy * (r + Ht / 2) : y;
          cands.push({ cx, cy, dx, cost: ex * 4.8 + k }); // (12 for each 2.5 m further out)
          if (!dx) [-1, 1].forEach((s) => cands.push({ cx: cx + s * Wt / 4, cy, dx, cost: ex * 4.8 + k + 0.5 })); else if (!dy) [-1, 1].forEach((s) => cands.push({ cx, cy: cy + s * Ht / 3, dx, cost: ex * 4.8 + k + 0.5 })); })); // (above or below it a little to one side; beside it a little higher or lower)
        if (!T.u) (T.far ? [6, 10, 15, 20, 26, 33, 41, 50, 60] : [6, 10, 15, 20, 26, 33, 41]).map((v) => v / kk).forEach((r, ring) => D16.slice().sort(byAng).forEach((u, k) => { /* (beta 4.8: 33 and 41 m: a long line rather than a label over another) */ const sx = Math.abs(u[0]) < 0.3 ? 0 : Math.sign(u[0]), sy = Math.abs(u[1]) < 0.3 ? 0 : Math.sign(u[1]);
          cands.push({ cx: x + u[0] * r + sx * Wt / 2, cy: y + u[1] * r + sy * Ht / 2, dx: sx, cost: 50 + ring * 12 + k * 0.5 }); }));
        // a reader takes a label for the pole nearest to it: no place nearer another pole than its own (the label, and its first line); an ID or loop length: no other symbol
        const nR = (T.far ? 95 : 75) + Wt + Ht, nbs = (T.Y ? sAnch : tPoles).filter((q) => q !== p && Math.abs(q.dp[0] - x) < nR && Math.abs(q.dp[1] - y) < nR); // (every pole a place up to 26 m out could be nearer to)
        cands.sort((u, v) => u.cost - v.cost); // (beta 4.8: in order of cost; what each place needs worked out when it is first looked at, see fill)
        T.ldK = { thr: (T.u ? Math.max(r0, 1.56 * p.rp + 0.6 / kk) : r0) + (LEAD_OK ? 1.3 : 2.5) / kk, kk }; // ((beta 7.22, automatic) how far from its pole a block needs its line, for the Drawing (job.prevEd))
        Object.assign(T, { W1, W, Hb, cands, fill: (c) => { // its line to the pole, when the label is not right beside it
          if (c.tb) return c;
          const cu = c.u || [1, 0], xl = (x - c.cx) * cu[0] + (y - c.cy) * cu[1], yl = -(x - c.cx) * cu[1] + (y - c.cy) * cu[0]; // (the pole in the label's frame)
          if (c.dx === undefined) c.dx = xl < -0.3 ? 1 : xl > 0.3 ? -1 : 0; // (the side the pole is on: its number there)
          const G = tidyGeo(T, c); let qx = xl, qy = yl, dl = Infinity;
          for (const [x0, yt, w, hh] of G.rects) { const px = Math.min(Math.max(xl, x0), x0 + w), py = Math.min(Math.max(yl, yt - hh), yt), d = Math.hypot(px - xl, py - yl); if (d < dl) { dl = d; qx = px; qy = py; } } // (the nearest point of its lines, not of the box round them)
          if (dl > (T.u ? Math.max(r0, 1.56 * p.rp + 0.6 / kk) : r0) + (LEAD_OK ? 1.3 : 2.5) / kk) { /* (beta 6.0: with leader lines only as the last resort, a block up to 2.5 m (as printed at the template's grid, 1.5 mm) from its pole needs no line: it is beside it) */ const qw = G.W(qx, qy), u = [(qw[0] - x) / dl, (qw[1] - y) / dl], a = add2(p.dp, u, p.rp + 0.3 / kk), e = [qw[0] - u[0] * 0.4 / kk, qw[1] - u[1] * 0.4 / kk]; c.lead = [a, e]; c.lbox = Spots.box((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, dist2(a, e), 0.3 / kk, deg(u)); c.ebox = Spots.box(e[0], e[1], 2.2 / kk, 2.2 / kk, 0); } // (ebox: round its end, where no other label may be: the line would seem to lead to it)
          c.tb = Spots.box(c.cx, c.cy, Wt, Ht, c.ang || 0);
          if (T.u && T.PH) { // beta 4.8: its photo upright (square to the sheet), beside its block; beta 6.0 (the owner: "always on the side away from the road but must be near the pole"): see phVar
            const P2 = c.phS ? { w: T.PH.w * c.phS, h: T.PH.h * c.phS } : T.PH, up = [-cu[1], cu[0]], fe = xl < 0 ? 1 : -1, g = 0.4 / kk, eu = (Math.abs(cu[0]) * P2.w + Math.abs(cu[1]) * P2.h) / 2, ev = (Math.abs(up[0]) * P2.w + Math.abs(up[1]) * P2.h) / 2, sv = (T.vA[0] * up[0] + T.vA[1] * up[1]) >= 0 ? 1 : -1;
            const byBlock = (k, s = sv) => { const mL = Math.max(0, Wt / 2 - eu), lx = k === 2 ? fe * mL : k === 1 ? 0 : Math.max(-mL, Math.min(mL, xl)), ly = s * (Ht / 2 + g + ev); return Spots.box(c.cx + cu[0] * lx - cu[1] * ly, c.cy + cu[1] * lx + cu[0] * ly, P2.w, P2.h, 0); };
            const byEnd = (s) => { const lx = fe * (Wt / 2 + g + eu), ly = s * Math.max(0, Ht / 2 - ev); return Spots.box(c.cx + cu[0] * lx - cu[1] * ly, c.cy + cu[1] * lx + cu[0] * ly, P2.w, P2.h, 0); }; // (beta 7.3: past the block's far end, level with its top or its foot)
            const byPole = (k) => { const vA = T.vA, uA = T.u, sq = 1.1 * p.rp, eA = (Math.abs(vA[0]) * P2.w + Math.abs(vA[1]) * P2.h) / 2, eB = (Math.abs(uA[0]) * P2.w + Math.abs(uA[1]) * P2.h) / 2, j = k % 3, far = k >= 3 ? Math.min(P2.w, P2.h) * 0.6 : 0;
              const along = j === 0 ? 0 : (j === 1 ? 1 : -1) * (eB + sq * 0.5 + g), q = add2(add2(p.dp, vA, sq + g + eA + far), uA, along); return Spots.box(q[0], q[1], P2.w, P2.h, 0); }; // (by the pole, on the side away from the road: straight out or to either side; k 3 to 5 a little further)
            const ph = c.ph || 0;
            if (ph === 7) c.phOwn = true; /* (beta 6.4: on its own, near the pole: placed with the photos) */ else if (ph === 6) { c.pb = byBlock(0); c.phFar = dist2([c.pb.cx, c.pb.cy], p.dp) > NEAR_PH; if (c.phFar) c.lost = true; } /* (beta 6.7: far from the pole beside its block: no; on its own with its line (7) instead) */ // (no free place near the pole: beside its block, listed when far)
            else if (!c.lead && ph < 3) { c.pb = byBlock(ph); if (dist2([c.pb.cx, c.pb.cy], p.dp) > NEAR_PH) c.lost = true; } // (beside a block by its pole, when that is near the pole)
            else if (ph >= 8) { if (c.lead) c.lost = true; else { c.pb = ph < 10 ? byBlock(ph - 8, -sv) : byEnd(ph === 10 ? 1 : -1); if (dist2([c.pb.cx, c.pb.cy], p.dp) > NEAR_PH) c.lost = true; } } // (beta 7.3: the block's other side, or past its far end: where the open ground is)
            else { c.pb = byPole(c.lead ? ph : ph - 3); c.phPole = true; } // (a block further out with its line, or a long block: the photo by the pole)
            if (c.pb && ((c.lbox && Spots.hit(c.pb, c.lbox)) || (c.ebox && Spots.hit(c.pb, c.ebox)) || Spots.hit(c.pb, c.tb))) c.lost = true; // (not over its block's line, nor its block)
          }
          const BX = c.pb ? [c.tb, c.pb] : [c.tb], hold = (E, N) => BX.every((b) => cellHolds({ ...b, hw: b.hw / 1.3 }, E, N));
          c.own = !!(T.u && p.symBox && BX.some((b) => Spots.hit(b, p.symBox)));
          c.lost = !!c.lost || BX.some((b) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([a, e2]) => { const qx = b.cx + b.ux * b.hw * a + b.vx * b.hh * e2, qy = b.cy + b.uy * b.hw * a + b.vy * b.hh * e2; return !used.has(key(ci(qx), cj(qy))); })); /* (beta 4.8: partly where no sheet is drawn: cut off) */ c.inC = hold(p.E, p.N); c.xc = 0;
          if (!c.inC && T.u && used.has(key(ci(c.cx), cj(c.cy))) && hold(c.cx, c.cy)) { c.inC = true; c.xc = 40; } // (beta 4.8: wholly on the sheet next to its pole's, rather than cut by the sheet's edge or over the road)
          c.onRoad = T.u && (R.idx.inside([c.cx, c.cy], -1, 0) || (c.pb && R.idx.inside([c.pb.cx, c.pb.cy], -1, 0))) ? 1 : 0; // (beta 4.8: a pole's block or its photo on the road itself)
          const r1 = G.rects[0], hm = G.W(r1[0] + r1[2] / 2, r1[1] - r1[3] / 2), hb = Spots.box(hm[0], hm[1], r1[2], r1[3], c.ang || 0);
          c.mine = [c.tb, hb, ...(c.pb ? [c.pb] : [])].every((b) => { const d0 = dBox(p, b) - 0.01; return nbs.every((q) => dBox(q, b) >= d0); });
          return c;
        } });
      };
      /* beta 6.0 (the owner: "Leader line is only used for worst case"): a label beside its pole or symbol, no line, wherever one is free; a
         place with its thin line only where every place beside it would cover something (Drawing style › Grid › Leader lines: Allowed:
         as before, the line where it costs less). */
      const chooseL = (T, loose) => { if (LEAD_OK) return choose0(T, loose, false); const d1 = choose0(T, loose, true); return d1 || choose0(T, loose, false); };
      const setForm = (T, f) => { if (T.form !== f) { T.form = f; prep(T); } };
      const choose = (T, loose) => { // beta 6.2: Pole ID Auto: stacked where it has a place beside its pole; else on one line where that has one; else stacked (with its line), on one line only where stacked finds no free place at all
        if (!T.pf) return chooseL(T, loose);
        const un = (d) => d.bx.forEach((b) => { b._k--; }), re = (d) => d.bx.forEach((b) => { b._k++; }), fm = (d) => { d.form = T.form; return d; };
        let a = null; setForm(T, 'stack');
        if (!LEAD_OK) { const d = choose0(T, loose, true); if (d) return fm(d); } else { a = choose0(T, loose, false); if (!a.nf && !a.best.lead) return fm(a); un(a); } // (leader lines allowed: a stacked block with its line only where one line has no place beside the pole either)
        setForm(T, 'line'); { const d = choose0(T, loose, true); if (d) return fm(d); }
        setForm(T, 'stack'); if (a) re(a); else a = choose0(T, loose, false); a.form = 'stack'; if (!a.nf) return a;
        un(a); setForm(T, 'line'); const b = choose0(T, loose, false); if (!b.nf) return fm(b);
        un(b); setForm(T, 'stack'); re(a); return a;
      };
      const choose0 = (T, loose, noLead) => { // one label's place, taken at once (its box and its line). loose: also a place nearer another pole, with its line to its own (noLead: only places with no line; null where none is free)
        const { p, Wt: W, Ht: Hb, cands } = T, memo = new Map(), ck = 1 / (T.k || 1); let best = null, nf = false;
        const blocked = (c, clr) => [Spots.box(c.cx, c.cy, W + 2 * clr * ck, Hb + 2 * clr * ck, c.ang || 0), ...(c.pb ? [Spots.box(c.pb.cx, c.pb.cy, 2 * c.pb.hw + 2 * clr * ck, 2 * c.pb.hh + 2 * clr * ck, 0)] : [])].some((b) => spots.hitsW(b, HARD) || tx.hits(b)); // (its box, and its photo's, with the clearance; beta 6.0: a sheet's name is see-through, a label may lie over it)
        if (p.symBox) p.symBox._k--; // (its own pole or symbol is not in the way)
        for (const strict of loose ? [true, false] : [true]) { for (const inCell of [true, false]) { for (const xr of T.Y ? [1] : [0, 1]) { for (const [clr, xCab, rd] of TIERS) { // (beta 4.8: not strict, the last try: a place nearer another pole, with its line to its own pole, rather than over another text) // (a line to the pole across the cable only where nothing nearer is free: the label would sit on the other side; a road edge line through the label only where no place is clear of it; beta 4.8: its line across a road edge line only where no other place is free (an ID's, a loop length's: its symbol is in the street))
          for (const c of cands) { // (beta 4.8: what each place covers is worked out once (memo), not again in every tier: the same in this choice; the places in order of cost: none further on can cost less than the best found)
            if (best && c.cost >= best.tot) break; T.fill(c);
            if ((strict ? !c.mine : !c.mine && !c.lead) || (inCell && !c.inC) || c.own || c.lost || (noLead && c.lead)) continue; /* (beta 4.8: a turned block not over its own pole) */
            let m = memo.get(c); if (!m) { m = { rx: spots.hitsW(c.tb, ROADX) + (c.pb ? spots.hitsW(c.pb, ROADX) : 0) + c.onRoad, lr: c.lbox ? spots.hitsW(c.lbox, ROADX) : 0 }; memo.set(c, m); }
            if ((!rd && m.rx) || (!xr && m.lr)) continue;
            const kk = clr; if (!(kk in m)) m[kk] = blocked(c, clr); if (m[kk]) continue;
            if (m.ln === undefined) { m.ln = c.lbox ? spots.hitsW(c.lbox, LEADW) : 0; m.lt = !!(c.lbox && (tx.hits(c.lbox) || tx.hits(c.ebox) || spots.hitsW(c.ebox, LBLW))); m.g = 0; /* (beta 6.0: a sheet's name is see-through: a label may lie over it) */ }
            if (m.ln >= 1 || (m.ln > 0 && !xCab) || m.lt) continue;
            const tot = c.cost + c.xc + 14 * m.rx + (m.ln > 0 ? 30 : 0) + m.g + (m.lr ? 25 : 0); // (a road edge line through the label: worse than a place one ring further out; beta 4.8: its line across a road edge line: worse than two rings further out)
            if (!best || tot < best.tot) best = { ...c, tot, clr, rx: m.rx };
          }
          break; /* (beta 4.8: the loops take the usual first level only (quick where it is free); the other levels in one pass below) */ } break; } break; } break; }
        if (!best) { // beta 4.8: the other levels in one pass (as the loops above would take them: the first level any place reaches, then the cheapest there)
          let bk = Infinity;
          for (const c of cands) { T.fill(c);
            const sL = c.mine ? 0 : loose && c.lead ? 1 : -1; if (sL < 0 || c.own || c.lost || (noLead && c.lead)) continue;
            let m = memo.get(c); if (!m) { m = { rx: spots.hitsW(c.tb, ROADX) + (c.pb ? spots.hitsW(c.pb, ROADX) : 0) + c.onRoad, lr: c.lbox ? spots.hitsW(c.lbox, ROADX) : 0 }; memo.set(c, m); }
            if (m.ln === undefined) { m.ln = c.lbox ? spots.hitsW(c.lbox, LEADW) : 0; m.lt = !!(c.lbox && (tx.hits(c.lbox) || tx.hits(c.ebox) || spots.hitsW(c.ebox, LBLW))); m.g = 0; /* (beta 6.0: a sheet's name is see-through: a label may lie over it) */ }
            if (m.ln >= 1 || m.lt) continue;
            // (beta 4.8: off the road before anything else (a pole's block: its line across a road edge line before the block over the road), then inside one sheet, then the clearance)
            const base = ((sL * 4 + (m.rx ? 2 : 0) + (m.lr && !T.Y ? 1 : 0)) * 2 + (c.inC ? 0 : 1)) * TIERS.length; if (base >= bk) continue; // (an ID's, a loop length's line crosses the road edge anyway: its symbol is in the street)
            let ti = -1; for (let i = 0; i < TIERS.length && base + i < bk; i++) { const [clr, xCab] = TIERS_B[i]; if (m.ln > 0 && !xCab) continue; if (!(clr in m)) m[clr] = blocked(c, clr); if (!m[clr]) { ti = i; break; } }
            if (ti < 0) continue;
            const key = base + ti, tot = c.cost + c.xc + 14 * m.rx + (m.ln > 0 ? 30 : 0) + m.g + (m.lr ? 25 : 0);
            if (key < bk || (key === bk && tot < best.tot)) { bk = key; best = { ...c, tot, clr: TIERS_B[ti][0], rx: m.rx }; }
          }
        }
        if (!best && noLead) { if (p.symBox) p.symBox._k++; return null; } // (beta 6.0: none free beside it: places with a line next)
        if (!best) { // no free place: the one nearest to its own pole that covers least, its line kept (across a line or a symbol rather than a text); listed in the README to check
          nf = true; best = cands.map(T.fill).map((c) => { const cov = spots.hitsW(c.tb, COVW) + tx.hits(c.tb) + (c.pb ? spots.hitsW(c.pb, COVW) + tx.hits(c.pb) : 0) + (c.own ? 1 : 0) + (c.lost ? 1 : 0), lt = c.lbox ? tx.hits(c.lbox) + spots.hitsW(c.lbox, LBLW) + (tx.hits(c.ebox) || spots.hitsW(c.ebox, LBLW) ? 0.5 : 0) : 0, /* (beta 4.8: its line over a label counts as a label over it) */ lh = c.lbox ? spots.hitsW(c.lbox, LEADW) : 0;
            const rx = spots.hitsW(c.tb, ROADX) + (c.pb ? spots.hitsW(c.pb, ROADX) : 0) + c.onRoad; return { ...c, cov, lt, lh, rx, tot: (c.mine ? 0 : 1e6) + (cov + lt) * 1000 + lh * 50 + (c.inC ? 0 : 300) + 14 * rx + c.cost }; }).sort((a, b) => a.tot - b.tot)[0];
        }
        if (p.symBox) p.symBox._k++;
        const n0 = spots.list.length; spots.add(Spots.box(best.cx, best.cy, W + 0.2 * ck, Hb + 0.2 * ck, best.ang || 0), 'label:tidy'); if (best.pb) spots.add(Spots.box(best.pb.cx, best.pb.cy, 2 * best.pb.hw + 0.2 * ck, 2 * best.pb.hh + 0.2 * ck, 0), 'photo'); const n1 = spots.list.length; if (best.lead) { spots.line(best.lead, 0.3); spots.list.slice(n1).forEach((b) => { b.tag = 'lead'; }); } // (beta 4.8: its line kept as a line: no other line crosses it)
        return { T, best, nf, bad: nf && (best.cov > 0.25 || best.lt > 0 || best.lh >= 1 || !best.mine), bx: spots.list.slice(n0) }; // (bx: the boxes it took)
      };
      /** (beta 7.10, Drawing labels) a block placed by hand: where it was put (its middle at T.pin), as it reads, its line to its pole where it stands away
          from it (as fill draws one); taken at once (its photo beside it after, as the others' photos) */
      const pinBlock = (T) => {
        const c = T.fill({ cx: T.pin[0], cy: T.pin[1], u: T.u, ang: T.ang, cost: 0, ph: 0 }), ck = 1 / (T.k || 1), n0 = spots.list.length;
        spots.add(Spots.box(c.cx, c.cy, T.Wt + 0.2 * ck, T.Ht + 0.2 * ck, c.ang || 0), 'label:tidy'); const n1 = spots.list.length;
        if (c.lead) { spots.line(c.lead, 0.3); spots.list.slice(n1).forEach((b) => { b.tag = 'lead'; }); }
        spots.list.slice(n0).forEach((b) => { b.pw = PIN_W; }); // (covered last, as the others placed by hand)
        return { T, best: { ...c, tot: 0, clr: 1, rx: 0 }, nf: false, bad: false, bx: spots.list.slice(n0), form: T.form };
      };
      /* (beta 7.21, fast edits) each label's place kept (tb:<pole id>, ts:<its element>[#n]), with its pole or symbol: where its middle went (cx, cy), the
         place it was of those tried (ph: its photo's; dx), its size, form and photo as written, its photo box or none (pb), and how it fared (nf, bad,
         smaller, cov…); the size set of the ladder taken and the grid's figures (tidy). The kept ones are put back as they were (no choosing), the others
         (a new pole's) placed round them as before */
      const lkKeyT = new Map(); { const cnt = new Map(); for (const T of ALL) { const b = T.Y ? `ts:${T.Y.own ? T.Y.own[0] : T.Y.kind}` : `tb:${T.p.id}`, n = (cnt.get(b) || 0) + 1; cnt.set(b, n); lkKeyT.set(T, n > 1 ? `${b}#${n}` : b); } }
      const TLK = LKI && LKI.tidy && Number.isInteger(LKI.tidy.li) && TS.ladder[LKI.tidy.li] ? LKI.tidy : null, lkT = new Map();
      if (TLK) for (const T of AUTO) { const L = lkGet(lkKeyT.get(T), T.p.dp); if (L && Number.isFinite(L.v.cx) && Number.isFinite(L.v.h)) lkT.set(T, L); }
      const lkPrep = (T) => { const v = lkT.get(T).v; T.h = v.h; T.hs = v.hs; if (T.u && Array.isArray(v.u)) { T.u = v.u; T.ang = v.ang; if (v.vA) T.vA = v.vA; if (v.su) T.su = v.su; } /* (the way it read, kept: a neighbour moved does not turn it) */ if (v.hl != null) T.hl = v.hl; T.far = !!v.far; if (T.forms && v.form && T.form !== v.form) T.form = v.form; if (!v.photo && T.photo) { T.photo = null; tidyCard.delete(T.p); } };
      const lkReplay = (T) => { const L = lkT.get(T), v = L.v, cx = v.cx + L.d[0], cy = v.cy + L.d[1], c = T.u ? { cx, cy, u: T.u, ang: T.ang, cost: v.cost, ph: v.ph } : { cx, cy, dx: v.dx, cost: v.cost };
        const PH0 = T.PH; if (!v.pb) T.PH = null; T.fill(c); T.PH = PH0; // (its photo's box as it was found: none where its block was placed before its photo)
        const best = { ...c, tot: v.tot, clr: v.clr, rx: v.rx, ...(v.phOwn ? { phOwn: true } : {}), ...(v.cov != null ? { cov: v.cov, lt: v.lt, lh: v.lh } : {}) }, ck = 1 / (T.k || 1), n0 = spots.list.length;
        spots.add(Spots.box(best.cx, best.cy, T.Wt + 0.2 * ck, T.Ht + 0.2 * ck, best.ang || 0), 'label:tidy'); if (best.pb) spots.add(Spots.box(best.pb.cx, best.pb.cy, 2 * best.pb.hw + 0.2 * ck, 2 * best.pb.hh + 0.2 * ck, 0), 'photo'); const n1 = spots.list.length; if (best.lead) { spots.line(best.lead, 0.3); spots.list.slice(n1).forEach((b) => { b.tag = 'lead'; }); } // (as choose0 takes its place)
        return { T, best, nf: !!v.nf, bad: !!v.bad, ...(v.smaller ? { smaller: true } : {}), form: v.form, bx: spots.list.slice(n0) }; };
      // the labels in the order of the poles; where some found no free place, again with those first (the others have more room to give way)
      const nBad = (R0) => R0.filter((d) => d.bad).length;
      const run = (sz, upTo) => { // beta 4.8: one size set (TS: the first lines, IDs, loop lengths and numbers; the smaller lines), every label placed (null: more than upTo found no free place, given up)
        for (const T of symT) { T.h = sz.l1 / T.k; T.hs = T.h; T.hl = sz.sm / T.k; } for (const T of tidyTodo) { T.h = sz.l1 / T.k; T.hs = sz.sm / T.k; } // (beta 4.8: on a finer grid, as much smaller)
        /* beta 6.4 (the owner, sheet 1D-2: "bring the pole details next to the pole", the photo to the side): every block first, without its
           photo, each at the place nearest its pole (an earlier pole's photo no longer takes it); then each photo at its block's place:
           beside the block or by the pole (smaller, or further, as phVar), on its own near the pole only where none of those is free */
        const PHS = ALL.filter((T) => T.photo && !lkT.has(T)); PHS.forEach((T) => { T.ph0 = T.photo; T.photo = null; }); // ((beta 7.21) a kept one: as written, below)
        for (const T of lkT.keys()) lkPrep(T);
        ALL.forEach(prep);
        const now = new Map(); let nb0 = 0;
        for (const T of PINT) now.set(T, pinBlock(T)); // ((beta 7.10, Drawing labels) the blocks placed by hand first, where they were put)
        let i0 = 0; for (const T of AUTO) { const d = lkT.has(T) ? lkReplay(T) : choose(T); now.set(T, d); i0++; if (d.bad) { badT.add(T); if (++nb0 > upTo) { PHS.forEach((U) => { U.photo = U.ph0; }); return null; } } } // (given up as soon as clearly too many lack a free place; badT: beta 4.8, the cells to split further)
        for (const T of PHS) { T.photo = T.ph0; prep(T); const d0 = now.get(T), at = (c) => Math.abs(c.cx - d0.best.cx) < 1e-6 && Math.abs(c.cy - d0.best.cy) < 1e-6, all0 = T.cands; d0.bx.forEach((b) => { b._k--; });
          T.cands = all0.filter((c) => at(c) && c.ph !== 7); let d1 = T.cands.length ? choose0(T, false, false) : null;
          /* beta 7.3 (the drafter put each photo right beside its pole's block, no line): no room for the photo at the block's place: the
             block and its photo together at another place beside the pole (no line, as near as there is room), before the photo on its own */
          if ((!d1 || d1.nf) && !LEAD_OK && !d0.best.lead) { if (d1) d1.bx.forEach((b) => { b._k--; }); T.cands = all0.filter((c) => c.ph !== 7 && c.ph !== 6); d1 = choose0(T, false, true); if (d1 && (d1.nf || d1.bad)) { d1.bx.forEach((b) => { b._k--; }); d1 = null; } }
          if (!d1 || d1.nf) { if (d1) d1.bx.forEach((b) => { b._k--; }); T.cands = all0.filter((c) => at(c) && c.ph === 7); d1 = T.cands.length ? choose0(T, false, false) : null; }
          T.cands = all0; if (d1 && !(d1.bad && !d0.bad)) { d1.form = d0.form; now.set(T, d1); } else { if (d1) d1.bx.forEach((b) => { b._k--; }); d0.bx.forEach((b) => { b._k++; }); d0.best = { ...d0.best, phOwn: true }; } } // (its photo then on its own near the pole)
        for (const T of AUTO) { // where one found no free place: it and the labels round it once more, it first (the others have more room to give way); kept where fewer are left without room ((beta 7.10, Drawing labels) not one placed by hand)
          if (!now.get(T).bad || lkT.has(T)) continue; // ((beta 7.21) not a kept one, nor one round it)
          const q = T.p.dp, grp = AUTO.filter((U) => !lkT.has(U) && (U === T || (Math.abs(U.p.dp[0] - q[0]) < 45 && Math.abs(U.p.dp[1] - q[1]) < 45))), old = grp.map((U) => now.get(U));
          old.forEach((d) => d.bx.forEach((b) => { b._k--; }));
          const neu = [T, ...grp.filter((U) => U !== T)].map(choose);
          if (nBad(neu) < nBad(old)) neu.forEach((d) => now.set(d.T, d)); else { neu.forEach((d) => d.bx.forEach((b) => { b._k--; })); old.forEach((d) => d.bx.forEach((b) => { b._k++; })); }
        }
        { let nRp = 0; const onR = (d) => (!d.bad && d.T.u && d.best.rx > 0 ? 1 : 0), nRd = (L) => L.reduce((t, d) => t + onR(d), 0);
          for (const T of AUTO) { /* (beta 4.8: a pole's block over a road: it and the labels round it once more, it first; kept where fewer are over a road and none more without a place) */
            if (lkT.has(T) || !onR(now.get(T)) || ++nRp > 60) continue; // ((beta 7.21) not a kept one, nor one round it)
            const q = T.p.dp, rr = 30 / (T.k || 1) + T.Wt, grp = AUTO.filter((U) => U !== T && !lkT.has(U) && Math.abs(U.p.dp[0] - q[0]) < rr && Math.abs(U.p.dp[1] - q[1]) < rr), old = [T, ...grp].map((U) => now.get(U));
            old.forEach((d) => d.bx.forEach((b) => { b._k--; }));
            const neu = [T, ...grp].map((U) => choose(U));
            if (nBad(neu) <= nBad(old) && nRd(neu) < nRd(old)) neu.forEach((d) => now.set(d.T, d)); else { neu.forEach((d) => d.bx.forEach((b) => { b._k--; })); old.forEach((d) => d.bx.forEach((b) => { b._k++; })); }
          } }
        for (const T of AUTO) { const d0 = now.get(T); if (!d0.bad || lkT.has(T)) continue; d0.bx.forEach((b) => { b._k--; }); const d1 = choose(T, true); if (!d1.bad || (d1.best.cov || 0) + (d1.best.lt || 0) <= (d0.best.cov || 0) + (d0.best.lt || 0)) now.set(T, d1); else { d1.bx.forEach((b) => { b._k--; }); d0.bx.forEach((b) => { b._k++; }); } } // (beta 4.8: those still without a free place: further, nearer another pole, with their line, rather than over a text)
        return now;
      };
      // beta 4.8: the sizes as large as the room allows: the largest set of the ladder where (almost) every label has a free place, else the one leaving fewest without
      const LAD = TS.ladder, allow = 0, mark0 = spots.list.length, tried = [], badT = new Set(); let now = null, lastR = null; // (allow: labels with no free place a size set may leave; beta 4.8: none, 0 texts over texts)
      if (TLK) { now = run(LAD[TLK.li], Infinity); TS.pick(LAD[TLK.li]); tried.push(...(Array.isArray(TLK.tried) ? TLK.tried : [])); } // ((beta 7.21, fast edits) the size set kept: once, the kept labels as they were)
      for (let li = 0; li < LAD.length && !now; li++) {
        const R0 = run(LAD[li], li < LAD.length - 1 ? Math.max(8, Math.round(0.02 * ALL.length)) : Infinity), nb = R0 ? nBad([...R0.values()]) : Infinity; tried.push(R0 ? nb : 'many');
        if (nb <= allow) { now = R0; TS.pick(LAD[li]); break; }
        if (li === LAD.length - 1) lastR = R0; else spots.truncate(mark0); // (the last set stays placed: taken below when it leaves fewest without a place)
      }
      if (!now) { const nums = tried.map((x) => (x === 'many' ? Infinity : x)), k = nums.every((x) => x === Infinity) ? LAD.length - 1 : nums.indexOf(Math.min(...nums)); /* (all given up: the smallest) */ if (k === LAD.length - 1 && lastR) now = lastR; else { spots.truncate(mark0); now = run(LAD[k], Infinity); } TS.pick(LAD[k]); }
      { // beta 4.8: how this grid does, for build: the labels with no free place at 1.8 / 1.3 mm (where the texts had to be made smaller: those that had none at that size), the pole blocks over a road
        let bad = 0, over = 0, phF = 0, lead = 0; const bySh = new Map(), phSh = new Map(); for (const [T, dd] of now) { if (T.pin) continue; /* ((beta 7.10, Drawing labels) a block placed by hand: where it was put, whatever the grid) */ if (dd.bad || dd.nf) bad++; else { if (!T.Y && dd.best.lead) lead++; /* (beta 6.0: a pole's block with its line) */ const k = cellName(ci(T.p.E), cj(T.p.N)); if (T.u && dd.best.rx > 0) { over++; bySh.set(k, (bySh.get(k) || 0) + 1); } if ((dd.best.phFar || dd.best.phOwn) && T.photo) { phF++; phSh.set(k, (phSh.get(k) || 0) + 1); } } } // (beta 6.0: and the photos with no place near their pole, by GEO sheet) // (nf: placed only where it covers a little; beta 6.0: the blocks over a road, by GEO sheet)
        if (TS.l1 < LAD[0].l1 - 1e-9) bad = Math.max(bad, badT.size, 1);
        const overMax = Math.max(0, ...bySh.values()), overX = [...bySh.values()].reduce((t, v) => t + Math.max(0, v - OVER_OK), 0) + [...phSh.values()].reduce((t, v) => t + Math.max(0, v - OVER_OK), 0); // (up to 2 of each on a sheet)
        rep._grid = { n: NU, cell: +cell.toFixed(1), sheets: N, bad, over, overMax, overX, overSheets: Object.fromEntries([...bySh].sort()), phFar: phF, phFarMax: Math.max(0, ...phSh.values()), lead: LEAD_OK ? 0 : lead, leadAll: lead };
        if (TLK && TLK.grid && AUTO.every((T) => lkT.has(T))) rep._grid = JSON.parse(JSON.stringify(TLK.grid)); } // ((beta 7.21) every label kept: the grid's figures as then (they were taken before the last tries))
      const lkGridOut = JSON.parse(JSON.stringify(rep._grid)), lkLi = LAD.findIndex((z) => z.l1 === TS.l1 && z.sm === TS.sm);
      { const k0 = LAD.findIndex((z) => z.l1 === TS.l1 && z.sm === TS.sm), SMALL = [...LAD.slice(k0 + 1), { l1: Math.max(1.1, LAD[LAD.length - 1].l1 * 0.85), sm: Math.max(0.9, LAD[LAD.length - 1].sm * 0.85) }]; // (a label still with no free place: tried again a size or two smaller, alone; listed all the same)
        const nLeft = [...now.values()].filter((dd) => dd.bad).length;
        for (const T of AUTO) { let d0 = now.get(T); if (!d0.bad || lkT.has(T)) continue; T.far = nLeft <= 6; // ((beta 7.21) a kept one: as it was) // (also 50 and 60 m out; first at its size without its photo (placed on its own near the pole, see the photos), then smaller with it, then smaller without it)
          const tries = [...(T.photo ? [[{ l1: T.h * T.k, sm: T.hs * T.k }, false]] : []), ...SMALL.flatMap((z) => (T.photo ? [[z, true], [z, false]] : [[z, true]]))];
          for (const [z, withPh] of tries) { d0.bx.forEach((b) => { b._k--; }); const h0 = T.h, hs0 = T.hs, hl0 = T.hl, ph0 = T.photo; T.h = z.l1 / T.k; T.hs = T.Y ? T.h : z.sm / T.k; T.hl = z.sm / T.k; if (!withPh) T.photo = null; prep(T); const d1 = choose(T, true);
            if (!d1.bad) { d1.nf = true; d1.smaller = T.h < h0 - 1e-9; if (ph0 && !T.photo) tidyCard.delete(T.p); now.set(T, d1); d0 = d1; break; }
            d1.bx.forEach((b) => { b._k--; }); T.h = h0; T.hs = hs0; T.hl = hl0; T.photo = ph0; prep(T); d0.bx.forEach((b) => { b._k++; }); }
          if (!now.get(T).bad || nLeft > 6) continue; // (still none: the labels round it placed again after it, it the smallest and without its photo; kept where fewer are left without room)
          const q = T.p.dp, grp = AUTO.filter((U) => U !== T && !lkT.has(U) && Math.abs(U.p.dp[0] - q[0]) < 45 && Math.abs(U.p.dp[1] - q[1]) < 45), old = [T, ...grp].map((U) => now.get(U)), z = SMALL[SMALL.length - 1], h0 = T.h, hs0 = T.hs, hl0 = T.hl, ph0 = T.photo;
          old.forEach((dd) => dd.bx.forEach((b) => { b._k--; })); T.h = z.l1 / T.k; T.hs = T.Y ? T.h : z.sm / T.k; T.hl = z.sm / T.k; T.photo = null; prep(T);
          const neu = [T, ...grp].map((U) => choose(U, true));
          if (nBad(neu) < nBad(old)) { neu[0].nf = true; neu[0].smaller = true; if (ph0) tidyCard.delete(T.p); neu.forEach((dd) => now.set(dd.T, dd)); }
          else { neu.forEach((dd) => dd.bx.forEach((b) => { b._k--; })); old.forEach((dd) => dd.bx.forEach((b) => { b._k++; })); T.h = h0; T.hs = hs0; T.hl = hl0; T.photo = ph0; prep(T); } } }
      for (const T of AUTO) { const dd = now.get(T); if (!dd) continue; const b = dd.best; // ((beta 7.21, fast edits) each label's place, as it is now, kept)
        lkPut(lkKeyT.get(T), { an: T.p.dp, cx: b.cx, cy: b.cy, ...(b.dx !== undefined ? { dx: b.dx } : {}), ...(b.ph != null ? { ph: b.ph } : {}), cost: b.cost, tot: b.tot, clr: b.clr, rx: b.rx, ...(b.phOwn ? { phOwn: true } : {}), ...(b.cov != null ? { cov: b.cov, lt: b.lt, lh: b.lh } : {}), pb: !!b.pb, nf: !!dd.nf, bad: !!dd.bad, ...(dd.smaller ? { smaller: true } : {}), form: dd.form || null, h: T.h, hs: T.hs, ...(T.hl != null ? { hl: T.hl } : {}), far: !!T.far, photo: !!T.photo, ...(T.u ? { u: T.u, ang: T.ang, vA: T.vA, su: T.su } : {}) }); }
      lkPut('tidy', { li: lkLi, tried: tried.slice(), grid: lkGridOut });
      for (const [r, gk] of TS.guys) setFirst(r, 40, F(TS.sm / gk)); // (the guys' codes, written before: at the size taken)
      T7.sizes = { l1: +TS.l1.toFixed(2), sm: +TS.sm.toFixed(2), mm: [+(TS.l1 * TS.mm).toFixed(2), +(TS.sm * TS.mm).toFixed(2)], tried }; T7.grid = { n: NU, cell: +cell.toFixed(1) }; T7.sheets = N; // (beta 4.8: the grid (the template's cell / n), and the GEO sheets)
      const smaller = [], overRoad = [], phAway = [], withLine = [], phOwnL = [], phSmall = [];
      let gT = null, g0 = o.model.length; const gFlush = () => { if (gT) for (let k = g0; k < o.model.length; k++) tidyGrp.set(o.model[k], gT); g0 = o.model.length; }; // (beta 6.0: each label's records, see tidyGrp)
      for (const { T, best, nf, bad, smaller: sml, form } of ALL.map((U) => now.get(U))) { // written in the order of the poles
        gFlush(); gT = T; if (T.forms && form && T.form !== form) { T.form = form; prep(T); } // (beta 6.2: in the form its place was found for)
        if (T.forms) { const F = T7.idForm || (T7.idForm = { mode: PIDF, stacked: 0, oneLine: 0, oneLineForRoom: 0 }); if (T.form === 'stack') F.stacked++; else { F.oneLine++; if (T.pf) { F.oneLineForRoom++; (F.which || (F.which = [])).push(T.l1); } } }
        const { p, h, hs, W, W1, Hb, Y } = T, kB = o.model.length; if (sml) smaller.push(T.l1); // ((beta 7.10, Drawing labels) kB: its block's records from here, its photo's apart)
        if (nf && !T.pin) { T7.notFree++; (T7.ids || (T7.ids = [])).push(Y ? Y.lines.join(' ') : String(p.poleId || p.id)); } if (bad && !T.pin) toCheck.push(T.l1); // ((beta 7.10, Drawing labels) one placed by hand: where it was put, not listed)
        if (best.clr != null && best.clr < 1) T7.closer++;
        if (best.lead) { if (Y && Y.tOwn) { const lr = owning(...Y.tOwn, () => o.lwpoly(...ldr(Y.layer, best.lead))); LEAD.add(lr); TLEAD.add(lr); } else o.lwpoly(...ldr(Y ? Y.layer : T.layer, best.lead)); T7.leaders++; if (!LEAD_OK && !T.pin) withLine.push(T.l1); } // ((beta 7.10, Drawing labels) one placed by hand: not listed) ((beta 7.22, parts) an ID's line: its item's, its end at the block kept)
        if (!Y && best.rx > 0 && !T.pin) overRoad.push(T.l1); // (beta 4.8: over a road: listed)
        if (!Y && T.photo && best.phOwn) { tidyCard.delete(p); phOwnL.push(T.l1); } else if (!Y && T.photo && best.pb && best.phS) phSmall.push(T.l1); // (beta 6.4: on its own near the pole, with the photos; a quarter smaller)
        if (!Y && T.photo && best.pb) { if (best.phFar) phAway.push(T.l1); else if (best.phPole) { T7.photosByPole = (T7.photosByPole || 0) + 1; if (best.lead) (T7.photoStays || (T7.photoStays = [])).push(String(p.poleId || p.id)); } } // (beta 6.0: photoStays: a block out with its line, its photo by the pole)
        const G = tidyGeo(T, best), att = G.att, ax = G.ax, an = best.ang || 0, dir = an ? G.u : null; // (top left, right or centre: the text reads away from its pole; beta 4.8: a pole's block turned along its cable)
        const lineBox = (w, top, hh) => { const q = G.W(att === 1 ? ax + w / 2 : att === 3 ? ax - w / 2 : ax, top - hh / 2); txR.add(Spots.box(q[0], q[1], w, hh, an)); }; // (its lines at their size: a loop's length or an ID under one slides off it below)
        let ty = G.top;
        if (Y) { // beta 4.8: an ID, a loop's length, a closure's name: its lines as texts (a closure: its block's attributes), top-aligned
          const P = [{ s: T.l1, x: G.W(ax, ty)[0], y: G.W(ax, ty)[1], h, ha: att - 1 }]; lineBox(W1, ty, h); ty -= 1.4 * h;
          let llq = null; const hl = T.hl || hs; for (const m of T.sm) { if (m.small) { llq = G.W(ax, ty); m.lines.forEach((l) => { lineBox(wOf(l, hl), ty, hl); ty -= 1.45 * hl; }); continue; } for (const l of m.lines) { const q = G.W(ax, ty); P.push({ s: l, x: q[0], y: q[1], h: hs, ha: att - 1 }); lineBox(wOf(l, hs), ty, hs); ty -= 1.45 * hs; } }
          const llw = () => o.mtext(lay('LATLONG'), llq[0], llq[1], hl, Y.ll.mt, { style: '样式 1', att, ls: 0.87, color: +(job.poleStyle || {}).llColor || null, dir: an ? G.u : null });
          const yw = () => { if (Y.write) Y.write(P); else P.forEach((q) => tidyOwn.add(o.text(Y.layer, q.x, q.y, q.h, q.s, { ha: q.ha, va: 3, style: Y.style, color: Y.color })));
            if (llq) { if (Y.llOwn) owning(...Y.llOwn, llw); else llw(); llDone.add(Y.ll.p); } }; // ((beta 7.16, Fixes) its lat / long under it (step 11's look), as a pole's: its two lines 1.45 of their height apart) ((beta 7.22, parts) an item of its own)
          const YO = Y.tOwn || Y.own; // ((beta 7.22, parts) an ID: its own item (Y.own still names its place kept, ts:…))
          if (YO) { owning(YO[0], YO[1], YO[2], YO[3], yw); if (Y.kind === 'clo') retag(Y.own[0], `clolbl:${Y.own[2].id}`, 'closurelabel', Y.own[2], (r) => visAtt(r) || typ(r) === 'TEXT'); } else yw(); // ((beta 7.11, Drawing tools) its element's: an ID its block's, a loop's length its loop's, a closure's name its label)
          T7.syms = (T7.syms || 0) + 1; continue;
        }
        const kP = o.model.length; // ((beta 7.10, Drawing labels) its photo's records from here)
        if (T.photo && (G.pho || best.pb)) { // beta 4.8: its photo, in its frame (as the photos beside the points)
          const PL = (addLayer(d, S, 'G-ESAA POLE PHOTO', 7), 'G-ESAA POLE PHOTO');
          if (best.pb) { const b = best.pb, x0 = b.cx - b.hw, y0 = b.cy - b.hh, pw = 2 * b.hw, phh = 2 * b.hh; getImgs().image(o, PL, T.photo.file, T.photo.px, T.photo.py, x0, y0, pw, phh); o.lwpoly(PL, [[x0, y0], [x0 + pw, y0], [x0 + pw, y0 + phh], [x0, y0 + phh]], { closed: true, color: 8 }); tidyPhAt.set(p, { x: b.cx, y: b.cy, w: pw, h: phh }); } // (beta 4.8: upright, square to the sheet, beside its block)
          else { const [px0, pt, pw, phh] = G.pho, ll = G.W(px0, pt - phh); getImgs().image(o, PL, T.photo.file, T.photo.px, T.photo.py, ll[0], ll[1], pw, phh, an); o.lwpoly(PL, [G.W(px0, pt - phh), G.W(px0 + pw, pt - phh), G.W(px0 + pw, pt), G.W(px0, pt)], { closed: true, color: 8 }); const c0 = G.W(px0 + pw / 2, pt - phh / 2); tidyPhAt.set(p, { x: c0[0], y: c0[1], w: pw, h: phh, ...(an ? { rot: an } : {}) }); }
          T7.photos = (T7.photos || 0) + 1;
          const a = tidyPhAt.get(p); if (a) MV.push({ id: `ph:${p.id}`, kind: 'photo', p, box: { cx: a.x, cy: a.y, w: a.w, h: a.h, a: a.rot || 0 }, how: 'auto', handles: hsOf(kP), block: true }); // (beta 7.10, Drawing labels)
        }
        const kP2 = o.model.length; // ((beta 7.10, Drawing labels) its photo's records end here)
        if (T.badge && G.circ) { // beta 4.8: its number in its circle, as the numbers beside the points are drawn (light colours over a dark shadow)
          const B = T.badge, [ccx, ccy] = G.W(G.circ[0], G.circ[1]), dd = G.circ[2], rc = T.p.numCol != null && +T.p.numCol > 0, nCo = rc ? +T.p.numCol : NS.color || null, bCo = rc ? +T.p.numCol : NS.bcolor || NS.color || null, nL = lay('p-pole'), lc = (n) => { const Ly = S.layers.get(n); return Ly ? Math.abs(parseInt(get(Ly, 62, '7'), 10) || 7) : 7; }, lit = (c) => litCol(c), /* (beta 6.5: its RTA/JPA category's colour) */ sN = lit(nCo != null ? +nCo : lc(nL)), sB = lit(bCo != null ? +bCo : lc(nL)), so2 = B.hn * 0.08;
          if (sB && NS.d > 0) o.circle(nL, ccx + so2, ccy - so2, dd / 2, { color: 250 });
          if (sN) o.text(nL, ccx + so2, ccy - so2, B.hn, B.sq, { ha: 1, va: 2, style: 'arial', color: 250, rot: an });
          if (NS.d > 0) o.circle(nL, ccx, ccy, dd / 2, { color: bCo });
          o.text(nL, ccx, ccy, B.hn, B.sq, { ha: 1, va: 2, style: 'arial', color: nCo, rot: an }); txR.add(Spots.box(ccx, ccy, dd, dd, an)); T7.numbers = (T7.numbers || 0) + 1;
          MV.push({ id: `num:${p.id}`, kind: 'number', p, box: { cx: ccx, cy: ccy, w: dd, h: dd, a: an }, how: 'auto', handles: hsOf(kP2), seq: B.sq, block: true }); // ((beta 7.11, Drawing tools) Tidy: the number in a pole's block an item of its own, carried with its block (its with))
        }
        const kN1 = o.model.length; // ((beta 7.11, Drawing tools) its number's records end here)
        { const q = G.W(ax, ty), F1 = T.forms ? T.forms[T.form] : { lines: [T.l1], text: T.text }; o.mtext(T.layer, q[0], q[1], h, F1.text, { style: 'arial', att, color: T.color, ls: 0.87, dir }); F1.lines.forEach((l, i) => lineBox(wOf(l, h), ty - i * 1.45 * h, h)); ty -= (F1.lines.length - 1) * 1.45 * h; } T7.labels++; ty -= 1.4 * h; // (beta 6.2: the ID stacked or on one line)
        for (const m of T.sm) { const q = G.W(ax, ty); o.mtext(m.layer || clLay || T.layer, q[0], q[1], hs, m.mt || m.lines.map(mtextEsc).join('\\P'), { style: 'arial', att, color: m.color, ls: 0.87, dir }); m.lines.forEach((l, i) => lineBox(wOf(l, hs), ty - i * 1.45 * hs, hs)); ty -= m.lines.length * 1.45 * hs; }
        MV.push({ id: `lbl:${p.id}`, kind: 'details', p, box: { cx: best.cx, cy: best.cy, w: T.Wt, h: T.Ht, a: an }, how: T.pin ? 'by hand' : 'auto', handles: [...hsOf(kB, kP), ...hsOf(kN1)], line: T.pin && best.lead ? best.lead : null, number: !!(T.badge && G.circ), seq: T.badge ? T.badge.sq : null, with: [...(kP2 > kP && !best.phPole ? [`ph:${p.id}`] : []), ...(kN1 > kP2 ? [`num:${p.id}`] : [])] }); // ((beta 7.10, Drawing labels) Tidy: the whole block, its number in it; its photo beside it (not one by its pole) moves with it) // (each smaller line its own text, on its own layer: the PDF draws it at its height)
        if (job.prevEd && !Y && T.ldK) { MV[MV.length - 1].ed = { tidy: { thr: T.ldK.thr, kk: T.ldK.kk, rp: p.rp, dp: [p.dp[0], p.dp[1]], u: G.u.slice(), rects: G.rects.map((q) => q.slice()), dx: best.dx, att: G.att, lk: `det:${T.layer}`, ph: !!(T.photo && T.u), Wt: T.Wt, bw: T.bw || 0, bd: T.badge ? T.badge.d : 0, pw: !T.u && T.PH ? T.PH.w : 0, LN: T.LN.map((q) => q.slice()), top: (T.Hc || T.Ht) / 2 - T.ex0 } }; TLAYS.add(T.layer); } // ((beta 7.22, automatic) the preview only: what a move of its block needs to be drawn as the plan draws it (its lines' rects in its frame, its line's rule))
      }
      gFlush();
      if (toCheck.length) rep.notes.push(`Tidy labels with no free place near their pole (they cover something: check them in CAD): ${toCheck.join(', ')}`);
      if (overRoad.length) rep.notes.push(`Tidy labels over a road (no other free place near their pole): ${overRoad.join(', ')}`); // beta 4.8
      if (withLine.length) rep.notes.push(`Tidy labels with a line to their pole or symbol (every place beside it would cover something): ${withLine.join(', ')}`); // beta 6.0
      if (phAway.length) { rep.notes.push(`Tidy photos away from their pole (no free place near it, beside their label): ${phAway.join(', ')}`); T7.photosAway = phAway.length; } // beta 6.0
      if (phSmall.length) { rep.notes.push(`Tidy photos drawn a quarter smaller (no free place near the pole at their size): ${phSmall.join(', ')}`); T7.photosSmaller = phSmall.length; } // beta 6.4
      if (phOwnL.length) { rep.notes.push(`Tidy photos placed on their own near the pole (no room beside the pole details): ${phOwnL.join(', ')}`); T7.photosOwn = phOwnL.length; } // beta 6.4
      T7.photoMm = PHMM; // beta 6.4
      if (smaller.length) rep.notes.push(`Tidy labels drawn smaller than the others (no free place at the plan's size): ${smaller.join(', ')}`); // beta 4.8
    };
    if (tidy) tidyPlace();
    for (const b of siteRoom.values()) b._k--; // (beta 7.3: the room under each tower kept from the pole labels, their photos and numbers; the cable labels and span lengths take their usual places, its name group then the free place nearest it)
    // 5. span lengths: mid-span, on the road side of the cable (a span over the maximum in red). v2.42.23: the length only (no fibers'
    // tags, no runs); before it, each cable's own label beside its own line, and the length beyond them
    /** v2.42.24: each cable's own label (PROPOSED 24C FIG-8 (RUN 5), EXISTING 48C) beside its own line on the span, parallel to it, on
        its own layer (new in its cable's colour, existing blue): as large as fits without covering anything (another label, an ID, a
        symbol, a cable), smaller as needed down to a readable size; where none fits beside it, level in free space with a leader arrow
        to its own line (as the template's legend: a shoulder, then the arrow); only on a very short, crowded span smaller still beside
        it. One cable: on the pole side (the length on the road side); several: the half nearer the poles on the pole side, the others
        on the road side. The most crowded spans first. The span length the same way, beyond the labels. */
    let cbLay = null;
    const CL_TH = TIDY ? TS.span(wMed) : +job.cabH > 0 ? Math.min(3, Math.max(0.8, +job.cabH)) : Math.max(1.0, 1.3 * kG), CL_LH = CL_TH * 1.35, CL_CLR = 0.85, CL_MIN = TIDY ? CL_TH : Math.min(CL_TH, 0.8), CL_LAST = TIDY ? CL_TH : 0.5; // its height; label to label; from its line's middle; the readable size; the last resort
    const leaders = []; let nLeaders = 0, nSmall = 0;
    const cableLabels = (lines, P, Q, ok, S0) => { // (v2.42.25: ok: the lines to label now; S0: the span's state kept between calls) how far the labels beside the cable reach on each side, from the cable's line (toward the road +)
      const { t, nl, sg, rd, m, L } = geoOf(P, Q), kS = TIDY ? kAt(m[0], m[1]) : 1, CTH = CL_TH / kS, CMN = CL_MIN / kS, CLS = CL_LAST / kS; // (beta 4.8: Tidy: on a finer grid, as much smaller)
      const rr = lines.map((x) => x.r), rMin = rr.length ? Math.min(...rr) : 0, rMax = rr.length ? Math.max(...rr) : 0, ext = S0 ? S0.ext : { pole: rMin - 0.75, road: rMax + 0.75 };
      const ls = lines.filter((x) => x.t).sort((x, y) => x.r - y.r); if (!job.cabLabels || !ls.length || L < 4) return ext;
      if (!cbLay) { addLayer(d, S, 'G-ESAA CABLE LABEL', 7); cbLay = 'G-ESAA CABLE LABEL'; }
      const nP = ls.length === 1 ? (TIDY ? 0 : 1) : Math.floor(ls.length / 2), cnt = S0 ? S0.cnt : { '-1': 0, '1': 0 }; // (beta 4.8: Tidy: one cable's label on the road side, inside the street)
      const ks = cabKeys(lines, P.id, Q.id); // ((beta 7.10, Drawing labels) each label's key, for report.movable)
      for (const [side, arr] of [[-1, ls.slice(0, nP)], [1, ls.slice(nP).reverse()]]) arr.forEach((x) => {
        if (ok && !ok(x)) return; const j = cnt[side]; // (the labels already on that side of this span)
        const mvC = (k0, bx, a, lead, tip) => MV.push({ id: `cab:${ks[lines.indexOf(x)]}`, kind: 'cable', key: ks[lines.indexOf(x)], name: x.n != null ? `RUN ${x.n}` : String(x.t), box: { cx: bx.cx, cy: bx.cy, w: 2 * bx.hw, h: 2 * bx.hh, a }, anchor: m, how: 'auto', handles: hsOf(k0), lead, span: [String(P.id), String(Q.id)], spanPts: cabLineOf(x, P, Q, geoOf(P, Q)), tip: tip || null }); // (beta 7.10, Drawing labels) ((beta 7.11, Drawing tools) its line on its span, P → Q, and where its arrow points)
        const col = x.ex ? 5 : (CABLE_STYLE[x.cab] || CABLE_STYLE['']).color;
        const beside = (hs) => { for (const h of hs) { const w = arialW(x.t, h, false); if (w > 0.96 * L) continue; const fm = (L - w) / 2 / L; // along its line, never past the span's ends
          for (const e of [0, 0.6]) for (const f0 of [0, 0.12, -0.12, 0.25, -0.25, 0.38, -0.38]) { const f = Math.max(-fm, Math.min(fm, f0)), rc = (side < 0 ? ext.pole : ext.road) + side * ((j ? 0.35 * h : CL_CLR - 0.75) + h / 2 + e * h), q = add2(add2(m, t, f * L), nl, rc * sg), bx = TIDY ? realBox(textBox(q[0], q[1], h, x.t, rd, 1, 2), x.t, h) : textBox(q[0], q[1], h, x.t, rd, 1, 2);
            if (spots.hitsW(bx, TIDY ? W_IN : W_LBL) < 0.45) return { q, h, rc, bx }; } } return null; };
        const keep = (c) => { const k0 = o.model.length; o.text(cbLay, c.q[0], c.q[1], c.h, x.t, { rot: rd, ha: 1, va: 2, style: 'arial', color: col }); mvC(k0, c.bx, rd, false); spots.add([c.bx], 'label'); if (side < 0) ext.pole = Math.min(ext.pole, c.rc - c.h / 2); else ext.road = Math.max(ext.road, c.rc + c.h / 2); };
        /* (beta 7.21, fast edits) its place kept, with its span's middle: beside its line (q, h, rc; small: the last sizes), with its leader (q, h, its arrow's
           tip, knee and shoulder) or none; else looked for as before */
        const kC = `cab:${ks[lines.indexOf(x)]}`, LC = lkGet(kC, m), lkC = (k, o2) => lkPut(kC, { k, an: m, ...o2 });
        const bxAt = (q, h, a) => (TIDY ? realBox(textBox(q[0], q[1], h, x.t, a, 1, 2), x.t, h) : textBox(q[0], q[1], h, x.t, a, 1, 2));
        const putLead = (best) => { const k0 = o.model.length; o.text(cbLay, best.q[0], best.q[1], best.h, x.t, { ha: 1, va: 2, style: 'arial', color: col }); spots.add([best.bx], 'label'); spots.add(best.segs, 'leader');
          o.lwpoly(cbLay, [best.tip, best.kn, best.L0], { color: col, lwt: 18 }); const u = unit(best.kn, best.tip), aL = 1.4 * Math.max(0.6, kG), aW = 0.5 * Math.max(0.6, kG), base = add2(best.tip, u, -aL);
          o.solid(cbLay, [best.tip, add2(base, [-u[1], u[0]], aW), add2(base, [u[1], -u[0]], aW)], { color: col }); leaders.push(best); nLeaders++; mvC(k0, best.bx, 0, true, best.tip);
          cnt[side]++; if (S0) S0.last = best.q; if (!x.ex) { cabDone.add(x.cab || ''); cabAt.push([x.cab || '', best.q]); } };
        if (LC && ['beside', 'small', 'leader', 'none'].includes(LC.v.k)) { const v = LC.v, dd = LC.d;
          if (v.k === 'none') { lkC('none', {}); return; }
          if (v.k === 'leader') { const tip = lkSh(v.tip, dd), kn = lkSh(v.kn, dd), L0 = lkSh(v.L0, dd), q = lkSh(v.q, dd); putLead({ tip, kn, L0, q, h: v.h, bx: bxAt(q, v.h, 0), segs: [segB(tip, kn, 0.35), segB(kn, L0, 0.35)] }); lkC('leader', { tip, kn, L0, q, h: v.h }); return; }
          const q = lkSh(v.q, dd), c = { q, h: v.h, rc: v.rc, bx: bxAt(q, v.h, rd) }; if (v.k === 'small') nSmall++;
          keep(c); cnt[side]++; if (S0) S0.last = c.q; if (!x.ex) { cabDone.add(x.cab || ''); cabAt.push([x.cab || '', c.q]); } lkC(v.k, { q, h: v.h, rc: v.rc }); return; }
        let c = beside(sizesDn(CTH, CMN)), small = false;
        if (!c) { // a leader: the label level, in free space, a shoulder and an arrow to a point on its own line
          let best = null; const sh = 2.2 * Math.max(0.6, kG);
          for (const h of [CTH, (CTH + CMN) / 2, CMN]) { const w = arialW(x.t, h, false);
            for (const f of [0, -0.2, 0.2, -0.33, 0.33]) { const tip = add2(add2(m, t, f * L), nl, x.r * sg);
              for (const dist of [6, 9, 12.5, 16]) for (const tilt of [0, 30, -30, 60, -60]) for (const sd of [side, -side]) {
                const u = rotv([nl[0] * sg * sd, nl[1] * sg * sd], tilt), kn = add2(tip, u, dist * Math.max(0.6, kG)), dir = kn[0] >= tip[0] ? 1 : -1, L0 = [kn[0] + dir * sh, kn[1]], tx = L0[0] + dir * (TIDY ? w * 0.56 + 0.6 : w / 2 + 0.4);
                const bx = TIDY ? realBox(textBox(tx, L0[1], h, x.t, 0, 1, 2), x.t, h) : textBox(tx, L0[1], h, x.t, 0, 1, 2), s1 = segB(tip, kn, 0.35), s2 = segB(kn, L0, 0.35);
                const cost = spots.hitsW(bx, W_LBL) * 10 + spots.hitsW(s1, W_LEAD) + spots.hitsW(s2, W_LEAD) + (cellHolds(bx, tip[0], tip[1]) ? 0 : 20) + (sd === side ? 0 : 0.3) + (h < CTH - 1e-9 ? 0.2 : 0);
                if (!best || cost < best.cost) best = { cost, tip, kn, L0, q: [tx, L0[1]], h, bx, segs: [s1, s2] }; if (best.cost < 1) break; } }
            if (best && best.cost < 1) break; }
          if (best && best.cost >= 1) c = beside(sizesDn(CMN * 0.9, CLS)); // smaller still beside it, before covering anything
          if (c) { nSmall++; small = true; }
          else if (best && (!TIDY || best.cost < 1)) { // the label, its leader (on the label's layer, thin) and the arrow (a solid) (beta 4.8: Tidy: only where it covers nothing; else the next span)
            putLead(best); lkC('leader', { tip: best.tip, kn: best.kn, L0: best.L0, q: best.q, h: best.h }); return;
          }
        }
        if (c) { keep(c); cnt[side]++; if (S0) S0.last = c.q; if (!x.ex) { cabDone.add(x.cab || ''); cabAt.push([x.cab || '', c.q]); } lkC(small ? 'small' : 'beside', { q: c.q, h: c.h, rc: c.rc }); } else lkC('none', {});
      });
      return ext;
    };
    /* v2.42.25: one label for each cable in each grid (GEO sheet), on its longest span there where the label fits beside its line (well inside the grid first); a
       second only where the cable goes on 500 m or more (along it) inside that grid. Where the best span takes none (no room, no free
       place for a leader), the next best. Each span still has its length. */
    /** (beta 7.10, Drawing labels) a cable's label placed by hand (c: its line on its span, c.pin: pinAt), written where it was put at its size now (its place
        taken at the start, given back and taken again at this size), turned as it was; its arrow where it does not touch its line */
    const cabPinPut = (c) => {
      const it = c.pin, x = c.x, g = geoOf(c.P, c.Q), h = CL_TH / (TIDY ? kAt(g.m[0], g.m[1]) : 1); pinFree(it);
      const C = cabPinGeo(x, c.P, c.Q, g, it.q, h, it.rot, it.tipT); pinHold(it, [C.bx], 'label'); if (C.segs.length) pinHold(it, C.segs, 'leader');
      if (!cbLay) { addLayer(d, S, 'G-ESAA CABLE LABEL', 7); cbLay = 'G-ESAA CABLE LABEL'; }
      const col = x.ex ? 5 : (CABLE_STYLE[x.cab] || CABLE_STYLE['']).color, k0 = o.model.length;
      o.text(cbLay, it.q[0], it.q[1], h, x.t, { rot: C.rot, ha: 1, va: 2, style: 'arial', color: col });
      if (C.lead) { const { tip, kn, L0 } = C.lead, u = unit(kn, tip), aL = 1.4 * Math.max(0.6, kG), aW = 0.5 * Math.max(0.6, kG), base = add2(tip, u, -aL); o.lwpoly(cbLay, [tip, kn, L0], { color: col, lwt: 18 }); o.solid(cbLay, [tip, add2(base, [-u[1], u[0]], aW), add2(base, [u[1], -u[0]], aW)], { color: col }); }
      if (!x.ex) { cabDone.add(x.cab || ''); cabAt.push([x.cab || '', it.q]); }
      MV.push({ id: `cab:${it.key}`, kind: 'cable', key: it.key, name: x.n != null ? `RUN ${x.n}` : String(x.t), box: { cx: C.bx.cx, cy: C.bx.cy, w: 2 * C.bx.hw, h: 2 * C.bx.hh, a: C.rot }, anchor: g.m, how: 'by hand', handles: hsOf(k0), lead: !!C.lead, span: [c.a, c.b], line: C.lead ? [C.lead.tip, C.lead.kn, C.lead.L0] : null, spanPts: cabLineOf(x, c.P, c.Q, g), tip: C.lead ? C.lead.tip : null }); // ((beta 7.11, Drawing tools) its line on its span, span[0] → span[1], and where its arrow points)
    };
    const spSt = new Map(), cands = [], ALG = new Map();
    FIB.forEach((f) => { const M = new Map(); let dd = 0; f.path.forEach((id, i) => { if (!i) return; const p = byId.get(String(id)), q = byId.get(String(f.path[i - 1])), l = p && q && p.A && q.A ? dist2(q.A, p.A) : 0; M.set(K2(f.path[i - 1], id), dd + l / 2); dd += l; }); if (f.lbl && f.n != null) ALG.set(`R${f.n}`, M); else if (f.lbl && !ALG.has(f.lbl)) ALG.set(f.lbl, M); }) // (v2.42.26: by its RUN: two cables with the same words keep their own); // (each span's middle, along its cable)
    const stFor = (key, lines) => { let st = spSt.get(key); if (!st) { const rr = lines.map((x) => x.r); st = { ext: { pole: (rr.length ? Math.min(...rr) : 0) - 0.75, road: (rr.length ? Math.max(...rr) : 0) + 0.75 }, cnt: { '-1': 0, '1': 0 }, last: null }; spSt.set(key, st); } return st; };
    const addC = (key, lines, P, Q, a, b) => { const st = stFor(key, lines), g = geoOf(P, Q);
      const ls = lines.filter((x) => x.t).sort((x, y) => x.r - y.r), nP = ls.length === 1 ? (TIDY ? 0 : 1) : Math.floor(ls.length / 2), ordOf = (x) => { const i = ls.indexOf(x); return i < nP ? i : ls.length - 1 - i; }; // (on one span, the order of before: the outermost line's label nearest the lines)
      const ks = cabKeys(lines, a, b); // ((beta 7.10, Drawing labels) each line's key: a label placed by hand, pinAt)
      lines.forEach((x, i) => { if (!x.t) return; const A = ALG.get(x.n != null ? `R${x.n}` : x.t), al = A && A.has(K2(a, b)) ? A.get(K2(a, b)) : null;
        const ci = Math.floor((g.m[0] - gox) / cell), cj = Math.floor((g.m[1] - goy) / cell), mg = Math.min(g.m[0] - gox - ci * cell, gox + (ci + 1) * cell - g.m[0], g.m[1] - goy - cj * cell, goy + (cj + 1) * cell - g.m[1]); // (its grid cell)
        cands.push({ lines, P, Q, x, st, a: String(a), b: String(b), ord: ordOf(x), L: g.L, m: g.m, al, cell: `${ci},${cj}`, mg: Math.floor(Math.min(60, mg) / 20), fit: arialW(x.t, CL_TH, false) <= 0.96 * g.L ? 1 : 0, key: ks[i], pin: pinAt.get(`cab:${ks[i]}`) || null }); }); }; /* (mg: well inside its grid first, away from the sheet's edge) */
    for (const s of spans) { const P = byId.get(String(s.ia)), Q = byId.get(String(s.ib)); if (!P || !Q || !P.A || !Q.A) continue; const key = K2(s.ia, s.ib); addC(key, linesOf(s, laneInfo.get(key)), P, Q, s.ia, s.ib); }
    for (const [k, li] of laneInfo) { if (spanKeys.has(k)) continue; const P = byId.get(li.a), Q = byId.get(li.b); if (P && Q && P.A && Q.A) addC(k, linesOf(null, li), P, Q, li.a, li.b); } // (v2.42.20: existing cables off the new route)
    if (job.cabLabels) {
      const PER = [1, 2, 3].includes(+job.cabPer) ? +job.cabPer : 3, got = new Map(); cands.sort((u, v) => (v.fit - u.fit) || (v.mg - u.mg) || (v.L - u.L) || (u.ord - v.ord));
      const pa = new Map(), fd = (k) => { let r = k; while (pa.has(r)) r = pa.get(r); return r; }; // (a line on no cable: each stretch of spans with that label counts as one cable)
      cands.forEach((c) => { if (c.x.n != null || ALG.has(c.x.t)) return; const x = fd(`${c.x.t}@${c.a}`), y = fd(`${c.x.t}@${c.b}`); if (x !== y) pa.set(x, y); });
      const gkOf = (c) => `${c.x.n != null ? `R${c.x.n}` : ALG.has(c.x.t) ? c.x.t : `${c.x.t}#${fd(`${c.x.t}@${c.a}`)}`}|${c.cell}`; // (its cable on its sheet)
      for (const c of cands) if (c.pin) { cabPinPut(c); const gk = gkOf(c), G = got.get(gk) || []; G.push({ al: c.al, m: c.m }); got.set(gk, G); } // ((beta 7.10, Drawing labels) the labels placed by hand first, each where it was put: its cable's label on its sheet there)
      for (const c of cands) {
        if (c.pin) continue; // ((beta 7.10, Drawing labels) placed by hand, above)
        const gk = gkOf(c), G = got.get(gk) || [], kS = `cab:${c.key}`, LS = LKI ? LKI[kS] : null; // ((beta 7.21, fast edits) a label kept: where it was, whatever else is on its sheet; one left off: left off)
        if (LS && LS.k === 'skip') { LKO[kS] = LS; continue; }
        if (!(LS && ['beside', 'small', 'leader', 'none'].includes(LS.k))) {
          if (G.length >= PER) { lkPut(kS, { k: 'skip' }); continue; } // (v2.42.26: as chosen, 3 by default)
          if (G.some((f0) => (f0.al != null && c.al != null ? Math.abs(c.al - f0.al) : dist2(f0.m, c.m)) < 500)) { lkPut(kS, { k: 'skip' }); continue; } } // (each 500 m or more along the cable from the others)
        c.st.last = null; cableLabels(c.lines, c.P, c.Q, (x) => x === c.x, c.st);
        if (c.st.last) { G.push({ al: c.al, m: c.m }); got.set(gk, G); }
      }
    }
    /* beta 6.6 (the owner: "under drawing style, let the user decide, off by default"): Drawing style › Loops at boxes and ODF entrances
       › Written: each loop the PMI counts at a handhole, manhole, service box or an ODF / site / ODC entrance (pts[].boxLoop, from the
       app) written beside its point ("20m LOOP"), where it covers nothing near it, inside the point's sheet; the written numbers then add
       up to the tables. Off (none given): not written, counted all the same. */
    { const BLp = pts.filter((p) => +p.boxLoop > 0 && Number.isFinite(+p.E) && Number.isFinite(+p.N)); let nBL = 0;
      for (const p of BLp) {
        const at = p.A || [p.E, p.N], txt = `${+(+p.boxLoop).toFixed(1)}m LOOP`, th = TIDY ? TS.id / kAt(at[0], at[1]) : IDS.h, w = arialW(txt, th) * 1.1, r0 = (TIDY ? 4 / kAt(at[0], at[1]) : 5) + th; let best = null;
        const kB = `bloop:${p.id}`, LB0 = lkGet(kB, at); // ((beta 7.21, fast edits) its place kept, with its point)
        if (LB0 && Array.isArray(LB0.v.q)) { const q = lkSh(LB0.v.q, LB0.d); best = { q, bx: Spots.box(q[0], q[1], w + th * 0.3, th * 1.3, 0), n: LB0.v.n }; }
        else for (const rr of [1, 1.5, 2.2, 3, 4]) { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), q = [at[0] + ux * (r0 * rr + Math.abs(ux) * w / 2), at[1] + uy * (r0 * rr + Math.abs(uy) * th * 0.65)], bx = Spots.box(q[0], q[1], w + th * 0.3, th * 1.3, 0);
            if (TIDY && !cellHolds(bx, p.E, p.N)) continue; const n = spots.hitsW(bx, W_IN) + rr * 0.001; if (!best || n < best.n) best = { q, bx, n }; if (n < 0.45) break; }
          if (best && best.n < 0.45) break; }
        if (!best) continue; lkPut(kB, { an: at, q: best.q, n: best.n }); owning(`loop:${p.id}`, 'loop', p, { at }, () => o.text(lay('PROPOSED LOOP'), best.q[0], best.q[1], th, txt, { ha: 1, va: 2, style: 'arial' })); spots.add([best.bx]); nBL++; // ((beta 7.11, Drawing tools) a loop at a box: its point's loop text)
      }
      if (BLp.length) rep.boxLoops = { written: nBL, of: BLp.length }; }
    const tight = (s) => { const P = byId.get(String(s.ia)), Q = byId.get(String(s.ib)); if (!P || !Q || !P.A || !Q.A) return 0; const ls = linesOf(s, laneInfo.get(K2(s.ia, s.ib))).filter((x) => x.t); return ls.reduce((t, x) => t + arialW(x.t, CL_TH, false), 0) / Math.max(4, geoOf(P, Q).L); };
    const tightC = new Map(spans.map((s) => [s, tight(s)])); // ((beta 7.21, fast edits) each span's measured once, not at every comparison: the same order, sooner)
    for (const s of spans.slice().sort((x, y) => tightC.get(y) - tightC.get(x))) { // the most crowded spans first
      const P = byId.get(String(s.ia)), Q = byId.get(String(s.ib)); if (!P || !Q || !P.A || !Q.A) continue;
      const { t, nl, sg: sgn, rd, m, L } = geoOf(P, Q);
      const ext = TIDY ? (() => { const rr = linesOf(s, laneInfo.get(K2(s.ia, s.ib))).map((x) => x.r); return { pole: (rr.length ? Math.min(...rr) : 0) - 0.75, road: (rr.length ? Math.max(...rr) : 0) + 0.75 }; })() : stFor(K2(s.ia, s.ib), linesOf(s, laneInfo.get(K2(s.ia, s.ib)))).ext; // (v2.42.25: the labels are placed above; the length beyond them. beta 4.8: Tidy: beside the cable, elsewhere along the span than its label)
      const txt = `${Number.isFinite(s.lenW) ? Math.round(s.lenW) : Math.round(s.len)}m${s.long ? ` (OVER ${job.maxSpan || 200}m)` : ''}`; // v2.39: whole metres, as the company's plans (v2.42.23: the length only) (beta 7.5 / 2.45.7: s.lenW from the app, the span's length with its span length allowance, the figure the PMI and the BOQ count; none given: as measured)
      // v2.34: one size and style for every span length of the drawing, along the cable, where it covers nothing (v2.42.24: smaller as needed)
      const SST = job.spanStyle || {}, th0 = TIDY ? TS.span(streetW(m), kAt(m[0], m[1])) : +SST.h > 0 ? +SST.h : Math.max(1.4, 2.0 * kG); let c = null, best = null; // (beta 4.3: the height of the drawing style; none set: as before)
      /* beta 6.4 (the owner: "span length on the dxf is shown but pdf do not have"): Tidy: a span's length is written inside the GEO sheet
         that holds the middle of its span (its own sheet, whose BOQ counts it), clear of the sheet's edge: a length across a sheet line was
         cut in two on both sheets' pages, and one beside a pole just over the line stood on the neighbour's page, away from most of its
         span. In another sheet only where its own has no free place, and never across a sheet line. */
      const ownC = TIDY ? (() => { for (const q of [m, P.A, Q.A]) { const k = key(ci(q[0]), cj(q[1])); if (used.has(k)) return [ci(q[0]), cj(q[1])]; } return [ci(m[0]), cj(m[1])]; })() : null;
      const inCellB = (bx, i, j, mg) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b2]) => { const x = bx.cx + bx.ux * bx.hw * a + bx.vx * bx.hh * b2, y = bx.cy + bx.uy * bx.hw * a + bx.vy * bx.hh * b2; return x >= gox + i * cell + mg && x <= gox + (i + 1) * cell - mg && y >= goy + j * cell + mg && y <= goy + (j + 1) * cell - mg; });
      const sheetW = (bx, th) => { if (!ownC) return 0; const mg = th * 0.4; if (inCellB(bx, ownC[0], ownC[1], mg)) return 0; const i = ci(bx.cx), j = cj(bx.cy); return used.has(key(i, j)) && inCellB(bx, i, j, mg) ? 0.5 : 50; }; // (another sheet: never "free"; across a sheet line: the last resort)
      const kSp = `span:${K2(s.ia, s.ib)}`, LSp = lkGet(kSp, m); // ((beta 7.21, fast edits) its place kept, with its span's middle)
      if (LSp && Array.isArray(LSp.v.q)) { const q = lkSh(LSp.v.q, LSp.d); c = { q, th: LSp.v.th, bx: (crowdAt(P) || crowdAt(Q) ? textBoxA : textBox)(q[0], q[1], LSp.v.th, txt, rd, 1, 2), n: LSp.v.n }; }
      else for (const es of [[0, 1.0, 2.0], [3.2, 4.6, 6.5], ...(crowdAt(P) || crowdAt(Q) ? [[8.5, 11, 14]] : [])]) { /* (v2.42.25: further out where none near the cable is free: a span with no label of its own no longer pushes it out; 2.44.12: at a crowded pole, further still) */
        for (const th of sizesDn(th0, Math.min(th0, TIDY ? th0 : 1.0))) { for (const e of es) for (const [f, side] of [[0, 1], [0, -1], [0.2, 1], [-0.2, 1], [0.2, -1], [-0.2, -1], [0.35, 1], [-0.35, 1], [0.35, -1], [-0.35, -1]]) {
            const rc = side > 0 ? ext.road + 0.6 + th / 2 + e : ext.pole - 0.6 - th / 2 - e, q = add2(add2(m, t, f * L), nl, rc * sgn), bx = (crowdAt(P) || crowdAt(Q) ? textBoxA : textBox)(q[0], q[1], th, txt, rd, 1, 2), n = spots.hitsW(bx, TIDY ? W_IN : W_LBL) + (e > 2 ? 0.01 : 0) + sheetW(bx, th);
            if (!best || n < best.n) best = { q, th, bx, n }; if (n < 0.45) { c = best; break; } }
          if (c) break; }
        if (c) break; }
      c = c || best; lkPut(kSp, { an: m, q: c.q, th: c.th, n: c.n }); if (ownC) { const w = sheetW(c.bx, c.th), SL = rep.spanLabels || (rep.spanLabels = { ownSheet: 0, otherSheet: 0, acrossLine: 0 }); SL[w === 0 ? 'ownSheet' : w < 1 ? 'otherSheet' : 'acrossLine']++; } // (beta 6.4)
      owning(`span:${K2(s.ia, s.ib)}`, 'span', null, { sp: [P, Q], key: K2(s.ia, s.ib) }, () => o.text(lay('Distance Data'), c.q[0], c.q[1], c.th, txt, { rot: rd, ha: 1, va: 2, style: 'arial', color: s.long ? 1 : +SST.color || null })); spots.add([c.bx]); spanLblAt.set(K2(s.ia, s.ib), c.q); // ((beta 7.11, Drawing tools) each span's length an element: span:<a>|<b>, its ids sorted)
    }
    /* beta 6.9 (the owner: "pull-off and cross-over labels must be small enough to read.. just a name above the drawing block is ok"):
       its name (PULL-OFF / CROSS-OVER, no number) in red, level, inside a dashed red bubble above its block, a short dashed tail from the
       bubble to the block's edge; as high as the red PROPOSED CLOSURE label, or the pole label's lines (Standard: the pole ID and clamp
       lines; Tidy: the block's smaller lines) where those are smaller; nudged left, right or up where something is there. */
    /* beta 7.4 / 2.45.6 (the owner's GEO sheet as a drafter finished it: no bubble, a small "PULL-OFF" right beside the square, "EXTENDED
       MESSENGER" along the messenger arm with no FOC, no lat / long): Plan style › Cables › Pull-off / cross-over name: Small text beside
       it (job.jnName 'text', the default): its name in red, level, as high as the poles' lat / long lines, right beside its block where it
       covers nothing (to its right, left, above or below, a little further where the corner is crowded); Dashed bubble ('bubble'): as
       beta 6.9. Either way each arm with no FOC on it says EXTENDED MESSENGER along it (parallel, as small, red, on layer MESSENGER),
       where it covers nothing; smaller on a short arm; none where even that does not fit along it. */
    { const JLT = ['DASHED', 'DASHED2', 'AERCA'].find((n) => S.ltypes.has(n)) || null, PST = job.poleStyle || {}, hI0 = +PST.idH > 0 ? +PST.idH : 2.2, hL0 = +PST.llH > 0 ? +PST.llH : 1.2, BUB = job.jnName === 'bubble';
      for (const { p, at, sz, J, arms } of jnDone) {
        const hClo = TIDY ? TS.id / kAt(at[0], at[1]) : IDS.h, hPole = TIDY ? TS.sm / kAt(at[0], at[1]) : Math.max(1.5 * hI0 / 2.2, hI0 * kG), th = Math.min(hClo, hPole);
        const hLL = TIDY ? TS.sm / kAt(at[0], at[1]) : Math.max(0.9 * hL0 / 1.2, hL0 * kG), r0 = sz / 2, ext = [];
        const extAll = () => { for (const a of arms) { if (a.foc) continue; // its EXTENDED MESSENGER along it (after its name: the name keeps its place by the block)
          const E = a.end, L = dist2(at, E), u = unit(at, E), rr = readable(deg(u)), ru = [Math.cos(rr * Math.PI / 180), Math.sin(rr * Math.PI / 180)], nv = [-ru[1], ru[0]], s0 = r0 + 0.4 * hLL, s1 = L - 0.6 * hLL, cs = []; // (along the arm: past the block, short of the pole's symbol)
          for (const k of [1, 0.85, 0.7]) { const ts = hLL * k, w = arialW('EXTENDED MESSENGER', ts) * 1.08; if (w > s1 - s0) continue;
            for (const f of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) { const m = Math.max(s0 + w / 2, Math.min(s1 - w / 2, f * L)); for (const [sd, g] of [[1, 0.35], [-1, 0.35], [1, 0.9], [-1, 0.9]]) {
              const q = add2(add2(at, u, m), nv, sd * (0.3 + ts * (0.5 + g))), bx = Spots.box(q[0], q[1], w + ts * 0.2, ts * 1.2, rr);
              cs.push({ q, ts, rr, boxes: [bx], cost: (1 - k) * 100 + Math.abs(f - 0.5) * 4 + (g > 0.5 ? 2 : 0) + (sd < 0 ? 0.5 : 0) + (cellHolds(bx, at[0], at[1]) ? 0 : 50) }); } } }
          const c = cs.length ? lkPick(`msgtext:${p.id}:${a.id}`, cs, () => pickC(spots, cs, W_LBL)) : null; if (!c) { ext.push({ id: a.id, none: true }); continue; } // ((beta 7.21, fast edits) its place kept)
          owning(`msgtext:${p.id}:${a.id}`, 'msgtext', p, { at: c.q }, () => o.text('MESSENGER', c.q[0], c.q[1], c.ts, 'EXTENDED MESSENGER', { rot: c.rr, ha: 1, va: 2, style: 'arial', color: 1 })); spots.add(c.boxes, 'label'); // ((beta 7.12, Drawing edit) an element: msgtext:<its pull-off>:<the pole>)
          ext.push({ id: a.id, at: c.q.map((v) => +v.toFixed(2)), rot: +c.rr.toFixed(2), h: +c.ts.toFixed(3), over: (c.n || 0) >= 1 }); } };
        if (!BUB) { // its name, small, right beside its block
          const txt = J.w, ts = hLL, w = arialW(txt, ts) * 1.08, cands = [];
          [0.3, 0.8, 1.6, 2.8, 4.5].forEach((gg, i) => { const g = gg * ts; [[r0 + g, 0, 0], [-(r0 + g), 0, 2], [r0 + g, r0 + ts * 0.65, 0], [r0 + g, -(r0 + ts * 0.65), 0], [-(r0 + g), r0 + ts * 0.65, 2], [-(r0 + g), -(r0 + ts * 0.65), 2], [0, r0 + g + ts * 0.65, 1], [0, -(r0 + g + ts * 0.65), 1]].forEach(([dx, dy, ha], k) => {
            const x = at[0] + dx, y = at[1] + dy, bx = Spots.box(x + (ha === 0 ? w / 2 : ha === 2 ? -w / 2 : 0), y, w + ts * 0.3, ts * 1.25, 0); cands.push({ x, y, ha, boxes: [bx], cost: i * 10 + k + (cellHolds(bx, at[0], at[1]) ? 0 : 100) }); }); });
          const c = lkPick(`jn:${p.id}`, cands, () => pickC(spots, cands, W_LBL)); // ((beta 7.21, fast edits) its place kept)
          owning(...partOwn(`idt:${p.id}`, 'idtext', p, `pole:${p.id}`, 'pole'), () => o.text(J.b, c.x, c.y, ts, txt, { ha: c.ha, va: 2, style: 'arial', color: 1 })); spots.add(c.boxes, 'label'); extAll(); // ((beta 7.11, Drawing tools) its name with its block) ((beta 7.22, parts) an item of its own)
          (rep.jn || (rep.jn = [])).push({ id: String(p.id), el: p.el, text: txt, mode: 'text', h: +ts.toFixed(3), hLL: +hLL.toFixed(3), at: [c.x, c.y].map((v) => +v.toFixed(2)), ha: c.ha, poles: (p.att || []).map(String), arms, ext, over: (c.n || 0) >= 1 });
          continue;
        }
        const txt = J.w, w = arialW(txt, th) * 1.08, ea = w * 0.62 + th * 0.6, eb = th * 1.08, cands = [];
        const tailOf = (c) => { const e = add2(at, unit(at, c), r0 * 1.05), t0 = Math.atan2((e[1] - c[1]) / eb, (e[0] - c[0]) / ea); return { e, s: [-0.3, 0.3].map((dt) => [c[0] + ea * Math.cos(t0 + dt), c[1] + eb * Math.sin(t0 + dt)]) }; };
        for (const up of [0.9, 1.8, 3, 4.5, 6.5, 9]) for (const f of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { // (beta 7.1: further up and aside where the corner is crowded)
          const c = [at[0] + f * ea, at[1] + r0 + up * th + eb], T = tailOf(c), m = [(T.s[0][0] + T.s[1][0]) / 2, (T.s[0][1] + T.s[1][1]) / 2], bx = Spots.box(c[0], c[1], 2 * ea, 2 * eb, 0);
          const tl = dist2(m, T.e) - 1.5 * th, tq = add2(m, unit(m, T.e), Math.max(0, tl)); // (its tail up to near the block: where it meets the block, the cable and the messengers are there anyway)
          cands.push({ c, T, cost: up * 0.02 + Math.abs(f) * 0.01 + (cellHolds(bx, at[0], at[1]) ? 0 : 5), boxes: [bx, ...(tl > 0.2 ? [Spots.box((m[0] + tq[0]) / 2, (m[1] + tq[1]) / 2, tl, 0.3, deg([T.e[0] - m[0], T.e[1] - m[1]]))] : [])] }); }
        const c = lkPick(`jn:${p.id}`, cands, () => pickC(spots, cands, W_LBL)), dash = { color: 1, lwt: 18, ...(JLT ? { lt: JLT, lts: +(th * 1.2).toFixed(3), gen: true } : {}) }; // ((beta 7.21, fast edits) its place kept)
        owning(...partOwn(`idt:${p.id}`, 'idtext', p, `pole:${p.id}`, 'pole'), () => { // ((beta 7.11, Drawing tools) its bubble with its block) ((beta 7.22, parts) its name in its bubble an item of its own)
          o.lwpoly(J.b, Array.from({ length: 48 }, (_, k) => [c.c[0] + ea * Math.cos(k * Math.PI / 24), c.c[1] + eb * Math.sin(k * Math.PI / 24)]), { ...dash, closed: true }); // the bubble
          o.lwpoly(J.b, [c.T.s[0], c.T.e, c.T.s[1]], dash); // its tail, to the block's edge
          o.text(J.b, c.c[0], c.c[1], th, txt, { ha: 1, va: 2, style: 'arial', color: 1 }); }); spots.add(c.boxes, 'label'); extAll();
        (rep.jn || (rep.jn = [])).push({ id: String(p.id), el: p.el, text: txt, mode: 'bubble', h: +th.toFixed(3), hClo: +hClo.toFixed(3), hPole: +hPole.toFixed(3), at: c.c.map((v) => +v.toFixed(2)), ea: +ea.toFixed(2), eb: +eb.toFixed(2), lt: JLT, poles: (p.att || []).map(String), arms, ext, over: (c.n || 0) >= 1 });
      } }
    // v2.42.11: each tower, its name beside the tower where it covers nothing (the cable, the road lines, the poles, their labels,
    // the span lengths), inside the tower's GEO sheet. v2.42.13: its box as wide as AutoCAD draws it (Arial bold at the attribute's
    // width factor; it was narrower, so a name was put over the cable and the road), more places round the tower (beside it at every
    // height, above and below it ending at its middle or its sides, further out), and smaller where none is free (3, 2.4, 2, 1.6 m);
    // the place covering least only when no size has a free one
    const SITE_W = (t) => (t === 'road' ? 0.5 : t === 'cable' ? 3 : 4);
    const attW = (bn, tag) => { const b = S.blocks.get(bn), df = b && b.ents.find((e) => typ(e) === 'ATTDEF' && get(e, 2) === tag); const w = df ? parseFloat(get(df, 41, '1')) : 1; return Number.isFinite(w) && w > 0 ? w : 1; };
    const inCellBox = (b, E, N) => { // the box's corners inside the GEO cell of the point (2 m in)
      const ci = Math.floor((E - gox) / cell), cj = Math.floor((N - goy) / cell), W = [gox + ci * cell + 2, goy + cj * cell + 2, gox + (ci + 1) * cell - 2, goy + (cj + 1) * cell - 2];
      return [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, c]) => { const x = b.cx + b.ux * b.hw * a + b.vx * b.hh * c, y = b.cy + b.uy * b.hw * a + b.vy * b.hh * c; return x >= W[0] && x <= W[2] && y >= W[1] && y <= W[3]; });
    };
    for (const { p: p0, bn } of siteLate) {
      const W0 = tw(p0), K = W0.k, p = { ...p0, E: W0.ax, N: W0.ay }; // beta 3.7: the tower where it is drawn (its name round it)
      const nm = String(p.siteName || p.poleId || ''), pla = String(p.plaId || ''); let attrs = /** @type {any} */ ({ BTS_NAME: '', PLA_ID: '' }), onTower = null;
      if (nm && job.siteName === 'on') { // beta 3.8: on the tower's lower body, on a mask (the drawing's background in CAD, white on the PDF), as wide as the tower allows; the block's attributes keep them, hidden
        const nb = towerNameBox(p0, W0), { h, hp, two, cy, yN, yP } = nb, col = pinColor(p), op = { style: 'arial', att: 5, canvas: 1.25, ...(col != null ? { color: col } : {}) };
        onTower = () => { o.mtext(lay('X-BTS'), p.E, yN, h, `{\\fArial|b1|i0|c0|p34;${mtextEsc(nm)}}`, op); if (two) o.mtext(lay('X-BTS'), p.E, yP, hp, mtextEsc(pla), op); }; // (drawn after the tower: its mask hides the tower's lines under it)
        spots.add(Spots.box((nb.box[0] + nb.box[2]) / 2, (nb.box[1] + nb.box[3]) / 2, nb.box[2] - nb.box[0], nb.box[3] - nb.box[1], 0), 'label:site');
        attrs = { BTS_NAME: { v: nm, x: p.E, y: yN, h, ha: 1, va: 2, hidden: true }, PLA_ID: { v: pla, x: p.E, y: yP, h: hp, ha: 1, va: 2, hidden: true } };
        nInCell++; (rep.siteOnTower = rep.siteOnTower || []).push({ id: String(p0.id), h: +h.toFixed(2), at: [+p.E.toFixed(2), +cy.toFixed(2)] });
      }
      { /* beta 7.4 / 2.45.6 (the owner's GEO sheet as a drafter finished it: the tower's name under it, its lat / long under the name; the
           app had written a tower's longitude alone at the sheet's top edge and another's lat / long in the middle of the route): its
           name, PLA ID and lat / long one group (see siteGrp; On the tower: its lat / long only), in the room kept under it (Bottom, the
           default; Top: above it; Side: beside it, the side away from its ODF first), else the next free place round it, wholly inside
           its tower's GEO sheet; smaller where none is free at its size; the place covering least only where none is free at all. */
        const X = 12.4 * K, Y = 48 * K, SN = ['top', 'side', 'bottom', 'on'].includes(job.siteName) ? job.siteName : 'bottom', oSide = [...odfMoved.values()].filter((m) => m.T === p0).map((m) => m.side);
        const wfN = attW(bn, 'BTS_NAME'), wfP = attW(bn, 'PLA_ID'), away = (x) => (oSide.includes('left') ? (x < 0 ? 1 : 0) : oSide.includes('right') ? (x > 0 ? 1 : 0) : 0), all = []; let c = null;
        const grpBoxes = (G, x, y0, ha) => { let y = y0; return G.rows.map((r) => { const w = arialW(r.s, r.h, !!r.bold) * (r.k === 'name' ? wfN : r.k === 'pla' ? wfP : 1) * 1.08 + r.h * 0.3, ym = y - r.h * 0.725; y -= r.h * 1.45; return Spots.box(x + (ha === 0 ? w / 2 : ha === 2 ? -w / 2 : 0), ym, w, r.h * 1.3, 0); }); };
        const kSG = `sitelbl:${p0.id}`, LSG = lkGet(kSG, [p.E, p.N]); let sgIn = false; // ((beta 7.21, fast edits) its place kept, with its tower: its size (f), where, which way)
        if (LSG && Number.isFinite(LSG.v.f) && Number.isFinite(LSG.v.x)) { const G = siteGrp(p0, W0, LSG.v.f), x = LSG.v.x + LSG.d[0], y = LSG.v.y + LSG.d[1]; c = { x, y, ha: LSG.v.ha, fm: LSG.v.fm, G, f: LSG.v.f, boxes: LSG.v.none ? [] : grpBoxes(G, x, y, LSG.v.ha), ex: LSG.v.ex, ...(LSG.v.none ? { none: true } : {}), ...(LSG.v.n != null ? { n: LSG.v.n } : {}) }; sgIn = !!LSG.v.inC; }
        else for (const f of [1, 0.85, 0.7]) {
          const G = siteGrp(p0, W0, f), g = G.g, at = [], dB = oSide.includes('below') ? 9 / NU : 0; // [x (its middle, or its edge toward the tower), y (its top), ha, family]
          [0, 3, 6, 10].forEach((ex) => [0, 0.45, -0.45, 0.8, -0.8].forEach((s) => at.push([s * X, -g - dB - ex / NU, 1, 'bottom', ex])));
          [0, 5, 10].forEach((ex) => [0, 0.45, -0.45].forEach((s) => at.push([s * X, Y + g + G.H + ex / NU, 1, 'top', ex])));
          [0, 6, 12].forEach((ex) => [0.3, 0.5, 0.15, 0.7, 0.9].forEach((fy) => [1, -1].forEach((sd) => at.push([sd * (X + g + ex / NU), fy * Y + G.H / 2, sd > 0 ? 0 : 2, 'side', ex]))));
          const famK = (fm) => (fm === (SN === 'on' ? 'bottom' : SN) ? 0 : fm === 'bottom' ? 15 : fm === 'side' ? 20 : 30); // (its own place first (a little further out too), then under it, beside it, above it)
          const cs = at.map(([dx, dy, ha, fm, ex], k) => { const x = p.E + dx, boxes = grpBoxes(G, x, p.N + dy, ha);
            return { x, y: p.N + dy, ha, fm, G, f, boxes, ex, cost: famK(fm) + ex * 2 + (fm === 'side' ? away(dx) * 6 : 0) + k * 0.01 + (1 - f) * 400 }; }).filter((x) => x.boxes.every((bx) => inCellBox(bx, p.E, p.N)));
          cs.sort((u, v) => u.cost - v.cost); all.push(...cs);
          const hits = (x, W) => x.boxes.reduce((t, bx) => t + spots.hitsW(bx, W), 0), ROAD_OK = (t) => (t === 'road' ? 0 : SITE_W(t));
          c = cs.find((x) => !famK(x.fm) && !hits(x, SITE_W)) || cs.find((x) => x.ex <= 6 && !hits(x, SITE_W)) || cs.find((x) => x.ex <= 6 && !hits(x, ROAD_OK)) || cs.find((x) => !hits(x, SITE_W)); // (its own place, a little further out too; else right by the tower, across a road edge line rather than further away)
          if (c) break;
        }
        if (LSG && c) { if (sgIn && !c.G.onT) nInCell++; }
        else if (c) { sgIn = true; if (!c.G.onT) nInCell++; } else c = all.length ? pickC(spots, all, SITE_W) : (() => { const G = siteGrp(p0, W0); return { x: p.E, y: p.N - G.g, ha: 1, fm: 'bottom', G, f: 1, boxes: [], none: true }; })(); // (none free: the place covering least; none inside the sheet: under it)
        lkPut(kSG, { an: [p.E, p.N], f: c.f, x: c.x, y: c.y, ha: c.ha, fm: c.fm, ex: c.ex, inC: sgIn, ...(c.none ? { none: true } : {}), ...(c.n != null ? { n: c.n } : {}) });
        spots.add(c.boxes, 'label:site');
        const at2 = (c.ha === 0 ? 1 : c.ha === 2 ? 3 : 2), rowY = []; { let y = c.y; for (const r of c.G.rows) { rowY.push(y); y -= r.h * 1.45; } }
        const ri = (k) => c.G.rows.findIndex((r) => r.k === k), iN = ri('name'), iP = ri('pla'), iL = ri('lat');
        if (!c.G.onT) attrs = { BTS_NAME: iN >= 0 ? { v: nm, x: c.x, y: rowY[iN] - c.G.rows[iN].h * 0.725, h: c.G.rows[iN].h, ha: c.ha, va: 2 } : '', PLA_ID: iP >= 0 ? { v: pla, x: c.x, y: rowY[iP] - c.G.rows[iP].h * 0.725, h: c.G.rows[iP].h, ha: c.ha, va: 2 } : '' };
        owning(...llPart(p0, `site:${p0.id}`, 'sitedetails', `sitelbl:${p0.id}`), () => o.mtext(lay('LATLONG'), c.x, rowY[iL], c.G.rows[iL].h, llMt(p0), { style: '样式 1', att: at2, ls: 0.87, color: +(job.poleStyle || {}).llColor || null }));
        (rep.siteGroups || (rep.siteGroups = [])).push({ id: String(p0.id), place: c.fm, x: +c.x.toFixed(2), top: +c.y.toFixed(2), h: c.G.rows.map((r) => +r.h.toFixed(2)), tower: [+p.E.toFixed(2), +p.N.toFixed(2), +K.toFixed(4)], over: c.n || 0 });
      }
      owning(`site:${p0.id}`, 'site', p0, { status: { now: (p0.status === 'Proposed' || p0.status === 'New') ? 'proposed' : 'existing', field: 'status' } }, () => o.insert(lay('X-BTS'), bn, p.E, p.N, { scale: 2.4 * K, attrs, attrColor: pinColor(p) })); retag(`site:${p0.id}`, `sitelbl:${p0.id}`, 'sitedetails', p0, visAtt); if (onTower) owning(`sitename:${p0.id}`, 'sitename', p0, null, onTower); // (beta 3.8: the name on it, after it) ((beta 7.11, Drawing tools) the tower, its details (its name and PLA ID beside it, its lat / long) and its name on it: three elements)
      const kTL = o.model.length; if (W0.moved) owning(`site:${p0.id}`, 'site', p0, null, () => { // beta 3.7: a thin line from the site's point to its tower, and a small mark at the point (in the tower's colour)
        const col = pinColor(p0) != null ? pinColor(p0) : (p0.status === 'Proposed' || p0.status === 'New') ? 1 : 5, AG = arrowOf.get(p0);
        /* ((beta 7.25, tower arrow) its arrow (or its line) an item of its own, tarr:<siteId>, the part of its tower: its tail where the plan starts it by the tower
           (it goes with the tower), else where the user put it (pins from: from the point); its tip at the point, else where the user put it (to); its bend the plan's,
           else the user's (bend); its width times the user's (style scale; a line: its weight, style lw, below). Its mark at the point stays the tower's. */
        const aid = `tarr:${p0.id}`, AP = arwPin(aid), ws = arwWidth(aid), an = [p0.E, p0.N], AA = AP && AP.from ? [an[0] + AP.from[0], an[1] + AP.from[1]] : null, AB = AP && AP.to ? [an[0] + AP.to[0], an[1] + AP.to[1]] : null;
        if (AG) { const ac = job.towerArrowColor === 0 ? col : Number.isInteger(job.towerArrowColor) && job.towerArrowColor > 0 && (job.towerArrowColor < 256 || job.towerArrowColor >= TC0) ? job.towerArrowColor : 7; // beta 3.8: the curved arrow, filled (7: white in CAD, black on the PDF)
          const A = AA || AG.A, B = AB || AG.B, bend = AP && AP.bend != null ? AP.bend : AG.bend, C = AA || AB || (AP && AP.bend != null) ? arwC(A, B, bend) : AG.C, G = AA || AB || (AP && AP.bend != null) || ws !== 1 ? arwShape(C === AG.C ? AG.P : arwPts(A, B, C), W0.k, ws) : AG;
          own(aid, 'towerarrow', p0, { arw: { A, B, C, bend, line: false, K: W0.k, ws, set: { from: !!AA, to: !!AB, bend: !!(AP && AP.bend != null) }, auto: { A: AG.A, B: AG.B, C: AG.C, bend: AG.bend } } });
          owning(...partOwn(aid, 'towerarrow', p0, `site:${p0.id}`, 'site'), () => { G.quads.forEach((q) => o.solid(lay('X-BTS'), q, { color: ac })); o.solid(lay('X-BTS'), G.head, { color: ac }); });
          (rep.towerArrows = rep.towerArrows || []).push({ id: String(p0.id), color: ac, pieces: G.quads.length + 1, from: AG.from.map((v) => +v.toFixed(2)) }); }
        else { const L0 = towerLead(p0, W0), q = AA || L0[1], tp = AB || an, dd = Math.hypot(q[0] - tp[0], q[1] - tp[1]), e = dd > 1.8 ? 0.9 / dd : 0, L1 = AA || AB ? [[tp[0] + (q[0] - tp[0]) * e, tp[1] + (q[1] - tp[1]) * e], q] : L0; // (the line: from 0.9 m out of its tip to its tail, as towerLead)
          own(aid, 'towerarrow', p0, { arw: { A: q, B: tp, line: true, L: L1, set: { from: !!AA, to: !!AB, bend: false }, auto: { A: L0[1], B: an, L: L0 } } }); owning(...partOwn(aid, 'towerarrow', p0, `site:${p0.id}`, 'site'), () => o.lwpoly(...ldr(lay('X-BTS'), L1))); }
        o.circle(lay('X-BTS'), p0.E, p0.N, 0.9, { color: col });
      });
      o.model.slice(kTL).forEach((r) => LEAD.add(r)); // ((beta 7.11, Drawing tools) its line or arrow to its point: stays at the point)
    }
    // v2.42.26: each ODF, its label beside it (outside the tower) where it covers nothing: its ID, with its size (job.odfLbl 'size', the
    //           default) and connector ('conn'); 'id': the ID only
    for (const { p, isNew } of odfLate) {
      const mv = odfMoved.get(p), id = String(p.poleId || ''), sz = job.odfLbl === 'id' ? '' : [p.odfSz ? `${p.odfSz} ODF` : '', job.odfLbl === 'conn' ? p.odfConn || '' : ''].filter(Boolean).join(' ');
      const th = Math.min(2.4, Math.max(1.4, IDS.h * 0.8)), r = 5.6, out = mv ? (mv.side === 'left' ? -1 : mv.side === 'right' ? 1 : 0) : 0, cand = [];
      const LB = id || sz ? llBlk(p) : null, llT = (x, y) => [x, y - (sz ? th * 1.5 : 0) - th / 2 - LLG * th]; // ((beta 7.16, Fixes) its lat / long right under its label: llT, the top of its first line; above the ODF, the label that much higher)
      const add = (x, y, ha, cost) => { const boxes = [textBox(x, y, th, id || ' ', 0, ha, 2)]; if (sz) boxes.push(textBox(x, y - th * 1.5, th, sz, 0, ha, 2)); if (LB) boxes.push(llBox(LB, llT(x, y), ha + 1, [1, 0])); cand.push({ q: [x, y], ha, boxes, cost }); };
      if (out) add(p.E + out * (r + 0.8), p.N + (sz ? th * 0.75 : 0), out > 0 ? 0 : 2, 0);
      add(p.E, p.N - r - 0.8 - th * 0.6, 1, 1); add(p.E, p.N + r + 0.8 + (sz ? th * 2.1 : th * 0.6) + (LB ? LLG * th + LB.H : 0), 1, 2); add(p.E + (out || 1) * -1 * (r + 0.8), p.N + (sz ? th * 0.75 : 0), (out || 1) < 0 ? 0 : 2, 3);
      for (const dd of [4, 8]) { add(p.E, p.N - r - 0.8 - th * 0.6 - dd, 1, 4 + dd); if (out) add(p.E + out * (r + 0.8 + dd), p.N + (sz ? th * 0.75 : 0), out > 0 ? 0 : 2, 4 + dd); }
      const c = id || sz ? lkPick(`odf:${p.id}`, cand, () => pickC(spots, cand, SITE_W)) : null; if (c) spots.add(c.boxes, 'label:odf'); // ((beta 7.21, fast edits) its place kept)
      if (c && LB) llAt.set(p, { at: llT(c.q[0], c.q[1]), att: c.ha + 1, dir: null, own: llPart(p, `site:${p.id}`, 'sitedetails', `sitelbl:${p.id}`) }); // ((beta 7.16, Fixes) written in step 11) ((beta 7.22, parts) its own item)
      const attrs = c ? { HST_NAM: { v: id, x: c.q[0], y: c.q[1], h: th, ha: c.ha, va: 2 }, HST_COD: { v: sz, x: c.q[0], y: c.q[1] - th * 1.5, h: th, ha: c.ha, va: 2 }, HST_LET: 'H' } : { HST_NAM: id, HST_COD: '', HST_LET: 'H' };
      owning(`site:${p.id}`, 'site', p, { status: { now: isNew ? 'proposed' : 'existing', field: 'status' } }, () => o.insert(isNew ? lay('P-HOST') : lay('X-HOST'), isNew ? 'P-HOST' : 'X-HOST', p.E, p.N, { scale: 0.28, attrs, attrColor: pinColor(p) }));
      retag(`site:${p.id}`, `sitelbl:${p.id}`, 'sitedetails', p, (r) => visAtt(r) && ['HST_NAM', 'HST_COD'].includes(get(r, 2))); // ((beta 7.11, Drawing tools) the ODF and its label: two elements)
      if (job.debug) (rep.odfLabels = rep.odfLabels || []).push({ id, sz, at: c ? c.q : null, boxes: c ? c.boxes.map((b) => [b.cx, b.cy, b.hw, b.hh]) : [] });
    }
    // 10. the cable's name: after the street names (v2.39.1), see below
    // the photo of each pole right beside it, upright (v2.32: instead of the pole number). v2.34: every photo one size, no line
    // to the pole, covering nothing (labels, cable, road lines, symbols, other photos); when too many find no free place, all the
    // photos are made smaller (twice at most). A pole without a photo keeps its number in a circle.
    // v2.40: which points get a photo or a number (job.marks: the app's choice, e.g. only the PLDT poles for an RTA application, or the
    //        poles and the other points: handholes, the ODC…); numbered along the route, counting only those. Without job.marks: every pole.
    const markIds = Array.isArray(job.marks) ? new Set(job.marks.map(String)) : null;
    const markable = (p) => !!p && !p.onPole && (markIds ? markIds.has(String(p.id)) : p.el === 'Pole');
    const markOrder = []; { const seenM = new Set(), take = (p) => { if (markable(p) && !seenM.has(p)) { seenM.add(p); markOrder.push(p); } };
      chains.slice().sort((x, y) => (y.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0) - (x.ids.some((id) => (byId.get(id) || {}).el === 'Site' || (byId.get(id) || {}).el === 'ODF') ? 1 : 0))
        .forEach((ch) => startOf(ch).forEach((id) => take(byId.get(id))));
      pts.forEach(take); }
    markOrder.forEach((p, i) => { const g = job.seqOf && job.seqOf[String(p.id)]; p.seq = g != null && g !== '' ? g : i + 1; }); // v2.42.18: the app's pole numbers (as in its CSV)
    const anchors = [...new Set([...poleOrder, ...markOrder])]; // a photo nearer its own point than any pole or other marked point
    /* (beta 7.20, Drawing) nearer another anchor than its own point p (less 1 m) — anchors.some((x) => x !== p && dist2(x.dp, q) < dist2(p.dp, q) - 1) — with the
       anchors looked up from the squares round q (ANC: 25 m squares of their places, made at each photo placing) instead of all of them (on 800 poles a
       sixth of the build); the same answer: only an anchor within that distance of q can be nearer, and its square and the one round it are looked at */
    let ANC = null; const ancMk = () => { const G = new Map(), C = 25; for (const x of anchors) { const k = `${Math.floor(x.dp[0] / C)},${Math.floor(x.dp[1] / C)}`; (G.get(k) || G.set(k, []).get(k)).push(x); } ANC = { G, C }; };
    const ancNearer = (p, q) => { const r = dist2(p.dp, q) - 1; if (!(r > 0)) return false; const { G, C } = ANC, i0 = Math.floor((q[0] - r) / C) - 1, i1 = Math.floor((q[0] + r) / C) + 1, j0 = Math.floor((q[1] - r) / C) - 1, j1 = Math.floor((q[1] + r) / C) + 1;
      if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 4 * G.size + 16)) return anchors.some((x) => x !== p && dist2(x.dp, q) < r); // (far out: all of them, as before)
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const L = G.get(`${i},${j}`); if (L) for (const x of L) if (x !== p && dist2(x.dp, q) < r) return true; }
      return false; };
    // v2.41: job.markMode 'photo' (a point without a photo shows its number), 'num' (numbers only) or 'both' (beta 4.1: each point's number
    // beside it as for numbers only, and its photo as for photos only); the number in the user's style (NS: colour, size, circle, distance, leader line, where)
    const markMode = job.markMode || (job.markNum ? 'num' : 'photo');
    const photos = markMode === 'num' ? {} : job.photos || {}, havePhotos = Object.keys(photos).length > 0, photoLayer = havePhotos ? (addLayer(d, S, 'G-ESAA POLE PHOTO', 7), 'G-ESAA POLE PHOTO') : null;
    const ANG = []; for (let a = -165; a <= 180; a += 15) ANG.push(a);
    ANG.sort((x, y) => Math.abs(Math.abs(x) - 80) - Math.abs(Math.abs(y) - 80)); // beside the label first, not over it or the road
    const ANG_OUT = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75, 90, -90, 120, -120, 150, -150, 180]; // straight out from the road first
    const numD = (p) => Math.max(NS.d, String(p.seq).length * NS.h * CHW + NS.h * 0.6); // the number's circle (wider for a long number)
    const numF = (p) => (TIDY ? Math.min(TS.l1 / NS.h / kAt(p.dp[0], p.dp[1]), (p.el === 'Pole' ? streetW(p.dp) : Math.min(streetW(p.dp), 0.85 * wMed)) / numD(p) || 1) : 1); // (beta 4.8: as a pole's number in its label, at most as wide as the street) // (and on a finer grid, as much smaller) // beta 4.8: Tidy: the circle at most as wide as the street, its number as much smaller
    /* (beta 7.13, Drawing fixes) the owner (after beta 7.12): "Pole Numbering when moved generates a shadow and sometimes automaticall reduce. this should not be".
       In Tidy a pole's number placed by hand was drawn on its own at numF's size: its circle from the number style (NS.d over NS.h, e.g. 2.33 or 1.75 times its
       height) where its block makes it 2.1 times its block's first line, so it came out smaller (or larger) once moved; and its dark shadow kept the full
       number's offset (NS.h × 0.08) under a number a third as high: a dark copy beside it. Now it keeps the size it has in its block (as badgeSize makes it:
       as high as the block's first line, the circle at most as wide as the street) and its shadow sits under it, 0.08 of its own height off, as in the block.
       null: no block (Standard; a point that is not a pole): numF's size, as before. */
    const numBlk = (p) => {
      const T = TIDY ? tidyNumPin.get(p) : null; if (!T) return null; const sq = String(p.seq), wl = streetW(p.dp);
      let hn = T.h, d = NS.d > 0 ? Math.max(sq.length * hn * CHW + hn * 0.6, 2.1 * hn) : sq.length * hn * CHW; if (wl > 0 && d > wl) { hn *= wl / d; d = wl; }
      return { h: hn, d: NS.d > 0 ? d : 0, nd: NS.d > 0 ? d : sq.length * hn * CHW + hn * 0.6 }; // (h: its text's height, d: its circle (0: none), nd: its box)
    };
    const RING = []; for (let a = 0; a < 360; a += 30) RING.push([Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)]); RING.push([0, 0]);
    // Drawing style › Photos (job.photoStyle.size): the long side of every photo in metres where the poles stand 25 m apart or more
    // (none set: 18 m, as before); where they stand closer, smaller as before (to two thirds), and smaller again where too many find no room
    const PH_STEPS = [0.85, 0.7, 0.58, 0.48, 0.4, 0.33, 0.27, 0.22, 0.18, 0.15, 0.12, 0.1]; // beta 6.7: a photo with no room at its size anywhere near its pole: these steps smaller, the first that fits
    const MARK_USUAL = 3.5; // v2.41.1: how far (in cost) from its usual place a photo or number may go in the first round
    const MARK_PHI = 70, NUM_PHI = 80; // v2.41.1: a pole's photo 70° round from straight out toward the homing (beside its label), a number 80° (its leader line under the label)
    let nNoRoom = 0; // v2.42.26: photos with no room anywhere, shown as their number
    const placePhotos = (Lp) => {
      ancMk(); const mark = spots.list.length, out = [], left = [], shrunk = []; let miss = 0, drop = 0; nNoRoom = 0; /* (beta 6.7: shrunk, the photos drawn smaller) */ // (beta 4.1: drop = photos left out in photo + number; beta 4.8: left, Tidy's photos with no free place)
      for (const it of pinAt.values()) if (it.kind === 'number') { // ((beta 7.10, Drawing labels) the numbers placed by hand first, at their size: their places were taken at the start, as large as they could be)
        pinFree(it); const Z = numBlk(it.p), N = numPinGeo(it.p, it.q, Z ? Z.nd : numD(it.p) * numF(it.p)); pinHold(it, N.boxes, 'num'); it.N = N; // ((beta 7.13, Drawing fixes) Tidy: at its block's size)
        if (N.lead) { const n1 = spots.list.length; spots.line(N.lead, 0.4); spots.list.slice(n1).forEach((b) => { b.pw = PIN_W; if (TIDY) b.tag = 'lead'; }); it.res.push(...spots.list.slice(n1)); }
      }
      const setup = (p, noPh) => {
        const ph = noPh ? null : photos[p.id] || photos[String(p.id)], nd = ph ? 0 : numD(p) * numF(p);
        const LpK = TIDY ? Lp / kAt(p.dp[0], p.dp[1]) : Lp, w = ph ? (ph.px >= ph.py ? LpK : LpK * ph.px / ph.py) : nd, h = ph ? (ph.px >= ph.py ? LpK * ph.py / ph.px : LpK) : nd; // (beta 4.8: Tidy: on a finer grid, as much smaller)
        const out1 = !ph && NS.place === 'out' && p.td, base = out1 ? [-p.td[0], -p.td[1]] : p.ov || [1, 0], angs = out1 ? ANG_OUT : ANG;
        const gaps = ph ? [0.8, 2.5, 5, 8, 12, 17] : [NS.g, NS.g + 1.5, NS.g + 3.5, NS.g + 6, NS.g + 10, NS.g + 15].map((g) => Math.max(0.3, g));
        // v2.41.1: a pole's photo or number in the same place at every pole where there is room: in the pole's frame (see step 8), on the
        //          side away from the road, beside its label toward the homing (or straight out, as chosen); a little further out before
        //          it is turned, turned before it goes to the label's other side, never across the road unless nothing else is free
        const mkTries = () => { const tries = []; // ((beta 7.21, fast edits) made when it is looked for: none for a place kept)
        if (p.on) {
          const phi0 = !ph && NS.place === 'out' ? 0 : ph ? -MARK_PHI : -NUM_PHI, g0 = gaps[0];
          for (const gap of gaps) for (let k = -11; k <= 12; k++) { const f = ((phi0 + k * 15 + 540) % 360) - 180;
            const dv = (x) => Math.abs(((f - x + 540) % 360) - 180), ang = phi0 ? Math.min(dv(phi0) / 15 * 1.5, 4 + dv(-phi0) / 15 * 1.5) : dv(0) / 15 * 1.5 + (f > 0 ? 0.4 : 0); // (straight out: turned toward the homing rather than away)
            const r = f * Math.PI / 180; tries.push({ u: [p.on[0] * Math.cos(r) + p.fw[0] * Math.sin(r), p.on[1] * Math.cos(r) + p.fw[1] * Math.sin(r)], gap, cost: ang + (gap - g0) * 0.3 + (Math.abs(f) > 100 ? 5 : 0) });
          }
          if (ph && p.lblDir) { // beta 3.4: a photo past its label: the pole, then its ID and details, then the photo (never beside the pole)
            tries.length = 0;
            const ov = p.lblDir, eo = (w * Math.abs(ov[0]) + h * Math.abs(ov[1])) / 2;
            for (const gap of [0.8, 2, 3.5, 5.5, 8, 11]) for (const ds of [0, 2, -2, 4, -4, 7, -7]) {
              const q = add2(add2(p.dp, ov, p.lblFar + gap + eo), p.fw, p.lblMid + ds); tries.push({ q, u: unit(p.dp, q), gap, cost: gap * 0.3 + Math.abs(ds) * 0.3 });
            }
            // beta 7.4 / 2.45.6 (the drafter put each photo right beside its pole, no line): then all round the pole, beside it (and a little further), before a place further out with a line
            for (const gap of [0.8, 2.5, 4.5]) for (let k = 0; k < 24; k++) { const f = k * 15, r = f * Math.PI / 180; tries.push({ u: [p.on[0] * Math.cos(r) + p.fw[0] * Math.sin(r), p.on[1] * Math.cos(r) + p.fw[1] * Math.sin(r)], gap, cost: 20 + gap + Math.min(f, 360 - f) / 15 * 0.5 }); }
          } else if (ph) { // (a pole with no label: as before, beside where its label would be)
            tries.forEach((x) => { x.cost += 6; });
            const ext = (d) => (w * Math.abs(d[0]) + h * Math.abs(d[1])) / 2, es = ext(p.fw), eo = ext(p.on), L0 = p.lblS ? p.lblS[0] : -6, L1 = p.lblS ? p.lblS[1] : 6, o0 = eo - 0.2;
            for (const [side, sb] of [[-1, L0 - 1 - es], [1, L1 + 1 + es]]) for (const ds of [0, 2, 4, 7, 10]) for (const dO of [0, 1, 2.5, 4, 6, 9]) {
              const q = add2(add2(p.dp, p.fw, sb + side * ds), p.on, o0 + dO); tries.push({ q, u: unit(p.dp, q), gap: ds + dO, cost: (side > 0 ? 4 : 0) + (ds + dO) * 0.3 });
            }
          }
          tries.sort((x, y) => x.cost - y.cost);
        } else for (const gap of gaps) for (const a of angs) tries.push({ u: rotv(base, a), gap, cost: 0 });
        return tries; };
        let T0 = null; return { p, ph, nd, w, h, get tries() { return T0 || (T0 = mkTries()); } };
      };
      const search = ({ p, ph, nd, w, h, tries }, maxCost, LW = LEAD_W) => {
        const rest = [];
        for (const tr of tries) {
          if (tr.cost > maxCost) break;
          const { u, gap } = tr, t = ph ? Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9) : nd / 2;
          const q = tr.q || add2(p.dp, u, rOf(p) + gap + t);
          if (ph ? [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].some(([sx, sy]) => R.idx.inside([q[0] + sx * w / 2, q[1] + sy * h / 2], -1, -2))
            : RING.some(([cx, cy]) => R.idx.inside([q[0] + cx * nd / 2, q[1] + cy * nd / 2], -1, -0.6))) continue; // off the roads (v2.41.1: a number by its circle, 0.6 m from the edge)
          if (!(ph ? cellHoldsQ(q, w / 2, h / 2, p.E, p.N) : cellHoldsQ(q, nd / 2, nd / 2, p.E, p.N))) continue; // beta 3.4: inside its own sheet, never cut by the grid line
          const mine = !ancNearer(p, q); // nearer its own point than any other
          const c = { q, u, gap, boxes: [Spots.box(q[0], q[1], w + (ph ? 1.0 : 0.6), h + (ph ? 1.0 : 0.6), 0)] };
          // v2.41.1: a number's leader line must not cross a label, a symbol or a road edge line either
          let lead = null; if (!ph && NS.leader) { const la = add2(p.dp, u, rOf(p) * 1.6 + 0.3), lb = add2(q, u, -nd / 2 - 0.2), L = dist2(la, lb); if (L > 0.5 && (la[0] - p.dp[0]) * (lb[0] - la[0]) + (la[1] - p.dp[1]) * (lb[1] - la[1]) > 0) { const m = [(la[0] + lb[0]) / 2, (la[1] + lb[1]) / 2]; lead = Spots.box(m[0], m[1], L, 0.4, deg(u)); } }
          // (a number's circle is kept off the road by RING above: the road lines and the cable inside the road do not count for its box)
          if (lead) { const la = add2(p.dp, u, rOf(p) + 0.2), L = dist2(la, q) - nd / 2; let thru = false; for (let k = 1; k * 1.0 < L; k++) if (R.idx.inside(add2(la, u, k * 1.0), -1, 0.3)) { thru = true; break; } if (thru) continue; } // (never through a road)
          if (mine && !(ph ? spots.hits(c.boxes[0]) : spots.hitsW(c.boxes[0], NUM_W)) && !(lead && spots.hitsW(lead, LW))) return { free: c, rest };
          if (mine) { c.lead = lead; c.cost = tr.cost || 0; rest.push(c); }
        }
        return { free: null, rest };
      };
      const commit = ({ p, ph, nd, w, h }, cn, how) => {
        spots.add(cn.boxes, ph ? 'photo' : 'num'); const n1 = spots.list.length;
        if (!ph && NS.leader) { const la = add2(p.dp, cn.u, rOf(p) + 0.2), lb = add2(cn.q, cn.u, -nd / 2); if (dist2(la, lb) > 0.5) spots.line([la, lb], 0.4); } // its leader line
        if (ph && cn.lead) spots.line(cn.lead, 0.3); // (v2.42.26: a photo further out: its line to its pole)
        if (TIDY) spots.list.slice(n1).forEach((b) => { b.tag = 'lead'; }); // (beta 4.8: Tidy: kept as lines: no other line crosses them)
        out.push({ p, ph, w: cn.w || w, h: cn.h || h, q: cn.q, u: cn.u, how, lead: ph ? cn.lead || null : null });
      };
      // v2.42.26: a photo never goes over another photo or a text: where no place beside its pole is free, further out (all round, away
      //           from the road first) with a thin line to its pole that crosses no photo or text (beta 6.7: never smaller)
      const PH_FAR = (t) => (t === 'road' || t === 'cable' ? 0.05 : 1), LD_FAR = (t) => (t === 'photo' ? 1 : 0), LD_TXT = (t) => (t === 'road' || t === 'cable' || t === 'photo' ? 0 : 1); // (its line never across a photo; across a label only where nothing else is free)
      // beta 3.4: (relax) where no place past its label is free in its own sheet: anywhere in its own sheet, a little further and smaller
      //           (to 50 %) — still never over a photo or a text, and never cut by the grid line; (relax 2) a pole close to its sheet's
      //           edge with no room left in its sheet: wholly inside the next sheet, with its line to its pole ((beta 7.10, Plan kept) a sheet that
      //           prints, its line over printed sheets only: beta 7.9 put some in a cell no sheet printed); (relax 3, (beta 7.10, Plan kept): the last
      //           place free before one over a text or photo) wholly inside any next cell, which build then makes a GEO sheet
      const farPlace = (S0, relax) => {
        const { p } = S0, base = p.on || p.ov || [0, 1]; let best = null;
        for (const k of [1]) { const w = S0.w * k, h = S0.h * k; // (beta 6.7: at its size only, further out instead)
          for (const dd of relax ? [3, 6, 10, 15, 21, 28, 36, 45, 55, 68, 82] : [3, 6, 10, 15, 21, 28, 36, 46, 58]) for (let a = 0; a <= 180; a += 20) for (const sg of a && a < 180 ? [1, -1] : [1]) {
            const u = rotv(base, sg * a), t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9), q = add2(p.dp, u, rOf(p) + dd + t);
            if ([[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].some(([sx, sy]) => R.idx.inside([q[0] + sx * w / 2, q[1] + sy * h / 2], -1, -2))) continue; // off the roads
            if (!(relax >= 2 ? cellHoldsQ(q, w / 2, h / 2, q[0], q[1]) && (relax === 3 || used.has(key(ci(q[0]), cj(q[1])))) : cellHoldsQ(q, w / 2, h / 2, p.E, p.N))) continue; // beta 3.4: inside its own sheet (relax 2: inside one sheet; (beta 7.10, Plan kept) a GEO sheet, one that prints; relax 3: any, made a sheet by build)
            if (!relax && p.lblDir && Math.hypot(q[0] - p.dp[0], q[1] - p.dp[1]) - Math.hypot(w, h) / 2 < p.lblFar - 1) continue; // beta 3.4: past its label, not beside the pole
            const box = Spots.box(q[0], q[1], w + 1.0, h + 1.0, 0), hb = spots.hitsW(box, PH_FAR); if (hb >= 0.5) continue; // (a photo, a text or a symbol: never)
            const la = add2(p.dp, u, rOf(p) + 0.3), lb = add2(q, u, -t), L = dist2(la, lb), lead = L > 1.2 ? Spots.box((la[0] + lb[0]) / 2, (la[1] + lb[1]) / 2, L, 0.3, deg(u)) : null;
            if (lead && spots.hitsW(lead, LD_FAR) > 0) continue;
            if (relax === 2 && !lineOnSheets([la, lb])) continue; // ((beta 7.10, Plan kept) its line too only where GEO sheets print it)
            if (TIDY && lead && !(relax >= 2) && spots.hitsW(lead, LD_TXT) > 0) continue; // (beta 6.7: Tidy: its line across no text, symbol or other line, but in the last round)
            const cost = dd + a / 20 * 1.5 + (1 - k) * 40 + hb * 5 + (lead ? spots.hitsW(lead, LD_TXT) * 12 : 0);
            if (!best || cost < best.cost) best = { q, u, gap: dd, boxes: [box], w, h, lead: lead ? [la, lb] : null, cost };
          }
          if (best) break; }
        return best;
      };
      /* beta 6.7: the last resort for a photo already at the smallest step: round its pole (3 to 60 m out), inside its own sheet, off the
         roads where it can be, the place covering least (a photo or a text counts most), with its line */
      const anyPlace = (S0) => { const { p, w, h } = S0; let best = null;
        for (const dd of [3, 6, 10, 15, 21, 28, 36, 46, 60]) for (let a = 0; a < 360; a += 20) { const u = rotv([1, 0], a), t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9), q = add2(p.dp, u, rOf(p) + dd + t);
          if (!cellHoldsQ(q, w / 2, h / 2, p.E, p.N)) continue; const box = Spots.box(q[0], q[1], w + 1.0, h + 1.0, 0), la = add2(p.dp, u, rOf(p) + 0.3), lb = add2(q, u, -t), L = dist2(la, lb), lead = L > 1.2 ? Spots.box((la[0] + lb[0]) / 2, (la[1] + lb[1]) / 2, L, 0.3, deg(u)) : null;
          const cost = spots.hits(box) * 10 + (R.idx.inside(q, -1, 0) ? 3 : 0) + (lead ? spots.hitsW(lead, LD_TXT) * 2 : 0) + dd * 0.05; if (!best || cost < best.cost) best = { q, u, gap: dd, boxes: [box], w, h, lead: lead ? [la, lb] : null, cost }; }
        return best; };
      /* beta 4.8: Tidy: a photo near its pole, on the pole's side of the street (in the block, 2 m off the roads), covering nothing; its
         thin line to the pole short, crossing no other line, text, symbol or cable, nor a road edge line while any other place is free;
         its line may then cross a road edge line (beta 6.7: never smaller; then further, see farPlace). None free: left out (its number is on the plan) and listed. */
      const tidyPh = (S0) => {
        const { p } = S0, on = p.on || p.ov || [0, 1], fw = p.fw || [on[1], -on[0]], rp = rOf(p), LDR = (t) => (t === 'road' ? 0 : 1);
        for (const [k, LW] of [[1, null], [1, LDR]]) { // (beta 6.7: at its size only, further out with its line instead of smaller)
          const w = S0.w * k, h = S0.h * k, eo = (w * Math.abs(on[0]) + h * Math.abs(on[1])) / 2, es = (w * Math.abs(fw[0]) + h * Math.abs(fw[1])) / 2, cs = [];
          for (const a of [0, eo + rp + 0.5, eo + rp + 2, eo + rp + 4, eo + rp + 6.5, eo + rp + 9.5, eo + rp + 13, eo + rp + 17, eo + rp + 22, eo + rp + 29, eo + rp + 37, eo + rp + 47, eo + rp + 59]) for (const b of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
            const f = b ? Math.sign(b) * ((Math.abs(b) - 1) * (2 * es + 1.5) + es + rp + 0.5) : 0; if (!a && !b) continue;
            const q = add2(add2(p.dp, on, a), fw, f), ex = Math.min(Math.max(p.dp[0], q[0] - w / 2), q[0] + w / 2), ey = Math.min(Math.max(p.dp[1], q[1] - h / 2), q[1] + h / 2);
            cs.push({ q, e: [ex, ey], cost: Math.hypot(ex - p.dp[0], ey - p.dp[1]) + Math.abs(f) * 0.15 });
          }
          cs.sort((x, y) => x.cost - y.cost);
          for (const c of cs) {
            const { q, e } = c;
            if ([[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].some(([sx, sy]) => R.idx.inside([q[0] + sx * w / 2, q[1] + sy * h / 2], -1, -2))) continue; // off the roads
            if (!cellHoldsQ(q, w / 2, h / 2, p.E, p.N)) continue; // inside its sheet
            const box = Spots.box(q[0], q[1], w + 1.0, h + 1.0, 0); if (spots.hits(box)) continue;
            const d0 = dist2(p.dp, e); let lead = null;
            if (d0 <= rp + 1.2 && ancNearer(p, q)) continue; // (with no line: nearer its own pole than any other)
            if (d0 > rp + 1.2) { // (its line checked from a little past the pole, where every line of the pole starts)
              const u = unit(p.dp, e), la = add2(p.dp, u, rp + 0.3), lc = add2(p.dp, u, rp * 1.6 + 0.5), lb = Spots.box((lc[0] + e[0]) / 2, (lc[1] + e[1]) / 2, Math.max(0.1, dist2(lc, e)), 0.3, deg(u));
              if (p.symBox) p.symBox._k--; const nh = LW ? spots.hitsW(lb, LW) : spots.hits(lb); if (p.symBox) p.symBox._k++; if (nh) continue; lead = [la, e]; }
            return { q, u: unit(p.dp, q), gap: d0, boxes: [box], w, h, lead };
          }
        }
        return null;
      };
      // v2.41.1: first every pole in its usual place (or a little further), so a pole that has no room there does not take its neighbour's
      //          place (one pole on the other side used to send the next ones over too); then the poles left over and the other points
      const ORDER = [...markOrder.filter((x) => x.el === 'Pole'), ...markOrder.filter((x) => x.el !== 'Pole')]; // v2.40: the poles' first
      /* (beta 7.21, fast edits) each photo's and number's place kept (mk:<round>:<point id>), with its point: where it went (q, u, w, h, its line), how, placed
         in the first pass (main) or with those left over (later: in their order, as then); left out (drop), or its number instead of its photo (num) */
      const mkKey = (round, p) => `mk:${round}:${p.id}`;
      const mkPut = (round, S0, cn, how, phase, extra) => lkPut(mkKey(round, S0.p), { an: S0.p.dp, phase, how, ...(cn ? { ph: !!S0.ph, q: cn.q, u: cn.u, w: cn.w || S0.w, h: cn.h || S0.h, lead: S0.ph ? cn.lead || null : null, nb: !(cn.boxes && cn.boxes.length) } : {}), ...(extra || {}) });
      const mkCn = (v, d) => { const q = lkSh(v.q, d); return { q, u: v.u, w: v.w, h: v.h, lead: v.lead ? v.lead.map((x) => lkSh(x, d)) : null, boxes: v.nb ? [] : [Spots.box(q[0], q[1], v.w + (v.ph ? 1.0 : 0.6), v.h + (v.ph ? 1.0 : 0.6), 0)] }; };
      const mkReplay = (round, S0, LM) => { const v = LM.v, p = S0.p;
        if (v.left) left.push(p);
        if (v.out === 'drop') { nNoRoom++; drop++; mkPut(round, S0, null, v.how, 'later', { out: 'drop', left: !!v.left }); return; }
        if (v.out === 'num') { const S1 = setup(p, true), cn = mkCn(v, LM.d); commit(S1, cn, v.how); nNoRoom++; mkPut(round, S1, cn, v.how, 'later', { out: 'num', left: !!v.left }); return; }
        if (v.shrunk != null) shrunk.push(v.over ? { p, k: v.shrunk, over: true } : { p, k: v.shrunk });
        if (v.miss) miss++;
        const S1 = v.shrunk != null ? { ...S0, w: S0.w * v.shrunk, h: S0.h * v.shrunk } : S0, cn = mkCn(v, LM.d); commit(S1, cn, v.how);
        mkPut(round, S1, cn, v.how, 'later', { out: 'commit', ...(v.shrunk != null ? { shrunk: v.shrunk } : {}), ...(v.over ? { over: true } : {}), ...(v.miss ? { miss: true } : {}), ...(v.left ? { left: true } : {}) }); };
      // beta 4.1 (MarkT): photo + number = two rounds: every number first, beside its pole as for numbers only; then every photo, as for photos only
      for (const round of markMode === 'both' ? (TIDY ? ['photo', 'num'] : ['num', 'photo']) : ['one']) { // (beta 4.8: Tidy: the photos first, each beside its pole; then the numbers, small, in the room left beside the pole)
      const later = [];
      for (const p of ORDER) {
        const S0 = setup(p, round === 'num'); if (round === 'photo' && !S0.ph) continue; // (a point without a photo has its number already)
        if (p.el === 'Site' && !S0.ph) continue; // beta 7.4 / 2.45.6 (the drafter took them off): no number circle for a tower, site or OLT on the GEO sheets (its photo, if it has one, stays)
        if (TIDY && (S0.ph ? tidyCard.has(p) : tidyBadged.has(p))) continue; // (beta 4.8: Tidy: its photo or number is in its label)
        if (S0.ph && pinPl.has(p)) { const P = pinPl.get(p); out.push({ p, ph: S0.ph, w: P.w, h: P.h, q: P.q, u: P.u, how: 'by hand', lead: P.lead }); continue; } // (beta 7.8, Drawing photos) where it was put (its box and line taken before the labels)
        if (!S0.ph && pinAt.has(`num:${p.id}`) && pinAt.get(`num:${p.id}`).N) { const N = pinAt.get(`num:${p.id}`).N; out.push({ p, ph: null, w: N.nd, h: N.nd, q: N.q, u: N.u, how: 'by hand', lead: null, nLead: N.lead }); continue; } // ((beta 7.10, Drawing labels) a number placed by hand: where it was put, its line where it stands away)
        const LM = lkGet(mkKey(round, p), p.dp); // ((beta 7.21, fast edits) its place kept: placed as then, now or with those left over)
        if (LM && LM.v.phase === 'main' && Array.isArray(LM.v.q)) { const cn = mkCn(LM.v, LM.d); commit(S0, cn, LM.v.how); mkPut(round, S0, cn, LM.v.how, 'main'); continue; }
        if (LM && LM.v.phase === 'later') { later.push(S0); continue; }
        if (TIDY && S0.ph) { const f = tidyPh(S0); if (f) { commit(S0, f, 'near its pole'); mkPut(round, S0, f, 'near its pole', 'main'); } else later.push(S0); continue; } // beta 4.8
        if (p.on) { const r = search(S0, MARK_USUAL); if (r.free) { commit(S0, r.free, 'usual'); mkPut(round, S0, r.free, 'usual', 'main'); continue; } }
        later.push(S0);
      }
      for (let S0 of later) { // (beta 6.7: S0 may become the photo drawn smaller, below)
        { const LM = lkGet(mkKey(round, S0.p), S0.p.dp); if (LM && LM.v.phase === 'later') { mkReplay(round, S0, LM); continue; } } // ((beta 7.21, fast edits) kept: as then)
        let shK = null, shO = false, lf = false, ms = false; // ((beta 7.21) what happened to it, kept)
        const { p, w, h } = S0; let r = TIDY && S0.ph ? { free: null, rest: [] } : search(S0, Infinity), how = 'other'; if (!r.free && !S0.ph && NS.leader) { r = search(S0, Infinity, LEAD_W2); how = 'leader over a road line'; } let cn = r.free; // (last: its leader across a road line)
        if (!cn && S0.ph) { const f = farPlace(S0) || farPlace(S0, 1) || farPlace(S0, 2); if (f) { cn = f; how = 'further, with a line'; } } // v2.42.26 (beta 3.4: then relaxed) (beta 6.7: Tidy too, rather than leave a photo out: at its size, further, with its line)
        /* beta 6.7 (the owner: "if there are no choice then shrink them but not leave them out.. important hierarchy: pole location, pole
           details and last the photo"): with no place at its size, near its pole or further out with its line, that photo only is drawn
           smaller, a step at a time, as little as it needs, near its pole with its line (the pole and its details keep their places);
           at the smallest step, the place covering least. Listed with its size. Never left out. */
        if (!cn && S0.ph) {
          for (const k of PH_STEPS) { const S1 = { ...S0, w: S0.w * k, h: S0.h * k }, f = (TIDY ? tidyPh(S1) : search(S1, Infinity).free) || farPlace(S1) || farPlace(S1, 1) || farPlace(S1, 2); if (f) { cn = f; S0 = S1; how = `smaller (${Math.round(k * 100)} %), with a line`; shrunk.push({ p, k }); shK = k; break; } }
          if (!cn) { const f = farPlace(S0, 3); if (f) { cn = f; how = 'further, with a line, on the next sheet'; } } // ((beta 7.10, Plan kept) free, at its size, in a cell next to its sheet that build makes a GEO sheet, rather than over a text or a photo)
          if (!cn) { const k = PH_STEPS[PH_STEPS.length - 1], S1 = { ...S0, w: S0.w * k, h: S0.h * k }, f = anyPlace(S1); if (f) { cn = f; S0 = S1; how = 'smallest, where it covers least'; shrunk.push({ p, k, over: true }); shK = k; shO = true; } }
        }
        if (!cn && S0.ph && TIDY) { left.push(p); lf = true; } // (beta 4.8: Tidy: no free place near its pole: listed in the README)
        if (!cn && S0.ph && round === 'photo') { nNoRoom++; drop++; if (!TIDY) { left.push(p); lf = true; } mkPut(round, S0, null, how, 'later', { out: 'drop', left: lf }); continue; } // beta 4.1: photo + number: no free place for the photo anywhere: it is left out (its number is on the plan)
        if (!cn && S0.ph) { const S1 = setup(p, true), r1 = search(S1, Infinity); if (r1.free) { commit(S1, r1.free, 'number: no room for its photo'); nNoRoom++; mkPut(round, S1, r1.free, 'number: no room for its photo', 'later', { out: 'num', left: lf }); continue; } } // (v2.42.26: no room for its photo anywhere: its number)
        if (!cn && S0.ph && TIDY) { nNoRoom++; drop++; mkPut(round, S0, null, how, 'later', { out: 'drop', left: lf }); continue; } // (beta 6.0: Tidy: not over anything either: left out, listed in the README, as the note says)
        // nothing free: the place covering least (v2.41.1: a number's circle over something counts more than its leader line across it)
        const bad = (x) => (S0.ph ? spots.hits(x.boxes[0]) : spots.hitsW(x.boxes[0], NUM_W)) * 10 + (x.lead ? Math.min(1, spots.hitsW(x.lead, LEAD_W2)) * 3 + spots.hitsW(x.lead, LEAD_W2) * 0.2 : 0) + (p.on ? x.cost * 0.5 : x.gap);
        if (!cn) { how = 'not free'; miss++; ms = true; cn = r.rest.reduce((b, x) => (!b || bad(x) < bad(b) ? x : b), null) || { q: add2(p.dp, p.ov || [1, 0], rOf(p) + 2 + Math.hypot(w, h) / 2), u: p.ov || [1, 0], boxes: [] }; }
        commit(S0, cn, how); mkPut(round, S0, cn, how, 'later', { out: 'commit', ...(shK != null ? { shrunk: shK } : {}), ...(shO ? { over: true } : {}), ...(ms ? { miss: true } : {}), ...(lf ? { left: true } : {}) });
      }
      }
      return { out, miss, mark, drop, left, shrunk };
    };
    /* beta 6.7 (the owner: "Closures sized to the street: put a red proposed closure label + arrow"): each proposed closure's PROPOSED
       CLOSURE and its ID in red, two lines as large as the IDs, after the pole labels, IDs and span lengths, before the photos, numbers, street and landmark names (which then keep off it), the
       nearest free place round the pentagon a little out from it, with a red arrow (a line and a filled head) to the pentagon's edge */
    { let nCL = 0, nFar = 0, nOver = 0; const W_CL = (t) => (t === 'road' || t === 'cable' ? 0.15 : 1), W_AR = (t) => (t === 'road' || t === 'cable' ? 0 : t === 'lead' ? 0.4 : !t ? 0.15 : 1), CLY = lay('P-JOINT');
      /* beta 7.4 / 2.45.6 (the owner's GEO sheet as a drafter finished it): one line, PROPOSED CLOSURE, with the closure's own ID after
         it where it has one (PROPOSED CLOSURE · CL-01), never the default "CLOSURE" under it; beside the road, clear of its edge lines
         and the cable (a line through it read as struck through) wherever such a place is free, else as before */
      const W_CLR = (t) => (t === 'road' || t === 'cable' ? 1 : 0); let nBub = 0;
      /* (beta 7.11, Drawing tools) the owner: "proposed closure Arrow, photo3, can you add also this kind of arrow poiting to closure as option?" (the owner's CAD
         callout): a dashed yellow-green circle round the closure, a solid pointer on its edge toward the label (its inner side the circle's, its tip out
         from it), the label's lines left-aligned beside the tip: a proposed closure PROPOSE <size> and HYBRID CLOSURE in red, an existing one PROPOSE
         INSERTION in red and @EXISTING CLOSURE in green; then FACING <its site> (the nearest tower or ODF along its cable, else the ODC; job.pts cloFacing
         when the app gives one) and its lat / long (6 decimals) in green. Its size: the job's (pts cloSize, e.g. 72C), else its cable's (F72: 72C, the
         largest at its pole), else PROPOSE alone. On white paper (the PDF, the Drawing) the circle and the pointer have a dark edge and the green lines a
         dark shadow, as the numbers in light colours. The label's place: the first free one round the circle, the right side first (as the owner's), its
         lines and pointer covering nothing (the circle, a thin dashed line, may cross what is there); placed by hand, the pointer turns to face it (DT,
         bubTurn). Its proportions: see BUB_R, BUB_TIP, BUB_A (Drawing tools › Size: the whole bubble larger or smaller). */
      const BUBG = 60, BUBK = 250, BLT = ['DASHED', 'DASHED2', 'AERCA'].find((n) => S.ltypes.has(n)) || null;
      const cloSize = (p) => { if (p && p.cloSize) return String(p.cloSize); let n = 0; for (const s0 of spans) { if (String(s0.ia) !== String(p.id) && String(s0.ib) !== String(p.id)) continue; const m = /(\d+)\s*$/.exec(String(s0.cable || '')); if (m) n = Math.max(n, +m[1]); } return n ? `${n}C` : ''; };
      const facing = (p0) => { if (p0 && p0.cloFacing) return String(p0.cloFacing); for (const kinds of [['Site', 'ODF'], ['ODC']]) { const dd = new Map([[p0, 0]]), Q = [p0], done = new Set();
        while (Q.length) { let bi = 0; for (let i = 1; i < Q.length; i++) if (dd.get(Q[i]) < dd.get(Q[bi])) bi = i; const q = Q.splice(bi, 1)[0]; if (done.has(q)) continue; done.add(q); if (q !== p0 && kinds.includes(q.el)) return String(q.siteName || q.poleId || '');
          for (const r of nb.get(q) || []) { const v = dd.get(q) + dist2(q.dp || [q.E, q.N], r.dp || [r.E, r.N]); if (!dd.has(r) || v < dd.get(r) - 1e-9) { dd.set(r, v); Q.push(r); } } } } return ''; };
      const bubLines = (p, old) => { const sz = cloSize(p), f = facing(p), ll = Number.isFinite(+p.lat) && Number.isFinite(+p.lon) && p.lat !== '' && p.lon !== '' ? `${(+p.lat).toFixed(6)}%%d, ${(+p.lon).toFixed(6)}%%d` : '';
        return [...(old ? [{ s: 'PROPOSE INSERTION', c: 1 }, { s: '@EXISTING CLOSURE', c: 3 }] : [{ s: sz ? `PROPOSE ${sz}` : 'PROPOSE', c: 1 }, { s: 'HYBRID CLOSURE', c: 1 }]), ...(f ? [{ s: `FACING ${f}`, c: 3 }] : []), ...(ll ? [{ s: ll, c: 3 }] : [])]; };
      const LTS0 = (() => { const v = d.headerVar('$LTSCALE'), lt = BLT ? d.sec('TABLES').recs.find((r) => typ(r) === 'LTYPE' && get(r, 2) === BLT) : null, pl = lt ? num(lt, 40, 0.75) : 0.75; return (v && +v[1] > 0 ? +v[1] : 1) * (pl > 0 ? pl : 0.75); })(); // (the drawing's own line type scale and its dashes' pattern: about 24 dashes round, as the owner's, whatever they are)
      const bubDraw = (at, Rp, cid, cp, old) => {
        const th = TIDY ? TS.id / kAt(at[0], at[1]) : IDS.h, rb = Math.max(2.6 * Rp, BUB_R * th), L = bubLines(cp, old), W = Math.max(...L.map((l) => arialW(l.s.replace(/%%d/g, '°'), th))), H = th + (L.length - 1) * BUB_LS * th;
        let best = null; // (its lines where they cover nothing, the right side first; the circle, a thin dashed line, may cross what is there; the pointer rather not)
        const BA = [0, 25, -25, 50, -50, 180, 155, -155, 130, -130, 90, -90, 75, -75, 105, -105], bAt = (a) => { const v = rotv([1, 0], a), G = bubGeo(at, rb, th, v, W, H), ca = Math.cos(BUB_A * Math.PI / 180), m = add2(at, v, rb * (ca + BUB_TIP) / 2); return { v, G, tb: Spots.box(m[0], m[1], rb * (BUB_TIP - ca), 2 * rb * Math.sin(BUB_A * Math.PI / 180), a) }; };
        const kBu = `clolbl:${cp.id}`, LBu = LKI ? LKI[kBu] : null; // ((beta 7.21, fast edits) its side kept (which of BA), with its closure)
        if (LBu && Number.isInteger(LBu.k) && LBu.k >= 0 && LBu.k < BA.length) best = { ...bAt(BA[LBu.k]), n: LBu.n, k: LBu.k };
        else BA.forEach((a, k) => { const { v, G, tb } = bAt(a);
          const n = spots.hitsW(G.bx, W_CL) * 10 + spots.hitsW(tb, W_AR) * 3 + k * 0.05 + (cellHolds(G.bx, at[0], at[1]) ? 0 : 50); if (!best || n < best.n) best = { v, G, tb, n, k }; });
        lkPut(kBu, { k: best.k, n: best.n });
        const B = { at, rb, th, W, H, v: best.v, parts: [], circles: [] }, so = th * 0.08;
        const plain = !!OWN.get(`clolbl:${cp.id}`) && !OWN.get(`clolbl:${cp.id}`).bub; // ((beta 7.22, parts) a closure on its own: its label's item made before (its block's texts), not known as a bubble's (as in 7.21: sized as a label))
        owning(`clolbl:${cp.id}`, 'closurelabel', cp, { at, R: Rp, th, bub: B }, () => {
          own(`clobub:${cp.id}`, 'bubble', cp, { cb: B, ...(plain ? { plain: true } : {}) }); owning(...partOwn(`clobub:${cp.id}`, 'bubble', cp, `clo:${cp.id}`, 'closurelabel', `clolbl:${cp.id}`), () => { // ((beta 7.22, parts) its circle and pointer an item of their own; its lines the label's)
          for (const [c, w] of [[BUBK, 50], [BUBG, 25]]) { const r = o.circle(CLY, at[0], at[1], rb, { color: c, lwt: w, ...(BLT ? { lt: BLT, lts: +(2 * Math.PI * rb / 24 / LTS0).toFixed(3) } : {}) }); LEAD.add(r); BUBC.add(r); B.circles.push(r); } // (its dark edge, then the yellow-green; about 24 dashes round, as the owner's)
          const arc = bubArc(at, rb, best.v), tip = best.G.tip; for (let k = 0; k < 8; k++) { const r = o.solid(CLY, [tip, arc[k], arc[k + 1]], { color: BUBG }); LEAD.add(r); B.parts.push(r); }
          const ol = o.lwpoly(CLY, [tip, ...arc.slice().reverse()], { closed: true, color: BUBK, lwt: 13 }); LEAD.add(ol); B.edge = ol; });
          L.forEach((l, i) => { const y = best.G.y1 - i * BUB_LS * th, ha = best.G.ha; if (l.c === 3) o.text(CLY, best.G.xa + so, y - so, th, l.s, { ha, va: 2, style: 'arial', color: BUBK }); o.text(CLY, best.G.xa, y, th, l.s, { ha, va: 2, style: 'arial', color: l.c }); });
        });
        spots.add([best.G.bx], 'label'); spots.add([best.tb]);
        nBub++; B.rep = { cid: String(cid), old: !!old, lines: L.map((l) => l.s.replace(/%%d/g, '°')), r: +rb.toFixed(2), at: at.map((x) => +x.toFixed(2)), side: +deg(best.v).toFixed(1), clear: best.n < 1 }; (rep._cloB || (rep._cloB = [])).push(B.rep); // (B.rep: its radius and side as drawn at the end, DT)
      };
      for (const { at, R: Rp, cid, p: cp, old } of cloLbl) { // (Rp: the pentagon's reach)
        if (BUB(cp)) { bubDraw(at, Rp, cid, cp, old); continue; } // ((beta 7.11, Drawing tools) the bubble callout)
        const own = String((cp && cp.closureId) || (cid !== 'CLOSURE' ? cid : '') || '').trim(), th = TIDY ? TS.id / kAt(at[0], at[1]) : IDS.h, L2 = [own ? `PROPOSED CLOSURE · ${own}` : 'PROPOSED CLOSURE'], w = Math.max(...L2.map((x) => arialW(x, th))) * 1.08, h = th * 1.3; let best = null;
        const clAt = (g, k) => { const v = rotv([1, 0], k * 22.5 + (g > 5 ? 11.25 : 0)), ex = Math.abs(v[0]) * w / 2 + Math.abs(v[1]) * h / 2, c = add2(at, v, Rp + g * th + ex), bx = Spots.box(c[0], c[1], w + th * 0.4, h + th * 0.3, 0);
          const a0 = add2(c, v, -(ex + 0.25 * th)), a1 = add2(at, v, Rp + 0.15 * th), La = dist2(a0, a1), ab = La > 0.2 ? Spots.box((a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, La, 0.25 * th, deg(v)) : null; return { c, v, bx, a0, a1, ab }; };
        const kCl = `clolbl:${cp.id}`, LCl = LKI ? LKI[kCl] : null; // ((beta 7.21, fast edits) its place kept (how far out, which way), with its closure; none: none)
        if (LCl && LCl.none) { lkPut(kCl, LCl); continue; }
        if (LCl && Number.isFinite(LCl.g) && Number.isInteger(LCl.k)) best = { ...clAt(LCl.g, LCl.k), n: LCl.n, nb: LCl.nb, na: LCl.na, g: LCl.g, k: LCl.k, cost: LCl.cost, ok: LCl.ok };
        else for (const g of [2.2, 3.5, 5, 7, 10, 14, 19, 25]) { for (let k = 0; k < 16; k++) { const { c, v, bx, a0, a1, ab } = clAt(g, k);
            if (!cellHolds(bx, at[0], at[1])) continue; // (inside the closure's own sheet)
            const nb = spots.hitsW(bx, W_CL), na = ab ? spots.hitsW(ab, W_AR) : 0, n = nb * 10 + na * 3, cost = n + g * 0.35 + k * 0.001 + (R.idx.inside(c, -1, 0) ? 1.5 : 0);
            const ok = (nb < 0.35 && na < 0.5 ? 1 : 0) + (nb < 0.35 && na < 0.5 && !spots.hitsW(bx, W_CLR) ? 1 : 0); /* (free: over a road or cable line at most, its arrow across no text or photo; beta 7.3: better, over no line at all) */ if (!best || ok > best.ok || (ok === best.ok && cost < best.cost)) best = { c, v, bx, a0, a1, ab, n, nb, na, g, k, cost, ok }; }
          if (best && best.ok === 2) break; }
        if (!best) { lkPut(kCl, { none: true }); continue; }
        lkPut(kCl, { g: best.g, k: best.k, n: best.n, nb: best.nb, na: best.na, cost: best.cost, ok: best.ok });
        const { c, v, a0, a1 } = best, ah = 0.9 * th, aw = 0.38 * th, pv = [-v[1], v[0]], b0 = add2(a1, v, ah);
        owning(`clolbl:${cp.id}`, 'closurelabel', cp, { at, R: Rp, th }, () => { // ((beta 7.11, Drawing tools) the label and its arrow, an element; at: the closure it points to)
          L2.forEach((x) => o.text(CLY, c[0], c[1], th, x, { ha: 1, va: 2, style: 'arial', color: 1 }));
          if (dist2(a0, a1) > ah * 1.05) LEAD.add(o.lwpoly(CLY, [a0, b0], { color: 1 }));
          LEAD.add(o.solid(CLY, [a1, add2(b0, pv, aw), add2(b0, pv, -aw)], { color: 1 })); });
        spots.add([best.bx], 'label'); if (best.ab) spots.line([a0, a1], 0.3); if (!best.ok) nOver++; nCL++; (rep._cloL || (rep._cloL = [])).push({ cid: own, text: L2[0], g: best.g, box: +best.nb.toFixed(2), arrow: +best.na.toFixed(2), clear: best.ok === 2, at: c.map((x) => +x.toFixed(2)) }); if (best.g > 7) nFar++;
      }
      if (cloLbl.length) { rep.closureLabels = { proposed: cloLbl.filter((x) => !x.old).length, labelled: nCL, further: nFar, notFree: nOver, each: rep._cloL || [], ...(nBub ? { bubbles: rep._cloB } : {}) }; delete rep._cloL; delete rep._cloB; if (nOver) rep.notes.push(`PROPOSED CLOSURE labels with no free place (placed where they cover least): ${nOver}`); } }
    let Lp = TIDY ? PHMM / (printK || 0.62) : PHMM * 1.1, photoPl = placePhotos(Lp); /* (beta 6.7: Standard too: the size set, in metres at 1:1100; no longer smaller where the poles stand close, nor again below) */ // (beta 6.4: Tidy: the photo size as set, printed) // (beta 4.8: Tidy: about 1.4 times the street's width, at most; 2.44.10: Drawing style's photo size)
    // (beta 6.7: no second and third round at 0.8 and 0.64 of the size: a photo with no room near its pole goes further with its line)
    const nCol = NS.color || null, bCol = NS.bcolor || NS.color || null, nLay = lay('p-pole');
    // v2.42.13: a number in a light colour (yellow, the default; green or cyan) over a dark shadow, its circle and leader line too: on
    // white paper the yellow could not be read
    const layCol = (n) => { const L = S.layers.get(n); return L ? Math.abs(parseInt(get(L, 62, '7'), 10) || 7) : 7; };
    const lightCol = (c) => [2, 3, 4].includes(c), shN = lightCol(nCol != null ? +nCol : layCol(nLay)), shB = lightCol(bCol != null ? +bCol : layCol(nLay)), SH = 250, so = NS.h * 0.08;
    { const P1 = photoPl.out.filter((x) => x.ph); rep.photos = { mm: +PHMM.toFixed(1), inLabels: TIDY ? tidyCard.size : 0, onTheirOwn: P1.length, withLine: P1.filter((x) => x.lead).length, shrunk: photoPl.shrunk.length, smallestMm: photoPl.shrunk.length ? +(PHMM * Math.min(...photoPl.shrunk.map((x) => x.k))).toFixed(1) : null, coveringLeast: photoPl.shrunk.filter((x) => x.over).length, leftOut: nNoRoom }; } // beta 6.7: every photo at its size: where they went
    for (const { p, ph, w, h, q, u, lead, how, nLead } of photoPl.out) {
      const k0 = o.model.length; // ((beta 7.10, Drawing labels) its records from here: report.movable)
      if (ph && havePhotos && lead) o.lwpoly(...ldr(lay(photoLayer), lead)); // v2.42.26: a photo further out: a thin line to its pole
      if (ph && havePhotos) {
        getImgs().image(o, lay(photoLayer), ph.file, ph.px, ph.py, q[0] - w / 2, q[1] - h / 2, w, h);
        o.lwpoly(lay(photoLayer), [[q[0] - w / 2, q[1] - h / 2], [q[0] + w / 2, q[1] - h / 2], [q[0] + w / 2, q[1] + h / 2], [q[0] - w / 2, q[1] + h / 2]], { closed: true, color: 8 }); // its frame
        // (beta 4.1: with photo + number the number is no longer written on the photo: it has its own place beside the pole, drawn below)
        MV.push({ id: `ph:${p.id}`, kind: 'photo', p, box: { cx: q[0], cy: q[1], w, h, a: 0 }, how: how === 'by hand' ? 'by hand' : 'auto', handles: hsOf(k0), ed: { r: rOf(p), lk: 'ph' } }); // (beta 7.10, Drawing labels)
      } else {
        const nF = numF(p), D0 = NS.d > 0 ? numD(p) * nF : 0, NL = how === 'by hand' ? !!nLead : NS.leader; // ((beta 7.10, Drawing labels) NL: placed by hand: its line where it stands away from its point)
        const Z = how === 'by hand' ? numBlk(p) : null, hT = Z ? Z.h : NS.h * nF, D = Z ? Z.d : D0, nd = Z ? Z.nd : numD(p) * nF, so1 = how === 'by hand' ? hT * 0.08 : so; // ((beta 7.13, Drawing fixes) placed by hand: Tidy, its block's size; its shadow under it as far off as its own size makes it)
        const la = NL ? add2(p.dp, u, rOf(p) + 0.2) : null, lb = NL ? add2(q, u, -(D || hT) / 2 - 0.2) : null, lead = la && dist2(la, lb) > 0.5;
        const rc = p.numCol != null && +p.numCol > 0, nC = rc ? +p.numCol : nCol, bC = rc ? +p.numCol : bCol, sN1 = rc ? litCol(nC) : shN, sB1 = rc ? litCol(bC) : shB; // (beta 6.5: its RTA/JPA category's colour, number and circle)
        if (sB1) { if (D) o.circle(nLay, q[0] + so1, q[1] - so1, D / 2, { color: SH }); if (lead) o.lwpoly(nLay, [[la[0] + so1, la[1] - so1], [lb[0] + so1, lb[1] - so1]], { color: SH }); } // the shadows first (drawn under)
        if (sN1) o.text(nLay, q[0] + so1, q[1] - so1, hT, String(p.seq), { ha: 1, va: 2, style: 'arial', color: SH });
        if (D) o.circle(nLay, q[0], q[1], D / 2, { color: bC });
        o.text(nLay, q[0], q[1], hT, String(p.seq), { ha: 1, va: 2, style: 'arial', color: nC });
        if (lead) o.lwpoly(nLay, [la, lb], { color: bC });
        MV.push({ id: `num:${p.id}`, kind: 'number', p, box: { cx: q[0], cy: q[1], w: nd, h: nd, a: 0 }, how: how === 'by hand' ? 'by hand' : 'auto', handles: hsOf(k0), seq: p.seq, line: how === 'by hand' && lead ? [la, lb] : null, ed: { r: rOf(p), D, hT, nd, so: so1, sh: !!sB1, lead: !!NS.leader, g: NS.g, tidy: !!TIDY } }); // (beta 7.10, Drawing labels) ((beta 7.21, fast edits) ed: its circle, text and lines, for the preview)
      }
    }
    /* (beta 7.8, Drawing photos) where each photo went, for the app's Drawing (always, not only with debug), in the points' UTM metres: its centre, size
       (and turn, in a turned Tidy block), its point as drawn (dp), its thin line to the point (null: none), placed by hand or by the plan */
    rep.photoAt = {};
    for (const { p, ph, w, h, q, how, lead } of photoPl.out) if (ph && havePhotos) rep.photoAt[String(p.id)] = { x: q[0], y: q[1], w, h, dp: [p.dp[0], p.dp[1]], line: lead ? lead.map((v) => [v[0], v[1]]) : null, how: how === 'by hand' ? 'by hand' : 'auto' };
    for (const [p, a] of tidyPhAt) if (tidyCard.has(p)) rep.photoAt[String(p.id)] = { ...a, dp: [p.dp[0], p.dp[1]], line: null, how: 'auto' };
    if (pinPl.size) rep.photos.byHand = pinPl.size;
    /* (stage 11, riser detail) each riser detail on the plan ('plan'): its drawing in a thin frame near its pole, like a photo, at 0.65 of its page size
       (its labels 1.3 mm, its title 1.8 mm high as printed; the kit's PLAN DETAIL height when it has one), where it covers no label, symbol or photo
       (a road or the cable counts little) inside its pole's GEO sheet, else inside another sheet that prints; all round its pole, nearest first, with a
       thin line to its pole (none where it is right beside it); where nothing is free, where it covers least (noted). Kept clear of afterwards as a photo. */
    const detPlan = RISERS.filter((x) => x.show === 'plan'), detOn = new Map(), detMiss = [], RDMV = []; // ((beta 7.19, riser detail) RDMV: each one on the plan, for the Drawing (report.movable riser:<pointId>))
    if (detPlan.length) {
      const pkm = (printK || 0.62) * NU, FI = 0.65, Z = rzOf(), hK = kitH('PLAN DETAIL', 1, pkm), s0 = FI / pkm;
      // ((beta 7.19, riser detail) the GEO sheet's paper units a printed mm (its dashes' scale), and each detail's size: the Drawing's (job.style / styleKind scale of
      // riser:<pointId> / riserdet), else 1; never larger than its sheet)
      const uPg = (() => { const G0 = S.layouts.find((L) => L.name === 'GEO'); if (!G0) return 1; let win = [num(G0.rec, 48, 0), num(G0.rec, 49, 0), num(G0.rec, 140, 0), num(G0.rec, 141, 0)]; if (!(win[2] - win[0] > 1 && win[3] - win[1] > 1)) return 1;
        const pa = num(G0.rec, 44, 420), pb = num(G0.rec, 45, 297), ww = win[2] - win[0], wh = win[3] - win[1], land = ww >= wh, kmm = Math.min((land ? Math.max(pa, pb) : Math.min(pa, pb)) / ww, (land ? Math.min(pa, pb) : Math.max(pa, pb)) / wh); return kmm > 0 && Number.isFinite(kmm) ? 1 / kmm : 1; })();
      const scOf = (id) => { const v = [((job.style || {})[id] || {}).scale, ((job.styleKind || {}).riserdet || {}).scale].map(Number).find((n) => Number.isFinite(n) && n > 0); return v ? Math.max(0.3, Math.min(3, v)) : 1; };
      const W_IN = (t) => (t === 'road' ? 0.3 : t === 'cable' ? 4 : 10), LD_IN = (t) => (t === 'road' || t === 'cable' ? 0 : 1), ptIn = (q, w, h) => pts.reduce((n, r) => { const c = r.dp || [r.E, r.N]; return n + (Math.abs(c[0] - q[0]) < w / 2 + 2 && Math.abs(c[1] - q[1]) < h / 2 + 2 ? 1 : 0); }, 0); // (a point under it counts as a symbol, drawn or not)
      for (const x of detPlan) {
        const p = byId.get(String(x.p.id)) || x.p; if (!p.dp) continue; let best = null;
        const id = `riser:${p.id}`, pin = PINS.get(id), fz = Math.min(scOf(id), (cell - 6) / ((RISER_W + 3) * s0), (cell - 6) / ((RISER_H + 2) * s0)), s = s0 * fz, w = RISER_W * s, h = RISER_H * s; // ((beta 7.19, riser detail) its size)
        if (pin && pin.at) { // ((beta 7.19, riser detail) placed by hand on the Drawing: its middle where it was put (from its pole as drawn), kept inside the GEO sheet it is on
          // (its pole's where that one does not print), its line to its pole as a photo's placed by hand)
          const q0 = [p.dp[0] + pin.at[0], p.dp[1] + pin.at[1]], on = used.has(key(ci(q0[0]), cj(q0[1]))), I0 = on ? ci(q0[0]) : ci(p.E), J0 = on ? cj(q0[1]) : cj(p.N);
          const fw = (RISER_W + 3) * s / 2, fh = (RISER_H + 2) * s / 2, cx = (lo, hi, v, hw) => Math.max(lo + hw, Math.min(hi - hw, v)), q = [cx(gox + I0 * cell + 2, gox + (I0 + 1) * cell - 2, q0[0], fw), cx(goy + J0 * cell + 2, goy + (J0 + 1) * cell - 2, q0[1], fh)];
          const u = unit(p.dp, q), t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9), gap = Math.hypot(Math.max(Math.abs(q[0] - p.dp[0]) - w / 2, 0), Math.max(Math.abs(q[1] - p.dp[1]) - h / 2, 0)) - rOf(p);
          const la = add2(p.dp, u, rOf(p) + 0.3), lb = add2(q, u, -t), box = Spots.box(q[0], q[1], w + 2, h + 2, 0);
          best = { q, u, box, lead: gap > 0.3 && dist2(la, lb) > 1.2 ? [la, lb] : null, cost: 0, free: !spots.hitsW(box, (tt) => (tt === 'road' ? 0.3 : tt === 'cable' ? 4 : 10)), hand: true, moved: Math.hypot(q[0] - q0[0], q[1] - q0[1]) > 0.05 };
        }
        const LRd = !best ? lkGet(id, p.dp) : null; // ((beta 7.21, fast edits) its place kept, with its pole: its middle there (larger or smaller: about it), its line as then
        if (LRd && Array.isArray(LRd.v.q) && Array.isArray(LRd.v.u)) { const q = lkSh(LRd.v.q, LRd.d), u = LRd.v.u, t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9), la = add2(p.dp, u, rOf(p) + 0.3), lb = add2(q, u, -t);
          best = { q, u, box: Spots.box(q[0], q[1], w + 2, h + 2, 0), lead: dist2(la, lb) > 1.2 ? [la, lb] : null, cost: LRd.v.cost, free: LRd.v.free }; }
        if (!best) for (const dd of [1, 4, 8, 13, 19, 27, 37, 50, 66]) for (let a = 0; a < 360; a += 15) {
          const u = rotv([1, 0], a), t = Math.min(Math.abs(u[0]) > 1e-9 ? (w / 2) / Math.abs(u[0]) : 1e9, Math.abs(u[1]) > 1e-9 ? (h / 2) / Math.abs(u[1]) : 1e9), q = add2(p.dp, u, rOf(p) + dd + t);
          const own = cellHoldsQ(q, w / 2, h / 2, p.E, p.N); if (!own && !(cellHoldsQ(q, w / 2, h / 2, q[0], q[1]) && used.has(key(ci(q[0]), cj(q[1]))))) continue;
          const box = Spots.box(q[0], q[1], w + 2, h + 2, 0), hb = spots.hitsW(box, W_IN), la = add2(p.dp, u, rOf(p) + 0.3), lb = add2(q, u, -t), L = dist2(la, lb), ln = L > 1.2 ? Spots.box((la[0] + lb[0]) / 2, (la[1] + lb[1]) / 2, L, 0.3, deg(u)) : null;
          const np = ptIn(q, w, h), cost = (hb + np * 10) * 10 + (ln ? spots.hitsW(ln, LD_IN) * 4 : 0) + (own ? 0 : 25) + dd * 0.15 + Math.min(a, 360 - a) / 15 * 0.01;
          if (!best || cost < best.cost - 1e-9) best = { q, u, box, lead: ln ? [la, lb] : null, cost, free: !np && hb < 4 }; // (free: over a road or two at most)
        }
        if (!best) { detMiss.push(x.I.no); continue; } // (no printed sheet has room for it near its pole: said in the notes)
        if (!best.hand) lkPut(id, { an: p.dp, q: best.q, u: best.u, cost: best.cost, free: best.free });
        const D = riserDraw(x.I, riserK(hK * pkm, FI * fz), riserEd(p, false).O), x0 = best.q[0] - w / 2, y0 = best.q[1] - h / 2, k0 = o.model.length, fb = [x0 - 1.5 * s, y0 - 1 * s, x0 + (RISER_W + 1.5) * s, y0 + (RISER_H + 1) * s]; // ((beta 7.20, riser detail) its labels as the user wrote them)
        maskOut(d, o, Z.d, fb); // ((beta 7.19, riser detail) its frame filled white: what is under it does not show (drawn first, then the detail; the whole of it after the plan's own items: DT))
        o.lwpoly(Z.d, [[fb[0], fb[1]], [fb[2], fb[1]], [fb[2], fb[3]], [fb[0], fb[3]]], { closed: true });
        const PR = riserPut(o, D, x0, y0, s, { ...Z, ...Z.dash(1.8 * FI * fz * uPg) }); if (best.lead) o.lwpoly(...ldr(Z.d, best.lead)); // (its line to its pole as a photo's: the kit's PLAN LEADER)
        // ((beta 7.20, riser detail) each of its labels an item of the Drawing, as the plan's other labels (rdl:<pointId>:<key>, kind riserlbl): its texts, its symbol
        // (the end point's) and its leader (LEAD: the leader's first point stays at its part, the arrow there); moved from the detail's middle (at), so that it
        // goes with the detail; its texts written here (ownTx: job.text taken above), its place, style and hiding by the Drawing's own way (DT); tip: its part)
        const lbR = new Set(), lbIds = [];
        { const byK = new Map(); for (const [q, r] of PR) if (q.lb) { lbR.add(r); (byK.get(q.lb) || byK.set(q.lb, []).get(q.lb)).push([q, r]); }
          for (const [key, QR] of byK) { const lid = `rdl:${p.id}:${key}`, t0 = D.lbl && D.lbl[key] ? D.lbl[key].tip : null; let g = OWN.get(lid); if (!g) { g = { id: lid, kind: 'riserlbl', p, recs: [] }; OWN.set(lid, g); }
            Object.assign(g, { at: [best.q[0], best.q[1]], tip: t0 ? [x0 + t0[0] * s, y0 + t0[1] * s] : null, rdS: s, rdKey: key, ownTx: true }); for (const [q, r] of QR) { g.recs.push(r); if (q.ld) LEAD.add(r); } lbIds.push(lid); } }
        x.lbl = RISER_LBL.filter((k) => lbIds.includes(`rdl:${p.id}:${k}`) && !HIDE0.has(`rdl:${p.id}:${k}`)); // (its labels drawn: not those hidden, as on its own sheet)
        spots.add(best.box, 'photo'); if (best.lead) spots.line(best.lead, 0.3);
        detOn.set(x, { at: [+best.q[0].toFixed(2), +best.q[1].toFixed(2)], w: +w.toFixed(2), h: +h.toFixed(2), line: !!best.lead, free: best.free, ...(best.hand ? { how: 'by hand' } : {}), ...(Math.abs(fz - 1) > 1e-9 ? { scale: +fz.toFixed(3) } : {}), ...(best.moved ? { kept: 'inside its sheet' } : {}) });
        RDMV.push({ id, p, recs: o.model.slice(k0), box: [+best.q[0].toFixed(3), +best.q[1].toFixed(3), +(fb[2] - fb[0]).toFixed(3), +(fb[3] - fb[1]).toFixed(3), 0], how: best.hand ? 'by hand' : 'auto', fz, lbR, lbIds }); // ((beta 7.20) lbR, lbIds: its labels, items of their own)
      }
    }
    if (RISERS.length) { // (stage 11, riser detail) where each riser's detail went, for the app and the checks; none: no such key (the report as before)
      rep.riserDetails = RISERS.map((x) => ({ id: String(x.p.id), pole: x.I ? x.I.no : String(x.p.poleId || x.p.id), show: x.show, ...(x.show === 'page' && detAt.has(x) ? { sheet: detAt.get(x).sheet } : {}), ...(detOn.has(x) ? { plan: detOn.get(x) } : {}),
        ...(x.show !== 'none' && cefIso() ? { model: 'CEF' } : {}), /* ((beta 7.19, riser detail) drawn with the CEF editor's model) */ sizes: { pipeD: x.I.pipeD, pipeL: x.I.pipeL, guardL: x.I.guardL, encW: x.I.encW, encH: x.I.encH, cdD: x.I.cdD, cdR: x.I.cdR, cdL: x.I.cdL, cdFrom: x.I.cdOwn ? 'typed' : x.I.cdL ? 'plan' : null }, to: x.I.to ? { id: x.I.to.id, kind: x.I.to.kind, point: x.I.to.pid, existing: x.I.to.ex } : null, texts: riserTexts(x.I),
        // ((beta 7.20, riser detail) the riser proposed or existing; its closures (on the riser, in the pit below: new, existing or none; set by the user, or as the
        // records have them: rec), its loops' words; its labels drawn (each rdl:<pointId>:<key> on the plan, an item of the Drawing)
        ...(x.I.post ? { post: { kind: x.I.post.kind, n: x.I.post.n, w: x.I.post.w, h: x.I.post.h, existing: x.I.post.ex } } : {}), /* ((beta 7.22, entrance post) on a concrete service entrance post */
        kind: x.I.kind, closures: { up: x.I.clo ? (x.I.clo.ex ? 'existing' : 'new') : 'none', dn: x.I.cloRec.dn == null ? null : x.I.cloDn ? (x.I.cloDn.ex ? 'existing' : 'new') : 'none', rec: x.I.cloRec }, loops: { up: x.I.loop.s, dn: x.I.loopDn ? x.I.loopDn.s : null }, ...(x.lbl ? { labels: x.lbl } : {}) }));
      const nP = RISERS.filter((x) => x.show === 'page').length, nO = detOn.size, nBad = [...detOn.values()].filter((v) => !v.free).length;
      if (detMiss.length) rep.notes.push(`Riser details left off the plan (no room for them near their pole on a printed sheet): ${detMiss.join(', ')}: give them a sheet of their own`);
      if (nP || nO) rep.notes.push(`Riser details: ${[nP ? `${nP} on ${detNames.length === 1 ? `${nP === 1 ? 'a sheet of its' : 'a sheet of their'} own` : `${detNames.length} sheets of their own`} (${detNames.join(', ')})` : '', nO ? `${nO} on the plan beside ${nO === 1 ? 'its pole' : 'their poles'}` : ''].filter(Boolean).join(', ')}${nBad ? `; ${nBad} on the plan with no free place near ${nBad === 1 ? 'its pole' : 'their poles'} (placed where ${nBad === 1 ? 'it covers' : 'they cover'} least: move ${nBad === 1 ? 'it' : 'them'} to its own sheet if it is in the way)` : ''}`);
    }
    /* (beta 7.10, Plan kept) every photo on a printed sheet (see build): the cells each photo's frame is in (upright, or turned in its Tidy block: its corners,
       and the four cells round a grid corner inside it), those the line of a photo placed by hand passes, and those of each point's symbol where
       the plan draws it (a pole beside its road can be drawn over the edge of its pin's cell); the ones no GEO sheet prints go to rep._offCells
       ([E, N, place] inside each), for build to add. A photo across a sheet's edge says the sheets it is cut on (photoAt[id].cut: their names as
       the plan writes them), for the Drawing to outline it. */
    let OFFC = null; { const off = new Map(), IN = 0.05, offAt = (i, j, lk) => { const k = key(i, j); if (!used.has(k) && !off.has(k)) off.set(k, [gox + (i + 0.5) * cell, goy + (j + 0.5) * cell, lk]); };
      const frameCells = (a) => {
        const t = (+a.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), hw = Math.max(0, a.w / 2 - IN), hh = Math.max(0, a.h / 2 - IN), C = new Map(), at = (i, j) => C.set(key(i, j), [i, j]);
        const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [a.x + u * hw * c - v * hh * s, a.y + u * hw * s + v * hh * c]); P.forEach((q) => at(ci(q[0]), cj(q[1])));
        const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
        for (let i = ci(Math.min(...xs)) + 1; i <= ci(Math.max(...xs)); i++) for (let j = cj(Math.min(...ys)) + 1; j <= cj(Math.max(...ys)); j++) {
          const dx = gox + i * cell - a.x, dy = goy + j * cell - a.y; if (Math.abs(dx * c + dy * s) <= hw && Math.abs(-dx * s + dy * c) <= hh) { at(i - 1, j - 1); at(i, j - 1); at(i - 1, j); at(i, j); } }
        return [...C.values()];
      };
      for (const p of pts) { if (p.onPole || p.el === 'Site' || !p.dp) continue; const r = Math.max(0.3, Math.min(5, rOf(p) || 0)) - IN, lk = locOfPt.get(p) || 0; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) offAt(ci(p.dp[0] + u * r), cj(p.dp[1] + v * r), lk); } // (a point drawn beside its road in a cell next to its own: its symbol too)
      for (const [id, a] of Object.entries(rep.photoAt)) {
        const p = ptById.get(id), lk = (p && locOfPt.get(p)) || 0, C = frameCells(a); C.forEach(([i, j]) => offAt(i, j, lk));
        if (a.how === 'by hand' && a.line) for (let s = 0; s + 1 < a.line.length; s++) { const u = a.line[s], v = a.line[s + 1], n = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]))); for (let k = 0; k <= n; k++) offAt(ci(u[0] + (v[0] - u[0]) * k / n), cj(u[1] + (v[1] - u[1]) * k / n), lk); }
        if (C.length > 1) a.cut = C.filter(([i, j]) => used.has(key(i, j))).map(([i, j]) => cellName(i, j)).sort();
      }
      OFFC = { off, offAt, frameCells }; } // ((beta 7.11, Drawing tools) the labels, numbers, details and other elements placed by hand: at the end of the build (DT), once each is where it goes)
    const notesAt = rep.notes.length; // ((beta 7.11, Drawing tools) where the notes of the items placed by hand go (DT), as before)
    rep.drawnAt = Object.fromEntries(pts.map((p) => [String(p.id), p.dp ? [p.dp[0], p.dp[1]] : [p.E, p.N]])); // (beta 7.9, Drawing preview) where the plan draws each point (beside its road), for the Drawing
    if (job.debug) rep.layout = { grid: { gox, goy, cell }, poles: poleOrder.map((p) => ({ id: String(p.id), E: p.E, N: p.N, dp: p.dp, td: p.td, ov: p.ov, rr: p._rr, lblFar: p.lblFar, lblDir: p.lblDir })), labels: spots.list.filter((b) => /^label/.test(b.tag || '') && b.tag !== 'label:site').map((b) => [b.cx, b.cy, b.hw, b.hh, b.ux, b.uy, b.vx, b.vy]), marks: photoPl.out.map(({ p, ph, w, h, q, u, how, lead }) => ({ lead: lead || null, id: String(p.id), pid: p.poleId, el: p.el, dp: p.dp, td: p.td, q, u, ph: !!ph, w, h, r: rOf(p), how })) };
    if (photoPl.shrunk.length) { const sz = (x) => `${x.p.poleId || x.p.id} ${+(PHMM * x.k).toFixed(1)} mm${x.over ? ' (covering least)' : ''}`; rep.notes.push(`Photos drawn smaller: no place at their size (${+PHMM.toFixed(1)} mm) near their pole, nor further out with a line; the pole first, then its details, then its photo (${photoPl.shrunk.length}): ${photoPl.shrunk.slice(0, 20).map(sz).join(', ')}${photoPl.shrunk.length > 20 ? '…' : ''}`); } // beta 6.7
    if (!TIDY && photoPl.left.length) rep.notes.push(`Photos left out (no place even at their smallest step; the point's number is on the plan; its photo is in the folder): ${photoPl.left.length}: ${photoPl.left.slice(0, 12).map((p) => p.poleId || p.id).join(', ')}${photoPl.left.length > 12 ? '…' : ''}`); // (beta 6.7: never, as far as the measures go)
    if (TIDY && photoPl.left.length) rep.notes.push(`Photos with no free place near their pole (left out: the point's number is on the plan; its photo is in the folder): ${photoPl.left.map((p) => p.poleId || p.id).join(', ')}`); // beta 4.8
    rep.photoSize = +Lp.toFixed(1); rep.photosNotFree = photoPl.miss; rep.photosAsNumber = nNoRoom; rep.markMode = markMode;
    const withPh = new Set([...photoPl.out.filter((x) => x.ph).map((x) => String(x.p.id)), ...[...tidyCard].map((p) => String(p.id))]); /* (beta 4.8: with Tidy's photos in their labels) */ /* (v2.42.26: no room for its photo: its number; beta 4.1: by the photos placed) */ rep.marks = markOrder.filter((p) => p.el !== 'Site' || withPh.has(String(p.id))).map((p) => [p.seq, String(p.id), withPh.has(String(p.id)) ? (markMode === 'both' && p.el !== 'Site' ? 'photo+number' : 'photo') : 'number']); // v2.40: the numbers on the plan (beta 7.3: none for a site)
    /** (beta 7.11, Drawing tools) the element a point's lat / long belongs to: [id, kind, point, info] */
    const llOwn = (p) => (p.el === 'ODC' || p.el === 'ODF' || p.el === 'Site' ? [`sitelbl:${p.id}`, 'sitedetails', p, null] : p.el === 'NAP' ? [`nap:${p.id}`, 'nap', p, null] : p.el === 'Closure' ? [`clolbl:${p.id}`, 'closurelabel', p, null] : [`pole:${p.id}`, 'pole', p, null]);
    /** (beta 7.22, parts) its own item, ll:<pointId>: the part of the point's symbol (a site's, the NAP's, the closure's, the block's), a text of llOwn's kind until 7.21 */
    const llOwn2 = (p) => { const k = llOwn(p)[1]; return llPart(p, k === 'sitedetails' ? `site:${p.id}` : k === 'closurelabel' ? `clo:${p.id}` : llOwn(p)[0], k, llOwn(p)[0]); };
    // 11. coordinates of the points that are not poles
    // v2.37: smaller, where they cover nothing (none for a NAP or closure drawn on its pole)
    for (const p of pts) {
      if (p.el === 'Pole' || p.onPole) continue;
      if (JNW[p.el] || (p.el === 'Site' && !/olt/i.test(p.siteKind || '')) || (p.el === 'Closure' && BUB(p))) continue; // beta 7.4 / 2.45.6: none for a pull-off or cross-over (the drafter took it off); a tower's is under its name (see its name group) ((beta 7.11, Drawing tools) a closure with a bubble callout: in it)
      if (llDone.has(p) || !llOk(p)) continue; // ((beta 7.16, Fixes) in its ID's Tidy label; none known: none (it read the toFixed of none))
      const q0 = inl.has(p) ? inl.get(p).at : [p.E, p.N], ext = inl.has(p) ? Math.max(inl.get(p).hl, inl.get(p).hh) : 3, hL = TIDY ? TS.sm / kAt(q0[0], q0[1]) : +(job.poleStyle || {}).llH > 0 ? +job.poleStyle.llH : 1.2, w = (llOne(p) ? 20 : 10) * hL * CHW, h = (llOne(p) ? 1 : 2) * 1.67 * hL; // (beta 4.3: the lat/long height of the drawing style) ((beta 7.23, fixes) on one line: twice as wide, one line high)
      const A = llAt.get(p); if (A) { owning(...A.own, () => o.mtext(lay('LATLONG'), A.at[0], A.at[1], hL, llMt(p), { style: '样式 1', att: A.att, ...(A.dir ? { dir: A.dir } : {}), color: +(job.poleStyle || {}).llColor || null })); continue; } // ((beta 7.16, Fixes) right under its ID, with it: the place taken with the ID's)
      // v2.41: where every place is taken, over a road edge line or the cable rather than over an ID, a number or a photo
      const kq = TIDY ? kAt(q0[0], q0[1]) : 1, cs = []; for (const r of [ext + 1.5 / kq, ext + 5 / kq, ext + 9 / kq, ext + 13 / kq, ext + 18 / kq]) for (const a of [-45, 45, -135, 135, -90, 90, 0, 180]) { /* (beta 4.8: on a finer grid, as much nearer) */ const u = rotv([1, 0], a), c = add2(q0, u, r + w / 2 * Math.abs(u[0]) + h / 2 * Math.abs(u[1])); cs.push({ q: [c[0] - w / 2, c[1] + h / 2], boxes: [Spots.box(c[0], c[1], w * 1.1, h, 0)] }); }
      const csIn = TIDY ? [...cs.filter((x) => inCellBox(x.boxes[0], q0[0], q0[1])), ...cs.filter((x) => !inCellBox(x.boxes[0], q0[0], q0[1]))] : cs, c = lkPick(`ll:${p.id}`, csIn, () => pickW(spots, csIn, LL_W)); spots.add(c.boxes); // (beta 4.8: Tidy: a free place wholly on its sheet first) ((beta 7.21, fast edits) its place kept)
      owning(...llOwn2(p), () => o.mtext(lay('LATLONG'), c.q[0], c.q[1], hL, llMt(p), { style: '样式 1', color: +(job.poleStyle || {}).llColor || null })); // ((beta 7.11, Drawing tools) with its element: a site's details, a NAP, a closure's label, a box)
    }
    // 12. v2.34: the name of every named road on every GEO sheet it crosses (once per sheet), on the road where it covers no label;
    //     then buildings and places nearby (named in OpenStreetMap), turned along their road, wholly inside a sheet
    const wins = geoCells.map((c) => [gox + c.i * cell, goy + c.j * cell, gox + (c.i + 1) * cell, goy + (c.j + 1) * cell, ...(NU > 1 ? [NU] : [])]); // (beta 4.8: Tidy: with the grid's NU, for the sizes)
    const corners = (b) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, c]) => [b.cx + b.ux * b.hw * a + b.vx * b.hh * c, b.cy + b.uy * b.hw * a + b.vy * b.hh * c]);
    const inside = (b, W, m) => corners(b).every(([x, y]) => x >= W[0] + m && x <= W[2] - m && y >= W[1] + m && y <= W[3] - m);
    const byName = new Map(); R.roads.forEach((r) => { if (r.hw > 0 && r.name) (byName.get(r.name) || byName.set(r.name, []).get(r.name)).push(r); });
    let nStreets = 0, unnamedNear = 0;
    for (const W of wins) {
      for (const [name, list] of byName) {
        const txt = name.toUpperCase(), segs = [];
        for (const r of list) for (const piece of clipLine(r.pts, [W[0] + 3, W[1] + 3, W[2] - 3, W[3] - 3])) for (let k = 1; k < piece.length; k++) { const L = dist2(piece[k - 1], piece[k]); if (L >= 8) segs.push({ a: piece[k - 1], b: piece[k], L, hw: r.hw || 3 }); }
        if (!segs.length) continue;
        segs.sort((x, y) => y.L - x.L);
        let done = false;
        { const rn = wins.indexOf(W) + 1, kR = `road:${txt}#${rn}`, LR = LKI ? LKI[kR] : null; // ((beta 7.21, fast edits) its place on this sheet kept (where, how large, its angle); none: none)
          if (LR && LR.none) { lkPut(kR, LR); continue; }
          if (LR && Array.isArray(LR.q) && Number.isFinite(LR.h)) { const q = LR.q, h = LR.h, rd = LR.rd, b0 = textBox(q[0], q[1], h, txt, rd, 1, 2), b = { ...b0, hw: b0.hw + h * 1.2, hh: b0.hh + 0.35 };
            owning(kR, 'road', null, { at: [(W[0] + W[2]) / 2, (W[1] + W[3]) / 2] }, () => o.text(lay('STREET NAME'), q[0], q[1], h, txt, { rot: rd, ha: 1, va: 2, style: 'arial', color: 7, obl: 15 })); spots.add(b, 'street'); nStreets++; lkPut(kR, LR); continue; } }
        // v2.39.1: on the middle of the road, else across it from the cable (the cable runs inside the road), smaller on a narrow road
        // v2.41: a size smaller again (2 m, 1.6 m) before giving up, and a little more room round it so it does not run into a span
        //        length or a label beside it
        const slide = job.crowd && job.crowd.streets !== 'fixed', FS = slide ? [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8, 0.15, 0.85, 0.1, 0.9, 0.06, 0.94] : [0.5, 0.3, 0.7, 0.15, 0.85]; // (beta 3.8: Auto: slid along its road to a free place)
        look: for (const h of (TIDY ? (() => { const L = [3.2, 2.6, 2.0, 1.6].filter((v) => v * TS.mm >= 1.3 - 1e-6); return (L.length ? L : [3.2]).map((v) => v / (W[4] > 1 ? W[4] : 1)); })() : [3.2, 2.6, 2.0, 1.6])) for (const sg of segs.slice(0, slide ? 16 : 8)) { // (beta 4.8: on a finer grid, as much smaller)
          const u = unit(sg.a, sg.b), rd = readable(deg(u)), nv = [-u[1], u[0]];
          for (const f of FS) for (const dd of [0, 0.4, -0.4, 0.6, -0.6]) {
            const q = add2(add2(sg.a, u, f * sg.L), nv, dd * sg.hw), b0 = textBox(q[0], q[1], h, txt, rd, 1, 2), b = { ...b0, hw: b0.hw + h * 1.2, hh: b0.hh + 0.35 }; // room at its ends and sides
            if (!inside(b0, W, 1) || spots.hits(b)) continue;
            const rn = wins.indexOf(W) + 1; // ((beta 7.11, Drawing tools) road:<its name>#<n>: n the number of the GEO sheet it is written on (a name once a sheet), so its id stays when another of its labels finds no room; measured from its sheet's middle)
            owning(`road:${txt}#${rn}`, 'road', null, { at: [(W[0] + W[2]) / 2, (W[1] + W[3]) / 2] }, () => o.text(lay('STREET NAME'), q[0], q[1], h, txt, { rot: rd, ha: 1, va: 2, style: 'arial', color: 7, obl: 15 })); spots.add(b, 'street'); nStreets++; done = true; lkPut(`road:${txt}#${rn}`, { q, h, rd }); break look; // v2.42.11: black, slanted 15° (the yellow could not be read on paper)
          }
        }
        if (!done) lkPut(`road:${txt}#${wins.indexOf(W) + 1}`, { none: true });
      }
    }
    for (const p of polesOnly) if (p.near && !p.near.r.name) unnamedNear++;
    rep.streetNames = nStreets; rep.polesOnUnnamedRoads = unnamedNear;
    // 10. (v2.39.1: after the street names, which come first) the cable's name along each run, where there is room: v2.37 the size of the span lengths, close along the cable. v2.39: on
    //     every GEO sheet the run crosses (where 40 m of it are on the sheet), as the company's plans repeat it; else once
    const sheetWins = geoCells.map((c) => [gox + c.i * cell, goy + c.j * cell, gox + (c.i + 1) * cell, goy + (c.j + 1) * cell, ...(NU > 1 ? [NU] : [])]); // (beta 4.8: Tidy: with the grid's NU, for the sizes)
    const boxIn = (b, W, m) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([u, v]) => { const x = b.cx + b.ux * b.hw * u + b.vx * b.hh * v, y = b.cy + b.uy * b.hw * u + b.vy * b.hh * v; return x >= W[0] + m && x <= W[2] - m && y >= W[1] + m && y <= W[3] - m; });
    let nCableNames = 0;
    for (const ch of chains) {
      const txt = label.get(ch.cable); if (!txt || !ch.pieces || !ch.pieces.length) continue; let nameN = 0;
      const own = (W) => job.cabLabels && cabAt.some(([k, q]) => k === (ch.cable || '') && q[0] >= W[0] && q[0] <= W[2] && q[1] >= W[1] && q[1] <= W[3]); // v2.42.23: the cable's own labels on that sheet: no second tag
      const th = TIDY ? TS.span(wMed) : Math.max(1.4, 2.0 * kG), off = th * 0.75 + 0.6; // (beta 4.8: Tidy: as the span lengths)
      const place = (W, relaxed) => { const thW = th / ((W && W[4]) || 1); // (beta 4.8: Tidy: on a finer grid, as much smaller) v2.42.10 relaxed: a sheet with no free room still gets the name, where it covers least, smaller first
        const segs = [], cands = []; let total = 0;
        for (const line of ch.pieces) for (const piece of W ? clipLine(line, [W[0] + 4, W[1] + 4, W[2] - 4, W[3] - 4]) : [line]) for (let k = 1; k < piece.length; k++) { const L = dist2(piece[k - 1], piece[k]); total += L; if (L > 1) segs.push({ L, a: piece[k - 1], b: piece[k] }); }
        if (!segs.length || (W && total < (relaxed ? 25 : 40))) return false;
        segs.sort((x, y) => y.L - x.L);
        const ks = W && !relaxed ? [1, -1, 1.7, -1.7, 2.5, -2.5] : [1, -1, 1.7, -1.7, 2.5, -2.5, 3.5, -3.5]; // v2.39.1: the one fallback looks a little further out
        // v2.40: the one fallback, crowded (a short underground run between handholes), also a size smaller
        // v2.41: the name never runs past the line it names: on a short piece of cable it is made smaller to fit (down to 0.9 m)
        const tw1 = txt.length * CHW; // its width for a height of 1 m
        for (const h0 of W && !relaxed ? [thW] : [thW, thW * 0.8]) for (const sg of segs.slice(0, 12)) {
          const h = Math.min(h0, (sg.L * 0.92) / tw1); if (h < 0.9) continue;
          const o2 = h * 0.75 + 0.6, t = unit(sg.a, sg.b), rd = readable(deg(t)), nl = [-t[1], t[0]], fs = h * tw1 > sg.L * 0.6 ? [0.5] : [0.5, 0.3, 0.7, 0.15, 0.85];
          for (const k of ks) for (const f of fs) { const q = add2(add2(sg.a, t, sg.L * f), nl, k * o2), bx = textBox(q[0], q[1], h, txt, rd, 1, 2); if (!W || boxIn(bx, W, 1)) cands.push({ q, rd, h, k: Math.abs(k), boxes: [bx] }); }
        }
        if (!cands.length) return false;
        cands.sort((x, y) => (x.h < thW - 1e-9) - (y.h < thW - 1e-9) || ((!W || relaxed) && ((x.k > 2.5) - (y.k > 2.5)))); // full size first (close to the cable first, then further out), then smaller
        // on a sheet: only where it covers nothing; the one fallback: where it covers least, never over a street name if it can help it
        const wf = (t) => (t === 'street' ? 6 : t === 'road' ? 0.2 : 1), nOf = (x) => (x && x.n) || 0;
        const full = cands.filter((x) => x.h >= thW - 1e-9), small = cands.filter((x) => x.h < thW - 1e-9);
        let c = W && !relaxed ? pick(spots, cands) : full.length ? pickW(spots, full, wf) : pickW(spots, small, wf); if (W && !relaxed && c.n > 0) return false;
        if ((!W || relaxed) && nOf(c) >= 1 && small.length && full.length) { const s2 = pickW(spots, small, wf); if (s2 && nOf(s2) < nOf(c)) c = s2; } // smaller only when the full size would cover a label
        putName(c, thW); lkPut(kN, { r: 'ok', q: c.q, rd: c.rd, h: c.h || thW }); return true;
      };
      /* (beta 7.21, fast edits) on each sheet (and the run's one fallback, x) what was done kept: its name where it was (q, rd, h), none, or its cable's own
         label there (own): as then, whatever moved since */
      const putName = (c, thW) => { nameN++; owning(`cabname:${ch.ids[0]}|${ch.ids[ch.ids.length - 1]}#${nameN}`, 'cablename', null, { at: c.q, name: txt }, () => o.text(lay('MISC'), c.q[0], c.q[1], c.h || thW, txt, { rot: c.rd, ha: 1, va: 2, style: 'arial', color: (CABLE_STYLE[ch.cable] || {}).color || null })); spots.add(c.boxes); nCableNames++; }; // ((beta 7.12, Drawing edit) an element: cabname:<its run's first point>|<last point>#<n>, n from 1 in the order written)
      let kN = '';
      const kept = (k) => { kN = k; const L = LKI ? LKI[k] : null; if (!L || !['own', 'no', 'ok'].includes(L.r)) return null; lkPut(k, L); if (L.r !== 'ok') return L.r === 'own'; putName({ q: L.q, rd: L.rd, h: L.h, boxes: [textBox(L.q[0], L.q[1], L.h, txt, L.rd, 1, 2)] }, L.h); return true; };
      const kBase = `cn:${ch.ids[0]}|${ch.ids[ch.ids.length - 1]}`;
      let n = 0; for (const [wi, W] of sheetWins.entries()) { const K = kept(`${kBase}:${wi}`); if (K != null) { if (K) n++; continue; } if (own(W)) { lkPut(kN, { r: 'own' }); n++; } else if (place(W) || place(W, true)) n++; else lkPut(kN, { r: 'no' }); } // v2.42.10: on every GEO sheet the run crosses (v2.42.23: where it has no label of its own)
      if (!n && !(job.cabLabels && cabDone.has(ch.cable || ''))) { const K = kept(`${kBase}:x`); if (K == null && !place(null)) lkPut(kN, { r: 'no' }); }
    }
    let nPois = 0, nIcons = 0; const placed = [], poiSkip = { outside: 0, dup: 0, noRoom: 0 }; // v2.39.1: why a place was not written
    // v2.35.6: the landmark's icon (OpenStreetMap Carto / Maki, CC0) as a block of solid fills, on its own layer
    const LMB = Array.isArray(job.lmBlocks) ? job.lmBlocks : null, lmRefs = job.lmRefs || [], ICON = 4 / (TIDY ? NU : 1), LMLAY = 'G-ESAA LANDMARK'; // (beta 6.0: Tidy: its icon as printed at the template's grid)
    /* beta 6.0 (the owner: "have the landmarks text labels shrink to accommodate the pole details but landmarks must be readable"): Tidy
       places the landmark names after the pole blocks, so a block never makes way for one; a name takes the room left: 1.6 mm high on the
       A3 sheet, a little further, then smaller to 1.3 mm at the least; where none is free at 1.3 mm its name is left out (its icon kept
       where it fits) and counted in the README. Standard: as before (2 m, then 1.6 m). */
    const LM_MM = TIDY ? (v) => v / ((printK || 0.62) * NU) : null, LS = TIDY ? 1 / NU : 1, lmStat = { shrunk: 0, moved: 0, minMm: null, wrapped: 0, abbreviated: 0, abbrWrapped: 0 };
    const iconName = (i) => 'GESAA_LM_' + String(lmRefs[i] || i).replace(/^[cm]:/, '').replace(/[^A-Za-z0-9]+/g, '_').toUpperCase();
    const wantIcons = LMB && job.lmIcons !== false ? [...new Set((job.pois || []).map((q) => q.icon).filter((i) => Number.isInteger(i) && i >= 0 && LMB[i]))] : [];
    if (wantIcons.length) { addLayer(d, S, LMLAY, 7); fillBlocks(d, S, wantIcons.map((i) => ({ name: iconName(i), icon: LMB[i] }))); }
    // beta 6.1: the name on one or two lines as before (22 letters a line); wrapped onto k lines as evenly as it goes; the standard abbreviations
    const lmWrap0 = (nm) => { const L = []; for (const w of nm.split(/\s+/)) { const l = L.length - 1; if (l >= 0 && (L[l] + ' ' + w).length <= 22) L[l] += ' ' + w; else L.push(w); } if (L.length > 2) { L.length = 2; L[1] = L[1].slice(0, 20) + '...'; } return L; }; // two lines at most
    const lmWrapN = (nm, k) => { const w = nm.split(/\s+/); if (w.length < k) return null; let best = null; const go = (i, acc) => { if (acc.length === k - 1) { const L = [...acc, w.slice(i).join(' ')], m = Math.max(...L.map((x) => x.length)); if (!best || m < best.m) best = { L, m }; return; } for (let e = i + 1; e <= w.length - (k - 1 - acc.length); e++) go(e, [...acc, w.slice(i, e).join(' ')]); }; go(0, []); return best && best.m <= 30 ? best.L : null; };
    const LM_AB_W = [['ELEMENTARY', 'ELEM.'], ['SCHOOL', 'SCH.'], ['NATIONAL', "NAT'L"], ['BARANGAY', 'BRGY.'], ['STREET', 'ST.'], ['AVENUE', 'AVE.'], ['CHURCH', 'CH.'], ['HOSPITAL', 'HOSP.'], ['MARKET', 'MKT.'], ['BUILDING', 'BLDG.'], ['CENTER', 'CTR.'], ['CENTRE', 'CTR.'], ['SUBDIVISION', 'SUBD.'], ['UNIVERSITY', 'UNIV.'], ['MEMORIAL', 'MEM.'], ['STATION', 'STA.'], ['CORPORATION', 'CORP.'], ['INCORPORATED', 'INC.']];
    const LM_AB_P = [['NATIONAL HIGH SCHOOL', 'NHS'], ['ELEMENTARY SCHOOL', 'ES'], ['HIGH SCHOOL', 'HS']];
    const abCase = (src, ab, acro) => (acro || src === src.toUpperCase() ? ab : src === src.toLowerCase() ? ab.toLowerCase() : ab.charAt(0) + ab.slice(1).toLowerCase()); // case kept
    const abSub = (nm, list, acro) => list.reduce((t, [w, ab]) => t.replace(new RegExp('(^|[^A-Za-z0-9])(' + w.replace(/ /g, '\\s+') + ')(?=$|[^A-Za-z0-9])', 'gi'), (m0, pre, src) => pre + abCase(src, ab, acro)), nm);
    const lmAbbr = (nm) => { const a = abSub(nm, LM_AB_W, false), b = abSub(abSub(nm, LM_AB_P, true), LM_AB_W, false); return [...new Set([a, b])].filter((x) => x !== nm); }; // the words, then the school names as letters too
    const lmMode = ['always', 'hide'].includes(job.lmMode) ? job.lmMode : 'room'; poiSkip.hidden = 0; let poisAlways = 0; // beta 3.8: landmark names (Drawing style → Crowded places)
    for (const poi of job.pois || []) {
      const name = String(poi.name || '').trim().toUpperCase(); if (!name || !Number.isFinite(poi.E) || !Number.isFinite(poi.N)) continue;
      const q0 = [poi.E, poi.N], W = wins.find((w) => q0[0] >= w[0] && q0[0] <= w[2] && q0[1] >= w[1] && q0[1] <= w[3]);
      if (!W) { poiSkip.outside++; continue; } if (placed.some((x) => x.name === name && dist2(x.q, q0) < 60)) { poiSkip.dup++; continue; }
      const ic = job.lmIcons !== false && Number.isInteger(poi.icon) && poi.icon >= 0 && S.blocks.has(iconName(poi.icon)) ? iconName(poi.icon) : null; // (beta 6.7: Drawing style › Landmarks › Icons: Off, none)
      const lmId = `lm:${name}@${Math.round(poi.E)},${Math.round(poi.N)}`, lmIn = { at: q0 }; // ((beta 7.11, Drawing tools) a landmark, its icon and its name: lm:<its name>@<E>,<N> (whole metres); measured from its place)
      const LLm = LKI ? LKI[lmId] : null, lkLm = !!(LLm && ['ok', 'none', 'hid'].includes(LLm.r)); // ((beta 7.21, fast edits) kept: its icon or not, its name where it was (which wording, size, place), or none)
      const ib = ic ? Spots.box(q0[0], q0[1], ICON * 1.1, ICON * 1.1, 0) : null, useIcon = lkLm ? !!(ib && LLm.icon) : !!(ib && !spots.hits(ib) && !R.idx.inside(q0, -1, -1));
      if (lmMode === 'hide') { if (useIcon) { owning(lmId, 'landmark', null, lmIn, () => o.insert(LMLAY, ic, q0[0], q0[1], { scale: ICON })); spots.add(ib); nIcons++; } poiSkip.hidden++; placed.push({ name, q: q0 }); lkPut(lmId, { r: 'hid', icon: useIcon }); continue; } // (beta 3.8: hidden names: their icons only)
      // beta 6.1 (the owner: "wrap the text so that we can squeeze even more space or we can shorten the name example from elementary to
      // elem only"): Tidy: a name with no room even at 1.3 mm is tried again wrapped onto two, then three lines, then shortened with
      // standard abbreviations (whole words), then both, each from 1.6 mm down to 1.3 mm; the least change that fits wins and a name is
      // left out only when none fits (Standard: as before)
      const lmVars = [{ lines: lmWrap0(name), kind: '' }];
      if (TIDY) { const seen = new Set([lmVars[0].lines.join('\n')]), addV = (L, kind) => { if (L && !seen.has(L.join('\n'))) { seen.add(L.join('\n')); lmVars.push({ lines: L, kind }); } };
        for (const [nm, ab] of [[name, false], ...lmAbbr(name).map((x) => [x, true])]) { if (ab) addV(lmWrap0(nm), 'abbr'); for (const k of [2, 3]) addV(lmWrapN(nm, k), ab ? 'abbr+wrap' : 'wrap'); } }
      const nr = nearestRoad(R.roads, q0, 45), u = nr ? nr.dir : [1, 0], rd = readable(deg(u)), ru = [Math.cos(rd * Math.PI / 180), Math.sin(rd * Math.PI / 180)], rv = [-ru[1], ru[0]];
      const cands = [];
      // v2.39.1: the whole text off the roads; when nothing is free close by, a little further (to 20 m), then smaller (2.0)
      // v2.42.10: a size smaller (2 m, else 1.6 m: they crowded the plan), and their boxes as wide as AutoCAD draws the capitals, two
      // lines as tall as AutoCAD spaces them (the names overlapped one another in AutoCAD)
      let c = null, used = lmVars[0]; const allC = []; let lmAlw = false; // (beta 3.8: every place tried, for Always)
      const B1 = [0, 4, -4, 8, -8, 12, -12], A1 = [0, 5, -5, 10, -10], B2 = [16, -16, 20, -20], A2 = [0, 5, -5, 10, -10, 15, -15], B3 = [0, 3.5, -3.5, 7, -7, 10.5, -10.5, 14, -14, 17.5, -17.5], A3 = [0, 4, -4, 8, -8, 12, -12], sv = (L) => L.map((v) => v * LS);
      const B4 = [0, 5, -5, 10, -10, 15, -15, 20, -20, 25, -25], A4 = [0, 6, -6, 12, -12, 18, -18]; // (beta 6.0: Tidy: the smallest sizes a little further too)
      const LAD = TIDY ? [[LM_MM(1.6), sv(B1), sv(A1)], [LM_MM(1.6), sv(B2), sv(A2)], [LM_MM(1.6), sv(B3), sv(A3)], [LM_MM(1.45), sv(B4), sv(A4)], [LM_MM(1.3), sv(B4), sv(A4)]] : [[2.0, B1, A1], [2.0, B2, A2], [1.6, B3, A3]];
      const lmBox = (q, th, vr) => { const wide = vr.lines.reduce((a, b) => (b.length > a.length ? b : a), ''), tall = vr.lines.length, bx = textBox(q[0], q[1], th, wide, rd, 1, 2); bx.hw *= 1.3; bx.hh = th * (1 + (5 / 3) * (tall - 1)) * 0.65; return bx; };
      if (lkLm && LLm.r === 'ok' && lmVars[LLm.vi]) { used = lmVars[LLm.vi]; c = { q: LLm.q, th: LLm.th, boxes: [lmBox(LLm.q, LLm.th, used)] }; if (LLm.st) lmStat[LLm.st]++; if (LLm.mm != null) lmStat.minMm = lmStat.minMm == null ? LLm.mm : Math.min(lmStat.minMm, LLm.mm); if (used.kind) lmStat[used.kind === 'wrap' ? 'wrapped' : used.kind === 'abbr' ? 'abbreviated' : 'abbrWrapped']++; if (LLm.alw) { poisAlways++; lmAlw = true; } }
      else if (!lkLm) for (const [vi, vr] of lmVars.entries()) {
        const wide = vr.lines.reduce((a, b) => (b.length > a.length ? b : a), ''), tall = vr.lines.length;
        for (const [li, [th, B, A]] of LAD.entries()) {
          const bs = useIcon && li === 0 ? [ICON * 0.55 + th * (1 + (5 / 3) * (tall - 1)) * 0.65 + 0.4 * LS, -(ICON * 0.55 + th * (1 + (5 / 3) * (tall - 1)) * 0.65 + 0.4 * LS), ...B] : B;
          for (const b of bs) for (const a of A) { const q = add2(add2(q0, ru, a), rv, b), bx = textBox(q[0], q[1], th, wide, rd, 1, 2); bx.hw *= 1.3; bx.hh = th * (1 + (5 / 3) * (tall - 1)) * 0.65; if (!R.idx.inside(q, -1, -1) && !corners(bx).some((cq) => R.idx.inside(cq, -1, -1)) && inside(bx, W, 1)) cands.push({ q, th, boxes: [bx] }); }
          c = cands.find((x) => !x.boxes.some((bb) => spots.hits(bb) || (useIcon && Spots.hit(bb, ib)))); if (c) { if (TIDY) { c.st = th < LAD[0][0] - 1e-9 ? 'shrunk' : li > 0 || dist2(c.q, q0) > 13 * LS ? 'moved' : null; if (c.st) lmStat[c.st]++; const mm = th * (printK || 0.62) * NU; c.mm = mm; lmStat.minMm = lmStat.minMm == null ? mm : Math.min(lmStat.minMm, mm); } break; } if (vi === 0) allC.push(...cands); cands.length = 0;
        }
        if (c) { used = vr; c.vi = vi; if (vr.kind) lmStat[vr.kind === 'wrap' ? 'wrapped' : vr.kind === 'abbr' ? 'abbreviated' : 'abbrWrapped']++; break; }
      }
      if (!c && !lkLm && lmMode === 'always' && allC.length) { c = allC.map((x) => ({ ...x, n: x.boxes.reduce((t, bb) => t + spots.hits(bb), 0) + (x.th < 2 ? 0.1 : 0) })).sort((a, b) => a.n - b.n)[0]; c.vi = 0; poisAlways++; lmAlw = true; } // (beta 3.8: Always: where it covers least)
      lkPut(lmId, c ? { r: 'ok', icon: useIcon, vi: c.vi != null ? c.vi : lkLm ? LLm.vi : 0, q: c.q, th: c.th, ...(c.st ? { st: c.st } : lkLm && LLm.st ? { st: LLm.st } : {}), ...(c.mm != null ? { mm: c.mm } : lkLm && LLm.mm != null ? { mm: LLm.mm } : {}), ...(lmAlw ? { alw: true } : {}) } : { r: 'none', icon: useIcon });
      if (!c) { poiSkip.noRoom++; if (TIDY && useIcon) { owning(lmId, 'landmark', null, lmIn, () => o.insert(LMLAY, ic, q0[0], q0[1], { scale: ICON })); spots.add(ib); nIcons++; } continue; } // (beta 6.0: Tidy: its icon kept where it fits)
      if (useIcon) { owning(lmId, 'landmark', null, lmIn, () => o.insert(LMLAY, ic, q0[0], q0[1], { scale: ICON })); spots.add(ib); nIcons++; }
      own(`lmtx:${lmId.slice(3)}`, 'lmname', null, lmIn); owning(...partOwn(`lmtx:${lmId.slice(3)}`, 'lmname', null, lmId, 'landmark'), () => o.mtext(lay('House Number', 'MISC'), c.q[0], c.q[1], c.th, used.lines.map(mtextEsc).join('\\P'), { style: 'PDF Arial', att: 5, color: 7, dir: ru })); spots.add(c.boxes); placed.push({ name, q: q0 }); nPois++; // ((beta 7.22, parts) its name an item of its own: lmtx:<its name>@<E>,<N>, as its icon)
    }
    // (beta 7.24, houses and reference) the names of the picked reference items (see the houses above): after the landmarks, each beside its pin or
    // along its line or its area's edge (slid along it up to 60 m), where it covers least on its sheet; 2 m high (Tidy: 1.6 mm printed), or the kit's PLAN REFERENCE height
    if (refDo && refDo.names.length) {
      const RH = kitH('PLAN REFERENCE', 1, (printK || 0.62) * NU) || (TIDY ? 1.6 / ((printK || 0.62) * NU) : 2.0), pr = 0.9 / NU;
      for (const it of refDo.names) {
        const W = wins.find((w) => it.q[0] >= w[0] && it.q[0] <= w[2] && it.q[1] >= w[1] && it.q[1] <= w[3]), rd = it.kind === 'pin' ? 0 : readable(deg(it.u)), ru = [Math.cos(rd * Math.PI / 180), Math.sin(rd * Math.PI / 180)], rv = [-ru[1], ru[0]], C = [];
        const rw = it.rw != null ? it.rw : pr, rh = it.rh != null ? it.rh : pr; // ((beta 7.24) the pin's symbol or icon: half its width and height)
        if (it.kind === 'pin') for (const s of [1, 2, 3]) C.push({ d: [rw + 0.4 * RH * s, 0], ha: 0 }, { d: [-(rw + 0.4 * RH * s), 0], ha: 2 }, { d: [0, rh + 0.9 * RH * s], ha: 1 }, { d: [0, -(rh + 0.9 * RH * s) - (it.dn || 0)], ha: 1 }); // (below a map pin: below its tip)
        else for (const a of [0, 4, -4, 8, -8, 14, -14, 20, -20, 30, -30]) for (const b of [0.9, -0.9, 1.8, -1.8]) C.push({ d: [ru[0] * a * RH + rv[0] * b * RH, ru[1] * a * RH + rv[1] * b * RH], ha: 1 });
        const cs = C.map((c, i) => { const x = it.q[0] + c.d[0], y = it.q[1] + c.d[1], bx = textBoxA(x, y, RH, it.nm, rd, c.ha, 2); return { x, y, ha: c.ha, bx, i, n: spots.hitsW(bx, LL_W) + (W && !inside(bx, W, 1) ? 100 : 0) }; });
        const c = cs.find((z) => !z.n) || cs.slice().sort((a, b) => a.n - b.n || a.i - b.i)[0];
        const tid = `reftx:${it.rid.slice(it.rid.indexOf(':') + 1)}`; own(tid, 'refname', null, { label: it.nm, at: [c.x, c.y] }); // ((beta 7.26, grid and reference items) its name an item of its own, the part of its pin, line or area
        owning(...partOwn(tid, 'refname', null, it.rid, 'refname'), () => o.text(refDo.lay, c.x, c.y, RH, it.nm, kitT('PLAN REFERENCE', { ...(rd ? { rot: rd } : {}), ha: c.ha, va: 2, style: 'arial' }))); spots.add(c.bx);
      }
    }
    /* beta 4.7: Tidy: a loop's length, an ID or a span length the steps before left over another text (their place was worked out
       narrower than AutoCAD draws capitals, e.g. a loop's length over a dummy NAP's ID): slid a little along its line or out from it
       (8 m at most), where it covers nothing (Standard keeps them as they are). beta 4.8: the texts as they are now (the Tidy labels
       are placed before the span lengths and the rest: see the end of step 8); a Tidy label itself is not moved. */
    if (tidy) {
      scanTexts(); const { tx, txR, tRecs, gv } = TX;
      const NUDGE_W = (t) => (t === 'road' ? 0 : 1);
      for (const M of tRecs.slice().reverse()) { // (the later first: the one placed last moves)
        const kSl = `sl:${gv(M.r, 8, '')}|${gv(M.r, 1, '')}|${M.x0},${M.y0}`, LSl = LKI ? LKI[kSl] : null, slK = !!(LSl && (LSl.s === 'no' || LSl.s === 'stay' || Array.isArray(LSl.s))); // ((beta 7.21, fast edits) slid as then (or not), whatever is round it now
        if (slK) { lkPut(kSl, LSl); if (!Array.isArray(LSl.s)) continue; } else { M.rb._k--; const over = txR.hits(M.rb); M.rb._k++; if (!over) { lkPut(kSl, { s: 'no' }); continue; } } // (only a text that really overlaps another: its real size, not the margin)
        M.bx._k--;
        const own = spots.list.filter((b) => b._k > 0 && Math.hypot(b.cx - M.bx.cx, b.cy - M.bx.cy) < M.h0 * 0.5 && Math.abs(b.ux * M.u[1] - b.uy * M.u[0]) < 0.05 && Math.abs(b.hh - M.bx.hh) < M.h0 * 0.35 && b.hw < M.bx.hw * 1.6 + M.h0); // (its own place, kept by the step that wrote it: a text's box, not the cable beside it)
        own.forEach((b) => { b._k--; });
        const v = [-M.u[1], M.u[0]], tries = []; if (!slK) for (const sa of [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6, -6, 8, -8]) for (const sv of [0, 1, -1, 2, -2, 3.5, -3.5, 5, -5, 7, -7]) if ((sa || sv) && Math.hypot(sa, sv) <= 8) tries.push([sa, sv]); // (8 m at most)
        tries.sort((x, y) => Math.abs(x[0]) + 1.5 * Math.abs(x[1]) - Math.abs(y[0]) - 1.5 * Math.abs(y[1]));
        const ok = slK ? LSl.s : tries.find(([sa, sv]) => { const d0 = [M.u[0] * sa + v[0] * sv, M.u[1] * sa + v[1] * sv], nb2 = { ...M.bx, cx: M.bx.cx + d0[0], cy: M.bx.cy + d0[1] }; return !tx.hits(nb2) && !spots.hitsW(nb2, NUDGE_W) && cellHolds({ ...nb2, hw: nb2.hw / 1.3 }, M.x0, M.y0); });
        if (!ok) { own.forEach((b) => { b._k++; }); M.bx._k++; lkPut(kSl, { s: 'stay' }); continue; }
        if (!slK) lkPut(kSl, { s: ok });
        const d0 = [M.u[0] * ok[0] + v[0] * ok[1], M.u[1] * ok[0] + v[1] * ok[1]], mv = (c, dd) => setFirst(M.r, c, F(+gv(M.r, c, 0) + dd));
        mv(10, d0[0]); mv(20, d0[1]); if (gv(M.r, 11, null) != null) { mv(11, d0[0]); mv(21, d0[1]); }
        { const r = idLeadOf.get(M.r); if (r) { const k = r.map((x, i) => (x[0] === 10 ? i : 0)).filter(Boolean)[1]; if (r[k + 1][0] === 20) { r[k] = [10, F(+r[k][1] + d0[0])]; r[k + 1] = [20, F(+r[k + 1][1] + d0[1])]; } } } // (an ID's own thin line back to its block: its end follows the ID)
        M.bx = tx.add(Spots.box(M.bx.cx + d0[0], M.bx.cy + d0[1], M.bx.hw * 2, M.bx.hh * 2, M.a * 180 / Math.PI)); M.x0 += d0[0]; M.y0 += d0[1]; M.rb._k--; M.rb = txR.add(Spots.box(M.rb.cx + d0[0], M.rb.cy + d0[1], M.rb.hw * 2, M.rb.hh * 2, M.a * 180 / Math.PI));
        spots.add(Spots.box(M.bx.cx, M.bx.cy, M.bx.hw * 2, M.bx.hh * 2, M.a * 180 / Math.PI), 'label'); (T7.moved || (T7.moved = [])).push(`${gv(M.r, 1, '')} ${ok.join(',')}`);
      }
      { // beta 6.0: the pairs of texts still over each other at their real size (not two of one Tidy label, not a number's shadow), for build's choice of grid
        scanTexts(); const A = TX.all.filter((x) => +TX.gv(x.r, 62, 0) !== 250), cs = 25, cel = new Map(), seen = new Set(), PH = pinHs(); let nOv = 0;
        A.forEach((x, i) => { const R0 = Math.hypot(x.b.hw, x.b.hh); for (let a = Math.floor((x.b.cx - R0) / cs); a <= Math.floor((x.b.cx + R0) / cs); a++) for (let c = Math.floor((x.b.cy - R0) / cs); c <= Math.floor((x.b.cy + R0) / cs); c++) { const k = a + ',' + c; (cel.get(k) || cel.set(k, []).get(k)).push(i); } });
        for (const L of cel.values()) for (let p = 0; p < L.length; p++) for (let q = p + 1; q < L.length; q++) { const i = L[p], j = L[q], k = i < j ? i * 1e6 + j : j * 1e6 + i; if (seen.has(k)) continue; seen.add(k);
          const gi = tidyGrp.get(A[i].r), gj = tidyGrp.get(A[j].r); if (gi && gi === gj) continue; if (PH.size && (PH.has(TX.gv(A[i].r, 5, '')) || PH.has(TX.gv(A[j].r, 5, '')))) continue; /* ((beta 7.10, Drawing labels) one placed by hand: where it was put; not for the choice of grid) */ if (Spots.hit(A[i].b, A[j].b)) { nOv++; if (job.debug) (T7.overPairs || (T7.overPairs = [])).push([TX.gv(A[i].r, 1, ''), TX.gv(A[j].r, 1, '')]); } }
        T7.textsOver = nOv; if (rep._grid) rep._grid.ov = nOv; }
      rep.tidy = T7;
    }
    /* the vicinity map, beside the plan: the route as a bold red broken line over the street map (or a copy of the roads), the
       names of the main streets large enough at that scale (v2.34: no label, no start mark: just the route). Its viewport shows
       only that; the GEO sheets and the keymap do not. */
    const vlayH = addLayer(d, S, VLAY, 1);
    const vlt = S.ltypes.has('DASHED') ? 'DASHED' : null, WHITE = { color: 255, tc: 0xFFFFFF };
    rep.vicinities = [];
    vics.forEach((v, lk) => { // v2.38: one vicinity map for each place: its route, its points, its circle
      const vic = v.area, vb = v.vb, VDX = v.dx, vsh = v.sh, vk = vic[2] / 1500, img = v.image;
      const inLoc = (p) => (locOfPt.get(p) || 0) === lk, lpts = pts.filter(inLoc);
      if (!img) { // no picture: the roads, thin
        R.edges.forEach((l) => { for (const c of clipLine(l.pts.concat(l.closed ? [l.pts[0]] : []), vb)) if (c.length > 1) o.lwpoly(VLAY, c.map(vsh), { color: 7 }); });
        R.paths.forEach((l) => { for (const c of clipLine(l, vb)) if (c.length > 1) o.lwpoly(VLAY, c.map(vsh), { color: 8 }); });
      }
      // v2.36: the route stands out on any picture: a white band under the red broken line (v2.40: no dot at each pole any more),
      // and a circle round the area marked PROJECT AREA (yellow over a satellite picture, red over a street map).
      // v2.37: bolder (the band, the line, the dots and the circle), the label in yellow on a dark box with a yellow frame; the app
      // darkens and greys the picture outside the circle (the same circle)
      // v2.40: the cable route only (no dot at each pole: on a long route they hid the line), its width set by the map's size (vk: the
      //        map's width / 1500 m) so it reads the same on a 1.5 km or an 8 km map: the red line 1.1 % of the map's width, on a white band
      //        twice as wide
      const lch = chains.filter((ch) => ch.ids && ch.ids.length && locOfId(ch.ids[0]) === lk);
      // v2.41: its colour and width as the user set them (Drawing style; by default red / blue / green by cable, 16.5 m per 1.5 km)
      const rw = VS.routeW * vk;
      for (const ch of lch) if (ch.line && ch.line.length > 1) o.lwpoly(VLAY, ch.line.map(vsh), { w: rw * 2, ...WHITE, gen: true });
      // v2.42.10: aerial a red broken line, underground a solid red line (existing: blue); the dashes about three times the line's
      // width on the sheet (the sheets scale line types to paper, PSLTSCALE 1: the dash was 30 times the map's line before)
      const vL = S.layouts.find((x) => x.name === vicNames[lk]), vvp = vL && bigVp(vL), kv = (vvp ? num(vvp, 41, 400) : 400) / (vic[2] || 1500);
      const dash0 = (() => { const lt = S.T.find((r) => typ(r) === 'LTYPE' && get(r, 2) === vlt), d0 = lt ? Math.abs(num(lt, 49, 0.5)) : 0.5; return d0 > 0 ? d0 : 0.5; })();
      const vlts = Math.max(0.5, (3 * rw * kv) / dash0);
      for (const ch of lch) if (ch.line && ch.line.length > 1) o.lwpoly(VLAY, ch.line.map(vsh), { w: rw, color: VS.route || (ch.existing ? 5 : 1), lt: ch.ug ? null : vlt, lts: vlt && !ch.ug ? vlts : 0, gen: true });
      if (!lch.some((ch) => ch.line && ch.line.length > 1)) { // a place with no cable route (points not linked yet): a dot at each point, as before
        const vDot = (q, r, col) => o.lwpoly(VLAY, [[q[0] - r / 2, q[1], 1], [q[0] + r / 2, q[1], 1]], { closed: true, w: r, ...col }); // a filled disc of radius r
        for (const p of lpts) { if (p.el === 'NAP' || p.el === 'Closure') continue; const q = vsh(p.dp || [p.E, p.N]); vDot(q, 14 * vk, WHITE); vDot(q, 9.5 * vk, { color: 1 }); } }
      { const dps = lpts.map((p) => p.dp || [p.E, p.N]), xs = dps.map((q) => q[0]), ys = dps.map((q) => q[1]);
        const vc = Array.isArray(v.circle) && v.circle.length === 3 ? v.circle : null;
        const c = vsh(vc ? [vc[0], vc[1]] : [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]);
        // v2.41: the circle yellow again on every map (v2.40: red over a street map), its colour and width as the user set them
        const rad = vc ? vc[2] : Math.max(70 * vk, Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 45 * vk), col = VS.circle || 2;
        const area = VS.area !== false, lbl = String(VS.label == null ? 'PROJECT AREA' : VS.label).replace(/\s+/g, ' ').trim().slice(0, 40); // beta 3.9: the project area shown or not; its label (blank: none) and height
        if (area) o.lwpoly(VLAY, [[c[0] - rad, c[1], 1], [c[0] + rad, c[1], 1]], { closed: true, w: VS.circleW * vk, color: col });
        if (area && lbl) { const lh = Math.max(8, Math.min(40, +VS.lh || 18)) * vk, lw = lbl.length * lh * 0.74, ly = c[1] + rad + 8 * vk + lh * 0.9; // the label on a dark box, framed
          o.lwpoly(VLAY, [[c[0] - lw / 2 - lh * 0.6, ly - lh * 0.9], [c[0] + lw / 2 + lh * 0.6, ly - lh * 0.9], [c[0] + lw / 2 + lh * 0.6, ly + lh * 0.9], [c[0] - lw / 2 - lh * 0.6, ly + lh * 0.9]], { closed: true, w: 2 * vk, color: 2 });
          o.mtext(VLAY, c[0], ly, lh, mtextEsc(lbl), kitT('PLAN VICINITY MAP', { att: 5, style: 'arial', color: 2, mask: 250 })); } // ((templates, As-plan kit) the vicinity map's texts in the kit's map style)
        if (!lk && area) rep.vicinityMark = { r: rad, label: lbl };
        rep.vicinities.push({ sheet: vicNames[lk], area: vic.slice(), dx: VDX, points: lpts.length, circle: [c[0] - VDX, c[1], rad], picture: img ? img.file : null }); }
      if (!img) { // no picture: the names of the roads written large
        const done = new Set();
        for (const r of R.roads.slice().sort((a, b) => b.hw - a.hw)) {
          if (!(r.hw > 0) || !r.name || done.has(r.name)) continue; let best = null;
          for (const piece of clipLine(r.pts, vb)) for (let k = 1; k < piece.length; k++) { const L = dist2(piece[k - 1], piece[k]); if (L > 80 * vk && (!best || L > best.L)) best = { L, a: piece[k - 1], b: piece[k] }; }
          if (!best) continue; done.add(r.name); if (done.size > 25) break;
          o.text(VLAY, (best.a[0] + best.b[0]) / 2 + VDX, (best.a[1] + best.b[1]) / 2, 8 * vk, r.name.toUpperCase(), kitT('PLAN VICINITY MAP', { rot: readable(deg(unit(best.a, best.b))), ha: 1, va: 2, style: 'arial', color: 8 }));
        }
      } else o.mtext(VLAY, vb[0] + VDX + 8 * vk, vb[1] + 14 * vk, 6 * vk, mtextEsc(String(img.credit || '© OpenStreetMap contributors').toUpperCase()), kitT('PLAN VICINITY MAP', { att: 7, style: 'arial', color: 7, mask: 255 })); // v2.36: on a white box (readable on a satellite picture)
    });
    const NOTES = notesOf(job); // ((beta 7.12, Drawing edit) the user's notes, drawn at the end (DT); their layer made now, so that the vicinity maps leave it off as the plan's own)
    if (NOTES.length) { addLayer(d, S, NOTE_LAYER, 7); (o.used || (o.used = new Set())).add(NOTE_LAYER); }
    const layerH = (n) => (S.layers.has(n) ? get(S.layers.get(n), 5) : null);
    const vicOnly = [layerH(VLAY), layerH(VMAP)].filter(Boolean);
    const keepInVic = new Set([VLAY, VMAP]);
    if (KIT) for (const L of Object.values(KIT.layers)) (o.used || (o.used = new Set())).add(L.name); // ((templates, As-plan kit) the kit's layers are the plan's: off on the vicinity maps, as the layers they stand for)
    const offInVic = [...(o.used || [])].filter((n) => !keepInVic.has(n)).map(layerH).filter(Boolean);
    for (const L of S.layouts) {
      const vp = bigVp(L); if (!vp) continue;
      if (vicNames.includes(L.name)) vpFreeze(vp, offInVic); else if (/^GEO( \(\d+\))?$/.test(L.name) || kmNames.includes(L.name)) vpFreeze(vp, vicOnly); // v2.38: every place's sheets
      // v2.42.10: the keymap's own cell names on the keymap only; there, not the small corner names
      if (kmNames.includes(L.name)) vpFreeze(vp, [layerH(lay('GRIDNO.', 'GRIDNO'))].filter(Boolean)); else if (layerH(KMLAY)) vpFreeze(vp, [layerH(KMLAY)]);
      if (kmNames.includes(L.name) && detOn.size && RZ) vpFreeze(vp, [...new Set([RZ.d, RZ.p, RZ.e])].map(layerH).filter(Boolean)); // ((stage 11, riser detail) a detail on the plan: not on the key map)
      if (kmNames.includes(L.name) && HLAY && layerH(HLAY)) vpFreeze(vp, [layerH(HLAY)]); // ((beta 7.24, houses and reference) the houses on the GEO sheets, not on the key map: it shows the sheets and the roads)
    }
    if (RDMV.length) { const mine = new Set(RDMV.flatMap((m) => m.recs)), rest = o.model.filter((r) => !mine.has(r)); o.model.length = 0; o.model.push(...rest, ...RDMV.flatMap((m) => m.recs)); } // ((beta 7.19, riser detail) drawn after what they cover)
    /* (beta 7.11, Drawing tools) DT, the end of the build: every element the Drawing may select, as written (beta 7.10's photos, numbers, pole details and
       cable labels, MV; the others, OWN), placed by hand and turned (job.pins), then report.movable: each one's id and kind, the DXF entities that draw
       it (handles: each entity one item's only), where it is (box [cx, cy, w, h, deg]: its middle the reference point a pin moves; a label's box its
       texts only, not its line or arrow), what its pin is measured from (anchor), what the Drawing may do to it (can), the pole it hangs on (pole),
       what is carried with it when it is dragged (with). A pin: its box's middle at anchor + at, turned to rot degrees (its box's angle; guys,
       groundings and arms swing round their pole's drawn centre, can.about, to point rot degrees from it). A label moved away from what it names
       keeps a thin line to it (a span's length, a loop's text) or its arrow (a closure's label, drawn again from where it now is). */
    {
      const ix = new Map(o.model.map((r, i) => [r, i])), taken = new Set(MV.flatMap((m) => m.handles)), EL = [];
      for (const g of OWN.values()) { const recs = g.recs.filter((r) => !taken.has(r[1][1])).sort((x, y) => ix.get(x) - ix.get(y)); if (!recs.length) continue; recs.forEach((r) => taken.add(r[1][1])); EL.push({ ...g, recs }); }
      const isTxt = (r) => typ(r) === 'TEXT' || typ(r) === 'MTEXT' || visAtt(r);
      const angOf = (r) => (typ(r) === 'MTEXT' ? (r.some((q, i) => i > 0 && q[0] === 11) ? deg([num(r, 11, 1), num(r, 21, 0)]) : num(r, 50, 0)) : num(r, 50, 0));
      const norm = (a) => { let x = ((a % 360) + 360) % 360; if (x > 180) x -= 360; return Math.abs(x) < 1e-9 ? 0 : +x.toFixed(9); };
      const ATTK = new Set(['guy', 'ground', 'arm']), SYMK = new Set(['pole', 'site', 'nap', 'closure', 'loopsym']), SCALEK = new Set(['pole', 'site', 'nap', 'closure', 'guy', 'ground', 'arm', 'landmark', 'notephoto', 'loopsym', 'refpin']);
      /* (beta 7.26, grid and reference items) a sheet's name (gridname), a reference pin (refpin: sized from its place), line (refline), area (refarea; a line's and an
         area's colour and line weight) and the name of one (refname): measured from where they are drawn (at); the template look's and the kit's text sizes are theirs
         already (drawn in the kit's styles: not sized again) */
      const GRK = new Set(['gridname', 'refpin', 'refline', 'refarea', 'refname']), REFG = new Set(['refpin', 'refline', 'refarea']); // ((beta 7.12, Drawing edit) a photo note, a loop's symbol sized as symbols)
      /* (beta 7.26, grid and reference items) a sheet's name and a reference's name: their box as the Drawing draws them (dxfpdf.js mtextOps / textOps: an SHX
         font's letters as the Hershey simplex's, SHXW; a TrueType font's as Helvetica's, HVW / HBW (reports.js textWidth's, ASCII), at the capitals' height 0.718
         of the size; an MTEXT times its style's width factor), so that their box holds all of them (the others as before: Arial's estimate) */
      const HVW = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584], HBW = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
      const SHXW = [16, 10, 16, 21, 20, 24, 26, 10, 14, 14, 16, 26, 10, 26, 10, 22, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 10, 10, 24, 26, 24, 18, 27, 18, 21, 21, 21, 19, 18, 21, 22, 8, 16, 21, 17, 24, 22, 22, 21, 22, 21, 20, 16, 22, 18, 24, 20, 18, 20, 14, 14, 14, 16, 16, 10,
        19, 19, 18, 19, 18, 12, 19, 19, 8, 10, 17, 8, 30, 19, 19, 19, 19, 13, 17, 12, 19, 16, 22, 17, 16, 17, 14, 8, 14, 24];
      const stRecs = new Map(), stRec = (nm) => { const k = String(nm == null ? 'Standard' : nm).toUpperCase(); if (!stRecs.has(k)) stRecs.set(k, d.sec('TABLES').recs.find((x) => typ(x) === 'STYLE' && String(get(x, 2, '')).toUpperCase() === k) || null); return stRecs.get(k); };
      const drawnW = (s, h, r) => { const sr = stRec(get(r, 7)), raw = typ(r) === 'MTEXT' ? all(r, 3).join('') + (get(r, 1) || '') : '', fc = /\\([fF])([^|;]*)((?:\|[^;]*)?);/.exec(raw), wf = typ(r) === 'MTEXT' && sr ? num(sr, 41, 1) || 1 : 1;
        const sf = sr ? styleFont(sr) : { shx: false, bold: false }, shx = fc ? /\.shx\s*$/i.test(fc[2]) || (fc[1] === 'F' && !fc[3] && !/\.\w+\s*$/.test(fc[2])) : sf.shx;
        if (!shx) { const T = (fc ? /\|b1/.test(fc[3]) : sf.bold) ? HBW : HVW; let w = 0; for (const ch of String(s)) { const c = ch.charCodeAt(0); w += c >= 32 && c < 127 ? T[c - 32] : 556; } return w / 1000 * h / 0.718 * wf; }
        let w = 0; for (const ch of String(s)) { const c = ch.charCodeAt(0); w += c >= 32 && c < 127 ? SHXW[c - 32] / 21 : 1; } return w * h * wf; };
      const DRWN = new Set(['gridname', 'refname']);
      const bodyOf = (E) => E.recs.filter((r) => !LEAD.has(r) && !HLR.has(r)), outl = (recs, E) => recs.flatMap((r) => recOutline(S, r, E && DRWN.has(E.kind) ? drawnW : null));
      const onPoleOf = (p) => (p && p.el === 'Pole' ? p : null);
      const boxOf = (E) => { const P = outl(bodyOf(E).length ? bodyOf(E) : E.recs, E); if (ATTK.has(E.kind)) { const B0 = ptsBox(P, 0); E.a = B0 ? norm(deg([B0.cx - E.about[0], B0.cy - E.about[1]])) : 0; } return ptsBox(P, E.a) || { cx: E.anchor[0], cy: E.anchor[1], w: 0, h: 0, a: E.a }; };
      for (const E of EL) {
        const p = E.p, k = E.kind, pl = onPoleOf(p);
        E.anchor = k === 'pole' || (k === 'site' && !(p.el === 'Site' && !/olt/i.test(p.siteKind || ''))) ? (p.handAt || [p.E, p.N]) : k === 'site' || k === 'sitedetails' || k === 'sitename' ? [p.E, p.N]
          : k === 'span' ? geoOf(E.sp[0], E.sp[1]).m : (k === 'loop' || k === 'landmark' || k === 'lmname' || k === 'road' || k === 'cablename' || k === 'messenger' || k === 'riserlbl' || GRK.has(k)) && E.at ? E.at : k === 'closurelabel' && E.at ? E.at : k === 'bubble' && E.cb ? E.cb.at : p && p.dp ? p.dp : p ? [p.E, p.N] : [0, 0]; // ((beta 7.12) a cable's name, a messenger arm: where it is) ((beta 7.22, parts) a closure's bubble: from its closure's middle)
        E.anchor = [E.anchor[0], E.anchor[1]]; // ((beta 7.20, riser detail) a riser detail's label: from the detail's middle (at), so that it goes where the detail goes)
        if (ATTK.has(k)) E.about = [p.dp[0], p.dp[1]];
        if (pl && (k === 'guy' || k === 'ground' || k === 'arm' || k === 'loop' || k === 'loopsym' || k === 'clamp' || k === 'nap' || k === 'closure' || k === 'closurelabel')) E.pole = String(pl.id); // ((beta 7.15, Fixes) only where its point is a pole: a loop written at a handhole, manhole, service box, ODF, site or ODC (Plan style › 20 m loops at boxes: Written) has none (its point carries it); it read the id of no pole: "Export failed: Cannot read properties of null (reading 'id')", and no plan preview)
        if (!E.status && p && (k === 'pole' || k === 'site') && (p.el === 'Pole' || p.el === 'Site' || p.el === 'ODC' || p.el === 'ODF' || INLINE_EL.has(p.el) || JNW[p.el])) E.status = { now: p.status === 'Proposed' || p.status === 'New' ? 'proposed' : 'existing', field: 'status' };
        if (!E.status && p && (k === 'nap' || k === 'closure' || k === 'closurelabel') && !pl) E.status = { now: p.status === 'Proposed' || p.status === 'New' ? 'proposed' : 'existing', field: 'status' };
        if (k === 'closurelabel' && !E.status && pl) E.status = { now: pl.closureOld ? 'existing' : 'proposed', field: 'closureOld' };
        if (E.status) E.status = { ...E.status, point: String(p.id) };
        E.a = ATTK.has(k) ? 0 : SYMK.has(k) ? (() => { const r = E.recs.find((x) => typ(x) === 'INSERT'); return norm(r ? num(r, 50, 0) : 0); })() : (() => { const r = E.recs.find(isTxt); return norm(r ? angOf(r) : 0); })();
        E.box = boxOf(E);
        E.how = (p && p.handAt && (k === 'pole' || k === 'site')) || (k === 'site' && p && (towerAt.get(p) || {}).byHand) ? 'by hand' : 'auto';
      }
      /* (beta 7.22, parts) a part: measured from where its element is (its point's place; a closure's middle; a landmark's place), on the pole its element hangs
         on; par: its element, kit: the kind it was a text of until 7.21. KIDS: each element's parts (and a bubble's lines, which follow its circle). */
      const ELI = new Map(EL.map((E) => [E.id, E])), KIDS = new Map();
      for (const E of EL) { const P0 = PART.get(E.id); if (!P0) continue; const Q = ELI.get(P0.par); E.par = P0.par; E.kit = P0.kit; if (Q) { E.anchor = Q.kind === 'bubble' || E.kind === 'bubble' ? E.anchor : [Q.anchor[0], Q.anchor[1]]; if (Q.pole && !E.pole) E.pole = Q.pole; (KIDS.get(Q.id) || KIDS.set(Q.id, []).get(Q.id)).push(E); } }
      for (const E of EL) if (E.kind === 'bubble') { const L = ELI.get(`clolbl:${E.p.id}`); if (L) (KIDS.get(E.id) || KIDS.set(E.id, []).get(E.id)).push(L); }
      /** (beta 7.22, parts) a lat / long split from a label that grows from its middle (a site's details or name, a closure's ID): that label (was) and the
          two as 7.21's one item (its records in the model's order, its angle its first text's, its box), for the sizes of the look and the kit (below) */
      const UNI = new Map(); for (const E of EL) { const P0 = PART.get(E.id), W = P0 && E.kind === 'latlong' ? ELI.get(P0.was) : null; if (!W || W.kind !== P0.kit || W.bub) continue;
        const recs = [...W.recs, ...E.recs].sort((x, y) => ix.get(x) - ix.get(y)), t0 = recs.find(isTxt), U = { ...W, recs, a: norm(t0 ? angOf(t0) : 0) }; U.box = boxOf(U); UNI.set(E, { W, U }); }
      /** an element's records moved (X: xformRec's): its lines to what it names keep their far end there (the first point; a tower's arrow and mark stay) */
      const xformEl = (E, X) => { for (const r of E.recs) { if (!LEAD.has(r)) { xformRec(r, X); continue; } if (typ(r) !== 'LWPOLYLINE') continue; const k0 = r.findIndex((q, i) => i > 0 && q[0] === 10), x0 = r[k0][1], y0 = r[k0 + 1][1]; xformRec(r, X); r[k0][1] = x0; r[k0 + 1][1] = y0; } };
      /** a closure label's arrow drawn again from where its label now is to its closure (as drawn first: a line from its text and a solid head) */
      const cloArrow = (E) => {
        const th = E.th || IDS.h, B = E.box, c = [B.cx, B.cy], v = unit(E.at, c), u = [Math.cos(B.a * Math.PI / 180), Math.sin(B.a * Math.PI / 180)], ex = Math.abs(v[0] * u[0] + v[1] * u[1]) * B.w / 2 + Math.abs(-v[0] * u[1] + v[1] * u[0]) * B.h / 2;
        const a0 = add2(c, v, -(ex + 0.25 * th)), a1 = add2(E.at, v, (E.R || 0) + 0.15 * th), ah = 0.9 * th, aw = 0.38 * th, pv = [-v[1], v[0]], b0 = add2(a1, v, ah), far = dist2(a0, a1) > ah * 1.05 && (a0[0] - a1[0]) * v[0] + (a0[1] - a1[1]) * v[1] > 0;
        let ln = E.recs.find((r) => LEAD.has(r) && typ(r) === 'LWPOLYLINE'); const hd = E.recs.find((r) => LEAD.has(r) && typ(r) === 'SOLID');
        if (far && !ln) { const prev = o.own; o.own = null; ln = o.lwpoly(lay('P-JOINT'), [a0, b0], { color: hd ? +get(hd, 62, '1') || 1 : 1 }); o.own = prev; LEAD.add(ln); E.recs.push(ln); }
        if (ln) { const P = far ? [a0, b0] : [b0, b0], ks = ln.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); ks.forEach((kk, j) => { ln[kk][1] = F(P[Math.min(j, 1)][0]); ln[kk + 1][1] = F(P[Math.min(j, 1)][1]); }); }
        if (hd) { const Q = [a1, add2(b0, pv, aw), add2(b0, pv, -aw), add2(b0, pv, -aw)]; [10, 11, 12, 13].forEach((cx, j) => { const kk = hd.findIndex((q, i) => i > 0 && q[0] === cx); if (kk > 0) { hd[kk][1] = F(Q[j][0]); hd[kk + 1][1] = F(Q[j][1]); } }); }
      };
      /** a closure's bubble callout: its pointer turned to face its label where it now is (its circle stays round the closure); its tip BUB_TIP times its radius out */
      const bubTurn = (E) => {
        const B = E.bub, c = [E.box.cx, E.box.cy], v = E.how === 'by hand' && dist2(c, B.at) > 1e-6 ? unit(B.at, c) : B.v, /* (where the plan put it: the way it was drawn) */ tip = add2(B.at, v, B.rb * BUB_TIP), arc = bubArc(B.at, B.rb, v), put = (r, P) => { const ks = r.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); ks.forEach((kk, j) => { r[kk][1] = F(P[j][0]); r[kk + 1][1] = F(P[j][1]); }); };
        B.parts.forEach((r, k) => { const Q = [tip, arc[k], arc[k + 1], arc[k + 1]]; [10, 11, 12, 13].forEach((cx, j) => { const kk = r.findIndex((q, i) => i > 0 && q[0] === cx); if (kk > 0) { r[kk][1] = F(Q[j][0]); r[kk + 1][1] = F(Q[j][1]); } }); });
        if (B.edge) put(B.edge, [tip, ...arc.slice().reverse()]); B.v = v; if (B.rep) B.rep.side = +deg(v).toFixed(1);
      };
      /** a thin line from a label moved away from what it names (q: a point; or a line [a, b]: its nearest point) to it, where its box is further than gap from it */
      const thinTo = (E, tgt, gap) => {
        const B = E.box, near = (q) => nearBox(B, q), tp = Array.isArray(tgt[0]) ? (() => { const [a, b] = tgt, c = [B.cx, B.cy], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L2)); return [a[0] + t * dx, a[1] + t * dy]; })() : tgt;
        const e = near(tp); if (dist2(e, tp) <= gap) return;
        const u = unit(tp, e), prev = o.own; o.own = null; const r = o.lwpoly(...ldr(lay(E.kind === 'span' ? 'Distance Data' : 'PROPOSED LOOP'), [add2(tp, u, 0.3), add2(e, u, -0.3)])); o.own = prev; LEAD.add(r); E.recs.push(r);
      };
      /* (beta 7.12, Drawing edit) the user's own notes (job.notes; the owner: "let the user also add a text or photo no related with the capture on plans as
         needed"): a text (an MTEXT on the layer G-ESAA NOTES, its middle at `at`, as high as the pole details by default, times h) or a photo (written as the
         plan's photos are: its picture and its frame, its middle at `at`, size metres wide, else as large as the plan's photos), turned rot; drawn over the
         plan's own items (others do not move aside for them). Each one an element the Drawing may move, turn, size, colour and delete (note:<id>, kind note or
         notephoto); pins and styles on top as for the rest. Its thin line to a point (lead): once it is where it goes (below). */
      const nearPt = (q) => { let b = null, bd = Infinity; for (const p of pts) { const z = p.dp || [p.E, p.N], dd = Math.hypot(z[0] - q[0], z[1] - q[1]); if (dd < bd) { bd = dd; b = p; } } return b; };
      for (const nt of NOTES) {
        const at = nt.at, a = norm(nt.rot), NL = lay(NOTE_LAYER), E = { id: `note:${nt.id}`, kind: nt.kind === 'photo' ? 'notephoto' : 'note', p: null, recs: [], anchor: [at[0], at[1]], how: 'by hand', nt, a };
        const prevOwn = o.own; o.own = E.recs; try {
          if (nt.kind === 'photo') {
            const { file, px, py } = nt.photo, L0 = TIDY ? Lp / kAt(at[0], at[1]) : Lp, w = nt.size || (px >= py ? L0 : L0 * px / py), h = w * py / px, A = a * Math.PI / 180, c = Math.cos(A), s = Math.sin(A);
            const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([u, v]) => [at[0] + u * c - v * s, at[1] + u * s + v * c]);
            getImgs().image(o, NL, file, px, py, P[0][0], P[0][1], w, h, a); o.lwpoly(NL, P, { closed: true, color: 8 }); // (its frame, as the photos')
          } else {
            const h0 = TIDY ? TS.l1 / kAt(at[0], at[1]) : +(job.poleStyle || {}).idH > 0 ? +job.poleStyle.idH : 2.2, body = nt.lines.map(mtWrite).join('\\P');
            o.mtext(NL, at[0], at[1], h0 * nt.h, nt.bold || nt.italic ? `{\\fArial|b${nt.bold ? 1 : 0}|i${nt.italic ? 1 : 0}|c0|p34;${body}}` : body, { att: 5, style: 'arial', ...(nt.color ? { color: nt.color } : {}), ...(a ? { dir: [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)] } : {}) });
          }
        } finally { o.own = prevOwn; }
        const q = nearPt(at); E.lk = q ? locOfPt.get(q) || 0 : 0; E.box = boxOf(E); EL.push(E); // (lk: the place of the point nearest it, for a sheet added under it)
      }
      /* (beta 7.12, Drawing edit) the texts the user wrote (the owner: "allow also the user to edit the text if needed. just to make everything correct before
         exporting"), job.text { id: [lines] }, on the plan only (the record is unchanged). An item's lines: each TEXT and attribute shown one, each MTEXT
         its lines, in reading order (top to bottom, then left to right, in the frame of its first text); a dark copy under a line (colour 250, the same
         words, a little off: a number's or a bubble's shadow) goes with it. Line k takes the k-th words with its own look (layer, colour, height, font,
         its place); more lines: below the last, with its look and spacing (an MTEXT's own lines; a text: a copy of it); fewer: the rest left off (an
         attribute emptied and hidden); [] none (its symbol stays). An item placed by hand keeps its box's middle where it was put; one the plan placed, its
         lines where they were. Pins, styles and leaders on top, as usual (below). */
      const SHD = I(250), JT = job.text && typeof job.text === 'object' && !Array.isArray(job.text) ? job.text : null, hRec = new Map(o.model.map((r) => [r[1][1], r]));
      const isLn = (r) => (typ(r) === 'TEXT' && String(get(r, 1, '')) !== '') || (typ(r) === 'MTEXT' && textOf(r) !== '') || visAtt(r);
      const lnAng = (r) => (typ(r) === 'MTEXT' ? (r.some((q, i) => i > 0 && q[0] === 11) ? Math.atan2(num(r, 21, 0), num(r, 11, 1)) : num(r, 50, 0) * Math.PI / 180) : num(r, 50, 0) * Math.PI / 180);
      /** an item's texts as lines, in reading order: [{ r, k (an MTEXT's line; -1: a text, an attribute), s (as it reads), v (its middle, up the frame of its first text), h, sh (its shadows) }] */
      const linesOf = (recs) => {
        const main = [], dark = [], shad = new Map(); for (const r of recs) if (isLn(r)) (typ(r) !== 'MTEXT' && get(r, 62) === SHD ? dark : main).push(r);
        for (const s of dark) { const h = num(s, 40, 0), m = main.find((r) => typ(r) !== 'MTEXT' && get(r, 62) !== SHD && get(r, 1) === get(s, 1) && Math.abs(num(r, 40, 0) - h) < 1e-6 && Math.hypot(num(r, 10, 0) - num(s, 10, 0), num(r, 20, 0) - num(s, 20, 0)) < 0.3 * h + 1e-9); if (m) (shad.get(m) || shad.set(m, []).get(m)).push(s); else main.push(s); }
        if (!main.length) return [];
        const a = lnAng(main[0]), c = Math.cos(a), sn = Math.sin(a), fr = (x, y) => [x * c + y * sn, -x * sn + y * c], G = [], byIns = new Map(); // (G: its texts as groups: a text, an MTEXT's lines, a block's attributes in their order)
        main.forEach((r, ix) => { const P = recOutline(S, r).map((q) => fr(q[0], q[1])), q0 = fr(num(r, 10, 0), num(r, 20, 0)), h = num(r, 40, 0), top = P.length ? Math.max(...P.map((q) => q[1])) : q0[1], left = P.length ? Math.min(...P.map((q) => q[0])) : q0[0];
          const ow = typ(r) === 'ATTRIB' ? owner(r) : null, g = ow && byIns.get(ow); if (g) { g.rs.push(r); g.top = Math.max(g.top, top); g.left = Math.min(g.left, left); g.h = Math.min(g.h, h); return; }
          const g2 = { rs: [r], ix, h, top, left }; G.push(g2); if (ow) byIns.set(ow, g2); });
        G.sort((x, y) => y.top - x.top || x.ix - y.ix); const rows = []; // (in rows, top to bottom (a group whose top is within 0.45 of its height of the row's first: in that row), each row left to right)
        for (const x of G) { const R0 = rows[rows.length - 1]; if (R0 && Math.abs(R0[0].top - x.top) <= 0.45 * Math.min(R0[0].h, x.h)) R0.push(x); else rows.push([x]); }
        return rows.flatMap((R0) => R0.sort((x, y) => x.left - y.left || x.ix - y.ix)).flatMap((g) => g.rs).map((r) => ({ r, h: num(r, 40, 0) })).flatMap(({ r, h }) => {
          if (typ(r) === 'MTEXT') { const L = mtLines(textOf(r)), pitch = h * 5 / 3 * (num(r, 44, 1) || 1), H = h + pitch * (L.length - 1), att = parseInt(get(r, 71, '1'), 10) || 1, rw = Math.floor((att - 1) / 3), v0 = fr(num(r, 10, 0), num(r, 20, 0))[1], top = v0 + (rw === 0 ? 0 : rw === 1 ? H / 2 : H);
            return L.map((s, k) => ({ r, k, s, v: top - h / 2 - k * pitch, h, sh: [] })); }
          const P = recOutline(S, r), q = P.length ? [P.reduce((t, z) => t + z[0], 0) / P.length, P.reduce((t, z) => t + z[1], 0) / P.length] : [num(r, 10, 0), num(r, 20, 0)];
          return [{ r, k: -1, s: txRead(get(r, 1, '')), v: fr(q[0], q[1])[1], h, sh: shad.get(r) || [] }];
        });
      };
      /** a text or an attribute copied as a TEXT of model space (an attribute's look: its layer, colour, height, style, alignment), a new handle */
      const asText = (r) => {
        let c = r.map(([k, v]) => [k, v]); c[0] = [0, 'TEXT']; setFirst(c, 5, d.newHandle());
        if (typ(r) === 'ATTRIB') { const k = c.findIndex((q, i) => i > 0 && q[0] === 100 && q[1] === 'AcDbAttribute'), va = parseInt(get(r, 74, '0'), 10) || 0; if (k > 0) c = c.slice(0, k); setFirst(c, 330, S.modelH); c.push([100, 'AcDbText']); if (va) c.push([73, I(va)]); }
        return c;
      };
      const mtPut = (r, s2) => { const k = r.findIndex((q, i) => i > 0 && (q[0] === 3 || q[0] === 1)); for (let i = r.length - 1; i > 0; i--) if (r[i][0] === 3 || r[i][0] === 1) r.splice(i, 1); const ch = []; for (let i = 0; i < s2.length; i += 250) ch.push(s2.slice(i, i + 250)); if (!ch.length) ch.push(''); r.splice(k > 0 ? k : r.length, 0, ...ch.slice(0, -1).map((x) => [3, x]), [1, ch[ch.length - 1]]); };
      /** the item's records (recs) written with the lines L: the records taken off (gone) and those added, each after a record ([after, [recs]]) */
      const textSet = (recs, L) => {
        const U = linesOf(recs), gone = new Set(), add = [], mt = new Map(); if (!U.length) return null;
        const lines = L.map((x) => (x == null ? '' : String(x))), mtOf = (r) => mt.get(r) || mt.set(r, mtLines(textOf(r))).get(r);
        U.forEach((x, k) => {
          const s = k < lines.length ? lines[k] : null;
          if (x.k >= 0) { mtOf(x.r)[x.k] = s; return; } // (an MTEXT: its lines written below; an empty one stays a line)
          if (s == null || !s.trim()) { if (typ(x.r) === 'ATTRIB') { setFirst(x.r, 1, ''); const f = x.r.findIndex((q, i) => i > 0 && q[0] === 70); if (f > 0) x.r[f][1] = I((parseInt(x.r[f][1], 10) || 0) | 1); } else gone.add(x.r); x.sh.forEach((q) => gone.add(q)); return; } // (left off; an attribute: emptied and hidden)
          if (s !== x.s) { const w = txWrite(s); setFirst(x.r, 1, w); x.sh.forEach((q) => setFirst(q, 1, w)); }
        });
        const last = U[U.length - 1], more = lines.slice(U.length);
        if (more.length && last.k >= 0) mtOf(last.r).push(...more); // (more lines: an MTEXT's own, in its look)
        else if (more.length) { // (a copy of the last text for each, below it by the spacing of the last two when they are alike, else 1.45 times its height)
          const pv = U[U.length - 2], pitch = pv && Math.abs(pv.h - last.h) <= 0.2 * last.h && pv.v - last.v > 0.5 * last.h && pv.v - last.v < 4 * last.h ? pv.v - last.v : 1.45 * last.h, A = lnAng(last.r), dn = [Math.sin(A), -Math.cos(A)];
          let after = last.r; more.forEach((s, j) => { if (!s.trim()) return; const w = txWrite(s), mv = (r) => { const c = asText(r); setFirst(c, 1, w); xformRec(c, { t: [dn[0] * pitch * (j + 1), dn[1] * pitch * (j + 1)] }); return c; }, cs = [...last.sh.map(mv), mv(last.r)]; add.push([after, cs]); after = cs[cs.length - 1]; });
        }
        for (const [r, M0] of mt) { // (an MTEXT: its lines; its first line kept where it was, as many more or fewer)
          const L0 = mtLines(textOf(r)), L1 = M0.filter((x) => x != null); if (!L1.length) { gone.add(r); continue; }
          const raw = mtSet(textOf(r), L1); if (raw !== textOf(r)) mtPut(r, raw);
          const dN = L1.length - L0.length, att = parseInt(get(r, 71, '1'), 10) || 1, rw = Math.floor((att - 1) / 3);
          if (dN && rw) { const A = lnAng(r), pitch = num(r, 40, 0) * 5 / 3 * (num(r, 44, 1) || 1), k = rw / 2 * pitch * dN; xformRec(r, { t: [Math.sin(A) * k, -Math.cos(A) * k] }); }
        }
        return { gone, add };
      };
      /** the records added put in the model space after theirs (an INSERT's or attribute's after its attributes and end), the ones taken off out */
      const textPut = (R) => {
        for (const [after, cs] of R.add) { let i = o.model.indexOf(after); if (i < 0) { o.model.push(...cs); continue; } if (typ(after) === 'ATTRIB' || typ(after) === 'INSERT') while (i + 1 < o.model.length && (typ(o.model[i + 1]) === 'ATTRIB' || typ(o.model[i + 1]) === 'SEQEND')) i++; o.model.splice(i + 1, 0, ...cs); }
        if (R.gone.size) o.model = o.model.filter((r) => !R.gone.has(r));
        return R.add.flatMap(([, cs]) => cs);
      };
      const tBody = (recs, isLead) => recs.filter((r) => !isLead(r)), tBox = (recs, a) => ptsBox(recs.flatMap((r) => recOutline(S, r)), a);
      /** the point of a box { cx, cy, w, h, a }'s edge nearest q (q inside it: pushed out to its nearest side) */
      const toEdge = (B, q) => { const A = (B.a || 0) * Math.PI / 180, c = Math.cos(A), sn = Math.sin(A), dx = q[0] - B.cx, dy = q[1] - B.cy, hw = B.w / 2, hh = B.h / 2; let u = dx * c + dy * sn, v = -dx * sn + dy * c;
        if (Math.abs(u) <= hw && Math.abs(v) <= hh) { if (hw - Math.abs(u) < hh - Math.abs(v)) u = (u < 0 ? -1 : 1) * hw; else v = (v < 0 ? -1 : 1) * hh; } else { u = Math.max(-hw, Math.min(hw, u)); v = Math.max(-hh, Math.min(hh, v)); }
        return [B.cx + u * c - v * sn, B.cy + u * sn + v * c]; };
      /** where a point at a box's edge (B0, by its nearest side) is at the same side of the box as edited (B1): as far out from it, as far along it from the middle */
      const reEdge = (B0, B1, q) => { const A = (B0.a || 0) * Math.PI / 180, c = Math.cos(A), sn = Math.sin(A), dx = q[0] - B0.cx, dy = q[1] - B0.cy; let u = dx * c + dy * sn, v = -dx * sn + dy * c; const su = u < 0 ? -1 : 1, sv = v < 0 ? -1 : 1;
        const ou = Math.abs(u) - B0.w / 2, ov = Math.abs(v) - B0.h / 2; // (out of it: the side it is out of most; in it: its nearest side)
        if (ou > 0 || ov > 0 ? ou >= ov : ou >= ov) u = su * B1.w / 2 + (u - su * B0.w / 2); else v = sv * B1.h / 2 + (v - sv * B0.h / 2);
        return [B1.cx + u * c - v * sn, B1.cy + u * sn + v * c]; };
      for (const m of MV) m.hadText = m.kind !== 'photo';
      for (const E of EL) E.hadText = E.recs.some(isTxt);
      if (JT) for (const [id, L] of Object.entries(JT)) {
        if (!Array.isArray(L)) continue;
        const m = MV.find((x) => x.id === id), E = m ? null : EL.find((x) => x.id === id); if (!m && !E) continue;
        if (m) {
          if (!m.hadText) continue;
          const recs = m.handles.map((h) => hRec.get(h)).filter(Boolean), isL = (r) => typ(r) === 'SOLID' || (typ(r) === 'LWPOLYLINE' && !(parseInt(get(r, 70, '0'), 10) & 1)), b0 = tBox(tBody(recs, isL), m.box.a || 0);
          const R = textSet(recs, L); if (!R) continue; const nw = textPut(R), now = [...recs.filter((r) => !R.gone.has(r)), ...nw]; nw.forEach((r) => hRec.set(r[1][1], r)); m.handles = now.map((r) => r[1][1]); m.edited = true;
          if (!tBody(now, isL).length && now.length) { const g2 = new Set(now); o.model = o.model.filter((r) => !g2.has(r)); m.handles = []; m.line = null; } // (nothing left but its line to its pole: that goes too)
          const b1 = tBox(tBody(now, isL), m.box.a || 0);
          if (!b1) { m.empty = !m.handles.length; continue; } // (its texts all left off: its box kept, where it was)
          const B0 = { ...m.box, a: m.box.a || 0 };
          if (b0) { const d0 = [b1.cx - b0.cx, b1.cy - b0.cy]; m.box = { ...m.box, w: Math.max(0, m.box.w + b1.w - b0.w), h: Math.max(0, m.box.h + b1.h - b0.h) }; if (m.how === 'by hand') { // (placed by hand: its box's middle where it was put; a Tidy block's number and photo in it with it)
            for (const r of tBody(now, isL)) xformRec(r, { t: [-d0[0], -d0[1]] });
            for (const w of m.kind === 'details' ? m.with || [] : []) { const x = MV.find((y) => y.id === w && y.block); if (!x) continue; for (const h of x.handles) { const r = hRec.get(h); if (r) xformRec(r, { t: [-d0[0], -d0[1]] }); } x.box = { ...x.box, cx: x.box.cx - d0[0], cy: x.box.cy - d0[1] }; const pa = x.kind === 'photo' && x.p && rep.photoAt[String(x.p.id)]; if (pa) { pa.x -= d0[0]; pa.y -= d0[1]; } }
          } else m.box = { ...m.box, cx: m.box.cx + d0[0], cy: m.box.cy + d0[1] };
            if (m.kind === 'details' || m.kind === 'cable') for (const r of now) { if (typ(r) !== 'LWPOLYLINE' || !isL(r)) continue; // (its line or arrow to what it names: its end at the label as far from the label's edge as before)
              const ks = r.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); if (ks.length < 2) continue; const P = ks.map((k) => [+r[k][1], +r[k + 1][1]]), dE = (q) => dist2(q, toEdge(B0, q)), j = dE(P[0]) <= dE(P[P.length - 1]) ? 0 : P.length - 1, q1 = reEdge(B0, { ...m.box, a: m.box.a || 0 }, P[j]), t = [q1[0] - P[j][0], q1[1] - P[j][1]];
              ks.forEach((k, i) => { if (i === P.length - 1 - j) return; r[k][1] = F(P[i][0] + t[0]); r[k + 1][1] = F(P[i][1] + t[1]); }); if (m.line) m.line = r.map((q, i) => (q[0] === 10 ? [+q[1], +r[i + 1][1]] : null)).filter(Boolean); } // (all but its far end with it: a cable label's shoulder too)
          }
        } else {
          if (!E.hadText || E.ownTx) continue; // ((beta 7.20, riser detail) a riser detail's label: its lines written as the detail was laid out)
          const R = textSet(E.recs, L); if (!R) continue; const nw = textPut(R); E.recs = [...E.recs.filter((r) => !R.gone.has(r)), ...nw]; E.edited = true;
          if (E.bub) { // (a bubble's lines as written now: laid out again beside its pointer's tip as bubDraw lays them (a label above its circle ends just above the tip), its size for Size and h below)
            const B = E.bub, T1 = linesOf(E.recs), so = B.th * 0.08; B.W = Math.max(0, ...T1.map((x) => arialW(x.s, B.th))); B.H = B.th + Math.max(0, T1.length - 1) * BUB_LS * B.th; if (B.rep) B.rep.lines = T1.map((x) => x.s);
            const G = bubGeo(B.at, B.rb, B.th, B.v, B.W, B.H), at2 = (r, x, y) => { for (const c of [10, 11]) { setFirst(r, c, F(x)); setFirst(r, c + 10, F(y)); } };
            T1.forEach((x, i) => { const y = G.y1 - i * BUB_LS * B.th; if (x.k < 0) { at2(x.r, G.xa, y); x.sh.forEach((q) => at2(q, G.xa + so, y - so)); } });
          }
          if (E.recs.some((r) => !LEAD.has(r))) { E.box = boxOf(E); if (E.kind === 'closurelabel' && E.at && !E.bub) cloArrow(E); } // (a closure's arrow from its label as written now)
          else { const g2 = new Set(E.recs.filter((r) => !BUBC.has(r))); if (E.bub) { [...E.bub.parts, E.bub.edge].forEach((r) => { if (r) g2.add(r); }); const C = ELI.get(`clobub:${E.p.id}`); if (C) C.recs = C.recs.filter((r) => !g2.has(r)); } o.model = o.model.filter((r) => !g2.has(r)); E.recs = E.recs.filter((r) => !g2.has(r)); E.empty = !E.recs.length; E.at = null; } // (its texts all left off and nothing else of it: its line or arrow, a bubble's pointer go too (its circle stays); its box kept) ((beta 7.22, parts) the pointer its circle's item's)
        }
      }
      /* (beta 7.12, Drawing edit) a closure and a loop's symbol sit on the cable (the owner: "Closure and loop does not follow cable orientation. Cable is
         where that loop and closure should snap in to"): each one's path, the cable through its pole as drawn (its spans on both sides as they run,
         from the side toward the homing), and its place on it, along (signed metres from the pole). Moved (job.pins[id].along; a pin's at: the nearest
         point of the path), it slides along the path, turned as the cable turns there; what names it goes with it (a closure's label: its arrow, its
         bubble's circle; a loop's length), and where a closure sat on the cable at its pole the cable is joined again there. */
      const SNAPK = new Set(['closure', 'loopsym']);
      const cablePath = (p) => {
        if (!p || !p.A) return null; const Q = (nb.get(p) || []).filter((q) => q.A && dist2(q.A, p.A) > 0.01); if (!Q.length) return null;
        const seg = (a, b) => (FOLLOW && spanPath.get(`${a.id}|${b.id}`)) || [a.A, b.A], hp = hd(p), up = Q.filter((q) => hd(q) <= hp).sort((a, b) => hd(a) - hd(b))[0] || null;
        const dn = Q.filter((q) => q !== up).sort((a, b) => { if (!up) return hd(a) - hd(b); const u = unit(p.A, up.A), da = unit(p.A, a.A), db = unit(p.A, b.A); return (da[0] * u[0] + da[1] * u[1]) - (db[0] * u[0] + db[1] * u[1]); })[0] || null; // (on through it: the straightest way on)
        const P = up ? seg(up, p).map((q) => [q[0], q[1]]) : [[p.A[0], p.A[1]]]; const s0i = P.length - 1; if (dn) P.push(...seg(p, dn).slice(1).map((q) => [q[0], q[1]]));
        const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist2(P[i - 1], P[i])); return cum[cum.length - 1] > 0.01 ? { P, cum, sP: cum[s0i] } : null;
      };
      /** a path's point nearest q: { s (metres along it), q } */
      const pathNear = (G, q) => { let b = null; for (let i = 1; i < G.P.length; i++) { const a = G.P[i - 1], e = G.P[i], dx = e[0] - a[0], dy = e[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-12) continue; const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / L2)), x = [a[0] + t * dx, a[1] + t * dy], dd = dist2(x, q); if (!b || dd < b.d - 1e-9) b = { d: dd, s: G.cum[i - 1] + t * Math.sqrt(L2), q: x }; } return b; };
      /** the point s metres along a path and its way there (at a corner: halfway between its two ways) */
      const pathAt = (G, s0) => { const n = G.P.length, s = Math.max(0, Math.min(G.cum[n - 1], s0)); let i = 1; while (i < n - 1 && G.cum[i] < s - 1e-9) i++;
        const a = G.P[i - 1], e = G.P[i], L = G.cum[i] - G.cum[i - 1] || 1e-9, t = (s - G.cum[i - 1]) / L, q = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t]; let u = unit(a, e);
        const at0 = Math.abs(s - G.cum[i - 1]) < 1e-6 && i > 1 ? unit(G.P[i - 2], a) : Math.abs(s - G.cum[i]) < 1e-6 && i < n - 1 ? unit(e, G.P[i + 1]) : null; if (at0) { const v = [u[0] + at0[0], u[1] + at0[1]], L2 = Math.hypot(v[0], v[1]); if (L2 > 1e-9) u = [v[0] / L2, v[1] / L2]; }
        return { s, q, u }; };
      /** a symbol's point on the cable as drawn: a loop's where its line sits on the cable; a closure's middle (its block's point, its outline's middle) */
      const onOf = (E) => { if (E.on) return E.on; const ins = E.recs.find((r) => typ(r) === 'INSERT'); if (ins) return [num(ins, 10, 0), num(ins, 20, 0)]; const pl = E.recs.find((r) => typ(r) === 'LWPOLYLINE' && (parseInt(get(r, 70, '0'), 10) & 1)); if (pl) { const X = all(pl, 10).map(Number), Y = all(pl, 20).map(Number); return [X.reduce((t, x) => t + x, 0) / X.length, Y.reduce((t, y) => t + y, 0) / Y.length]; } return [E.box.cx, E.box.cy]; };
      /** a cable broken round a closure on it at its pole joined again there (the lines that ended at its side carried on to its middle's way) */
      const joinCable = (it, mine) => { const at = it.at;
        for (const r of o.model) { if (typ(r) !== 'LWPOLYLINE' || mine.has(r) || (parseInt(get(r, 70, '0'), 10) & 1)) continue; const ks = r.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); if (ks.length < 2) continue;
          for (const [j, j2] of [[0, 1], [ks.length - 1, ks.length - 2]]) { const e = [+r[ks[j]][1], +r[ks[j] + 1][1]], pv = [+r[ks[j2]][1], +r[ks[j2] + 1][1]]; if (Math.abs(dist2(e, at) - it.hl) > 1e-3 || dist2(pv, e) < 1e-6) continue;
            const d = unit(pv, e), k = (at[0] - e[0]) * d[0] + (at[1] - e[1]) * d[1]; if (k <= 0) continue; r[ks[j]][1] = F(e[0] + d[0] * k); r[ks[j] + 1][1] = F(e[1] + d[1] * k); } } };
      for (const E of EL) {
        if (!SNAPK.has(E.kind) || !E.p) continue; const pl = onPoleOf(E.p) || E.p, G = cablePath(pl); if (!G) continue;
        const on = onOf(E), n0 = pathNear(G, on); E.path = G; E.along = n0.s - G.sP;
        const pn = PINS.get(E.id); if (!pn || (pn.along == null && !pn.at)) continue;
        const s1 = pn.along != null ? G.sP + pn.along : pathNear(G, [E.anchor[0] + pn.at[0], E.anchor[1] + pn.at[1]]).s, A0 = pathAt(G, n0.s), A1 = pathAt(G, s1);
        const a1 = E.kind === 'closure' ? readable(deg(A1.u)) : deg(A1.u) + (Math.abs(norm(E.a - deg(A0.u))) < 90 ? 0 : 180), da = norm(a1 - E.a), t = [A1.q[0] - on[0], A1.q[1] - on[1]]; // (a closure turned along the cable there, as the plan turns one; a loop's line on it, its circle on the same side)
        xformEl(E, { c: on, a: da, t }); E.a = norm(E.a + da); E.box = boxOf(E); E.how = 'by hand'; E.along = A1.s - G.sP; E.on = A1.q; E.slid = true;
        const it = inl.get(pl); if (E.kind === 'closure' && it && it.radial && it.kind === 'clo' && dist2(it.at, on) < 0.05 && dist2(A1.q, on) > 1e-6) joinCable(it, new Set(E.recs));
        const mv = (q) => { const v = rotv([q[0] - on[0], q[1] - on[1]], da); return [A1.q[0] + v[0], A1.q[1] + v[1]]; }; // (a point moved as the symbol: turned about where it sat, on to where it goes)
        const m0 = E.kind === 'closure' ? on : E.mid || on, m1 = E.kind === 'closure' ? A1.q : mv(m0), d = [m1[0] - m0[0], m1[1] - m0[1]]; // (as far as the closure's middle, the loop's middle went)
        /* ((beta 7.22, parts) its parts go with it as its label does: its bubble's circle and pointer (its middle the closure's; placed by hand: from there), a closure's
           lat / long (placed by hand: from there)) */
        for (const F3 of E.kind === 'closure' ? KIDS.get(E.id) || [] : []) { const h3 = PINS.has(F3.id) && PINS.get(F3.id).at; if (!h3) { for (const r of F3.recs) xformRec(r, { t: d }); F3.box = boxOf(F3); } F3.anchor = [F3.anchor[0] + d[0], F3.anchor[1] + d[1]];
          if (F3.cb) { F3.cb.at = [F3.cb.at[0] + d[0], F3.cb.at[1] + d[1]]; if (F3.cb.rep) F3.cb.rep.at = F3.cb.at.map((x) => +x.toFixed(2)); } }
        const F2 = EL.find((x) => x.id === (E.kind === 'closure' ? `clolbl:${E.p.id}` : `loop:${E.p.id}`)); if (!F2) continue; // (its label, its loop's length: with it)
        const hand = PINS.has(F2.id) && PINS.get(F2.id).at;
        if (!hand) { for (const r of F2.recs) xformRec(r, { t: d }); F2.box = boxOf(F2); } // (placed by the plan: as far from it as before; by hand: its pin from where it now is, below)
        if (F2.at) F2.at = [F2.at[0] + d[0], F2.at[1] + d[1]]; F2.anchor = [F2.anchor[0] + d[0], F2.anchor[1] + d[1]];
      }
      /* (beta 7.12, Drawing edit) each span's cable an element (the owner: "double check every plan element and ensure that it can be edit, delete or
         update"): cableline:<a>|<b> (its point ids sorted, as span:), its line as the plan draws it (path, line); colour and line weight only, not moved,
         not deleted (the record's span is). The plan draws a run of spans as one line (and a fiber as one line in its lane): that line is in the lines
         of each span it draws (shared); a span drawn on its own (another run on it, an existing cable) has it in its handles; once a span's colour or
         line weight differs from the rest of its run, that line is cut at the span's poles and the span's part is its own (handles). */
      const inModel = new Set(o.model), vOf = (r) => { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number); return X.map((x, i) => [x, Y[i]]); };
      const SPL = [], covers = new Map(), seenSp = new Set();
      for (const s0 of [...spans, ...(job.exSpans || [])]) {
        const P = byId.get(String(s0.ia)), Q = byId.get(String(s0.ib)), key = K2(s0.ia, s0.ib); if (!P || !Q || !P.A || !Q.A || seenSp.has(key)) continue; seenSp.add(key);
        const line = ((FOLLOW && spanPath.get(`${P.id}|${Q.id}`)) || [P.A, Q.A]).map((q) => [q[0], q[1]]), cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + dist2(line[i - 1], line[i]));
        const hL = cum[cum.length - 1] / 2; let i = 1; while (i < line.length - 1 && cum[i] < hL) i++; const tt = (hL - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1e-9), m = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * tt, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * tt];
        const mo = Math.max(0, ...((s0.moreOff || (s0.more || []).map((x, k) => k + 1)).map((x) => Math.abs(+x) || 0)), Math.abs(+s0.off || 0)), tol = 0.8 + Math.max(((nLane.get(key) || 1) - 1) * LANE_G, 1.2 * kG * mo); // (as far out as its lanes and other runs are drawn)
        SPL.push({ key, P, Q, line, m, u: unit(line[i - 1], line[i]), tol });
      }
      for (const r of CABR) { if (!inModel.has(r)) continue; const V = vOf(r), ks = [], x0 = Math.min(...V.map((q) => q[0])), x1 = Math.max(...V.map((q) => q[0])), y0 = Math.min(...V.map((q) => q[1])), y1 = Math.max(...V.map((q) => q[1]));
        for (const sp of SPL) { if (sp.m[0] < x0 - sp.tol || sp.m[0] > x1 + sp.tol || sp.m[1] < y0 - sp.tol || sp.m[1] > y1 + sp.tol) continue; let b = null;
          for (let i = 1; i < V.length; i++) { const a = V[i - 1], e = V[i], dx = e[0] - a[0], dy = e[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1e-12) continue; const t = Math.max(0, Math.min(1, ((sp.m[0] - a[0]) * dx + (sp.m[1] - a[1]) * dy) / L2)), dd = Math.hypot(a[0] + t * dx - sp.m[0], a[1] + t * dy - sp.m[1]); if (!b || dd < b.d) b = { d: dd, u: [dx / Math.sqrt(L2), dy / Math.sqrt(L2)] }; }
          if (b && b.d <= sp.tol && Math.abs(b.u[0] * sp.u[0] + b.u[1] * sp.u[1]) > 0.85) ks.push(sp.key); } // (it passes the span's middle, along it)
        if (ks.length) covers.set(r, ks); }
      const CLI = [], clOf = (sp) => { const own = [], sh = []; for (const [r, ks] of covers) if (ks.includes(sp.key)) (ks.length === 1 ? own : sh).push(r); return { own, sh }; };
      for (const sp of SPL) { const { own, sh } = clOf(sp); if (!own.length && !sh.length) continue; const B = ptsBox(sp.line, deg(unit(sp.line[0], sp.line[sp.line.length - 1])));
        const E = { id: `cableline:${sp.key}`, kind: 'cableline', p: null, recs: own, lines: sh, sp: [sp.P, sp.Q], key: sp.key, at: sp.m, anchor: [sp.m[0], sp.m[1]], line: sp.line, a: B.a, box: B, how: 'auto', hadText: false }; EL.push(E); CLI.push(E); }
      /* (beta 7.11, Drawing tools) styles (job.style { id: {…} }, job.styleKind { kind: {…} }: the item's own wins, field by field) and the lines to what an
         item names (Plan style › job.leaders { photo, details, number }, an item's own lead). h: its texts' size (a label, a number, a span's length…, the
         whole of it from its middle; a symbol's texts each where it is); scale: a symbol's size (pole, site, NAP, closure, guy, grounding, arm, landmark
         icon; its texts move with it at their size; a guy, grounding or arm from where it meets its pole); bold, italic: its texts (an Arial style
         bold / italic, an MTEXT's own font codes); color: the whole item in that AutoCAD colour (its blocks drawn in it: a copy of each); lead false: no
         line or arrow from it to what it names. With none of them the plan is as before, byte for byte. */
      const STK = job.styleKind && typeof job.styleKind === 'object' ? job.styleKind : null, STI = job.style && typeof job.style === 'object' ? job.style : null, LDS = job.leaders && typeof job.leaders === 'object' ? job.leaders : null;
      const hlHex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toUpperCase() : null); // ((beta 7.30, text highlight))
      const LKS = LOOK && Math.abs(LOOK.scale - 1) > 1e-9 ? LOOK.scale : null; // ((beta 7.15, Template look) the client's text size: every item's texts that much larger or smaller, as its own h (times it), after placement)
      const KF = new Map(), KREC = new Map(); // ((templates, As-plan kit) each kit text kind's size: its texts that much larger or smaller (set below, before the sizes are applied), over the look's; KREC: each text given a kit style, its kit style)
      const stOf = (id, kind) => { const a = STK && STK[kind] && typeof STK[kind] === 'object' ? STK[kind] : null, b = STI && STI[id] && typeof STI[id] === 'object' ? STI[id] : null, kf = KF.size ? KF.get(KIT_OF_KIND.get((PART.get(id) || {}).kit || kind)) || null : null; /* ((beta 7.22, parts) a part: the kit's size of the kind it was a text of) */ if (!a && !b) return (kf || LKS) && !GRK.has(kind) ? { h: kf || LKS, scale: null, bold: null, italic: null, color: null, lead: null, callout: null, lw: null } : null; /* ((beta 7.26) GRK: not sized by the look) */ const o3 = { ...(a || {}), ...(b || {}) }, f = (v, lo, hi) => (v != null && v !== '' && Number.isFinite(+v) && +v > 0 ? Math.max(lo, Math.min(hi, +v)) : null);
        const st = { h: f(o3.h, 0.2, 5), scale: f(o3.scale, 0.2, 5), bold: typeof o3.bold === 'boolean' ? o3.bold : null, italic: typeof o3.italic === 'boolean' ? o3.italic : null, color: Number.isInteger(+o3.color) && +o3.color >= 1 && +o3.color <= 255 ? +o3.color : null, lead: typeof o3.lead === 'boolean' ? o3.lead : null, callout: o3.callout === 'bubble' || o3.callout === 'arrow' ? o3.callout : null, lw: f(o3.lw, 1, 211) /* ((beta 7.12) a line's weight, 1/100 mm) */, hl: hlHex(o3.hl) /* ((beta 7.30, text highlight) a fill behind its text: '#RRGGBB'; none, '' or anything else: none) */ };
        if (GRK.has(kind)) { /* ((beta 7.26) as drawn) */ } else if (kf) st.h = (st.h || 1) * kf; else if (LKS) st.h = (st.h || 1) * LKS;
        return Object.values(st).some((v) => v != null) ? st : null; };
      const recOfH = new Map(o.model.map((r) => [r[1][1], r])), TXTK = new Set(['span', 'loop', 'road', 'sitename', 'sitedetails', 'closurelabel', 'details', 'number', 'cable', 'note', 'riserlbl']); // ((beta 7.20, riser detail) a riser detail's label grows from its middle) // ((beta 7.12, Drawing edit) a text note grows from its middle as a label)
      const isTxtR = (r) => typ(r) === 'TEXT' || typ(r) === 'MTEXT' || (typ(r) === 'ATTRIB' && !(parseInt(get(r, 70, '0'), 10) & 1));
      /** an MTEXT's text, written again (its 250-letter pieces) */
      const setMt = (r, s2) => { const k = r.findIndex((q, i) => i > 0 && (q[0] === 3 || q[0] === 1)); for (let i = r.length - 1; i > 0; i--) if (r[i][0] === 3 || r[i][0] === 1) r.splice(i, 1); const ch = []; for (let i = 0; i < s2.length; i += 250) ch.push(s2.slice(i, i + 250)); if (!ch.length) ch.push(''); r.splice(k > 0 ? k : r.length, 0, ...ch.slice(0, -1).map((c) => [3, c]), [1, ch[ch.length - 1]]); };
      const mtOf = (r) => all(r, 3).join('') + (get(r, 1) || '');
      const boldSt = (nm) => /^G-ESAA (BOLD|ARIAL BI?)$/.test(nm || '') || !!(LOOK && (lookBI(d, nm) || {}).b), italSt = (nm) => /^G-ESAA ARIAL B?I$/.test(nm || '') || !!(LOOK && (lookBI(d, nm) || {}).i); // ((beta 7.15, Template look) and the look's)
      /** the item's texts bold / italic as asked (null: as they are) */
      const fontOn = (recs, b, i, fnt) => { if (b == null && i == null) return; for (const r of recs) { if (!isTxtR(r) || (fnt && typ(r) !== 'MTEXT')) continue; // ((beta 7.14, Text format) fnt: a font of the user's, a TEXT's style made with it, bold and italic, below)
        const KR = !fnt && KREC.get(r); if (KR) { // ((templates, As-plan kit) a text in a kit style: bold / italic in the kit's font (its bold style's; an SHX font without one: as it is))
          if (typ(r) === 'MTEXT') { const T = mtTokens(mtOf(r)), isF = (q) => q.k === 'c' && /^\\[fF]/.test(q.s); let ch = false;
            for (const q of T) { if (!isF(q)) continue; const bi = kitBI(d, KR, q.s), c = kitCode(KR, b == null ? bi.b : b, i == null ? bi.i : i); if (c != null && c !== q.s) { q.s = c; ch = true; } }
            let t = T.map((q) => q.s).join(''); if (!T.some(isF)) { const c = kitCode(KR, !!b, !!i); if (c && (b || i)) { t = `{${c}${t}}`; ch = true; } } if (ch) setMt(r, t); continue; }
          const k = r.findIndex((q, j) => j > 0 && q[0] === 7), cur = k > 0 ? String(r[k][1]) : '', sr = cur ? styleRec(d, cur) : null, f0 = sr ? styleFont(sr) : { bold: false, italic: false };
          const cb = !!(KR.boldF && cur.toUpperCase() === KR.boldF.style.toUpperCase()) || f0.bold, nb = b == null ? cb : b, ni = i == null ? f0.italic : i; // (in its bold style: bold)
          if (k > 0 && (nb !== cb || ni !== f0.italic)) r[k][1] = kitStyle(d, KR, nb, ni); continue; }
        if (typ(r) === 'MTEXT' && LOOK && LOOK.style) { const T = mtTokens(mtOf(r)), isF = (q) => q.k === 'c' && /^\\[fF]/.test(q.s), L0 = lookBI(d, get(r, 7)) || { b: false, i: false }; let ch = false; // ((beta 7.15, Template look) the look's font codes: a part's bold / italic as asked)
          for (const q of T) { if (!isF(q)) continue; const bi = codeBI(d, q.s), c = lookCode(d, b == null ? bi.b : b, i == null ? bi.i : i); if (c != null && c !== q.s) { q.s = c; ch = true; } }
          let t = T.map((q) => q.s).join(''); if (!T.some(isF)) { const c = lookCode(d, b == null ? L0.b : b, i == null ? L0.i : i); if (c) { t = `{${c}${t}}`; ch = true; } } if (ch) setMt(r, t); continue; }
        if (typ(r) === 'MTEXT') { let t = mtOf(r); if (/\\f[^;]*;/i.test(t)) t = t.replace(/\\f([^;|]*)((?:\|[^;|]*)*);/gi, (m0, nm, fl) => `\\f${nm}${fl.replace(/\|b[01]/, b == null ? (x) => x : `|b${b ? 1 : 0}`).replace(/\|i[01]/, i == null ? (x) => x : `|i${i ? 1 : 0}`)}${/\|b[01]/.test(fl) || b == null ? '' : `|b${b ? 1 : 0}`}${/\|i[01]/.test(fl) || i == null ? '' : `|i${i ? 1 : 0}`};`); else t = `{\\fArial|b${b ? 1 : 0}|i${i ? 1 : 0}|c0|p34;${t}}`; setMt(r, t); continue; }
        const k = r.findIndex((q, j) => j > 0 && q[0] === 7), cur = k > 0 ? r[k][1] : 'Standard', nb = b == null ? boldSt(cur) : b, ni = i == null ? italSt(cur) : i; if (nb === boldSt(cur) && ni === italSt(cur)) continue;
        const nm = LOOK && LOOK.style ? lookStyle(d, nb, ni) : addFontStyle(d, S, nb, ni); if (nm && k > 0) r[k][1] = nm; } }; // ((beta 7.15, Template look) the look's bold / italic)
      /** the whole item in an AutoCAD colour: each record's own colour (a block: a copy of it in that colour; an MTEXT: its own colour codes out); its dark shadows (250) kept */
      /** (beta 7.26, grid and reference items) a reference pin's block in colour c but for its white dot */
      const pinTint = (src, c) => { const name = `${src} P${c}`; if (S.blocks.has(name)) return name; if (!copyBlock(d, S, src, name, () => true)) return null;
        for (const e of (S.blocks.get(name) || { ents: [] }).ents) { const w = e.find((q, i) => i > 0 && q[0] === 420); if (w && +w[1] === 0xFFFFFF) continue; for (let i = e.length - 1; i > 0; i--) if (e[i][0] === 420) e.splice(i, 1);
          const k = e.findIndex(([cc], i) => i > 0 && cc === 62); if (k > 0) e[k][1] = I(c); else { const l8 = e.findIndex(([cc], i) => i > 0 && cc === 8); e.splice(l8 > 0 ? l8 + 1 : e.length, 0, [62, I(c)]); } }
        return name; };
      const colorOn = (recs, c) => { for (const r of recs) { const t = typ(r); if (t === 'SEQEND' || t === 'IMAGE' || get(r, 62) === I(250)) continue;
        for (let i = r.length - 1; i > 0; i--) if (r[i][0] === 420) r.splice(i, 1);
        const k = r.findIndex((q, i) => i > 0 && q[0] === 62); if (k > 0) r[k][1] = I(c); else { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 > 0 ? l8 + 1 : r.length, 0, [62, I(c)]); }
        if (t === 'INSERT') { const bn = get(r, 2), nb = tintBlock(d, S, bn, c); if (nb) setFirst(r, 2, nb); }
        if (t === 'MTEXT') setMt(r, mtOf(r).replace(/\\[Cc]\d+;/g, '')); } };
      /** scaled about c: its geometry s times, its texts' heights times hs (an attribute of a block with its block) */
      const scaleRecs = (recs, lead, c, s, hsT) => { for (const r of recs) { if (lead(r)) { if (typ(r) !== 'LWPOLYLINE') continue; const k0 = r.findIndex((q, i) => i > 0 && q[0] === 10), x0 = r[k0][1], y0 = r[k0 + 1][1]; xformRec(r, { c, s }); r[k0][1] = x0; r[k0 + 1][1] = y0; continue; } xformRec(r, { c, s, hs: typ(r) === 'TEXT' || typ(r) === 'MTEXT' ? hsT : s }); } };
      /** each text's height times h where it stands (its own alignment point) */
      const hEach = (recs, h) => { for (const r of recs) { if (!isTxtR(r)) continue; const al = typ(r) !== 'MTEXT' && (+get(r, 72, '0') || +get(r, typ(r) === 'ATTRIB' ? 74 : 73, '0')); xformRec(r, { c: [num(r, al ? 11 : 10, 0), num(r, al ? 21 : 20, 0)], s: 1, hs: h }); } };
      const drop = new Set(); // (lines taken off: lead false)
      const ld7 = (r) => (typ(r) === 'SOLID' && !HLR.has(r)) || (typ(r) === 'LWPOLYLINE' && !(parseInt(get(r, 70, '0'), 10) & 1)); // ((beta 7.30) a fill behind its texts: not an arrowhead) // (7.10's items: their open lines and arrowheads go to what they name)
      const LEADK = { photo: 'photo', details: 'details', number: 'number' };
      /* (beta 7.12, Drawing edit) a span's cable in its own colour or line weight (job.style['cableline:<a>|<b>'], styleKind.cableline): a line it shares with
         other spans cut at the spans' poles where their looks differ (the first part keeps the line's handle, the others new ones, drawn just after it) */
      const CLW = [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], lwSnap = (v) => CLW.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) ? w : b), CLW[0]);
      const clLook = new Map(CLI.map((E) => { const st = stOf(E.id, 'cableline'); return [E.key, st && (st.color || st.lw) ? { color: st.color || null, lw: st.lw ? lwSnap(st.lw) : null } : null]; }));
      if ([...clLook.values()].some(Boolean)) {
        const sig = (x) => (x ? `${x.color || ''}|${x.lw || ''}` : ''), lookOn = (r, L) => { if (!L) return; if (L.color) { for (let i = r.length - 1; i > 0; i--) if (r[i][0] === 420) r.splice(i, 1); if (!setFirst(r, 62, I(L.color))) { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 + 1, 0, [62, I(L.color)]); } } if (L.lw && !setFirst(r, 370, I(L.lw))) { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 + 1, 0, [370, I(L.lw)]); } };
        const withV = (r, V2, fresh) => { const k = r.findIndex((q, i) => i > 0 && q[0] === 10), head = r.slice(0, k).map(([c, v]) => [c, v]); if (fresh) setFirst(head, 5, d.newHandle()); setFirst(head, 90, I(V2.length)); return [...head, ...V2.flatMap((q) => [[10, F(q[0])], [20, F(q[1])]])]; };
        for (const [r, ks] of [...covers]) {
          const sg = ks.map((k) => sig(clLook.get(k))); if (sg.every((x) => x === sg[0])) { lookOn(r, clLook.get(ks[0])); continue; } // (one look for all its spans: the whole line)
          const V = vOf(r), nearI = (q) => { let bi = 0, bd = Infinity; V.forEach((v, i) => { const dd = dist2(v, q); if (dd < bd) { bd = dd; bi = i; } }); return bi; };
          const rg = ks.map((k) => { const sp = SPL.find((x) => x.key === k), i0 = nearI(sp.P.A), i1 = nearI(sp.Q.A); return { k, lo: Math.min(i0, i1), hi: Math.max(i0, i1) }; }).sort((a, b) => a.lo - b.lo || a.hi - b.hi);
          const runs = []; for (const x of rg) { const Lr = runs[runs.length - 1]; if (Lr && sig(clLook.get(Lr.ks[0])) === sig(clLook.get(x.k))) { Lr.hi = Math.max(Lr.hi, x.hi); Lr.ks.push(x.k); } else runs.push({ ks: [x.k], lo: x.lo, hi: x.hi }); }
          runs[0].lo = 0; runs[runs.length - 1].hi = V.length - 1; for (let i = 1; i < runs.length; i++) runs[i].lo = runs[i - 1].hi; // (end to end, each from where the last one stops)
          const ok = runs.every((x) => x.hi > x.lo); if (!ok) { lookOn(r, null); continue; }
          const recs = runs.map((x, i) => { const nr = withV(r, V.slice(x.lo, x.hi + 1), i > 0); if (i === 0) { r.length = 0; r.push(...nr); return r; } return nr; });
          const at = o.model.indexOf(r); o.model.splice(at + 1, 0, ...recs.slice(1)); covers.delete(r); runs.forEach((x, i) => { covers.set(recs[i], x.ks); lookOn(recs[i], clLook.get(x.ks[0])); });
        }
        for (const E of CLI) { const sp = SPL.find((x) => x.key === E.key), c = clOf(sp); E.recs = c.own; E.lines = c.sh; }
        recOfH.clear(); for (const r of o.model) recOfH.set(r[1][1], r);
      }
      /* (beta 7.14, Text format) the text editor's format (the owner: "add text editor (center line, left, or right , wrap text and so on) . Add also a
         font style selection"): job.style[id] / job.styleKind[kind] (the item's own wins, field by field; a text note: its own fields between the two):
         align ('left' | 'center' | 'right': its lines' left edges, middles or right edges in line, in the frame of its first text), wrap (metres on the
         plan: a line wider than it broken at its spaces, measured as the plan measures its texts to place them, at the item's size after h; written as
         its lines, not left to AutoCAD, so AutoCAD, the PDF and the Drawing show the same lines), spacing (0.5–3: the distances of its lines times it),
         font (report.fonts) and underline. Its lines laid out here, before the styles' sizes, the middle of its texts' box kept where it was (a
         closure's bubble: beside its pointer's tip, as the plan lays it out); its font and underline after the styles' bold and italic (below).
         With none of them the plan is as before, byte for byte. */
      const FMTK = ['align', 'wrap', 'spacing', 'font', 'underline'], FMTS = new Map(), HA_OF = { left: 0, center: 1, right: 2 };
      /** an item's format: { align, wrap, spacing, font (its report.fonts entry), underline }, each null when not asked; null: none */
      const fmtOf = (id, kind, nt) => {
        const pick = (x) => { const v = {}; if (x && typeof x === 'object') for (const k of FMTK) if (x[k] != null && x[k] !== '') v[k] = x[k]; return v; };
        const v = { ...pick(STK && STK[kind]), ...pick(nt && nt.fmt), ...pick(STI && STI[id]) }, n = (x) => ((typeof x === 'number' || (typeof x === 'string' && x.trim() !== '')) && Number.isFinite(+x) ? +x : null);
        const f = { align: ['left', 'center', 'right'].includes(v.align) ? v.align : null, wrap: n(v.wrap) > 0 ? n(v.wrap) : null, spacing: n(v.spacing) > 0 ? Math.max(0.5, Math.min(3, n(v.spacing))) : null,
          font: typeof v.font === 'string' && v.font.trim() ? fontFind(FONTS, v.font) : null, underline: typeof v.underline === 'boolean' ? v.underline : null };
        return Object.values(f).some((x) => x != null) ? f : null;
      };
      /** a text style of the font f, bold b and italic i (an SHX font: neither): the template's own (one of its fonts, plain), 7.11's Arial styles (Arial), else made once */
      const fontStyle = (f, b, i) => {
        if (f.kind === 'shx') return f.from === 'template' ? f.style : addTextStyle(d, S, `G-ESAA ${f.name.toUpperCase()}`, f.file, null, 0, null);
        if (!b && !i && f.from === 'template') return f.style;
        if (fontBase(f.file) === 'arial.ttf') return addFontStyle(d, S, b, i); // (Arial: beta 7.11's 'G-ESAA ARIAL B' … or the template's arial)
        const app = APP_FONTS.find((a) => a.file === fontBase(f.file)), file = (b || i) && app && app.v ? app.v[b && i ? 2 : b ? 0 : 1] : f.file;
        return addTextStyle(d, S, `G-ESAA ${String(f.style || f.name).toUpperCase()}${b || i ? ' ' : ''}${b ? 'B' : ''}${i ? 'I' : ''}`, file, f.family || null, (f.pf || 34) + (b ? 0x2000000 : 0) + (i ? 0x1000000 : 0), f.style || null);
      };
      const fmtLays = (fm) => !!(fm && (fm.wrap || fm.align || (fm.spacing && Math.abs(fm.spacing - 1) > 1e-9))); // (its lines laid out again)
      /** a text style's font now ({ file, family, flags, shx, bold, italic }, styleFont's) */
      const stLook = (nm) => { const k = String(nm == null ? 'Standard' : nm).toUpperCase(), r = d.sec('TABLES').recs.find((x) => typ(x) === 'STYLE' && String(get(x, 2, '')).toUpperCase() === k); return r ? styleFont(r) : { file: '', family: '', flags: null, shx: false, bold: false, italic: false }; };
      /** whether a text is bold and italic now: an MTEXT by its first font code (an SHX's \F: neither), else (a TEXT, an attribute, an MTEXT without one) by its style */
      const biOf = (r) => {
        if (typ(r) === 'MTEXT') { const c0 = mtTokens(textOf(r)).find((t) => t.k === 'c' && /^\\[fF]/.test(t.s)); if (c0) return codeBI(d, c0.s); } // ((beta 7.15, Template look) a \F code of the look's bold font: bold)
        const nm = get(r, 7), L = stLook(nm), lb = LOOK && lookBI(d, nm); if (lb) return { b: lb.b, i: lb.i }; return L.shx ? { b: false, i: false } : { b: boldSt(nm) || L.bold, i: italSt(nm) || L.italic }; // ((beta 7.15, Template look) its bold style bold, an SHX one too)
      };
      /** a TEXT's or an attribute's horizontal alignment set to ha (0 left, 1 centre, 2 right: 72, its alignment point 11 at that end of it, as wide as the
          plan measures it; its vertical alignment kept, 'Middle' (72 = 4) as 0 / 1 / 2 and 73 / 74 = 2), then moved t; an aligned or fitted one (72 = 3, 5)
          only moved */
      const haSet = (r, ha2, t) => {
        const ha0 = parseInt(get(r, 72, '0'), 10) || 0; if (ha0 === 3 || ha0 === 5) { if (Math.hypot(t[0], t[1]) > 1e-12) xformRec(r, { t }); return; }
        const isA = typ(r) === 'ATTRIB', vc = isA ? 74 : 73, va0 = parseInt(get(r, vc, '0'), 10) || 0, al0 = ha0 || va0, va1 = ha0 === 4 ? 2 : va0;
        const w = arialW(String(get(r, 1, '')).replace(/%%[uUoOkK]/g, ''), num(r, 40, 0)) * (num(r, 41, 1) || 1), b = num(r, 50, 0) * Math.PI / 180, off = (x) => (x === 1 || x === 4 ? w / 2 : x === 2 ? w : 0), k = off(ha2) - off(ha0);
        const A0 = al0 ? [num(r, 11, 0), num(r, 21, 0)] : [num(r, 10, 0), num(r, 20, 0)], A1 = [A0[0] + Math.cos(b) * k + t[0], A0[1] + Math.sin(b) * k + t[1]];
        if (ha2 === ha0 && va1 === va0 && Math.hypot(A1[0] - A0[0], A1[1] - A0[1]) < 1e-12) return;
        setFirst(r, 10, F(A1[0])); setFirst(r, 20, F(A1[1]));
        if (ha2 || va1) {
          if (!setFirst(r, 72, I(ha2))) { const k7 = r.findIndex((q, i) => i > 0 && q[0] === 7); r.splice(k7 > 0 ? k7 + 1 : r.length, 0, [72, I(ha2)]); }
          if (!setFirst(r, 11, F(A1[0]))) { const k2 = r.findIndex((q, i) => i > 0 && q[0] === 72); r.splice(k2 + 1, 0, [11, F(A1[0])], [21, F(A1[1])], [31, '0.0']); } else setFirst(r, 21, F(A1[1]));
          if (va1 !== va0 && !setFirst(r, vc, I(va1))) { if (isA) { const k70 = r.findIndex((q, i) => i > 0 && q[0] === 70); r.splice(k70 > 0 ? k70 + 1 : r.length, 0, [74, I(va1)]); } else { const kz = r.map((q, i) => (q[0] === 100 && q[1] === 'AcDbText' ? i : -1)).filter((i) => i > 0).pop(); r.splice(kz > 0 ? kz + 1 : r.length, 0, [73, I(va1)]); } }
        } else if (get(r, 72) != null) { setFirst(r, 72, I(0)); setFirst(r, 11, F(A1[0])); setFirst(r, 21, F(A1[1])); }
      };
      /** an MTEXT's lines aligned: its attachment's column ha (its row kept) and its own paragraph codes (\pxq…;), its insertion moved so that its box stays
          where it was (as wide as the plan measures its longest line, or its width when wider), then t */
      const mtCol = (r, ha2, t) => {
        const att = parseInt(get(r, 71, '1'), 10) || 1, c0 = (att - 1) % 3, rw = Math.floor((att - 1) / 3), h = num(r, 40, 0), raw = textOf(r), w = Math.max(num(r, 41, 0), ...mtPlain(raw).split('\n').map((x) => arialW(x, h)));
        const a = lnAng(r), k = (ha2 - c0) * w / 2, d0 = [Math.cos(a) * k + t[0], Math.sin(a) * k + t[1]], T = mtTokens(raw); let ch = false;
        for (const x of T) if (x.k === 'c' && /^\\p/.test(x.s)) { const s2 = x.s.replace(/q[lcrjd](?=[;,])/, `q${'lcr'[ha2]}`); if (s2 !== x.s) { x.s = s2; ch = true; } }
        if (ha2 !== c0) setFirst(r, 71, I(rw * 3 + ha2 + 1)); if (ch) mtPut(r, T.map((x) => x.s).join('')); if (Math.hypot(d0[0], d0[1]) > 1e-12) xformRec(r, { t: d0 });
      };
      /** an item's texts (recs, its records) laid out as fm asks: wrap (at the size hs times this, the styles' h after; b: bold, null each text's own),
          spacing, align; the middle of its texts' box kept where it was (bub: a closure's bubble, laid out by the caller). { gone, add (textPut's: a wrapped
          TEXT's other pieces, copies of it, after it), lines (its TEXT lines in order, a wrapped one's pieces after it: [{ r, sh }]), mv (how far its first
          line went: a Tidy block's number with it), text0 (its lines before wrapping, when it wrapped) }; null without texts */
      const fmtLay = (recs, fm, hs, b, bub) => {
        const U = linesOf(recs); if (!U.length) return null;
        const mainS = new Set(U.map((x) => x.r)), r0 = recs.find((r) => mainS.has(r)) || U[0].r, A = lnAng(r0), c = Math.cos(A), sn = Math.sin(A);
        const fr = (q) => [q[0] * c + q[1] * sn, -q[0] * sn + q[1] * c], wv = (du, dv) => [du * c - dv * sn, du * sn + dv * c];
        const RS = [...new Set(U.map((x) => x.r))], SH = new Map(U.filter((x) => x.k < 0).map((x) => [x.r, x.sh])), isMt = (r) => typ(r) === 'MTEXT';
        const geo = (r) => { const P = recOutline(S, r).map(fr); if (!P.length) return null; const us = P.map((q) => q[0]), vs = P.map((q) => q[1]); return { u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs) }; };
        const boxU = (rs) => { let g = null; for (const r of rs) { const q = geo(r); if (q) g = g ? { u0: Math.min(g.u0, q.u0), u1: Math.max(g.u1, q.u1), v0: Math.min(g.v0, q.v0), v1: Math.max(g.v1, q.v1) } : q; } return g; };
        const move = (r, t) => { if (Math.hypot(t[0], t[1]) > 1e-12) xformRec(r, { t }); };
        const G0 = new Map(RS.map((r) => [r, geo(r)])), B0 = boxU(RS), n0 = new Map(RS.map((r) => [r, isMt(r) ? mtLines(textOf(r)).length : 1])), text0 = U.map((x) => x.s);
        // its rows, top to bottom (a text whose top is within 0.45 of its height of a row's first: in that row); each one's line pitch: an MTEXT's own,
        // a TEXT's the distance to the next (else the one before) when alike, else 1.45 times its height (as job.text's more lines)
        const rows = []; for (const r of RS.filter((x) => G0.get(x)).sort((x, y) => G0.get(y).v1 - G0.get(x).v1)) { const g = G0.get(r), h = num(r, 40, 0), R0 = rows[rows.length - 1]; if (R0 && Math.abs(R0.top - g.v1) <= 0.45 * Math.min(R0.h, h)) { R0.rs.push(r); R0.h = Math.min(R0.h, h); } else rows.push({ rs: [r], top: g.v1, h }); }
        rows.forEach((R0, i) => { const r = R0.rs.find(isMt) || R0.rs[0], h = num(r, 40, 0); R0.n0 = Math.max(...R0.rs.map((x) => n0.get(x)));
          if (isMt(r)) { R0.q = h * 5 / 3 * (num(r, 44, 1) || 1); return; }
          const nb = rows[i + 1] || rows[i - 1], rb = nb && !nb.rs.some(isMt) ? nb.rs[0] : null, dd = rb ? Math.abs(nb.top - R0.top) : 0; R0.q = rb && Math.abs(num(rb, 40, 0) - h) <= 0.2 * h && dd > 0.5 * h && dd < 4 * h ? dd : 1.45 * h; });
        // wrap: each line on its own (a TEXT's other pieces: copies of it, its shadow copied with each; an MTEXT: \P where it breaks, its codes kept)
        const add = [], pieces = new Map(); let wrapped = false;
        if (fm.wrap) {
          const W = fm.wrap / (hs || 1);
          for (const r of RS) {
            const h = num(r, 40, 0), bb = b != null ? b : biOf(r).b;
            if (!isMt(r)) {
              const raw = String(get(r, 1, '')), ul = /^%%u/i.test(raw) ? raw.slice(0, 3) : '', P = wrapLine(txRead(raw), W, h, bb, num(r, 41, 1) || 1); if (P.length < 2) continue;
              const sh = SH.get(r) || [], w0 = ul + txWrite(P[0]); setFirst(r, 1, w0); sh.forEach((q) => setFirst(q, 1, w0));
              let after = r; pieces.set(r, P.slice(1).map((s2) => { const w = ul + txWrite(s2), cp = (q) => { const x = asText(q); setFirst(x, 1, w); return x; }, it = { r: cp(r), sh: sh.map(cp) }; add.push([after, [...it.sh, it.r]]); after = it.r; return it; }));
              wrapped = true;
            } else {
              const T = mtTokens(textOf(r)); let row = [], ch = false;
              const flush = () => { const L = row.filter((i) => T[i].k === 't').map((i) => ({ i, v: T[i].v, s: T[i].s })), wd = (a0, z) => arialW(L.slice(a0, z).map((x) => x.v).join(''), h, bb); if (wd(0, L.length) > W) for (const k of breaksOf(L, W, wd)) { T[L[k].i] = { k: 'n', s: '\\P' }; ch = true; } row = []; };
              T.forEach((t, i) => { if (t.k === 'n') flush(); else row.push(i); }); flush();
              if (ch) { mtPut(r, T.map((t) => t.s).join('')); wrapped = true; }
            }
          }
        }
        // spacing, and room for a wrapped line's pieces: each row's top from the one above it (the gap from that one's last line, times spacing)
        const sp = fm.spacing || 1, nOf = (r) => (isMt(r) ? mtLines(textOf(r)).length : 1 + (pieces.get(r) || []).length);
        if (!bub && rows.length && (Math.abs(sp - 1) > 1e-9 || wrapped)) {
          let top1 = rows[0].top;
          rows.forEach((R0, i) => {
            const dv = top1 - R0.top, n1 = Math.max(...R0.rs.map(nOf));
            for (const r of R0.rs) {
              if (isMt(r)) { const h = num(r, 40, 0), q = h * 5 / 3 * (num(r, 44, 1) || 1), rw = Math.floor(((parseInt(get(r, 71, '1'), 10) || 1) - 1) / 3), H0 = h + (n0.get(r) - 1) * q, H1 = h + (nOf(r) - 1) * q * sp; move(r, wv(0, dv - rw / 2 * (H1 - H0))); if (Math.abs(sp - 1) > 1e-9 && !setFirst(r, 44, F((num(r, 44, 1) || 1) * sp))) r.push([44, F(sp)]); continue; }
              move(r, wv(0, dv)); (SH.get(r) || []).forEach((q) => move(q, wv(0, dv)));
              (pieces.get(r) || []).forEach((p, j) => { const t = wv(0, dv - (j + 1) * R0.q * sp); move(p.r, t); p.sh.forEach((q) => move(q, t)); });
            }
            const nx = rows[i + 1]; if (nx) top1 = top1 - (n1 - 1) * R0.q * sp - (R0.top - (R0.n0 - 1) * R0.q - nx.top) * sp;
          });
        }
        // align: each line (a TEXT, each of its pieces; an MTEXT as one; texts side by side in a row together) with its left edge, middle or right edge in line
        if (fm.align && !bub) {
          const ha = HA_OF[fm.align], units = [];
          for (const R0 of rows) {
            if (R0.rs.length > 1) { const ms = R0.rs.flatMap((r) => [r, ...(pieces.get(r) || []).map((p) => p.r)]); units.push({ ms, all: R0.rs.flatMap((r) => [r, ...(SH.get(r) || []), ...(pieces.get(r) || []).flatMap((p) => [p.r, ...p.sh])]) }); continue; }
            const r = R0.rs[0]; units.push({ r, sh: SH.get(r) || [] }); for (const p of pieces.get(r) || []) units.push({ r: p.r, sh: p.sh });
          }
          const gs = units.map((x) => boxU(x.ms || [x.r])), ok = gs.filter(Boolean);
          if (ok.length) { const U0 = Math.min(...ok.map((g) => g.u0)), U1 = Math.max(...ok.map((g) => g.u1));
            units.forEach((x, i) => { const g = gs[i]; if (!g) return; const du = ha === 0 ? U0 - g.u0 : ha === 2 ? U1 - g.u1 : (U0 + U1) / 2 - (g.u0 + g.u1) / 2, t = wv(du, 0);
              if (x.all) { for (const r of x.all) move(r, t); return; }
              if (isMt(x.r)) mtCol(x.r, ha, t); else { haSet(x.r, ha, t); x.sh.forEach((q) => haSet(q, ha, t)); } }); }
        }
        // the middle of its texts' box where it was
        const allM = [...RS, ...[...pieces.values()].flat().map((p) => p.r)];
        if (!bub) { const B1 = boxU(allM); if (B0 && B1) { const t = wv((B0.u0 + B0.u1) / 2 - (B1.u0 + B1.u1) / 2, (B0.v0 + B0.v1) / 2 - (B1.v0 + B1.v1) / 2); for (const r of RS) { move(r, t); (SH.get(r) || []).forEach((q) => move(q, t)); } for (const ps of pieces.values()) for (const p of ps) { move(p.r, t); p.sh.forEach((q) => move(q, t)); } } }
        const f0 = rows.length ? rows[0].rs[0] : null, g0 = f0 && G0.get(f0), g1 = f0 && geo(f0), mv = g0 && g1 ? wv(g1.u0 - g0.u0, g1.v1 - g0.v1) : null;
        const lines = []; for (const r of RS) { if (isMt(r)) continue; lines.push({ r, sh: SH.get(r) || [] }); for (const p of pieces.get(r) || []) lines.push(p); }
        return { gone: new Set(), add, lines, mv, text0: wrapped ? text0 : null, B0, B1: boxU(allM), fr, wv, deg: A * 180 / Math.PI };
      };
      /* (templates, As-plan kit) the kit's text styles: each element's texts (TEXT, MTEXT; an attribute keeps its block's style, the symbol's) in the style of
         its kind (PLAN_KIT.text; a lat / long in PLAN LAT LONG's): its font (an MTEXT's font codes too, each part's bold and italic kept; a bold or italic
         TEXT: a bold / italic style of its font when the style is not), its width factor and oblique angle (a TEXT's); its height (Principle 2): KF, the
         factor that makes the kind's largest text that high (printed mm on the GEO sheets for an annotative style), its other texts in proportion (a note
         keeps its own size). Before the user's own formats and sizes (they go on top). A template without them: nothing here. */
      if (KIT && Object.keys(KIT.text).length) {
        const KTX = KIT.text, latL = lay('LATLONG'), pk = (printK || 0.62) * NU, ref = new Map(), done = new Set(), stF = (nm) => { const r0 = styleRec(d, nm); return r0 ? styleFont(r0) : { bold: false, italic: false }; };
        const onRec = (kind, r) => {
          if (!r || done.has(r) || (typ(r) !== 'TEXT' && typ(r) !== 'MTEXT')) return; done.add(r); /* (an attribute: its block's style, the symbol's) */ const tk = KTX['PLAN LAT LONG'] && get(r, 8) === latL ? 'PLAN LAT LONG' : KIT_OF_KIND.get(kind), K = tk ? KTX[tk] : null; if (!K) return;
          if (tk !== 'PLAN LAT LONG' && tk !== 'PLAN NOTE') ref.set(tk, Math.max(ref.get(tk) || 0, num(r, 40, 0))); KREC.set(r, K);
          const k7 = r.findIndex((q, i) => i > 0 && q[0] === 7), cur = k7 > 0 ? String(r[k7][1]) : 'Standard';
          let nm = K.style; if (typ(r) === 'MTEXT') { const t0 = mtOf(r), t1 = kitCodes(d, K, t0); if (t1 !== t0) setMt(r, t1); } else { const f = stF(cur); nm = kitStyle(d, K, boldSt(cur) || f.bold, italSt(cur) || f.italic); }
          if (k7 > 0) r[k7][1] = nm; else { const k1 = r.findIndex((q, i) => i > 0 && q[0] === 1); r.splice(k1 > 0 ? k1 + 1 : r.length, 0, [7, nm]); }
          if (typ(r) === 'TEXT' && (Math.abs(K.wf - 1) > 1e-9 || K.obl)) { const at = r.findIndex((q, i) => i > 0 && q[0] === 7); // (before its style, as AutoCAD writes them)
            if (Math.abs(K.wf - 1) > 1e-9) { const w0 = num(r, 41, 1); if (!setFirst(r, 41, F(w0 * K.wf))) r.splice(at, 0, [41, F(w0 * K.wf)]); }
            if (K.obl) { const a7 = r.findIndex((q, i) => i > 0 && q[0] === 7); if (!setFirst(r, 51, F(K.obl))) r.splice(a7, 0, [51, F(K.obl)]); } }
        };
        for (const E of EL) for (const r of E.recs) onRec(E.kit || E.kind, r); // ((beta 7.22, parts) a part: in the kit's style of the kind it was a text of, as before)
        for (const m of MV) for (const h of m.handles) onRec(m.kind, recOfH.get(h));
        for (const [tk, K] of Object.entries(KTX)) { if (tk === 'PLAN LAT LONG' || tk === 'PLAN NOTE') continue; const H = K.h > 0 ? (K.annot ? K.h / pk : K.h) : 0, R0 = ref.get(tk) || 0; if (H > 0 && R0 > 0 && Math.abs(H / R0 - 1) > 1e-9) KF.set(tk, H / R0); }
      }
      for (const m of MV) {
        if (m.kind === 'photo' || !m.hadText) continue; const fm = fmtOf(m.id, m.kind); if (!fm) continue; FMTS.set(m.id, fm); if (!fmtLays(fm)) continue;
        const recs = m.handles.map((h) => recOfH.get(h)).filter(Boolean), st = stOf(m.id, m.kind), B0 = { ...m.box, a: m.box.a || 0 }, b0 = tBox(tBody(recs, ld7), B0.a);
        const R = fmtLay(recs, fm, st && st.h ? st.h : 1, st ? st.bold : null, false); if (!R) continue;
        const nw = textPut(R); nw.forEach((r) => recOfH.set(r[1][1], r)); const now = [...recs, ...nw]; m.handles = now.map((r) => r[1][1]); if (R.text0) m.text0 = R.text0;
        const b1 = tBox(tBody(now, ld7), B0.a); if (!b0 || !b1) continue;
        m.box = { ...m.box, w: Math.max(0, m.box.w + b1.w - b0.w), h: Math.max(0, m.box.h + b1.h - b0.h) };
        if ((m.kind === 'details' || m.kind === 'cable') && (Math.abs(b1.w - b0.w) > 1e-9 || Math.abs(b1.h - b0.h) > 1e-9)) for (const r of now) { if (typ(r) !== 'LWPOLYLINE' || !ld7(r)) continue; // (its line or arrow to what it names: its end at the label's edge, as with edited text)
          const ks = r.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); if (ks.length < 2) continue; const P = ks.map((k) => [+r[k][1], +r[k + 1][1]]), dE = (q) => dist2(q, toEdge(B0, q)), j = dE(P[0]) <= dE(P[P.length - 1]) ? 0 : P.length - 1, q1 = reEdge(B0, { ...m.box, a: m.box.a || 0 }, P[j]), t = [q1[0] - P[j][0], q1[1] - P[j][1]];
          ks.forEach((k, i) => { if (i === P.length - 1 - j) return; r[k][1] = F(P[i][0] + t[0]); r[k + 1][1] = F(P[i][1] + t[1]); }); if (m.line) m.line = r.map((q, i) => (q[0] === 10 ? [+q[1], +r[i + 1][1]] : null)).filter(Boolean); }
        if (m.kind === 'details' && R.mv) for (const w of m.with || []) { const x = MV.find((y) => y.id === w && y.block && y.kind === 'number'); if (!x) continue; for (const h of x.handles) { const r = recOfH.get(h); if (r) xformRec(r, { t: R.mv }); } x.box = { ...x.box, cx: x.box.cx + R.mv[0], cy: x.box.cy + R.mv[1] }; } // (a Tidy block's number beside its first line)
      }
      for (const E of EL) {
        if (!E.hadText || E.kind === 'cableline') continue; const fm = fmtOf(E.id, E.kind, E.nt); if (!fm) continue; FMTS.set(E.id, fm); if (!fmtLays(fm)) continue;
        const st0 = stOf(E.id, E.kind), hs = ((st0 && st0.h) || 1) * (E.kind === 'note' && st0 && st0.scale ? st0.scale : 1);
        const R = fmtLay(E.recs, fm, hs, st0 ? st0.bold : null, !!E.bub); if (!R) continue;
        const nw = textPut(R); E.recs = [...E.recs, ...nw]; if (R.text0) E.text0 = R.text0;
        if (E.bub) { // (a bubble's lines laid out as the plan lays them beside its pointer's tip: its lines as written now, spaced, aligned in its box)
          const B = E.bub, L1 = R.lines, ls = BUB_LS * B.th * (fm.spacing || 1), so = B.th * 0.08, rd = (r) => txRead(get(r, 1, ''));
          B.W = Math.max(0, ...L1.map((x) => arialW(rd(x.r), B.th))); B.H = B.th + Math.max(0, L1.length - 1) * ls; if (B.rep) B.rep.lines = L1.map((x) => rd(x.r));
          const G = bubGeo(B.at, B.rb, B.th, B.v, B.W, B.H), x0 = G.ha === 2 ? G.xa - B.W : G.xa, ha = fm.align ? HA_OF[fm.align] : G.ha, xa = ha === 0 ? x0 : ha === 1 ? x0 + B.W / 2 : x0 + B.W;
          const put = (r, x, y) => { setFirst(r, 72, I(ha)); for (const cc of [10, 11]) { setFirst(r, cc, F(x)); setFirst(r, cc + 10, F(y)); } };
          L1.forEach((x, i) => { const y = G.y1 - i * ls; put(x.r, xa, y); x.sh.forEach((q) => put(q, xa + so, y - so)); });
        }
        if (E.kind === 'clamp' && R.B0 && R.B1) { // (a clamp tag's frame round its text as laid out now, as far out from it as before; its callout's end at the frame)
          const fx = E.recs.find((r) => typ(r) === 'LWPOLYLINE' && (parseInt(get(r, 70, '0'), 10) & 1) && !LEAD.has(r)), V = fx ? vOf(fx).map(R.fr) : [];
          if (V.length === 4) { const u0 = Math.min(...V.map((q) => q[0])), u1 = Math.max(...V.map((q) => q[0])), v0 = Math.min(...V.map((q) => q[1])), v1 = Math.max(...V.map((q) => q[1])), A0 = R.B0, A1 = R.B1;
            const n0 = [A1.u0 - (A0.u0 - u0), A1.v0 - (A0.v0 - v0)], n1 = [A1.u1 + (u1 - A0.u1), A1.v1 + (v1 - A0.v1)], W2 = (u, v) => R.wv(u, v), P2 = [W2(n0[0], n0[1]), W2(n1[0], n0[1]), W2(n1[0], n1[1]), W2(n0[0], n1[1])];
            const ks = fx.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0); ks.forEach((k, i) => { fx[k][1] = F(P2[i][0]); fx[k + 1][1] = F(P2[i][1]); });
            const bx = (a, b) => { const c0 = R.wv((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return { cx: c0[0], cy: c0[1], w: b[0] - a[0], h: b[1] - a[1], a: R.deg }; }, F0 = bx([u0, v0], [u1, v1]), F1 = bx(n0, n1);
            for (const r of E.recs) { if (!LEAD.has(r) || typ(r) !== 'LWPOLYLINE') continue; const kz = r.map((q, i) => (q[0] === 10 ? i : -1)).filter((i) => i > 0), P = kz.map((k) => [+r[k][1], +r[k + 1][1]]), dE = (q) => dist2(q, toEdge(F0, q)), j = dE(P[0]) <= dE(P[P.length - 1]) ? 0 : P.length - 1, q1 = reEdge(F0, F1, P[j]); r[kz[j]][1] = F(q1[0]); r[kz[j] + 1][1] = F(q1[1]); } }
        }
        E.box = boxOf(E); if (E.kind === 'closurelabel' && E.at && !E.bub) cloArrow(E); // (a closure's arrow from its label as laid out now)
      }
      for (const m of MV) {
        const kf0 = (KF.size && KF.get(KIT_OF_KIND.get(m.kind))) || LKS, st0 = stOf(m.id, m.kind), st = st0 && m.block && kf0 && st0.h ? { ...st0, h: st0.h / kf0 } : st0; if (!st) continue; // ((templates, As-plan kit) the kit's number size the same way) // ((beta 7.15, Template look) a Tidy block's number: the look's size with its block, below, not twice)
        const recs = m.handles.map((h) => recOfH.get(h)).filter(Boolean);
        if (st.h && m.kind !== 'photo' && Math.abs(st.h - 1) > 1e-9) { const c0 = [m.box.cx, m.box.cy]; scaleRecs(recs, ld7, c0, st.h, st.h); m.box = { ...m.box, w: m.box.w * st.h, h: m.box.h * st.h }; m.styled = true;
          for (const w of m.kind === 'details' ? m.with || [] : []) { const n2 = MV.find((x) => x.id === w && x.kind === 'number'); if (!n2) continue; scaleRecs(n2.handles.map((h) => recOfH.get(h)).filter(Boolean), ld7, c0, st.h, st.h); n2.box = { ...n2.box, cx: c0[0] + (n2.box.cx - c0[0]) * st.h, cy: c0[1] + (n2.box.cy - c0[1]) * st.h, w: n2.box.w * st.h, h: n2.box.h * st.h }; } } // (a Tidy block's number in it, as large)
        if (m.kind !== 'photo') fontOn(recs, st.bold, st.italic, (FMTS.get(m.id) || {}).font);
        if (st.color && m.kind !== 'photo') colorOn(recs, st.color);
      }
      /* (beta 7.22, parts) a lat / long split from a label that grows from its middle: the look's and the kit's sizes (the template's, no edit) on the two as 7.21's
         one item (UNI: about the middle of the two); then each one's own size (the user's, h) about its own middle, so that an edit of one never moves the other;
         a part's own style otherwise as the kind it was a text of (kit: about its middle, or each text where it is). A bubble's size (its circle and pointer:
         clobub's scale; a project of 7.21: its label's) first, its lines following its tip. */
      const usr = (E) => !!((STI && STI[E.id] && typeof STI[E.id] === 'object') || (STK && STK[E.kind] && typeof STK[E.kind] === 'object'));
      const tf = (E) => (KF.size ? KF.get(KIT_OF_KIND.get(E.kit || E.kind)) || null : null) || LKS || null; // (the template's size of an item's texts: the kit's, else the look's)
      const inGrp = new Set(); for (const [E, { W, U }] of UNI) { if (!TXTK.has(W.kind)) continue; const f0 = tf(W); if (!f0) continue; inGrp.add(E); inGrp.add(W); if (Math.abs(f0 - 1) > 1e-9) { scaleRecs(U.recs, (r) => LEAD.has(r), [U.box.cx, U.box.cy], f0, f0); W.box = boxOf(W); E.box = boxOf(E); } }
      for (const C of EL) {
        if (C.kind !== 'bubble' || !C.cb) continue; const L = ELI.get(`clolbl:${C.p.id}`), sL = L ? stOf(L.id, L.kind) : null, sB = stOf(C.id, C.kind), sc = (sB && sB.scale) || (sL && sL.scale) || null; if (!sc || Math.abs(sc - 1) <= 1e-9) continue;
        const B = C.cb, rb1 = B.rb * sc, G0 = bubGeo(B.at, B.rb, B.th, B.v, B.W, B.H), G1 = bubGeo(B.at, rb1, B.th, B.v, B.W, B.H);
        for (const r of B.circles) { setFirst(r, 40, F(rb1)); const kk = r.findIndex((q, i) => i > 0 && q[0] === 48); if (kk > 0) r[kk][1] = F(+r[kk][1] * sc); }
        if (L) for (const r of L.recs) if (!LEAD.has(r)) xformRec(r, { t: [G1.xa - G0.xa, G1.y1 - G0.y1] }); B.rb = rb1; if (B.rep) B.rep.r = +rb1.toFixed(2); // (report.closureLabels.bubbles: as drawn)
        if (L) { L.box = boxOf(L); if (L.bub) bubTurn(L); } C.box = boxOf(C); C.styled = true;
      }
      /** (beta 7.25, tower arrow) a tower's arrow with no colour of its own: its tower's (as 7.24 drew it, in the tower's item) */
      const taSt = (E, s0) => { if (E.kind !== 'towerarrow' || (s0 && s0.color)) return s0; const sP = stOf(E.par, 'site'); return sP && sP.color ? { ...(s0 || { h: null, scale: null, bold: null, italic: null, lead: null, callout: null, lw: null }), color: sP.color } : s0; };
      for (const E of EL) {
        if (E.kind === 'cableline') continue; // ((beta 7.12) its colour and line weight above)
        const st0 = taSt(E, stOf(E.id, E.kind)), st = st0 && E.kind === 'note' && st0.scale ? { ...st0, h: (st0.h || 1) * st0.scale, scale: null } : st0; if (!st) continue; const k = E.kind, kk = E.kit || k; // ((beta 7.12, Drawing edit) a text note's size: its height) ((beta 7.22, parts) kk: the kind a part was a text of)
        if (st.scale && SCALEK.has(k) && Math.abs(st.scale - 1) > 1e-9) { const ins = (k === 'guy' || k === 'ground') && E.recs.find((r) => typ(r) === 'INSERT'), da = ins ? num(ins, 50, 0) : E.a, c = ATTK.has(k) ? add2(E.about, [Math.cos(da * Math.PI / 180), Math.sin(da * Math.PI / 180)], (E.p && E.p.rp) || 0) : k === 'loopsym' && E.on ? onOf(E) : k === 'refpin' && E.at ? E.at : [E.box.cx, E.box.cy]; /* (a guy's or grounding's block is drawn along its way) ((beta 7.12) a loop's symbol from where it sits on the cable) ((beta 7.26) a reference pin from its place) */ scaleRecs(E.recs, (r) => LEAD.has(r), c, st.scale, 1); // (a guy, grounding, arm: from where it meets its pole, its symbol's edge that way)
          for (const F2 of KIDS.get(E.id) || []) { if ((PINS.has(F2.id) && pinXY(PINS.get(F2.id).at)) || F2.kind === 'bubble' || (F2.kind === 'towerarrow' && F2.arw.set.from)) continue; /* ((beta 7.25, tower arrow) its arrow as 7.24 sized it with its tower (its line's tail with it), unless the user placed its tail */ scaleRecs(F2.recs, (r) => LEAD.has(r), c, st.scale, 1); F2.box = boxOf(F2); } } // (a closure's bubble: its own size) // ((beta 7.22, parts) its texts where the plan put them out as far with it, at their size, as when they were in it)
        const hh = st.h && inGrp.has(E) ? st.h / tf(E) : st.h; // ((beta 7.22, parts) sized as one with its label by the template already: its own size only)
        if (hh && Math.abs(hh - 1) > 1e-9 && k !== 'bubble') { /* ((beta 7.22, parts) a bubble's circle and pointer: no texts (its size is its scale)) */ if (E.bub) { const B = E.bub, G = bubGeo(B.at, B.rb, B.th, B.v, B.W, B.H); scaleRecs(E.recs, (r) => LEAD.has(r), G.pv, hh, hh); } /* (a bubble's lines grow away from its tip) */ else if (TXTK.has(kk)) { const C = k === 'closurelabel' ? ELI.get(`clobub:${E.p.id}`) : null, wC = C && C.cb && C.plain ? C.recs : [], f0 = tf(E); scaleRecs(E.recs, (r) => LEAD.has(r), [E.box.cx, E.box.cy], hh, hh); if (wC.length && f0 && Math.abs(f0 - 1) > 1e-9) scaleRecs(wC, (r) => LEAD.has(r), [E.box.cx, E.box.cy], f0, f0); } else hEach(E.recs, hh); } // ((beta 7.22, parts) a plain bubble's (a closure on its own) circle and pointer with its lines by the template's size, as 7.21 sized them (the user's size: its lines only)
        fontOn(E.recs, st.bold, st.italic, (FMTS.get(E.id) || {}).font);
        if (st.color) { for (const r of E.recs) { const bn = k === 'refpin' && typ(r) === 'INSERT' ? get(r, 2) : null, nb = bn && /^G-ESAA REF PIN [0-9A-F]{6}$/.test(bn) ? pinTint(bn, st.color) : null; if (nb) setFirst(r, 2, nb); else colorOn([r], st.color); } } // ((beta 7.26) a reference pin's block: in that colour, its white dot kept)
        if (st.lw && (k === 'messenger' || k === 'refline' || k === 'refarea' || (k === 'towerarrow' && E.arw && E.arw.line))) for (const r of E.recs) { /* ((beta 7.26) a reference line's or area's weight too) */ /* ((beta 7.25, tower arrow) a tower's line to its point: its weight too) */ const w = lwSnap(st.lw); if (!setFirst(r, 370, I(w))) { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 + 1, 0, [370, I(w)]); } } // ((beta 7.12) a messenger arm's weight)
        E.box = boxOf(E); E.styled = true;
        if (k === 'closurelabel' && E.bub && (E.how === 'by hand' || st.h || st.scale)) bubTurn(E);
        else if (k === 'closurelabel' && E.at && (E.how === 'by hand' || st.h)) cloArrow(E);
      }
      /* (beta 7.14, Text format) each item's font (report.fonts; job.style[id].font) and underline, once its size, bold and italic are set: a TEXT's or an
         attribute's style (the template's own for a font of the template, else one made once: 'G-ESAA <NAME>', bold / italic 'G-ESAA <NAME> B' …), an
         MTEXT's font codes (\f<Family>|b…|i…|c0|p…; for a TrueType font, \F<file>; for an SHX one; a text not in one wrapped in one); an SHX font can be
         neither bold nor italic in AutoCAD: they are left off. Underline: %%u before a TEXT's or an attribute's words (its shadow's too), \L … \l round an
         MTEXT's; false takes them out. */
      /** the index of the brace that closes the one at k (an MTEXT's tokens) */
      const closeOf = (T, k) => { let dp = 0; for (let j = k; j < T.length; j++) { if (T[j].k !== 'c') continue; if (T[j].s === '{') dp++; else if (T[j].s === '}' && --dp === 0) return j; } return -1; };
      /** a text in the font f (b, i: bold and italic as asked, null: as it is; an MTEXT's already in its codes) */
      const fontSet = (r, f, b, i) => {
        if (typ(r) !== 'MTEXT') { const cur = get(r, 7, 'Standard'), L0 = stLook(cur), st2 = fontStyle(f, f.kind !== 'shx' && (b != null ? b : boldSt(cur) || L0.bold), f.kind !== 'shx' && (i != null ? i : italSt(cur) || L0.italic)); if (st2 && st2 !== cur) setFirst(r, 7, st2); return; }
        const raw = textOf(r), T = mtTokens(raw), L0 = stLook(get(r, 7)), isF = (t) => t.k === 'c' && /^\\[fF]/.test(t.s);
        if (f.kind === 'ttf' && !f.family) { const bi = biOf(r), st2 = fontStyle(f, bi.b, bi.i); if (st2) setFirst(r, 7, st2); const raw2 = T.filter((t) => !isF(t)).map((t) => t.s).join(''); if (raw2 !== raw) mtPut(r, raw2); return; } // (a template's TrueType font of no known family: its style, its own codes out)
        const code = (b, i) => (f.kind === 'shx' ? `\\F${f.file};` : `\\f${f.family}|b${b ? 1 : 0}|i${i ? 1 : 0}|c0|p${f.pf || 34};`);
        for (const t of T) if (isF(t)) { const bi = codeBI(d, t.s); t.s = code(bi.b, bi.i); } // ((beta 7.15, Template look) a \F code of the look's bold font: bold)
        const k0 = T.findIndex((t) => !(t.k === 'c' && t.s === '{')), covers = k0 >= 0 && isF(T[k0]) && (k0 === 0 || closeOf(T, k0 - 1) === T.length - 1);
        const raw2 = covers ? T.map((t) => t.s).join('') : `{${code(!L0.shx && L0.bold, !L0.shx && L0.italic)}${T.map((t) => t.s).join('')}}`; if (raw2 !== raw) mtPut(r, raw2);
      };
      /** a text underlined (on) or not */
      const ulSet = (r, on) => {
        if (typ(r) === 'MTEXT') { const raw = textOf(r), T = mtTokens(raw), isL = (t) => t.k === 'c' && /^\\[Ll]$/.test(t.s), has = T.some((t) => t.k === 'c' && t.s === '\\L'); if (on === has && (on || !T.some(isL))) return; const raw2 = on ? `\\L${T.filter((t) => !isL(t)).map((t) => t.s).join('')}\\l` : T.filter((t) => !isL(t)).map((t) => t.s).join(''); if (raw2 !== raw) mtPut(r, raw2); return; }
        const s = String(get(r, 1, '')), s2 = on ? `%%u${s.replace(/%%[uU]/g, '')}` : s.replace(/%%[uU]/g, ''); if (s2 !== s) setFirst(r, 1, s2);
      };
      for (const [id, fm] of FMTS) {
        if (!fm.font && fm.underline == null) continue; const m = MV.find((x) => x.id === id), E = m ? null : EL.find((x) => x.id === id), recs = m ? m.handles.map((h) => recOfH.get(h)).filter(Boolean) : E ? E.recs : [], st = m ? stOf(m.id, m.kind) : E ? stOf(E.id, E.kind) : null;
        for (const r of recs) { if (!isTxtR(r)) continue; if (fm.font) fontSet(r, fm.font, st ? st.bold : null, st ? st.italic : null); if (fm.underline != null) ulSet(r, fm.underline); }
      }
      /** (beta 7.14, Text format) an item's format as drawn now (report.movable[i].fmt, what the text editor opens on): { align, font (its report.fonts
          name), spacing, wrap, underline, bold, italic }: those asked (fm), else as its first text is (align: a TEXT's 72, 0 left, 1 / 4 center, 2 right; an
          MTEXT's paragraph code, else its attachment's column; font: a TEXT's style's file, an MTEXT's first font code's family or file, else its style's;
          spacing 1; wrap 0); underline, bold and italic as drawn (an SHX font: not bold, not italic); height: its first line's, metres (nothing drawn: none) */
      const fmtNow = (recs, fm) => {
        const U = linesOf(recs), r = U.length ? U[0].r : null, o5 = { align: (fm && fm.align) || 'left', font: fm && fm.font ? fm.font.name : FONTS.length ? FONTS[0].name : null, /* (nothing of it drawn: the template's first font) */ spacing: fm && fm.spacing ? fm.spacing : 1, wrap: fm && fm.wrap ? fm.wrap : 0, underline: !!(fm && fm.underline), bold: false, italic: false };
        if (!r) return o5;
        const T = typ(r) === 'MTEXT' ? mtTokens(textOf(r)) : null, byFile = (file) => { const k = String(file || '').toLowerCase(); const f = FONTS.find((x) => String(x.file).toLowerCase() === k) || FONTS.find((x) => fontBase(x.file) === fontBase(k)) || FONTS.find((x) => k && String(x.file).toLowerCase().replace(/\.shx$/, '') === k.replace(/\.shx$/, '')); return f ? f.name : null; };
        if (!(fm && fm.align)) { if (T) { const pc = T.find((t) => t.k === 'c' && /^\\p/.test(t.s) && /q[lcr](?=[;,])/.test(t.s)), q = pc ? /q([lcr])(?=[;,])/.exec(pc.s)[1] : null; o5.align = q ? { l: 'left', c: 'center', r: 'right' }[q] : ['left', 'center', 'right'][((parseInt(get(r, 71, '1'), 10) || 1) - 1) % 3]; } else { const ha = parseInt(get(r, 72, '0'), 10) || 0; o5.align = ha === 1 || ha === 4 ? 'center' : ha === 2 ? 'right' : 'left'; } }
        // ((beta 7.28, the full regression of 2.45.30) an MTEXT's \f code of a font the plan stands in for (SimSun, as the site's lat / long is written:
        // FONT_TTF): the font it is drawn in (the app's Arial), so the text editor lists it (text-format.test: "ll:t1: its font SimSun listed"))
        if (!(fm && fm.font)) { const c0 = T && T.find((t) => t.k === 'c' && /^\\[fF]/.test(t.s)), L = stLook(get(r, 7)), fam = c0 && /^\\f([^|;]*)/.exec(c0.s); o5.font = c0 && /^\\F/.test(c0.s) ? byFile(c0.s.slice(2, -1).split('|')[0]) || c0.s.slice(2, -1) : fam ? ((FONTS.find((x) => x.family && x.family.toLowerCase() === fam[1].trim().toLowerCase()) || {}).name || ((FONT_TTF.find((x) => x.face.test(fam[1])) || {}).to && byFile(FONT_TTF.find((x) => x.face.test(fam[1])).to)) || fam[1]) : byFile(L.file || L.family) || String(get(r, 7, 'Standard')); }
        const bi = biOf(r); o5.bold = bi.b; o5.italic = bi.i; o5.underline = T ? T.some((t) => t.k === 'c' && t.s === '\\L') : /%%u/i.test(String(get(r, 1, '')));
        o5.height = +num(r, 40, 0).toFixed(4); // (its first line's height on the plan, metres: what a wrap width is measured against, GeDxfTpl.wrapLine)
        return o5;
      };
      for (const m of MV) if (m.kind !== 'photo') m.fmt0 = fmtNow(m.handles.map((h) => recOfH.get(h)).filter(Boolean), FMTS.get(m.id)); // (as drawn now, kept for the report: hiding an item takes its texts off)
      for (const E of EL) if (E.hadText) E.fmt0 = fmtNow(E.recs, FMTS.get(E.id));
      /* (beta 7.22, parts) an element first, then its parts, then a bubble's lines (they follow its circle): a part with no place of its own (pin at) goes where
         its element is moved with it, as far (turned with it: a guy's code, an arm's name, swung round their pole), then takes its own turn; a closure's bubble
         moved: its pointer turned to face its lines where they are */
      const ownAt = (F2) => { const q = PINS.get(F2.id); return !!(q && pinXY(q.at)); };
      for (const E of [...EL.filter((x) => !PART.has(x.id) && !x.bub), ...EL.filter((x) => PART.has(x.id)), ...EL.filter((x) => x.bub && !PART.has(x.id))]) {
        const pn = PINS.get(E.id); if (!pn || E.kind === 'cableline' || E.kind === 'towerarrow') continue; // ((beta 7.12) a span's cable is not moved) ((beta 7.25) a tower's arrow: its own pins, from / to / bend, above)
        const k = E.kind, rot = pn.rot != null && k !== 'bubble' ? norm(pn.rot - E.a) : 0, mv = pn.at && !ATTK.has(k) && k !== 'pole' && k !== 'site' && !(SNAPK.has(k) && E.path), c0 = ATTK.has(k) ? E.about : k === 'loopsym' && E.on ? E.on : [E.box.cx, E.box.cy]; // ((beta 7.12) a closure or loop on its cable: its at taken above, along it)
        if (!rot && !mv) continue;
        const t = mv ? [E.anchor[0] + pn.at[0] - E.box.cx, E.anchor[1] + pn.at[1] - E.box.cy] : [0, 0];
        if (k === 'bubble') { for (const r of E.recs) xformRec(r, { t }); } else xformEl(E, { c: c0, a: rot, t }); E.a = norm(E.a + rot); E.box = boxOf(E); E.how = 'by hand'; // ((beta 7.22, parts) a bubble's circle and pointer: whole (its pointer turned to its lines below))
        for (const F2 of KIDS.get(E.id) || []) { if (ownAt(F2)) continue;
          if (F2.kind === 'towerarrow') { if (!F2.arw.set.from) { xformEl(F2, { c: c0, a: rot, t }); F2.box = boxOf(F2); } continue; } // ((beta 7.25, tower arrow) its arrow as 7.24 turned it with its tower (its arrow stays, its line's tail with it), unless the user placed its tail
          if (F2.kind === 'bubble') { if (!mv) continue; for (const r of F2.recs) xformRec(r, { t }); F2.box = boxOf(F2); if (F2.cb) F2.cb.at = [F2.cb.at[0] + t[0], F2.cb.at[1] + t[1]]; // ((beta 7.22, parts) a closure's bubble: not turned with it (its pointer faces its lines); moved with it, its lines too, its pointer to them
            for (const L2 of KIDS.get(F2.id) || []) if (!ownAt(L2)) { for (const r of L2.recs) xformRec(r, { t }); L2.box = boxOf(L2); } const L3 = ELI.get(`clolbl:${F2.p.id}`); if (L3 && L3.bub) bubTurn(L3); continue; }
          for (const r of F2.recs) xformRec(r, { c: c0, a: rot, t }); F2.a = norm(F2.a + rot); F2.box = boxOf(F2); } // ((beta 7.22, parts) its parts with it, whole (their lines to it too), turned with it as when they were in it)
        if (k === 'bubble' && E.cb) { E.cb.at = [E.cb.at[0] + t[0], E.cb.at[1] + t[1]]; if (E.cb.rep) E.cb.rep.at = E.cb.at.map((x) => +x.toFixed(2)); const L = ELI.get(`clolbl:${E.p.id}`); if (L && L.bub) bubTurn(L); E.box = boxOf(E); } // ((beta 7.22, parts) its circle there, its pointer to its lines)
        if (k === 'closurelabel' && E.bub) { bubTurn(E); const C = ELI.get(`clobub:${E.p.id}`); if (C) C.box = boxOf(C); }
        else if (k === 'closurelabel' && E.at) cloArrow(E);
        else if (mv && k === 'span') { const g = geoOf(E.sp[0], E.sp[1]); thinTo(E, [g.a, g.b], Math.max(2.5, 2 * (E.recs.find(isTxt) ? num(E.recs.find(isTxt), 40, 1) : 1))); }
        else if (mv && k === 'loop' && E.at) thinTo(E, E.at, Math.max(3, 2 * (E.recs.find(isTxt) ? num(E.recs.find(isTxt), 40, 1) : 1)));
      }
      /* (beta 7.20, riser detail) a riser detail's label moved, made larger or smaller or laid out again by the user: its leader drawn again, straight from the edge
         of its texts nearest its part to its part (its arrow turned that way, the same size); right over its part: none */
      for (const E of EL) {
        if (E.kind !== 'riserlbl' || !E.tip || E.hidden) continue; const st = stOf(E.id, E.kind), fm = FMTS.get(E.id);
        if (!(E.how === 'by hand' || (st && st.h && Math.abs(st.h - 1) > 1e-9) || (fm && fmtLays(fm)))) continue;
        const ln = E.recs.find((r) => LEAD.has(r) && typ(r) === 'LWPOLYLINE'), hd = E.recs.find((r) => LEAD.has(r) && typ(r) === 'SOLID'); if (!ln || !hd) continue;
        const k1 = E.rdS || 1, tip = E.tip, e = toEdge({ ...E.box, w: E.box.w + 1.2 * k1, h: E.box.h + 1.2 * k1 }, tip), ah = 1.7 * k1, aw = 0.45 * k1;
        if (dist2(e, tip) < ah + 0.4 * k1) { const g2 = new Set([ln, hd]); o.model = o.model.filter((r) => !g2.has(r)); E.recs = E.recs.filter((r) => !g2.has(r)); continue; }
        const uu = unit(e, tip), b = add2(tip, uu, -ah), k0 = ln.findIndex((q, i) => i > 0 && q[0] === 10); ln.length = k0; ln.push([10, F(b[0])], [20, F(b[1])], [10, F(e[0])], [20, F(e[1])]); setFirst(ln, 90, I(2));
        const Q = [tip, [b[0] - uu[1] * aw, b[1] + uu[0] * aw], [b[0] + uu[1] * aw, b[1] - uu[0] * aw]]; Q.push(Q[2]); [10, 11, 12, 13].forEach((cx, j) => { const kk = hd.findIndex((q, i) => i > 0 && q[0] === cx); if (kk > 0) { hd[kk][1] = F(Q[j][0]); hd[kk + 1][1] = F(Q[j][1]); } });
      }
      /* (beta 7.12, Drawing edit) a note's thin line to its point (job.notes[].lead), now that it is where it goes: from the edge of its box to the point */
      for (const E of EL) {
        const L = E.nt && E.nt.lead; if (!L) continue; const e = nearBox(E.box, L); if (dist2(e, L) <= 0.5) continue;
        const u = unit(L, e), prev = o.own; o.own = null; const r = o.lwpoly(...ldr(lay(NOTE_LAYER), [L, add2(e, u, -0.3)])); o.own = prev; LEAD.add(r); E.recs.push(r); E.lead = true;
      }
      /* beta 7.10's items turned by hand (pins' rot) where their pin has no place (at) for 7.10's own (their details and cable labels take rot there), and
         photos and numbers: about their middle; their lines to their point stay (an open line, an arrow's head) */
      for (const m of MV) {
        const pn = PINS.get(m.id); if (!pn || pn.rot == null || ((m.kind === 'details' || m.kind === 'cable') && pn.at)) continue;
        const rot = norm(pn.rot - (m.box.a || 0)); if (!rot) continue;
        const hs = new Set(m.handles), c0 = [m.box.cx, m.box.cy];
        for (const r of o.model) { if (!hs.has(r[1][1])) continue; const ty = typ(r); if (ty === 'SOLID' || (ty === 'LWPOLYLINE' && !(parseInt(get(r, 70, '0'), 10) & 1))) continue; xformRec(r, { c: c0, a: rot }); }
        m.box = { ...m.box, a: norm((m.box.a || 0) + rot) }; m.how = 'by hand';
        if (m.kind === 'photo' && m.p && rep.photoAt[String(m.p.id)]) Object.assign(rep.photoAt[String(m.p.id)], { rot: m.box.a, how: 'by hand' }); // (the Drawing's photo turned with it)
      }
      /* the lines and arrows to what an item names left off (lead false; Plan style's job.leaders), after every item is where it goes */
      for (const m of MV) { const st = stOf(m.id, m.kind), lp = LDS && LEADK[m.kind] && LDS[LEADK[m.kind]] === false; if ((st && st.lead === false) || (lp && !(st && st.lead === true))) { m.handles.forEach((h) => { const r = recOfH.get(h); if (r && ld7(r)) drop.add(r); }); if (m.kind === 'photo' && m.p && rep.photoAt[String(m.p.id)]) rep.photoAt[String(m.p.id)].line = null; } } // (a photo's line in photoAt too)
      for (const E of EL) { const st = stOf(E.id, E.kind), k = E.kind; if (st && st.lead === false && (k === 'span' || k === 'loop' || k === 'closurelabel' || k === 'note' || k === 'notephoto')) { E.recs.forEach((r) => { if (LEAD.has(r) && !BUBC.has(r)) drop.add(r); }); const B2 = E.bub || (k === 'closurelabel' && E.p ? (ELI.get(`clobub:${E.p.id}`) || {}).cb : null); if (B2) [...B2.parts, B2.edge].forEach((r) => { if (r) drop.add(r); }); } } // (a bubble keeps its circle: its pointer goes) ((beta 7.22, parts) the pointer its circle's item's)
      if (drop.size) { o.model = o.model.filter((r) => !drop.has(r)); for (const m of MV) m.handles = m.handles.filter((h) => !drop.has(recOfH.get(h))); for (const E of EL) E.recs = E.recs.filter((r) => !drop.has(r)); for (const m of MV) if (m.line && m.handles.every((h) => !ld7(recOfH.get(h)))) m.line = null; }
      /* (beta 7.30, text highlight) The owner (3 Dec): "on the drawing, can you add a color fill background or highlight text color that can be user by the user on
         certain scenarios?". An item with text whose style has hl '#RRGGBB' (job.style / job.styleKind; a note of yours: its own hl) gets a filled box behind its
         text: a SOLID (four corners; AutoCAD, the PDF and the Drawing draw it alike; a TEXT or an attribute has no background of its own, and an MTEXT's
         background mask is MTEXT's only and not drawn by the PDF or the Drawing), in that true colour (and its nearest AutoCAD colour), on the layer of its first text, just before its first text in the draw order
         (before the block whose attribute it is), so it is behind its text and over what is drawn before it. Its box: its texts' lines as the Drawing draws them
         (drawnW), turned with the item, 0.3 of its first text's height larger all round; worked out last (after its place, turn and sizes). Its text keeps its
         own colour. The fill is the item's (moved, hidden, in its draw order with it), not coloured with it, not in its box. None: nothing written, as before. */
      const HLH = new Map(); // (each item's fill: its handle and colour)
      /** (beta 7.30, text highlight) the box of an item's texts as the Drawing draws them, turned a degrees: { B (ptsBox), mg (its margin), T (its texts, in the draw order) } or null */
      let ixmC = null; // ((beta 7.31, instant edits) each entity's place in the drawing order, worked out once (7.30 made it again for every item: most of a preview's time on a large plan), again when the entities change
      const ixmOf = () => (ixmC && ixmC.arr === o.model && ixmC.n === o.model.length ? ixmC.m : (ixmC = { arr: o.model, n: o.model.length, m: new Map(o.model.map((r, i) => [r, i])) }).m);
      const textBoxOf = (recs, a) => { const ixm = ixmOf(), T = recs.filter((r) => isTxtR(r) && ixm.has(r)).sort((x, y) => ixm.get(x) - ixm.get(y)); if (!T.length) return null;
        const B = ptsBox(T.flatMap((r) => recOutline(S, r, drawnW)), a || 0); return B && B.w > 0 ? { B, mg: 0.3 * num(T[0], 40, 1), T } : null; };
      {
        const hlOff = job.hideKeep ? new Set() : new Set(Array.isArray(job.hide) ? job.hide.map(String) : []); // (an item left off the plan: no fill made for it (the Drawing's preview keeps it, faded))
        const hlFor = (recs, hex, a, id) => {
          const tb = textBoxOf(recs, a), T = tb && tb.T; if (!tb) return null; const B = tb.B;
          const mg = tb.mg, c = Math.cos((a || 0) * Math.PI / 180), sn = Math.sin((a || 0) * Math.PI / 180), at = (u, v) => [B.cx + u * c - v * sn, B.cy + u * sn + v * c], hw = B.w / 2 + mg, hh = B.h / 2 + mg;
          const rgb = parseInt(hex.slice(1), 16), sol = o.solid(get(T[0], 8, '0'), [at(-hw, -hh), at(hw, -hh), at(-hw, hh), at(hw, hh)], { color: TC0 + rgb }); o.model.pop();
          let before = T[0]; if (typ(before) === 'ATTRIB') { const oh = owner(before), ins = o.model.find((r) => typ(r) === 'INSERT' && r[1][1] === oh); if (ins) before = ins; }
          o.model.splice(o.model.indexOf(before), 0, sol); ixmC = null; HLR.add(sol); HLH.set(id, { c: hex, h: sol[1][1] }); return sol; };
        for (const m of MV) { if (m.kind === 'photo' || m.hidden || hlOff.has(m.id)) continue; const st = stOf(m.id, m.kind); if (!st || !st.hl) continue; const sol = hlFor(m.handles.map((h) => recOfH.get(h)).filter(Boolean), st.hl, (m.box && m.box.a) || 0, m.id); if (sol) { m.handles.push(sol[1][1]); recOfH.set(sol[1][1], sol); } }
        for (const E of EL) { const hx = E.nt ? hlHex(E.nt.hl) : (() => { const st = stOf(E.id, E.kind); return st && st.hl; })(); if (!hx || !E.hadText || hlOff.has(E.id)) continue; const sol = hlFor(E.recs, hx, E.a || 0, E.id); if (sol) E.recs.push(sol); }
      }
      /* (beta 7.12, Drawing edit) job.hide [ids]: those items left off the plan (all their entities, their lines and arrows with them; an attribute of a
         block that stays: hidden in it), the plan only; report.movable keeps each with hidden: true and its box, so the app can show and bring it back.
         A span's cable is not left off (its span is deleted from the record instead). */
      /* (beta 7.20, Drawing) job.hideKeep (the Drawing's preview only, never an export's): the items of job.hide marked hidden as they are (report.movable hidden,
         photoAt hidden) but kept in the drawing, so the Drawing leaves them off itself, shows them faded with Show hidden and brings one back at once */
      const HIDE = new Set(Array.isArray(job.hide) ? job.hide.map(String) : []), keepHid = !!job.hideKeep;
      if (HIDE.size) {
        const gone = new Set(), mark = (r) => { if (r && !keepHid) gone.add(r); };
        for (const m of MV) if (HIDE.has(m.id)) { m.handles.forEach((h) => mark(recOfH.get(h))); m.hidden = true; if (m.kind === 'photo' && m.p && rep.photoAt[String(m.p.id)]) Object.assign(rep.photoAt[String(m.p.id)], keepHid ? { hidden: true } : { line: null, hidden: true }); }
        for (const E of EL) if ((HIDE.has(E.id) || (E.kind === 'towerarrow' && HIDE.has(E.par))) && E.kind !== 'cableline') { E.recs.forEach(mark); E.hidden = true; } // ((beta 7.25, tower arrow) a tower's arrow left off with its tower, as 7.24 did)
        if (gone.size) {
          const ix = new Map(o.model.map((r, i) => [r, i]));
          for (const r of [...gone]) { if (typ(r) === 'INSERT') { for (let i = ix.get(r) + 1; i < o.model.length && (typ(o.model[i]) === 'ATTRIB' || typ(o.model[i]) === 'SEQEND'); i++) gone.add(o.model[i]); } } // (a block: its attributes and end with it)
          for (const r of [...gone]) { if (typ(r) !== 'ATTRIB' && typ(r) !== 'SEQEND') continue; const ins = o.model.find((x) => typ(x) === 'INSERT' && x[1][1] === owner(r)); if (ins && !gone.has(ins)) { gone.delete(r); if (typ(r) === 'ATTRIB') { const f = r.findIndex((q, i) => i > 0 && q[0] === 70); if (f > 0) r[f][1] = I((parseInt(r[f][1], 10) || 0) | 1); } } } // (its block stays: hidden in it)
          o.model = o.model.filter((r) => !gone.has(r)); for (const m of MV) m.handles = m.handles.filter((h) => !gone.has(recOfH.get(h))); for (const E of EL) { E.recs = E.recs.filter((r) => !gone.has(r)); if (E.lines) E.lines = E.lines.filter((r) => !gone.has(r)); }
        }
      }
      /* (beta 7.15, Template look) the client's line weights by class (look.lw, 1/100 mm; cables and roads where they are drawn): pole, a pole's symbol (pole:,
         a pull-off's, a cross-over's; its block's INSERT: AutoCAD gives the INSERT's weight to its block's ByBlock lines); symbol, the other symbols (a site, a
         NAP, a closure, a loop's symbol, a guying, a grounding, an arm, a messenger arm, an HDD); leader, the thin lines from a label, a number, a photo or a
         note to what it names (open lines: not an arrow's head, a bubble's circle or its pointer). A class the look does not give: as before. */
      /* (beta 7.21, fast edits) the Drawing's preview only (job.prevEd): a sample of each thin line the Drawing may draw when it moves an item (a photo's, a pole's
         details', a span's length's, a loop's, a note's), on the layer and in the look the plan draws it with (its kit, the template's look), so the preview can
         draw a new one exactly as the plan will: report.looks { key: its handle }; dxfpdf.js planList takes their looks and leaves them out of the drawing */
      const LKSAMP = [];
      if (job.prevEd) {
        const g0 = geoCells[0] || { i: 0, j: 0 }, at0 = [gox + (g0.i + 0.5) * cell, goy + (g0.j + 0.5) * cell], looks = rep.looks = {};
        const km = new Map([...KMOV].map(([k1, v]) => [k1, new Set(v)])); // (the kit's layers as they were: a sample takes no layer over)
        const add = (key, A) => { if (looks[key]) return; const prev = o.own; o.own = null; const r = o.lwpoly(A[0], [at0, [at0[0] + 1, at0[1]]], A[2]); o.own = prev; LKSAMP.push(r); looks[key] = r[1][1]; };
        if (havePhotos) add('ph', ldr(lay(photoLayer), null));
        for (const p of polesOnly) if (p.sym && p.sym.layer) add(`det:${p.sym.layer}`, ldr(lay(p.sym.layer), null));
        for (const L of TLAYS) add(`det:${L}`, ldr(L, null)); // ((beta 7.22, automatic) a Tidy block's line to its pole, on its block's layer)
        add('span', ldr(lay('Distance Data'), null)); add('loop', ldr(lay('PROPOSED LOOP'), null)); add('note', ldr(lay(NOTE_LAYER), null));
        KMOV.clear(); for (const [k1, v] of km) KMOV.set(k1, v);
      }
      if (LOOK && LKW('leader') != null) for (const r of LKSAMP) if (!kitLw(r)) { if (!setFirst(r, 370, I(LKW('leader')))) { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 > 0 ? l8 + 1 : r.length, 0, [370, I(LKW('leader'))]); } } // (as the leaders' weight below)
      if (LOOK && (LKW('pole') != null || LKW('symbol') != null || LKW('leader') != null)) {
        const lwOn = (r, w) => { if (w == null || !r || kitLw(r)) return; /* ((templates, As-plan kit) a line on a kit layer with a weight: the layer's) */ if (!setFirst(r, 370, I(w))) { const l8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(l8 > 0 ? l8 + 1 : r.length, 0, [370, I(w)]); } };
        const isLine = (r) => ['LWPOLYLINE', 'LINE', 'CIRCLE', 'ARC', 'INSERT', 'POLYLINE', 'ELLIPSE', 'SPLINE'].includes(typ(r)), isOpen = (r) => typ(r) === 'LINE' || (typ(r) === 'LWPOLYLINE' && !(parseInt(get(r, 70, '0'), 10) & 1));
        const SYMW = new Set(['site', 'nap', 'closure', 'loopsym', 'guy', 'ground', 'arm', 'messenger']), wl = LKW('leader');
        for (const E of EL) { const kk = E.kit || E.kind, w = kk === 'pole' ? LKW('pole') : SYMW.has(kk) ? LKW('symbol') : null; for (const r of E.recs) { if (TLEAD.has(r)) continue; if (LEAD.has(r) && !PLEAD.has(r)) { if (wl != null && isOpen(r)) lwOn(r, wl); } else if (w != null && isLine(r)) lwOn(r, w); } } // ((beta 7.22, parts) a part's lines weighed as those of the item they were in until 7.21)
        if (wl != null) for (const m of MV) for (const h of m.handles) { const r = recOfH.get(h); if (r && isOpen(r)) lwOn(r, wl); }
        if (LKW('symbol') != null) for (const r of o.model) if (typ(r) === 'INSERT' && /^(PROPOSED|EXISTING) HDD$/.test(String(get(r, 8, '')))) lwOn(r, LKW('symbol'));
      }
      /* (beta 7.10, Plan kept) as a photo placed by hand: a label, number, pole's details or (beta 7.11) other element placed by hand, its box (turned with it)
         and its line or arrow; across a sheet's edge, the sheets it prints cut on (cut, report.movable); in a cell no sheet prints: that sheet added (build) */
      const { off: offM, offAt, frameCells } = OFFC, lineCells = (L, lk) => { if (L) for (let s2 = 0; s2 + 1 < L.length; s2++) { const u = L[s2], v = L[s2 + 1], n = Math.max(1, Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]))); for (let k = 0; k <= n; k++) offAt(ci(u[0] + (v[0] - u[0]) * k / n), cj(u[1] + (v[1] - u[1]) * k / n), lk); } };
      for (const m of MV) {
        if (m.how !== 'by hand' || m.kind === 'photo' || m.empty || m.hidden) continue; // ((beta 7.12) nothing of it drawn: no sheet for it)
        const lk = (m.p && locOfPt.get(m.p)) || (m.kind === 'cable' && byId.get(String(m.span[0])) ? locOfPt.get(byId.get(String(m.span[0]))) || 0 : 0), C = frameCells({ x: m.box.cx, y: m.box.cy, w: m.box.w, h: m.box.h, rot: m.box.a });
        C.forEach(([i, j]) => offAt(i, j, lk)); m.cells = C; lineCells(m.line, lk);
      }
      for (const E of EL) {
        if (E.how !== 'by hand' || E.empty || E.hidden || E.kind === 'gridname') continue; // ((beta 7.26, grid and reference items) a sheet's name: its sheet's, no sheet added for it
        const lk = E.lk != null ? E.lk : (E.p && locOfPt.get(E.p)) || (E.sp ? locOfPt.get(E.sp[0]) || 0 : 0), C = frameCells({ x: E.box.cx, y: E.box.cy, w: E.box.w, h: E.box.h, rot: E.box.a }); // ((beta 7.12, Drawing edit) a note: the place of the point nearest it)
        C.forEach(([i, j]) => offAt(i, j, lk)); E.cells = C; for (const r of E.recs) if (LEAD.has(r) && typ(r) === 'LWPOLYLINE') { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number); lineCells(X.map((x, i) => [x, Y[i]]), lk); }
      }
      if (offM.size) rep._offCells = [...offM.values()];
      /* (beta 7.10, Drawing labels) every item the Drawing may move, always (not only with debug), as written: its box [cx, cy, w, h, deg] in the points' metres (the
         middle of a pin is the middle of this box), what its pin is measured from (anchor: its point as drawn, or the middle of the cable label's span),
         placed by hand or by the plan, the DXF entities that draw it (handles); placed by hand across a sheet's edge: cut, the sheets it prints cut
         on (as a photo's photoAt[id].cut; the notes say so); a cell it is in that no sheet printed is a GEO sheet (build, _offCells, as a photo's).
         (beta 7.11) Tidy: a pole's number in its block is an item of its own (num:…, block: true), carried with its block (with), as its photo beside it. */
      const cut = [], off = [], NAME = { pole: 'symbol', site: 'symbol', sitedetails: 'details', sitename: 'name', nap: 'NAP', closure: 'closure', closurelabel: 'closure label', loop: 'loop', guy: 'guy', ground: 'grounding', arm: 'arm', idtext: 'ID', latlong: 'lat / long', bubble: 'closure bubble', guytext: 'guy code', armtext: 'arm name' }; // ((beta 7.22, parts) the parts' names in the notes)
      const nm = (m) => (GRK.has(m.kind) ? String(m.label || m.id) : m.kind === 'cableline' ? `cable ${m.key}` : m.kind === 'cablename' ? `cable name ${m.name || ''}`.trim() : m.kind === 'note' ? `note "${String(m.nt.lines[0] || '').trim().slice(0, 40)}"` : m.kind === 'notephoto' ? `photo note ${m.nt.photo.file}` : m.kind === 'cable' ? `${m.name} label` : m.kind === 'number' ? `No. ${m.seq}` : m.kind === 'details' ? `${m.p.poleId || m.p.id} details` : m.kind === 'span' ? `${m.recs.find(isTxt) ? get(m.recs.find(isTxt), 1, '') : ''} span length` : m.kind === 'road' || m.kind === 'landmark' || m.kind === 'lmname' ? String(m.id.slice(m.id.indexOf(':') + 1)) : `${m.p ? m.p.poleId || m.p.id : m.id} ${NAME[m.kind] || m.kind}`);
      /** (beta 7.12, Drawing edit) how an element is deleted (report.movable[i].del): a field of its pole's record set to off ({ how: 'field', point, field, off,
          also? }: what the record editor changes), the record itself ({ how: 'point' }: a pole, pull-off, cross-over, site, a NAP or closure pin), a note
          of the user's ({ how: 'note' }), else left off the plan only ({ how: 'hide' }: job.hide); a span's cable: none (its span is the record's) */
      const delOf = (E) => {
        const k = E.kind, p = E.p, pid = p ? String(p.id) : null, onP = p && p.el === 'Pole';
        if (k === 'cableline') return null; if (E.nt) return { how: 'note' };
        if (k === 'pole' || k === 'site' || ((k === 'nap' || k === 'closure') && p && !onP)) return { how: 'point', point: pid };
        if (k === 'nap') return { how: 'field', point: pid, field: 'nap', off: false, also: { napId: '', nap2: false, nap2Id: '' } };
        if (k === 'closure') return { how: 'field', point: pid, field: 'closure', off: false, also: { closureId: '' } };
        if (k === 'loopsym') return { how: 'field', point: pid, field: 'mloop', off: false };
        if (k === 'ground') return { how: 'field', point: pid, field: 'ground', off: false };
        if (k === 'guy') { const parts = String(p.guy || '').split(/\s*\+\s*/).filter(Boolean), known = parts.map((x, i) => (GUYS.some((g) => g.re.test(x)) ? i : -1)).filter((i) => i >= 0), n = +(/:(\d+)$/.exec(E.id.slice(4 + pid.length)) || [0, 1])[1], at = known[n - 1];
          return { how: 'field', point: pid, field: 'guy', off: parts.filter((x, i) => i !== at).join(' + ') }; } // (the pole's other guys kept)
        if (k === 'arm') { const ins = E.recs.find((r) => typ(r) === 'INSERT'), bn = ins ? String(get(ins, 2, '')) : '';
          if (/TELCO ARM/i.test(bn)) return { how: 'field', point: pid, field: 'telcoArm', off: false }; if (/riser/i.test(bn)) return { how: 'field', point: pid, field: 'riser', off: false };
          return E.status && E.status.field === 'armText' ? { how: 'field', point: pid, field: 'armText', off: '' } : { how: 'field', point: pid, field: 'armType', off: '' }; }
        if (k === 'messenger') return { how: 'field', point: pid, field: 'att', off: (p.att || []).map(String).filter((x) => x !== String(E.to)) };
        return { how: 'hide' };
      };
      /** (beta 7.12, Drawing edit) where each of an item's lines comes from (report.movable[i].src, aligned with its text): { point, field } when the line is
          exactly a record field's value (a pole's ID, tag, its first line, height, clamp size, a NAP's or closure's ID, a site's name and PLA ID…), with
          line ('{v}m LOOP', 'PROPOSED CLOSURE · {v}', 'FACING {v}'…: how the line is written from the value v) or value ('CC-{v}': how the field is made from
          the line's v, a pole's tag shown without its material) where the line is not the bare value; { span: [a, b], field } for a span's written length
          (lenW, '{v}m') and a cable label that is one of its span's runLbls (i: which); null: not a record field's (lat / long, a number, a street name,
          the plan's own words). The app writes those lines into the record (the KMZ, the BOQ and the rest follow) and keeps job.text for the others. */
      const SRC_F = ['poleId', 'tag', 'napId', 'nap2Id', 'closureId', 'siteName', 'plaId', 'label1', 'height', 'mat', 'clamp', 'armText', 'ownerName', 'hw'];
      const srcOf = (x, L) => {
        const p = x.p || null, pid = p ? String(p.id) : null, sk = x.kind === 'span' && x.key ? x.key : x.kind === 'cable' && Array.isArray(x.span) ? K2(x.span[0], x.span[1]) : null, sr = sk ? spans.find((s0) => K2(s0.ia, s0.ib) === sk) : null;
        return (L || []).map((ln) => {
          const t = String(ln).trim(); let m; if (!t) return null;
          if (p) {
            for (const f of SRC_F) { const v = p[f]; if (v != null && v !== '' && typeof v !== 'object' && String(v).trim() === t) return { point: pid, field: f }; }
            const tg = String(p.tag || p.poleId || ''), pre = tg.length > t.length && tg.toUpperCase().endsWith(t.toUpperCase()) ? tg.slice(0, tg.length - t.length) : ''; if (pre && /^[A-Za-z]+[-_ .]?$/.test(pre)) return { point: pid, field: p.tag ? 'tag' : 'poleId', value: `${pre}{v}` }; // (a pole's tag without its material, as the stack writes it)
            if ((m = /^(\d+(?:\.\d+)?)m LOOP$/.exec(t)) && p.mloopM != null && p.mloopM !== '' && +p.mloopM === +m[1]) return { point: pid, field: 'mloopM', line: '{v}m LOOP' };
            if ((m = /^PROPOSED CLOSURE · (.+)$/.exec(t)) && String(p.closureId || '') === m[1]) return { point: pid, field: 'closureId', line: 'PROPOSED CLOSURE · {v}' };
            if ((m = /^PROPOSE (.+)$/.exec(t)) && p.cloSize && String(p.cloSize) === m[1]) return { point: pid, field: 'cloSize', line: 'PROPOSE {v}' };
            /* (beta 7.20, Drawing) the owner: "Closure Label syncs with the Site Name. it should not be.. allow user to edit the Closure label without other
               dependent Label change": a closure's FACING line is its own (cloFacing), never the site's name it shows (7.19 wrote an edited FACING line into the
               site's record, renaming the site); a line names a field of the item's own point only (the app keeps a line its record has no field for as the plan's) */
            if (/^FACING .+$/.test(t)) return { point: pid, field: 'cloFacing', line: 'FACING {v}' };
          }
          if (sr) { const sp = [String(sr.ia), String(sr.ib)]; if (x.kind === 'span' && /^\d+(?:\.\d+)?m$/.test(t)) return { span: sp, field: 'lenW', line: '{v}m' }; const k = (sr.runLbls || []).findIndex((v) => String(v).trim() === t); if (k >= 0) return { span: sp, field: 'runLbls', i: k }; }
          return null; });
      };
      const cutOf = (m, B) => { if (m.how !== 'by hand' || m.kind === 'photo') return null; const C = m.cells || [[ci(B.cx), cj(B.cy)]]; let cutOn = null; if (C.length > 1) { cutOn = C.filter(([i, j]) => used.has(key(i, j))).map(([i, j]) => cellName(i, j)).sort(); cut.push(nm(m)); } if (C.some(([i, j]) => !used.has(key(i, j)))) off.push(nm(m)); return cutOn; }; // ((beta 7.10, Plan kept) as a photo's photoAt[id].cut; on no sheet: build adds the sheet, see its _offCells)
      const CAN0 = { photo: { move: true, rotate: true, scale: false, text: false, color: false, lead: true }, number: { move: true, rotate: true, scale: false, text: true, color: true, lead: true }, details: { move: true, rotate: true, scale: false, text: true, color: true, lead: true }, cable: { move: true, rotate: true, scale: false, text: true, color: true, lead: true } };
      const out = MV.map((m) => {
        const B = m.box, cutOn = cutOf(m, B);
        const o2 = { id: m.id, kind: m.kind, box: [B.cx, B.cy, B.w, B.h, B.a || 0], anchor: m.anchor ? [m.anchor[0], m.anchor[1]] : [m.p.dp[0], m.p.dp[1]], how: m.how, handles: m.handles };
        if (job.debug) o2.parts = (m.parts || []).map((b) => [b.cx, b.cy, 2 * b.hw, 2 * b.hh, Math.atan2(b.uy, b.ux) * 180 / Math.PI]); // (with debug: the boxes a Standard stack is made of, its lines')
        if (m.p) Object.assign(o2, { point: String(m.p.id), name: String(m.p.poleId || m.p.id) }); else Object.assign(o2, { key: m.key, name: m.name, span: m.span, lead: !!m.lead });
        if (m.kind === 'number' || m.number) o2.seq = m.seq != null ? String(m.seq) : null; if (m.kind === 'details') { o2.number = !!m.number; o2.with = m.with || []; } if (m.block) o2.block = true; if (cutOn) o2.cut = cutOn;
        o2.can = { ...CAN0[m.kind], hl: m.kind !== 'photo' }; if (m.p && m.p.el === 'Pole') o2.pole = String(m.p.id); if (HLH.has(m.id)) o2.hl = HLH.get(m.id); // ((beta 7.30, text highlight) its fill: { c, h }
        if (job.prevEd && o2.can.hl && !m.hidden) { const tb = textBoxOf(m.handles.map((h) => recOfH.get(h)).filter(Boolean), (m.box && m.box.a) || 0); if (tb) o2.ed = { ...(o2.ed || {}), tb: [tb.B.cx, tb.B.cy, tb.B.w, tb.B.h, (m.box && m.box.a) || 0, tb.mg] }; } // ((beta 7.30) the box of its texts
        if (m.kind === 'cable' && m.spanPts) { o2.spanPts = m.spanPts.map((q) => [q[0], q[1]]); if (m.tip) o2.tip = [m.tip[0], m.tip[1]]; }
        if (job.prevEd && m.ed) o2.ed = { ...m.ed, ...(o2.ed && o2.ed.tb ? { tb: o2.ed.tb } : {}) }; // ((beta 7.21, fast edits) the preview only) ((beta 7.30) the box of its texts kept)
        if (job.prevEd) { const L = m.handles.filter((h) => { const r = recOfH.get(h); return r && ld7(r); }); if (L.length) o2.leads = L; } // ((beta 7.22, automatic) the preview only: its open lines and arrowheads to what it names (ld7), which a size or turn keeps at their far end, as styles and pins do)
        if (o2.can.text) { const rs = m.handles.map((h) => recOfH.get(h)).filter(Boolean); o2.text = (!m.hidden && m.text0) || linesOf(rs).map((x) => x.s); o2.src = srcOf(m, o2.text); o2.fmt = m.fmt0 || fmtNow(rs, FMTS.get(m.id)); } if (m.empty) o2.empty = true; // ((beta 7.14, Text format) its lines as written before they were wrapped; its format as drawn) // ((beta 7.12, Drawing edit) its lines as they read, what the editor shows, and where each comes from; empty: nothing of it drawn)
        o2.del = { how: 'hide' }; if (m.hidden) o2.hidden = true; // ((beta 7.12) deleted: left off the plan only (job.hide))
        return o2;
      });
      const kidsOf = new Map(), outE = []; for (const x of [...out, ...EL]) { const pid = x.pole; if (pid) (kidsOf.get(pid) || kidsOf.set(pid, []).get(pid)).push(x.id); }
      for (const E of EL) {
        const B = E.box, cutOn = cutOf(E, B), k = E.kind, p = E.p;
        const o2 = { id: E.id, kind: k, box: [B.cx, B.cy, B.w, B.h, B.a || 0], anchor: E.anchor, how: E.how, handles: E.recs.map((r) => r[1][1]) };
        if (E.par) { o2.par = E.par; o2.kit = E.kit; if (ownAt(E)) o2.placed = true; const w0 = PART.get(E.id).was; if (w0 && w0 !== E.par) o2.was = w0; } // ((beta 7.22, parts) the element it is a part of: it goes where that one is moved while it has no place of its own (placed: it has one, its pin's at); kit: the kind it was a text of (sized as that kind); was: the item it was in until 7.21, when not that one)
        if (p) Object.assign(o2, { point: String(p.id), name: String(p.poleId || p.id) }); else o2.name = nm(E);
        if (E.pole) o2.pole = E.pole; if (k === 'span') o2.span = E.key.split('|');
        if (job.prevEd) { // ((beta 7.21, fast edits) the preview only: what the Drawing needs to draw it moved exactly as the plan will (its lines to what it names, kept at their far end; a span's or loop's thin line; a closure's arrow; a note's line), DT's rules)
          const L = E.recs.filter((r) => LEAD.has(r)).map((r) => r[1][1]); if (L.length) o2.leads = L;
          const tx0 = E.recs.find(isTxt), th0 = tx0 ? num(tx0, 40, 1) : 1;
          if (k === 'span' && E.sp) { const g = geoOf(E.sp[0], E.sp[1]); o2.ed = { thin: [g.a.slice(), g.b.slice()], gap: Math.max(2.5, 2 * th0), lk: 'span' }; }
          else if (k === 'loop' && E.at) o2.ed = { thin: E.at.slice(), gap: Math.max(3, 2 * th0), lk: 'loop' };
          else if (k === 'closurelabel' && E.bub) o2.ed = { bub: { at: E.bub.at.slice(), rb: E.bub.rb, v: E.bub.v.slice() } };
          else if (k === 'closurelabel' && E.at) o2.ed = { clo: { at: E.at.slice(), R: E.R || 0, th: E.th || IDS.h } };
          else if (k === 'riserlbl' && E.tip) o2.ed = { rdl: { tip: E.tip.slice(), k1: E.rdS || 1 } };
          else if (E.nt && E.nt.lead) o2.ed = { lead: E.nt.lead.slice(), lk: 'note' };
          if (ATTK.has(k)) { const ins = (k === 'guy' || k === 'ground') && E.recs.find((r) => typ(r) === 'INSERT'); o2.ed = { ...(o2.ed || {}), about: E.about.slice(), rp: (p && p.rp) || 0, da: ins ? num(ins, 50, 0) : E.a }; } // ((beta 7.22, automatic) and where it is sized from: its pole's edge that way)
          if (k === 'loopsym') { const q = onOf(E); if (q) o2.ed = { ...(o2.ed || {}), on: [q[0], q[1]] }; } // ((beta 7.22, automatic) a loop's symbol is sized from where it sits on its cable)
        }
        if (E.path) { o2.path = E.path.P.map((q) => [q[0], q[1]]); o2.along = E.along; } // ((beta 7.12, Drawing edit) a closure's or a loop's cable through its pole as drawn, and its place on it)
        if (k === 'cableline') { o2.span = E.key.split('|'); o2.path = E.line.map((q) => [q[0], q[1]]); o2.lines = E.lines.filter((r) => o.model.includes(r)).map((r) => r[1][1]); } // ((beta 7.12) a span's cable: its line as drawn; lines: the plan's lines that draw it with its run's other spans)
        o2.can = { move: !ATTK.has(k), rotate: k !== 'bubble', ...(ATTK.has(k) ? { about: E.about.slice() } : {}), scale: SCALEK.has(k) || k === 'bubble', /* (a bubble callout: its circle and pointer, (beta 7.22, parts) its own item: clobub) */ text: !!E.hadText, color: true, ...(k === 'closurelabel' ? { callout: true } : {}), ...(k === 'span' || k === 'loop' || k === 'closurelabel' ? { lead: true } : {}), ...(E.status ? { status: E.status } : {}) }; // ((beta 7.12) text: it had texts as the plan wrote it, so that those left off can come back)
        if (E.nt) o2.can = { move: true, rotate: true, scale: true, text: k === 'note', color: k === 'note', delete: true, ...(E.lead ? { lead: true } : {}) }; // ((beta 7.12, Drawing edit) a note of the user's: moved, turned, sized, edited, coloured, deleted by changing the note itself (or pins and styles))
        if (o2.can.text) o2.can.hl = true; if (HLH.has(E.id)) o2.hl = HLH.get(E.id); // ((beta 7.30, text highlight) any item with text: a fill behind it ({ c, h }: its colour, its handle)
        if (job.prevEd && o2.can.hl && !E.hidden) { const tb = textBoxOf(E.recs, E.a || 0); if (tb) o2.ed = { ...(o2.ed || {}), tb: [tb.B.cx, tb.B.cy, tb.B.w, tb.B.h, E.a || 0, tb.mg] }; } // ((beta 7.30) the box of its texts: a fill put behind them at once (dxfpdf.js planEdit)
        if (k === 'cableline' || k === 'messenger') o2.can = { move: false, rotate: false, scale: false, text: false, color: true, lw: true }; // ((beta 7.12) a line: its colour and weight only)
        if (REFG.has(k)) { /* ((beta 7.26, grid and reference items) a reference pin: sized, coloured (an icon's picture: sized only), hidden; a line or an area: its colour and
            weight (lw: Width on the Drawing), hidden; none moved or turned (they are where the reference puts them). paths: a line's or an area's parts as drawn (the
            Drawing takes it near them); on: a pin's place (sized from there) */
          o2.can = k === 'refpin' ? { move: false, rotate: false, scale: true, text: false, color: !E.icon } : { move: false, rotate: false, scale: false, text: false, color: true, lw: true };
          if (k !== 'refpin') o2.paths = E.recs.filter((r) => typ(r) === 'LWPOLYLINE').map((r) => { const X = r.filter((q) => q[0] === 10), Y = r.filter((q) => q[0] === 20); return X.map((q, j) => [+(+q[1]).toFixed(3), +(+Y[j][1]).toFixed(3)]); });
          else if (job.prevEd && E.at) o2.ed = { ...(o2.ed || {}), on: [E.at[0], E.at[1]] };
          o2.closed = k === 'refarea'; }
        if (k === 'towerarrow') { /* ((beta 7.25, tower arrow) a tower's arrow (or its line): its tail, tip and bend dragged (arrow), its colour, its width (an arrow: scale) or weight (a line: lw);
            arrow: { pt (its point), from (its tail), to (its tip: an arrow's head ends 1.1 m short of it), bend (arwC), line, set (what the user placed: from, to, bend), auto (as the plan
            draws it: from, to, bend), path (its curve, for the Drawing to pick it) }, the places in model metres; a line as drawn (its tail turned or sized with its tower) */
          const R = E.arw, an = [E.p.E, E.p.N], ln = R.line ? E.recs.find((r) => typ(r) === 'LWPOLYLINE') : null, LP = ln ? ln.filter((q) => q[0] === 10).map((q, j) => [+q[1], +ln.filter((u) => u[0] === 20)[j][1]]) : null, r3 = (q) => [+q[0].toFixed(3), +q[1].toFixed(3)];
          const A = LP && LP.length > 1 ? LP[LP.length - 1] : R.A, aA = LP && LP.length > 1 && !R.set.from ? A : R.auto.A;
          o2.can = { move: false, rotate: false, scale: !R.line, text: false, color: true, lw: !!R.line, arrow: true };
          const sO = stOf(E.id, k); o2.arrow = { pt: r3(an), from: r3(A), to: r3(R.B), bend: R.line ? 0 : +R.bend.toFixed(4), line: !!R.line, set: { ...R.set }, own: !!(sO && sO.color), /* (own: a colour of its own; else its tower's) */ auto: { from: r3(aA), to: r3(R.auto.B), bend: R.line ? 0 : +R.auto.bend.toFixed(4) }, path: R.line ? (LP || R.L).map(r3) : arwPts(R.A, R.B, R.C).filter((q, j) => j % 4 === 0).map(r3) };
          if (job.prevEd) o2.ed = { arw: R.line ? { line: true, pt: an, A, B: R.B.slice(), L: (LP || R.L).map((q) => q.slice()), autoA: aA, A0: R.auto.A.slice() } : { line: false, pt: an, A: R.A.slice(), B: R.B.slice(), C: R.C.slice(), bend: R.bend, K: R.K, ws: R.ws, auto: { A: R.auto.A.slice(), B: R.auto.B.slice(), C: R.auto.C.slice(), bend: R.auto.bend } } }; } // (the Drawing draws it again as the plan does: dxfpdf.js planEdit)
        if (o2.can.text) { o2.text = (!E.hidden && E.text0) || linesOf(E.recs).map((x) => x.s); o2.src = k === 'riserlbl' ? o2.text.map(() => null) : srcOf(E, o2.text); o2.fmt = E.fmt0 || fmtNow(E.recs, FMTS.get(E.id)); } if (E.empty) o2.empty = true; // ((beta 7.20, riser detail) a riser detail's label is the plan's own words: written into no record)
        { const d0 = delOf(E); if (d0) o2.del = d0; } if (E.hidden) o2.hidden = true; // ((beta 7.12, Drawing edit) how the app deletes it; left off by job.hide)
        const w0 = k === 'pole' && p ? (kidsOf.get(String(p.id)) || []).filter((id) => id !== E.id) : k === 'site' && p ? [`sitelbl:${p.id}`, `sitename:${p.id}`].filter((id) => EL.some((x) => x.id === id)) : null;
        const w = [...new Set([...(w0 || []), ...(KIDS.get(E.id) || []).filter((x) => x.kind !== 'towerarrow').map((x) => x.id)])]; if (w.length) o2.with = w; /* ((beta 7.25, tower arrow) not its arrow: drawn again from where the tower goes) */ // ((beta 7.22, parts) and its parts (a bubble's circle: its lines): carried with it where they have no place of their own)
        if (cutOn) o2.cut = cutOn;
        outE.push(o2);
      }
      rep.movable = [...outE, ...out]; // (the other elements first: a pole before its number, details and photo, which it carries (with) and which may have pins of their own)
      // ((beta 7.19, riser detail) each riser detail on the plan, last: moved (job.pins[riser:<pointId>].at, its middle from its pole as drawn) and sized (job.style scale);
      // its white mask, frame, drawing and line to its pole (handles); its riser's choices on its pole's record (Own sheet, On the plan, None) as the pole's)
      // ((beta 7.20, riser detail) its labels items of their own (not in its handles), carried with it (with)
      for (const m of RDMV) rep.movable.push({ id: m.id, kind: 'riserdet', box: m.box, anchor: [m.p.dp[0], m.p.dp[1]], how: m.how, handles: m.recs.filter((r) => o.model.includes(r) && !m.lbR.has(r)).map((r) => r[1][1]), ...(m.lbIds.length ? { with: m.lbIds.filter((id) => rep.movable.some((x) => x.id === id)) } : {}), point: String(m.p.id), name: String(m.p.poleId || m.p.id), riser: String(m.p.id), scale: +m.fz.toFixed(3), can: { move: true, rotate: false, scale: true, text: false, color: false } });
      /* (beta 7.12, Drawing edit) the notes drawn last (over the plan's own items, the lines the end of the build added too), then the draw order the user set:
         job.order [{ id, op: 'front' | 'forward' | 'backward' | 'back' }], in its order (the owner: "allow order on the selected item, say, sent to back,
         backward, sent to front or forward"). An item's entities moved in the model space, whose order IS the draw order (AutoCAD, the PDF and the Drawing
         draw them in it): front last (over everything), back first (under everything), forward just over the next item drawn after it whose box overlaps
         its box, backward just under the one before it (none: as it was); an INSERT with its attributes and end. With a SORTENTSTABLE of the model space
         (AutoCAD draws by it): the plan's entities given sort handles in that order. report.movable[i].z: its place in the draw order now (0: drawn first;
         null: nothing of it drawn). */
      {
        const NR = new Set(EL.filter((E) => E.nt).flatMap((E) => E.recs)); if (NR.size) o.model = [...o.model.filter((r) => !NR.has(r)), ...o.model.filter((r) => NR.has(r))];
        const RH = new Map(o.model.map((r) => [r[1][1], r])), recsOf = (x) => x.handles.map((h) => RH.get(h)).filter(Boolean), sub = (r) => typ(r) === 'ATTRIB' || typ(r) === 'SEQEND';
        const OPS = Array.isArray(job.order) ? job.order.filter((x) => x && typeof x === 'object' && x.id != null && ['front', 'forward', 'backward', 'back'].includes(x.op)) : [];
        let moved = false;
        for (const op of OPS) {
          const it = rep.movable.find((x) => x.id === String(op.id)); if (!it) continue;
          const ix = new Map(o.model.map((r, i) => [r, i])), mvS = new Set();
          for (const r of recsOf(it)) { if (sub(r) || !ix.has(r)) continue; mvS.add(r); if (typ(r) === 'INSERT') for (let i = ix.get(r) + 1; i < o.model.length && sub(o.model[i]); i++) mvS.add(o.model[i]); } // (an INSERT with its attributes and end; an attribute of another's INSERT stays with it)
          if (!mvS.size) continue;
          const first = (x) => { let a = Infinity; for (const r of recsOf(x)) { const i = ix.get(r); if (i != null && i < a) a = i; } return a; }, me = first(it), rest = o.model.filter((r) => !mvS.has(r)), mv = o.model.filter((r) => mvS.has(r));
          let k = null;
          if (op.op === 'front') k = rest.length; else if (op.op === 'back') k = 0;
          else {
            const ix2 = new Map(rest.map((r, i) => [r, i])), C = rep.movable.filter((x) => x !== it && boxesHit(x.box, it.box) && recsOf(x).some((r) => ix2.has(r))).map((x) => ({ x, f: first(x) })).filter((q) => Number.isFinite(q.f));
            if (op.op === 'forward') { const nx = C.filter((q) => q.f > me).sort((a, b) => a.f - b.f)[0]; if (!nx) continue; k = -1; for (const r of recsOf(nx.x)) if (ix2.has(r)) k = Math.max(k, ix2.get(r)); k++; while (k < rest.length && sub(rest[k])) k++; } // (just over it: after its last entity)
            else { const pv = C.filter((q) => q.f < me).sort((a, b) => b.f - a.f)[0]; if (!pv) continue; k = Infinity; for (const r of recsOf(pv.x)) if (ix2.has(r)) k = Math.min(k, ix2.get(r)); while (k > 0 && sub(rest[k])) k--; } // (just under it: before its first one)
          }
          const nm2 = [...rest.slice(0, k), ...mv, ...rest.slice(k)]; if (nm2.some((r, i) => r !== o.model[i])) { o.model = nm2; moved = true; }
        }
        if (moved) { // (AutoCAD draws by a model space's SORTENTSTABLE where the template has one: the plan's entities' sort handles in their order now)
          const br = d.byHandle.get(S.modelH), xi = br ? br.findIndex((q, i) => i > 0 && q[0] === 102 && q[1] === '{ACAD_XDICTIONARY') : -1, dict = xi > 0 && br[xi + 1] ? d.byHandle.get(br[xi + 1][1]) : null;
          const sk = dict ? dict.findIndex((q, i) => i > 0 && q[0] === 3 && q[1] === 'ACAD_SORTENTS') : -1, st = sk > 0 && dict[sk + 1] ? d.byHandle.get(dict[sk + 1][1]) : null;
          if (st && typ(st) === 'SORTENTSTABLE') {
            const top = o.model.filter((r) => !sub(r)), hs = top.map((r) => r[1][1]), srt = hs.slice().sort((a, b) => parseInt(a, 16) - parseInt(b, 16)), mine = new Set(hs);
            for (let i = st.length - 2; i > 0; i--) if (st[i][0] === 331 && mine.has(st[i][1]) && st[i + 1][0] === 5) st.splice(i, 2);
            top.forEach((r, i) => { if (srt[i] !== hs[i]) st.push([331, hs[i]], [5, srt[i]]); });
            rep.sortents = true;
          }
        }
        const ix = new Map(o.model.map((r, i) => [r, i])), Z = rep.movable.map((x, i) => { let a = Infinity; for (const r of recsOf(x)) { const j = ix.get(r); if (j != null && j < a) a = j; } return [a, i]; }).filter((q) => Number.isFinite(q[0])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        for (const x of rep.movable) x.z = null; Z.forEach(([, i], z) => { rep.movable[i].z = z; });
      }
      const nts = []; if (cut.length) nts.push(`Labels, numbers or pole details placed by hand across a sheet's edge (each sheet shows only its part; move them on the Drawing): ${cut.join(', ')}`);
      if (off.length) nts.push(`Labels, numbers or pole details placed by hand partly off the plan's sheets (on no GEO sheet; move them on the Drawing): ${off.join(', ')}`);
      if (nts.length) rep.notes.splice(notesAt, 0, ...nts);
      for (const E of EL) if (E.kind === 'span' && E.how === 'by hand') spanLblAt.set(E.key, [E.box.cx, E.box.cy]); // (a span's length placed by hand: its BOQ on the sheet it is now on)
    }
    const ents = d.sec('ENTITIES').recs; ents.push(...o.model);
    d.index();
    // v2.34: the vendor's company in the title block (PAGING, on every sheet): its logo when the app has one, else its name centred
    // in the box
    const pg = S.blocks.get('PAGING'), cnm = pg && pg.ents.find((r) => (typ(r) === 'MTEXT' || typ(r) === 'TEXT') && textOf(r).includes('@@COMPANY_NAME@@'));
    if (cnm) {
      const hh = +get(cnm, 40) || 3, box = cellOf(pg.ents, +get(cnm, 10) + 1, +get(cnm, 20) - hh / 2);
      if (box) {
        const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, bw = box.x1 - box.x0, bh = box.y1 - box.y0, lg = job.logo, bo = lg && lg.file && blockOut(d, S, 'PAGING');
        if (bo && lg.px > 0 && lg.py > 0) {
          const m = 0.1 * Math.min(bw, bh), sc = Math.min((bw - 2 * m) / lg.px, (bh - 2 * m) / lg.py), w = lg.px * sc, h = lg.py * sc;
          getImgs().image(bo, '0', lg.file, lg.px, lg.py, cx - w / 2, cy - h / 2, w, h); setText(cnm, ''); rep.logo = true;
        } else if (typ(cnm) === 'MTEXT') { setFirst(cnm, 71, I(5)); setFirst(cnm, 10, F(cx)); setFirst(cnm, 20, F(cy)); setFirst(cnm, 41, F(bw - 4)); }
      }
    }
    // v2.34: the title sheet names the vendor at the top right (opposite the client's logo): its logo there too, when the app has one
    const tl0 = job.logo && job.logo.file && S.layouts.find((L) => L.name === 'TITLE'), tbn = tl0 && get(S.br.get(tl0.brh), 2);
    if (tbn && tbn !== '*Paper_Space' && job.logo.px > 0 && job.logo.py > 0) {
      const tnm = (S.blocks.get(tbn) || { ents: [] }).ents.find((r) => (typ(r) === 'MTEXT' || typ(r) === 'TEXT') && textOf(r).includes('@@COMPANY_NAME@@')), bo = tnm && blockOut(d, S, tbn);
      if (bo) {
        const lg = job.logo, th = +get(tnm, 40) || 100, att = typ(tnm) === 'MTEXT' ? (+get(tnm, 71) || 1) : 1, cw = (typ(tnm) === 'MTEXT' && +get(tnm, 41)) || 20 * th;
        const col = (att - 1) % 3, row = Math.floor((att - 1) / 3), x0 = +get(tnm, 10), y0 = +get(tnm, 20);
        const cx = typ(tnm) === 'MTEXT' ? x0 + (1 - col) * cw / 2 : x0 + cw / 2, cy = typ(tnm) === 'MTEXT' ? y0 + (row - 1) * th / 2 : y0 + th / 2;
        const sc = Math.min(cw / lg.px, 5 * th / lg.py), w = lg.px * sc, h = lg.py * sc;
        getImgs().image(bo, '0', lg.file, lg.px, lg.py, cx - w / 2, cy - h / 2, w, h); setText(tnm, ''); rep.logoTitle = true;
      }
    }
    if (imgs) imgs.finish(); // the pictures' objects, once every picture is in (the photos, the vicinity map, the logo)
    /* 5. the fields (v2.34: a value may differ by place: { TITLE: …, PAGING: … (the title block of every sheet), '*': … }) */
    const V = job.values || {}, sheetNames = S.layouts.map((L) => L.name);
    const paging = S.brByName.get('PAGING');
    const idx = (nm, di, dj) => { const k = geoNames(N).indexOf(nm); if (k < 0) return '';
      const c = geoCells[k], kk = key(c.i + di, c.j + dj); return sheetOf.has(kk) ? cellName(c.i + di, c.j + dj) : ''; };
    /* (beta 7.15, Template look) with a client template's sheet (look.sheet: its paper's mm per unit), a sheet's scale from its own map viewport: 1 : its view's
       height in metres over its height on paper (GEO: 1:1,100, Tidy's finer grid 1:1,100 / n; the key map's and the vicinity map's to the hundred), not the
       company template's 400 units; none (another sheet, no viewport): as before */
    const lookScale = (sh) => { if (!LOOK || !LOOK.sheet) return null; const L = S.layouts.find((x) => x.name === sh), vp = L ? bigVp(L) : null, ph = vp ? num(vp, 41, 0) : 0, mh = vp ? num(vp, 45, 0) : 0; if (!(ph > 0 && mh > 0)) return null;
      const geo = geoNames(N).includes(sh); if (!geo && !kmNames.includes(sh) && !vicNames.includes(sh)) return null; const den = mh / (ph * LOOK.sheet.mm / 1000);
      return `1 : ${(geo ? Math.round(den) : Math.round(den / 100) * 100).toLocaleString('en-US')} METERS`; };
    const auto = {
      SHEET_NO: (sh) => { const k = geoNames(N).indexOf(sh), kd = detNames.indexOf(sh); return k >= 0 ? `${k + 1} OF ${N}` : kd >= 0 ? `${kd + 1} OF ${detNames.length}` : '1 OF 1'; }, // ((stage 11, riser detail) a detail sheet: within its kind, as the GEO sheets)
      DATE: () => dateText(job.date || new Date()),
      SCALE: (sh) => (detNames.includes(sh) ? 'NOT TO SCALE' : null) || lookScale(sh) || (geoNames(N).includes(sh) ? `1 : ${(NU > 1 ? Math.round(viewH / 400 * 1000) : viewH / 400 * 1000).toLocaleString('en-US')} METERS` : kmNames.includes(sh) ? `1 : ${(Math.round(kmH[kmNames.indexOf(sh)] / 400 * 1000 / 100) * 100).toLocaleString('en-US')} METERS` : vicNames.includes(sh) ? `1 : ${(Math.round(vics[vicNames.indexOf(sh)].area[2] / 400 * 1000 / 100) * 100).toLocaleString('en-US')} METERS` : ''),
      IDX_TL: (sh) => idx(sh, -1, 1), IDX_T: (sh) => idx(sh, 0, 1), IDX_TR: (sh) => idx(sh, 1, 1), IDX_L: (sh) => idx(sh, -1, 0), IDX_C: (sh) => idx(sh, 0, 0), IDX_R: (sh) => idx(sh, 1, 0), IDX_BL: (sh) => idx(sh, -1, -1), IDX_B: (sh) => idx(sh, 0, -1), IDX_BR: (sh) => idx(sh, 1, -1),
      TOC_GEO: () => String(N), TOC_LEGEND: () => String(sheetNames.filter((n) => /^LEGENDS?( \(\d+\))?$/.test(n)).length), TOC_TOTAL: () => String(sheetNames.filter((n) => n !== 'Model').length),
    };
    const blanks = new Set(), filled = new Set(), rowCells = [], idxTexts = new Set(), filledM = new Set(), locTexts = new Set(), sigTexts = new Set();
    const rowToks = new Map(); // ((beta 7.11, ROW table) each ROW_* field of the model space's ROW table: its MTEXT and its text as the template has it)
    const fill = (r, sheet, inBlockText) => {
      const t = typ(r); if (t !== 'TEXT' && t !== 'MTEXT') return;
      const txt = (t === 'MTEXT' ? all(r, 3).join('') : '') + (get(r, 1) || ''); if (txt.indexOf('@@') < 0) return;
      const ctx = sheet || (inBlockText ? 'PAGING' : 'MODEL');
      const val = (k) => { const v = V[k]; return v && typeof v === 'object' && !Array.isArray(v) ? (v[ctx] != null ? v[ctx] : v['*']) : v; };
      const none = (v) => v == null || v === '' || (Array.isArray(v) && !v.filter((x) => x != null && String(x) !== '').length);
      // v2.42.12: on the title sheet, the line of the location (given for the title blocks only) is left out when it is blank there:
      // the site's name moves one line up (an empty line sat between the project type and it)
      const src0 = t === 'MTEXT' && sheet === 'TITLE' ? txt.replace(/@@LOCATION@@\\P/g, (m) => (none(val('LOCATION')) ? '' : m)) : txt;
      if (t === 'MTEXT' && ctx === 'PAGING' && src0.includes('@@LOCATION@@')) locTexts.add(r); // v2.42.12: fitted to its box below
      if (t === 'MTEXT' && ctx === 'MODEL') for (const m of src0.match(/@@ROW_(?:BARANGAY|MUNICIPALITY)_\d@@/g) || []) { const k = m.slice(2, -2); (rowToks.get(k) || rowToks.set(k, []).get(k)).push({ r, src: src0 }); } // (beta 7.11, ROW table)
      if (t === 'MTEXT' && /@@SIG_\w+@@/.test(src0)) sigTexts.add(r); // v2.42.12: a name fitted to its cell below
      // v2.34: a value given as lines (an array) is written one per line, without the template's brackets round the field
      const nt = src0.replace(/\((@@(\w+)@@)\)/g, (m, tok, k) => (Array.isArray(val(k)) && t === 'MTEXT' ? tok : m)).replace(/@@(\w+)@@/g, (m, k) => {
        const plain = !(V[k] && typeof V[k] === 'object'); let v = val(k);
        if (Array.isArray(v)) v = v.filter((x) => x != null && String(x) !== '').map(String);
        if ((v == null || v === '' || (Array.isArray(v) && !v.length)) && auto[k]) v = auto[k](sheet);
        if (v == null) v = '';
        if (Array.isArray(v) ? v.length : v !== '') filled.add(k); else blanks.add(k);
        if (t === 'TEXT' && /^IDX_/.test(k)) idxTexts.add(r); // v2.42.9: fitted to its cell below
        if (Array.isArray(v)) return t === 'MTEXT' ? v.map(mtextEsc).join('\\P') : v.join(' / ');
        v = String(v);
        if (t === 'MTEXT' && /^ROW_(BARANGAY|MUNICIPALITY)_\d$/.test(k) && v) rowCells.push([r, v]); // v2.35: fitted to its cell below
        if (t === 'MTEXT') { v = mtextEsc(v); if (plain && k === 'LOCATION' && inBlockText && v.includes('_')) { const q = v.lastIndexOf('_'); v = `${v.slice(0, q + 1)}\\P${v.slice(q + 1)}`; } }
        return v;
      });
      if (t === 'MTEXT') filledM.add(r);
      if (t === 'MTEXT') { // the text is the 3 chunks then the 1: replaced in place
        const first = r.findIndex((p, i) => i > 0 && (p[0] === 3 || p[0] === 1)), one = r.findIndex((p, i) => i > 0 && p[0] === 1);
        const chunks = []; for (let i = 0; i < nt.length; i += 250) chunks.push(nt.slice(i, i + 250)); if (!chunks.length) chunks.push('');
        r.splice(first, one - first + 1, ...chunks.slice(0, -1).map((c) => [3, c]), [1, chunks[chunks.length - 1]]);
      } else setFirst(r, 1, nt);
    };
    // v2.42.9: the Exported by line (put by the seed tool at 6478, -6209.5 on each sheet) starts after the sheet's CONFIDENTIAL line,
    // which AutoCAD draws wider than the seed tool reckoned (ROMANS): the two overlapped
    for (const L of S.layouts) { if (L.name === 'Model') continue; for (const r of layoutEnts(d, S, L)) if (typ(r) === 'MTEXT' && textOf(r).includes('@@EXPORTED_BY@@') && Math.abs(num(r, 10, 0) - 6478) < 0.5 && Math.abs(num(r, 20, 0) + 6209.5) < 0.5) setFirst(r, 10, F(6508)); }
    for (const L of S.layouts) { if (L.name === 'Model') continue; for (const r of layoutEnts(d, S, L)) fill(r, L.name, L.name === 'TITLE'); }
    if (paging) for (const r of S.blocks.get('PAGING').ents) fill(r, null, true);
    { // 2.44.8: the role under the third signature line of the title block reads PROJECT MANAGER (the template says Head-Cable Engineering), on every sheet
      const roleFix = (r) => { const t = typ(r); if ((t === 'TEXT' || t === 'MTEXT') && /^\s*head\s*[-\u2013]?\s*cable\s+engineering\s*$/i.test(textOf(r))) setText(r, /[a-z]/.test(textOf(r)) ? 'Project Manager' : 'PROJECT MANAGER'); };
      if (paging) for (const r of S.blocks.get('PAGING').ents) roleFix(r);
      for (const L of S.layouts) { if (L.name !== 'Model') for (const r of layoutEnts(d, S, L)) roleFix(r); }
    }
    // v2.34: the plan's title on the title sheet: the template's AFI PLAN, or AS-BUILT PLAN for an As-Built
    if (job.planTitle) { const tl = S.layouts.find((L) => L.name === 'TITLE'); if (tl) for (const r of layoutEnts(d, S, tl)) { const t = typ(r); if ((t === 'MTEXT' || t === 'TEXT') && textOf(r).includes('AFI PLAN')) setText(r, textOf(r).replace(/AFI PLAN/g, t === 'MTEXT' ? mtextEsc(job.planTitle) : job.planTitle)); } }
    for (const r of d.sec('ENTITIES').recs) { const ow = owner(r); if (ow === S.modelH && String(get(r, 67, '0')).trim() !== '1') fill(r, null, false); }
    // v2.42.9: a field's text box (MTEXT width 41) at least as wide as its one line of text: the template's box fits its sample
    // text (DATE: "1 OF 25"), so AutoCAD broke a longer value ("NOVEMBER 4, 2026") over two lines. (The ROW cells: below.)
    { const inRow = new Set(rowCells.map(([r]) => r)), wOf = (str, h) => h * [...str].reduce((a, ch) => a + (/[A-Z]/.test(ch) ? 0.98 : /[0-9]/.test(ch) ? 0.78 : /[a-z]/.test(ch) ? 0.72 : ch === ' ' ? 0.39 : 0.45), 0);
      for (const r of filledM) {
        if (inRow.has(r)) continue; const L = mtextLines(textOf(r)).filter((x) => x.trim()); if (L.length !== 1) continue;
        const k = mtextIdx(r, 41), w = k >= 0 ? parseFloat(r[k][1]) : 0, h = num(r, 40, 0), need = wOf(L[0].trim(), h) * 1.1;
        if (k >= 0 && w > 0 && w < 15 * h && need > w) r[k][1] = F(need); // v2.42.10: a small cell's box only (the cover's cable list wraps in its wide box)
      } }
    // v2.42.9: a sheet's index keys (the 3 x 3 cells of the title block) fitted to their cell: a key such as Q-12 written at the
    // template's height ran into the next cell
    if (idxTexts.size) {
      const byOwner = new Map(); for (const r of idxTexts) { const ow = owner(r) || ''; (byOwner.get(ow) || byOwner.set(ow, []).get(ow)).push(r); }
      const em = (str) => [...String(str)].reduce((a, ch) => a + (/[MW]/.test(ch) ? 0.85 : /[A-Z]/.test(ch) ? 0.72 : /[0-9]/.test(ch) ? 0.56 : ch === '-' ? 0.34 : 0.5), 0);
      for (const R2 of byOwner.values()) {
        const xs = [...new Set(R2.map((r) => Math.round(num(r, 10, 0) * 100) / 100))].sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => x - xs[i]).filter((g) => g > 1);
        const pitch = gaps.length ? Math.min(...gaps) : 12.2;
        for (const r of R2) { const w = em(get(r, 1, '')), h = num(r, 40, 0); if (w > 0 && h > 0) { const fit = pitch * 0.9 * 0.716 / w; if (fit < h) setFirst(r, 40, F(fit)); } }
      }
    }
    // v2.42.12: the site's details in the title block (SITENAME_PLAID, then the serial number) fitted to their box: a long name ran
    // past the sheet's frame. Smaller first (to 60 %), then broken after its last "_" and fitted again. The names of the title
    // block's signatures (Design Engineer…) likewise fitted to their cell.
    { const EM = (ch, b) => (/[MW]/.test(ch) ? (ch === 'M' ? 0.833 : 0.944) : /[IJ]/.test(ch) ? (ch === 'I' ? 0.278 : 0.556) : /[EFLTZ]/.test(ch) ? 0.611 : /[GOQ]/.test(ch) ? 0.778 : /[PS]/.test(ch) ? 0.667 : /[A-Z]/.test(ch) ? 0.722
        : /[0-9_]/.test(ch) ? 0.556 : /[ijl]/.test(ch) ? 0.278 : /[ft]/.test(ch) ? 0.333 : /[mw]/.test(ch) ? (ch === 'm' ? 0.889 : 0.778) : /[a-z]/.test(ch) ? (b ? 0.611 : 0.556) : /[ .,]/.test(ch) ? 0.278 : 0.333) * (b && /[A-Z]/.test(ch) ? 1 : b ? 1.02 : 0.93);
      const wOfL = (str, h, b) => [...String(str)].reduce((a, ch) => a + EM(ch, b), 0) * h / 0.716; // (h: the capitals' height)
      for (const r of locTexts) {
        const h = num(r, 40, 0), k = mtextIdx(r, 41), w = k >= 0 ? parseFloat(r[k][1]) || 0 : 0; if (!(h > 0 && w > 0)) continue;
        // the room: the text is centred on its box (41), so twice the distance from the box's middle to the nearer side of its cell
        const att = parseInt(get(r, 71, '1'), 10) || 1, ci = (att - 1) % 3, cx = num(r, 10, 0) + (ci === 0 ? w / 2 : ci === 2 ? -w / 2 : 0), cy = num(r, 20, 0) - (att <= 3 ? h * 0.6 : att >= 7 ? -h * 0.6 : 0);
        const pgE = S.blocks.get('PAGING'), cb = pgE && owner(r) === get(S.brByName.get('PAGING') || [], 5) ? cellOf(pgE.ents, cx, cy) : null;
        const avail = (cb && cb.x1 - cb.x0 < w * 1.5 ? Math.min(w, 2 * Math.min(cx - cb.x0, cb.x1 - cx)) : w) * 0.96, bold = /\\f[^;|]*\|b1/i.test(textOf(r)), need = () => Math.max(0, ...mtextLines(textOf(r)).map((x) => wOfL(x.trim(), h, bold)));
        let n = need();
        if (n > avail / 0.6) { // too long even at 60 %: broken after its last "_" (the name, then the PLA ID)
          const L0 = mtextLines(textOf(r)).map((x) => x.trim()).filter(Boolean), long = L0.reduce((a, b) => (wOfL(b, h, bold) > wOfL(a, h, bold) ? b : a), ''), q = long.lastIndexOf('_');
          if (q > 0 && q < long.length - 1) { const raw = textOf(r), i = raw.indexOf(long); if (i >= 0) { setText(r, raw.slice(0, i + q + 1) + '\\P' + raw.slice(i + q + 1)); n = need(); } }
        }
        if (n > avail) setFirst(r, 40, F(Math.max(h * 0.45, h * avail / n)));
      }
      const ownerEnts = new Map(); for (const L of S.layouts) { if (L.name !== 'Model') ownerEnts.set(L.brh, () => layoutEnts(d, S, L)); }
      const sigAll = [...sigTexts];
      for (const r of sigTexts) {
        const h = num(r, 40, 0), L = mtextLines(textOf(r)).map((x) => x.trim()).filter(Boolean); if (!(h > 0) || !L.length) continue;
        const ents = ownerEnts.get(owner(r)), x = num(r, 10, 0), y = num(r, 20, 0), box = ents ? cellOf(ents(), x, y + h * 0.6) : null;
        // the room: up to the next signature of its row (their names are centred on their lines), within the title block's panel
        const dxs = sigAll.filter((o) => o !== r && owner(o) === owner(r) && Math.abs(num(o, 20, 0) - y) < 1).map((o) => Math.abs(num(o, 10, 0) - x)).filter((v) => v > 1);
        const edge = box ? 2 * Math.min(x - box.x0, box.x1 - x) : Infinity, avail = Math.min(dxs.length ? Math.min(...dxs) : Infinity, edge, 200) * 0.92, n = Math.max(...L.map((s1) => wOfL(s1, h, false)));
        if (n > avail) setFirst(r, 40, F(Math.max(h * 0.45, h * avail / n)));
      } }
    // (beta 7.11, ROW table) the table drawn to fit the places along the route (values.ROW_TABLE, from the app's rowCoverage): one cell
    // for each city / municipality over its own barangays' rows (rowRedraw, after buildOne); a template whose table is not drawn as
    // rowRedraw knows it: filled in its own rows as before (each city / municipality once), and said in the notes
    const rowT = rowTableOf(V.ROW_TABLE); let rowDone = false, rowFit = null; // (rowFit: the table drawn to fit, its entities and sheets, for step 6)
    if (rowT && rowToks.size) {
      const anyB = rowT.some((g) => g.brgys.length);
      for (const k of [...blanks]) if (/^ROW_MUNICIPALITY_\d$/.test(k) || (anyB && /^ROW_BARANGAY_\d$/.test(k))) blanks.delete(k); // (a cell left empty on purpose: the places are known)
      const rr = anyB ? rowRedraw(d, S, rowToks, rowT, rep) : { why: 'no barangay known along the route: the template\'s rows kept to fill in' }; rowDone = !rr.why;
      if (rowDone) rowFit = rr; else { rep.rowTable = { redrawn: false, why: rr.why }; if (anyB) rep.notes.push(`ROW AREA COVERAGE: filled in the template's own rows, not drawn to fit its barangays (${rr.why})`); }
    }
    // v2.35: a city / municipality or barangay of the ROW table on one line of its cell: the text box as wide as the cell, and a
    // long name made smaller (the rows are one line tall)
    if (rowCells.length && !rowDone) {
      const mod = d.sec('ENTITIES').recs.filter((r) => owner(r) === S.modelH && (typ(r) === 'LINE' || typ(r) === 'LWPOLYLINE'));
      for (const [r, v] of rowCells) {
        const h = +get(r, 40) || 9, x = +get(r, 10), y = +get(r, 20), box = cellOf(mod, x + 1, y - h / 2);
        const avail = box ? box.x1 - x - h * 0.3 : (+get(r, 41) || 20 * h), need = wOfRow(v, h, textOf(r)); // ((beta 7.11, ROW table) measured by its letters: a long name was made too little smaller and broke over two rows)
        const h1 = need > avail ? Math.max(h * 0.45, h * avail / need) : h;
        setFirst(r, 41, F(Math.max(+get(r, 41) || 0, avail, wOfRow(v, h1, textOf(r))))); // (its box never narrower than it: one line)
        if (h1 < h) setFirst(r, 40, F(h1));
      }
    }
    let tablesBox = null;
    /* 6. v2.36: the template's tables in model space (legend, ROW table, project management table) moved right beside the plan,
       in a row below the key map grid and the vicinity map, instead of where the template has them (about 1,100 km from the
       plan's UTM coordinates); the sheets that show them follow. The plan itself stays at its true UTM coordinates. */
    {
      const vps = (L) => layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').slice(1).filter((e) => parseInt(get(e, 69, '0'), 10) !== 1 && num(e, 40, 0) > 0 && num(e, 45, 0) > 0); // the first is the sheet itself
      const win = (vp) => { const cx = num(vp, 17, 0) + num(vp, 12, 0), cy = num(vp, 27, 0) + num(vp, 22, 0), h = num(vp, 45, 0), w = h * num(vp, 40, 1) / (num(vp, 41, 1) || 1); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; };
      const groups = /** @type {any[]} */ ([]);
      for (const L of S.layouts) {
        if (!/^(LEGENDS?( \(\d+\))?|ROW AREA COVERAGE|PMI)$/.test(L.name)) continue;
        for (const vp of vps(L)) {
          // ((beta 7.11, ROW table) a window widened for the ROW table drawn taller: grouped by the window the template gave it, the room
          // it takes by the wider one (wv), so the sheets beside it are not under it)
          const wv = win(vp), w = (rowFit && rowFit.w0.get(vp)) || wv, g = groups.find((x) => !(w[2] < x.w[0] || w[0] > x.w[2] || w[3] < x.w[1] || w[1] > x.w[3]));
          if (g) { g.vps.push(vp); g.w = [Math.min(g.w[0], w[0]), Math.min(g.w[1], w[1]), Math.max(g.w[2], w[2]), Math.max(g.w[3], w[3])]; g.wv = [Math.min(g.wv[0], wv[0]), Math.min(g.wv[1], wv[1]), Math.max(g.wv[2], wv[2]), Math.max(g.wv[3], wv[3])]; g.names.add(L.name); }
          else groups.push({ w, wv, vps: [vp], names: new Set([L.name]) });
        }
      }
      // only what lies away from the plan (a window over the plan, e.g. a sheet of the plan itself, stays)
      const planBox = [gx0 - cell, Math.min(gy0, ...vics.map((v) => v.sb[1])) - cell, Math.max(gx1, ...vics.map((v) => v.sb[2])) + cell, Math.max(gy1, ...vics.map((v) => v.sb[3])) + cell]; // v2.38: every place and vicinity map
      const away = groups.filter((g) => g.w[2] < planBox[0] || g.w[0] > planBox[2] || g.w[3] < planBox[1] || g.w[1] > planBox[3]).sort((a, b) => a.w[0] - b.w[0]);
      const ents = d.sec('ENTITIES').recs, kids = new Map(); // an INSERT's attributes (and SEQEND) follow it
      for (const r of ents) { const ow = owner(r); if (ow && ow !== S.modelH) (kids.get(ow) || kids.set(ow, []).get(ow)).push(r); }
      const model = ents.filter((r) => owner(r) === S.modelH && String(get(r, 67, '0')).trim() !== '1');
      // each entity away from the plan goes with the nearest table (the template keeps notes and samples beside its tables too)
      const dWin = (q, w) => Math.hypot(Math.max(w[0] - q[0], 0, q[0] - w[2]), Math.max(w[1] - q[1], 0, q[1] - w[3]));
      for (const g of away) { g.recs = []; g.ext = g.wv.slice(); }
      const refOf = (r) => { // where an entity shows (an INSERT's block may be drawn far from its base point)
        const q = [num(r, 10, NaN), num(r, 20, NaN)]; if (typ(r) !== 'INSERT') return q;
        const bb = blockBox(S, get(r, 2)), at = (kids.get(get(r, 5)) || []).find((k) => typ(k) === 'ATTRIB'); if (!bb) return at ? [num(at, 10, q[0]), num(at, 20, q[1])] : q; // a block of fills only: its attributes show where
        const sx = num(r, 41, 1), sy = num(r, 42, 1), a = num(r, 50, 0) * Math.PI / 180, x = (bb[0] + bb[2]) / 2 * sx, y = (bb[1] + bb[3]) / 2 * sy;
        return [q[0] + x * Math.cos(a) - y * Math.sin(a), q[1] + x * Math.sin(a) + y * Math.cos(a)];
      };
      const rowG = rowFit ? away.find((g) => g.vps.some((vp) => rowFit.w0.has(vp))) || null : null;
      for (const r of model) {
        const q = refOf(r); if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
        if (!(q[0] < planBox[0] || q[0] > planBox[2] || q[1] < planBox[1] || q[1] > planBox[3])) continue;
        let best = rowG && rowFit.recs.has(r) ? { g: rowG, dd: 0 } : null; // ((beta 7.11, ROW table) the ROW table, taller now, with its own sheet)
        if (!best) for (const g of away) { const dd = dWin(q, g.w); if (dd < 1000 && (!best || dd < best.dd)) best = { g, dd }; }
        if (!best) continue;
        const g = best.g; g.recs.push(r);
        const X = all(r, 10).map(Number).concat(all(r, 11).map(Number)), Y = all(r, 20).map(Number).concat(all(r, 21).map(Number)); // its extent, roughly (text width not counted)
        if (typ(r) === 'INSERT') { g.ext[0] = Math.min(g.ext[0], q[0]); g.ext[2] = Math.max(g.ext[2], q[0]); g.ext[1] = Math.min(g.ext[1], q[1]); g.ext[3] = Math.max(g.ext[3], q[1]); }
        else if (typ(r) !== 'MTEXT' && typ(r) !== 'MULTILEADER') { X.forEach((v) => { g.ext[0] = Math.min(g.ext[0], v); g.ext[2] = Math.max(g.ext[2], v); }); Y.forEach((v) => { g.ext[1] = Math.min(g.ext[1], v); g.ext[3] = Math.max(g.ext[3], v); }); }
        else { g.ext[0] = Math.min(g.ext[0], q[0]); g.ext[2] = Math.max(g.ext[2], q[0] + num(r, 41, 0)); g.ext[1] = Math.min(g.ext[1], q[1] - num(r, 40, 0)); g.ext[3] = Math.max(g.ext[3], q[1]); }
      }
      // below the grid, the vicinity maps and what the keymap sheets show; v2.42.8: and below whatever of the plan reaches lower (a
      // label, a photo), the row ending at the grid's right edge (a row wider than the grid starts at its left edge)
      const GAP = 60, inGroup = new Set(away.flatMap((g) => g.recs));
      let low = Math.min(gy0, ...vics.map((v) => v.sb[1]), ...kmBox.map((b, k) => (b[1] + b[3]) / 2 - kmH[k] / 2));
      for (const r of model) { if (inGroup.has(r)) continue; const b = drawnBox(S, r); if (b && b[1] < low && b[3] >= planBox[1] && b[1] <= planBox[3] && b[2] >= planBox[0] && b[0] <= planBox[2]) low = b[1]; }
      const rowW = away.reduce((a, g) => a + g.ext[2] - g.ext[0], 0) + GAP * Math.max(0, away.length - 1);
      const top = low - GAP; let x = rowW <= gx1 - gx0 ? gx1 - rowW : gx0, moved = 0;
      for (const g of away) {
        const dx = x - g.ext[0], dy = top - g.ext[3];
        for (const r of g.recs) {
          if (shiftRec(r, dx, dy)) { moved++; (kids.get(get(r, 5)) || []).forEach((k) => shiftRec(k, dx, dy)); } else rep.notes.push(`${typ(r)} in ${[...g.names].join(' / ')} not moved`);
          if (typ(r) === 'LWPOLYLINE' && all(r, 43).some((v) => +v > 0) && ['DASHED', 'AERCA', 'AERCAB'].includes(get(r, 6, ''))) { // the legend's cable samples as the plan's cable
            r.forEach((q) => { if (q[0] === 43) q[1] = F(0); }); // (the template writes its width twice)
            if (get(r, 370) == null) { let k = -1; r.forEach((q, i) => { if ([8, 6, 62, 420].includes(q[0]) && (k < 0 || i > k) && !r.slice(1, i).some((x) => x[0] === 100 && x[1] !== 'AcDbEntity' && r.slice(1, i).some((y) => y[0] === 100 && y[1] === 'AcDbEntity'))) k = i; }); r.splice(k + 1, 0, [370, I(CABLE_LWT)]); }
          }
        }
        for (const vp of g.vps) { setFirst(vp, 17, F(num(vp, 17, 0) + dx)); setFirst(vp, 27, F(num(vp, 27, 0) + dy)); }
        const b = [g.ext[0] + dx, g.ext[1] + dy, g.ext[2] + dx, g.ext[3] + dy];
        tablesBox = tablesBox ? [Math.min(tablesBox[0], b[0]), Math.min(tablesBox[1], b[1]), Math.max(tablesBox[2], b[2]), Math.max(tablesBox[3], b[3])] : b;
        x += g.ext[2] - g.ext[0] + GAP;
      }
      rep.tablesMoved = { groups: away.map((g) => [...g.names].join(' / ')), entities: moved, box: tablesBox };
    }
    { const lw = d.headerVar('$LWDISPLAY'); if (lw) lw[1] = I(1); } // v2.36: line weights shown on screen (the cable's thickness)
    rep.blanks = [...blanks].filter((k) => !filled.has(k) && !/^IDX_/.test(k)).sort(); // an empty index key = no sheet on that side, not a missing field
    rep.partly = [...blanks].filter((k) => filled.has(k)).sort();
    if (job.debug) rep.pts = pts.map((p) => ({ id: p.id, poleId: p.poleId, el: p.el, dp: p.dp, A: p.A, kept: !!p.kept, moved: p.moved || 0, onPole: p.onPole ? p.onPole.id : null }));
    if (job.debug) rep.inline = [...inl.values()].map((it) => ({ b: it.b, at: it.at, hl: it.hl, hlo: it.hlo, hhi: it.hhi, hh: it.hh, sc: it.sc, rot: it.rot, box: blockBox(S, it.b, 0), boxT: blockBoxT(S, it.b), c: blockCenter(S, it.b) }));
    if (TIDY) rep.landmarks = { placed: nPois, shrunk: lmStat.shrunk, moved: lmStat.moved, namesLeftOut: poiSkip.noRoom, wrapped: lmStat.wrapped, abbreviated: lmStat.abbreviated, abbreviatedAndWrapped: lmStat.abbrWrapped, smallestMm: lmStat.minMm == null ? null : +lmStat.minMm.toFixed(2) }; // beta 6.0
    if (WANT_RD) rep.cableRoute = { roads: R.roads.filter((r) => r.hw > 0).length, ...Object.fromEntries(Object.entries(routeLen).map(([k, g]) => [k, { spans: g.spans, following: g.bent, straightM: +g.straight.toFixed(1), drawnM: +g.road.toFixed(1), longerM: +(g.road - g.straight).toFixed(1), longerPct: g.straight ? +(100 * (g.road - g.straight) / g.straight).toFixed(2) : 0, followingSpans: g.list }])) }; // beta 6.1: the drawn lines against the straight ones (the written lengths are the measured ones)
    rep.counts = { ...o.n, ...(nExArm ? { existingArms: nExArm } : {}), /* beta 6.7 */ cableLeaders: nLeaders, cableLabelsSmall: nSmall, closuresOnCable: nCloInl, ...(nCloOff ? { closuresAway: nCloOff } : {}), namesInCell: nInCell, roads: nRoads, roadEdges: R.edges.length, pois: nPois, poisGiven: (job.pois || []).length, poisOutside: poiSkip.outside, poisDuplicate: poiSkip.dup, poisNoRoom: poiSkip.noRoom, poisHidden: poiSkip.hidden || 0, poisAlways: typeof poisAlways === 'number' ? poisAlways : 0, idsMovedAuto: nAutoIds, /* beta 3.8 */ landmarkIcons: nIcons, geoSheets: N, gridCells: cellsI * cellsJ, polesMoved: pts.filter((p) => p.moved > 0.05).length, polesOffRoadLine: nCleared, polesKept: pts.filter((p) => p.kept).length, inlineBlocks: nInline, odc: nOdc, olt: nOlt, poleToPole: nP2P, grounding: nGround, risers: nRiser, loops: nLoop, hdd: nHdd, cableNames: nCableNames, napsOnPoles: pts.filter((p) => p.el === 'NAP' && p.onPole).length, telcoArms: nTelco };
    if (HLAY) rep.houses = { drawn: nHouses, layer: HLAY }; // ((beta 7.24, houses and reference) the houses drawn (on the plan's sheets and 60 m round them)
    if (refDo) rep.refs = { ...refDo.n, names: refDo.names.length, layer: refDo.lay }; // ((beta 7.24, houses and reference) the reference items drawn, and those not on the plan's sheets
    /* beta 6.0 (the owner: "the bill of quantities on each grid … a slice per grid of the PMI as the total … only add the span length of
       each foc wherever the span length falls per grid"): on every GEO sheet a BILL OF QUANTITIES table with the PMI table's rows, each
       counting what lies on that sheet's grid cell: a span whole on the sheet where its length is written (else where its middle is), a
       loop, a pole, a new ODF's fibers or a new closure where its point is (job.pmiItems, from the app, by the PMI's own rules). The
       lengths rounded so the sheets add up to the PMI's figure; rows the PMI leaves blank stay blank. In the sheet's right-hand box
       above the title block's fields. */
    /* beta 6.0 (the owner: "count them also and populate the table"): the six PMI rows the survey left blank, from the plan itself:
       PROPOSED HDD: the new bores where a new underground cable crosses a road (as drawn: the road's width and 3 m each side), metres;
       PROPOSED OPEN TRENCH: the conventional UG cable's route (each span once) less its bores; PROPOSED MICRO TRENCH: the air-blown UG
       cable's (microducts), likewise; MAXCELL INNER DUCT: the conventional UG cable's route, bores included; PROPOSED MANHOLE / SERVICE BOX:
       the new ones. Written into the template's PMI table (its empty quantity cells) and, sliced by grid, into each sheet's table. */
    /* beta 6.7 (the owner: "allow a selection by the user … hdd is machine drill by default and airblown fiber is used by default but for
       non airblown, it should be Trench (open, shallow w/ concrete or w/out)"): each UG span is laid as its cable says (span.ug.m, from the
       app: the first new UG cable on it): 'hdd' (the default for air-blown fiber): the whole span in PROPOSED HDD, its road crossings with
       it; 'open' (conventional UG's default), 'shc' / 'sh' (shallow trench with / without concrete) or 'micro': that trench, less the
       road crossings, which stay PROPOSED HDD bores as before. MAXCELL INNER DUCT: the conventional UG cable's route, as before. The
       shallow trenches have no row in the template's PMI: a row of their own is added (as the RTA rows are) when there is any.
       The conduit (span.ug.cd mm, span.ug.cr runs): a PROPOSED CONDUIT row for each size and runs used, its route metres (added as
       the shallow trenches are), and rep.ugConduit for the README. A span's own way (span.ug.own: set on the span) counts as its RUN's. */
    const UGV = { PMI_HDD: 0, PMI_OPEN_TRENCH: 0, PMI_MICRO_TRENCH: 0, PMI_SHALLOW_TRENCH_C: 0, PMI_SHALLOW_TRENCH: 0, PMI_MAXCELL_INNER_DUCT: 0, PMI_MANHOLE: 0, PMI_SERVICE_BOX: 0 }, ugPI = { spans: [], points: [] }, ugCd = {}, ugBy = {};
    { const segD = (q, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / L2)) : 0; return Math.hypot(q[0] - a[0] - t * vx, q[1] - a[1] - t * vy); };
      const UGM = { hdd: 'PMI_HDD', open: 'PMI_OPEN_TRENCH', micro: 'PMI_MICRO_TRENCH', shc: 'PMI_SHALLOW_TRENCH_C', sh: 'PMI_SHALLOW_TRENCH' };
      const ugSp = spans.map((s0) => { const P = byId.get(String(s0.ia)), Q = byId.get(String(s0.ib)), ug = [s0.cable, ...(s0.more || [])].filter((k) => k != null && (CABLE_STYLE[k] || CABLE_STYLE['']).aerial === false), conv = ug.some((k) => /^CU/.test(k)), u0 = s0.ug || {};
        return P && Q && ug.length ? { s0, P, Q, conv, hdd: 0, bores: [], m: UGM[u0.m] ? u0.m : conv ? 'open' : 'hdd', cd: ['32', '50', '114.3'].includes(String(u0.cd)) ? String(u0.cd) : '114.3', cr: +u0.cr === 1 ? 1 : 2 } : null; }).filter(Boolean);
      for (const h of hddAt) { let bS = null, bd = Infinity; for (const u of ugSp) { const d0 = segD(h.x, u.P.A || [u.P.E, u.P.N], u.Q.A || [u.Q.E, u.Q.N]); if (d0 < bd) { bd = d0; bS = u; } }
        if (bS && bd < 15) { bS.hdd += h.L; bS.bores.push(h); if (bS.m === 'hdd') continue; } // (a drilled span counts whole below, its crossings with it)
        UGV.PMI_HDD += h.L; ugPI.points.push({ at: h.x, v: { PMI_HDD: h.L } }); }
      for (const u of ugSp) { const Lw = Number.isFinite(u.s0.lenC) ? Math.round(u.s0.lenC) : Math.round(+u.s0.len || 0), /* (beta 7.5 / 2.45.7: s.lenC from the app, the span's UG civil length: as written with its allowance, or measured, by the app's ALLOW_CIVIL) */ K = UGM[u.m], v = u.m === 'hdd' ? { PMI_HDD: Lw } : { [K]: Math.max(0, Lw - u.hdd) }; /* (beta 6.4: the span as its length is written on the plan) */
        if (u.conv) v.PMI_MAXCELL_INNER_DUCT = Lw;
        const ck = `${u.cr}x${u.cd}`, cdK = `PMI_CONDUIT_${ck.replace('.', '_')}`; v[cdK] = Lw; // (beta 6.7: the owner: "PMI rows, not just the README": the conduit's route metres by size and runs)
        for (const [k, x] of Object.entries(v)) UGV[k] = (UGV[k] || 0) + x; ugPI.spans.push({ ia: u.s0.ia, ib: u.s0.ib, v });
        ugCd[ck] = (ugCd[ck] || 0) + Lw; ugBy[u.m] = (ugBy[u.m] || 0) + Lw; }
      rep.ugConduit = Object.fromEntries(Object.entries(ugCd).map(([k, v]) => [k, Math.round(v * 10) / 10])); rep.ugLaid = { ...ugBy }; // beta 6.7: the README's conduit by size and runs, and each method's span lengths
      for (const p of pts) if ((p.status === 'Proposed' || p.status === 'New') && (p.el === 'Manhole' || p.el === 'Service box')) { const k = p.el === 'Manhole' ? 'PMI_MANHOLE' : 'PMI_SERVICE_BOX'; UGV[k]++; ugPI.points.push({ id: p.id, v: { [k]: 1 } }); } }
    // beta 6.6 (the owner: "PMI must should add automatically the poles RTA"): an RTA row for each other pole owner (job.pmiExtraRows [label, key], from the app)
    const PMI_UGX = [['PROPOSED SHALLOW TRENCH W/ CONCRETE', 'PMI_SHALLOW_TRENCH_C', 'm'], ['PROPOSED SHALLOW TRENCH W/O CONCRETE', 'PMI_SHALLOW_TRENCH', 'm']].filter(([, k]) => UGV[k] > 0); // beta 6.7: added when used
    // beta 6.7: a row for each conduit used (size and runs), its route metres (the pipe metres, route × runs, are in the README); the largest first
    const PMI_CDX = Object.keys(ugCd).sort((x, y) => parseFloat(y.split('x')[1]) - parseFloat(x.split('x')[1]) || +y.split('x')[0] - +x.split('x')[0]).map((ck) => { const [r, c] = ck.split('x'); return [`PROPOSED CONDUIT ${c}MM X ${r} RUN${+r > 1 ? 'S' : ''}`, `PMI_CONDUIT_${ck.replace('.', '_')}`, 'm']; });
    const PMI_XRTA = (Array.isArray(job.pmiExtraRows) ? job.pmiExtraRows : []).filter((x) => Array.isArray(x) && x[0] && x[1]).slice(0, 8).map(([lb, k]) => [String(lb).toUpperCase().slice(0, 40), String(k)]);
    const PMI_XROWS = PMI_XRTA.concat(PMI_UGX.map(([lb, k]) => [lb, k]), PMI_CDX.map(([lb, k]) => [lb, k])); // (the rows added at the foot of the template's PMI table: the RTA rows, then the shallow trenches and the conduits)
    const ugVals = Object.fromEntries(Object.entries(UGV).map(([k, v]) => [k, /MANHOLE|SERVICE_BOX/.test(k) ? String(v) : `${(Math.round(v * 10) / 10).toFixed(1)}m`]));
    { // the template's PMI table (model space): each of these rows' quantity cell, where the template has it empty
      const ENT = d.sec('ENTITIES').recs, norm = (x) => String(x).replace(/\\[A-Za-z][^;]*;|[{}]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
      const tx0 = ENT.filter((r) => (typ(r) === 'MTEXT' || typ(r) === 'TEXT') && get(r, 330) === S.modelH && String(get(r, 67, '0')).trim() !== '1');
      const lab = (want) => tx0.find((r) => norm(textOf(r)) === want), xOf = (r) => num(r, 10, 0), yOf = (r) => num(r, 20, 0), hOf = (r) => num(r, 40, 1);
      const qh = lab('QUANTITY'), ref = lab('TOTAL CABLE LENGTH'), pmiFill = []; let refV = null;
      if (ref && qh) refV = tx0.filter((r) => r !== ref && Math.abs(yOf(r) - yOf(ref)) < 0.6 * hOf(ref) && xOf(r) > xOf(ref)).sort((a2, b2) => Math.abs(xOf(a2) - xOf(qh)) - Math.abs(xOf(b2) - xOf(qh)))[0] || null;
      if (refV) for (const [want, k] of [['PROPOSED HDD', 'PMI_HDD'], ['PROPOSED OPEN TRENCH', 'PMI_OPEN_TRENCH'], ['PROPOSED MICRO TRENCH', 'PMI_MICRO_TRENCH'], ['MAXCELL INNER DUCT', 'PMI_MAXCELL_INNER_DUCT'], ['PROPOSED MANHOLE', 'PMI_MANHOLE'], ['PROPOSED SERVICE BOX', 'PMI_SERVICE_BOX']]) {
        const L0 = lab(want); if (!L0) continue; const cellR = tx0.find((r) => r !== L0 && Math.abs(yOf(r) - yOf(L0)) < 0.6 * hOf(L0) && Math.abs(xOf(r) - xOf(refV)) < 0.6 * hOf(refV));
        if (cellR && !norm(textOf(cellR))) { setText(cellR, ugVals[k]); pmiFill.push(want); } }
      rep.pmiFilled = pmiFill;
      /* beta 6.6: the extra RTA rows (PMI_XROWS) added at the foot of the template's PMI table: the same row height, its lines and column
         dividers, the label and quantity cells copied from its last row (a frame polyline drawn down to the new foot) */
      if (PMI_XROWS.length && refV) {
        const PMI_ROWS0 = ['TOTAL CABLE LENGTH', 'AERIAL CABLE LENGTH', 'EXISTING GT POLE', 'PROPOSED POLE', 'RTA CONVERGE', 'RTA LOCAL COOP', 'RTA OTHER (PLDT POLE)', 'UNDERGROUND CABLE LENGTH', 'PROPOSED HDD', 'PROPOSED OPEN TRENCH', 'PROPOSED MICRO TRENCH', 'MAXCELL INNER DUCT', 'PROPOSED MANHOLE', 'PROPOSED SERVICE BOX', 'FIBER TERMINATION', 'PROPOSED HYBRID CLOSURE'], V0x = { ...(job.values || {}), ...ugVals };
        const rowLabs = PMI_ROWS0.map((lb) => lab(lb)).filter(Boolean).sort((a2, b2) => yOf(a2) - yOf(b2)), last = rowLabs[0], prev = rowLabs[1];
        const lastV = last && tx0.find((r) => r !== last && Math.abs(yOf(r) - yOf(last)) < 0.6 * hOf(last) && Math.abs(xOf(r) - xOf(refV)) < 0.6 * hOf(refV));
        const pitch = last && prev ? yOf(prev) - yOf(last) : 0, mdl = ENT.filter((r) => get(r, 330) === S.modelH && String(get(r, 67, '0')).trim() !== '1');
        const hz = mdl.filter((r) => typ(r) === 'LINE' && Math.abs(num(r, 20, 0) - num(r, 21, 0)) < 1e-6 && Math.min(num(r, 10, 0), num(r, 11, 0)) <= xOf(last) && Math.max(num(r, 10, 0), num(r, 11, 0)) >= xOf(refV));
        const below = hz.filter((r) => num(r, 20, 0) < yOf(last)).sort((a2, b2) => num(b2, 20, 0) - num(a2, 20, 0)), above = hz.filter((r) => num(r, 20, 0) > yOf(last) - 0.2 * hOf(last)).sort((a2, b2) => num(a2, 20, 0) - num(b2, 20, 0));
        const fr = mdl.filter((r) => typ(r) === 'LWPOLYLINE' && (parseInt(get(r, 70, '0'), 10) & 1)).map((r) => { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number); return { r, b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; }).find((f) => last && f.b[0] <= xOf(last) && f.b[2] >= xOf(refV) && f.b[1] < yOf(last) && f.b[3] > yOf(refV));
        const top = above.length ? num(above[0], 20, 0) : null, bot = below.length ? num(below[0], 20, 0) : fr ? fr.b[1] : null;
        if (last && lastV && pitch > 0 && top != null && bot != null && top > bot) {
          const vt = mdl.filter((r) => typ(r) === 'LINE' && Math.abs(num(r, 10, 0) - num(r, 11, 0)) < 1e-6 && Math.min(num(r, 20, 0), num(r, 21, 0)) <= bot + 1e-6 && Math.max(num(r, 20, 0), num(r, 21, 0)) >= top - 1e-6);
          const cl = (r) => { const c = r.map((x) => [x[0], x[1]]), k5 = c.findIndex((x) => x[0] === 5); if (k5 >= 0) c[k5][1] = d.newHandle(); ENT.push(c); return c; };
          const hl = below[0] || above[0], H0 = top - bot;
          PMI_XROWS.forEach(([lb, k2], i) => { const dy = -(i + 1) * H0, nb = bot - (i + 1) * H0; // (each new row as tall as the last)
            const L1 = cl(last); shiftRec(L1, 0, dy); setText(L1, lb); const V1 = cl(lastV); shiftRec(V1, 0, dy); setText(V1, String(V0x[k2] != null ? V0x[k2] : '0'));
            const h1 = cl(hl); setFirst(h1, 20, F(nb)); setFirst(h1, 21, F(nb));
            for (const v of vt) { const c = cl(v); setFirst(c, 20, F(nb + H0)); setFirst(c, 21, F(nb)); } }); // (its column dividers and edges)
          if (fr) { const nb = bot - PMI_XROWS.length * H0; fr.r.forEach((q) => { if (q[0] === 20 && Math.abs(+q[1] - fr.b[1]) < 1e-6) q[1] = F(nb); }); }
          // the PMI sheet shows them where its window reaches
          const pv = S.layouts.filter((L) => /^PMI/.test(L.name)).flatMap((L) => layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').slice(1)), wn = (vp) => { const cx = num(vp, 17, 0) + num(vp, 12, 0), cy = num(vp, 27, 0) + num(vp, 22, 0), h = num(vp, 45, 0), w = h * num(vp, 40, 1) / (num(vp, 41, 1) || 1); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; };
          const xa = Math.min(xOf(last), xOf(refV)), xb = Math.max(xOf(last), xOf(refV)), W1 = pv.map(wn).find((w) => Math.max(xa, w[0]) <= Math.min(xb, w[2]) && yOf(last) >= w[1] && yOf(last) <= w[3]), foot = bot - PMI_XROWS.length * H0; // (the window the table is seen through)
          rep.pmiRowsAdded = { rows: PMI_XROWS.map(([lb]) => lb), shown: !W1 || foot >= W1[1] };
          if (W1 && foot < W1[1]) rep.notes.push(`PMI table: the added rows (${PMI_XROWS.map(([lb]) => lb).join(', ')}) reach below the PMI sheet's window: widen its viewport in AutoCAD`);
        } else rep.notes.push(`PMI table: the rows ${PMI_XROWS.map(([lb]) => lb).join(', ')} not added (its last row not found)`);
      } }
    /** beta 6.0 (beta 6.5: a function, for the BOQ table and the RTA/JPA legend): a GEO sheet's right-hand box (paper units), free of the
        title block's fields: { R0: [x0, y0, x1, y1], uMm: paper units in a millimetre }, or null */
    const rightBoxOf = (L) => {
      const vp = bigVp(L); if (!vp) return null;
      const vx1 = num(vp, 10, 0) + num(vp, 40, 0) / 2, boxes = [];
      for (const r of layoutEnts(d, S, L)) { const t = typ(r); if (t === 'VIEWPORT') continue;
        if (t === 'INSERT') { const b = S.blocks.get(get(r, 2)); if (!b) continue; const ix = num(r, 10, 0), iy = num(r, 20, 0), sx = num(r, 41, 1) || 1, sy = num(r, 42, sx) || 1, bx = num(b.begin, 10, 0), by = num(b.begin, 20, 0);
          for (const e of b.ents) { const q = entBoxP(e); if (q) boxes.push([ix + (q[0] - bx) * sx, iy + (q[1] - by) * sy, ix + (q[2] - bx) * sx, iy + (q[3] - by) * sy]); } }
        else { const q = entBoxP(r); if (q) boxes.push(q); } }
      if (!boxes.length) return null;
      const pg = [Math.min(...boxes.map((q) => q[0])), Math.min(...boxes.map((q) => q[1])), Math.max(...boxes.map((q) => q[2])), Math.max(...boxes.map((q) => q[3]))], pH = pg[3] - pg[1];
      const fr = boxes.filter((q) => q[3] - q[1] > 0.6 * pH && q[0] >= vx1 - 1 && q[2] <= pg[2] + 1).sort((a2, b2) => (b2[2] - b2[0]) - (a2[2] - a2[0]))[0]; // (the right-hand box's frame, when the title block has one)
      const cx0 = fr ? fr[0] : vx1, cx1 = fr ? fr[2] : pg[2], ctop = fr ? fr[3] : pg[3];
      const inCol = boxes.filter((q) => q !== fr && q[3] - q[1] <= 0.6 * pH && q[2] > cx0 + 0.5 && q[0] < cx1 - 0.5 && q[1] < ctop - 0.5); // (the title block's fields and anything else in that column)
      const ftop = inCol.length ? Math.max(...inCol.map((q) => q[3])) : pg[1], m = 0.04 * (cx1 - cx0), R0 = [cx0 + m, ftop + m, cx1 - m, ctop - m];
      return { R0, uMm: (pg[2] - pg[0]) / Math.max(num(L.rec, 44, 420), num(L.rec, 45, 297), 1) || 1 }; // (paper units in a millimetre)
    };
    const boqBot = new Map(), RBC = new Map(), rightBox = (L) => { if (!RBC.has(L.name)) RBC.set(L.name, rightBoxOf(L)); return RBC.get(L.name); }; // (beta 6.5: where each sheet's BOQ table ends, for the legend under it; each box found once, before anything is drawn in it)
    if (job.pmiItems && N > 0) {
      const PMI_ROWS = [['TOTAL CABLE LENGTH', 'PMI_TOTAL_CABLE_LENGTH', 'm'], ['AERIAL CABLE LENGTH', 'PMI_AERIAL_CABLE_LENGTH', 'm'], ['EXISTING GT POLE', 'PMI_EXISTING_GT_POLE'], ['PROPOSED POLE', 'PMI_PROPOSED_POLE'],
        ['RTA CONVERGE', 'PMI_RTA_CONVERGE'], ['RTA LOCAL COOP', 'PMI_RTA_LOCAL_COOP'], ['RTA OTHER (PLDT POLE)', 'PMI_RTA_OTHER_PLDT'], ...PMI_XRTA, ['UNDERGROUND CABLE LENGTH', 'PMI_UG_CABLE_LENGTH', 'm'], ['PROPOSED HDD', 'PMI_HDD', 'm'],
        ['PROPOSED OPEN TRENCH', 'PMI_OPEN_TRENCH', 'm'], ...PMI_UGX, ['PROPOSED MICRO TRENCH', 'PMI_MICRO_TRENCH', 'm'], ['MAXCELL INNER DUCT', 'PMI_MAXCELL_INNER_DUCT', 'm'], ...PMI_CDX, ['PROPOSED MANHOLE', 'PMI_MANHOLE'], ['PROPOSED SERVICE BOX', 'PMI_SERVICE_BOX'], ['FIBER TERMINATION', 'PMI_FIBER_TERMINATION'], ['PROPOSED HYBRID CLOSURE', 'PMI_HYBRID_CLOSURE']];
      const V0 = { ...(job.values || {}), ...ugVals }, PI = { spans: [...(job.pmiItems.spans || []), ...ugPI.spans], points: [...(job.pmiItems.points || []), ...ugPI.points] }, names = geoNames(N), per = new Map(names.map((nm) => [nm, {}])), lost = [];
      const shAt = (x, y) => sheetOf.get(key(ci(x), cj(y))) || null, numOf = (v) => { const m = /-?\d+(?:\.\d+)?/.exec(String(v == null ? '' : v)); return m ? +m[0] : null; };
      const addTo = (nm, v, what) => { if (!nm) { lost.push(what); return; } const o2 = per.get(nm); for (const [k, x] of Object.entries(v || {})) o2[k] = (o2[k] || 0) + (+x || 0); };
      for (const it of PI.spans || []) { const P = byId.get(String(it.ia)), Q = byId.get(String(it.ib)); if (!P || !Q) { lost.push(`span ${it.ia}-${it.ib}`); continue; } const at = spanLblAt.get(K2(it.ia, it.ib)); addTo((at && shAt(at[0], at[1])) || shAt((P.E + Q.E) / 2, (P.N + Q.N) / 2), it.v, `span ${P.poleId || P.id}-${Q.poleId || Q.id}`); }
      for (const it of PI.points || []) { if (it.at) { addTo(shAt(it.at[0], it.at[1]), it.v, 'a bore'); continue; } const p = byId.get(String(it.id)); if (!p) { lost.push(`point ${it.id}`); continue; } addTo(shAt(p.E, p.N), it.v, String(p.poleId || p.id)); }
      const cellsTxt = new Map(names.map((nm) => [nm, {}])), check = [];
      for (const [label, k, unit] of PMI_ROWS) {
        if (!k || V0[k] == null || String(V0[k]).trim() === '') { check.push({ row: label, pmi: '', sum: '', ok: true }); continue; }
        const tot = numOf(V0[k]);
        if (unit === 'm') { // (decimetres: each sheet rounded down, the rest of the PMI's figure to the sheets with the largest remainders)
          const T10 = Math.round((tot || 0) * 10), raw = names.map((nm) => (per.get(nm)[k] || 0) * 10), fl = raw.map(Math.floor); let rest = T10 - fl.reduce((t, v) => t + v, 0);
          const ok = rest >= 0 && rest <= names.length; if (ok) raw.map((v, i) => [v - fl[i], i]).sort((x, y) => y[0] - x[0]).slice(0, rest).forEach(([, i]) => { fl[i]++; }); else names.forEach((nm, i) => { fl[i] = Math.round(raw[i]); });
          names.forEach((nm, i) => { cellsTxt.get(nm)[k] = `${(fl[i] / 10).toFixed(1)}m`; });
          const sum = fl.reduce((t, v) => t + v, 0) / 10; check.push({ row: label, pmi: String(V0[k]), sum: `${sum.toFixed(1)}m`, ok: ok && Math.abs(sum - (tot || 0)) < 0.05, raw: +(raw.reduce((t, v) => t + v, 0) / 10).toFixed(2) });
        } else {
          const vs = names.map((nm) => Math.round(per.get(nm)[k] || 0)); names.forEach((nm, i) => { cellsTxt.get(nm)[k] = String(vs[i]); });
          const sum = vs.reduce((t, v) => t + v, 0); check.push({ row: label, pmi: String(V0[k]), sum: String(sum), ok: sum === tot });
        }
      }
      rep.boqGrid = { check, lost, sheets: Object.fromEntries(names.map((nm, i) => [nm, { grid: cellName(geoCells[i].i, geoCells[i].j), ...cellsTxt.get(nm) }])) };
      const bad = check.filter((c) => !c.ok); if (bad.length || lost.length) rep.notes.push(`BOQ tables of the GEO sheets: ${bad.length ? `${bad.map((c) => `${c.row} (sheets ${c.sum}, PMI ${c.pmi})`).join(', ')} do not add up to the PMI` : ''}${bad.length && lost.length ? '; ' : ''}${lost.length ? `not on any GEO sheet: ${lost.slice(0, 8).join(', ')}` : ''}`);
      // the table in each GEO sheet's right-hand box
      S = structure(d); const BL = 'G-ESAA BOQ GRID'; addLayer(d, S, BL, 7); S = structure(d);
      const stl = S.styles.has('Standard') ? 'Standard' : null, tbO = (o2) => kitT('PLAN TABLE', o2); let nTab = 0; // ((templates, As-plan kit) tbO: its texts in the kit's table style)
      names.forEach((nm, k) => {
        const L = S.layouts.find((x) => x.name === nm), RB = L && rightBox(L); if (!RB) return; // (beta 6.5: its right-hand box, see rightBoxOf)
        const { R0, uMm } = RB, W = R0[2] - R0[0], H = R0[3] - R0[1];
        const rows = PMI_ROWS.map(([lb, k2]) => [lb, k2 ? (cellsTxt.get(nm)[k2] != null ? cellsTxt.get(nm)[k2] : '') : '']), title = `BILL OF QUANTITIES · GRID ${cellName(geoCells[k].i, geoCells[k].j)}`;
        const BOQ_K = 2 / 3, LEG_K = 2 / 3; /* beta 6.7 (the owner: "can you make the table covering the 2/3 of the box? so that there are room for other details"; "make it smaller. 2/3 of its size now") */
        const LEGN = Array.isArray(job.rtaLegend) && job.rtaLegend.length && job.rtaLegendAt === 'boq' ? Math.min(12, job.rtaLegend.length) + 1.5 : 0; // (beta 6.5: room kept under the table for the RTA/JPA legend: its rows and a gap)
        let rh = Math.min(7 * uMm, H * BOQ_K / (rows.length + 2), H / (rows.length + 2 + LEGN * LEG_K)), th = kitH('PLAN TABLE', uMm) ? Math.min(kitH('PLAN TABLE', uMm), rh * 0.8) : Math.min(2.5 * uMm, rh * 0.5); const pad = 1.5 * uMm; // (beta 6.7: the table at most 2/3 of the box's height, the rest free) ((templates, As-plan kit) the kit's height, as the row allows)
        const need = (h2) => Math.max(...rows.map(([lb]) => arialW(lb, h2))) * 1.08 + Math.max(arialW('QUANTITY', h2), ...rows.map(([, v]) => arialW(v, h2))) * 1.08 + 4 * pad;
        if (need(th) > W) th *= W / need(th);
        if (!(W > 30 * uMm && H > (rows.length + 2) * 2.4 * uMm && th >= 1.2 * uMm)) { rep.notes.push(`BOQ table not drawn on ${nm}: its right-hand box has no room`); return; }
        const po = paperOut(d, S, L, Out); if (!po) return;
        const x0 = R0[0], x1 = R0[2], top = R0[3], qw = Math.max(arialW('QUANTITY', th), ...rows.map(([, v]) => arialW(v, th))) * 1.08 + 2 * pad, xd = x1 - qw, nR = rows.length + 2, yB = top - nR * rh;
        const tH = Math.min(th * 1.2, th * W / Math.max(1e-6, arialW(title, th) * 1.08 + 2 * pad));
        po.lwpoly(BL, [[x0, yB], [x1, yB], [x1, top], [x0, top]], { closed: true }); boqBot.set(nm, yB);
        for (let i = 1; i < nR; i++) po.lwpoly(BL, [[x0, top - i * rh], [x1, top - i * rh]], {});
        po.lwpoly(BL, [[xd, top - rh], [xd, yB]], {});
        po.text(BL, (x0 + x1) / 2, top - rh / 2, tH, title, tbO({ ha: 1, va: 2, style: stl }));
        po.text(BL, x0 + pad, top - 1.5 * rh, th, 'DESCRIPTION', tbO({ ha: 0, va: 2, style: stl })); po.text(BL, x1 - pad, top - 1.5 * rh, th, 'QUANTITY', tbO({ ha: 2, va: 2, style: stl }));
        rows.forEach(([lb, v], i) => { const y = top - (i + 2.5) * rh; po.text(BL, x0 + pad, y, th, lb, tbO({ ha: 0, va: 2, style: stl })); if (v !== '') po.text(BL, x1 - pad, y, th, v, tbO({ ha: 2, va: 2, style: stl })); });
        nTab++;
      });
      rep.boqGrid.tables = nTab;
    }
    /* beta 6.5 (the owner's standard "RTA/JPA LEGEND"): on each GEO sheet, in its right-hand box under the BOQ table (at its top without
       one), a title bar and a row for each RTA/JPA category on the plan (job.rtaLegend, from Drawing style › Numbers): its number "1" in
       its circle, both in its colour (a dark shadow under a light one, as the numbers), and its text. Layer G-ESAA RTA LEGEND. */
    if (Array.isArray(job.rtaLegend) && job.rtaLegend.length && N > 0 && job.rtaLegendAt === 'boq') { // (beta 6.6: only where Drawing style puts it: under the BOQ table)
      const LG = 'G-ESAA RTA LEGEND', LEGK = 2 / 3; addLayer(d, S, LG, 7); S = structure(d); const stl = S.styles.has('Standard') ? 'Standard' : null; let nLeg = 0; // (beta 6.7: LEGK, 2/3 of the size it had)
      const cats = job.rtaLegend.filter((x) => x && x.text).slice(0, 12), title = 'RTA/JPA LEGEND';
      geoNames(N).forEach((nm) => {
        const L = S.layouts.find((x) => x.name === nm), RB = L && rightBox(L); if (!RB) return;
        const { R0, uMm } = RB, top = boqBot.has(nm) ? boqBot.get(nm) - Math.min(3 * uMm, 0.4 * (boqBot.get(nm) - R0[1]) / (cats.length + 1.5)) : R0[3], W = R0[2] - R0[0], room = top - R0[1], pad = 1.5 * uMm * LEGK;
        let rh = Math.min(7 * uMm * LEGK, room / (cats.length + 1)), th = kitH('PLAN TABLE', uMm) ? Math.min(kitH('PLAN TABLE', uMm), rh * 0.8) : Math.min(2.5 * uMm * LEGK, rh * 0.5); // (beta 6.7: 2/3 of its size before) ((templates, As-plan kit) the kit's height, as the row allows)
        const need = (h2) => Math.max(arialW(title, h2 * 1.1), ...cats.map((x) => arialW(x.text, h2) + 1.6 * h2 * 2)) * 1.08 + 3 * pad;
        if (need(th) > W) th *= W / need(th);
        if (!(room > (cats.length + 1) * 2.4 * uMm * LEGK && th >= 1.2 * uMm * LEGK)) { rep.notes.push(`RTA/JPA legend not drawn on ${nm}: its right-hand box has no room left`); return; }
        const po = paperOut(d, S, L, Out); if (!po) return;
        const x0 = R0[0], w = Math.min(W, need(th)), x1 = x0 + w, nR = cats.length + 1, yB = top - nR * rh, rr = Math.min(rh * 0.36, th * 0.95), so = th * 0.08;
        po.lwpoly(LG, [[x0, yB], [x1, yB], [x1, top], [x0, top]], { closed: true }); po.lwpoly(LG, [[x0, top - rh], [x1, top - rh]], {});
        const lgO = (o2) => kitT('PLAN TABLE', o2); // ((templates, As-plan kit) the kit's table style)
        po.text(LG, (x0 + x1) / 2, top - rh / 2, th * 1.1, title, lgO({ ha: 1, va: 2, style: stl }));
        cats.forEach((x, i) => { const y = top - (i + 1.5) * rh, cx = x0 + pad + rr, col = +x.color > 0 ? +x.color : null;
          if (col != null && litCol(col)) { po.circle(LG, cx + so, y - so, rr, { color: 250 }); po.text(LG, cx + so, y - so, th, '1', lgO({ ha: 1, va: 2, style: stl, color: 250 })); }
          po.circle(LG, cx, y, rr, { color: col }); po.text(LG, cx, y, th, '1', lgO({ ha: 1, va: 2, style: stl, color: col }));
          po.text(LG, cx + rr + pad, y, th, x.text, lgO({ ha: 0, va: 2, style: stl })); });
        nLeg++;
      });
      rep.rtaLegend = { sheets: nLeg, rows: cats.map((x) => `${x.text} (${x.n || 0})`) };
    }
    /* beta 6.6 (the owner: "let the user adjust where to put it"): Drawing style › Numbers › Legend › On the LEGENDS sheet: the same box in
       model space, in the window the template's LEGENDS sheet shows (its square map viewport), in the first free place from its bottom
       right corner, printed the size of the BOQ table's rows; when the LEGENDS sheet is full, in the KEYMAP sheet's window the same way.
       Its layer is frozen in every other viewport (the GEO sheets do not show it). No room on either: listed, not drawn. */
    if (Array.isArray(job.rtaLegend) && job.rtaLegend.length && job.rtaLegendAt === 'sheet') {
      const cats = job.rtaLegend.filter((x) => x && x.text).slice(0, 12), title = 'RTA/JPA LEGEND', LG = 'G-ESAA RTA LEGEND'; addLayer(d, S, LG, 7); S = structure(d);
      const wn = (vp) => { const cx = num(vp, 17, 0) + num(vp, 12, 0), cy = num(vp, 27, 0) + num(vp, 22, 0), h = num(vp, 45, 0), w = h * num(vp, 40, 1) / (num(vp, 41, 1) || 1); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; };
      const segBoxes = (r) => { const t = typ(r); if (t === 'LINE') return [[Math.min(num(r, 10, 0), num(r, 11, 0)), Math.min(num(r, 20, 0), num(r, 21, 0)), Math.max(num(r, 10, 0), num(r, 11, 0)), Math.max(num(r, 20, 0), num(r, 21, 0))]];
        if (t === 'LWPOLYLINE') { const X = all(r, 10).map(Number), Y = all(r, 20).map(Number), n = X.length, cl = parseInt(get(r, 70, '0'), 10) & 1, o2 = []; for (let i = 0; i + 1 < n + (cl ? 1 : 0); i++) { const j = (i + 1) % n; o2.push([Math.min(X[i], X[j]), Math.min(Y[i], Y[j]), Math.max(X[i], X[j]), Math.max(Y[i], Y[j])]); } return o2; }
        const b0 = drawnBox(S, r); return b0 ? [b0] : []; }; // (a frame round the legend area is its four sides, not a block of it)
      const occAll = d.sec('ENTITIES').recs.filter((r) => owner(r) === S.modelH && String(get(r, 67, '0')).trim() !== '1').flatMap(segBoxes);
      const tried = [], cands = [S.layouts.find((L) => /^LEGENDS?$/.test(L.name)), S.layouts.find((L) => L.name === 'KEYMAP')].filter(Boolean);
      let done = null, LL = null, VP = null;
      for (const L of cands) { if (done) break;
        const vp = bigVp(L) || layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').slice(1).sort((a2, b2) => num(b2, 40, 0) * num(b2, 41, 0) - num(a2, 40, 0) * num(a2, 41, 0))[0]; tried.push(L.name);
        if (!vp || !(num(vp, 45, 0) > 0)) continue;
        const w0 = wn(vp), mPerMm = num(vp, 45, 0) / Math.max(1e-9, num(vp, 41, 1)) * ((rightBox(L) || {}).uMm || 1), rh = 4 * mPerMm, th = kitH('PLAN LEGEND', mPerMm) ? Math.min(kitH('PLAN LEGEND', mPerMm), rh * 0.8) : 2.5 * 2 / 3 * mPerMm, pad = 1 * mPerMm; // (beta 6.7: 2/3 of 6 mm rows, 2.5 mm text) ((templates, As-plan kit) the kit's legend height, as the row allows)
        const W = Math.max(arialW(title, th * 1.1), ...cats.map((x) => arialW(x.text, th) + 3.2 * th)) * 1.08 + 3 * pad, H = (cats.length + 1) * rh, mg = 3 * mPerMm;
        const occ = occAll.filter((b) => !(b[2] < w0[0] || b[0] > w0[2] || b[3] < w0[1] || b[1] > w0[3]));
        const free = (x0, y0) => !occ.some((b) => !(b[2] < x0 - mg || b[0] > x0 + W + mg || b[3] < y0 - mg || b[1] > y0 + H + mg));
        const nX = 60, nY = 60, stx = (w0[2] - w0[0] - W - 2 * mg) / nX, sty = (w0[3] - w0[1] - H - 2 * mg) / nY;
        if (!(stx > 0 && sty > 0)) continue;
        for (let jy = 0; !done && jy <= nY; jy++) for (let ix = 0; !done && ix <= nX; ix++) { const x0 = w0[2] - mg - W - ix * stx, y0 = w0[1] + mg + jy * sty; if (free(x0, y0)) done = { at: [x0, y0], W, H, rh, th, pad }; } // (from the bottom right corner)
        if (done) { LL = L; VP = vp; }
      }
      if (done) { const { at: [x0, y0], W, H, rh, th, pad } = done, x1 = x0 + W, top = y0 + H, rr = Math.min(rh * 0.36, th * 0.95), so = th * 0.08, m0 = o.model.length; // (model space: written out here, the plan's own already is)
        o.lwpoly(LG, [[x0, y0], [x1, y0], [x1, top], [x0, top]], { closed: true }); o.lwpoly(LG, [[x0, top - rh], [x1, top - rh]], {});
        const lgO = (o2) => kitT('PLAN LEGEND', o2); // ((templates, As-plan kit) the kit's legend style)
        o.text(LG, (x0 + x1) / 2, top - rh / 2, th * 1.1, title, lgO({ ha: 1, va: 2, style: 'arial' }));
        cats.forEach((x, i) => { const y = top - (i + 1.5) * rh, cx = x0 + pad + rr, col = +x.color > 0 ? +x.color : null;
          if (col != null && litCol(col)) { o.circle(LG, cx + so, y - so, rr, { color: 250 }); o.text(LG, cx + so, y - so, th, '1', lgO({ ha: 1, va: 2, style: 'arial', color: 250 })); }
          o.circle(LG, cx, y, rr, { color: col }); o.text(LG, cx, y, th, '1', lgO({ ha: 1, va: 2, style: 'arial', color: col })); o.text(LG, cx + rr + pad, y, th, x.text, lgO({ ha: 0, va: 2, style: 'arial' })); });
        d.sec('ENTITIES').recs.push(...o.model.slice(m0));
        const hL = layerH(LG); if (hL) for (const L of S.layouts) for (const v of layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').slice(1)) if (v !== VP) vpFreeze(v, [hL]); } // (on that sheet only)
      if (!done) rep.notes.push(`RTA/JPA legend not drawn: ${tried.length ? `no free room for it on the ${tried.join(' or the ')} sheet` : 'the template has no LEGENDS or KEYMAP sheet'} (Plan style › Pole numbers › Owner colour key on the plan: Under each sheet's BOQ table instead)`); // (beta 6.8, UX step 6: the README note names Plan style's row; nothing drawn changes)
      rep.rtaLegend = { at: 'sheet', sheet: done ? LL.name : null, tried, rows: cats.map((x) => `${x.text} (${x.n || 0})`) };
    }
    rep.grid = { cell, cols: cellsI, rows: cellsJ, origin: [gx0, gy0], geo: [gox, goy], n: NU, ...(gridKeepOf(job) ? { kept: true } : {}), ...(gBase ? { base: gBase, off: [+GOFF[0].toFixed(3), +GOFF[1].toFixed(3)] } : {}), /* ((beta 7.29, grid moved) the grid as the plan puts it, and how far it is moved) */ // (v2.42.25: + the GEO cells' origin; (beta 7.10, Plan kept) + Tidy's split, 1 in Standard, and whether the grid was the one kept)
      /* (beta 7.9, Drawing preview) the GEO sheets, each its cell: the sheet's tab, the cell's name as the plan writes it (report.sheets) and its square
         in model metres; ents: the handles of the grid's lines and names in model space (the Drawing draws the sheets itself). The DXF the same. */
      sheets: geoCells.map((c, k) => ({ sheet: geoNames(N)[k], name: cellName(c.i, c.j), box: [gox + c.i * cell, goy + c.j * cell, gox + (c.i + 1) * cell, goy + (c.j + 1) * cell], ...(c.x ? { forPhoto: true } : {}) })), ents: gridEnts }; // ((beta 7.10, Plan kept) forPhoto: a sheet for a photo, see build)
    if (xCells.length) rep.notes.push(`GEO sheets added so that every photo and pole drawn prints (no route there, a photo, a label placed by hand${NOTES.length ? ', a note of yours' : ''} or a pole beside its road): ${xCells.map((c) => cellName(c.i, c.j)).join(', ')}`); // ((beta 7.12, Drawing edit) a note's sheet too)
    /* (beta 7.15, Template look) the plan's entities on the client's layers (look.layers: { the plan's layer: the client's }): every record the plan wrote (not
       the seed's own), model and paper space, attributes too. The layers the sheets turn on and off by themselves (the vicinity map's, the key map's names,
       the grid's corner names, the RTA legend's) keep the plan's own; a viewport that froze a plan layer freezes the client's layer it went to as well. */
    if (LOOK && Object.keys(LOOK.layers).length) {
      const KEEPL = new Set([VLAY, VMAP, KMLAY, 'GRIDNO', 'GRIDNO.', 'G-ESAA RTA LEGEND']), MAPL = new Map(Object.entries(LOOK.layers).filter(([k]) => !KEEPL.has(k))), moved = new Map();
      for (const sec of ['ENTITIES', 'BLOCKS']) for (const r of d.sec(sec).recs) { const h = r[1] && r[1][0] === 5 ? r[1][1] : null; if (!h || seedH.has(h)) continue; const k8 = r.findIndex((q, i) => i > 0 && q[0] === 8); if (k8 < 0) continue; const to = MAPL.get(r[k8][1]); if (!to) continue; moved.set(r[k8][1], to); r[k8][1] = to; }
      if (moved.size) { const LH = new Map(d.sec('TABLES').recs.filter((r) => typ(r) === 'LAYER').map((r) => [String(get(r, 2, '')), get(r, 5)])), lh = (n) => LH.get(n) || null;
        for (const sec of ['ENTITIES', 'BLOCKS']) for (const vp of d.sec(sec).recs) { if (typ(vp) !== 'VIEWPORT') continue; const fz = new Set([...all(vp, 331), ...all(vp, 341)]), add = [];
          for (const [from, to] of moved) { const hf = lh(from), ht = lh(to); if (hf && ht && fz.has(hf) && !fz.has(ht) && !add.includes(ht)) add.push(ht); } vpFreeze(vp, add); }
        rep.lookLayers = Object.fromEntries(moved); }
    }
    /* (templates, As-plan kit) a sheet's viewport that froze every layer a kit layer took lines from (a key map that leaves the leaders off) freezes that kit
       layer too, so each sheet shows what it showed before */
    if (KMOV.size) { const LH = new Map(d.sec('TABLES').recs.filter((r) => typ(r) === 'LAYER').map((r) => [String(get(r, 2, '')), get(r, 5)]));
      for (const sec of ['ENTITIES', 'BLOCKS']) for (const vp of d.sec(sec).recs) { if (typ(vp) !== 'VIEWPORT') continue; const fz = new Set([...all(vp, 331), ...all(vp, 341)]), add = [];
        for (const [kn, froms] of KMOV) { const ht = LH.get(kn); if (!ht || fz.has(ht) || add.includes(ht)) continue; const hs = [...froms].map((n) => LH.get(n)); if (hs.length && hs.every((h) => h && fz.has(h))) add.push(ht); } vpFreeze(vp, add); } }
    // v2.42.8: the cleanup again on the whole drawing, then its extents and opening view
    rep.cleanup = { template: clean0, final: clean(d), oldBlocks };
    S = structure(d); centerCache.clear();
    rep.frame = frame(d, S, [[gx0, gy0, gx1, gy1], ...vics.map((v) => v.sb), ...(tablesBox ? [tablesBox] : [])], rep);
    return { text: d.text(), report: rep };
  }

  /* ---------------- (beta 7.11, ROW table) the ROW AREA COVERAGE table drawn to fit its places ----------------
     The owner: "davao city takes 2 rows, it must be one davao CITY only and the Barangay rows should adjust based on the number of brgy
     within the city or town", then "number of rows of city and barangay must adjust based on the number of city and barangay
     dynamically". The template's table has two city / municipality cells over 4 and 3 barangay rows (ROW_MUNICIPALITY_1, 2,
     ROW_BARANGAY_1..7); one city with more than 4 barangays was written in both. Now: a row for each barangay (every city's together; a
     city with none, one row), each as tall as the template's rows, and one cell for each city / municipality over its own rows. The
     body is found from the cells of the ROW_* fields (cellOf); the lines across it (LINEs, and the edges of polylines: a cell drawn as a
     closed rectangle is split where its edge goes) are taken out. The table is then stretched at the body's foot as AutoCAD's STRETCH
     does with a crossing window over the table below the body: what lies below the foot within the table's frame (the TOTAL row, the
     frame's foot) moves by the rows added or taken away, the lines crossing it (the frame's sides, the column line) have their lower
     ends moved, nothing outside the table moves. The new row lines are drawn as the template's (copies of them: layer, colour, line
     weight): the barangay column at every row, the city / municipality column between two cities. The texts are the template's (copies
     for more rows), as tall as the template's (a long name smaller, measured by its letters); a city / municipality in the middle of its
     cell. Only past ROW_LIMIT rows does the last row say "+n MORE". A sheet whose viewport showed the whole table still shows all of
     it: when the table no longer fits its window, the window is widened down from its top edge (zoomed out, the viewport's size on the
     sheet kept, the table placed in it as the template places it: as far below the window's top, as far across); step 6 of buildOne,
     which moves the tables beside the plan, groups the sheets by the template's windows and leaves room for the wider one (rowRedraw's
     recs and w0). */
  const ROW_MIN = 0.45; // (the smallest a long name of the table gets, of the template's height)
  const ROW_LIMIT = 60; // (a far safety limit: past this many rows, the last one says "+n MORE")
  const ROW_MARGIN = 0.05; // (a widened window's margin under the table, of its height; the template's when it is less)
  /** values.ROW_TABLE (the app's rowCoverage): [{ muni, brgys: [...] }], or null. */
  function rowTableOf(s) {
    let a = null; try { a = typeof s === 'string' && s.trim() ? JSON.parse(s) : null; } catch (e) { a = null; }
    if (!Array.isArray(a)) return null;
    const G = a.filter((g) => g && typeof g === 'object').map((g) => ({ muni: String(g.muni == null ? '' : g.muni).trim(), brgys: (Array.isArray(g.brgys) ? g.brgys : []).map((b) => String(b == null ? '' : b).trim()).filter(Boolean) })).filter((g) => g.muni || g.brgys.length);
    return G.length ? G : null;
  }
  /** An LWPOLYLINE's parts: the groups before its first vertex (head), its vertices ({ x, y, b: bulge, w: a width of its own, g: its
      groups, those of the record }), the groups after them (tail: extrusion, extended data), closed or not. */
  function lwParts(r) {
    const k = r.findIndex((p, i) => i > 0 && p[0] === 10); if (k < 0) return null;
    const V = []; let i = k;
    for (; i < r.length; i++) { const c = r[i][0]; if (c === 10) V.push({ g: [r[i]] }); else if (V.length && (c === 20 || c === 91 || c === 40 || c === 41 || c === 42)) V[V.length - 1].g.push(r[i]); else break; }
    for (const v of V) { const gv = (c) => { const p = v.g.find((q) => q[0] === c); return p ? parseFloat(p[1]) || 0 : 0; }; v.x = gv(10); v.y = gv(20); v.b = gv(42); v.w = !!(gv(40) || gv(41)); }
    return { head: r.slice(0, k), V, tail: r.slice(i), closed: (parseInt(get(r, 70, '0'), 10) & 1) === 1 };
  }
  /** That LWPOLYLINE's groups (copies) with these points instead of its vertices, open (or closed). */
  const lwWith = (P, pts, closed) => [...P.head.map((p) => [p[0], p[0] === 90 ? I(pts.length) : p[0] === 70 ? I((parseInt(p[1], 10) & ~1) | (closed ? 1 : 0)) : p[1]]), ...pts.flatMap(([x, y]) => [[10, F(x)], [20, F(y)]]), ...P.tail.map((p) => [p[0], p[1]])];
  /** A copy of an entity with a handle of its own (without the reactors or extension dictionary of the one copied), added to model space. */
  function rowClone(d, r) { const c = stripGroups(r).map((p) => [p[0], p[1]]), k = c.findIndex((p) => p[0] === 5); if (k >= 0) c[k][1] = d.newHandle(); d.sec('ENTITIES').recs.push(c); return c; }
  /** How wide a name of the table is written (h: its height): the font's letters (arialW, with some room: the PDF's Helvetica is a little
      wider), never less than the estimate before (0.7 h a letter). src: its text in the template (bold when its font is). */
  const wOfRow = (s, h, src) => Math.max(String(s).length * h * 0.7, arialW(s, h, /\\f[^;|]*\|b1/i.test(src || '')) * 1.1);
  /** Sets an MTEXT's own code c (inserted after its height when it has none). */
  function mtextSet(r, c, v) { const k = mtextIdx(r, c); if (k >= 0) { r[k][1] = v; return; } const k40 = mtextIdx(r, 40); if (k40 >= 0) r.splice(k40 + 1, 0, [c, v]); }
  /** The model window a viewport shows, [x0, y0, x1, y1] (as step 6 of buildOne reads it). */
  const vpWin = (vp) => { const cx = num(vp, 17, 0) + num(vp, 12, 0), cy = num(vp, 27, 0) + num(vp, 22, 0), h = num(vp, 45, 0), w = h * num(vp, 40, 1) / (num(vp, 41, 1) || 1); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; };
  /** How much of [a, b] the intervals [p, q] cover. */
  const covLen = (iv, a, b) => { let y = a, L = 0; for (const [p, q] of iv.slice().sort((u, v) => u[0] - v[0])) { const s = Math.max(p, y), e = Math.min(q, b); if (e > s) { L += e - s; y = e; } } return L; };
  /** The table re-drawn for these places (groups: [{ muni, brgys }]); toks: the ROW_* fields' MTEXTs ({ r, src } each, from the fill).
      Returns { recs: the table's entities, w0: the viewports that show it, each with the window the template gave it } when done
      (rep.rowTable says what was drawn), else { why } (nothing changed). */
  function rowRedraw(d, S, toks, groups, rep) {
    const KM = ['ROW_MUNICIPALITY_1', 'ROW_MUNICIPALITY_2'], KB = [1, 2, 3, 4, 5, 6, 7].map((k) => `ROW_BARANGAY_${k}`), T0 = {}, no = (why) => ({ why });
    const ENT = d.sec('ENTITIES').recs, mod = ENT.filter((r) => owner(r) === S.modelH && (typ(r) === 'LINE' || typ(r) === 'LWPOLYLINE'));
    for (const k of [...KM, ...KB]) { // each field's text: its place, height and cell
      const L = toks.get(k) || []; if (L.length !== 1) return no(L.length ? `${k} is written more than once` : `${k} not found`);
      const { r, src } = L[0]; if ((src.match(/@@ROW_(?:BARANGAY|MUNICIPALITY)_\d@@/g) || []).length !== 1) return no(`${k} shares its text with another field`);
      const h = num(r, 40, 0), x = num(r, 10, NaN), y = num(r, 20, NaN), att = Math.min(9, Math.max(1, parseInt(get(r, 71, '1'), 10) || 1)), ci = (att - 1) % 3, ri = Math.floor((att - 1) / 3);
      if (!(h > 0) || !Number.isFinite(x) || !Number.isFinite(y)) return no(`${k} has no height or place`);
      const cy = y - (ri === 0 ? h / 2 : ri === 1 ? 0 : -h / 2), c = cellOf(mod, x + (ci === 0 ? 0.1 : ci === 2 ? -0.1 : 0) * h, cy); // (its middle, as it is drawn)
      if (!c) return no(`the cell of ${k} not found`);
      T0[k] = { r, src, h, x, y, ri, cy, c };
    }
    if (new Set(Object.values(T0).map((t) => t.r)).size !== KM.length + KB.length) return no('two fields in one text');
    // the body: the city / municipality column and the barangay column, one row under the other, from the first rows' top to the last's foot
    const M = KM.map((k) => T0[k].c), B = KB.map((k) => T0[k].c), W = B[0].x1 - B[0].x0;
    const top = B[0].y1, bot = B[6].y0, H = top - bot, rowH0 = H / 7, tx = Math.max(1e-6, W * 0.005), ty = Math.max(1e-6, rowH0 * 0.05), eq = (a, b, t) => Math.abs(a - b) <= t;
    if (!(W > 0 && H > 0)) return no('its rows not found');
    if (!B.every((c) => eq(c.x0, B[0].x0, tx) && eq(c.x1, B[0].x1, tx))) return no('its barangay rows are not one column');
    if (!eq(M[0].x0, M[1].x0, tx) || !eq(M[0].x1, M[1].x1, tx)) return no('its city / municipality cells are not one column');
    for (let i = 1; i < 7; i++) if (!eq(B[i].y1, B[i - 1].y0, ty)) return no('its barangay rows are not one under the other');
    if (!eq(M[0].y1, top, ty) || !eq(M[1].y0, bot, ty) || !eq(M[0].y0, M[1].y1, ty)) return no('its city / municipality cells are not beside the barangay rows');
    const mLeft = eq(M[0].x1, B[0].x0, tx); if (!mLeft && !eq(B[0].x1, M[0].x0, tx)) return no('its two columns are not side by side');
    const mx0 = M[0].x0, mx1 = M[0].x1, bx0 = B[0].x0, bx1 = B[0].x1, X0 = Math.min(mx0, bx0), X1 = Math.max(mx1, bx1), XC = mLeft ? bx0 : mx0;
    // its lines: those across the body taken out (with a short overshoot past the table's sides; a long part past them kept), the frame
    // and the column line kept; round the table, its frame's sides (upright) and its lines across (for its foot and top)
    const inner = [X0 + tx, bot + ty, X1 - tx, top - ty], far = Math.max(tx, 0.1 * (X1 - X0)), near = [X0 - tx, bot - 40 * rowH0, X1 + tx, top + 40 * rowH0];
    const kindOf = (a, b, bulge) => { // 'h': across the body; 'v': upright; 'o': elsewhere; 'x': slanted (or an arc) through the body
      if (bulge) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.abs(bulge) * L / 2; return Math.min(a[0], b[0]) - s < inner[2] && Math.max(a[0], b[0]) + s > inner[0] && Math.min(a[1], b[1]) - s < inner[3] && Math.max(a[1], b[1]) + s > inner[1] ? 'x' : 'o'; }
      if (Math.abs(b[1] - a[1]) < 0.01) return a[1] > inner[1] && a[1] < inner[3] && Math.min(a[0], b[0]) < inner[2] && Math.max(a[0], b[0]) > inner[0] ? 'h' : 'o';
      if (Math.abs(b[0] - a[0]) < 0.01) return 'v';
      return clipLine([a, b], inner).length ? 'x' : 'o';
    };
    const outside = (a, b) => { // the parts of a line across the body far past the table's sides, in its direction
      const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]), y = a[1], P = [];
      if (lo < X0 - far) P.push([lo, Math.min(hi, X0)]); if (hi > X1 + far) P.push([Math.max(lo, X1), hi]);
      return (b[0] >= a[0] ? P : P.reverse().map(([p, q]) => [q, p])).map(([p, q]) => [p, y, q, y]);
    };
    const boxOf = (r) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 1; i < r.length; i++) { const c = r[i][0]; if (c === 10 || c === 11) { const v = +r[i][1]; if (v < x0) x0 = v; if (v > x1) x1 = v; } else if (c === 20 || c === 21) { const v = +r[i][1]; if (v < y0) y0 = v; if (v > y1) y1 = v; } } return [x0, y0, x1, y1]; };
    const plan = [], ups = [], hs = [], protos = []; // (plan: what to change; ups: the upright lines, hs: the level ones; protos: the lines taken out)
    const seg = (a, b, k) => { if (k === 'v') ups.push([a[0], Math.min(a[1], b[1]), Math.max(a[1], b[1])]); else if (k !== 'x' && Math.abs(b[1] - a[1]) < 0.01) hs.push([a[1], Math.min(a[0], b[0]), Math.max(a[0], b[0])]); };
    for (const r of mod) {
      const bb = boxOf(r); if (!(bb[0] <= near[2] && bb[2] >= near[0] && bb[1] <= near[3] && bb[3] >= near[1])) continue;
      if (typ(r) === 'LINE') {
        const a = [num(r, 10, 0), num(r, 20, 0)], b = [num(r, 11, 0), num(r, 21, 0)], k = kindOf(a, b, 0);
        if (k === 'x') return no('a slanted line crosses its body');
        seg(a, b, k);
        if (k === 'h') { plan.push({ r, line: outside(a, b) }); protos.push({ r: r.map((p) => [p[0], p[1]]), x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]) }); }
        continue;
      }
      const P = lwParts(r); if (!P || P.V.length < 2) continue;
      if (num(r, 230, 1) < 0) { if (bb[0] <= inner[2] && bb[2] >= inner[0] && bb[1] <= inner[3] && bb[3] >= inner[1]) return no('a polyline of it is drawn mirrored'); continue; }
      const n = P.V.length, E = [];
      for (let i = 0; i < (P.closed ? n : n - 1); i++) { const a = P.V[i], b = P.V[(i + 1) % n]; E.push({ a: [a.x, a.y], b: [b.x, b.y], bu: a.b, k: kindOf([a.x, a.y], [b.x, b.y], a.b) }); }
      if (E.some((e) => e.k === 'x')) return no('a polyline with an arc or a slanted side crosses its body');
      E.forEach((e) => { if (!e.bu) seg(e.a, e.b, e.k); });
      const cutAt = E.findIndex((e) => e.k === 'h'); if (cutAt < 0) continue;
      if (P.V.some((v) => v.w)) return no('a polyline with widths of its own crosses its body');
      const order = P.closed ? [...E.slice(cutAt + 1), ...E.slice(0, cutAt + 1)] : E, runs = []; let cur = null;
      for (const e of order) for (const [x0, y0, x1, y1] of e.k === 'h' ? outside(e.a, e.b) : [[e.a[0], e.a[1], e.b[0], e.b[1]]]) {
        if (cur && Math.abs(cur[cur.length - 1][0] - x0) < 1e-9 && Math.abs(cur[cur.length - 1][1] - y0) < 1e-9) cur.push([x1, y1]); else runs.push(cur = [[x0, y0], [x1, y1]]);
      }
      if (P.closed && runs.length > 1) { const f = runs[0], l = runs[runs.length - 1]; if (Math.abs(l[l.length - 1][0] - f[0][0]) < 1e-9 && Math.abs(l[l.length - 1][1] - f[0][1]) < 1e-9) { runs.pop(); runs[0] = l.concat(f.slice(1)); } }
      plan.push({ r, P, runs });
      E.filter((e) => e.k === 'h').forEach((e) => protos.push({ r: r.map((p) => [p[0], p[1]]), x0: Math.min(e.a[0], e.b[0]), x1: Math.max(e.a[0], e.b[0]) }));
    }
    if (!protos.length) return no('no line across its body');
    const covered = (x) => { // the body's height covered by upright lines at x
      const L = ups.filter((u) => eq(u[0], x, tx) && u[2] > bot && u[1] < top).sort((p, q) => p[1] - q[1]); let y = bot + ty;
      for (const u of L) { if (u[1] > y) return false; y = Math.max(y, u[2]); } return y >= top - ty;
    };
    if (!covered(X0) || !covered(X1)) return no('its frame not found beside its body');
    if (!covered(XC)) return no('its column line not found');
    // the table's frame: its sides go on down from the body's foot to its foot (the lowest line right across the table they reach: the
    // TOTAL row's) and up from the body's top to its top (the title's)
    const down = (x, y0) => { let y = y0; for (;;) { const nx = ups.filter((u) => eq(u[0], x, tx) && u[2] >= y - ty && u[1] < y - ty); if (!nx.length) return y; y = Math.min(...nx.map((u) => u[1])); } };
    const upTo = (x, y0) => { let y = y0; for (;;) { const nx = ups.filter((u) => eq(u[0], x, tx) && u[1] <= y + ty && u[2] > y + ty); if (!nx.length) return y; y = Math.max(...nx.map((u) => u[2])); } };
    const reach = Math.max(down(X0, bot), down(X1, bot)), across = (y) => covLen(hs.filter((s) => eq(s[0], y, ty)).map((s) => [s[1], s[2]]), X0, X1) >= X1 - X0 - 2 * tx;
    const feet = hs.filter((s) => s[0] < bot - ty && s[0] >= reach - ty).map((s) => s[0]).filter(across);
    const fb = feet.length ? Math.min(...feet) : bot, ft = Math.max(top, Math.min(upTo(X0, top), upTo(X1, top)));
    // the sheets that show the whole table (their windows as the template has them)
    const shows = [];
    for (const L of S.layouts) {
      if (L.name === 'Model') continue;
      for (const vp of layoutEnts(d, S, L).filter((e) => typ(e) === 'VIEWPORT').slice(1)) { // (the first is the sheet itself)
        if (parseInt(get(vp, 69, '0'), 10) === 1 || !(num(vp, 40, 0) > 0) || !(num(vp, 41, 0) > 0) || !(num(vp, 45, 0) > 0)) continue;
        const w = vpWin(vp); if (w[0] <= X0 + tx && w[2] >= X1 - tx && w[1] <= fb + ty && w[3] >= ft - ty) shows.push({ vp, L, w });
      }
    }
    // the rows: each barangay of each city / municipality (one empty row for a city with none), as tall as the template's; past
    // ROW_LIMIT, the last says "+n MORE" (and its city / municipality "+k MORE" for the cities left out)
    const rows = []; groups.forEach((g, gi) => { if (g.brgys.length) g.brgys.forEach((b) => rows.push({ gi, b })); else rows.push({ gi, b: '' }); });
    let shown = rows, more = 0, moreM = 0;
    if (rows.length > ROW_LIMIT) {
      const hid = rows.slice(ROW_LIMIT - 1), gi = hid[0].gi; more = hid.filter((x) => x.b).length; moreM = new Set(hid.map((x) => x.gi).filter((g) => g !== gi)).size;
      shown = rows.slice(0, ROW_LIMIT - 1).concat([{ gi, b: more ? `+${more} MORE` : '' }]);
    }
    const n = shown.length, rowH = rowH0, nbot = top - n * rowH, dy = nbot - bot, cells = []; // (dy: how far the body's foot moves; down when it grows)
    shown.forEach((x, i) => { const c = cells[cells.length - 1]; if (c && c.gi === x.gi) c.n++; else cells.push({ gi: x.gi, i0: i, n: 1, name: groups[x.gi].muni }); });
    if (moreM) { const c = cells[cells.length - 1]; c.name = `${c.name ? `${c.name} ` : ''}+${moreM} MORE`; }
    // now the changes: the lines across the body out
    const drop = new Set();
    for (const p of plan) {
      if (p.line) { if (!p.line.length) { drop.add(p.r); continue; } p.line.forEach(([x0, y0, x1, y1], i) => { const c = i ? rowClone(d, p.r) : p.r; setFirst(c, 10, F(x0)); setFirst(c, 20, F(y0)); setFirst(c, 11, F(x1)); setFirst(c, 21, F(y1)); }); continue; }
      if (!p.runs.length) { drop.add(p.r); continue; }
      const g0 = lwWith(p.P, p.runs[0]); p.runs.slice(1).forEach((run) => rowClone(d, lwWith(p.P, run))); p.r.length = 0; p.r.push(...g0);
    }
    // the stretch at the body's foot: a point of the table at or under it moves by dy; one in the body stays (when the body gets
    // shorter, one in the part it gives up goes to its new foot); the fields' texts are placed below, the new lines drawn after
    if (dy) {
      const fy = (y) => (y <= bot + ty ? y + dy : dy > 0 && y < nbot ? nbot : y), inT = (x, y) => x >= X0 - tx && x <= X1 + tx && y >= fb - ty && y <= ft + ty;
      const skip = new Set(Object.values(T0).map((t) => t.r)), kids = new Map();
      for (const r of ENT) { const ow = owner(r); if (ow && ow !== S.modelH) (kids.get(ow) || kids.set(ow, []).get(ow)).push(r); }
      for (const r of ENT.slice()) {
        if (drop.has(r) || skip.has(r) || owner(r) !== S.modelH || String(get(r, 67, '0')).trim() === '1') continue;
        const t = typ(r);
        if (t === 'LINE') {
          const x0 = num(r, 10, 0), y0 = num(r, 20, 0), x1 = num(r, 11, 0), y1 = num(r, 21, 0); if (!inT(x0, y0) || !inT(x1, y1)) continue;
          const a = fy(y0), b = fy(y1); if (Math.abs(x1 - x0) < 1e-9 && Math.abs(b - a) < 1e-9) { drop.add(r); continue; } // (a line of the part given up)
          setFirst(r, 20, F(a)); setFirst(r, 21, F(b)); continue;
        }
        if (t === 'LWPOLYLINE') {
          const P = lwParts(r); if (!P || !P.V.length || !P.V.every((v) => inT(v.x, v.y))) continue;
          const pts = P.V.map((v) => [v.x, fy(v.y)]);
          P.V.forEach((v, i) => { const g20 = v.g.find((q) => q[0] === 20); if (g20) g20[1] = F(pts[i][1]); });
          const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9, uniq = pts.filter((p, i) => !i || !same(p, pts[i - 1]));
          if (P.closed && uniq.length > 1 && same(uniq[0], uniq[uniq.length - 1])) uniq.pop();
          if (uniq.length < 2) { drop.add(r); continue; }
          if (uniq.length < pts.length && !P.V.some((v) => v.b || v.w)) { const g = lwWith(lwParts(r), uniq, P.closed && uniq.length > 2); r.length = 0; r.push(...g); }
          continue;
        }
        const x = num(r, 10, NaN), y = num(r, 20, NaN); // (a text, a block…: by where it is)
        if (!Number.isFinite(x) || !Number.isFinite(y) || !inT(x, y) || y > bot + ty) continue;
        if (shiftRec(r, 0, dy)) (kids.get(get(r, 5)) || []).forEach((k) => shiftRec(k, 0, dy));
      }
    }
    // the new row lines
    const lineAt = (pr, x0, x1, y) => { if (typ(pr.r) === 'LINE') { const c = rowClone(d, pr.r); setFirst(c, 10, F(x0)); setFirst(c, 20, F(y)); setFirst(c, 11, F(x1)); setFirst(c, 21, F(y)); return; } rowClone(d, lwWith(lwParts(pr.r), [[x0, y], [x1, y]])); };
    const protoIn = (a, b) => protos.find((p) => p.x0 < b - tx && p.x1 > a + tx), pB = protoIn(bx0, bx1) || protos[0], pM = protoIn(mx0, mx1) || pB;
    for (let i = 1; i < n; i++) { const y = top - i * rowH; lineAt(pB, bx0, bx1, y); if (shown[i].gi !== shown[i - 1].gi) lineAt(pM, mx0, mx1, y); } // (a city / municipality's cell over its own rows)
    const hScale = (src, f) => src.replace(/\\H(\d+(?:\.\d+)?);/g, (m, v) => `\\H${F(+v * f)};`); // (a height written in the text, as the text's)
    const tB = [];
    shown.forEach((x, i) => { // a barangay in its row, from the template's place in its row (the first row's for a row the template has not)
      const t = i < 7 ? T0[KB[i]] : T0[KB[0]], r = i < 7 ? t.r : rowClone(d, t.r);
      let h = t.h * Math.min(1, rowH / rowH0); const avail = bx1 - t.x - h * 0.3, wid = (hh) => wOfRow(x.b, hh, t.src); // (a long name smaller, as before)
      if (avail > 0 && wid(h) > avail) h = Math.max(t.h * ROW_MIN, h * avail / wid(h));
      const off0 = (t.cy - (t.c.y0 + t.c.y1) / 2) * h / t.h, room = Math.max(0, (rowH - h) / 2), off = Math.max(-room, Math.min(room, off0)), yc = top - (i + 0.5) * rowH + off;
      setText(r, hScale(t.src, h / t.h).replace(/@@ROW_BARANGAY_\d@@/, () => mtextEsc(x.b)));
      shiftRec(r, 0, yc + (t.ri === 0 ? h / 2 : t.ri === 1 ? 0 : -h / 2) - num(r, 20, 0)); mtextSet(r, 40, F(h)); mtextSet(r, 41, F(Math.max(num(r, 41, 0) || 0, avail, wid(h)))); // (its box never narrower than its name: one line)
      tB.push(+h.toFixed(4));
    });
    const tM = [];
    cells.forEach((c, j) => { // a city / municipality in the middle of its cell
      const t = j < 2 ? T0[KM[j]] : T0[KM[0]], r = j < 2 ? t.r : rowClone(d, t.r), cellH = c.n * rowH;
      let h = t.h * Math.min(1, cellH / rowH0); const avail = mx1 - mx0 - h * 0.6, wid = (hh) => wOfRow(c.name, hh, t.src);
      if (avail > 0 && wid(h) > avail) h = Math.max(t.h * ROW_MIN, h * avail / wid(h));
      setText(r, hScale(t.src, h / t.h).replace(/\\pxq[lrjd];/g, '\\pxqc;').replace(/@@ROW_MUNICIPALITY_\d@@/, () => mtextEsc(c.name)));
      shiftRec(r, (mx0 + mx1) / 2 - num(r, 10, 0), top - (c.i0 + c.n / 2) * rowH - num(r, 20, 0)); mtextSet(r, 71, I(5)); mtextSet(r, 40, F(h)); mtextSet(r, 41, F(Math.max(avail, wid(h))));
      tM.push(+h.toFixed(4));
    });
    for (let i = n; i < 7; i++) drop.add(T0[KB[i]].r); // (the template's texts of the rows not drawn)
    if (cells.length < 2) drop.add(T0[KM[1]].r);
    if (drop.size) { let w = 0; for (const r of ENT) if (!drop.has(r)) ENT[w++] = r; ENT.length = w; } // (in place: the template's structure keeps this list)
    // the sheets that showed the whole table show all of it: a window the table no longer fits is widened down from its top edge (zoomed
    // out: its view taller and as much wider, the viewport's size on the sheet kept), the table as far below the window's top as the
    // template has it and as far across, a margin under it (the template's, at most ROW_MARGIN of the window)
    const nfb = fb + dy, w0 = new Map(), views = [];
    for (const { vp, L, w } of shows) {
      const wh = w[3] - w[1], mB = Math.max(0, Math.min(ROW_MARGIN, (fb - w[1]) / wh));
      const s = nfb < w[1] + mB * wh - 1e-9 ? Math.max(1, (w[3] - nfb) / (wh * (1 - mB))) : 1;
      if (s > 1) {
        const h1 = wh * s, tcx = (X0 + X1) / 2, cx1 = tcx + ((w[0] + w[2]) / 2 - tcx) * s, cy1 = w[3] - h1 / 2;
        setFirst(vp, 45, F(h1)); setFirst(vp, 12, F(cx1 - num(vp, 17, 0))); setFirst(vp, 22, F(cy1 - num(vp, 27, 0)));
      }
      w0.set(vp, w); views.push({ sheet: L.name, zoom: +s.toFixed(4) });
    }
    // the table's entities (step 6 moves them with its sheet), and what was drawn
    const recs = new Set(), inN = (x, y) => x >= X0 - tx && x <= X1 + tx && y >= Math.min(nfb, fb) - ty && y <= ft + ty;
    for (const r of ENT) {
      if (owner(r) !== S.modelH || String(get(r, 67, '0')).trim() === '1') continue;
      const t = typ(r), P = t === 'LWPOLYLINE' ? lwParts(r) : null, pts = t === 'LINE' ? [[num(r, 10, NaN), num(r, 20, NaN)], [num(r, 11, NaN), num(r, 21, NaN)]] : P ? P.V.map((v) => [v.x, v.y]) : [[num(r, 10, NaN), num(r, 20, NaN)]];
      if (pts.length && pts.every(([x, y]) => inN(x, y))) recs.add(r);
    }
    rep.rowTable = { redrawn: true, rows: n, cities: cells.map((c) => ({ name: c.name, rows: c.n })), more, rowH: +rowH.toFixed(4), textH: tB, cityH: tM,
      body: [X0, nbot, X1, top].map((v) => +v.toFixed(4)), frame: [X0, nfb, X1, ft].map((v) => +v.toFixed(4)), grown: +(-dy).toFixed(4), column: +XC.toFixed(4), views };
    return { recs, w0 };
  }
  /* ---------------- (templates, As-plan kit) a template's kit, and its starting kit (stage10 B2; B3: the admin downloads it, edits it in AutoCAD and
     loads it back). The app's own blocks (G-ESAA …) are the template's when it has one of that name (defineBlock, copyBlock and fillBlocks keep it), so the
     starting kit carries them too, for the drafter to restyle. ---------------- */
  /** (templates, As-plan kit) a sheet taken out of the drawing (a template's STYLE KEY: the drafter's, not the plan's). The drawing's active sheet (its block
      *Paper_Space, its entities in ENTITIES: AutoCAD saves the tab last open so) cannot go as the others do: the first other sheet in tab order is made the
      active one first (its entities moved to ENTITIES under *Paper_Space, its own block taken out). The drawing's only sheet stays. → its structure after */
  function dropSheet(d, S, L) {
    const brec = S.br.get(L.brh); if (!brec) return S;
    if (get(brec, 2) !== '*Paper_Space') { removeLayout(d, S, L); return structure(d); }
    const X = S.layouts.filter((x) => x !== L && S.br.get(x.brh) && /^\*Paper_Space\d+$/.test(get(S.br.get(x.brh), 2))).sort((a, b) => num(a.rec, 71, 0) - num(b.rec, 71, 0))[0];
    if (!X) return S;
    const pH = get(brec, 5), xbr = S.br.get(X.brh), xH = get(xbr, 5), xn = get(xbr, 2);
    removeHandles(d, new Set(layoutEnts(d, S, L).map(handleOf).filter(Boolean))); // (the sheet's own entities, and what they own)
    const xb = structure(d).blocks.get(xn), mv = xb ? xb.ents.slice() : [], mvS = new Set(mv), E = d.sec('ENTITIES').recs;
    d.sec('BLOCKS').recs = d.sec('BLOCKS').recs.filter((r) => !mvS.has(r));
    for (const r of mv) { // (X's entities: paper space's own now)
      let g = 0; for (let i = 1; i < r.length; i++) { const [c, v] = r[i]; if (c === 102) { g = String(v).startsWith('{') ? 1 : 0; continue; } if (c === 330 && !g) { if (v === xH) r[i][1] = pH; break; } }
      if (!r.some((p, i) => i > 0 && p[0] === 67)) { const k = r.findIndex((p, i) => i > 0 && p[0] === 100 && p[1] === 'AcDbEntity'); if (k > 0) r.splice(k + 1, 0, [67, I(1)]); }
      E.push(r);
    }
    setFirst(brec, 340, get(X.rec, 5)); { const ks = X.rec.map((p, i) => (p[0] === 330 ? i : -1)).filter((i) => i > 0); if (ks.length) X.rec[ks[ks.length - 1]][1] = pH; }
    removeHandles(d, new Set([get(L.rec, 5), xH])); // (the sheet's layout; X's old block record, its BLOCK and ENDBLK)
    const tb = d.sec('TABLES').recs.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'BLOCK_RECORD'); if (tb) setFirst(tb, 70, I(Math.max(0, parseInt(get(tb, 70, '1'), 10) - 1)));
    d.index(); return structure(d);
  }
  /** (templates, As-plan kit) the style today's texts of a kit text kind are written in on this template (PLAN_KIT.text's source; the look's when it has
      one, as the Out writers do); null: the app's Arial (an MTEXT's font codes) */
  const kitSrc = (S, src, LOOK) => { if (LOOK && LOOK.style) return LOOK.style; const has = (n) => (S.styles.has(n) ? n : null); return src === 'arial' ? has('arial') || has('Standard') : src === 'latlong' ? has('样式 1') || has('Standard') : src === 'standard' ? has('Standard') : null; };
  /** (templates, As-plan kit) a kit layer's starting look on this template: { color, lt, lw }: today's (an aerial cable's line type the template's DASHED or
      AERCA, else its cable layer's; the roads' their layer's; the grid's its layer's line type and weight), or what a client's finished plan taught for its kind (LOOK.kinds[learn]: its colour, line
      type when the template has it, weight) */
  function kitToday(d, S, nm, LOOK) {
    const k = PLAN_KIT.layers.find((x) => x[0] === nm), lay = (n, f) => (S.layers.has(n) ? n : f || '0'), Lr = (n) => S.layers.get(n) || null; let [, color, lt, lw] = k;
    if (/^PLAN CABLE AE/.test(nm)) { const r = Lr(lay('PROPOSED FOC AERIAL 6 CORE', 'Proposed foc aerial')); lt = ['DASHED', 'AERCA'].find((n) => S.ltypes.has(n)) || (r && get(r, 6)) || 'Continuous'; }
    if (nm === 'PLAN ROAD') { const r = Lr(lay('ROAD PAVEMENT')); if (r) { color = Math.abs(parseInt(get(r, 62, '7'), 10) || 7); lt = String(get(r, 6, 'Continuous')); lw = parseInt(get(r, 370, '-3'), 10); if (!Number.isFinite(lw)) lw = -3; } }
    if (nm === 'PLAN GRID') { const r = Lr(lay('GRIDS')); if (r) { lt = String(get(r, 6, 'Continuous')); lw = parseInt(get(r, 370, '-3'), 10); if (!Number.isFinite(lw)) lw = -3; } } // (its colour the app's, 6; its line type and weight its layer's)
    const q = LOOK && LOOK.kinds && k[5] ? LOOK.kinds[k[5]] : null;
    if (q && typeof q === 'object') { const c = parseInt(q.color, 10), w = +q.lw; if (c >= 1 && c <= 255) color = c; if (typeof q.lt === 'string' && S.ltypes.has(q.lt)) lt = q.lt; if (q.lw != null && q.lw !== '' && Number.isFinite(w) && w >= 0 && w <= 211) lw = LW_SNAP.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a), 0); }
    return { color, lt: S.ltypes.has(lt) ? lt : 'Continuous', lw };
  }
  /** (templates, As-plan kit) a kit text style's starting look: { src: the style whose font it takes, h: its height (printed mm, annotative; 0 the app's) }:
      today's (kitSrc, 0), or what a client's finished plan taught for its kind (LOOK.kinds[learn]: its style when the template has it, its printed mm) */
  const kitStart = (d, S, LOOK, src, learn) => { const q = LOOK && LOOK.kinds && learn ? LOOK.kinds[learn] : null, sr = q && typeof q.style === 'string' ? styleRec(d, q.style) : null, mm = q ? +q.mm : 0;
    return { src: sr ? String(get(sr, 2)) : kitSrc(S, src, LOOK), h: Number.isFinite(mm) && mm > 0 && mm < 50 ? mm : 0 }; };
  /** (templates, As-plan kit) the APPID a name of xdata needs (AcadAnnotative), added once; false: the drawing has no APPID table */
  function appidAdd(d, name) {
    const T = d.sec('TABLES').recs; if (T.some((r) => typ(r) === 'APPID' && String(get(r, 2, '')).toUpperCase() === name.toUpperCase())) return true;
    const tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'APPID'); if (!tb) return false;
    const last = T.reduce((k, x, i) => (typ(x) === 'APPID' ? i : k), T.indexOf(tb)); T.splice(last + 1, 0, [[0, 'APPID'], [5, d.newHandle()], [330, get(tb, 5)], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbRegAppTableRecord'], [2, name], [70, I(0)]]);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1)); d.index(); return true;
  }
  /** (templates, As-plan kit) a kit text style added: the font of style src (its file, big font and TrueType family / flags; null: Arial), height h (0: the
      app's own sizes), width factor 1, not slanted; annotative (ann), so a height the drafter gives is the printed height in mm */
  function kitStyleAdd(d, S, name, src, ann, h) {
    const T = d.sec('TABLES').recs, tb = T.find((r) => typ(r) === 'TABLE' && get(r, 2) === 'STYLE'), s0 = src ? styleRec(d, src) : null; if (!tb) return null;
    const r = [[0, 'STYLE'], [5, d.newHandle()], [330, get(tb, 5)], [100, 'AcDbSymbolTableRecord'], [100, 'AcDbTextStyleTableRecord'], [2, name], [70, I(0)], [40, F(h || 0)], [41, '1.0'], [50, '0.0'], [71, I(0)], [42, '2.5'], [3, s0 ? String(get(s0, 3, '')) : 'arial.ttf'], [4, s0 ? String(get(s0, 4, '')) : '']];
    const ka = s0 ? s0.findIndex((p) => p[0] === 1001 && String(p[1]).trim() === 'ACAD') : -1;
    if (ka > 0) { r.push([1001, 'ACAD']); for (let i = ka + 1; i < s0.length && s0[i][0] !== 1001; i++) r.push([s0[i][0], s0[i][1]]); } else if (!s0) r.push([1001, 'ACAD'], [1000, 'Arial'], [1071, I(34)]);
    if (ann) r.push([1001, 'AcadAnnotative'], [1000, 'AnnotativeData'], [1002, '{'], [1070, I(1)], [1070, I(1)], [1002, '}']);
    const last = T.reduce((k, x, i) => (typ(x) === 'STYLE' ? i : k), T.indexOf(tb)); T.splice(last + 1, 0, r);
    setFirst(tb, 70, I(parseInt(get(tb, 70, '0'), 10) + 1)); d.index(); S.styles.add(name); return name;
  }
  /** (templates, As-plan kit) a line of text cut at its spaces into lines of at most n letters */
  const wrapN = (s, n) => { const out = []; let ln = ''; for (const w of String(s).split(' ')) { if (ln && ln.length + w.length + 1 > n) { out.push(ln); ln = w; } else ln = ln ? `${ln} ${w}` : w; } if (ln) out.push(ln); return out; };
  const KEY_SAMPLE = { 'PLAN POLE DETAILS': 'CC-9001 · 7.5M', 'PLAN POLE NUMBER': '12', 'PLAN LAT LONG': '7.106531 125.600214', 'PLAN ID': 'NAP-01', 'PLAN SPAN LENGTH': '36m', 'PLAN CABLE LABEL': 'PROP. 12C FOC', 'PLAN LOOP': '20m LOOP', 'PLAN CLOSURE': 'PROPOSED CLOSURE', 'PLAN SITE': 'DEMOSITE', 'PLAN ATTACHMENT': 'SG · HG', 'PLAN STREET': 'DEMO STREET', 'PLAN LANDMARK': 'DEMO SCHOOL', 'PLAN NOTE': 'A NOTE', 'PLAN TABLE': 'QUANTITY 12', 'PLAN LEGEND': 'DEMO RTA', 'PLAN SHEET NAME': 'A-1', 'PLAN KEY MAP NAME': 'B-2', 'PLAN VICINITY MAP': 'DEMO ROAD', 'PLAN DETAIL': 'RISER DETAIL', 'PLAN REFERENCE': 'DEMO FDT-01' }; // (made up)
  /** (templates, As-plan kit) the STYLE KEY sheet (as the CEF template's): a copy of the GEO sheet's paper (its own viewport kept, nothing else of it), the
      last tab, on layer PLAN STYLE KEY: each kit text style by name with a sample in it, its font and height and what it writes; each kit layer with a line
      on it (BYLAYER) and what it draws; each symbol's block with a sample insert and what it is; how the app uses them. → the structure after */
  function keySheet(d, S, name) {
    const G = S.layouts.find((L) => L.name === 'GEO'); if (!G) return S;
    const bx = []; for (const r of layoutEnts(d, S, G)) { const t = typ(r); if (t === 'VIEWPORT') continue; // (where the GEO sheet draws: its frame and title block)
      if (t === 'INSERT') { const b = S.blocks.get(get(r, 2)); if (!b) continue; const ix = num(r, 10, 0), iy = num(r, 20, 0), sx = num(r, 41, 1) || 1, sy = num(r, 42, sx) || 1, b0 = num(b.begin, 10, 0), b1 = num(b.begin, 20, 0);
        for (const e of b.ents) { const q = entBoxP(e); if (q) bx.push([ix + (q[0] - b0) * sx, iy + (q[1] - b1) * sy, ix + (q[2] - b0) * sx, iy + (q[3] - b1) * sy].map(Number)); } }
      else { const q = entBoxP(r); if (q) bx.push(q); } }
    let pg = bx.length ? [Math.min(...bx.map((q) => Math.min(q[0], q[2]))), Math.min(...bx.map((q) => Math.min(q[1], q[3]))), Math.max(...bx.map((q) => Math.max(q[0], q[2]))), Math.max(...bx.map((q) => Math.max(q[1], q[3])))] : null;
    if (!pg || !(pg[2] - pg[0] > 0) || !(pg[3] - pg[1] > 0) || !pg.every(Number.isFinite)) { const l = [num(G.rec, 10, 0), num(G.rec, 20, 0), num(G.rec, 11, 420), num(G.rec, 21, 297)]; pg = l[2] > l[0] && l[3] > l[1] ? l : [0, 0, 420, 297]; }
    const pw = pg[2] - pg[0], ph = pg[3] - pg[1], uMm = Math.max(pw, ph) / Math.max(num(G.rec, 44, 420), num(G.rec, 45, 297), 1) || 1, u = Math.min(pw / 410, ph / 287) || uMm, ox = pg[0] + (pw - 410 * u) / 2, oy = pg[1] + (ph - 287 * u) / 2;
    const P = (x, y) => [ox + x * u, oy + y * u];
    cloneLayout(d, S, G, 'STYLE KEY'); S = structure(d); let L = S.layouts.find((x) => x.name === 'STYLE KEY');
    const ents = layoutEnts(d, S, L), vps = ents.filter((e) => typ(e) === 'VIEWPORT'), vp1 = vps.find((e) => parseInt(get(e, 69, '0'), 10) === 1) || vps[0] || null;
    removeHandles(d, new Set(ents.filter((e) => e !== vp1).map(handleOf).filter(Boolean))); S = structure(d); L = S.layouts.find((x) => x.name === 'STYLE KEY');
    setIn(L.rec, 'AcDbLayout', 71, I(Math.max(0, ...S.layouts.filter((x) => x !== L).map((x) => num(x.rec, 71, 0))) + 1)); // (the last tab)
    if (vp1) setIn(L.rec, 'AcDbLayout', 331, get(vp1, 5)); else { const k = L.rec.findIndex((p) => p[0] === 331); if (k > 0) L.rec.splice(k, 1); }
    if (vp1 && !S.layers.has(String(get(vp1, 8, '0')))) setFirst(vp1, 8, '0'); // (its paper's viewport on layer 0 when its own is not in the drawing)
    if (!(num(L.rec, 140, 0) - num(L.rec, 48, 0) > 1 && num(L.rec, 141, 0) - num(L.rec, 49, 0) > 1)) [[48, pg[0]], [49, pg[1]], [140, pg[2]], [141, pg[3]]].forEach(([c, v]) => setIn(L.rec, 'AcDbPlotSettings', c, F(v))); // (its plot window the GEO sheet's paper, for the app's PDF printer)
    const KL = 'PLAN STYLE KEY'; addLayer(d, S, KL, 7); S = structure(d); L = S.layouts.find((x) => x.name === 'STYLE KEY');
    const po = paperOut(d, S, L, Out), K = kitRead(d), lts0 = parseFloat((d.headerVar('$LTSCALE') || [0, '1'])[1]) || 1;
    const tx = (s, x, y, h, o2) => po.text(KL, ...P(x, y), h * u, s, { style: 'Standard', ...(o2 || {}) }), hl = (x0, x1, y) => po.lwpoly(KL, [P(x0, y), P(x1, y)], {});
    po.lwpoly(KL, [P(2, 2), P(408, 2), P(408, 285), P(2, 285)], { closed: true });
    tx(`G-eSAA AS-PLAN TEMPLATE${name ? ` (${name})` : ''} - STYLE KEY`, 8, 274, 5); // (name: the template's, when given)
    ['The app draws each kind of text, line and symbol of the as-plan in the text style, layer or block of its name below. Edit them in AutoCAD as your',
      'standard and keep their names; one deleted: the app draws that kind as before. The app leaves this sheet out of the plans.'].forEach((s, i) => tx(s, 8, 267 - i * 3.6, 1.9));
    let y = 255; tx('TEXT STYLES', 8, y, 2.8); y -= 3;
    [['NAME', 8], ['SAMPLE', 60], ['FONT', 102], ['HEIGHT', 128], ['WHAT IT WRITES', 148]].forEach(([s, x]) => tx(s, x, y - 3.4, 1.5)); y -= 5; hl(8, 204, y);
    for (const [nm, , what] of PLAN_KIT.text) {
      const k = K.text[nm]; tx(nm, 8, y - 4.2, 1.6);
      if (k) { const hs = k.annot && k.h > 0 ? Math.min(k.h, 4.5) : 2.5; po.text(KL, ...P(60, y - 5.2), hs * u, KEY_SAMPLE[nm] || 'AaBb 123', { style: k.style, ...(Math.abs(k.wf - 1) > 1e-9 ? { wf: k.wf } : {}), ...(k.obl ? { obl: k.obl } : {}) });
        tx(String(k.font.file || '-'), 102, y - 4.2, 1.4); if (k.boldF) tx(`bold: ${k.boldF.file}`, 102, y - 6.2, 1.1); tx(k.h > 0 ? (k.annot ? `${+k.h.toFixed(2)} mm` : `${+k.h.toFixed(3)} m`) : '0 (the app\'s)', 128, y - 4.2, 1.4); }
      wrapN(what, 56).slice(0, 3).forEach((s, i) => tx(s, 148, y - 2.5 - i * 2.0, 1.25)); y -= 7.2; hl(8, 204, y);
    }
    y -= 4; ['Height: an annotative style\'s is the printed height in mm on the GEO sheets (its Paper Text Height); else metres on the plan (a table\'s: the',
      'paper\'s units); 0: the app\'s own sizes. Each kind keeps its texts\' proportions (its largest that high). A font: bold and italic parts stay so (TrueType).',
      'Lines: on the layer of their kind, BYLAYER (its colour, line type, weight; a Default weight: each cable its size\'s). Symbols: the blocks by name;',
      'the app makes its own (G-ESAA ...) only where the template has none of that name.'].forEach((s, i) => tx(s, 8, y - i * 2.6, 1.3));
    y = 255; tx('LAYERS', 214, y, 2.8); y -= 3;
    [['NAME', 214], ['SAMPLE', 262], ['WHAT IT DRAWS', 288]].forEach(([s, x]) => tx(s, x, y - 3.4, 1.5)); y -= 5; hl(214, 402, y);
    for (const [nm, , , , what] of PLAN_KIT.layers) {
      const Ly = K.layers[nm]; tx(Ly ? Ly.name : nm, 214, y - 3.6, 1.5);
      if (Ly) { const r = po.lwpoly(Ly.name, [P(262, y - 3.1), P(284, y - 3.1)], {}), lr = d.sec('TABLES').recs.find((q) => typ(q) === 'LTYPE' && String(get(q, 2, '')).toUpperCase() === String(Ly.lt).toUpperCase()), pl = lr ? Math.abs(num(lr, 40, 0)) : 0;
        if (r && pl > 0) { const k8 = r.findIndex((q, i) => i > 0 && q[0] === 8); r.splice(k8 + 1, 0, [48, F(22 * u / 5 / pl / lts0)]); } } // (its dashes seen: five on the line)
      wrapN(what, 62).slice(0, 2).forEach((s, i) => tx(s, 288, y - 2.4 - i * 2.0, 1.25)); y -= 6.2; hl(214, 402, y);
    }
    y -= 8; tx('SYMBOLS (BLOCKS)', 214, y, 2.8); y -= 3;
    PLAN_KIT.sym.forEach(([nm, what], i) => {
      const x0 = 214 + (i % 3) * 63, y0 = y - Math.floor(i / 3) * 10.4, has = S.blocks.has(nm);
      if (has) { const bb = blockBoxA(S, nm, 0) || blockBox(S, nm, 0), sz = bb ? Math.max(bb[2] - bb[0], bb[3] - bb[1]) : 0; po.insert(KL, nm, ...P(x0 + 4.5, y0 - 5.2), { scale: 8 * u / (sz > 1e-9 ? sz : 1), center: !!bb }); }
      else tx('-', x0 + 3.5, y0 - 5.8, 1.6);
      tx(nm, x0 + 10, y0 - 3.3, 1.35); wrapN(has ? what : `${what} (not in this template)`, 40).slice(0, 2).forEach((s, j) => tx(s, x0 + 10, y0 - 5.5 - j * 1.9, 1.1));
    });
    return structure(d);
  }
  /** (templates, As-plan kit) GeDxfTpl.withKit(seedText[, { key, name }]) → DXF text: the template with every kit entry it lacks added with today's look (each
      PLAN_KIT text style: the font today's texts of its kind take, height 0, width factor 1, annotative; each kit layer: today's colour, line type and
      weight; a kind a client's finished plan taught (G-ESAA_LOOK.kinds): as taught; the app's own blocks: G-ESAA EXISTING GT POLE, PULL-OFF, CROSS-OVER,
      ODC, TELCO ARM and its R, P-BTS when it has an X-BTS), and a STYLE KEY sheet (the last tab; made again when it has one; key: false, none; name: the
      template's, in its title). Nothing else changes: a plan drawn on it looks as on the template (its lines BYLAYER on the kit's layers). Run again:
      nothing added twice. Throws as build does for a drawing that is not a prepared seed. */
  function withKit(seedText, o) {
    o = o || {}; centerCache.clear();
    const d = new Doc(String(seedText)); let S = structure(d);
    if (!S.layouts.some((L) => L.name === 'GEO')) throw new Error('This is not the G-eSAA drawing template: it has no GEO sheet');
    if (!/@@\w+@@/.test(seedText)) throw new Error('This drawing template has no @@ fields: load the prepared seed (G-eSAA_seed…dxf), not the original template');
    const LOOK = seedText.indexOf('G-ESAA_LOOK') >= 0 ? lookOf(d, S) : null; if (LOOK) d.look = LOOK; // (the app's blocks made as a plan on it makes them: their texts in the look's style)
    fillBlocks(d, S, [{ name: GT_DISC, icon: GT_DISC_ICON }]); S = structure(d);
    for (const [nm, polys] of Object.entries(JN_POLYS)) defineBlock(d, S, nm, polys);
    { const B = odcIso(); defineBlock(d, S, ODC_BLOCK, B.polys, B.texts); }
    if (!S.blocks.has(TA_BLOCK) || !S.blocks.has(`${TA_BLOCK} R`)) { const bs = LOOK && LOOK.style ? 'G-ESAA BOLD' : addBoldStyle(d, S, 'G-ESAA BOLD'); [false, true].forEach((f) => { const B = telcoArmTop(f, bs); defineBlock(d, S, TA_BLOCK + (f ? ' R' : ''), B.polys, B.texts, B.solids); }); }
    if (S.blocks.has('X-BTS') && !S.blocks.has('G-ESAA P-BTS') && copyBlock(d, S, 'X-BTS', 'G-ESAA P-BTS', () => true)) { S = structure(d); // (red, as the plan makes it)
      for (const e of S.blocks.get('G-ESAA P-BTS').ents) { if (typ(e) === 'ATTDEF') continue; const k = e.findIndex((q) => q[0] === 62); if (k >= 0) e[k][1] = I(1); else e.splice(e.findIndex((q) => q[0] === 8) + 1, 0, [62, I(1)]); } }
    delete d.look; S = structure(d);
    const ann = appidAdd(d, 'AcadAnnotative');
    for (const [nm, src, , , learn] of PLAN_KIT.text) if (!styleRec(d, nm)) { const st = kitStart(d, S, LOOK, src, learn); kitStyleAdd(d, S, nm, st.src, ann, ann ? st.h : 0); if (LOOK && LOOK.style && LOOK.bold && !styleRec(d, `${nm} B`)) kitStyleAdd(d, S, `${nm} B`, LOOK.bold, ann, ann ? st.h : 0); } // (a look's bold style: each its bold one, '<style> B')
    const LU = new Set([...S.layers.keys()].map((n) => String(n).toUpperCase()));
    for (const [nm] of PLAN_KIT.layers) { if (LU.has(nm.toUpperCase())) continue; const t = kitToday(d, S, nm, LOOK); addLayer(d, S, nm, t.color); const r = S.layers.get(nm); setFirst(r, 6, t.lt);
      if (!setFirst(r, 370, I(t.lw))) { const k6 = r.findIndex((p, i) => i > 0 && p[0] === 6); r.splice(k6 > 0 ? k6 + 1 : r.length, 0, [370, I(t.lw)]); } }
    S = structure(d); const old = S.layouts.find((L) => L.name === 'STYLE KEY'); if (old) S = dropSheet(d, S, old);
    if (o.key !== false) S = keySheet(d, S, String(o.name || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 60));
    return d.text();
  }
  /** (templates, As-plan kit) GeDxfTpl.kitOf(seedText) → what a template has of the kit: { text: [{ name, has, font (its file), bold (its bold style's font file,
      '<style> B'; null: none), h, annotative, wf, obl, what }],
      layers: [{ name, has, color, lt, lw (1/100 mm; -3 Default), what }], sym: [{ name, has, what }] } (an entry it lacks: has false, today's look) */
  function kitOf(seedText) {
    const d = new Doc(String(seedText)), S = structure(d), K = kitRead(d), LOOK = String(seedText).indexOf('G-ESAA_LOOK') >= 0 ? lookOf(d, S) : null, r4 = (v) => +(+v).toFixed(4);
    return {
      text: PLAN_KIT.text.map(([nm, src, what, , learn]) => { const k = K.text[nm]; if (k) return { name: k.style, has: true, font: k.font.file, bold: k.boldF ? k.boldF.file : null, h: r4(k.h), annotative: k.annot, wf: r4(k.wf), obl: r4(k.obl), what };
        const st = kitStart(d, S, LOOK, src, learn), r = st.src ? styleRec(d, st.src) : null, rb = LOOK && LOOK.style && LOOK.bold ? styleRec(d, LOOK.bold) : null;
        return { name: nm, has: false, font: r ? styleFont(r).file : 'arial.ttf', bold: rb ? styleFont(rb).file : null, h: r4(st.h), annotative: false, wf: 1, obl: 0, what }; }),
      layers: PLAN_KIT.layers.map(([nm, , , , what]) => { const L = K.layers[nm]; if (L) return { name: L.name, has: true, color: L.color, lt: L.lt, lw: L.lw, what }; const t = kitToday(d, S, nm, LOOK); return { name: nm, has: false, color: t.color, lt: t.lt, lw: t.lw, what }; }),
      sym: PLAN_KIT.sym.map(([nm, what]) => ({ name: nm, has: S.blocks.has(nm), what })),
    };
  }
  return { build, clean, repair, mtextWidth, mtextLines, blockBox, drawnBox, Doc, structure, clipLine, roadWidth, layoutRoads, vicCircle, locations, vicArea, markOrder, NUM_STYLE, ID_STYLE, VIC_STYLE, wrapLine, textWidth: arialW, APP_FONTS: APP_FONTS.map((f) => ({ name: f.name, file: f.file, kind: f.kind, from: f.from, ...(f.family ? { family: f.family } : {}) })), version: '2.42.17',
    riserStd, /* ((stage 11, riser detail) the riser detail's standard sizes, the CEF editor's: what the app's form shows when none is typed) */ postStd: () => ({ ...POST_STD }), /* ((beta 7.22, entrance post) a post's usual sizes: what the form shows) */ withKit, kitOf, PLAN_KIT: { text: PLAN_KIT.text.map(([name, , what, , learn]) => ({ name, what, learn })), layers: PLAN_KIT.layers.map(([name, color, lt, lw, what, learn]) => ({ name, color, lt, lw, what, learn: learn || null })), sym: PLAN_KIT.sym.map(([name, what]) => ({ name, what })) } }; // ((templates, As-plan kit) a template's kit, its starting kit, the kit's names) // ((beta 7.14, Text format) wrapLine, textWidth: the plan's own wrap and measure; APP_FONTS: the app's fonts)
}));
