  /* (beta 7.11, Drawing tools) The owner: "allow to select all plan elements, includes tower/ODC/OLT, towerdetails, guying, grounding, NAP, closure, loop, span length,
     and almost every detail on the plan"; "Adjust Font size, Style and Color. Also rotate the elements, models and labels as necessary. This will be put as a
     toolbar that only appears when something is selected. Either it will edit all related or just the specific selections"; "Allow the user to move the poles
     model also on the map and readjust details as necessary"; "grounding, guying and other pole dependent attachments must be rotated only on that poles";
     "foc labels: when moved away it generated an arrow but allow users to adjust arrow pointer along its cable only". Every item of the plan's report.movable
     can be selected (a tap; tapped again on the same spot: the next one under it; Shift / Ctrl + click or Select more: several), outlined with its handles
     (turn; a cable label's arrow tip, which slides along its span only) and the toolbar over the plan (only while something is selected). Kept per project
     as the 7.10 pins are (pmeta(), on this phone: shareMeta leaves them out), beside them: mvPin { [id]: { at, rot, tip } } (an item turned, its arrow's tip,
     a kind 7.10 did not move placed by hand: job.pins, with its 7.10 pin's place and angle in it), mvStyle { [id]: style } (job.style), mvKind { [kind]: style }
     (All like it: job.styleKind), poleAt { [pointId]: [E, N] } (a pole or a site moved on the plan, where it is drawn: job.poleAt; its record's GPS stays).
     A photo, number, pole's details or cable label moved is still kept as 7.10 keeps it (phPin, numPin, lblPin, cabPin): a project saved by 7.10 is the
     same plan. Undo (↶) takes back every change (places, turns, tips, styles, poles moved, Existing ↔ Proposed); Back to automatic, for one or all. */
  /* (beta 7.12, Drawing edit) The owner: "allow also the user to edit the text if needed. just to make everything correct before exporting"; "let the user also add a
     text or photo no related with the capture on plans as needed"; "allow order on the selected item, say, sent to back, backward, sent to front or forward". Kept
     per project beside the 7.11 tools (pmeta(), on this phone: shareMeta leaves them out): mvText { [id]: [lines] } (an item's text as edited: job.text; the record
     stays), mvOrder [{ id, op }] (the draw order: job.order, a later To front / To back of an item drops its earlier ones), drwNotes [{ id, kind: 'text' | 'photo', at,
     rot, lines, h, bold, italic, color, photo: { pid (the photo store's), px, py }, size }] (the texts and photos the user adds: job.notes, each photo's bytes in the
     photo store as the plan's photos are, NOTE_<id>.jpg in the export; (beta 7.16, Fixes) kept in pmeta().notes by 7.12 to 7.15, the project's remarks' key:
     notesMove). Undo takes each change back; all back to automatic leaves the notes (the user's own). */
  const TOOL_KEYS = ['mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvOrder', 'drwNotes', 'mvHide', 'gridOff'], /* ((beta 7.29, grid moved) gridOff { e, n }: the map sheets' grid moved (dxftpl.js job.gridOff)) */ MV_KEYS = [...PIN_KEYS, ...TOOL_KEYS]; // ((beta 7.12, Drawing edit) mvHide { [id]: true }: the items left off the plan (job.hide))
  /** Something placed by hand in a project (pmeta() m): a photo, a label, a number or a pole's details ((beta 7.10, Plan kept): the grid is kept while there is) ((beta 7.11, Drawing tools) or an item turned or styled, a pole moved). */
  const pinsAny = (m) => MV_KEYS.some((k) => !!(m && m[k] && Object.keys(m[k]).length));
  /** The items of the plan shown that the Drawing may move (report.movable), or none. */
  const drwMvs = () => (drw && drw.ph && drw.ph.mv && drw.ph.row === rowIdx() ? drw.ph.mv : []);
  /** (beta 7.11, Drawing tools) An item of the plan shown by its id, and its index; null: none. */
  const mvById = (id) => { const P = drw && drw.ph, i = P && P.mvIdx ? P.mvIdx.get(id) : null; return i != null && P.mv[i] ? P.mv[i] : null; };
  const mvIx = (id) => { const P = drw && drw.ph; return P && P.mvIdx && P.mvIdx.has(id) ? P.mvIdx.get(id) : null; };
  /** (beta 7.11, Drawing tools) The point an item belongs to (its pole for an attachment, a closure or a NAP), or null (a cable label, a span, a landmark, a street). */
  const pidOf = (m) => (m.point != null ? String(m.point) : m.pole != null ? String(m.pole) : m.can && m.can.status && m.can.status.point != null ? String(m.can.status.point) : null);
  /** An item's pin as kept (pmeta(), or M): its offset [dE, dN] (a cable's label: its at), or null ((beta 7.11, Drawing tools) a kind 7.10 did not move: its mvPin's at). */
  const drwPinOf = (m, M) => { const MM = M || pmeta(drw.project), key = PIN_OF[m.kind];
    if (!key) { const t = (MM.mvPin || {})[m.id]; return t && Array.isArray(t.at) ? t.at : null; }
    const P = MM[key], v = P ? P[m.kind === 'cable' ? m.key : m.point] : null; return m.kind === 'cable' ? (v && Array.isArray(v.at) ? v.at : null) : Array.isArray(v) ? v : null; };
  /** (beta 7.11, Drawing tools) An item's 7.10 pin (pmeta() m; id: its report.movable id) as the builder's pins read it: { at, rot }, or null. */
  const pin710 = (m, id) => { const s0 = String(id), i = s0.indexOf(':'), k = s0.slice(0, i), x = s0.slice(i + 1);
    if (k === 'ph' || k === 'num') { const v = (m[k === 'ph' ? 'phPin' : 'numPin'] || {})[x]; return Array.isArray(v) ? { at: [+v[0], +v[1]] } : null; }
    if (k === 'lbl') { const v = (m.lblPin || {})[x]; return Array.isArray(v) ? { at: [+v[0], +v[1]], ...(v.length > 2 && v[2] != null ? { rot: +v[2] } : {}) } : null; }
    if (k === 'cab') { const v = (m.cabPin || {})[x]; return v && Array.isArray(v.at) ? { at: [+v.at[0], +v.at[1]], ...(v.rot != null ? { rot: +v.rot } : {}) } : null; }
    return null; };
  /** (beta 7.11, Drawing tools) The job's fields of the Drawing tools for a project's plan (m: its pmeta(); P: plStyle()), only those set (none: the job is 7.10's):
   *  pins (each item turned, its arrow's tip, a kind 7.10 did not move placed by hand: mvPin, with its 7.10 pin's place and angle in it, so that the builder,
   *  which takes pins first, has the item whole), poleAt (the poles and sites moved on the plan), style and styleKind (the toolbar's: This one, All like it),
   *  leaders (Plan style › Lines to the pole: photos, pole details, numbers; sent when one is off) and cloStyle (Plan style › Closure labels: Bubble). */
  function toolJob(m, P) {
    // ((beta 7.16, Fixes) the owner's export stopped on "Cannot read properties of null (reading 'id')": what is kept of the Drawing's edits reaches the plan only when
    // it is whole (an entry left empty by an older version, a cut-off save or a point deleted since: left out), so neither the preview nor the export trips on it)
    const o = {}, cp = (v) => JSON.parse(JSON.stringify(v)), mv = mvOk(m && m.mvPin, isObj), ks = Object.keys(mv);
    if (ks.length) o.pins = Object.fromEntries(ks.map((id) => [id, { ...(pin710(m, id) || {}), ...cp(mv[id]) }]));
    const pa = mvOk(m && m.poleAt, isEN); if (Object.keys(pa).length) o.poleAt = cp(pa);
    const st = mvOk(m && m.mvStyle, isObj); if (Object.keys(st).length) o.style = cp(st);
    const sk = mvOk(m && m.mvKind, isObj); if (Object.keys(sk).length) o.styleKind = cp(sk);
    // ((beta 7.66) the owner: the lines from a label to what it names off by default (job.leadOff), each kind on from Plan style › Lines to the pole, each item from its Line)
    if (P && P.lead) { o.leadOff = true; o.leaders = { photo: !!P.lead.photo, details: !!P.lead.details, number: !!P.num.leader, labels: !!P.lead.labels }; }
    if (P && P.clo && P.clo.style === 'bubble') o.cloStyle = 'bubble';
    if (P && P.nap && (P.nap.lw !== 50 || P.nap.ta !== 'along')) o.napBox = { lw: P.nap.lw, ta: P.nap.ta }; // ((stage 40, item 157) Plan style › NAP boxes: their lines and their label, sent when not the default)
    if (ODN && ODN.netOf(m) === 'odn') { const s = ODN.setOf(m); o.odn = { ver: s.ver, nap: s.nap, ...(s.ver === 2 && s.block ? { block: s.block } : {}), ...(ODN.gapOf(m) !== 1 ? { gap: ODN.gapOf(m) } : {}), ...odnTwoOf(m) }; } else if (ODN && m && m.plook) { const q = ODN.lookOf(m); if (q.sd || q.nm || q.rd) o.look = { ...(q.sd ? { sd: 1, gap: q.gap } : {}), ...(q.nm ? { nm: 1 } : {}), ...(q.rd ? { rd: 1 } : {}) }; } // ((beta 7.84) CORE and ACCESS: what the owner finalized for them) // ((beta 7.72, ODN session 5) Version 2's NAP block; (beta 7.73) Version 1's boxes)
    if (P && P.pole && P.pole.llForm === 'one') o.llForm = 'one'; // ((beta 7.23, fixes) Plan style › Lat / long: Lat, Long, on one line)
    const go = m && m.gridOff; if (isObj(go) && Number.isFinite(+go.e) && Number.isFinite(+go.n) && (+go.e || +go.n)) o.gridOff = [+go.e, +go.n]; // ((beta 7.29, grid moved) the map sheets' grid moved on the Drawing
    const tx = mvOk(m && m.mvText, Array.isArray); if (Object.keys(tx).length) o.text = Object.fromEntries(Object.entries(tx).map(([k, L]) => [k, L.map((x) => (x == null ? '' : String(x)))])); // ((beta 7.12, Drawing edit) the texts edited, the notes added, the draw order: only those set)
    const N = notesOf(m); if (N.length) o.notes = N.map(noteJob);
    const od = orderOk(m); if (od.length) o.order = cp(od);
    const hd = Object.keys(mvOk(m && m.mvHide, (v) => !!v)); if (hd.length) o.hide = hd; // ((beta 7.12, Drawing edit) the items deleted from the plan only)
    return o;
  }
  /* (beta 7.16, Fixes) Whole entries only, for the plan and the count of what was changed by hand: an object; a point's place [E, N]; an ordering op { id, op }. */
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const isEN = (v) => Array.isArray(v) && v.length >= 2 && Number.isFinite(+v[0]) && Number.isFinite(+v[1]);
  /** M's entries (a pmeta map: mvPin, mvStyle…) whose key is a name and whose value passes ok; {} for anything else. */
  const mvOk = (M, ok) => Object.fromEntries(Object.entries(isObj(M) ? M : {}).filter(([k, v]) => k && k !== 'undefined' && k !== 'null' && ok(v)));
  /** The draw order kept (pmeta mvOrder), its whole ops only. */
  const orderOk = (m) => (m && Array.isArray(m.mvOrder) ? m.mvOrder : []).filter((x) => isObj(x) && x.id != null && String(x.id) !== '' && typeof x.op === 'string');
  /** (beta 7.12, Drawing edit) A project's notes (pmeta() m): the texts and photos added on its plan. */
  const notesOf = (m) => (m && Array.isArray(m.drwNotes) ? m.drwNotes.filter((n) => isObj(n) && n.id && isEN(n.at)) : []); // ((beta 7.16, Fixes) a note whole: an id, a place of numbers) ((beta 7.16, Fixes) drwNotes)
  /* (beta 7.16, Fixes) The project's REMARKS / NOTES (Projects › the project's details, #curNotes: pmeta().notes, a text, since long before) and the texts and
     photos added on the Drawing (beta 7.12 to 7.15: pmeta().notes too, a list) shared one key: a note added on the Drawing wiped the remarks; with notes, the
     remarks box showed "[object Object]" and a remark typed there wiped every note; the remarks no longer went to the team (shareMeta left notes out). The
     Drawing's notes are kept in pmeta().drwNotes now, pmeta().notes is the remarks only (remarksOf). A project kept by 7.12 to 7.15 with a list (or any object)
     in notes: its notes moved to drwNotes (after those there, each id once, kept as they are), its remarks '' (gone since the first note was added: nothing on
     the phone keeps them). For every project at start, on a project brought in (a backup, a share) and before a remark is kept; once moved, nothing to do.
     Returns how many notes moved (-1: nothing to move). batch: the caller saves the settings. */
  function notesMove(name, batch) {
    const m0 = S.meta && S.meta[name], v = m0 ? m0.notes : null; if (!m0 || typeof m0 !== 'object' || v == null || typeof v === 'string') return -1;
    const nm = { ...m0 }, ok = (n) => !!n && typeof n === 'object' && !Array.isArray(n) && n.id != null && String(n.id) !== '';
    if (typeof v !== 'object') { nm.notes = String(v); S.meta[name] = nm; if (!batch) persist(); LOG.info('notes.move', { moved: 0, dropped: 0, kept: 0, text: true }); return 0; } // (a number, a yes / no: the remarks' text)
    const had = Array.isArray(nm.drwNotes) ? nm.drwNotes : [], seen = new Set(had.filter(ok).map((n) => String(n.id))), out = had.slice(); let moved = 0, dropped = 0;
    for (const n of Array.isArray(v) ? v : Object.values(v)) { if (!ok(n) || seen.has(String(n.id))) { dropped++; continue; } seen.add(String(n.id)); out.push(n); moved++; } // (an empty entry, one id twice: left out)
    if (out.length) nm.drwNotes = out; else delete nm.drwNotes; nm.notes = '';
    S.meta[name] = nm; if (!batch) persist(); LOG.info('notes.move', { moved, dropped, kept: had.length });
    return moved;
  }
  /** (beta 7.16, Fixes) notesMove for every project on the phone (at start); how many moved. */
  function notesMoveAll() { let n = 0; for (const k of Object.keys((S && S.meta) || {})) if (notesMove(k, true) >= 0) n++; if (n) persist(); return n; }
  /** A note as the plan's job has it (job.notes): its photo by the file the export writes next to the DXF (NOTE_<id>.jpg; its bytes made from the photo store). */
  const noteJob = (n) => { const o = { id: String(n.id), kind: n.kind === 'photo' ? 'photo' : 'text', at: [+n.at[0], +n.at[1]] }; if (+n.rot) o.rot = +n.rot;
    if (o.kind === 'text') { o.lines = (Array.isArray(n.lines) ? n.lines : []).map((x) => (x == null ? '' : String(x))); /* ((beta 7.16, Fixes) a line left empty: empty, not "null") */ for (const k of ['h', 'bold', 'italic', 'color', 'align', 'wrap', 'spacing', 'font', 'underline', 'hl']) if (n[k] != null) o[k] = n[k]; } // ((beta 7.14, Text editor) its format: align, wrap, spacing, font, underline) ((beta 7.30) its highlight
    else { o.photo = { file: `NOTE_${n.id}.jpg`, px: +((n.photo || {}).px) || 800, py: +((n.photo || {}).py) || 600 }; if (+n.size > 0) o.size = +n.size; }
    return o; };
  /** (beta 7.12, Drawing edit) A note's item on the plan (report.movable id note:<id>, kind note or notephoto). */
  const isNote = (m) => !!m && (m.kind === 'note' || m.kind === 'notephoto' || /^note:/.test(String(m.id || '')));
  /** A note item's note as kept now (M: pmeta()), or null (deleted since the plan shown was made). */
  const noteNow = (m, M) => { const id = String(m.id || m).replace(/^note:/, ''); return notesOf(M || pmeta(drw.project)).find((n) => String(n.id) === id) || null; };
  /** Its note as the plan shown was made with it (the job's), or null. */
  const noteMade = (m) => { const id = String(m.id || m).replace(/^note:/, ''), T = (drw && drw.ph && drw.ph.tools) || {}; return (T.notes || []).find((n) => String(n.id) === id) || null; };
  /** Whether an item's text can be edited (a plan item with texts, report.movable can.text; a text note). */
  const canText = (m) => !!m && (isNote(m) ? m.kind !== 'notephoto' && !(noteNow(m) && noteNow(m).kind === 'photo') : !!canOf(m).text);
  /** (beta 7.11, Drawing tools) An item's kind from its id (the contract's prefixes), and the nouns the counts use. */
  const MV_PFX = { ph: 'photo', num: 'number', lbl: 'details', cab: 'cable', pole: 'pole', site: 'site', sitelbl: 'sitedetails', sitename: 'sitename', nap: 'nap', clo: 'closure', clolbl: 'closurelabel', loop: 'loop', span: 'span', guy: 'guy', gnd: 'ground', arm: 'arm', lm: 'landmark', road: 'road', note: 'note', loopsym: 'loopsym', clamp: 'clamp', msg: 'messenger', msgtext: 'msgtext', cabname: 'cablename', cableline: 'cableline', riser: 'riserdet', rdl: 'riserlbl', idt: 'idtext', ll: 'latlong', clobub: 'bubble', gtx: 'guytext', atx: 'armtext', lmtx: 'lmname', tarr: 'towerarrow', grid: 'gridname', refpin: 'refpin', refline: 'refline', refarea: 'refarea', reftx: 'refname', sheetgrid: 'sheetgrid', napt: 'naptext' }; // ((beta 7.26, grid and reference items)) ((stage 40, item 157) a NAP box's label) // ((beta 7.20, riser detail) a riser detail on the plan, each of its labels) ((beta 7.22, parts) an element's parts: its ID, its lat / long, a closure's bubble circle, a guy's code, an arm's name, a landmark's name)
  const MV_NOUN = { riserdet: ['riser detail', 'riser details'], riserlbl: ['riser detail label', 'riser detail labels'], /* ((beta 7.20, riser detail)) */ photo: ['photo', 'photos'], number: ['number', 'numbers'], details: ['pole\'s details', 'poles\' details'], cable: ['cable label', 'cable labels'], pole: ['pole', 'poles'], site: ['site', 'sites'], sitedetails: ['site\'s details', 'sites\' details'], sitename: ['site name', 'site names'], nap: ['NAP', 'NAPs'], closure: ['closure', 'closures'], closurelabel: ['closure label', 'closure labels'], loop: ['loop', 'loops'], span: ['span length', 'span lengths'], guy: ['guying', 'guyings'], ground: ['grounding', 'groundings'], arm: ['arm', 'arms'], landmark: ['landmark', 'landmarks'], road: ['street name', 'street names'], note: ['note', 'notes'], notephoto: ['photo note', 'photo notes'], text: ['text', 'texts'], loopsym: ['loop on the cable', 'loops on the cable'], clamp: ['clamp tag', 'clamp tags'], messenger: ['messenger arm', 'messenger arms'], msgtext: ['messenger text', 'messenger texts'], cablename: ['cable name', 'cable names'], cableline: ['cable', 'cables'], idtext: ['ID', 'IDs'], latlong: ['lat / long', 'lats / longs'], bubble: ['closure bubble', 'closure bubbles'], guytext: ['guy\'s code', 'guys\' codes'], armtext: ['arm\'s name', 'arms\' names'], lmname: ['landmark\'s name', 'landmarks\' names'], towerarrow: ['tower\'s arrow', 'towers\' arrows'], gridname: ['grid name', 'grid names'], refpin: ['reference pin', 'reference pins'], refline: ['reference line', 'reference lines'], refarea: ['reference area', 'reference areas'], refname: ['reference name', 'reference names'], sheetgrid: ['grid of the map sheets', 'grids of the map sheets'], naptext: ['NAP box label', 'NAP box labels'] }; // ((beta 7.12, Drawing edit) every element of the plan) ((beta 7.22, parts) and its parts) // ((beta 7.12, Drawing edit) the notes; a text edited)
  const mvKindOf = (id) => { const s = String(id), k = s.indexOf(':'); return MV_PFX[k > 0 ? s.slice(0, k) : s] || 'item'; };
  /** (beta 7.11, Drawing tools) An item moved where the plan draws its point (poleAt: a pole, an OLT, an ODC, an ODF), not a tower (its model moved by its pin, a line
   *  or arrow back to its point, as the plan draws a tower set aside). */
  const ptMoves = (m) => { if (m.kind === 'pole') return true; if (m.kind !== 'site') return false; const p = points.find((x) => String(x.id) === String(pidOf(m))); return !(p && elemOf(p) === 'Site' && !/olt/i.test(p.siteKind || '')); };
  /* (beta 7.22, parts) The owner (1 Dec, on beta 7.21): "can the HH block and Label be click separately enabling it to be edit independently? do this to all
     elements as well". Each part of an element is an item of its own (dxftpl.js: idt: its ID, ll: its lat / long, clobub: a closure's bubble circle, gtx: a
     guy's code, atx: an arm's name, lmtx: a landmark's name; report.movable par: the element it is a part of). Moving a symbol moves its record (its point) as
     before and its texts with it, unless the user placed them by hand: those stay where they were put. A text of a point measured from the point's surveyed
     place (its ID, its lat / long, a site's details or name: anchored where the plan shown has the record), placed by hand (its pin's at): not carried while
     the point is dragged, not drawn moved with it, its pin taken back as far as the point moves. */
  const STAY_K = new Set(['idtext', 'latlong', 'sitedetails', 'sitename']);
  /** Whether an item is such a text (whether or not placed by hand). */
  const drwStayK = (m) => { if (!m || !STAY_K.has(m.kind) || !Array.isArray(m.anchor)) return false; const pid = pidOf(m), P = drw && drw.ph, s0 = pid != null && P && P.ptsAt ? P.ptsAt[pid] : null; return !!s0 && Math.hypot(m.anchor[0] - s0[0], m.anchor[1] - s0[1]) < 0.05; };
  /** Whether it stays where it is when its point moves: such a text placed by hand (M: pmeta()). */
  const drwStays = (m, M) => drwStayK(m) && !!drwPinOf(m, M);
  /** A pole or a site moved on the plan: its noun ('site' when the plan shown has it as a site). */
  const ptNoun = (pid) => (drw && drw.ph && drw.ph.mvIdx && drw.ph.mvIdx.has(`site:${pid}`) ? 'site' : 'pole');
  /** The pins kept for a project, by kind, and all ((beta 7.11, Drawing tools) and every other item placed, turned or styled by hand, each once; the poles moved; the styles for all of a kind). */
  const drwPinsN = (proj) => {
    const m = pmeta(proj), c = (k) => Object.keys(m[k] || {}).length, r = { ph: c('phPin'), num: c('numPin'), lbl: c('lblPin'), cab: c('cabPin'), more: {}, kinds: Object.keys(m.mvKind || {}) };
    const seen = new Set([['phPin', 'ph'], ['numPin', 'num'], ['lblPin', 'lbl'], ['cabPin', 'cab']].flatMap(([k, p]) => Object.keys(m[k] || {}).map((x) => `${p}:${x}`))), F = { photo: 'ph', number: 'num', details: 'lbl', cable: 'cab' };
    for (const pid of Object.keys(m.poleAt || {})) { const k = ptNoun(pid); seen.add(`${k}:${pid}`); r.more[k] = (r.more[k] || 0) + 1; }
    for (const id of [...Object.keys(m.mvPin || {}), ...Object.keys(m.mvStyle || {}), ...(m.mvOrder || []).map((o) => o && o.id).filter(Boolean)]) { if (seen.has(id)) continue; seen.add(id); const k = mvKindOf(id); if (F[k]) r[F[k]]++; else r.more[k] = (r.more[k] || 0) + 1; } // ((beta 7.12, Drawing edit) + drawn over or under others)
    for (const id of Object.keys(m.mvText || {})) { if (seen.has(id)) continue; seen.add(id); r.more.text = (r.more.text || 0) + 1; } // ((beta 7.12, Drawing edit) a text edited: "1 text changed by hand"; its item placed too: counted once)
    for (const id of Object.keys(m.mvHide || {})) { if (seen.has(id)) continue; seen.add(id); const k = mvKindOf(id); r.more[k] = (r.more[k] || 0) + 1; } // ((beta 7.12) an item left off the plan)
    if (isObj(m.gridOff) && (+m.gridOff.e || +m.gridOff.n)) r.more.sheetgrid = 1; // ((beta 7.29, grid moved) the map sheets moved
    r.kind = r.kinds.length; r.n = r.ph + r.num + r.lbl + r.cab + Object.values(r.more).reduce((a, b) => a + b, 0) + r.kind;
    r.chg = !!(Object.keys(m.mvStyle || {}).length || r.kind || Object.keys(m.mvText || {}).length || (m.mvOrder || []).length || Object.keys(m.mvHide || {}).length || Object.values(m.mvPin || {}).some((t) => t && (t.rot != null || t.tip != null || t.from != null || t.to != null || t.bend != null))); return r; }; /* ((beta 7.25, tower arrow) a tower's arrow's tail, tip or bend) */ // (chg: styled, turned, an arrow's tip ((beta 7.12) its text, its draw order): "changed by hand"; only placed: 7.10's words. The notes are not counted: they are the user's own, not the plan's put elsewhere)
  /** What an item is, as the information line says it. */
  function drwMvName(m) {
    if (isNote(m)) { const n = noteNow(m); return n && n.kind === 'photo' ? 'Photo added on the plan' : `Text added on the plan${n && n.lines && n.lines[0] ? ` “${String(n.lines[0]).slice(0, 40)}${String(n.lines[0]).length > 40 ? '…' : ''}”` : ''}`; } // ((beta 7.12, Drawing edit) a note)
    if (m.kind === 'cable') return `Cable label ${m.name}`;
    const it = drwEdById(m.point), pole = !it || it.el === 'Pole';
    if (m.kind === 'number') return pole ? `Pole number ${m.seq}` : `Number ${m.seq} · ${m.name}`;
    if (m.kind === 'details') return `Pole details of ${m.name}${m.number && m.seq ? ` (its number ${m.seq} with them)` : ''}`;
    if (m.kind === 'photo') return `Photo of ${m.name}`;
    // ((beta 7.11, Drawing tools) the other kinds: by their point's ID (an attachment, a closure, a NAP: its pole's) or the plan's name for them)
    const pid = pidOf(m), q = pid != null ? drwEdById(pid) : null, at = q ? q.p.poleId || elemOf(q.p) : m.name || '';
    return { pole: `Pole ${at}`, site: `${at || 'Site'}`, sitedetails: `Details of ${at}`, sitename: `Site name ${m.name || at}`, nap: `NAP at ${at}`, closure: `Closure at ${at}`, closurelabel: `Closure label at ${at}`, loop: `Loop at ${at}`,
      span: `Span length ${m.name || ''}`.trim(), loopsym: `Loop on the cable at ${at}`, clamp: `Clamp tag at ${at}`, messenger: `Messenger arm of ${at}`, msgtext: `Messenger text of ${at}`, cablename: `Cable name ${m.name || ''}`.trim(), cableline: `Cable ${String(m.id).replace(/^cableline:/, '').split('|').map((x) => { const q = drwEdById(x); return q ? q.p.poleId || elemOf(q.p) : x; }).join(' – ')}`, guy: `Guying at ${at}`, ground: `Grounding at ${at}`, arm: `Arm at ${at}`, riserdet: `Riser detail of ${at}` /* (beta 7.19, riser detail) */, idtext: `${q && JN[q.el] ? 'Name' : q && q.el === 'Pole' ? 'NAP ID' : 'ID'} of ${at}`, naptext: `NAP box label at ${at}`, latlong: `Lat / long of ${at}`, bubble: `Closure bubble at ${at}`, guytext: `Guy code at ${at}`, armtext: `Arm name at ${at}`, lmname: `Landmark name ${String(m.id).replace(/^lmtx:/, '').replace(/@[-\d.,]+$/, '')}`, towerarrow: `${m.arrow && m.arrow.line ? 'Line' : 'Arrow'} from the tower to ${at || 'its site'}`, gridname: `Grid name ${m.name || ''}`.trim(), refpin: `Reference pin ${m.name || ''}`.trim(), refline: `Reference line ${m.name || ''}`.trim(), refarea: `Reference area ${m.name || ''}`.trim(), refname: `Name of the reference ${m.name || ''}`.trim(), sheetgrid: 'Map sheets (their grid)'.trim() /* ((beta 7.22, parts)) */, riserlbl: `Riser detail of ${at} · ${((RISER_LBLS.find(([k]) => k === String(m.id).split(':').pop()) || [])[1] || 'label').toLowerCase()}` /* ((beta 7.20, riser detail) one of its labels) */, landmark: `Landmark ${m.name || ''}`.trim(), road: `Street name ${m.name || ''}`.trim() }[m.kind] || `${m.kind} ${m.name || at}`.trim();
  }
  /** (beta 7.11, Drawing tools) What an item can do (report.movable can): the builder's; a builder that does not say (7.10): its four kinds, moved (and turned: the details, a cable label). */
  const CAN_710 = { photo: { move: true }, number: { move: true }, details: { move: true, rotate: true }, cable: { move: true, rotate: true } };
  const canOf = (m) => (m && m.can) || CAN_710[m && m.kind] || { move: true };
  /** (beta 7.11, Drawing tools) An item's style: its kind's (All like it), then its own, field by field (St: job.style, Sk: job.styleKind; none: as the plan). */
  const styOf = (m, St, Sk) => ({ ...(((Sk || {})[m.kind]) || {}), ...(((St || {})[m.id]) || {}) });
  /** Item i drawn moved by (metres): lifted off the plan (L: moved since the plan was made), and by the finger while it (or the block carrying it) is dragged. */
  function drwMvOff(i, L) { const D = drw.mvDrag, o = L.off; if (D && (D.i === i || (D.with && D.with.includes(i)))) { const sc = drw.view.sc, t = D.snap ? drwSnapDelta(D, D.dx / sc, -D.dy / sc) : [D.dx / sc, -D.dy / sc]; return [o[0] + t[0], o[1] + t[1]]; } return o; } // ((beta 7.12) a closure or a loop on its cable: along it only)
  /* (beta 7.12, Drawing edit) The owner: "Closure and loop does not follow cable orientation. Cable is where that loop and closure should snap in to": a closure and a
     loop's symbol (loopsym) are on their cable (report path: the cable through their pole as drawn; along: their place on it, metres from the pole). Dragged, they
     slide along it only (the finger taken to the nearest point of the cable), what names them with them; let go, kept as their pin's along (job.pins[id].along),
     the plan turning them as the cable runs there. */
  const isSnap = (m) => !!m && (m.kind === 'closure' || m.kind === 'loopsym') && Array.isArray(m.path) && m.path.length > 1;
  /** A path's ([E, N] points) point nearest q: { s: metres along it from its first point, q: the point }, or null. */
  function pathNear(P, q) {
    let best = null, cum = 0;
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy; if (l2 < 1e-12) continue; const l = Math.sqrt(l2), t = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / l2)), x = [a[0] + vx * t, a[1] + vy * t], d = Math.hypot(x[0] - q[0], x[1] - q[1]);
      if (!best || d < best.d - 1e-9) best = { d, s: cum + t * l, q: x }; cum += l; }
    return best;
  }
  /** The point s metres along a path (held to its ends). */
  function pathAt(P, s) { let cum = 0; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= cum + l || k === P.length - 1) { const t = l ? Math.max(0, Math.min(1, (s - cum) / l)) : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } cum += l; } return P[0].slice(); }
  /** How far a closure or a loop dragged by (dE, dN) goes along its cable (metres, [dE, dN] on it), and its new along; cached for one place of the finger. */
  function drwSnapDelta(D, dE, dN) {
    const k = `${dE.toFixed(3)},${dN.toFixed(3)},${D.snap.free ? 1 : 0},${drwCloEndOn() ? 1 : 0}`; if (D.snap.k === k) return D.snap.t; const A = pathNear(D.snap.P, D.snap.base), X = [D.snap.base[0] + dE, D.snap.base[1] + dN];
    D.snap.k = k; D.snap.end = null;
    const E = A && D.snap.ends && D.snap.ends.length && !D.snap.free && drwCloEndOn() ? drwEndNear(D.snap.ends, X, (D.snap.tol || 12 * (window.devicePixelRatio || 1)) / drw.view.sc) : null; // ((stage 37, item 143) by where the cables meet at its point: onto it)
    if (E) { D.snap.end = E; D.snap.t = [E.q[0] - A.q[0], E.q[1] - A.q[1]]; D.snap.ds = E.on ? E.s - A.s : 0; return D.snap.t; }
    const B = pathNear(D.snap.P, X); D.snap.t = A && B ? [B.q[0] - A.q[0], B.q[1] - A.q[1]] : [0, 0]; D.snap.ds = A && B ? B.s - A.s : 0; return D.snap.t;
  }
  /* (stage 37, item 143) The owner: "allow the closure, if the user wants, that it will snap on the end of the cables on a pole", then: "closure/dummy NAP should
     snap on the end connecting both ends of the 2 or more cables or end of cables + on the cable as well connecting by intersecting cable end to that cable". A
     closure dragged on the Drawing (Edit) slides along its cable as before; brought within a few pixels of where the cables drawn meet at its pole (or handhole,
     manhole, service box), it snaps exactly onto it: where two or more cables' ends meet; where a cable's end meets a cable passing (a branch); a cable's lone
     end; at a box, where a cable meets its side (the plan's report.junctions, from the lines it draws). A pink ring and its name show it (Alt on a computer: free
     along the cable). Let go there: kept (on its cable: its along; off it, a lane's end beside it: job.pins[id] { at, end: 1 }, exactly there), one Undo step;
     the PDF and DXF print it there, its label with it. A dummy NAP box (moved freely) snaps the same way at its pole (its place: its pin's at, as any item
     placed by hand); (stage 38, item 144; the owner: "all nap box should be working the same way") so does every NAP box on its pole's cable: a NAP of any
     kind (1x8, 1x16, changed to 1:16, Double NAP), an LCP or Double LCP, a dummy NAP, a pole's two boxes, a NAP pin on its pole. More › Snap › Cable ends
     turns it off or on (this phone or computer; on unless turned off). */
  const drwCloEndOn = () => S.drwCloEnd !== false;
  /** Where a closure (m, at base: its middle as dragged from) may snap at its point (a pole, or a handhole's, manhole's or service box's): where the cables
   *  drawn meet there (the plan's report.junctions): [{ q: [E, N], why: 'ends' | 'tee' | 'end' | 'box', n, on: on its cable's path, s: how far along it }]. */
  function drwCloEnds(m, base) {
    const P = drw && drw.ph, pid = m && (m.pole || pidOf(m)) != null ? String(m.pole || pidOf(m)) : null, A = pid && m.kind === 'closure' ? pathNear(m.path, base) : null; if (!A || !P || !P.jx) return [];
    return drwJxOf(pid, (q) => { const n = pathNear(m.path, q); return { on: !!n && n.d < 0.02, s: n ? n.s : 0 }; }); // (on its cable's path: its along; else exactly there)
  }
  /** The plan's meeting points of the cables at point pid, as snap points (how(q): more of each). */
  function drwJxOf(pid, how) {
    const L = drw && drw.ph && drw.ph.jx && drw.ph.jx[String(pid)], out = []; if (!Array.isArray(L)) return out;
    for (const j of L) { const q = j && j.q; if (!q || !Number.isFinite(+q[0]) || !Number.isFinite(+q[1])) continue; out.push({ q: [+q[0], +q[1]], why: j.kind, n: +j.n || 0, ...how([+q[0], +q[1]]) }); }
    return out;
  }
  /** (stage 37, item 143; stage 38, item 144: every NAP box, not only a dummy NAP's) A NAP box on the cable at its pole (as a closure is; moved freely): where
   *  it may snap, where the cables drawn meet at its pole (none there: []); no NAP box on a pole (a NAP pin drawn away from the route): null. */
  function drwNapEnds(m) {
    if (!m || m.kind !== 'nap' || !drw || !drw.ph || !drw.ph.mv) return null; const pid = pidOf(m), it = pid != null ? drw.items.find((x) => String(x.p.id) === pid) : null; if (!it) return null;
    const pole = (it.el || elemOf(it.p)) === 'NAP' ? it.on : it; // (a NAP pin: on its pole)
    if (!pole || (pole.el || elemOf(pole.p)) !== 'Pole') return null;
    return drwJxOf(pole.p.id, () => ({ on: false, s: 0 }));
  }
  /** A NAP box held (D.nend): where it snaps (dx, dy: device pixels, as dragged; free: Alt held; tol: pixels), or null (D.nend.end: the point, or null). */
  function drwNapSnap(D, dx, dy, free, tol) {
    D.nend.end = null; if (free || !drwCloEndOn() || !drw || !drw.view) return null; const sc = drw.view.sc, B = D.nend.base, E = drwEndNear(D.nend.ends, [B[0] + dx / sc, B[1] - dy / sc], tol / sc); if (!E) return null;
    D.nend.end = E; return { dx: (E.q[0] - B[0]) * sc, dy: -(E.q[1] - B[1]) * sc };
  }
  /** The snap point nearest X within tol metres, or null. */
  const drwEndNear = (L, X, tol) => { let b = null, bd = tol; for (const e of L) { const dd = Math.hypot(e.q[0] - X[0], e.q[1] - X[1]); if (dd <= bd) { b = e; bd = dd; } } return b; };
  /** Its pink ring and name while a closure is held over one. */
  function drwEndDraw(g, d, D) {
    const E = D && ((D.snap && D.snap.end) || (D.nend && D.nend.end)); if (!E) return; const [x, y] = drwPx(E.q); g.save(); g.setLineDash([]); g.strokeStyle = '#e64980'; g.lineWidth = 2 * d; g.beginPath(); g.arc(x, y, 9 * d, 0, 2 * Math.PI); g.stroke();
    g.beginPath(); g.arc(x, y, 2.5 * d, 0, 2 * Math.PI); g.fillStyle = '#e64980'; g.fill(); const t = E.why === 'ends' ? (E.n > 2 ? `${E.n} cable ends meet` : 'Cable ends meet') : E.why === 'tee' ? 'Cable end on a cable' : E.why === 'box' ? 'Cable at the box' : 'Cable end';
    g.font = `700 ${11 * d}px system-ui, sans-serif`; const w = g.measureText(t).width; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(x + 12 * d, y - 20 * d, w + 8 * d, 15 * d); g.fillStyle = '#c2255c'; g.fillText(t, x + 16 * d, y - 8.5 * d); g.restore();
  }
  /** A closure's or loop's along kept by hand (its pin), else as the plan has it. */
  const drwAlongNow = (m, M) => { const t = ((M || pmeta(drw.project)).mvPin || {})[m.id]; return t && t.along != null && Number.isFinite(+t.along) ? +t.along : +m.along || 0; };
  /** (beta 7.11, Drawing tools) The matrix [a b c d e f] that draws lifted item i where it is now, in the plan's metres from its origin: moved (drwMvOff), turned
   *  and sized about its pivot (L.xf: rot degrees, sc, piv [E, N]) and, while its turn handle is held, turned by the finger. */
  function drwMvAff(i, L, PL) {
    const [ox, oy] = drwMvOff(i, L), X = L.xf, H = drw.hDrag && drw.hDrag.kind === 'rot' && drw.hDrag.i === i ? drw.hDrag : null, Z = drw.hDrag && drw.hDrag.kind === 'sz' && drw.hDrag.i === i ? drw.hDrag : null; // ((beta 7.21, editing aids) Z: sized by a corner, live)
    const rot = ((X && X.rot) || 0) + (H ? H.da : 0), s = ((X && X.sc) || 1) * (Z ? Z.f : 1); if (!rot && s === 1) return [1, 0, 0, 1, ox, oy];
    const P0 = H ? H.piv : Z ? Z.piv : X && X.piv ? X.piv : null, o = PL ? PL.origin : [0, 0], pv = P0 ? [P0[0] - o[0], P0[1] - o[1]] : [0, 0], a = rot * Math.PI / 180, c = Math.cos(a) * s, sn = Math.sin(a) * s;
    return [c, sn, -sn, c, pv[0] - c * pv[0] + sn * pv[1] + ox, pv[1] - sn * pv[0] - c * pv[1] + oy];
  }
  /** A pole photo carried by its block being moved: how far it is moved now (metres). */
  const drwMvPhOff = (id) => { const P = drw && drw.ph, PL = P && P.plan, i = P && P.mvIdx ? P.mvIdx.get(`ph:${id}`) : null, L = i != null && PL && PL.lifted ? PL.lifted.get(i) : null; return L ? drwMvOff(i, L) : [0, 0]; };
  /** Item i's box where it is drawn now: [cx, cy, w, h, deg] (metres) ((beta 7.11, Drawing tools) turned and sized with it). */
  const drwMvBox = (m, i) => { const PL = drw.ph && drw.ph.plan, L = PL && PL.lifted ? PL.lifted.get(i) : null; if (!L) return [m.box[0], m.box[1], m.box[2], m.box[3], m.box[4]];
    const A = drwMvAff(i, L, PL), o = PL.origin, x = m.box[0] - o[0], y = m.box[1] - o[1], s = Math.hypot(A[0], A[1]) || 1, r = Math.atan2(A[1], A[0]) * 180 / Math.PI;
    return [A[0] * x + A[2] * y + A[4] + o[0], A[1] * x + A[3] * y + A[5] + o[1], m.box[2] * s, m.box[3] * s, m.box[4] + r]; };
  /** (beta 7.11, Drawing tools) Every item under a finger, as a tap goes through them (tapped again on the same spot: the next): a point's centre right there
   *  first (its tap, as before: { pt, id: its pole's or site's item }), the photo frames (the one drawn last first), the plan's items (the smallest first; none
   *  too small on the screen to take: its texts are not drawn either), a point within 24 px. Labels off: the points only. */
  function drwCands(e) {
    const out = []; if (!drw || !drw.view) return out;
    const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, x = (e.clientX - r.left) * d, y = (e.clientY - r.top) * d, P = drw.ph, on = drwPlanOn() && drw.labels !== false;
    const ptItem = (pid) => (on && P && P.mvIdx ? (P.mvIdx.has(`pole:${pid}`) ? `pole:${pid}` : P.mvIdx.has(`site:${pid}`) ? `site:${pid}` : null) : null);
    let best = null; drw.items.forEach((it) => { const [px, py] = drwPx(drwAt(it)), dd = Math.hypot(px - x, py - y); if (dd < 24 * d && (!best || dd < best.dd)) best = { it, dd }; });
    const pt = best ? { pt: String(best.it.p.id), id: ptItem(best.it.p.id), near: best.dd < 10 * d } : null;
    if (pt && pt.near) out.push(pt);
    for (let k = (drw.phHit || []).length - 1; k >= 0; k--) { const H = drw.phHit[k], c = Math.cos(H.rot), sn = Math.sin(H.rot), dx = x - H.cx, dy = y - H.cy, u = dx * c + dy * sn, v = -dx * sn + dy * c; // (the photo frames drawn, with the plan or without it, as 7.10 found them)
      if (Math.abs(u) <= Math.max(H.w / 2 + 2 * d, 10 * d) && Math.abs(v) <= Math.max(H.h / 2 + 2 * d, 10 * d)) out.push({ photo: String(H.id), id: on && P && P.mvIdx && P.mvIdx.has(`ph:${H.id}`) ? `ph:${H.id}` : null }); }
    if (on) {
      const M = drwMvs(), v = drw.view, sc = v.sc, E = v.cx + (x - cv.width / 2) / sc, N = v.cy - (y - cv.height / 2) / sc, mg = (e.pointerType === 'mouse' ? 5 : 9) * d / sc, hit = [], hid = new Set(Object.keys(pmeta(drw.project).mvHide || {}));
      M.forEach((m, i) => {
        const line = m.kind === 'cableline' || m.kind === 'messenger'; // ((beta 7.12, Drawing edit) a line (a span's cable, a messenger arm): taken within a finger of it; after what is on it)
        if (m.kind === 'refline' || m.kind === 'refarea' || m.kind === 'sheetgrid') { if (m.kind === 'sheetgrid' && S.drawGrid === false) return; if (hid.has(m.id) ? !drw.showHid : m.hidden && !P.keepHid) return; let dd = Infinity, l = 0; for (const Q0 of m.paths || []) { const Q = (m.kind === 'refarea' || m.closed) && Q0.length > 2 ? [...Q0, Q0[0]] : Q0; /* ((beta 7.29, grid moved) the map sheets: taken on a sheet's frame, shown with the sheets) */ dd = Math.min(dd, drwPolyDist(Q, [E, N])); for (let k = 1; k < Q.length; k++) l += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]); }
          if (dd <= mg + 0.5) hit.push({ id: m.id, i, ar: l * 2 * mg * 4, dd, direct: dd <= 2 * d / sc }); return; } // ((beta 7.26, grid and reference items) a reference line or area: taken within a finger of its line (inside an area: what is there, or the plan panned)
        if (m.kind === 'towerarrow') { if (drwHidOf(m, hid) ? !drw.showHid : m.hidden && !P.keepHid) return; const Q = drwArwPath(m), dd = drwPolyDist(Q, [E, N]); if (dd <= mg + (m.arrow && m.arrow.line ? 0.3 : 1.2)) { let l = 0; for (let k = 1; k < Q.length; k++) l += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]); hit.push({ id: m.id, i, ar: l * 2 * mg * 4, direct: dd <= (m.arrow && m.arrow.line ? 0.3 : 1.2) }); } return; } // ((beta 7.25, tower arrow) taken within a finger of its curve (or its line), after what is under it, as a line is
        if (m.kind === 'photo' || (!line && Math.min(m.box[2], m.box[3]) * sc < 3 * d) || (line && m.box[2] * sc < 6 * d) || (pt && pt.id === m.id) || (isNote(m) && !noteNow(m)) || (hid.has(m.id) ? !drw.showHid : m.hidden && !P.keepHid)) return; // ((beta 7.12, Drawing edit) a note deleted since the plan shown was made, an item deleted from the plan: not there; (beta 7.20, Drawing) hidden: there with Show hidden)
        const B = drwMvBox(m, i), a = B[4] * Math.PI / 180, dx = E - B[0], dy = N - B[1], u = dx * Math.cos(a) + dy * Math.sin(a), w = -dx * Math.sin(a) + dy * Math.cos(a);
        if (Math.abs(u) <= B[2] / 2 + mg && Math.abs(w) <= B[3] / 2 + mg) hit.push({ id: m.id, i, ar: line ? B[2] * Math.max(B[3], 2 * mg) * 4 : B[2] * B[3], direct: Math.abs(u) <= B[2] / 2 && Math.abs(w) <= Math.max(B[3] / 2, line ? 2 * d / sc : 0) });
      });
      hit.sort((p, q) => p.ar - q.ar);
      /* ((beta 7.65, F-a) the owner: "automatically added closures and dummy nap on the drawing asplan/asbuilt is not selectable to be able to move both the
         model block and the label. allow it to move and edit as needed by the user") a NAP box tapped where its own label lies (the words inside it, the
         smaller): the box first, so that a drag moves the box with its label and ID; tapped again on the same spot: the label alone, as before */
      for (let k = 0; k < hit.length; k++) { const t = M[hit[k].i]; if (!t || t.kind !== 'naptext' || !t.par) continue; const j = hit.findIndex((h) => h.id === t.par); if (j > k) { hit.splice(k, 0, hit.splice(j, 1)[0]); k++; } }
      /* ((beta 7.29, grid moved) a sheet's frame tapped (within 4 px of it) where nothing else is under the finger itself (only near it, within a finger: a label,
         the cable, an arm beside the frame): the grid first, so that a frame that runs among them is still taken; a label, the cable … tapped on: theirs) */
      { const k = hit.findIndex((h) => h.id === 'sheetgrid'); if (k > 0 && hit[k].dd <= 4 * d / sc && !hit.some((h) => h.id !== 'sheetgrid' && h.direct)) hit.unshift(...hit.splice(k, 1)); }
      hit.forEach((h) => out.push({ id: h.id, i: h.i }));
    }
    if (pt && !pt.near) out.push(pt);
    return out;
  }
  /** (beta 7.25, tower arrow) The shortest distance from q to a polyline Q (model metres; none: Infinity). */
  const drwPolyDist = (Q, q) => { let b = Infinity; for (let k = 1; k < (Q || []).length; k++) { const a = Q[k - 1], c = Q[k], vx = c[0] - a[0], vy = c[1] - a[1], l2 = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((q[0] - a[0]) * vx + (q[1] - a[1]) * vy) / l2)); b = Math.min(b, Math.hypot(a[0] + vx * u - q[0], a[1] + vy * u - q[1])); } return b; };
  /** (beta 7.25, tower arrow) Hidden: a tower's arrow with its tower too (as the plan leaves it off). H: the ids hidden (a Set or an mvHide map). */
  const drwHidOf = (m, H) => { const has = (id) => (H instanceof Set ? H.has(id) : !!(H || {})[id]); return has(m.id) || (m.kind === 'towerarrow' && m.par != null && has(m.par)); };
  /* (stage 32, item 91, box selection) The owner: "can you add on the command selecting via box? if clicked and drag from left to right creates a selection box that
     selects only objects completely inside the box, while dragging from right to left creates a selection box that selects anything inside or touched by the box. this
     will help the user move or copy portions as needed.. apply it to the asplan drawing, CEF and splicings." In Edit (the template plan shown, Labels on):
     - a computer: a press of the left button on the empty plan (nothing a click there would take) and a drag draws a box (modules/cmd/boxsel.js, GeBox: dragged left
       to right a window, a solid blue outline: what is wholly inside; right to left a crossing, a dashed green outline: what is inside or touched); let go, what it
       takes is selected (Shift, Ctrl or Select several: added, and what was already selected taken away). The owner then: "Panning moves to the wheel, the middle
       mouse button and Space + drag, as in CAD": in Edit the plan pans with the middle (or the right) button held, or with Space held and the left button
       (drwSpace); the wheel zooms, as before; a drag that starts on an item moves it, as before; in View (nothing is selected there) a drag still pans.
     - a phone: a finger's drag still pans. More › Box (or its chip on the plan, to turn it off): while it is on, a finger's drag draws the box instead (one that
       starts on what is selected still moves it all); a long press (held still DRW_LP ms) and then a drag draws one too, Box on or off (the owner: "Both a Box
       button and a long press then drag start a box"); two fingers still move and zoom.
     - Copy (the owner: "copies must never land on top of other details. After Copy, the copies follow the pointer until a click or tap places them (base point, then
       place, as in CAD). Esc cancels. On touch, they appear in free room nearby, picked, ready to drag. This goes for the command line's COPY too"): the bar's Copy
       runs the command line's COPY on what is selected (a computer: base point, then the copies follow the pointer until a click; Esc cancels); on a phone the
       copies go at once to free room beside it, selected. Wherever they are put, copies that would land on other details go to the nearest free room (drwCopyFree,
       GeBox.free), said so. A group is one unit: ROTATE with no base point turns it about its own middle.
     What a box takes: what a tap could select one by one (drwCands: the points' symbols, the labels, numbers and details, the texts and photos of yours, the
     arrows, the sheets' grid, the reference lines …), not what is hidden (Show hidden or not), nor an item whose texts are all left off, nor what is too small on
     the screen to be drawn; a line, an area's edge, the sheets' frames and a tower's arrow by their lines, the rest by their box as drawn now. What is selected
     then moves together (a drag on any of them), and the command line's MOVE, COPY, ROTATE, ERASE … work on it, each one Undo step; a box drawn while a
     command asks "Select objects:" is the command's (GeCmd boxSel: added; Shift: taken away), as are its Window and Crossing (inBox). Esc: the box dropped. */
  /** The items a box from p0 to p1 (plan metres) takes (mode 'w': wholly inside; 'c': inside or touched), in the plan's order. */
  function drwInBox(p0, p1, mode) {
    if (!drw || !drw.view || !drwPlanOn() || drw.labels === false || !window.GeBox || !p0 || !p1) return [];
    const P = drw.ph; if (!P || !P.mvIdx) return [];
    const d = window.devicePixelRatio || 1, sc = drw.view.sc, HM = pmeta(drw.project).mvHide || {}, sh = [];
    drwMvs().forEach((m, i) => {
      if (drwHidOf(m, HM) || (m.hidden && !P.keepHid) || m.empty || (isNote(m) && !noteNow(m)) || (m.kind === 'sheetgrid' && S.drawGrid === false)) return; // (hidden, left off, deleted: not taken)
      if (m.kind === 'refline' || m.kind === 'refarea' || m.kind === 'sheetgrid') { sh.push({ id: m.id, lines: (m.paths || []).map((Q) => ((m.kind === 'refarea' || m.closed) && Q.length > 2 ? [...Q, Q[0]] : Q)) }); return; } // (by its lines, as a tap takes it)
      if (m.kind === 'towerarrow') { sh.push({ id: m.id, pts: drwArwPath(m) }); return; }
      const line = m.kind === 'cableline' || m.kind === 'messenger'; if (m.kind !== 'photo' && ((!line && Math.min(m.box[2], m.box[3]) * sc < 3 * d) || (line && m.box[2] * sc < 6 * d))) return; // (too small on the screen to be drawn: not taken, as by a tap)
      const B = drwMvBox(m, i), a = B[4] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = B[2] / 2, h = B[3] / 2;
      sh.push({ id: m.id, pts: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [B[0] + u * c - v * s, B[1] + u * s + v * c]), closed: true });
    });
    return window.GeBox.pick(sh, p0, p1, mode === 'c' ? 'c' : 'w');
  }
  /** A press here (a computer: the left button) is on the empty plan: nothing a click there would take (a point's centre, a photo, an item). */
  const drwEmptyAt = (e) => !drwCands(e).some((c) => c.id || c.photo || (c.pt && c.near));
  /** A box can be drawn by this press: Edit, the plan shown with its labels, nothing being added; a mouse's left button, else Box on (More › Box); a command
   *  waiting: only while it asks what to select. */
  const drwBoxCan = (e, held) => !!drw && drwEditing() && !drwEd && !jnPick && !arPick && !drw.add && drwPlanOn() && drw.labels !== false && !!window.GeBox
    && (e.pointerType === 'mouse' ? e.button === 0 : !!drw.boxOn || !!held) && (!drwCmdWants() || drwCmdSelWaits()); // (held: a finger held still: a long press)
  /** A command asks what to select ("Select objects:"). */
  const drwCmdSelWaits = () => { const s = drwCmd && drwCmd.wants() ? drwCmd.state() : null; return !!(s && s.kind === 'select'); };
  /** The box let go (B: where it began and ended, the page's pixels; Shift held): a command's, or the selection. */
  function drwBoxEnd(B) {
    const mode = window.GeBox.modeOf(B.x0, B.x1), ids = drwInBox(drwEN({ clientX: B.x0, clientY: B.y0 }), drwEN({ clientX: B.x1, clientY: B.y1 }), mode);
    LOG.info('draw.box', { mode, n: ids.length, add: !!B.add, cmd: !!B.cmd });
    if (B.cmd) { if (drwCmd && drwCmd.boxSel) drwCmd.boxSel(ids, !!B.shift); drawDrawing(); return; } // (a command's "Select objects:": added, Shift: taken away; the command gone meanwhile: nothing)
    drwBoxApply(ids, !!B.add, mode);
  }
  /** What a box took selected (add: added, and what was already selected taken away), the bar and the information line with it; nothing: said. */
  function drwBoxApply(ids, add, mode) {
    if (!drw) return; const L = window.GeBox.merge(drwSels(), ids, add); drw.sel = null; drw.selRun = null; drw.tbAll = false; drw.tapC = null; drw.tapLast = null;
    drwCmdSel(L);
    if (!L.length) { const info = $('drawInfo'); info.textContent = mode === 'c' ? 'Nothing in the box nor touched by it' : 'Nothing wholly inside the box: drag from right to left to take what it touches too'; info.hidden = false; $('drawHint').hidden = true; }
  }
  /** The box being drawn dropped (Esc, a second finger). */
  function drwBoxDrop() { if (!drw || !drw.box) return false; drw.box.dead = true; drw.box = null; if (window.GeBox) window.GeBox.hide(document); return true; }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drw && drw.box) { e.preventDefault(); e.stopPropagation(); drwBoxDrop(); } }, true); // (Esc: the box first, before the command line's Esc)
  /** Box on or off (More › Box, its chip): while on, a finger's drag on the plan draws a box (a mouse's does on the empty plan anyway). */
  function drwBoxSet(on, why) {
    if (!drw) return; const v = !!on && drwEditing(); if (!!drw.boxOn === v) { drwBoxChip(); return; } drw.boxOn = v; if (v && drw.add) drwAddEnd(); LOG.info('draw.box.mode', { on: v, why: why || 'button' });
    drwBoxChip(); drwIcoRender();
  }
  /** The chip on the plan while Box is on (a tap: off). */
  function drwBoxChip() { const c = $('drawBoxOn'); if (!c) return; const on = !!(drw && drw.boxOn && drwEditing() && !drwEd && !$('drawing').hidden); if (c.hidden !== !on) c.hidden = !on; }
  /** (stage 32) How long a finger is held still before a drag draws a box (ms). */
  const DRW_LP = 450;
  /* Space held over the plan (a computer): the left button pans (drwSpace: { used: a drag panned }); Space let go without a drag: Space as it was (the command line:
     its Enter, or the last command again). The plan's other keys and a field being typed in keep their Space. */
  let drwSpace = null;
  const drwSpaceOk = (e) => { const t = e.target; return !!drw && !!drw.ptrIn && !$('drawing').hidden && stack[stack.length - 1] === 'drawing' && !typingIn(t) && $('askBox').hidden && !boxOpen() && $('drawTxtBox').hidden
    && !(drwCmd && drwCmd.state().text) && !(t && t.closest && t.closest('button, a, select, summary, input, textarea, [role=button], [role=menuitem], .gecmd-sheet, .gecmd-bar')); };
  window.addEventListener('keydown', (e) => { if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return; if (!drwSpace && (e.repeat || !drwSpaceOk(e))) return;
    e.preventDefault(); e.stopPropagation(); if (!drwSpace) { drwSpace = { used: false }; const cv = $('drawCanvas'); if (!drw.ptrs.size) cv.style.cursor = 'grab'; } }, true); // (before the command line's keys)
  window.addEventListener('keyup', (e) => { if (e.key !== ' ' || !drwSpace) return; const W = drwSpace; drwSpace = null; e.preventDefault(); if (drw && drw.hov) drwHover(drw.hov);
    if (W.used || !drwCmd || !drwCmdOn()) return; const s = drwCmd.state(); if (s.open || s.cmd) drwCmd.enter(); else if (s.last) drwCmd.run(s.last); }, true);
  { const cv = $('drawCanvas'); cv.addEventListener('pointerenter', () => { if (drw) drw.ptrIn = true; }); cv.addEventListener('pointerleave', () => { if (drw) drw.ptrIn = false; }); }
  let drwPtrLast = 'mouse'; window.addEventListener('pointerdown', (e) => { drwPtrLast = e.pointerType || 'mouse'; }, true); // (the bar's Copy: a mouse's click or a finger's tap)
  /** Where copies of ids go, d (E, N metres) asked: d, or the nearest free room where none lands on another detail (the plan's items as drawn now, the originals
   *  too; not the lines, the sheets' grid nor the reference lines): { d, moved, full }. */
  function drwCopyFree(ids, d) {
    if (!drw || !drw.view || !window.GeBox) return { d, moved: false, full: false };
    const HM = pmeta(drw.project).mvHide || {}, NO = new Set(['sheetgrid', 'gridname', 'refline', 'refarea', 'cableline', 'messenger', 'towerarrow']), P = drw.ph || {};
    const px = drw.view.sc / (window.devicePixelRatio || 1), gap = Math.max(0.3, 6 / px); // (screen pixels a metre; a gap of 6 pixels at least)
    const big = (id) => { const m = mvById(id), i = mvIx(id); if (!m || i == null) return null; const B = drwMvBox(m, i), a = B[4] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = B[2] * 0.6 + gap, h = B[3] * 0.6 + gap; // (a copy as a text of yours is drawn a little larger than the label it copies: room for it)
      return { pts: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [B[0] + u * c - v * s, B[1] + u * s + v * c]), closed: true }; };
    const copies = ids.map(big).filter(Boolean);
    const others = drwMvs().filter((m) => !NO.has(m.kind) && !drwHidOf(m, HM) && !(m.hidden && !P.keepHid) && !m.empty && !(isNote(m) && !noteNow(m))).map((m) => drwCmdOut(m.id)).filter(Boolean);
    return window.GeBox.free(copies, others, d, { step: Math.max(0.5, 14 / px), rings: 40, grid: 0.01 });
  }
  /** The bar's Copy on what is selected: a mouse (or a pen): the command line's COPY (base point, then the copies follow the pointer until a click places them;
   *  Esc cancels); a finger: copied at once into the free room beside it, the copies selected, ready to drag. */
  async function drwCopyGo(L) {
    const ids = L.map((m) => m.id); if (!ids.length) return;
    if (drwPtrLast !== 'touch' && drwCmd && drwCmd.run('COPY')) return;
    const P = ids.map((id) => drwCmdOut(id)).filter(Boolean).flatMap((o) => o.pts); if (!P.length) return; const w = Math.max(...P.map((p) => p[0])) - Math.min(...P.map((p) => p[0]));
    const r = await drwCmdCopy(ids, [w + Math.max(1, 0.15 * w), 0], true); if (r && r.say) toast(r.say, 4500);
  }
  /* (beta 7.25, tower arrow) The owner (on beta 7.24, a tower's curved arrow over the labels): "add a way to allow user to edit this arrow as well. sometimes it blocks
     data and cannot be edit..". A tower's arrow (or its line to its point) is an item of its own (tarr:<siteId>, the part of its site): selected alone (taken near its
     curve), hidden or shown, coloured, its width (Size − / +: an arrow) or its weight (a line), Back to automatic; three handles: its tail (where it starts: else by the
     tower, wherever the tower goes), its tip (else at its point) and its bend (the round one at its middle: more or less curved, straight, to the other side). Kept in
     mvPin { from, to: [dE, dN] from its point, bend } (dxftpl.js reads them as job.pins), one Undo step each; with Automatic Off drawn at once (dxfpdf.js planEdit). */
  /** Its state now: the report's (the plan shown), else as dragged (hD: a handle held): { pt, A (its tail), B (its tip), bend, line } */
  const drwArwNow = (m, hD) => { const a = m.arrow || {}, au = a.auto || {}, pt = a.pt || m.anchor, t = drw && drw.project ? (pmeta(drw.project).mvPin || {})[m.id] : null, T = isObj(t) ? t : {}, at = (v) => (isEN(v) ? [pt[0] + +v[0], pt[1] + +v[1]] : null);
    const o = { pt, A: at(T.from) || au.from || a.from, B: at(T.to) || au.to || a.to, bend: a.line ? 0 : T.bend != null && Number.isFinite(+T.bend) ? Math.max(-3, Math.min(3, +T.bend)) : au.bend != null ? +au.bend : +a.bend || 0, line: !!a.line, auto: au };
    if (a.line && !isEN(T.from) && a.set && !a.set.from && a.from) o.A = a.from; // (a line's tail as drawn: turned or sized with its tower)
    if (hD && hD.id === m.id) { if (hD.A) o.A = hD.A; if (hD.B) o.B = hD.B; if (hD.bend != null) o.bend = hD.bend; } return o; };
  /** Its curve (as dxftpl.js arwPts / arwC draw it, every 4th point; a line: its tail to its tip) */
  const drwArwCurve = (S) => { if (S.line || !S.A || !S.B) return S.A && S.B ? [S.B, S.A] : []; const A = S.A, B = S.B, dx = B[0] - A[0], dy = B[1] - A[1], C = [(A[0] + B[0]) / 2 - dy * S.bend, (A[1] + B[1]) / 2 + dx * S.bend], P = [];
    for (let k = 0; k <= 20; k++) { const t = k / 20; P.push([(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]]); } return P; };
  const drwArwPath = (m) => (m.arrow && Array.isArray(m.arrow.path) && m.arrow.path.length > 1 ? m.arrow.path : drwArwCurve(drwArwNow(m)));
  /** (beta 7.11, Drawing tools) What a finger pressed there drags: a selected item under it (the selection with it), else a photo frame or an item that moves
   *  without being selected (a label, a number, the details, a symbol: never a pole or a site, which are selected first so that a pan over them moves nothing),
   *  null: the drawing is panned. A point's centre pressed: only its pole (or site) when selected. */
  function drwGrabAt(e) {
    const C = drwCands(e); if (!C.length) return null; const sel = new Set(drwSels()), mv = (id) => { const m = mvById(id); return !!m && canOf(m).move !== false; };
    for (const c of C) if (c.id && sel.has(c.id) && mv(c.id)) return c.photo && sel.size === 1 ? { photo: c.photo } : { id: c.id };
    for (const c of C) { if (c.pt) return null; if (c.photo) return { photo: c.photo }; if (c.id && mv(c.id) && !/^(pole|site):/.test(c.id) && c.id !== 'sheetgrid') return { id: c.id }; } // ((beta 7.29, grid moved) the map sheets: dragged once selected (a pan over a sheet's edge moves nothing)
    return null;
  }
  /** (beta 7.12, Drawing edit) How far the plan shown would draw point pid now from where it drew it (metres): to its plan-only place (poleAt, 7.11), or as far as its
   *  record's place moved since the plan was made (report pts at made time, ptsAt), or as given (SH: a move being kept); [0, 0]: where it is. */
  const drwPtShift = (pid, M, SH) => { const id = String(pid); if (SH && SH.has(id)) return SH.get(id); const P = drw && drw.ph, a = P && P.drawnAt ? P.drawnAt[id] : null; if (!a) return [0, 0];
    const q = ((M || {}).poleAt || {})[id]; if (Array.isArray(q)) return [q[0] - a[0], q[1] - a[1]]; const s0 = P.ptsAt && P.ptsAt[id], it = s0 ? drwEdById(id) : null; return it ? [it.xy[0] - s0[0], it.xy[1] - s0[1]] : [0, 0]; };
  /** (beta 7.76.1; the owner, a photo of an LCP's ID being moved: "a guiding line is generated pointing where it is related to, but NAP labels should be this line is pointing to not on the pole")
   *  An ODN plan: the box an ID names (a NAP's or an LCP's own half of the block, as it stands now), a closure's label its closure; null: the point (its place kept is still measured from there). */
  function drwNamesAt(m) {
    if (!m || !drw || !isOdn(drw.project)) return null; const id = m.kind === 'idtext' && Array.isArray(m.mk) ? m.par : m.kind === 'closurelabel' ? m.id.replace(/^clolbl:/, 'clo:') : null, i = id ? mvIx(id) : null, b = i != null ? drwMvs()[i] : null; if (!b) return null;
    const B = drwMvBox(b, i), t = ((B[4] || 0) - (b.box[4] || 0)) * Math.PI / 180, [x, y] = m.mk || [0, 0]; return [B[0] + x * Math.cos(t) - y * Math.sin(t), B[1] + x * Math.sin(t) + y * Math.cos(t)];
  }
  /** (beta 7.11, Drawing tools) Where an item's pin is measured from now (metres): its anchor as the plan shown has it, moved with its pole (a cable label, a span
   *  length: with its span's poles) where a pole was moved since (M: pmeta(); job.poleAt then; report.drawnAt: where the plan shown draws each point). */
  function drwAnchorNow(m, M, SH) {
    const D = (pid) => drwPtShift(pid, M, SH); // ((beta 7.12, Drawing edit) its plan-only place (poleAt), its record moved since, or a move being kept (SH))
    const sp = Array.isArray(m.span) && m.span.length === 2 ? m.span : m.kind === 'span' && /^span:/.test(m.id) ? m.id.slice(5).split('|') : null;
    if (m.kind === 'cable' || m.kind === 'span') { if (!sp) return m.anchor.slice(); const A = D(String(sp[0])), B = D(String(sp[1])); return [m.anchor[0] + (A[0] + B[0]) / 2, m.anchor[1] + (A[1] + B[1]) / 2]; }
    const pid = pidOf(m); if (pid == null) return m.anchor.slice(); const d = D(pid); return [m.anchor[0] + d[0], m.anchor[1] + d[1]];
  }
  /** (beta 7.11, Drawing tools) An item's angle as kept by hand (degrees; null: as the plan puts it). */
  const drwRotOf = (m, M) => { const MM = M || pmeta(drw.project);
    if (isNote(m)) { const n = noteNow(m, MM); return n && +n.rot ? +n.rot : null; } // ((beta 7.12, Drawing edit) a note: its own turn)
    if (m.kind === 'details') { const v = (MM.lblPin || {})[m.point]; if (Array.isArray(v) && v.length > 2 && v[2] != null) return +v[2]; }
    if (m.kind === 'cable') { const v = (MM.cabPin || {})[m.key]; if (v && v.rot != null) return +v.rot; }
    const t = (MM.mvPin || {})[m.id]; return t && t.rot != null ? +t.rot : null; };
  /** (beta 7.57, Tidy label turn) An item's angle as kept by hand, as the plan prints it (degrees; null: as the plan puts it): a pole's details read upright, as
   *  dxftpl.js prints them in Standard and Tidy (readable: a kept -90 prints at 90), so that the Drawing shows the turn the PDF prints, never one only on screen. */
  const drwRotPrinted = (m, M) => { const r = drwRotOf(m, M); if (r == null || m.kind !== 'details') return r; let d = ((r % 360) + 360) % 360; if (d > 90 && d <= 270) d -= 180; return d; };
  /** Each item drawn where its pin puts it until the plan made with it comes (lifted off the plan by the difference), the others where the plan has them
   *  (one placed by hand and now back to automatic: where it is, until then); a block's photo with its block. After every change and every plan shown.
   *  ((beta 7.11, Drawing tools) and turned, sized, in its colour and font as set since the plan shown was made; a pole moved: there, with what is on it.) */
  function drwMvShowPins() {
    const P = drw && drw.ph, PL = P && P.plan; if (!PL || !PL.lifted || !P.mv || !P.mvIdx) return;
    const M = pmeta(drw.project), want = new Map(), J = P.tools || {}, moved = new Map();
    for (const pid of Object.keys(P.drawnAt || {})) { const d = drwPtShift(pid, M); if (Math.hypot(d[0], d[1]) > 0.02) moved.set(String(pid), d); } // (the poles moved since: by how much ((beta 7.12) on the plan only, or their record))
    const zNow = drwOrderNow(M), zMade = drwOrderNow({ mvOrder: J.order || [] }); // ((beta 7.12, Drawing edit) each item's last draw order op, now and as the plan shown was made)
    const alive = new Set(points.filter((q) => q.project === drw.project).map((q) => String(q.id))); // ((beta 7.12) a point deleted since the plan was made: what is on it not drawn until the plan made without it comes)
    if (drw.plan === 'b' || drw.plan === 'm') drw.items.forEach((it) => alive.add(String(it.p.id))); // ((beta 7.24, RTA strategy) the proposed poles plan: its own proposed poles are there)
    P.mv.forEach((m, i) => {
      /* ((beta 7.20, Drawing) hidden (mvHide; the preview's drawing keeps it, job.hideKeep): not drawn, or faded with Show hidden; shown again: drawn at once.
         7.12: deleted from the plan, or its point deleted, since it was made: not drawn until the plan made without it comes) */
      const hidNow = drwHidOf(m, M.mvHide), gh = (w) => (hidNow ? { off: w ? w.off : [0, 0], xf: { ...((w && w.xf) || {}), ghost: true } } : w);
      if ((hidNow && !drw.showHid) || (((J.hide || []).includes(m.id) || (m.kind === 'towerarrow' && (J.hide || []).includes(m.par))) && !P.keepHid) || (pidOf(m) != null && /^(pole|site|sitelbl|sitename|nap|clo|clolbl|loop|loopsym|guy|gnd|arm|lbl|num|ph|clamp|msg|msgtext|idt|ll|clobub|gtx|atx|tarr):/.test(m.id) && !alive.has(String(pidOf(m))))) { want.set(i, { off: [0, 0], xf: { hide: true } }); return; }
      if (isNote(m)) { want.set(i, gh(drwNoteLift(m, M))); return; } // ((beta 7.12, Drawing edit) a note: where, how turned and sized it is now, from the note itself; deleted: hidden)
      const z = zNow.get(m.id) !== zMade.get(m.id) ? (/^(front|forward)$/.test(zNow.get(m.id) || '') ? 1 : /^(back|backward)$/.test(zNow.get(m.id) || '') ? -1 : 0) : 0; // ((beta 7.12) over or under the rest until the plan made with it comes)
      if (m.kind === 'photo') { if (!want.has(i)) want.set(i, gh(z ? { off: [0, 0], xf: { z } } : null)); return; }
      const pin = drwPinOf(m, M), pid = pidOf(m); let off = null;
      const tE = isSnap(m) ? (M.mvPin || {})[m.id] : null; // ((stage 37, item 143) snapped where the cables meet: there until the plan made with it comes)
      if (tE && tE.end && Array.isArray(tE.at) && tE.along == null) { const an = drwAnchorNow(m, M), dx = an[0] + +tE.at[0] - m.box[0], dy = an[1] + +tE.at[1] - m.box[1]; if (Math.hypot(dx, dy) > 0.02) off = [dx, dy]; }
      else if (isSnap(m)) { const al = drwAlongNow(m, M); if (Math.abs(al - (+m.along || 0)) > 0.02) { const A = pathNear(m.path, [m.box[0], m.box[1]]); if (A) { const q = pathAt(m.path, A.s + al - (+m.along || 0)); off = [q[0] - A.q[0], q[1] - A.q[1]]; } } else if (pid != null && moved.has(pid)) off = moved.get(pid); } // ((beta 7.12, Drawing edit) slid along its cable: there until the plan made with it comes)
      else if (ptMoves(m) && pid != null) { if (moved.has(pid)) off = moved.get(pid); }
      else if (pin) { const an = drwAnchorNow(m, M), dx = an[0] + +pin[0] - m.box[0], dy = an[1] + +pin[1] - m.box[1]; if (Math.hypot(dx, dy) > 0.02) off = [dx, dy]; }
      else if (m.how === 'by hand') { const L = PL.lifted.get(i); off = L ? L.off : null; }
      else if (pid != null && moved.has(pid)) off = moved.get(pid); // (on a pole moved: with it until the plan made with it comes)
      else if ((m.kind === 'cable' || m.kind === 'span') && moved.size) { const an = drwAnchorNow(m, M); if (Math.hypot(an[0] - m.anchor[0], an[1] - m.anchor[1]) > 0.02) off = [an[0] - m.anchor[0], an[1] - m.anchor[1]]; }
      if (m.kind === 'gridname' && !pin) { const gs = drwGridShift(); if (gs[0] || gs[1]) off = off ? [off[0] + gs[0], off[1] + gs[1]] : gs; } // ((beta 7.31, instant edits) a sheet's name with its sheet, as the grid is dragged or moved, until the plan made on it comes
      // ((beta 7.11, Drawing tools) turned, sized, its colour or font changed since the plan shown was made)
      const C = canOf(m), sw = styOf(m, M.mvStyle, M.mvKind), sm = styOf(m, J.style, J.styleKind), rw = C.rotate ? drwRotPrinted(m, M) : null, X = {}; // ((beta 7.57, Tidy label turn) as the plan prints it; an item the plan cannot turn (can.rotate false): never shown turned
      if (rw != null && Math.abs(((rw - m.box[4] + 540) % 360) - 180) > 0.05) { X.rot = ((rw - m.box[4] + 540) % 360) - 180; X.piv = C.about ? C.about.slice() : [m.box[0], m.box[1]]; }
      const fs = (+sw.scale || 1) / (+sm.scale || 1), fh = (+sw.h || 1) / (+sm.h || 1), f = C.scale && C.text ? fs * fh : C.scale ? fs : C.text ? fh : 1;
      if (Math.abs(f - 1) > 1e-3) { X.sc = f; if (!X.piv) X.piv = C.about ? C.about.slice() : (m.kind === 'closurelabel' || m.kind === 'bubble') && Math.abs(fs - 1) > 1e-3 ? m.anchor.slice() : [m.box[0], m.box[1]]; } /* ((beta 7.22, parts) a bubble's circle: about its closure) */ // (an attachment from where it meets its pole; a closure's bubble about its closure, its label with it: as the plan sizes them)
      if (sw.color && sw.color !== sm.color) X.col = drwAciCss(sw.color);
      if ((sw.bold != null || sw.italic != null) && (!!sw.bold !== !!sm.bold || !!sw.italic !== !!sm.italic)) X.font = (sw.bold ? 1 : 0) + (sw.italic ? 2 : 0);
      if (z) X.z = z;
      { const tw = (M.mvText || {})[m.id]; if (Array.isArray(tw) && canOf(m).text && JSON.stringify(tw) !== JSON.stringify((J.text || {})[m.id] || null)) X.lines = tw.map((x) => (x == null ? '' : String(x))); } // ((beta 7.20, Drawing) its text as edited since, until the plan made with it comes)
      if (hidNow) X.ghost = true; // ((beta 7.20, Drawing) hidden, Show hidden on: faded)
      const xf = Object.keys(X).length ? X : null;
      const par = drwStays(m, M) ? null : want.get(i); want.set(i, off || xf ? { off: off || (par ? par.off : [0, 0]), xf } : par || null); // ((beta 7.11) carried by a parent set before (a pole moved, a block placed by hand): with it, unless placed by hand itself) ((beta 7.22, parts) a text placed by hand: where it was put)
      for (const w of m.with || []) { const j = P.mvIdx.get(w); if (j != null && !want.get(j) && !drwStays(P.mv[j], M)) want.set(j, off ? { off, xf: null } : null); }
    });
    for (const [i, w] of want) drwPlanLift(PL, i, w ? w.off : null, w ? w.xf : null);
  }
  /** (beta 7.12, Drawing edit) The draw order kept (M: pmeta(), or { mvOrder }): each item's last op (front, forward, backward, back). */
  const drwOrderNow = (M) => { const o = new Map(); for (const x of (M && Array.isArray(M.mvOrder) ? M.mvOrder : [])) if (x && x.id) o.set(String(x.id), String(x.op)); return o; };
  /** (beta 7.12, Drawing edit) A note item drawn as the note is now until the plan made with it comes: moved by at, turned by rot (about at), sized by h (a text)
   *  or size (a photo), its colour and font; deleted since: hidden. { off, xf } for drwPlanLift, or null (as made). */
  function drwNoteLift(m, M) {
    const n = noteNow(m, M), n0 = noteMade(m); if (!n) return { off: [0, 0], xf: { hide: true } }; if (!n0) return null;
    const X = {}, off = [+n.at[0] - +n0.at[0], +n.at[1] - +n0.at[1]], dr = (+n.rot || 0) - (+n0.rot || 0);
    if (Math.abs(dr) > 0.05) { X.rot = dr; X.piv = [+n0.at[0], +n0.at[1]]; }
    const f = n.kind === 'photo' ? (+n.size || +m.box[2] || 1) / (+n0.size || +m.box[2] || 1) : (+n.h || 1) / (+n0.h || 1); if (Math.abs(f - 1) > 1e-3) { X.sc = f; if (!X.piv) X.piv = [+n0.at[0], +n0.at[1]]; }
    if (n.color && n.color !== n0.color) X.col = drwAciCss(n.color);
    if (!!n.bold !== !!n0.bold || !!n.italic !== !!n0.italic) X.font = (n.bold ? 1 : 0) + (n.italic ? 2 : 0);
    if (Array.isArray(n.lines) && JSON.stringify(n.lines) !== JSON.stringify(n0.lines || null)) X.lines = n.lines.map((x) => (x == null ? '' : String(x))); // ((beta 7.20, Drawing) its text as edited since)
    const moved = Math.hypot(off[0], off[1]) > 0.02; return moved || Object.keys(X).length ? { off: moved ? off : [0, 0], xf: Object.keys(X).length ? X : null } : null;
  }
  /** (beta 7.11, Drawing tools) An AutoCAD colour as the plan's PDF prints it (7: black on the paper). */
  const drwAciCss = (c) => { const A = window.GeDxfPdf && window.GeDxfPdf.ACI, v = A && A[+c] ? A[+c] : { 1: [255, 0, 0], 2: [255, 255, 0], 3: [0, 255, 0], 4: [0, 255, 255], 5: [0, 0, 255], 6: [255, 0, 255], 7: [0, 0, 0], 8: [128, 128, 128] }[+c] || [0, 0, 0]; return `rgb(${v[0]},${v[1]},${v[2]})`; };
  /** (beta 7.11, Drawing tools) The items selected on the plan shown (ids; the last one tapped last). */
  const drwSels = () => { if (!drw || !Array.isArray(drw.mvSels)) return []; const P = drw.ph; return P && P.mvIdx ? drw.mvSels.filter((id) => P.mvIdx.has(id)) : []; };
  /** (beta 7.11, Drawing tools) Nothing selected any more (Esc, a tap on the empty plan, ✕): true when something was. */
  function drwSelClear(quiet) {
    if (!drw) return false; drwNudgeEnd(); const had = drwSels().length > 0 || drw.mvSel != null || drw.selPh != null; drw.mvSels = []; drw.mvSel = null; drw.selPh = null; drw.tbMore = false; drw.tbAll = false; drw.tbX = false; drw.tapC = null;
    if (had && !quiet) { $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; drwTbRender(); drawDrawing(); } return had;
  }
  /** The information line for what is selected: one item as 7.10 says it (placed by hand: Back to automatic); several: how many and what. */
  function drwSelSay() {
    const L = drwSels(), info = $('drawInfo'); if (!L.length) return;
    if (L.length === 1) { const m = mvById(L[0]); if (m && m.kind === 'photo') { drwPhSay(m.point); drwAllSay(); return; } if (m) { drwMvSay(m); drwAllSay(); return; } }
    const nm = L.map((id) => { const m = mvById(id); return m ? drwMvName(m) : id; });
    info.textContent = `${L.length} selected: ${nm.slice(0, 4).join(', ')}${nm.length > 4 ? '…' : ''}${drw.tbMore ? ' · tap more to add or take off' : ''}`;
    info.hidden = false; $('drawHint').hidden = true; drwAllSay();
  }
  /** All like it: the information line says which items the styles go to (a turn, a move, Existing / Proposed: these selected only). */
  function drwAllSay() {
    if (!drw.tbAll) return; const K = [...new Set(drwSels().map((id) => { const m = mvById(id); return m ? m.kind : null; }).filter(Boolean))].map((k) => (MV_NOUN[k] || ['item', 'items'])[1]);
    if (K.length) { const sp = document.createElement('span'); sp.className = 'drwall'; sp.textContent = ` · the style for all ${K.length > 1 ? `${K.slice(0, -1).join(', ')} and ${K[K.length - 1]}` : K[0]}`; const b = $('drawInfo').querySelector('button'); $('drawInfo').insertBefore(sp, b || null); }
  }
  /** One item said: what it is, placed by hand or where the plan puts it, across a sheet's edge (7.10's words). */
  function drwMvSay(m) {
    if (isNote(m)) { const info = $('drawInfo'); info.textContent = `${drwMvName(m)}${drwSels().length === 1 && drw.tbMore ? ' · tap more to add' : ''} · your own, not from a record: drag it to move it${canText(m) ? ', double-tap to edit it' : ''}; Delete takes it off (↶ brings it back)`; info.hidden = false; $('drawHint').hidden = true; return; } // ((beta 7.12, Drawing edit) a note)
    const i = mvIx(m.id), M = pmeta(drw.project), pin = drwPinOf(m), hand = !!pin || drwHandOf(m, M), info = $('drawInfo'), cut = pin ? drwMvCut(m, i) : null; // ((beta 7.10, Plan kept) across a sheet's edge: said, as a photo's)
    const pole = ptMoves(m), how = hand && m.kind === 'sheetgrid' ? (() => { const g = M.gridOff || {}, f = (v, a, b) => `${Math.abs(+v || 0).toFixed(1)} m ${+v < 0 ? b : a}`; return `moved by hand, ${f(g.e, 'east', 'west')} and ${f(g.n, 'north', 'south')} of where the plan puts it: drag a sheet's frame to move it again`; })() : hand ? (isSnap(m) && ((M.mvPin || {})[m.id] || {}).along != null ? 'slid along its cable by hand' : pole && (M.poleAt || {})[pidOf(m)] ? 'moved on the plan (its record\'s place stays)' : pin ? 'placed by hand on the plan' : 'changed by hand on the plan') : `where the plan puts it: ${pole ? 'drag it to move it (its record\'s place moves with it: ↶ undoes)' : isSnap(m) ? (m.kind === 'closure' && drwCloEndOn() ? 'drag it along its cable, or onto where cables meet at its pole' : 'drag it along its cable') : m.kind === 'nap' && drwCloEndOn() && (drwNapEnds(m) || []).length ? 'drag it to place it by hand, or onto where cables meet at its pole' /* ((stage 38, item 144) a NAP box) */ : m.kind === 'towerarrow' ? `drag its tail or its tip${m.arrow && m.arrow.line ? '' : ', or its bend (the handle at its middle)'} to place it by hand` : /^ref(pin|line|area)$/.test(m.kind) ? 'its colour, its size or width and Hide (it stays where the reference puts it)' : m.kind === 'sheetgrid' ? 'drag a sheet\'s frame (or the arrow keys): the whole grid moves and the sheets are made again on it' : 'drag it to place it by hand'}`; // ((beta 7.25) a tower's arrow: by its handles
    const app = /^(closure|closurelabel|nap|naptext)$/.test(m.kind || '') ? cloAppOf(points.find((x) => String(x.id) === String(pidOf(m) || String(m.id).split(':')[1]))) : {}, appSay = (m.kind === 'closure' || m.kind === 'closurelabel' ? app.clo : app.n1 || app.n2) ? ` · ${CLO_SAY}: yours to move and change like any other` : ''; // ((beta 7.65, F-a) the app's box: said, and as free to move as the user's own
    info.textContent = `${drwMvName(m)}${drwSels().length === 1 && drw.tbMore ? ' · tap more to add' : ''} · ${how}${cut ? ` · across the edge of sheets ${andList(cut)}: it prints cut on both, drag it inside one` : ''}${m.empty ? ' · its texts left off (Edit text, or Automatic, brings them back)' : ''}${appSay}${drwZSay(m)}`; // ((beta 7.12, Drawing edit) nothing of it drawn; what it is drawn over and under)
    if (hand) { const b = document.createElement('button'); b.type = 'button'; b.id = 'drawMvAuto'; b.className = 'btn small'; b.textContent = 'Back to automatic'; b.addEventListener('click', () => drwMvAuto(m.id)); info.appendChild(b); }
    info.hidden = false; $('drawHint').hidden = true;
  }
  /** (beta 7.12, Drawing edit) What an item whose draw order was changed by hand is drawn over and under, among the items its box touches (report.movable z: its
   *  place in the draw order), or '' (as the plan draws it: not said). */
  function drwZSay(m) {
    if (m.z == null || !drw || !drw.ph || !(pmeta(drw.project).mvOrder || []).some((o) => o && o.id === m.id)) return ''; const ext = (B) => { const a = B[4] * Math.PI / 180, ex = (Math.abs(Math.cos(a)) * B[2] + Math.abs(Math.sin(a)) * B[3]) / 2, ey = (Math.abs(Math.sin(a)) * B[2] + Math.abs(Math.cos(a)) * B[3]) / 2; return [B[0] - ex, B[1] - ey, B[0] + ex, B[1] + ey]; };
    const A = ext(m.box); let over = 0, under = 0;
    for (const q of drw.ph.mv || []) { if (q === m || q.z == null || q.empty) continue; const Q = ext(q.box); if (Q[0] > A[2] || Q[2] < A[0] || Q[1] > A[3] || Q[3] < A[1]) continue; if (q.z < m.z) over++; else under++; }
    return over || under ? ` · drawn ${[over ? `over ${over}` : '', under ? `under ${under}` : ''].filter(Boolean).join(' and ')} of what it touches` : '';
  }
  /** (beta 7.11, Drawing tools) An item changed by hand (placed, turned, styled, its pole moved). */
  const drwHandOf = (m, M) => { const MM = M || pmeta(drw.project); if (isNote(m)) return false; if (m.kind === 'sheetgrid') return isObj(MM.gridOff); /* ((beta 7.29, grid moved)) */ return !!(drwPinOf(m, MM) || (MM.mvPin || {})[m.id] || (MM.mvStyle || {})[m.id] || (MM.mvText || {})[m.id] || (MM.mvHide || {})[m.id] || (MM.mvOrder || []).some((o) => o && o.id === m.id) || ((m.kind === 'pole' || m.kind === 'site') && (MM.poleAt || {})[pidOf(m)])); }; // ((beta 7.12, Drawing edit) its text, its draw order; a note is the user's own: never "by hand", no Back to automatic)
  /** An item tapped: the information line says what it is, placed by hand with Back to automatic ((beta 7.11, Drawing tools) selected, with the toolbar;
   *  how 'add': Shift / Ctrl + click or Select more: added to the selection, or taken off it). */
  function drwMvTap(id, how) {
    const P = drw && drw.ph, i = P && P.mvIdx ? P.mvIdx.get(id) : null, m = i != null ? P.mv[i] : null; if (!m) return;
    drw.sel = null; drw.selRun = null; drw.selPh = null;
    if (how === 'add') { const L = drwSels(), k = L.indexOf(id); if (k >= 0) L.splice(k, 1); else L.push(id); drw.mvSels = L; drw.mvSel = L.length ? L[L.length - 1] : null; }
    else { if (!(drwSels().length === 1 && drwSels()[0] === id)) drw.tbAll = false; drw.mvSels = [id]; drw.mvSel = id; } // (another item: "This one" again)
    if (!drw.mvSels.length) { $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; } else drwSelSay();
    if (drw.mvSels.length === 1 && m.kind === 'photo' && drw.mvSels[0] === id) drw.selPh = String(m.point);
    drwTbRender();
    if (cefHooks.drawSync) cefHooks.drawSync(); if (splHooks.drawSync) splHooks.drawSync(); drawDrawing();
  }
  /** An item let go after a drag (dx, dy: canvas pixels): kept where it was let go (its pin), drawn there until the plan made with it comes ((beta 7.11, Drawing
   *  tools) the selection dragged with it: each kept so; a pole or a site: where the plan draws it (poleAt), the items on it measured from there). */
  function drwMvDrop(id, dx, dy, G) {
    const P = drw && drw.ph, i = P && P.mvIdx ? P.mvIdx.get(id) : null, m = i != null ? P.mv[i] : null; if (!m || (m.kind === 'photo' && !(G && G.grp && G.grp.length > 1))) { if (drw) drawDrawing(); return; }
    if (m.kind === 'sheetgrid') { drwGridMove(dx / drw.view.sc, -dy / drw.view.sc); return; } // ((beta 7.29, grid moved) the whole grid
    const grp = (G && G.grp && G.grp.length ? G.grp : [id]).map(mvById).filter((q) => q && canOf(q).move !== false), sc = drw.view.sc, dE = dx / sc, dN = -dy / sc, proj = drw.project, PL = P.plan;
    if (!grp.length) { drawDrawing(); return; }
    const offOf = (q) => { const L = PL && PL.lifted ? PL.lifted.get(mvIx(q.id)) : null; return L ? L.off : [0, 0]; }; let at = null; // (the photos' places, new: the preview kept for this job stays as it was made)
    // the poles and sites first ((beta 7.12, Drawing edit) the point itself, as its pin moved on the map: its record's place moved as far as it was dragged from where
    // the plan draws it, adjusted, updated by this user; its plan-only place (7.11's poleAt) let go. SH: how far each is drawn from where the plan shown has it, now:
    // the items on it are measured from there. The other items as before; one step of Undo for all of it)
    const recs = [], prev = [], SH = new Map(), now = new Date().toISOString(), lock = [], recIds = [], rhAt = []; // ((beta 7.14, Changed by hand) recIds: the elements whose record moved) ((beta 7.26) rhAt: proposed poles placed by hand)
    for (const q of grp) {
      if (!ptMoves(q)) continue; const pid = pidOf(q), p = points.find((x) => String(x.id) === String(pid)), it = drwEdById(pid);
      if (!p && it && it.p.rtaOf != null) { const w = drwAt(it), E = w[0] + dE, N = w[1] + dN, ll = C.utmInverse(E, N, drw.zone, !!drw.south); rhAt.push([it.p.rtaOf, [+(+ll[0]).toFixed(7), +(+ll[1]).toFixed(7)], String(pid), [E, N]]); continue; } // ((beta 7.26, RTA plans editable) a plan's proposed pole dragged: its place by hand, kept on its pole's record) ((beta 7.27, proposed pole drag) where it was let go: from where the Drawing draws it (the plan's place, drwAt), not its record's (the plan may draw it beside the road))
      if (!p || !it) continue;
      const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) { lock.push(lk); continue; }
      const o = offOf(q), s0 = P.ptsAt && P.ptsAt[pid], E = (s0 ? s0[0] + o[0] : it.xy[0]) + dE, N = (s0 ? s0[1] + o[1] : it.xy[1]) + dN, ll = C.utmInverse(E, N, drw.zone, !!drw.south);
      prev.push(JSON.parse(JSON.stringify(p))); recs.push({ ...p, lat: +(+ll[0]).toFixed(7), lon: +(+ll[1]).toFixed(7), adjusted: true, updated: now, updatedBy: byLine() }); SH.set(String(pid), [o[0] + dE, o[1] + dN]); recIds.push([q.id, [String(pid)]]);
    }
    if (rhAt.length && grp.every(ptMoves) && !recs.length) { // ((beta 7.26) only proposed poles dragged: their places) ((beta 7.27, proposed pole drag) drawn there at once: the plan shown moved with them, exactly to where each was let go)
      { const W = P.drawnAt || {}, SH0 = new Map(rhAt.filter(([, , pid]) => W[pid]).map(([, , pid, e]) => [pid, [e[0] - W[pid][0], e[1] - W[pid][1]]])); if (SH0.size && drwRecNow(SH0) && drw.ph) { drw.ph.ptsAt = { ...(drw.ph.ptsAt || {}), ...Object.fromEntries(rhAt.map(([, , pid, e]) => [pid, e])) }; drwPhMem.set(drw.project, drw.ph); } }
      (async () => { for (const [id, at] of rhAt) await rhPoleSet(id, { at }, 'proposed pole moved'); })(); return; }
    if (lock.length && !recs.length && grp.every(ptMoves)) { toast(lock[0], 6500); drwMvShowPins(); drawDrawing(); return; }
    drwUndoPush(grp.length > 1 ? `${grp.length} items moved` : `${m.kind} moved`, prev.length ? prev : null); const m0 = pmeta(proj), nm = drwRecLog({ ...m0 }, recIds, 'moved');
    if (recs.length && nm.poleAt) { const Q = { ...nm.poleAt }; for (const pid of SH.keys()) delete Q[pid]; if (Object.keys(Q).length) nm.poleAt = Q; else delete nm.poleAt; }
    // ((beta 7.22, parts) a text of a point moved placed by hand (its ID, its lat / long, a site's details or name): its pin taken back as far as its point moves now, so it stays where it was put)
    for (const [pid, d1] of SH) { const d0 = drwPtShift(pid, m0), dd = [d1[0] - d0[0], d1[1] - d0[1]]; if (Math.hypot(dd[0], dd[1]) < 1e-6) continue;
      for (const x of P.mv) { if (pidOf(x) !== String(pid) || grp.includes(x) || !drwStays(x, m0)) continue; const t = (nm.mvPin || {})[x.id]; if (!t || !Array.isArray(t.at)) continue; nm.mvPin = { ...nm.mvPin, [x.id]: { ...t, at: [+(+t.at[0] - dd[0]).toFixed(2), +(+t.at[1] - dd[1]).toFixed(2)] } }; } }
    let NT = null; // ((beta 7.12, Drawing edit) the notes moved: the note itself)
    for (const q of grp) {
      if (ptMoves(q)) continue;
      if (isNote(q)) { NT = NT || notesOf(nm).map((x) => ({ ...x })); const n = NT.find((x) => `note:${x.id}` === q.id); if (n) n.at = [+(+n.at[0] + dE).toFixed(2), +(+n.at[1] + dN).toFixed(2)]; continue; }
      if (isSnap(q)) { const o = offOf(q), base = [q.box[0] + o[0], q.box[1] + o[1]], A = pathNear(q.path, base), B = pathNear(q.path, [base[0] + dE, base[1] + dN]); if (!A || !B) continue; // ((beta 7.12) a closure or a loop: its place along its cable)
        const e1 = grp.length === 1 && G && G.snap && G.snap.end ? G.snap.end : null; // ((stage 37, item 143) snapped where the cables meet at its point: there)
        if (e1 && !e1.on) { const an = drwAnchorNow(q, nm, SH), t = { ...((nm.mvPin || {})[q.id] || {}), at: [+(e1.q[0] - an[0]).toFixed(3), +(e1.q[1] - an[1]).toFixed(3)], end: 1 }; delete t.along; nm.mvPin = { ...(nm.mvPin || {}), [q.id]: t }; continue; }
        const t = { ...((nm.mvPin || {})[q.id] || {}), along: +(drwAlongNow(q, nm) + (e1 ? e1.s : B.s) - A.s).toFixed(2) }; delete t.at; delete t.end; nm.mvPin = { ...(nm.mvPin || {}), [q.id]: t }; continue; }
      if (q.kind === 'photo') { const A = P.at && P.at[q.point]; if (!A) continue; const off = [+(A.x - A.dp[0] + dE).toFixed(2), +(A.y - A.dp[1] + dN).toFixed(2)]; nm.phPin = { ...(nm.phPin || {}), [q.point]: off };
        at = { ...(at || P.at), [q.point]: { ...A, x: A.dp[0] + off[0], y: A.dp[1] + off[1], how: 'by hand', line: null, cut: null } }; continue; } // (as a photo let go: drwPhDrop)
      const o = offOf(q), an = drwAnchorNow(q, nm, SH), c = [q.box[0] + o[0] + dE, q.box[1] + o[1] + dN], off = [+(c[0] - an[0]).toFixed(2), +(c[1] - an[1]).toFixed(2)], ang = +(+q.box[4] || 0).toFixed(3), key = PIN_OF[q.kind];
      if (key) { const k = q.kind === 'cable' ? q.key : q.point, rk = drwRotOf(q, nm); nm[key] = { ...(nm[key] || {}), [k]: q.kind === 'cable' ? { at: off, rot: rk != null ? rk : ang } : q.kind === 'details' ? [off[0], off[1], rk != null ? rk : ang] : off }; } // (as it was let go: where, and its angle)
      else { const t = { ...((nm.mvPin || {})[q.id] || {}), at: off }; if (canOf(q).about) delete t.at; nm.mvPin = { ...(nm.mvPin || {}), [q.id]: t }; } // ((beta 7.11) an attachment turns about its pole and stays on it: not moved on its own)
    }
    if (NT) nm.drwNotes = NT;
    S.meta = S.meta || {}; S.meta[proj] = nm; persist(); // (as it was let go: where, and its angle)
    if (at) drw.ph = { ...drw.ph, sig: '', at }; // (the photos where they were let go, until the plan's own places come)
    LOG.info('draw.label.pin', { kind: m.kind, n: grp.length, recs: recs.length, ...(PIN_OF[m.kind] ? { kept: Object.keys(nm[PIN_OF[m.kind]] || {}).length } : {}) });
    planGridKeep(proj, P.grid, P.lab, P.split); // ((beta 7.10, Plan kept) the first item placed by hand: the plan keeps the grid it shows)
    if (recs.length) { const sel = grp.length > 1 ? grp.map((q) => q.id) : [id]; return drwRecsPut(recs, SH).then((ok) => { if (!ok || !drw) return; drw.mvSels = sel.filter((x) => drw.ph && drw.ph.mvIdx && drw.ph.mvIdx.has(x)); drw.mvSel = drw.mvSels.length ? drw.mvSels[drw.mvSels.length - 1] : null; drwSelSay(); drwTbRender(); drawDrawing(); if (lock.length) toast(lock[0], 6500); else toast(`${recs.length === 1 ? `${recName(recs[0]) || elemOf(recs[0])} moved` : `${recs.length} points moved`}: its record's place, the KMZ, the BOQ and the plan follow (↶ undoes)`, 3500); }); } // ((beta 7.12) the Drawing made again with the record moved; (beta 7.21, editing aids) its promise: Undo after a nudge waits for it)
    const now0 = !NT && !grp.some(isSnap) && drwMoveNow(grp); // ((beta 7.21, fast edits) drawn there at once exactly as the plan will: no plan made for it) ((stage 37, item 143) a closure or loop: the plan made with it, turned and its label with it)
    drwMvShowPins(); drwPlanUi(); if (grp.length > 1) { drw.mvSels = grp.map((q) => q.id); drw.mvSel = id; drwSelSay(); drwTbRender(); drawDrawing(); } else if (m.kind === 'photo') drwPhTap(m.point); else drwMvTap(id); if (!now0) drwPhSoon(250, 'tools'); // ((beta 7.20, Drawing) a record moved: made anew (drwRecsShow))
  }
  /** Back to automatic: the item placed by hand goes back where the plan puts it ((beta 7.11, Drawing tools) its place, its turn, its arrow's tip, its style, a pole's
   *  place on the plan; ids: several (the toolbar's), withKind: their kinds' styles (All like it) too). */
  function drwMvAuto(id, ids, withKind) {
    const L = (ids || [id]).map(mvById).filter(Boolean); if (!L.length || !drw) return; const proj = drw.project, m0 = pmeta(proj), nm = { ...m0 }; let n = 0;
    const drop = (key, k) => { if (!nm[key] || !(k in nm[key])) return; const Q = { ...nm[key] }; delete Q[k]; nm[key] = Q; if (!Object.keys(Q).length) delete nm[key]; n++; };
    for (const m of L) {
      if (isNote(m)) continue; // ((beta 7.12, Drawing edit) a note has no automatic place)
      const key = PIN_OF[m.kind]; if (key) drop(key, m.kind === 'cable' ? m.key : m.point);
      drop('mvPin', m.id); drop('mvStyle', m.id); if ((m.kind === 'pole' || m.kind === 'site') && pidOf(m) != null) drop('poleAt', pidOf(m));
      if (m.kind === 'sheetgrid' && nm.gridOff) { delete nm.gridOff; n++; } // ((beta 7.29, grid moved) the grid where the plan puts it
      drop('mvText', m.id); drop('mvHide', m.id); if ((nm.mvOrder || []).some((o) => o && o.id === m.id)) { nm.mvOrder = nm.mvOrder.filter((o) => !(o && o.id === m.id)); if (!nm.mvOrder.length) delete nm.mvOrder; n++; } // ((beta 7.12, Drawing edit) its own text back, drawn where the plan draws it)
      if (withKind) drop('mvKind', m.kind);
    }
    if (!n) return; drwUndoPush(L.length > 1 ? `${L.length} items back to automatic` : `${L[0].kind} back to automatic`);
    if (nm.mvTurn) { const Q = { ...nm.mvTurn }; for (const m of L) delete Q[m.id]; if (Object.keys(Q).length) nm.mvTurn = Q; else delete nm.mvTurn; } // ((beta 7.14, Changed by hand) its turn's note with it)
    if (!pinsAny(nm)) delete nm.planGrid; // ((beta 7.10, Plan kept) nothing placed by hand left: the grid is worked out again)
    S.meta[proj] = nm; persist(); LOG.info('draw.label.auto', { kind: L[0].kind, n: L.length });
    for (const m of L) if (m.kind === 'photo' && drw.ph && drw.ph.at && drw.ph.at[m.point]) drw.ph = { ...drw.ph, sig: '', at: { ...drw.ph.at, [m.point]: { ...drw.ph.at[m.point], how: 'auto' } } }; // (where it is until the plan's place comes)
    drwMvShowPins(); drwPlanUi(); if (L.length === 1 && !ids) drwMvTap(id); else { drwSelSay(); drwTbRender(); drawDrawing(); } drwPhSoon(0, 'tools');
  }
  /** Undo: the pins as they were before the last change of where things are on this project's plan (kept: a drag, Back to automatic, all of them back)
   *  ((beta 7.11, Drawing tools) and the turns, tips, styles and poles moved; recs: the records as they were before Existing ↔ Proposed).
   *  (beta 7.12, Drawing edit) The owner: "allow also a cntrl+z or cmd+z to trigger undo and cmd+Y to redo": every change on the Drawing has its step, the plan's
   *  own (kept on this phone) and the records' (a pole moved, a field deleted, a text written into its record, a point deleted: recs, the records as they were;
   *  more.ph: the photos of a record to come back; more.route: the spans and cables as they were). Undo puts the step back and keeps the change for Redo; a new
   *  change drops the steps to redo. */
  const drwRedoStack = [];
  const SNAP_KEYS = [...MV_KEYS, 'mvTurn', 'mvRec']; // ((beta 7.14, Changed by hand) and what tells a label turned from one moved, the records the Drawing changed)
  const drwPinsSnap = (M) => Object.fromEntries([...SNAP_KEYS, 'planGrid'].map((k) => [k, M[k] ? JSON.parse(JSON.stringify(M[k])) : null])); // ((beta 7.10, Plan kept) the grid kept with them, as it was)
  /** (beta 7.70) The rest of a project's Drawing (what a step's pins do not have: its Plan style, pole numbers, the RTA plans' edits …) and where it started from, as they are: for the step of the As-Plan's drawing taken. */
  const drwWholeSnap = (M) => Object.fromEntries([...DRW_ALL.filter((k) => !SNAP_KEYS.includes(k) && k !== 'planGrid'), 'lookSaid', 'fromPlan'].map((k) => [k, M[k] === undefined ? null : JSON.parse(JSON.stringify(M[k]))]));
  function drwUndoPush(what, recs, more) {
    if (!drw) return; drwLockTake(); const M = pmeta(drw.project); // ((beta 7.21, fast edits) every edit: the places of the plan shown kept first, when none are)
    drwUndoStack.push({ project: drw.project, what, pins: drwPinsSnap(M), ...(recs ? { recs } : {}), ...(more && more.ph && more.ph.length ? { ph: more.ph } : {}), ...(more && more.route ? { route: more.route } : {}), ...(more && 'lk' in more ? { lk: more.lk } : {}), ...(more && more.ar ? { ar: more.ar } : {}), ...(more && more.og ? { og: more.og } : {}) }); // ((beta 7.21, fast edits) lk: the places kept before (Re-arrange automatically))
    if (drwUndoStack.length > 60) drwUndoStack.shift();
    for (let k = drwRedoStack.length - 1; k >= 0; k--) if (drwRedoStack[k].project === drw.project) drwRedoStack.splice(k, 1); // ((beta 7.12) a new change: nothing to redo)
  }
  /** (beta 7.12, Drawing edit) A step's other side, now: the pins as they are, each of its records as it is (null: not there), the photos of those that the step
   *  would take away (for the way back), the route as it is when the step has one. */
  async function drwStepNow(proj, U) {
    const o = { project: proj, what: U.what, pins: drwPinsSnap(pmeta(proj)) };
    if (U.recs && U.recs.length) {
      o.recs = U.recs.map((r) => { const cur = points.find((x) => String(x.id) === String(r.id)); return cur ? JSON.parse(JSON.stringify(cur)) : { id: r.id, gone: true, project: proj }; });
      const ph = []; for (const r of U.recs) { if (!r.gone) continue; const cur = points.find((x) => String(x.id) === String(r.id)); if (cur) for (const pid of allPids(cur)) { const x = await dbGet('photos', pid).catch(() => null); if (x) ph.push(x); } } if (ph.length) o.ph = ph;
    }
    if (U.route) o.route = routeSnap();
    if (U.roads) { const K = await rkGet(proj).catch(() => null); o.roads = K ? K.parts.slice() : []; } // ((beta 7.14, Roads again) the roads kept now, for the way back)
    if ('lk' in U) o.lk = planLockNow(proj) || null; // ((beta 7.21, fast edits) the places kept now, for the way back)
    if (U.og) o.og = ODN.gapOf(pmeta(proj)); // ((beta 7.76.1) the space between the cables, now)
    if (U.ar) o.ar = arList(proj); // ((beta 7.72, ODN) the areas as they are now)
    if (U.whole) { lookSync(); o.whole = drwWholeSnap(pmeta(proj)); } // ((beta 7.70)
    return o;
  }
  /** (beta 7.12, Drawing edit) A step applied: the pins, then each record as it was (one marked gone: deleted, as its record's Delete does), its photos back, the route. */
  async function drwStepApply(proj, U) {
    if (U.roads) await rkSet(proj, () => U.roads.slice()).catch((e) => LOG.warn('plan.roads.undo', errInfo(e))); // ((beta 7.14, Roads again) the roads kept as they were then: the preview made next uses them)
    if ('lk' in U) { if (U.lk) planLockPut(proj, U.lk, 'undo'); else planLockDrop(proj, true); } // ((beta 7.21, fast edits) the places kept as they were then (none: kept again from the next plan shown))
    const m = { ...pmeta(proj) };
    for (const k of SNAP_KEYS) { if (U.pins[k] && Object.keys(U.pins[k]).length) m[k] = U.pins[k]; else delete m[k]; }
    if (!pinsAny(m)) delete m.planGrid; else if (U.pins.planGrid) m.planGrid = U.pins.planGrid; // ((beta 7.10, Plan kept) the grid as it was kept then (none kept then: the one kept now); none placed by hand: worked out again)
    if (U.whole) { for (const [k, v] of Object.entries(U.whole)) if (v == null) delete m[k]; else m[k] = v; // ((beta 7.70) the As-Plan's drawing taken: the rest of the Drawing as it was, its Plan style in use with it
      if (S.lookOn === proj) { if (m.look) lookPut(m.look); else { lookPut(S.lookMine); delete S.lookMine; delete S.lookOn; } } }
    S.meta = S.meta || {}; S.meta[proj] = m; persist();
    if (U.og) { cabGapPut(U.og); if (!(U.recs && U.recs.length) && !U.route) return true; } // ((beta 7.76.1) the space between the cables)
    if (U.ar) { const o = { ...(pmeta(proj).odn || {}), areas: U.ar }; if (!U.ar.length) delete o.areas; S.meta[proj] = { ...pmeta(proj), odn: o }; persist(); const t = arStk[arStk.length - 1]; if (t && t.list === U.ar) arStk.pop(); arDraw(); if (!(U.recs && U.recs.length) && !U.route) return true; } // ((beta 7.72, ODN) an area drawn, changed or deleted)
    if (!(U.recs && U.recs.length) && !U.route) return false;
    for (const x of U.ph || []) await dbPut('photos', x).catch(() => {});
    const now = new Date().toISOString(); let del = false;
    for (const r of U.recs || []) {
      const cur = points.find((x) => String(x.id) === String(r.id)), mm = { ...(S.meta[proj] || {}) }, g = { ...(mm.gone || {}) };
      if (r.gone) { if (!cur) continue; await dbDel('points', cur.id); await deletePhotosIfUnused(allPids(cur), new Set([cur.id])); points = points.filter((x) => x.id !== cur.id); g[cur.id] = now; del = true; } // (as its record's Delete: the deletion goes with the next share)
      else { await dbPut('points', r); const i = points.findIndex((x) => x.id === r.id); if (i >= 0) points[i] = r; else points.push(r); delete g[r.id]; }
      mm.gone = g; if (!Object.keys(g).length) delete mm.gone; S.meta[proj] = mm; persist();
    }
    if (U.route && S.project === proj) setRoute(U.route.l, U.route.f);
    changedAfterApproval(proj, del ? 'delete' : 'record'); try { renderPoles(); } catch (e) { /* not ready */ }
    return true;
  }
  /** Undo (dir 1: Redo): the last step of this project's Drawing taken back (made again), its other side kept for Redo (Undo). */
  async function drwUndo(dir) {
    if (!drw || !permGate('edit', dir === 1 ? 'redo' : 'undo')) return; // (beta 7.16, Permissions) Undo and Redo change the plan: Drawing editing
    await drwNudgeEnd(); // ((beta 7.21, editing aids) a burst of nudges kept first (a pole's record saved): Undo takes it back
    const proj = drw.project, A = dir === 1 ? drwRedoStack : drwUndoStack, B = dir === 1 ? drwUndoStack : drwRedoStack;
    let j = A.length - 1; while (j >= 0 && A[j].project !== proj) j--; if (j < 0) return;
    const U = A.splice(j, 1)[0]; B.push(await drwStepNow(proj, U)); if (B.length > 60) B.shift();
    LOG.info(dir === 1 ? 'draw.redo' : 'draw.undo', { what: U.what, left: A.filter((u) => u.project === proj).length });
    const recs = await drwStepApply(proj, U), m = pmeta(proj);
    if (U.roads) toast(dir === 1 ? 'Redo: the roads got again are back' : 'Undo: the roads before are back', 4000); // ((beta 7.14, Roads again) said: the change can be away from what the Drawing shows)
    if (recs) { drwRecsShow(); return; } // ((beta 7.11, Drawing tools) the records as they were: the Drawing made again with them)
    if (drw.ph && drw.ph.at) { // (the photos where their pins put them, until the plan's places come)
      const pp = m.phPin || {}, at = {};
      for (const [id, A0] of Object.entries(drw.ph.at)) {
        const pin = pp[id], P0 = drw.ph.planAt ? drw.ph.planAt[id] : null, x = pin ? A0.dp[0] + pin[0] : 0, y = pin ? A0.dp[1] + pin[1] : 0;
        at[id] = pin ? (P0 && P0.how === 'by hand' && Math.hypot(P0.x - x, P0.y - y) < 0.02 ? P0 : { ...A0, x, y, how: 'by hand', line: null }) : P0 && P0.how !== 'by hand' ? P0 : A0.how === 'by hand' ? { ...A0, how: 'auto' } : A0;
      }
      drw.ph = { ...drw.ph, sig: '', at };
    }
    drwMvShowPins(); drwPlanUi(); if (drw.selPh) drwPhTap(drw.selPh); else if (drw.mvSel && drwSels().length <= 1) drwMvTap(drw.mvSel); else { if (drwSels().length) { drwSelSay(); drwTbRender(); } drawDrawing(); } drwPhSoon(0, U.roads || U.route ? null : 'tools'); // ((beta 7.20, Drawing) the roads or the route back: made anew)
  }
  const drwRedo = () => drwUndo(1);
  $('drawUndo').addEventListener('click', () => { drwUndo(); });
  $('drawRedo').addEventListener('click', () => { drwRedo(); });
  /* (beta 7.12, Drawing edit) Ctrl + Z (Cmd + Z on a Mac): Undo; Ctrl + Y, Ctrl + Shift + Z (Cmd + Y, Cmd + Shift + Z): Redo, on the Drawing (not while typing in a
     field, nor in ✎ Edit route, which has its own ↶). */
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || !drwFront() || drwEd || typingIn(e.target) || !$('askBox').hidden || boxOpen()) return;
    const k = String(e.key || '').toLowerCase(), top = stack[stack.length - 1]; if (top !== 'drawing' && !((top === 'drwStyle' || top === 'export') && $(top).classList.contains('side'))) return;
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); drwUndo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); drwRedo(); }
  });
  /** Over the plan: the item tapped outlined (yellow), the items placed by hand across a sheet's edge (orange, dashed, as a photo's), the one
   *  dragged with a dashed line to what it names ((beta 7.11, Drawing tools) every item selected, and one alone with its handles: its turn, its arrow's tip). */
  function drwMvDraw(g, d) {
    const M = drwMvs(); drw.hdl = []; if (!M.length || drw.labels === false) { if (!$('drawTb').hidden) drwTbRender(); return; } // (Labels off: the plan's texts are not drawn, nor these; (beta 7.11) nor the toolbar)
    const P = drw.ph, sc = drw.view.sc, out = (B, col, w, dash) => { const [cx, cy] = drwPx([B[0], B[1]]), a = -B[4] * Math.PI / 180; g.save(); g.translate(cx, cy); g.rotate(a); g.strokeStyle = col; g.lineWidth = w * d; g.setLineDash(dash ? dash.map((x) => x * d) : []); g.strokeRect(-B[2] * sc / 2 - 2 * d, -B[3] * sc / 2 - 2 * d, B[2] * sc + 4 * d, B[3] * sc + 4 * d); g.restore(); };
    const SL1 = new Set(drwSels()), HD = pmeta(drw.project).mvHide || {}; M.forEach((m, i) => { if (!m.empty || SL1.has(m.id) || HD[m.id]) return; const B = drwMvBox(m, i), [cx, cy] = drwPx([B[0], B[1]]); if (Math.max(B[2], B[3]) * sc < 6 * d) return; g.save(); g.translate(cx, cy); g.rotate(-B[4] * Math.PI / 180); g.strokeStyle = 'rgba(134,142,150,.75)'; g.lineWidth = 1.2 * d; g.setLineDash([3 * d, 3 * d]); g.strokeRect(-B[2] * sc / 2, -B[3] * sc / 2, B[2] * sc, B[3] * sc); g.restore(); }); // ((beta 7.12, Drawing edit) an item whose texts were all left off: where it was, dashed, to take it again)
    M.forEach((m, i) => { if (m.kind !== 'photo' && drwMvCut(m, i)) { const B = drwMvBox(m, i), [cx, cy] = drwPx([B[0], B[1]]); g.save(); g.translate(cx, cy); g.rotate(-B[4] * Math.PI / 180); g.strokeStyle = '#f08c00'; g.lineWidth = 2.4 * d; g.setLineDash([5 * d, 3 * d]); g.strokeRect(-B[2] * sc / 2 - 3 * d, -B[3] * sc / 2 - 3 * d, B[2] * sc + 6 * d, B[3] * sc + 6 * d); g.restore(); } }); // ((beta 7.10, Plan kept) as a photo across a sheet's edge (drwPhFrame): orange, dashed)
    const SL = drwSels(); if (SL.length && $('drawTb').hidden) drwTbRender(); for (const id of SL) { const s = P.mvIdx.get(id); if (s != null && M[s].paths) drwPathsDraw(g, d, M[s], 'glow'); else if (s != null && !(M[s].kind === 'photo' && SL.length === 1)) out(drwMvBox(M[s], s), 'rgba(255,212,59,.55)', 4); } // ((beta 7.26) a reference line or area: along its own line // (a photo alone: its frame outlined, drwPhFrame) ((beta 7.21, editing aids) a softer glow under the blue box)
    const D = drw.mvDrag; if (D && M[D.i] && !D.kbd) { const B = drwMvBox(M[D.i], D.i), an = drwNamesAt(M[D.i]) || drwAnchorNow(M[D.i], pmeta(drw.project)), [ax, ay] = drwPx(an), [bx, by] = drwPx([B[0], B[1]]); D.line = { id: M[D.i].id, from: an, to: [B[0], B[1]] }; g.save(); g.strokeStyle = 'rgba(28,126,214,.8)'; g.lineWidth = 1.4 * d; g.setLineDash([5 * d, 4 * d]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.restore(); }
    // ((beta 7.21, editing aids) one selected: its box and handles (while dragged, its box only); several: each one's box dashed and a box round them all; the guides)
    if (SL.length === 1) { const m1 = mvById(SL[0]), i1 = P.mvIdx.get(SL[0]); if (!D) drwHandlesDraw(g, d, m1, i1); else { const F = drwHandles(m1, i1).frame; if (F && m1.kind !== 'photo') drwFrameDraw(g, d, F, false); } }
    else if (SL.length > 1) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const id of SL) { const s = P.mvIdx.get(id); if (s == null) continue; const F = drwHandles(M[s], s).frame; if (!F) continue; drwFrameDraw(g, d, F, true);
        for (const [u, v] of HDL_SZ) { const x = F.cx + F.ax[0] * u * F.hw + F.ay[0] * v * F.hh, y = F.cy + F.ax[1] * u * F.hw + F.ay[1] * v * F.hh; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
      if (x1 > x0) drwFrameDraw(g, d, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hw: (x1 - x0) / 2 + 5 * d, hh: (y1 - y0) / 2 + 5 * d, ax: [1, 0], ay: [0, -1] }, true); }
    drwGuidesDraw(g, d, (D && D.lines) || (drw.phDrag && drw.phDrag.lines) || null); drwEndDraw(g, d, D); // ((stage 37, item 143) a closure over where the cables meet: its ring
    drwTbPlace();
  }
  /** An item across a sheet's edge as the plan shown has it (report.movable cut: the sheets it prints cut on, as a photo's photoAt[id].cut), still where
   *  the plan put it (not moved since), or null. */
  const drwMvCut = (m, i) => { const PL = drw.ph && drw.ph.plan, L = PL && PL.lifted ? PL.lifted.get(i) : null; return m.how === 'by hand' && Array.isArray(m.cut) && m.cut.length > 1 && !(L && Math.hypot(L.off[0], L.off[1]) > 0.02) && !(drw.mvDrag && drw.mvDrag.i === i) ? m.cut : null; };
  /** A drag begun on item id: lifted off the plan (and the photo its block carries), followed by the finger ((beta 7.11, Drawing tools) the selection with it when
   *  it is selected; a pole or a site: what is on it too). */
  function drwMvGrab(id) {
    const P = drw && drw.ph, i = P && P.mvIdx ? P.mvIdx.get(id) : null, m = i != null ? P.mv[i] : null, PL = P && P.plan; if (!m || !PL) return null;
    const S0 = drwSels(), grp = m.kind === 'sheetgrid' ? [id] : S0.includes(id) && S0.length > 1 ? S0.filter((x) => { const q = mvById(x); return q && canOf(q).move !== false && q.kind !== 'sheetgrid'; }) : [id], W = new Set(); // ((beta 7.29, grid moved) the grid moves alone
    const M0 = pmeta(drw.project), gs = new Set(grp); // ((beta 7.22, parts) its texts placed by hand stay where they were put: not carried)
    for (const x of grp) { const j = P.mvIdx.get(x); if (j == null) continue; W.add(j); for (const w of P.mv[j].with || []) { const k = P.mvIdx.get(w); if (k != null && (gs.has(w) || !drwStays(P.mv[k], M0))) W.add(k); }
      const q = P.mv[j]; if (q.kind === 'pole' || q.kind === 'site') { const pid = pidOf(q); P.mv.forEach((r, k) => { if (k !== j && pidOf(r) === pid && r.kind !== 'pole' && r.kind !== 'site' && (gs.has(r.id) || !drwStays(r, M0))) W.add(k); }); } } // (what is on a pole goes with it)
    W.delete(i); const w = [...W];
    for (const j of [i, ...w]) { const L = PL.lifted ? PL.lifted.get(j) : null; drwPlanLift(PL, j, L ? L.off : [0, 0], L ? L.xf : null); }
    const L0 = PL.lifted ? PL.lifted.get(i) : null, o0 = L0 ? L0.off : [0, 0]; // ((beta 7.12, Drawing edit) a closure or a loop alone: along its cable only)
    const rhPP = grp.some((x) => { const q = mvById(x), pid = q && (q.kind === 'pole' || q.kind === 'site') ? pidOf(q) : null, it = pid != null ? drwEdById(pid) : null; return !!(it && it.p.rtaOf != null); }); // ((beta 7.27, proposed pole drag) a proposed pole: no alignment guides (gd null), it lands exactly where it is let go
    return { id, i, with: w, grp, dx: 0, dy: 0, ...(rhPP || m.kind === 'sheetgrid' ? { gd: null } : {}), /* ((beta 7.29) the grid: no alignment guides) */ ...(isSnap(m) && grp.length === 1 ? { snap: { P: m.path, base: [m.box[0] + o0[0], m.box[1] + o0[1]], ends: drwCloEnds(m, [m.box[0] + o0[0], m.box[1] + o0[1]]) } } : {}), ...(m.kind === 'nap' && grp.length === 1 && drwNapEnds(m) ? { nend: { base: [m.box[0] + o0[0], m.box[1] + o0[1]], ends: drwNapEnds(m), end: null } } : {}) }; // ((stage 37, item 143) a closure: the cable ends at its pole, the pole
  }
  /* (beta 7.21, editing aids) Alignment guides: while an item (or what is selected, or a photo) is dragged, a line shows where its left, middle or right, or its top,
     middle or bottom, lines up with another item's in view: the drag is snapped to it within 6 px (a finger: 8) once the finger rests there a moment (GUIDE_MS; so a
     quick drag across a busy plan is not caught on every line it passes; it stays snapped while the finger stays within the 6 px), the line shown only while snapped:
     what is shown is where it is let go. Alt held: dragged free. Measured on the screen at the grab (nothing else moves meanwhile): the items in view, not those
     dragged or carried with them, nor a line (a span's cable) or anything as large as the view. */
  const GUIDE_MS = 130;
  /** A box's extent on the screen (canvas pixels): [left, top, right, bottom]. */
  const drwScrBox = (B) => { const [cx, cy] = drwPx([B[0], B[1]]), a = B[4] * Math.PI / 180, sc = drw.view.sc, ex = (Math.abs(Math.cos(a)) * B[2] + Math.abs(Math.sin(a)) * B[3]) / 2 * sc, ey = (Math.abs(Math.sin(a)) * B[2] + Math.abs(Math.cos(a)) * B[3]) / 2 * sc; return [cx - ex, cy - ey, cx + ex, cy + ey]; };
  /** The lines to line up with (mine: the indexes of the items moving; box: theirs on the screen): every other item's left, middle and right (xs), top, middle and bottom (ys). */
  function drwGuideSet(mine, box) {
    const M = drwMvs(), cv = $('drawCanvas'), W = cv.width, Hc = cv.height, HM = pmeta(drw.project).mvHide || {}, xs = [], ys = [];
    M.forEach((m, j) => { if (mine.has(j) || m.empty || HM[m.id] || m.hidden || m.kind === 'cableline' || m.kind === 'messenger' || (isNote(m) && !noteNow(m))) return;
      const e = drwScrBox(drwMvBox(m, j)); if (e[2] < 0 || e[0] > W || e[3] < 0 || e[1] > Hc || e[2] - e[0] > 0.8 * W || e[3] - e[1] > 0.8 * Hc) return;
      xs.push([e[0], e], [(e[0] + e[2]) / 2, e], [e[2], e]); ys.push([e[1], e], [(e[1] + e[3]) / 2, e], [e[3], e]); });
    return { box, xs, ys };
  }
  /** The guides of a drag begun (D: drwMvGrab's), from what it moves as it is now. */
  const drwGuideFor = (D) => { const P = drw.ph, mine = new Set([D.i, ...(D.with || [])]); let b = null; for (const id of D.grp || [D.id]) { const j = P.mvIdx.get(id); if (j == null) continue; mine.add(j); const e = drwScrBox(drwMvBox(P.mv[j], j)); b = b ? [Math.min(b[0], e[0]), Math.min(b[1], e[1]), Math.max(b[2], e[2]), Math.max(b[3], e[3])] : e; } return b ? drwGuideSet(mine, b) : null; };
  /** A pole's photo dragged: its guides (none without the plan shown). */
  const drwGuidePh = (pid) => { const j = mvIx(`ph:${pid}`), m = j != null ? drwMvs()[j] : null; return m ? drwGuideSet(new Set([j]), drwScrBox(drwMvBox(m, j))) : null; };
  /** The drag (dx, dy canvas pixels) snapped on each axis to the nearest line within tol that the finger has rested by for GUIDE_MS (St: the drag's own state: the
   *  line each axis is held to, the one it waits on and since when; at: now), and the lines it lines up with now ([axis, at, from, to]); wait: ms until one takes hold. */
  function drwGuideSnap(G, dx, dy, tol, St, at) {
    const B = G.box, best = (C, V) => { let o = null; for (const c of C) for (const v of V) { const dd = c[0] - v; if (Math.abs(dd) <= tol && (!o || Math.abs(dd) < Math.abs(o.dd))) o = { dd, k: Math.round(c[0] * 2) }; } return o; };
    const mx = [B[0] + dx, (B[0] + B[2]) / 2 + dx, B[2] + dx], my = [B[1] + dy, (B[1] + B[3]) / 2 + dy, B[3] + dy]; let wait = 0;
    const axis = (A, C, V) => { const b = best(C, V); if (!b) { St[A] = null; St[`w${A}`] = null; return null; } if (St[A] === b.k) return b.dd; // (held: it stays while within tol)
      const W = St[`w${A}`]; if (!W || W.k !== b.k) { St[`w${A}`] = { k: b.k, t: at }; wait = Math.max(wait, GUIDE_MS); return null; } if (at - W.t >= GUIDE_MS) { St[A] = b.k; St[`w${A}`] = null; return b.dd; } wait = Math.max(wait, GUIDE_MS - (at - W.t)); return null; };
    const sx = axis('x', G.xs, mx), sy = axis('y', G.ys, my);
    const X = sx != null ? mx.map((v) => v + sx) : null, Y = sy != null ? my.map((v) => v + sy) : null, nx = X || mx, ny = Y || my, lines = new Map();
    const add = (k, at2, a0, a1) => { const q = lines.get(k); if (q) { q[2] = Math.min(q[2], a0); q[3] = Math.max(q[3], a1); } else lines.set(k, [k[0], at2, a0, a1]); };
    if (X) for (const c of G.xs) if (X.some((v) => Math.abs(c[0] - v) < 0.5)) add(`x${Math.round(c[0] * 2)}`, c[0], Math.min(c[1][1], ny[0]), Math.max(c[1][3], ny[2]));
    if (Y) for (const c of G.ys) if (Y.some((v) => Math.abs(c[0] - v) < 0.5)) add(`y${Math.round(c[0] * 2)}`, c[0], Math.min(c[1][0], nx[0]), Math.max(c[1][2], nx[2]));
    return { dx: dx + (sx || 0), dy: dy + (sy || 0), lines: [...lines.values()], wait };
  }
  /** A drag followed with its guides (o: the drag: { gd, gs, raw }; dx, dy: where the finger has it; free: Alt held; tol): where it is drawn, its lines; a moment later,
   *  with the finger still, the line it rests by takes hold (redraw: the drag redrawn then). */
  function drwGuideStep(o, dx, dy, free, tol, redraw) {
    clearTimeout(o.gt); o.raw = [dx, dy, free, tol]; if (free || !o.gd) { o.gs = { x: null, y: null }; return { dx, dy, lines: null }; }
    o.gs = o.gs || { x: null, y: null }; const r = drwGuideSnap(o.gd, dx, dy, tol, o.gs, performance.now());
    if (r.wait > 0) o.gt = setTimeout(() => { if (o.raw) redraw(drwGuideStep(o, o.raw[0], o.raw[1], o.raw[2], o.raw[3], redraw)); }, r.wait + 5);
    return r;
  }
  /** The guides drawn: a thin magenta line each, a little beyond what lines up. */
  function drwGuidesDraw(g, d, L) {
    if (!L || !L.length) return; g.save(); g.setLineDash([]); g.strokeStyle = '#e64980'; g.lineWidth = 1.2 * d;
    for (const [k, at, a0, a1] of L) { g.beginPath(); if (k === 'x') { g.moveTo(at, a0 - 8 * d); g.lineTo(at, a1 + 8 * d); } else { g.moveTo(a0 - 8 * d, at); g.lineTo(a1 + 8 * d, at); } g.stroke(); }
    g.restore();
  }
  /* (beta 7.21, editing aids) The arrow keys nudge what is selected on a computer (in Edit, not while typing, nor in ✎ Edit route): a pixel of the screen a press, Shift
     ten, drawn at once as a drag; the presses of one burst (until the keys rest NUDGE_MS, or anything else is done: a click, a tool, Undo, Esc, View) one move, one Undo
     step, kept as a drag let go there keeps it (a pole's record moves with it; a closure or a loop along its cable). With nothing selected the arrows pan, as before. */
  const NUDGE_MS = 700; let drwNudgeT = 0;
  /** Nudged by (kx, ky) pixels of the screen (big: Shift, ten); false: nothing to nudge (the arrows pan). */
  function drwNudge(kx, ky, big) {
    if (!drw || !drwEditing() || drwEd || drw.add || !drwPlanOn() || drw.labels === false) return false; const L = drwSels(); if (!L.length) return false;
    const d = window.devicePixelRatio || 1, st = (big ? 10 : 1) * d; let K = drw.nudge;
    if (!K) {
      if (drw.mvDrag || drw.hDrag || drw.phDrag) return false; const one = L.length === 1 ? mvById(L[0]) : null;
      if (one && one.kind === 'photo') { K = { photo: String(one.point) }; drw.phDrag = { id: K.photo, dx: 0, dy: 0 }; }
      else { const id = drw.mvSel && L.includes(drw.mvSel) ? drw.mvSel : L[L.length - 1], m = mvById(id); if (!m || canOf(m).move === false) return false; const D = drwMvGrab(id); if (!D) return false; D.kbd = true; drw.mvDrag = D; K = { id }; }
      drw.nudge = K; LOG.info('draw.nudge', { n: L.length, big: !!big });
    }
    const G = K.photo ? drw.phDrag : drw.mvDrag; if (!G) { drw.nudge = null; return false; } G.dx += kx * st; G.dy += ky * st;
    clearTimeout(drwNudgeT); drwNudgeT = setTimeout(drwNudgeEnd, NUDGE_MS); drawDrawing(); return true;
  }
  /** A burst of nudges kept now (one Undo step), as a drag let go there; a pole's record being saved: its promise (Undo waits for it). */
  function drwNudgeEnd() {
    clearTimeout(drwNudgeT); const K = drw && drw.nudge; if (!K) return null; drw.nudge = null; let p = null;
    if (K.photo) { const G = drw.phDrag; drw.phDrag = null; if (G && (G.dx || G.dy)) drwPhDrop(K.photo, G.dx, G.dy); else drawDrawing(); }
    else { const G = drw.mvDrag; drw.mvDrag = null; if (G && (G.dx || G.dy)) p = drwMvDrop(K.id, G.dx, G.dy, G) || null; else drawDrawing(); }
    drwPhNextShow(); return p; // (a pole's record being saved: its promise)
  }
  /* (beta 7.11, Drawing tools) An item's pivot: where it turns about (its middle; a guying, grounding or arm: its pole's drawn centre, can.about) as the plan shown
     made it (drwPivMade: the lifted item's matrix turns it there, then moves it), and where that is now (moved with it, or with its pole). */
  const drwPivMade = (m) => { const C = canOf(m); return C.about && C.about.length === 2 ? [+C.about[0], +C.about[1]] : [m.box[0], m.box[1]]; };
  const drwPivNow = (m, i) => { const PL = drw.ph && drw.ph.plan, L = PL && PL.lifted ? PL.lifted.get(i) : null, o = L ? drwMvOff(i, L) : [0, 0], p = drwPivMade(m); return [p[0] + o[0], p[1] + o[1]]; };
  /** An item's angle now (degrees): as kept by hand, else as the plan shown draws it. */
  const drwAngNow = (m) => { const r = drwRotOf(m); return r != null ? r : +m.box[4] || 0; };
  /** A finger's place on the plan (metres). */
  const drwEN = (e) => { const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, v = drw.view; return [v.cx + ((e.clientX - r.left) * d - cv.width / 2) / v.sc, v.cy - ((e.clientY - r.top) * d - cv.height / 2) / v.sc]; };
  /** A cable label's span as drawn (report spanPts, a → b): the point nearest f on it and how far along it (t, 0..1 from a); null without one. */
  function drwSpanProj(m, f) {
    const P = Array.isArray(m.spanPts) ? m.spanPts.filter((q) => Array.isArray(q) && q.length >= 2) : []; if (P.length < 2) return null;
    const cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const tot = cum[cum.length - 1] || 1; let best = null;
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], vx = b[0] - a[0], vy = b[1] - a[1], l2 = vx * vx + vy * vy || 1, u = Math.max(0, Math.min(1, ((f[0] - a[0]) * vx + (f[1] - a[1]) * vy) / l2)), q = [a[0] + vx * u, a[1] + vy * u], dd = Math.hypot(q[0] - f[0], q[1] - f[1]);
      if (!best || dd < best.dd) best = { dd, p: q, t: (cum[k - 1] + u * Math.sqrt(l2)) / tot }; }
    return best;
  }
  /** The point t (0..1) along a cable label's span as drawn. */
  const drwSpanAt = (m, t) => { const P = (m.spanPts || []).filter((q) => Array.isArray(q) && q.length >= 2); if (P.length < 2) return null; let tot = 0; for (let k = 1; k < P.length; k++) tot += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]);
    let s = Math.max(0, Math.min(1, t)) * tot; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); if (s <= l || k === P.length - 1) { const u = l ? Math.min(1, s / l) : 0; return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u]; } s -= l; } return null; };
  /** Where a cable label's arrow points now: where it was let go since the plan shown was made (pins[id].tip), else where the plan has it (report tip). */
  /* (beta 7.86, the owner, 30 Dec 2026, photo 3: "allow the user to point the labels arrow where it should be based on user preference. allow also the user to hide the labels arrow (this is applicable to all labels on the plan and CEF)") Any label's arrow (report can.point;
     ptr { base, tip }): its diamond at the arrow's point is dragged anywhere, or Point arrow and a tap; kept as mvPin[id].to, from ptr.base (dxftpl.js job.pins[id].to). A cable label's still slides along its cable (tip) while the finger is on it. */
  const drwTipNow = (m) => { const v = (pmeta(drw.project).mvPin || {})[m.id] || {}, v0 = ((drw.ph.tools || {}).pins || {})[m.id] || {}; if (m.ptr) { if (!drwLeadNow(m)) return null; if (isEN(v.to)) return { at: [m.ptr.base[0] + +v.to[0], m.ptr.base[1] + +v.to[1]], moved: JSON.stringify(v.to) !== JSON.stringify(v0.to) }; }
    const t = v.tip, t0 = v0.tip; if (t != null && t !== t0) { const q = drwSpanAt(m, +t); if (q) return { at: q, moved: true }; } return m.ptr && m.ptr.tip ? { at: m.ptr.tip, moved: false } : Array.isArray(m.tip) ? { at: m.tip, moved: false } : null; };
  /* (beta 7.21, editing aids) The owner: "make it more dynamic and intuitive editing like a professional way": one item selected has a box round it (blue over white, at
     its own angle; drag inside it to move it, as before), a square handle at each corner that sizes it (its size as Size − / + and Text − / + keep it: a symbol's
     scale, else its text's height; a text or photo of your own, its own size) and the round handle above it that turns it (snapped to 0°, 45°, 90°… within 5°, whole
     degrees between; Shift on a computer: free); live while dragged, one Undo step when let go, the edit kept as the toolbar's (job.style, the note; the pins). A
     finger takes a handle from 22 px (44 across), a mouse from 9 (the round one 13); on a touch screen a small item's box is at least 52 px across, so that its middle
     still drags it. The size and the angle are said by the handle while it is held. */
  const HDL_SZ = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; // (the corners: left top, right top, right bottom, left bottom, along the box's own axes)
  /** The handles of one item selected (canvas pixels): its corners (kind sz), its turn (a round handle beyond its box: about its pole, along the line from the pole), a
   *  cable label's arrow tip; and its box (frame: its middle, half its width and height on the screen, its axes). */
  function drwHandles(m, i) {
    const out = []; if (!m || i == null || !drwPlanOn()) return { list: out, frame: null };
    if (m.paths) return { list: out, frame: null, paths: true }; // ((beta 7.26, grid and reference items) a reference line or area: its own line lit (drwPathsDraw), no box
    if (m.kind === 'towerarrow') { const S = drwArwNow(m, drw.hDrag); if (!S.A || !S.B) return { list: out, frame: null }; const [ax0, ay0] = drwPx(S.A), [bx0, by0] = drwPx(S.B); // ((beta 7.25, tower arrow) its tail, its tip and (an arrow) its bend at its middle
      out.push({ kind: 'atail', x: ax0, y: ay0, id: m.id, i }, { kind: 'atip', x: bx0, y: by0, id: m.id, i }); if (!S.line) { const [mx, my] = drwPx(drwArwCurve(S)[10]); out.push({ kind: 'abend', x: mx, y: my, id: m.id, i }); }
      return { list: out, frame: null, arw: S }; }
    const C = canOf(m), d = window.devicePixelRatio || 1, sc = drw.view.sc, B = drwMvBox(m, i), [cx, cy] = drwPx([B[0], B[1]]);
    const a = B[4] * Math.PI / 180, ax = [Math.cos(a), -Math.sin(a)], ay = [-Math.sin(a), -Math.cos(a)], mn = (drw.lastPtr && drw.lastPtr !== 'mouse' ? 26 : 0) * d; // (the box's axes on the screen: along it, up it)
    const hw = Math.max(B[2] * sc / 2 + 4 * d, mn), hh = Math.max(B[3] * sc / 2 + 4 * d, mn), frame = { cx, cy, hw, hh, ax, ay };
    if (drwSzOf(m)) HDL_SZ.forEach(([u, v], k) => out.push({ kind: 'sz', k, x: cx + ax[0] * u * hw + ay[0] * v * hh, y: cy + ax[1] * u * hw + ay[1] * v * hh, id: m.id, i }));
    if (C.rotate) {
      let u = null;
      if (C.about) { const [px, py] = drwPx(drwPivNow(m, i)), l = Math.hypot(cx - px, cy - py); if (l > 4 * d) u = [(cx - px) / l, (cy - py) / l]; }
      if (!u) u = ay; const ext = Math.abs(u[0] * ax[0] + u[1] * ax[1]) * hw + Math.abs(u[0] * ay[0] + u[1] * ay[1]) * hh, r = ext + 26 * d;
      out.push({ kind: 'rot', x: cx + u[0] * r, y: cy + u[1] * r, ex: cx + u[0] * ext, ey: cy + u[1] * ext, id: m.id, i });
    }
    if (canOf(m).point || (m.kind === 'cable' && Array.isArray(m.spanPts) && m.spanPts.length > 1)) { const T = drwTipNow(m); if (T) { const [tx, ty] = drwPx(T.at); out.push({ kind: 'tip', x: tx, y: ty, id: m.id, i, moved: T.moved }); } }
    return { list: out, frame };
  }
  /** A box drawn round what is selected (F: its middle, half sizes and axes; dash: several selected), white under blue so that it shows on any plan. */
  function drwFrameDraw(g, d, F, dash) {
    const P = HDL_SZ.map(([u, v]) => [F.cx + F.ax[0] * u * F.hw + F.ay[0] * v * F.hh, F.cy + F.ax[1] * u * F.hw + F.ay[1] * v * F.hh]), path = () => { g.beginPath(); P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
    g.save(); g.lineJoin = 'miter'; g.setLineDash(dash ? [5 * d, 4 * d] : []); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3.5 * d; path(); g.stroke(); g.strokeStyle = '#1c7ed6'; g.lineWidth = 1.6 * d; path(); g.stroke(); g.restore();
  }
  /** A small label by a handle while it is held (the angle, the size). */
  function drwHdlSay(g, d, x, y, t) {
    g.save(); g.font = `700 ${12 * d}px system-ui, sans-serif`; const w = g.measureText(t).width + 12 * d, h = 20 * d, cv = $('drawCanvas'), X = Math.max(4 * d, Math.min(cv.width - w - 4 * d, x + 16 * d)), Y = Math.max(4 * d, Math.min(cv.height - h - 4 * d, y - 30 * d));
    g.fillStyle = '#1c7ed6'; g.beginPath(); if (g.roundRect) g.roundRect(X, Y, w, h, 10 * d); else g.rect(X, Y, w, h); g.fill(); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, X + 6 * d, Y + h / 2 + 0.5 * d); g.restore();
  }
  /** The handles drawn (blue on white, as the plan's other marks of the Drawing): the box, its corners (the one held filled), the turn's round arrow on its stalk, the
   *  tip's diamond; while the tip is held, the span lit and a dashed line from the label to where its arrow would point; the angle or the size while held. */
  function drwHandlesDraw(g, d, m, i) {
    const HH = drwHandles(m, i), H = HH.list; drw.hdl = H; drw.hdlF = HH.frame; if (HH.frame && !(m.kind === 'photo')) drwFrameDraw(g, d, HH.frame, false); if (HH.arw) { drwArwDraw(g, d, m, HH); return; } if (HH.paths) { drwPathsDraw(g, d, m, 'sel'); return; } if (!H.length) return;
    const B = drwMvBox(m, i), [bx, by] = drwPx([B[0], B[1]]), T = drw.hDrag && drw.hDrag.kind === 'tip' && drw.hDrag.id === m.id ? drw.hDrag : null, Z = drw.hDrag && drw.hDrag.kind === 'sz' && drw.hDrag.id === m.id ? drw.hDrag : null;
    g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const h of H) {
      if (h.kind === 'sz') { const s = (Z && Z.k === h.k ? 6 : 5) * d; g.fillStyle = Z && Z.k === h.k ? '#1c7ed6' : '#ffffff'; g.strokeStyle = '#1c7ed6'; g.lineWidth = 1.8 * d; g.beginPath(); g.rect(h.x - s, h.y - s, 2 * s, 2 * s); g.fill(); g.stroke(); }
      if (h.kind === 'rot') {
        const R = drw.hDrag && drw.hDrag.kind === 'rot' && drw.hDrag.id === m.id; if (R && canOf(m).about) { const [px, py] = drwPx(drwPivNow(m, i)), rr = Math.hypot(bx - px, by - py); g.strokeStyle = 'rgba(28,126,214,.35)'; g.lineWidth = 1.2 * d; g.setLineDash([4 * d, 4 * d]); g.beginPath(); g.arc(px, py, rr, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); g.fillStyle = '#1c7ed6'; g.beginPath(); g.arc(px, py, 3 * d, 0, 2 * Math.PI); g.fill(); } // (an attachment swings round its pole)
        g.strokeStyle = '#1c7ed6'; g.lineWidth = 1.6 * d; g.beginPath(); g.moveTo(h.ex, h.ey); g.lineTo(h.x, h.y); g.stroke();
        g.fillStyle = R ? '#1c7ed6' : '#ffffff'; g.lineWidth = 2 * d; g.beginPath(); g.arc(h.x, h.y, 11 * d, 0, 2 * Math.PI); g.fill(); g.stroke(); const ic = R ? '#ffffff' : '#1c7ed6'; g.strokeStyle = ic;
        g.lineWidth = 1.8 * d; g.beginPath(); g.arc(h.x, h.y, 5.5 * d, -0.15 * Math.PI, 1.35 * Math.PI); g.stroke(); // (a turning arrow)
        const ea = -0.15 * Math.PI, ex = h.x + 5.5 * d * Math.cos(ea), ey = h.y + 5.5 * d * Math.sin(ea); g.fillStyle = ic; g.beginPath(); g.moveTo(ex + 3.2 * d, ey - 1.2 * d); g.lineTo(ex - 1.8 * d, ey - 3.6 * d); g.lineTo(ex - 0.6 * d, ey + 2.6 * d); g.closePath(); g.fill();
        if (R && drw.hDrag.ang != null) { const A = ((Math.round(drw.hDrag.ang * 10) / 10) % 360 + 540) % 360 - 180; drwHdlSay(g, d, h.x, h.y, `${Number.isInteger(A) ? A : A.toFixed(1)}°`); } // (the angle it is turned to: 0 level, 90 upright)
      }
      if (h.kind === 'tip') {
        if (T && T.at && T.t != null) { const L = (m.spanPts || []).map((q) => drwPx(q)); g.strokeStyle = 'rgba(28,126,214,.35)'; g.lineWidth = 9 * d; g.beginPath(); L.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } // (it slides along its span only)
        const at = T && T.at ? drwPx(T.at) : [h.x, h.y]; if (T || h.moved) { g.strokeStyle = 'rgba(28,126,214,.85)'; g.lineWidth = 1.4 * d; g.setLineDash([5 * d, 4 * d]); g.beginPath(); g.moveTo(bx, by); g.lineTo(at[0], at[1]); g.stroke(); g.setLineDash([]); }
        g.fillStyle = '#1c7ed6'; g.strokeStyle = '#ffffff'; g.lineWidth = 2 * d; const s = 8 * d; g.beginPath(); g.moveTo(at[0], at[1] - s); g.lineTo(at[0] + s, at[1]); g.lineTo(at[0], at[1] + s); g.lineTo(at[0] - s, at[1]); g.closePath(); g.fill(); g.stroke();
      }
    }
    if (Z) { const h = H.find((x) => x.kind === 'sz' && x.k === Z.k); if (h) drwHdlSay(g, d, h.x, h.y, Math.abs(Z.v - 1) < 1e-3 && Z.S.f !== 'size' ? 'As the plan' : Z.S.f === 'size' ? `${(+Z.v).toFixed(1)} m wide` : `${Math.round(Z.v * 100)}%`); } // (its size now: of the plan's, or a photo's width)
    g.restore();
  }
  /** (beta 7.26, grid and reference items) A reference line or area selected: its own line lit, as a selected cable is (how 'glow': a soft yellow band along it, its
   *  colour still seen through; 'sel': its corners marked, blue in white, up to 300), an area closed, each of its parts (its holes too) */
  function drwPathsDraw(g, d, m, how) {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); const sh = m.kind === 'sheetgrid' ? drwGridShift() : [0, 0], px = (q) => drwPx([q[0] + sh[0], q[1] + sh[1]]); // ((beta 7.29, grid moved) the sheets as dragged
    if (how === 'glow') { g.beginPath(); for (const Q of m.paths || []) { Q.forEach((q, k) => { const [x, y] = px(q); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); if ((m.kind === 'refarea' || m.closed) && Q.length > 2) g.closePath(); } g.strokeStyle = 'rgba(255,212,59,.45)'; g.lineWidth = 12 * d; g.stroke(); }
    else { let n = 0; for (const Q of m.paths || []) for (const q of Q) { if (n++ >= 300) break; const [x, y] = px(q); g.beginPath(); g.arc(x, y, 4 * d, 0, 2 * Math.PI); g.fillStyle = '#1c7ed6'; g.strokeStyle = '#ffffff'; g.lineWidth = 2 * d; g.fill(); g.stroke(); } }
    g.restore();
  }

  /** (beta 7.25, tower arrow) A tower's arrow selected: its curve lit (white under blue, dashed), as it will be drawn while a handle is held or until the plan made
   *  with it comes (its shaft and head in light blue), its tail (a round handle), its tip (a diamond) and its bend (a round handle with a bar across the curve);
   *  what is held said by it. */
  function drwArwDraw(g, d, m, HH) {
    const S = HH.arw, P = drwArwCurve(S).map((q) => drwPx(q)), H = HH.list, hd = drw.hDrag && drw.hDrag.id === m.id ? drw.hDrag : null, a = m.arrow || {}, sc = drw.view.sc, path = () => { g.beginPath(); P.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); };
    const was = drwArwCurve({ ...S, A: a.from, B: a.to, bend: +a.bend || 0 }), moved = was.length !== P.length || was.some((q, k) => Math.hypot(drwPx(q)[0] - P[k][0], drwPx(q)[1] - P[k][1]) > 1.5 * d);
    g.save(); g.setLineDash([]); g.lineCap = 'round'; g.lineJoin = 'round';
    if (moved && P.length > 1) { const ws = +((drwStyNow(m) || {}).scale) || 1; g.strokeStyle = 'rgba(28,126,214,.45)'; g.lineWidth = Math.max(2 * d, (S.line ? 0.25 : 0.9 * ws) * sc); path(); g.stroke(); // (where it will be: its shaft, its head)
      if (!S.line) { const q1 = P[P.length - 1], q0 = P[P.length - 3] || P[0], ux = q1[0] - q0[0], uy = q1[1] - q0[1], l = Math.hypot(ux, uy) || 1, hl = Math.max(10 * d, 3.2 * sc), hw = hl * 0.6 * ws; g.fillStyle = 'rgba(28,126,214,.55)'; g.beginPath(); g.moveTo(q1[0], q1[1]); g.lineTo(q1[0] - ux / l * hl - uy / l * hw, q1[1] - uy / l * hl + ux / l * hw); g.lineTo(q1[0] - ux / l * hl + uy / l * hw, q1[1] - uy / l * hl - ux / l * hw); g.closePath(); g.fill(); } }
    g.setLineDash([6 * d, 4 * d]); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4 * d; path(); g.stroke(); g.strokeStyle = '#1c7ed6'; g.lineWidth = 1.8 * d; path(); g.stroke(); g.setLineDash([]);
    for (const h of H) { const on = hd && hd.kind === h.kind; g.fillStyle = on ? '#1c7ed6' : '#ffffff'; g.strokeStyle = '#1c7ed6'; g.lineWidth = 2 * d; g.beginPath();
      if (h.kind === 'atip') { const s = 8 * d; g.moveTo(h.x, h.y - s); g.lineTo(h.x + s, h.y); g.lineTo(h.x, h.y + s); g.lineTo(h.x - s, h.y); g.closePath(); } else g.arc(h.x, h.y, (h.kind === 'abend' ? 8 : 7) * d, 0, 2 * Math.PI);
      g.fill(); g.stroke();
      if (h.kind === 'abend' && P.length > 11) { const q0 = P[9], q1 = P[11], ux = q1[0] - q0[0], uy = q1[1] - q0[1], l = Math.hypot(ux, uy) || 1, nx = -uy / l, ny = ux / l; g.strokeStyle = on ? '#ffffff' : '#1c7ed6'; g.lineWidth = 1.8 * d; g.beginPath(); g.moveTo(h.x - nx * 5 * d, h.y - ny * 5 * d); g.lineTo(h.x + nx * 5 * d, h.y + ny * 5 * d); g.stroke(); } // (a bar across: dragged that way)
      if (on) drwHdlSay(g, d, h.x, h.y, h.kind === 'atail' ? 'Its tail' : h.kind === 'atip' ? (hd.tipAuto ? 'At its point' : 'Its tip') : Math.abs(hd.bend) < 1e-9 ? 'Straight' : `Bend ${Math.round(Math.abs(hd.bend) * 100)}%${hd.bend < 0 ? ' (other side)' : ''}`); }
    g.restore();
  }
  /** The handle under a finger (canvas pixels: a finger takes it from further), or null. */
  function drwHandleAt(e) {
    const H = drw && drw.hdl; if (!H || !H.length) return null; const r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1, x = (e.clientX - r.left) * d, y = (e.clientY - r.top) * d, mouse = e.pointerType === 'mouse';
    let best = null; for (const h of H) { const R = (mouse ? (h.kind === 'sz' ? 9 : 13) : 22) * d, dd = Math.hypot(h.x - x, h.y - y); if (dd < R && (!best || dd < best.dd)) best = { ...h, dd }; } return best;
  }
  /* (beta 7.21, editing aids) On a computer the pointer says what a press there does (in Edit): a corner's resize arrows, the round handle's grab, a move cross over what is
     selected or over an item a press drags, a hand over a point; else the plan's own (a press pans; Add text's cross while adding). */
  let drwHoverQ = 0;
  function drwHover(e) {
    if (!drw) return; drw.hov = { clientX: e.clientX, clientY: e.clientY, pointerType: 'mouse' }; if (drwHoverQ) return;
    drw.ptrIn = true; drwHoverQ = requestAnimationFrame(() => { drwHoverQ = 0; const cv = $('drawCanvas'), E = drw && drw.hov; if (!E) return; let c = '';
      if (drwSpace) c = 'grab'; else if (drwEditing() && !drwEd && !drw.add && drwPlanOn() && drw.labels !== false && !drw.ptrs.size) {
        const h = drwHandleAt(E); if (h) { if (h.kind === 'sz') { const F = drw.hdlF, vx = F ? h.x - F.cx : 1, vy = F ? h.y - F.cy : 1; c = vx * vy > 0 ? 'nwse-resize' : 'nesw-resize'; } else c = 'grab'; }
        else { const g = drwGrabAt(E); if (g) c = 'move'; else if (drwCands(E).some((x) => x.pt || x.id)) c = 'pointer'; else if (window.GeBox) c = 'crosshair'; } // ((stage 32, item 91) the empty plan: a press and a drag draws a box
      }
      if (cv.style.cursor !== c) cv.style.cursor = c; });
  }
