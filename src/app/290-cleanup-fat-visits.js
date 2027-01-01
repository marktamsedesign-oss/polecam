  /* ================= pin visits: defect cleanup and FAT ================= */
  /* In a defect cleanup or a FAT the work is a walk from pin to pin. Tapping a pin opens a card with each punchlist item,
     its photos and one-tap actions (photo of the fix, comment, accept / reject). Every action is saved at once. */
  const visitStage = () => (isAcc() ? pmeta().stage || 'PAT' : null);
  const visitMode = () => ['Cleanup', 'FAT'].includes(visitStage());
  let visitId = null, visitUrls = [], visitCam = null;
  /** Does this pin still need the person holding this phone? */
  function needsVisit(r) {
    const items = counting(r);
    if (visitStage() === 'FAT' && canRecord()) return items.some((d) => defStatusOf(d) !== 'Verified');
    return items.some((d) => defStatusOf(d) === 'Open');
  }
  function compass(a, b) {
    const k = Math.PI / 180, dl = (b.lon - a.lon) * k;
    const y = Math.sin(dl) * Math.cos(b.lat * k), x = Math.cos(a.lat * k) * Math.sin(b.lat * k) - Math.sin(a.lat * k) * Math.cos(b.lat * k) * Math.cos(dl);
    return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((Math.atan2(y, x) / k + 360) % 360) / 45) % 8];
  }
  const herePos = () => (fix ? { lat: fix.lat, lon: fix.lon } : (() => { const c = map.getCenter(); return { lat: c.lat, lon: c.lng }; })());
  /** The nearest pin that still needs this user (skipping one, for “Next pin”). */
  const visitSeen = new Set(); // v2.42.4: the pins passed with Next pin in this round
  function nextTarget(skipId, seen) {
    const here = herePos(); let best = null;
    for (const r of projPoints()) { if (r.id === skipId || (seen && seen.has(r.id)) || !needsVisit(r)) continue; const d = haversine(here, r); if (!best || d < best.d) best = { r, d }; }
    if (!best && seen && seen.size) { seen.clear(); return nextTarget(skipId); } // all passed once: round again
    return best && { ...best, dir: compass(here, best.r), you: !!fix };
  }
  function openVisit(id, pan) {
    const r = points.find((x) => x.id === id); if (!r) return;
    visitId = id; document.body.classList.add('visiting');
    renderVisit();
    if (!stack.includes('visitCard')) openSheet('visitCard');
    requestAnimationFrame(() => drawWay(true)); // you and the pin, both in view above the card
  }
  function revokeVisitUrls() { visitUrls.forEach((u) => URL.revokeObjectURL(u)); visitUrls = []; }
  async function photoThumb(img, pid) {
    const ph = await dbGet('photos', pid).catch(() => null), b = ph && (ph.thumb || ph.clean);
    if (!b) return; const u = URL.createObjectURL(b); visitUrls.push(u); img.src = u;
  }
  /** A photo of this record, full size: one not saved yet comes from the editor, a saved one from phone storage. */
  async function showPhoto(pid, caption) {
    let b = ed && ed.pending && ed.pending[pid];
    if (!b) { const ph = await dbGet('photos', pid).catch(() => null); b = ph && (ph.clean || ph.thumb); }
    if (!b) { toast(`Photo not found on this ${DEV}`); return; }
    showBlob(b, caption);
  }
  function figure(pid, label, caption) {
    const f = document.createElement('figure'), im = document.createElement('img'), c = document.createElement('figcaption');
    im.alt = label; photoThumb(im, pid); c.textContent = label; f.append(im, c);
    f.addEventListener('click', () => showPhoto(pid, caption || label)); return f;
  }
  function visitSub(r) {
    const open = openCount(r), toCheck = counting(r).filter((d) => defStatusOf(d) === 'Rectified').length;
    const far = fix ? haversine(fix, r) : null, dist = far == null ? 'Waiting for GPS' : far < 8 ? 'You are at this pin' : `${fmtDist(far)} ${compass(fix, r)} of you`;
    return [dist, open ? `${open} open` : '', toCheck ? `${toCheck} to check` : '', !open && !toCheck && counting(r).length ? 'all done' : ''].filter(Boolean).join(' · ');
  }
  function renderVisit() {
    const r = points.find((x) => x.id === visitId); if (!r) { closeVisitCard(); return; }
    revokeVisitUrls();
    const stage = visitStage(), insp = canRecord(), items = (r.defs || []).map((d, i) => ({ d, i }));
    $('vcTitle').textContent = `${recName(r) || '(no ID)'} · ${elemOf(r)}`;
    $('vcSub').textContent = visitSub(r);
    const el = $('vcElem'); el.innerHTML = '';
    photosOf(r).slice(0, 4).forEach((p) => el.appendChild(figure(p.pid, p.label || 'Photo', `${recName(r)} · ${p.label || ''}`)));
    const box = $('vcItems'); box.innerHTML = '';
    if (!items.length) box.innerHTML = '<p class="hint" style="margin:0">No punchlist items on this pin.</p>';
    items.forEach(({ d, i }) => {
      const key = d.id || i; // records from old versions may have items without an id
      const st = defStatusOf(d), card = document.createElement('div');
      card.className = 'vci' + (st === 'Rectified' ? ' rect' : st === 'Verified' ? ' ver' : st === 'Note' ? ' note' : '');
      const t = document.createElement('span'); t.className = 't'; sevInto(t, d, '', true); // B3: "Minor defect · D", then the item on its own line
      const ti = document.createElement('span'); ti.className = 'ti'; ti.textContent = `${d.cat}: ${d.item}`;
      const pill = document.createElement('span'); pill.className = 'pill st ' + (st === 'Open' ? 'bad' : st === 'Rectified' ? 'rect' : st === 'Verified' ? 'ver' : 'note');
      pill.textContent = st === 'Open' ? ((d.reopened || []).length ? 'Open · rejected' : 'Open · to fix') : st === 'Rectified' ? 'Fixed · to check' : st === 'Verified' ? 'Accepted' : 'Note';
      const lines = [];
      if (d.notes) lines.push(d.notes);
      if (defDone(d) && d.fixedAt) lines.push(`Fixed ${fmtTime(d.fixedAt)}${d.fixedBy ? ' by ' + d.fixedBy : ''}${d.afterPid ? '' : ` · no photo${noPhotoWhy(d) ? ': ' + noPhotoWhy(d) : ''}`}`);
      if (st === 'Verified' && d.verifiedAt) lines.push(`Accepted ${fmtTime(d.verifiedAt)}${d.verifiedBy ? ' by ' + d.verifiedBy : ''}`);
      if (st === 'Open' && (d.reopened || []).length) { const q = d.reopened[d.reopened.length - 1]; lines.push(`Rejected ${fmtTime(q.at)}${q.reason ? ': ' + q.reason : ''}`); }
      if (d.remarks) lines.push(`Comment: ${d.remarks}`);
      const sub = document.createElement('span'); sub.className = 's'; sub.textContent = lines.join(' · ');
      card.append(t, ti, pill); if (lines.length) card.appendChild(sub);
      const ph = document.createElement('div'); ph.className = 'vph';
      if (d.pid) ph.appendChild(figure(d.pid, 'Defect', `${recName(r)} · ${d.item} · defect (as found)`));
      if (d.afterPid) ph.appendChild(figure(d.afterPid, 'Fixed', `${recName(r)} · ${d.item} · fixed`));
      if (d.verifyPid) ph.appendChild(figure(d.verifyPid, 'Checked', `${recName(r)} · ${d.item} · checked at ${d.verifyStage || 'FAT'}`));
      card.appendChild(ph);
      const acts = document.createElement('div'); acts.className = 'acts';
      const mk = (label, fn, cls, to) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn); (to || acts).appendChild(b); return b; };
      const cam = (kind) => () => { visitCam = { rid: r.id, did: key, kind }; openCamera(kind === 'verify' ? 'vverify' : 'vfix'); };
      let small = null; // B3: the contractor's open item: one main button, then "More ▾" and "💬 Comment" small under it
      if (st !== 'Note') {
        const fatInsp = stage === 'FAT' && insp;
        if (st === 'Open') {
          if (fatInsp) mk('📷 Fixed now: photo + accept', cam('verify'), 'primary');
          else {
            mk('📷 Take the photo of the fix', cam('fix'), 'primary wide');
            small = document.createElement('div'); small.className = 'vcsmall';
            const menu = document.createElement('div'); menu.className = 'vcmenu'; menu.hidden = true;
            const more = mk('More ▾', () => { menu.hidden = !menu.hidden; more.setAttribute('aria-expanded', String(!menu.hidden)); more.textContent = menu.hidden ? 'More ▾' : 'More ▴'; }, 'link vcmore', small);
            more.setAttribute('aria-expanded', 'false');
            mk('Fixed, but no photo…', async () => {
              const why = await askNoPhoto(d); if (why == null) return;
              visitChange(r.id, key, (x) => { x.status = 'Rectified'; x.fixedAt = new Date().toISOString(); x.fixedStage = stage; x.fixedBy = byLine(); x.noPhotoReason = why; }, 'Marked fixed, reason on the record');
            }, '', menu);
            acts.append(small, menu);
          }
        } else if (st === 'Rectified') {
          if (fatInsp) {
            mk('✓ Accept', () => visitChange(r.id, key, (x) => { x.status = 'Verified'; x.verifiedAt = new Date().toISOString(); x.verifiedBy = byLine(); x.verifyStage = stage; }, 'Accepted'), 'primary');
            mk('📷 Accept with photo', cam('verify'));
            mk('✗ Reject', async () => {
              const reason = await promptText('Reject this fix', `${d.cat}: ${d.item}. It goes back to Open; say what is still wrong.`, 'e.g. cover still loose');
              if (reason != null) visitChange(r.id, key, (x) => reopenDef(x, reason, stage), 'Rejected: back to open');
            }, 'danger');
          } else {
            mk(d.afterPid ? '📷 Retake the fix photo' : '📷 Take the photo of the fix', cam('fix')); // (B3: fixed without one: its photo can still be added)
            if (d.fixedBy === byLine() || !d.afterPid) mk('Undo fixed', () => visitChange(r.id, key, (x) => undoFix(x), 'Back to open')); // v2.42.4: not a rejection
          }
        } else if (st === 'Verified' && fatInsp) mk('Undo acceptance', () => visitChange(r.id, key, (x) => undoAccept(x), 'Acceptance undone')); // v2.42.4: with its photo
      }
      mk(d.remarks ? '💬 Edit comment' : '💬 Comment', async () => {
        const v = await promptText('Comment', `${d.cat}: ${d.item}`, 'e.g. replaced the NAP cover', d.remarks || '');
        if (v != null) visitChange(r.id, key, (x) => { x.remarks = v.slice(0, 300); }, 'Comment saved');
      }, small ? 'link' : '', small);
      card.appendChild(acts); box.appendChild(card);
    });
    $('vcNext').hidden = !nextTarget(r.id);
  }
  /** Applies one change to one item and saves the record at once (with a new photo when given). */
  async function visitChange(rid, did, change, done, blob, meta) {
    const cur = points.find((x) => x.id === rid); if (!cur) return false;
    const rec = JSON.parse(JSON.stringify(cur)), d = typeof did === 'number' ? (rec.defs || [])[did] : (rec.defs || []).find((x) => x.id === did); if (!d) return false;
    const before = new Set(allPids(cur)), photos = [], t0 = Date.now();
    LOG.step('save.visit', { stage: visitStage(), photo: !!blob, mem: memMB() });
    try {
      if (blob) { busy('Preparing photo…'); const pid = uid(); photos.push({ id: pid, ...await storedImages(blob) }); change(d, pid, meta); }
      else change(d);
      rec.updated = new Date().toISOString(); rec.updatedBy = byLine();
      busy(`Writing to ${DEV} storage…`);
      await saveRecord(rec, photos);
      points[points.indexOf(cur)] = rec; changedAfterApproval(rec.project, 'item'); // v2.42.5: a change after the approval cancels it
      persist(); notePerson();
      LOG.info('save.done', { ms: Date.now() - t0, visit: done }); LOG.done('save.visit');
    } catch (e) {
      LOG.error('save.fail', { ms: Date.now() - t0, visit: done, ...errInfo(e) }); LOG.done('save.visit'); busy(false);
      toast(blob ? saveError(e).replace('Your photo is kept on this screen; do not close or reload it.', 'Take the photo again.') : saveError(e).replace(' Your photo is kept on this screen; do not close or reload it.', ''), 8000);
      return false;
    }
    busy(false);
    const gone = [...before].filter((p) => !allPids(rec).includes(p));
    if (gone.length) deletePhotosIfUnused(gone, new Set()).catch(() => {}); // a retaken photo replaces the old one
    renderPoles(); renderVisit(); toast(`${recName(rec)}: ${done}`, 2500);
    return true;
  }
  /** A photo taken from the card: the fix (contractor) or the check (inspector), within reach of the pin. */
  function visitPhoto(blob, gps) {
    const v = visitCam; visitCam = null; if (!v) return;
    const r = points.find((x) => x.id === v.rid); if (!r) return;
    if (!gps) { toast('No GPS fix: photo not used. Wait for GPS, then take it again.', 4500); return; }
    const far = haversine(gps, r);
    if (far > PIN_LIMIT_M) { toast(`Photo not used: you are ${fmtDist(far)} from ${recName(r)}. Take it within ${fmtDist(PIN_LIMIT_M)} of the pin.`, 6000); return; }
    prepImages(blob);
    const meta = photoMeta(gps), stage = visitStage();
    if (v.kind === 'verify') visitChange(v.rid, v.did, (d, pid, m) => {
      if (!defDone(d)) { d.fixedAt = m.at; d.fixedBy = m.by || byLine(); d.fixedStage = stage; d.fixedNow = true; } // v2.42.4: fixed now (Open → Verified): its fix time (reports printed 1 Jan 1970)
      d.verifyPid = pid; d.verifyMeta = m; d.status = 'Verified'; d.verifiedAt = m.at; d.verifiedBy = m.by || byLine(); d.verifyStage = stage;
    }, 'Accepted with photo', blob, meta);
    else visitChange(v.rid, v.did, (d, pid, m) => {
      d.afterPid = pid; d.afterMeta = m; delete d.noPhotoReason; // (B3: the photo is there now)
      if (d.status !== 'Verified') { d.status = 'Rectified'; d.fixedAt = m.at; d.fixedStage = stage; d.fixedBy = m.by || byLine(); } // the photo is the evidence, so its time is the fix time
    }, 'Fix photo saved', blob, meta);
  }
  function closeVisitCard() { if (stack[stack.length - 1] === 'visitCard') closeSheet(); }
  $('vcClose').addEventListener('click', closeVisitCard);
  $('vcOpen').addEventListener('click', async () => { const id = visitId; await closeSheet(); openEditorFor(id); });
  $('vcNext').addEventListener('click', () => { if (visitId) visitSeen.add(visitId); const t = nextTarget(visitId, visitSeen); if (t) openVisit(t.r.id, true); });
  /** The strip above the bottom bar points to the nearest pin still to visit. */
  function renderVisitStrip() {
    const t = nextTarget(), ms = $('mapSummary');
    ms.classList.toggle('go', !!t);
    if (!t) return false;
    $('sumTitle').textContent = `Next: ${recName(t.r) || '(no ID)'} · ${elemOf(t.r)}`;
    $('sumSub').textContent = t.you ? `${t.d < 8 ? 'You are at this pin' : `${fmtDist(t.d)} ${t.dir} of you`} · tap to open` : 'Tap to open · GPS not ready yet';
    stripStep(null); // (B5: Open the pin)
    return true;
  }
  let stripAt = 0;
  function visitGpsTick() {
    if (!visitMode() || Date.now() - stripAt < 2500) return; stripAt = Date.now();
    renderVisitStrip();
    const r = visitId && points.find((x) => x.id === visitId); if (r) $('vcSub').textContent = visitSub(r);
    drawWay(false);
  }
  /* ---- the way to the pin (v2.15): during a visit the map shows you, the pin, and a dashed line with the distance,
     framed in the part of the map above the card ---- */
  const wayLayer = L.layerGroup().addTo(map);
  function drawWay(fit) {
    wayLayer.clearLayers();
    const r = visitId && points.find((x) => x.id === visitId); if (!r) return;
    L.circleMarker([r.lat, r.lon], { radius: 17, color: '#e03131', weight: 3, fill: false, interactive: false, className: 'target-ring' }).addTo(wayLayer);
    if (!fix) { if (fit) map.setView([r.lat, r.lon], Math.max(map.getZoom(), 18)); return; }
    const d = haversine(fix, r);
    if (d >= 3) {
      L.polyline([[fix.lat, fix.lon], [r.lat, r.lon]], { color: '#1c7ed6', weight: 3, dashArray: '7 7', interactive: false }).addTo(wayLayer);
      L.marker([(fix.lat + r.lat) / 2, (fix.lon + r.lon) / 2], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', html: `<span class="waylbl">${fmtDist(d)} ${compass(fix, r)}</span>`, iconSize: [0, 0] }) }).addTo(wayLayer);
    }
    if (!fit) return;
    const card = $('visitCard').getBoundingClientRect(), mr = map.getContainer().getBoundingClientRect();
    const below = deskOn() ? 40 : Math.max(40, mr.bottom - card.top + 24), rpv = deskOn() ? Math.round(card.width) : 0; // (beta 4.1: on a computer the card is a panel on the right)
    if (d > 5000) { map.setView([r.lat, r.lon], Math.max(map.getZoom(), 17)); return; } // far away: the pin first
    map.fitBounds([[fix.lat, fix.lon], [r.lat, r.lon]], { paddingTopLeft: [50, 120], paddingBottomRight: [50 + rpv, below], maxZoom: 19, animate: false });
  }

  function renderDefPanel() {
    const cats = catsFor(ed.element);
    const cbox = $('defCatSel'); cbox.innerHTML = '';
    cats.forEach((c) => cbox.add(new Option(c, c, false, c === defDraft.cat)));
    const ibox = $('defItems'); ibox.innerHTML = '';
    const items = [...new Set([...(defChecklist()[defDraft.cat] || []), ...defDraft.items])]; // ((beta 7.59, lists) a defect ticked before and no longer on the checklist stays, ticked)
    if (!items.length) ibox.innerHTML = '<p class="hint" style="margin:0;padding:8px 12px">No checklist items for this category — describe the defect in notes.</p>';
    items.forEach((it) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.textContent = it;
      b.setAttribute('aria-pressed', String(defDraft.items.has(it)));
      b.addEventListener('click', () => { if (defDraft.items.has(it)) defDraft.items.delete(it); else defDraft.items.add(it); b.setAttribute('aria-pressed', String(defDraft.items.has(it))); renderDefLbl(); });
      ibox.appendChild(b);
    });
    renderDefLbl();
    defSevShow();
  }
  /** B2: the three buttons and the hidden #defSevSel show defDraft.sev ('' = not chosen yet). */
  function defSevShow() {
    const v = defDraft ? defDraft.sev || '' : '';
    $('defSevSel').value = v;
    document.querySelectorAll('#defSevBox .sevbtn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sev === v)));
    if (v) { $('defSevErr').hidden = true; $('defSevBox').classList.remove('invalid'); }
  }
  function defSevErr(on) {
    $('defSevErr').hidden = !on; $('defSevBox').classList.toggle('invalid', !!on);
    if (on) $('defSevBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  $('defCatSel').addEventListener('change', (e) => { if (!defDraft) return; defDraft.cat = e.target.value; defDraft.items = new Set(); renderDefPanel(); showDefList(true); });
  /* v2.15: the defects are a dropdown (tick one or more), so the form stays short */
  function renderDefLbl() {
    const n = defDraft ? defDraft.items.size : 0, first = n ? [...defDraft.items][0] : '';
    $('defItemsLbl').textContent = !n ? 'Choose the defect…' : n === 1 ? first : `${first} +${n - 1}`;
  }
  function showDefList(on) { $('defItems').hidden = !on; $('defItemsBtn').setAttribute('aria-expanded', String(on)); }
  $('defItemsBtn').addEventListener('click', () => showDefList($('defItems').hidden));
  function setDefPhoto(blob, meta) {
    if (!defDraft) return;
    if (defDraft.blob && defDraft.adding) { defDraft.adding = false; defDraft.more = (defDraft.more || []).concat([{ blob, meta, label: 'Detail' }]); renderDefPhotos(); return; } // beta 3.5: one more as-found photo
    defDraft.blob = blob; defDraft.meta = meta;
    const u = URL.createObjectURL(blob); edUrls.push(u);
    $('defPhotoPrev').src = u; $('defPhotoPrev').hidden = false; $('defPhotoT').textContent = '📷 Retake the defect photo';
    renderDefPhotos();
  }
  /** beta 3.5: the defect form's “As found photos · 2 of 2”: MAIN first, × on each, a label under the others, + Add photo up to the limit. */
  function renderDefPhotos() {
    const box = $('defPhotos'), N = PH_PIN_MAX, on = !!(defDraft && defDraft.blob); // (beta 6.7: + Add photo up to 4, whatever the photos the camera takes in a row)
    box.hidden = !on; $('defPhHead').hidden = !on; $('defPhotoPrev').closest('.row').hidden = on; box.innerHTML = '';
    if (!on) return;
    const all = [{ blob: defDraft.blob, label: 'Defect', main: true }].concat((defDraft.more || []).map((m, i) => ({ ...m, i })));
    $('defPhHeadT').textContent = `As found photos · ${all.length} of ${Math.max(N, all.length)}`;
    all.forEach((p, k) => {
      const c = document.createElement('div'); c.className = 'ph'; const w = document.createElement('div'); w.className = 'phwrap';
      const img = document.createElement('img'); img.alt = p.label; const u = URL.createObjectURL(p.blob); edUrls.push(u); img.src = u; img.addEventListener('click', () => showBlob(p.blob, `As found · photo ${k + 1}`)); w.appendChild(img);
      if (p.main) w.insertAdjacentHTML('beforeend', '<span class="phmain">MAIN</span>');
      w.insertAdjacentHTML('beforeend', `<span class="phno">${k + 1}</span>`);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', `Remove photo ${k + 1}`);
      x.addEventListener('click', () => { if (p.main) { const n1 = (defDraft.more || []).shift(); defDraft.blob = n1 ? n1.blob : null; defDraft.meta = n1 ? n1.meta : null; if (!defDraft.blob) { $('defPhotoPrev').hidden = true; $('defPhotoT').textContent = '📷 Take the defect photo'; } } else defDraft.more.splice(p.i, 1); renderDefPhotos(); });
      w.appendChild(x); c.appendChild(w);
      if (!p.main) { const sl = document.createElement('select'); sl.setAttribute('aria-label', 'Photo label'); const L = PHOTO_LABELS.includes(p.label) ? PHOTO_LABELS : PHOTO_LABELS.concat(p.label);
        sl.innerHTML = L.map((l) => `<option${l === p.label ? ' selected' : ''}>${C.xmlEsc(l)}</option>`).join(''); sl.addEventListener('change', () => { defDraft.more[p.i].label = sl.value; }); c.appendChild(sl); }
      box.appendChild(c);
    });
    if (all.length < N) { const add = document.createElement('button'); add.type = 'button'; add.className = 'ph add'; add.innerHTML = `+ Add photo<small>limit ${N}</small>`; add.addEventListener('click', () => { defDraft.adding = true; openCamera('defect'); }); box.appendChild(add); }
  }
  function startDefDraft(scroll) {
    defDraft = { cat: catsFor(ed.element)[0], items: new Set(), sev: '', blob: null, more: [] }; // B2: how serious is chosen, never assumed
    $('defNotes').value = ''; $('defPhotoPrev').hidden = true; $('defPhotoT').textContent = '📷 Take the defect photo'; renderDefPhotos(); defSevErr(false);
    renderDefPanel(); showDefList(false); $('defPanel').hidden = false; $('addDefBtn').hidden = true;
    if (scroll) $('defPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('addDefBtn').addEventListener('click', () => {
    if (!canRecord()) { toast(`Only ${pol().owner || 'the admin company'} adds deficiencies`); return; }
    startDefDraft(true);
  });
  $('defSevSel').addEventListener('change', (e) => { if (defDraft) { defDraft.sev = e.target.value; defSevShow(); } });
  document.querySelectorAll('#defSevBox .sevbtn').forEach((b) => b.addEventListener('click', () => { if (!defDraft) return; defDraft.sev = b.dataset.sev; defSevShow(); }));
  $('defPhotoBtn').addEventListener('click', () => { if (defDraft) defDraft.adding = false; openCamera('defect'); });
  $('defCancel').addEventListener('click', () => { defDraft = null; $('defPanel').hidden = true; $('addDefBtn').hidden = false; });
  $('defAdd').addEventListener('click', () => {
    const notes = $('defNotes').value.trim();
    let items = [...defDraft.items], useNotes = notes;
    if (!items.length) { if (!notes) { toast('Tap a defect or describe it in notes'); return; } items = [notes]; useNotes = ''; }
    if (!defDraft.sev) { defSevErr(true); return; } // B2: nothing is added until Note, Minor or Major is chosen
    let pid = null;
    if (defDraft.blob) { pid = uid(); ed.pending[pid] = defDraft.blob; prepImages(defDraft.blob); }
    const xp = pid ? (defDraft.more || []).map((m) => { const q = uid(); ed.pending[q] = m.blob; prepImages(m.blob); return { pid: q, label: m.label || 'Detail', ...(m.meta || {}) }; }) : []; // beta 3.5: the other as-found photos
    const now = new Date().toISOString(), stage = pmeta().stage || 'PAT';
    items.forEach((it) => ed.defs.push({ id: uid(), cat: defDraft.cat, item: it, sev: defDraft.sev, notes: useNotes, pid, pidMeta: pid ? defDraft.meta : null, ...(xp.length ? { xpids: xp.map((y) => ({ ...y })) } : {}),
      status: 'Open', stage, foundAt: now, foundBy: byLine(), remarks: '' }));
    defDraft = null; $('defPanel').hidden = true; $('addDefBtn').hidden = false;
    renderDefs(); toast(`${items.length} deficienc${items.length === 1 ? 'y' : 'ies'} added`);
  });
  $('edClose').addEventListener('click', () => { if (ed && !ed.closeOK && edDirty()) { askLeaveEditor(); return; } closeSheet(); }); // v2.21
  $('edPhoto').addEventListener('click', () => {
    if (!ed || !(ed.newBlob || ed.srcBlob)) return;
    showBlob(ed.newBlob || ed.srcBlob, `${$('poleId').value || ''} · ${$('edTime').textContent}`);
    if (!ed.acc) { // survey photo: mark it here (red box, model pole); marks stay editable
      $('pvTools').hidden = false; const n = (ed.marks || []).length, pp = proposedPole();
      $('pvBox').textContent = n ? '✎ Edit the marks' : '✎ Box · FOC · Text'; // v2.27 $('pvPole').hidden = false; $('pvRead').hidden = false; // v2.18: models for every survey photo (pole, ODF, handhole, tower)
      $('pvHint').textContent = n ? 'Tap a tool, then tap a mark to move, resize or delete it · tap the photo to zoom' : PV_HINT;
    }
  });
  $('defPhotoPrev').addEventListener('click', () => { if (defDraft && defDraft.blob) showBlob(defDraft.blob, 'Defect photo (not added yet)'); });

  /* ---------- reading the ID from the photo (v2.17): Read ID, then tap the painted ID or swipe along it ---------- */
  const idWord = () => { const e = (typeof ed !== 'undefined' && ed && ed.element) || 'Pole'; return e === 'Pole' ? 'pole ID' : `${e} ID`; }; // v2.43 beta 2.1: the element's own word (pole ID), not "painted ID"
  function setPhotoRead(on) {
    $('photoView').classList.toggle('reading', on); $('pvMark').hidden = true;
    $('pvHint').textContent = on ? `Tap the ${idWord()}, or draw a box round it` : PV_HINT;
  }
  /** Opens the editor's photo ready to read the ID on it (the scan bar's picture button). */
  function openPhotoRead() {
    if (!ed || ed.acc || !(ed.newBlob || ed.srcBlob)) { toast('No photo to read the ID from'); return; }
    $('edPhoto').click(); setPhotoRead(true);
  }
  $('pvRead').addEventListener('click', (e) => { e.stopPropagation(); if (pvFromDrw()) { guard(() => pvDrwTool('read'), 'Photo not opened'); return; } setPhotoRead(!$('photoView').classList.contains('reading')); });
  let pvSw = null;
  $('pvImg').addEventListener('pointerdown', (e) => {
    if (!$('photoView').classList.contains('reading')) return;
    e.preventDefault(); pvSw = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, id: e.pointerId };
    try { $('pvImg').setPointerCapture(e.pointerId); } catch (er) { /* optional */ }
  });
  $('pvImg').addEventListener('pointermove', (e) => {
    if (!pvSw || e.pointerId !== pvSw.id) return;
    pvSw.x1 = e.clientX; pvSw.y1 = e.clientY;
    if (Math.hypot(pvSw.x1 - pvSw.x0, pvSw.y1 - pvSw.y0) > 14) { $('pvMark').classList.add('box'); drawRect($('pvMark'), pvSw, null); }
  });
  $('pvImg').addEventListener('pointerup', (e) => { if (!pvSw || e.pointerId !== pvSw.id) return; const sw = pvSw; pvSw = null; guard(() => readFromPhoto(sw), 'Could not read the photo'); });
  $('pvImg').addEventListener('pointercancel', () => { pvSw = null; $('pvMark').hidden = true; });
  /** A crop of the photo (photo pixels), at most 1600 px on its long side, marked with the ID's direction. */
  function cropOf(im, b, orient) {
    const k = Math.min(1, 1600 / Math.max(b.w, b.h)), cv = document.createElement('canvas');
    cv.width = Math.max(8, Math.round(b.w * k)); cv.height = Math.max(8, Math.round(b.h * k));
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, b.x, b.y, b.w, b.h, 0, 0, cv.width, cv.height);
    cv._orient = orient; return cv;
  }
  /** Where the ID is around a tap on the photo: a column of characters, else a row, else the column-shaped box; null if none. */
  function idNear(im, IW, IH, fx, fy) {
    const rw = Math.round(IW * 0.34), rh = Math.round(IH * 0.42), rx = Math.max(0, Math.min(IW - rw, Math.round(fx * IW - rw / 2))), ry = Math.max(0, Math.min(IH - rh, Math.round(fy * IH - rh / 2)));
    const W = Math.min(360, rw), k = W / rw, H = Math.max(20, Math.round(rh * k)), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, rx, ry, rw, rh, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data, at = { x: (fx * IW - rx) / rw, y: (fy * IH - ry) / rh };
    const back = (b) => ({ x: rx + b.x / k, y: ry + b.y / k, w: b.w / k, h: b.h / k });
    const st = C.findStack(px, W, H, null, true);
    if (st && st.n >= 4 && Math.abs((st.x + st.w / 2) / W - at.x) < 0.25) { const b = back(st); return { x: b.x - b.w * 0.6, y: b.y - b.h * 0.2, w: b.w * 2.2, h: b.h * 1.4, v: true }; }
    const hb = C.findIdBox(px, W, H, 'h', at);
    if (hb) { const b = back(hb); return { x: b.x - b.w * 0.1, y: b.y - b.h * 0.35, w: b.w * 1.2, h: b.h * 1.7, v: false }; }
    const vb = C.findIdBox(px, W, H, 'v', at);
    if (vb) { const b = back(vb); return { x: b.x - b.w * 0.4, y: b.y - b.h * 0.08, w: b.w * 1.8, h: b.h * 1.16, v: true }; }
    return null;
  }
  async function readFromPhoto(sw) {
    const img = $('pvImg'), r = img.getBoundingClientRect(), blob = pvReadBlob || (ed && (ed.newBlob || ed.srcBlob));
    if (!blob || !r.width) return;
    const tap = Math.hypot(sw.x1 - sw.x0, sw.y1 - sw.y0) < 14, fx = (x) => (x - r.left) / r.width, fy = (y) => (y - r.top) / r.height;
    if (fx(sw.x0) < 0 || fx(sw.x0) > 1 || fy(sw.y0) < 0 || fy(sw.y0) > 1) { $('pvMark').hidden = true; return; }
    $('pvHint').textContent = 'Reading…';
    const im = await loadImage(blob), { w: IW, h: IH } = dims(im);
    let b = tap ? idNear(im, IW, IH, fx(sw.x0), fy(sw.y0)) : rectOf({ x0: fx(sw.x0) * IW, y0: fy(sw.y0) * IH, x1: fx(sw.x1) * IW, y1: fy(sw.y1) * IH }), crop;
    if (b && !tap) { const p = Math.max(b.w, b.h) * 0.04; b = { x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p, v: b.v }; } // a little room round the drawn box
    if (b) { b = clipBox(b, IW, IH); crop = cropOf(im, b, b.v ? 'v' : 'h'); }
    else { // nothing ID-like found at the tap: a row around it, and a column as the other way round
      const hb = clipBox({ x: fx(sw.x0) * IW - IW * 0.16, y: fy(sw.y0) * IH - IH * 0.04, w: IW * 0.32, h: IH * 0.08 }, IW, IH), vb = clipBox({ x: fx(sw.x0) * IW - IW * 0.05, y: fy(sw.y0) * IH - IH * 0.16, w: IW * 0.1, h: IH * 0.32 }, IW, IH);
      crop = cropOf(im, hb, 'h'); crop._alt = cropOf(im, vb, 'v'); b = hb;
    }
    if (im.close) im.close();
    if (!(b.w > 4 && b.h > 4)) { setPhotoRead(true); return; }
    // show what is read, then back to the editor, where the reading fills the ID
    const m = $('pvMark'); m.hidden = false; m.classList.add('box');
    Object.assign(m.style, { left: `${r.left + (b.x / IW) * r.width}px`, top: `${r.top + (b.y / IH) * r.height}px`, width: `${(b.w / IW) * r.width}px`, height: `${(b.h / IH) * r.height}px`, transform: 'none' });
    LOG.info('photo.readId', { tap, v: crop._orient === 'v', found: !!b, w: Math.round(b.w), h: Math.round(b.h) });
    await new Promise((res) => setTimeout(res, 450));
    closePhotoView(); runOcrFor(crop, true);
  }
  $('scanIdBtn').addEventListener('click', () => openCamera('scan'));
  $('snapGps').addEventListener('click', () => {
    const g = (ed && ed.gps) || fix;
    if (!g) { toast('No GPS fix yet'); return; }
    pinMap.setView([g.lat, g.lon], Math.max(pinMap.getZoom(), 19)); ed.userMoved = false;
  });
  $('edRetake').addEventListener('click', async () => {
    if (ed.mode === 'edit' || ed.mapPin) { openCamera('replace'); return; } // v2.36: a map pin keeps its place and name
    const nd = ed.noDef; ed.closeOK = true; await closeSheet(); openCamera(nd ? 'nodef' : 'new');
  });
  /* v2.42.17: Delete is the red bin at the upper right of the record; it asks first */
  $('edTrash').addEventListener('click', () => guard(async () => { // v2.42.4: a failure is said (it was silent)
    if (!ed) return;
    if (ed.lock) { toast(ed.lockMsg || 'This record is from a completed PAT and cannot be deleted', ed.lockMsg ? 6500 : 4500); return; }
    const idv = $('poleId').value.trim(), what = ed.acc ? 'element' : (ed.element || 'Pole') === 'Pole' ? 'pole' : (ed.element || '').toLowerCase();
    const name = idv && !/[-_]$/.test(idv) ? idv : `this ${what}`;
    const un = routeMode && !ed.acc && ed.mode === 'edit', thru = !ed.acc && fibers().some((f) => !f.ex && f.path.indexOf(ed.id) > 0 && f.path.indexOf(ed.id) < f.path.length - 1); // beta 6.8: in Route (on the map or the Drawing) ↶ brings it back; a cable through it
    const go = await ask(`Delete ${name}?`, `The record and its ${ed.acc || (ed.photos || []).length ? 'photos' : 'photo'} are removed from this ${DEV}. ${un ? 'Undo (↶) in Route brings it back, with its spans and cables.' : 'This can\'t be undone.'}${thru ? ' The cable through it stays joined, from the point before it to the point after it.' : ''}`, [{ label: 'Cancel', value: false }, { label: 'Delete', value: true, primary: true }]);
    if (!go || !ed) return;
    const id = ed.id, rec = points.find((p) => p.id === id);
    const keep = un && rec && !isAcc(rec.project) ? { rec: JSON.parse(JSON.stringify(rec)), ph: (await Promise.all(allPids(rec).map((pid) => dbGet('photos', pid).catch(() => null)))).filter(Boolean), route: routeSnap() } : null; // (its photos kept for ↶)
    await dbDel('points', id);
    if (rec) await deletePhotosIfUnused(allPids(rec).concat(Object.keys(ed.pending || {})), new Set([id]));
    points = points.filter((p) => p.id !== id);
    if (links().some(([x, y]) => x === id || y === id) || fibers().some((f) => f.path.includes(id))) { const q = routeDrop(new Set([id]), links(), fibers()); setRoute(q.l, q.f); } // beta 6.8: off its spans and cables; a cable that passed it stays joined (v2.42.20 to beta 6.7: cut there, "flagged until linked")
    if (keep) routeUndo.push({ del: keep });
    if (rec && !isAcc(rec.project)) { S.meta = S.meta || {}; const m = { ...(S.meta[rec.project] || {}) }; m.gone = { ...(m.gone || {}), [id]: new Date().toISOString() }; S.meta[rec.project] = m; persist(); } // v2.42.18: the deletion goes with the next share
    if (rec) changedAfterApproval(rec.project, 'delete'); // v2.42.5
    if (rec && !points.some((p) => p.project === rec.project) && S.meta && S.meta[rec.project] && (S.meta[rec.project].cid || S.meta[rec.project].creditM)) { const m = { ...S.meta[rec.project] }; delete m.cid; delete m.creditM; S.meta[rec.project] = m; persist(); } // v2.42.6: its last record deleted: a new survey for the credits
    renderPoles(); if (!$('list').hidden) renderList();
    if (ed) ed.closeOK = true;
    await closeSheet(); toast(rec && rec.kind === 'acceptance' ? 'Element deleted' : `${rec && elemOf(rec) !== 'Pole' ? elemOf(rec) : 'Pole'} deleted`);
  }, 'Not deleted'));
  $('edSave').addEventListener('click', saveEditor);
  $('edDone').addEventListener('click', () => { if (ed) ed.closeOK = true; closeSheet(); }); // a completed PAT's record: view only (v2.16)

  async function saveEditor() {
    if (!ed || editorSaving) return; // a second tap while saving does nothing
    editorSaving = true;
    $('saveIssue').hidden = true;
    try { await saveEditorDraft(); }
    finally { editorSaving = false; busy(false); $('edSave').disabled = false; }
  }

  async function saveEditorDraft() {
    if (ed && ed.lockMsg) { toast(ed.lockMsg, 6500); return; } // beta 3.3 (QA-09): an accepted task (Save is not shown; this is the guard)
    const dirty0 = edDirty(); // v2.42.5: whether anything changed (for the on-site approval)
    // v2.42.16: an As-Built record answers its maintenance loop (MLoop or No loop) before it is saved
    if (ed.lock !== 'closed' && svPurpose() === 'As-built' && edBoqKeys().includes('mloop') && !(ed.boq && ed.boq.mloop) && !edLoopOwn()) {
      renderBoq();
      if (edTabsOn()) goEdTab('acc', 'mloop'); // v2.42.17: on its tab
      else { const row = document.querySelector('#editor .chips[data-k="mloop"]'); if (row) { const f = FOLDS.find((id) => $(id).contains(row)); if (f) foldOpen(f, true); row.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
      toast('Maintenance loop is required in an As-Built: tap its length or No loop', 4000); return;
    }
    // v2.42.17: what is not set yet (pole owner, new pole size, clamp, closure and ODF sizes) is listed once before Save: Set it, or Save anyway
    if (edTabsOn() && ed.lock !== 'closed' && S.saveCheck !== false && !ed.checkOk) {
      const m = edMissing().filter((x) => !x.req);
      if (m.length) {
        const v = await ask(m.length === 1 ? 'Not set yet' : `${m.length} things not set yet`, `${m.map((x) => x.t).join(' · ')}. Set ${m.length === 1 ? 'it' : 'them'} now for the BOQ, or save and set ${m.length === 1 ? 'it' : 'them'} later.`,
          m.map((x, i) => ({ label: `Set the ${x.t.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}`, value: i })).concat([{ label: 'Save anyway', value: 'save', primary: true }, { label: 'Back to the form', value: false }]));
        if (!ed) return;
        if (typeof v === 'number') { goEdTab(m[v].tab, m[v].k); return; }
        if (v !== 'save') return;
        ed.checkOk = true;
      }
    }
    let poleId = $('poleId').value.trim().toUpperCase(), genId = false;
    // v2.27: a survey record saved without its ID (or with only the prefix) gets a generic number of its own: P-0001, ODF-0001…
    if (!ed.acc && (!poleId || new RegExp(`^(${prefixAlt()})-?$|^FDU_?$`).test(poleId) || /[-_]$/.test(poleId))) { poleId = genSvId(ed.element || 'Pole', ed.status); $('poleId').value = poleId; genId = true; }
    if (!profileOk()) { toast('Enter your details first (Settings → You)'); openProfile(true); return; }
    {
      const c0 = pinMap.getCenter();
      if (ed.gps && ed.dragged && haversine(ed.gps, { lat: c0.lat, lon: c0.lng }) > PIN_LIMIT_M + 2) { clampPin(); toast(`Pin is more than ${fmtDist(PIN_LIMIT_M)} from where the photo was taken`); return; }
      if (ed.acc && !ed.gps) { toast('Waiting for GPS — acceptance records need the location where the photo was taken', 4000); return; }
    }
    if (ed.acc) { // v2.19: the element's ID is optional: left empty (or only the prefix), the record gets a reference D-0001
      const bare = !poleId || new RegExp(`^(${prefixAlt()})-?$|^FDU_?$`).test(poleId) || /[-_]$/.test(poleId);
      const was = (points.find((x) => x.id === ed.id) || {}).poleId || '';
      await saveAcceptance(!bare ? poleId : DREF_RE.test(was) ? was : nextDefRef(), dirty0);
      return;
    }
    const c = pinMap.getCenter(), pos = { lat: c.lat, lon: c.lng };
    const xcOn = xcPinSnap(pos); if (xcOn) { pos.lat = xcOn.lat; pos.lon = xcOn.lon; } // (stage 11, existing cable) a pin placed by hand on an existing cable: on its line
    const btn = $('edSave'); btn.disabled = true;
    const t0 = Date.now();
    LOG.step('save.survey', { mode: ed.mode, photo: !!ed.newBlob, mem: memMB(), map: S.base });
    const slow = setTimeout(() => LOG.warn('save.slow', { s: 10, mem: memMB() }), 10000);
    try {
      const now = new Date().toISOString();
      const p = points.find((x) => x.id === ed.id);
      const g = ed.gps;
      // a new object: the record in memory changes only after the phone's storage has committed the save
      const rec = Object.assign({}, p || { id: ed.id, project: S.project, created: now, takenAt: ed.takenAt || now, source: ed.source || 'camera' }, {
        poleId, poleType: (ed.element || 'Pole') === 'Pole' ? ed.type || '' : '', lat: pos.lat, lon: pos.lon, updated: now, ...(p ? { updatedBy: byLine() } : { by: byLine() }), ...(p && ed.newBlob && ed.photoAt ? { takenAt: ed.photoAt } : {}), /* v2.42.4: a new photo's time */
        element: ed.element || 'Pole', status: svStatuses(ed.element || 'Pole').length ? ed.status || svDefaultStatus(ed.element || 'Pole') : '',
        details: (ed.element || 'Pole') === 'Pole' ? (ed.details || []).filter((d) => d && d.item) : [],
        boq: boqPick(ed.boq, edBoqKeys().concat(attKeys())), // v2.41: + the NAP's and the closure's kind, size and status
        remarks: $('svRemarks').value.trim().slice(0, 500), closureId: UG_BOXES.has(ed.element) ? (ed.closure ? $('svClosureId').value.trim().toUpperCase().slice(0, 40) : '') : (ed.element || 'Pole') === 'Pole' && ed.closure ? $('closureId').value.trim().toUpperCase().slice(0, 40) : '', // v2.42.17: + manholes, service boxes
        // v2.41: the NAP and the hybrid closure on the pole (their kind, size and status are in the sizes above)
        nap: (ed.element || 'Pole') === 'Pole' && !!ed.nap, napId: (ed.element || 'Pole') === 'Pole' && ed.nap ? $('napId').value.trim().toUpperCase().slice(0, 40) : '',
        nap2: (ed.element || 'Pole') === 'Pole' && !!ed.nap && !!ed.nap2, nap2Id: (ed.element || 'Pole') === 'Pole' && ed.nap && ed.nap2 ? $('nap2Id').value.trim().toUpperCase().slice(0, 40) : '', closure: ((ed.element || 'Pole') === 'Pole' || UG_BOXES.has(ed.element)) && !!ed.closure, // v2.42.17: a box's closure too
        boxes: (ed.legacyBoxes || 0) + (ed.marks || []).length, marks: (ed.marks || []).map((m) => ({ ...m })),
        poleModel: (ed.marks || []).some((m) => m.k === 'pole') || !!ed.legacyPole,
        models: [...new Set((ed.marks || []).map(normMark).filter((m) => (isModel(m) && m.k !== 'pole') || DRAWN.has(m.k)).map((m) => m.k))], // odc, odfp, rack, hh, tower; v2.27 foc, text
        ...(ed.newBlob && !ed.keepQ ? { q: ed.q || null } : {}), ...(ed.idRead ? { idRead: ed.idRead } : {}),
        gpsLat: g ? g.lat : null, gpsLon: g ? g.lon : null,
        accuracy: g && Number.isFinite(g.acc) ? g.acc : null,
        gpsAge: g && Number.isFinite(g.age) ? g.age : null, gpsRef: g && Number.isFinite(g.ref) ? g.ref : null, // beta 5.9: the fix's age at the shutter (s) and, when it was refined after it, how long after (s)
        alt: g && Number.isFinite(g.alt) ? g.alt : null,
        adjusted: g ? haversine(g, pos) > 0.5 : !(p && p.fromPlan && p.adjusted === false && haversine(p, pos) <= 0.5), // ((beta 7.70) an As-Built's pin where its As-Plan has it: as it was
        color: ed.color || '', // v2.36: the pin's own colour ('' = by its status)
        siteKind: ed.element === 'Site' ? (ed.siteKind === 'OLT' ? 'OLT' : 'Tower') : '', // v2.37
      });
      recTypeP(rec, p); // ((beta 7.57, C5) a custom type's prefix kept with the pole
      if (p && p.cefClo) { if (!rec.closure) { const m0 = pmeta(rec.project); delete rec.cefClo; S.meta[rec.project] = { ...m0, cefCloOff: { ...(m0.cefCloOff || {}), [`${p.cefClo.plan}|${p.id}`]: 1 } }; persist(); } else if ((rec.closureId || '') !== (p.closureId || '')) cefCloName(rec.project, p.cefClo, rec.closureId); } // ((beta 7.61, E) a riser closure from the CEF plan: its ID there too; switched off, kept off
      if (p && p.cefClo && rec.cefClo && rec.closure && ed.boq && ed.boq.cloCef && (rec.boq || {}).clo === ed.boq.clo) rec.boq = { ...rec.boq, cloCef: true }; // ((beta 7.63, G3-1) saved with no size or New / Existing chosen: still the CEF plan's
      odnFormMarks(p, rec); cloFormMarks(p, rec); // ((beta 7.59) Automatic closures: the app's boxes as written keep their mark; one taken off: No closure on the pole
      if (xcOn) rec.xcOn = xcOn.id; else if (rec.xcOn && (ed.mapPin || ed.dragged)) delete rec.xcOn; // (stage 11, existing cable) the record remembers the existing cable it sits on (moved off it: no longer)
      if (!rec.color) delete rec.color; if (!rec.siteKind) delete rec.siteKind; if (rec.gpsAge == null) delete rec.gpsAge; if (rec.gpsRef == null) delete rec.gpsRef;
      if (ed.riserDetSet) { const o = riserOk(ed.riserDet); if (o && rec.element === 'Pole') rec.riserDet = o; else delete rec.riserDet; } // ((stage 11, riser detail) as set in the form; its record's otherwise, kept as it was)
      if (ed.riserLblSet && ed.riserLbl && rec.element === 'Pole') { riserLblKeep(rec.project || S.project, rec.id, ed.riserLbl); persist(); } // ((beta 7.20, riser detail) its labels' words and hides: the project's, as the Drawing keeps them
      const photos = [], dropO = []; // ((beta 7.16, Photo marks) dropO: the unmarked photos no longer kept (their photo's marks taken off))
      if (ed.newBlob) {
        busy('Preparing photo…');
        const tp = Date.now(); photos.push({ id: ed.id, ...await storedImages(ed.newBlob) });
        LOG.info('save.imagesReady', { waited: Date.now() - tp });
      }
      { // beta 3.5: the other photos of the pin, each under its own id; the record lists them after its main photo
        const X = (ed.photos || []).filter((x) => x && x.pid);
        for (const x of X) if (ed.pending[x.pid]) { busy('Preparing photos…'); photos.push({ id: x.pid, ...await storedImages(ed.pending[x.pid]) }); }
        const oFin = new Map(); // ((beta 7.16, Photo marks) a marked photo: its unmarked one kept with it (as the main photo's, v2.15), so its marks can be changed later
        for (const x of X) {
          const k = (ed.phMk || {})[x.pid] || {}, n = (x.marks || []).length;
          if (n && k.base && k.baseNew) { busy('Preparing photos…'); photos.push({ id: origPidOf(x.pid), ...await storedImages(k.base) }); oFin.set(x.pid, origPidOf(x.pid)); }
          else if (n && x.origPid && !k.dropOrig) oFin.set(x.pid, x.origPid);
          else if (x.origPid) dropO.push(x.origPid);
        }
        if (X.length) rec.photos = [{ pid: ed.id, label: ed.mainLabel || 'Overview', at: rec.takenAt || now }].concat(X.map((x) => ({ pid: x.pid, label: x.label || 'Detail', at: x.at || now, ...(x.q ? { q: x.q } : {}), ...(x.by ? { by: x.by } : {}),
          ...((x.marks || []).length ? { marks: x.marks.map((m) => ({ ...m })) } : {}), ...(oFin.get(x.pid) ? { origPid: oFin.get(x.pid) } : {}), ...(x.old ? { old: x.old } : {}) }))); // ((beta 7.16, Photo marks) its marks, its unmarked photo, the marks part of it)
        else delete rec.photos;
      }
      // v2.15: the unmarked photo is kept with marked photos, so their marks can be edited later
      if (rec.marks.length && ed.base && ed.baseNew) { photos.push({ id: origPidOf(ed.id), ...await storedImages(ed.base) }); rec.origPid = origPidOf(ed.id); }
      else if (rec.marks.length && ed.origPid && !ed.dropOrig) rec.origPid = ed.origPid;
      else delete rec.origPid;
      if (!rec.poleModel) delete rec.poleModel;
      if (!Object.keys(rec.boq || {}).length) delete rec.boq; // v2.26
      if (!rec.models.length) delete rec.models;
      busy(`Writing to ${DEV} storage…`);
      await saveRecord(rec, photos); // photo and record together, or neither
      if (dirty0) changedAfterApproval(rec.project, 'record'); // v2.42.5: a change after the approval cancels it (a Save with no change does not)
      if (!p) points.push(rec); else points[points.indexOf(p)] = rec;
      if (p && cloRel(p) !== cloRel(rec)) cloKick('record'); // ((beta 7.59) a closure, dummy NAP or No closure changed, the pole moved: Automatic closures asks once the form is closed)
      if ((rec.element || 'Pole') === 'Pole') noteOwnUse(p && p.boq, rec.boq, rec.id); // v2.43.0: the owner lists in this user's order
      if (p && p.origPid && !rec.origPid) deletePhotosIfUnused([p.origPid], new Set()).catch(() => {}); // marks removed or a new photo
      if ((ed.removed || []).length) deletePhotosIfUnused(ed.removed.slice(), new Set()).catch(() => {}); // beta 3.5: the photos removed from the pin
      if (dropO.length) deletePhotosIfUnused(dropO, new Set()).catch(() => {}); // ((beta 7.16, Photo marks) the marks taken off a photo: its unmarked copy goes)
      if (ed.mode === 'new' && !isNpt(poleId) && !genId && (ed.element || 'Pole') === 'Pole') S.lastPoleId = poleId;
      if ((ed.element || 'Pole') === 'Pole' && typeNames().includes(ed.type) && !['Proposed', 'New'].includes(ed.status)) S.lastType = ed.type; // v2.27: not the Globe type of a proposed / new pole
      if (rec.status && !(ed.pinKind && !ed.stTouched)) S.lastSt = { ...(S.lastSt || {}), [`${svPurpose()}|${rec.element}`]: rec.status }; // ((beta 7.9, Add Pin): not the status a pin placed by hand started with: the camera's own stays)
      if (ed.newBlob) notePerf(Date.now() - t0);
      persist(); notePerson();
      LOG.info('save.done', { ms: Date.now() - t0 }); LOG.done('save.survey');
    } catch (e) {
      clearTimeout(slow); LOG.error('save.fail', { ms: Date.now() - t0, ...errInfo(e) }); LOG.done('save.survey');
      showSaveError(e); return;
    }
    clearTimeout(slow);
    // saved: refreshing the screens must not turn a successful save into an error
    busy(false);
    const wasNew = ed.mode === 'new', ppNew = wasNew && ed.mapPin && (ed.element || 'Pole') === 'Pole' && !drwEd ? ed.id : null; // (beta 6.8: a proposed pole placed on the map; on the Drawing: drwEdSoon)
    const ppSeen = wasNew && (ed.element || 'Pole') === 'Pole' && ed.status === 'Existing' && !drwEd ? ed.id : null;
    const jnNew = wasNew && ed.mapPin && JN[ed.element] && !drwEd ? ed.id : null; // (beta 6.9: a pull-off or cross-over placed on the map)
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { LOG.error('save.refresh', errInfo(e)); }
    editorSaving = false;
    if (ed) ed.closeOK = true; // saved: the draft goes
    await closeSheet(); savedRedraw(); // beta 5.9: the map and the list are redrawn once the record has closed (the save no longer waits on them)
    if (wasNew) map.setView([pos.lat, pos.lon], Math.max(map.getZoom(), 17));
    if (genId) toast(`No ID entered: saved as ${poleId}, a generic number. Change it when the ID is known (open the pin).`, 5000);
    else toast(wasNew ? `${poleId} saved` : 'Changes saved');
    if (ppNew) setTimeout(() => guard(() => ppOnCable(ppNew, 15), 'Not put on the cable'), 600); // beta 6.8: on a span: on its cable?
    if (ppSeen) setTimeout(() => guard(() => ppOffer(ppSeen), 'Not changed'), 600); // (beta 7.82) an existing pole beside a proposed one
    if (jnNew) setTimeout(() => guard(() => jnPlaced(jnNew, 'map', 15), 'Not put on the cable'), 600); // beta 6.9: on a span: on its cable; then its poles
  }
  /** beta 5.9: after a Save, the pins and the list are drawn again in the frame after the record closed. */
  function savedRedraw() {
    requestAnimationFrame(() => setTimeout(() => { try { renderPoles(); if (!$('list').hidden) renderList(); } catch (e) { LOG.error('save.refresh', errInfo(e)); } }, 0));
  }
  /** v2.27: the generic number of a survey record saved without its ID: P-0001 (pole), ODF-0001, SITE-0001, ODC-, NAP-, CL-, HH-0001;
      a proposed pole keeps its PP- number (but one added with Add Pin: P-). The next free number in the project. */
  const GEN_PRE = { Pole: 'P', ODF: 'ODF', Site: 'SITE', ODC: 'ODC', NAP: 'NAP', Closure: 'CL', Handhole: 'HH', Manhole: 'MH', 'Service box': 'SB', 'Pull-off': 'PO', 'Cross-over': 'CO' }; // v2.42.4: + MH, SB (they got X-0001)
  function genSvId(el, status) {
    if (el === 'Pole' && status === 'Proposed' && !(ed && ed.noPP)) return suggestId('Pole', ed && ed.type); // ((beta 7.9, Add Pin): P-, as any pole saved without its ID)
    if (JN[el]) return jnNextId(el, points.filter((p) => p.project === S.project && (!ed || p.id !== ed.id))); // beta 6.9
    const pre = GEN_PRE[el] || 'X', re = new RegExp(`^${pre}-(\\d+)$`);
    const n = points.filter((p) => p.project === S.project && (!ed || p.id !== ed.id)).reduce((m, p) => { const x = re.exec(String(p.poleId || '').toUpperCase()); return x ? Math.max(m, +x[1]) : m; }, 0);
    return `${pre}-${String(n + 1).padStart(4, '0')}`;
  }

  /** v2.19: the reference of a deficiency record saved without an element ID: D-0001, D-0002… in the project. */
  const DREF_RE = /^D-(\d+)$/;
  /* v2.22: in a PAT, cleanup or FAT record, Element details and On this pole are optional: they fold, closed when the record
     opens, with one line saying what is in them. Tap the title to open or close. */
  const FOLDS = ['idGroup', 'poleAttach'];
  function foldInit(acc) {
    FOLDS.forEach((id) => { const g = $(id), h = g.querySelector('h3'); g.classList.toggle('fold', !!acc); g.classList.remove('open');
      if (acc) { h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', 'false'); } else { h.removeAttribute('role'); h.removeAttribute('tabindex'); h.removeAttribute('aria-expanded'); } });
    foldSum();
  }
  function foldOpen(id, on) { const g = $(id); if (!g.classList.contains('fold')) return; g.classList.toggle('open', on); g.querySelector('h3').setAttribute('aria-expanded', String(on)); }
  function foldSum() {
    if (!ed || !ed.acc) return;
    const id = $('poleId').value.trim(), real = id && !new RegExp(`^(${prefixAlt()})-?$|^FDU_?$`).test(id) && !/[-_]$/.test(id);
    const el = ed.element || 'Pole';
    $('idGroupSum').textContent = [el, el === 'Pole' ? ed.type : '', real ? id : 'no ID', boqText({ boq: boqPick(ed.boq, edBoqKeys()) })].filter(Boolean).join(' · ');
    const on = [ed.mloop && 'MLoop', ed.nap && `NAP${$('napId').value.trim() ? ' ' + $('napId').value.trim() : ''}${ed.nap2 ? ` + 2nd box${$('nap2Id').value.trim() ? ' ' + $('nap2Id').value.trim() : ''}` : ''}`, ed.closure && `Closure${$('closureId').value.trim() ? ' ' + $('closureId').value.trim() : ''}`].filter(Boolean);
    $('attachSum').textContent = on.length ? on.join(' · ') : 'Nothing marked';
  }
  FOLDS.forEach((id) => {
    const h = $(id).querySelector('h3'), tog = () => foldOpen(id, !$(id).classList.contains('open'));
    h.addEventListener('click', tog);
    h.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && $(id).classList.contains('fold')) { e.preventDefault(); tog(); } });
  });
  $('editor').addEventListener('input', foldSum); $('editor').addEventListener('change', foldSum);

