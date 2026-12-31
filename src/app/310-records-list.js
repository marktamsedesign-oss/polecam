  /* ================= list ================= */
  let listUrls = [], listIO = null;
  function revokeListUrls() { if (listIO) { listIO.disconnect(); listIO = null; } listUrls.forEach((u) => URL.revokeObjectURL(u)); listUrls = []; }
  /* (beta 7.64, Records shows every photo) The owner, on the demo: "I think they hold the same data and the above icon can be used on the below icon
     instead with added data as needed." The records have two views: List (as before) and Photos, every photo of the records shown (the search
     and the filter apply), in the list's order, from ppxList (the computer's Photos panel's own list); a tap does what a card does (findPick).
     S.listView remembers the last view (List the first time); the round gallery button (#sumIcon) opens Photos. */
  const listViewNow = () => (S.listView === 'photos' ? 'photos' : 'list');
  function listPhotosRender(pts) {
    const photos = listViewNow() === 'photos', all = ppxList(), by = new Map();
    all.forEach((x) => { if (!by.has(x.p.id)) by.set(x.p.id, []); by.get(x.p.id).push(x); });
    const L = pts.flatMap((p) => by.get(p.id) || []), g = $('listPhotoGrid');
    $('listViewPhotos').querySelector('.n').textContent = L.length ? String(L.length) : ''; g.innerHTML = '';
    if (!photos) return false;
    $('listPhotosHint').textContent = !all.length ? 'No photos in this project yet.' : !L.length ? 'Nothing matches.' : `${L.length} photo${L.length === 1 ? '' : 's'}. Tap one to see it.`; // ((beta 7.65, photo flow) a tap shows the photo (it opened its pin))
    const io = L.length && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target._load(); } }), { rootMargin: '400px' }) : null;
    listIO = io;
    L.forEach((x) => { // (the tile of the computer's Photos panel: the thumbnail, the record's name, the photo's label)
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ppxi'; b.dataset.id = String(x.p.id); b.dataset.pid = String(x.pid);
      const img = document.createElement('img'); img.alt = ''; const c = document.createElement('span'); c.className = 'ppxc'; const nm = document.createElement('b'); nm.textContent = recName(x.p) || elemOf(x.p); const lb = document.createElement('small'); lb.textContent = x.label; c.append(nm, lb); b.append(img, c);
      b._load = () => dbGet('photos', x.pid).then((ph) => { const bl = ph && (ph.thumb || ph.clean); if (bl) { const u = URL.createObjectURL(bl); listUrls.push(u); img.src = u; } else b.classList.add('none'); }).catch(() => b.classList.add('none'));
      b.addEventListener('click', () => pvStart(b));
      g.appendChild(b); if (io) io.observe(b); else b._load();
    });
    return true;
  }
  /* (beta 7.65, the owner's photo flow: "if i click i do not see the photo opened but the click go to the pin of that photo.. how about if click a photo it
     goes to view the photo and while view a photo a button to enable the user to go to the map or drawing or back") a tap on a photo of Records › Photos
     shows it full size (#photoView): ‹ Photos (back to the grid, as × and Back), its place (3 / 12), its record's name and its label, under them what it is,
     its status and its date; a swipe (or ‹ ›, or the arrow keys) the next or the previous in the grid's order (the search applies). Map: the records close,
     its pin ringed (its chip); Drawing (As-Plan, As-Built): the Drawing on it, ringed; Record: its record. Each with ‹ Photo, back to the same photo; the
     record closed any way (Save, ×, Back) goes back to it too. */
  const pvTiles = () => [...$('listPhotoGrid').querySelectorAll('.ppxi')].map((b) => ({ id: String(b.dataset.id), pid: String(b.dataset.pid), label: (b.querySelector('small') || {}).textContent || '' }));
  const pvRecOf = (t) => (t ? projPoints().find((x) => String(x.id) === t.id) || null : null);
  function pvStart(btn) { const L = pvTiles(), i = [...$('listPhotoGrid').querySelectorAll('.ppxi')].indexOf(btn); if (i < 0 || !L.length) return; pvSet = { L, i, q: $('listSearch').value }; LOG.info('photo.view', { n: L.length }); pvShowAt(i); }
  async function pvShowAt(i) {
    const s = pvSet; if (!s || !s.L.length) return; i = Math.max(0, Math.min(s.L.length - 1, i)); s.i = i;
    const t = s.L[i], p = pvRecOf(t), seq = ++pvSeq, ph = await dbGet('photos', t.pid).catch(() => null), b = ph && (ph.clean || ph.thumb);
    if (seq !== pvSeq || pvSet !== s) return; // (another photo asked meanwhile)
    const when = p && (p.takenAt || p.created), day = when ? new Date(when) : null;
    const sub = p ? [elemOf(p), isAcc() ? recStatus(p) : p.status || '', s.src !== 'drawing' && day && !isNaN(day) ? day.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : ''].filter(Boolean).join(' · ') : 'Its record is no longer in this project';
    pvBrowsing = true; try { showBlob(b || null, s.src === 'drawing' ? pvDrwCap(p, t, s) : p ? `${recName(p) || elemOf(p)} · ${t.label}` : t.label); } finally { pvBrowsing = false; }
    $('pvSub').textContent = t.note ? (b ? 'A photo added on the Drawing' : `A photo added on the Drawing · This photo is not on this ${DEV} yet`) : b ? sub : `${sub} · This photo is not on this ${DEV} yet`; pvChrome();
  }
  function pvChrome() {
    const s = pvSet, on = !!s && !$('photoView').hidden; $('photoView').classList.toggle('browse', on);
    $('pvNav').hidden = !on; $('pvGo').hidden = !on; $('pvSub').hidden = !on; $('pvPrev').hidden = !on || s.i <= 0; $('pvNext').hidden = !on || s.i >= s.L.length - 1;
    if (!on) return;
    const p = pvRecOf(s.L[s.i]), dw = s.src === 'drawing'; $('pvNum').textContent = dw && s.L.length < 2 ? '' : `${s.i + 1} / ${s.L.length}`;
    $('pvBack').textContent = dw ? '‹ Drawing' : '‹ Photos'; $('pvBack').setAttribute('aria-label', dw ? 'Back to the Drawing' : 'Back to the photos'); $('pvMap').hidden = dw; $('pvRec').textContent = dw ? 'Open record' : 'Record'; $('pvRec').hidden = dw && !p;
    if (dw) pvDrwTools(p, s.L[s.i]); // ((beta 7.70) opened from the Drawing: the record's photos, its tools)
    $('pvDraw').hidden = dw || !drawOn(); $('pvMap').disabled = !p; $('pvDraw').disabled = !p; $('pvRec').disabled = !p;
    $('pvHint').textContent = s.L.length > 1 ? 'Tap to zoom · swipe for the next photo' : 'Tap the photo to zoom in or out';
  }
  const pvStep = (k) => { const s = pvSet; if (!s) return; const j = s.i + k; if (j < 0 || j >= s.L.length) return; pvFitNow(); pvShowAt(j); };
  /** The photo full size closed, the screen under it as it was (the records stay open). */
  const pvClose = () => new Promise((r) => { if (!pvOpen) { hidePhotoView(); r(); return; } window.addEventListener('popstate', () => setTimeout(r, 0), { once: true }); history.back(); });
  const pvHere = () => { const s = pvSet, t = s && s.L[s.i], p = pvRecOf(t); return p ? { s, t, p, back: { pid: t.pid, i: s.i, q: s.q, project: S.project } } : null; };
  $('pvBack').addEventListener('click', (e) => { e.stopPropagation(); closePhotoView(); });
  $('pvPrev').addEventListener('click', (e) => { e.stopPropagation(); pvStep(-1); });
  $('pvNext').addEventListener('click', (e) => { e.stopPropagation(); pvStep(1); });
  $('photoView').addEventListener('pointerdown', (e) => { pvSwp = pvSet && !$('photoView').classList.contains('zoomed') && !(e.target.closest && e.target.closest('button')) ? { x: e.clientX, y: e.clientY } : null; }); // (anywhere on the photo's screen but its buttons)
  $('photoView').addEventListener('pointerup', (e) => { const w = pvSwp; pvSwp = null; if (!w || !pvSet) return; const dx = e.clientX - w.x, dy = e.clientY - w.y; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) { pvSwipeAt = Date.now(); pvStep(dx < 0 ? 1 : -1); } });
  $('photoView').addEventListener('pointercancel', () => { pvSwp = null; });
  document.addEventListener('keydown', (e) => { if (!pvSet || $('photoView').hidden || e.defaultPrevented || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return; e.preventDefault(); e.stopPropagation(); pvStep(e.key === 'ArrowRight' ? 1 : -1); }, true);
  $('pvMap').addEventListener('click', async (e) => {
    e.stopPropagation(); const h = pvHere(); if (!h) return; LOG.info('photo.map');
    drwRetDrop(); pvRet = { from: 'map', ...h.back }; hlFrom = 'photo'; hlQ = h.s.q || '';
    await closeAll(); hlId = h.p.id; hlDraw(); map.setView([h.p.lat, h.p.lon], Math.max(map.getZoom(), 19)); pvRetSync();
  });
  $('pvDraw').addEventListener('click', async (e) => {
    e.stopPropagation(); const h = pvHere(); if (!h || !drawOn()) return; LOG.info('photo.drawing');
    pvRet = { from: 'drawing', ...h.back }; await closeAll();
    const g = cloGate('drawing'); if (g !== true) await g; await splBoqLoad(S.project); openDrawing();
    if (!stack.includes('drawing')) { pvRet = null; pvRetSync(); return; }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const it = drw && drw.items.find((x) => String(x.p.id) === String(h.p.id));
    if (it) { const cv = $('drawCanvas'); drw.view = { ...drw.view, sc: Math.max(drw.view.sc || 0, cv.width / 90) }; drw.found = String(it.p.id); drw.pulse = { id: String(it.p.id), t0: performance.now(), tm: 0 }; drawCefShow(it.p.id); } // (as Show on the Drawing: centred, picked, ringed, it pulses)
    else toast('This record is not on the Drawing (hidden from the exports?)');
    pvRetSync();
  });
  $('pvRec').addEventListener('click', async (e) => {
    e.stopPropagation(); const h = pvHere(); if (!h) return; if (h.s.src === 'drawing') { LOG.info('photo.record', { from: 'drawing' }); await pvClose(); await drwOpenRec(h.t.rid); return; } LOG.info('photo.record');
    pvRet = { from: 'rec', ...h.back }; await pvClose(); await openEditorFor(h.p.id);
    if (!stack.includes('editor')) { pvRet = null; } pvRetSync();
  });
  /* ================= a photo opened from the Drawing (beta 7.70) =================
     The owner: "if the user double clicked the photo on the drawing, the app should open the photo details as shown on photo1. in the same way if a pole or pin is
     clicked on the drawing, a option to open photos is needed for that selected pins". A photo on the plan double-clicked (a finger: double-tapped), in View and in
     Edit, or Photos on the tapped pin's card: the photo full size over the Drawing (‹ Drawing, ×, Back: the Drawing as it was), the record's other photos beside
     it, Open record, and the photo's tools (✎ Box · FOC · Text, ⊥ Model, Read ID), which open its record on that photo. A photo added on the Drawing: that photo. */
  const pvDrwCap = (p, t, s) => (t.note ? t.label || 'Photo' : p ? [recName(p) || elemOf(p), s.L.length > 1 && t.label && t.label !== 'Photo' ? t.label : '', p.takenAt || p.created ? fmtTime(p.takenAt || p.created) : ''].filter(Boolean).join(' · ') : t.label);
  /** A record's photos. One without a list of them (an old record, or a point never photographed) has its one photo under its own id, if it is kept here: looked
   *  up once, the card told again. */
  const drwOldPh = new Map();
  const drwPhotosOf = (rec) => { if (!rec) return []; if (rec.photos) return photosOf(rec).filter((x) => x && x.pid); const id = String(rec.id), has = drwOldPh.get(id);
    if (has === undefined) { drwOldPh.set(id, false); dbGet('photos', id).then((x) => { if (x && (x.clean || x.thumb)) { drwOldPh.set(id, true); drwCardSync(); } else drwOldPh.delete(id); }).catch(() => drwOldPh.delete(id)); return []; } return has ? photosOf(rec) : []; };
  function pvDrwTools(p, t) {
    const x = p && !isAcc() ? photosOf(p).find((y) => y.pid === t.pid) : null, first = !!x && photosOf(p)[0].pid === t.pid; $('pvTools').hidden = !x || !!rhV; if (!x) return;
    $('pvRead').hidden = !first; $('pvPole').hidden = false; $('pvBox').textContent = ((first ? p.marks : x.marks) || []).length ? '✎ Edit the marks' : '✎ Box · FOC · Text'; pvWhole();
  }
  function drwPhotoOpen(id, pid) {
    const nt = /^note:/.test(id) ? noteNow(id) : null; let L;
    if (nt) { const f = nt.photo && nt.photo.pid; if (!f) return false; L = [{ id: '', rid: '', pid: String(f), label: nt.text || 'Photo', note: true }]; }
    else { const it = drwEdById(id), own = it ? String(it.p.rtaOf != null ? it.p.rtaOf : it.p.id) : String(id), rec = points.find((x) => String(x.id) === own && x.project === drw.project); L = drwPhotosOf(rec).map((x, i) => ({ id: own, rid: own, pid: String(x.pid), label: x.label && x.label !== 'Photo' ? x.label : i ? 'Photo' : 'Overview' })); }
    if (!L.length) { toast('No photo on this record'); return false; }
    pvSet = { L, i: 0, q: '', src: 'drawing' }; LOG.info('photo.view', { n: L.length, from: 'drawing' }); pvShowAt(Math.max(0, L.findIndex((x) => x.pid === pid))); return true;
  }
  /** A tool of the photo shown from the Drawing: its record opened over the Drawing, that photo there, the tool on it; the record saved or closed, the Drawing again. */
  async function pvDrwTool(how) {
    const h = pvHere(); if (!h) return; const pid = h.t.pid; await pvClose(); await drwOpenRec(h.t.rid); if (stack[stack.length - 1] !== 'editor' || !ed) return;
    const x = (ed.photos || []).find((y) => y.pid === pid); if (x) await svPhotoView(pid); else $('edPhoto').click(); if (!pvOpen) return;
    if (how === 'read') setPhotoRead(true); else await openBoxer(how);
  }
  $('pvRetMap').addEventListener('click', () => pvGoBack());
  $('hlX').addEventListener('click', () => { if (pvRet && pvRet.from === 'map') { pvRet = null; pvRetSync(); } }); // (the found pin let go: ‹ Photo too)
  /** ‹ Photo: back to the photo (Records › Photos open again, on the same photo, the search as it was). */
  async function pvGoBack() {
    const r = pvRet; if (!r) return;
    if (r.project !== S.project) { pvRet = null; pvRetSync(); return; }
    if (r.from === 'rec' && stack[stack.length - 1] === 'editor') { $('edClose').click(); return; } // (with changes not saved it asks first; closed, it comes back to the photo: pvRetClosed)
    pvRet = null; pvRetSync(); await pvReturn(r);
  }
  function pvRetClosed(id) {
    const r = pvRet; if (!r) return;
    if (id === 'editor' && r.from === 'rec') { pvRet = null; pvRetSync(); setTimeout(() => pvReturn(r), 0); return; }
    if (id === 'drawing' && r.from === 'drawing') { pvRet = null; }
    pvRetSync();
  }
  async function pvReturn(r) {
    if (!r || r.project !== S.project) return;
    if (!stack.includes('list') || stack[stack.length - 1] !== 'list') {
      await closeAll(); $('listSearch').value = r.q || ''; if (S.listView !== 'photos') { S.listView = 'photos'; persist(); }
      await renderList(); openSheet('list');
    } else await renderList();
    await new Promise((res) => requestAnimationFrame(() => res()));
    const L = pvTiles(); if (!L.length) return;
    let i = L.findIndex((t) => t.pid === r.pid); if (i < 0) i = Math.min(r.i, L.length - 1);
    pvSet = { L, i, q: r.q || '' }; pvShowAt(i);
  }
  /** ‹ Photo shown only where it goes back from: on the map (no screen over it), on the Drawing, on the record. */
  function pvRetSync() {
    if (pvRet && pvRet.project !== S.project) pvRet = null;
    const r = pvRet, top = stack[stack.length - 1];
    $('pvRetMap').hidden = !(r && r.from === 'map' && !stack.length);
    let b = $('drawPvBack'); const dOn = !!r && r.from === 'drawing' && top === 'drawing';
    if (dOn && !b) { b = document.createElement('button'); b.type = 'button'; b.id = 'drawPvBack'; b.className = 'btn small primary'; b.textContent = '‹ Photo'; b.title = 'Back to the photo';
      b.style.cssText = 'position:absolute;top:12px;left:12px;z-index:6;box-shadow:0 2px 10px rgba(0,0,0,.25);min-height:40px'; b.addEventListener('click', pvGoBack); $('drawWrap').appendChild(b); }
    if (b) b.hidden = !dOn;
    let e = $('edPvBack'); const eOn = !!r && r.from === 'rec' && top === 'editor';
    if (eOn && !e) { e = document.createElement('button'); e.type = 'button'; e.id = 'edPvBack'; e.className = 'btn small'; e.textContent = '‹ Photo'; e.title = 'Back to the photo'; e.addEventListener('click', pvGoBack); $('edClose').after(e); }
    if (e) e.hidden = !eOn;
  }
  async function renderList() {
    revokeListUrls();
    { const v = listViewNow(); $('list').dataset.view = v; $('listPhotos').hidden = v !== 'photos'; $('listViewList').setAttribute('aria-selected', String(v === 'list')); $('listViewPhotos').setAttribute('aria-selected', String(v === 'photos')); }
    const q = $('listSearch').value.trim().toUpperCase(), acc = isAcc(), xh = acc ? new Set() : xHiddenIds();
    $('listFilter').hidden = !acc;
    const pts = projPoints().reverse().filter((p) => (!q || [p.poleId, p.poleType, p.element, p.napId, p.nap2Id, p.closureId, p.status, p.remarks, detailsText(p.details), boqText(p), xh.has(p.id) ? 'not exported' : ''].join(' ').toUpperCase().includes(q)) // (beta 6.2: "not exported" finds the hidden ones)
      && (!acc || listFilter === 'all' || recStatus(p) === listFilter));
    const counts = {}; projPoints().forEach((p) => { if (p.poleId !== NPT) counts[p.poleId] = (counts[p.poleId] || 0) + 1; }); // v2.42.4: NPT (no pole tag) repeats by design
    const box = $('listItems'); box.innerHTML = '';
    $('listTitle').textContent = `${taskCat()} · ${S.project}`;
    const st = projStats(projPoints()), stat = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
    $('listStats').hidden = !st.total;
    $('listStatRow').innerHTML = acc ? stat(st.total, 'elements') + stat(st.itemsOpen, 'open') + stat(st.itemsRect, 'to verify') + stat(st.itemsVer, 'verified')
      : (() => { const np = projPoints().filter((p) => elemOf(p) === 'Pole').length, no = st.total - np;
        return stat(np, 'poles') + stat(fmtLen(st.len), 'route') + stat(st.long, 'long spans') + (no ? stat(no, 'other points') : stat(projPoints().filter((p) => p.adjusted).length, 'pins moved')); })();
    if (!pts.length) { box.innerHTML = `<div class="empty">${q || (acc && listFilter !== 'all') ? 'Nothing matches.' : `No ${acc ? 'elements' : 'points'} yet. Tap the camera button to capture the first one.`}</div>`; listPhotosRender(pts); return; }
    // v2.15: sort (newest, oldest, ID, status) and group by element
    const sort = ['new', 'old', 'id', 'idd', 'status'].includes(S.listSort) ? S.listSort : 'new', grouped = !!S.listGroup;
    $('listSort').value = sort; $('listGroup').checked = grouped;
    const idCmp = (a, b) => String(a.poleId || '').localeCompare(String(b.poleId || ''), undefined, { numeric: true, sensitivity: 'base' });
    const ST_ORDER = acc ? ['Open', 'Rectified', 'Verified', 'OK'] : ['Proposed', 'New', 'Existing', ''];
    const stOf = (p) => { const i = ST_ORDER.indexOf(acc ? recStatus(p) : p.status || ''); return i < 0 ? 99 : i; };
    const cmp = { new: (a, b) => (a.created < b.created ? 1 : -1), old: (a, b) => (a.created < b.created ? -1 : 1), id: idCmp, idd: (a, b) => -idCmp(a, b), status: (a, b) => stOf(a) - stOf(b) || idCmp(a, b) }[sort];
    pts.sort(cmp);
    if (listPhotosRender(pts)) return; // ((beta 7.64) the Photos view: its tiles, in this order; the cards are not made)
    const order = acc ? ELEMENTS : SV_ELEMENTS, groups = grouped ? order.map((el) => [el, pts.filter((p) => elemOf(p) === el)]).concat([['Other', pts.filter((p) => !order.includes(elemOf(p)))]]).filter(([, l]) => l.length) : [['', pts]];
    const PLURAL = { Pole: 'Poles', Site: 'Sites', Closure: 'Closures (POI)', Handhole: 'Handholes', Rack: 'Racks' };
    // v2.22: each group folds; closed by default (open while searching); a group opened stays open while the app runs
    const gkey = (g) => `${S.project}|${g}`, folded = grouped && groups.length > 0 && groups[0][0];
    $('listFoldAll').hidden = !folded || !!q || groups.length < 2;
    if (folded) $('listFoldAll').textContent = groups.every(([g]) => listOpen.has(gkey(g))) ? 'Close all' : 'Open all';
    for (const [gname, list] of groups) {
    let host = box, thumbs = null;
    if (gname) {
      const open = !!q || groups.length === 1 || listOpen.has(gkey(gname)); // a lone group is shown open
      const h = document.createElement('button'); h.type = 'button'; h.className = 'lfold'; h.setAttribute('aria-expanded', String(open));
      const nOpen = acc ? list.reduce((t, p) => t + openCount(p), 0) : 0;
      h.innerHTML = `<span class="ln">${C.xmlEsc(PLURAL[gname] || gname)}</span><span class="lc">${list.length}${acc ? ` · ${nOpen ? `${nOpen} open` : 'none open'}` : ''}</span>`;
      host = document.createElement('div'); host.className = 'lfoldbody'; host.hidden = !open;
      thumbs = [];
      const hostRef = host, th = thumbs;
      h.addEventListener('click', () => {
        const on = hostRef.hidden; hostRef.hidden = !on; h.setAttribute('aria-expanded', String(on));
        if (on) { listOpen.add(gkey(gname)); th.splice(0).forEach((f) => f()); } else listOpen.delete(gkey(gname));
        $('listFoldAll').textContent = groups.every(([g]) => listOpen.has(gkey(g))) ? 'Close all' : 'Open all';
      });
      box.append(h, host);
      if (open) thumbs = null;
    }
    for (const p of list) {
      const b = document.createElement('button'); b.className = 'card'; b.type = 'button';
      const img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
      const info = document.createElement('div');
      const t = document.createElement('span'); t.className = 't'; t.textContent = recName(p);
      const s = document.createElement('span'); s.className = 's';
      if (p.kind === 'acceptance') {
        const st = recStatus(p), n = openCount(p);
        s.innerHTML = `<span class="tag">${C.xmlEsc(elemOf(p))}</span><span class="tag" style="background:${STATUS_COLORS[st]};color:#fff">${st === 'Open' ? `${n} open` : STATUS_TEXT[st]}</span>${counts[p.poleId] > 1 ? '<span class="tag dup">duplicate ID</span>' : ''}`;
        const s3 = document.createElement('span'); s3.className = 's'; s3.textContent = attachText(p).join(' · ');
        if (s3.textContent) info.append(s3);
      } else {
        const el = elemOf(p), tags = el === 'Pole' ? `<span class="tag">${C.xmlEsc(p.poleType || '—')}</span>${p.status === 'Proposed' || p.status === 'New' ? `<span class="tag" style="background:${p.status === 'Proposed' ? '#e03131' : '#17202a'};color:#fff">${C.xmlEsc(svStatusLabel(p.status))}</span>` : ''}`
          : `<span class="tag" style="background:${SV_COLORS[el] || '#495057'};color:#fff">${C.xmlEsc(el)}</span>${p.status ? `<span class="tag">${C.xmlEsc(svStatusLabel(p.status))}</span>` : ''}${p.closureId ? `<span class="tag">closure ${C.xmlEsc(p.closureId)}</span>` : ''}`;
        s.innerHTML = `${tags}${(Array.isArray(p.marks) ? p.marks.filter((m) => m.k === 'box').length + Math.max(0, (p.boxes || 0) - p.marks.length) : p.boxes) ? '<span class="tag" style="background:#e03131;color:#fff">red box</span>' : ''}${[...new Set((Array.isArray(p.models) ? p.models : []).map((k) => (Object.prototype.hasOwnProperty.call(MODEL_TAG, k) ? MODEL_TAG[k] : '')).filter(Boolean))].map((t) => `<span class="tag" style="background:#e03131;color:#fff">${t}</span>`).join('')}${p.adjusted ? '<span class="tag adj">pin adjusted</span>' : ''}${counts[p.poleId] > 1 ? '<span class="tag dup">duplicate ID</span>' : ''}`;
        if (xh.has(p.id)) s.insertAdjacentHTML('beforeend', '<span class="tag xoff" title="Left out of the exports: Show in exports, in the record">not exported</span>'); // (Hide, at Export)
        const more = [boqText(p), detailsText(p.details, ' · '), p.remarks].filter(Boolean).join(' — ');
        if (more) { const s3 = document.createElement('span'); s3.className = 's'; s3.textContent = more; info.append(s3); }
      }
      const s2 = document.createElement('span'); s2.className = 's mono';
      s2.textContent = `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}${Number.isFinite(p.accuracy) ? ` · ±${p.accuracy.toFixed(0)} m` : ''}`;
      info.prepend(t, s, s2); b.append(img, info);
      b.addEventListener('click', () => findPick(p, 'list')); // v2.42.27: the list closes, the map to it, ringed, then its form (was: the form over the list)
      host.appendChild(b);
      const cp = coverPid(p), load = () => { if (cp) dbGet('photos', cp).then((ph) => { if (ph && ph.thumb) { const u = URL.createObjectURL(ph.thumb); listUrls.push(u); img.src = u; } }).catch(() => {}); };
      if (thumbs) thumbs.push(load); else load(); // the photos of a closed group load when it opens
    }
    }
  }
  $('listSort').addEventListener('change', () => { S.listSort = $('listSort').value; persist(); renderList(); });
  $('listGroup').addEventListener('change', () => { S.listGroup = $('listGroup').checked; persist(); renderList(); });
  const listOpen = new Set();
  $('listFoldAll').addEventListener('click', () => {
    const btns = [...$('listItems').querySelectorAll('.lfold')], all = btns.every((b) => b.getAttribute('aria-expanded') === 'true');
    btns.forEach((b) => { if ((b.getAttribute('aria-expanded') === 'true') === all) b.click(); });
  });
  $('listBtn').addEventListener('click', () => { $('listSearch').value = ''; renderList(); openSheet('list'); });
  ['listViewList', 'listViewPhotos'].forEach((id, i, ids) => { const b = $(id); // ((beta 7.64) the two views; the arrow keys move between them, as tabs do)
    b.addEventListener('click', () => { const v = id === 'listViewPhotos' ? 'photos' : 'list'; if (listViewNow() === v) return; S.listView = v; persist(); renderList(); });
    b.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); const o = $(ids[1 - i]); o.focus(); o.click(); }); });
  $('listSearch').addEventListener('input', renderList);
  let listFilter = 'all';
  $('listFilter').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return; listFilter = c.dataset.v;
    $('listFilter').querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); renderList();
  });

