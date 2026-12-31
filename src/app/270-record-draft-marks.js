  /* ================= v2.21: an unsaved record is kept safe =================
     While a record is open, what it holds (the photo, the form, the pin, the deficiencies and their photos) is kept as a draft on
     the phone: in the photo store (pictures, ids draft~…) and in localStorage (the rest). A page reload, the phone closing the app in
     the background, or the app being closed some other way loses nothing: the next start offers the record again. */
  const DRAFT_KEY = `${STORE}.draft`, DRAFT_MAX_MS = 7 * 86400000;
  let draftTimer = 0, draftChain = Promise.resolve(), draftBlobs = {}, draftAtStart = 0, draftGen = 0; // v2.42.4: draftGen
  try { const st0 = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); draftAtStart = (st0 && st0.t) || 0; } catch (e) { draftAtStart = 0; } // the draft left from before this start
  /** A photo taken, the camera still open for the ID: kept as a draft too, so a reload during the ID scan does not lose it. */
  let shotDraftBlob = null; // beta 5.9: the photo the shot draft holds (draft~new): the record's draft keeps it there instead of writing it again
  function shotDraft(p) {
    if (!p || !p.blob || ed) return;
    const st = { v: 1, t: Date.now(), shot: true, project: S.project, mode: 'new', acc: isAcc(), element: 'Pole', gps: p.gps || null, takenAt: p.takenAt || '', source: p.source || 'camera', hasNew: true };
    draftBlobs = {}; shotDraftBlob = p.blob;
    draftChain = draftChain.then(async () => {
      try { await dbPut('photos', { id: 'draft~new', clean: p.blob }); localStorage.setItem(DRAFT_KEY, JSON.stringify(st)); }
      catch (e) { LOG.warn('draft.fail', errInfo(e)); if (shotDraftBlob === p.blob) { shotDraftBlob = null; if (ed && draftBlobs.new === p.blob) { delete draftBlobs.new; scheduleDraft(); } } } // (not kept: the record's draft writes it)
    });
  }
  function draftState() {
    if (!ed) return null;
    const c = pinMap && pinMap.getCenter();
    const dd = defDraft && !$('defPanel').hidden ? { cat: defDraft.cat, items: [...defDraft.items], sev: defDraft.sev, notes: $('defNotes').value, meta: defDraft.meta || null, photo: !!defDraft.blob, more: (defDraft.more || []).map((m) => ({ label: m.label, meta: m.meta || null })) } : null;
    return {
      v: 1, project: S.project, mode: ed.mode, id: ed.id, acc: !!ed.acc, element: ed.element || 'Pole', type: ed.type || '', status: ed.status || '',
      poleId: $('poleId').value, napId: $('napId').value, nap2Id: $('nap2Id').value, closureId: $('closureId').value, svRemarks: $('svRemarks').value, svClosureId: $('svClosureId').value,
      details: ed.details || [], marks: ed.marks || [], defs: ed.defs || [], photos: ed.photos || [], removed: ed.removed || [], mainLabel: ed.mainLabel || '',
      mloop: !!ed.mloop, nap: !!ed.nap, nap2: !!ed.nap2, closure: !!ed.closure, odf: ed.odf || '', boq: ed.boq || {}, gps: ed.gps || null, takenAt: ed.takenAt || '', source: ed.source || '', q: ed.q || null,
      idRead: ed.idRead || null, idTouched: !!ed.idTouched, dragged: !!ed.dragged, pin: (ed.dragged || ed.mapPin) && c ? { lat: c.lat, lon: c.lng } : null, color: ed.color || '', siteKind: ed.siteKind || '',
      origPid: ed.origPid || '', legacyBoxes: ed.legacyBoxes || 0, legacyPole: !!ed.legacyPole, dropOrig: !!ed.dropOrig, baseNew: !!ed.baseNew, keepQ: !!ed.keepQ,
      noDef: !!ed.noDef, noPP: !!ed.noPP, pinKind: ed.pinKind || '', pend: Object.keys(ed.pending || {}), hasNew: !!ed.newBlob, hasSrc: !!ed.srcBlob && ed.srcBlob !== ed.newBlob, hasBase: !!ed.base, def: dd,
      phMk: Object.fromEntries(Object.entries(ed.phMk || {}).map(([pid, k]) => [pid, { baseNew: !!k.baseNew, dropOrig: !!k.dropOrig, hasBase: !!k.base }])), // ((beta 7.16, Photo marks) the other photos' marks in this edit)
    };
  }
  const draftSig = (st) => JSON.stringify({ ...st, q: null, pin: st.pin ? [st.pin.lat.toFixed(6), st.pin.lon.toFixed(6)] : null });
  /** Unsaved changes: a new record always (its photo is not stored yet); an opened one when anything differs from how it opened. */
  function edDirty() {
    if (!ed || ed.lock === 'closed') return false;
    if (ed.mode === 'new') return true;
    if (!ed.sig0) return false;
    const st = draftState(); return !!st && draftSig(st) !== ed.sig0;
  }
  function saveDraft() {
    clearTimeout(draftTimer);
    if (!ed || ed.lock === 'closed' || !edDirty()) return draftChain;
    if (editorSaving) return draftChain; // v2.42.4: not while the record is being saved
    const st = draftState(); st.t = Date.now(); const gen = draftGen;
    const blobs = { new: ed.newBlob, src: st.hasSrc ? ed.srcBlob : null, base: ed.base, def: st.def && st.def.photo ? defDraft.blob : null };
    Object.entries(ed.pending || {}).forEach(([pid, b]) => { blobs[`p:${pid}`] = b; });
    Object.entries(ed.phMk || {}).forEach(([pid, k]) => { if (k.base) blobs[`pb:${pid}`] = k.base; }); // ((beta 7.16, Photo marks) each marked photo's unmarked one)
    if (st.def && defDraft) (defDraft.more || []).forEach((m, i) => { blobs[`dm:${i}`] = m.blob; }); // beta 3.5
    draftChain = draftChain.then(async () => {
      try {
        for (const [k, b] of Object.entries(blobs)) {
          if (!b || draftBlobs[k] === b) continue;
          await dbPut('photos', { id: `draft~${k}`, clean: b }); draftBlobs[k] = b;
        }
        if (gen !== draftGen) return; // v2.42.4: the record was saved (or the draft cleared) meanwhile: an “unsaved record” came back at the next start
        localStorage.setItem(DRAFT_KEY, JSON.stringify(st));
      } catch (e) { LOG.warn('draft.fail', errInfo(e)); }
    });
    return draftChain;
  }
  const scheduleDraft = () => { if (!ed) return; clearTimeout(draftTimer); draftTimer = setTimeout(saveDraft, 700); };
  function draftClear(keepNew) {
    clearTimeout(draftTimer); draftBlobs = {}; draftGen++; if (!keepNew) shotDraftBlob = null;
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* private window */ }
    const k = 'draft~new', R = IDBKeyRange; // beta 5.9: keepNew: the photo of the shot draft stays (it is the new record's photo)
    draftChain = draftChain.then(() => tx('photos', 'readwrite', (st) => { if (keepNew) { st.delete(R.bound('draft~', k, false, true)); st.delete(R.bound(k, 'draft~\uffff', true, false)); } else st.delete(R.bound('draft~', 'draft~\uffff')); }).catch(() => {}));
    return draftChain;
  }
  /** After a record opens: an older draft goes; a new record's photo is kept at once; an opened one is compared from now on. */
  function draftStart(restoring) {
    const keep = !restoring && !!ed && ed.mode === 'new' && !!ed.newBlob && ed.newBlob === shotDraftBlob; // beta 5.9: the camera's photo is in the store already: not written twice
    if (!restoring) { draftClear(keep); if (keep) draftBlobs.new = ed.newBlob; }
    if (!ed) return;
    if (ed.mode === 'new') saveDraft();
    setTimeout(() => { if (ed && !ed.sig0) { const st = draftState(); if (st) ed.sig0 = draftSig(st); } }, 900); // after the pin and the readings settle
  }
  $('editor').addEventListener('input', scheduleDraft);
  $('editor').addEventListener('change', scheduleDraft);
  $('editor').addEventListener('click', scheduleDraft);
  document.addEventListener('visibilitychange', () => { if (document.hidden && ed) saveDraft(); });
  window.addEventListener('pagehide', () => { if (ed) saveDraft(); });
  // a reload or closing the tab with unsaved changes: the browser asks first (the draft is kept either way)
  window.addEventListener('beforeunload', (e) => { if (ed && !ed.closeOK && edDirty()) { saveDraft(); e.preventDefault(); e.returnValue = ''; } });
  /** The phone's Back or × on a record with unsaved changes. */
  async function askLeaveEditor() {
    const isNew = ed.mode === 'new';
    const go = await ask(isNew ? 'Leave without saving?' : 'Leave without saving the changes?', isNew ? 'The photo and what you entered are not saved yet.' : 'What you changed in this record is not saved yet.',
      [{ label: 'Keep editing', value: false, primary: true }, { label: isNew ? 'Discard the record' : 'Discard the changes', value: true }]);
    if (!go || !ed) return;
    ed.closeOK = true; closeSheet();
  }
  /** At start: a record that was not saved (reload, the app closed) is offered again. */
  async function draftOffer() {
    if (!draftAtStart) return;
    let st = null; try { st = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) { st = null; }
    if (!st || !st.t || st.t !== draftAtStart) return; // only the draft left from before this start; a record opened since has its own
    if (ed || editorSaving || stack.includes('camera')) { setTimeout(() => guard(draftOffer, 'Unsaved record not opened'), 1500); return; } // asked once the camera is closed
    draftAtStart = null;
    if (pointsLost) return; // v2.42.4: the records did not load: the draft waits for the next start (it was thrown away)
    if (Date.now() - st.t > DRAFT_MAX_MS || !allProjects().includes(st.project) || (st.mode === 'edit' && !points.some((p) => p.id === st.id))) { draftClear(); return; }
    const what = `${st.mode === 'new' ? 'A new' : 'Changes to the'} ${st.acc ? 'element' : (st.element || 'Pole').toLowerCase()}${st.poleId && !/^[A-Z]{1,6}[-_]?$/.test(st.poleId) ? ` ${st.poleId}` : ''} in “${st.project}” (${fmtTime(new Date(st.t).toISOString())})`;
    LOG.info('draft.offer', { mode: st.mode, acc: st.acc, age: Math.round((Date.now() - st.t) / 60000) });
    const ok = await ask('Unsaved record', `${what} was not saved: the app was closed or the page reloaded before Save. Open it again?`,
      [{ label: 'Discard', value: false }, { label: 'Open it', value: true, primary: true }]);
    if (!ok) { draftClear(); return; }
    try { await draftRestore(st); } catch (e) { LOG.error('draft.restore.fail', errInfo(e)); toast(`The unsaved record could not be opened: ${e.message || e}`, 6000); }
  }
  async function draftRestore(st) {
    const get = async (k) => { const r = await dbGet('photos', `draft~${k}`).catch(() => null); return (r && r.clean) || null; };
    const nb = st.hasNew ? await get('new') : null, sb = st.hasSrc ? await get('src') : null, base = st.hasBase ? await get('base') : null, db = st.def && st.def.photo ? await get('def') : null;
    const pend = {}; for (const pid of st.pend || []) { const b = await get(`p:${pid}`); if (b) pend[pid] = b; }
    const phMk = {}; for (const [pid, k] of Object.entries(st.phMk || {})) phMk[pid] = { base: k.hasBase ? await get(`pb:${pid}`) : null, baseNew: !!k.baseNew, dropOrig: !!k.dropOrig }; // ((beta 7.16, Photo marks) read before the record opens again (its draft's files go then))
    if (S.project !== st.project) { S.project = st.project; persist(); renderPoles(); fitProject(); }
    if (st.shot) { // the page reloaded during the ID scan: the photo goes on as if the scan was skipped (checked again first)
      if (!nb) throw new Error('the photo was not kept');
      const q = await withTimeout(checkQuality(nb), 15000, 'slow').catch(() => null);
      if (q && q.flags && q.flags.length) { draftClear(); toast(`${QUAL_TITLE[q.flags[0]] || 'Photo not accepted'}. ${QUAL_TEXT[q.flags[0]] || 'Take it again.'}`, 7000); return; }
      camTarget = 'new'; gotPhoto(nb, st.gps, st.source || 'camera', { q, takenAt: st.takenAt });
      return;
    }
    if (st.mode === 'edit') { await openEditorFor(st.id, true); if (ed) { const s0 = draftState(); if (s0) ed.sig0 = draftSig(s0); } } // changes are counted from the record as stored
    else {
      await openEditor({ mode: 'new', id: st.id, restore: true, gps: st.gps, takenAt: st.takenAt, source: st.source, q: st.q, type: st.type || undefined, element: st.element, status: st.status,
        poleId: st.poleId, remarks: st.svRemarks, closureId: st.acc ? st.closureId : st.svClosureId, napId: st.napId, nap2Id: st.nap2Id || '', details: st.details, marks: st.marks, origPid: st.origPid,
        photos: st.photos, defs: st.defs, mloop: st.mloop, nap: st.nap, nap2: !!st.nap2, closure: st.closure, odf: st.odf, boq: st.boq || {}, boxes: (st.legacyBoxes || 0) + (st.marks || []).length, poleModel: st.legacyPole,
        blob: st.acc ? null : nb || sb, noDef: !!st.noDef, noPP: !!st.noPP, pinKind: st.pinKind || '', color: st.color || '', siteKind: st.siteKind || '', ...(st.pin ? { lat: st.pin.lat, lon: st.pin.lon } : {}) });
    }
    if (!ed) return;
    Object.assign(ed, { pending: { ...ed.pending, ...pend }, removed: st.removed || [], idRead: st.idRead, idTouched: st.idTouched, dragged: st.dragged, element: st.element, type: st.type || ed.type,
      status: st.status || ed.status, details: st.details || [], defs: st.defs || ed.defs, photos: st.acc ? st.photos || ed.photos : (st.photos || ed.photos || []).filter((x) => x && x.pid !== ed.id), mainLabel: st.mainLabel || ed.mainLabel, /* (beta 3.5: a survey record's other photos too) */ marks: st.acc ? ed.marks : (st.marks || []).map(normMark),
      mloop: st.mloop, nap: st.nap, nap2: !!st.nap2, color: st.color != null ? st.color : ed.color, closure: st.closure, odf: st.odf || ed.odf, /* v2.42.4: + nap2, color (an edit's draft lost them) */ boq: st.boq || ed.boq || {}, legacyBoxes: st.legacyBoxes, legacyPole: st.legacyPole, dropOrig: st.dropOrig, keepQ: st.keepQ, origPid: st.origPid || ed.origPid,
      ...(st.siteKind ? { siteKind: st.siteKind } : {}) });
    if (!st.acc) {
      ed.phMk = phMk; // ((beta 7.16, Photo marks) the other photos' marks in that edit)
      if (nb) { ed.newBlob = nb; prepImages(nb); showEdPhoto(nb); }
      if (sb) ed.srcBlob = sb; else if (nb && st.mode === 'new') ed.srcBlob = nb;
      ed.base = base; ed.baseNew = st.baseNew;
    }
    $('poleId').value = st.poleId; $('napId').value = st.napId; $('nap2Id').value = st.nap2Id || ''; $('closureId').value = st.closureId; $('svRemarks').value = st.svRemarks; $('svClosureId').value = st.svClosureId;
    renderAttach();
    if (st.def) {
      if (!defDraft || $('defPanel').hidden) startDefDraft(false);
      defDraft.cat = st.def.cat; defDraft.items = new Set(st.def.items || []); defDraft.sev = 'sev' in st.def ? st.def.sev || '' : 'Minor'; // (B2: '' = not chosen yet)
      renderDefPanel(); $('defNotes').value = st.def.notes || '';
      if (db) setDefPhoto(db, st.def.meta || {});
      if (db && (st.def.more || []).length) { const mm = []; for (let i = 0; i < st.def.more.length; i++) { const b = await get(`dm:${i}`); if (b) mm.push({ blob: b, label: st.def.more[i].label || 'Detail', meta: st.def.more[i].meta || {} }); } defDraft.more = mm; renderDefPhotos(); } // beta 3.5
    } else if (defDraft) { defDraft = null; $('defPanel').hidden = true; $('addDefBtn').hidden = false; }
    renderTypeChips(ed.type); renderElemChips(); applyElement(); renderDetails(); renderBoxInfo();
    if (st.acc) { renderAccPhotos(); renderDefs(); } else renderSvPhotos(); // (beta 3.5)
    if (ed.mode === 'edit' && st.pin) pinMap.setView([st.pin.lat, st.pin.lon], pinMap.getZoom(), { animate: false });
    checkDup(); checkFormat(); applyEdLock();
    LOG.info('draft.restored', { mode: st.mode, acc: st.acc, photos: Object.keys(pend).length + (nb ? 1 : 0) });
    toast('The unsaved record is open again: check it, then Save', 4500);
    saveDraft();
  }
  async function openEditorFor(id, restoring) {
    const p = points.find((x) => x.id === id); if (!p) return;
    if (p.kind === 'acceptance' || isAcc(p.project)) {
      openEditor({ mode: 'edit', id, poleId: p.poleId, type: p.poleType || undefined, lat: p.lat, lon: p.lon, takenAt: p.takenAt, source: p.source,
        gps: p.gpsLat != null ? { lat: p.gpsLat, lon: p.gpsLon, acc: p.accuracy, alt: p.alt } : { lat: p.lat, lon: p.lon, acc: p.accuracy, alt: p.alt }, // records from before v1.3 keep no raw fix: the pin stands in (v2.42.4: + alt)
        element: elemOf(p), photos: p.photos || [], defs: p.defs || [], mloop: p.mloop, nap: p.nap, napId: p.napId, nap2: p.nap2, nap2Id: p.nap2Id, closure: p.closure, closureId: p.closureId, odf: p.odf, patId: p.patId || '', details: p.details || [] });
      return;
    }
    const ph = await dbGet('photos', id).catch(() => null);
    openEditor({ mode: 'edit', id, poleId: p.poleId, type: p.poleType, lat: p.lat, lon: p.lon, takenAt: p.takenAt,
      gps: p.gpsLat != null ? { lat: p.gpsLat, lon: p.gpsLon, acc: p.accuracy, alt: p.alt, ...(p.gpsAge != null ? { age: p.gpsAge } : {}), ...(p.gpsRef != null ? { ref: p.gpsRef } : {}) } : null, /* v2.42.4: + alt (Save wiped it); beta 5.9: + the fix's age at the shutter and its refining */ storedBlob: ph ? (ph.clean || ph.thumb) : null, source: p.source,
      element: elemOf(p), status: p.status || '', remarks: p.remarks || '', closureId: p.closureId || '', boxes: p.boxes || 0, details: p.details || [], marks: p.marks || [], origPid: p.origPid || '', poleModel: !!p.poleModel, color: p.color || '',
      boq: p.boq || {}, siteKind: p.siteKind || '', photos: p.photos || [], // v2.37: the record's sizes and its site kind come back with it (beta 3.5: and its other photos)
      nap: !!p.nap, napId: p.napId || '', nap2: !!p.nap2, nap2Id: p.nap2Id || '', closure: !!p.closure }); // v2.42: and what is on the pole (v2.41 left it out: a reopened pole lost its NAP when saved)
  }
  function cleanupEditor() {
    if (ed) { if (!ed.closeOK && edDirty()) saveDraft(); else draftClear(); }
    if (idPad) { const w = $('poleId').value; idPad = false; rawSet(w); idPadShow(); } // v2.42.17: the ID box whole again
    ed = null; pinLabelUpd(); showEdPhoto(null); revokeEdUrls(); defDraft = null; applyEdLock();
  }
  /** v2.16: what the lock allows in the editor. Closed (completed PAT): every field is read only and nothing can be saved.
      Carried (from the PAT, in the cleanup or FAT): the ID, element, type and pin stay; fixes, photos and remarks are made. */
  function applyEdLock() {
    const lock = (ed && ed.lock) || '', root = $('editor');
    root.classList.toggle('locked', lock === 'closed'); root.classList.toggle('carried', lock === 'carried');
    root.querySelectorAll('[data-lk]').forEach((el) => { el.disabled = false; delete el.dataset.lk; });
    const off = (el) => { if (el && !el.disabled) { el.disabled = true; el.dataset.lk = '1'; } };
    if (lock === 'closed') root.querySelectorAll('.edbody input, .edbody select, .edbody textarea, #snapGps').forEach(off);
    if (lock === 'carried') ['poleId', 'elemSel', 'typeSel', 'odfSel', 'atMloop', 'atNap', 'atClosure', 'atNoClo', 'napId', 'closureId', 'snapGps', 'napTypeSel', 'napSzSel', 'napStSel', 'cloBoxSel', 'cloSzSel', 'cloStSel', 'napIdSug', 'nap2Add', 'nap2Del', 'nap2TypeSel', 'nap2SzSel', 'nap2StSel', 'nap2Id', 'nap2IdSug'].forEach((id) => off($(id)));
    if (pinMap) { if (lock) pinMap.dragging.disable(); else pinMap.dragging.enable(); }
    const m = pmeta(), note = $('edLock');
    note.hidden = !lock;
    note.textContent = lock === 'closed' && ed.lockMsg ? `🔒 ${ed.lockMsg} This record can be seen, exported and shared, not changed.` // beta 3.3 (QA-09)
      : lock === 'closed' ? `🔒 PAT completed${m.completedAt ? ` ${longDate(m.completedAt)}` : ''}: this record can't be changed or removed. Its items are tagged as fixed in the defect cleanup and the FAT.`
      : lock === 'carried' ? '🔒 From the PAT: the ID, place and PAT items stay as recorded. Tag each item as fixed, add photos and remarks.' : '';
    if (lock) $('edTrash').hidden = true;
    if (lock === 'closed' && ed) $('edHint').textContent = 'The pin stays where it was saved'; // beta 3.3: no "Drag the map…" when nothing can move
    renderEdXHide(); // (a pole hidden from the exports: Show in exports)
  }

  /* ---------- red box / pole model on a survey photo (v2.13; pole model v2.14; editable marks v2.15) ---------- */
  /* Tap the photo, then ▭ Red box or ⊥ Pole model: drag on the photo to draw a red box (the proposed location, the existing ODF
     to use…) or, for a proposed pole, drag from the ground up to place a model pole. Done burns the marks into the photo that
     every export uses. Since v2.15 the unmarked photo and the marks are kept too, so the marks can be selected later and moved,
     resized or deleted. Marks made before v2.15 are part of the photo and stay as they are. */
  let boxer = null;
  const proposedPole = () => ed && !ed.acc && ed.element === 'Pole' && ed.status === 'Proposed';
  /* v2.18: models besides the pole — proposed ODF cabinet, proposed handhole, new tower location. Each is placed like the pole:
     from where it stands (yb) up to its top (yt); for a handhole, from its front edge up to its back edge on the ground.
     half = half its width as a share of that height (for handles and selection). */
  /* v2.19: the cabinet is the ODC (outdoor cabinet; saved before as 'odf'); new: the ODF itself (a rack-mount panel, placed corner
     to corner like a red box: rect) and the data rack it goes in (standing, like the ODC). */
  const MODELS = { pole: { name: 'Proposed pole', label: 'PROPOSED POLE', half: 0.06 }, odc: { name: 'Proposed ODC (outdoor cabinet)', label: 'PROPOSED ODC', half: 0.3, what: 'ODC cabinet' },
    odfp: { name: 'Proposed ODF (rack panel)', label: 'PROPOSED ODF', rect: true }, rack: { name: 'Proposed data rack', label: 'PROPOSED DATA RACK', half: 0.17, what: 'data rack' },
    hh: { name: 'Proposed handhole', label: 'PROPOSED HH', half: 0.9 }, tower: { name: 'New tower location', label: 'NEW TOWER LOCATION', half: 0.17, what: 'tower' } };
  const MODEL_TAG = { odc: 'ODC model', odf: 'ODC model', odfp: 'ODF model', rack: 'data rack model', hh: 'HH model', tower: 'tower model', foc: 'FOC route', text: 'note on photo' };
  const DRAWN = new Set(['foc', 'text']);
  /* v2.28: a colour for every mark: red = proposed (the default), navy blue = existing (the label then says EXISTING), green, orange */
  const MCOL = { red: '#e03131', navy: '#1c3f94', green: '#2f9e44', orange: '#e8590c' };
  let MC = MCOL.red, MX = false;
  const lblFor = (t) => (MX ? String(t).replace(/^(PROPOSED|NEW) /, 'EXISTING ').replace(/ LOCATION$/, '') : t);
  const withC = (m, o) => (m && m.c && m.c !== 'red' ? { ...o, c: m.c } : o); // v2.27: an FOC route drawn by hand and a comment written on the photo
  const normMark = (m) => (m && m.k === 'odf' ? { ...m, k: 'odc' } : m); // marks saved by v2.18
  const isModel = (m) => !!MODELS[m.k];
  const isStand = (m) => !!MODELS[m.k] && !MODELS[m.k].rect; // placed from the ground (yb) up to the top (yt); else a rect (x, y, w, h)
  const modelFor = () => (!ed ? 'pole' : ed.element === 'ODC' ? 'odc' : ed.element === 'ODF' ? 'odfp' : ed.element === 'Handhole' ? 'hh' : ed.element === 'Site' ? 'tower' : 'pole');
  const origPidOf = (id) => `${id}_o`;
  function renderBoxInfo() {
    if (!ed || ed.acc) { $('boxInfo').hidden = true; $('edZoom').classList.remove('pp'); return; }
    const n = (ed.marks || []).length, legacy = ed.legacyBoxes || 0, pp = proposedPole(), hasPole = (ed.marks || []).some((m) => m.k === 'pole') || ed.legacyPole;
    const ex = (ed.photos || []).map((x, i) => [i + 2, (x.marks || []).length]).filter(([, c]) => c); // ((beta 7.16, Photo marks) the other photos' marks: which photo has how many)
    const txt = ex.length ? `▭ ${[...(n ? [[1, n]] : []), ...ex].map(([k, c], j) => `${j ? 'photo' : 'Photo'} ${k}: ${c} mark${c === 1 ? '' : 's'}`).join(' · ')} · tap a photo to change them${legacy ? ` (${legacy} older mark${legacy === 1 ? ' is' : 's are'} part of photo 1)` : ''}`
      : n ? `▭ ${n} mark${n === 1 ? '' : 's'} on the photo · tap the photo to change them${legacy ? ` (${legacy} older mark${legacy === 1 ? ' is' : 's are'} part of the photo)` : ''}`
      : legacy ? `▭ ${legacy} mark${legacy === 1 ? '' : 's'} on the photo` : pp && !hasPole ? '⊥ Tap the photo to place the model pole where the new pole goes'
      : ed.newBlob || ed.srcBlob ? '✎ Tap the photo to add a model, a box or text' : ''; // (beta 6.7)
    $('boxInfo').textContent = txt; $('boxInfo').hidden = !txt;
    $('edZoom').classList.toggle('pp', !!(pp && !hasPole)); $('edZoom').textContent = pp && !hasPole ? '⊥' : '⤢';
  }
  const BOX_TOOLS = { box: 'boxModeBox', foc: 'boxModeFoc', text: 'boxModeText' };
  function setBoxMode(m) {
    if (!boxer) return; if (!BOX_TOOLS[m] && !MODELS[m]) m = 'pole';
    const model = !!MODELS[m]; if (boxer.mode !== m) boxer.sel = -1; boxer.mode = m; // v2.28: another tool: the next mark is new (its colour from the dots)
    Object.entries(BOX_TOOLS).forEach(([k, id]) => $(id).setAttribute('aria-pressed', String(m === k)));
    $('boxModePole').setAttribute('aria-pressed', String(model)); $('boxModel').hidden = !model;
    if (model) $('boxModel').value = m;
    renderStraight(); // v2.42.19
    $('boxTitle').textContent = m === 'box' ? 'Box' : m === 'foc' ? 'FOC route' : m === 'text' ? 'Text on the photo' : `Model: ${MODELS[m].name}`;
    $('boxHint').textContent = m === 'box' ? 'Drag on the photo to draw a box around the spot (the dots set its colour). Tap a mark to move, resize, recolour or delete it.'
      : m === 'foc' ? `Draw the FOC route with your finger, e.g. from pole to pole, and lift to finish. Tap a route to move or delete it.${straightOn() ? ' Straighten is on: the route becomes straight segments (its corners kept); tap Straighten to switch it off, also for the route selected.' : ''}`
        : m === 'text' ? 'Tap where the comment goes, then type it. Tap a comment to move it; tap it again to change the text.'
          : m === 'hh' ? 'Put your finger on the front edge of the handhole on the ground and drag up to its back edge. Tap a mark to move, resize or delete it.'
            : m === 'odfp' ? 'Drag over the place of the ODF panel. Inside a data rack model it fits between the rails, in whole rack units. Tap a mark to move, resize or delete it.'
              : m === 'rack' ? 'Put your finger where the data rack stands on the floor and drag up to its top: an empty rack. Then add the ODF: Proposed ODF (rack panel), dragged over its place in the rack.'
                : `Put your finger where the ${MODELS[m].what || 'pole'} stands on the ground and drag up to its top. Tap a mark to move, resize or delete it.`;
    drawBoxer();
  }
  /** v2.36: the pin colour row of a survey record: Automatic (red proposed / new, navy existing), red, navy blue, green, orange. */
  function renderPinColors() { document.querySelectorAll('#svColors .sw').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === ((ed && ed.color) || '')))); }
  document.querySelectorAll('#svColors .sw').forEach((b) => b.addEventListener('click', () => {
    if (!ed || ed.acc || ed.lock) return; ed.color = b.dataset.c; renderPinColors(); // the editor's click keeps the draft
  }));
  /** The colour a survey pin shows: its own, or red for proposed / new and navy blue for existing (null: the usual colours). */
  const pinCol = (p) => (p && MCOL[p.color] ? MCOL[p.color] : null);
  function renderSwatches() {
    if (!boxer) return; const m = boxer.marks[boxer.sel], c = m ? m.c || 'red' : boxer.color;
    document.querySelectorAll('#boxColors .sw').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === c)));
  }
  document.querySelectorAll('#boxColors .sw').forEach((b) => b.addEventListener('click', () => {
    if (!boxer) return; const c = b.dataset.c, m = boxer.marks[boxer.sel];
    if (m) { if (c === 'red') delete m.c; else m.c = c; } // the selected mark changes colour
    boxer.color = c; S.markColor = c; persist(); drawBoxer();
    toast(c === 'navy' ? 'Navy blue: an EXISTING element (its label says EXISTING)' : c === 'red' ? 'Red: a PROPOSED element' : `${b.getAttribute('aria-label')}`, 2200);
  }));
  $('boxModeBox').addEventListener('click', () => setBoxMode('box'));
  $('boxModeFoc').addEventListener('click', () => setBoxMode('foc'));
  $('boxModeText').addEventListener('click', () => setBoxMode('text'));
  $('boxModePole').addEventListener('click', () => setBoxMode($('boxModel').value || modelFor()));
  $('boxModel').addEventListener('change', () => setBoxMode($('boxModel').value));
  /** The unmarked photo the marks are drawn on: kept from this edit, or stored with the record, else the photo itself. */
  async function markBase() {
    if (ed.base) return ed.base;
    if (ed.origPid && !ed.dropOrig) { const ph = await dbGet('photos', ed.origPid).catch(() => null); if (ph && ph.clean) { ed.base = ph.clean; return ed.base; } }
    if ((ed.marks || []).length) { ed.legacyBoxes = (ed.legacyBoxes || 0) + ed.marks.length; ed.marks = []; } // the original is missing: the marks stay in the photo
    return ed.newBlob || ed.srcBlob;
  }
  /** (beta 7.16, Photo marks) The unmarked photo another photo of the record (x, of ed.photos) is marked on: kept from this edit, or stored with it (x.origPid),
   *  else the photo itself; its marks' state of this edit in ed.phMk[pid] (base, baseNew: not stored yet, dropOrig: its marks taken off), as markBase does for
   *  the main photo. */
  async function markBaseOf(x) {
    const k = ed.phMk[x.pid] || (ed.phMk[x.pid] = { base: null, baseNew: false, dropOrig: false });
    if (k.base) return k.base;
    if (x.origPid && !k.dropOrig) { const ph = await dbGet('photos', x.origPid).catch(() => null); if (ph && ph.clean) { k.base = ph.clean; return k.base; } }
    if ((x.marks || []).length) { x.old = (x.old || 0) + x.marks.length; delete x.marks; } // the original is missing: the marks stay in the photo
    if (ed.pending[x.pid]) return ed.pending[x.pid];
    const ph = await dbGet('photos', x.pid).catch(() => null); return (ph && ph.clean) || null;
  }
  /** (beta 7.16, Photo marks) Another photo of the record full size, with the marks tools as the main photo has (✎ Box · FOC · Text, ⊥ Model): its own marks. */
  async function svPhotoView(pid) {
    const x = ed && (ed.photos || []).find((y) => y.pid === pid); if (!x) return;
    let b = ed.pending[pid]; if (!b) { const ph = await dbGet('photos', pid).catch(() => null); b = ph && (ph.clean || ph.thumb); }
    if (!b) { toast(`Photo not found on this ${DEV}`); return; }
    showBlob(b, `${$('poleId').value || ''} · ${x.label || ''}`); if (ed.acc) return;
    edMk = pid; $('pvTools').hidden = false; $('pvRead').hidden = true; const n = (x.marks || []).length;
    $('pvBox').textContent = n ? '✎ Edit the marks' : '✎ Box · FOC · Text';
    $('pvHint').textContent = n ? 'Tap a tool, then tap a mark to move, resize or delete it · tap the photo to zoom' : PV_HINT;
  }
  /** Opens the marking screen in place of the full-size photo (the same Back step closes it). ((beta 7.16, Photo marks) for the photo the view shows: edMk) */
  async function openBoxer(mode) {
    if (!ed || ed.acc) return;
    const X = edMk ? (ed.photos || []).find((y) => y.pid === edMk) : null; if (edMk && !X) return;
    const src = X ? await markBaseOf(X) : await markBase(); if (!src) { toast('No photo to mark'); return; }
    const im = await loadImage(src, STORE_MAX_PX), { w, h } = dims(im);
    boxer = { pid: X ? X.pid : null, im, w, h, base: src, marks: ((X ? X.marks : ed.marks) || []).map(normMark).map((m) => withC(m, m.k === 'foc' ? { k: 'foc', pts: (m.pts || []).map(([x, y]) => [x * w, y * h]) } : m.k === 'text' ? { k: 'text', x: m.x * w, y: m.y * h, t: m.t || '', s: m.s || 1 }
      : isStand(m) ? { k: m.k, x: m.x * w, yb: m.yb * h, yt: m.yt * h } : { k: isModel(m) ? m.k : 'box', x: m.x * w, y: m.y * h, w: m.w * w, h: m.h * h })), sel: -1, op: null, drag: null, mode: 'box', color: MCOL[S.markColor] ? S.markColor : 'red' };
    if (pvOpen) { pvOpen = false; hidePhotoView(); const el = $('boxer'); el.hidden = false; el.style.zIndex = 1000 + stack.length; stack.push('boxer'); history.replaceState({ sheet: 'boxer' }, ''); LOG.info('open', 'boxer'); }
    else openSheet('boxer');
    setBoxMode(mode === 'model' ? modelFor() : mode || (proposedPole() ? 'pole' : 'box'));
    requestAnimationFrame(() => { sizeBoxer(); drawBoxer(); });
  }
  const pvFromDrw = () => !!pvSet && pvSet.src === 'drawing'; // ((beta 7.70) no record open under it yet: opened first)
  $('pvBox').addEventListener('click', (e) => { e.stopPropagation(); guard(() => (pvFromDrw() ? pvDrwTool('box') : openBoxer('box')), 'Red box not opened'); });
  $('pvPole').addEventListener('click', (e) => { e.stopPropagation(); guard(() => (pvFromDrw() ? pvDrwTool('model') : openBoxer('model')), 'Model not opened'); });
  function sizeBoxer() {
    const b = boxer, wrap = $('boxWrap'), cv = $('boxCanvas'); if (!b) return;
    const r = wrap.getBoundingClientRect(), sc = Math.min(r.width / b.w, r.height / b.h), dpr = window.devicePixelRatio || 1;
    b.sc = sc; cv.style.width = `${Math.floor(b.w * sc)}px`; cv.style.height = `${Math.floor(b.h * sc)}px`;
    cv.width = Math.max(1, Math.floor(b.w * sc * dpr)); cv.height = Math.max(1, Math.floor(b.h * sc * dpr));
  }
  const boxLine = (w, h) => Math.max(4, Math.round(Math.max(w, h) * 0.006));
  /** A model pole standing at (x, yb) up to yt, drawn in image pixels: a plain round pole (no crossarm), shaded so it reads
      as a cylinder, with its footing and a PROPOSED POLE label. */
  function drawPoleModel(g, x, yb, yt, lw) {
    const H = Math.max(10, yb - yt), wb = H * 0.06, wt = H * 0.04;
    g.save(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    const sh = g.createLinearGradient(x - wb / 2, 0, x + wb / 2, 0); // light from the left: round, not flat
    sh.addColorStop(0, 'rgba(255,255,255,0.55)'); sh.addColorStop(0.35, 'rgba(255,255,255,0.92)'); sh.addColorStop(1, 'rgba(190,190,190,0.75)');
    g.fillStyle = sh;
    g.beginPath(); g.moveTo(x - wb / 2, yb); g.lineTo(x - wt / 2, yt); g.ellipse(x, yt, wt / 2, wt * 0.18, 0, Math.PI, 0); g.lineTo(x + wb / 2, yb); g.ellipse(x, yb, wb / 2, wb * 0.18, 0, 0, Math.PI); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(x, yt, wt / 2, wt * 0.18, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fill(); g.stroke(); // round top
    g.beginPath(); g.ellipse(x, yb, wb * 1.5, wb * 0.45, 0, 0, Math.PI * 2); g.stroke(); // where it stands
    const fs = Math.max(12, H * 0.055); g.font = `700 ${fs}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.lineWidth = Math.max(3, fs * 0.22); g.strokeStyle = '#ffffff'; g.strokeText(lblFor('PROPOSED POLE'), x, yb + wb * 0.6); g.fillStyle = MC; g.fillText(lblFor('PROPOSED POLE'), x, yb + wb * 0.6);
    g.restore();
  }
  /** The model's name under it, red on a white outline (as the pole's). */
  function modelLabel(g, text, x, y, size) {
    const fs = Math.max(12, size); g.font = `700 ${fs}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top';
    text = lblFor(text); g.lineWidth = Math.max(3, fs * 0.22); g.strokeStyle = '#ffffff'; g.strokeText(text, x, y); g.fillStyle = MC; g.fillText(text, x, y);
  }
  /** A proposed ODC (outdoor cabinet) standing at (x, yb), its top at yt: cabinet with a cap, two doors and a plinth. */
  function drawOdcModel(g, x, yb, yt, lw) {
    const H = Math.max(10, yb - yt), W = H * 0.55, cap = H * 0.06, pl = H * 0.08;
    g.save(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    const sh = g.createLinearGradient(x - W / 2, 0, x + W / 2, 0); sh.addColorStop(0, 'rgba(255,255,255,0.88)'); sh.addColorStop(1, 'rgba(200,200,200,0.8)');
    g.fillStyle = 'rgba(160,160,160,0.85)'; g.fillRect(x - W / 2 - H * 0.03, yb - pl, W + H * 0.06, pl); g.strokeRect(x - W / 2 - H * 0.03, yb - pl, W + H * 0.06, pl); // plinth
    g.fillStyle = sh; g.fillRect(x - W / 2, yt + cap, W, H - cap - pl); g.strokeRect(x - W / 2, yt + cap, W, H - cap - pl); // body
    g.fillStyle = 'rgba(235,235,235,0.95)'; g.fillRect(x - W / 2 - H * 0.025, yt, W + H * 0.05, cap); g.strokeRect(x - W / 2 - H * 0.025, yt, W + H * 0.05, cap); // cap
    g.beginPath(); g.moveTo(x, yt + cap); g.lineTo(x, yb - pl); g.stroke(); // two doors
    g.lineWidth = Math.max(1, lw * 0.8); g.beginPath(); g.moveTo(x - H * 0.05, yt + H * 0.42); g.lineTo(x - H * 0.05, yt + H * 0.55); g.moveTo(x + H * 0.05, yt + H * 0.42); g.lineTo(x + H * 0.05, yt + H * 0.55); g.stroke(); // handles
    modelLabel(g, MODELS.odc.label, x, yb + H * 0.04, H * 0.075);
    g.restore();
  }
  /** A proposed handhole flush with the ground: front edge at yb, back edge at yt, drawn in perspective with its cover. */
  function drawHhModel(g, x, yb, yt, lw) {
    const D = Math.max(8, yb - yt), wf = D * 0.9, wb = D * 0.7; // half widths at the front and the back
    g.save(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    const quad = (f, b, y0, y1) => { g.beginPath(); g.moveTo(x - f, y0); g.lineTo(x + f, y0); g.lineTo(x + b, y1); g.lineTo(x - b, y1); g.closePath(); };
    quad(wf, wb, yb, yt); g.fillStyle = 'rgba(170,170,170,0.85)'; g.fill(); g.stroke(); // concrete rim
    const i = 0.16, fy = yb - D * i, by = yt + D * i; quad(wf * (1 - i), wb * (1 - i), fy, by); g.fillStyle = 'rgba(90,90,90,0.85)'; g.fill(); g.stroke(); // cover
    g.lineWidth = Math.max(1, lw * 0.7); g.beginPath(); g.moveTo(x, fy); g.lineTo(x, by); g.stroke(); // cover seam
    modelLabel(g, MODELS.hh.label, x, yb + D * 0.1, D * 0.22);
    g.restore();
  }
  /** A new tower (lattice, four legs seen as two) standing at (x, yb) up to yt, with cross bracing and antennas on top. */
  function drawTowerModel(g, x, yb, yt, lw) {
    const H = Math.max(20, yb - yt), bw = H * 0.17, tw = H * 0.035, top = yt + H * 0.1, n = 6;
    const at = (t) => [x - (bw + (tw - bw) * t), x + (bw + (tw - bw) * t), yb + (top - yb) * t]; // left, right, y at height t (0 bottom, 1 top)
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    const [l1, r1, y1] = at(1); g.beginPath(); g.moveTo(x - bw, yb); g.lineTo(l1, y1); g.moveTo(x + bw, yb); g.lineTo(r1, y1); g.stroke(); // legs
    g.lineWidth = Math.max(1, lw * 0.6); g.beginPath();
    for (let s2 = 0; s2 < n; s2++) { const [la, ra, ya] = at(s2 / n), [lb, rb, yb2] = at((s2 + 1) / n); g.moveTo(la, ya); g.lineTo(rb, yb2); g.moveTo(ra, ya); g.lineTo(lb, yb2); g.moveTo(lb, yb2); g.lineTo(rb, yb2); } // bracing
    g.stroke(); g.lineWidth = lw;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x, yt); g.stroke(); // mast
    g.fillStyle = 'rgba(255,255,255,0.95)'; [[-1, 0.035], [1, 0.035]].forEach(([sd, off]) => { const ax = x + sd * (tw + H * 0.01); g.fillRect(ax - H * 0.008, yt + H * off, H * 0.016, H * 0.06); g.strokeRect(ax - H * 0.008, yt + H * off, H * 0.016, H * 0.06); }); // panel antennas
    g.beginPath(); g.ellipse(x, yb, bw * 1.3, bw * 0.22, 0, 0, Math.PI * 2); g.stroke(); // footing
    modelLabel(g, MODELS.tower.label, x, yb + bw * 0.3, H * 0.045);
    g.restore();
  }
  /** v2.19: a proposed ODF, rack-mount panel seen from the front, filling the rect (x, y, w, h): rack ears with their screws,
      a label strip and four rows of SC adapters (blue, two blocks of 12 per row). */
  function drawOdfPanel(g, x, y, w, h, lw) {
    g.save(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    const ear = Math.min(w * 0.05, h * 0.35), px = x + ear, pw = w - ear * 2;
    g.fillStyle = 'rgba(205,205,205,0.92)'; [x, x + w - ear].forEach((ex) => { // rack ears, two screws each
      g.fillRect(ex, y, ear, h); g.strokeRect(ex, y, ear, h);
      g.fillStyle = 'rgba(60,60,60,0.9)'; [0.22, 0.78].forEach((t) => { g.beginPath(); g.arc(ex + ear / 2, y + h * t, Math.max(1.5, ear * 0.2), 0, Math.PI * 2); g.fill(); }); g.fillStyle = 'rgba(205,205,205,0.92)';
    });
    const sh = g.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(235,235,235,0.95)'); sh.addColorStop(1, 'rgba(185,185,185,0.92)');
    g.fillStyle = sh; g.fillRect(px, y, pw, h); g.strokeRect(px, y, pw, h); // the panel
    const strip = Math.max(h * 0.14, Math.min(h * 0.3, 16)); g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(px + pw * 0.02, y + h * 0.04, pw * 0.96, strip); // label strip
    const rows = 4, per = 12, gap = pw * 0.04, top = y + h * 0.04 + strip + h * 0.05, rh = (y + h * 0.95 - top) / rows, bw = (pw * 0.92 - gap) / 2;
    for (let r = 0; r < rows; r++) for (let b = 0; b < 2; b++) {
      const bx = px + pw * 0.04 + b * (bw + gap), cw = bw / per, ay = top + r * rh + rh * 0.14, ah = rh * 0.72, aw = cw * 0.72;
      for (let i = 0; i < per; i++) { // an SC adapter: blue body, dark port
        const ax = bx + i * cw + (cw - aw) / 2;
        g.fillStyle = '#1c6dd0'; g.fillRect(ax, ay, aw, ah);
        g.fillStyle = 'rgba(20,30,50,0.9)'; g.fillRect(ax + aw * 0.28, ay + ah * 0.25, aw * 0.44, ah * 0.5);
      }
    }
    g.strokeRect(x, y, w, h);
    // v2.41: its label in the panel's label strip (PROPOSED / EXISTING ODF and the ODF size of the record), not under it: panels stack
    // in a rack one under another
    { const size = ed && ed.boq && ed.boq.odf ? ` ${ed.boq.odf}` : '', t = lblFor(MODELS.odfp.label) + size, sx = px + pw * 0.02, sw = pw * 0.96;
      let fs = strip * 0.82; g.font = `800 ${fs}px sans-serif`; const tw = g.measureText(t).width; if (tw > sw * 0.94) { fs *= (sw * 0.94) / tw; g.font = `800 ${fs}px sans-serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = MC; g.fillText(t, sx + sw / 2, y + h * 0.04 + strip / 2 + fs * 0.04); }
    g.restore();
  }
  /** v2.19: a proposed data rack (19-inch cabinet, front view) standing on the floor at (x, yb), its top at yt: frame, top and
      plinth and the mounting rails with their holes. v2.27: empty — the user adds the ODF panel (Proposed ODF) where it goes. */
  function rackInner(m) { // the space between the rails (image pixels) and one rack unit (42U)
    const H = Math.max(20, m.yb - m.yt), W = H * 0.32, l = m.x - W / 2, ri = W * 0.08, rw = W * 0.06, y0 = m.yt + H * 0.04, y1 = m.yb - H * 0.05;
    return { l, r: l + W, t: m.yt, b: m.yb, ux: l + ri + rw, uw: W - 2 * (ri + rw), y0, U: (y1 - y0) / 42 };
  }
  function drawRackModel(g, x, yb, yt, lw) {
    const H = Math.max(20, yb - yt), W = H * 0.32, top = H * 0.04, base = H * 0.05, l = x - W / 2;
    g.save(); g.lineJoin = 'round'; g.lineWidth = lw; g.strokeStyle = MC;
    g.fillStyle = 'rgba(45,45,50,0.82)'; g.fillRect(l, yt, W, H); g.strokeRect(l, yt, W, H); // the cabinet
    g.fillStyle = 'rgba(80,80,88,0.9)'; g.fillRect(l, yt, W, top); g.strokeRect(l, yt, W, top); g.fillRect(l, yb - base, W, base); g.strokeRect(l, yb - base, W, base); // top, plinth
    const ri = W * 0.08, rw = W * 0.06, y0 = yt + top, y1 = yb - base;
    g.fillStyle = 'rgba(170,170,175,0.9)'; [l + ri, l + W - ri - rw].forEach((rx) => { // rails, holes every U
      g.fillRect(rx, y0, rw, y1 - y0);
      g.fillStyle = 'rgba(30,30,30,0.9)'; for (let yy = y0 + H * 0.012; yy < y1; yy += H * 0.022) g.fillRect(rx + rw * 0.3, yy, rw * 0.4, H * 0.006);
      g.fillStyle = 'rgba(170,170,175,0.9)';
    });
    g.strokeRect(l, yt, W, H);
    modelLabel(g, MODELS.rack.label, x, yb + H * 0.02, H * 0.05);
    g.restore();
  }
  /** v2.27: an ODF panel dropped in a data rack model fits between its rails, on whole rack units. */
  function snapToRack(m) {
    if (!boxer || !m || m.k !== 'odfp') return m;
    const cx = m.x + m.w / 2, cy = m.y + m.h / 2;
    const R = boxer.marks.filter((r) => r.k === 'rack').map(rackInner).reverse().find((q) => cx > q.l && cx < q.r && cy > q.t && cy < q.b);
    if (!R) return m;
    const n = Math.max(1, Math.min(42, Math.round(m.h / R.U))), u = Math.max(0, Math.min(42 - n, Math.round((m.y - R.y0) / R.U)));
    return { ...m, x: R.ux, w: R.uw, y: R.y0 + u * R.U, h: n * R.U };
  }
  /** v2.27: an FOC route drawn by hand: a red line with a white edge, its two ends, and PROPOSED FOC at its middle. */
  function drawFocRoute(g, pts, lw) {
    if (!pts || pts.length < 2) return;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    const path = () => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); };
    path(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = lw * 2.4; g.stroke();
    path(); g.strokeStyle = MC; g.lineWidth = lw * 1.1; g.stroke();
    [pts[0], pts[pts.length - 1]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, lw * 1.3, 0, Math.PI * 2); g.fillStyle = MC; g.fill(); g.lineWidth = Math.max(1, lw * 0.5); g.strokeStyle = '#ffffff'; g.stroke(); });
    const L = []; let tot = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
    let half = tot / 2, i = 0; while (i < L.length - 1 && half > L[i]) { half -= L[i]; i++; }
    const t = L[i] ? half / L[i] : 0, mx = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, my = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
    modelLabel(g, 'PROPOSED FOC', mx, my + lw * 1.6, lw * 3.2);
    g.restore();
  }
  /** v2.27: a comment written on the photo: dark text in a white box with a red edge, its top-left corner at (x, y), kept inside
      the photo. Its size in photo pixels is kept on the mark (to select it). */
  function drawTextNote(g, m, k, lw, full) {
    const fs = Math.max(11, full * k * 0.028 * (m.s || 1)), pad = fs * 0.45, maxW = full * k * 0.5, lh = fs * 1.22;
    g.save(); g.font = `600 ${fs}px sans-serif`; g.textBaseline = 'top'; g.textAlign = 'left';
    const lines = [];
    String(m.t || '').split(/\n/).forEach((para) => { let line = ''; para.split(/\s+/).filter(Boolean).forEach((w) => { const tt = line ? `${line} ${w}` : w; if (line && g.measureText(tt).width > maxW) { lines.push(line); line = w; } else line = tt; }); lines.push(line); });
    const bw = Math.max(...lines.map((l) => g.measureText(l).width)) + pad * 2, bh = lines.length * lh - (lh - fs) + pad * 2;
    const x = Math.max(0, Math.min(m.x * k, g.canvas.width - bw)), y = Math.max(0, Math.min(m.y * k, g.canvas.height - bh)), r = fs * 0.3;
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + bw - r, y); g.quadraticCurveTo(x + bw, y, x + bw, y + r); g.lineTo(x + bw, y + bh - r); g.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh);
    g.lineTo(x + r, y + bh); g.quadraticCurveTo(x, y + bh, x, y + bh - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    g.fillStyle = 'rgba(255,255,255,0.93)'; g.fill(); g.strokeStyle = MC; g.lineWidth = Math.max(1.5, lw * 0.6); g.stroke();
    g.fillStyle = '#1b1b1b'; lines.forEach((l, i) => g.fillText(l, x + pad, y + pad + i * lh));
    g.restore();
    m._x = x / k; m._y = y / k; m._bw = bw / k; m._bh = bh / k;
  }
  const DRAW_MODEL = { pole: (g, ...a) => drawPoleModel(g, ...a), odc: drawOdcModel, rack: drawRackModel, hh: drawHhModel, tower: drawTowerModel };
  function drawMarks(g, marks, k, lw, full) {
    marks.forEach((m) => {
      MC = MCOL[m.c] || MCOL.red; MX = m.c === 'navy'; // v2.28: the mark's colour; navy = existing
      if (m.k === 'foc') drawFocRoute(g, (m.pts || []).map(([x, y]) => [x * k, y * k]), lw);
      else if (m.k === 'text') drawTextNote(g, m, k, lw, full || g.canvas.width / k);
      else if (isStand(m)) DRAW_MODEL[m.k](g, m.x * k, m.yb * k, m.yt * k, lw);
      else if (m.k === 'odfp') drawOdfPanel(g, m.x * k, m.y * k, m.w * k, m.h * k, lw);
      else { g.strokeStyle = MC; g.lineWidth = lw; g.lineJoin = 'round'; g.strokeRect(m.x * k, m.y * k, m.w * k, m.h * k); }
    });
  }
  /** Handles of a mark, in image pixels: box corners, or the pole's top and foot. */
  const handlesOf = (m) => (DRAWN.has(m.k) ? [] : isStand(m) ? [['top', m.x, m.yt], ['bottom', m.x, m.yb]] : [['nw', m.x, m.y], ['ne', m.x + m.w, m.y], ['sw', m.x, m.y + m.h], ['se', m.x + m.w, m.y + m.h]]);
  /** A mark's outline in photo pixels: [x, y, w, h]. */
  function bboxOf(m) {
    if (m.k === 'foc') { const xs = m.pts.map((p) => p[0]), ys = m.pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; }
    if (m.k === 'text') return [m._x != null ? m._x : m.x, m._y != null ? m._y : m.y, m._bw || 0, m._bh || 0];
    if (isStand(m)) { const wb = (m.yb - m.yt) * MODELS[m.k].half; return [m.x - wb, m.yt, wb * 2, m.yb - m.yt]; }
    return [m.x, m.y, m.w, m.h];
  }
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  function drawBoxer() {
    const b = boxer, cv = $('boxCanvas'); if (!b) return;
    const g = cv.getContext('2d'), k = cv.width / b.w, dpr = window.devicePixelRatio || 1;
    g.drawImage(b.im, 0, 0, cv.width, cv.height);
    drawMarks(g, b.marks.concat(b.drag ? [b.drag] : []), k, Math.max(2, boxLine(b.w, b.h) * k), Math.max(b.w, b.h));
    const m = b.marks[b.sel];
    if (m) { // the selected mark: dashed outline and handles
      g.save(); g.setLineDash([6 * dpr, 4 * dpr]); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5 * dpr;
      const bb = bboxOf(m), pad = DRAWN.has(m.k) ? 6 * dpr : 0; g.strokeRect(bb[0] * k - pad, bb[1] * k - pad, bb[2] * k + pad * 2, bb[3] * k + pad * 2);
      g.setLineDash([]); const r = 7 * dpr;
      handlesOf(m).forEach(([, x, y]) => { g.fillStyle = '#ffffff'; g.strokeStyle = '#e03131'; g.lineWidth = 2 * dpr; g.beginPath(); g.rect(x * k - r, y * k - r, 2 * r, 2 * r); g.fill(); g.stroke(); });
      g.restore();
    }
    $('boxUndo').disabled = !b.marks.length; $('boxClear').disabled = !b.marks.length; $('boxDel').disabled = !m; renderSwatches();
    $('boxDone').textContent = b.marks.length ? `Done (${b.marks.length})` : 'Done';
  }
  const boxPt = (e) => { const r = $('boxCanvas').getBoundingClientRect(); return [Math.max(0, Math.min(boxer.w, (e.clientX - r.left) / boxer.sc)), Math.max(0, Math.min(boxer.h, (e.clientY - r.top) / boxer.sc))]; };
  /** The mark under the finger (the selected one first): a handle to resize it, else its body to move it. */
  function hitMark(pt) {
    const tol = 24 / boxer.sc, order = boxer.marks.map((_, i) => i).reverse();
    if (boxer.sel >= 0) { order.splice(order.indexOf(boxer.sel), 1); order.unshift(boxer.sel); }
    const can = (m) => (boxer.mode === 'foc' ? m.k === 'foc' : boxer.mode === 'text' ? m.k === 'text' : boxer.mode === 'odfp' ? m.k !== 'rack' : true); // v2.27: a route, a text or an ODF panel in a rack starts on top of other marks
    for (const i of order) {
      const m = boxer.marks[i];
      if (!can(m)) continue;
      if (m.k === 'foc') { if (m.pts.some((p, j) => j && segDist(pt, m.pts[j - 1], p) < tol)) return { i, op: 'move' }; continue; }
      if (m.k === 'text') { const bb = bboxOf(m); if (pt[0] > bb[0] - tol / 2 && pt[0] < bb[0] + bb[2] + tol / 2 && pt[1] > bb[1] - tol / 2 && pt[1] < bb[1] + bb[3] + tol / 2) return { i, op: 'move' }; continue; }
      for (const [op, x, y] of handlesOf(m)) if (Math.hypot(pt[0] - x, pt[1] - y) < tol) return { i, op };
      if (isStand(m)) { const half = Math.max(tol, (m.yb - m.yt) * MODELS[m.k].half); if (Math.abs(pt[0] - m.x) < half && pt[1] > m.yt - tol && pt[1] < m.yb + tol) return { i, op: 'move' }; }
      else if (pt[0] > m.x - tol && pt[0] < m.x + m.w + tol && pt[1] > m.y - tol && pt[1] < m.y + m.h + tol) return { i, op: 'move' };
    }
    return null;
  }
  function boxDrag(p) {
    if (boxer.mode === 'text') return; // a tap places the text
    if (boxer.mode === 'foc') { const d = boxer.drag && boxer.drag.k === 'foc' ? boxer.drag : (boxer.drag = withC({ c: boxer.color }, { k: 'foc', pts: [boxer.start] })), last = d.pts[d.pts.length - 1]; if (Math.hypot(p[0] - last[0], p[1] - last[1]) * boxer.sc >= 4) d.pts.push(p); return; }
    const [x0, y0] = boxer.start, [x1, y1] = p;
    boxer.drag = withC({ c: boxer.color }, isStand({ k: boxer.mode }) ? { k: boxer.mode, x: x0, yb: Math.max(y0, y1), yt: Math.min(y0, y1) } : { k: MODELS[boxer.mode] ? boxer.mode : 'box', x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) });
  }
  /** Move or resize the selected mark, kept inside the photo. */
  function boxEdit(p) {
    const o = boxer.op, m0 = o.orig, dx = p[0] - o.start[0], dy = p[1] - o.start[1], W = boxer.w, H = boxer.h, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    let m;
    o.moved = Math.max(o.moved || 0, Math.hypot(dx, dy) * boxer.sc);
    if (m0.k === 'foc') { const [bx, by, bw, bh] = bboxOf(m0), sx = cl(dx, -bx, W - bx - bw), sy = cl(dy, -by, H - by - bh); m = { ...m0, pts: m0.pts.map(([x, y]) => [x + sx, y + sy]), ...(m0.raw ? { raw: m0.raw.map(([x, y]) => [x + sx, y + sy]) } : {}) }; }
    else if (m0.k === 'text') { const [bx, by, bw, bh] = bboxOf(m0); m = { ...m0, x: cl(bx + dx, 0, Math.max(0, W - bw)), y: cl(by + dy, 0, Math.max(0, H - bh)) }; }
    else if (isStand(m0)) {
      if (o.op === 'move') { const sx = cl(dx, -m0.x, W - m0.x), sy = cl(dy, -m0.yt, H - m0.yb); m = { ...m0, x: m0.x + sx, yt: m0.yt + sy, yb: m0.yb + sy }; (o.kids || []).forEach((c) => { boxer.marks[c.i] = { ...c.orig, x: c.orig.x + sx, y: c.orig.y + sy }; }); }
      else if (o.op === 'top') m = { ...m0, yt: cl(m0.yt + dy, 0, m0.yb - 20) };
      else m = { ...m0, x: cl(m0.x + dx, 0, W), yb: cl(m0.yb + dy, m0.yt + 20, H) };
    } else if (o.op === 'move') m = { ...m0, x: cl(m0.x + dx, 0, W - m0.w), y: cl(m0.y + dy, 0, H - m0.h) };
    else {
      let x1 = m0.x, y1 = m0.y, x2 = m0.x + m0.w, y2 = m0.y + m0.h;
      if (o.op.includes('w')) x1 = cl(m0.x + dx, 0, x2 - 8); else x2 = cl(x2 + dx, x1 + 8, W);
      if (o.op.includes('n')) y1 = cl(m0.y + dy, 0, y2 - 8); else y2 = cl(y2 + dy, y1 + 8, H);
      m = withC(m0, { k: m0.k, x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
    }
    boxer.marks[o.i] = m;
  }
  $('boxCanvas').addEventListener('pointerdown', (e) => {
    if (!boxer) return; e.preventDefault(); $('boxCanvas').setPointerCapture(e.pointerId);
    const pt = boxPt(e), hit = hitMark(pt);
    if (hit) {
      const m0 = boxer.marks[hit.i], R = m0.k === 'rack' ? rackInner(m0) : null;
      const kids = R && hit.op === 'move' ? boxer.marks.map((c, i) => ({ c, i })).filter(({ c }) => c.k === 'odfp' && c.x + c.w / 2 > R.l && c.x + c.w / 2 < R.r && c.y + c.h / 2 > R.t && c.y + c.h / 2 < R.b).map(({ c, i }) => ({ i, orig: { ...c } })) : [];
      boxer.op = { ...hit, start: pt, orig: { ...m0 }, wasSel: boxer.sel === hit.i, kids }; boxer.sel = hit.i; drawBoxer(); return;
    }
    boxer.sel = -1; boxer.start = pt; boxer.drag = null; boxDrag(pt); drawBoxer();
  });
  $('boxCanvas').addEventListener('pointermove', (e) => {
    if (!boxer) return;
    if (boxer.op) { boxEdit(boxPt(e)); drawBoxer(); return; }
    if (!boxer.start) return; boxDrag(boxPt(e)); drawBoxer();
  });
  const boxEnd = () => {
    if (!boxer) return;
    if (boxer.op) {
      const o = boxer.op, m = boxer.marks[o.i]; boxer.op = null;
      if (m && m.k === 'text' && o.wasSel && (o.moved || 0) < 6) { editBoxText(o.i); return; } // a selected text tapped again: change it
      if (m && m.k === 'odfp') boxer.marks[o.i] = snapToRack(m);
      if (m && m.k === 'rack') (o.kids || []).forEach((c) => { boxer.marks[c.i] = snapToRack(boxer.marks[c.i]); });
      drawBoxer(); return;
    }
    if (!boxer.start) return;
    const d = boxer.drag, sc = boxer.sc, at = boxer.start; boxer.start = null; boxer.drag = null;
    if (boxer.mode === 'text') { drawBoxer(); addBoxText(at); return; }
    if (d && d.k === 'foc') {
      const len = d.pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - d.pts[i - 1][0], p[1] - d.pts[i - 1][1]) : 0), 0);
      if (len * sc > 30) { const raw = simplifyPts(d.pts, 1.5 / sc).slice(0, 400), st = straightOn(); boxer.marks.push(withC(d, { k: 'foc', pts: st ? straightenPts(raw, sc) : raw, ...(st ? { raw } : {}) })); boxer.sel = boxer.marks.length - 1; } // v2.42.19: straightened
    } else if (d && (isStand(d) ? (d.yb - d.yt) * sc > (d.k === 'hh' ? 12 : 30) : d.w * sc > 12 && d.h * sc > 12)) { boxer.marks.push(snapToRack(d)); boxer.sel = boxer.marks.length - 1; } // a tap is not a mark
    drawBoxer();
  };
  /** v2.42.19: Straighten (the FOC route on the photo), on unless the user switched it off. */
  const straightOn = () => S.focStraight !== false;
  /** v2.42.19: a hand-drawn route as straight segments: the corners where it turns are kept, the wobble between them goes (a point stays
      when the line strays more than 6 % of its length from the straight line, at least 12 and at most 60 screen pixels); then joints of
      less than 12° are taken out. */
  function straightenPts(pts, sc) {
    if (pts.length < 3) return pts.slice();
    const len = pts.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0), tol = Math.min(60 / sc, Math.max(12 / sc, len * 0.06));
    const s = simplifyPts(pts, tol);
    for (let i = 1; i < s.length - 1;) {
      const a = s[i - 1], b = s[i], c = s[i + 1], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let d = Math.abs(u - v) * 180 / Math.PI; if (d > 180) d = 360 - d;
      if (d < 12) s.splice(i, 1); else i++;
    }
    return s;
  }
  function renderStraight() { const b = $('boxStraight'); if (!b || !boxer) return; b.hidden = boxer.mode !== 'foc'; b.setAttribute('aria-pressed', String(straightOn())); b.textContent = `Straighten: ${straightOn() ? 'on' : 'off'}`; }
  $('boxStraight').addEventListener('click', () => {
    if (!boxer) return; S.focStraight = !straightOn(); persist(); renderStraight();
    const m = boxer.marks[boxer.sel]; // the route selected: straightened now, or back as it was drawn
    if (m && m.k === 'foc') { if (straightOn()) { const raw = m.raw || m.pts; boxer.marks[boxer.sel] = { ...m, raw, pts: straightenPts(raw, boxer.sc) }; } else if (m.raw) { const { raw, ...rest } = m; boxer.marks[boxer.sel] = { ...rest, pts: raw }; } drawBoxer(); }
    toast(straightOn() ? 'Straighten on: a route you draw becomes straight segments (its corners kept)' : 'Straighten off: routes stay as drawn', 2800);
  });
  /** Fewer points on a hand-drawn line (Ramer–Douglas–Peucker), the shape kept within tol photo pixels. */
  function simplifyPts(pts, tol) {
    if (pts.length < 3) return pts;
    const keep = new Array(pts.length).fill(false); keep[0] = keep[pts.length - 1] = true;
    const st = [[0, pts.length - 1]];
    while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; for (let i = a + 1; i < b; i++) { const d = segDist(pts[i], pts[a], pts[b]); if (d > md) { md = d; mi = i; } } if (md > tol) { keep[mi] = true; st.push([a, mi], [mi, b]); } }
    return pts.filter((_, i) => keep[i]).map(([x, y]) => [+x.toFixed(1), +y.toFixed(1)]);
  }
  /** v2.27: a comment on the photo, placed where the photo was tapped. */
  async function addBoxText(at) {
    const t = await promptText('Text on the photo', 'Your comment, written on the photo where you tapped (e.g. “Splice here”, “Cross the road at 6 m”).', 'Comment', '');
    const v = String(t || '').trim().slice(0, 200); if (!v || !boxer) return;
    boxer.marks.push(withC({ c: boxer.color }, { k: 'text', x: at[0], y: at[1], t: v, s: 1 })); boxer.sel = boxer.marks.length - 1; drawBoxer();
  }
  async function editBoxText(i) {
    const m = boxer && boxer.marks[i]; if (!m) return;
    const t = await promptText('Change the text', 'Leave it empty to remove the comment.', 'Comment', m.t || '');
    if (t == null || !boxer) { drawBoxer(); return; }
    const v = String(t).trim().slice(0, 200);
    if (!v) { boxer.marks.splice(i, 1); boxer.sel = -1; } else boxer.marks[i] = { ...m, t: v };
    drawBoxer();
  }
  $('boxCanvas').addEventListener('pointerup', boxEnd); $('boxCanvas').addEventListener('pointercancel', boxEnd);
  $('boxDel').addEventListener('click', () => { if (boxer && boxer.sel >= 0) { boxer.marks.splice(boxer.sel, 1); boxer.sel = -1; drawBoxer(); } });
  $('boxUndo').addEventListener('click', () => { if (boxer) { boxer.marks.pop(); boxer.sel = -1; drawBoxer(); } });
  $('boxClear').addEventListener('click', () => { if (boxer) { boxer.marks = []; boxer.sel = -1; drawBoxer(); } });
  window.addEventListener('resize', () => { if (boxer && !$('boxer').hidden) { sizeBoxer(); drawBoxer(); } });
  $('boxDone').addEventListener('click', () => guard(async () => {
    const b = boxer; if (!b || !ed) return;
    const X = b.pid ? (ed.photos || []).find((y) => y.pid === b.pid) : null; if (b.pid && !X) { await closeSheet(); return; } // ((beta 7.16, Photo marks) another photo's)
    const before = JSON.stringify((X ? X.marks : ed.marks) || []);
    const marks = b.marks.map((m) => withC(m, m.k === 'foc' ? { k: 'foc', pts: m.pts.map(([x, y]) => [+(x / b.w).toFixed(4), +(y / b.h).toFixed(4)]) }
      : m.k === 'text' ? { k: 'text', x: +((m._x != null ? m._x : m.x) / b.w).toFixed(5), y: +((m._y != null ? m._y : m.y) / b.h).toFixed(5), t: m.t, ...(m.s && m.s !== 1 ? { s: m.s } : {}) }
        : isStand(m) ? { k: m.k, x: +(m.x / b.w).toFixed(5), yb: +(m.yb / b.h).toFixed(5), yt: +(m.yt / b.h).toFixed(5) } : { k: m.k, x: +(m.x / b.w).toFixed(5), y: +(m.y / b.h).toFixed(5), w: +(m.w / b.w).toFixed(5), h: +(m.h / b.h).toFixed(5) }));
    if (JSON.stringify(marks) === before) { await closeSheet(); return; }
    busy('Marking the photo…');
    let blob = b.base;
    if (marks.length) {
      const cv = document.createElement('canvas'); cv.width = b.w; cv.height = b.h;
      const g = cv.getContext('2d'); g.drawImage(b.im, 0, 0, b.w, b.h);
      drawMarks(g, b.marks, 1, boxLine(b.w, b.h), Math.max(b.w, b.h));
      blob = await toBlob(cv, 0.92);
    }
    if (X) { // ((beta 7.16, Photo marks) another photo of the record: as the main one, its unmarked photo kept with it (stored at Save), the marked one in its place
      const k = ed.phMk[X.pid] || (ed.phMk[X.pid] = { base: null, baseNew: false, dropOrig: false }), kept = !!(X.origPid && !k.dropOrig);
      if (marks.length && !k.base) { k.base = b.base; k.baseNew = !kept; }
      if (!marks.length && kept) k.dropOrig = true; else if (marks.length && k.dropOrig && X.origPid && !k.baseNew) k.dropOrig = false; // (marks again in the same edit: its unmarked copy, still stored, kept after all)
      if (marks.length) X.marks = marks; else delete X.marks;
      if (!ed.pending[X.pid] && phShared(X.pid, ed.id)) { // ((beta 7.66, B8.2) copy on write: a photo another record shows too (an As-Built's from its As-Plan) stays as it was; the marked one is a new photo
        const old = X.pid, npid = uid(); X.pid = npid; ed.phMk[npid] = k; delete ed.phMk[old];
        if (marks.length && !kept && k.baseNew) { X.origPid = old; k.baseNew = false; k.dropOrig = false; } // (its first marks: the photo it was is its unmarked one, not copied)
        else ed.removed.push(old); // (let go at Save when nothing else shows it)
      }
      ed.pending[X.pid] = blob; prepImages(blob);
      LOG.info('photo.marks', { n: marks.length, photo: (ed.photos || []).indexOf(X) + 2, models: marks.filter((m) => (isModel(m) && m.k !== 'pole') || DRAWN.has(m.k)).map((m) => m.k) });
      busy(false); await closeSheet(); renderSvPhotos(); renderBoxInfo(); scheduleDraft();
      const at = (ed.photos || []).indexOf(X) + 2;
      toast(marks.length ? `${marks.length} mark${marks.length === 1 ? '' : 's'} on photo ${at}${ed.mode === 'edit' ? ' — tap Save to keep it' : ''}` : `Marks removed from photo ${at}${ed.mode === 'edit' ? ' — tap Save to keep it' : ''}`, 3000);
      return;
    }
    if (ed.mode === 'edit' && !ed.newBlob) ed.keepQ = true; // the stored photo, only marked: its camera check stays
    const stored = !!(ed.origPid && !ed.dropOrig);
    if (marks.length && !ed.base) { ed.base = b.base; ed.baseNew = !stored; } // the unmarked photo is kept with the record
    if (marks.length && ed.baseNew && !ed.newBlob && !stored && S.phLinks && S.phLinks[ed.id]) { ed.origPid = S.phLinks[ed.id]; ed.baseNew = false; ed.dropOrig = false; } // ((beta 7.66, B8) its photo a link (an As-Built's, from its As-Plan): the photo linked to is its unmarked one, not copied
    if (!marks.length && stored) ed.dropOrig = true; else if (marks.length && ed.dropOrig && ed.origPid && !ed.baseNew) ed.dropOrig = false; // ((beta 7.16, Photo marks) marks taken off, then drawn again in the same edit: the unmarked photo, still stored, kept (it was let go at Save))
    ed.marks = marks; ed.newBlob = blob; prepImages(blob); showEdPhoto(blob);
    const poles = marks.filter((m) => m.k === 'pole').length;
    LOG.info('photo.marks', { n: marks.length, poles, models: marks.filter((m) => (isModel(m) && m.k !== 'pole') || DRAWN.has(m.k)).map((m) => m.k) });
    busy(false); await closeSheet(); renderBoxInfo();
    toast(marks.length ? `${marks.length} mark${marks.length === 1 ? '' : 's'} on the photo${ed.mode === 'edit' ? ' — tap Save to keep it' : ''}` : `Marks removed${ed.mode === 'edit' ? ' — tap Save to keep it' : ''}`, 3000);
  }, 'Marks not added'));

  /* ---------- acceptance form ---------- */
  let edUrls = [], defDraft = null;
  function revokeEdUrls() { edUrls.forEach((u) => URL.revokeObjectURL(u)); edUrls = []; }
  async function thumbUrl(pid) {
    let b = ed && ed.pending[pid];
    if (!b) { const ph = await dbGet('photos', pid).catch(() => null); b = ph && (ph.thumb || ph.clean); }
    if (!b) return '';
    const u = URL.createObjectURL(b); edUrls.push(u); return u;
  }
  function renderElemChips() {
    const box = $('elemSel'); box.innerHTML = ''; box.disabled = !ed.acc && !!JN[ed.element]; // (beta 6.9: a pull-off or cross-over stays one)
    for (const el of ed.acc ? ELEMENTS : JN[ed.element] ? [ed.element] : SV_ELEMENTS.filter((x) => (x !== 'NAP' && x !== 'Closure') || x === ed.element)) box.add(new Option(el === 'Site' ? 'Site (new / existing)' : el === 'Closure' ? 'Closure (POI on a pole)' : el === 'Handhole' ? 'Handhole' : el, el, false, el === ed.element));
  }
  $('elemSel').addEventListener('change', (e) => {
    if (!ed) return;
    const el = e.target.value, prev = ed.element || 'Pole'; ed.element = el;
    if (!ed.acc && UG_BOXES.has(prev) !== UG_BOXES.has(el)) ed.closure = false; // v2.42.17: a pole's closure is not a handhole's
    if (!ed.acc) ed.status = svDefaultStatus(el); // each element starts from its own usual status
    const id = $('poleId').value.trim().toUpperCase();
    const kindOf = (v) => (/^FDU_/.test(v) ? 'ODF' : poleIdRe().test(v) || poleIdXRe().test(v) || polePartRe().test(v) || /^PP-/.test(v) ? 'Pole' : Object.keys(SV_PREFIX).find((k) => v.startsWith(`${SV_PREFIX[k]}-`)) || null);
    // a new record: the suggested ID follows the element; so does an ID that belongs to another element (e.g. a pole ID read by the camera)
    if (ed.mode === 'new' && (!ed.idTouched || !id || (kindOf(id) && kindOf(id) !== el))) { $('poleId').value = suggestId(el, ed.type); ed.idTouched = false; }
    applyElement(); checkDup(); checkFormat(); applyPlan();
  });
  /** (beta 7.9, Add Pin) "New … on the map": the word for a pin placed by hand (a NAP pin by its kind: dummy NAP box, LCP). */
  function mapPinWord(el) {
    const nt = ((ed && ed.boq) || {}).napType || '';
    return ({ Pole: 'pole', Site: ed && ed.siteKind === 'OLT' ? 'OLT' : 'tower', ODC: 'ODC', ODF: 'ODF', NAP: /dummy/i.test(nt) ? 'dummy NAP box' : /lcp/i.test(nt) ? 'LCP' : 'NAP', Closure: 'closure', Handhole: 'handhole', Manhole: 'manhole', 'Service box': 'service box', 'Pull-off': 'pull-off', 'Cross-over': 'cross-over' })[el] || el;
  }
  function applyElement() {
    const el = ed.element;
    if (splHooks.pinRow) splHooks.pinRow(); // ((beta 7.69) and its splicing
    if (cefHooks.pinRow) cefHooks.pinRow(); // v2.44: a site pin of an As-Plan: its CEF plan
    if (cefHooks.odfRow) cefHooks.odfRow(); // (beta 7.61, D) an ODF record a site's CEF plan sets: its size, FDU ID and New / Existing read-only here
    if (!ed.acc) { // survey point
      const isNew = ed.mode !== 'edit', nm = el === 'Pole' ? 'pole' : el;
      $('editorTitle').textContent = ed.mapPin ? `New ${mapPinWord(el)} on the map` : `${isNew ? 'New' : 'Edit'} ${el === 'Site' ? (ed.siteKind === 'OLT' ? 'OLT site' : 'tower site') : JN[el] ? JN[el].name : nm}`; // v2.36 (beta 6.9: + pull-off, cross-over; (beta 7.9, Add Pin): every kind, and "pole", not "proposed pole")
      $('siteKindBox').hidden = el !== 'Site'; $('siteKindSel').value = ed.siteKind === 'OLT' ? 'OLT' : 'Tower'; // v2.37
      $('idLabel').textContent = el === 'Site' ? 'SITE NAME / ID' : `${el.toUpperCase()} ID`;
      const sts = svStatuses(el); if (!sts.includes(ed.status)) ed.status = svDefaultStatus(el);
      $('poleId').placeholder = { Pole: ed.status === 'Proposed' ? (ed.noPP ? 'Optional: a number is given at Save' : 'e.g. PP-0001') : 'e.g. CC-0001', ODF: 'e.g. FDU_100', Site: 'e.g. MIN2463 or the site name', ODC: 'e.g. ODC-01', NAP: 'e.g. NAP-0001', Closure: 'e.g. CL-0001', Handhole: 'e.g. HH-0001', Manhole: 'e.g. MH-0001', 'Service box': 'e.g. SB-0001', 'Pull-off': 'e.g. PO-0001', 'Cross-over': 'e.g. CO-0001' }[el];
      $('surveyTypeBox').hidden = el !== 'Pole'; $('nptBtn').hidden = el !== 'Pole' || ed.status === 'Proposed';
      const ppGlobe = el === 'Pole' && ed.status === 'Proposed'; // v2.27: a proposed pole is a Globe pole (GT)
      if (ppGlobe && ed.type !== globeType()) { ed.type = globeType(); renderTypeChips(ed.type); }
      $('typeSel').disabled = ppGlobe || ed.lock === 'closed'; $('surveyTypeBox').title = ppGlobe ? 'A proposed pole is a Globe pole (GT)' : '';
      $('svDetailsBox').hidden = el !== 'Pole'; renderDetails();
      if (ed.status && sts.length && !sts.includes(ed.status)) { const alt = { Proposed: 'New', New: 'Proposed' }[ed.status]; if (alt && sts.includes(alt)) ed.status = alt; } // v2.42.4: the project's purpose was changed
      const sb = $('svStatus'); sb.innerHTML = ''; sts.forEach((x) => sb.add(new Option(svStatusLabel(x), x, false, x === ed.status)));
      $('svStatusBox').hidden = !sts.length; sb.disabled = sts.length < 2 || !!ed.cefOdf; // ((beta 7.61, D) an ODF set in its site's CEF plan)
      renderSvClosure(); // v2.42.17: a closure in a handhole, manhole or service box
      // v2.41: what is on the pole: the NAP and the hybrid closure (the maintenance loop is in the sizes)
      $('poleAttach').hidden = el !== 'Pole'; $('atMloop').closest('.tchip').hidden = true; $('atNap').checked = !!ed.nap; $('atClosure').checked = !!ed.closure; noCloSync(); markToggles(); renderAttach();
      renderBoq();
      $('edHint').textContent = el === 'Pole' && ed.status === 'Proposed' ? 'Drag the map to place the pin where the new pole goes' : JN[el] ? `Drag the map to place the pin at the corner (on the cable: on its line)` : ed.mapPin && (el === 'NAP' || el === 'Closure') ? `Drag the map to place the pin at its pole: it stands on the nearest pole within 30 m` : ed.mapPin ? `Drag the map to place the pin where the ${mapPinWord(el)} ${ed.status === 'Existing' ? 'is' : 'goes'}` : `Drag the map to place the pin on the ${nm}`; // ((beta 7.9, Add Pin) a NAP or closure pin: on its pole)
      jnBoxRender(); // beta 6.9: a pull-off's or cross-over's poles
      renderBoxInfo(); renderEdSym(); // v2.37: the legend symbol beside the photo, and on the pin
      idPadSync(); edRefreshSoon(); // v2.42.17
      return;
    }
    $('idLabel').textContent = `${el.toUpperCase()} ID`; renderEdSym();
    $('poleId').placeholder = `Optional · ${el === 'Pole' ? 'e.g. CC-0001' : el === 'ODF' ? 'e.g. FDU_100' : `e.g. ${el}-01`}`;
    if (!ed.lock) $('typeSel').disabled = false; // v2.27: (a proposed survey pole locks it to Globe)
    $('svDetailsBox').hidden = el !== 'Pole'; renderDetails(); // pole details: optional here too (v2.19)
    $('surveyTypeBox').hidden = el !== 'Pole'; $('nptBtn').hidden = el !== 'Pole';
    $('poleAttach').hidden = el !== 'Pole'; $('odfBox').hidden = el !== 'ODF'; $('atMloop').closest('.tchip').hidden = false;
    $('atMloop').checked = ed.mloop; $('atNap').checked = ed.nap; $('atClosure').checked = ed.closure; noCloSync(); markToggles();
    renderAttach();
    $('odfSel').value = ed.odf || 'New';
    renderBoq();
    const cats = catsFor(el); // an open defect form follows the element
    if (defDraft && !$('defPanel').hidden && !cats.includes(defDraft.cat)) { defDraft.cat = cats[0]; defDraft.items = new Set(); renderDefPanel(); }
  }
  /* v2.37: the record's legend symbol beside its photo (as the plan draws it), and the model on the pin while placing a tower, an
     OLT or an ODC. Plain drawings of the legend's symbols (red: proposed / new, navy: existing). */
  const SYM_RED = '#e03131', SYM_NAVY = '#1c3f94', SYM_GREEN = '#2f9e44';
  function symSvg(kind, isNew, sz) {
    const c = isNew ? SYM_RED : SYM_NAVY, s = sz || 64, w = (b) => `<svg viewBox="0 0 64 64" width="${s}" height="${s}" aria-hidden="true">${b}</svg>`;
    const T = (x, y, t, fs, col) => `<text x="${x}" y="${y}" font-family="Arial,Helvetica,sans-serif" font-size="${fs}" font-weight="700" fill="${col}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
    switch (kind) {
      case 'tower': return w(`<g fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"><path d="M32 6 18 58M32 6 46 58M22 42h20M25 30h14M28 18h8M22 42 39 30M42 42 25 30M25 30 36 18M39 30 28 18"/><ellipse cx="44" cy="16" rx="3.5" ry="4.5"/></g>`);
      case 'olt': return w(`<path d="M32 6 54 19v26L32 58 10 45V19Z" fill="${isNew ? '#ffd43b' : 'none'}" stroke="${isNew ? '#e8590c' : c}" stroke-width="2.5"/><circle cx="32" cy="32" r="13" fill="none" stroke="${isNew ? '#17202a' : c}" stroke-width="2"/>${T(32, 33, 'N', 17, isNew ? '#17202a' : c)}`);
      case 'odc': return w(odcIsoSvg(c)); // v2.41: the ODC cabinet in an isometric view, as the plan's ODC block
      case 'lcp': case 'lcp8': case 'lcp16': return w(`<rect x="5" y="20" width="54" height="24" rx="12" fill="none" stroke="${SYM_GREEN}" stroke-width="2.4"/>${T(kind === 'lcp16' ? 27 : 30, 32, kind === 'lcp16' ? 'L16' : kind === 'lcp8' ? 'L8' : 'L4', kind === 'lcp16' ? 15 : 17, SYM_RED)}<path d="M${kind === 'lcp16' ? 44 : 42} 25v14" stroke="${SYM_GREEN}" stroke-width="2"/>`); // the LCP (template's model): L4, ((stage 39, item 148) L8 or L16, its splitter)
      case 'lcp2': case 'odc2': return w(`<rect x="5" y="20" width="54" height="24" rx="12" fill="none" stroke="${SYM_GREEN}" stroke-width="2.4"/><rect x="8" y="23" width="48" height="18" rx="9" fill="none" stroke="${SYM_GREEN}" stroke-width="1.5"/>${T(30, 32, 'L8', 17, SYM_RED)}<path d="M42 25v14" stroke="${SYM_GREEN}" stroke-width="2"/>`); // the double LCP (two 1:8)
      case 'odf': return w(`<circle cx="32" cy="34" r="17" fill="none" stroke="${c}" stroke-width="2.4"/><circle cx="32" cy="34" r="9" fill="none" stroke="${c}" stroke-width="1.6"/>${T(32, 35, 'H', 11, c)}`);
      case 'nap': case 'nap16': case 'dnap': case 'napc': case 'nap2': {
        const g = isNew ? SYM_GREEN : SYM_NAVY;
        if (kind === 'dnap') return w(`<rect x="7" y="21" width="50" height="22" rx="3" fill="none" stroke="${g}" stroke-width="2.4"/>${T(32, 32, 'DN', 16, g)}`);
        if (kind === 'nap16' || kind === 'nap2' || kind === 'napc') return w(`<path d="M6 32 30 22v20Z" fill="none" stroke="${kind === 'napc' ? '#e8590c' : g}" stroke-width="2.2" stroke-linejoin="round"/>${T(26, 32, 'N', 13, kind === 'napc' ? '#e8590c' : '#17202a')}${T(45, 32, '16', 16, kind === 'napc' ? '#e8590c' : g)}${kind === 'nap2' ? `<path d="M6 36 30 46" stroke="${g}" stroke-width="1.6"/>` : ''}`);
        return w(`<rect x="6" y="20" width="52" height="24" rx="12" fill="none" stroke="${g}" stroke-width="2.4"/><circle cx="28" cy="28" r="3.5" fill="none" stroke="${g}" stroke-width="1.6"/><circle cx="28" cy="36" r="3.5" fill="none" stroke="${g}" stroke-width="1.6"/><path d="M22 24v16" stroke="${g}" stroke-width="1.6"/>${T(42, 32, 'N', 17, '#17202a')}`);
      }
      case 'closure': return w(`<path d="M32 12 52 27 44 52H20L12 27Z" fill="${isNew ? SYM_RED : 'none'}" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`);
      case 'hh': case 'mh': case 'sb': return w(`<rect x="${kind === 'sb' ? 14 : 16}" y="${kind === 'sb' ? 22 : 16}" width="${kind === 'sb' ? 36 : 32}" height="${kind === 'sb' ? 20 : 32}" fill="none" stroke="${c}" stroke-width="2.4"/>${T(32, 32, kind.toUpperCase(), kind === 'sb' ? 13 : 15, '#17202a')}`);
      case 'pp': return w(`<circle cx="32" cy="32" r="13" fill="${SYM_RED}"/>`);
      case 'po': return w(`<path d="M4 32h56M32 32v26" stroke="${c}" stroke-width="2" stroke-dasharray="none"/><rect x="22" y="22" width="20" height="20" fill="#fff" stroke="${c}" stroke-width="3.2"/>`); // beta 6.9: a pull-off (a square on its messenger, pulled by a third)
      case 'co': return w(`<path d="M4 32h56M32 4v56" stroke="${c}" stroke-width="2"/><circle cx="32" cy="32" r="11" fill="#fff" stroke="${c}" stroke-width="3.2"/>`); // beta 6.9: a cross-over (a circle where two messengers cross)
      case 'tel': return w(`<circle cx="32" cy="32" r="16" fill="none" stroke="#17202a" stroke-width="2.4"/><path d="M21 21l22 22M43 21 21 43" stroke="#17202a" stroke-width="2.4"/>`);
      default: return w(`<path d="M18 18l28 28M46 18 18 46" stroke="#17202a" stroke-width="2.6" stroke-linecap="round"/>`); // an electric pole
    }
  }
  /** v2.41: the ODC cabinet of the photo marker in an isometric view (the plan's G-ESAA ODC block), for a 64 × 64 symbol. */
  function odcIsoSvg(c) {
    const c30 = Math.cos(Math.PI / 6), W = 0.55, Dp = 0.36, cap = 0.06, pl = 0.08, k = 37, ox = 32 + (Dp - W) * c30 * k / 2, oy = 59;
    const P = (x, y, z) => `${(ox + (x - y) * c30 * k).toFixed(1)},${(oy - ((x + y) * 0.5 + z) * k).toFixed(1)}`;
    const face = (pts) => `<polygon points="${pts.join(' ')}" fill="#fff" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`;
    const box = (x0, x1, y0, y1, z0, z1, top) => face([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)]) + face([P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)]) + (top ? face([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]) : '');
    const ln = (a, b2, sw) => `<polyline points="${a} ${b2}" fill="none" stroke="${c}" stroke-width="${sw || 1.4}"/>`;
    return box(-0.03, W + 0.03, -0.03, Dp + 0.03, 0, pl) + box(0, W, 0, Dp, pl, 1 - cap) + box(-0.025, W + 0.025, -0.025, Dp + 0.025, 1 - cap, 1, true)
      + ln(P(0, 0, 0.7), P(W, 0, 0.7)) + ln(P(W / 2, 0, pl), P(W / 2, 0, 0.7)) + ln(P(W / 2 - 0.05, 0, 0.42), P(W / 2 - 0.05, 0, 0.55), 2) + ln(P(W / 2 + 0.05, 0, 0.42), P(W / 2 + 0.05, 0, 0.55), 2);
  }
  const SYM_CAP = { po: 'pull-off (3 poles)', co: 'cross-over (4 poles)', tower: 'tower', olt: 'OLT', odc: 'ODC (cabinet)', odc2: 'double LCP', lcp: 'LCP 1:4 (on its pole)', lcp8: 'LCP 1:8 (on its pole)', lcp16: 'LCP 1:16 (on its pole)', lcp2: 'double LCP 2 × 1:8 (on its pole)', odf: 'ODF', nap: 'NAP', nap16: 'NAP 1:16', dnap: 'dummy NAP', napc: 'NAP changed to 1:16', nap2: 'double NAP', closure: 'closure', hh: 'handhole', mh: 'manhole', sb: 'service box', pp: 'proposed pole', tel: 'telco pole', pole: 'electric pole' };
  /** The symbol of a survey record: { kind, isNew }. */
  function symOfRec(el, status, kind, boq, type) {
    const isNew = status === 'Proposed' || status === 'New', b = boq || {};
    if (el === 'Site') return { kind: kind === 'OLT' ? 'olt' : 'tower', isNew };
    if (el === 'ODC') return { kind: 'odc', isNew }; // v2.41: the ODC cabinet
    if (el === 'ODF') return { kind: 'odf', isNew };
    if (el === 'NAP') return { kind: ({ 'NAP 1x16': 'nap16', 'Dummy NAP': 'dnap', 'NAP changed to 1:16': 'napc', 'Double NAP': 'nap2', 'LCP 1x4': 'lcp', 'LCP 1x8': 'lcp8', 'LCP 1x16': 'lcp16', 'Double LCP 2x1:8': 'lcp2' })[b.napType] || 'nap', isNew };
    if (el === 'Closure') return { kind: 'closure', isNew };
    if (el === 'Handhole') return { kind: 'hh', isNew }; if (el === 'Manhole') return { kind: 'mh', isNew }; if (el === 'Service box') return { kind: 'sb', isNew };
    if (JN[el]) return { kind: el === 'Pull-off' ? 'po' : 'co', isNew: true }; // beta 6.9
    if (isNew) return { kind: 'pp', isNew };
    const own = String(b.owner || '').trim(); return { kind: ['GT', 'BT'].includes(typePrefix(type)) || (own && !/electric|coop|power/i.test(own)) ? 'tel' : 'pole', isNew };
  }
  function renderEdSym() {
    const box = $('edSym'); if (!box) return;
    if (!ed || ed.acc) { box.hidden = true; $('crossSym').hidden = true; return; }
    const sy = symOfRec(ed.element || 'Pole', ed.status, ed.siteKind, ed.boq, ed.type);
    $('edSymImg').innerHTML = symSvg(sy.kind, sy.isNew); $('edSymCap').textContent = `${sy.isNew && !['pp'].includes(sy.kind) ? 'New ' : sy.kind === 'pp' ? '' : 'Existing '}${SYM_CAP[sy.kind]}`.replace(/^./, (x) => x.toUpperCase());
    box.hidden = false;
    const model = ['Site', 'ODC'].includes(ed.element); // the pin shows the model while it is placed
    $('crossSym').hidden = !model; if (model) $('crossSym').innerHTML = symSvg(sy.kind, sy.isNew, 30);
  }
  $('siteKindSel').addEventListener('change', (e) => { if (!ed) return; ed.siteKind = e.target.value === 'OLT' ? 'OLT' : 'Tower'; applyElement(); scheduleDraft(); });
  /* v2.37: the project's other points (and its route) faint on the record's map, as a guide for placing the pin: not tappable */
  let pinOthers = null, pinOwnLines = [], pinOthersBox = null; // beta 5.9: pinOthersBox: the part of the record's map its other pins are drawn for
  /** v2.42.19: the open pole's spans follow its pin while the map is dragged. */
  function movePinOwnLines() { if (!pinMap || !pinOwnLines.length) return; const c = pinMap.getCenter(); pinOwnLines.forEach(({ pl, tag, o }) => { pl.setLatLngs([[c.lat, c.lng], [o.lat, o.lon]]); if (tag) tag.setLatLng([(c.lat + o.lat) / 2, (c.lng + o.lon) / 2]); }); }
  function drawPinOthers() {
    if (!pinMap) return;
    if (!pinOthers) { pinMap.createPane('othPane'); pinMap.getPane('othPane').style.zIndex = 380; pinMap.getPane('othPane').style.pointerEvents = 'none'; pinOthers = L.layerGroup().addTo(pinMap); }
    pinOthers.clearLayers(); pinOwnLines = []; pinOthersBox = null;
    if (!ed || ed.acc || isAcc()) return;
    // beta 5.9: only the pins around the view (three times its size each way), drawn again when the map is moved past them: a project's
    // hundreds of labelled pins made the record slow to open after each photo
    const box = pinOthersBox = pinMap.getBounds().pad(1), inBox = (p) => box.contains([p.lat, p.lon]);
    const pts = projPoints().filter((p) => p.id !== ed.id), by = new Map(pts.map((p) => [p.id, p]));
    for (const [a, b] of links()) { const A = by.get(a), B = by.get(b); if (A && B && (inBox(A) || inBox(B))) L.polyline([[A.lat, A.lon], [B.lat, B.lon]], { pane: 'othPane', color: '#1c3f94', weight: 2.5, opacity: 0.5, dashArray: '6 5', interactive: false }).addTo(pinOthers); }
    // v2.42.19: the open pole's own spans, from its pin to the poles it is linked to (they follow the pin); stronger, ×N for more runs
    pinOwnLines = []; const c = pinMap.getCenter(), FS = fibers().filter((f) => f.path.includes(ed.id)).sort((a, b) => a.n - b.n);
    for (const l of links()) {
      const o = l[0] === ed.id ? by.get(l[1]) : l[1] === ed.id ? by.get(l[0]) : null; if (!o) continue;
      const fs = FS.filter((f) => f.path.some((x, i) => i && spanKey(f.path[i - 1], x) === spanKey(l[0], l[1]))), n = fs.length || 1 + (Array.isArray(l[3]) ? l[3].length : 0), cab = CAB[l[2]]; // v2.42.20: its fibers
      const pl = L.polyline([[c.lat, c.lng], [o.lat, o.lon]], { pane: 'othPane', color: fs.length ? fibColor(fs[0]) : cab ? cab.css : '#1c3f94', weight: 3.5 + (n > 1 ? 2 : 0), opacity: 0.85, interactive: false }).addTo(pinOthers);
      const tag = fs.length || n > 1 ? L.marker([(c.lat + o.lat) / 2, (c.lng + o.lon) / 2], { pane: 'othPane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html: `<span class="span-label">${fs.length ? fs.map((f) => `<b style="color:${fibColor(f)}">${fibTag(f)}</b>`).join(' ') : `×${n}`}</span>`, iconSize: null }) }).addTo(pinOthers) : null;
      pinOwnLines.push({ pl, tag, o });
    }
    for (const p of pts) {
      if (!inBox(p)) continue;
      const el = elemOf(p), nw = p.status === 'Proposed' || p.status === 'New', col = pinCol(p) || (el === 'Pole' ? (nw ? '#e03131' : '#495057') : SV_COLORS[el] || '#495057');
      L.circleMarker([p.lat, p.lon], { pane: 'othPane', radius: 5.5, color: '#fff', weight: 2, fillColor: col, fillOpacity: 0.85, interactive: false })
        .bindTooltip(C.xmlEsc(recName(p) || p.poleId || ''), { permanent: true, direction: 'right', offset: [6, 0], className: 'pole-label oth', interactive: false }).addTo(pinOthers);
    }
    xcPinDraw(pinOthers); // (stage 11, existing cable) the existing cables too: a pin placed on one goes on its line
  }
  function markToggles() { ['atMloop', 'atNap', 'atClosure', 'atNoClo'].forEach((id) => $(id).closest('.tchip').classList.toggle('on', $(id).checked)); }
  const noCloSync = () => { const b = (ed && ed.boq) || {}; $('atNoClo').checked = !!ed && !ed.closure && b.cloNo === 'Yes'; $('atNoClo').closest('.tchip').hidden = !ed || !!ed.acc || !boqOn(); }; // v2.42.26
  $('atNoClo').addEventListener('change', (e) => { if (!ed.boq) ed.boq = {}; if (e.target.checked) { ed.boq.cloNo = 'Yes'; ed.closure = false; $('atClosure').checked = false; } else delete ed.boq.cloNo; ed.boqTouched = true; markToggles(); renderAttach(); renderBoq(); edRefreshSoon(); });
  $('atMloop').addEventListener('change', (e) => { ed.mloop = e.target.checked; markToggles(); });
  $('atNap').addEventListener('change', (e) => { ed.nap = e.target.checked; markToggles(); renderAttach(); if (!ed.acc) renderBoq(); /* v2.42.17: a dummy NAP has its loop */ if (ed.nap && !$('napId').value.trim() && !isDummy()) $('napId').focus(); });
  $('atClosure').addEventListener('change', (e) => { ed.closure = e.target.checked; if (ed.closure && ed.boq) { delete ed.boq.cloNo; $('atNoClo').checked = false; if (edDnCan() && dnAt(ed.id)) edDnTick(); } else if (ed.boq) delete ed.boq.cloDn; markToggles(); renderAttach(); renderBoq(); if (ed.closure) $('closureId').focus(); });
  /** (beta 7.84) A closure ticked where only 12C cables pass: the splice goes in a Dummy NAP, a box of the pole as on ACCESS, with its ID. Ticked once more: a hybrid closure. A pole with two boxes: the closure, marked a Dummy NAP. */
  function edDnTick() {
    const b = ed.boq, has = b.napType === 'Dummy NAP' && ed.nap ? 1 : b.nap2Type === 'Dummy NAP' && ed.nap2 ? 2 : 0; if (has || ed.dnTold) return; if (ed.nap && ed.nap2) { b.cloDn = 1; if (!$('closureId').value.trim()) $('closureId').value = dummyNapId(); return; }
    ed.closure = false; $('atClosure').checked = false; ed.dnTold = true; ed.boqTouched = true; if (!ed.nap) { ed.nap = true; $('atNap').checked = true; b.napType = 'Dummy NAP'; b.napSz = '12C'; b.napSt = 'New'; $('napId').value = dummyNapId(); } else { ed.nap2 = true; b.nap2Type = 'Dummy NAP'; b.nap2Sz = '12C'; b.nap2St = 'New'; $('nap2Id').value = dummyNapId(true); }
    toast(`On a 12C cable the splice goes in a Dummy NAP: ${(ed.nap2 ? $('nap2Id') : $('napId')).value}. For a hybrid closure tick Closure once more.`, 6000);
  }
  /** (beta 7.83) An ODN plan's pole: its closure is in a Dummy NAP or a hybrid closure: chosen beside its size (cloBoxSel). */
  const edDnCan = () => !!ed && ed.mode !== 'new' && isOdn(ed.project || S.project);
  $('cloBoxSel').addEventListener('change', (e) => { if (!ed) return; ed.boq = ed.boq || {}; if (e.target.value) ed.boq.cloDn = 1; else delete ed.boq.cloDn; ed.boqTouched = true; renderAttach(); renderBoq(); edRefreshSoon(); });
  /* v2.41: the NAP and the hybrid closure are on the pole, like an arm (no NAP or closure element of their own any more): the NAP's
     kind (NAP, dummy NAP for the 12C light cable, LCP…), a dummy NAP's size, New or Existing; the closure's size (12C to 288C) and New or
     Existing; then their IDs. A NAP ID is typed (e.g. DVO_003_L913_N01); a dummy NAP's is offered: PLA ID_cable leg_number
     (MIN123_C01_D01). Kept in the record's sizes (napType, napSz, napSt, clo, cloSt): the BOQ, the KMZ and the plan use them. */
  const POLE_NAP_TYPES = BOQ_OPT.napType; // ((beta 7.72, ODN) no Double NAP, no Double LCP, an LCP always 1x4: a box that is one keeps it, boxOld)
  const isDummy = () => !!ed && (ed.boq || {}).napType === 'Dummy NAP';
  /** v2.42.17: the open pole's own loop, as it would be saved ('closure', 'dummy NAP', 'riser' or ''). */
  const edLoopRec = () => ({ id: ed.id, element: 'Pole', closure: !!ed.closure, nap: !!ed.nap, nap2: !!ed.nap && !!ed.nap2, details: ed.details || [], boq: boqPick(ed.boq, edBoqKeys().concat(attKeys())) });
  const edLoopOwn = () => {
    if (!ed || ed.acc || (ed.element || 'Pole') !== 'Pole') return '';
    const k = loopOwnOf(edLoopRec()); if (k || !points.some((x) => x.id === ed.id)) return k;
    // v2.42.18: a NAP or closure pin whose pole this is (its nearest, 30 m)
    const me = points.find((x) => x.id === ed.id), all = projPoints(), poles = all.filter((p) => elemOf(p) === 'Pole');
    for (const q of all) {
      const el = elemOf(q); if ((el !== 'NAP' && el !== 'Closure') || haversine(me, q) >= 30) continue;
      let best = null, bd = 30; for (const p of poles) { const d = haversine(p, q); if (d < bd) { bd = d; best = p; } }
      if (best && best.id === ed.id) { const nt = (q.boq || {}).napType || ''; return el === 'Closure' ? 'closure' : /dummy/i.test(nt) ? 'dummy NAP' : /lcp/i.test(nt) ? 'LCP' : 'NAP'; }
    }
    return '';
  };
  /** v2.42.18: the open record's loop: its cable and default length. */
  const edLoopCab = () => (ed ? loopCab(edLoopRec(), routeModel(), null, edLoopOwn()) : '');
  const edLoopDef = () => cabLoopLen(edLoopCab());
  /** v2.42.18: the open record's cable hardware (12C, telco arm) from the route; null for a point that is not a pole. */
  const edHw = () => (ed && !ed.acc && (ed.element || 'Pole') === 'Pole' ? hwOf(edLoopRec(), routeModel()) : null);
  const attKeys = () => (ed && !ed.acc && (ed.element || 'Pole') === 'Pole' ? [...(ed.nap ? ['napType', 'napSz', 'napSt'] : []), ...(ed.nap && ed.nap2 ? ['nap2Type', 'nap2Sz', 'nap2St'] : []), ...(ed.closure ? ['clo', 'cloSt', 'cloDn'] : ['cloNo'])] : []); // (v2.42.26: cloNo, the answer No closure)
